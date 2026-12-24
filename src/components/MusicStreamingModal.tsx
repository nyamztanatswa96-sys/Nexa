import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Disc3,
  ExternalLink,
  Headphones,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Radio,
  Volume2,
  X,
} from 'lucide-react';
import type { StreamingPlatform, ViralTrack } from '../types/nexa';
import { audioPreview } from '../utils/audioPreview';
import {
  buildDeezerEmbedUrl,
  buildStreamingLinks,
  buildYouTubeEmbedUrl,
  formatTrackDuration,
  isValidDeezerId,
  isValidYouTubeId,
} from '../utils/streamingLogic';
import { MediaImage } from './MediaImage';

type PlayerMode = 'youtube' | 'deezer' | 'snippet';

interface MusicStreamingModalProps {
  track: ViralTrack | null;
  preferredPlatform: StreamingPlatform;
  onChangePreferredPlatform: (platform: StreamingPlatform) => void;
  onUseSound?: (track: ViralTrack) => void;
  onClose: () => void;
}

export function MusicStreamingModal({
  track,
  preferredPlatform,
  onChangePreferredPlatform,
  onUseSound,
  onClose,
}: MusicStreamingModalProps) {
  const [mode, setMode] = useState<PlayerMode>('youtube');
  const [minimized, setMinimized] = useState(false);
  const [resolvedYtId, setResolvedYtId] = useState<string>('');
  const [resolvingYt, setResolvingYt] = useState(false);
  const [ytError, setYtError] = useState<string | null>(null);

  // Real 30s snippet state
  const [snippetPlaying, setSnippetPlaying] = useState(false);
  const [snippetError, setSnippetError] = useState<string | null>(null);
  const [snippetTime, setSnippetTime] = useState(0);
  const [snippetDur, setSnippetDur] = useState(30);
  const [volume, setVolume] = useState(0.85);

  const links = useMemo(
    () =>
      track
        ? buildStreamingLinks({
            title: track.title,
            artist: track.artist,
            youtubeVideoId: resolvedYtId || track.youtubeVideoId,
            deezerId: track.deezerId,
            appleMusicUrl: track.appleMusicUrl,
          })
        : [],
    [track, resolvedYtId]
  );

  // Reset player state & resolve YouTube ID when track changes
  useEffect(() => {
    if (!track) {
      audioPreview.stop();
      setSnippetPlaying(false);
      return;
    }

    audioPreview.stop();
    setSnippetPlaying(false);
    setSnippetError(null);
    setSnippetTime(0);
    setMinimized(false);
    setYtError(null);

    if (preferredPlatform === 'deezer' && isValidDeezerId(track.deezerId)) {
      setMode('deezer');
    } else {
      setMode('youtube');
    }

    if (isValidYouTubeId(track.youtubeVideoId)) {
      setResolvedYtId(track.youtubeVideoId!.trim());
      setResolvingYt(false);
      return;
    }

    // Dynamically look up the official full song on YouTube
    let cancelled = false;
    setResolvedYtId('');
    setResolvingYt(true);
    const q = `${track.title} ${track.artist.split(',')[0]}`;
    fetch(`/api/music/youtube?q=${encodeURIComponent(q)}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('not found'))))
      .then((data: { videoId?: string }) => {
        if (cancelled) return;
        if (data.videoId && isValidYouTubeId(data.videoId)) {
          setResolvedYtId(data.videoId);
        } else {
          setYtError('Could not load an embedded full video for this song.');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setYtError('Official embed unavailable — use any streaming option below.');
        }
      })
      .finally(() => {
        if (!cancelled) setResolvingYt(false);
      });

    return () => {
      cancelled = true;
    };
  }, [track?.id, preferredPlatform]);

  // Stop real audio snippet when switching to embedded YouTube/Deezer or unmounting
  useEffect(() => {
    if (mode !== 'snippet') {
      audioPreview.stop();
      setSnippetPlaying(false);
    }
  }, [mode]);

  useEffect(() => {
    return () => {
      audioPreview.stop();
    };
  }, []);

  if (!track) return null;

  const hasDeezerEmbed = isValidDeezerId(track.deezerId);
  const ytEmbedUrl = resolvedYtId ? buildYouTubeEmbedUrl(resolvedYtId, true) : '';
  const dzEmbedUrl = hasDeezerEmbed ? buildDeezerEmbedUrl(track.deezerId!) : '';

  const handleToggleSnippet = () => {
    if (snippetPlaying) {
      audioPreview.stop();
      setSnippetPlaying(false);
      return;
    }
    setSnippetError(null);
    audioPreview.play(track, {
      onProgress: (cur, dur) => {
        setSnippetTime(cur);
        setSnippetDur(dur);
      },
      onEnded: () => {
        setSnippetPlaying(false);
        setSnippetTime(0);
      },
      onError: (msg) => {
        setSnippetPlaying(false);
        setSnippetError(msg);
      },
    });
    audioPreview.setVolume(volume);
    setSnippetPlaying(true);
  };

  const handleClose = () => {
    audioPreview.stop();
    setSnippetPlaying(false);
    onClose();
  };

  return (
    <>
      {/* Hidden iframe wrapper stays mounted when minimized so full-song playback keeps playing seamlessly! */}
      <div
        className={
          minimized
            ? 'fixed bottom-[calc(84px+env(safe-area-inset-bottom))] lg:bottom-5 right-3.5 left-3.5 lg:left-auto lg:w-[360px] z-50 rounded-2xl bg-[#11131a]/95 backdrop-blur-xl border border-violet-500/40 shadow-2xl shadow-black/70 overflow-hidden text-white'
            : 'fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5'
        }
        role="dialog"
        aria-modal={!minimized}
        aria-label={`Streaming ${track.title}`}
      >
        <div
          className={
            minimized
              ? 'w-full'
              : 'w-full max-w-2xl max-h-[92dvh] rounded-3xl bg-[#11131a] border border-white/12 text-white shadow-2xl flex flex-col overflow-hidden'
          }
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/[0.08] shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl overflow-hidden bg-black shrink-0 ring-1 ring-white/15">
                <MediaImage
                  src={track.coverUrl}
                  alt={track.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-bold truncate">{track.title}</p>
                <p className="text-[11px] text-white/65 truncate">
                  {track.artist} · {formatTrackDuration(track.durationSec)} Full
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {minimized && mode === 'snippet' && (
                <button
                  type="button"
                  onClick={handleToggleSnippet}
                  aria-label={snippetPlaying ? 'Pause snippet' : 'Play snippet'}
                  className="w-8 h-8 rounded-full bg-violet-600 hover:bg-violet-500 flex items-center justify-center cursor-pointer"
                >
                  {snippetPlaying ? (
                    <Pause className="w-3.5 h-3.5 fill-white" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => setMinimized((m) => !m)}
                aria-label={minimized ? 'Expand player' : 'Minimize player'}
                title={minimized ? 'Expand player' : 'Keep playing in mini bar'}
                className="w-8 h-8 rounded-full bg-white/[0.08] hover:bg-white/[0.16] flex items-center justify-center cursor-pointer"
              >
                {minimized ? (
                  <Maximize2 className="w-3.5 h-3.5" />
                ) : (
                  <Minimize2 className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close streaming player"
                className="w-8 h-8 rounded-full bg-white/[0.08] hover:bg-white/[0.16] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Body (Hidden frame height shrunk when minimized so audio keeps going!) */}
          <div className={minimized ? 'px-4 pb-3 pt-2' : 'flex-1 overflow-y-auto nexa-scroll p-4 sm:p-5 space-y-5'}>
            {/* Player Mode Tabs (Full mode only) */}
            {!minimized && (
              <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.06] border border-white/[0.08] overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => setMode('youtube')}
                  className={`flex-1 h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                    mode === 'youtube' ? 'bg-red-600 text-white' : 'text-white/70 hover:text-white'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>Full Song (YouTube)</span>
                </button>
                {hasDeezerEmbed && (
                  <button
                    type="button"
                    onClick={() => setMode('deezer')}
                    className={`flex-1 h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                      mode === 'deezer' ? 'bg-[#a238ff] text-white' : 'text-white/70 hover:text-white'
                    }`}
                  >
                    <Headphones className="w-3.5 h-3.5" />
                    <span>Deezer Player</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMode('snippet')}
                  className={`flex-1 h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                    mode === 'snippet' ? 'bg-violet-600 text-white' : 'text-white/70 hover:text-white'
                  }`}
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Quick Snippet</span>
                </button>
              </div>
            )}

            {/* Embedded YouTube Official Full Song Player */}
            {mode === 'youtube' && (
              <div className={minimized ? 'w-full h-16 rounded-xl overflow-hidden bg-black' : 'w-full aspect-video rounded-2xl overflow-hidden bg-black border border-white/10 relative'}>
                {resolvingYt ? (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-white/70 text-xs">
                    <Loader2 className="w-6 h-6 animate-spin text-red-500" />
                    <span>Finding official full song...</span>
                  </div>
                ) : ytEmbedUrl ? (
                  <iframe
                    src={ytEmbedUrl}
                    title={`${track.title} — ${track.artist} (Full Song)`}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-6 text-center text-xs text-white/70">
                    <p>{ytError || 'No embedded video available for this track.'}</p>
                    <p className="text-white/50">Pick Spotify, Apple Music, or YouTube Music below to stream full audio.</p>
                  </div>
                )}
              </div>
            )}

            {/* Embedded Deezer Track Player */}
            {mode === 'deezer' && dzEmbedUrl && (
              <div className="relative w-full rounded-2xl overflow-hidden bg-[#181924] border border-white/10">
                <iframe
                  title={`${track.title} on Deezer`}
                  src={dzEmbedUrl}
                  width="100%"
                  height={minimized ? 90 : 150}
                  className="border-0 block relative z-10"
                  allow="accelerometer; autoplay; encrypted-media; clipboard-write"
                />
              </div>
            )}

            {!minimized && mode !== 'snippet' && (
              <p className="text-[11px] text-white/55 -mt-2">
                If an embedded player asks to sign in or stays blank on your network, tap <strong className="text-white/80">Quick Snippet</strong> above or open any streaming app below.
              </p>
            )}

            {/* Real 30s Audio Snippet Player (Zero fake synth!) */}
            {mode === 'snippet' && (
              <div className={minimized ? 'space-y-1' : 'rounded-2xl bg-white/[0.05] border border-white/[0.08] p-5 space-y-4'}>
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleToggleSnippet}
                    className="h-10 px-5 rounded-full bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    {snippetPlaying ? (
                      <>
                        <Pause className="w-4 h-4 fill-white" />
                        <span>Pause Snippet</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-white" />
                        <span>Play Official Snippet</span>
                      </>
                    )}
                  </button>

                  {!minimized && (
                    <div className="flex items-center gap-2 text-xs text-white/70">
                      <Volume2 className="w-4 h-4" />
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
                        className="w-20 accent-violet-500"
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <input
                    type="range"
                    min={0}
                    max={Math.max(1, snippetDur)}
                    step={0.5}
                    value={snippetTime}
                    onChange={(e) => {
                      const t = Number(e.target.value);
                      setSnippetTime(t);
                      audioPreview.seek(t);
                    }}
                    aria-label="Seek audio snippet"
                    className="w-full accent-violet-500"
                  />
                  <div className="flex items-center justify-between text-[11px] font-mono-num text-white/55">
                    <span>{formatTrackDuration(snippetTime)}</span>
                    <span>Official 30s snippet · Switch to Full Song tab for {formatTrackDuration(track.durationSec)}</span>
                  </div>
                </div>

                {snippetError && (
                  <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-400/25 rounded-xl px-3 py-2">
                    {snippetError}
                  </p>
                )}
              </div>
            )}

            {/* Full Streaming Platform Options Grid */}
            {!minimized && (
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold">Stream Full Track Anywhere</h3>
                    <p className="text-[11px] text-white/55">
                      Choose your preferred music streaming service
                    </p>
                  </div>
                  {onUseSound && (
                    <button
                      type="button"
                      onClick={() => {
                        onUseSound(track);
                        handleClose();
                      }}
                      className="h-8 px-3 rounded-lg bg-white text-[#0c0d10] hover:bg-neutral-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Disc3 className="w-3.5 h-3.5" />
                      <span>Use in Camera</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {links.map((opt) => {
                    const isPref = preferredPlatform === opt.id;
                    return (
                      <div
                        key={opt.id}
                        className={`rounded-2xl border p-3 flex items-center justify-between gap-2 transition-colors ${
                          isPref
                            ? 'bg-white/[0.1] border-white/30'
                            : 'bg-white/[0.04] border-white/[0.08] hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0"
                            style={{ backgroundColor: opt.accentHex }}
                          >
                            {opt.badge}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold truncate flex items-center gap-1">
                              <span>{opt.label}</span>
                              {isPref && <Check className="w-3 h-3 text-emerald-400 shrink-0" />}
                            </p>
                            <p className="text-[11px] text-white/55 truncate">{opt.description}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {!isPref && (
                            <button
                              type="button"
                              onClick={() => onChangePreferredPlatform(opt.id)}
                              title={`Set ${opt.label} as default`}
                              className="h-7 px-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.16] text-[10px] font-semibold cursor-pointer"
                            >
                              Default
                            </button>
                          )}
                          <a
                            href={opt.url}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Open ${track.title} on ${opt.label}`}
                            className="h-7 px-2.5 rounded-lg bg-white text-[#0c0d10] hover:bg-neutral-200 text-[10.5px] font-bold inline-flex items-center gap-1"
                          >
                            <span>Open</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
