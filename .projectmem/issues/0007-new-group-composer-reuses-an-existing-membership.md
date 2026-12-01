# #0007 New group composer reuses an existing membership match and discards the entered name

- 2026-11-30T18:58:46Z `issue`: New group composer reuses an existing membership match and discards the entered name [src/lib/firestore.ts]
- 2026-11-30T19:03:37Z `fix`: Composer skips membership reuse and saves the chosen name. Group regression confirms map reuse and distinct composer creation. [app/(tabs)/chats.tsx]
