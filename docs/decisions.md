# Decisions

One entry per decision, newest first. Never edit an old entry: add a new one that says which entry it replaces.

Format:

```
## YYYY-MM-DD — <decision in a few words>
- Decision: <what was chosen>
- Why: <the reason>
- Rejected: <other options, and why not>
- Replaces: <older entry, if any>
```

## 2026-12-04 — Profile photos stored inline, not encrypted
- Decision: a profile photo is a 256 px JPEG data URI on `users/{uid}.avatarUrl` (`expo-image-picker` + `expo-image-manipulator`, camera or library). It is readable like the display name. `firestore.rules` accept only `null`, `''` or a `data:image/jpeg;base64,` string up to 100,000 characters, checked only when the field changes. `UserAvatar` shows nothing else. `android.permission.CAMERA` is no longer in `blockedPermissions`: the picker's camera needs it, and Android asks the user the first time.
- Why: the owner wanted photos in the next tester APK, and chose the simple, unencrypted route. Firebase Storage needs the paid plan for new buckets. Inline data keeps everything on the free plan and reuses the profile listeners the app already has.
- Rejected: Firebase Storage (needs Blaze); photos sealed to friends like locations (about a day of work, revisit after M1); URLs (any client could make friends' phones fetch from a server it controls).
- Replaces: none.

## 2026-12-04 — Bound the guest setup wait
- Decision: stop waiting for the guest profile batch after eight seconds and explain recovery on the sign-in screen. Firestore may finish the atomic write when the device reconnects.
- Why: a dropped connection can leave the write promise pending and the app stuck at startup.
- Rejected: waiting indefinitely or starting another batch after the timeout, which could race the queued write.
- Replaces: none.

## 2026-12-04 — Keep Codex onboarding with US
- Decision: use the existing checkout for Codex. Start from `AGENTS.md`, the shared docs, and `.context/project-map.md`. Read Claude handoffs as dated snapshots.
- Why: new sessions can recover the same context from the branch and existing Project Memory and CodeGraph tools.
- Rejected: a second checkout or separate copy of the milestone and gotchas.
- Replaces: none.


## 2026-11-28 — Keep `.projectmem/` out of git
- Decision: `.projectmem/` is local data for the projectmem tool. It is ignored and no longer tracked.
- Why: its generated summary was stale and repeated what the committed docs hold. Agents should read one source.
- Rejected: committing it and adding it to the agents' reading list.
- Replaces: none. Useful gotchas or decisions it records get copied into `.context/memory.md`.

## 2026-12-03 — One shared own-location dot for the OSM shim
- Decision: the dot `MySpotsModal` drew moves to `src/components/map/MyLocationDot.tsx` and is used on the main map, the onboarding spots map and `MySpotsModal`. Hidden on iOS and, on the main map, in ghost mode.
- Why: the OSM shim (Android + web) ignores `showsUserLocation`, so two maps showed no dot. One component keeps the three in step.
- Rejected: teaching the shim to read `showsUserLocation` (it would need its own location watcher, and the screens already have the fix); copying the dot into each screen.
- Replaces: none.

## 2026-12-03 — Hide guest sign-in for the first tester round
- Decision: "Continue as guest" is hidden behind `GUEST_SIGN_IN_ENABLED = false`. The guest code stays. Existing guest sessions keep working.
- Why: the owner wants to know who joins. New testers get tester accounts until invite sign-up (own username, approval, one-use invite links) exists.
- Rejected: deleting the guest code (it may come back); keeping guests open until invites ship.
- Replaces: the 2026-11-27 choice to offer guests on the sign-in screen. Sign-up stays open in Firebase, because existing guests need it.

## 2026-12-04 — Keep the OpenStreetMap shim for beta

- Use the existing OpenStreetMap shim on Android and web. Keep one map configuration on the main development line.
- The tester APK already uses this shim. MapLibre is available in Git history if needed again. Plan Google Maps for the release candidate after key and billing setup.

## 2026-12-04 — Scheduled events have separate visibility and admission

- Put scheduled events in the Events tab. Firestore rules allow any signed-in user to read visible events. Invisible events are readable by the organizer and invitees.
- Keep attendance per account. Open events accept joins immediately. Private events require the organizer to answer each request.
- Keep encrypted map gatherings intact. Their recipients are set at creation, which does not fit an event that admits new people later.

## 2026-12-05 — Events get an optional map location

- An event may carry a `location` (`latitude`, `longitude`). The host sets it in the Create event form, either by searching an address (`searchPlace`) or by tapping a map picker. Events without a location stay list-only.
- The Map tab shows a pin for each readable event that has a location, from its start until 3 hours after. Pins follow the event's existing visibility rules, so invisible events show only to the host and invitees.
- Location is stored as plain coordinates, like the rest of the event. Rules validate the range and refuse extra keys.
- Rejected: reusing encrypted map gatherings (recipients are fixed at creation, see the 2026-12-04 entry). Rejected: pick-on-map via the Map tab, which would need draft state to survive a tab switch. The picker is a map inside a modal instead.

## 2026-12-06 — Audit fixes: events window, shared listeners, fresh fixes

- The Events tab has two lists. Upcoming = starts later or started less than 3 hours ago (same window as the map pin), soonest first. Past = older, newest first, shown only after "Show past events". Each list loads 25 and "Show more" adds 25, so there is no fixed cap. Past events have no Join button. The map reads the same Upcoming list (100). This needs three composite indexes on `startsAt` (`firestore.indexes.json`) and they must be deployed before the app update. Hosts can cancel an event (rules `delete`). Attendance records stay behind, unreadable. Rejected: filtering on the phone only (still downloads every event ever made).
- `useFriendLocations` shares one set of listeners per user across the map tab, chats tab and chat screen. Rejected: a React provider in the layout (more wiring for the same effect).
- Location publishing uses only fixes this session received, plus one fresh `getCurrentPositionAsync` at start. Rejected: `getLastKnownPositionAsync` with a `maxAge` (a stationary user would stop sending the 60 s heartbeat and friends would see them dimmed).
- Friend-request and gathering create rules list their fields. Gatherings start with the creator as only member, so nobody is added without accepting.

## 2026-12-06 — Event deadlines, location sharing, and startup metrics

- Refresh both event lists at the next event deadline. Keep indexes for both time sort directions. Use Firestore's clock to close new attendance and approvals three hours after the start. Hosts can still decline a pending request.
- Change location sharing and delete the live location in one write batch. Reject stale publishes after sealing and in Firestore when sharing is off. Friends keep their document listeners active so new locations arrive when sharing resumes. Existing profiles without a sharing setting keep the previous default.
- Show a gathering's linked chat to members of that chat. Someone who joins the gathering after chat creation can see the gathering, while existing chat membership stays fixed.
- Mark Expo Observe startup interactive when onboarding or sign-in has rendered, or when the signed-in map has its profile. The root layout can render before auth restoration has finished.
