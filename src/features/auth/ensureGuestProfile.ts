import { FirebaseError } from 'firebase/app';
import { doc, getDoc, serverTimestamp, writeBatch, type Firestore, type WriteBatch } from 'firebase/firestore';

const GUEST_COMMIT_TIMEOUT_MS = 8_000;

async function commitGuestBatch(batch: WriteBatch): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    // Firestore may finish the queued atomic write after the screen stops waiting.
    await Promise.race([
      batch.commit(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error('Guest setup timed out. Check your connection and try again.'));
        }, GUEST_COMMIT_TIMEOUT_MS);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Give a guest (anonymous) account its profile and a random @guest_xxxxxx
 * handle so friends can add it. The handle and the profile are written in one
 * batch, so an interrupted sign-in never leaves a handle pointing at a missing
 * profile. Safe to call again: an existing profile is left alone.
 */
export default async function ensureGuestProfile(db: Firestore, uid: string): Promise<void> {
  const profileRef = doc(db, 'users', uid);
  if ((await getDoc(profileRef)).exists()) return;
  // Handles are create-only in the rules, so a taken one fails the batch; try a few.
  for (let i = 0; i < 5; i++) {
    const handle = `guest_${Math.random().toString(36).slice(2, 8)}`;
    const handleRef = doc(db, 'handles', handle);
    const batch = writeBatch(db);
    batch.set(handleRef, { userId: uid });
    batch.set(profileRef, {
      displayName: 'Guest',
      handle,
      avatarUrl: null,
      bio: '',
      phoneNumber: '',
      createdAt: serverTimestamp(),
      settings: { globalLocationSharing: true, allowFriendRequests: true, showOnlineStatus: true },
      currentSignal: null,
    });
    try {
      await commitGuestBatch(batch);
      return;
    } catch (error) {
      if (!(error instanceof FirebaseError) || error.code !== 'permission-denied') throw error;
      if ((await getDoc(profileRef)).exists()) return;
      if (!(await getDoc(handleRef)).exists()) throw error;
    }
  }
  throw new Error('Could not reserve a guest handle. Try again.');
}
