# To-do

Shared to-do list, one task per line. Milestone steps live in [PLAN.md](PLAN.md); user actions in [STATUS.md](STATUS.md).

- [x] Remove unused productivity plugin files `TASKS.md` and `dashboard.html`
- [x] `ensureGuestProfile`: retry only on `permission-denied` (taken handle), rethrow other errors (review 2026-12-03)
- [x] `ensureGuestProfile`: time out the batch commit if the network drops mid-setup (review 2026-12-03)
- [x] `app/index.tsx`: ignore a guest-setup result if the signed-in uid changed meanwhile (review 2026-12-03)
- [x] Sign-in screen: say why a guest landed there after setup failed (review 2026-12-03)
- [x] Check the own location dot and the Share-handle button on Android (emulator or phone)
- [ ] Delete the unused Google Maps key (`AIzaSyDbe2K0…`) in Google Cloud: M2 removed it from `app.json`, but it stays in git history
- [ ] `src/dev/fakeMaps.tsx`: drop the Android-only code (pinch, native tile headers); since M2 only the web dev build uses it
- [x] `app/(auth)/spots.native.tsx`: the spot list under the map grows tall (horizontal `ScrollView` grows by default; older than M2). Fixed with `grow-0`; not yet checked on a device.
- [ ] Offline map: the icon set has no `townhall` icon, so town halls (Stadshuset) show a name without an icon and MapLibre logs a warning
- [ ] Check the 2026-12-23 UI fixes on a phone: tab bar with 3-button and gesture navigation, map buttons and cards above it, headers below the status bar, event date and time pickers
- [ ] Bottom sheets (Signal, Broadcast, chat info, add spot) still use fixed bottom padding; use `insets.bottom` so 3-button navigation can't cover their buttons
- [ ] `app/(tabs)/chats.tsx`: "Could not start chat" can show an empty message (`errorMessage(e, '')`)
- [x] Events: the "Tap again to cancel the event" arm never resets (now a confirm dialog on the event page)
- [ ] Event page: check on Android, above all the photo picker and its 16:9 crop, editing the start time, and Back
- [x] Deploy `firestore.rules` for the event page (2026-12-31, ruleset `52709ace`)
- [ ] Release the app with the event page (needs a new APK)
- [ ] Events: text posts with a per-event setting for who can post, then per-person exceptions ([decision](docs/decisions.md), 2026-12-29)
- [ ] Map: "Center on my location" does nothing without a GPS fix; say so
- [ ] Onboarding spots: tapping a chip deletes it at once
- [ ] Secondary text at 40 % fog is about 3.5:1; consider 50 % where it is small
