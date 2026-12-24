const NEXA_LOGO_SRC = '/nexa-logo.png';

interface NexaLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showWordmark?: boolean;
  showTagline?: boolean;
  wordmarkClassName?: string;
}

const SIZE_MAP = {
  xs: 'w-7 h-7 rounded-[9px]',
  sm: 'w-9 h-9 rounded-[11px]',
  md: 'w-11 h-11 rounded-[14px]',
  lg: 'w-16 h-16 rounded-[20px]',
  xl: 'w-20 h-20 rounded-[24px]',
} as const;

export function NexaLogo({
  size = 'sm',
  showWordmark = false,
  showTagline = false,
  wordmarkClassName = 'text-slate-900 dark:text-white',
}: NexaLogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`${SIZE_MAP[size]} overflow-hidden shrink-0 inline-flex items-center justify-center bg-[#0d0724] ring-1 ring-violet-300/35 shadow-[0_6px_18px_-6px_rgba(124,58,237,0.65)]`}
      >
        <img
          src={NEXA_LOGO_SRC}
          alt="Nexa logo"
          className="w-full h-full object-cover"
        />
      </span>
      {showWordmark && (
        <span className="flex flex-col leading-none text-left">
          <span className={`font-display text-[22px] font-extrabold tracking-tight ${wordmarkClassName}`}>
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
