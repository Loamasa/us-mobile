import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Image, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/config/firebase';
import SettingsDetailLayout from '@/components/settings/SettingsDetailLayout';
import EventAttendance from '@/features/events/EventAttendance';
import EventButton from '@/features/events/EventButton';
import EventComposer from '@/features/events/EventComposer';
import { eventClosesAt } from '@/features/events/eventPins';
import {
  answerEventRequest, cancelEvent, onEvent, onEventPhoto, onEventRequests, setEventPhoto, type Event,
} from '@/features/events/events';
import formatEventTime from '@/features/events/formatEventTime';
import pickEventPhoto from '@/features/events/pickEventPhoto';
import confirmDestructive from '@/lib/confirmDestructive';
import errorMessage from '@/lib/errorMessage';
import { onUserProfile } from '@/lib/firestore';

function Applicant({ userId, children }: { userId: string; children: ReactNode }) {
  const [name, setName] = useState('Applicant');

  useEffect(() => onUserProfile(userId, (profile) => {
    if (profile) setName(profile.handle ? `@${profile.handle}` : profile.displayName || 'Applicant');
  }), [userId]);

  return (
    <View className="flex-row flex-wrap items-center justify-between gap-2">
      <Text className="text-fog">{name}</Text>
      <View className="flex-row gap-2">{children}</View>
    </View>
  );
}

function HostControls({ event, userId, past, hasPhoto }: {
  event: Event;
  userId: string;
  past: boolean;
  hasPhoto: boolean;
}) {
  const router = useRouter();
  const [requests, setRequests] = useState<string[]>([]);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!past) return onEventRequests(event.id, setRequests, () => setError('Could not load join requests.'));
  }, [event.id, past]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (problem) {
      console.error('event update failed', problem);
      setError(errorMessage(problem, 'That did not work. Try again.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View className="gap-3">
      <Text className="font-semibold text-fog">You’re hosting</Text>
      <View className="flex-row flex-wrap gap-2">
        {!past && <EventButton label="Edit event" disabled={busy} onPress={() => setEditing(true)} />}
        <EventButton label={hasPhoto ? 'Change photo' : 'Add photo'} secondary disabled={busy}
          onPress={() => run(async () => {
            const image = await pickEventPhoto();
            if (image) await setEventPhoto(event.id, image);
          })} />
        {hasPhoto && (
          <EventButton label="Remove photo" secondary disabled={busy}
            onPress={() => run(() => setEventPhoto(event.id, null))} />
        )}
      </View>
      {!past && (event.admission === 'PRIVATE' || requests.length > 0) && (
        <Text className="text-sm text-fog/75">{requests.length ? 'Join requests' : 'No pending join requests'}</Text>
      )}
      {!past && requests.map((id) => (
        <Applicant key={id} userId={id}>
          <EventButton label="Decline" secondary disabled={busy}
            onPress={() => run(() => answerEventRequest(event.id, id, false))} />
          <EventButton label="Accept" disabled={busy}
            onPress={() => run(() => answerEventRequest(event.id, id, true))} />
        </Applicant>
      ))}
      {!!error && <Text accessibilityLiveRegion="polite" className="text-rose">{error}</Text>}
      <EventButton label="Cancel event" secondary disabled={busy}
        onPress={() => confirmDestructive('Cancel event?', 'It disappears for everyone, also those who joined.', 'Cancel event',
          () => run(async () => { await cancelEvent(event.id); router.back(); }))} />
      {editing && <EventComposer userId={userId} event={event} onClose={() => setEditing(false)} />}
    </View>
  );
}

function EventDetails({ eventId, userId }: { eventId: string; userId: string }) {
  const router = useRouter();
  // undefined while loading, null when it is gone or not readable
  const [event, setEvent] = useState<Event | null>();
  const [photo, setPhoto] = useState<string | null>(null);

  useEffect(() => onEvent(eventId, setEvent, () => setEvent(null)), [eventId]);
  useEffect(() => onEventPhoto(eventId, setPhoto, () => setPhoto(null)), [eventId]);

  if (event === undefined) return <ActivityIndicator accessibilityLabel="Loading event" />;
  if (event === null) return <Text className="px-2 text-fog/75">This event is no longer available.</Text>;

  const past = eventClosesAt(event) <= Date.now();
  const { location } = event;
  return (
    <View className="gap-4">
      {photo && (
        <Image source={{ uri: photo }} resizeMode="cover" accessibilityRole="image" accessibilityLabel="Event photo"
          className="aspect-video w-full rounded-2xl" />
      )}
      <Text accessibilityRole="header" className="text-2xl font-bold text-fog">{event.title}</Text>
      <View className="gap-1">
        <Text className="text-fog/80">{formatEventTime(event.startsAt.toDate())}</Text>
        <Text className="text-sm text-fog/70">
          {event.admission === 'OPEN' ? 'Open' : 'Private'} · {event.visible ? 'Visible' : 'Invisible'}
        </Text>
      </View>
      {!!event.details && <Text className="text-fog">{event.details}</Text>}
      {location && !past && (
        <EventButton label="Show on map" secondary onPress={() => router.navigate({
          pathname: '/(tabs)/map',
          params: {
            focusLat: String(location.latitude),
            focusLng: String(location.longitude),
            focusTs: String(Date.now()),
          },
        })} />
      )}
      {event.creatorId === userId
        ? <HostControls event={event} userId={userId} past={past} hasPhoto={!!photo} />
        : <EventAttendance event={event} userId={userId} past={past} />}
    </View>
  );
}

export default function EventScreen() {
  const { eventId } = useLocalSearchParams<{ eventId: string }>();
  const [userId, setUserId] = useState(auth.currentUser?.uid);

  useEffect(() => onAuthStateChanged(auth, (user) => setUserId(user?.uid)), []);

  return (
    <SettingsDetailLayout title="Event">
      {userId && <EventDetails key={`${userId}-${eventId}`} eventId={eventId} userId={userId} />}
    </SettingsDetailLayout>
  );
}
