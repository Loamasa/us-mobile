// Emulator-only authorization tests, run as real user tokens (never
// `Bearer owner`, which bypasses rules). Fixtures are written with the owner
// token; every assertion is made with a user token.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const authBase = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const docs = 'http://127.0.0.1:8088/v1/projects/us-v1-ff6b3/databases/(default)/documents';
const owner = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };
const prefix = `regression-${randomUUID()}`;
const paths = [];
const accounts = [];
let alice, bob, carol, dana;
const value = (x) => {
  if (x === null) return { nullValue: null };
  if (x instanceof Date) return { timestampValue: x.toISOString() };
  if (Array.isArray(x)) return { arrayValue: { values: x.map(value) } };
  if (x instanceof Uint8Array) return { bytesValue: Buffer.from(x).toString('base64') };
  if (typeof x === 'boolean') return { booleanValue: x };
  if (typeof x === 'number') return Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x };
  if (typeof x === 'object') return { mapValue: { fields: fields(x) } };
  return { stringValue: x };
};
const fields = (x) => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, value(v)]));
const docName = (path) => `projects/us-v1-ff6b3/databases/(default)/documents/${path}`;
// A well-formed envelope: the rules check its shape, they can't read inside it.
const envelope = () => ({
  v: 1, from: new Uint8Array(32), n: new Uint8Array(24), body: new Uint8Array(64), grants: { a: new Uint8Array(80) },
});
// Writes with server-set time fields, the way the app's serverTimestamp() does.
async function commit(path, data, token, serverTimeFields = [], updateMask) {
  const res = await fetch(`${docs}:commit`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ writes: [{
      update: { name: docName(path), fields: fields(data) },
      ...(updateMask ? { updateMask: { fieldPaths: updateMask } } : {}),
      updateTransforms: serverTimeFields.map((fieldPath) => ({ fieldPath, setToServerValue: 'REQUEST_TIME' })),
    }] }),
  });
  return res.status;
}
async function account(name) {
  const res = await fetch(`${authBase}/accounts:signUp?key=emulator-only`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: `${prefix}-${name}@test.invalid`, password: randomUUID(), returnSecureToken: true }),
  });
  assert.equal(res.status, 200, 'Auth emulator must be running');
  const user = await res.json(); accounts.push(user); return user;
}
// PATCH upserts. With `mask`, only the listed fields are written (an update
// of just those keys); without it the whole document is replaced.
async function write(path, data, token = 'owner', mask) {
  paths.push(path);
  const query = mask ? `?${mask.map((f) => `updateMask.fieldPaths=${f}`).join('&')}` : '';
  const res = await fetch(`${docs}/${path}${query}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ fields: fields(data) }),
  });
  return res.status;
}
async function read(path, token) {
  return (await fetch(`${docs}/${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })).status;
}
// Atomic multi-document write, the REST shape of a client writeBatch.
async function batch(writes, token) {
  const res = await fetch(`${docs}:commit`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ writes: writes.map(({ path, data, mask }) => {
      paths.push(path);
      if (data === undefined) return { delete: docName(path) };
      return { update: { name: docName(path), fields: fields(data) }, ...(mask ? { updateMask: { fieldPaths: mask } } : {}) };
    }) }),
  });
  return res.status;
}
async function fixture(path, data) { assert.equal(await write(path, data), 200, `fixture ${path}`); return path; }
const request = (from, to, status) => ({ fromUserId: from.localId, toUserId: to.localId, status });
const chat = (name) => fixture(`chats/${prefix}-${name}`, { createdBy: alice.localId, memberIds: [alice.localId, bob.localId] });
const gathering = (name) => fixture(`broadcasts/${prefix}-${name}`, {
  createdBy: alice.localId, memberIds: [alice.localId], invitedIds: [bob.localId], visibility: 'MEMBERS', text: 'Fika', chatId: null,
});
before(async () => {
  alice = await account('alice'); bob = await account('bob'); carol = await account('carol'); dana = await account('dana');
  await fixture(`locations/${alice.localId}`, { owner: alice.localId });
  await fixture(`users/${alice.localId}`, { handle: 'alice', settings: { allowFriendRequests: true } });
  await fixture(`users/${carol.localId}`, { handle: 'carol', settings: { allowFriendRequests: false } });
});
after(async () => {
  for (const path of [...new Set(paths)].reverse()) await fetch(`${docs}/${path}`, { method: 'DELETE', headers: owner });
  for (const user of accounts) {
    const res = await fetch(`${authBase}/accounts:delete?key=emulator-only`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: user.idToken }),
    });
    assert.equal(res.status, 200, 'clean up test account');
  }
});
test('unauthenticated callers cannot read a location', async () => {
  assert.equal(await read(`locations/${alice.localId}`), 403);
});
test('a stranger cannot read a location directly', async () => {
  assert.equal(await read(`locations/${alice.localId}`, bob.idToken), 403);
});

test('turning off location sharing blocks a previously prepared location write', async () => {
  const user = await account('location-sharing');
  const profilePath = `users/${user.localId}`;
  const locationPath = `locations/${user.localId}`;
  const location = { envelope: envelope(), expireAt: new Date(Date.now() + 3600e3) };
  await fixture(profilePath, { handle: 'location_sharing', settings: { globalLocationSharing: true } });
  await fixture(`users/${user.localId}/friends/${bob.localId}`, { status: 'ACTIVE' });
  paths.push(locationPath);
  assert.equal(await commit(locationPath, location, user.idToken, ['updatedAt']), 200);
  assert.equal(await read(locationPath, bob.idToken), 200);
  assert.equal(await batch([
    { path: profilePath, data: { settings: { globalLocationSharing: false } }, mask: ['settings.globalLocationSharing'] },
    { path: locationPath },
  ], user.idToken), 200);
  assert.equal(await commit(locationPath, location, user.idToken, ['updatedAt']), 403);
  assert.equal(await read(locationPath, bob.idToken), 404, 'friends can keep listening for the next location');
  assert.equal(await write(profilePath, { settings: { globalLocationSharing: true } }, user.idToken, ['settings.globalLocationSharing']), 200);
  assert.equal(await commit(locationPath, location, user.idToken, ['updatedAt']), 200);
  assert.equal(await read(locationPath, bob.idToken), 200);
});
// ── Friendship needs the list owner's consent ──
test('a stranger cannot grant themselves friendship to read a location', async () => {
  const status = await write(`users/${alice.localId}/friends/${bob.localId}`, { status: 'ACTIVE' }, bob.idToken);
  assert.deepEqual({ grant: status, read: await read(`locations/${alice.localId}`, bob.idToken) }, { grant: 403, read: 403 }, 'stranger self-grant and location read must both be denied');
});
test('an already-answered request cannot be reused to claim friendship', async () => {
  const id = `${prefix}-answered`;
  await fixture(`users/${bob.localId}/friendRequests/${id}`, request(alice, bob, 'ACCEPTED'));
  const status = await write(`users/${alice.localId}/friends/${bob.localId}`, { status: 'ACTIVE', requestId: id }, bob.idToken);
  assert.deepEqual({ grant: status, read: await read(`locations/${alice.localId}`, bob.idToken) }, { grant: 403, read: 403 });
});
test('accepting someone else\'s request does not grant friendship with a third user', async () => {
  const id = `${prefix}-from-carol-pending`;
  await fixture(`users/${bob.localId}/friendRequests/${id}`, request(carol, bob, 'PENDING'));
  const status = await batch([
    { path: `users/${bob.localId}/friendRequests/${id}`, data: { status: 'ACCEPTED' }, mask: ['status'] },
    { path: `users/${alice.localId}/friends/${bob.localId}`, data: { status: 'ACTIVE', requestId: id } },
  ], bob.idToken);
  assert.deepEqual({ grant: status, read: await read(`locations/${alice.localId}`, bob.idToken) }, { grant: 403, read: 403 });
});
test('a recipient can accept a real request and create both friend records', async () => {
  const id = `${prefix}-pending`;
  await fixture(`users/${dana.localId}/friendRequests/${id}`, request(alice, dana, 'PENDING'));
  const status = await batch([
    { path: `users/${dana.localId}/friendRequests/${id}`, data: { status: 'ACCEPTED' }, mask: ['status'] },
    { path: `users/${dana.localId}/friends/${alice.localId}`, data: { status: 'ACTIVE', requestId: id } },
    { path: `users/${alice.localId}/friends/${dana.localId}`, data: { status: 'ACTIVE', requestId: id } },
  ], dana.idToken);
  assert.deepEqual({ accept: status, read: await read(`locations/${alice.localId}`, dana.idToken) }, { accept: 200, read: 200 });
});

// ── Profiles: a handle belongs to whoever reserved it ──
test('a new profile cannot claim a handle someone else reserved', async () => {
  const handle = `${prefix}-taken`;
  await fixture(`handles/${handle}`, { userId: alice.localId });
  const guest = await account('impostor');
  assert.equal(await write(`users/${guest.localId}`, { displayName: 'Alice', handle }, guest.idToken), 403);
});
test('a new profile can use a handle its owner reserved first', async () => {
  const handle = `h${randomUUID().replace(/-/g, '').slice(0, 20)}`;
  const user = await account('newcomer');
  assert.equal(await write(`handles/${handle}`, { userId: user.localId }, user.idToken), 200);
  assert.equal(await write(`users/${user.localId}`, { displayName: 'Newcomer', handle }, user.idToken), 200);
});

// ── Profile photos: only a small inline JPEG, never a URL ──
test('a profile photo can be a small inline JPEG, and removed again', async () => {
  const path = `users/${alice.localId}`;
  const jpeg = `data:image/jpeg;base64,${Buffer.alloc(3000, 7).toString('base64')}`;
  assert.equal(await write(path, { avatarUrl: jpeg }, alice.idToken, ['avatarUrl']), 200);
  assert.equal(await write(path, { avatarUrl: null }, alice.idToken, ['avatarUrl']), 200);
});
test('a profile with an old empty photo field can still be updated', async () => {
  const path = `users/${dana.localId}`;
  await fixture(path, { handle: 'dana', avatarUrl: '', displayName: 'Dana' });
  assert.equal(await write(path, { displayName: 'Dana B' }, dana.idToken, ['displayName']), 200);
});
test('a profile photo cannot be a URL or too large', async () => {
  const path = `users/${alice.localId}`;
  assert.equal(await write(path, { avatarUrl: 'https://tracker.example/pixel.jpg' }, alice.idToken, ['avatarUrl']), 403);
  const huge = `data:image/jpeg;base64,${'A'.repeat(100001)}`;
  assert.equal(await write(path, { avatarUrl: huge }, alice.idToken, ['avatarUrl']), 403);
});

// ── Friend requests ──
test('nobody can send a friend request to themselves', async () => {
  assert.equal(await write(`users/${bob.localId}/friendRequests/${prefix}-self`, request(bob, bob, 'PENDING'), bob.idToken), 403);
});
test('a sender cannot create a request that is already accepted', async () => {
  assert.equal(await write(`users/${alice.localId}/friendRequests/${prefix}-preaccepted`, request(bob, alice, 'ACCEPTED'), bob.idToken), 403);
});
test('a recipient cannot rewrite who sent a request', async () => {
  const path = await fixture(`users/${bob.localId}/friendRequests/${prefix}-from-carol`, request(carol, bob, 'PENDING'));
  assert.equal(await write(path, { fromUserId: alice.localId }, bob.idToken, ['fromUserId']), 403);
});
test('a recipient cannot reopen an answered request', async () => {
  const path = await fixture(`users/${bob.localId}/friendRequests/${prefix}-reopen`, request(alice, bob, 'ACCEPTED'));
  assert.equal(await write(path, { status: 'PENDING' }, bob.idToken, ['status']), 403);
});
test('a friend request to someone who turned requests off is denied', async () => {
  assert.equal(await write(`users/${carol.localId}/friendRequests/${prefix}-blocked`, request(bob, carol, 'PENDING'), bob.idToken), 403);
});
test('a friend request to someone accepting requests goes through', async () => {
  paths.push(`users/${alice.localId}/friendRequests/${prefix}-ok`);
  assert.equal(await commit(`users/${alice.localId}/friendRequests/${prefix}-ok`, request(bob, alice, 'PENDING'), bob.idToken, ['createdAt']), 200);
});
test('a friend request cannot carry extra fields or a made-up time', async () => {
  const path = `users/${alice.localId}/friendRequests/${prefix}-junk`;
  paths.push(path);
  assert.equal(await commit(path, { ...request(bob, alice, 'PENDING'), junk: 'x' }, bob.idToken, ['createdAt']), 403, 'extra field');
  assert.equal(await write(path, { ...request(bob, alice, 'PENDING'), createdAt: new Date('2099-01-01') }, bob.idToken), 403, 'client time');
  assert.equal(await write(path, request(bob, alice, 'PENDING'), bob.idToken), 403, 'no time');
});

// ── Chats: members may only touch the last-message preview ──
test('chat members cannot rewrite the creator', async () => {
  const path = await fixture(`chats/${prefix}`, { createdBy: alice.localId, memberIds: [alice.localId, bob.localId] });
  assert.equal(await write(path, { createdBy: bob.localId, memberIds: [alice.localId, bob.localId] }, bob.idToken), 403);
  assert.equal(await commit(path, { lastMessage: 'Hello' }, bob.idToken, ['lastMessageAt'], ['lastMessage']), 403, 'plain-text preview');
  assert.equal(await commit(path, { lastMessage: envelope() }, bob.idToken, ['lastMessageAt'], ['lastMessage']), 200, 'encrypted preview');
});
test('chat members cannot add a stranger to the members', async () => {
  const path = await chat('add-member');
  assert.equal(await write(path, { memberIds: [alice.localId, bob.localId, carol.localId] }, bob.idToken, ['memberIds']), 403);
});
test('a stranger cannot pre-create a DM between two other people', async () => {
  const [a, b] = [alice.localId, bob.localId].sort();
  const path = `chats/dm_${a}_${b}`; paths.push(path);
  const chat = (type, memberIds, createdBy) => ({ type, createdBy, memberIds, name: null, avatarUrl: null, lastMessage: null, lastMessageAt: null });
  const create = (data, token) => commit(path, data, token, ['createdAt']);
  assert.equal(await create(chat('DM', [a, b, carol.localId], carol.localId), carol.idToken), 403, 'stranger added to the DM');
  assert.equal(await create(chat('DM', [carol.localId], carol.localId), carol.idToken), 403, 'stranger blocks the DM');
  assert.equal(await create(chat('GROUP', [carol.localId, a, b], carol.localId), carol.idToken), 403, 'stranger disguises it as a group');
  await fixture(`users/${alice.localId}/friends/${bob.localId}`, { status: 'ACTIVE' });
  assert.equal(await create(chat('DM', [a, b], alice.localId), alice.idToken), 200, 'a friend creates it');
});

test('new chat membership requires every invitee to be a friend of the creator', async () => {
  const [a, b] = [carol.localId, dana.localId].sort();
  const dm = `chats/dm_${a}_${b}`;
  const group = `chats/${prefix}-friend-group`;
  paths.push(dm, group);
  const create = (path, type, memberIds) => commit(path, {
    type, memberIds, createdBy: carol.localId, name: null, avatarUrl: null,
    lastMessage: null, lastMessageAt: null,
  }, carol.idToken, ['createdAt']);
  const dmWithoutFriend = await create(dm, 'DM', [a, b]);
  await fixture(`users/${carol.localId}/friends/${dana.localId}`, { status: 'ACTIVE' });
  const groupWithoutFriend = await create(group, 'GROUP', [carol.localId, dana.localId, bob.localId]);
  assert.deepEqual([dmWithoutFriend, groupWithoutFriend], [403, 403]);
  assert.equal(await create(dm, 'DM', [a, b]), 200);
  await fixture(`users/${carol.localId}/friends/${bob.localId}`, { status: 'ACTIVE' });
  assert.equal(await create(group, 'GROUP', [carol.localId, dana.localId, bob.localId]), 200);
});

test('a new group can include ten friends within the rules lookup limit', async () => {
  const friends = Array.from({ length: 11 }, (_, i) => `${prefix}-peer-${i}`);
  for (const id of friends) {
    await fixture(`users/${dana.localId}/friends/${id}`, { status: 'ACTIVE' });
  }
  const path = `chats/${prefix}-large-group`;
  paths.push(path);
  const create = (members) => commit(path, {
    type: 'GROUP', memberIds: [dana.localId, ...members], createdBy: dana.localId,
    name: null, avatarUrl: null, lastMessage: null, lastMessageAt: null,
  }, dana.idToken, ['createdAt']);
  assert.equal(await create(friends), 403);
  assert.equal(await create(friends.slice(0, 10)), 200);
});
test('messages must be encrypted and only members can send them', async () => {
  const chatPath = await fixture(`chats/${prefix}-messages`, { createdBy: alice.localId, memberIds: [alice.localId] });
  const message = (id) => { const path = `${chatPath}/messages/${id}`; paths.push(path); return path; };
  const send = (id, data, token) => commit(message(id), data, token, ['createdAt']);
  assert.equal(await send('plain', { senderId: alice.localId, content: 'hello' }, alice.idToken), 403, 'plain text');
  assert.equal(await send('mixed', { senderId: alice.localId, content: 'hello', envelope: envelope() }, alice.idToken), 403, 'plain text beside an envelope');
  assert.equal(await send('stranger', { senderId: bob.localId, envelope: envelope() }, bob.idToken), 403, 'non-member');
  assert.equal(await send('sealed', { senderId: alice.localId, envelope: envelope() }, alice.idToken), 200, 'encrypted');
});
// ── Gatherings: invitees answer for themselves, members link the chat ──
test('gathering invitees cannot rewrite its creator', async () => {
  const path = await gathering('creator');
  assert.equal(await write(path, { createdBy: bob.localId }, bob.idToken, ['createdBy']), 403);
});
test('gathering invitees cannot edit its text', async () => {
  const path = await gathering('text');
  assert.equal(await write(path, { text: 'Changed' }, bob.idToken, ['text']), 403);
});
test('gathering invitees cannot invite other people', async () => {
  const path = await gathering('invite');
  assert.equal(await write(path, { invitedIds: [bob.localId, carol.localId] }, bob.idToken, ['invitedIds']), 403);
});
test('a gathering invitee cannot bring someone else in when accepting', async () => {
  const path = await gathering('accept-plus-one');
  assert.equal(await write(path, {
    memberIds: [alice.localId, bob.localId, carol.localId], invitedIds: [],
  }, bob.idToken, ['memberIds', 'invitedIds']), 403);
});
test('a gathering invitee cannot join twice or pad the invite list', async () => {
  const path = await gathering('padding');
  assert.equal(await write(path, {
    memberIds: [alice.localId, bob.localId, bob.localId], invitedIds: [],
  }, bob.idToken, ['memberIds', 'invitedIds']), 403);
});
test('a gathering invitee can accept', async () => {
  const path = await gathering('accept');
  assert.equal(await write(path, { memberIds: [alice.localId, bob.localId], invitedIds: [] }, bob.idToken, ['memberIds', 'invitedIds']), 200);
});
test('a gathering invitee can decline', async () => {
  const path = await gathering('decline');
  assert.equal(await write(path, { invitedIds: [] }, bob.idToken, ['invitedIds']), 200);
});
test('a gathering cannot be created with other people already in it', async () => {
  const path = `broadcasts/${prefix}-forced`;
  paths.push(path);
  const data = (extra) => ({
    createdBy: alice.localId, envelope: envelope(), expiresAt: new Date(Date.now() + 3600e3),
    visibility: 'MEMBERS', memberIds: [alice.localId], invitedIds: [bob.localId], chatId: null, ...extra,
  });
  assert.equal(await commit(path, data({ memberIds: [alice.localId, bob.localId] }), alice.idToken, ['createdAt']), 403, 'forced member');
  assert.equal(await commit(path, data({ visibility: 'EVERYONE' }), alice.idToken, ['createdAt']), 403, 'unknown visibility');
  assert.equal(await commit(path, data({ chatId: 'someone-elses-chat' }), alice.idToken, ['createdAt']), 403, 'preset chat');
  assert.equal(await commit(path, data(), alice.idToken, ['createdAt']), 200, 'normal gathering');
});
test('a gathering member can link the spawned chat', async () => {
  const path = await gathering('chat');
  assert.equal(await write(path, { chatId: `${prefix}-chat` }, alice.idToken, ['chatId']), 200);
});

function eventFilter(fieldPath, op, filterValue) {
  return { fieldFilter: { field: { fieldPath }, op, value: value(filterValue) } };
}

async function discoverEvents(user, filter) {
  const response = await fetch(`${docs}:runQuery`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.idToken}` },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'events' }], where: filter } }),
  });
  const result = await response.json();
  return { status: response.status, documents: response.ok ? result.flatMap((entry) => entry.document?.name ?? []) : [] };
}

test('events keep visibility independent of admission across reads, lists, and requests', async () => {
  const records = [];
  for (const visible of [true, false]) {
    for (const admission of ['OPEN', 'PRIVATE']) {
      const path = `events/${prefix}-${visible}-${admission}`;
      const event = {
        creatorId: alice.localId, title: 'Weekend coffee', details: 'Bring a book',
        startsAt: new Date(Date.now() + 86_400_000), visible, admission,
        invitedIds: visible ? [] : [bob.localId, dana.localId],
      };
      assert.equal(await write(path, event, alice.idToken), 200);
      assert.equal(await read(path, alice.idToken), 200);
      assert.equal(await read(path, bob.idToken), 200);
      assert.equal(await read(path, carol.idToken), visible ? 200 : 403);
      assert.equal(await read(path), 403);
      assert.equal(await write(path, { visible: !visible }, carol.idToken, ['visible']), 403);

      const attendance = `${path}/attendance/${bob.localId}`;
      const otherAttendance = `${path}/attendance/${carol.localId}`;
      const status = admission === 'OPEN' ? 'JOINED' : 'PENDING';
      assert.equal(await write(attendance, { status }, carol.idToken), 403, 'cannot impersonate an invitee');
      if (!visible) assert.equal(await write(otherAttendance, { status }, carol.idToken), 403);
      if (admission === 'PRIVATE') {
        assert.equal(await write(attendance, { status: 'JOINED' }, bob.idToken), 403, 'cannot self-approve the initial request');
      }
      assert.equal(await write(attendance, { status }, bob.idToken), 200);
      assert.equal(await read(attendance, bob.idToken), 200);
      assert.equal(await read(attendance, carol.idToken), 403, 'attendance is private to the applicant and organizer');
      if (admission === 'PRIVATE') {
        assert.equal(await write(attendance, { status: 'JOINED' }, bob.idToken, ['status']), 403, 'cannot self-approve an existing request');
        assert.equal(await write(attendance, { status: 'JOINED' }, carol.idToken, ['status']), 403);
        assert.equal(await write(attendance, { status: 'JOINED' }, alice.idToken, ['status']), 200);
        const declined = `${path}/attendance/${dana.localId}`;
        assert.equal(await write(declined, { status: 'PENDING' }, dana.idToken), 200);
        assert.equal(await write(declined, { status: 'DECLINED' }, alice.idToken, ['status']), 200);
      }
      records.push({ path, visible });
    }
  }

  for (const user of [alice, bob, carol]) {
    const filter = { compositeFilter: { op: 'OR', filters: [
      eventFilter('visible', 'EQUAL', true),
      eventFilter('creatorId', 'EQUAL', user.localId),
      eventFilter('invitedIds', 'ARRAY_CONTAINS', user.localId),
    ] } };
    const result = await discoverEvents(user, filter);
    assert.equal(result.status, 200);
    for (const event of records) {
      assert.equal(result.documents.includes(docName(event.path)), event.visible || user !== carol);
    }
  }
  assert.equal((await discoverEvents(carol)).status, 403, 'unscoped list is denied');
});

test('event creation rejects a spoofed organizer, invalid admission, and an empty invite list', async () => {
  const path = `events/${prefix}-invalid`;
  const event = {
    creatorId: alice.localId, title: 'Coffee', details: '', startsAt: new Date(Date.now() + 86_400_000),
    visible: false, admission: 'OPEN', invitedIds: [bob.localId],
  };
  assert.equal(await write(path, event, bob.idToken), 403);
  assert.equal(await write(path, { ...event, admission: 'AUTO' }, alice.idToken), 403);
  assert.equal(await write(path, { ...event, invitedIds: [] }, alice.idToken), 403);
  assert.equal(await write(path, { ...event, startsAt: new Date(0) }, alice.idToken), 403);
});

test('an event may carry a valid map location and nothing else', async () => {
  const path = `events/${prefix}-located`;
  const event = {
    creatorId: alice.localId, title: 'Picnic', details: '', startsAt: new Date(Date.now() + 86_400_000),
    visible: true, admission: 'OPEN', invitedIds: [],
  };
  assert.equal(await write(path, { ...event, location: { latitude: 55.6, longitude: 13 } }, alice.idToken), 200);
  const bad = [
    { latitude: 91, longitude: 13 },
    { latitude: 55.6, longitude: -181 },
    { latitude: '55.6', longitude: 13 },
    { latitude: 55.6 },
    { latitude: 55.6, longitude: 13, label: 'x' },
  ];
  for (const location of bad) {
    assert.equal(await write(`${path}-bad`, { ...event, location }, alice.idToken), 403, JSON.stringify(location));
  }
  assert.equal(await write(`${path}-bad`, { ...event, location: 'Malmö' }, alice.idToken), 403);
});

test('only the organizer can cancel an event', async () => {
  const path = `events/${prefix}-cancel`;
  await fixture(path, {
    creatorId: alice.localId, title: 'Coffee', details: '', startsAt: new Date(Date.now() + 86_400_000),
    visible: true, admission: 'OPEN', invitedIds: [],
  });
  assert.equal(await fetch(`${docs}/${path}`, { method: 'DELETE', headers: { Authorization: `Bearer ${bob.idToken}` } }).then((r) => r.status), 403);
  assert.equal(await fetch(`${docs}/${path}`, { method: 'DELETE', headers: { Authorization: `Bearer ${alice.idToken}` } }).then((r) => r.status), 200);
});

test('only the organizer can edit an event, and only its editable fields', async () => {
  const event = {
    creatorId: alice.localId, title: 'Coffee', details: '', startsAt: new Date(Date.now() + 86_400_000),
    visible: true, admission: 'OPEN', invitedIds: [], location: { latitude: 55.6, longitude: 13 },
  };
  const path = await fixture(`events/${prefix}-edit`, event);
  const edit = {
    title: 'Fika', details: 'Bring a book', startsAt: new Date(Date.now() + 90_000_000),
    admission: 'PRIVATE', location: { latitude: 55.7, longitude: 13.1 },
  };
  const all = Object.keys(edit);
  assert.equal(await write(path, edit, bob.idToken, all), 403);
  assert.equal(await write(path, edit, alice.idToken, all), 200);
  assert.equal(await write(path, {}, alice.idToken, ['location']), 200, 'the pin can be removed');
  const refused = {
    title: '', details: 'x'.repeat(601), startsAt: new Date(Date.now() - 1000), admission: 'AUTO',
    location: { latitude: 91, longitude: 13 }, visible: false, invitedIds: [bob.localId],
    creatorId: bob.localId, extra: 'x',
  };
  for (const [field, bad] of Object.entries(refused)) {
    assert.equal(await write(path, { [field]: bad }, alice.idToken, [field]), 403, field);
  }

  const startsAt = (hoursAgo) => new Date(Date.now() - hoursAgo * 3600e3);
  const running = await fixture(`events/${prefix}-edit-running`, { ...event, startsAt: startsAt(2) });
  const over = await fixture(`events/${prefix}-edit-over`, { ...event, startsAt: startsAt(4) });
  assert.equal(await write(running, { title: 'Fika' }, alice.idToken, ['title']), 200, 'unchanged past start time');
  assert.equal(await write(running, { startsAt: startsAt(1) }, alice.idToken, ['startsAt']), 403);
  assert.equal(await write(over, { title: 'Fika' }, alice.idToken, ['title']), 403);
  assert.equal(await write(over, { startsAt: edit.startsAt }, alice.idToken, ['startsAt']), 403, 'cannot reopen');
});

test('an event header photo follows the event visibility and only the organizer changes it', async () => {
  const event = {
    creatorId: alice.localId, title: 'Coffee', details: '', startsAt: new Date(Date.now() + 86_400_000),
    visible: false, admission: 'OPEN', invitedIds: [bob.localId],
  };
  const path = await fixture(`events/${prefix}-photo`, event);
  const photo = `${path}/photos/header`;
  const image = 'data:image/jpeg;base64,AAAA';
  assert.equal(await write(photo, { image }, bob.idToken), 403);
  assert.equal(await read(photo, bob.idToken), 404, 'an invitee may look before there is a photo');
  assert.equal(await write(photo, { image }, alice.idToken), 200);
  assert.equal(await read(photo, bob.idToken), 200);
  assert.equal(await read(photo, carol.idToken), 403);
  assert.equal(await read(photo), 403);
  const largest = image + 'A'.repeat(300_000 - image.length);
  assert.equal(await write(photo, { image: largest }, alice.idToken), 200);
  assert.equal(await write(photo, { image: `${largest}A` }, alice.idToken), 403);
  assert.equal(await write(photo, { image: 'https://example.com/a.jpg' }, alice.idToken), 403);
  assert.equal(await write(photo, { image, extra: 'x' }, alice.idToken), 403);
  assert.equal(await write(`${path}/photos/other`, { image }, alice.idToken), 403);

  const cancel = (eventPath) => [{ path: `${eventPath}/photos/header` }, { path: eventPath }];
  assert.equal(await batch(cancel(path), bob.idToken), 403);
  assert.equal(await batch(cancel(path), alice.idToken), 200);
  assert.equal(await read(photo, 'owner'), 404, 'cancelling removes the photo');
  const bare = await fixture(`events/${prefix}-no-photo`, event);
  assert.equal(await batch(cancel(bare), alice.idToken), 200, 'cancelling works without a photo');
});

test('attendance closes three hours after an event starts', async () => {
  const startsAt = (hoursAgo) => new Date(Date.now() - hoursAgo * 3600e3);
  const event = { creatorId: alice.localId, title: 'Coffee', details: '', visible: true, invitedIds: [] };
  const live = await fixture(`events/${prefix}-active`, { ...event, admission: 'OPEN', startsAt: startsAt(2) });
  const past = await fixture(`events/${prefix}-past`, { ...event, admission: 'OPEN', startsAt: startsAt(4) });
  const pastPrivate = await fixture(`events/${prefix}-past-private`, { ...event, admission: 'PRIVATE', startsAt: startsAt(4) });
  assert.equal(await write(`${live}/attendance/${bob.localId}`, { status: 'JOINED' }, bob.idToken), 200);
  assert.equal(await write(`${past}/attendance/${bob.localId}`, { status: 'JOINED' }, bob.idToken), 403);
  assert.equal(await write(`${pastPrivate}/attendance/${bob.localId}`, { status: 'PENDING' }, bob.idToken), 403);
  const request = await fixture(`${pastPrivate}/attendance/${dana.localId}`, { status: 'PENDING' });
  assert.equal(await write(request, { status: 'JOINED' }, alice.idToken, ['status']), 403);
  assert.equal(await write(request, { status: 'DECLINED' }, alice.idToken, ['status']), 200);
});
