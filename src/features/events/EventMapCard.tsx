import { Pressable, Text, View } from 'react-native';
import type { Event } from './events';
import formatEventTime from './formatEventTime';
import useTabBarHeight from '@/components/ui/useTabBarHeight';

interface EventMapCardProps {
  event: Event;
  onClose: () => void;
  /** Join, edit and manage requests live on the event page. */
  onOpenEvent: () => void;
}

/** Bottom card for a tapped event pin. */
export default function EventMapCard({ event, onClose, onOpenEvent }: EventMapCardProps) {
  const tabBarHeight = useTabBarHeight();
  return (
    <View
      pointerEvents="box-none"
      className="absolute inset-x-4 z-[60] items-center"
      style={{ bottom: tabBarHeight + 16 }}
    >
      <View className="w-full max-w-[380px] gap-2 rounded-2xl border border-mint/30 bg-void/90 p-4">
        <View className="flex-row items-start justify-between gap-3">
          <Text className="flex-1 text-base font-extrabold text-mint">{event.title}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose}>
            <Text className="text-fog/70">✕</Text>
          </Pressable>
        </View>
        <Text className="text-sm text-fog/80">{formatEventTime(event.startsAt.toDate())}</Text>
        <Text className="text-sm text-fog/70">
          {event.admission === 'OPEN' ? 'Open' : 'Private'} · {event.visible ? 'Visible' : 'Invisible'}
        </Text>
        {!!event.details && <Text numberOfLines={3} className="text-fog">{event.details}</Text>}
        <Pressable accessibilityRole="button" onPress={onOpenEvent} className="self-start rounded-xl bg-signal px-4 py-2.5">
          <Text className="font-semibold text-fog">Open event</Text>
        </Pressable>
      </View>
    </View>
  );
}
