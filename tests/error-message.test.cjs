const test = require('node:test');
const assert = require('node:assert/strict');
const errorMessage = require('../.expo/test-build/lib/errorMessage.js').default;

const FALLBACK = 'Try again.';

function codeError(code, message = 'FirebaseError: raw technical text') {
  return Object.assign(new Error(message), { name: 'FirebaseError', code });
}

test('Firebase codes map to plain words, never the raw message', () => {
  assert.match(errorMessage(codeError('unavailable'), FALLBACK), /offline/);
  assert.match(errorMessage(codeError('auth/network-request-failed'), FALLBACK), /offline/);
  assert.match(errorMessage(codeError('permission-denied'), FALLBACK), /access/);
});

test('an unknown Firebase code gets the fallback', () => {
  assert.equal(errorMessage(codeError('internal'), FALLBACK), FALLBACK);
});

test("the app's own errors keep their sentence", () => {
  const e = new Error('A new group chat can include up to 10 friends.');
  assert.equal(errorMessage(e, FALLBACK), e.message);
});

test('bugs and non-errors get the fallback', () => {
  assert.equal(errorMessage(new TypeError("Cannot read properties of undefined"), FALLBACK), FALLBACK);
  assert.equal(errorMessage('boom', FALLBACK), FALLBACK);
  assert.equal(errorMessage(null, FALLBACK), FALLBACK);
  assert.equal(errorMessage(new Error(''), FALLBACK), FALLBACK);
});
