import type {
  SpotifyAlbumDetail,
  SpotifyPlaylistResponse,
  SpotifyTrackItem,
} from './types';

/**
 * Extracts a 22-character Spotify album ID from a Spotify URL or URI.
 * Supports regional links like https://open.spotify.com/intl-zh/album/<id>?si=...
 * and URIs like spotify:album:<id>.
 */
export function extractSpotifyAlbumId(input: string): string | null {
  const trimmed = input.trim();
  const urlMatch = trimmed.match(
    /open\.spotify\.com\/(?:intl-[a-zA-Z-]+\/)?album\/([a-zA-Z0-9]{22})/
  );
  if (urlMatch?.[1]) return urlMatch[1];

  const uriMatch = trimmed.match(/^spotify:album:([a-zA-Z0-9]{22})$/);
  if (uriMatch?.[1]) return uriMatch[1];

  return null;
}

/**
 * Extracts UPC or EAN barcode from Spotify external_ids.
 */
export function extractBarcode(externalIds?: Record<string, string>): string {
  if (!externalIds) return '';
  return externalIds.upc || externalIds.ean || '';
}

export function formatTrackDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatTotalDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours} hr ${minutes} min`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export interface FormatTracklistOptions {
  includeDuration?: boolean;
  includeDiscHeaders?: boolean;
}

/**
 * Formats a tracklist consistently across Web and Chrome Extension,
 * supporting multi-disc headers and optional per-track durations.
 */
export function formatTracklist(
  tracks: SpotifyTrackItem[],
  options: FormatTracklistOptions = {}
): string {
  const { includeDuration = false, includeDiscHeaders = true } = options;
  if (!tracks.length) return '';

  const discNumbers = new Set(tracks.map((t) => t.disc_number ?? 1));
  const isMultiDisc = includeDiscHeaders && discNumbers.size > 1;

  const lines: string[] = [];
  let currentDisc: number | null = null;

  tracks.forEach((track, index) => {
    const disc = track.disc_number ?? 1;
    if (isMultiDisc && disc !== currentDisc) {
      if (lines.length > 0) lines.push('');
      lines.push(`Disc ${disc}`);
      currentDisc = disc;
    }

    const num = track.track_number ?? index + 1;
    const name = track.name ?? '';
    const duration =
      includeDuration && typeof track.duration_ms === 'number'
        ? ` (${formatTrackDuration(track.duration_ms)})`
        : '';

    lines.push(`${num}. ${name}${duration}`);
  });

  return lines.join('\n');
}

/**
 * Formats complete archival album metadata for clipboard copy.
 */
export function formatAlbumMetadata(album: SpotifyAlbumDetail): string {
  const artistNames = (album.artists ?? []).map((a) => a.name).join(', ');
  const barcode = extractBarcode(album.external_ids);
  const trackList = formatTracklist(album.tracks?.items ?? [], {
    includeDiscHeaders: true,
  });

  return [
    `Title: ${album.name}`,
    artistNames ? `Artist: ${artistNames}` : null,
    album.album_type ? `Type: ${album.album_type}` : null,
    album.release_date ? `Release Date: ${album.release_date}` : null,
    album.label ? `Label: ${album.label}` : null,
    barcode ? `Barcode/UPC: ${barcode}` : null,
    album.external_urls?.spotify ? `Spotify: ${album.external_urls.spotify}` : null,
    trackList ? `Tracklist:\n${trackList}` : null,
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Normalizes Spotify playlist track entries across legacy (`tracks.items[].track`)
 * and 2026 (`items.items[].item`) response schemas.
 */
export function extractPlaylistTracks(
  playlistData: SpotifyPlaylistResponse | null | undefined
): SpotifyTrackItem[] {
  const rawEntries = playlistData?.items?.items ?? playlistData?.tracks?.items ?? [];
  if (!Array.isArray(rawEntries)) return [];

  return rawEntries
    .map((entry) => entry?.item ?? entry?.track ?? null)
    .filter((track): track is SpotifyTrackItem => Boolean(track && track.id));
}

export function getDoubanSearchUrl(query: string): string {
  return `https://search.douban.com/music/subject_search?search_text=${encodeURIComponent(query)}`;
}

export function getDoubanAddUrl(): string {
  return 'https://music.douban.com/new_subject';
}

export interface FetchWithRetryOptions extends RequestInit {
  timeoutMs?: number;
  maxRetries?: number;
  maxRetryAfterMs?: number;
  next?: { revalidate?: number | false; tags?: string[] };
}

function buildTimeoutSignal(
  callerSignal: AbortSignal | null | undefined,
  timeoutMs: number
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new DOMException(`Request timed out after ${timeoutMs}ms`, 'TimeoutError'));
  }, timeoutMs);

  const onCallerAbort = () => controller.abort(callerSignal?.reason);
  if (callerSignal) {
    if (callerSignal.aborted) {
      clearTimeout(timer);
      controller.abort(callerSignal.reason);
    } else {
      callerSignal.addEventListener('abort', onCallerAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      callerSignal?.removeEventListener('abort', onCallerAbort);
    },
  };
}

/**
 * Fetch wrapper with per-attempt timeout and bounded HTTP 429 Retry-After handling.
 */
export async function fetchWithRetry(
  url: string,
  options: FetchWithRetryOptions = {}
): Promise<Response> {
  const {
    timeoutMs = 12_000,
    maxRetries = 1,
    maxRetryAfterMs = 5_000,
    signal: callerSignal,
    ...init
  } = options;

  let attempt = 0;
  while (true) {
    const { signal, cleanup } = buildTimeoutSignal(callerSignal, timeoutMs);
    let response: Response;
    try {
      response = await fetch(url, { ...init, signal });
    } finally {
      cleanup();
    }

    if (response.status !== 429 || attempt >= maxRetries || callerSignal?.aborted) {
      return response;
    }

    const retryAfterHeader = response.headers.get('Retry-After');
    const parsedSeconds = retryAfterHeader ? Number(retryAfterHeader) : NaN;
    const waitMs = Number.isFinite(parsedSeconds)
      ? Math.min(Math.max(parsedSeconds * 1000, 250), maxRetryAfterMs)
      : 1_000;

    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        callerSignal?.removeEventListener('abort', onAbort);
        resolve();
      }, waitMs);
      const onAbort = () => {
        clearTimeout(timer);
        reject(callerSignal?.reason ?? new DOMException('Aborted', 'AbortError'));
      };
      callerSignal?.addEventListener('abort', onAbort, { once: true });
    });

    attempt += 1;
  }
}
