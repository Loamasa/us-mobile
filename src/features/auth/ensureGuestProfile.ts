import { doc, getDoc, serverTimestamp, writeBatch, type Firestore } from 'firebase/firestore';

/**
 * Give a guest (anonymous) account its profile and a random @guest_xxxxxx
 * handle so friends can add it. The handle and the profile are written in one
 * batch, so an interrupted sign-in never leaves a handle pointing at a missing
 * profile. Safe to call again: an existing profile is left alone.
 */
export default async function ensureGuestProfile(db: Firestore, uid: string): Promise<void> {
  if ((await getDoc(doc(db, 'users', uid))).exists()) return;
  // Handles are create-only in the rules, so a taken one fails the batch; try a few.
  for (let i = 0; i < 5; i++) {
    const handle = `guest_${Math.random().toString(36).slice(2, 8)}`;
    const batch = writeBatch(db);
    batch.set(doc(db, 'handles', handle), { userId: uid });
    batch.set(doc(db, 'users', uid), {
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
      await batch.commit();
      return;
    } catch {
      // Handle taken, try another.
    }
  }
  throw new Error('Could not reserve a guest handle. Try again.');
}
