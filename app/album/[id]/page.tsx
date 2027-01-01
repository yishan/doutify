import { cache, Suspense } from 'react';
import type { Metadata } from 'next';
import { fetchAlbumWithTracks, type SpotifyAlbumDetail } from '@/lib/spotify';
import AlbumDetailClient from './AlbumDetailClient';

const getAlbum = cache(async (id: string): Promise<{ album: SpotifyAlbumDetail | null; error: string }> => {
  try {
    const album = await fetchAlbumWithTracks(id);
    return { album, error: '' };
  } catch (err: unknown) {
    console.error('SSR Album Load Error:', err);
    return {
      album: null,
      error: err instanceof Error ? err.message : 'Failed to load album details.',
    };
  }
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const { album } = await getAlbum(id);

  if (!album) {
    return {
      title: 'Album Not Found · Doutify',
      description: 'Album metadata could not be loaded.',
    };
  }

  const artists = (album.artists ?? []).map((a) => a.name).join(', ');
  const title = artists ? `${album.name} — ${artists} · Doutify` : `${album.name} · Doutify`;
  const trackCount = album.total_tracks ?? album.tracks?.items?.length ?? 0;
  const description = [
    artists,
    album.release_date,
    trackCount ? `${trackCount} tracks` : null,
    album.label,
  ]
    .filter(Boolean)
    .join(' · ');
  const coverUrl = album.images?.[0]?.url;

  return {
    title,
    description: description || `Explore ${album.name} on Doutify.`,
    openGraph: {
      title,
      description: description || `Explore ${album.name} on Doutify.`,
      type: 'music.album',
      images: coverUrl ? [{ url: coverUrl, alt: album.name }] : undefined,
    },
  };
}

export default async function AlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { album, error } = await getAlbum(id);

  return (
    <Suspense fallback={null}>
      <AlbumDetailClient albumId={id} initialAlbum={album} initialError={error} />
    </Suspense>
  );
}
