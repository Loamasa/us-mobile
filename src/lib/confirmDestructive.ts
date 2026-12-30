import { Alert, Platform } from 'react-native';

// RNW's Alert.alert is a no-op, so on web a destructive action confirmed via
// Alert would silently do nothing. Browser builds fall back to window.confirm.
export default function confirmDestructive(
  title: string,
  message: string,
  confirmLabel: string,
  onConfirm: () => void
) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: confirmLabel, style: 'destructive', onPress: onConfirm },
  ]);
}
