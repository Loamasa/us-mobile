// Native fingerprint (runtimeVersion policy "fingerprint"): keep files that
// never change native code out of it, so editing them can't strand OTA updates.
// .gitignore and package.json scripts both broke OTA delivery before (2026-11-27, 2026-12-03).
/** @type {import('@expo/fingerprint').Config} */
const config = {
  sourceSkips: ['GitIgnore', 'PackageJsonScriptsAll'],
};
module.exports = config;
