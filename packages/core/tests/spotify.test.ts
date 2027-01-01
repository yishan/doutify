import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractBarcode,
  extractPlaylistTracks,
  extractSpotifyAlbumId,
  fetchWithRetry,
  formatAlbumMetadata,
  formatTotalDuration,
  formatTrackDuration,
  formatTracklist,
  getDoubanAddUrl,
  getDoubanSearchUrl,
} from '../src/spotify.ts';

test('extractSpotifyAlbumId parses standard, intl, query, and URI formats', () => {
  assert.equal(
    extractSpotifyAlbumId('https://open.spotify.com/album/4m2880jivSbbyEGAKfITCa'),
    '4m2880jivSbbyEGAKfITCa'
  );
  assert.equal(
    extractSpotifyAlbumId('https://open.spotify.com/intl-zh/album/4m2880jivSbbyEGAKfITCa?si=abc123'),
    '4m2880jivSbbyEGAKfITCa'
  );
  assert.equal(
    extractSpotifyAlbumId('spotify:album:4m2880jivSbbyEGAKfITCa'),
    '4m2880jivSbbyEGAKfITCa'
  );
  assert.equal(extractSpotifyAlbumId('Daft Punk Random Access Memories'), null);
  assert.equal(extractSpotifyAlbumId('https://open.spotify.com/track/4m2880jivSbbyEGAKfITCa'), null);
});

test('extractBarcode prefers UPC and falls back to EAN', () => {
  assert.equal(extractBarcode({ upc: '886443927087', ean: '0886443927087' }), '886443927087');
  assert.equal(extractBarcode({ ean: '0886443927087' }), '0886443927087');
  assert.equal(extractBarcode(undefined), '');
});

test('formatTrackDuration and formatTotalDuration format durations accurately', () => {
  assert.equal(formatTrackDuration(274_000), '04:34');
  assert.equal(formatTrackDuration(0), '00:00');
  assert.equal(formatTotalDuration(4_468_000), '1 hr 14 min');
  assert.equal(formatTotalDuration(185_000), '3:05');
});

test('formatTracklist handles single-disc, multi-disc, and timed formatting', () => {
  const singleDisc = [
    { track_number: 1, disc_number: 1, name: 'Give Life Back to Music', duration_ms: 274_000 },
    { track_number: 2, disc_number: 1, name: 'The Game of Love', duration_ms: 322_000 },
  ];
  assert.equal(
    formatTracklist(singleDisc),
    '1. Give Life Back to Music\n2. The Game of Love'
  );
  assert.equal(
    formatTracklist(singleDisc, { includeDuration: true }),
    '1. Give Life Back to Music (04:34)\n2. The Game of Love (05:22)'
  );

  const multiDisc = [
    { track_number: 1, disc_number: 1, name: 'Intro' },
    { track_number: 1, disc_number: 2, name: 'Bonus Track' },
  ];
  assert.equal(
    formatTracklist(multiDisc, { includeDiscHeaders: true }),
    'Disc 1\n1. Intro\n\nDisc 2\n1. Bonus Track'
  );
});

test('formatAlbumMetadata produces archival metadata block', () => {
  const output = formatAlbumMetadata({
    id: '4m2880jivSbbyEGAKfITCa',
    name: 'Random Access Memories',
    album_type: 'album',
    release_date: '2013-05-17',
    label: 'Columbia',
    artists: [{ name: 'Daft Punk' }],
    external_ids: { ean: '0886443927087' },
    external_urls: { spotify: 'https://open.spotify.com/album/4m2880jivSbbyEGAKfITCa' },
    tracks: {
      items: [{ track_number: 1, name: 'Give Life Back to Music' }],
    },
  });

  assert.match(output, /Title: Random Access Memories/);
  assert.match(output, /Artist: Daft Punk/);
  assert.match(output, /Barcode\/UPC: 0886443927087/);
  assert.match(output, /Tracklist:\n1\. Give Life Back to Music/);
});

test('extractPlaylistTracks supports both legacy tracks and 2026 items schemas', () => {
  const legacy = extractPlaylistTracks({
    tracks: { items: [{ track: { id: 't1', name: 'Track 1' } }, { track: null }] },
  });
  assert.equal(legacy.length, 1);
  assert.equal(legacy[0].id, 't1');

  const modern = extractPlaylistTracks({
    items: { items: [{ item: { id: 't2', name: 'Track 2' } }] },
  });
  assert.equal(modern.length, 1);
  assert.equal(modern[0].id, 't2');
});

test('Douban URL helpers encode queries properly', () => {
  assert.equal(
    getDoubanSearchUrl('Daft Punk 专辑'),
    'https://search.douban.com/music/subject_search?search_text=Daft%20Punk%20%E4%B8%93%E8%BE%91'
  );
  assert.equal(getDoubanAddUrl(), 'https://music.douban.com/new_subject');
});

test('fetchWithRetry retries once on HTTP 429', async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = (async () => {
    calls += 1;
    if (calls === 1) {
      return new Response('rate limited', {
        status: 429,
        headers: { 'Retry-After': '0' },
      });
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }) as typeof fetch;

  try {
    const res = await fetchWithRetry('https://example.test/albums', {
      maxRetries: 1,
      timeoutMs: 2_000,
    });
    assert.equal(res.status, 200);
    assert.equal(calls, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
