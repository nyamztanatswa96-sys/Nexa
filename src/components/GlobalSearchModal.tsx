import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Briefcase,
  Clock,
  ExternalLink,
  Globe,
  Loader2,
  Music,
  Play,
  Radio,
  Search,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type { CreatorProfile, Product, Reel, ViralTrack } from '../types/nexa';
import { VIRAL_TRACKS } from '../data/contentHub';
import { SEED_SERVICES } from '../data/services';
import { filterViralTracks } from '../utils/hubLogic';
import {
  buildExternalSearchEngines,
  filterRealisticServices,
  isContentSafeQuery,
} from '../utils/musicProfileLogic';
import { filterGlobalSearch, formatCompactCount, formatCurrency } from '../utils/nexaLogic';
import { formatTrackDuration } from '../utils/streamingLogic';
import { filterRelatedSearches } from '../utils/studioLogic';
import { MediaImage } from './MediaImage';

const RECENT_SEARCHES_KEY = 'nexa_recent_searches';

interface OnlineSearchTrack {
  id: string;
  title: string;
  artist: string;
  albumOrSource: string;
  genre: string;
  artworkUrl: string;
  previewUrl: string;
  durationSec: number;
  deezerId?: string;
  appleMusicUrl?: string;
}

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  reels: Reel[];
  products: Product[];
  creators: CreatorProfile[];
  safeSearch?: boolean;
  onToggleSafeSearch?: () => void;
  onOpenCreator: (handle: string) => void;
  onOpenReel: (reelId: string) => void;
  onOpenProduct: (product: Product) => void;
  onOpenMusic?: () => void;
  onOpenMusicProfile?: (track: ViralTrack) => void;
  onStreamTrack?: (track: ViralTrack) => void;
  onOpenServices?: () => void;
}

type SearchTab = 'all' | 'music' | 'creators' | 'posts' | 'shop' | 'services' | 'web';

function loadRecentSearches(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string').slice(0, 6) : [];
  } catch {
    return [];
  }
}

export function GlobalSearchModal({
  open,
  onClose,
  reels,
  products,
  creators,
  safeSearch = true,
  onToggleSafeSearch,
  onOpenCreator,
  onOpenReel,
  onOpenProduct,
  onOpenMusic,
  onOpenMusicProfile,
  onStreamTrack,
  onOpenServices,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<SearchTab>('all');
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches());
  const [onlineTracks, setOnlineTracks] = useState<OnlineSearchTrack[]>([]);
  const [onlineLoading, setOnlineLoading] = useState(false);

  const queryIsSafe = isContentSafeQuery(query);

  const saveRecentSearch = (raw: string) => {
    const clean = raw.trim();
    if (clean.length < 2 || !isContentSafeQuery(clean)) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
      try {
        window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    try {
      window.localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    if (!open) return;
    const clean = query.trim();
    if (clean.length < 2 || !queryIsSafe) {
      setOnlineTracks([]);
      setOnlineLoading(false);
      return;
    }
    const timer = window.setTimeout(async () => {
      setOnlineLoading(true);
      try {
        const res = await fetch(`/api/music/search?term=${encodeURIComponent(clean)}`);
        if (!res.ok) throw new Error('search unavailable');
        const data = (await res.json()) as { tracks?: OnlineSearchTrack[] };
        setOnlineTracks(
          Array.isArray(data.tracks) ? data.tracks.filter((t) => Boolean(t.previewUrl)).slice(0, 6) : []
        );
      } catch {
        setOnlineTracks([]);
      } finally {
        setOnlineLoading(false);
      }
    }, 380);
    return () => window.clearTimeout(timer);
  }, [open, query, queryIsSafe]);

  const toViralTrack = (item: OnlineSearchTrack): ViralTrack => ({
    id: item.id,
    title: item.title,
    artist: item.artist,
    albumOrSource: item.albumOrSource || 'Live Search',
    genre: item.genre.toLowerCase().includes('pop')
      ? 'Pop'
      : item.genre.toLowerCase().includes('dance') || item.genre.toLowerCase().includes('electronic')
        ? 'EDM'
        : 'Amapiano',
    bpm: 120,
    durationSec: item.durationSec > 30 ? item.durationSec : 180,
    usesCount: 12500,
    trendTag: 'Full Track Available',
    region: 'Global',
    mood: 'Official Stream',
    coverUrl: item.artworkUrl,
    previewUrl: item.previewUrl,
    deezerId: item.deezerId,
    appleMusicUrl: item.appleMusicUrl,
    objectPosition: 'center',
    searchQuery: `${item.title} ${item.artist}`,
    accentColor: '#7c3aed',
  });

  const results = useMemo(
    () =>
      queryIsSafe
        ? filterGlobalSearch(query, reels, products, creators)
        : { reels: [], products: [], creators: [] },
    [query, queryIsSafe, reels, products, creators]
  );

  const musicMatches = useMemo(
    () => (queryIsSafe ? filterViralTracks(VIRAL_TRACKS, 'All', query).slice(0, query.trim() ? 8 : 4) : []),
    [query, queryIsSafe]
  );

  const serviceMatches = useMemo(
    () =>
      queryIsSafe
        ? filterRealisticServices(SEED_SERVICES, 'All', query).slice(0, query.trim() ? 6 : 3)
        : [],
    [query, queryIsSafe]
  );

  const relatedSuggestions = useMemo(
    () => (queryIsSafe ? filterRelatedSearches(query).slice(0, 6) : []),
    [query, queryIsSafe]
  );

  const externalEngines = useMemo(
    () => buildExternalSearchEngines(queryIsSafe ? query : 'Headlights Alan Walker', safeSearch),
    [query, queryIsSafe, safeSearch]
  );

  if (!open) return null;

  const totalMusicCount = musicMatches.length + onlineTracks.length;
  const hasResults =
    totalMusicCount > 0 ||
    results.creators.length > 0 ||
    results.reels.length > 0 ||
    results.products.length > 0 ||
    serviceMatches.length > 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center p-4 pt-8 sm:pt-14">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search Nexa"
        className="w-full max-w-3xl rounded-3xl bg-white dark:bg-[#14161c] border border-black/[0.08] dark:border-white/[0.1] shadow-2xl overflow-hidden animate-slide-up max-h-[86vh] flex flex-col"
      >
        {/* Top Search Bar + Safe Search Toggle */}
        <div className="p-4 border-b border-black/[0.07] dark:border-white/[0.07] flex items-center gap-2.5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveRecentSearch(query);
            }}
            className="relative flex-1"
          >
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search songs, music profiles, products, services, creators..."
              aria-label="Search Nexa and web engines"
              className="w-full h-11 pl-10 pr-4 rounded-2xl bg-slate-100 dark:bg-white/[0.07] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
            />
          </form>

          <button
            type="button"
            onClick={onToggleSafeSearch}
            aria-pressed={safeSearch}
            aria-label={safeSearch ? 'Safe Search enabled' : 'Safe Search relaxed'}
            className={`h-10 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              safeSearch
                ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                : 'border-black/[0.1] dark:border-white/[0.14] text-slate-500 dark:text-neutral-400'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">{safeSearch ? 'Safe Search: ON' : 'Safe Search: OFF'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="w-10 h-10 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Tabs */}
        <div className="px-4 py-2.5 flex items-center gap-1.5 border-b border-black/[0.06] dark:border-white/[0.06] overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'music', label: `Music (${totalMusicCount})` },
              { id: 'creators', label: `Creators (${results.creators.length})` },
              { id: 'posts', label: `Posts (${results.reels.length})` },
              { id: 'shop', label: `Shop (${results.products.length})` },
              { id: 'services', label: `Services (${serviceMatches.length})` },
              { id: 'web', label: 'Web Engines (8)' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`h-8 px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                tab === t.id
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-500 dark:text-neutral-400 hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto nexa-scroll p-4 space-y-6">
          {/* Unsafe Query Protection Banner */}
          {!queryIsSafe && (
            <div className="rounded-2xl bg-amber-500/12 border border-amber-500/35 p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-display text-sm font-bold text-amber-700 dark:text-amber-300">
                  Protected by Nexa Safe Content Filter
                </p>
                <p className="text-xs text-slate-600 dark:text-neutral-300">
                  This query contains restricted or unsafe keywords. Try searching for verified songs, creators, studio gear, or insured services instead.
                </p>
              </div>
            </div>
          )}

          {/* Recent Searches */}
          {queryIsSafe && recentSearches.length > 0 && tab === 'all' && !query.trim() && (
            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500 dark:text-neutral-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Recent Searches
                </p>
                <button
                  type="button"
                  onClick={clearRecentSearches}
                  className="text-[11px] font-medium text-slate-400 hover:text-rose-500 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> Clear
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {recentSearches.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setQuery(item)}
                    className="h-7 px-3 rounded-full bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/[0.12] text-xs font-medium text-slate-700 dark:text-neutral-200 cursor-pointer"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Trending / Related Suggestions */}
          {queryIsSafe && relatedSuggestions.length > 0 && tab === 'all' && (
            <section className="space-y-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-neutral-400 flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5" /> Trending & Suggested
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {relatedSuggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => {
                      setQuery(suggestion);
                      saveRecentSearch(suggestion);
                    }}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-100/80 dark:bg-white/[0.05] hover:bg-slate-200/80 dark:hover:bg-white/[0.1] text-left text-xs font-medium text-slate-700 dark:text-neutral-200 transition-colors cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{suggestion}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Multi-Engine External Web Search Strip */}
          {(tab === 'web' || (tab === 'all' && query.trim().length >= 2)) && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500 dark:text-neutral-400 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-violet-500" />
                  <span>
                    Search Engines {safeSearch ? '· SafeSearch Active' : ''}
                  </span>
                </p>
                <span className="text-[11px] text-slate-400 dark:text-neutral-500">
                  Opens securely in a new tab
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {externalEngines.map((engine) => (
                  <a
                    key={engine.id}
                    href={engine.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => saveRecentSearch(query)}
                    className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-black/[0.07] dark:border-white/[0.08] hover:border-violet-500/40 flex items-center gap-2.5 transition-colors group"
                  >
                    <span
                      className="w-8 h-8 rounded-xl text-white text-[11px] font-bold flex items-center justify-center shrink-0"
                      style={{ backgroundColor: engine.accentHex }}
                    >
                      {engine.badge}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold truncate flex items-center gap-1">
                        {engine.label}
                        <ExternalLink className="w-2.5 h-2.5 opacity-60 group-hover:opacity-100 shrink-0" />
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-neutral-400 truncate">
                        {engine.description}
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            </section>
          )}

          {queryIsSafe && !hasResults && !onlineLoading && tab !== 'web' && (
            <div className="py-12 text-center text-slate-500 dark:text-neutral-400">
              <p className="font-display font-semibold text-slate-900 dark:text-white">No internal matches found</p>
              <p className="text-xs mt-1">
                Try the Web Engines tab above or search for &quot;Headlights&quot;, &quot;MacBook&quot;, &quot;DJ&quot;, or &quot;Mixing&quot;.
              </p>
            </div>
          )}

          {/* Music Matches (Curated + Live Online Search) */}
          {queryIsSafe && (tab === 'all' || tab === 'music') && (musicMatches.length > 0 || onlineLoading || onlineTracks.length > 0) && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500 dark:text-neutral-400 flex items-center gap-1.5">
                  <Music className="w-3.5 h-3.5" /> Music & Profiles
                </p>
                {onlineLoading && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-violet-500 font-medium">
                    <Loader2 className="w-3 h-3 animate-spin" /> Live search...
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2">
                {musicMatches.map((track) => (
                  <div
                    key={track.id}
                    className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3 p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.07] hover:border-violet-500/40 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        saveRecentSearch(query || track.title);
                        if (onOpenMusicProfile) onOpenMusicProfile(track);
                        else onOpenMusic?.();
                        onClose();
                      }}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer w-full sm:w-auto"
                    >
                      <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-neutral-900">
                        <MediaImage
                          src={track.coverUrl}
                          alt={track.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold truncate">{track.title}</p>
                        <p className="text-xs text-slate-500 dark:text-neutral-400 truncate">
                          {track.artist} · <span className="font-mono-num text-emerald-600 dark:text-emerald-400 font-medium">{formatTrackDuration(track.durationSec)}</span> · {track.bpm} BPM
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => {
                          saveRecentSearch(query || track.title);
                          onOpenMusicProfile?.(track);
                          onClose();
                        }}
                        className="h-8 px-2.5 rounded-lg border border-black/[0.1] dark:border-white/[0.14] text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer hover:bg-black/[0.04] dark:hover:bg-white/[0.06] flex-1 sm:flex-none whitespace-nowrap"
                      >
                        <UserCheck className="w-3 h-3 text-violet-500" />
                        <span>Profile</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          saveRecentSearch(query || track.title);
                          if (onStreamTrack) onStreamTrack(track);
                          else onOpenMusic?.();
                          onClose();
                        }}
                        className="h-8 px-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer flex-1 sm:flex-none whitespace-nowrap"
                      >
                        <Radio className="w-3 h-3" />
                        <span>Play Full</span>
                      </button>
                    </div>
                  </div>
                ))}

                {onlineTracks.map((item) => {
                  const viral = toViralTrack(item);
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3 p-2.5 rounded-2xl bg-violet-500/5 dark:bg-violet-500/8 border border-violet-500/20 hover:border-violet-500/45 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          saveRecentSearch(query || item.title);
                          onOpenMusicProfile?.(viral);
                          onClose();
                        }}
                        className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer w-full sm:w-auto"
                      >
                        <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-neutral-900">
                          <MediaImage
                            src={item.artworkUrl}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold truncate">{item.title}</p>
                          <p className="text-xs text-slate-500 dark:text-neutral-400 truncate">
                            {item.artist} · Online · <span className="font-mono-num text-emerald-600 dark:text-emerald-400 font-medium">{formatTrackDuration(item.durationSec)}</span>
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0 w-full sm:w-auto">
                        <button
                          type="button"
                          onClick={() => {
                            saveRecentSearch(query || item.title);
                            onOpenMusicProfile?.(viral);
                            onClose();
                          }}
                          className="h-8 px-2.5 rounded-lg border border-black/[0.1] dark:border-white/[0.14] text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer flex-1 sm:flex-none whitespace-nowrap"
                        >
                          <UserCheck className="w-3 h-3 text-violet-500" />
                          <span>Profile</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            saveRecentSearch(query || item.title);
                            onStreamTrack?.(viral);
                            onClose();
                          }}
                          className="h-8 px-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer flex-1 sm:flex-none whitespace-nowrap"
                        >
                          <Radio className="w-3 h-3" />
                          <span>Play Full</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Services Matches */}
          {queryIsSafe && (tab === 'all' || tab === 'services') && serviceMatches.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500 dark:text-neutral-400 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5" /> Verified Services
                </p>
                {onOpenServices && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenServices();
                      onClose();
                    }}
                    className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline cursor-pointer"
                  >
                    Browse all →
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {serviceMatches.map((srv) => (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => {
                      saveRecentSearch(query || srv.title);
                      onOpenServices?.();
                      onClose();
                    }}
                    className="rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08] overflow-hidden text-left cursor-pointer hover:border-violet-500/50 transition-colors"
                  >
                    <div className="aspect-[16/10] bg-neutral-900 overflow-hidden">
                      <MediaImage src={srv.imageUrl} alt={srv.title} showHdBadge className="w-full h-full object-cover" />
                    </div>
                    <div className="p-2.5 space-y-0.5">
                      <p className="text-xs font-semibold truncate">{srv.title}</p>
                      <p className="text-[11px] text-slate-500 dark:text-neutral-400 truncate">{srv.provider} · {srv.turnaround}</p>
                      <p className="text-xs font-mono-num text-violet-600 dark:text-violet-300 font-bold">
                        {formatCurrency(srv.price)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Creators */}
          {queryIsSafe && (tab === 'all' || tab === 'creators') && results.creators.length > 0 && (
            <section className="space-y-2.5">
              <p className="text-xs font-semibold text-slate-500 dark:text-neutral-400 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" /> Creators
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {results.creators.map((creator) => (
                  <button
                    key={creator.handle}
                    type="button"
                    onClick={() => {
                      saveRecentSearch(query || creator.name);
                      onOpenCreator(creator.handle);
                      onClose();
                    }}
                    className="flex items-center gap-3 p-2.5 rounded-2xl hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-left transition-colors cursor-pointer"
                  >
                    <img
                      src={creator.avatarUrl}
                      alt={creator.name}
                      className="w-11 h-11 rounded-full object-cover object-top shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold flex items-center gap-1 truncate">
                        {creator.name}
                        {creator.verified && <BadgeCheck className="w-3.5 h-3.5 text-sky-500 shrink-0" />}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-neutral-400 truncate">
                        {creator.handle} · {formatCompactCount(creator.followers)} followers
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Posts & Reels */}
          {queryIsSafe && (tab === 'all' || tab === 'posts') && results.reels.length > 0 && (
            <section className="space-y-2.5">
              <p className="text-xs font-semibold text-slate-500 dark:text-neutral-400 flex items-center gap-1.5">
                <Play className="w-3.5 h-3.5" /> Posts & Reels
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {results.reels.map((reel) => (
                  <button
                    key={reel.id}
                    type="button"
                    onClick={() => {
                      saveRecentSearch(query);
                      onOpenReel(reel.id);
                      onClose();
                    }}
                    className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-black text-left cursor-pointer group"
                  >
                    <MediaImage src={reel.imageUrl} alt={reel.caption} objectPosition={reel.objectPosition} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <div className="absolute bottom-2 left-2 right-2 text-white">
                      <p className="text-[11px] font-semibold truncate">{reel.creatorHandle}</p>
                      <p className="text-[10px] text-white/80 inline-flex items-center gap-1 tabular-nums">
                        <Play className="w-2.5 h-2.5 fill-white" />
                        {formatCompactCount(reel.views)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Market & Shop */}
          {queryIsSafe && (tab === 'all' || tab === 'shop') && results.products.length > 0 && (
            <section className="space-y-2.5">
              <p className="text-xs font-semibold text-slate-500 dark:text-neutral-400 flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5" /> Market & Shop
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {results.products.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => {
                      saveRecentSearch(query || product.title);
                      onOpenProduct(product);
                      onClose();
                    }}
                    className="rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08] overflow-hidden text-left cursor-pointer hover:border-violet-500/50 transition-colors"
                  >
                    <div className="aspect-square bg-white overflow-hidden">
                      <MediaImage
                        src={product.imageUrl}
                        alt={product.title}
                        objectPosition={product.objectPosition}
                        showHdBadge
                      />
                    </div>
                    <div className="p-2.5">
                      <p className="text-xs font-semibold truncate">{product.title}</p>
                      <p className="text-xs font-mono-num text-violet-600 dark:text-violet-300 font-bold">
                        {formatCurrency(product.price)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
