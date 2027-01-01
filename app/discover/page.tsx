import type { Metadata } from 'next';
import {
  extractPlaylistTracks,
  spotifyFetch,
  SpotifyPlaylistResponse,
  SpotifyTrackItem,
} from '@/lib/spotify';
import DiscoverClient from './DiscoverClient';
import fs from 'fs/promises';
import path from 'path';

export const metadata: Metadata = {
  title: 'Curated Playlist · Doutify',
  description: 'Explore a curated Spotify playlist of standout releases on Doutify.',
};

export const revalidate = 86400; // ISR: refresh once every 24 hours

const CACHE_FILE = path.join(process.cwd(), 'app/discover/playlist_cache.json');
const PLAYLIST_ID = '5iwkYfnHAGMEFLiHFFGnP4';

async function readFallbackCache(): Promise<SpotifyPlaylistResponse | null> {
  try {
    const fileContent = await fs.readFile(CACHE_FILE, 'utf-8');
    const parsed = JSON.parse(fileContent) as { data?: SpotifyPlaylistResponse };
    return parsed?.data ?? null;
  } catch {
    return null;
  }
}

async function loadDiscoverPlaylist(): Promise<{
  playlist: SpotifyPlaylistResponse | null;
  tracks: SpotifyTrackItem[];
  error: string;
}> {
  try {
    const data = await spotifyFetch<SpotifyPlaylistResponse>(`/playlists/${PLAYLIST_ID}`, {
      next: { revalidate: 86400 },
    });

    return {
      playlist: data,
      tracks: extractPlaylistTracks(data),
      error: '',
    };
  } catch (err: unknown) {
    console.error('Discover Page Error:', err);
    const fallback = await readFallbackCache();
    if (fallback) {
      return {
        playlist: fallback,
        tracks: extractPlaylistTracks(fallback),
        error: '',
      };
    }
    return {
      playlist: null,
      tracks: [],
      error: err instanceof Error ? err.message : 'Failed to load playlist.',
    };
  }
}

export default async function DiscoverPage() {
  const { playlist, tracks, error } = await loadDiscoverPlaylist();
  return <DiscoverClient playlist={playlist} tracks={tracks} error={error} />;
}
