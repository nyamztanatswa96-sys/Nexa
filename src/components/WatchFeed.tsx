import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronRight,
  ChevronsDown,
  ChevronUp,
  CirclePlay,
  DollarSign,
  Flame,
  Gift,
  Heart,
  MessageCircleMore,
  Music,
  Pause,
  Play,
  Plus,
  Search,
  Share2,
  ShoppingBag,
  Sparkles,
  ThumbsUp,
  Tv,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Product, Reel } from '../types/nexa';
import { formatCompactCount, formatCurrency, formatLee } from '../utils/nexaLogic';
import { MediaImage } from './MediaImage';

interface WatchFeedProps {
  reels: Reel[];
  products: Product[];
  activeIndex: number;
  cartCount: number;
  leeBalance: number;
  autoplay: boolean;
  autoScroll?: boolean;
  soundsEnabled: boolean;
  captionsEnabled: boolean;
  playbackSpeed: 1 | 1.5 | 2;
  onChangeIndex: (index: number) => void;
  onReelViewed: (reelId: string) => void;
  onToggleLike: (reelId: string) => void;
  onToggleSave: (reelId: string) => void;
  onToggleFollow: (reelId: string) => void;
  onToggleSound: () => void;
  onToggleAutoScroll?: () => void;
  onCycleSpeed: () => void;
  onSendTip: (reelId: string, amountLee: number) => void;
  onOpenShare: (reel: Reel) => void;
  onOpenComments: (reel: Reel) => void;
  onOpenCreator: (handle: string) => void;
  onOpenProduct: (product: Product) => void;
  onQuickBuy: (product: Product) => void;
  onOpenAr: (reel: Reel, product: Product) => void;
  onOpenBag: () => void;
  onOpenEarn: () => void;
  onOpenMarket: () => void;
  onOpenAi?: () => void;
  onOpenDiscover?: (subTab?: 'music' | 'ads' | 'gallery' | 'updates' | 'guidelines') => void;
}

export function WatchFeed({
  reels,
  products,
  activeIndex,
  cartCount,
  leeBalance,
  autoplay,
  autoScroll = false,
  soundsEnabled,
  captionsEnabled,
  playbackSpeed,
  onChangeIndex,
  onReelViewed,
  onToggleLike,
  onToggleSave,
  onToggleFollow,
  onToggleSound,
  onToggleAutoScroll,
  onCycleSpeed,
  onSendTip,
  onOpenShare,
  onOpenComments,
  onOpenCreator,
  onOpenProduct,
  onQuickBuy,
  onOpenAr,
  onOpenBag,
  onOpenEarn,
  onOpenMarket,
  onOpenAi,
  onOpenDiscover,
}: WatchFeedProps) {
  const [feedMode, setFeedMode] = useState<'for-you' | 'following' | 'music' | 'sports' | 'liked'>('for-you');
  const [liveModalOpen, setLiveModalOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(autoplay);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [burstHeartId, setBurstHeartId] = useState<string | null>(null);
  const [burstTip, setBurstTip] = useState<{ reelId: string; text: string } | null>(null);
  const [watchProgress, setWatchProgress] = useState(0);

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const lastTapRef = useRef<{ time: number; reelId: string }>({ time: 0, reelId: '' });
  const viewedSetRef = useRef<Set<string>>(new Set());

  const visibleReels = useMemo(() => {
    let list = reels;
    if (feedMode === 'following') {
      list = reels.filter((r) => r.followingCreator);
    } else if (feedMode === 'music') {
      list = reels.filter((r) => r.category === 'Music' || Boolean(r.musicTrackId));
    } else if (feedMode === 'sports') {
      list = reels.filter((r) => r.category === 'Sports');
    } else if (feedMode === 'liked') {
      list = reels.filter((r) => r.likedByMe || r.savedByMe);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (r) =>
          r.creatorName.toLowerCase().includes(q) ||
          r.creatorHandle.toLowerCase().includes(q) ||
          r.caption.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q)
      );
    }
    return list;
  }, [reels, feedMode, searchQuery]);

  const safeIndex = Math.min(activeIndex, Math.max(0, visibleReels.length - 1));
  const currentReel = visibleReels[safeIndex] ?? reels[0];
  const featuredProduct =
    products.find((p) => p.id === currentReel?.featuredProductId) ?? products[0];
  const secondaryProduct = currentReel?.secondaryProductId
    ? products.find((p) => p.id === currentReel.secondaryProductId)
    : undefined;

  // Observe visible reel inside the scrollable vertical snap container
  useEffect(() => {
    const root = scrollerRef.current;
    if (!root || visibleReels.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
            const idx = Number((entry.target as HTMLElement).dataset.reelIndex);
            if (!Number.isNaN(idx)) {
              onChangeIndex(idx);
              const reel = visibleReels[idx];
              if (reel && !viewedSetRef.current.has(reel.id)) {
                viewedSetRef.current.add(reel.id);
                onReelViewed(reel.id);
              }
            }
          }
        }
      },
      { root, threshold: [0.55, 0.8] }
    );

    cardRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [visibleReels, onChangeIndex, onReelViewed]);

  // Smoothly reset watch timer bar on reel change
  useEffect(() => {
    setWatchProgress(0);
  }, [currentReel?.id]);

  useEffect(() => {
    if (!isPlaying || !currentReel || searchOpen || liveModalOpen) return;
    const stepMs = 150;
    const duration = (currentReel.durationSec / playbackSpeed) * 1000;
    const inc = (stepMs / duration) * 100;
    const timer = window.setInterval(() => {
      setWatchProgress((prev) => Math.min(100, prev + inc));
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, currentReel, playbackSpeed, searchOpen, liveModalOpen]);

  useEffect(() => {
    if (watchProgress < 100 || !currentReel) return;
    if (autoScroll && visibleReels.length > 1) {
      const nextIdx = (safeIndex + 1) % visibleReels.length;
      const el = cardRefs.current[nextIdx];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      onChangeIndex(nextIdx);
    }
    setWatchProgress(0);
  }, [watchProgress, autoScroll, visibleReels.length, safeIndex, onChangeIndex, currentReel]);

  const scrollToReel = (index: number) => {
    const bounded = Math.max(0, Math.min(visibleReels.length - 1, index));
    const el = cardRefs.current[bounded];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    onChangeIndex(bounded);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        scrollToReel(safeIndex + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        scrollToReel(safeIndex - 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleSurfaceTap = (reel: Reel) => {
    const now = Date.now();
    if (lastTapRef.current.reelId === reel.id && now - lastTapRef.current.time < 280) {
      // Double tap to like!
      if (!reel.likedByMe) {
        onToggleLike(reel.id);
      }
      setBurstHeartId(reel.id);
      window.setTimeout(() => setBurstHeartId(null), 650);
    } else {
      setIsPlaying((prev) => !prev);
    }
    lastTapRef.current = { time: now, reelId: reel.id };
  };

  const handleTipClick = (reelId: string, amount: number) => {
    onSendTip(reelId, amount);
    setBurstTip({ reelId, text: `+${amount} LEE` });
    window.setTimeout(() => setBurstTip(null), 900);
  };

  return (
    <div
      className="relative flex-1 min-h-0 h-full w-full overflow-hidden flex items-center justify-center transition-colors duration-500"
      style={{
        background: `radial-gradient(circle at 38% 35%, ${currentReel?.backdropTint ?? '#1e1916'} 0%, #090a0d 72%)`,
      }}
    >
      <div className="w-full h-full flex items-center justify-center lg:gap-8 xl:gap-12 lg:px-8 lg:py-4">
        {/* Scrollable Vertical For You Reel Viewport (EXACT match to center phone in user's image!) */}
        <div className="relative w-full h-full lg:w-[408px] xl:w-[432px] lg:h-full lg:max-h-[820px] lg:rounded-[30px] overflow-hidden bg-black shadow-2xl shadow-black/65 shrink-0">
          {/* Fixed Top Overlay inside phone frame — EXACTLY matches center reference image! */}
          <div className="absolute top-4 left-3.5 right-3.5 z-30 flex items-start justify-between gap-2 pointer-events-none">
            {searchOpen ? (
              <div className="pointer-events-auto flex-1 flex items-center gap-2 h-10 px-3.5 rounded-full bg-black/60 backdrop-blur-md border border-white/20">
                <Search className="w-4 h-4 text-white/80 shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    onChangeIndex(0);
                    scrollerRef.current?.scrollTo({ top: 0 });
                  }}
                  placeholder="Search For You looks..."
                  aria-label="Search For You feed"
                  className="flex-1 bg-transparent text-white text-xs placeholder:text-white/60 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    setSearchQuery('');
                  }}
                  aria-label="Close feed search"
                  className="text-white/80 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <>
                {/* Top-left compact earn button */}
                <button
                  type="button"
                  onClick={onOpenEarn}
                  aria-label="Start earning now"
                  className="pointer-events-auto inline-flex items-center gap-1.5 h-8.5 pl-1 pr-3 rounded-full bg-black/35 hover:bg-black/50 backdrop-blur-md border border-white/20 text-white text-[11.5px] font-medium transition-colors cursor-pointer shadow-lg shrink-0"
                >
                  <span className="w-6 h-6 rounded-full bg-white text-[#141518] flex items-center justify-center shrink-0">
                    <DollarSign className="w-3.5 h-3.5" strokeWidth={2.6} />
                  </span>
                  <span className="hidden sm:inline whitespace-nowrap">Start earning</span>
                  <span className="sm:hidden whitespace-nowrap">Earn</span>
                </button>

                {/* Top-right compact horizontal utility row */}
                <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setFeedMode((prev) => (prev === 'liked' ? 'for-you' : 'liked'));
                      onChangeIndex(0);
                      scrollerRef.current?.scrollTo({ top: 0 });
                    }}
                    aria-label={feedMode === 'liked' ? 'Show all For You reels' : 'Show liked and saved reels'}
                    title={feedMode === 'liked' ? 'Showing Liked & Saved' : 'Liked & Saved'}
                    className={`w-8.5 h-8.5 rounded-full backdrop-blur-md border flex items-center justify-center transition-colors cursor-pointer ${
                      feedMode === 'liked'
                        ? 'bg-rose-600/90 border-rose-400/50 text-white'
                        : 'bg-black/30 hover:bg-black/50 border-white/25 text-white'
                    }`}
                  >
                    <Heart className="w-4 h-4 fill-white" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setSearchOpen(true)}
                    aria-label="Search reels"
                    className="w-8.5 h-8.5 rounded-full bg-black/30 hover:bg-black/50 backdrop-blur-md border border-white/25 flex items-center justify-center text-white transition-colors cursor-pointer"
                  >
                    <Search className="w-4 h-4" />
                  </button>

                  {onToggleAutoScroll && (
                    <button
                      type="button"
                      onClick={onToggleAutoScroll}
                      aria-label={autoScroll ? 'Disable auto-scroll' : 'Enable auto-scroll'}
                      aria-pressed={autoScroll}
                      title={autoScroll ? 'Auto-Scroll ON' : 'Auto-Scroll OFF'}
                      className={`w-8.5 h-8.5 rounded-full backdrop-blur-md border flex items-center justify-center transition-all cursor-pointer ${
                        autoScroll
                          ? 'bg-violet-600/95 border-violet-300/70 text-white shadow-[0_0_16px_rgba(124,58,237,0.65)]'
                          : 'bg-black/30 hover:bg-black/50 border-white/25 text-white'
                      }`}
                    >
                      <ChevronsDown className={`w-4 h-4 ${autoScroll ? 'animate-bounce' : ''}`} />
                    </button>
                  )}

                  {onOpenDiscover && (
                    <button
                      type="button"
                      onClick={() => onOpenDiscover('music')}
                      aria-label="Open Viral Music and Discover Hub"
                      title="Viral Music & Discover"
                      className="lg:hidden w-8.5 h-8.5 rounded-full bg-black/35 hover:bg-violet-600/90 backdrop-blur-md border border-white/25 flex items-center justify-center text-white transition-colors cursor-pointer"
                    >
                      <Music className="w-4 h-4" />
                    </button>
                  )}

                  {onOpenAi && (
                    <button
                      type="button"
                      onClick={onOpenAi}
                      aria-label="Open Nexa AI assistant"
                      title="Ask Nexa AI"
                      className="lg:hidden w-8.5 h-8.5 rounded-full bg-gradient-to-br from-indigo-600/90 to-violet-600/90 hover:from-indigo-500 hover:to-violet-500 backdrop-blur-md border border-violet-300/45 flex items-center justify-center text-white shadow-[0_4px_14px_rgba(99,102,241,0.5)] transition-transform active:scale-95 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Subtle empty state when filtered mode has 0 reels */}
          {visibleReels.length === 0 ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-white space-y-3 bg-[#121316]">
              <Heart className="w-10 h-10 text-white/30" />
              <p className="font-display text-lg font-bold">
                {feedMode === 'liked'
                  ? 'No liked or saved looks yet'
                  : feedMode === 'following'
                    ? 'Follow creators to see their looks'
                    : 'No reels match your search'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setFeedMode('for-you');
                  setSearchQuery('');
                }}
                className="h-10 px-5 rounded-full bg-white text-[#0c0d10] text-sm font-semibold cursor-pointer"
              >
                Back to For You
              </button>
            </div>
          ) : (
            /* TRUE SNAP-SCROLL VERTICAL FEED! */
            <div
              ref={scrollerRef}
              data-testid="foryou-scroller"
              className="w-full h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar scroll-smooth"
            >
              {visibleReels.map((reel, idx) => {
                const reelProduct =
                  products.find((p) => p.id === reel.featuredProductId) ?? products[0];
                const totalComments = (reel.commentCountBase ?? 0) + reel.comments.length;
                const isActive = idx === safeIndex;

                return (
                  <article
                    key={reel.id}
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    data-reel-index={idx}
                    aria-label={`For You reel ${idx + 1} by ${reel.creatorHandle}`}
                    className="relative w-full h-full snap-start snap-always shrink-0 overflow-hidden bg-black select-none"
                  >
                    {/* Live animated full-bleed vertical editorial portrait */}
                    <MediaImage
                      src={reel.imageUrl}
                      alt={`${reel.creatorName} — ${reel.caption}`}
                      objectPosition={reel.objectPosition}
                      className={`absolute inset-0 w-full h-full object-cover ${
                        isActive && isPlaying ? 'animate-reel-live' : ''
                      }`}
                    />

                    {/* Subtle top & bottom readability scrims matching reference image */}
                    <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/75 pointer-events-none" />

                    {/* Double-tap / tap to pause interaction zone */}
                    <button
                      type="button"
                      onClick={() => handleSurfaceTap(reel)}
                      aria-label={isPlaying ? 'Pause reel (double tap to like)' : 'Play reel'}
                      className="absolute inset-0 z-10 flex items-center justify-center cursor-pointer"
                    >
                      {isActive && !isPlaying && (
                        <span className="w-14 h-14 rounded-full bg-black/45 backdrop-blur-md border border-white/25 flex items-center justify-center text-white">
                          <Play className="w-6 h-6 ml-0.5 fill-white" />
                        </span>
                      )}
                      {burstHeartId === reel.id && (
                        <span className="animate-slide-up">
                          <Heart className="w-24 h-24 text-rose-500 fill-rose-500 drop-shadow-2xl" />
                        </span>
                      )}
                      {burstTip?.reelId === reel.id && (
                        <span className="absolute top-1/3 px-4 py-2 rounded-full bg-rose-600/95 text-white font-display font-bold text-sm shadow-xl animate-slide-up">
                          {burstTip.text} sent!
                        </span>
                      )}
                    </button>

                    {/* Right-side compact vertical action rail (Avatar + Like + Comment + Share + Gift) */}
                    <div className="absolute right-3 bottom-5 z-20 flex flex-col items-center gap-2.5 text-white">
                      {/* Creator Avatar with small + follow badge */}
                      <div className="relative mb-0.5">
                        <button
                          type="button"
                          onClick={() => onOpenCreator(reel.creatorHandle)}
                          aria-label={`View ${reel.creatorHandle} profile`}
                          className="w-9 h-9 rounded-full overflow-hidden border-[1.5px] border-white/90 shadow-md block cursor-pointer"
                        >
                          <MediaImage
                            src={reel.creatorAvatar}
                            alt={reel.creatorName}
                            className="w-full h-full object-cover object-top"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleFollow(reel.id)}
                          aria-label={reel.followingCreator ? `Unfollow ${reel.creatorHandle}` : `Follow ${reel.creatorHandle}`}
                          className={`absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold shadow cursor-pointer transition-colors ${
                            reel.followingCreator
                              ? 'bg-emerald-500 text-white'
                              : 'bg-white text-[#141518]'
                          }`}
                        >
                          {reel.followingCreator ? '✓' : <Plus className="w-2.5 h-2.5" strokeWidth={3} />}
                        </button>
                      </div>

                      {/* ThumbsUp Like */}
                      <button
                        type="button"
                        onClick={() => onToggleLike(reel.id)}
                        aria-label={reel.likedByMe ? 'Unlike reel' : 'Like reel'}
                        className="flex flex-col items-center gap-0.5 cursor-pointer group"
                      >
                        <ThumbsUp
                          className={`w-5.5 h-5.5 drop-shadow transition-transform group-active:scale-125 ${
                            reel.likedByMe ? 'fill-white text-white' : 'text-white'
                          }`}
                          strokeWidth={1.9}
                        />
                        <span className="text-[10px] font-semibold tabular-nums leading-none drop-shadow">
                          {formatCompactCount(reel.likes)}
                        </span>
                      </button>

                      {/* Comments */}
                      <button
                        type="button"
                        onClick={() => onOpenComments(reel)}
                        aria-label={`Comments (${totalComments})`}
                        className="flex flex-col items-center gap-0.5 cursor-pointer"
                      >
                        <MessageCircleMore className="w-5.5 h-5.5 drop-shadow" strokeWidth={1.9} />
                        <span className="text-[10px] font-semibold tabular-nums leading-none drop-shadow">
                          {formatCompactCount(totalComments)}
                        </span>
                      </button>

                      {/* Share */}
                      <button
                        type="button"
                        onClick={() => onOpenShare(reel)}
                        aria-label="Share reel"
                        className="flex flex-col items-center gap-0.5 cursor-pointer"
                      >
                        <Share2 className="w-5 h-5 drop-shadow" strokeWidth={1.9} />
                        <span className="text-[10px] font-semibold tabular-nums leading-none drop-shadow">
                          {formatCompactCount(reel.shares)}
                        </span>
                      </button>

                      {/* Gift button on non-tips reels */}
                      {reel.overlayVariant !== 'tips' && (
                        <button
                          type="button"
                          onClick={() => handleTipClick(reel.id, 0.5)}
                          aria-label="Send 0.5 LEE gift"
                          className="w-8.5 h-8.5 rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-600 shadow-lg flex items-center justify-center cursor-pointer active:scale-110 transition-transform mt-0.5"
                        >
                          <Gift className="w-4 h-4 text-white" />
                        </button>
                      )}
                    </div>

                    {/* Bottom-left EXACT reference overlay: @infoUser71, 39.67k views, Donate 0.1 LEE & 0.5 LEE pills */}
                    <div className="absolute left-3.5 right-16 bottom-5 z-20 space-y-2.5 text-white">
                      <div className="space-y-1">
                        <button
                          type="button"
                          onClick={() => onOpenCreator(reel.creatorHandle)}
                          className="font-display text-[14px] font-bold tracking-tight hover:underline cursor-pointer drop-shadow block text-left"
                        >
                          {reel.creatorHandle}
                        </button>
                        <div className="flex items-center gap-1.5 text-[12px] text-white/90 drop-shadow">
                          <CirclePlay className="w-3.5 h-3.5 opacity-85" />
                          <span className="tabular-nums font-medium">{formatCompactCount(reel.views)}</span>
                          {captionsEnabled && reel.overlayVariant !== 'tips' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate text-white/80">{reel.category}</span>
                            </>
                          )}
                        </div>
                        {captionsEnabled && reel.overlayVariant !== 'tips' && (
                          <p className="text-[12.5px] leading-snug text-white/90 line-clamp-2 drop-shadow">
                            {reel.caption}
                          </p>
                        )}
                        {reel.soundTrack && (
                          <button
                            type="button"
                            onClick={() => onOpenDiscover?.('music')}
                            className="inline-flex items-center gap-1.5 text-[11.5px] text-white/85 hover:text-white max-w-full cursor-pointer drop-shadow"
                          >
                            <Music className="w-3.5 h-3.5 text-violet-300 shrink-0" />
                            <span className="truncate">{reel.soundTrack}</span>
                          </button>
                        )}
                      </div>

                      {/* Exact Donate 0.1 LEE + 0.5 LEE glass pills (image 1 center phone!) */}
                      {reel.overlayVariant === 'tips' && (
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <button
                            type="button"
                            onClick={() => handleTipClick(reel.id, 0.1)}
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-white/18 hover:bg-white/28 backdrop-blur-md border border-white/20 text-[12px] font-semibold text-white transition-colors cursor-pointer"
                          >
                            <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                            <span>Donate 0.1 LEE</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleTipClick(reel.id, 0.5)}
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-white/18 hover:bg-white/28 backdrop-blur-md border border-white/20 text-[12px] font-semibold text-white transition-colors cursor-pointer"
                          >
                            <span>0.5 LEE</span>
                            <Heart className="w-3.5 h-3.5 text-white fill-white" />
                          </button>
                        </div>
                      )}

                      {/* Shoppable Floating White Product Card (for subsequent shoppable reels) */}
                      {reel.overlayVariant === 'card' && reelProduct && (
                        <div className="flex-1 bg-white text-[#0c0d10] rounded-2xl p-2 flex items-center gap-2.5 shadow-xl min-w-0">
                          <button
                            type="button"
                            onClick={() => onOpenProduct(reelProduct)}
                            className="flex-1 flex items-center gap-2.5 min-w-0 text-left hover:opacity-85 transition-opacity cursor-pointer"
                          >
                            <div className="w-11 h-11 rounded-xl overflow-hidden bg-neutral-100 shrink-0">
                              <MediaImage
                                src={reelProduct.imageUrl}
                                alt={reelProduct.title}
                                objectPosition={reelProduct.objectPosition}
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold truncate">{reelProduct.title}</p>
                              <p className="text-xs font-mono-num font-bold text-neutral-800">
                                {formatCurrency(reelProduct.price)}
                              </p>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => onQuickBuy(reelProduct)}
                            className="h-8 px-3 rounded-full bg-[#0c0d10] hover:bg-neutral-800 text-white text-[11px] font-semibold shrink-0 cursor-pointer"
                          >
                            Buy now
                          </button>
                        </div>
                      )}

                      {/* Wide Black Shop Now Bar */}
                      {reel.overlayVariant === 'wide-cta' && reelProduct && (
                        <button
                          type="button"
                          onClick={() => onOpenProduct(reelProduct)}
                          className="w-full h-10 rounded-full bg-[#0c0d10]/90 hover:bg-black text-white text-xs font-semibold border border-white/20 backdrop-blur-md transition-colors cursor-pointer"
                        >
                          Shop now · {formatCurrency(reelProduct.price)}
                        </button>
                      )}
                    </div>

                    {/* Razor-thin live progress bar at the very bottom of the reel */}
                    {isActive && (
                      <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/15 z-30">
                        <div
                          className="h-full bg-white transition-[width] duration-150"
                          style={{ width: `${watchProgress}%` }}
                        />
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Desktop Companion Panel: Feed Mode + Live LEE Rewards + Playback + Shop This Look + Scroll Queue */}
        <aside className="hidden lg:flex flex-col w-[330px] xl:w-[370px] h-full max-h-[820px] justify-between py-2 text-white">
          <div className="space-y-5 overflow-y-auto nexa-scroll pr-1">
            {/* Feed Switcher + LIVE button matching new mockups */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-0.5 p-1 rounded-xl bg-white/[0.07] border border-white/[0.08] overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: 'for-you', label: 'For You' },
                    { id: 'following', label: 'Following' },
                    { id: 'music', label: 'Music' },
                    { id: 'sports', label: 'Sports' },
                    { id: 'liked', label: 'Liked' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setFeedMode(tab.id);
                      onChangeIndex(0);
                      scrollerRef.current?.scrollTo({ top: 0 });
                    }}
                    className={`h-8 px-2.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      feedMode === tab.id
                        ? 'bg-violet-600 text-white'
                        : 'text-white/70 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setLiveModalOpen(true)}
                aria-label="Open Nexa LIVE"
                className="h-9 px-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Tv className="w-3.5 h-3.5" />
                <span>LIVE</span>
              </button>
            </div>

            <div className="flex items-center justify-end gap-1.5 -mt-2">
                <button
                  type="button"
                  onClick={() => scrollToReel(safeIndex - 1)}
                  disabled={safeIndex === 0}
                  aria-label="Scroll to previous reel"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToReel(safeIndex + 1)}
                  disabled={safeIndex >= visibleReels.length - 1}
                  aria-label="Scroll to next reel"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>

            {/* Live LEE Token Bar + Playback Controls */}
            <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-white/[0.06] border border-white/[0.08]">
              <button
                type="button"
                onClick={onOpenEarn}
                className="text-left cursor-pointer"
              >
                <p className="text-[11px] text-white/55">LEE Wallet</p>
                <p className="font-mono-num text-sm font-bold text-amber-300">
                  {formatLee(leeBalance)}
                </p>
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={onToggleSound}
                  aria-label={soundsEnabled ? 'Mute sound' : 'Enable sound'}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  {soundsEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={onCycleSpeed}
                  aria-label="Cycle playback speed"
                  className="h-8 px-2.5 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-mono-num font-semibold cursor-pointer"
                >
                  {playbackSpeed}x
                </button>
                {onToggleAutoScroll && (
                  <button
                    type="button"
                    onClick={onToggleAutoScroll}
                    aria-pressed={autoScroll}
                    aria-label={autoScroll ? 'Turn off auto-scroll' : 'Turn on auto-scroll'}
                    title={autoScroll ? 'Auto-Scroll Active' : 'Enable Auto-Scroll'}
                    className={`h-8 px-2.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                      autoScroll
                        ? 'bg-violet-600 text-white shadow-[0_0_12px_rgba(124,58,237,0.5)]'
                        : 'bg-white/10 hover:bg-white/20 text-white/85'
                    }`}
                  >
                    <ChevronsDown className="w-3.5 h-3.5" />
                    <span>Auto</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onToggleSave(currentReel.id)}
                  aria-label={currentReel.savedByMe ? 'Remove bookmark' : 'Bookmark reel'}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${currentReel.savedByMe ? 'fill-amber-400 text-amber-400' : ''}`}
                  />
                </button>
              </div>
            </div>

            {/* Featured Piece Card */}
            {featuredProduct && currentReel && (
              <div className="bg-white/[0.06] border border-white/[0.1] rounded-2xl p-4 space-y-3 backdrop-blur-md">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-white/60">Shop This Look</span>
                  <button
                    type="button"
                    onClick={onOpenMarket}
                    className="inline-flex items-center gap-1 text-xs text-white/75 hover:text-white cursor-pointer"
                  >
                    <span>All items</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex gap-3.5 items-center">
                  <button
                    type="button"
                    onClick={() => onOpenProduct(featuredProduct)}
                    className="w-18 h-18 rounded-xl bg-white overflow-hidden shrink-0 cursor-pointer"
                  >
                    <MediaImage
                      src={featuredProduct.imageUrl}
                      alt={featuredProduct.title}
                      objectPosition={featuredProduct.objectPosition}
                    />
                  </button>
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs text-white/60">{featuredProduct.brand}</p>
                    <h2 className="font-display text-sm font-semibold text-white leading-snug line-clamp-2">
                      {featuredProduct.title}
                    </h2>
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono-num text-base font-bold text-white">
                        {formatCurrency(featuredProduct.price)}
                      </span>
                      {featuredProduct.discountPercent && (
                        <span className="text-xs text-emerald-400 font-medium">
                          -{featuredProduct.discountPercent}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenAr(currentReel, featuredProduct)}
                    className="inline-flex items-center justify-center gap-1.5 h-10 rounded-full border border-white/20 text-xs font-semibold hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-rose-400" />
                    <span>Try in AR</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickBuy(featuredProduct)}
                    className="inline-flex items-center justify-center gap-1.5 h-10 rounded-full bg-white text-[#0c0d10] hover:bg-neutral-200 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Buy ({cartCount})</span>
                  </button>
                </div>
              </div>
            )}

            {secondaryProduct && (
              <button
                type="button"
                onClick={() => onOpenProduct(secondaryProduct)}
                className="w-full flex items-center gap-3 p-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-left transition-colors cursor-pointer"
              >
                <div className="w-12 h-12 rounded-xl bg-white overflow-hidden shrink-0">
                  <MediaImage
                    src={secondaryProduct.imageUrl}
                    alt={secondaryProduct.title}
                    objectPosition={secondaryProduct.objectPosition}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] text-white/55">Paired item</p>
                  <p className="text-sm font-semibold text-white truncate">{secondaryProduct.title}</p>
                  <p className="text-xs font-mono-num text-white/80">
                    {formatCurrency(secondaryProduct.price)}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-white/50 shrink-0" />
              </button>
            )}

            {/* Scrollable For You Queue */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-white/60">
                <span>For You Queue ({visibleReels.length})</span>
                <span className="font-mono-num">
                  {safeIndex + 1} / {visibleReels.length}
                </span>
              </div>
              <div className="space-y-1.5">
                {visibleReels.map((r, idx) => {
                  const active = idx === safeIndex;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => scrollToReel(idx)}
                      className={`w-full flex items-center gap-3 p-2 rounded-2xl border transition-all cursor-pointer text-left ${
                        active
                          ? 'bg-white/14 border-white/25'
                          : 'bg-white/[0.03] border-transparent hover:bg-white/[0.07]'
                      }`}
                    >
                      <div className="w-11 h-13 rounded-xl overflow-hidden shrink-0 bg-neutral-900">
                        <MediaImage
                          src={r.imageUrl}
                          alt={r.creatorName}
                          objectPosition={r.objectPosition}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-white truncate">{r.creatorHandle}</p>
                        <p className="text-[11px] text-white/60 truncate">{r.category}</p>
                        <p className="text-[11px] text-white/45 tabular-nums">
                          {formatCompactCount(r.views)} views
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <p className="text-[11px] text-white/40 pt-2">
            Scroll, swipe, or press ↑ ↓ · Double-tap any look to like
          </p>
        </aside>
      </div>

      {/* Nexa LIVE Preview Modal */}
      {liveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Nexa LIVE">
          <div className="relative w-full max-w-sm rounded-3xl overflow-hidden bg-[#12101a] border border-violet-500/30 text-white shadow-2xl">
            <div className="relative aspect-[9/12]">
              <MediaImage
                src={reels.find((r) => r.category === 'Sports')?.imageUrl ?? reels[0].imageUrl}
                alt="Nexa LIVE stream"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/50" />
              <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-600 text-xs font-bold">
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  LIVE · 18.4K watching
                </span>
                <button
                  type="button"
                  onClick={() => setLiveModalOpen(false)}
                  aria-label="Close LIVE"
                  className="w-8 h-8 rounded-full bg-black/55 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="absolute bottom-4 left-4 right-4 space-y-3">
                <div>
                  <p className="font-display font-bold text-base">@NexaSports Matchday Live</p>
                  <p className="text-xs text-white/80">Send a gift to support live creators and earn Watch bonus LEE!</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const sports = reels.find((r) => r.category === 'Sports') ?? reels[0];
                      handleTipClick(sports.id, 0.5);
                    }}
                    className="flex-1 h-10 rounded-full bg-violet-600 hover:bg-violet-500 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Gift className="w-4 h-4" />
                    Send Gift (0.5 LEE)
                  </button>
                  <button
                    type="button"
                    onClick={() => setLiveModalOpen(false)}
                    className="h-10 px-4 rounded-full bg-white/15 text-xs font-semibold cursor-pointer"
                  >
                    Leave
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
