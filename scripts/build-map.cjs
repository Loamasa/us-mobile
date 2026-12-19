/**
 * Builds the offline map the Android app ships (docs/decisions.md, 2026-12-14):
 *   assets/maps/malmo.pmtiles   Malmö, cut from a Protomaps world build (needs the `pmtiles` tool on PATH)
 *   assets/maps/fonts, sprites  label fonts and icons, from protomaps/basemaps-assets
 *   src/config/mapStyle.json    Protomaps layers in our design system colours, Swedish labels
 *
 * Usage: npm run map:build              (style always; map file, fonts and icons only when missing)
 *        npm run map:build -- --tiles   (also cut the map file again)
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { layers, namedFlavor } = require('@protomaps/basemaps');
const { colors } = require('../tailwind.config.js').theme.extend;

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

/** A design system colour mixed into void: 0 = void, 1 = the full colour. */
function tint(name, amount) {
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const from = rgb(colors.void);
  const mixed = rgb(colors[name]).map((to, i) => Math.round(from[i] + (to - from[i]) * amount));
  return `#${mixed.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Void land, fog streets and labels, a hint of signal in water and mint in parks.
 * Full-strength accents are left to the markers, so friends stand out (docs/decisions.md, 2026-12-19).
 */
function mapFlavor() {
  const stock = namedFlavor('dark');
  const fill = (keys, color) => Object.fromEntries(keys.map((key) => [key, color]));
  const road = { other: 0.1, minor: 0.14, link: 0.18, major: 0.2, highway: 0.27 };
  const roads = Object.entries(road).flatMap(([kind, amount]) => [
    [`bridges_${kind}`, tint('fog', amount)],
    [`tunnel_${kind}`, tint('fog', amount / 2)],
    [kind, tint('fog', amount)],
  ]);
  return {
    ...stock,
    ...fill(Object.keys(stock).filter((key) => /casing|halo/.test(key)), colors.void),
    ...fill(['background', 'earth'], colors.void),
    ...fill(['hospital', 'industrial', 'school', 'pedestrian', 'scrub_a', 'scrub_b', 'glacier', 'sand', 'beach', 'aerodrome', 'zoo', 'military'], tint('fog', 0.04)),
    ...fill(['park_a', 'park_b', 'wood_a', 'wood_b'], tint('mint', 0.1)),
    ...fill(['runway', 'pier', 'buildings'], tint('fog', 0.1)),
    water: tint('signal', 0.14),
    ...Object.fromEntries(roads),
    minor_service: tint('fog', road.other),
    minor_a: tint('fog', road.minor),
    minor_b: tint('fog', road.minor),
    railway: tint('fog', 0.16),
    boundaries: tint('fog', 0.35),
    ...fill(['roads_label_minor', 'address_label', 'subplace_label', 'state_label', 'country_label', 'ocean_label'], tint('fog', 0.55)),
    roads_label_major: tint('fog', 0.65),
    city_label: tint('fog', 0.8),
    pois: fill(Object.keys(stock.pois), tint('fog', 0.6)),
    landcover: fill(Object.keys(stock.landcover), colors.void),
  };
}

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
    layers: layers('protomaps', mapFlavor(), { lang: 'sv' }),
  };
  fs.writeFileSync(STYLE_FILE, `${JSON.stringify(style, null, 2)}\n`);
  console.log('wrote', path.relative(ROOT, STYLE_FILE), `(${style.layers.length} layers)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
