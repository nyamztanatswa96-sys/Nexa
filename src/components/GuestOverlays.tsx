import { useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Crown,
  Lock,
  PlayCircle,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';

export function GuestPreviewBanner({
  onSignIn,
  onOpenTutorial,
}: {
  onSignIn: () => void;
  onOpenTutorial: () => void;
}) {
  return (
    <div
      role="status"
      className="shrink-0 w-full z-30 bg-gradient-to-r from-[#1c152b] via-[#171225] to-[#1c152b] border-b border-amber-400/25 text-white px-3.5 py-1.5 flex items-center justify-between gap-2"
    >
      <div className="flex items-center gap-2 min-w-0">
        <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span className="text-[11.5px] font-semibold truncate">Guest Preview — Features locked</span>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenTutorial}
          className="h-7 px-3 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-semibold cursor-pointer"
        >
          Tour
        </button>
        <button
          type="button"
          onClick={onSignIn}
          className="h-7 px-3.5 rounded-full bg-amber-400 hover:bg-amber-300 text-[#0c0d10] text-[11px] font-bold cursor-pointer"
        >
          Sign In
        </button>
      </div>
    </div>
  );
}

export function AuthGateModal({
  open,
  actionLabel,
  onClose,
  onGoSignIn,
  onGoSignUp,
  onOpenTutorial,
}: {
  open: boolean;
  actionLabel: string;
  onClose: () => void;
  onGoSignIn: () => void;
  onGoSignUp: () => void;
  onOpenTutorial: () => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Sign in required"
    >
      <div className="w-full max-w-sm rounded-3xl bg-[#13151e] border border-white/12 text-white p-6 space-y-5 shadow-2xl animate-slide-up">
        <div className="flex items-start justify-between">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/30 text-amber-400 flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1.5">
          <h2 className="font-display text-xl font-bold tracking-tight">Sign in to unlock Nexa</h2>
          <p className="text-xs leading-relaxed text-neutral-400">
            You are browsing as a Guest with preview-only access. Sign in or create a private account to{' '}
            <strong className="text-white">{actionLabel}</strong>.
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onGoSignIn}
            className="w-full h-11 rounded-full bg-violet-600 hover:bg-violet-500 text-white text-sm font-bold cursor-pointer"
          >
            Sign In to Your Account
          </button>
          <button
            type="button"
            onClick={onGoSignUp}
            className="w-full h-11 rounded-full bg-white text-[#0c0d10] hover:bg-neutral-200 text-sm font-bold cursor-pointer"
          >
            Create Free Account
          </button>
          <button
            type="button"
            onClick={onOpenTutorial}
            className="w-full h-9 rounded-full text-xs text-neutral-300 hover:text-white cursor-pointer"
          >
            View Welcome Tutorial
          </button>
        </div>
      </div>
    </div>
  );
}

const TUTORIAL_SLIDES = [
  {
    icon: PlayCircle,
    color: 'from-violet-600 to-indigo-600',
    title: 'Watch & Auto-Scroll',
    body: 'Discover creator reels, sports highlights, and shoppable drops. Turn on Auto-Scroll to sit back hands-free while every view earns rewards.',
  },
  {
    icon: Camera,
    color: 'from-indigo-600 to-purple-600',
    title: 'Nexa Crystal Camera',
    body: 'Record real video, snap filtered photos, flip front/rear lenses, use countdown timers, or upload from your gallery — then tag products right on your post.',
  },
  {
    icon: Sparkles,
    color: 'from-purple-600 to-fuchsia-600',
    title: 'Built-In Nexa AI',
    body: 'Chat like ChatGPT right inside Nexa. Write viral scripts, brainstorm captions, ask coding or homework questions, and plan your creator growth.',
  },
  {
    icon: ShoppingBag,
    color: 'from-emerald-600 to-teal-600',
    title: 'Market, Nexa Shop & Inbox',
    body: 'Order fashion and flagship tech with EcoCash, Card, or LEE Pay. Chat with sellers, make audio/video calls, and track orders inside your Inbox.',
  },
  {
    icon: Crown,
    color: 'from-amber-500 to-orange-500',
    title: 'Monetize & Go Pro',
    body: 'Upgrade to Nexa Creator or Elite Studio to unlock 2×–5× earning multipliers, Ad Revenue Share, Fan Memberships, and paid Brand Sponsorships.',
  },
];

export function WelcomeTutorialModal({
  open,
  onClose,
  onSignIn,
}: {
  open: boolean;
  onClose: () => void;
  onSignIn: () => void;
}) {
  const [idx, setIdx] = useState(0);
  if (!open) return null;

  const slide = TUTORIAL_SLIDES[idx];
  const Icon = slide.icon;
  const isLast = idx === TUTORIAL_SLIDES.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Welcome tutorial"
    >
      <div className="w-full max-w-md rounded-3xl bg-[#13151e] border border-white/12 text-white overflow-hidden shadow-2xl animate-slide-up">
        <div className={`relative h-44 bg-gradient-to-br ${slide.color} flex items-center justify-center`}>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tutorial"
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-black/30 hover:bg-black/50 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="w-18 h-18 rounded-[22px] bg-white/18 backdrop-blur-md border border-white/25 flex items-center justify-center shadow-2xl">
            <Icon className="w-9 h-9 text-white" />
          </div>
          <span className="absolute bottom-3 px-3 py-1 rounded-full bg-black/30 text-[10.5px] font-bold tracking-wide uppercase">
            Tour {idx + 1} / {TUTORIAL_SLIDES.length}
          </span>
        </div>

        <div className="p-6 space-y-5">
          <div className="space-y-1.5 text-center">
            <h2 className="font-display text-xl font-bold">{slide.title}</h2>
            <p className="text-sm text-neutral-300 leading-relaxed">{slide.body}</p>
          </div>

          <div className="flex justify-center gap-1.5">
            {TUTORIAL_SLIDES.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Go to slide ${i + 1}`}
                onClick={() => setIdx(i)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  i === idx ? 'w-7 bg-violet-400' : 'w-2 bg-white/25'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => setIdx((i) => Math.max(0, i - 1))}
              aria-label="Previous slide"
              className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-35 flex items-center justify-center cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            {isLast ? (
              <button
                type="button"
                onClick={onSignIn}
                className="flex-1 h-11 rounded-full bg-violet-600 hover:bg-violet-500 text-white text-sm font-bold cursor-pointer"
              >
                Sign In to Get Started
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIdx((i) => Math.min(TUTORIAL_SLIDES.length - 1, i + 1))}
                className="flex-1 h-11 rounded-full bg-white text-[#0c0d10] hover:bg-neutral-200 text-sm font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
