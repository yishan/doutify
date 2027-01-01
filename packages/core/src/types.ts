export interface SpotifyImage {
  url: string;
  height?: number | null;
  width?: number | null;
}

export interface SpotifyArtistSummary {
  id?: string;
  name: string;
}

export interface SpotifyAlbumSummary {
  id: string;
  name: string;
  album_type?: string;
  release_date?: string;
  total_tracks?: number;
  images?: SpotifyImage[];
  artists?: SpotifyArtistSummary[];
  genres?: string[];
  external_urls?: { spotify?: string };
}

export interface SpotifyTrackItem {
  id?: string;
  name?: string;
  duration_ms?: number;
  disc_number?: number;
  track_number?: number;
  explicit?: boolean;
  external_urls?: { spotify?: string };
  artists?: SpotifyArtistSummary[];
  album?: SpotifyAlbumSummary;
}

export interface SpotifyAlbumDetail extends SpotifyAlbumSummary {
  label?: string;
  popularity?: number;
  release_date_precision?: string;
  copyrights?: Array<{ text?: string; type?: string }>;
  external_ids?: Record<string, string>;
  tracks?: {
    items?: SpotifyTrackItem[];
    next?: string | null;
    total?: number;
  };
}

export interface SpotifyPlaylistEntry {
  item?: SpotifyTrackItem | null;
  track?: SpotifyTrackItem | null;
}

export interface SpotifyPlaylistResponse {
  id?: string;
  name?: string;
  description?: string;
  images?: SpotifyImage[];
  external_urls?: { spotify?: string };
  items?: { items?: SpotifyPlaylistEntry[] };
  tracks?: { items?: SpotifyPlaylistEntry[] };
}
