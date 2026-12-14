import { View, Text } from 'react-native';
// Resolves to the dev shim on web via metro.config.js.
import { Marker } from 'react-native-maps';
import { COLORS } from '@/config/constants';
import type { Event, EventLocation } from './events';

interface EventMarkerProps {
  event: Event & { location: EventLocation };
  onPress: (event: Event) => void;
}

/** Mint calendar disc with a date pill, so events read differently from rose gatherings. */
export default function EventMarker({ event, onPress }: EventMarkerProps) {
  const date = event.startsAt.toDate().toLocaleDateString([], { day: 'numeric', month: 'short' });

  return (
    <Marker
      coordinate={event.location}
      anchor={{ x: 0.5, y: 0.5 }}
      onPress={() => onPress(event)}
    >
      <View collapsable={false} style={{ width: 110, height: 120, alignItems: 'center', justifyContent: 'center' }}>
        <View
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            width: 50,
            height: 50,
            borderRadius: 25,
            backgroundColor: 'rgba(0,224,150,0.25)',
            borderWidth: 1.5,
            borderColor: COLORS.mint,
          }}
        >
          <Text style={{ fontSize: 22 }}>📅</Text>
        </View>
        <View
          style={{
            marginTop: 3,
            backgroundColor: COLORS.mint,
            borderRadius: 8,
            paddingHorizontal: 6,
            paddingVertical: 2,
          }}
        >
          <Text style={{ color: '#0F1115', fontSize: 8, fontWeight: '800', letterSpacing: 0.5 }}>
            {date.toUpperCase()}
          </Text>
        </View>
      </View>
    </Marker>
  );
}
