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

## 2026-12-30 — Event page: what can be edited, and where the header photo lives
- Decision: the host can change title, details, start time, location and Open/Private until three hours after the start. Visibility and invites stay as published. The header photo is a 960 px JPEG data URI (at most 300,000 characters) in `events/{eventId}/photos/header`, not end-to-end encrypted, like the rest of the event. Host controls moved from the list card to the event page.
- Why: hiding a visible event would cut off people who already joined. A separate photo document keeps photos out of the event lists and the map.
- Rejected: the photo on the event document (every list would download it); Firebase Cloud Storage (needs the paid Blaze plan).

## 2026-12-29 — Event posting: one setting per event, plus per-person exceptions
- Decision: the host chooses "Only me" or "Everyone who joined" for each event, and can allow or block posting for one person. The setting ships with text posts, the exceptions right after. Not built yet; the event page comes first (`docs/superpowers/specs/2026-12-29-event-page-design.md`).
- Why: it covers different access for different people without role screens.
- Rejected: the setting alone (no exceptions); named roles such as co-host and poster (more screens and more complex rules, not needed until co-hosts edit events or approve people).

## 2026-12-23 — Event start time: the phone's own date and time pickers
- Decision: on Android, Create event opens the system date dialog, then the time dialog (`@react-native-community/datetimepicker` 9.2.1, added with `npx expo install`). The form still stores the time as local "YYYY-MM-DD HH:MM" text (`src/features/events/eventTime.ts`); web keeps the text field.
- Why: typing `YYYY-MM-DD HH:MM` by hand is easy to get wrong for testers. The pickers follow the phone's language and 12/24-hour setting.
- Rejected: keeping the text field (error-prone); a home-made picker from chips and steppers (more code to own); the library's component API (its README recommends the imperative Android API).

## 2026-12-23 — Event pin shows what it was found by, not coordinates
- Decision: after "Find address" the form shows the geocoder's label (or the typed address); after "Pick on map" it says "Pin set on the map". Raw coordinates are gone.
- Why: "55.6049, 13.0038" means nothing to a person.
- Rejected: reverse-geocoding a map-picked pin to an address. It sends the pin to the phone's geocoder (Google), a new data flow the privacy notice does not cover.

## 2026-12-23 — Screen edges come from safe-area insets
- Decision: headers start at `insets.top + 16`. The floating tab bar is 60 plus the phone's button or gesture bar (at least 20), from `useTabBarHeight()` (`src/components/ui/useTabBarHeight.ts`); map buttons, map cards and list padding sit 16 above it. The chat input pads by `insets.bottom + 12`.
- Why: the fixed 56/64 tops and the fixed 80 tab bar assumed one phone. On 3-button navigation the tab icons could sit under the system buttons.
- Rejected: `useBottomTabBarHeight` from `@react-navigation/bottom-tabs` (not a direct dependency, and only works inside the tab navigator).

## 2026-12-19 — Map colours: quiet map, bright markers
- Decision: the offline map uses the design system colours, mixed into void. Land and the blank area outside Malmö are void, streets and labels are fog at lower strength, water has a hint of signal and parks a hint of mint. Full-strength accents are left to the markers. Place names are grey; the small place icons keep their stock colours. `scripts/build-map.cjs` reads the colours from `tailwind.config.js`, so there is one palette.
- Why: friends must stand out on the map. The stock style also used marker-like blue, green and pink for place names, and its street labels were hard to read (2.1:1 contrast, now 5.8:1).
- Rejected: accent colours in the map itself (they compete with the markers); editing `mapStyle.json` by hand (the next `npm run map:build` overwrites it); recolouring the place icons now (they are images inside the APK, so that needs our own icon set and a new APK).

## 2026-12-18 — Work moves from fel/phase1 to fel/m2-offline-map
- Decision: `fel/m2-offline-map` is the working branch for M2. `fel/phase1` is retired; it and `main` were fast-forwarded to `77e442b`, so all three hold the same work.
- Why: the owner wants one line to track instead of keeping `fel/phase1` in step with the M2 branch.
- Rejected: keeping `fel/phase1` as the working line and merging M2 into it (two branches to keep in step).

## 2026-12-14 — Offline map: how the Malmö file reaches MapLibre (M2 spike result)
- Decision: the map file ships as a Metro asset (`assets/maps/malmo.pmtiles`, `pmtiles` added to Metro's asset types). The first time a map opens, `expo-asset` copies it to the app's cache, and the style points MapLibre at `pmtiles://file://…` (`AppMap.native.tsx`). Fonts and icons ship as APK assets read as `asset://maps/…` (`plugins/withMapAssets.js`). `npm run map:build` (`scripts/build-map.cjs`) cuts the file, fetches fonts and icons from a pinned `protomaps/basemaps-assets` commit, and writes `src/config/mapStyle.json`. The map file, fonts and icons are committed to git (about 10.3 MB), so EAS cloud builds get them.
- Spike result (Android emulator, debug build): MapLibre draws the Malmö file with streets, labels, icons and a custom marker view, also in flight mode and when panning to areas not drawn before. `pmtiles://asset://maps/malmo.pmtiles` does not work: "Error decompressing PMTiles metadata: incorrect header check". MapLibre's Android asset reader ignores byte ranges, which PMTiles needs.
- Cost: the phone holds the file twice (inside the APK and in the cache, 9.2 MB each). If Android clears the cache, the next map open copies it again.
- Fonts: only the letter ranges that Malmö labels use from zoom 6 up (Latin, Latin Extended, punctuation). Names in other scripts (Cyrillic, Arabic, Greek…) appear only at world zoom (zoom 5 and below); there those letters are left out. Shipping them for the three fonts would add 1.3 MB.
- Outside Malmö: the map is blank and the credit line reads "Offline map covers Malmö only". Markers still work.
- My Spots: the spot pin can no longer be dragged. Tap the map or search to move it. Tapping already does the same job. Not checked: whether MapLibre's draggable annotation would draw the pin as a still image. Drag can come back if testers miss it.
- Removed: `react-native-maps`, its Metro alias to the OSM shim on Android, the Google Maps key in `app.json`, and `npm run check:maps-key`. The web dev build keeps the OSM shim through `AppMap.web.tsx`. iOS now uses MapLibre too (untested; iOS is not in M2).
- Why: this is the only tested way for MapLibre to read a file shipped inside the APK, and `expo-asset` already does the copy.
- Rejected: own native code to copy the file out of the APK (more code for the same result); fetching the map file at build time (needs an EAS build hook, and builds break when the Protomaps world build expires); shipping world-script fonts (1.3 MB for world-zoom labels).
- Replaces: the "Not yet proven" line of "2026-12-14 — Offline map files on the phone, like Organic Maps", and the "Web" line there (the Metro alias is gone; web reaches the shim through `AppMap.web.tsx`).

## 2026-12-14 — Drop Expo Observe
- Decision: remove Expo Observe (`expo-observe`) from the app: the package, the `app.json` plugin, `ObserveRoot`, and the `markInteractive` calls in the root layout, `AuthLayout` and the map screen. Both privacy notices drop the "Performance diagnostics" text. The in-app notice also now says the app sends no crash reports, matching the document version.
- Why: it sends startup metrics, device details and screen names to Expo for every user. That breaks the 2026-12-14 privacy promise (no tracking or analytics SDKs).
- Rejected: keeping it (breaks the promise); opt-in like crash reports (startup timing is not worth a Settings switch now).
- Replaces: the Expo Observe part of "2026-12-06 — Event deadlines, location sharing, and startup metrics".

## 2026-12-14 — Close M1 and start M2 (offline map)
- Decision: M1 (friends chat) is closed. Testing with friends was good enough. M2, the offline Malmö map, is the current milestone. The owner builds a new tester APK with profile photos before sending it out.
- Why: the owner judged chat ready after real use with friends.
- Rejected: finishing every M1 "done when" item first (one week without a crash, 3+ friends signed in); in-app invites first (PLAN listed them as next after M1).
- Replaces: none. The M1 plan is in `docs/archive/2026-12-14-m1-friends-chat.md`.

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
- Replaces: the M2 idea in PLAN.md of MapLibre + OpenFreeMap or Google Maps, and the release-map part of "2026-12-04 — Keep the OpenStreetMap shim for beta" (Google Maps for the release candidate).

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
