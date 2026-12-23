import { useMemo, useState } from 'react';
import { BadgeCheck, Music, Play, Search, ShoppingBag, Users, X } from 'lucide-react';
import type { CreatorProfile, Product, Reel } from '../types/nexa';
import { VIRAL_TRACKS } from '../data/contentHub';
import { filterViralTracks } from '../utils/hubLogic';
import { filterGlobalSearch, formatCompactCount, formatCurrency } from '../utils/nexaLogic';
import { MediaImage } from './MediaImage';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  reels: Reel[];
  products: Product[];
  creators: CreatorProfile[];
  onOpenCreator: (handle: string) => void;
  onOpenReel: (reelId: string) => void;
  onOpenProduct: (product: Product) => void;
  onOpenMusic?: () => void;
}

export function GlobalSearchModal({
  open,
  onClose,
  reels,
  products,
  creators,
  onOpenCreator,
  onOpenReel,
  onOpenProduct,
  onOpenMusic,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'all' | 'music' | 'creators' | 'posts' | 'shop'>('all');

  const results = useMemo(
    () => filterGlobalSearch(query, reels, products, creators),
    [query, reels, products, creators]
  );

  const musicMatches = useMemo(
    () => filterViralTracks(VIRAL_TRACKS, 'All', query).slice(0, query.trim() ? 10 : 4),
    [query]
  );

  if (!open) return null;

  const hasResults =
    musicMatches.length > 0 ||
    results.creators.length > 0 ||
    results.reels.length > 0 ||
    results.products.length > 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center p-4 pt-12 sm:pt-20">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search Nexa"
        className="w-full max-w-2xl rounded-3xl bg-white dark:bg-[#14161c] border border-black/[0.08] dark:border-white/[0.1] shadow-2xl overflow-hidden animate-slide-up max-h-[82vh] flex flex-col"
      >
        <div className="p-4 border-b border-black/[0.07] dark:border-white/[0.07] flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search creators, posts, sports, products..."
              className="w-full h-11 pl-10 pr-4 rounded-2xl bg-slate-100 dark:bg-white/[0.07] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
            />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="w-10 h-10 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-2.5 flex items-center gap-1.5 border-b border-black/[0.06] dark:border-white/[0.06] overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'music', label: `Music (${musicMatches.length})` },
              { id: 'creators', label: `Creators (${results.creators.length})` },
              { id: 'posts', label: `Posts (${results.reels.length})` },
              { id: 'shop', label: `Shop (${results.products.length})` },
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

        <div className="flex-1 overflow-y-auto nexa-scroll p-4 space-y-6">
          {!hasResults && (
            <div className="py-12 text-center text-slate-500 dark:text-neutral-400">
              <p className="font-display font-semibold text-slate-900 dark:text-white">No matches found</p>
              <p className="text-xs mt-1">Try searching for &quot;Nexa&quot;, &quot;Sports&quot;, &quot;iPhone&quot;, or &quot;Maya&quot;.</p>
            </div>
          )}

          {(tab === 'all' || tab === 'music') && musicMatches.length > 0 && (
            <section className="space-y-2.5">
              <p className="text-xs font-semibold text-slate-500 dark:text-neutral-400 flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5" /> Viral Music
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {musicMatches.map((track) => (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => {
                      onOpenMusic?.();
                      onClose();
                    }}
                    className="flex items-center gap-3 p-2.5 rounded-2xl hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-left transition-colors cursor-pointer"
                  >
                    <img
                      src={track.coverUrl}
                      alt={track.title}
                      className="w-11 h-11 rounded-xl object-cover shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold truncate">{track.title}</p>
                      <p className="text-xs text-slate-500 dark:text-neutral-400 truncate">
                        {track.artist} · {track.bpm} BPM
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {(tab === 'all' || tab === 'creators') && results.creators.length > 0 && (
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

          {(tab === 'all' || tab === 'posts') && results.reels.length > 0 && (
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

          {(tab === 'all' || tab === 'shop') && results.products.length > 0 && (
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
                      onOpenProduct(product);
                      onClose();
                    }}
                    className="rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08] overflow-hidden text-left cursor-pointer hover:border-violet-500/50 transition-colors"
                  >
                    <div className="aspect-square bg-white overflow-hidden">
                      <MediaImage src={product.imageUrl} alt={product.title} objectPosition={product.objectPosition} />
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
