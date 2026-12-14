import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppMap from '@/components/map/AppMap';
import MapMarker from '@/components/map/MapMarker';
import { COLORS, MAP_DEFAULTS } from '@/config/constants';
import type { EventLocation } from './events';

interface EventLocationPickerProps {
  /** Pin to start from, e.g. the searched address. */
  initial?: EventLocation;
  onConfirm: (location: EventLocation) => void;
  onCancel: () => void;
}

/** Full-screen map: tap to drop the event pin, then confirm. */
export default function EventLocationPicker({ initial, onConfirm, onCancel }: EventLocationPickerProps) {
  const insets = useSafeAreaInsets();
  const [pin, setPin] = useState<EventLocation | undefined>(initial);
  const region = initial
    ? { ...initial, latitudeDelta: 0.01, longitudeDelta: 0.01 }
    : MAP_DEFAULTS.initialRegion;

  return (
    <Modal visible animationType="slide" onRequestClose={onCancel}>
      <View className="flex-1 bg-void">
        <AppMap
          style={{ flex: 1 }}
          initialRegion={region}
          onPress={(e) => {
            const { latitude, longitude } = e.nativeEvent.coordinate;
            setPin({ latitude, longitude });
          }}
        >
          {pin && (
            <MapMarker coordinate={pin}>
              <View
                collapsable={false}
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 10,
                  backgroundColor: COLORS.mint,
                  borderWidth: 2,
                  borderColor: COLORS.fog,
                }}
              />
            </MapMarker>
          )}
        </AppMap>
        <View
          pointerEvents="box-none"
          className="absolute inset-x-0 gap-3 px-5"
          style={{ bottom: insets.bottom + 20 }}
        >
          <Text className="self-center rounded-xl bg-void/80 px-3 py-1.5 text-fog">
            {pin ? 'Tap again to move the pin' : 'Tap the map to place the event'}
          </Text>
          <View className="flex-row justify-center gap-3">
            <Pressable accessibilityRole="button" onPress={onCancel} className="rounded-xl bg-glass px-5 py-3">
              <Text className="font-semibold text-fog">Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={!pin}
              onPress={() => pin && onConfirm(pin)}
              className={`rounded-xl bg-signal px-5 py-3 ${pin ? '' : 'opacity-50'}`}
            >
              <Text className="font-semibold text-fog">Use this location</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
