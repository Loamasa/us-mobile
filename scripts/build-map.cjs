/**
 * Builds the offline map the Android app ships (docs/decisions.md, 2026-12-14):
 *   assets/maps/malmo.pmtiles   Malmö, cut from a Protomaps world build (needs the `pmtiles` tool on PATH)
 *   assets/maps/fonts, sprites  label fonts and icons, from protomaps/basemaps-assets
 *   src/config/mapStyle.json    dark Protomaps style with Swedish labels
 *
 * Usage: npm run map:build              (style always; map file, fonts and icons only when missing)
 *        npm run map:build -- --tiles   (also cut the map file again)
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { layers, namedFlavor } = require('@protomaps/basemaps');

const ROOT = path.join(__dirname, '..');
const MAPS = path.join(ROOT, 'assets', 'maps');
const MAP_FILE = path.join(MAPS, 'malmo.pmtiles');
const STYLE_FILE = path.join(ROOT, 'src', 'config', 'mapStyle.json');

// Protomaps keeps daily world builds for a limited time. To cut again, pick a
// current one from https://maps.protomaps.com/builds and update this line.
const WORLD_BUILD = 'https://build.protomaps.com/20261214.pmtiles';
// Malmö municipality as [west, south, east, north]. AppMap reads it back from the style.
const BOUNDS = [12.85, 55.48, 13.2, 55.66];
const ASSETS = 'https://raw.githubusercontent.com/protomaps/basemaps-assets/028c18f713baecad011301ff7a69acc39bcc2ae7';
// The style also names Noto Sans Devanagari, used only for Hindi names at world zoom: not shipped.
const FONTS = ['Noto Sans Regular', 'Noto Sans Medium', 'Noto Sans Italic'];
// shortcut: only the glyph ranges Malmö labels use from zoom 6 up (scanned 2026-12-14);
// labels in other scripts appear only at world zoom and lose those letters. Rescan when adding regions.
const GLYPH_RANGES = ['0-255', '256-511', '512-767', '8192-8447'];
const SPRITES = ['dark.json', 'dark.png', 'dark@2x.json', 'dark@2x.png'];

async function download(url, file) {
  if (fs.existsSync(file)) return;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  console.log('downloaded', path.relative(ROOT, file));
}

async function main() {
  if (process.argv.includes('--tiles') || !fs.existsSync(MAP_FILE)) {
    execFileSync('pmtiles', ['extract', WORLD_BUILD, MAP_FILE, `--bbox=${BOUNDS.join(',')}`], { stdio: 'inherit' });
  }
  for (const font of FONTS) {
    for (const range of GLYPH_RANGES) {
      await download(`${ASSETS}/fonts/${encodeURIComponent(font)}/${range}.pbf`, path.join(MAPS, 'fonts', font, `${range}.pbf`));
    }
  }
  for (const sprite of SPRITES) {
    await download(`${ASSETS}/sprites/v4/${sprite}`, path.join(MAPS, 'sprites', sprite));
  }

  const style = {
    version: 8,
    // Read from the APK's assets folder (plugins/withMapAssets.js).
    glyphs: 'asset://maps/fonts/{fontstack}/{range}.pbf',
    sprite: 'asset://maps/sprites/dark',
    sources: {
      // AppMap adds the url: the map file's path on the phone is only known at runtime.
      protomaps: { type: 'vector', bounds: BOUNDS, attribution: '© OpenStreetMap contributors' },
    },
    layers: layers('protomaps', namedFlavor('dark'), { lang: 'sv' }),
  };
  fs.writeFileSync(STYLE_FILE, `${JSON.stringify(style, null, 2)}\n`);
  console.log('wrote', path.relative(ROOT, STYLE_FILE), `(${style.layers.length} layers)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
