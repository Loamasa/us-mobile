# #0006 Chat detail restarts all profile listeners when a snapshot recreates the member array

- 2026-11-30T18:57:15Z `issue`: Chat detail restarts all profile listeners when a snapshot recreates the member array [app/chat/[chatId].tsx]
- 2026-11-30T19:03:37Z `fix`: Use stable membership and viewer dependencies for profile subscriptions. Reordered snapshots preserve subscriptions in regression test. [app/chat/[chatId].tsx]
