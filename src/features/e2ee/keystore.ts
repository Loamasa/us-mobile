import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import nacl from 'tweetnacl';
import {
  devKeyPair,
  fromHex,
  generateKeyPair,
  keyPairFromSecret,
  toHex,
  type KeyPair,
} from './envelope';
import * as trust from './trust';

// React Native has no WebCrypto, so tweetnacl has no randomness until it's
// given some. (Without this it refuses to encrypt rather than use weak bytes.)
nacl.setPRNG((target: Uint8Array, length: number) => {
  target.set(Crypto.getRandomBytes(length));
});

// The seed encrypts fixture chats with these personas' fixed keys (devKeyPair).
const DEV_PERSONAS = ['dev-user', 'alice', 'bob', 'charlie', 'dana', 'eve'];

// SecureStore doesn't exist on web. Web is a dev-only target (real users get
// the Android app), so plain storage is fine there.
const secrets = {
  get: (name: string) =>
    Platform.OS === 'web' ? AsyncStorage.getItem(name) : SecureStore.getItemAsync(name),
  set: (name: string, value: string) =>
    Platform.OS === 'web' ? AsyncStorage.setItem(name, value) : SecureStore.setItemAsync(name, value),
};

async function loadSecretKey(uid: string): Promise<KeyPair> {
  if (__DEV__ && DEV_PERSONAS.includes(uid)) return devKeyPair(uid);

  const name = `us.e2ee.secret.${uid}`;
  // A read error may be temporary (Keystore busy, device locked), so let it
  // throw: making a new key here would lose every old message for good.
  const stored = await secrets.get(name);
  if (stored) return keyPairFromSecret(fromHex(stored));

  const pair = generateKeyPair();
  await secrets.set(name, toHex(pair.secretKey));
  return pair;
}

// ─── Identity + pinned keys for the signed-in user ──

let pins: trust.Pins = {};
let legacyPins: trust.Pins = {};
let pinsStorageKey = '';
const trustListeners = new Set<(uid: string) => void>();
let loading: { uid: string; pair: Promise<KeyPair> } | null = null;

function parsePins(stored: string | null): trust.Pins {
  try {
    return stored ? JSON.parse(stored) ?? {} : {};
  } catch {
    return {};
  }
}

async function load(uid: string): Promise<KeyPair> {
  const storageKey = `us.e2ee.directory-pins.${uid}`;
  const [pair, storedPins, oldPins] = await Promise.all([
    loadSecretKey(uid),
    AsyncStorage.getItem(storageKey),
    AsyncStorage.getItem(`us.e2ee.pins.${uid}`),
  ]);
  pins = parsePins(storedPins);
  // Old pins could come from chat envelopes. Use them only to detect changes.
  legacyPins = parsePins(oldPins);
  pinsStorageKey = storageKey;
  return pair;
}

/** This user's key pair. Pinned keys are ready once it resolves. */
export function loadIdentity(uid: string): Promise<KeyPair> {
  if (loading?.uid !== uid) {
    const entry = { uid, pair: load(uid) };
    // Forget a failed load so the next call tries again.
    entry.pair.catch(() => {
      if (loading === entry) loading = null;
    });
    loading = entry;
  }
  return loading.pair;
}

function savePins() {
  AsyncStorage.setItem(pinsStorageKey, JSON.stringify(pins)).catch((e) =>
    console.warn('[e2ee] could not save pinned keys:', e)
  );
}

/** Only call with a key read from the user's publicKeys document. */
export function isTrustedKey(uid: string, key: Uint8Array): boolean {
  const hex = toHex(key);
  if (!pins[uid]?.length && legacyPins[uid]?.length && !trust.isPinned(legacyPins, uid, hex)) {
    return false;
  }
  if (trust.pinIfFirstSeen(pins, uid, hex)) {
    savePins();
    trustListeners.forEach((listener) => listener(uid));
  }
  return trust.isPinned(pins, uid, hex);
}

export function isPinnedKey(uid: string, key: Uint8Array): boolean {
  return trust.isPinned(pins, uid, toHex(key));
}

export function acceptChangedKey(uid: string, key: Uint8Array): void {
  trust.acceptKey(pins, uid, toHex(key));
  savePins();
  trustListeners.forEach((listener) => listener(uid));
}

export function onTrustChange(listener: (uid: string) => void): () => void {
  trustListeners.add(listener);
  return () => {
    trustListeners.delete(listener);
  };
}

export function resolveKeys(
  memberIds: string[],
  directory: Record<string, Uint8Array | null | undefined>
): trust.ChatKeys {
  const comparablePins = { ...pins };
  for (const uid of memberIds) {
    if (directory[uid] && !pins[uid]?.length && legacyPins[uid]?.length) {
      comparablePins[uid] = legacyPins[uid];
    }
  }
  return trust.resolveChatKeys(memberIds, directory, comparablePins);
}
