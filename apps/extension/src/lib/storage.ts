export interface PageState {
    query: string;
    submittedQuery: string;
    albums: any[];
    totalResults: number;
    hasSearched: boolean;
    sortOrder: 'asc' | 'desc' | null;
    page: number;
    selectedAlbumId: string | null;
}

export interface CachedAlbum {
    data: any;
    timestamp: number;
}

const STORAGE_KEY = 'doutify_page_state';
const ALBUM_CACHE_PREFIX = 'doutify_album_';
const CACHE_DURATION_MS = 30 * 60 * 1000; // 30 minutes

export const savePageState = async (state: PageState) => {
    try {
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
            await chrome.storage.local.set({ [STORAGE_KEY]: state });
        } else {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        }
    } catch (error) {
        console.error('Failed to save page state:', error);
    }
};

export const loadPageState = async (): Promise<PageState | null> => {
    try {
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
            const result = await chrome.storage.local.get(STORAGE_KEY);
            return (result[STORAGE_KEY] as PageState) || null;
        } else {
            const stored = localStorage.getItem(STORAGE_KEY);
            return stored ? JSON.parse(stored) : null;
        }
    } catch (error) {
        console.error('Failed to load page state:', error);
        return null;
    }
};

export const clearPageState = async () => {
    try {
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
            await chrome.storage.local.remove(STORAGE_KEY);
        } else {
            localStorage.removeItem(STORAGE_KEY);
        }
    } catch (error) {
        console.error('Failed to clear page state:', error);
    }
};

const MAX_ALBUMS = 30;
const MAX_CACHE_BYTES = 2 * 1024 * 1024;

function albumStorage() {
    return typeof chrome !== 'undefined' ? chrome.storage?.local : undefined;
}

function isFresh(entry: unknown, now: number): entry is CachedAlbum {
    if (!entry || typeof entry !== 'object' || !('data' in entry) || !entry.data
        || !('timestamp' in entry) || typeof entry.timestamp !== 'number') return false;
    return entry.timestamp <= now && now - entry.timestamp < CACHE_DURATION_MS;
}

function readLocalAlbum(key: string): CachedAlbum | null {
    try {
        return JSON.parse(localStorage.getItem(key) ?? 'null');
    } catch {
        return null;
    }
}

// Serialize eviction and replacement across sidebars sharing the extension origin.
async function updateCache(incoming?: { key: string; data: unknown }) {
    const update = async () => {
        const storage = albumStorage();
        const now = Date.now();
        const encoder = new TextEncoder();
        const size = (key: string, value: CachedAlbum) =>
            encoder.encode(key + JSON.stringify(value)).byteLength;
        const next = incoming && { data: incoming.data, timestamp: now };
        let bytes = incoming && next ? size(incoming.key, next) : 0;
        if (bytes > MAX_CACHE_BYTES) return;

        let entries: Record<string, unknown> = {};
        let keys: string[];
        if (storage && typeof storage.getKeys === 'function') {
            keys = await storage.getKeys();
        } else if (storage) {
            entries = await storage.get(null);
            keys = Object.keys(entries);
        } else {
            keys = Object.keys(localStorage);
        }
        keys = keys.filter(key => key.startsWith(ALBUM_CACHE_PREFIX) && key !== incoming?.key);
        if (storage && keys.length && typeof storage.getKeys === 'function') {
            entries = await storage.get(keys);
        }
        const remove: string[] = [];
        const fresh: { key: string; entry: CachedAlbum }[] = [];
        for (const key of keys) {
            const entry = storage ? entries[key] : readLocalAlbum(key);
            if (isFresh(entry, now)) fresh.push({ key, entry });
            else remove.push(key);
        }

        fresh.sort((a, b) => b.entry.timestamp - a.entry.timestamp);
        let count = incoming ? 1 : 0;
        for (const { key, entry } of fresh) {
            const length = size(key, entry);
            if (count >= MAX_ALBUMS || bytes + length > MAX_CACHE_BYTES) {
                remove.push(key);
            } else {
                bytes += length;
                count++;
            }
        }

        if (remove.length) {
            if (storage) await storage.remove(remove);
            else remove.forEach(key => localStorage.removeItem(key));
        }
        if (incoming && next) {
            if (storage) await storage.set({ [incoming.key]: next });
            else localStorage.setItem(incoming.key, JSON.stringify(next));
        }
    };

    try {
        if (globalThis.navigator?.locks) await navigator.locks.request('doutify-album-cache', update);
        else await update();
    } catch (error) {
        console.error('Failed to update album cache:', error);
    }
}

export const pruneAlbumCache = () => updateCache();

export const saveAlbumToCache = (albumId: string, data: unknown) =>
    updateCache({ key: ALBUM_CACHE_PREFIX + albumId, data });

export const loadAlbumFromCache = async (albumId: string) => {
    try {
        const key = ALBUM_CACHE_PREFIX + albumId;
        const storage = albumStorage();
        const entry = storage ? (await storage.get(key))[key] : readLocalAlbum(key);
        return isFresh(entry, Date.now()) ? entry.data : null;
    } catch (error) {
        console.error('Failed to load album from cache:', error);
        return null;
    }
};

