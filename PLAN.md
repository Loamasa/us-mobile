# us — Plan

> One goal now. Small steps. Rest stay loose until chat work.
> Commands: [README](README.md#commands) · State today: [STATUS](STATUS.md)

---

## 🎯 Now: Milestone 2 — Offline map on the phone

**Goal:** the Android map is drawn from a Malmö map file inside the APK, like Organic Maps. Browsing the map sends no requests and works in flight mode. Everything that works on the map today still works. Why and what was rejected: [decisions](docs/decisions.md) (2026-12-14).

**Done when**
- [ ] Flight mode on a real phone: the Malmö map shows streets, friend markers, own dot, spots and events
- [ ] Browsing the map makes zero network requests (checked with a network log)
- [ ] No Android screen uses `react-native-maps`: main map, onboarding spots, My Spots, event location picker
- [ ] Outside Malmö: blank map with a short note, markers still work, no crash
- [ ] "© OpenStreetMap contributors" shows on the map
- [ ] APK size growth written down in STATUS
- [ ] Typecheck and `npm test` pass, new logic has tests

**Steps**
1. [ ] **Spike, max 1 day, throwaway branch.** MapLibre + the Malmö file on Android. Prove: (a) `@maplibre/maplibre-react-native` opens a local file as `pmtiles://file://<absolute path>`; (b) the file shipped in the APK is copied to app storage on first launch (APK assets are not real files); (c) fonts and icons load from the phone; (d) custom marker views render; (e) flight mode works. If (a) fails, stop and decide before building more
2. [ ] **Map file script.** One npm script cuts Malmö (`12.85,55.48,13.20,55.66`) from a pinned Protomaps world build with the `pmtiles` tool into `assets/maps/malmo.pmtiles` (9.2 MB). Decide: commit the file to git, or fetch it at build time
3. [ ] **Map style.** Dark style from Protomaps basemaps, colours matched to the design system. Fonts and icons ship in the APK
4. [ ] **Swap the map.** Thin wrappers (`AppMap`, `MapMarker`, `MapCircle`, a camera helper) modelled on `e112975`, used as reference only because the code has moved on. 8 files import `react-native-maps` today. Spot circles become GeoJSON polygons, `animateToRegion` becomes a camera call. Web keeps the OSM shim
5. [ ] **Outside Malmö.** Short note on the map. Markers keep working
6. [ ] **Clean up.** Drop `react-native-maps` and the Google Maps key if nothing uses them. Update the privacy notice (the Android map no longer contacts OpenStreetMap), README commands, STATUS, `.context/memory.md`
7. [ ] **Phone test, then APK.** Run the done-when list on a real phone, then `npm run apk`. New native runtime: testers must install the new APK

**Not in M2:** region downloads from your server, Lund/Skåne, offline address search, offline map on web, iOS, push, background location.

**Known risks:** the React Native wrapper has no docs for local PMTiles files, so the spike comes first. Address search still sends the typed address to Google on Android (`Location.geocodeAsync`, named in the privacy notice).

---

## 🧭 Later (rough — will change after M2)

Pick next based on what M1 teach us. Order not fixed.

| # | Milestone | Idea |
|---|-----------|------|
| Next | In-app invites | Invite button (share sheet), invite codes + self-registration, `us://add/<handle>` deep link. Details: [in-app invites](docs/invites-and-distribution.md#in-app-invites--what-a-real-feature-would-be-after-m1) |
| M3 | Ambient presence | Background location (add back `expo-task-manager` + permission), push notifications for messages ([decision](docs/decisions.md)), battery check |
| M4 | Safe enough to share wider | Outside security review, forward secrecy, opt-in crash reports ([decision](docs/decisions.md)), server-side expiry (needs paid plan) |
| M5 | Public path | Phone auth (native SDK), App Check, Play Store location review |

Feature ideas beyond prototype: [FEATURES.md](FEATURES.md).

---

## 🔗 Links

**This repo**
- [README](README.md) — what app is + every command
- [STATUS](STATUS.md) — current state, open items
- [Android guide](docs/android-guide.md) — your steps to a working map + login, in order
- [Tester distribution](docs/tester-distribution.md) — build, share, manage accounts
- [Development setup](docs/development-setup.md) — toolchain, emulators, dev client
- [Encryption](docs/encryption.md) — what is private, how, limits
- [Dependency audit](docs/dependency-audit.md) — open advisories
- [Privacy notice](docs/privacy-notice.md) — legal draft
- [Changelog](docs/CHANGELOG.md) — what happened when
- [Archive](docs/archive/README.md) — old plans, done or replaced
- Skills: [firebase](.claude/skills/firebase/SKILL.md) · [realtime-data](.claude/skills/realtime-data/SKILL.md) · [geolocation-maps](.claude/skills/geolocation-maps/SKILL.md) · [expo-devops](.claude/skills/expo-devops/SKILL.md) · [react-native-expo](.claude/skills/react-native-expo/SKILL.md)

**Outside**
- [EAS internal distribution](https://docs.expo.dev/build/internal-distribution/) — APK link
- [EAS Update](https://docs.expo.dev/eas-update/introduction/) — OTA JS fixes
- [Firestore security rules](https://firebase.google.com/docs/firestore/security/get-started)
- [Expo SDK 58 docs](https://docs.expo.dev/)
