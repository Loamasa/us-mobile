import { useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/config/firebase';
import {
  updateLocation,
  deleteLocation,
  onFriends,
  onUserProfile,
  onUserSpots,
} from '@/lib/firestore';
import { toHex } from '@/features/e2ee/envelope';
import { useChatKeys } from '@/features/e2ee/useChatKeys';
import findContainingSpot from '@/features/spots/findContainingSpot';
import { MAP_DEFAULTS } from '@/config/constants';
import type { UserSpot } from '@/types';

/**
 * Watches the user's position and writes it to Firestore ONLY when the
 * user is inside one of their active spots. Outside any spot ("in transit"),
 * the location doc is deleted — friends see nothing.
 *
 * Respects ghost mode (globalLocationSharing): when off, tracking halts and
 * the location doc is removed. Called once from the map screen (the initial
 * tab, which stays mounted for the life of the tab navigator).
 */
export function useLocationTracking() {
  const subscriptionRef = useRef<Location.LocationSubscription | null>(null);
  const isTrackingRef = useRef(false);
  const isStartingRef = useRef(false);
  const reevaluateRef = useRef<() => void>(() => {});
  const spotsRef = useRef<UserSpot[]>([]);
  // The newest fix this session received. The OS "last known" position can be
  // hours old, so it is never published as if it were current.
  const lastFixRef = useRef<{ latitude: number; longitude: number } | null>(null);
  const [userId, setUserId] = useState<string | null>(
    auth.currentUser?.uid ?? null
  );

  const [friendIds, setFriendIds] = useState<string[]>([]);

  useEffect(() => {
    return onAuthStateChanged(auth, (user) => setUserId(user?.uid ?? null));
  }, []);

  useEffect(() => {
    setFriendIds([]);
    if (!userId) return;
    return onFriends(userId, (friends) => setFriendIds(friends.map((f) => f.userId)));
  }, [userId]);

  // Positions are sealed to current friends only. When that set changes (new
  // friend, removed friend, new key), re-seal right away instead of waiting
  // for the next tick.
  const { recipients } = useChatKeys(friendIds, userId);
  const recipientsRef = useRef(recipients);
  recipientsRef.current = recipients;
  const recipientsKey = Object.entries(recipients)
    .map(([id, key]) => `${id}:${toHex(key)}`)
    .sort()
    .join('|');
  useEffect(() => {
    reevaluateRef.current();
  }, [recipientsKey]);

  useEffect(() => {
    if (!userId) return;

    let disposed = false;
    let watchVersion = 0;
    let writeVersion = 0;
    // A previous session may have left a location document behind.
    let mayHaveLocation = true;
    let profileUnsubscribe: (() => void) | null = null;
    let spotsUnsubscribe: (() => void) | null = null;

    const clearPublishedLocation = async () => {
      if (!mayHaveLocation) return;
      mayHaveLocation = false;
      try {
        await deleteLocation(userId);
      } catch (error) {
        mayHaveLocation = true;
        console.warn('[location] could not clear location:', error);
      }
    };

    const publishIfInSpot = async (latitude: number, longitude: number) => {
      if (disposed || !isTrackingRef.current) return;
      const version = ++writeVersion;
      const spot = findContainingSpot(latitude, longitude, spotsRef.current);

      try {
        if (spot) {
          mayHaveLocation = true;
          await updateLocation(
            userId,
            {
              lat: latitude,
              lng: longitude,
              spot: {
                id: spot.id,
                name: spot.name,
                emoji: spot.emoji,
                center: {
                  latitude: spot.location.latitude,
                  longitude: spot.location.longitude,
                },
                radius: spot.radius,
              },
            },
            recipientsRef.current,
            () => !disposed && isTrackingRef.current && version === writeVersion,
          );
        } else {
          await clearPublishedLocation();
        }
      } catch (e) {
        console.warn('[location] publish failed:', e);
      }
    };

    const onFix = (latitude: number, longitude: number) => {
      if (disposed || !isTrackingRef.current) return;
      lastFixRef.current = { latitude, longitude };
      publishIfInSpot(latitude, longitude);
    };

    const startTracking = async () => {
      // Profile snapshots can arrive while the permission dialog is open; a
      // second watcher here would never be removed.
      if (subscriptionRef.current || isStartingRef.current) return;
      isStartingRef.current = true;
      isTrackingRef.current = true;
      const version = ++watchVersion;
      const isCurrent = () => !disposed && isTrackingRef.current && version === watchVersion;
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted' || !isCurrent()) return;

        const subscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            distanceInterval: MAP_DEFAULTS.locationDistanceInterval,
          },
          (loc) => { if (isCurrent()) onFix(loc.coords.latitude, loc.coords.longitude); }
        );
        // Ghost mode or sign-out happened while it was starting.
        if (!isCurrent()) {
          subscription.remove();
        } else {
          subscriptionRef.current = subscription;
          // A watcher with a distance filter can stay silent until you move, so
          // ask for one fresh fix to start from.
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })
            .then((loc) => {
              if (isCurrent() && !lastFixRef.current) onFix(loc.coords.latitude, loc.coords.longitude);
            })
            .catch(() => {});
        }
      } catch (error) {
        if (isCurrent()) console.warn('[location] could not start tracking:', error);
      } finally {
        if (!disposed && version === watchVersion) isStartingRef.current = false;
      }
    };

    const stopTracking = () => {
      watchVersion++;
      writeVersion++;
      isStartingRef.current = false;
      isTrackingRef.current = false;
      lastFixRef.current = null;
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
      void clearPublishedLocation();
    };

    profileUnsubscribe = onUserProfile(userId, (profile) => {
      if (!profile) return;
      if (profile.settings.globalLocationSharing) {
        startTracking();
      } else {
        stopTracking();
      }
    });

    const reevaluateAtLastPosition = () => {
      const fix = lastFixRef.current;
      if (fix && subscriptionRef.current && isTrackingRef.current) {
        publishIfInSpot(fix.latitude, fix.longitude);
      }
    };

    reevaluateRef.current = reevaluateAtLastPosition;

    spotsUnsubscribe = onUserSpots(userId, (spots) => {
      spotsRef.current = spots;
      // Re-evaluate publish state when spots change (added/removed/toggled)
      reevaluateAtLastPosition();
    });

    // Spot schedules open/close with the clock, not with movement — re-check
    // every minute so a window expiring at e.g. 17:00 unpublishes the user
    // even when they haven't moved.
    const scheduleTick = setInterval(reevaluateAtLastPosition, 60_000);

    return () => {
      disposed = true;
      reevaluateRef.current = () => {};
      lastFixRef.current = null;
      spotsRef.current = [];
      clearInterval(scheduleTick);
      profileUnsubscribe?.();
      spotsUnsubscribe?.();
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
      isStartingRef.current = false;
      isTrackingRef.current = false;
    };
  }, [userId]);
}
