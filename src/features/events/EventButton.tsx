import { Pressable, Text } from 'react-native';

export default function EventButton({
  label, onPress, disabled = false, secondary = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      className={`self-start rounded-xl px-4 py-2.5 ${secondary ? 'bg-glass' : 'bg-signal'} ${disabled ? 'opacity-50' : ''}`}
    >
      <Text className="font-semibold text-fog">{label}</Text>
    </Pressable>
  );
}
