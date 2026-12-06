# us — Privacy Notice

> DRAFT for review. This is the hostable copy of the in-app notice
> (`app/settings/privacy-notice.tsx`) — keep the two in sync. Host this page
> (e.g. Firebase Hosting) before the Play listing; the same page can carry the
> account-deletion request flow Play requires.

_Last updated: 6 December 2026_

## Who is responsible

**us** is a nonprofit project run by Pål Schakonat, Malmö, Sweden.
Contact for anything in this notice: **pal.schakonat@gmail.com**.

## What we store

- **Account**: sign-in email (tester accounts only; guests have none), display name, unique handle, bio, and a profile photo if you add one.
- **Spots**: the places you define. Your spots list is visible only to you.
- **Location**: see the next section — this is the one that matters.
- **Messages**: your chats and group chats.
- **Connections**: your friends and friend requests.
- **Gatherings**: pins you create or join, and who is invited.
- **Scheduled events**: title, details, start time, any map location you add, invitations, and attendance. Signed-in users can see visible events. For invisible events, the event is visible to the organizer and invitees. Each attendance record is visible to the attendee and organizer.

## Location — the important part

- Your position is shared **only while you are inside one of your own active
  spots**, and **only with your friends**.
- In transit you are invisible — the location record is **deleted**, not
  hidden.
- **Ghost mode** turns off live location sharing. The app removes your live location from Firebase when the setting syncs. Event locations you added stay with their events.
- Friends who can see you also see the **name of the spot** you are at.
- The app ignores a location record after **24 hours**, and deletes it the next time you open the app outside your spots, or sign out.

## Encryption

Messages, group names, your location, your spots, signals and gathering details
are **end-to-end encrypted**: they leave your phone encrypted and only the people
they are meant for can read them. We cannot read them, and neither can Google.
The encryption key stays on your phone, so if you uninstall the app or change
phone, old messages and spots **cannot be recovered**.

We can still see what the service needs to work: your display name, handle,
bio and profile photo, who is friends and in which chat, and when things happen (not what was said).
Scheduled event data, including any map location you add, is stored in Firebase without end-to-end encryption and can be accessed by project administrators.
The encryption has not been independently audited yet.

## Where it lives

Data is stored in **Google Firebase** (Google Cloud), acting as our
processor. Data may be processed in the United States under the **EU–US Data
Privacy Framework** and **Standard Contractual Clauses** (Google Cloud Data
Processing Terms).

If the app crashes, tester builds send a technical crash report (error and
device details — never your location or messages) to **Sentry**, our
error-monitoring processor.

**Expo Observe** sends performance diagnostics to Expo so project maintainers can measure startup time and investigate slow launches. Diagnostics can include app and device details, screen names, battery and network conditions, summaries of startup requests, and technical errors. Debug builds also send diagnostics during testing.

The map loads its picture tiles from **OpenStreetMap**, so its servers see your
IP address and which part of the map you are viewing, but not who you are.
Searching for an address on Android uses your phone's own geocoder, which sends
the address text to **Google**.

We run **no ads** and we never sell data.

## Your rights (GDPR)

You can request:

- a **copy** of your data (access / portability),
- **correction** of wrong data,
- **deletion** of your account and everything attached to it.

Email **pal.schakonat@gmail.com** — requests are handled within one month
(usually much faster at this stage). Guest accounts have no email: tell us
your handle. After a guest signs out or uninstalls, nobody can open that account
again, but its data stays until you ask us to delete it. You may also lodge a complaint with the
Swedish Authority for Privacy Protection (**IMY**, [imy.se](https://imy.se)).

## Testing phase

This app is currently in a closed trusted-tester phase. Testers are adults
(18+) who received the app personally from the developer, with a tester account
or as a guest (no email or password; the guest account lives only on that phone).
