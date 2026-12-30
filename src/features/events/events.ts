import {
  addDoc, and, collection, deleteDoc, deleteField, doc, getDoc, limit, onSnapshot, or, orderBy, query, setDoc,
  Timestamp, updateDoc, where, writeBatch, type Unsubscribe,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import { EVENT_PIN_GRACE_MS, eventClosesAt } from './eventPins';

export type Admission = 'OPEN' | 'PRIVATE';
export type Attendance = 'JOINED' | 'PENDING' | 'DECLINED';

export interface EventLocation {
  latitude: number;
  longitude: number;
}

export interface EventDraft {
  title: string;
  details: string;
  startsAt: Date;
  admission: Admission;
  visible: boolean;
  /** Optional. An event with a location shows as a pin on the map. */
  location?: EventLocation;
}

export interface Event extends Omit<EventDraft, 'startsAt'> {
  id: string;
  creatorId: string;
  startsAt: Timestamp;
}

export async function createEvent(creatorId: string, draft: EventDraft, inviteHandles: string) {
  const handles = draft.visible ? [] : [...new Set(
    inviteHandles.toLowerCase().split(/[\s,]+/).filter(Boolean).map((handle) => handle.replace(/^@/, '')),
  )];
  if (!draft.visible && (handles.length === 0 || handles.length > 20)) {
    throw new Error('Enter 1 to 20 handles for an invisible event.');
  }
  if (handles.some((handle) => !/^[a-z0-9_][a-z0-9_.-]*$/.test(handle))) {
    throw new Error('Enter valid @handles separated by spaces or commas.');
  }
  const invitedIds = await Promise.all(handles.map(async (handle) => {
    const snapshot = await getDoc(doc(db, 'handles', handle));
    const userId = snapshot.data()?.userId;
    if (typeof userId !== 'string') throw new Error(`Handle @${handle} was not found.`);
    if (userId === creatorId) throw new Error('Remove your own handle from the invite list.');
    return userId;
  }));
  const { location, ...rest } = draft;
  await addDoc(collection(db, 'events'), {
    ...rest,
    // Firestore rejects `undefined`, so the key is only written when set.
    ...(location && { location: { latitude: location.latitude, longitude: location.longitude } }),
    creatorId,
    invitedIds: [...new Set(invitedIds)],
    startsAt: Timestamp.fromDate(draft.startsAt),
  });
}

/** Without `startsAt` the stored start time stays. Without `location` the map pin is removed. */
export function updateEvent(
  eventId: string,
  { title, details, admission, startsAt, location }: Omit<EventDraft, 'visible' | 'startsAt'> & { startsAt?: Date },
) {
  return updateDoc(doc(db, 'events', eventId), {
    title,
    details,
    admission,
    location: location ? { latitude: location.latitude, longitude: location.longitude } : deleteField(),
    ...(startsAt && { startsAt: Timestamp.fromDate(startsAt) }),
  });
}

/** One event, live. Null once it no longer exists; onError when it can't be read (also after a cancel). */
export function onEvent(
  eventId: string, onChange: (event: Event | null) => void, onError: () => void,
): Unsubscribe {
  return onSnapshot(doc(db, 'events', eventId), (snapshot) => {
    onChange(snapshot.exists() ? { ...snapshot.data(), id: snapshot.id } as Event : null);
  }, onError);
}

// Kept apart from the event so lists and the map don't download it.
const headerPhoto = (eventId: string) => doc(db, 'events', eventId, 'photos', 'header');

export function onEventPhoto(
  eventId: string, onChange: (image: string | null) => void, onError: () => void,
): Unsubscribe {
  return onSnapshot(headerPhoto(eventId), (snapshot) => onChange(snapshot.data()?.image ?? null), onError);
}

export function setEventPhoto(eventId: string, image: string | null) {
  return image === null ? deleteDoc(headerPhoto(eventId)) : setDoc(headerPhoto(eventId), { image });
}

export type EventWhen = 'UPCOMING' | 'PAST';

/**
 * UPCOMING = not started yet, or started less than EVENT_PIN_GRACE_MS ago (still
 * happening), soonest first. PAST = everything older, newest first. `max` is the
 * page size: the caller raises it to load more.
 */
export function onEvents(
  viewerId: string,
  when: EventWhen,
  max: number,
  onChange: (events: Event[]) => void,
  onError: () => void,
  nowMs = Date.now(),
): Unsubscribe {
  const upcoming = when === 'UPCOMING';
  const cutoff = Timestamp.fromMillis(nowMs - EVENT_PIN_GRACE_MS);
  // Needs the composite indexes on startsAt in firestore.indexes.json.
  const visibleEvents = query(
    collection(db, 'events'),
    and(
      or(
        where('visible', '==', true),
        where('creatorId', '==', viewerId),
        where('invitedIds', 'array-contains', viewerId),
      ),
      where('startsAt', upcoming ? '>' : '<=', cutoff),
    ),
    orderBy('startsAt', upcoming ? 'asc' : 'desc'),
    limit(max),
  );
  return onSnapshot(visibleEvents, (snapshot) => {
    const events = snapshot.docs.map((event) => ({ ...event.data(), id: event.id }) as Event);
    onChange(events);
  }, onError);
}

export function onAttendance(
  eventId: string, userId: string, onChange: (status: Attendance | null) => void, onError: () => void,
): Unsubscribe {
  return onSnapshot(doc(db, 'events', eventId, 'attendance', userId), (snapshot) => {
    onChange(snapshot.data()?.status ?? null);
  }, onError);
}

export function onEventRequests(
  eventId: string, onChange: (userIds: string[]) => void, onError: () => void,
): Unsubscribe {
  const pending = query(collection(db, 'events', eventId, 'attendance'), where('status', '==', 'PENDING'));
  return onSnapshot(pending, (snapshot) => onChange(snapshot.docs.map((request) => request.id)), onError);
}

export function joinEvent(event: Event, userId: string) {
  if (eventClosesAt(event) <= Date.now()) return Promise.reject(new Error('This event has ended.'));
  return setDoc(doc(db, 'events', event.id, 'attendance', userId), {
    status: event.admission === 'OPEN' ? 'JOINED' : 'PENDING',
  });
}

export function cancelEvent(eventId: string) {
  const batch = writeBatch(db);
  batch.delete(headerPhoto(eventId));
  batch.delete(doc(db, 'events', eventId));
  return batch.commit();
}

export function answerEventRequest(eventId: string, userId: string, accept: boolean) {
  return updateDoc(doc(db, 'events', eventId, 'attendance', userId), {
    status: accept ? 'JOINED' : 'DECLINED',
  });
}
