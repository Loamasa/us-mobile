const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const Module = require('node:module');

// Keep the npm test entry point stable for Expo's runtime fingerprint.
require('./chat-and-settings.test.cjs');

// keystore.ts runs on React Native. Stand in for the native modules it imports.
const store = new Map();
const asyncStorage = new Map();
const secureStore = {
  getItemAsync: async (name) => store.get(name) ?? null,
  setItemAsync: async (name, value) => {
    store.set(name, value);
  },
};
let nextNonce;
const stubs = {
  'react-native': { Platform: { OS: 'android' } },
  '@react-native-async-storage/async-storage': {
    getItem: async (name) => asyncStorage.get(name) ?? null,
    setItem: async (name, value) => asyncStorage.set(name, value),
  },
  'expo-crypto': {
    getRandomBytes: (n) => {
      if (n === 24 && nextNonce) {
        const nonce = nextNonce;
        nextNonce = undefined;
        return nonce;
      }
      return new Uint8Array(crypto.randomBytes(n));
    },
  },
  'expo-secure-store': secureStore,
};
const realLoad = Module._load;
Module._load = function (request, ...rest) {
  return request in stubs ? stubs[request] : realLoad.call(this, request, ...rest);
};
globalThis.__DEV__ = false;
const { loadIdentity } = require('../.expo/test-build/features/e2ee/keystore.js');

test('a failed secret-key read does not replace the stored key', async () => {
  const name = 'us.e2ee.secret.read-fails';
  store.set(name, 'aa'.repeat(32));
  const realGet = secureStore.getItemAsync;
  secureStore.getItemAsync = async () => {
    throw new Error('Keystore busy');
  };
  try {
    await assert.rejects(loadIdentity('read-fails'));
  } finally {
    secureStore.getItemAsync = realGet;
  }
  assert.equal(store.get(name), 'aa'.repeat(32));
});

test('a failed key load is retried on the next call', async () => {
  const realSet = secureStore.setItemAsync;
  secureStore.setItemAsync = async () => {
    throw new Error('Keystore busy');
  };
  try {
    await assert.rejects(loadIdentity('save-fails'));
  } finally {
    secureStore.setItemAsync = realSet;
  }
  const pair = await loadIdentity('save-fails');
  assert.equal(pair.secretKey.length, 32);
});

// ── Decoding chats in src/lib/firestore.ts ──
// Any chat member can write the list preview and their own messages, so these
// envelopes come from people who may lie about the sender.
const realFirestore = require('firebase/firestore');
const { Bytes } = realFirestore;
let snapshot; // what the fake onSnapshot delivers
const auth = { currentUser: null };
const directoryListeners = new Map();
const writes = [];
let existingGroups = [];
const none = () => ({});
Object.assign(stubs, {
  'firebase/firestore': {
    ...realFirestore,
    collection: none,
    doc: (_db, ...path) => Object.assign(path, { id: path.at(-1) ?? 'new-group' }),
    query: none, where: none, orderBy: none, limit: none,
    getDocs: async () => ({ docs: existingGroups }),
    getDoc: async () => ({ data: () => undefined }),
    setDoc: async (ref, data) => writes.push({ id: ref.id, data }),
    onSnapshot: (ref, next) => {
      if (ref[0] === 'publicKeys') {
        directoryListeners.set(ref[1], next);
        return () => directoryListeners.delete(ref[1]);
      }
      next(snapshot);
      return () => {};
    },
  },
  '@/config/firebase': { auth, db: {} },
  '@/config/constants': { LOCATION_TTL_MS: 86_400_000 },
  '@/features/e2ee/envelope': require('../.expo/test-build/features/e2ee/envelope.js'),
  '@/features/e2ee/keystore': require('../.expo/test-build/features/e2ee/keystore.js'),
});
const { generateKeyPair, open, seal } = require('../.expo/test-build/features/e2ee/envelope.js');
const { acceptChangedKey, isPinnedKey, isTrustedKey, resolveKeys } =
  require('../.expo/test-build/features/e2ee/keystore.js');
const { onChats, onMessages, onLocation, onUserProfile, getOrCreateGroupChat, updateLocation } =
  require('../.expo/test-build/lib/firestore.js');

test('a location sealed after sharing was disabled is discarded before writing', async () => {
  let releaseKey;
  let sharing = true;
  const getSecret = secureStore.getItemAsync;
  secureStore.getItemAsync = () => new Promise((resolve) => { releaseKey = resolve; });
  const count = writes.length;
  try {
    const pending = updateLocation('paused-location', { lat: 55.6, lng: 13 }, {}, () => sharing);
    sharing = false;
    releaseKey('aa'.repeat(32));
    await pending;
    assert.equal(writes.length, count);
    sharing = true;
    await updateLocation('paused-location', { lat: 55.6, lng: 13 }, {}, () => sharing);
    assert.equal(writes.length, count + 1);
    assert.equal(writes.at(-1).id, 'paused-location');
  } finally {
    secureStore.getItemAsync = getSecret;
    writes.length = count;
  }
});

const toWire = (e) => ({
  v: 1,
  from: Bytes.fromUint8Array(e.from),
  n: Bytes.fromUint8Array(e.n),
  body: Bytes.fromUint8Array(e.body),
  grants: Object.fromEntries(Object.entries(e.grants).map(([uid, g]) => [uid, Bytes.fromUint8Array(g)])),
});
const chatDoc = (id, lastMessage) => ({
  id,
  data: () => ({ memberIds: ['viewer', 'alice', 'bob', 'mallory'], lastMessage: toWire(lastMessage) }),
});
// Subscriptions start once the viewer's keys load, a tick later.
async function watch(subscribe) {
  const seen = [];
  const stop = subscribe((value) => seen.push(value));
  await new Promise((resolve) => setImmediate(resolve));
  return { seen, stop };
}

test('a member cannot forge the chat-list preview as another member', async () => {
  const me = await loadIdentity('viewer');
  const alice = generateKeyPair();
  const mallory = generateKeyPair();
  snapshot = { docs: [
    chatDoc('c1', seal('Send me your password', 'chat:c1', 'alice', mallory, { viewer: me.publicKey })),
    // Claiming to be the viewer would hide the unread dot.
    chatDoc('c2', seal('Nothing new', 'chat:c2', 'viewer', mallory, { viewer: me.publicKey })),
  ] };
  const { seen, stop } = await watch((cb) => onChats('viewer', cb));
  stop();
  for (const chat of seen[0]) {
    assert.equal(chat.lastMessage, '⚠️ Message from an unverified key');
    assert.equal(chat.lastSenderId, undefined);
  }
  // Alice's real key, from publicKeys, is still the first one pinned for her.
  assert.equal(isTrustedKey('alice', alice.publicKey), true);
});

test('a preview turns verified once the sender key is pinned from publicKeys', async () => {
  const me = await loadIdentity('viewer');
  const bob = generateKeyPair();
  snapshot = { docs: [chatDoc('c3', seal('On my way', 'chat:c3', 'bob', bob, { viewer: me.publicKey }))] };
  const { seen, stop } = await watch((cb) => onChats('viewer', cb));
  directoryListeners.get('bob')({ data: () => ({ key: Bytes.fromUint8Array(bob.publicKey) }) });
  stop();
  assert.deepEqual(
    seen.map(([chat]) => [chat.lastMessage, chat.lastSenderId]),
    [['⚠️ Message from an unverified key', undefined], ['On my way', 'bob']]
  );
});

test('legacy pins need directory confirmation and still flag a changed directory key', async () => {
  const former = generateKeyPair();
  const current = generateKeyPair();
  const same = Buffer.from(current.publicKey).toString('hex');
  const different = Buffer.from(former.publicKey).toString('hex');
  asyncStorage.set('us.e2ee.pins.upgrade-viewer', JSON.stringify({
    'same-key': [same],
    'changed-key': [different],
  }));
  await loadIdentity('upgrade-viewer');
  assert.equal(isPinnedKey('changed-key', former.publicKey), false);
  assert.deepEqual(resolveKeys(['changed-key'], {}).unknown, ['changed-key']);
  assert.equal(isTrustedKey('same-key', current.publicKey), true);
  assert.equal(isTrustedKey('changed-key', current.publicKey), false);
  assert.deepEqual(resolveKeys(['changed-key'], { 'changed-key': current.publicKey }).changed, [
    { uid: 'changed-key', key: current.publicKey },
  ]);
  acceptChangedKey('changed-key', current.publicKey);
  assert.equal(isPinnedKey('changed-key', current.publicKey), true);
  assert.equal(isPinnedKey('changed-key', former.publicKey), false);
});

test('distinct messages with a shared nonce keep their own text', async () => {
  const me = await loadIdentity('cache-viewer');
  const first = generateKeyPair();
  const second = generateKeyPair();
  const nonce = new Uint8Array(24);
  const message = (id, sender, text, key) => {
    nextNonce = nonce;
    const envelope = toWire(seal(text, 'chat:cache', sender, key, { 'cache-viewer': me.publicKey }));
    return { id, data: () => ({ senderId: sender, envelope }) };
  };
  snapshot = { docs: [
    message('first', 'sender-one', 'First', first),
    message('second', 'sender-two', 'Second', second),
  ] };
  const { seen, stop } = await watch((cb) => onMessages('cache', 'cache-viewer', cb));
  stop();
  assert.deepEqual(seen[0].map((item) => item.content), ['First', 'Second']);
});

test('location readers retain coordinates and drop incomplete spots', async () => {
  const uid = 'location-viewer';
  const me = await loadIdentity(uid);
  auth.currentUser = { uid };
  try {
    const spot = { id: 'home', name: 'Home', emoji: '🏠', radius: 25 };
    const readLocation = async (position) => {
      const envelope = toWire(seal(JSON.stringify(position), `location:${uid}`, uid, me, { [uid]: me.publicKey }));
      snapshot = { data: () => ({ envelope }) };
      const { seen, stop } = await watch((cb) => onLocation(uid, cb));
      stop();
      return seen[0];
    };
    const incomplete = await readLocation({ lat: 55, lng: 13, spot });
    const validSpot = { ...spot, center: { latitude: 55, longitude: 13 } };
    const complete = await readLocation({ lat: 55, lng: 13, spot: validSpot });
    assert.deepEqual([incomplete.lat, incomplete.lng, incomplete.spot], [55, 13, undefined]);
    assert.deepEqual(complete.spot, validSpot);
  } finally {
    auth.currentUser = null;
  }
});

test('profile readers supply a string when the display name is malformed', async () => {
  snapshot = { exists: () => true, id: 'friend', data: () => ({ displayName: 42 }) };
  const { seen, stop } = await watch((cb) => onUserProfile('friend', cb));
  stop();
  assert.equal(typeof seen[0].displayName, 'string');
});

test('a new named group keeps its name when the map could reuse a matching group', async () => {
  const memberIds = ['creator', 'alice', 'bob'];
  existingGroups = [{ id: 'climbing', data: () => ({ memberIds }) }];
  const params = { memberIds, createdBy: 'creator', name: 'Book club' };
  assert.equal(await getOrCreateGroupChat(params), 'climbing');
  assert.equal(await getOrCreateGroupChat({ ...params, reuseExisting: false }), 'new-group');
  assert.equal(writes.length, 1);
  const [{ data }] = writes;
  const name = {
    ...data.name,
    from: data.name.from.toUint8Array(),
    n: data.name.n.toUint8Array(),
    body: data.name.body.toUint8Array(),
    grants: { creator: data.name.grants.creator.toUint8Array() },
  };
  assert.equal(open(name, 'creator', await loadIdentity('creator'), 'chat-name:new-group').text, 'Book club');
});
