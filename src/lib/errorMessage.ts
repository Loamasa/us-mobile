// Turns a caught error into a sentence a tester can read. Firebase errors carry
// a `code` and a technical message, so they map to plain words. Errors the app
// throws itself (plain `Error`) already hold a sentence meant for the user.
// Anything else (a TypeError from a bug, an unknown code) gets the fallback.

const OFFLINE = "You're offline. Check your connection and try again.";
const TOO_MANY = 'Too many tries. Wait a minute and try again.';

const FIREBASE_TEXT: Record<string, string> = {
  unavailable: OFFLINE,
  'deadline-exceeded': OFFLINE,
  'auth/network-request-failed': OFFLINE,
  'permission-denied': "You don't have access to this any more.",
  'not-found': 'This no longer exists.',
  'resource-exhausted': TOO_MANY,
  'auth/too-many-requests': TOO_MANY,
};

export default function errorMessage(e: unknown, fallback: string): string {
  const code = (e as { code?: unknown } | null | undefined)?.code;
  if (typeof code === 'string') return FIREBASE_TEXT[code] ?? fallback;
  if (e instanceof Error && e.name === 'Error' && e.message) return e.message;
  return fallback;
}
