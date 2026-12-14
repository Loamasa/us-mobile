import { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { ComponentProps, ReactNode, Ref } from 'react';
import { Text, View } from 'react-native';
import type { LayoutChangeEvent, NativeSyntheticEvent, StyleProp, ViewStyle } from 'react-native';
import { Asset } from 'expo-asset';
import { Camera, LogManager, Map } from '@maplibre/maplibre-react-native';
import type { CameraRef, InitialViewState, PressEvent } from '@maplibre/maplibre-react-native';
import OFFLINE_MAP_STYLE from '@/config/mapStyle.json';
import { insideBounds, zoomForRegion } from '@/features/map/mapCamera';
import MapPressGuard from './MapPressGuard';
import type { AppMapHandle, MapPressEvent, MapRegion } from '@/types';

interface AppMapProps {
  ref?: Ref<AppMapHandle>;
  style?: StyleProp<ViewStyle>;
  /** Camera on first render. Later moves go through ref.animateToRegion. */
  initialRegion: MapRegion;
  onPress?: (event: MapPressEvent) => void;
  onLongPress?: (event: MapPressEvent) => void;
  /** Extra space under the OpenStreetMap credit, e.g. for a floating tab bar. */
  attributionBottom?: number;
  children?: ReactNode;
}

type MapStyle = ComponentProps<typeof Map>['mapStyle'];

const { protomaps } = OFFLINE_MAP_STYLE.sources;
// Background only: if the map file cannot be opened, markers still work.
const BLANK_STYLE = {
  ...OFFLINE_MAP_STYLE,
  sources: {},
  layers: OFFLINE_MAP_STYLE.layers.slice(0, 1),
} as unknown as MapStyle;

// MapLibre reads the map file in byte ranges. That works for file:// but not
// asset:// ("Error decompressing PMTiles metadata"), so expo-asset copies the
// bundled file to the app's cache once and the style points there.
let loadedStyle: MapStyle | null = null;
let styleRequest: Promise<MapStyle> | null = null;
function loadMapStyle(): Promise<MapStyle> {
  styleRequest ??= Asset.loadAsync(require('../../../assets/maps/malmo.pmtiles'))
    .then(([file]) => {
      loadedStyle = {
        ...OFFLINE_MAP_STYLE,
        sources: { protomaps: { ...protomaps, url: `pmtiles://${file.localUri}` } },
      } as unknown as MapStyle;
      return loadedStyle;
    })
    .catch(() => {
      styleRequest = null; // try again on the next map
      return BLANK_STYLE;
    });
  return styleRequest;
}

// World-zoom labels in other scripts have no font in the APK (scripts/build-map.cjs).
// MapLibre skips those letters; keep that expected miss out of the console.
LogManager.onLog(({ message }) => message.includes('Failed to load glyph range'));

const DEFAULT_ANIMATION_MS = 500;
// A map tap this soon after a marker tap belongs to the marker.
const MARKER_PRESS_WINDOW_MS = 350;

const toPressEvent = (e: NativeSyntheticEvent<PressEvent>): MapPressEvent => {
  const [longitude, latitude] = e.nativeEvent.lngLat;
  return { nativeEvent: { coordinate: { latitude, longitude } } };
};

/**
 * The app's map, drawn by MapLibre from the Malmö map file, fonts and icons
 * inside the APK (scripts/build-map.cjs), so browsing sends no requests.
 * Keeps the small region-based API the screens were written against; the web
 * dev build swaps in src/dev/fakeMaps.tsx via AppMap.web.tsx.
 */
export default function AppMap({
  ref,
  style,
  initialRegion,
  onPress,
  onLongPress,
  attributionBottom = 8,
  children,
}: AppMapProps) {
  const cameraRef = useRef<CameraRef>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const lastMarkerPressRef = useRef(0);
  // Frozen when the map first draws: like initialRegion before, later prop
  // changes never move the camera (screens call animateToRegion for that).
  const initialViewRef = useRef<InitialViewState | null>(null);
  // A move asked for before the map draws becomes its starting view.
  const pendingRegionRef = useRef<MapRegion | null>(null);
  if (size && !initialViewRef.current) {
    const region = pendingRegionRef.current ?? initialRegion;
    initialViewRef.current = {
      center: [region.longitude, region.latitude],
      zoom: zoomForRegion(region, size),
    };
  }
  const [mapStyle, setMapStyle] = useState(loadedStyle);
  const [outsideMap, setOutsideMap] = useState(
    () => !insideBounds([initialRegion.longitude, initialRegion.latitude], protomaps.bounds)
  );

  useEffect(() => {
    if (mapStyle) return;
    let alive = true;
    void loadMapStyle().then((s) => alive && setMapStyle(s));
    return () => {
      alive = false;
    };
  }, [mapStyle]);

  useImperativeHandle(ref, () => ({
    animateToRegion: (region: MapRegion, durationMs = DEFAULT_ANIMATION_MS) => {
      const current = sizeRef.current;
      const camera = cameraRef.current;
      if (!current || !camera) {
        pendingRegionRef.current = region;
        initialViewRef.current = null;
        return;
      }
      // Before the native map is ready the camera throws; callers retry.
      try {
        void camera
          .setStop({
            center: [region.longitude, region.latitude],
            zoom: zoomForRegion(region, current),
            duration: durationMs,
            easing: 'ease',
          })
          .catch(() => undefined);
      } catch {
        // Not initialized yet.
      }
    },
  }));

  const handleLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setSize((s) => (s && s.width === width && s.height === height ? s : { width, height }));
    }
  };

  const markerPressed = useCallback(() => {
    lastMarkerPressRef.current = Date.now();
  }, []);
  const tapBelongsToMarker = () =>
    Date.now() - lastMarkerPressRef.current < MARKER_PRESS_WINDOW_MS;

  return (
    <View style={style} onLayout={handleLayout}>
      {/* Wait for the first layout (initial zoom fits this view) and the map file. */}
      {size && mapStyle ? (
        <MapPressGuard.Provider value={{ markerPressed }}>
          <Map
            style={{ flex: 1 }}
            mapStyle={mapStyle}
            logo={false}
            attribution={false}
            compass={false}
            touchPitch={false}
            onRegionDidChange={(e) => setOutsideMap(!insideBounds(e.nativeEvent.center, protomaps.bounds))}
            onPress={
              onPress
                ? (e) => {
                    if (tapBelongsToMarker()) return;
                    onPress(toPressEvent(e));
                  }
                : undefined
            }
            onLongPress={
              onLongPress
                ? (e) => {
                    if (tapBelongsToMarker()) return;
                    onLongPress(toPressEvent(e));
                  }
                : undefined
            }
          >
            <Camera ref={cameraRef} initialViewState={initialViewRef.current ?? undefined} />
            {children}
          </Map>
          {/* OpenStreetMap's licence (ODbL) asks for a visible credit. */}
          <Text
            pointerEvents="none"
            className="absolute left-2 text-[10px] text-fog/60"
            style={{ bottom: attributionBottom }}
          >
            {outsideMap ? 'Offline map covers Malmö only · ' : ''}© OpenStreetMap contributors
          </Text>
        </MapPressGuard.Provider>
      ) : null}
    </View>
  );
}
