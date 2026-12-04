// tests/setup.js
// Node 22+ exposes a global `localStorage` accessor that returns undefined unless
// the process is started with --localstorage-file. Because vitest's jsdom
// environment only copies jsdom globals that do not already exist on the Node
// global, that accessor shadows jsdom's real implementation and `window.localStorage`
// ends up undefined in tests. Install a small spec-compliant shim when that happens.

function createStorage() {
  const store = new Map();
  return {
    getItem(key) {
      const k = String(key);
      return store.has(k) ? store.get(k) : null;
    },
    setItem(key, value) {
      store.set(String(key), String(value));
    },
    removeItem(key) {
      store.delete(String(key));
    },
    clear() {
      store.clear();
    },
    key(index) {
      const keys = Array.from(store.keys());
      return index >= 0 && index < keys.length ? keys[index] : null;
    },
    get length() {
      return store.size;
    }
  };
}

if (typeof window !== 'undefined' && !window.localStorage) {
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    writable: true,
    enumerable: true,
    value: createStorage()
  });
}

if (typeof window !== 'undefined' && !window.sessionStorage) {
  Object.defineProperty(window, 'sessionStorage', {
    configurable: true,
    writable: true,
    enumerable: true,
    value: createStorage()
  });
}
