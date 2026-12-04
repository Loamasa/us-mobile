# Tester distribution

> Get **us** on friends' phones. Android only. Plan: [PLAN.md](../PLAN.md).

## Short version

1. Build tester APK in EAS cloud → get install link.
2. Send each tester the link + their own row from `testers-credentials-us-v1-ff6b3.csv` (Account ID + password).
3. They install, sign in, set display name, add each other by `@handle`.

Why not Expo Go? Expo Go need your PC running + your emulators. APK talk to real Firebase from anywhere.

## Before first build (one time)

Backend = Firebase `us-v1-ff6b3`. Already done: rules + indexes deployed (2026-11-25),
Email/Password + Anonymous (guest) sign-in on, `tester01`–`tester20` recreated (2026-11-27).
On a new PC, or after changing rules:

```bash
npx firebase login
npx firebase deploy --only auth,firestore
node src/dev/provisionTesters.js --count 20   # checks all, adds missing
npx eas-cli@25.3.0 login                      # Expo account fsopelsa
```

Keep `tester19` + `tester20` for your own smoke tests; hand out `tester01`–`tester18`.

Keep sign-up open (Firebase console → Authentication → Settings → User actions): existing guests need it. The guest button is hidden since 2026-12-03 (`GUEST_SIGN_IN_ENABLED` in `src/config/constants.ts`); set it to `true` to bring it back.

## Build + share

```bash
npm run apk
```

- 10–30 min in Expo cloud (free queue). Done → terminal + https://expo.dev show the build page. Send testers the direct `.apk` download link from that page: it starts the download at once.
- Send link any way (WhatsApp, Signal, mail). Normal HTTPS link.
- JS-only fix → no rebuild, if the runtime still matches the testers' APK (check: [README → Ship to testers](../README.md#ship-to-testers)):

```bash
npx eas-cli@25.3.0 update --channel tester --environment preview --message "fix chat send"
```

- Native change (new native package, app.json plugin, permission) → `npm run apk` again. Testers install **over** the old app, never uninstall first (uninstall = new key, old messages + spots gone).

## Message for testers

Fastest: one ready message per tester (link + their own Account ID and password) with one-tap
SMS / Email / WhatsApp / Copy buttons. Nothing is sent for you:

```bash
node src/dev/testerInvites.js --csv testers-credentials-us-v1-ff6b3.csv --link <APK link> --handle <your handle> --skip tester19,tester20
```

Writes `testers-invites.html` (gitignored — holds passwords; delete when done). `--print` = plain
text, `--template <file>` = own wording. Other ways to hand out the APK (Firebase App Distribution,
Play internal testing): [invites-and-distribution.md](invites-and-distribution.md).

Or copy + paste:

> 1. Open the link on your Android phone, download the APK.
> 2. Android warns about unknown apps — allow it for your browser (it's our app, not from the store).
> 3. Open **us**, swipe the intro, sign in with the **Account ID** and **password** I sent you.
> 4. Allow location when asked — friends see you ONLY while you're inside a place you set yourself. Ghost mode hides you anytime.
>    Messages are end-to-end encrypted: if you uninstall the app, old messages can't be recovered.
> 5. Settings → **My Account** → change display name, and change your password so only you know it. There is no email reset, so remember it.
> 6. Chats tab → person-plus icon (or **Add Friend**) → type my handle.
> 7. Try DMs and a group chat. Tell me what breaks (screenshot helps).

## Accounts

- `testers-credentials-us-v1-ff6b3.csv` (repo root, gitignored). Give one row per person. Never post whole file.
- Password reset: fake `@us.test` mail can't get mail. Reset in Firebase console
  (Authentication → Users → ⋮ → Reset password), or delete the user and re-run the provision script.
- Re-run is safe: existing accounts + chosen names untouched. A tester who changed their password shows as ❌ "password unknown": normal, nothing changed.
- Wipe a test round: manual in Firebase console for now.

## Tell testers

- App closed = friends don't see you move (no background location yet).
- Crashes not auto-reported yet → screenshot + tell.
- Admin can't read messages, location or spots ([encrypted](encryption.md)), but can see name, handle, bio, who is friends and when. Admin also holds your starting password until you change it: with it, admin could sign in as you and read new messages. Your friends would get a key warning.
- App closed = you get no alert. Check Chats tab for the unread dot.
