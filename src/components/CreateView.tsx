import { useEffect, useRef, useState } from 'react';
import {
  Archive,
  Camera,
  Check,
  ChevronRight,
  FlipHorizontal,
  Gauge,
  Hash,
  Lightbulb,
  Link2,
  Lock,
  Megaphone,
  MoreHorizontal,
  Music,
  Pause,
  Play,
  PlusSquare,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Sparkles,
  Timer,
  Upload,
  Wand2,
  X,
  Zap,
  ZapOff,
} from 'lucide-react';
import type {
  Product,
  Reel,
  ReelDraft,
  ReelOverlayVariant,
  ReelPostSettings,
  StyleCategory,
  UserAccount,
} from '../types/nexa';
import { VIRAL_TRACKS } from '../data/contentHub';
import { ALL_STYLE_CATEGORIES, ASSETS } from '../data/seed';
import { audioPreview } from '../utils/audioPreview';
import { formatCurrency } from '../utils/nexaLogic';
import { DEFAULT_POST_SETTINGS, formatVisibilityLabel } from '../utils/studioLogic';
import { MediaImage } from './MediaImage';
import {
  DisclosureAdsModal,
  MorePostOptionsSheet,
  VisibilityPickerSheet,
} from './PostSettingsSheets';

interface CreateViewProps {
  user: UserAccount;
  products: Product[];
  onPublishReel: (reel: Reel) => void;
  onSaveDraft?: (draft: ReelDraft) => void;
  isGuest?: boolean;
  onRequireAuth?: (actionLabel: string) => void;
  initialSoundTrack?: string;
  initialImageUrl?: string;
  initialDraft?: ReelDraft | null;
  onOpenGuidelines?: () => void;
}

const TEMPLATE_VISUALS = [
  { id: 't0', label: 'Neon Studio', url: ASSETS.cameraRoom, tint: '#1b0f35' },
  { id: 't1', label: 'Crimson Studio', url: ASSETS.reelMenswear, tint: '#3b0912' },
  { id: 't2', label: 'Golden Balcony', url: ASSETS.reelBalcony, tint: '#23160f' },
  { id: 't3', label: 'Sunlit Loft', url: ASSETS.reelLoft, tint: '#1f1c19' },
  { id: 't4', label: 'Beauty Close-Up', url: ASSETS.reelBeauty, tint: '#25171c' },
];

const SOUND_TRACKS = [
  'Original Audio',
  ...VIRAL_TRACKS.map((t) => `${t.title} · ${t.artist.split(',')[0]} (${t.bpm} BPM)`),
];

const CAMERA_FILTERS = [
  { id: 'none', label: 'Normal', css: '', canvasFilter: 'none' },
  {
    id: 'violet',
    label: 'Nexa Glow',
    css: 'contrast-110 saturate-125 hue-rotate-[12deg]',
    canvasFilter: 'contrast(1.1) saturate(1.25) hue-rotate(12deg)',
  },
  {
    id: 'warm',
    label: 'Golden',
    css: 'sepia-[.2] saturate-120 brightness-105',
    canvasFilter: 'sepia(0.2) saturate(1.2) brightness(1.05)',
  },
  {
    id: 'cinema',
    label: 'Cinema',
    css: 'contrast-125 saturate-90 brightness-95',
    canvasFilter: 'contrast(1.25) saturate(0.9) brightness(0.95)',
  },
  {
    id: 'noir',
    label: 'Noir',
    css: 'grayscale contrast-125',
    canvasFilter: 'grayscale(1) contrast(1.25)',
  },
] as const;

export function CreateView({
  user,
  products,
  onPublishReel,
  onSaveDraft,
  isGuest = false,
  onRequireAuth,
  initialSoundTrack,
  initialImageUrl,
  initialDraft,
  onOpenGuidelines,
}: CreateViewProps) {
  const [studioTab, setStudioTab] = useState<'camera' | 'compose'>(
    initialImageUrl || initialDraft ? 'compose' : 'camera'
  );
  const [captureMode, setCaptureMode] = useState<'Photo' | 'Video' | 'Live'>('Video');
  const [durationChip, setDurationChip] = useState<'10m' | '60s' | '15s' | 'PHOTO'>('15s');
  const [flashOn, setFlashOn] = useState(false);
  const [flashBurst, setFlashBurst] = useState(false);
  const [beautyOn, setBeautyOn] = useState(true);
  const [effectsOn, setEffectsOn] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [filterIdx, setFilterIdx] = useState(0);
  const [timerSec, setTimerSec] = useState<0 | 3 | 10>(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [speedLabel, setSpeedLabel] = useState<'0.5x' | '1x' | '2x'>('1x');
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [soundOpen, setSoundOpen] = useState(false);
  const [selectedSound, setSelectedSound] = useState(
    initialDraft?.soundTrack || initialSoundTrack || SOUND_TRACKS[0]
  );
  const [previewTrackId, setPreviewTrackId] = useState<string | null>(null);

  const [cameraStreamActive, setCameraStreamActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraNotice, setCameraNotice] = useState<string | null>(null);

  // Captured media (photo snapshot dataURL or recorded video object URL or uploaded file)
  const [capturedImageUrl, setCapturedImageUrl] = useState<string | null>(
    initialDraft?.imageUrl || initialImageUrl || null
  );
  const [capturedVideoUrl, setCapturedVideoUrl] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const countdownTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Composer state
  const [postTitle, setPostTitle] = useState(initialDraft?.title || '');
  const [caption, setCaption] = useState(initialDraft?.caption || '');
  const [category, setCategory] = useState<StyleCategory>(initialDraft?.category || 'Minimal');
  const [selectedTemplate, setSelectedTemplate] = useState(TEMPLATE_VISUALS[0]);
  const [productId, setProductId] = useState(initialDraft?.productId || products[0]?.id || '');
  const [overlayVariant, setOverlayVariant] = useState<ReelOverlayVariant>('card');
  const [postSettings, setPostSettings] = useState<ReelPostSettings>(
    initialDraft?.postSettings || DEFAULT_POST_SETTINGS
  );
  const [moreOpen, setMoreOpen] = useState(false);
  const [disclosureOpen, setDisclosureOpen] = useState(false);
  const [visibilityOpen, setVisibilityOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [error, setError] = useState('');

  const selectedProduct = products.find((p) => p.id === productId) ?? products[0];
  const activeFilter = CAMERA_FILTERS[filterIdx];
  const effectiveImageUrl = capturedImageUrl ?? selectedTemplate.url;

  const stopCameraStream = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    recorderRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraStreamActive(false);
  };

  const attachStreamToVideo = (stream: MediaStream) => {
    if (!videoRef.current) return;
    videoRef.current.srcObject = stream;
    videoRef.current.play().catch(() => {});
  };

  // Re-attach live MediaStream reliably whenever video element mounts or stream changes
  useEffect(() => {
    if (cameraStreamActive && streamRef.current && videoRef.current) {
      attachStreamToVideo(streamRef.current);
    }
  }, [cameraStreamActive, studioTab]);

  useEffect(() => {
    if (initialSoundTrack) setSelectedSound(initialSoundTrack);
  }, [initialSoundTrack]);

  useEffect(() => {
    if (initialImageUrl) {
      setCapturedImageUrl(initialImageUrl);
      setStudioTab('compose');
    }
  }, [initialImageUrl]);

  // Clean up camera tracks, audio preview, countdown timer, and video blob URL on unmount
  useEffect(() => {
    return () => {
      audioPreview.stop();
      if (countdownTimerRef.current !== null) {
        window.clearInterval(countdownTimerRef.current);
      }
      stopCameraStream();
      if (capturedVideoUrl) {
        URL.revokeObjectURL(capturedVideoUrl);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isRecording) return;
    const id = window.setInterval(() => {
      setRecordSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRecording]);

  const showNotice = (msg: string) => {
    setCameraNotice(msg);
    window.setTimeout(() => setCameraNotice(null), 2800);
  };

  const startLiveCamera = async (desiredFacing: 'user' | 'environment' = facingMode) => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('use Nexa Live Camera');
      return;
    }
    setCameraError(null);
    setCameraStarting(true);
    stopCameraStream();

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraStarting(false);
      setCameraError('Live camera is unavailable in this browser. Upload media or use Studio backdrops.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: desiredFacing },
          width: { ideal: 1080 },
          height: { ideal: 1920 },
        },
        audio: captureMode !== 'Photo',
      });
      streamRef.current = stream;
      attachStreamToVideo(stream);
      setFacingMode(desiredFacing);
      setCameraStreamActive(true);
    } catch {
      // Fallback: try video-only in case mic permission is denied
      try {
        const videoOnly = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: desiredFacing } },
          audio: false,
        });
        streamRef.current = videoOnly;
        attachStreamToVideo(videoOnly);
        setFacingMode(desiredFacing);
        setCameraStreamActive(true);
        showNotice('Camera live (microphone muted).');
      } catch {
        setCameraError('Camera access blocked or no webcam detected. Retry or upload a photo/video.');
      }
    } finally {
      setCameraStarting(false);
    }
  };

  const handleToggleCamera = () => {
    if (cameraStreamActive) {
      stopCameraStream();
      showNotice('Switched to Studio backdrop preview.');
    } else {
      startLiveCamera(facingMode);
    }
  };

  const handleFlipCamera = () => {
    const nextFacing: 'user' | 'environment' = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextFacing);
    if (cameraStreamActive) {
      startLiveCamera(nextFacing);
    }
  };

  const capturePhotoFrame = (): string | null => {
    if (cameraStreamActive && videoRef.current && videoRef.current.videoWidth > 0) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      const filterParts = [
        activeFilter.canvasFilter !== 'none' ? activeFilter.canvasFilter : '',
        beautyOn ? 'brightness(1.06) saturate(1.08)' : '',
      ]
        .filter(Boolean)
        .join(' ');
      if (filterParts) ctx.filter = filterParts;
      if (facingMode === 'user') {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.9);
    }
    return null;
  };

  const triggerFlashBurst = () => {
    if (!flashOn) return;
    setFlashBurst(true);
    window.setTimeout(() => setFlashBurst(false), 200);
  };

  const startRecordingSession = () => {
    setRecordSeconds(0);
    setCapturedVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });

    if (cameraStreamActive && streamRef.current && typeof MediaRecorder !== 'undefined') {
      try {
        chunksRef.current = [];
        const recorder = new MediaRecorder(streamRef.current);
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunksRef.current.push(ev.data);
        };
        recorder.onstop = () => {
          if (chunksRef.current.length > 0) {
            const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'video/webm' });
            const url = URL.createObjectURL(blob);
            setCapturedVideoUrl(url);
          }
          const poster = capturePhotoFrame();
          if (poster) setCapturedImageUrl(poster);
          setStudioTab('compose');
        };
        recorderRef.current = recorder;
        recorder.start(250);
      } catch {
        // Continue with simulated timer recording in sandboxed browsers
      }
    }
    setIsRecording(true);
  };

  const stopRecordingSession = () => {
    setIsRecording(false);
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
      return;
    }
    const poster = capturePhotoFrame();
    if (poster) setCapturedImageUrl(poster);
    setStudioTab('compose');
  };

  const handleShutter = () => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('record or capture with Nexa Camera');
      return;
    }
    if (countdown !== null) {
      if (countdownTimerRef.current !== null) {
        window.clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = null;
      }
      setCountdown(null);
      return;
    }
    if (isRecording) {
      stopRecordingSession();
      return;
    }

    const executeCapture = () => {
      triggerFlashBurst();
      if (captureMode === 'Photo') {
        const snapshot = capturePhotoFrame();
        if (snapshot) {
          setCapturedImageUrl(snapshot);
          showNotice('Photo captured!');
        } else {
          setCapturedImageUrl(null);
        }
        setCapturedVideoUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
        setStudioTab('compose');
      } else {
        startRecordingSession();
      }
    };

    if (timerSec > 0) {
      setCountdown(timerSec);
      let left = timerSec;
      countdownTimerRef.current = window.setInterval(() => {
        left -= 1;
        if (left <= 0) {
          if (countdownTimerRef.current !== null) {
            window.clearInterval(countdownTimerRef.current);
            countdownTimerRef.current = null;
          }
          setCountdown(null);
          executeCapture();
        } else {
          setCountdown(left);
        }
      }, 1000);
    } else {
      executeCapture();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('upload media to Nexa Studio');
      e.target.value = '';
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith('image/')) {
      if (file.size > 8 * 1024 * 1024) {
        showNotice('Image must be under 8 MB.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setCapturedImageUrl(reader.result);
          setCapturedVideoUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return null;
          });
          setStudioTab('compose');
          showNotice('Photo imported to Studio.');
        }
      };
      reader.readAsDataURL(file);
    } else if (file.type.startsWith('video/')) {
      const url = URL.createObjectURL(file);
      setCapturedVideoUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
      setCapturedImageUrl(null);
      setStudioTab('compose');
      showNotice('Video imported to Studio.');
    } else {
      showNotice('Please pick a photo or video file.');
    }
    e.target.value = '';
  };

  const buildReelObject = (asStory = false): Reel => ({
    id: `reel-${Date.now()}`,
    title: postTitle.trim() || undefined,
    creatorName: user.name,
    creatorHandle: user.handle,
    creatorLocation: user.location,
    creatorVerified: user.verified,
    creatorAvatar: user.avatarUrl,
    imageUrl: effectiveImageUrl,
    backdropTint: selectedTemplate.tint,
    caption: caption.trim() || postTitle.trim() || 'Shared from Nexa Studio',
    soundTrack: selectedSound,
    category,
    durationSec: durationChip === '60s' ? 60 : durationChip === '10m' ? 600 : Math.max(12, recordSeconds || 15),
    views: 1,
    likes: 1,
    shares: 0,
    likedByMe: true,
    savedByMe: false,
    followingCreator: true,
    featuredProductId: selectedProduct.id,
    overlayVariant,
    tipsReceived: 0,
    userCreated: true,
    isPrivate: postSettings.visibility === 'only-me' || postSettings.onlyShowAsAds,
    isStory: asStory,
    postSettings,
    comments: [],
  });

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (isGuest && onRequireAuth) {
      onRequireAuth('publish posts to Watch');
      return;
    }
    if (caption.trim().length < 5 && postTitle.trim().length < 3) {
      setError('Add a title or short caption (at least 5 characters) before posting.');
      return;
    }
    setError('');
    onPublishReel(buildReelObject(false));
  };

  const handlePostStory = () => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('post to Your Story');
      return;
    }
    onPublishReel(buildReelObject(true));
  };

  const handleSaveDraftClick = () => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('save drafts');
      return;
    }
    const draft: ReelDraft = {
      id: initialDraft?.id || `draft-${Date.now()}`,
      title: postTitle.trim() || 'Untitled draft',
      caption: caption.trim(),
      imageUrl: effectiveImageUrl,
      category,
      soundTrack: selectedSound,
      productId: selectedProduct.id,
      sizeMb: Number((12 + Math.random() * 24).toFixed(1)),
      updatedAt: 'Just now',
      postSettings,
    };
    onSaveDraft?.(draft);
    showNotice('Saved to your Profile Drafts!');
  };

  return (
    <div className="flex-1 min-h-dvh pb-32 lg:pb-10 bg-slate-50 dark:bg-[#0c0d10] text-slate-900 dark:text-white overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4 space-y-3 sm:space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <div className="space-y-0.5">
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight">Nexa Camera & Studio</h1>
            <p className="hidden sm:block text-sm text-slate-500 dark:text-neutral-400">
              Use your live camera, upload media, or pick a studio scene, then tag products and publish.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-full bg-white dark:bg-[#16181d] border border-black/[0.08] dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => setStudioTab('camera')}
              className={`h-8 px-4 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                studioTab === 'camera'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Nexa Camera
            </button>
            <button
              type="button"
              onClick={() => setStudioTab('compose')}
              className={`h-8 px-4 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                studioTab === 'compose'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Post Details
            </button>
          </div>
        </header>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          onChange={handleFileUpload}
          className="hidden"
        />

        {studioTab === 'camera' ? (
          <div className="flex flex-col items-center gap-3 w-full">
            <div className="relative w-full max-w-[500px] h-[calc(100dvh-128px)] min-h-[540px] sm:h-[calc(100dvh-108px)] rounded-2xl sm:rounded-[28px] overflow-hidden bg-black border border-violet-500/35 shadow-2xl shadow-violet-950/40 text-white select-none">
              {/* Always-mounted <video> fixes srcObject null-ref bug on first camera start */}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                  cameraStreamActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
                } ${activeFilter.css} ${beautyOn ? 'brightness-105' : ''} ${
                  facingMode === 'user' ? '-scale-x-100' : ''
                }`}
              />

              {!cameraStreamActive && (
                <MediaImage
                  src={selectedTemplate.url}
                  alt="Nexa Camera preview"
                  className={`absolute inset-0 w-full h-full object-cover transition-all duration-300 ${
                    activeFilter.css
                  } ${beautyOn ? 'brightness-105 saturate-110' : ''} ${
                    facingMode === 'environment' ? '-scale-x-100' : ''
                  } ${effectsOn ? 'scale-105' : ''}`}
                />
              )}

              {effectsOn && (
                <div className="absolute inset-0 pointer-events-none bg-gradient-to-tr from-violet-600/30 via-transparent to-indigo-400/25 mix-blend-screen" />
              )}
              {flashBurst && (
                <div className="absolute inset-0 pointer-events-none bg-white/90 z-40 transition-opacity duration-150" />
              )}
              <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/82 pointer-events-none" />

              {/* Top Bar */}
              <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setStudioTab('compose')}
                  aria-label="Skip to post composer"
                  className="w-9 h-9 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setSoundOpen((p) => !p)}
                  className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-black/50 hover:bg-black/65 backdrop-blur-md border border-white/15 text-xs font-semibold cursor-pointer max-w-[180px]"
                >
                  <Music className="w-3.5 h-3.5 text-violet-300 shrink-0" />
                  <span className="truncate">
                    {selectedSound === 'Original Audio' ? 'Add Sound' : selectedSound}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleCamera}
                  disabled={cameraStarting}
                  aria-label={cameraStreamActive ? 'Stop live camera' : 'Start live camera'}
                  title={cameraStreamActive ? 'Live Camera Active' : 'Enable Device Camera'}
                  className={`w-9 h-9 rounded-full backdrop-blur-md flex items-center justify-center cursor-pointer transition-colors ${
                    cameraStreamActive ? 'bg-emerald-500 text-white' : 'bg-black/45 hover:bg-violet-600'
                  }`}
                >
                  <Camera className="w-4 h-4" />
                </button>
              </div>

              {/* Camera Error / Retry / Status Overlay */}
              <div className="absolute top-16 left-4 right-4 z-20 flex flex-col items-center gap-2 pointer-events-none">
                {cameraError && (
                  <div className="pointer-events-auto flex flex-col items-center gap-2 rounded-2xl bg-black/80 backdrop-blur-md border border-rose-500/40 px-4 py-3 text-center max-w-[290px]">
                    <p className="text-[11px] leading-snug text-rose-200">{cameraError}</p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startLiveCamera(facingMode)}
                        className="h-7 px-3 rounded-full bg-violet-600 hover:bg-violet-500 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Retry</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="h-7 px-3 rounded-full bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Upload className="w-3 h-3" />
                        <span>Upload</span>
                      </button>
                    </div>
                  </div>
                )}

                {!cameraError && (cameraNotice || isRecording || cameraStreamActive || captureMode === 'Live') && (
                  <>
                    {cameraNotice ? (
                      <span className="px-3 py-1 rounded-full bg-black/75 text-[11px] font-medium whitespace-nowrap">
                        {cameraNotice}
                      </span>
                    ) : isRecording ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-600 text-xs font-semibold tabular-nums shadow-lg">
                        <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                        {captureMode === 'Live' ? 'LIVE' : 'REC'} 0:{String(recordSeconds).padStart(2, '0')}
                      </span>
                    ) : cameraStreamActive ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-600/90 text-[11px] font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-white" />
                        Live · {facingMode === 'user' ? 'Front' : 'Rear'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-600/90 text-[11px] font-semibold">
                        Ready to go LIVE
                      </span>
                    )}
                  </>
                )}
              </div>

              {/* Countdown Overlay */}
              {countdown !== null && (
                <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/35 pointer-events-none">
                  <span className="font-display text-7xl font-bold text-white drop-shadow-2xl">
                    {countdown}
                  </span>
                  <span className="text-xs font-semibold text-white/80 mt-2">Tap shutter to cancel</span>
                </div>
              )}

              {/* Sound Picker Drawer */}
              {soundOpen && (
                <div className="absolute top-16 left-4 right-4 z-30 rounded-2xl bg-[#12121a]/95 backdrop-blur-md border border-white/15 p-3 space-y-1.5 max-h-[320px] overflow-y-auto nexa-scroll">
                  <div className="flex items-center justify-between px-2 pb-1">
                    <p className="text-[11px] font-semibold text-violet-300">Viral Sound Library</p>
                    <button
                      type="button"
                      onClick={() => {
                        audioPreview.stop();
                        setPreviewTrackId(null);
                        setSoundOpen(false);
                      }}
                      aria-label="Close sound picker"
                      className="text-white/60 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {SOUND_TRACKS.map((track, idx) => {
                    const viralMatch = idx > 0 ? VIRAL_TRACKS[idx - 1] : null;
                    const isPreviewing = viralMatch && previewTrackId === viralMatch.id;
                    return (
                      <div
                        key={track}
                        className={`w-full px-2.5 py-2 rounded-xl text-xs font-medium flex items-center justify-between gap-2 ${
                          selectedSound === track ? 'bg-violet-600 text-white' : 'hover:bg-white/10'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            audioPreview.stop();
                            setPreviewTrackId(null);
                            setSelectedSound(track);
                            setSoundOpen(false);
                          }}
                          className="flex-1 text-left truncate cursor-pointer"
                        >
                          {track}
                        </button>
                        {viralMatch && (
                          <button
                            type="button"
                            onClick={() => {
                              if (isPreviewing) {
                                audioPreview.stop();
                                setPreviewTrackId(null);
                              } else {
                                audioPreview.play(viralMatch);
                                setPreviewTrackId(viralMatch.id);
                              }
                            }}
                            aria-label={isPreviewing ? `Stop ${viralMatch.title}` : `Preview ${viralMatch.title}`}
                            className="w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            {isPreviewing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 ml-0.5" />}
                          </button>
                        )}
                        {selectedSound === track && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Right Vertical Camera Tools Rail */}
              <div className="absolute right-2.5 top-[50px] bottom-[98px] sm:top-14 sm:bottom-28 z-20 flex flex-col items-center justify-center gap-1 sm:gap-2.5 text-white">
                <button
                  type="button"
                  onClick={() => setEffectsOn((p) => !p)}
                  className="flex flex-col items-center gap-0.5 cursor-pointer"
                >
                  <span className={`w-7 h-7 sm:w-9 sm:h-9 rounded-full flex items-center justify-center backdrop-blur-md ${effectsOn ? 'bg-violet-600' : 'bg-black/45'}`}>
                    <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </span>
                  <span className="text-[9px] sm:text-[9.5px] font-medium leading-none">Effects</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBeautyOn((p) => !p)}
                  className="flex flex-col items-center gap-0.5 cursor-pointer"
                >
                  <span className={`w-7 h-7 sm:w-9 sm:h-9 rounded-full flex items-center justify-center backdrop-blur-md ${beautyOn ? 'bg-violet-600' : 'bg-black/45'}`}>
                    <Wand2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </span>
                  <span className="text-[9px] sm:text-[9.5px] font-medium leading-none">Beauty</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFilterIdx((i) => (i + 1) % CAMERA_FILTERS.length)}
                  className="flex flex-col items-center gap-0.5 cursor-pointer"
                >
                  <span className={`w-7 h-7 sm:w-9 sm:h-9 rounded-full flex items-center justify-center backdrop-blur-md ${filterIdx > 0 ? 'bg-violet-600' : 'bg-black/45'}`}>
                    <Sliders className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </span>
                  <span className="text-[9px] sm:text-[9.5px] font-medium leading-none">{activeFilter.label}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSpeedLabel((s) => (s === '0.5x' ? '1x' : s === '1x' ? '2x' : '0.5x'))}
                  className="flex flex-col items-center gap-0.5 cursor-pointer"
                >
                  <span className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center">
                    <Gauge className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </span>
                  <span className="text-[9px] sm:text-[9.5px] font-medium leading-none">{speedLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTimerSec((t) => (t === 0 ? 3 : t === 3 ? 10 : 0))}
                  className="flex flex-col items-center gap-0.5 cursor-pointer"
                >
                  <span className={`w-7 h-7 sm:w-9 sm:h-9 rounded-full flex items-center justify-center backdrop-blur-md ${timerSec > 0 ? 'bg-violet-600' : 'bg-black/45'}`}>
                    <Timer className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </span>
                  <span className="text-[9px] sm:text-[9.5px] font-medium leading-none">{timerSec > 0 ? `${timerSec}s` : 'Timer'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFlashOn((p) => !p)}
                  className="flex flex-col items-center gap-0.5 cursor-pointer"
                >
                  <span className={`w-7 h-7 sm:w-9 sm:h-9 rounded-full flex items-center justify-center backdrop-blur-md ${flashOn ? 'bg-amber-500 text-black' : 'bg-black/45'}`}>
                    {flashOn ? <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <ZapOff className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                  </span>
                  <span className="text-[9px] sm:text-[9.5px] font-medium leading-none">Flash</span>
                </button>
                <button
                  type="button"
                  onClick={handleFlipCamera}
                  className="flex flex-col items-center gap-0.5 cursor-pointer"
                >
                  <span className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center">
                    <FlipHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </span>
                  <span className="text-[9px] sm:text-[9.5px] font-medium leading-none">Flip</span>
                </button>
              </div>

              {/* Bottom Controls */}
              <div className="absolute bottom-3.5 left-4 right-4 z-20 space-y-2">
                <div className="flex items-center justify-center gap-2 text-[11px] font-semibold">
                  {(['10m', '60s', '15s', 'PHOTO'] as const).map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => {
                        setDurationChip(chip);
                        setCaptureMode(chip === 'PHOTO' ? 'Photo' : 'Video');
                      }}
                      className={`h-6 px-2.5 rounded-full transition-colors cursor-pointer ${
                        durationChip === chip
                          ? 'bg-white text-[#0c0d10]'
                          : 'bg-black/35 text-white/80 hover:text-white'
                      }`}
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-center gap-6 text-xs font-semibold">
                  {(['Photo', 'Video', 'Live'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        if (isRecording) stopRecordingSession();
                        setCaptureMode(m);
                        if (m === 'Photo') setDurationChip('PHOTO');
                      }}
                      className={`pb-0.5 transition-all cursor-pointer uppercase tracking-wide ${
                        captureMode === m
                          ? 'text-white border-b-2 border-violet-500'
                          : 'text-white/60 hover:text-white'
                      }`}
                    >
                      {m === 'Video' ? 'Camera' : m === 'Photo' ? 'Create' : 'Live'}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between px-2">
                  {/* Upload or cycle backdrop */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Upload photo or video"
                    className="w-11 h-11 rounded-xl bg-black/50 backdrop-blur-md border border-white/60 flex items-center justify-center cursor-pointer hover:bg-white/20"
                  >
                    <Upload className="w-4 h-4" />
                  </button>

                  {/* Shutter Ring */}
                  <button
                    type="button"
                    onClick={handleShutter}
                    aria-label={isRecording ? 'Stop recording' : `Capture ${captureMode}`}
                    className="w-[72px] h-[72px] rounded-full border-4 border-white/95 shadow-lg flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                  >
                    <span
                      className={`transition-all ${
                        isRecording
                          ? 'w-7 h-7 rounded-lg bg-rose-500'
                          : captureMode === 'Live'
                            ? 'w-14 h-14 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600'
                            : captureMode === 'Photo'
                              ? 'w-14 h-14 rounded-full bg-white'
                              : 'w-14 h-14 rounded-full bg-rose-600'
                      }`}
                    />
                  </button>

                  {/* Next -> Composer */}
                  <button
                    type="button"
                    onClick={() => {
                      if (isRecording) {
                        stopRecordingSession();
                      } else {
                        setStudioTab('compose');
                      }
                    }}
                    className="h-9 px-4 rounded-xl bg-white text-[#0c0d10] text-xs font-bold cursor-pointer hover:bg-neutral-200"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>

            {/* Quick Backdrop & Camera Action Bar */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleToggleCamera}
                className={`h-9 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-2 border cursor-pointer transition-colors ${
                  cameraStreamActive
                    ? 'bg-emerald-600 text-white border-emerald-500'
                    : 'bg-white dark:bg-[#16181d] border-black/[0.1] dark:border-white/[0.12] hover:border-violet-500'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{cameraStreamActive ? 'Stop Live Camera' : cameraStarting ? 'Starting Camera...' : 'Use Live Camera'}</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-9 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-2 bg-white dark:bg-[#16181d] border border-black/[0.1] dark:border-white/[0.12] hover:border-violet-500 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Photo / Video</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handlePublish}
              className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#16181d] border border-black/[0.08] dark:border-white/[0.08] p-6 space-y-5"
            >
              {(capturedImageUrl || capturedVideoUrl) && (
                <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/25">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    <Check className="w-4 h-4" />
                    <span>{capturedVideoUrl ? 'Recorded video clip attached' : 'Captured camera photo attached'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCapturedImageUrl(null);
                      if (capturedVideoUrl) URL.revokeObjectURL(capturedVideoUrl);
                      setCapturedVideoUrl(null);
                    }}
                    className="text-xs font-semibold text-slate-600 dark:text-neutral-300 hover:text-rose-500 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              )}

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-600 dark:text-neutral-300">
                  Choose scene look
                </p>
                <div className="grid grid-cols-5 gap-2">
                  {TEMPLATE_VISUALS.map((tpl) => {
                    const active = !capturedImageUrl && selectedTemplate.id === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => {
                          setCapturedImageUrl(null);
                          setSelectedTemplate(tpl);
                        }}
                        className={`relative aspect-[3/4] rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                          active ? 'border-violet-500 scale-[1.02]' : 'border-transparent opacity-80 hover:opacity-100'
                        }`}
                      >
                        <MediaImage src={tpl.url} alt={tpl.label} className="w-full h-full object-cover object-top" />
                        {active && (
                          <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-violet-600 text-white flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-start gap-3">
                  <div className="relative w-18 h-22 rounded-xl overflow-hidden bg-black shrink-0 border border-black/[0.08] dark:border-white/[0.12]">
                    <MediaImage src={effectiveImageUrl} alt="Post cover" className="w-full h-full object-cover" />
                    <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/65 text-white text-[9px] font-bold">
                      Cover
                    </span>
                  </div>
                  <div className="flex-1 space-y-2 min-w-0">
                    <input
                      type="text"
                      value={postTitle}
                      onChange={(e) => setPostTitle(e.target.value)}
                      placeholder="Add a catchy title"
                      aria-label="Post title"
                      className="w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-[#0c0d10] border border-black/[0.08] dark:border-white/[0.1] text-sm font-semibold focus:outline-none focus:border-violet-500"
                    />
                    <textarea
                      id="create-caption"
                      rows={2}
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                      placeholder="Writing a description can help get 3x more views..."
                      className="w-full p-2.5 rounded-xl bg-slate-100 dark:bg-[#0c0d10] border border-black/[0.08] dark:border-white/[0.1] text-xs focus:outline-none focus:border-violet-500 resize-none"
                    />
                  </div>
                </div>

                {/* Quick hashtag, mention, tip & AI enhance toolbar */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCaption((c) => `${c}${c && !c.endsWith(' ') ? ' ' : ''}#TrendingOnNexa `)}
                    aria-label="Add hashtag"
                    className="h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-white/[0.08] hover:bg-slate-200 dark:hover:bg-white/[0.14] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Hash className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCaption((c) => `${c}${c && !c.endsWith(' ') ? ' ' : ''}@justin99 `)}
                    aria-label="Mention creator"
                    className="h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-white/[0.08] hover:bg-slate-200 dark:hover:bg-white/[0.14] text-xs font-bold cursor-pointer"
                  >
                    @
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCaption('POV: testing this viral sound & fit check before it sells out on Nexa #StyleCheck #Amapiano')
                    }
                    aria-label="Insert caption idea"
                    className="h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-white/[0.08] hover:bg-slate-200 dark:hover:bg-white/[0.14] inline-flex items-center gap-1 text-xs font-medium cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                    <span>Idea</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCaption((c) =>
                        c.trim()
                          ? `${c.trim()} · Shop the tagged item below!`
                          : 'Golden hour creator drop scored with viral audio — tap below to shop the look!'
                      )
                    }
                    aria-label="Enhance caption"
                    className="h-8 px-2.5 rounded-lg bg-teal-500/12 text-teal-600 dark:text-teal-300 hover:bg-teal-500/20 inline-flex items-center gap-1 text-xs font-semibold cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Polish</span>
                  </button>
                </div>
                {error && <p className="text-xs text-rose-500">{error}</p>}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="create-product" className="block text-xs font-semibold text-slate-600 dark:text-neutral-300">
                    Tagged Market Item
                  </label>
                  <select
                    id="create-product"
                    value={productId}
                    onChange={(e) => setProductId(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-slate-100 dark:bg-[#0c0d10] border border-black/[0.08] dark:border-white/[0.1] text-sm focus:outline-none"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({formatCurrency(p.price)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="create-category" className="block text-xs font-semibold text-slate-600 dark:text-neutral-300">
                    Category
                  </label>
                  <select
                    id="create-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as StyleCategory)}
                    className="w-full h-11 px-3 rounded-xl bg-slate-100 dark:bg-[#0c0d10] border border-black/[0.08] dark:border-white/[0.1] text-sm focus:outline-none"
                  >
                    {ALL_STYLE_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Post rows matching modern creator studio */}
              <div className="rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.08] divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                <button
                  type="button"
                  onClick={() => setVisibilityOpen(true)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5 text-sm font-semibold">
                    <Lock className="w-4 h-4 text-slate-500" />
                    {formatVisibilityLabel(postSettings.visibility)}
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>

                <div className="px-4 py-3 space-y-2">
                  <button
                    type="button"
                    onClick={() => setLinkOpen((prev) => !prev)}
                    className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2.5 text-sm font-semibold">
                      <Link2 className="w-4 h-4 text-slate-500" />
                      Link {postSettings.externalLink ? '· Attached' : ''}
                    </span>
                    <ChevronRight className={`w-4 h-4 text-slate-400 transition-transform ${linkOpen ? 'rotate-90' : ''}`} />
                  </button>
                  {linkOpen && (
                    <input
                      type="url"
                      value={postSettings.externalLink || ''}
                      onChange={(e) => setPostSettings({ ...postSettings, externalLink: e.target.value })}
                      placeholder="https://yourstore.com/drop"
                      className="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#0c0d10] border border-black/[0.08] dark:border-white/[0.1] text-xs focus:outline-none"
                    />
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setDisclosureOpen(true)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5 text-sm font-semibold">
                    <Megaphone className="w-4 h-4 text-slate-500" />
                    Content disclosure and ads
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-neutral-400">
                    {postSettings.commercialContent || postSettings.adAuthorization ? 'On' : ''}
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setMoreOpen(true)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5 text-sm font-semibold">
                    <MoreHorizontal className="w-4 h-4 text-slate-500" />
                    More
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-600 dark:text-neutral-300">Overlay Style</p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'card', label: 'Product Card' },
                      { id: 'wide-cta', label: 'Shop Now Bar' },
                      { id: 'tips', label: 'Creator Tips' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setOverlayVariant(opt.id)}
                      className={`h-10 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        overlayVariant === opt.id
                          ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-[#0c0d10] dark:border-white'
                          : 'border-black/[0.1] dark:border-white/[0.12] hover:border-slate-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleSaveDraftClick}
                  className="h-12 px-5 rounded-full bg-slate-100 dark:bg-white/[0.09] hover:bg-slate-200 dark:hover:bg-white/[0.14] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Archive className="w-4 h-4" />
                  <span>Drafts</span>
                </button>

                <button
                  type="button"
                  onClick={handlePostStory}
                  className="h-12 px-4 rounded-full border border-black/[0.12] dark:border-white/[0.15] hover:border-violet-500 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Your Story</span>
                </button>

                <button
                  type="submit"
                  className="flex-1 min-w-[160px] h-12 rounded-full bg-rose-500 hover:bg-rose-600 text-white font-display text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <PlusSquare className="w-4 h-4" />
                  <span>Post (+1.50 LEE)</span>
                </button>
              </div>

              {onOpenGuidelines && (
                <button
                  type="button"
                  onClick={onOpenGuidelines}
                  className="w-full text-xs text-slate-500 dark:text-neutral-400 hover:text-violet-600 dark:hover:text-violet-300 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Posting follows Nexa Community Guidelines & Music Attribution</span>
                </button>
              )}
            </form>

            {/* Live Preview */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="w-full max-w-[300px] aspect-[9/16] rounded-[28px] overflow-hidden relative bg-black shadow-2xl border border-white/10">
                {capturedVideoUrl ? (
                  <video
                    src={capturedVideoUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className={`absolute inset-0 w-full h-full object-cover ${activeFilter.css}`}
                  />
                ) : (
                  <MediaImage
                    src={effectiveImageUrl}
                    alt="Reel preview"
                    className={`absolute inset-0 w-full h-full object-cover ${activeFilter.css}`}
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/85" />
                <div className="absolute top-4 left-4 text-xs text-white font-semibold bg-black/45 backdrop-blur-md px-3 py-1 rounded-full">
                  Live Preview · {category}
                </div>
                <div className="absolute left-3.5 right-3.5 bottom-4 space-y-2.5 text-white">
                  <p className="text-xs font-semibold">{user.handle}</p>
                  <p className="text-xs text-white/90 line-clamp-2">
                    {caption.trim() || 'Your live reel caption appears here...'}
                  </p>
                  {selectedProduct && overlayVariant === 'card' && (
                    <div className="bg-white text-[#0c0d10] rounded-xl p-2 flex items-center gap-2">
                      <div className="w-10 h-10 rounded-lg overflow-hidden bg-neutral-100 shrink-0">
                        <MediaImage src={selectedProduct.imageUrl} alt={selectedProduct.title} objectPosition={selectedProduct.objectPosition} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-semibold truncate">{selectedProduct.title}</p>
                        <p className="text-[11px] font-mono-num font-bold">{formatCurrency(selectedProduct.price)}</p>
                      </div>
                      <span className="h-7 px-2.5 rounded-full bg-black text-white text-[10px] font-semibold flex items-center">
                        Buy now
                      </span>
                    </div>
                  )}
                  {selectedProduct && overlayVariant === 'wide-cta' && (
                    <div className="h-9 rounded-full bg-black text-white text-xs font-semibold flex items-center justify-center border border-white/15">
                      Shop now · {formatCurrency(selectedProduct.price)}
                    </div>
                  )}
                  {overlayVariant === 'tips' && (
                    <div className="flex gap-1.5">
                      <span className="h-7 px-3 rounded-full bg-white/20 text-[11px] font-semibold flex items-center">
                        Donate 0.1 LEE
                      </span>
                      <span className="h-7 px-3 rounded-full bg-violet-600 text-[11px] font-semibold flex items-center">
                        0.5 LEE
                      </span>
                    </div>
                  )}
                  <span className="inline-flex items-center gap-1 text-[10px] text-white/75">
                    <Music className="w-3 h-3 text-violet-300" /> {selectedSound}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <MorePostOptionsSheet
        open={moreOpen}
        settings={postSettings}
        onChange={setPostSettings}
        onClose={() => setMoreOpen(false)}
      />

      <DisclosureAdsModal
        open={disclosureOpen}
        settings={postSettings}
        onSave={setPostSettings}
        onClose={() => setDisclosureOpen(false)}
      />

      <VisibilityPickerSheet
        open={visibilityOpen}
        value={postSettings.visibility}
        onChange={(visibility) => setPostSettings({ ...postSettings, visibility })}
        onClose={() => setVisibilityOpen(false)}
      />
    </div>
  );
}
