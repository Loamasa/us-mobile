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

## 2026-12-14 — Crash reports off for M1, opt-in later
- Decision: keep `EXPO_PUBLIC_SENTRY_DSN` unset for M1, so the app sends no crash reports. Testers report problems themselves. Before any wider release, add a "Send crash reports" switch in Settings, off by default, and start Sentry only when it is on. Or remove Sentry. Later, the same code can point at a self-hosted GlitchTip server, so reports never reach a third party.
- Why: crash reports go to a third party, which breaks the privacy promise unless the user chooses them.
- Rejected: Sentry on for everyone (data leaves without consent); no crash reporting ever (fine for a few friends, too blind for a wider release).
- Replaces: the plan to set the Sentry DSN for tester builds (STATUS, privacy notice draft).

## 2026-12-14 — Privacy promise modelled on Organic Maps
- Decision: US follows the Organic Maps promise, adapted to an app that must sync. No ads. No tracking or analytics SDKs. The server cannot read messages or locations. Collect only what a feature needs. Work offline where possible. No marketing email or marketing pushes. No forced tutorials. Check every new feature and dependency against this list.
- Why: the owner wants US to respect privacy, battery and mobile data the way Organic Maps does.
- Rejected: copying the promise word for word ("no data collection", "no phoning home"). A friends app has to send messages and locations through a server, so that would not be true.
- Replaces: none.

## 2026-12-14 — Offline map files on the phone, like Organic Maps
- Decision: the real map (M2) is MapLibre reading a map file stored on the phone (PMTiles, OpenStreetMap data), downloaded once per region. After that, browsing the map sends no requests. The one download still shows the host the region and the user's IP address. The MapLibre swap from `main` is at `e112975`.
- Not yet proven, so start M2 with a short Android spike: (1) MapLibre Android 11.7+ reads local files as `pmtiles://file://<absolute path>`, but `@maplibre/maplibre-react-native` has no docs for it; (2) fonts and icons for the map style can ship inside the app.
- First region: Malmö municipality (bbox `12.85,55.48,13.20,55.66`), bundled inside the APK, so no download and no server at first. Lund, Skåne and other regions come later as downloads.
- Host for later regions: a server the owner runs. Each user downloads their region file once, so the cost is that server's traffic. Measured 2026-12-14 with full detail: Malmö municipality 9.2 MB, Malmö + Lund 16 MB, all of Skåne 131 MB. The files are cut from a public OpenStreetMap world build.
- Web: `metro.config.js` gives web the same OSM shim, so web keeps fetching OSM tiles until it gets its own PMTiles map.
- Why: today every pan or zoom tells `tile.openstreetmap.org` which area the user looks at, with their IP address. That leaks rough location, uses mobile data, and fails offline.
- Rejected: hosted tiles such as OpenFreeMap (same leak, to another company); Google Maps (same leak, plus an API key and billing); MapLibre offline packs (they need a running tile server to download from, while a PMTiles file is one static file any static host can serve); embedding Organic Maps (native C++ app with no React Native SDK, and its `.mwm` map files have a separate non-free licence).
- Replaces: the M2 idea in PLAN.md of MapLibre + OpenFreeMap or Google Maps.

## 2026-12-14 — Push notifications for messages
- Decision: push notifications for new messages, in M3. They are off until the user allows them. The first version shows only "New message", with no sender or text. A Cloud Function on new message docs sends them through FCM.
- Open: Cloud Functions need the Blaze (pay-as-you-go) plan, and the project stays on the free Spark plan so far. The owner has not agreed to that cost yet.
- Why: the owner wants message alerts. Pushes travel through Google's servers, so a fixed text keeps chats end-to-end encrypted. Showing the sender and text would need the phone to decrypt after a silent wake-up, which can come later.
- Rejected: no push at all (the owner wants message alerts); sender name or text in the push (Google would see it); sending pushes from the sender's phone through Expo's push API (anyone holding a token could spam, and Expo sees every push).
- Replaces: none.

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
