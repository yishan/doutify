
import { useState, useEffect } from 'react';
import {
    extractBarcode,
    formatAlbumMetadata,
    formatTracklist,
} from '@doutify/core';
import { spotifyFetch } from '../lib/spotify';
import { loadAlbumFromCache, saveAlbumToCache } from '../lib/storage';
import CopyButton, { copyToClipboard } from './CopyButton';

const MAX_TRACK_PAGES = 5;

function completeTracks(album: { total_tracks?: number; tracks?: { items?: unknown[]; next?: string | null; total?: number } }) {
    const tracks = album?.tracks;
    return !!tracks && !tracks.next && Array.isArray(tracks.items)
        && tracks.items.length > 0 && tracks.items.every(Boolean)
        && tracks.items.length === (album.total_tracks ?? tracks.total);
}

interface AlbumDetailProps {
    albumId: string;
    onBack: () => void;
}

const AlbumDetail = ({ albumId, onBack }: AlbumDetailProps) => {
    const [album, setAlbum] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [importStatus, setImportStatus] = useState('Autofill');
    const [copied, setCopied] = useState(false);
    const [copiedAll, setCopiedAll] = useState(false);

    const handleCopyTrackList = async () => {
        if (!album || !album.tracks || !album.tracks.items) return;

        const trackListText = formatTracklist(album.tracks.items, {
            includeDiscHeaders: true,
        });

        const success = await copyToClipboard(trackListText);
        if (success) {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const handleCopyAllInfo = async () => {
        if (!album) return;
        const allInfoText = formatAlbumMetadata(album);

        const success = await copyToClipboard(allInfoText);
        if (success) {
            setCopiedAll(true);
            setTimeout(() => setCopiedAll(false), 2000);
        }
    };

    const handleDownloadImage = async (imageUrl: string, fileName: string) => {
        try {
            const response = await fetch(imageUrl);
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = fileName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
        } catch (err) {
            console.error('Failed to download image', err);
            window.open(imageUrl, '_blank');
        }
    };

    const handleImport = async () => {
        if (!album) return;
        const title = album.name;
        const upc = extractBarcode(album.external_ids);
        // Pass the entire artists array so each artist can be filled in separate inputs
        const artists = (album.artists ?? []).map((a: any) => a.name);
        const releaseDate = album.release_date || '';
        const label = album.label || '';
        const spotifyUrl = album.external_urls?.spotify || '';
        const trackList = formatTracklist(album.tracks?.items ?? [], {
            includeDiscHeaders: true,
        });

        const payload = { title, uid: upc, artists, releaseDate, label, trackList, spotifyUrl, type: album.album_type };
        setImportStatus('Filling…');
        try {
            const result = await chrome.runtime.sendMessage({ type: 'IMPORT_CURRENT', payload });
            if (result?.status === 'success') setImportStatus('Filled');
            else if (result?.status === 'partial') setImportStatus('Missing: ' + result.missing.join(', '));
            else setImportStatus('Failed · Retry');
        } catch {
            setImportStatus('Failed · Retry');
        }
    };

    useEffect(() => {
        const fetchAlbum = async () => {
            setLoading(true);
            setError('');
            
            try {
                // First, try to load from cache
                const cachedData = await loadAlbumFromCache(albumId);
                
                if (completeTracks(cachedData)) {
                    console.log('[Doutify] Loaded album from cache:', albumId);
                    setAlbum(cachedData);
                    setLoading(false);
                    return;
                }
                
                // If no cache, fetch from API
                console.log('[Doutify] Fetching album from API:', albumId);
                const res = await spotifyFetch(`https://api.spotify.com/v1/albums/${albumId}`);

                if (!res.ok) {
                    throw new Error('Failed to fetch album details from Spotify');
                }

                const data = await res.json();

                if (data?.tracks?.items && Array.isArray(data.tracks.items)) {
                    const allItems = [...data.tracks.items.filter(Boolean)];
                    let nextUrl: string | null = data.tracks.next ?? null;
                    let page = 0;

                    while (nextUrl && page < MAX_TRACK_PAGES) {
                        const pageRes = await spotifyFetch(nextUrl);
                        if (!pageRes.ok) break;
                        const nextPage = await pageRes.json();
                        if (Array.isArray(nextPage?.items)) {
                            allItems.push(...nextPage.items.filter(Boolean));
                        }
                        nextUrl = nextPage?.next ?? null;
                        page += 1;
                    }

                    data.tracks.items = allItems;
                    data.tracks.next = nextUrl;
                }

                if (!completeTracks(data)) {
                    setError('Incomplete tracklist. Go back and reopen the album to retry.');
                    return;
                }
                setAlbum(data);

                // Save to cache for future use
                await saveAlbumToCache(albumId, data);
                console.log('[Doutify] Saved album to cache:', albumId);
            } catch (err) {
                console.error("Error fetching album:", err);
                setError('Failed to load album details.');
            } finally {
                setLoading(false);
            }
        };

        if (albumId) {
            fetchAlbum();
        }
    }, [albumId]);



    if (loading) {
        return (
            <div className="min-h-screen bg-[#050505] text-[#e8e6e3] flex items-center justify-center">
                <div role="status" className="text-sm font-mono text-[#1db954]">Loading album…</div>
            </div>
        );
    }

    if (error || !album) {
        return (
            <div className="min-h-screen bg-[#050505] text-[#e8e6e3] flex flex-col items-center justify-center p-8">
                <div className="text-red-400 text-base mb-4">{error || 'Album not found'}</div>
                <button
                    onClick={onBack}
                    className="min-h-11 text-sm text-[#1db954] hover:underline font-medium"
                >
                    ← Back to Search
                </button>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#050505] text-[#e8e6e3] px-4 pt-2 pb-6 font-sans">
            <header className="flex items-center justify-between text-sm text-[#a3a3a3] mb-4">
                <button onClick={onBack} className="min-h-11 hover:text-white transition-colors">← Back to Search</button>
                <button
                    onClick={() => window.parent.postMessage({ action: 'close_sidebar' }, '*')}
                    className="inline-flex items-center gap-2 min-h-11 hover:text-white transition-colors"
                    aria-label="Close sidebar"
                >
                    Close <span aria-hidden="true" className="text-xl leading-none">×</span>
                </button>
            </header>
            <div className="max-w-4xl mx-auto w-full">
                <div className="flex flex-col md:flex-row gap-5 mb-4">
                    <div className="relative aspect-square w-full max-w-[224px] md:max-w-[260px] shrink-0 mx-auto md:mx-0 rounded-2xl overflow-hidden bg-[#0e0e0e] border border-white/10 shadow-xl">
                        {album.images && album.images[0] ? (
                            <>
                                <img
                                    src={album.images[0].url}
                                    alt={album.name}
                                    width={260}
                                    height={260}
                                    className="object-cover w-full h-full"
                                />
                                <div className="absolute bottom-2 right-2">
                                    <button
                                        onClick={() => handleDownloadImage(album.images[0].url, `${album.name}-cover.jpg`)}
                                        aria-label="Download cover art"
                                        title="Download cover art"
                                        className="grid place-items-center h-11 w-11 rounded-full bg-black/70 hover:bg-black/90 text-white border border-white/20 transition-colors"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                        </svg>
                                    </button>
                                </div>
                            </>
                        ) : (
                            <div className="w-full h-full bg-[#0e0e0e] flex items-center justify-center text-xs text-[#8e8e8e]">
                                No Cover
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col justify-center text-left md:text-left flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-[#e8e6e3] [overflow-wrap:anywhere]">
                                {album.name}
                            </h1>
                            <CopyButton label="album title" text={album.name} />
                        </div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                            <p className="text-base md:text-lg text-[#a3a3a3] [overflow-wrap:anywhere]">
                                {album.artists.map((a: any, index: number) => (
                                    <span key={a.id || index}>
                                        <span>
                                            {a.name}
                                        </span>
                                        {index < album.artists.length - 1 && ', '}
                                    </span>
                                ))}
                            </p>
                            <CopyButton label="artists" text={album.artists.map((a: any) => a.name).join(', ')} />
                        </div>
                        <div className="text-sm text-[#a3a3a3] space-y-1 [overflow-wrap:anywhere]">
                            {album.album_type && (
                                <p>
                                    <span className="font-mono uppercase text-[11px] text-[#8e8e8e]">Type:</span>{' '}
                                    <span className="text-[#a3a3a3]">{album.album_type.charAt(0).toUpperCase() + album.album_type.slice(1)}</span>
                                </p>
                            )}
                            {album.label && (
                                <div className="flex items-center gap-2">
                                    <span className="shrink-0 font-mono uppercase text-[11px] text-[#8e8e8e]">Label:</span>
                                    <span className="flex-1">{album.label}</span>
                                    <CopyButton label="record label" text={album.label} />
                                </div>
                            )}
                            {album.release_date && (
                                <div className="flex items-center gap-2">
                                    <span className="shrink-0 font-mono uppercase text-[11px] text-[#8e8e8e]">Release Date:</span>
                                    <span className="flex-1 tabular-nums">{album.release_date}</span>
                                    <CopyButton label="release date" text={album.release_date} />
                                </div>
                            )}
                            {typeof album.popularity === 'number' && (
                                <p>
                                    <span className="font-mono uppercase text-[11px] text-[#8e8e8e]">Popularity:</span>{' '}
                                    <span className="text-[#a3a3a3] font-mono">{album.popularity}/100</span>
                                </p>
                            )}
                            {album.genres && album.genres.length > 0 && (
                                <p>
                                    <span className="font-mono uppercase text-[11px] text-[#8e8e8e]">Genres:</span>{' '}
                                    <span className="text-[#a3a3a3]">{album.genres.join(', ')}</span>
                                </p>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-2 mt-4">
                            <button
                                onClick={handleImport}
                                disabled={importStatus === 'Filling…'}
                                className="inline-flex items-center justify-center min-h-11 px-2 disabled:opacity-70 bg-[#1db954] hover:bg-[#1ed760] text-[#050505] text-sm font-semibold rounded-full transition-colors"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                </svg>
                                {importStatus === 'Filling…' ? 'Filling…' : 'Autofill'}
                            </button>
                            <button
                                type="button"
                                onClick={handleCopyAllInfo}
                                className={`inline-flex items-center justify-center min-h-11 px-2 rounded-full text-sm border transition-colors ${
                                    copiedAll
                                        ? 'border-[#1db954]/60 bg-[#1db954]/15 text-[#1db954]'
                                        : 'border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.08] text-[#e8e6e3]'
                                }`}
                            >
                                {copiedAll ? 'Copied' : 'Copy All Info'}
                            </button>
                        </div>
                        <p role="status" className={`mt-2 min-h-5 text-center text-sm [overflow-wrap:anywhere] ${
                            importStatus === 'Filled' ? 'text-[#1ed760]' : 'text-amber-300'
                        }`}>
                            {importStatus === 'Autofill' || importStatus === 'Filling…' ? '' : importStatus}
                        </p>
                    </div>
                </div>

                {album.external_ids && Object.keys(album.external_ids).length > 0 && (
                    <div className="bg-[#0e0e0e] border border-white/[0.08] rounded-2xl p-4 mb-3">
                        <h3 className="font-mono text-[#8e8e8e] mb-3 uppercase tracking-wider text-[11px]">External IDs</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {Object.entries(album.external_ids).map(([key, value]) => (
                                <div key={key}>
                                    <span className="font-mono text-[#8e8e8e] uppercase block text-[11px] mb-1">{key}</span>
                                    <div className="flex items-center gap-2">
                                        <span className="font-mono text-xs text-[#e8e6e3] flex-1 break-all">{value as string}</span>
                                        <CopyButton label={key.toUpperCase()} text={value as string} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {album.external_urls?.spotify && (
                    <div className="bg-[#0e0e0e] border border-white/[0.08] rounded-2xl p-4 mb-3">
                        <h3 className="font-mono text-[#8e8e8e] mb-2 uppercase tracking-wider text-[11px]">Link</h3>
                        <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-[#a3a3a3] flex-1 break-all">{album.external_urls.spotify}</span>
                            <CopyButton label="Spotify link" text={album.external_urls.spotify} />
                        </div>
                    </div>
                )}

                <div className="bg-[#0e0e0e] border border-white/[0.08] rounded-2xl p-4 mb-4">
                    <div className="flex justify-between items-center mb-4 pb-3 border-b border-white/[0.08]">
                        <h2 className="font-mono text-[#8e8e8e] uppercase tracking-wider text-[11px]">Track List</h2>
                        <p className="text-[#8e8e8e] text-xs font-mono">
                            {album.tracks?.items?.length ?? album.total_tracks} songs · {new Date((album.tracks?.items ?? []).reduce((acc: number, track: any) => acc + (track.duration_ms || 0), 0)).toISOString().substr(11, 8)}
                        </p>
                    </div>
                    <div className="divide-y divide-white/[0.06]">
                        {(album.tracks?.items ?? []).map((track: any, index: number) => (
                            <div
                                key={track.id || index}
                                className="flex items-center px-2 py-2.5 hover:bg-white/[0.03] transition-colors group"
                            >
                                <span className="w-7 text-[#8e8e8e] font-mono text-xs text-right mr-3">{track.track_number ?? index + 1}</span>
                                <div className="flex-1 min-w-0">
                                    <div className="text-sm font-medium truncate text-[#e8e6e3] group-hover:text-white">
                                        {track.name}
                                    </div>
                                    <div className="text-xs text-[#8e8e8e] truncate">
                                        {(track.artists ?? []).map((a: any) => a.name).join(', ')}
                                    </div>
                                </div>
                                <div className="text-xs text-[#8e8e8e] ml-3 font-mono">
                                    {new Date(track.duration_ms || 0).toISOString().substr(14, 5)}
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className="mt-4 flex justify-center">
                        <button
                            onClick={handleCopyTrackList}
                            className={`w-full min-h-11 rounded-xl border transition-colors duration-200 text-xs font-medium ${copied
                                ? 'border-[#1db954]/60 bg-[#1db954]/15 text-[#1db954]'
                                : 'border-white/[0.1] bg-white/[0.04] text-[#e8e6e3] hover:bg-white/[0.08]'
                                }`}
                        >
                            {copied ? 'Copied Tracklist' : 'Copy Tracklist'}
                        </button>
                    </div>
                </div>
            </div>
            <footer className="mt-auto py-6 text-center text-[#8e8e8e] text-xs border-t border-white/[0.06]">
                <p>Doutify · Made by <a href="https://yishan.li" target="_blank" rel="noopener noreferrer" className="text-[#a3a3a3] hover:text-[#1db954]">Yishan</a></p>
            </footer>
        </div>
    );
};

export default AlbumDetail;
