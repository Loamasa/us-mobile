// "Fri 24 Dec, 18:00" in the phone's own locale and clock style, without seconds.
export default function formatEventTime(date: Date): string {
  return date.toLocaleString([], {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
