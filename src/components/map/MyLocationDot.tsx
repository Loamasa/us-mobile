import { Platform, View } from 'react-native';
import { Marker } from 'react-native-maps';
import { COLORS } from '@/config/constants';

interface MyLocationDotProps {
  position: { lat: number; lng: number } | null;
}

/**
 * The user's own position as a dot. The OSM shim (web + Android) ignores
 * showsUserLocation, so we draw it ourselves. iOS keeps the built-in layer
 * (a custom marker there would hit the Fabric clipping bug).
 */
export default function MyLocationDot({ position }: MyLocationDotProps) {
  if (Platform.OS === 'ios' || !position) return null;
  return (
    <Marker
      coordinate={{ latitude: position.lat, longitude: position.lng }}
      anchor={{ x: 0.5, y: 0.5 }}
    >
      <View
        style={{
          width: 14,
          height: 14,
          borderRadius: 7,
          backgroundColor: COLORS.signal,
          borderWidth: 2,
          borderColor: '#fff',
        }}
      />
    </Marker>
  );
}
