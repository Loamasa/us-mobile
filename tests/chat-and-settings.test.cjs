const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const ts = require('typescript');

function loadScreen(path, modules) {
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
    require: (id) => modules[id] ?? (
      id === 'react/jsx-runtime' ? { jsx: element, jsxs: element } : {}
    ),
  }, { filename: path });
  return exports.default;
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
