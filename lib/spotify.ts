import {
  extractPlaylistTracks,
  fetchWithRetry,
  type SpotifyAlbumDetail,
  type SpotifyAlbumSummary,
  type SpotifyArtistSummary,
  type SpotifyImage,
  type SpotifyPlaylistEntry,
  type SpotifyPlaylistResponse,
  type SpotifyTrackItem,
} from '@doutify/core';

export {
  extractPlaylistTracks,
  type SpotifyAlbumDetail,
  type SpotifyAlbumSummary,
  type SpotifyArtistSummary,
  type SpotifyImage,
  type SpotifyPlaylistEntry,
  type SpotifyPlaylistResponse,
  type SpotifyTrackItem,
};

const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token';
const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';
const TOKEN_REFRESH_BUFFER_MS = 60 * 1000;
const MAX_TRACK_PAGES = 5;

let cachedToken: string | null = null;
let tokenExpiresAt = 0;
let inFlightTokenPromise: Promise<string> | null = null;

export class SpotifyApiError extends Error {
  status: number;

  constructor(message: string, status = 500) {
    super(message);
    this.name = 'SpotifyApiError';
    this.status = status;
  }
}

export function invalidateAccessToken() {
  cachedToken = null;
  tokenExpiresAt = 0;
}

async function fetchNewAccessToken(forceRefresh = false): Promise<string> {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new SpotifyApiError('Missing Spotify Client ID or Secret', 500);
  }

  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const response = await fetchWithRetry(SPOTIFY_TOKEN_URL, {
    method: 'POST',
    timeoutMs: 10_000,
    maxRetries: 1,
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
    ...(forceRefresh ? { cache: 'no-store' as const } : { next: { revalidate: 3000 } }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new SpotifyApiError(
      `Failed to fetch Spotify access token: ${response.status} ${text}`,
      response.status
    );
  }

  const data = (await response.json()) as { access_token: string; expires_in?: number };
  const expiresInSec = typeof data.expires_in === 'number' ? data.expires_in : 3600;
  cachedToken = data.access_token;
  tokenExpiresAt = Date.now() + Math.max(0, expiresInSec * 1000 - TOKEN_REFRESH_BUFFER_MS);
  return data.access_token;
}

export async function getAccessToken(forceRefresh = false): Promise<string> {
  if (!forceRefresh && cachedToken && Date.now() < tokenExpiresAt) {
    return cachedToken;
  }

  if (!inFlightTokenPromise) {
    inFlightTokenPromise = fetchNewAccessToken(forceRefresh).finally(() => {
      inFlightTokenPromise = null;
    });
  }

  return inFlightTokenPromise;
}

export async function spotifyFetch<T = unknown>(
  pathOrUrl: string,
  init?: RequestInit & { next?: { revalidate?: number | false; tags?: string[] } }
): Promise<T> {
  const url = pathOrUrl.startsWith('http')
    ? pathOrUrl
    : `${SPOTIFY_API_BASE}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;

  let token = await getAccessToken();
  let response = await fetchWithRetry(url, {
    ...init,
    timeoutMs: 12_000,
    maxRetries: 1,
    headers: {
      ...init?.headers,
      Authorization: `Bearer ${token}`,
    },
  });

  // Retry once with a fresh token if the cached token was revoked or expired early
  if (response.status === 401) {
    invalidateAccessToken();
    token = await getAccessToken(true);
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

  if (!response.ok) {
    const rawText = await response.text();
    let message = `${response.status} ${response.statusText}`;
    try {
      const parsed = JSON.parse(rawText) as { error?: { message?: string } };
      if (parsed?.error?.message) {
        message = parsed.error.message;
      }
    } catch {
      if (rawText) message = rawText;
    }
    throw new SpotifyApiError(`Spotify API error: ${message}`, response.status);
  }

  return response.json() as Promise<T>;
}

interface TrackPageResponse {
  items?: Array<SpotifyTrackItem | null>;
  next?: string | null;
}

/**
 * Fetches an album and paginates up to MAX_TRACK_PAGES of track pages.
 */
export async function fetchAlbumWithTracks(id: string): Promise<SpotifyAlbumDetail> {
  const data = await spotifyFetch<SpotifyAlbumDetail>(`/albums/${encodeURIComponent(id)}`, {
    next: { revalidate: 3600 },
  });

  if (data?.tracks?.items && Array.isArray(data.tracks.items)) {
    const allItems = [...data.tracks.items.filter(Boolean)];
    let nextUrl: string | null = data.tracks.next ?? null;
    let page = 0;

    const { total, limit, offset = 0 } = data.tracks as {
      total?: number;
      limit?: number;
      offset?: number;
    };

    if (
      nextUrl &&
      typeof total === 'number' &&
      Number.isFinite(total) &&
      typeof limit === 'number' &&
      Number.isFinite(limit) &&
      limit > 0
    ) {
      const pageCount = Math.min(MAX_TRACK_PAGES, Math.ceil((total - offset - limit) / limit));
      const pageUrl = nextUrl;
      const pages = await Promise.all(
        Array.from({ length: Math.max(0, pageCount) }, (_, index) => {
          const url = new URL(pageUrl);
          url.searchParams.set('offset', String(offset + (index + 1) * limit));
          url.searchParams.set('limit', String(limit));
          return spotifyFetch<TrackPageResponse>(url.toString(), {
            next: { revalidate: 3600 },
          });
        })
      );
      for (const trackPage of pages) {
        if (Array.isArray(trackPage?.items)) {
          allItems.push(...trackPage.items.filter((t): t is SpotifyTrackItem => Boolean(t)));
        }
        nextUrl = trackPage?.next ?? null;
      }
    } else {
      while (nextUrl && page < MAX_TRACK_PAGES) {
        const nextPage = await spotifyFetch<TrackPageResponse>(nextUrl, {
          next: { revalidate: 3600 },
        });
        if (Array.isArray(nextPage?.items)) {
          allItems.push(...nextPage.items.filter((t): t is SpotifyTrackItem => Boolean(t)));
        }
        nextUrl = nextPage?.next ?? null;
        page += 1;
      }
    }

    data.tracks.items = allItems;
    data.tracks.next = nextUrl;
  }

  return data;
}

export function getErrorResponse(error: unknown): { message: string; status: number } {
  if (error instanceof SpotifyApiError) {
    return { message: error.message, status: error.status };
  }
  if (error instanceof Error) {
    return { message: error.message, status: 500 };
  }
  return { message: 'Internal Server Error', status: 500 };
}
