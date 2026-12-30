// The Create event form keeps its start time as local "YYYY-MM-DD HH:MM" text:
// typed on web, written by the date and time pickers on Android.

export function toEventTimeInput(date: Date): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60 * 1000);
  return local.toISOString().slice(0, 16).replace('T', ' ');
}

/** Null for anything that is not a real local date and time. */
export function parseEventTime(input: string): Date | null {
  const match = input.trim().match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/);
  if (!match) return null;
  const [year, month, day, hour, minute] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day, hour, minute);
  return date.getFullYear() === year && date.getMonth() === month - 1
    && date.getDate() === day && date.getHours() === hour && date.getMinutes() === minute
    ? date : null;
}
