# Dependency audit

> Last checked 2026-12-06. Run `npm audit` and `npm audit --omit=dev` to refresh these counts.

**62 affected dependency entries** in the full tree (57 moderate, 5 high). With dev dependencies omitted, npm reports 42 moderate entries and zero high. npm also counts packages that depend on an affected package, so these numbers are counts of tree entries.

## Open

| Path | Advisory | What to do |
| --- | --- | --- |
| Firebase CLI and its build tooling → `tar` 7.5.24 | High, including [GHSA-7c32-79xj-j3jp](https://github.com/advisories/GHSA-7c32-79xj-j3jp) | Latest Firebase CLI tested in the registry (`15.38.1`) still requires `tar` 7. Track an upstream release that accepts a patched version. Verify emulator startup and Firebase commands before adopting it. |
| Firebase CLI → Pub/Sub 5 → OpenTelemetry Core 1.30.1 | Moderate: [GHSA-8988-4f7v-96qf](https://github.com/advisories/GHSA-8988-4f7v-96qf) | Track a Firebase CLI update that resolves a patched OpenTelemetry release. |
| Expo and Sentry build tooling → `glob` | Moderate: [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4), [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c), [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) | Track compatible Expo SDK and Sentry updates. Rerun both bundle exports and Expo compatibility checks when upgrading. |
| `glob` → `minimatch` | Moderate: [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249), [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | Track patched versions through the owning packages. |

A dry run of `npm audit fix --dry-run --ignore-scripts` still reported a high advisory. The lockfile is unchanged. Recheck Android's runtime fingerprint after any dependency upgrade.

## Overrides in `package.json`

Keep until upstream ships the fix, then remove:
`@grpc/grpc-js` 1.14.6 (Firestore), PostCSS 8.5.31, `postcss-selector-parser` 7.1.7
(Tailwind 3 — CSS output checked byte-identical), UUID 11.1.1 (`@expo/ngrok`, `gaxios`).
npm 10 can keep stale nested versions on incremental installs → check `npm ls --all` + lockfile.

## App privacy

Separate from deps. See [encryption](encryption.md) for what is protected and its limits.
Rules checked on emulator (`tests/security.rules.test.cjs`) and on the real backend once.
