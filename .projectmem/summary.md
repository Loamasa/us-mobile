# projectmem - review-the-code-on-fel-phase1-a-8228da

_Last updated: 2026-12-01_

## Project purpose
**us** = location-based social app for meeting friends in person. Share location only where you choose. Map gatherings. DM + group chat. Built with Expo, React Native, Firebase. Nonprofit.

## Recent issues
- [DONE] #0007 New group composer reuses an existing membership match and discards the entered name [src/lib/firestore.ts] (fixed)
- [DONE] #0006 Chat detail restarts all profile listeners when a snapshot recreates the member array [app/chat/[chatId].tsx] (fixed)
- [DONE] #0005 Location spot and profile display name reach chat rendering without runtime validation [src/lib/firestore.ts] (fixed)
- [DONE] #0004 Guest sign-out shows a generic prompt before permanent loss of account access [app/(tabs)/settings.tsx] (fixed)
- [DONE] #0003 New chat creation lacks a friendship requirement for invited members [firestore.rules] (fixed)
- [DONE] #0002 Opened message cache reuses results for different envelopes with the same nonce [src/lib/firestore.ts] (fixed)
- [DONE] #0001 Chat preview decoding treats unverified sender keys as eligible for pinning [src/lib/firestore.ts] (fixed)

## Decisions
- No decisions logged yet.

## Notes
- No notes logged yet.

## Key files
- `app/_layout.tsx`
- `firestore.rules`
- `src/dev/provisionTesters.js`
- `tests/security.rules.test.cjs`
- `src/features/e2ee/keystore.ts`
- `src/features/e2ee/useChatKeys.ts`
- `src/lib/firestore.ts`
- `tests/keystore.test.cjs`
- `tsconfig.checks.json`
- `app/(tabs)/map.native.tsx`
- `src/features/broadcasts/BroadcastCard.tsx`
- `src/features/chat/ChatInfoSheet.tsx`
- `app/(tabs)/settings.tsx`
- `tests/chat-and-settings.test.cjs`
- `app/chat/[chatId].tsx`
- `app/(tabs)/chats.tsx`

## Open questions
- None logged yet.
