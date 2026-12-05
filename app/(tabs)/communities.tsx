import { useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable,
  ScrollView, Text, TextInput, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { auth } from '@/config/firebase';
import { onUserProfile } from '@/lib/firestore';
import {
  answerEventRequest, createEvent, joinEvent, onAttendance, onEventRequests, onEvents,
  type Admission, type Attendance, type Event, type EventLocation,
} from '@/features/events/events';
import EventLocationPicker from '@/features/events/EventLocationPicker';
import searchPlace from '@/features/spots/searchPlace';

const inputStyle = 'rounded-xl border border-glass-border bg-glass px-3 py-3 text-fog';

function EventButton({
  label, onPress, disabled = false, secondary = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      className={`self-start rounded-xl px-4 py-2.5 ${secondary ? 'bg-glass' : 'bg-signal'} ${disabled ? 'opacity-50' : ''}`}
    >
      <Text className="font-semibold text-fog">{label}</Text>
    </Pressable>
  );
}

function Option({
  label, selected, onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={`rounded-xl border px-4 py-2 ${selected ? 'border-signal bg-signal/20' : 'border-glass-border bg-glass'}`}
    >
      <Text className="font-semibold text-fog">{label}</Text>
    </Pressable>
  );
}

function defaultEventTime() {
  const hourAhead = new Date(Date.now() + 60 * 60 * 1000);
  const local = new Date(hourAhead.getTime() - hourAhead.getTimezoneOffset() * 60 * 1000);
  return local.toISOString().slice(0, 16).replace('T', ' ');
}

function parseEventTime(input: string): Date | null {
  const match = input.trim().match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/);
  if (!match) return null;
  const [year, month, day, hour, minute] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day, hour, minute);
  return date.getFullYear() === year && date.getMonth() === month - 1
    && date.getDate() === day && date.getHours() === hour && date.getMinutes() === minute
    ? date : null;
}

function EventComposer({ userId, onClose }: { userId: string; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [time, setTime] = useState(defaultEventTime);
  const [admission, setAdmission] = useState<Admission>('OPEN');
  const [visible, setVisible] = useState(true);
  const [inviteHandles, setInviteHandles] = useState('');
  const [address, setAddress] = useState('');
  const [location, setLocation] = useState<EventLocation>();
  const [searching, setSearching] = useState(false);
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function findAddress() {
    setSearching(true);
    setError('');
    try {
      const place = await searchPlace(address);
      if (place) setLocation({ latitude: place.lat, longitude: place.lng });
      else setError('No match for that address. Try another, or pick the spot on the map.');
    } catch {
      setError('Could not search for that address. Check your connection, or pick the spot on the map.');
    } finally {
      setSearching(false);
    }
  }

  async function submit() {
    const startsAt = parseEventTime(time);
    if (!title.trim()) { setError('Enter an event name.'); return; }
    if (!startsAt || startsAt.getTime() <= Date.now()) {
      setError('Enter a future date and time in YYYY-MM-DD HH:MM format.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await createEvent(userId, { title: title.trim(), details: details.trim(), startsAt, admission, visible, location }, inviteHandles);
      onClose();
    } catch (problem) {
      setError(problem instanceof Error && problem.name === 'Error'
        ? problem.message : 'Could not create the event. Try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      visible
      transparent
      onRequestClose={() => { if (!saving) onClose(); }}
      animationType={Platform.OS === 'web' ? 'none' : 'slide'}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 justify-end bg-black/60"
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          className="max-h-[90%] grow-0 rounded-t-3xl border-t border-glass-border bg-void"
          contentContainerStyle={{ padding: 20, paddingBottom: 20 + insets.bottom, gap: 12 }}
        >
          <View className="flex-row items-center justify-between">
            <Text className="text-xl font-bold text-fog">Create event</Text>
            <EventButton label="Cancel" secondary disabled={saving} onPress={onClose} />
          </View>
          <TextInput accessibilityLabel="Event name" value={title} onChangeText={setTitle}
            placeholder="Event name" placeholderTextColor="#9CA3AF" maxLength={80} className={inputStyle} />
          <TextInput accessibilityLabel="Details" value={details} onChangeText={setDetails}
            placeholder="Details (optional)" placeholderTextColor="#9CA3AF" maxLength={600}
            multiline className={inputStyle} />
          <Text className="text-sm text-fog/75">Start time (local) · YYYY-MM-DD HH:MM</Text>
          <TextInput accessibilityLabel="Start time" value={time} onChangeText={setTime}
            placeholder="YYYY-MM-DD HH:MM" placeholderTextColor="#9CA3AF"
            autoCorrect={false} maxLength={16} className={inputStyle} />
          <Text className="font-semibold text-fog">Location (optional)</Text>
          <TextInput accessibilityLabel="Address" value={address} onChangeText={setAddress}
            placeholder="Address or place" placeholderTextColor="#9CA3AF" maxLength={200}
            returnKeyType="search" onSubmitEditing={findAddress} className={inputStyle} />
          <View className="flex-row gap-2">
            <EventButton label={searching ? 'Searching…' : 'Find address'} secondary
              disabled={searching || !address.trim()} onPress={findAddress} />
            <EventButton label="Pick on map" secondary onPress={() => setPicking(true)} />
          </View>
          {location && (
            <View className="flex-row items-center justify-between gap-2">
              <Text className="text-sm text-fog/75">
                Pin set at {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
              </Text>
              <EventButton label="Remove" secondary onPress={() => setLocation(undefined)} />
            </View>
          )}
          <Text className="font-semibold text-fog">Who can join</Text>
          <View className="flex-row gap-2">
            <Option label="Open" selected={admission === 'OPEN'} onPress={() => setAdmission('OPEN')} />
            <Option label="Private" selected={admission === 'PRIVATE'} onPress={() => setAdmission('PRIVATE')} />
          </View>
          <Text className="text-sm text-fog/75">
            {admission === 'OPEN' ? 'Anyone who sees the event can join.' : 'You approve each request to join.'}
          </Text>
          <Text className="font-semibold text-fog">Who can see it</Text>
          <View className="flex-row gap-2">
            <Option label="Visible" selected={visible} onPress={() => setVisible(true)} />
            <Option label="Invisible" selected={!visible} onPress={() => setVisible(false)} />
          </View>
          <Text className="text-sm text-fog/75">
            {visible ? 'Anyone signed in can see the event.' : 'Only you and the people you invite can see it.'}
          </Text>
          {!visible && (
            <TextInput accessibilityLabel="Invite by handle" placeholder="@handle, @handle"
              placeholderTextColor="#9CA3AF" value={inviteHandles} onChangeText={setInviteHandles}
              autoCorrect={false} autoCapitalize="none" maxLength={800} className={inputStyle} />
          )}
          {!!error && <Text accessibilityLiveRegion="polite" className="text-rose">{error}</Text>}
          <EventButton label={saving ? 'Creating…' : 'Create event'} disabled={saving} onPress={submit} />
        </ScrollView>
      </KeyboardAvoidingView>
      {picking && (
        <EventLocationPicker
          initial={location}
          onCancel={() => setPicking(false)}
          onConfirm={(picked) => { setLocation(picked); setPicking(false); }}
        />
      )}
    </Modal>
  );
}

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

function EventCard({ event, userId }: { event: Event; userId: string }) {
  const [attendance, setAttendance] = useState<Attendance | null>();
  const [requests, setRequests] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const isHost = event.creatorId === userId;

  useEffect(() => {
    const failed = () => setError('Could not load attendance.');
    return isHost
      ? onEventRequests(event.id, setRequests, failed)
      : onAttendance(event.id, userId, setAttendance, failed);
  }, [event.id, isHost, userId]);

  async function changeAttendance(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch {
      setError('Could not update attendance. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View className="gap-2.5 rounded-2xl border border-glass-border bg-glass p-4">
      <Text className="text-lg font-bold text-fog">{event.title}</Text>
      <Text className="text-sm text-fog/80">{event.startsAt.toDate().toLocaleString()}</Text>
      <Text className="text-sm text-fog/70">
        {event.admission === 'OPEN' ? 'Open' : 'Private'} · {event.visible ? 'Visible' : 'Invisible'}
      </Text>
      {!!event.details && <Text className="text-fog">{event.details}</Text>}
      {isHost ? (
        <>
          <Text className="font-semibold text-fog">You’re hosting</Text>
          {event.admission === 'PRIVATE' && (
            <Text className="text-sm text-fog/75">{requests.length ? 'Join requests' : 'No pending join requests'}</Text>
          )}
          {requests.map((id) => (
            <Applicant key={id} userId={id}>
              <EventButton label="Decline" secondary disabled={busy}
                onPress={() => changeAttendance(() => answerEventRequest(event.id, id, false))} />
              <EventButton label="Accept" disabled={busy}
                onPress={() => changeAttendance(() => answerEventRequest(event.id, id, true))} />
            </Applicant>
          ))}
        </>
      ) : attendance === null ? (
        <EventButton label={event.admission === 'OPEN' ? 'Join' : 'Request to join'}
          disabled={busy} onPress={() => changeAttendance(() => joinEvent(event, userId))} />
      ) : attendance ? (
        <Text accessibilityLiveRegion="polite" className="font-semibold text-fog">
          {{ JOINED: 'Joined', PENDING: 'Request pending', DECLINED: 'Request declined' }[attendance]}
        </Text>
      ) : null}
      {!!error && <Text accessibilityLiveRegion="polite" className="text-rose">{error}</Text>}
    </View>
  );
}

function EventsList({ userId }: { userId: string }) {
  const insets = useSafeAreaInsets();
  const [events, setEvents] = useState<Event[]>();
  const [create, setCreate] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => onEvents(userId, setEvents, () => setLoadError(true)), [userId, retry]);

  return (
    <View className="flex-1 bg-void" style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center justify-between px-5 pb-3 pt-4">
        <Text className="text-2xl font-bold text-fog">Events</Text>
        <EventButton label="Create event" onPress={() => setCreate(true)} />
      </View>
      <FlatList
        data={events ?? []}
        keyExtractor={(event) => event.id}
        renderItem={({ item }) => <EventCard event={item} userId={userId} />}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 88, gap: 12 }}
        ListEmptyComponent={loadError ? (
          <View className="gap-3">
            <Text className="text-fog">Could not load events.</Text>
            <EventButton label="Retry" secondary onPress={() => {
              setLoadError(false);
              setRetry((previous) => previous + 1);
            }} />
          </View>
        ) : events ? (
          <Text className="text-fog/75">No events yet.</Text>
        ) : (
          <ActivityIndicator accessibilityLabel="Loading events" />
        )}
      />
      {create && <EventComposer userId={userId} onClose={() => setCreate(false)} />}
    </View>
  );
}

export default function CommunitiesScreen() {
  const [userId, setUserId] = useState(auth.currentUser?.uid);

  useEffect(() => onAuthStateChanged(auth, (user) => setUserId(user?.uid)), []);

  return userId ? <EventsList key={userId} userId={userId} /> : <View className="flex-1 bg-void" />;
}
