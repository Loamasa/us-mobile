/** How long after its start an event stays on the map. */
export const EVENT_PIN_GRACE_MS = 3 * 60 * 60 * 1000;

interface PinnableEvent {
  location?: { latitude: number; longitude: number };
  startsAt: { toMillis(): number };
}

type Located<T extends PinnableEvent> = T & { location: NonNullable<T['location']> };

/** Events that have a location and have not ended yet, ready to render as map pins. */
export default function eventPins<T extends PinnableEvent>(events: T[], nowMs: number): Located<T>[] {
  return events.filter(
    (event): event is Located<T> =>
      !!event.location && event.startsAt.toMillis() + EVENT_PIN_GRACE_MS > nowMs
  );
}
