import { fetchWithRetry } from '@doutify/core';

const WORKER_URL =
  import.meta.env.VITE_SPOTIFY_TOKEN_WORKER_URL ||
  'https://blue-credit-9c6e.liyishan.workers.dev/token';
const TOKEN_REFRESH_BUFFER_MS = 60 * 1000;

let cachedToken: string | null = null;
let tokenExpiresAt = 0;
let inFlightTokenPromise: Promise<string | null> | null = null;

export function invalidateAccessToken() {
  cachedToken = null;
  tokenExpiresAt = 0;
}

export async function getAccessToken(forceRefresh = false): Promise<string | null> {
  if (!forceRefresh && cachedToken && Date.now() < tokenExpiresAt) {
    return cachedToken;
  }

  if (!inFlightTokenPromise) {
    inFlightTokenPromise = (async () => {
      try {
        const response = await fetchWithRetry(WORKER_URL, { timeoutMs: 10_000, maxRetries: 1 });

        if (!response.ok) {
          const errorText = await response.text();
          console.error('Worker error:', errorText);
          return null;
        }

        const data = await response.json();
        const expiresInSec = typeof data.expires_in === 'number' ? data.expires_in : 3600;
        cachedToken = data.access_token || null;
        tokenExpiresAt = cachedToken
          ? Date.now() + Math.max(0, expiresInSec * 1000 - TOKEN_REFRESH_BUFFER_MS)
          : 0;
        return cachedToken;
      } catch (error) {
        console.error('Failed to fetch access token from worker:', error);
        return null;
      } finally {
        inFlightTokenPromise = null;
      }
    })();
  }

  return inFlightTokenPromise;
}

export async function spotifyFetch(url: string, init?: RequestInit): Promise<Response> {
  let token = await getAccessToken();
  if (!token) {
    throw new Error('Failed to authenticate with Spotify.');
  }

  let response = await fetchWithRetry(url, {
    ...init,
    timeoutMs: 12_000,
    maxRetries: 1,
    headers: {
      ...init?.headers,
      Authorization: `Bearer ${token}`,
    },
  });

  if (response.status === 401) {
    invalidateAccessToken();
    token = await getAccessToken(true);
    if (!token) {
      return response;
    }
    response = await fetchWithRetry(url, {
      ...init,
      timeoutMs: 12_000,
      maxRetries: 1,
      headers: {
        ...init?.headers,
        Authorization: `Bearer ${token}`,
      },
    });
  }

  return response;
}
