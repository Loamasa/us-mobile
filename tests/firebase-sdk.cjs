const assert = require('node:assert/strict');
const { initializeApp, deleteApp } = require('firebase/app');
const { getAuth, connectAuthEmulator, signInWithEmailAndPassword, signInAnonymously, signOut } = require('firebase/auth');
const { getFirestore, connectFirestoreEmulator, doc, getDoc, setDoc, onSnapshot, terminate, disableNetwork } = require('firebase/firestore');
const { default: ensureGuestProfile } = require('../.expo/test-build/features/auth/ensureGuestProfile.js');

const app = initializeApp({ projectId: 'us-v1-ff6b3', apiKey: 'emulator-only' }, 'firebase-sdk-verification');
const auth = getAuth(app);
const db = getFirestore(app);
connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
connectFirestoreEmulator(db, '127.0.0.1', 8088);
const timeout = setTimeout(() => { console.error('FAIL: Firebase emulator smoke test timed out'); process.exit(1); }, 20000);

async function check() {
  const credential = await signInWithEmailAndPassword(auth, 'dev@test.dev', 'test123456');
  assert.equal(credential.user.uid, 'dev-user');
  const profile = doc(db, 'users', 'alice');
  assert.ok((await getDoc(profile)).exists(), 'Seeded friend profile exists');
  await new Promise((resolve, reject) => {
    const unsubscribe = onSnapshot(profile, { includeMetadataChanges: true }, (snapshot) => {
      if (snapshot.metadata.fromCache) return;
      unsubscribe();
      if (!snapshot.exists()) return reject(new Error('Profile listener returned no document'));
      resolve();
    }, reject);
  });
  console.log('PASS: Firebase sign-in, Firestore read and live listener with patched gRPC');
  await signOut(auth);
  await checkGuestProfile();
}

// Same mapping as ensureGuestProfile: Math.random() → 'guest_' + 6 base-36 chars.
const guestHandle = (r) => `guest_${r.toString(36).slice(2, 8)}`;

async function checkGuestProfile() {
  const random = Math.random;
  const taken = 0.123456789;
  const free = random();
  try {
    // Another guest already owns the first handle this run will try.
    const other = await signInAnonymously(auth);
    await setDoc(doc(db, 'handles', guestHandle(taken)), { userId: other.user.uid });
    await signOut(auth);

    // A guest whose earlier sign-in stopped after reserving a handle: the
    // session is restored, the handle exists, the profile does not.
    const { user } = await signInAnonymously(auth);
    const orphan = guestHandle(random());
    await setDoc(doc(db, 'handles', orphan), { userId: user.uid });
    assert.equal((await getDoc(doc(db, 'users', user.uid))).exists(), false);

    const draws = [taken, free];
    Math.random = () => draws.shift() ?? random();
    await ensureGuestProfile(db, user.uid);
    Math.random = random;

    const saved = await getDoc(doc(db, 'users', user.uid));
    assert.ok(saved.exists(), 'Restored guest session gets its profile');
    assert.equal(saved.data().handle, guestHandle(free), 'A taken handle is skipped');
    assert.equal((await getDoc(doc(db, 'handles', guestHandle(free)))).data().userId, user.uid);
    assert.equal((await getDoc(doc(db, 'handles', guestHandle(taken)))).data().userId, other.user.uid,
      'The failed batch left the taken handle alone');

    await ensureGuestProfile(db, user.uid);
    assert.equal((await getDoc(doc(db, 'users', user.uid))).data().handle, guestHandle(free),
      'A second call keeps the existing profile');
    console.log('PASS: guest profile and handle are written together and an interrupted setup is finished');

    // app/index.tsx sends a set-up guest to the map when this fails with 'unavailable'
    // (offline launch); any other error sends them back to sign-in.
    // A cold launch has an empty memory cache: model it with a fresh Firestore instance.
    const coldApp = initializeApp({ projectId: 'us-v1-ff6b3', apiKey: 'emulator-only' }, 'firebase-sdk-cold-start');
    const coldDb = getFirestore(coldApp);
    connectFirestoreEmulator(coldDb, '127.0.0.1', 8088);
    await disableNetwork(coldDb);
    try {
      await assert.rejects(ensureGuestProfile(coldDb, user.uid), { code: 'unavailable' },
        'Offline check of an existing guest fails with code unavailable');
    } finally {
      await terminate(coldDb);
      await deleteApp(coldApp);
    }
    console.log('PASS: offline guest check fails with code unavailable');
  } finally {
    Math.random = random;
  }
}

check().catch((error) => { console.error(error.message); process.exitCode = 1; }).finally(async () => {
  clearTimeout(timeout);
  await terminate(db);
  await deleteApp(app);
});
