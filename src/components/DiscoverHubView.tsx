import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  Copy,
  Disc3,
  ExternalLink,
  Flag,
  Globe,
  Headphones,
  Heart,
  Image as ImageIcon,
  Loader2,
  Megaphone,
  Music,
  Pause,
  Play,
  Plus,
  Radio,
  Search,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  TrendingUp,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  CampaignObjective,
  ContentReport,
  GalleryCategory,
  GalleryPhoto,
  MarketingCampaign,
  MusicGenre,
  Product,
  StreamingPlatform,
  ViralTrack,
} from '../types/nexa';
import {
  COMMUNITY_GUIDELINES,
  GALLERY_PHOTOS,
  NEW_ASSETS,
  PLATFORM_UPDATES,
  SEED_SPONSORED_ADS,
  VIRAL_TRACKS,
} from '../data/contentHub';
import { audioPreview } from '../utils/audioPreview';
import {
  calculateAdCampaignEstimate,
  filterGalleryPhotos,
  filterGuidelines,
  filterViralTracks,
} from '../utils/hubLogic';
import { formatCompactCount, formatCurrency } from '../utils/nexaLogic';
import { formatTrackDuration, STREAMING_PLATFORM_PREFS } from '../utils/streamingLogic';
import { MediaImage } from './MediaImage';

export type DiscoverSubTab = 'music' | 'ads' | 'gallery' | 'updates' | 'guidelines';

interface DiscoverHubViewProps {
  initialTab?: DiscoverSubTab;
  products: Product[];
  savedTrackIds: string[];
  savedPhotoIds: string[];
  likedPhotoIds: string[];
  upvotedUpdateIds: string[];
  campaigns: MarketingCampaign[];
  guidelinesAcceptedAt?: string;
  contentReports: ContentReport[];
  onBack: () => void;
  onUseSound: (track: ViralTrack) => void;
  onToggleSaveTrack: (trackId: string) => void;
  onToggleSavePhoto: (photoId: string) => void;
  onToggleLikePhoto: (photoId: string) => void;
  onToggleUpvoteUpdate: (updateId: string) => void;
  onCreateCampaign: (campaign: MarketingCampaign) => void;
  onOpenProduct: (product: Product) => void;
  onCreateFromPhoto: (photo: GalleryPhoto) => void;
  onAcceptGuidelines: () => void;
  onSubmitReport: (report: Omit<ContentReport, 'id' | 'submittedAt' | 'status'>) => void;
  onNotify: (msg: string) => void;
  preferredPlatform?: StreamingPlatform;
  onChangePreferredPlatform?: (platform: StreamingPlatform) => void;
  onStreamTrack?: (track: ViralTrack) => void;
  onOpenMusicProfile?: (track: ViralTrack) => void;
  safeContentEnabled?: boolean;
  onToggleSafeContent?: () => void;
}

const SUB_TABS: Array<{ id: DiscoverSubTab; label: string; icon: typeof Music }> = [
  { id: 'music', label: 'Viral Music', icon: Music },
  { id: 'ads', label: 'Ads & Marketing', icon: Megaphone },
  { id: 'gallery', label: 'Pictures', icon: ImageIcon },
  { id: 'updates', label: 'Updates', icon: Sparkles },
  { id: 'guidelines', label: 'Guidelines', icon: ShieldCheck },
];

const MUSIC_GENRES: MusicGenre[] = ['All', 'EDM', 'Pop', 'Amapiano', 'Lekompo', '3-Step', 'Afro-Piano'];
const GALLERY_CATS: GalleryCategory[] = ['All', 'Music', 'Streetwear', 'Studio', 'Beauty', 'Tech'];
const CAMPAIGN_OBJECTIVES: CampaignObjective[] = ['Reach', 'Sound Viral', 'Shop Sales', 'Profile Growth'];

interface OnlineTrackResult {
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

const CAMPAIGN_VISUALS = [
  { label: 'Rooftop DJ Set', url: NEW_ASSETS.musicHero },
  { label: 'Street Dance', url: NEW_ASSETS.danceReel },
  { label: 'Sneaker Drop', url: NEW_ASSETS.sneakerAd },
  { label: 'Studio Audio', url: NEW_ASSETS.headphonesAd },
  { label: 'Editorial Studio', url: NEW_ASSETS.marketingStudio },
];

export function DiscoverHubView({
  initialTab = 'music',
  products,
  savedTrackIds,
  savedPhotoIds,
  likedPhotoIds,
  upvotedUpdateIds,
  campaigns,
  guidelinesAcceptedAt,
  contentReports,
  onBack,
  onUseSound,
  onToggleSaveTrack,
  onToggleLikePhoto,
  onToggleSavePhoto,
  onToggleUpvoteUpdate,
  onCreateCampaign,
  onOpenProduct,
  onCreateFromPhoto,
  onAcceptGuidelines,
  onSubmitReport,
  onNotify,
  preferredPlatform = 'youtube',
  onChangePreferredPlatform,
  onStreamTrack,
  onOpenMusicProfile,
  safeContentEnabled = true,
  onToggleSafeContent,
}: DiscoverHubViewProps) {
  const [subTab, setSubTab] = useState<DiscoverSubTab>(initialTab);

  // Music state
  const [musicGenre, setMusicGenre] = useState<MusicGenre>('All');
  const [musicQuery, setMusicQuery] = useState('');
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const [playingTrackLabel, setPlayingTrackLabel] = useState<string | null>(null);
  const [onlineTracks, setOnlineTracks] = useState<OnlineTrackResult[]>([]);
  const [onlineLoading, setOnlineLoading] = useState(false);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [onlineSearchedTerm, setOnlineSearchedTerm] = useState('');

  // Gallery state
  const [galleryCat, setGalleryCat] = useState<GalleryCategory>('All');
  const [galleryQuery, setGalleryQuery] = useState('');
  const [lightboxPhoto, setLightboxPhoto] = useState<GalleryPhoto | null>(null);

  // Updates state
  const [updateFilter, setUpdateFilter] = useState<string>('All');

  // Guidelines & Report state
  const [guideQuery, setGuideQuery] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState('');
  const [reportReason, setReportReason] = useState('Misleading ad or counterfeit item');
  const [reportDetails, setReportDetails] = useState('');
  const [reportError, setReportError] = useState('');

  // Marketing campaign builder state
  const [campOpen, setCampOpen] = useState(false);
  const [campName, setCampName] = useState('');
  const [campObjective, setCampObjective] = useState<CampaignObjective>('Sound Viral');
  const [campBudget, setCampBudget] = useState(150);
  const [campDays, setCampDays] = useState(7);
  const [campAudience, setCampAudience] = useState('Music & Style Creators (18–34)');
  const [campSoundId, setCampSoundId] = useState(VIRAL_TRACKS[0].id);
  const [campVisual, setCampVisual] = useState<string>(CAMPAIGN_VISUALS[0].url);
  const [campError, setCampError] = useState('');

  useEffect(() => {
    setSubTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    return () => {
      audioPreview.stop();
    };
  }, []);

  const filteredTracks = useMemo(
    () => filterViralTracks(VIRAL_TRACKS, musicGenre, musicQuery),
    [musicGenre, musicQuery]
  );

  const filteredPhotos = useMemo(
    () => filterGalleryPhotos(GALLERY_PHOTOS, galleryCat, galleryQuery),
    [galleryCat, galleryQuery]
  );

  const filteredGuidelines = useMemo(
    () => filterGuidelines(COMMUNITY_GUIDELINES, guideQuery),
    [guideQuery]
  );

  const visibleUpdates = useMemo(() => {
    if (updateFilter === 'All') return PLATFORM_UPDATES;
    return PLATFORM_UPDATES.filter((u) => u.category === updateFilter);
  }, [updateFilter]);

  const estimate = useMemo(
    () =>
      calculateAdCampaignEstimate({
        budgetUsd: campBudget,
        durationDays: campDays,
        objective: campObjective,
      }),
    [campBudget, campDays, campObjective]
  );

  const runOnlineMusicSearch = async (term: string) => {
    const clean = term.trim();
    if (clean.length < 2) {
      setOnlineTracks([]);
      setOnlineSearchedTerm('');
      setOnlineError(null);
      return;
    }
    setOnlineLoading(true);
    setOnlineError(null);
    setOnlineSearchedTerm(clean);
    try {
      const res = await fetch(`/api/music/search?term=${encodeURIComponent(clean)}`);
      if (!res.ok) throw new Error('Search unavailable');
      const data = (await res.json()) as { tracks?: OnlineTrackResult[] };
      setOnlineTracks(Array.isArray(data.tracks) ? data.tracks.filter((t) => Boolean(t.previewUrl)) : []);
    } catch {
      setOnlineError('Could not load online songs right now. Try again shortly.');
      setOnlineTracks([]);
    } finally {
      setOnlineLoading(false);
    }
  };

  useEffect(() => {
    if (subTab !== 'music') return;
    const clean = musicQuery.trim();
    if (clean.length < 2) {
      setOnlineTracks([]);
      setOnlineSearchedTerm('');
      setOnlineError(null);
      return;
    }
    const timer = window.setTimeout(() => {
      void runOnlineMusicSearch(clean);
    }, 380);
    return () => window.clearTimeout(timer);
  }, [musicQuery, subTab]);

  const toViralTrack = (item: OnlineTrackResult): ViralTrack => ({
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

  const handleTogglePlayTrack = (track: ViralTrack) => {
    if (playingTrackId === track.id) {
      audioPreview.stop();
      setPlayingTrackId(null);
      setPlayingTrackLabel(null);
    } else {
      audioPreview.play(track, {
        onEnded: () => {
          setPlayingTrackId(null);
          setPlayingTrackLabel(null);
        },
        onError: (msg) => {
          setPlayingTrackId(null);
          setPlayingTrackLabel(null);
          onNotify(msg);
          onStreamTrack?.(track);
        },
      });
      setPlayingTrackId(track.id);
      setPlayingTrackLabel(`${track.title} (30s snippet)`);
    }
  };

  const handleTogglePlayOnline = (track: OnlineTrackResult) => {
    if (playingTrackId === track.id) {
      audioPreview.stop();
      setPlayingTrackId(null);
      setPlayingTrackLabel(null);
    } else {
      audioPreview.playUrl(track.id, track.previewUrl, {
        onEnded: () => {
          setPlayingTrackId(null);
          setPlayingTrackLabel(null);
        },
        onError: (msg) => {
          setPlayingTrackId(null);
          setPlayingTrackLabel(null);
          onNotify(msg);
          onStreamTrack?.(toViralTrack(track));
        },
      });
      setPlayingTrackId(track.id);
      setPlayingTrackLabel(`${track.title} (30s snippet)`);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    onNotify(`Promo code ${code} copied`);
  };

  const handleCreateCampaignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (campName.trim().length < 4) {
      setCampError('Enter a campaign name (at least 4 characters).');
      return;
    }
    setCampError('');
    const chosenTrack = VIRAL_TRACKS.find((t) => t.id === campSoundId) ?? VIRAL_TRACKS[0];
    const newCamp: MarketingCampaign = {
      id: `camp-${Date.now()}`,
      name: campName.trim(),
      objective: campObjective,
      budgetUsd: campBudget,
      durationDays: campDays,
      audience: campAudience.trim() || 'All Nexa Members',
      soundLabel: `${chosenTrack.title} · ${chosenTrack.artist.split(',')[0]}`,
      imageUrl: campVisual,
      status: 'Active',
      createdAt: 'Just now',
      estimatedReach: estimate.estimatedReach,
      estimatedClicks: estimate.estimatedClicks,
    };
    onCreateCampaign(newCamp);
    setCampName('');
    setCampOpen(false);
    onNotify(`Launched campaign "${newCamp.name}"`);
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (reportTarget.trim().length < 2) {
      setReportError('Enter a creator handle, post title, or ad name.');
      return;
    }
    if (reportDetails.trim().length < 8) {
      setReportError('Add a short description of the issue (at least 8 characters).');
      return;
    }
    setReportError('');
    onSubmitReport({
      target: reportTarget.trim(),
      reason: reportReason,
      details: reportDetails.trim(),
    });
    setReportTarget('');
    setReportDetails('');
    setReportOpen(false);
    onNotify('Report submitted for safety review');
  };

  const playingTrack = playingTrackId ? VIRAL_TRACKS.find((t) => t.id === playingTrackId) : null;

  return (
    <div className="flex-1 min-h-dvh pb-28 lg:pb-12 bg-slate-50 dark:bg-[#0c0d10] text-slate-900 dark:text-white overflow-y-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Watch"
              className="w-10 h-10 rounded-full bg-black/[0.06] dark:bg-white/[0.08] hover:bg-black/[0.1] dark:hover:bg-white/[0.14] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight truncate">
                Discover Hub
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-neutral-400">
                Viral sounds · Sponsored ads · Editorial pictures · Updates · Community guidelines
              </p>
            </div>
          </div>

          {playingTrackId && (
            <button
              type="button"
              onClick={() => {
                audioPreview.stop();
                setPlayingTrackId(null);
                setPlayingTrackLabel(null);
              }}
              className="h-10 px-4 rounded-xl bg-violet-600 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Pause className="w-3.5 h-3.5" />
              <span className="truncate max-w-[200px]">
                Playing: {playingTrack?.title ?? playingTrackLabel ?? 'Preview'}
              </span>
              {playingTrack && <span className="font-mono-num opacity-80">{playingTrack.bpm} BPM</span>}
            </button>
          )}
        </header>

        {/* Sub-tab Navigation */}
        <div
          role="tablist"
          aria-label="Discover Hub sections"
          className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-white/[0.06] overflow-x-auto no-scrollbar"
        >
          {SUB_TABS.map(({ id, label, icon: Icon }) => {
            const active = subTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(id)}
                className={`h-10 px-4 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#1b1e27] text-slate-950 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* === TAB 1: VIRAL MUSIC === */}
        {subTab === 'music' && (
          <div className="space-y-6">
            {/* Hero Spotlight: Full Official Song Streaming */}
            <section className="relative rounded-3xl overflow-hidden bg-[#14111e] text-white min-h-[250px] flex items-end">
              <MediaImage
                src={NEW_ASSETS.musicHero}
                alt="Cape Town sunset rooftop DJ session"
                className="absolute inset-0 w-full h-full object-cover object-[68%_35%]"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-black/15 pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/10 pointer-events-none" />
              <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col justify-end gap-5">
                <div className="space-y-2 max-w-2xl">
                  <p className="text-xs font-semibold text-amber-300 drop-shadow-sm">
                    Full-Length Official Audio · YouTube · Deezer · Spotify · Apple Music · Audiomack
                  </p>
                  <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight [text-wrap:balance] drop-shadow-sm">
                    Headlights — Alan Walker, Restart & Lekunye
                  </h2>
                  <p className="text-sm text-white/85 leading-relaxed max-w-xl">
                    Stream complete, full-length official tracks inside Nexa or launch directly in your favorite streaming service — zero fake synth audio.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onStreamTrack?.(VIRAL_TRACKS[0])}
                    className="h-11 px-5 rounded-xl bg-white text-[#0c0d10] hover:bg-neutral-200 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <Radio className="w-4 h-4 text-red-600" />
                    <span>Play Full Headlights</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onStreamTrack?.(VIRAL_TRACKS[1])}
                    className="h-11 px-4 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>Full Restart</span>
                  </button>
                  {onOpenMusicProfile && (
                    <button
                      type="button"
                      onClick={() => onOpenMusicProfile(VIRAL_TRACKS[0])}
                      className="h-11 px-4 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                    >
                      <UserCheck className="w-4 h-4 text-violet-300" />
                      <span>Track Profile</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onUseSound(VIRAL_TRACKS[0])}
                    className="h-11 px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <Disc3 className="w-4 h-4" />
                    <span>Use in Camera</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Streaming Service Options Bar */}
            <section className="rounded-2xl bg-white dark:bg-[#14171c] border border-black/[0.08] dark:border-white/[0.08] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="w-8 h-8 rounded-xl bg-violet-600/15 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                  <Headphones className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-xs font-bold">Streaming Service</p>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                    Default player for full-length songs
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {STREAMING_PLATFORM_PREFS.map((srv) => {
                  const active = preferredPlatform === srv.id;
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => {
                        onChangePreferredPlatform?.(srv.id);
                        onNotify(`Default streaming service: ${srv.label}`);
                      }}
                      className={`h-8 px-3 rounded-lg text-[11.5px] font-semibold border whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 transition-colors ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-[#0c0d10] dark:border-white'
                          : 'border-black/[0.1] dark:border-white/[0.12] text-slate-600 dark:text-neutral-300 hover:border-slate-400'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: srv.accentHex }}
                      />
                      <span>{srv.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Filter & Search Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-white/[0.06] overflow-x-auto no-scrollbar">
                {MUSIC_GENRES.map((genre) => (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => setMusicGenre(genre)}
                    className={`h-9 px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      musicGenre === genre
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-[#0c0d10]'
                        : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {genre}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void runOnlineMusicSearch(musicQuery);
                  }}
                  className="relative flex-1 sm:w-72 flex items-center gap-2 min-w-0"
                >
                  <div className="relative flex-1 min-w-0">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={musicQuery}
                      onChange={(e) => setMusicQuery(e.target.value)}
                      placeholder="Search any song or artist..."
                      aria-label="Search viral music"
                      className="w-full h-10 pl-10 pr-3 rounded-xl bg-white dark:bg-[#14171c] border border-black/[0.08] dark:border-white/[0.08] text-sm focus:outline-none focus:border-violet-500"
                    />
                  </div>
                  {musicQuery.trim().length >= 2 && (
                    <button
                      type="submit"
                      className="h-10 px-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      Search
                    </button>
                  )}
                </form>

                {onToggleSafeContent && (
                  <button
                    type="button"
                    onClick={onToggleSafeContent}
                    aria-pressed={safeContentEnabled}
                    className={`h-10 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      safeContentEnabled
                        ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                        : 'border-black/[0.1] dark:border-white/[0.14] text-slate-500 dark:text-neutral-400'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>{safeContentEnabled ? 'Safe: ON' : 'Safe: OFF'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Track List */}
            {filteredTracks.length === 0 ? (
              <div className="py-12 text-center rounded-2xl bg-white dark:bg-[#14171c] border border-black/[0.06] dark:border-white/[0.08]">
                <p className="font-display font-semibold">No matching sounds</p>
                <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
                  Try searching for Restart, Bass on Max, Lekunye, or Dry Wave.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
                {filteredTracks.map((track, idx) => {
                  const isPlaying = playingTrackId === track.id;
                  const saved = savedTrackIds.includes(track.id);
                  return (
                    <article
                      key={track.id}
                      className={`rounded-2xl bg-white dark:bg-[#14171c] border p-3.5 sm:p-4 flex flex-col gap-3 transition-colors overflow-hidden ${
                        isPlaying
                          ? 'border-violet-500'
                          : 'border-black/[0.08] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/20'
                      }`}
                    >
                      {/* Top Row: Index + Cover Art + Full Track Metadata */}
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono-num text-xs font-semibold text-slate-400 dark:text-neutral-500 w-5 text-center shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleTogglePlayTrack(track)}
                          aria-label={isPlaying ? `Pause ${track.title}` : `Play ${track.title} by ${track.artist}`}
                          className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden shrink-0 bg-black cursor-pointer group"
                        >
                          <MediaImage
                            src={track.coverUrl}
                            alt={track.title}
                            objectPosition={track.objectPosition}
                            className={`w-full h-full object-cover transition-transform duration-300 ${
                              isPlaying ? 'scale-110 brightness-75' : 'group-hover:scale-105'
                            }`}
                          />
                          <span className="absolute inset-0 bg-black/35 flex items-center justify-center text-white">
                            {isPlaying ? (
                              <Pause className="w-5 h-5" />
                            ) : (
                              <Play className="w-5 h-5 ml-0.5 fill-white" />
                            )}
                          </span>
                        </button>

                        <div className="flex-1 min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <button
                              type="button"
                              onClick={() => onOpenMusicProfile?.(track)}
                              className="font-display text-[15px] sm:text-base font-bold truncate hover:text-violet-600 dark:hover:text-violet-400 text-left cursor-pointer"
                            >
                              {track.title}
                            </button>
                            {isPlaying && (
                              <span className="text-[11px] font-semibold text-violet-600 dark:text-violet-400 shrink-0">
                                Playing
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 dark:text-neutral-300 truncate">
                            {track.artist}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-neutral-400 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                            <span className="whitespace-nowrap">{track.genre}</span>
                            <span className="font-mono-num font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                              · {formatTrackDuration(track.durationSec)} Full
                            </span>
                            <span className="font-mono-num whitespace-nowrap">· {track.bpm} BPM</span>
                          </p>
                          <p className="text-[11px] text-slate-400 dark:text-neutral-500 truncate">
                            {track.trendTag} · {formatCompactCount(track.usesCount)} videos
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => onToggleSaveTrack(track.id)}
                          aria-label={saved ? `Remove ${track.title} from saved sounds` : `Save ${track.title}`}
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0 self-start ${
                            saved
                              ? 'bg-violet-600 border-violet-600 text-white'
                              : 'border-black/[0.1] dark:border-white/[0.12] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                          }`}
                        >
                          <Bookmark className={`w-4 h-4 ${saved ? 'fill-white' : ''}`} />
                        </button>
                      </div>

                      {/* Bottom Action Bar: Single crisp row on 360px mobile and desktop */}
                      <div className="pt-2.5 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center gap-1.5 sm:gap-2 flex-nowrap">
                        <button
                          type="button"
                          onClick={() => onStreamTrack?.(track)}
                          aria-label={`Play full song ${track.title}`}
                          className="h-9 px-2 sm:px-3 rounded-xl bg-red-600 hover:bg-red-500 text-white text-[11px] sm:text-xs font-bold inline-flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer whitespace-nowrap flex-1 sm:flex-none min-w-0"
                        >
                          <Radio className="w-3.5 h-3.5 shrink-0" />
                          <span>Play Full</span>
                        </button>
                        {onOpenMusicProfile && (
                          <button
                            type="button"
                            onClick={() => onOpenMusicProfile(track)}
                            aria-label={`Open music profile for ${track.title}`}
                            className="h-9 px-2 sm:px-3 rounded-xl border border-black/[0.1] dark:border-white/[0.12] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer whitespace-nowrap flex-1 sm:flex-none min-w-0"
                          >
                            <UserCheck className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                            <span>Profile</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onStreamTrack?.(track)}
                          aria-label={`Streaming options for ${track.title}`}
                          className="h-9 px-2 sm:px-3 rounded-xl border border-black/[0.1] dark:border-white/[0.12] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer whitespace-nowrap flex-1 sm:flex-none min-w-0"
                        >
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          <span>Stream</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onUseSound(track)}
                          className="h-9 px-2.5 sm:px-3.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-[#0c0d10] hover:opacity-90 text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center cursor-pointer whitespace-nowrap shrink-0 sm:ml-auto"
                        >
                          Use
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Live Online Song Search Results */}
            {(onlineLoading || onlineError || onlineTracks.length > 0) && (
              <section className="space-y-3 pt-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold flex items-center gap-2">
                    <Globe className="w-4 h-4 text-violet-500" />
                    <span>
                      {onlineLoading
                        ? `Searching online for "${onlineSearchedTerm}"...`
                        : `Online Results for "${onlineSearchedTerm}"`}
                    </span>
                  </h3>
                  {onlineLoading && <Loader2 className="w-4 h-4 animate-spin text-violet-500" />}
                </div>

                {onlineError && (
                  <p className="text-xs text-rose-500">{onlineError}</p>
                )}

                {!onlineLoading && onlineTracks.length > 0 && (
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                    {onlineTracks.map((track) => {
                      const isPlaying = playingTrackId === track.id;
                      return (
                        <article
                          key={track.id}
                          className={`rounded-2xl bg-white dark:bg-[#14171c] border p-3.5 flex flex-col gap-3 transition-colors overflow-hidden ${
                            isPlaying
                              ? 'border-violet-500'
                              : 'border-black/[0.08] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/20'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <button
                              type="button"
                              onClick={() => handleTogglePlayOnline(track)}
                              aria-label={isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
                              className="relative w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-black cursor-pointer group"
                            >
                              <MediaImage
                                src={track.artworkUrl}
                                alt={track.title}
                                className="w-full h-full object-cover"
                              />
                              <span className="absolute inset-0 bg-black/35 flex items-center justify-center text-white">
                                {isPlaying ? (
                                  <Pause className="w-4 h-4" />
                                ) : (
                                  <Play className="w-4 h-4 ml-0.5 fill-white" />
                                )}
                              </span>
                            </button>

                            <div className="flex-1 min-w-0 space-y-0.5">
                              <button
                                type="button"
                                onClick={() => onOpenMusicProfile?.(toViralTrack(track))}
                                className="font-display text-sm font-bold truncate hover:text-violet-600 dark:hover:text-violet-400 text-left block max-w-full cursor-pointer"
                              >
                                {track.title}
                              </button>
                              <p className="text-xs text-slate-600 dark:text-neutral-300 truncate">{track.artist}</p>
                              <p className="text-[11px] text-slate-400 dark:text-neutral-500 truncate">
                                <span className="font-mono-num font-semibold text-emerald-600 dark:text-emerald-400">
                                  {formatTrackDuration(track.durationSec)} Full
                                </span>
                                <span aria-hidden="true"> · </span>
                                <span>{track.albumOrSource}</span>
                              </p>
                            </div>
                          </div>

                          <div className="pt-2.5 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onStreamTrack?.(toViralTrack(track))}
                              className="h-9 px-3 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap flex-1 sm:flex-none"
                            >
                              <Radio className="w-3.5 h-3.5 shrink-0" />
                              <span>Play Full</span>
                            </button>
                            {onOpenMusicProfile && (
                              <button
                                type="button"
                                onClick={() => onOpenMusicProfile(toViralTrack(track))}
                                className="h-9 px-3 rounded-xl border border-black/[0.1] dark:border-white/[0.12] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap flex-1 sm:flex-none"
                              >
                                <UserCheck className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                                <span>Profile</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onUseSound(toViralTrack(track))}
                              className="h-9 px-3.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-[#0c0d10] hover:opacity-90 text-xs font-semibold inline-flex items-center justify-center cursor-pointer whitespace-nowrap sm:ml-auto"
                            >
                              Use
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            <p className="text-xs text-slate-500 dark:text-neutral-400">
              Full official songs stream inside the in-app YouTube / Deezer player or open directly in Spotify, Apple Music, YT Music, Audiomack, SoundCloud, or Boomplay. Quick snippet buttons play real 30-second audio previews with zero synthetic audio.
            </p>
          </div>
        )}

        {/* === TAB 2: ADS & MARKETING === */}
        {subTab === 'ads' && (
          <div className="space-y-8">
            <section className="rounded-3xl bg-white dark:bg-[#14171c] border border-black/[0.08] dark:border-white/[0.08] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <p className="text-xs font-medium text-violet-600 dark:text-violet-400">
                    Nexa Ads & Marketing Studio
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance]">
                    Run shoppable campaigns backed by viral audio
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-neutral-300 leading-relaxed">
                    Launch transparent sponsored reels, carousel cards, and creator boosts across Watch, Market, and Music surfaces with real reach projections and trackable promo codes.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setCampOpen((v) => !v)}
                    className="h-11 px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{campOpen ? 'Close Builder' : 'Create Campaign'}</span>
                  </button>
                  <span className="text-xs text-slate-500 dark:text-neutral-400 tabular-nums">
                    {campaigns.length} active or scheduled campaign{campaigns.length === 1 ? '' : 's'}
                  </span>
                </div>
              </div>

              <div className="lg:col-span-6 relative min-h-[220px]">
                <MediaImage
                  src={NEW_ASSETS.marketingStudio}
                  alt="Nexa creative marketing production desk"
                  className="w-full h-full object-cover"
                />
              </div>
            </section>

            {/* Interactive Campaign Builder */}
            {campOpen && (
              <form
                onSubmit={handleCreateCampaignSubmit}
                className="rounded-3xl bg-white dark:bg-[#14171c] border border-violet-500/40 p-6 space-y-5"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold">New Marketing Campaign</h3>
                  <button
                    type="button"
                    onClick={() => setCampOpen(false)}
                    aria-label="Cancel campaign builder"
                    className="w-8 h-8 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="camp-name" className="block text-xs font-semibold text-slate-600 dark:text-neutral-300">
                      Campaign Name
                    </label>
                    <input
                      id="camp-name"
                      type="text"
                      value={campName}
                      onChange={(e) => setCampName(e.target.value)}
                      placeholder="e.g. Weekend Amapiano Drop"
                      className="w-full h-11 px-3.5 rounded-xl bg-slate-100 dark:bg-[#0c0d10] border border-black/[0.08] dark:border-white/[0.1] text-sm focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="camp-audience" className="block text-xs font-semibold text-slate-600 dark:text-neutral-300">
                      Target Audience
                    </label>
                    <input
                      id="camp-audience"
                      type="text"
                      value={campAudience}
                      onChange={(e) => setCampAudience(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl bg-slate-100 dark:bg-[#0c0d10] border border-black/[0.08] dark:border-white/[0.1] text-sm focus:outline-none focus:border-violet-500"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-600 dark:text-neutral-300">
                    Objective
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {CAMPAIGN_OBJECTIVES.map((obj) => (
                      <button
                        key={obj}
                        type="button"
                        onClick={() => setCampObjective(obj)}
                        className={`h-10 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                          campObjective === obj
                            ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-[#0c0d10] dark:border-white'
                            : 'border-black/[0.1] dark:border-white/[0.1] hover:border-slate-400'
                        }`}
                      >
                        {obj}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="camp-budget" className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-neutral-300">
                      <span>Total Budget</span>
                      <span className="font-mono-num text-sm text-slate-900 dark:text-white">
                        {formatCurrency(campBudget)}
                      </span>
                    </label>
                    <input
                      id="camp-budget"
                      type="range"
                      min={20}
                      max={1000}
                      step={10}
                      value={campBudget}
                      onChange={(e) => setCampBudget(Number(e.target.value))}
                      className="w-full accent-violet-600"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="camp-days" className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-neutral-300">
                      <span>Duration</span>
                      <span className="font-mono-num text-sm text-slate-900 dark:text-white">
                        {campDays} days
                      </span>
                    </label>
                    <input
                      id="camp-days"
                      type="range"
                      min={1}
                      max={30}
                      value={campDays}
                      onChange={(e) => setCampDays(Number(e.target.value))}
                      className="w-full accent-violet-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="camp-sound" className="block text-xs font-semibold text-slate-600 dark:text-neutral-300">
                      Paired Viral Sound
                    </label>
                    <select
                      id="camp-sound"
                      value={campSoundId}
                      onChange={(e) => setCampSoundId(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl bg-slate-100 dark:bg-[#0c0d10] border border-black/[0.08] dark:border-white/[0.1] text-sm focus:outline-none"
                    >
                      {VIRAL_TRACKS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title} — {t.artist.split(',')[0]} ({t.bpm} BPM)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-xs font-semibold text-slate-600 dark:text-neutral-300">
                      Ad Creative
                    </span>
                    <div className="grid grid-cols-5 gap-2">
                      {CAMPAIGN_VISUALS.map((v) => (
                        <button
                          key={v.label}
                          type="button"
                          onClick={() => setCampVisual(v.url)}
                          aria-label={`Select ${v.label} creative`}
                          className={`aspect-square rounded-lg overflow-hidden border-2 cursor-pointer ${
                            campVisual === v.url ? 'border-violet-600' : 'border-transparent opacity-70 hover:opacity-100'
                          }`}
                        >
                          <MediaImage src={v.url} alt={v.label} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Live Forecast Row */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-black/[0.07] dark:border-white/[0.08]">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-neutral-400">Est. Reach</p>
                    <p className="font-mono-num text-xl font-bold">{formatCompactCount(estimate.estimatedReach)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-neutral-400">Est. Clicks</p>
                    <p className="font-mono-num text-xl font-bold">{formatCompactCount(estimate.estimatedClicks)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-neutral-400">Est. CPC</p>
                    <p className="font-mono-num text-xl font-bold">{formatCurrency(estimate.costPerClick)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-neutral-400">Daily Spend</p>
                    <p className="font-mono-num text-xl font-bold">{formatCurrency(estimate.dailyBudget)}</p>
                  </div>
                </div>

                {campError && <p className="text-xs text-rose-500 font-medium">{campError}</p>}

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setCampOpen(false)}
                    className="h-10 px-4 rounded-xl border border-black/[0.1] dark:border-white/[0.12] text-sm font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-10 px-6 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold cursor-pointer"
                  >
                    Launch Campaign
                  </button>
                </div>
              </form>
            )}

            {/* Your Campaigns */}
            <section className="space-y-3">
              <h3 className="font-display text-lg font-bold flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-violet-500" />
                <span>Your Campaigns ({campaigns.length})</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {campaigns.map((camp) => (
                  <article
                    key={camp.id}
                    className="rounded-2xl bg-white dark:bg-[#14171c] border border-black/[0.08] dark:border-white/[0.08] p-4 flex gap-4 items-center"
                  >
                    <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-neutral-900">
                      <MediaImage src={camp.imageUrl} alt={camp.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-display text-sm font-bold truncate">{camp.name}</h4>
                        <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                          {camp.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-neutral-400 truncate">
                        {camp.objective} · {camp.soundLabel}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-neutral-300 font-mono-num">
                        {formatCurrency(camp.budgetUsd)} · {camp.durationDays}d · {formatCompactCount(camp.estimatedReach)} reach
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* Featured Sponsored Ads */}
            <section className="space-y-3">
              <h3 className="font-display text-lg font-bold">Featured Sponsored Ads</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {SEED_SPONSORED_ADS.map((ad) => {
                  const linkedProduct = products.find((p) => p.id === ad.linkedProductId) ?? products[0];
                  const linkedTrack = ad.soundTrackId ? VIRAL_TRACKS.find((t) => t.id === ad.soundTrackId) : undefined;
                  return (
                    <article
                      key={ad.id}
                      className="rounded-2xl bg-white dark:bg-[#14171c] border border-black/[0.08] dark:border-white/[0.08] overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        <div className="aspect-[16/10] bg-neutral-900 overflow-hidden">
                          <MediaImage
                            src={ad.imageUrl}
                            alt={ad.headline}
                            objectPosition={ad.objectPosition}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-5 space-y-2">
                          <p className="text-xs text-slate-500 dark:text-neutral-400">
                            Sponsored · {ad.brand} · {ad.format}
                          </p>
                          <h4 className="font-display text-lg font-bold leading-snug">{ad.headline}</h4>
                          <p className="text-sm text-slate-600 dark:text-neutral-300 leading-relaxed">
                            {ad.description}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-neutral-400 font-mono-num pt-1">
                            {formatCompactCount(ad.impressions)} impressions · {ad.ctrPercent}% CTR · {ad.budgetLabel}
                          </p>
                        </div>
                      </div>

                      <div className="px-5 pb-5 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenProduct(linkedProduct)}
                          className="h-10 px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-[#0c0d10] text-xs font-semibold cursor-pointer"
                        >
                          {ad.ctaLabel}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(ad.promoCode)}
                          className="h-10 px-3.5 rounded-xl border border-black/[0.1] dark:border-white/[0.12] text-xs font-mono-num font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>{ad.promoCode}</span>
                        </button>
                        {linkedTrack && (
                          <button
                            type="button"
                            onClick={() => handleTogglePlayTrack(linkedTrack)}
                            className="h-10 px-3 rounded-xl border border-black/[0.1] dark:border-white/[0.12] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                          >
                            {playingTrackId === linkedTrack.id ? (
                              <Pause className="w-3.5 h-3.5" />
                            ) : (
                              <Play className="w-3.5 h-3.5" />
                            )}
                            <span>{linkedTrack.title}</span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* === TAB 3: PICTURES / LOOKBOOK GALLERY === */}
        {subTab === 'gallery' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-white/[0.06] overflow-x-auto no-scrollbar">
                {GALLERY_CATS.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setGalleryCat(cat)}
                    className={`h-9 px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      galleryCat === cat
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-[#0c0d10]'
                        : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={galleryQuery}
                  onChange={(e) => setGalleryQuery(e.target.value)}
                  placeholder="Search pictures..."
                  aria-label="Search pictures"
                  className="w-full h-10 pl-10 pr-4 rounded-xl bg-white dark:bg-[#14171c] border border-black/[0.08] dark:border-white/[0.08] text-sm focus:outline-none focus:border-violet-500"
                />
              </div>
            </div>

            {filteredPhotos.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500 dark:text-neutral-400">
                No pictures match your filter.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredPhotos.map((photo) => {
                  const liked = likedPhotoIds.includes(photo.id);
                  const saved = savedPhotoIds.includes(photo.id);
                  return (
                    <article
                      key={photo.id}
                      className="rounded-2xl bg-white dark:bg-[#14171c] border border-black/[0.08] dark:border-white/[0.08] overflow-hidden flex flex-col justify-between"
                    >
                      <button
                        type="button"
                        onClick={() => setLightboxPhoto(photo)}
                        className="block w-full text-left cursor-pointer group"
                      >
                        <div className="aspect-[4/3] bg-neutral-900 overflow-hidden">
                          <MediaImage
                            src={photo.imageUrl}
                            alt={photo.title}
                            objectPosition={photo.objectPosition}
                            showHdBadge
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                        <div className="p-4 space-y-1">
                          <p className="text-xs text-slate-500 dark:text-neutral-400">
                            {photo.category} · {photo.location}
                          </p>
                          <h3 className="font-display text-base font-bold truncate">{photo.title}</h3>
                          <p className="text-xs text-slate-600 dark:text-neutral-300 line-clamp-2">
                            {photo.caption}
                          </p>
                        </div>
                      </button>

                      <div className="px-4 pb-4 flex items-center justify-between gap-2">
                        <span className="text-xs text-slate-500 dark:text-neutral-400 truncate">
                          {photo.handle}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onToggleLikePhoto(photo.id)}
                            aria-label={liked ? `Unlike ${photo.title}` : `Like ${photo.title}`}
                            className={`h-8 px-2.5 rounded-lg border text-xs font-mono-num inline-flex items-center gap-1 cursor-pointer ${
                              liked
                                ? 'bg-rose-600 border-rose-600 text-white'
                                : 'border-black/[0.1] dark:border-white/[0.12]'
                            }`}
                          >
                            <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-white' : ''}`} />
                            <span>{formatCompactCount(photo.likes + (liked ? 1 : 0))}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleSavePhoto(photo.id)}
                            aria-label={saved ? `Unsave ${photo.title}` : `Save ${photo.title}`}
                            className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                              saved
                                ? 'bg-violet-600 border-violet-600 text-white'
                                : 'border-black/[0.1] dark:border-white/[0.12]'
                            }`}
                          >
                            <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-white' : ''}`} />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* === TAB 4: PLATFORM UPDATES === */}
        {subTab === 'updates' && (
          <div className="space-y-5">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-white/[0.06] overflow-x-auto no-scrollbar w-fit max-w-full">
              {['All', 'Audio', 'Marketing', 'Safety', 'Feature', 'Commerce'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setUpdateFilter(cat)}
                  className={`h-9 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    updateFilter === cat
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-[#0c0d10]'
                      : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="space-y-4">
              {visibleUpdates.map((upd) => {
                const upvoted = upvotedUpdateIds.includes(upd.id);
                return (
                  <article
                    key={upd.id}
                    className="rounded-2xl bg-white dark:bg-[#14171c] border border-black/[0.08] dark:border-white/[0.08] p-5 sm:p-6 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-xs text-slate-500 dark:text-neutral-400 font-mono-num">
                          {upd.version} · {upd.category} · {upd.date}
                        </p>
                        <h3 className="font-display text-xl font-bold">{upd.title}</h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleUpvoteUpdate(upd.id)}
                        aria-label={`Mark ${upd.title} helpful`}
                        className={`h-9 px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                          upvoted
                            ? 'bg-violet-600 border-violet-600 text-white'
                            : 'border-black/[0.1] dark:border-white/[0.12] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span className="font-mono-num">{upd.helpfulCount + (upvoted ? 1 : 0)}</span>
                      </button>
                    </div>

                    <p className="text-sm text-slate-600 dark:text-neutral-300 leading-relaxed max-w-3xl">
                      {upd.summary}
                    </p>

                    <ul className="space-y-1.5 pt-1 text-sm text-slate-700 dark:text-neutral-200">
                      {upd.highlights.map((line) => (
                        <li key={line} className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* === TAB 5: COMMUNITY GUIDELINES === */}
        {subTab === 'guidelines' && (
          <div className="space-y-6">
            <section className="rounded-3xl bg-white dark:bg-[#14171c] border border-black/[0.08] dark:border-white/[0.08] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-2 max-w-2xl">
                <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  Safety Center · Updated December 2026
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance]">
                  Nexa Community Guidelines
                </h2>
                <p className="text-sm text-slate-600 dark:text-neutral-300 leading-relaxed">
                  Clear standards that protect buyers, artists, and creators across videos, music, sponsored ads, pictures, DMs, and LEE rewards.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={onAcceptGuidelines}
                  className={`h-11 px-5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                    guidelinesAcceptedAt
                      ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                      : 'bg-slate-900 dark:bg-white text-white dark:text-[#0c0d10]'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  <span>{guidelinesAcceptedAt ? 'Acknowledged' : 'Acknowledge Guidelines'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReportOpen(true)}
                  className="h-11 px-4 rounded-xl border border-black/[0.12] dark:border-white/[0.14] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Flag className="w-4 h-4 text-rose-500" />
                  <span>Report Content</span>
                </button>
              </div>
            </section>

            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={guideQuery}
                onChange={(e) => setGuideQuery(e.target.value)}
                placeholder="Search rules (e.g. music, ads, counterfeit, rewards)..."
                aria-label="Search community guidelines"
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-white dark:bg-[#14171c] border border-black/[0.08] dark:border-white/[0.08] text-sm focus:outline-none focus:border-violet-500"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredGuidelines.map((sec) => (
                <article
                  key={sec.id}
                  className="rounded-2xl bg-white dark:bg-[#14171c] border border-black/[0.08] dark:border-white/[0.08] p-5 space-y-4"
                >
                  <div className="space-y-1">
                    <h3 className="font-display text-lg font-bold">
                      {sec.order}. {sec.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-neutral-300 leading-relaxed">
                      {sec.summary}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-black/[0.06] dark:border-white/[0.06] text-xs">
                    <div className="space-y-1.5">
                      <p className="font-semibold text-emerald-700 dark:text-emerald-400">Allowed & Encouraged</p>
                      <ul className="space-y-1 text-slate-600 dark:text-neutral-300">
                        {sec.doItems.map((item) => (
                          <li key={item} className="leading-relaxed">• {item}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-1.5">
                      <p className="font-semibold text-rose-600 dark:text-rose-400">Not Permitted</p>
                      <ul className="space-y-1 text-slate-600 dark:text-neutral-300">
                        {sec.dontItems.map((item) => (
                          <li key={item} className="leading-relaxed">• {item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-neutral-400 pt-2 border-t border-black/[0.06] dark:border-white/[0.06]">
                    Enforcement: {sec.enforcement}
                  </p>
                </article>
              ))}
            </div>

            {contentReports.length > 0 && (
              <section className="rounded-2xl bg-white dark:bg-[#14171c] border border-black/[0.08] dark:border-white/[0.08] p-5 space-y-2">
                <h3 className="font-display text-sm font-bold">
                  Your Submitted Reports ({contentReports.length})
                </h3>
                <div className="divide-y divide-black/[0.06] dark:divide-white/[0.06]">
                  {contentReports.map((rep) => (
                    <div key={rep.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{rep.target}</p>
                        <p className="text-slate-500 dark:text-neutral-400 truncate">
                          {rep.reason} · {rep.submittedAt}
                        </p>
                      </div>
                      <span className="text-amber-600 dark:text-amber-400 font-semibold shrink-0">
                        {rep.status}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>

      {/* Picture Lightbox Modal */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxPhoto.title}
        >
          <div className="relative w-full max-w-4xl rounded-3xl overflow-hidden bg-white dark:bg-[#14171c] border border-white/10 grid grid-cols-1 md:grid-cols-12 shadow-2xl max-h-[88vh]">
            <div className="md:col-span-7 bg-black flex items-center justify-center max-h-[55vh] md:max-h-[88vh]">
              <MediaImage
                src={lightboxPhoto.imageUrl}
                alt={lightboxPhoto.title}
                objectPosition={lightboxPhoto.objectPosition}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="md:col-span-5 p-6 flex flex-col justify-between gap-4 overflow-y-auto">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-neutral-400">
                      {lightboxPhoto.category} · {lightboxPhoto.location}
                    </p>
                    <h3 className="font-display text-xl font-bold mt-0.5">{lightboxPhoto.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLightboxPhoto(null)}
                    aria-label="Close picture viewer"
                    className="w-9 h-9 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs font-medium text-slate-600 dark:text-neutral-300">
                  {lightboxPhoto.photographer} · {lightboxPhoto.handle}
                </p>
                <p className="text-sm text-slate-600 dark:text-neutral-300 leading-relaxed">
                  {lightboxPhoto.caption}
                </p>
                <p className="text-xs text-slate-400 dark:text-neutral-500">
                  {lightboxPhoto.tags.join(' · ')}
                </p>
              </div>

              <div className="space-y-2">
                {lightboxPhoto.soundTrackId && (
                  <button
                    type="button"
                    onClick={() => {
                      const track = VIRAL_TRACKS.find((t) => t.id === lightboxPhoto.soundTrackId);
                      if (track) handleTogglePlayTrack(track);
                    }}
                    className="w-full h-10 rounded-xl border border-black/[0.1] dark:border-white/[0.14] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Music className="w-4 h-4 text-violet-500" />
                    <span>
                      {playingTrackId === lightboxPhoto.soundTrackId
                        ? 'Pause Paired Track'
                        : `Play ${VIRAL_TRACKS.find((t) => t.id === lightboxPhoto.soundTrackId)?.title ?? 'Sound'}`}
                    </span>
                  </button>
                )}
                {lightboxPhoto.linkedProductId && (
                  <button
                    type="button"
                    onClick={() => {
                      const prod = products.find((p) => p.id === lightboxPhoto.linkedProductId);
                      if (prod) {
                        setLightboxPhoto(null);
                        onOpenProduct(prod);
                      }
                    }}
                    className="w-full h-10 rounded-xl border border-black/[0.1] dark:border-white/[0.14] text-xs font-semibold cursor-pointer"
                  >
                    Shop Featured Item
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onCreateFromPhoto(lightboxPhoto);
                    setLightboxPhoto(null);
                  }}
                  className="w-full h-11 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold cursor-pointer"
                >
                  Create Reel with This Photo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Report Content Modal */}
      {reportOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Report Content"
        >
          <form
            onSubmit={handleReportSubmit}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#14171c] border border-black/[0.08] dark:border-white/[0.1] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Report Content</h3>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                aria-label="Close report form"
                className="w-8 h-8 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="report-target" className="block text-xs font-semibold text-slate-600 dark:text-neutral-300">
                Handle, Video, or Ad Name
              </label>
              <input
                id="report-target"
                type="text"
                value={reportTarget}
                onChange={(e) => setReportTarget(e.target.value)}
                placeholder="@handle or post title"
                className="w-full h-11 px-3.5 rounded-xl bg-slate-100 dark:bg-[#0c0d10] border border-black/[0.08] dark:border-white/[0.1] text-sm focus:outline-none focus:border-violet-500"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="report-reason" className="block text-xs font-semibold text-slate-600 dark:text-neutral-300">
                Reason
              </label>
              <select
                id="report-reason"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-slate-100 dark:bg-[#0c0d10] border border-black/[0.08] dark:border-white/[0.1] text-sm focus:outline-none"
              >
                <option>Misleading ad or counterfeit item</option>
                <option>Music copyright or missing artist credit</option>
                <option>Harassment, spam, or impersonation</option>
                <option>Reward or referral fraud</option>
                <option>Privacy or security concern</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="report-details" className="block text-xs font-semibold text-slate-600 dark:text-neutral-300">
                Details
              </label>
              <textarea
                id="report-details"
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Describe what violated Nexa Community Guidelines..."
                className="w-full p-3 rounded-xl bg-slate-100 dark:bg-[#0c0d10] border border-black/[0.08] dark:border-white/[0.1] text-sm focus:outline-none focus:border-violet-500 resize-none"
              />
            </div>

            {reportError && <p className="text-xs text-rose-500 font-medium">{reportError}</p>}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="h-10 px-4 rounded-xl border border-black/[0.1] dark:border-white/[0.12] text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold cursor-pointer"
              >
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
