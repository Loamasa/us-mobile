import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { auth } from '@/config/firebase';
import { onEventRequests, onEvents, type Event, type EventWhen } from '@/features/events/events';
import EventAttendance from '@/features/events/EventAttendance';
import EventButton from '@/features/events/EventButton';
import EventComposer from '@/features/events/EventComposer';
import { eventClosesAt } from '@/features/events/eventPins';
import useTabBarHeight from '@/components/ui/useTabBarHeight';
import formatEventTime from '@/features/events/formatEventTime';

function EventCard({ event, userId, past = false }: { event: Event; userId: string; past?: boolean }) {
  const router = useRouter();
  const [requests, setRequests] = useState(0);
  const isHost = event.creatorId === userId;

  useEffect(() => {
    if (isHost && !past) return onEventRequests(event.id, (ids) => setRequests(ids.length), () => setRequests(0));
  }, [event.id, isHost, past]);

  return (
    <View className={`rounded-2xl border border-glass-border bg-glass ${past ? 'opacity-70' : ''}`}>
      {/* Join sits beside this button, not inside it, so screen readers reach both. */}
      <Pressable accessibilityRole="button" accessibilityHint="Opens the event"
        onPress={() => router.push(`/event/${event.id}`)} className="gap-2.5 p-4 active:opacity-70">
        <Text className="text-lg font-bold text-fog">{event.title}</Text>
        <Text className="text-sm text-fog/80">{formatEventTime(event.startsAt.toDate())}</Text>
        <Text className="text-sm text-fog/70">
          {event.admission === 'OPEN' ? 'Open' : 'Private'} · {event.visible ? 'Visible' : 'Invisible'}
        </Text>
        {!!event.details && <Text numberOfLines={3} className="text-fog">{event.details}</Text>}
        {isHost && (
          <Text className="font-semibold text-fog">
            You’re hosting{requests ? ` · ${requests} join ${requests === 1 ? 'request' : 'requests'}` : ''}
          </Text>
        )}
      </Pressable>
      {!isHost && <EventAttendance event={event} userId={userId} past={past} className="px-4 pb-4" />}
    </View>
  );
}

const PAGE_SIZE = 25;

// Loads one page of events and a way to ask for the next page. `enabled` false
// keeps the listener closed (past events open only on request).
function useEventPage(userId: string, when: EventWhen, enabled: boolean, retry: number, now: number) {
  const [max, setMax] = useState(PAGE_SIZE);
  const [events, setEvents] = useState<Event[]>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    return onEvents(userId, when, max, setEvents, () => setFailed(true), now);
  }, [userId, when, max, enabled, retry, now]);

  return {
    events: events?.filter((event) => (eventClosesAt(event) > now) === (when === 'UPCOMING')),
    failed,
    clearFailed: () => setFailed(false),
    // A full page means there may be more.
    hasMore: !!events && events.length >= max,
    loadMore: () => setMax((previous) => previous + PAGE_SIZE),
  };
}

function EventsList({ userId }: { userId: string }) {
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const [create, setCreate] = useState(false);
  const [showPast, setShowPast] = useState(false);
  const [retry, setRetry] = useState(0);
  const [now, setNow] = useState(Date.now);
  const upcoming = useEventPage(userId, 'UPCOMING', true, retry, now);
  const past = useEventPage(userId, 'PAST', showPast, retry, now);
  const nextEvent = upcoming.events?.[0];
  const nextClose = nextEvent && eventClosesAt(nextEvent);

  useEffect(() => {
    if (nextClose === undefined) return;
    // Refresh both queries as the next event moves into Past.
    const delay = Math.min(Math.max(1, nextClose - Date.now()), 2_147_483_647);
    const timer = setTimeout(() => setNow(Date.now()), delay);
    return () => clearTimeout(timer);
  }, [nextClose, now]);

  return (
    <View className="flex-1 bg-void" style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center justify-between px-5 pb-3 pt-4">
        <Text className="text-2xl font-bold text-fog">Events</Text>
        <EventButton label="Create event" onPress={() => setCreate(true)} />
      </View>
      <FlatList
        data={upcoming.events ?? []}
        keyExtractor={(event) => event.id}
        renderItem={({ item }) => <EventCard event={item} userId={userId} />}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: tabBarHeight + 16, gap: 12 }}
        ListHeaderComponent={<Text className="font-semibold text-fog/75">Upcoming</Text>}
        ListEmptyComponent={upcoming.failed ? (
          <View className="gap-3">
            <Text className="text-fog">Could not load events.</Text>
            <EventButton label="Retry" secondary onPress={() => {
              upcoming.clearFailed();
              past.clearFailed();
              setRetry((previous) => previous + 1);
            }} />
          </View>
        ) : upcoming.events ? (
          <Text className="text-fog/75">No upcoming events.</Text>
        ) : (
          <ActivityIndicator accessibilityLabel="Loading events" />
        )}
        ListFooterComponent={(
          <View className="mt-3 gap-3">
            {upcoming.hasMore && <EventButton label="Show more" secondary onPress={upcoming.loadMore} />}
            <EventButton label={showPast ? 'Hide past events' : 'Show past events'} secondary
              onPress={() => setShowPast((previous) => !previous)} />
            {showPast && (
              <>
                <Text className="font-semibold text-fog/75">Past</Text>
                {past.failed && <Text className="text-fog">Could not load past events.</Text>}
                {past.events?.length === 0 && <Text className="text-fog/75">No past events.</Text>}
                {past.events?.map((event) => <EventCard key={event.id} event={event} userId={userId} past />)}
                {past.hasMore && <EventButton label="Show more" secondary onPress={past.loadMore} />}
              </>
            )}
          </View>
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
