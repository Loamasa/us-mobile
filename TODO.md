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
- [ ] `app/(auth)/spots.native.tsx`: the spot list under the map grows tall (horizontal `ScrollView` grows by default; older than M2). Probably fixed by `grow-0`.
- [ ] Offline map: the icon set has no `townhall` icon, so town halls (Stadshuset) show a name without an icon and MapLibre logs a warning
