# Guest sign-in fix + own location dot Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bring the interrupted-guest-sign-in fix `efc8dfc` into `fel/phase1`, and draw the user's own location dot on the Android/web OSM map shim.

**Architecture:** `efc8dfc` writes the guest handle and profile in one Firestore batch (`ensureGuestProfile`) and finishes an interrupted setup at the auth gate (`app/index.tsx`). The OSM shim (`src/dev/fakeMaps.tsx`) ignores `showsUserLocation`, so the dot `MySpotsModal` already draws moves into one shared component used by all three maps.

**Tech Stack:** Expo SDK 58, React Native, Firebase JS SDK 12, NativeWind.

**Spec:** the short design approved in conversation on 2026-12-03:
1. Apply `efc8dfc` with `git cherry-pick -n` on `fel/phase1` (no new branch).
2. Move `MySpotsModal`'s dot into `src/components/map/MyLocationDot.tsx`; use it in `MySpotsModal`, `app/(tabs)/map.native.tsx`, `app/(auth)/spots.native.tsx`, Android/web only (not iOS).
3. `map.native.tsx` hides the dot in ghost mode. `spots.native.tsx` keeps the fix it already reads.
4. Run `npm run typecheck`, `npm test`, `npm run check:emulators`; update `STATUS.md` + `docs/CHANGELOG.md`. Leave everything uncommitted.

## Global Constraints

- Stay on `fel/phase1`. No branch, no commit, no push.
- Rule check already done: `firestore.rules` users create uses `getAfter(handles/{handle})`, which sees the batch's handle write; `guest_` + 6 base-36 chars matches `^[a-z0-9_]{2,30}$`. Do not change `firestore.rules`.
- Moved code keeps its behaviour: the dot stays 14×14, `COLORS.signal` fill, 2 px white border, `anchor={{ x: 0.5, y: 0.5 }}`, and is skipped on iOS (Fabric clipping bug).

## Review Focus

1. Ghost mode on: no own dot on the main map, and it returns when ghost mode turns off.
2. Location permission not granted: no dot, no crash, on all three maps.
3. iOS: the dot is never drawn (built-in layer is used instead).
4. Guest setup fails at the auth gate (offline): user lands on sign-in, and tapping "guest" again reuses the same anonymous account.
5. First handle candidate taken: setup tries another and leaves the taken handle alone (covered by `tests/firebase-sdk.cjs` from `efc8dfc`).

---

### Task 1: Guest sign-in fix

**Files:**
- Create: `src/features/auth/ensureGuestProfile.ts` (from `efc8dfc`)
- Modify: `app/(auth)/signin.tsx`, `app/index.tsx`, `tests/firebase-sdk.cjs`, `tsconfig.checks.json`

**Interfaces:**
- Produces: `ensureGuestProfile(db: Firestore, uid: string): Promise<void>` (default export).

- [ ] **Step 1:** `git cherry-pick -n efc8dfc`. If `tsconfig.checks.json` conflicts, keep every current entry and add `"src/features/auth/ensureGuestProfile.ts"`. Then unstage only the five picked paths (`git restore --staged -- <those paths>`), never `.`: the index already holds the user's staged `.projectmem/` deletions.
- [ ] **Step 2:** `npm run typecheck` → exit 0.
- [ ] **Step 3:** `npm run check:emulators` → output includes `PASS: guest profile and handle are written together and an interrupted setup is finished` and the rules tests pass.

### Task 2: Own location dot on the shim

**Files:**
- Create: `src/components/map/MyLocationDot.tsx`
- Modify: `src/features/spots/MySpotsModal.tsx:375-392`, `app/(tabs)/map.native.tsx` (inside `<MapView>` near line 484), `app/(auth)/spots.native.tsx:90-100` and its `<MapView>` (~line 236)

**Interfaces:**
- Produces: `MyLocationDot({ position }: { position: { lat: number; lng: number } | null }): JSX.Element | null`. Returns `null` on iOS or when `position` is null. Renders the shim `Marker` from `react-native-maps` with the dot `View` from `MySpotsModal`, moved as-is.

- [ ] **Step 1:** Create `MyLocationDot`; replace the block in `MySpotsModal` with `<MyLocationDot position={myPosition} />` and drop the imports that become unused.
- [ ] **Step 2:** `map.native.tsx`: add `<MyLocationDot position={ghostMode ? null : userLocation} />` inside `<MapView>`.
- [ ] **Step 3:** `spots.native.tsx`: add `const [myPosition, setMyPosition] = useState<{ lat: number; lng: number } | null>(null)`; in the quiet-fix effect call `setMyPosition(fix)` next to `animateTo`; add `<MyLocationDot position={myPosition} />` inside `<MapView>`.
- [ ] **Step 4:** `npm run typecheck` and `npm test` → both exit 0.
- [ ] **Step 5:** Manual: `npm run emulators` + `npm run seed` + `npm run web`, sign in, grant location. Dot shows on the map; toggle ghost mode → dot gone, toggle back → dot back.

### Task 3: Docs

**Files:** `STATUS.md`, `docs/CHANGELOG.md`

- [ ] **Step 1:** `STATUS.md`: add a dated `Last Updated` line (newest first) saying the guest fix and the own-location dot are in `fel/phase1`, uncommitted, and still ship with open item 1 (rules deploy + OTA).
- [ ] **Step 2:** `docs/CHANGELOG.md`: one 2026-12-03 entry for each change.
- [ ] **Step 3:** No commit (user asked to review first).
