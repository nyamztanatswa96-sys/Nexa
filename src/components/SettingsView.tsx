import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Calendar,
  ChevronRight,
  ChevronsDown,
  Cloud,
  Compass,
  CreditCard,
  Crown,
  Database,
  Download,
  FileText,
  Globe,
  HardDrive,
  HelpCircle,
  Heart,
  Info,
  Layers,
  Link2,
  Lock,
  LogOut,
  Megaphone,
  Mic,
  Moon,
  Palette,
  Search,
  Shield,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Store,
  User,
  Volume2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type { AccentTheme, NexaSettings, SubscriptionTier, UserAccount } from '../types/nexa';
import { filterSettingsItems } from '../utils/nexaLogic';
import { NexaLogo } from './NexaLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  user: UserAccount;
  settings: NexaSettings;
  isOnline: boolean;
  effectiveType: string;
  firebaseConnected: boolean;
  firebaseEmail: string | null;
  lastCloudSync?: string;
  deviceId?: string;
  isGuest?: boolean;
  subscriptionTier?: SubscriptionTier;
  onSyncNow: () => Promise<void>;
  onOpenAdsShop: () => void;
  onOpenPro?: () => void;
  onOpenAi?: () => void;
  onOpenDiscover?: (subTab: 'music' | 'ads' | 'gallery' | 'updates' | 'guidelines') => void;
  onBack: () => void;
  onUpdateSettings: (partial: Partial<NexaSettings>) => void;
  onOpenProfile: () => void;
  onExportBackup: () => void;
  onClearCache: () => void;
  onSignOut: () => void;
}

interface SettingRowDef {
  id: string;
  section: string;
  label: string;
  icon: typeof User;
  keywords: string;
  value?: string;
  toggleKey?: keyof Pick<
    NexaSettings,
    | 'darkMode'
    | 'autoScroll'
    | 'notificationsEnabled'
    | 'soundsEnabled'
    | 'remindersEnabled'
    | 'eventsEnabled'
    | 'twoFactorEnabled'
    | 'privateProfile'
    | 'dataSaver'
  >;
}

const SECTION_ORDER = [
  'Account',
  'Personalization',
  'Notifications & Activity',
  'Data & Storage',
  'Accessibility & Advanced',
];

function Switch({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      className={`relative w-12 h-7 rounded-full transition-colors cursor-pointer shrink-0 ${
        checked ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-neutral-700'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow-sm transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export function SettingsView({
  user,
  settings,
  isOnline,
  effectiveType,
  firebaseConnected,
  firebaseEmail,
  lastCloudSync,
  deviceId = 'NXD-LOCAL',
  isGuest = false,
  subscriptionTier = 'free',
  onSyncNow,
  onOpenAdsShop,
  onOpenPro,
  onOpenAi,
  onOpenDiscover,
  onBack,
  onUpdateSettings,
  onOpenProfile,
  onExportBackup,
  onClearCache,
  onSignOut,
}: SettingsViewProps) {
  const [query, setQuery] = useState('');
  const [activeSheet, setActiveSheet] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => setStatusMessage(null), 2400);
  };

  const rows: SettingRowDef[] = useMemo(
    () => [
      // Account
      { id: 'profile', section: 'Account', label: 'Profile & Accounts', icon: User, keywords: 'name handle avatar bio category' },
      { id: 'pro-plan', section: 'Account', label: 'Monetize & Nexa Pro', icon: Crown, keywords: 'subscription upgrade creator elite monetization ad share', value: subscriptionTier },
      { id: 'nexa-ai', section: 'Account', label: 'Nexa AI Assistant', icon: Sparkles, keywords: 'ai chat assistant gpt gemini' },
      { id: 'security', section: 'Account', label: 'Security', icon: ShieldCheck, keywords: '2fa password login verification device', toggleKey: 'twoFactorEnabled' },
      { id: 'privacy', section: 'Account', label: 'Privacy & Security', icon: Lock, keywords: 'private profile visibility data', toggleKey: 'privateProfile' },
      { id: 'billing', section: 'Account', label: 'Payments & Subscriptions', icon: CreditCard, keywords: 'card ecocash payment payout plan', value: settings.connectedWallet },
      { id: 'business-tools', section: 'Account', label: 'Business Tools (Nexa Shop)', icon: Store, keywords: 'shop ads store storefront seller' },
      { id: 'ads-promotions', section: 'Account', label: 'Ads & Promotions', icon: Megaphone, keywords: 'boost campaign promote reach' },

      // Personalization
      { id: 'darkMode', section: 'Personalization', label: 'Dark Mode', icon: Moon, keywords: 'theme light dark obsidian', toggleKey: 'darkMode' },
      { id: 'autoScroll', section: 'Personalization', label: 'Auto-Scroll Reels', icon: ChevronsDown, keywords: 'auto scroll hands free watch feed next', toggleKey: 'autoScroll' },
      { id: 'appearance', section: 'Personalization', label: 'Appearance', icon: Palette, keywords: 'accent color theme style', value: settings.accentTheme },
      { id: 'language', section: 'Personalization', label: 'Language', icon: Globe, keywords: 'locale english spanish french', value: settings.language },
      { id: 'themes', section: 'Personalization', label: 'Themes Organize', icon: Layers, keywords: 'layout organize categories feed' },

      // Notifications & Activity
      { id: 'notifications', section: 'Notifications & Activity', label: 'Notifications', icon: Bell, keywords: 'push alerts badge', toggleKey: 'notificationsEnabled' },
      { id: 'sounds', section: 'Notifications & Activity', label: 'Sounds', icon: Volume2, keywords: 'audio mute volume reel', toggleKey: 'soundsEnabled' },
      { id: 'reminders', section: 'Notifications & Activity', label: 'Reminders', icon: Calendar, keywords: 'daily streak earn', toggleKey: 'remindersEnabled' },
      { id: 'events', section: 'Notifications & Activity', label: 'Events', icon: Calendar, keywords: 'drops live spotlight', toggleKey: 'eventsEnabled' },

      // Data & Storage
      { id: 'storage', section: 'Data & Storage', label: 'Data & Storage', icon: HardDrive, keywords: 'cache clear disk saver', toggleKey: 'dataSaver' },
      { id: 'backup', section: 'Data & Storage', label: 'Backup & Restore', icon: Database, keywords: 'export json save restore' },
      { id: 'connections', section: 'Data & Storage', label: 'Connections', icon: Link2, keywords: 'wallet social linked apps' },
      { id: 'manage-content', section: 'Data & Storage', label: 'Manage Content', icon: Sliders, keywords: 'reels drafts categories' },

      // Accessibility & Advanced
      { id: 'discover-hub', section: 'Accessibility & Advanced', label: 'Viral Music, Ads & Pictures', icon: Compass, keywords: 'music tiktok restart justin99 lekunye ads pictures gallery' },
      { id: 'whats-new', section: 'Accessibility & Advanced', label: "What's New & Updates", icon: Sparkles, keywords: 'changelog version updates upgrades v3.4', value: 'v3.4' },
      { id: 'guidelines', section: 'Accessibility & Advanced', label: 'Community Guidelines', icon: ShieldCheck, keywords: 'rules safety policy music copyright report' },
      { id: 'help', section: 'Accessibility & Advanced', label: 'Help & Feedback', icon: HelpCircle, keywords: 'support contact bug' },
      { id: 'permissions', section: 'Accessibility & Advanced', label: 'Permissions', icon: Shield, keywords: 'camera ar notifications access' },
      { id: 'about', section: 'Accessibility & Advanced', label: 'About', icon: Info, keywords: 'nexa version info' },
      { id: 'terms', section: 'Accessibility & Advanced', label: 'Terms & Service', icon: FileText, keywords: 'policy legal privacy' },
      { id: 'support-us', section: 'Accessibility & Advanced', label: 'Support Us', icon: Heart, keywords: 'rate share review' },
    ],
    [settings, subscriptionTier]
  );

  const filteredRows = filterSettingsItems(rows, query);

  const handleRowClick = (row: SettingRowDef) => {
    if (row.toggleKey) {
      onUpdateSettings({ [row.toggleKey]: !settings[row.toggleKey] } as Partial<NexaSettings>);
      return;
    }
    if (row.id === 'profile') {
      onOpenProfile();
      return;
    }
    if (row.id === 'pro-plan' && onOpenPro) {
      onOpenPro();
      return;
    }
    if (row.id === 'nexa-ai' && onOpenAi) {
      onOpenAi();
      return;
    }
    if (row.id === 'backup') {
      onExportBackup();
      showToast('Backup exported to JSON.');
      return;
    }
    if (row.id === 'manage-content') {
      onOpenProfile();
      return;
    }
    if (row.id === 'business-tools') {
      onOpenAdsShop();
      return;
    }
    if (row.id === 'discover-hub' && onOpenDiscover) {
      onOpenDiscover('music');
      return;
    }
    if (row.id === 'whats-new' && onOpenDiscover) {
      onOpenDiscover('updates');
      return;
    }
    if (row.id === 'guidelines' && onOpenDiscover) {
      onOpenDiscover('guidelines');
      return;
    }
    if (row.id === 'ads-promotions' && onOpenDiscover) {
      onOpenDiscover('ads');
      return;
    }
    setActiveSheet(row.id);
  };

  return (
    <div className="flex-1 min-h-dvh pb-20 lg:pb-12 bg-slate-50 dark:bg-[#0e141a] text-slate-900 dark:text-white overflow-y-auto transition-colors">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Top Header matching Image 4 */}
        <header className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back from settings"
            className="w-10 h-10 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.08] flex items-center justify-center transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight">Settings</h1>
        </header>

        {/* User Profile Header Row matching both new mockups */}
        <button
          type="button"
          onClick={onOpenProfile}
          className="w-full flex items-center gap-3.5 p-4 rounded-2xl bg-white dark:bg-[#141b22] border border-black/[0.07] dark:border-white/[0.06] hover:border-violet-500/35 transition-colors text-left cursor-pointer"
        >
          <div className="w-12 h-12 rounded-full overflow-hidden ring-2 ring-violet-500/40 shrink-0">
            <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-display text-base font-bold truncate">{user.name}</p>
            <p className="text-xs text-slate-500 dark:text-neutral-400 truncate">
              {user.handle} · View your profile
            </p>
          </div>
          <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
        </button>

        {/* Live Internet/Data + Firebase Cloud Sync Status Card */}
        <div className="rounded-2xl bg-white dark:bg-[#141b22] border border-black/[0.07] dark:border-white/[0.06] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              {isOnline ? (
                <Wifi className="w-4 h-4 text-emerald-500" />
              ) : (
                <WifiOff className="w-4 h-4 text-amber-500" />
              )}
              <div>
                <p className="text-sm font-semibold">
                  {isOnline ? `Connected (${effectiveType.toUpperCase()})` : 'Offline — Using Cached Data'}
                </p>
                <p className="text-xs text-slate-500 dark:text-neutral-400 flex items-center gap-1.5">
                  <Cloud className="w-3 h-3" />
                  <span>
                    {firebaseEmail
                      ? `Firebase synced · ${firebaseEmail}${lastCloudSync ? ` (${lastCloudSync})` : ''}`
                      : firebaseConnected
                        ? 'Firebase ready — sign in with Google to cloud sync'
                        : 'Firebase cloud standby'}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {firebaseEmail && (
                <button
                  type="button"
                  disabled={syncing || !isOnline}
                  onClick={async () => {
                    setSyncing(true);
                    await onSyncNow();
                    setSyncing(false);
                    showToast('Synced your profile to Firebase Cloud!');
                  }}
                  className="h-9 px-3.5 rounded-full bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                >
                  {syncing ? 'Syncing...' : 'Sync Now'}
                </button>
              )}
              <PWAInstallButton />
            </div>
          </div>

          <div className="pt-2.5 border-t border-black/[0.06] dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-neutral-400">
            <span className="inline-flex items-center gap-1.5 font-mono-num">
              <Smartphone className="w-3.5 h-3.5 text-violet-500" />
              <span>Device ID: {deviceId}</span>
            </span>
            <span className={isGuest ? 'text-amber-500 font-semibold' : 'text-emerald-600 dark:text-emerald-400 font-semibold'}>
              {isGuest ? 'Guest Preview (Locked)' : 'Isolated Private Account'}
            </span>
          </div>
        </div>

        {/* Search Input with Mic matching Image 4 */}
        <div className="flex items-center gap-2.5 h-12 px-4 rounded-xl bg-white dark:bg-[#171f27] border border-black/[0.08] dark:border-white/[0.07]">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            aria-label="Search settings"
            className="flex-1 bg-transparent text-sm focus:outline-none placeholder:text-slate-400"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => showToast('Voice search ready on mobile devices.')}
              aria-label="Voice search"
              className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            >
              <Mic className="w-4 h-4" />
            </button>
          )}
        </div>

        {statusMessage && (
          <div className="px-4 py-2.5 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
            {statusMessage}
          </div>
        )}

        {/* Grouped Sections matching Image 4 cleanly */}
        {SECTION_ORDER.map((sectionName) => {
          const sectionItems = filteredRows.filter((r) => r.section === sectionName);
          if (sectionItems.length === 0) return null;

          return (
            <section key={sectionName} className="space-y-2">
              <h2 className="font-display text-sm font-semibold text-slate-700 dark:text-neutral-200 px-1">
                {sectionName}
              </h2>
              <div className="rounded-2xl bg-white dark:bg-[#141b22] border border-black/[0.07] dark:border-white/[0.06] divide-y divide-black/[0.06] dark:divide-white/[0.06] overflow-hidden">
                {sectionItems.map((row) => {
                  const Icon = row.icon;
                  const isToggle = Boolean(row.toggleKey);
                  const checked = row.toggleKey ? Boolean(settings[row.toggleKey]) : false;

                  if (isToggle && row.toggleKey) {
                    return (
                      <div
                        key={row.id}
                        className="w-full flex items-center gap-3.5 px-4 h-[54px] hover:bg-black/[0.025] dark:hover:bg-white/[0.04] transition-colors"
                      >
                        <Icon className="w-[18px] h-[18px] text-slate-600 dark:text-neutral-300 shrink-0" />
                        <span className="text-[14px] font-medium flex-1 truncate">{row.label}</span>
                        <Switch
                          checked={checked}
                          label={row.label}
                          onChange={() =>
                            onUpdateSettings({
                              [row.toggleKey!]: !settings[row.toggleKey!],
                            } as Partial<NexaSettings>)
                          }
                        />
                      </div>
                    );
                  }

                  return (
                    <button
                      key={row.id}
                      type="button"
                      onClick={() => handleRowClick(row)}
                      className="w-full flex items-center gap-3.5 px-4 h-[54px] hover:bg-black/[0.025] dark:hover:bg-white/[0.04] transition-colors cursor-pointer text-left"
                    >
                      <Icon className="w-[18px] h-[18px] text-slate-600 dark:text-neutral-300 shrink-0" />
                      <span className="text-[14px] font-medium flex-1 truncate">{row.label}</span>
                      {row.value && (
                        <span className="text-xs text-slate-500 dark:text-neutral-400 capitalize">
                          {row.value}
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}

        {filteredRows.length === 0 && (
          <p className="text-sm text-center text-slate-500 dark:text-neutral-400 py-10">
            No settings matched "{query}".
          </p>
        )}

        {/* Quick Storage Utility + Sign Out */}
        <div className="pt-2 space-y-2.5">
          <button
            type="button"
            onClick={() => {
              onClearCache();
              showToast('Temporary reel cache cleared.');
            }}
            className="w-full h-11 rounded-2xl bg-white dark:bg-[#141b22] border border-black/[0.07] dark:border-white/[0.06] text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Clear Cache & Free Space</span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="w-full h-12 rounded-2xl bg-rose-500/10 hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out ({user.email})</span>
          </button>
        </div>
      </div>

      {/* Contextual Settings Sub-Sheet */}
      {activeSheet && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setActiveSheet(null)} />
          <div className="relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#141b22] border border-black/[0.08] dark:border-white/[0.08] p-6 space-y-4 animate-slide-up">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold capitalize">
                {rows.find((r) => r.id === activeSheet)?.label ?? 'Setting'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveSheet(null)}
                aria-label="Close modal"
                className="w-8 h-8 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeSheet === 'language' ? (
              <div className="space-y-2">
                {(['English', 'Spanish', 'French'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => {
                      onUpdateSettings({ language: lang });
                      setActiveSheet(null);
                      showToast(`Language updated to ${lang}.`);
                    }}
                    className={`w-full h-11 px-4 rounded-xl text-sm font-medium text-left flex items-center justify-between cursor-pointer ${
                      settings.language === lang
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-[#0c0d10]'
                        : 'bg-slate-100 dark:bg-white/[0.06]'
                    }`}
                  >
                    <span>{lang}</span>
                    {settings.language === lang && <span className="text-xs">Active</span>}
                  </button>
                ))}
              </div>
            ) : activeSheet === 'appearance' ? (
              <div className="grid grid-cols-2 gap-2.5">
                {(['crimson', 'obsidian', 'emerald', 'amber'] as AccentTheme[]).map((theme) => (
                  <button
                    key={theme}
                    type="button"
                    onClick={() => {
                      onUpdateSettings({ accentTheme: theme });
                      setActiveSheet(null);
                      showToast(`Accent set to ${theme}.`);
                    }}
                    className={`h-12 px-4 rounded-xl text-sm font-semibold capitalize border cursor-pointer ${
                      settings.accentTheme === theme
                        ? 'border-rose-500 bg-rose-500/10'
                        : 'border-black/[0.08] dark:border-white/[0.1]'
                    }`}
                  >
                    {theme}
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-3 text-sm text-slate-600 dark:text-neutral-300 leading-relaxed">
                {activeSheet === 'about' && (
                  <div className="flex items-center gap-3 pb-2">
                    <NexaLogo size="md" showWordmark showTagline />
                  </div>
                )}
                {activeSheet === 'billing' ? (
                  <div className="space-y-2">
                    <p className="text-xs text-slate-500 dark:text-neutral-400">
                      Select your default payment method for Market & Nexa Shop:
                    </p>
                    {(['Card ·••• 4821', 'EcoCash Mobile Money', 'Nexa Cash Balance', 'LEE Token Pay'] as const).map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => {
                          onUpdateSettings({ connectedWallet: method });
                          setActiveSheet(null);
                          showToast(`Default payment set to ${method}.`);
                        }}
                        className={`w-full h-11 px-4 rounded-xl text-sm font-medium text-left flex items-center justify-between cursor-pointer ${
                          settings.connectedWallet === method
                            ? 'bg-violet-600 text-white'
                            : 'bg-slate-100 dark:bg-white/[0.06]'
                        }`}
                      >
                        <span>{method}</span>
                        {settings.connectedWallet === method && <span className="text-xs">Active</span>}
                      </button>
                    ))}
                  </div>
                ) : (
                  <>
                    <p>
                      {activeSheet === 'about'
                        ? 'Nexa connects live shoppable video, Nexa Camera, Nexa Shop marketplace, EcoCash & Card payments, instant creator rewards, and Firebase cloud sync across all modern phones, tablets, and desktops.'
                        : activeSheet === 'ads-promotions'
                          ? 'Boost your published reels to reach thousands of extra viewers on For You & Sports feeds. Visit Create to publish a reel first, then promote anytime.'
                          : activeSheet === 'permissions'
                            ? 'Camera access is requested only when you tap Live Camera inside Nexa Camera. AR Try-On and Studio preview work on all modern browsers without requiring permissions.'
                            : activeSheet === 'terms'
                              ? 'Your Nexa profile, saves, and orders persist locally and sync securely to Firebase Firestore when signed in with Google.'
                              : 'Preferences are saved automatically and sync across modern devices.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveSheet(null)}
                      className="w-full h-11 rounded-full bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm cursor-pointer"
                    >
                      Done
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
