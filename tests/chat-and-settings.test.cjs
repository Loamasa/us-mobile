const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const ts = require('typescript');

// Layout hooks every screen calls; a test can still pass its own.
const LAYOUT_MODULES = {
  'react-native-safe-area-context': {
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  },
  '@/components/ui/useTabBarHeight': {
    __esModule: true,
    default: () => 80,
    TAB_BAR_CONTENT_HEIGHT: 60,
  },
};

function loadScreen(path, modules) {
  return loadModule(path, modules).default;
}

function loadModule(path, modules = {}) {
  const { outputText } = ts.transpileModule(readFileSync(path, 'utf8'), {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS },
  });
  const exports = {};
  const element = (type, props) => ({ type, props });
  runInNewContext(outputText, {
    exports,
    __DEV__: false,
    setInterval: () => 1,
    clearInterval() {},
    require: (id) => modules[id] ?? LAYOUT_MODULES[id] ?? (
      id === 'react/jsx-runtime' ? { jsx: element, jsxs: element } : {}
    ),
  }, { filename: path });
  return exports;
}

function findElement(tree, predicate) {
  if (!tree) return undefined;
  if (predicate(tree)) return tree;
  const children = tree.props?.children;
  return (Array.isArray(children) ? children : [children])
    .map((child) => findElement(child, predicate))
    .find(Boolean);
}

test('sign-out warns guests that account access is lost permanently', () => {
  const auth = { currentUser: { uid: 'guest', isAnonymous: true } };
  const messages = [];
  const SettingsScreen = loadScreen('app/(tabs)/settings.tsx', {
    react: { useEffect() {}, useState: (value) => [value] },
    'react-native': { Alert: { alert: (_title, message) => messages.push(message) } },
    'expo-router': { useRouter: () => ({}) },
    'expo-constants': { default: {} },
    '@/config/firebase': { auth },
    '@/config/constants': { COLORS: {} },
  });
  findElement(SettingsScreen(), (item) => item.props?.label === 'Sign Out').props.onPress();
  auth.currentUser.isAnonymous = false;
  findElement(SettingsScreen(), (item) => item.props?.label === 'Sign Out').props.onPress();
  assert.match(messages[0], /permanently lose access to your guest account/i);
  assert.equal(messages[1], 'Are you sure?');
});

test('chat snapshots with identical members keep the profile listeners', () => {
  let stateIndex = 0;
  let effectIndex = 0;
  let chat;
  const effects = [];
  const opened = [];
  const closed = [];
  const noop = () => () => {};
  const ChatScreen = loadScreen('app/chat/[chatId].tsx', {
    react: {
      useState: (initial) => [stateIndex++ === 1 ? chat : initial, () => {}],
      useMemo: (compute) => compute(),
      useCallback: (callback) => callback,
      useEffect: (subscribe, dependencies) => {
        const index = effectIndex++;
        const previous = effects[index];
        if (previous && dependencies.every((value, i) => Object.is(value, previous.dependencies[i]))) return;
        previous?.stop?.();
        effects[index] = { dependencies, stop: subscribe() };
      },
    },
    'expo-router': { useLocalSearchParams: () => ({ chatId: 'group' }), useRouter: () => ({}), Stack: {} },
    'firebase/auth': { onAuthStateChanged: noop },
    '@/config/firebase': { auth: { currentUser: { uid: 'me' } } },
    '@/config/constants': { COLORS: {} },
    '@/lib/firestore': {
      onChatSummary: noop, onMessages: noop, onFriends: noop,
      onUserProfile: (id) => {
        opened.push(id);
        return () => closed.push(id);
      },
    },
    '@/features/e2ee/trust': { canSend: () => false },
    '@/features/e2ee/useChatKeys': { useChatKeys: () => ({ changed: [], missing: [] }) },
    '@/features/map/useFriendLocations': { useFriendLocations: () => ({ friendLocations: {} }) },
    '@/features/presence/presence': {
      computeClusterPeers: () => ({}), deriveGroupPresence: () => ({}), largestMemberKnot: () => [],
    },
  });
  const render = (memberIds) => {
    chat = { type: 'GROUP', memberIds };
    stateIndex = effectIndex = 0;
    ChatScreen();
  };
  render(['me', 'friend']);
  render(['friend', 'me']);
  assert.deepEqual(opened.slice().sort(), ['friend', 'me']);
  assert.deepEqual(closed, []);
  render(['me']);
  assert.deepEqual(closed.slice().sort(), ['friend', 'me']);
  assert.deepEqual(opened.slice(2), ['me']);
});

test('guest recovery only uses the current auth session and explains a failed setup', async () => {
  const guest = { uid: 'guest', isAnonymous: true };
  const anotherGuest = { uid: 'another-guest', isAnonymous: true };
  const auth = { currentUser: null };
  const state = [];
  const setups = [];
  let stateIndex = 0;
  let onUser;
  const Index = loadScreen('app/index.tsx', {
    react: {
      useState: (initial) => {
        const index = stateIndex++;
        if (!(index in state)) state[index] = typeof initial === 'function' ? initial() : initial;
        return [state[index], (value) => { state[index] = value; }];
      },
      useEffect: (subscribe) => { if (!onUser) subscribe(); },
    },
    'expo-router': { Redirect: 'Redirect' },
    'firebase/auth': { onAuthStateChanged: (_auth, callback) => { onUser = callback; } },
    '@/config/firebase': { auth },
    '@/features/auth/ensureGuestProfile': { __esModule: true,
      default: () => new Promise((resolve, reject) => setups.push({ resolve, reject })),
    },
  });
  const render = () => {
    stateIndex = 0;
    return Index();
  };
  const signIn = (user) => {
    auth.currentUser = user;
    onUser(user);
  };
  render();
  signIn(guest);
  signIn(anotherGuest);
  signIn(guest);
  setups[0].resolve();
  setups[1].reject(new Error('stale failure'));
  await Promise.resolve();
  assert.notEqual(render().type, 'Redirect', 'Earlier sessions cannot finish current guest setup');

  setups[2].reject(new Error('current failure'));
  await Promise.resolve();
  const href = render().props.href;
  assert.equal(href.pathname, '/(auth)/signin');
  const SignInScreen = loadScreen('app/(auth)/signin.tsx', {
    react: { useState: (initial) => [initial] },
    'expo-router': { useRouter: () => ({}), useLocalSearchParams: () => href.params },
    '@/config/constants': { GUEST_SIGN_IN_ENABLED: false },
  });
  const notice = findElement(SignInScreen(), (item) => item.props?.accessibilityRole === 'alert');
  assert.match(notice.props.children, /finish setting up your guest account/i);
});

test('event location picker draws and moves the selected marker', () => {
  const initial = { latitude: 55.6, longitude: 13 };
  const tapped = { latitude: 55.61, longitude: 13.01 };
  let selected = initial;
  let confirmed;
  const EventLocationPicker = loadScreen('src/features/events/EventLocationPicker.tsx', {
    react: { useState: () => [selected, (value) => { selected = value; }] },
    'react-native': { View: 'View', Pressable: 'Pressable' },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ bottom: 0 }) },
    '@/components/map/AppMap': { __esModule: true, default: 'AppMap' },
    '@/components/map/MapMarker': { __esModule: true, default: 'MapMarker' },
    '@/config/constants': { MAP_DEFAULTS: {}, COLORS: { mint: '#00E096', fog: '#F2F4F6' } },
  });
  const render = () => EventLocationPicker({ initial, onConfirm: (value) => { confirmed = value; } });
  const marker = (tree) => findElement(tree, (item) => item.type === 'MapMarker');

  const opened = render();
  assert.equal(marker(opened).props.coordinate, initial);
  assert.ok(marker(opened).props.children, 'The map shim needs visible marker content');

  findElement(opened, (item) => item.type === 'AppMap').props.onPress({ nativeEvent: { coordinate: tapped } });
  const moved = render();
  assert.equal(marker(moved).props.coordinate.latitude, tapped.latitude);
  assert.equal(marker(moved).props.coordinate.longitude, tapped.longitude);
  assert.ok(marker(moved).props.children);
  findElement(moved, (item) => item.type === 'Pressable' && item.props.disabled === false).props.onPress();
  assert.equal(confirmed, marker(moved).props.coordinate);
});

test('a gathering card only offers chat when the viewer has access', () => {
  const BroadcastCard = loadScreen('src/features/broadcasts/BroadcastCard.tsx', {
    react: { useEffect() {}, useMemo: (compute) => compute(), useState: (value) => [value] },
    'react-native': { Text: 'Text', TouchableOpacity: 'TouchableOpacity' },
    '@/config/constants': { COLORS: {} },
  });
  const broadcast = {
    createdBy: 'host', memberIds: ['host', 'early', 'late'], invitedIds: [],
    expiresAt: { toDate: () => new Date(Date.now() + 60_000) },
    location: { latitude: 55.6, longitude: 13 }, radius: 100, chatId: 'original-chat',
  };
  const chatLabel = (tree) => findElement(tree, (item) => item.props?.children === 'Open Group Chat');
  assert.equal(chatLabel(BroadcastCard({ broadcast, viewerId: 'late', mode: 'MEMBER' })), undefined);
  assert.ok(chatLabel(BroadcastCard({ broadcast, viewerId: 'early', mode: 'MEMBER', onOpenChat() {} })));
});

test('the tab bar grows with the phone button bar and keeps a 20 minimum', () => {
  const heightWith = (bottom) => loadScreen('src/components/ui/useTabBarHeight.ts', {
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ bottom }) },
  })();
  assert.equal(heightWith(0), 80);
  assert.equal(heightWith(48), 108);
});

test('event start time text survives the picker round trip and rejects bad dates', () => {
  const { parseEventTime, toEventTimeInput } = loadModule('src/features/events/eventTime.ts');
  assert.equal(toEventTimeInput(parseEventTime('2026-12-24 18:05')), '2026-12-24 18:05');
  assert.equal(parseEventTime('2026-02-30 10:00'), null);
  assert.equal(parseEventTime('24/12/2026 18:05'), null);
});

test('a destructive action runs only after its confirm button', () => {
  let buttons;
  let done = 0;
  const confirmDestructive = loadScreen('src/lib/confirmDestructive.ts', {
    'react-native': { Platform: { OS: 'android' }, Alert: { alert: (_t, _m, b) => { buttons = b; } } },
  });
  confirmDestructive('End broadcast?', 'The pin disappears.', 'End', () => { done += 1; });
  assert.equal(done, 0);
  assert.equal(buttons[0].style, 'cancel');
  buttons[1].onPress();
  assert.equal(done, 1);
});

test('a photo from an interrupted event picker never becomes the profile photo', async () => {
  let pending = { canceled: false, assets: [{ uri: 'file://event.jpg' }] };
  const stored = new Map([['eventPhotoPickerOpen', '1']]);
  const image = { saveAsync: async () => ({ base64: 'AAAA' }) };
  const { pendingAvatar } = loadModule('src/features/profile/pickAvatar.ts', {
    '@react-native-async-storage/async-storage': {
      __esModule: true,
      default: { getItem: async (key) => stored.get(key) ?? null, removeItem: async (key) => { stored.delete(key); } },
    },
    // Like Android: reading the waiting photo also clears it.
    'expo-image-picker': { getPendingResultAsync: async () => { const result = pending; pending = null; return result; } },
    'expo-image-manipulator': {
      SaveFormat: { JPEG: 'jpeg' },
      ImageManipulator: { manipulate: () => ({ resize() {}, renderAsync: async () => image }) },
    },
  });
  assert.equal(await pendingAvatar(), null);
  assert.equal(stored.size, 0);
  pending = { canceled: false, assets: [{ uri: 'file://avatar.jpg' }] };
  assert.equal(await pendingAvatar(), 'data:image/jpeg;base64,AAAA', 'a profile photo is still recovered');
});

test('editing an event keeps an unchanged start time and can remove the pin', () => {
  const writes = [];
  const { updateEvent } = loadModule('src/features/events/events.ts', {
    'firebase/firestore': {
      doc: () => 'ref', deleteField: () => 'DELETE', updateDoc: (_ref, data) => writes.push(data),
      Timestamp: { fromDate: (date) => ({ date }) },
    },
  });
  const fields = { title: 'Fika', details: '', admission: 'OPEN' };
  const startsAt = new Date();
  updateEvent('e1', fields);
  updateEvent('e1', { ...fields, startsAt, location: { latitude: 55.6, longitude: 13 } });
  assert.equal(JSON.stringify(writes[0]), JSON.stringify({ ...fields, location: 'DELETE' }));
  assert.equal(writes[1].startsAt.date, startsAt);
  assert.equal(writes[1].location.latitude, 55.6);
});
