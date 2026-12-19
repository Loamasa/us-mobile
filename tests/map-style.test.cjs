const { test } = require('node:test');
const assert = require('node:assert/strict');
const { colors } = require('../tailwind.config.js').theme.extend;
const style = require('../src/config/mapStyle.json');

const paint = (id) => style.layers.find((layer) => layer.id === id).paint;

function contrast(a, b) {
  const luminance = (hex) => {
    const [r, g, bl] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

test('map land and the blank map outside Malmö use void (else run npm run map:build)', () => {
  assert.equal(style.layers[0].paint['background-color'], colors.void);
  assert.equal(paint('earth')['fill-color'], colors.void);
});

test('map labels are readable on what they sit on (WCAG AA, 4.5:1)', () => {
  const land = paint('earth')['fill-color'];
  const water = paint('water')['fill-color'];
  for (const id of ['roads_labels_minor', 'roads_labels_major', 'address_label', 'places_subplace', 'places_locality']) {
    assert.ok(contrast(paint(id)['text-color'], land) >= 4.5, id);
  }
  assert.ok(contrast(paint('water_label_lakes')['text-color'], water) >= 4.5, 'water_label_lakes');
});

test('blue friend markers stay visible on land and water (3:1)', () => {
  for (const id of ['earth', 'water']) {
    assert.ok(contrast(colors.signal, paint(id)['fill-color']) >= 3, id);
  }
});
