import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import EventButton from './EventButton';
import { joinEvent, onAttendance, type Attendance, type Event } from './events';

interface EventAttendanceProps {
  event: Event;
  userId: string;
  past: boolean;
  className?: string;
}

/** A guest's side of an event: the Join button, or where their request stands. */
export default function EventAttendance({ event, userId, past, className = '' }: EventAttendanceProps) {
  const [attendance, setAttendance] = useState<Attendance | null>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(
    () => onAttendance(event.id, userId, setAttendance, () => setError('Could not load attendance.')),
    [event.id, userId],
  );

  async function join() {
    setBusy(true);
    setError('');
    try {
      await joinEvent(event, userId);
    } catch {
      setError('Could not update attendance. Try again.');
    } finally {
      setBusy(false);
    }
  }

  const canJoin = attendance === null && !past;
  if (!canJoin && !attendance && !error) return null;
  return (
    <View className={`gap-2.5 ${className}`}>
      {canJoin && (
        <EventButton label={event.admission === 'OPEN' ? 'Join' : 'Request to join'} disabled={busy} onPress={join} />
      )}
      {!!attendance && (
        <Text accessibilityLiveRegion="polite" className="font-semibold text-fog">
          {{ JOINED: 'Joined', PENDING: 'Request pending', DECLINED: 'Request declined' }[attendance]}
        </Text>
      )}
      {!!error && <Text accessibilityLiveRegion="polite" className="text-rose">{error}</Text>}
    </View>
  );
}
