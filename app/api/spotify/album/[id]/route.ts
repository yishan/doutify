import { NextResponse } from 'next/server';
import { fetchAlbumWithTracks, getErrorResponse } from '@/lib/spotify';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!id) {
    return NextResponse.json({ error: 'Missing album ID' }, { status: 400 });
  }

  try {
    const data = await fetchAlbumWithTracks(id);
    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=3600' },
    });
  } catch (error) {
    console.error('Spotify Album API Error:', error);
    const { message, status } = getErrorResponse(error);
    return NextResponse.json({ error: message }, { status });
  }
}
