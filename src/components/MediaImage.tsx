import { useState } from 'react';
import { Eye, ImageOff, ShieldAlert } from 'lucide-react';

interface MediaImageProps {
  src: string;
  alt: string;
  className?: string;
  objectPosition?: string;
  fallbackLabel?: string;
  sensitive?: boolean;
  sensitiveReason?: string;
  priority?: boolean;
  showHdBadge?: boolean;
}

export function MediaImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  objectPosition,
  fallbackLabel,
  sensitive = false,
  sensitiveReason = 'Protected content preview',
  priority = false,
  showHdBadge = false,
}: MediaImageProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const isPositioned = /\b(absolute|fixed)\b/.test(className);
  const wrapperPosition = isPositioned ? 'absolute inset-0 overflow-hidden' : 'relative w-full h-full overflow-hidden';

  if (failed || !src) {
    return (
      <div
        className={`${wrapperPosition} flex flex-col items-center justify-center bg-gradient-to-br from-neutral-800 to-neutral-900 text-neutral-300 p-4 text-center`}
        role="img"
        aria-label={alt}
      >
        <ImageOff className="w-6 h-6 opacity-60 mb-1.5" />
        <span className="text-xs font-medium opacity-80 line-clamp-2">
          {fallbackLabel ?? alt}
        </span>
      </div>
    );
  }

  const isBlurred = sensitive && !revealed;

  return (
    <div className={wrapperPosition}>
      {!loaded && !isBlurred && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-neutral-200 via-neutral-100 to-neutral-200 dark:from-white/[0.04] dark:via-white/[0.1] dark:to-white/[0.04] animate-pulse"
        />
      )}

      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`${className} transition-[opacity,filter,transform] duration-300 ${
          loaded ? 'opacity-100' : 'opacity-0'
        } ${isBlurred ? 'blur-2xl scale-105' : ''}`}
        style={objectPosition ? { objectPosition } : undefined}
      />

      {showHdBadge && loaded && !isBlurred && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/55 backdrop-blur-sm text-[9px] font-mono-num font-bold tracking-wider text-white/90"
        >
          HD
        </span>
      )}

      {isBlurred && (
        <div className="absolute inset-0 bg-black/55 backdrop-blur-sm flex flex-col items-center justify-center text-center p-4 text-white gap-2">
          <ShieldAlert className="w-6 h-6 text-amber-400" />
          <p className="text-xs font-semibold leading-snug max-w-[180px]">{sensitiveReason}</p>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setRevealed(true);
            }}
            className="h-8 px-3 rounded-lg bg-white text-slate-900 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-neutral-200"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>View Photo</span>
          </button>
        </div>
      )}
    </div>
  );
}
