# Event Page, Editing and Header Photo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Events open on their own page, where the host can edit the event and set one header photo.

**Architecture:** A new route listens to one event document. The Create event form moves to its own file and also handles editing. The header photo is a separate document under the event, so lists and the map never download it.

**Tech Stack:** Expo SDK 58, expo-router, Firebase JS SDK 12, NativeWind 4. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-29-event-page-design.md`

## Global Constraints

- Stay on `fel/phase1`. Nothing is staged, committed, pushed or deployed.
- Do not edit `package.json`. New tests go into existing test files.
- Firestore reads use `onSnapshot`.
- Header photo: 16:9 crop, 960 px wide JPEG, at most 300,000 characters, stored in `events/{eventId}/photos/header` as `{ image }`.
- Editing closes three hours after the start.

## Review Focus

- Host fixes a typo while the event is running: the unchanged start time is accepted.
- Host removes the location: the pin disappears, and no `undefined` reaches Firestore.
- Android closes the app while the event photo picker is open: the photo never becomes the profile photo.
- Someone has the page open when the host cancels: "This event is no longer available."
- Cancelling an event that has no header photo still works.

### Task 1: Firestore rules

**Files:** `firestore.rules`, `tests/security.rules.test.cjs`

**Produces:** host-only event `update` for `title`, `details`, `startsAt`, `admission`, `location`; `events/{id}/photos/header`.

- [x] Add failing rules tests: host edits all five fields and removes `location`; Bob is refused; `visible`, `invitedIds`, `creatorId` and unknown fields are refused; bad title and past start time are refused; a running event accepts a title edit with an unchanged start time; an event started four hours ago is refused.
- [x] Add failing photo tests: host writes, Bob is refused; readable by anyone who can see the event and nobody else; not a JPEG, too large, extra field and another document name are refused; one batch deletes event and photo, with and without an existing photo.
- [x] Add the rules. `create` and `update` share one field check.
- [x] Run `npm run test:rules` against the emulators: all pass.

### Task 2: Data functions and photo picker

**Files:** `src/features/events/events.ts`, create `src/features/events/pickEventPhoto.ts`, `src/features/profile/pickAvatar.ts`, `tests/chat-and-settings.test.cjs`

**Produces:**
- `updateEvent(eventId: string, draft: Omit<EventDraft, 'visible' | 'startsAt'> & { startsAt?: Date }): Promise<void>`; an absent `startsAt` keeps the stored time, an absent `location` deletes it.
- `onEvent(eventId, onChange: (event: Event | null) => void, onError): Unsubscribe`
- `onEventPhoto(eventId, onChange: (image: string | null) => void, onError): Unsubscribe`
- `setEventPhoto(eventId, image: string | null): Promise<void>`
- `cancelEvent(eventId)` deletes the photo and the event in one batch.
- `pickEventPhoto(): Promise<string | null>`
- `EVENT_PICKER_KEY` from `pickAvatar.ts`: AsyncStorage marker set while the event picker is open.

- [x] Add failing tests: `pendingAvatar()` returns null and clears the marker when the marker is set, and returns the photo when it is not; `updateEvent` omits `startsAt` when absent and deletes an absent `location`.
- [x] Implement, then run `node --test tests/chat-and-settings.test.cjs`: all pass.

### Task 3: Shared event components

**Files:** create `EventButton.tsx`, `EventComposer.tsx`, `EventAttendance.tsx` in `src/features/events/`; modify `app/(tabs)/communities.tsx`

**Produces:**
- `EventButton({ label, onPress, disabled?, secondary? })`, moved unchanged.
- `EventComposer({ userId, event?, onClose })`: with `event` it is the edit form, without the visibility and invite fields.
- `EventAttendance({ event, userId, past })`: Join button or status for a guest.

- [x] Move the components. The card's text area becomes a button that opens `/event/{id}`; Join stays beside it so screen readers reach both. The host's card shows the pending request count.
- [x] Run typecheck: passes.

### Task 4: Event page and map card

**Files:** create `app/event/[eventId].tsx`; modify `src/features/events/EventMapCard.tsx`, `app/(tabs)/map.native.tsx`

- [x] Build the page as listed under Screens in the spec.
- [x] The map card's prop becomes `onOpenEvent`, labelled "Open event".
- [x] Run typecheck: passes.

### Task 5: Docs and full check

- [x] Update `docs/privacy-notice.md`, `app/settings/privacy-notice.tsx`, `docs/decisions.md`, `docs/CHANGELOG.md`, `STATUS.md`, `TODO.md` and `.context/memory.md`.
- [x] Run typecheck, `npm test`, the screen tests, rules tests and an Android bundle export.
- [x] Walk through create, open, edit, photo, join, show on map and cancel against the local emulators.
