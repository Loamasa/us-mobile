import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Icons + labels of the floating tab bar, without the space below them. */
export const TAB_BAR_CONTENT_HEIGHT = 60;

/**
 * Full height of the floating tab bar. Below the icons it leaves room for the
 * phone's gesture or button bar (at least 20). Overlays that sit above the tab
 * bar (map buttons, map cards, list padding) use this instead of a fixed 80.
 */
export default function useTabBarHeight(): number {
  const { bottom } = useSafeAreaInsets();
  return TAB_BAR_CONTENT_HEIGHT + Math.max(bottom, 20);
}
