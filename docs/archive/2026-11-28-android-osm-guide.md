# Android with working map and login — step by step

> What to do, in order, to get a tester APK where sign-in and the Google map both work.
> Details live in the linked runbooks; this page only sets the order.

Already done (2026-11-25): rules + indexes deployed to `us-v1-ff6b3`, tester APK with the
OpenStreetMap map built under Expo `fsopelsa` (build `47ce2427-…`, 2026-11-26).

## A. Login (about 15 min)

1. **Get tester passwords.** They are in the gitignored `testers-credentials-us-v1-ff6b3.csv` in
   the repo root (the June `testers-credentials.csv` is out of date, don't copy it in). Re-check
   with `node src/dev/provisionTesters.js --count 20`.
   Lost the file? Firebase console → `us-v1-ff6b3` → Authentication → Users → reset the
   password of `tester19` and `tester20` (your own test accounts).
2. **Close sign-up** once the accounts are final: Authentication → Settings → User actions →
   untick sign-up.

The app has no sign-up screen. Only these accounts can sign in.

## B. Map (about 5 min, no Google account needed)

Android uses the same OpenStreetMap map as the browser (`src/dev/fakeMaps.tsx`, picked in
`metro.config.js`). No Maps key, no billing. Drag to pan, pinch or +/- to zoom.

3. **Nothing to do**: the map is built into tester APK `47ce2427-…` (2026-11-26).
   Later map fixes that are JS-only can go out as an OTA update to that APK.

Limit: OSM's free tiles are for light use (fine for ~20 testers). A public release needs
another tile source. The Google key steps in [maps-key-hardening.md](../maps-key-hardening.md)
are no longer needed for Android.

## C. Test on a phone

4. On the Android phone, open the APK link from the build page
    (expo.dev → `fsopelsa` → us-mobile → Builds), allow "install unknown apps", install.
5. Sign in as `tester19`. Allow location. Dark street map = B worked.
6. On a second phone (or a friend's) sign in as `tester20`. Add each other by `@handle`,
   DM, group, leave group, close and reopen the app (still signed in).
7. Then hand out the rest: [tester-distribution.md](../tester-distribution.md#message-for-testers).

JS-only fix after this → OTA update, no reinstall. Native change → new `npm run apk`
(commands: [README](../../README.md#ship-to-testers)).
