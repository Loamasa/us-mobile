/**
 * Puts the offline map's fonts and icons (assets/maps/fonts, sprites) inside
 * the Android APK, so MapLibre reads them as asset://maps/... with no network.
 * The map file itself ships as a Metro asset instead: MapLibre reads it in
 * byte ranges, which asset:// does not support (see AppMap.native.tsx).
 * See docs/decisions.md, 2026-12-14 "Offline map files on the phone".
 */
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

module.exports = function withMapAssets(config) {
  return withDangerousMod(config, [
    'android',
    (cfg) => {
      const from = path.join(cfg.modRequest.projectRoot, 'assets', 'maps');
      const to = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main', 'assets', 'maps');
      fs.rmSync(to, { recursive: true, force: true });
      for (const dir of ['fonts', 'sprites']) {
        fs.cpSync(path.join(from, dir), path.join(to, dir), { recursive: true });
      }
      return cfg;
    },
  ]);
};
