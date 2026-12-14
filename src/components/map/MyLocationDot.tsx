import { View } from 'react-native';
import MapMarker from '@/components/map/MapMarker';
import { COLORS } from '@/config/constants';

interface MyLocationDotProps {
  position: { lat: number; lng: number } | null;
}

/**
 * The user's own position as a dot, drawn from the app's own location fix
 * so ghost mode hides it like everything else.
 */
export default function MyLocationDot({ position }: MyLocationDotProps) {
  if (!position) return null;
  return (
    <MapMarker
      coordinate={{ latitude: position.lat, longitude: position.lng }}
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
    </MapMarker>
  );
}
