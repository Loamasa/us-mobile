import { useState } from 'react';
import {
  KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import searchPlace from '@/features/spots/searchPlace';
import EventButton from './EventButton';
import EventLocationPicker from './EventLocationPicker';
import { createEvent, updateEvent, type Admission, type Event, type EventLocation } from './events';
import { parseEventTime, toEventTimeInput } from './eventTime';
import formatEventTime from './formatEventTime';

const inputStyle = 'rounded-xl border border-glass-border bg-glass px-3 py-3 text-fog';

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

interface EventComposerProps {
  userId: string;
  /** The event to edit. Without it the form creates a new one. */
  event?: Event;
  onClose: () => void;
}

/** Create event form, also used to edit. Visibility and invites are fixed once published. */
export default function EventComposer({ userId, event, onClose }: EventComposerProps) {
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState(event?.title ?? '');
  const [details, setDetails] = useState(event?.details ?? '');
  const [originalTime] = useState(() => event && toEventTimeInput(event.startsAt.toDate()));
  const [time, setTime] = useState(() => originalTime ?? toEventTimeInput(new Date(Date.now() + 60 * 60 * 1000)));
  const [admission, setAdmission] = useState<Admission>(event?.admission ?? 'OPEN');
  const [visible, setVisible] = useState(true);
  const [inviteHandles, setInviteHandles] = useState('');
  const [address, setAddress] = useState('');
  const [location, setLocation] = useState<EventLocation | undefined>(event?.location);
  // What the pin was found by; null when it was picked on the map.
  const [pinLabel, setPinLabel] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function findAddress() {
    setSearching(true);
    setError('');
    try {
      const place = await searchPlace(address);
      if (place) {
        setLocation({ latitude: place.lat, longitude: place.lng });
        setPinLabel(place.label ?? address.trim());
      }
      else setError('No match for that address. Try another, or pick the spot on the map.');
    } catch {
      setError('Could not search for that address. Check your connection, or pick the spot on the map.');
    } finally {
      setSearching(false);
    }
  }

  // Android: the date dialog, then the time dialog. Cancelling either keeps the old time.
  function pickStart() {
    const current = parseEventTime(time) ?? new Date();
    DateTimePickerAndroid.open({
      value: current,
      mode: 'date',
      minimumDate: new Date(),
      onValueChange: (_event, day) => DateTimePickerAndroid.open({
        value: day,
        mode: 'time',
        onValueChange: (_timeEvent, at) => setTime(toEventTimeInput(at)),
      }),
    });
  }

  async function submit() {
    const startsAt = parseEventTime(time);
    if (!title.trim()) { setError('Enter an event name.'); return; }
    // An unchanged start time stays as it is, so a running event can be edited.
    const sameTime = time === originalTime;
    if (!startsAt || (!sameTime && startsAt.getTime() <= Date.now())) {
      setError(Platform.OS === 'android'
        ? 'Pick a start time in the future.'
        : 'Enter a future date and time in YYYY-MM-DD HH:MM format.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const fields = { title: title.trim(), details: details.trim(), admission, location };
      if (event) await updateEvent(event.id, sameTime ? fields : { ...fields, startsAt });
      else await createEvent(userId, { ...fields, startsAt, visible }, inviteHandles);
      onClose();
    } catch (problem) {
      setError(problem instanceof Error && problem.name === 'Error'
        ? problem.message : `Could not ${event ? 'save' : 'create'} the event. Try again.`);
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
            <Text className="text-xl font-bold text-fog">{event ? 'Edit event' : 'Create event'}</Text>
            <EventButton label="Cancel" secondary disabled={saving} onPress={onClose} />
          </View>
          <TextInput accessibilityLabel="Event name" value={title} onChangeText={setTitle}
            placeholder="Event name" placeholderTextColor="#9CA3AF" maxLength={80} className={inputStyle} />
          <TextInput accessibilityLabel="Details" value={details} onChangeText={setDetails}
            placeholder="Details (optional)" placeholderTextColor="#9CA3AF" maxLength={600}
            multiline className={inputStyle} />
          {Platform.OS === 'android' ? (
            <>
              <Text className="font-semibold text-fog">Starts</Text>
              <EventButton label={formatEventTime(parseEventTime(time) ?? new Date())} secondary onPress={pickStart} />
            </>
          ) : (
            <>
              <Text className="text-sm text-fog/75">Start time (local) · YYYY-MM-DD HH:MM</Text>
              <TextInput accessibilityLabel="Start time" value={time} onChangeText={setTime}
                placeholder="YYYY-MM-DD HH:MM" placeholderTextColor="#9CA3AF"
                autoCorrect={false} maxLength={16} className={inputStyle} />
            </>
          )}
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
              <Text className="flex-1 text-sm text-fog/75" numberOfLines={2}>
                {pinLabel ? `Pin set: ${pinLabel}` : 'Pin set on the map'}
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
          {!event && (
            <>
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
            </>
          )}
          {!!error && <Text accessibilityLiveRegion="polite" className="text-rose">{error}</Text>}
          <EventButton label={event ? (saving ? 'Saving…' : 'Save changes') : (saving ? 'Creating…' : 'Create event')} disabled={saving} onPress={submit} />
        </ScrollView>
      </KeyboardAvoidingView>
      {picking && (
        <EventLocationPicker
          initial={location}
          onCancel={() => setPicking(false)}
          onConfirm={(picked) => { setLocation(picked); setPinLabel(null); setPicking(false); }}
        />
      )}
    </Modal>
  );
}
