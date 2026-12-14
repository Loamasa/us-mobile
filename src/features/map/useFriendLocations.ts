import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/config/firebase';
import { onFriends, onLocation, onUserProfile } from '@/lib/firestore';
import type { Friend, LocationPresence, UserProfile } from '@/types';

export interface FriendLocationData {
  location: LocationPresence;
  profile: UserProfile;
}

type FriendLocations = Record<string, FriendLocationData>;
type Snapshot = { friendLocations: FriendLocations; loading: boolean };

const EMPTY: Snapshot = { friendLocations: {}, loading: true };
const NOBODY: Snapshot = { friendLocations: {}, loading: false };

/** Opens the Firestore listeners for one user's friends. Returns the stop function. */
function watchFriendLocations(userId: string, publish: (next: Snapshot) => void): () => void {
  let current: Snapshot = EMPTY;
  const update = (patch: Partial<Snapshot>) => {
    current = { ...current, ...patch };
    publish(current);
  };

  const perFriendUnsubs = new Map<string, () => void>();
  const perFriendState = new Map<string, Partial<FriendLocationData>>();

  const commit = (friendId: string) => {
    const state = perFriendState.get(friendId);
    const next = { ...current.friendLocations };
    if (!state?.location || !state.profile) delete next[friendId];
    else next[friendId] = { location: state.location, profile: state.profile };
    update({ friendLocations: next });
  };

  const subscribeFriend = (friendId: string) => {
    const unsubProfile = onUserProfile(friendId, (profile) => {
      const s = perFriendState.get(friendId) ?? {};
      s.profile = profile ?? undefined;
      perFriendState.set(friendId, s);
      commit(friendId);
    });
    const unsubLocation = onLocation(friendId, (location) => {
      const s = perFriendState.get(friendId) ?? {};
      s.location = location ?? undefined;
      perFriendState.set(friendId, s);
      commit(friendId);
    });
    perFriendUnsubs.set(friendId, () => {
      unsubProfile();
      unsubLocation();
    });
  };

  const friendsUnsubscribe = onFriends(userId, (friends: Friend[]) => {
    const incoming = new Set(friends.map((f) => f.userId));

    for (const [id, unsub] of perFriendUnsubs.entries()) {
      if (!incoming.has(id)) {
        unsub();
        perFriendUnsubs.delete(id);
        perFriendState.delete(id);
        const next = { ...current.friendLocations };
        delete next[id];
        update({ friendLocations: next });
      }
    }

    for (const id of incoming) {
      if (!perFriendUnsubs.has(id)) subscribeFriend(id);
    }

    update({ loading: false });
  });

  return () => {
    friendsUnsubscribe();
    for (const unsub of perFriendUnsubs.values()) unsub();
    perFriendUnsubs.clear();
    perFriendState.clear();
  };
}

// The map tab, chats tab and an open chat all need this at once. They share one
// set of listeners per user instead of each opening their own.
const shared = new Map<
  string,
  { snapshot: Snapshot; users: Set<(next: Snapshot) => void>; stop: () => void }
>();

function acquire(userId: string, listener: (next: Snapshot) => void): () => void {
  let entry = shared.get(userId);
  if (!entry) {
    const created = {
      snapshot: EMPTY,
      users: new Set<(next: Snapshot) => void>(),
      stop: () => {},
    };
    shared.set(userId, created);
    created.stop = watchFriendLocations(userId, (next) => {
      created.snapshot = next;
      created.users.forEach((notify) => notify(next));
    });
    entry = created;
  }
  entry.users.add(listener);
  listener(entry.snapshot);
  return () => {
    entry.users.delete(listener);
    if (entry.users.size === 0) {
      entry.stop();
      shared.delete(userId);
    }
  };
}

/**
 * Subscribes to real-time friend locations + profiles.
 * Returns a map of userId -> { location, profile }.
 *
 * A friend only appears once both their profile AND location doc exist.
 * Location docs are written only when the friend is inside an active spot
 * (see useLocationTracking), so the presence of a doc implies visibility.
 */
export function useFriendLocations() {
  const [userId, setUserId] = useState<string | null>(
    auth.currentUser?.uid ?? null
  );
  const [snapshot, setSnapshot] = useState<Snapshot>(EMPTY);

  useEffect(() => {
    return onAuthStateChanged(auth, (user) => setUserId(user?.uid ?? null));
  }, []);

  useEffect(() => {
    if (!userId) {
      setSnapshot(NOBODY);
      return;
    }
    return acquire(userId, setSnapshot);
  }, [userId]);

  return snapshot;
}
