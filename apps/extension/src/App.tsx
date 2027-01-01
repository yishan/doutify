import { useState, useEffect, useRef } from 'react';

import { extractSpotifyAlbumId } from '@doutify/core';
import AlbumDetail from './components/AlbumDetail';
import { spotifyFetch } from './lib/spotify';
import { savePageState, loadPageState, pruneAlbumCache } from './lib/storage';

function App() {
    const [isRestoring, setIsRestoring] = useState(true);

    const [query, setQuery] = useState('');
    const [submittedQuery, setSubmittedQuery] = useState('');
    const activeSearch = useRef<AbortController | null>(null);
    const [albums, setAlbums] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [hasSearched, setHasSearched] = useState(false);
    const [totalResults, setTotalResults] = useState(0);
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | null>(null);
    const [typeFilter, setTypeFilter] = useState<'all' | 'album' | 'single'>('all');
    const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
    const [page, setPage] = useState(1);

    const ITEMS_PER_PAGE = 10;

    const toTimestamp = (dateStr?: string) => {
        if (!dateStr) return 0;
        const ts = new Date(dateStr).getTime();
        return Number.isFinite(ts) ? ts : 0;
    };

    useEffect(() => {
        let disposed = false;
        const restoreState = async () => {
            const savedState = await loadPageState();
            if (disposed) return;
            if (savedState) {
                setQuery(savedState.query);
                setSelectedAlbumId(savedState.selectedAlbumId);
                // Older snapshots may contain sorted results for an unsubmitted draft.
                if (typeof savedState.submittedQuery === 'string') {
                    setSubmittedQuery(savedState.submittedQuery);
                    setAlbums(savedState.albums);
                    setTotalResults(savedState.totalResults);
                    setHasSearched(savedState.hasSearched);
                    setSortOrder(savedState.sortOrder);
                    setPage(savedState.page);
                }
            }
            setIsRestoring(false);
        };
        restoreState();
        return () => {
            disposed = true;
            activeSearch.current?.abort();
        };
    }, []);

    useEffect(() => {
        void pruneAlbumCache();
        const timer = window.setInterval(pruneAlbumCache, 15 * 60 * 1000);
        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        if (isRestoring || loading || error) return;

        const save = () => savePageState({
            query, submittedQuery, albums, totalResults, hasSearched, sortOrder, page, selectedAlbumId
        });
        if (hasSearched || selectedAlbumId || !query) {
            void save();
            return;
        }

        // Only the editable home-page draft is delayed.
        const flush = () => {
            window.clearTimeout(timer);
            window.removeEventListener('pagehide', flush);
            void save();
        };
        const timer = window.setTimeout(flush, 350);
        window.addEventListener('pagehide', flush);
        return () => {
            window.clearTimeout(timer);
            window.removeEventListener('pagehide', flush);
        };
    }, [query, submittedQuery, albums, totalResults, hasSearched, sortOrder, page, selectedAlbumId, isRestoring, loading, error]);

    const handleHome = () => {
        activeSearch.current?.abort();
        setLoading(false);
        setError('');
        setSubmittedQuery('');
        setSelectedAlbumId(null);
        setQuery('');
        setAlbums([]);
        setHasSearched(false);
        setTotalResults(0);
        setPage(1);
    };

    const performSearch = async (searchQuery: string, pageNum: number) => {
        if (!searchQuery) return;

        activeSearch.current?.abort();
        const controller = new AbortController();
        activeSearch.current = controller;
        const { signal } = controller;

        setLoading(true);
        setError('');
        setHasSearched(true);

        try {
            const offset = (pageNum - 1) * ITEMS_PER_PAGE;
            const res = await spotifyFetch(
                `https://api.spotify.com/v1/search?q=${encodeURIComponent(searchQuery)}&type=album&limit=${ITEMS_PER_PAGE}&offset=${offset}`,
                { signal }
            );
            if (signal.aborted) return;
            const data = await res.json();
            if (signal.aborted) return;

            if (!res.ok || data.error) {
                throw new Error(data?.error?.message || 'Failed to fetch search results.');
            }

            const items = Array.isArray(data?.albums?.items) ? data.albums.items.filter(Boolean) : [];
            setSubmittedQuery(searchQuery);
            setPage(pageNum);
            setAlbums(items);
            setTotalResults(data?.albums?.total ?? items.length);
        } catch (err) {
            if (signal.aborted) return;
            setAlbums([]);
            setTotalResults(0);
            setError(err instanceof Error ? err.message : "Failed to connect to Spotify.");
            console.error(err);
        } finally {
            if (!signal.aborted) {
                activeSearch.current = null;
                setLoading(false);
            }
        }
    };

    const detectedAlbumId = extractSpotifyAlbumId(query);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (!query.trim()) return;
        if (detectedAlbumId) {
            setSelectedAlbumId(detectedAlbumId);
            return;
        }
        performSearch(query.trim(), 1);
    };

    const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const value = e.target.value;
        setSortOrder(value === 'asc' || value === 'desc' ? value : null);
    };

    const handlePageChange = (newPage: number) => {
        if (newPage < 1 || (newPage - 1) * ITEMS_PER_PAGE >= totalResults) return;
        performSearch(submittedQuery, newPage);
    };

    if (isRestoring) {
        return <div className="min-h-screen bg-[#050505] text-[#e8e6e3] flex items-center justify-center text-sm">Loading…</div>;
    }

    if (selectedAlbumId) {
        return (
            <AlbumDetail
                albumId={selectedAlbumId}
                onBack={() => setSelectedAlbumId(null)}
            />
        );
    }

    const filteredAlbums = albums.filter((album) =>
        typeFilter === 'all'
            ? true
            : typeFilter === 'album'
              ? album.album_type === 'album'
              : album.album_type !== 'album'
    );
    if (sortOrder) {
        const direction = sortOrder === 'asc' ? 1 : -1;
        filteredAlbums.sort((a, b) => direction * (toTimestamp(a.release_date) - toTimestamp(b.release_date)));
    }

    const filterOptions: Array<{ value: 'all' | 'album' | 'single'; label: string }> = [
        { value: 'all', label: 'All' },
        { value: 'album', label: 'Albums' },
        { value: 'single', label: 'Singles' },
    ];

    return (
        <div className="min-h-screen bg-[#050505] text-[#e8e6e3] p-4 pt-2 font-sans flex flex-col gap-4">
            <header className="flex items-center justify-between text-sm text-[#a3a3a3]">
                {hasSearched && (
                    <button onClick={handleHome} className="min-h-11 hover:text-white transition-colors">
                        ← Back to Home
                    </button>
                )}
                <button
                    onClick={() => window.parent.postMessage({ action: 'close_sidebar' }, '*')}
                    className="ml-auto min-h-11 min-w-11 inline-flex items-center justify-center gap-2 hover:text-white transition-colors"
                    aria-label="Close sidebar"
                >
                    {hasSearched && 'Close'}
                    <span aria-hidden="true" className="text-xl leading-none">×</span>
                </button>
            </header>

            {!hasSearched && (
                <div className="flex flex-col items-center mt-[7vh] mb-4">
                    <p className="text-[11px] uppercase tracking-[0.18em] text-[#1db954] mb-2 font-mono">Douban Sidecar</p>
                    <h1 className="inline-flex items-center gap-2.5 text-4xl font-semibold tracking-tight">
                        <span aria-hidden="true" className="grid place-items-center h-5 w-5 rounded-full border border-[#1db954]/80">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#1db954]" />
                        </span>
                        Doutify
                    </h1>
                </div>
            )}

            {!hasSearched && (
                <form onSubmit={handleSearch} className="flex flex-col gap-3 mb-10 mx-auto w-full max-w-sm">
                    <textarea
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        aria-label="Search by album, artist, or Spotify link"
                        placeholder="Album, artist, or Spotify link"
                        rows={2}
                        className="w-full p-4 rounded-2xl bg-white/[0.03] border border-white/[0.1] focus:border-[#1db954] text-base text-[#e8e6e3] placeholder:text-[#8e8e8e] resize-none transition-colors"
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSearch(e);
                            }
                        }}
                    />
                    <button
                        type="submit"
                        disabled={loading || !query.trim()}
                        className="w-full px-6 py-3 bg-[#1db954] hover:bg-[#1ed760] text-[#050505] rounded-xl font-semibold transition-colors disabled:bg-white/[0.06] disabled:text-[#8e8e8e] disabled:cursor-not-allowed text-sm "
                    >
                        {detectedAlbumId ? 'Open Album' : 'Search'}
                    </button>
                </form>
            )}

            {loading && !albums.length && (
                <div role="status" className="py-10 text-center text-sm text-[#a3a3a3]">Searching…</div>
            )}
            {albums.length > 0 && (
                <div className="grid gap-2">
                    <div className="flex items-center justify-between gap-3">
                        <p role="status" className="text-sm tabular-nums text-[#a3a3a3]">
                            {loading ? 'Loading…' : `${totalResults.toLocaleString()} results`}
                        </p>
                        <select
                            aria-label="Sort current page"
                            value={sortOrder || ''}
                            onChange={handleSortChange}
                            className="h-11 bg-[#0e0e0e] text-sm border border-white/10 rounded-xl px-3"
                        >
                            <option value="">Relevance</option>
                            <option value="desc">Newest</option>
                            <option value="asc">Oldest</option>
                        </select>
                    </div>
                    <div role="group" aria-label="Release type" className="grid grid-cols-3 gap-1 rounded-2xl bg-white/[0.05] p-1">
                        {filterOptions.map(option => (
                            <button
                                key={option.value}
                                type="button"
                                aria-pressed={typeFilter === option.value}
                                onClick={() => setTypeFilter(option.value)}
                                className={`h-11 rounded-xl text-sm font-medium transition-colors ${
                                    typeFilter === option.value
                                        ? 'bg-[#e8e6e3] text-[#050505]'
                                        : 'text-[#a3a3a3] hover:text-white hover:bg-white/5'
                                }`}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {hasSearched && !loading && error && (
                <div role="alert" className="p-6 text-center text-red-400 text-sm w-full">
                    {error}
                </div>
            )}

            {hasSearched && !loading && !error && albums.length === 0 && (
                <div className="p-8 text-center text-[#8e8e8e] text-sm w-full">
                    No result
                </div>
            )}

            {albums.length > 0 && filteredAlbums.length === 0 && (
                <div className="p-8 text-center text-[#8e8e8e] text-xs w-full">
                    <p className="mb-3">No matching items in this filter.</p>
                    <button
                        type="button"
                        onClick={() => setTypeFilter('all')}
                        className="min-h-11 px-3.5 py-1.5 rounded-full border border-white/[0.12] bg-white/[0.04] text-[#e8e6e3]"
                    >
                        Show All
                    </button>
                </div>
            )}

            {filteredAlbums.length > 0 && (
                <div className="grid grid-cols-2 gap-3 mb-2 w-full">
                    {filteredAlbums.map((album) => (
                        <div key={album.id} className="group relative rounded-xl overflow-hidden bg-[#0e0e0e] border border-white/[0.08] hover:border-white/[0.2] transition-colors flex flex-col">
                            <button
                                onClick={() => setSelectedAlbumId(album.id)}
                                className="album-hit absolute inset-0 z-10 h-full w-full rounded-xl"
                            >
                                <span className="sr-only">View details for {album.name}</span>
                            </button>
                            <div className="relative aspect-square pointer-events-none bg-[#0e0e0e]">
                                {album.images && album.images.length > 0 ? (
                                    <img
                                        src={album.images[0].url}
                                        alt={`Cover art for ${album.name}`}
                                        className="object-cover w-full h-full motion-safe:transition-transform duration-200 motion-safe:group-hover:scale-[1.025]"
                                    />
                                ) : (
                                    <div className="w-full h-full bg-[#141414] flex items-center justify-center text-xs text-[#8e8e8e]">
                                        No Cover
                                    </div>
                                )}
                            </div>
                            <div className="p-3 flex-1 flex flex-col pointer-events-none">
                                <h2 className="font-medium text-sm text-[#e8e6e3] line-clamp-2 [overflow-wrap:anywhere]" title={album.name}>{album.name}</h2>
                                <p className="text-[#8e8e8e] text-xs truncate">{album.artists.map((a: any) => a.name).join(', ')}</p>
                                <p className="text-xs text-[#8e8e8e] mt-1 font-mono">
                                    {album.album_type.charAt(0).toUpperCase() + album.album_type.slice(1)} · {album.release_date?.split('-')[0]}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {totalResults > 0 && (
                <div className="flex justify-center gap-3 mb-8">
                    <button
                        onClick={() => handlePageChange(page - 1)}
                        disabled={page === 1 || loading}
                        className="min-h-11 px-4 py-2 rounded-full border border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.08] disabled:opacity-35 disabled:cursor-not-allowed transition-colors text-xs text-[#e8e6e3]"
                    >
                        Prev
                    </button>
                    <span className="flex items-center min-w-10 justify-center tabular-nums font-mono text-[#8e8e8e] text-xs">
                        {page}
                    </span>
                    <button
                        onClick={() => handlePageChange(page + 1)}
                        disabled={(page * ITEMS_PER_PAGE) >= totalResults || loading}
                        className="min-h-11 px-4 py-2 rounded-full border border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.08] disabled:opacity-35 disabled:cursor-not-allowed transition-colors text-xs text-[#e8e6e3]"
                    >
                        Next
                    </button>
                </div>
            )}
            <footer className="mt-auto py-6 text-center text-[#8e8e8e] text-xs border-t border-white/[0.06]">
                <p>Doutify · Made by <a href="https://yishan.li" target="_blank" rel="noopener noreferrer" className="text-[#a3a3a3] hover:text-[#1db954] transition-colors">Yishan</a></p>
            </footer>
        </div>
    );
}

export default App;
