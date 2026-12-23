const NEXA_LOGO_SRC = '/src/assets/images/nexa_app_logo_1798048008093.jpg';

interface NexaLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showWordmark?: boolean;
  showTagline?: boolean;
  wordmarkClassName?: string;
}

const SIZE_MAP = {
  xs: 'w-7 h-7 rounded-lg',
  sm: 'w-9 h-9 rounded-xl',
  md: 'w-11 h-11 rounded-2xl',
  lg: 'w-16 h-16 rounded-[18px]',
  xl: 'w-20 h-20 rounded-3xl',
} as const;

export function NexaLogo({
  size = 'sm',
  showWordmark = false,
  showTagline = false,
  wordmarkClassName = 'text-slate-900 dark:text-white',
}: NexaLogoProps) {
  return (
    <span className="inline-flex items-center gap-3 select-none">
      <span
        className={`${SIZE_MAP[size]} overflow-hidden shrink-0 inline-flex items-center justify-center bg-[#07060d] ring-1 ring-violet-400/35 shadow-lg shadow-violet-950/40`}
      >
        <img
          src={NEXA_LOGO_SRC}
          alt="Nexa logo"
          className="w-full h-full object-cover scale-110"
        />
      </span>
      {showWordmark && (
        <span className="flex flex-col leading-none text-left">
          <span className={`font-display text-2xl font-bold tracking-tight ${wordmarkClassName}`}>
            Nexa
          </span>
          {showTagline && (
            <span className="text-[11px] font-medium tracking-wide text-violet-300/90 mt-1">
              Create · Connect · Earn
            </span>
          )}
        </span>
      )}
    </span>
  );
}
