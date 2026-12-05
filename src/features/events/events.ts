import {
  addDoc, collection, doc, getDoc, onSnapshot, or, query, setDoc, Timestamp,
  updateDoc, where, type Unsubscribe,
} from 'firebase/firestore';
import { db } from '@/config/firebase';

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

export function onEvents(
  viewerId: string,
  onChange: (events: Event[]) => void,
  onError: () => void,
): Unsubscribe {
  const visibleEvents = query(collection(db, 'events'), or(
    where('visible', '==', true),
    where('creatorId', '==', viewerId),
    where('invitedIds', 'array-contains', viewerId),
  ));
  return onSnapshot(visibleEvents, (snapshot) => {
    const events = snapshot.docs.map((event) => ({ ...event.data(), id: event.id }) as Event);
    onChange(events.sort((a, b) => a.startsAt.toMillis() - b.startsAt.toMillis()));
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
  return setDoc(doc(db, 'events', event.id, 'attendance', userId), {
    status: event.admission === 'OPEN' ? 'JOINED' : 'PENDING',
  });
}

export function answerEventRequest(eventId: string, userId: string, accept: boolean) {
  return updateDoc(doc(db, 'events', eventId, 'attendance', userId), {
    status: accept ? 'JOINED' : 'DECLINED',
  });
}
