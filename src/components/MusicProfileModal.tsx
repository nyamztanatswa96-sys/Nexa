import { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Bookmark,
  Check,
  Disc3,
  ExternalLink,
  Flag,
  Globe,
  Headphones,
  Maximize2,
  Music,
  Pause,
  Play,
  Radio,
  Search,
  Share2,
  ShieldCheck,
  Volume2,
  X,
} from 'lucide-react';
import type { Reel, StreamingPlatform, ViralTrack } from '../types/nexa';
import { VIRAL_TRACKS } from '../data/contentHub';
import { audioPreview } from '../utils/audioPreview';
import { formatCompactCount } from '../utils/nexaLogic';
import {
  buildExternalSearchEngines,
  buildTrackTimelineCues,
  getMusicProfileForTrack,
  getSimilarTracks,
} from '../utils/musicProfileLogic';
import { buildStreamingLinks, formatTrackDuration } from '../utils/streamingLogic';
import { MediaImage } from './MediaImage';

type ProfileTab = 'overview' | 'credits' | 'reels' | 'search';

interface MusicProfileModalProps {
  track: ViralTrack | null;
  reels: Reel[];
  savedTrackIds: string[];
  preferredPlatform: StreamingPlatform;
  safeSearch: boolean;
  onClose: () => void;
  onStreamFull: (track: ViralTrack) => void;
  onSelectTrack: (track: ViralTrack) => void;
  onUseSound: (track: ViralTrack) => void;
  onToggleSaveTrack: (trackId: string) => void;
  onOpenReel: (reelId: string) => void;
  onReportTrack: (track: ViralTrack) => void;
  onNotify: (msg: string) => void;
}

const DNA_LABELS: Array<{ key: 'energy' | 'danceability' | 'groove' | 'vocals' | 'acousticness'; label: string; color: string }> = [
  { key: 'energy', label: 'Energy', color: '#ef4444' },
  { key: 'danceability', label: 'Danceability', color: '#8b5cf6' },
  { key: 'groove', label: 'Bass & Groove', color: '#f59e0b' },
  { key: 'vocals', label: 'Vocal Presence', color: '#06b6d4' },
  { key: 'acousticness', label: 'Acoustic Texture', color: '#10b981' },
];

export function MusicProfileModal({
  track,
  reels,
  savedTrackIds,
  preferredPlatform,
  safeSearch,
  onClose,
  onStreamFull,
  onSelectTrack,
  onUseSound,
  onToggleSaveTrack,
  onOpenReel,
  onReportTrack,
  onNotify,
}: MusicProfileModalProps) {
  const [tab, setTab] = useState<ProfileTab>('overview');
  const [isPlayingSnippet, setIsPlayingSnippet] = useState(false);
  const [snippetProgress, setSnippetProgress] = useState(0);
  const [snippetCurrent, setSnippetCurrent] = useState(0);
  const [snippetDuration, setSnippetDuration] = useState(30);
  const [volume, setVolume] = useState(0.85);
  const [coverZoomed, setCoverZoomed] = useState(false);
  const [selectedCueIdx, setSelectedCueIdx] = useState<number>(2);
  const [copiedIsrc, setCopiedIsrc] = useState(false);
  const [customSearchQuery, setCustomSearchQuery] = useState('');

  useEffect(() => {
    setTab('overview');
    setCoverZoomed(false);
    setSelectedCueIdx(2);
    setIsPlayingSnippet(false);
    setSnippetProgress(0);
    setSnippetCurrent(0);
    setCopiedIsrc(false);
    setCustomSearchQuery(track ? `${track.artist.split(',')[0]} ${track.title}` : '');
    audioPreview.stop();
  }, [track?.id]);

  useEffect(() => {
    return () => {
      audioPreview.stop();
    };
  }, []);

  const profile = useMemo(() => (track ? getMusicProfileForTrack(track) : null), [track]);
  const cues = useMemo(
    () => (track ? buildTrackTimelineCues(track.durationSec, track.genre) : []),
    [track]
  );
  const similarTracks = useMemo(
    () => (track ? getSimilarTracks(track, VIRAL_TRACKS, 4) : []),
    [track]
  );
  const streamingOptions = useMemo(() => (track ? buildStreamingLinks(track) : []), [track]);
  const searchEngines = useMemo(
    () => buildExternalSearchEngines(customSearchQuery || (track ? `${track.artist} ${track.title}` : ''), safeSearch),
    [customSearchQuery, track, safeSearch]
  );

  const matchingReels = useMemo(() => {
    if (!track) return [];
    const titleLower = track.title.toLowerCase();
    return reels.filter(
      (r) =>
        r.musicTrackId === track.id ||
        r.soundTrack.toLowerCase().includes(titleLower)
    );
  }, [track, reels]);

  if (!track || !profile) return null;

  const isSaved = savedTrackIds.includes(track.id);
  const preferredUrl =
    streamingOptions.find((o) => o.id === preferredPlatform)?.url ?? streamingOptions[0]?.url;

  const handleToggleSnippet = () => {
    if (isPlayingSnippet) {
      audioPreview.stop();
      setIsPlayingSnippet(false);
      return;
    }
    setIsPlayingSnippet(true);
    audioPreview.play(track, {
      onProgress: (cur, dur) => {
        setSnippetCurrent(cur);
        if (dur > 0) {
          setSnippetDuration(dur);
          setSnippetProgress(Math.min(1, cur / dur));
        }
      },
      onEnded: () => {
        setIsPlayingSnippet(false);
        setSnippetProgress(0);
        setSnippetCurrent(0);
      },
      onError: (msg) => {
        setIsPlayingSnippet(false);
        onNotify(msg);
      },
    });
    audioPreview.setVolume(volume);
  };

  const handleShare = () => {
    const shareText = `${track.title} — ${track.artist} (${formatTrackDuration(track.durationSec)} Full) · Listen on Nexa`;
    navigator.clipboard?.writeText(shareText).catch(() => {});
    onNotify('Track details copied to clipboard');
  };

  const handleCopyIsrc = () => {
    navigator.clipboard?.writeText(profile.isrc).catch(() => {});
    setCopiedIsrc(true);
    onNotify(`ISRC ${profile.isrc} copied`);
    window.setTimeout(() => setCopiedIsrc(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`Music profile for ${track.title}`}
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] rounded-3xl overflow-hidden bg-[#0e1017] text-white border border-white/10 shadow-2xl flex flex-col animate-slide-up">
        {/* Top Hero with Blurred Album Backdrop */}
        <div className="relative shrink-0 overflow-hidden">
          <img
            src={track.coverUrl}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover scale-125 blur-3xl opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0e1017] via-[#0e1017]/65 to-black/45" />

          <div className="relative z-10 p-5 sm:p-7 space-y-5">
            {/* Close bar */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-white/80">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{profile.safeContentScore}</span>
                <span aria-hidden="true">·</span>
                <span>{profile.contentRating}</span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span className="hidden sm:inline font-mono-num">{profile.audioQuality}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  audioPreview.stop();
                  onClose();
                }}
                aria-label="Close music profile"
                className="w-9 h-9 rounded-full bg-black/45 hover:bg-black/70 border border-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Cover + Title + Key Metadata */}
            <div className="flex flex-col sm:flex-row sm:items-end gap-5">
              <button
                type="button"
                onClick={() => setCoverZoomed(true)}
                aria-label="Inspect high-resolution artwork"
                className="relative w-32 h-32 sm:w-40 sm:h-40 rounded-2xl overflow-hidden shrink-0 border border-white/15 shadow-2xl bg-black cursor-pointer group"
              >
                <MediaImage
                  src={track.coverUrl}
                  alt={`${track.title} album artwork`}
                  priority
                  showHdBadge
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <span className="absolute bottom-2 right-2 w-7 h-7 rounded-lg bg-black/60 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Maximize2 className="w-3.5 h-3.5 text-white" />
                </span>
              </button>

              <div className="flex-1 min-w-0 space-y-2">
                <p className="text-xs font-medium text-violet-300 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span>{track.genre}</span>
                  <span aria-hidden="true">·</span>
                  <span>{track.region}</span>
                  <span aria-hidden="true">·</span>
                  <span>{profile.releaseYear}</span>
                </p>
                <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight leading-tight [text-wrap:balance]">
                  {track.title}
                </h2>
                <p className="text-sm sm:text-base text-white/90 font-medium inline-flex items-center gap-1.5">
                  <span>{track.artist}</span>
                  {profile.verifiedArtist && <BadgeCheck className="w-4 h-4 text-sky-400 shrink-0" />}
                </p>
                <p className="text-xs text-white/65 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono-num">
                  <span className="text-emerald-400 font-semibold">
                    {formatTrackDuration(track.durationSec)} Full
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{track.bpm} BPM</span>
                  <span aria-hidden="true">·</span>
                  <span>Key: {profile.musicalKey}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatCompactCount(profile.monthlyListeners)} monthly listeners</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatCompactCount(track.usesCount)} videos</span>
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  audioPreview.stop();
                  setIsPlayingSnippet(false);
                  onStreamFull(track);
                }}
                className="h-10 px-5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Radio className="w-4 h-4" />
                <span>Play Full Song</span>
              </button>

              <button
                type="button"
                onClick={handleToggleSnippet}
                className={`h-10 px-4 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  isPlayingSnippet
                    ? 'bg-violet-600 border-violet-500 text-white'
                    : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
                }`}
              >
                {isPlayingSnippet ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-white" />}
                <span>{isPlayingSnippet ? 'Pause Snippet' : '30s Snippet'}</span>
              </button>

              <button
                type="button"
                onClick={() => onUseSound(track)}
                className="h-10 px-4 rounded-xl bg-white text-[#0e1017] hover:bg-neutral-200 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Disc3 className="w-4 h-4" />
                <span>Use in Camera</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleSaveTrack(track.id)}
                aria-label={isSaved ? 'Remove from saved sounds' : 'Save sound'}
                className={`h-10 px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  isSaved
                    ? 'bg-violet-600/30 border-violet-400 text-violet-200'
                    : 'bg-white/5 hover:bg-white/15 border-white/15 text-white'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                <span className="hidden sm:inline">{isSaved ? 'Saved' : 'Save'}</span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                aria-label="Share track"
                className="h-10 w-10 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 flex items-center justify-center cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
              </button>

              {preferredUrl && (
                <a
                  href={preferredUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-3.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-xs font-semibold inline-flex items-center gap-1.5 text-white/90 whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Open Stream</span>
                </a>
              )}
            </div>

            {/* Live Snippet Progress Bar (only active/shown when playing or seeked) */}
            {isPlayingSnippet && (
              <div className="rounded-xl bg-black/45 border border-white/10 px-4 py-2.5 flex items-center gap-3">
                <span className="text-[11px] font-mono-num text-white/75 w-9">
                  {formatTrackDuration(snippetCurrent)}
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={snippetProgress}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setSnippetProgress(v);
                    audioPreview.seek(v);
                  }}
                  aria-label="Snippet playback position"
                  className="flex-1 accent-violet-500 cursor-pointer"
                />
                <span className="text-[11px] font-mono-num text-white/55 w-9 text-right">
                  {formatTrackDuration(snippetDuration)}
                </span>
                <Volume2 className="w-3.5 h-3.5 text-white/60 shrink-0 hidden sm:block" />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setVolume(v);
                    audioPreview.setVolume(v);
                  }}
                  aria-label="Snippet volume"
                  className="w-20 accent-violet-500 hidden sm:block cursor-pointer"
                />
              </div>
            )}
          </div>

          {/* Sub-Tabs */}
          <div
            role="tablist"
            aria-label="Music profile sections"
            className="relative z-10 flex items-center gap-1 px-5 sm:px-7 border-b border-white/10 overflow-x-auto no-scrollbar"
          >
            {(
              [
                { id: 'overview', label: 'Overview', icon: Headphones },
                { id: 'credits', label: 'Credits & Rights', icon: ShieldCheck },
                { id: 'reels', label: `Reels (${matchingReels.length})`, icon: Music },
                { id: 'search', label: 'Search Engines', icon: Globe },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(id)}
                  className={`relative h-11 px-3.5 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active ? 'text-white' : 'text-white/55 hover:text-white/85'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                  {active && (
                    <span className="absolute bottom-0 inset-x-2 h-[2px] rounded-full bg-violet-500" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Profile Body */}
        <div className="flex-1 overflow-y-auto nexa-scroll p-5 sm:p-7 space-y-6">
          {tab === 'overview' && (
            <>
              {/* Story & Artist Bio */}
              <section className="grid grid-cols-1 md:grid-cols-12 gap-5">
                <div className="md:col-span-7 space-y-2.5">
                  <h3 className="font-display text-base font-bold">Track Story & Sound</h3>
                  <p className="text-sm text-white/80 leading-relaxed">{profile.story}</p>
                  <p className="text-xs text-white/60 leading-relaxed">{profile.artistBio}</p>
                  <p className="text-xs text-white/50 pt-1">
                    {track.albumOrSource} · Mood: {track.mood} · {profile.loudnessLufs}
                  </p>
                </div>

                {/* Audio DNA Characteristics */}
                <div className="md:col-span-5 space-y-3">
                  <h3 className="font-display text-base font-bold">Audio DNA</h3>
                  <div className="space-y-2.5">
                    {DNA_LABELS.map(({ key, label, color }) => {
                      const val = profile.audioDna[key];
                      return (
                        <div key={key} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-white/75">{label}</span>
                            <span className="font-mono-num text-white/60">{val}%</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{ width: `${val}%`, backgroundColor: color }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* Interactive Song Structure Timeline */}
              <section className="space-y-3 pt-4 border-t border-white/10">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold">Song Structure & Best Reel Cuts</h3>
                  <span className="font-mono-num text-xs text-white/55">
                    {formatTrackDuration(track.durationSec)} total
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {cues.map((cue, i) => {
                    const active = selectedCueIdx === i;
                    return (
                      <button
                        key={cue.label}
                        type="button"
                        onClick={() => setSelectedCueIdx(i)}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-violet-600/20 border-violet-500 text-white'
                            : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07] text-white/80'
                        }`}
                      >
                        <p className="text-xs font-semibold truncate">{cue.label}</p>
                        <p className="font-mono-num text-[11px] text-white/55 mt-0.5">
                          {formatTrackDuration(cue.startSec)} – {formatTrackDuration(cue.endSec)}
                        </p>
                      </button>
                    );
                  })}
                </div>
                {cues[selectedCueIdx] && (
                  <p className="text-xs text-violet-200/90">
                    {cues[selectedCueIdx].label} ({formatTrackDuration(cues[selectedCueIdx].startSec)}):{' '}
                    {cues[selectedCueIdx].note}
                  </p>
                )}
              </section>

              {/* All 8 Streaming Platforms */}
              <section className="space-y-3 pt-4 border-t border-white/10">
                <h3 className="font-display text-base font-bold">Stream Full Track Everywhere</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {streamingOptions.map((opt) => (
                    <a
                      key={opt.id}
                      href={opt.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 transition-colors"
                    >
                      <span
                        className="w-8 h-8 rounded-lg text-white text-[11px] font-bold flex items-center justify-center shrink-0"
                        style={{ backgroundColor: opt.accentHex }}
                      >
                        {opt.badge}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold truncate">{opt.shortLabel}</p>
                        <p className="text-[10px] text-white/50 truncate">Open full</p>
                      </div>
                      <ExternalLink className="w-3 h-3 text-white/40 shrink-0" />
                    </a>
                  ))}
                </div>
              </section>

              {/* Similar Tracks */}
              <section className="space-y-3 pt-4 border-t border-white/10">
                <h3 className="font-display text-base font-bold">Similar Sounds</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {similarTracks.map((sim) => (
                    <button
                      key={sim.id}
                      type="button"
                      onClick={() => onSelectTrack(sim)}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-left cursor-pointer transition-colors"
                    >
                      <img
                        src={sim.coverUrl}
                        alt={sim.title}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold truncate">{sim.title}</p>
                        <p className="text-[11px] text-white/60 truncate">{sim.artist}</p>
                        <p className="text-[10px] text-white/45 font-mono-num">
                          {sim.genre} · {sim.bpm} BPM · {formatTrackDuration(sim.durationSec)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            </>
          )}

          {tab === 'credits' && (
            <div className="space-y-6">
              <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {profile.credits.map((c) => (
                  <div key={c.role} className="pb-3 border-b border-white/10">
                    <p className="text-xs text-white/50">{c.role}</p>
                    <p className="text-sm font-semibold mt-0.5">{c.name}</p>
                  </div>
                ))}
              </section>

              <section className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-white/10 text-xs">
                <div>
                  <p className="text-white/50">Release Year</p>
                  <p className="font-mono-num text-sm font-semibold mt-0.5">{profile.releaseYear}</p>
                </div>
                <div>
                  <p className="text-white/50">Musical Key</p>
                  <p className="font-mono-num text-sm font-semibold mt-0.5">{profile.musicalKey} · {profile.timeSignature}</p>
                </div>
                <div>
                  <p className="text-white/50">Loudness</p>
                  <p className="font-mono-num text-sm font-semibold mt-0.5">{profile.loudnessLufs}</p>
                </div>
                <div>
                  <p className="text-white/50">ISRC Reference</p>
                  <button
                    type="button"
                    onClick={handleCopyIsrc}
                    className="font-mono-num text-sm font-semibold mt-0.5 text-violet-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>{profile.isrc}</span>
                    {copiedIsrc && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                  </button>
                </div>
              </section>

              <section className="rounded-2xl bg-emerald-500/10 border border-emerald-500/25 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-emerald-300 inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>{profile.licensingStatus}</span>
                  </p>
                  <p className="text-xs text-white/75 leading-relaxed max-w-xl">
                    Verified metadata and safe content clearance for Watch reels and Lookbook clips. Always keep original artist attribution active when sharing.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onReportTrack(track)}
                  className="h-9 px-3.5 rounded-xl border border-white/20 hover:bg-white/10 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5 text-rose-400" />
                  <span>Report Rights Issue</span>
                </button>
              </section>
            </div>
          )}

          {tab === 'reels' && (
            <section className="space-y-3">
              {matchingReels.length === 0 ? (
                <div className="py-12 text-center space-y-3">
                  <p className="font-display font-bold">No reels using this track yet</p>
                  <p className="text-xs text-white/60">Be the first creator to film with {track.title}.</p>
                  <button
                    type="button"
                    onClick={() => onUseSound(track)}
                    className="h-10 px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Create First Reel
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {matchingReels.map((reel) => (
                    <button
                      key={reel.id}
                      type="button"
                      onClick={() => {
                        onOpenReel(reel.id);
                        onClose();
                      }}
                      className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-black text-left cursor-pointer group"
                    >
                      <MediaImage
                        src={reel.imageUrl}
                        alt={reel.caption}
                        objectPosition={reel.objectPosition}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                      <div className="absolute bottom-2.5 left-2.5 right-2.5 text-white space-y-0.5">
                        <p className="text-xs font-bold truncate">{reel.creatorHandle}</p>
                        <p className="text-[11px] text-white/75 font-mono-num inline-flex items-center gap-1">
                          <Play className="w-3 h-3 fill-white" />
                          {formatCompactCount(reel.views)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {tab === 'search' && (
            <section className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="mp-search-engine" className="block text-xs font-semibold text-white/75">
                  Search this song across external engines & lyric databases
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="mp-search-engine"
                    type="search"
                    value={customSearchQuery}
                    onChange={(e) => setCustomSearchQuery(e.target.value)}
                    placeholder="Refine search query..."
                    className="w-full h-11 pl-10 pr-4 rounded-xl bg-white/[0.06] border border-white/15 text-sm text-white focus:outline-none focus:border-violet-500"
                  />
                </div>
                <p className="text-[11px] text-white/50">
                  {safeSearch ? 'SafeSearch protection active on web search engines.' : 'Standard web search links active.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {searchEngines.map((eng) => (
                  <a
                    key={eng.id}
                    href={eng.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 transition-colors"
                  >
                    <span
                      className="w-9 h-9 rounded-lg text-white text-xs font-bold flex items-center justify-center shrink-0"
                      style={{ backgroundColor: eng.accentHex }}
                    >
                      {eng.badge}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold truncate">{eng.label}</p>
                      <p className="text-[11px] text-white/55 truncate">{eng.description}</p>
                    </div>
                    <ExternalLink className="w-4 h-4 text-white/40 shrink-0" />
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* HD Cover Zoom Lightbox */}
      {coverZoomed && (
        <div
          className="fixed inset-0 z-[60] bg-black/95 flex items-center justify-center p-6"
          onClick={() => setCoverZoomed(false)}
          role="dialog"
          aria-modal="true"
          aria-label="High-resolution cover preview"
        >
          <button
            type="button"
            onClick={() => setCoverZoomed(false)}
            aria-label="Close artwork preview"
            className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={track.coverUrl}
            alt={track.title}
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[82vh] rounded-2xl shadow-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
