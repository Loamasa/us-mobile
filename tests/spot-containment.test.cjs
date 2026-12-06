const { test } = require('node:test');
const assert = require('node:assert/strict');
const { default: findContainingSpot } = require('../.expo/test-build/features/spots/findContainingSpot.js');

// 0.001 degrees of latitude is about 111 m.
const spot = (changes = {}) => ({
  id: 'home', name: 'Home', emoji: '🏠', isActive: true, radius: 200,
  location: { latitude: 55.6, longitude: 13 }, ...changes,
});
const at = (lat) => findContainingSpot(lat, 13, [spot()]);

test('a point inside the radius is in the spot', () => assert.equal(at(55.6005)?.id, 'home'));
test('a point outside the radius is not', () => assert.equal(at(55.603), null));
test('the radius edge counts as inside', () => {
  assert.equal(findContainingSpot(55.6, 13, [spot({ radius: 0 })])?.id, 'home');
});
test('an inactive spot never shares the position', () => {
  assert.equal(findContainingSpot(55.6, 13, [spot({ isActive: false })]), null);
});
test('a spot outside its schedule never shares the position', () => {
  const monday = new Date(2026, 11, 7, 12, 0); // Monday 12:00 local time
  const schedule = { days: [2], start: '08:00', end: '17:00' }; // Tuesdays only
  assert.equal(findContainingSpot(55.6, 13, [spot({ schedule })], monday), null);
  assert.equal(findContainingSpot(55.6, 13, [spot({ schedule: { ...schedule, days: [1] } })], monday)?.id, 'home');
});
test('the first matching active spot wins', () => {
  const spots = [spot({ id: 'off', isActive: false }), spot({ id: 'work' })];
  assert.equal(findContainingSpot(55.6, 13, spots)?.id, 'work');
});
