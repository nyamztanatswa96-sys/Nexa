import { useId } from 'react';
import {
  Bell,
  Compass,
  Crown,
  Search,
  Settings,
  Sparkles,
  Store,
} from 'lucide-react';
import type { SubscriptionTier, ViewTab } from '../types/nexa';
import { formatCurrency } from '../utils/nexaLogic';
import { NexaLogo } from './NexaLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface NavigationShellProps {
  activeTab: ViewTab;
  onSelectTab: (tab: ViewTab) => void;
  cartCount: number;
  unreadAlerts: number;
  walletBalance: number;
  onOpenBag: () => void;
  onOpenSearch?: () => void;
  userName: string;
  userHandle: string;
  userAvatar?: string;
  subscriptionTier?: SubscriptionTier;
  isGuest?: boolean;
}

/* Signature Nexa sculpted duotone icons — zero TikTok look-alikes */
function WatchNavIcon({ active, className = 'w-[22px] h-[22px]' }: { active: boolean; className?: string }) {
  const gradId = useId();
  const innerId = useId();
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      {active ? (
        <>
          <defs>
            <linearGradient id={gradId} x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#a78bfa" />
              <stop offset="48%" stopColor="#7c3aed" />
              <stop offset="100%" stopColor="#c026d3" />
            </linearGradient>
            <linearGradient id={innerId} x1="8" y1="8" x2="17" y2="16" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
              <stop offset="100%" stopColor="#f3e8ff" stopOpacity="0.9" />
            </linearGradient>
          </defs>
          <rect x="2.5" y="4" width="19" height="16" rx="6" fill={`url(#${gradId})`} />
          <path d="M5.5 5.4h13" stroke="white" strokeOpacity="0.45" strokeWidth="1" strokeLinecap="round" />
          <path d="M10 9.1l5.2 2.9L10 14.9V9.1Z" fill={`url(#${innerId})`} />
        </>
      ) : (
        <>
          <rect x="3" y="4.5" width="18" height="15" rx="5.5" stroke="currentColor" strokeWidth="1.75" />
          <path d="M10.2 9.4l4.6 2.6-4.6 2.6V9.4Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

/* Sleek, minimal Nexa Create icon — flush, refined, distinctly NOT TikTok */
function CreateNavIcon({ active, compact = false }: { active: boolean; compact?: boolean }) {
  const gradId = useId();
  if (compact) {
    return (
      <svg viewBox="0 0 24 24" className="w-[21px] h-[21px]" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="4" y1="3" x2="20" y2="21" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#6366f1" />
          </linearGradient>
        </defs>
        <rect
          x="3"
          y="3"
          width="18"
          height="18"
          rx="6"
          fill={active ? `url(#${gradId})` : 'none'}
          stroke={active ? 'none' : 'currentColor'}
          strokeWidth="1.75"
        />
        <path
          d="M12 8.2v7.6M8.2 12h7.6"
          stroke={active ? '#ffffff' : 'currentColor'}
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center w-[38px] h-[28px] rounded-[10px] transition-all duration-150 ${
        active
          ? 'bg-gradient-to-b from-violet-500 to-indigo-600 shadow-[0_3px_10px_-2px_rgba(124,58,237,0.55),inset_0_1px_0_rgba(255,255,255,0.38)] scale-105'
          : 'bg-gradient-to-b from-violet-600 to-indigo-700/95 shadow-[0_2px_8px_-2px_rgba(99,102,241,0.4),inset_0_1px_0_rgba(255,255,255,0.28)] group-hover:from-violet-500 group-hover:to-indigo-600 group-active:scale-95'
      }`}
    >
      <svg viewBox="0 0 24 24" className="w-[15px] h-[15px]" fill="none" aria-hidden="true">
        <path
          d="M12 5.5v13M5.5 12h13"
          stroke="#ffffff"
          strokeWidth="2.35"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

function EarnNavIcon({ active, className = 'w-[22px] h-[22px]' }: { active: boolean; className?: string }) {
  const bodyId = useId();
  const coinId = useId();
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      {active ? (
        <>
          <defs>
            <linearGradient id={bodyId} x1="3" y1="6" x2="21" y2="20" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>
            <linearGradient id={coinId} x1="6" y1="3" x2="18" y2="8" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>
          <path d="M5.5 6.8L15.6 3.5a2.1 2.1 0 0 1 2.6 1.5l.5 1.8H5.5Z" fill={`url(#${coinId})`} />
          <rect x="2.6" y="6.6" width="18.8" height="13.8" rx="4.4" fill={`url(#${bodyId})`} />
          <path d="M5.5 7.9h13" stroke="white" strokeOpacity="0.38" strokeWidth="1" strokeLinecap="round" />
          <rect x="13.8" y="11" width="7.6" height="4.8" rx="2.4" fill="#064e3b" />
          <circle cx="16.4" cy="13.4" r="1.25" fill="#fde68a" />
        </>
      ) : (
        <>
          <path d="M6 6.8l9.2-2.6a1.9 1.9 0 0 1 2.3 1.4l.4 1.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <rect x="3" y="6.8" width="18" height="13" rx="3.8" stroke="currentColor" strokeWidth="1.75" />
          <path d="M14.6 11.2h6.4v4.2h-6.4a2.1 2.1 0 1 1 0-4.2Z" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="16.8" cy="13.3" r="0.95" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

function MarketNavIcon({ active, className = 'w-[22px] h-[22px]' }: { active: boolean; className?: string }) {
  const gradId = useId();
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      {active ? (
        <>
          <defs>
            <linearGradient id={gradId} x1="4" y1="7" x2="20" y2="21" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#c4b5fd" />
              <stop offset="35%" stopColor="#8b5cf6" />
              <stop offset="100%" stopColor="#5b21b6" />
            </linearGradient>
          </defs>
          <path d="M8.5 8.2V6.8a3.5 3.5 0 1 1 7 0v1.4" stroke="#a78bfa" strokeWidth="2.1" strokeLinecap="round" />
          <path
            d="M4.8 8h14.4l1.1 10.6a2.9 2.9 0 0 1-2.9 3.2H6.6a2.9 2.9 0 0 1-2.9-3.2L4.8 8Z"
            fill={`url(#${gradId})`}
          />
          <path d="M7.2 9.4h9.6" stroke="white" strokeOpacity="0.4" strokeWidth="1" strokeLinecap="round" />
          <path d="M9 12.6a3 3 0 0 0 6 0" stroke="white" strokeWidth="1.95" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M8.5 8.2V6.8a3.5 3.5 0 1 1 7 0v1.4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          <path
            d="M5.1 8.2h13.8l1 10a2.7 2.7 0 0 1-2.7 3H6.8a2.7 2.7 0 0 1-2.7-3l1-10Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M9.4 12.5a2.6 2.6 0 0 0 5.2 0" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

function ProfileNavIcon({
  active,
  avatarUrl,
  initials,
  className = 'w-[22px] h-[22px]',
}: {
  active: boolean;
  avatarUrl?: string;
  initials: string;
  className?: string;
}) {
  if (avatarUrl) {
    return (
      <span
        className={`block w-[25px] h-[25px] rounded-full overflow-hidden transition-all duration-200 ${
          active
            ? 'ring-2 ring-violet-400 ring-offset-2 ring-offset-white dark:ring-offset-[#0f1118] scale-105 shadow-[0_0_12px_rgba(139,92,246,0.55)]'
            : 'ring-1.5 ring-black/15 dark:ring-white/25 opacity-90'
        }`}
      >
        <img
          src={avatarUrl}
          alt={initials}
          className="w-full h-full object-cover object-top"
          referrerPolicy="no-referrer"
        />
      </span>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      {active ? (
        <>
          <circle cx="12" cy="8.2" r="4.1" fill="currentColor" />
          <path
            d="M4.2 19.6c0-3.6 3.5-5.9 7.8-5.9s7.8 2.3 7.8 5.9a1.4 1.4 0 0 1-1.4 1.4H5.6a1.4 1.4 0 0 1-1.4-1.4Z"
            fill="currentColor"
          />
        </>
      ) : (
        <>
          <circle cx="12" cy="8.2" r="3.7" stroke="currentColor" strokeWidth="1.75" />
          <path d="M4.8 19.5c0-3.3 3.2-5.3 7.2-5.3s7.2 2 7.2 5.3" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

const PRIMARY_TABS: Array<{ id: ViewTab; label: string }> = [
  { id: 'watch', label: 'Watch' },
  { id: 'create', label: 'Create' },
  { id: 'earn', label: 'Earn' },
  { id: 'market', label: 'Market' },
  { id: 'profile', label: 'Profile' },
];

export function DesktopSidebar({
  activeTab,
  onSelectTab,
  cartCount,
  unreadAlerts,
  walletBalance,
  onOpenBag,
  onOpenSearch,
  userName,
  userHandle,
  userAvatar,
  subscriptionTier = 'free',
  isGuest = false,
}: NavigationShellProps) {
  const initials = userName
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <aside
      className="hidden lg:flex flex-col sticky top-0 h-dvh w-[252px] xl:w-[268px] shrink-0 border-r border-black/[0.08] dark:border-white/[0.07] bg-white dark:bg-[#0c0e13] px-4 py-6 justify-between overflow-y-auto no-scrollbar"
      aria-label="Primary navigation"
    >
      <div className="space-y-5">
        <button
          type="button"
          onClick={() => onSelectTab('watch')}
          className="flex items-center px-2 cursor-pointer text-left"
        >
          <NexaLogo size="sm" showWordmark />
        </button>

        {onOpenSearch && (
          <button
            type="button"
            onClick={onOpenSearch}
            className="w-full h-10 px-3.5 rounded-2xl bg-slate-100 dark:bg-white/[0.05] hover:bg-slate-200/80 dark:hover:bg-white/[0.09] border border-black/[0.05] dark:border-white/[0.06] flex items-center gap-2.5 text-xs text-slate-500 dark:text-neutral-400 transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4 shrink-0" />
            <span className="truncate">Search creators, posts...</span>
          </button>
        )}

        <nav className="space-y-1">
          {PRIMARY_TABS.map(({ id, label }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-current={active ? 'page' : undefined}
                className={`group relative w-full flex items-center gap-3.5 px-3.5 h-11 rounded-2xl text-sm font-medium transition-all duration-150 cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-white/[0.11] dark:text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]'
                    : 'text-slate-600 dark:text-neutral-400 hover:bg-black/[0.04] dark:hover:bg-white/[0.05] hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className="flex items-center justify-center w-6 h-6 shrink-0">
                  {id === 'watch' && <WatchNavIcon active={active} className="w-[21px] h-[21px]" />}
                  {id === 'create' && <CreateNavIcon active={active} compact />}
                  {id === 'earn' && <EarnNavIcon active={active} className="w-[21px] h-[21px]" />}
                  {id === 'market' && <MarketNavIcon active={active} className="w-[21px] h-[21px]" />}
                  {id === 'profile' && (
                    <ProfileNavIcon active={active} avatarUrl={userAvatar} initials={initials} className="w-[21px] h-[21px]" />
                  )}
                </span>
                <span className={active ? 'font-semibold' : ''}>{label}</span>
                {id === 'earn' && !isGuest && (
                  <span
                    className={`ml-auto text-xs font-mono-num ${
                      active ? 'text-emerald-300' : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {formatCurrency(walletBalance)}
                  </span>
                )}
              </button>
            );
          })}

          <div className="my-3.5 border-t border-black/[0.07] dark:border-white/[0.07]" />

          <button
            type="button"
            onClick={() => onSelectTab('discover')}
            aria-current={activeTab === 'discover' ? 'page' : undefined}
            className={`w-full flex items-center gap-3.5 px-3.5 h-11 rounded-2xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'discover'
                ? 'bg-slate-900 text-white dark:bg-white/[0.11] dark:text-white'
                : 'text-slate-600 dark:text-neutral-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.05] hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Compass className="w-[18px] h-[18px] shrink-0" />
            <span>Discover & Music</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('ai')}
            aria-current={activeTab === 'ai' ? 'page' : undefined}
            className={`w-full flex items-center gap-3.5 px-3.5 h-11 rounded-2xl text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'ai'
                ? 'bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 text-white shadow-[0_8px_22px_-6px_rgba(124,58,237,0.6)]'
                : 'text-slate-600 dark:text-neutral-300 hover:bg-violet-500/10 hover:text-violet-700 dark:hover:text-violet-300'
            }`}
          >
            <Sparkles className="w-[18px] h-[18px] shrink-0" />
            <span className="font-semibold">Nexa AI</span>
            <span
              className={`ml-auto text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md ${
                activeTab === 'ai' ? 'bg-white/20 text-white' : 'bg-violet-500/15 text-violet-600 dark:text-violet-300'
              }`}
            >
              Live
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('pro')}
            aria-current={activeTab === 'pro' ? 'page' : undefined}
            className={`w-full flex items-center gap-3.5 px-3.5 h-11 rounded-2xl text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'pro'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-[0_8px_20px_-6px_rgba(245,158,11,0.55)]'
                : 'text-slate-600 dark:text-neutral-300 hover:bg-amber-500/10 hover:text-amber-700 dark:hover:text-amber-300'
            }`}
          >
            <Crown className="w-[18px] h-[18px] shrink-0" />
            <span>Monetize & Pro</span>
            {subscriptionTier !== 'free' && (
              <span className="ml-auto text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-md bg-amber-400/20 text-amber-600 dark:text-amber-300">
                {subscriptionTier}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('alerts')}
            aria-current={activeTab === 'alerts' ? 'page' : undefined}
            className={`w-full flex items-center gap-3.5 px-3.5 h-11 rounded-2xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'alerts'
                ? 'bg-slate-900 text-white dark:bg-white/[0.11] dark:text-white'
                : 'text-slate-600 dark:text-neutral-400 hover:bg-black/[0.04] dark:hover:bg-white/[0.05] hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Bell className="w-[18px] h-[18px] shrink-0" />
            <span>Inbox</span>
            {!isGuest && unreadAlerts > 0 && (
              <span className="ml-auto min-w-[20px] h-5 px-1.5 rounded-full bg-rose-600 text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
                {unreadAlerts}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('ads')}
            aria-current={activeTab === 'ads' ? 'page' : undefined}
            className={`w-full flex items-center gap-3.5 px-3.5 h-11 rounded-2xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'ads'
                ? 'bg-violet-600 text-white shadow-[0_8px_20px_-6px_rgba(124,58,237,0.65)]'
                : 'text-slate-600 dark:text-neutral-400 hover:bg-black/[0.04] dark:hover:bg-white/[0.05] hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Store className="w-[18px] h-[18px] shrink-0" />
            <span>Nexa Shop</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('settings')}
            aria-current={activeTab === 'settings' ? 'page' : undefined}
            className={`w-full flex items-center gap-3.5 px-3.5 h-11 rounded-2xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'settings'
                ? 'bg-slate-900 text-white dark:bg-white/[0.11] dark:text-white'
                : 'text-slate-600 dark:text-neutral-400 hover:bg-black/[0.04] dark:hover:bg-white/[0.05] hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Settings className="w-[18px] h-[18px] shrink-0" />
            <span>Settings</span>
          </button>
        </nav>
      </div>

      <div className="space-y-2.5 pt-4">
        <PWAInstallButton compact />
        <button
          type="button"
          onClick={onOpenBag}
          className="w-full flex items-center justify-between px-4 h-11 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold shadow-[0_8px_20px_-8px_rgba(99,102,241,0.55)] transition-all cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <MarketNavIcon active className="w-4 h-4" />
            <span>My Bag</span>
          </span>
          <span className="font-mono-num text-xs bg-black/25 px-2 py-0.5 rounded-lg">
            {isGuest ? 0 : cartCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('profile')}
          className="w-full flex items-center gap-3 p-2.5 rounded-2xl hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors cursor-pointer text-left"
        >
          {userAvatar ? (
            <img
              src={userAvatar}
              alt={userName}
              className="w-9 h-9 rounded-full object-cover object-top ring-1 ring-black/10 dark:ring-white/20 shrink-0"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-violet-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
              {initials}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{userName}</p>
              {isGuest && (
                <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-500 shrink-0">
                  Guest
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-neutral-400 truncate">{userHandle}</p>
          </div>
        </button>
      </div>
    </aside>
  );
}

/* Realistic sculpted floating obsidian glass mobile dock with raised Nexa Crystal Create Orb */
export function MobileBottomNav({
  activeTab,
  onSelectTab,
  unreadAlerts,
  userAvatar,
  userName = 'U',
  isGuest = false,
}: Pick<NavigationShellProps, 'activeTab' | 'onSelectTab' | 'unreadAlerts' | 'userAvatar' | 'isGuest'> & {
  userName?: string;
}) {
  const initials = userName
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 pointer-events-none px-3 pb-[max(10px,env(safe-area-inset-bottom))]"
      role="region"
      aria-label="Bottom navigation dock"
    >
      <nav
        className="pointer-events-auto relative mx-auto max-w-[460px] h-[68px] rounded-[28px] grid grid-cols-5 items-center px-1.5 bg-white/92 dark:bg-[#0d0f16]/92 backdrop-blur-2xl border border-black/[0.08] dark:border-white/[0.14] shadow-[0_18px_42px_-12px_rgba(0,0,0,0.62),0_4px_14px_-2px_rgba(0,0,0,0.34),inset_0_1px_0_rgba(255,255,255,0.28)]"
        aria-label="Mobile navigation"
      >
        {/* Top specular glass sheen */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/55 to-transparent"
        />
        {/* Bottom inner reflection */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 bottom-0 h-px bg-gradient-to-r from-transparent via-violet-400/30 to-transparent"
        />

        {PRIMARY_TABS.map(({ id, label }) => {
          const active =
            activeTab === id ||
            (id === 'profile' &&
              (activeTab === 'settings' ||
                activeTab === 'alerts' ||
                activeTab === 'pro' ||
                activeTab === 'ai' ||
                activeTab === 'discover'));
          const isCreate = id === 'create';

          if (isCreate) {
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-label="Create"
                aria-current={active ? 'page' : undefined}
                className="group relative flex flex-col items-center justify-center h-[54px] rounded-[20px] transition-all duration-150 cursor-pointer"
              >
                <div className="flex items-center justify-center h-[24px]">
                  <CreateNavIcon active={active} />
                </div>
                <span
                  className={`text-[10px] leading-none mt-1.5 tracking-tight transition-colors ${
                    active ? 'font-bold text-slate-950 dark:text-white' : 'font-medium text-slate-500 dark:text-neutral-400'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          }

          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={active ? 'page' : undefined}
              className={`group relative flex flex-col items-center justify-center h-[54px] rounded-[20px] transition-all duration-200 cursor-pointer ${
                active
                  ? 'text-slate-950 dark:text-white'
                  : 'text-slate-500 dark:text-neutral-400 hover:text-slate-800 dark:hover:text-neutral-200'
              }`}
            >
              {/* Recessed glass active well */}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-1.5 inset-y-0.5 rounded-[18px] bg-gradient-to-b from-black/[0.08] to-black/[0.04] dark:from-white/[0.14] dark:to-white/[0.05] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_2px_8px_rgba(0,0,0,0.18)]"
                />
              )}

              <div className="relative z-10 flex items-center justify-center transition-transform duration-150 group-active:scale-90">
                {id === 'watch' && <WatchNavIcon active={active} />}
                {id === 'earn' && <EarnNavIcon active={active} />}
                {id === 'market' && <MarketNavIcon active={active} />}
                {id === 'profile' && (
                  <ProfileNavIcon active={active} avatarUrl={userAvatar} initials={initials} />
                )}

                {id === 'profile' && !isGuest && unreadAlerts > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[9.5px] font-bold flex items-center justify-center tabular-nums shadow-sm ring-1.5 ring-white dark:ring-[#0d0f16]">
                    {unreadAlerts > 9 ? '9+' : unreadAlerts}
                  </span>
                )}
              </div>

              <span
                className={`relative z-10 text-[10px] leading-none mt-1.5 tracking-tight transition-all ${
                  active ? 'font-bold' : 'font-medium'
                }`}
              >
                {label}
              </span>

              {active && (
                <span
                  aria-hidden="true"
                  className={`absolute bottom-[3px] w-4 h-[2.5px] rounded-full ${
                    id === 'earn'
                      ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]'
                      : 'bg-violet-500 shadow-[0_0_8px_rgba(139,92,246,0.9)]'
                  }`}
                />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
