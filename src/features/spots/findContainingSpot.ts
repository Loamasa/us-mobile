import { haversineDistance } from '../../utils/distance';
import { isSpotActiveNow } from './spotSchedule';
import type { UserSpot } from '@/types';

/**
 * The first active spot whose circle contains the point (edge included), or
 * null. This decides whether the user's position is shared with friends.
 */
export default function findContainingSpot(
  lat: number,
  lng: number,
  spots: UserSpot[],
  now: Date = new Date()
): UserSpot | null {
  for (const spot of spots) {
    if (!isSpotActiveNow(spot, now)) continue;
    const dist = haversineDistance(lat, lng, spot.location.latitude, spot.location.longitude);
    if (dist <= spot.radius) return spot;
  }
  return null;
}
