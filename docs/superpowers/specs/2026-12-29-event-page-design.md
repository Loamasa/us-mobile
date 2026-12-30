# Event page, editing and header photo

Status: approved by Felix on 2026-12-30.

## Why

After joining an event there is nothing more to open: the card only says "Joined". The host cannot correct an event after publishing it, and cannot give it a photo.

This is piece 1 of 3. Piece 2 is text posts from people who joined, if the host allows it. Piece 3 is more host photos, and photos in posts.

## Goals

- Tap an event in the Events tab, or on its map card, to open its own page.
- The host can edit a published event.
- The host can add, replace or remove one header photo.

## Not in this piece

- Posts and posting permissions (piece 2).
- Changing who can see the event, or its invite list, after publishing. Hiding a visible event would cut off people who already joined.
- Leaving an event, a list of who joined, and notifications about changes.

## Approaches

Posting permissions (piece 2), chosen by Felix on 2026-12-29:

- A. One setting per event. Simple, no exceptions.
- **B. One setting per event plus allow or block for one person. Chosen.** The setting ships with text posts, the exceptions right after.
- C. Named roles. Most flexible, but needs role screens and more complex rules.

Header photo storage (proposed here):

- On the event document. Least code, but every event list and the map would download every photo.
- **In its own document under the event. Proposed.** Only the event page downloads it.
- Firebase Cloud Storage. Needs the paid Blaze plan.

## Screens

**Event page** (`app/event/[eventId].tsx`), updates live:

- Header photo if there is one, then title, start time, Open/Private, Visible/Invisible and the full details.
- "Show on map" if the event has a location. It uses the map's existing `focusLat`/`focusLng` parameters.
- Guests: Join, Request to join, or their current status.
- Host: Edit, header photo controls, join requests and Cancel event. Cancel uses the existing `confirmDestructive` dialog, which also fixes the "Tap again" button that never resets.
- If the event is cancelled or not readable: "This event is no longer available."

**Events tab:** the whole card opens the page. Join stays on the card. Host controls move to the page, and the host's card shows the number of pending requests.

**Map card:** "Open in Events" becomes "Open event" and goes straight to the page.

**Editing** reuses the Create event form, filled in, with the visibility and invite fields hidden. The host can change title, details, start time, location and Open/Private.

- An unchanged start time is kept exactly, so a typo can be fixed while the event is running. A changed start time must be in the future.
- Editing closes three hours after the start, like joining does.
- People who joined stay joined. Requests already pending still need an answer if the event changes from Private to Open.

## Header photo

- Picked from the phone's photo library, cropped to 16:9 where the phone supports it, shrunk to 960 px wide JPEG, and limited to 300,000 characters.
- Stored in `events/{eventId}/photos/header`. Not end-to-end encrypted, like the rest of the event.
- Cancelling an event deletes its header photo in the same write.
- Android can close the app while the picker is open and return the photo on the next launch. Today the Account screen saves any such photo as the profile photo. An event photo must never end up there, so the app remembers which picker was opened. An interrupted event photo is dropped and the host picks it again.

## Firestore rules

- Event `update`: host only, not after closing, and only `title`, `details`, `startsAt`, `admission` and `location`. Same size and type checks as `create`.
- `photos/header` read: anyone who can see the event. Create and update: host only, one JPEG data URI within the size limit. Delete: host only.
- No other photo document names are accepted.

## Checks

- Rules tests: host can edit; others cannot; locked fields, bad values, past start times and closed events are refused; an unchanged start time is accepted on a running event; photo read and write follow the rules above.
- A unit test that an interrupted event photo is not used as a profile photo.
- Typecheck, existing tests, and a walkthrough in the Android emulator against the local Firebase emulators.

## Release

Work stays local and uncommitted. Deploying the rules to `us-v1-ff6b3` and giving testers an update are separate steps, each with Felix's OK. Rules go first: the current tester app keeps working with them. `docs/privacy-notice.md` gets a line about event photos.
