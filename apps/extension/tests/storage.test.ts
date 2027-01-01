import test from 'node:test';
import assert from 'node:assert/strict';
import {
  loadAlbumFromCache,
  pruneAlbumCache,
  saveAlbumToCache,
} from '../src/lib/storage.ts';

function createMemoryStorage(): Storage {
  const store: Record<string, string> = Object.create(null);
  const methods = {
    clear() {
      for (const k of Object.keys(store)) delete store[k];
    },
    getItem(key: string) {
      return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null;
    },
    key(index: number) {
      return Object.keys(store)[index] ?? null;
    },
    removeItem(key: string) {
      delete store[key];
    },
    setItem(key: string, value: string) {
      store[key] = String(value);
    },
  };

  return new Proxy(store as unknown as Storage, {
    get(_target, prop) {
      if (prop === 'length') return Object.keys(store).length;
      if (typeof prop === 'string' && prop in methods) {
        return methods[prop as keyof typeof methods];
      }
      return typeof prop === 'string' ? store[prop] : undefined;
    },
    ownKeys() {
      return Object.keys(store);
    },
    getOwnPropertyDescriptor(_target, prop) {
      if (typeof prop === 'string' && Object.prototype.hasOwnProperty.call(store, prop)) {
        return { enumerable: true, configurable: true, value: store[prop] };
      }
      return undefined;
    },
  });
}

test('extension album cache saves, loads, and prunes expired entries', async () => {
  const memoryStorage = createMemoryStorage();
  const prevLocalStorage = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', {
    value: memoryStorage,
    configurable: true,
    writable: true,
  });

  try {
    await saveAlbumToCache('album-1', { id: 'album-1', name: 'Discovery' });
    const loaded = (await loadAlbumFromCache('album-1')) as { id: string; name: string } | null;
    assert.deepEqual(loaded, { id: 'album-1', name: 'Discovery' });

    // Inject an expired entry directly and verify pruneAlbumCache removes it
    memoryStorage.setItem(
      'doutify_album_expired',
      JSON.stringify({ data: { id: 'expired' }, timestamp: Date.now() - 60 * 60 * 1000 })
    );
    await pruneAlbumCache();
    assert.equal(memoryStorage.getItem('doutify_album_expired'), null);
    assert.notEqual(memoryStorage.getItem('doutify_album_album-1'), null);
  } finally {
    Object.defineProperty(globalThis, 'localStorage', {
      value: prevLocalStorage,
      configurable: true,
      writable: true,
    });
  }
});
