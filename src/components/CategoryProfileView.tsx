import { useMemo, useRef, useState } from 'react';
import {
  BadgeCheck,
  BarChart3,
  Bell,
  Bookmark,
  Camera,
  Check,
  Copy,
  ExternalLink,
  FolderOpen,
  Grid3X3,
  Heart,
  ImagePlus,
  Link2,
  Lock,
  MoreHorizontal,
  Pin,
  Play,
  Plus,
  QrCode,
  Repeat2,
  Rocket,
  Search,
  Settings,
  Share2,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  CreatorProfile,
  ProfileHighlight,
  Reel,
  ReelDraft,
  StyleCategory,
  UserAccount,
} from '../types/nexa';
import { ALL_STYLE_CATEGORIES } from '../data/seed';
import {
  computeProfileStats,
  formatCompactCount,
  normalizeHandleInput,
  validateHandle,
} from '../utils/nexaLogic';
import { MediaImage } from './MediaImage';

interface CategoryProfileViewProps {
  user: UserAccount;
  reels: Reel[];
  creators: CreatorProfile[];
  unreadAlerts: number;
  boostedReelIds?: string[];
  drafts?: ReelDraft[];
  onToggleCategory: (category: StyleCategory) => void;
  onUpdateProfile: (
    updates: Partial<
      Pick<
        UserAccount,
        'name' | 'handle' | 'bio' | 'avatarUrl' | 'bannerUrl' | 'websiteUrl' | 'statusNote' | 'profileComplete'
      >
    >
  ) => void;
  onAddHighlight: (highlight: ProfileHighlight) => void;
  onToggleReelPin: (reelId: string) => void;
  onToggleReelPrivate: (reelId: string) => void;
  onBoostReel: (reelId: string) => void;
  onDeleteReel: (reelId: string) => void;
  onToggleFollowByHandle: (handle: string) => void;
  onOpenReel: (reelId: string) => void;
  onOpenDraft?: (draft: ReelDraft) => void;
  onDeleteDraft?: (draftId: string) => void;
  onOpenCreate: () => void;
  onOpenSearch: () => void;
  onOpenAlerts: () => void;
  onOpenSettings: () => void;
  onNotify: (msg: string) => void;
}

type ProfileTab = 'posts' | 'private' | 'reposts' | 'liked' | 'saved';

/* Deterministic crisp SVG QR pattern derived from handle (zero external requests) */
function ProfileQrSvg({ seed }: { seed: string }) {
  const size = 21;
  const cells: Array<{ x: number; y: number }> = [];
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const isFinder = (x: number, y: number) =>
    (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (isFinder(x, y)) continue;
      const v = Math.imul(hash ^ (x * 37 + y * 97), 2654435761) >>> 0;
      if (v % 3 !== 0) cells.push({ x, y });
    }
  }
  const renderFinder = (ox: number, oy: number) => (
    <g key={`${ox}-${oy}`}>
      <rect x={ox} y={oy} width={7} height={7} rx={1.2} fill="#111827" />
      <rect x={ox + 1} y={oy + 1} width={5} height={5} rx={0.6} fill="#ffffff" />
      <rect x={ox + 2} y={oy + 2} width={3} height={3} rx={0.4} fill="#6d28d9" />
    </g>
  );
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-44 h-44 mx-auto" aria-label={`QR code for ${seed}`}>
      <rect width={size} height={size} fill="#ffffff" rx={1} />
      {renderFinder(0, 0)}
      {renderFinder(size - 7, 0)}
      {renderFinder(0, size - 7)}
      {cells.map((c) => (
        <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width={0.92} height={0.92} rx={0.18} fill="#111827" />
      ))}
    </svg>
  );
}

export function CategoryProfileView({
  user,
  reels,
  creators,
  unreadAlerts,
  boostedReelIds = [],
  drafts = [],
  onToggleCategory,
  onUpdateProfile,
  onAddHighlight,
  onToggleReelPin,
  onToggleReelPrivate,
  onBoostReel,
  onDeleteReel,
  onToggleFollowByHandle,
  onOpenReel,
  onOpenDraft,
  onDeleteDraft,
  onOpenCreate,
  onOpenSearch,
  onOpenAlerts,
  onOpenSettings,
  onNotify,
}: CategoryProfileViewProps) {
  const [activeTab, setActiveTab] = useState<ProfileTab>('posts');
  const [editOpen, setEditOpen] = useState(false);
  const [insightsOpen, setInsightsOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [socialListModal, setSocialListModal] = useState<'following' | 'followers' | 'likes' | null>(null);
  const [postMenuId, setPostMenuId] = useState<string | null>(null);
  const [viewingHighlight, setViewingHighlight] = useState<ProfileHighlight | null>(null);
  const [addHighlightOpen, setAddHighlightOpen] = useState(false);
  const [newHighlightTitle, setNewHighlightTitle] = useState('');
  const [newHighlightCaption, setNewHighlightCaption] = useState('');
  const [storiesBannerDismissed, setStoriesBannerDismissed] = useState(false);

  // Edit Profile Modal state (also serves as fixed in-app Create/Update Profile!)
  const [draftName, setDraftName] = useState(user.name);
  const [draftHandle, setDraftHandle] = useState(user.handle);
  const [draftBio, setDraftBio] = useState(user.bio);
  const [draftAvatar, setDraftAvatar] = useState(user.avatarUrl);
  const [draftBannerUrl, setDraftBannerUrl] = useState(user.bannerUrl ?? '');
  const [draftWebsiteUrl, setDraftWebsiteUrl] = useState(user.websiteUrl ?? '');
  const [draftStatusNote, setDraftStatusNote] = useState(user.statusNote ?? '');
  const [editError, setEditError] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);
  const bannerFileRef = useRef<HTMLInputElement | null>(null);
  const quickAvatarRef = useRef<HTMLInputElement | null>(null);

  const ownReels = useMemo(
    () => reels.filter((r) => r.userCreated || r.creatorHandle === user.handle),
    [reels, user.handle]
  );

  const publicPosts = useMemo(
    () =>
      ownReels
        .filter((r) => !r.isPrivate)
        .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))),
    [ownReels]
  );

  const privatePosts = useMemo(() => ownReels.filter((r) => r.isPrivate), [ownReels]);
  const repostedReels = useMemo(() => reels.filter((r) => r.repostedByMe), [reels]);
  const likedReels = useMemo(() => reels.filter((r) => r.likedByMe), [reels]);
  const savedReels = useMemo(() => reels.filter((r) => r.savedByMe), [reels]);
  const totalDraftMb = useMemo(
    () => drafts.reduce((sum, d) => sum + (d.sizeMb || 0), 0),
    [drafts]
  );

  const stats = useMemo(() => computeProfileStats(ownReels), [ownReels]);
  const totalLikesDisplay = stats.totalLikes;

  const topPost = useMemo(() => {
    if (ownReels.length === 0) return null;
    return [...ownReels].sort((a, b) => b.views - a.views)[0];
  }, [ownReels]);

  const followedHandles = useMemo(
    () => new Set(reels.filter((r) => r.followingCreator).map((r) => r.creatorHandle)),
    [reels]
  );

  const openEditModal = () => {
    setDraftName(user.name);
    setDraftHandle(user.handle);
    setDraftBio(user.bio);
    setDraftAvatar(user.avatarUrl);
    setDraftBannerUrl(user.bannerUrl ?? '');
    setDraftWebsiteUrl(user.websiteUrl ?? '');
    setDraftStatusNote(user.statusNote ?? '');
    setEditError('');
    setEditOpen(true);
  };

  const handleAvatarFile = (file: File | undefined, directUpdate = false) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setEditError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setEditError('Image must be under 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        if (directUpdate) {
          onUpdateProfile({ avatarUrl: reader.result });
          onNotify('Profile photo updated');
        } else {
          setDraftAvatar(reader.result);
          setEditError('');
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleBannerFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setEditError('Please select a valid background image (JPG, PNG, or WebP).');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setEditError('Background image must be under 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraftBannerUrl(reader.result);
        setEditError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = draftName.trim();
    const normalized = normalizeHandleInput(draftHandle);
    if (trimmedName.length < 2) {
      setEditError('Display name must be at least 2 characters.');
      return;
    }
    if (!validateHandle(normalized)) {
      setEditError('Username must be 2–30 letters, numbers, dots, dashes, or underscores.');
      return;
    }
    onUpdateProfile({
      name: trimmedName,
      handle: normalized,
      bio: draftBio.trim(),
      avatarUrl: draftAvatar,
      bannerUrl: draftBannerUrl.trim() || undefined,
      websiteUrl: draftWebsiteUrl.trim() || undefined,
      statusNote: draftStatusNote.trim() || undefined,
      profileComplete: true,
    });
    setEditOpen(false);
    setEditError('');
    onNotify('Profile saved');
  };

  const handleCreateHighlight = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHighlightTitle.trim()) return;
    const cover = topPost?.imageUrl ?? user.avatarUrl;
    onAddHighlight({
      id: `hl-${Date.now()}`,
      title: newHighlightTitle.trim().slice(0, 14),
      imageUrl: cover,
      caption: newHighlightCaption.trim() || 'Featured moment on Nexa.',
    });
    setNewHighlightTitle('');
    setNewHighlightCaption('');
    setAddHighlightOpen(false);
    onNotify('Highlight added');
  };

  const activeGrid =
    activeTab === 'posts'
      ? publicPosts
      : activeTab === 'private'
        ? privatePosts
        : activeTab === 'reposts'
          ? repostedReels
          : activeTab === 'liked'
            ? likedReels
            : savedReels;

  const isOwnTab = activeTab === 'posts' || activeTab === 'private';
  const showDraftsTile = activeTab === 'posts' && drafts.length > 0;

  const weeklyPoints = [34, 48, 42, 66, 72, 85, 96];
  const polyline = weeklyPoints
    .map((val, i) => `${(i / (weeklyPoints.length - 1)) * 280},${95 - val * 0.85}`)
    .join(' ');

  return (
    <div className="flex-1 min-h-dvh pb-28 lg:pb-12 bg-white dark:bg-[#090a0e] text-slate-900 dark:text-white overflow-y-auto">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 space-y-6">
        {/* Clean Minimal Top Bar */}
        <header className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={openEditModal}
            className="font-display text-lg font-bold tracking-tight truncate hover:opacity-75 transition-opacity cursor-pointer"
          >
            {user.handle}
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setInsightsOpen(true)}
              aria-label="Profile insights"
              className="w-10 h-10 rounded-full hover:bg-black/[0.05] dark:hover:bg-white/[0.08] flex items-center justify-center transition-colors cursor-pointer"
            >
              <BarChart3 className="w-[19px] h-[19px]" />
            </button>
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              aria-label="Share profile QR"
              className="w-10 h-10 rounded-full hover:bg-black/[0.05] dark:hover:bg-white/[0.08] flex items-center justify-center transition-colors cursor-pointer"
            >
              <Share2 className="w-[19px] h-[19px]" />
            </button>
            <button
              type="button"
              onClick={onOpenAlerts}
              aria-label="Open inbox"
              className="relative w-10 h-10 rounded-full hover:bg-black/[0.05] dark:hover:bg-white/[0.08] flex items-center justify-center transition-colors cursor-pointer"
            >
              <Bell className="w-[19px] h-[19px]" />
              {unreadAlerts > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[9.5px] font-bold flex items-center justify-center tabular-nums">
                  {unreadAlerts > 9 ? '9+' : unreadAlerts}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open settings"
              className="w-10 h-10 rounded-full hover:bg-black/[0.05] dark:hover:bg-white/[0.08] flex items-center justify-center transition-colors cursor-pointer"
            >
              <Settings className="w-[19px] h-[19px]" />
            </button>
          </div>
        </header>

        {/* Banner Background + Creator Identity Section */}
        <section className="relative rounded-3xl overflow-hidden border border-black/[0.06] dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#10121a]">
          {/* Banner backdrop */}
          <div className="relative h-28 sm:h-36 w-full overflow-hidden bg-gradient-to-br from-violet-700/80 via-fuchsia-600/60 to-slate-900">
            {user.bannerUrl && (
              <img
                src={user.bannerUrl}
                alt={`${user.name} profile background`}
                className="w-full h-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-50 via-transparent to-black/25 dark:from-[#10121a] dark:via-transparent dark:to-black/35" />
            <button
              type="button"
              onClick={openEditModal}
              aria-label="Change background"
              className="absolute top-2.5 right-2.5 h-7 px-2.5 rounded-full bg-black/45 backdrop-blur-md text-white text-[10.5px] font-semibold inline-flex items-center gap-1 hover:bg-black/65 transition-colors cursor-pointer"
            >
              <ImagePlus className="w-3 h-3" />
              <span>{user.bannerUrl ? 'Edit cover' : 'Add cover'}</span>
            </button>
          </div>

          <div className="relative -mt-12 sm:-mt-14 px-4 pb-5 flex flex-col items-center text-center space-y-3.5">
            {/* Editable Story Status Note Bubble above Avatar */}
            <button
              type="button"
              onClick={openEditModal}
              className="max-w-[220px] px-3 py-1 rounded-2xl bg-white dark:bg-[#1c1f2b] border border-black/[0.08] dark:border-white/[0.12] shadow-md text-[11px] font-medium text-slate-700 dark:text-neutral-200 hover:border-violet-500/60 transition-colors cursor-pointer truncate"
              title="Edit status note"
            >
              {user.statusNote ? `💭 ${user.statusNote}` : '💭 Share a thought...'}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => quickAvatarRef.current?.click()}
                aria-label="Change profile photo"
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden ring-2 ring-violet-500/80 ring-offset-4 ring-offset-slate-50 dark:ring-offset-[#10121a] bg-slate-100 dark:bg-[#171923] cursor-pointer block shadow-lg"
              >
                {user.avatarUrl ? (
                  <MediaImage src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover object-top" />
                ) : (
                  <div className="w-full h-full bg-violet-600 text-white font-display text-3xl font-bold flex items-center justify-center">
                    {user.name[0]?.toUpperCase() ?? 'N'}
                  </div>
                )}
              </button>
              <button
                type="button"
                onClick={() => quickAvatarRef.current?.click()}
                aria-label="Upload new avatar"
                className="absolute bottom-0.5 right-0.5 w-8 h-8 rounded-full bg-violet-600 hover:bg-violet-500 text-white border-[3px] border-slate-50 dark:border-[#10121a] flex items-center justify-center cursor-pointer shadow-md transition-transform active:scale-90"
              >
                <Plus className="w-4 h-4" strokeWidth={2.8} />
              </button>
              <input
                ref={quickAvatarRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleAvatarFile(e.target.files?.[0], true)}
              />
            </div>

          <div className="space-y-0.5">
            <h1 className="font-display text-xl sm:text-2xl font-bold inline-flex items-center gap-1.5">
              <span>{user.name}</span>
              {user.verified && <BadgeCheck className="w-5 h-5 text-sky-500" />}
            </h1>
            <p className="text-sm text-slate-500 dark:text-neutral-400">{user.handle}</p>
          </div>

          {/* Interactive Following · Followers · Likes Stats */}
          <div className="flex items-center justify-center gap-8 sm:gap-12 pt-1">
            <button
              type="button"
              onClick={() => setSocialListModal('following')}
              className="flex flex-col items-center cursor-pointer hover:opacity-75 transition-opacity"
            >
              <span className="font-display text-lg sm:text-xl font-bold tabular-nums">
                {formatCompactCount(user.following)}
              </span>
              <span className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">Following</span>
            </button>

            <button
              type="button"
              onClick={() => setSocialListModal('followers')}
              className="flex flex-col items-center cursor-pointer hover:opacity-75 transition-opacity"
            >
              <span className="font-display text-lg sm:text-xl font-bold tabular-nums">
                {formatCompactCount(user.followers)}
              </span>
              <span className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">Followers</span>
            </button>

            <button
              type="button"
              onClick={() => setSocialListModal('likes')}
              className="flex flex-col items-center cursor-pointer hover:opacity-75 transition-opacity"
            >
              <span className="font-display text-lg sm:text-xl font-bold tabular-nums">
                {formatCompactCount(totalLikesDisplay)}
              </span>
              <span className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">Likes</span>
            </button>
          </div>

          {/* Action Buttons Row */}
          <div className="flex items-center justify-center gap-2 pt-1 w-full max-w-sm">
            <button
              type="button"
              onClick={openEditModal}
              className="flex-1 h-10 rounded-xl bg-slate-100 dark:bg-white/[0.09] hover:bg-slate-200 dark:hover:bg-white/[0.14] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Edit profile
            </button>
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              className="flex-1 h-10 rounded-xl bg-slate-100 dark:bg-white/[0.09] hover:bg-slate-200 dark:hover:bg-white/[0.14] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Share profile
            </button>
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Discover creators"
              className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/[0.09] hover:bg-slate-200 dark:hover:bg-white/[0.14] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <UserPlus className="w-4 h-4" />
            </button>
          </div>

          {/* Clean Bio & Website Link */}
          {user.bio ? (
            <p className="text-sm text-slate-700 dark:text-neutral-200 max-w-sm leading-relaxed whitespace-pre-line">
              {user.bio}
            </p>
          ) : (
            <button
              type="button"
              onClick={openEditModal}
              className="text-xs font-medium text-violet-600 dark:text-violet-400 hover:underline cursor-pointer"
            >
              + Add a bio
            </button>
          )}

          {user.websiteUrl && (
            <a
              href={user.websiteUrl.startsWith('http') ? user.websiteUrl : `https://${user.websiteUrl}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline max-w-xs truncate"
            >
              <Link2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{user.websiteUrl.replace(/^https?:\/\//, '')}</span>
              <ExternalLink className="w-3 h-3 shrink-0 opacity-75" />
            </a>
          )}
          </div>
        </section>

        {/* Dismissible Expired Stories Notice */}
        {!storiesBannerDismissed && (
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-slate-100 dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('private')}
              className="text-left text-slate-700 dark:text-neutral-200 hover:underline cursor-pointer"
            >
              View expired Stories in <span className="font-semibold text-slate-900 dark:text-white">&quot;Your private videos&quot;</span>
            </button>
            <button
              type="button"
              onClick={() => setStoriesBannerDismissed(true)}
              aria-label="Dismiss expired stories notice"
              className="w-6 h-6 rounded-full hover:bg-black/10 dark:hover:bg-white/10 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Story Highlights Row */}
        <section className="flex items-center justify-start sm:justify-center gap-4 overflow-x-auto no-scrollbar py-1">
          <button
            type="button"
            onClick={() => setAddHighlightOpen(true)}
            className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group"
          >
            <div className="w-15 h-15 rounded-full border border-dashed border-slate-300 dark:border-white/25 group-hover:border-violet-500 flex items-center justify-center transition-colors">
              <Plus className="w-5 h-5 text-slate-500 dark:text-neutral-400 group-hover:text-violet-500" />
            </div>
            <span className="text-[11px] text-slate-500 dark:text-neutral-400">New</span>
          </button>

          {(user.highlights ?? []).map((hl) => (
            <button
              key={hl.id}
              type="button"
              onClick={() => setViewingHighlight(hl)}
              className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group"
            >
              <div className="w-15 h-15 rounded-full p-[2px] bg-gradient-to-tr from-violet-600 via-fuchsia-500 to-amber-400">
                <div className="w-full h-full rounded-full overflow-hidden border-2 border-white dark:border-[#090a0e]">
                  <MediaImage src={hl.imageUrl} alt={hl.title} className="w-full h-full object-cover" />
                </div>
              </div>
              <span className="text-[11px] font-medium truncate max-w-[64px]">{hl.title}</span>
            </button>
          ))}
        </section>

        {/* 5 Clean Icon Tabs Above 3-Column Posts Grid */}
        <div
          className="grid grid-cols-5 border-b border-black/[0.08] dark:border-white/[0.08]"
          role="tablist"
          aria-label="Profile media tabs"
        >
          {(
            [
              { id: 'posts', label: 'Posts', icon: Grid3X3 },
              { id: 'private', label: 'Private', icon: Lock },
              { id: 'reposts', label: 'Reposts', icon: Repeat2 },
              { id: 'liked', label: 'Liked', icon: Heart },
              { id: 'saved', label: 'Saved', icon: Bookmark },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={label}
                onClick={() => setActiveTab(id)}
                className={`relative h-12 flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active
                    ? 'text-slate-950 dark:text-white'
                    : 'text-slate-400 dark:text-neutral-500 hover:text-slate-700 dark:hover:text-neutral-300'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.3 : 1.75} />
                {active && (
                  <span className="absolute bottom-0 inset-x-3 h-[2px] rounded-full bg-violet-600 dark:bg-white" />
                )}
              </button>
            );
          })}
        </div>

        {/* 3-Column Posts Grid */}
        {activeGrid.length === 0 && !showDraftsTile ? (
          <div className="py-16 text-center space-y-3">
            <p className="font-display text-base font-bold">
              {activeTab === 'posts'
                ? 'Share your first post'
                : activeTab === 'private'
                  ? 'No private posts'
                  : activeTab === 'reposts'
                    ? 'No reposts yet'
                    : activeTab === 'liked'
                      ? 'No liked posts yet'
                      : 'No saved posts yet'}
            </p>
            <p className="text-sm text-slate-500 dark:text-neutral-400 max-w-xs mx-auto">
              {activeTab === 'posts'
                ? 'Record videos, take photos, or go live with Nexa Camera.'
                : activeTab === 'private'
                  ? 'Move any post to Private from its menu and only you can see it here.'
                  : activeTab === 'reposts'
                    ? 'Tap the Repost button on any reel in Watch to share it with your followers.'
                    : activeTab === 'liked'
                      ? 'Tap the heart or double-tap any video in Watch to collect it here.'
                      : 'Bookmark videos in Watch to come back to them anytime.'}
            </p>
            {activeTab === 'posts' && (
              <button
                type="button"
                onClick={onOpenCreate}
                className="h-10 px-5 rounded-full bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold cursor-pointer inline-flex items-center gap-2"
              >
                <Camera className="w-4 h-4" />
                <span>Create post</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
            {showDraftsTile && (
              <div className="group relative aspect-[3/4] rounded-xl sm:rounded-2xl overflow-hidden bg-slate-900 border border-white/10">
                <button
                  type="button"
                  onClick={() => onOpenDraft?.(drafts[0])}
                  className="w-full h-full block cursor-pointer text-left"
                  aria-label={`Open ${drafts.length} drafts`}
                >
                  <MediaImage
                    src={drafts[0].imageUrl}
                    alt="Draft preview"
                    className="w-full h-full object-cover opacity-55 group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/35" />
                  <div className="absolute inset-0 p-2.5 flex flex-col items-center justify-center text-center text-white gap-1">
                    <div className="w-9 h-9 rounded-full bg-white/15 backdrop-blur-sm flex items-center justify-center">
                      <FolderOpen className="w-4 h-4" />
                    </div>
                    <p className="text-xs font-bold leading-tight">Drafts: {drafts.length}</p>
                    <p className="text-[10px] text-white/75 tabular-nums">{totalDraftMb.toFixed(1)} MB</p>
                  </div>
                </button>
                {onDeleteDraft && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteDraft(drafts[0].id);
                    }}
                    aria-label="Delete latest draft"
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/55 text-white/85 hover:text-rose-400 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}
            {activeGrid.map((reel) => {
              const boosted = boostedReelIds.includes(reel.id);
              return (
                <div
                  key={reel.id}
                  className="group relative aspect-[3/4] rounded-xl sm:rounded-2xl overflow-hidden bg-slate-900"
                >
                  <button
                    type="button"
                    onClick={() => onOpenReel(reel.id)}
                    className="w-full h-full block cursor-pointer"
                    aria-label={`Open post: ${reel.caption}`}
                  >
                    <MediaImage
                      src={reel.imageUrl}
                      alt={reel.caption}
                      objectPosition={reel.objectPosition}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20" />
                  </button>

                  {reel.pinned && (
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-violet-600/95 text-white text-[10px] font-semibold">
                      <Pin className="w-2.5 h-2.5" /> Pinned
                    </span>
                  )}

                  {boosted && !reel.pinned && (
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600/95 text-white text-[10px] font-semibold">
                      <Rocket className="w-2.5 h-2.5" /> Boosted
                    </span>
                  )}

                  {isOwnTab && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPostMenuId(postMenuId === reel.id ? null : reel.id);
                      }}
                      aria-label="Post options"
                      className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/50 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/75 cursor-pointer"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  )}

                  <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex items-center justify-between text-white text-[11px] font-semibold tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Play className="w-3 h-3 fill-white" />
                      {formatCompactCount(reel.views)}
                    </span>
                    <span className="hidden sm:inline-flex items-center gap-1 text-white/85">
                      <Heart className="w-3 h-3" />
                      {formatCompactCount(reel.likes)}
                    </span>
                  </div>

                  {/* Quick Post Options Popover */}
                  {postMenuId === reel.id && (
                    <div className="absolute inset-x-1.5 top-9 z-20 rounded-xl bg-[#14161e]/95 backdrop-blur-md border border-white/15 p-1 text-white text-xs shadow-xl space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          onToggleReelPin(reel.id);
                          setPostMenuId(null);
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-white/10 cursor-pointer text-left"
                      >
                        <Pin className="w-3.5 h-3.5" />
                        <span>{reel.pinned ? 'Unpin' : 'Pin to top'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onBoostReel(reel.id);
                          setPostMenuId(null);
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-white/10 cursor-pointer text-left"
                      >
                        <Rocket className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Boost post</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onToggleReelPrivate(reel.id);
                          setPostMenuId(null);
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-white/10 cursor-pointer text-left"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>{reel.isPrivate ? 'Make public' : 'Make private'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteReel(reel.id);
                          setPostMenuId(null);
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-rose-500/20 text-rose-400 cursor-pointer text-left"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Edit / Complete Profile Modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Edit Profile"
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#14161d] border border-black/[0.08] dark:border-white/[0.1] p-6 space-y-5 animate-slide-up max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Edit Profile</h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="Close"
                className="w-9 h-9 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              {/* Background banner picker + Avatar picker */}
              <div className="relative rounded-2xl overflow-hidden h-24 bg-gradient-to-br from-violet-700/80 via-fuchsia-600/60 to-slate-900 border border-black/[0.08] dark:border-white/[0.1]">
                {draftBannerUrl && (
                  <img src={draftBannerUrl} alt="Banner preview" className="w-full h-full object-cover" />
                )}
                <div className="absolute inset-0 bg-black/30 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => bannerFileRef.current?.click()}
                    className="h-8 px-3 rounded-full bg-black/55 backdrop-blur-sm text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-black/75"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>Change background</span>
                  </button>
                  {draftBannerUrl && (
                    <button
                      type="button"
                      onClick={() => setDraftBannerUrl('')}
                      className="h-8 px-2.5 rounded-full bg-black/55 backdrop-blur-sm text-white/90 text-xs font-semibold cursor-pointer hover:bg-rose-600/80"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  ref={bannerFileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleBannerFile(e.target.files?.[0])}
                />
              </div>

              <div className="flex flex-col items-center gap-2 -mt-10 relative z-10">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="relative w-20 h-20 rounded-full overflow-hidden ring-2 ring-violet-500/80 ring-offset-2 ring-offset-white dark:ring-offset-[#14161d] bg-slate-100 dark:bg-[#0c0d10] cursor-pointer shadow-lg"
                >
                  {draftAvatar ? (
                    <img src={draftAvatar} alt="Avatar preview" className="w-full h-full object-cover object-top" />
                  ) : (
                    <Camera className="w-7 h-7 text-slate-400 m-auto" />
                  )}
                </button>
                <div className="flex items-center gap-3 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="text-violet-600 dark:text-violet-400 cursor-pointer"
                  >
                    Change photo
                  </button>
                  {draftAvatar && (
                    <button
                      type="button"
                      onClick={() => setDraftAvatar('')}
                      className="text-slate-500 hover:text-rose-500 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleAvatarFile(e.target.files?.[0], false)}
                />
              </div>

              {/* Copyable Profile Link */}
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#0c0d10] border border-black/[0.06] dark:border-white/[0.08]">
                <span className="text-xs text-slate-600 dark:text-neutral-300 truncate">
                  nexa.app/{normalizeHandleInput(draftHandle)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const url = `https://nexa.app/${normalizeHandleInput(draftHandle)}`;
                    navigator.clipboard?.writeText(url).catch(() => {});
                    onNotify('Profile link copied');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-600 dark:text-violet-400 shrink-0 cursor-pointer hover:underline"
                >
                  <Copy className="w-3 h-3" />
                  <span>Copy</span>
                </button>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ep-name" className="block text-xs font-semibold text-slate-600 dark:text-neutral-300">
                  Name
                </label>
                <input
                  id="ep-name"
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-100 dark:bg-[#0c0d10] border border-black/[0.08] dark:border-white/[0.1] text-sm focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label htmlFor="ep-handle" className="font-semibold text-slate-600 dark:text-neutral-300">
                    Username
                  </label>
                  {validateHandle(normalizeHandleInput(draftHandle)) && (
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                      <Check className="w-3 h-3" /> Valid
                    </span>
                  )}
                </div>
                <input
                  id="ep-handle"
                  type="text"
                  value={draftHandle}
                  onChange={(e) => setDraftHandle(normalizeHandleInput(e.target.value))}
                  placeholder="@username"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-100 dark:bg-[#0c0d10] border border-black/[0.08] dark:border-white/[0.1] text-sm focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label htmlFor="ep-bio" className="font-semibold text-slate-600 dark:text-neutral-300">
                    Bio
                  </label>
                  <span className="text-slate-400 tabular-nums">{draftBio.length}/150</span>
                </div>
                <textarea
                  id="ep-bio"
                  rows={2}
                  maxLength={150}
                  value={draftBio}
                  onChange={(e) => setDraftBio(e.target.value)}
                  placeholder="Tell people about yourself..."
                  className="w-full p-3 rounded-xl bg-slate-100 dark:bg-[#0c0d10] border border-black/[0.08] dark:border-white/[0.1] text-sm focus:outline-none focus:border-violet-500 resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ep-website" className="block text-xs font-semibold text-slate-600 dark:text-neutral-300">
                  Links
                </label>
                <input
                  id="ep-website"
                  type="text"
                  value={draftWebsiteUrl}
                  onChange={(e) => setDraftWebsiteUrl(e.target.value)}
                  placeholder="https://your-site.com"
                  className="w-full h-10 px-3.5 rounded-xl bg-slate-100 dark:bg-[#0c0d10] border border-black/[0.08] dark:border-white/[0.1] text-sm focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label htmlFor="ep-status" className="font-semibold text-slate-600 dark:text-neutral-300">
                    Status note
                  </label>
                  <span className="text-slate-400 tabular-nums">{draftStatusNote.length}/60</span>
                </div>
                <input
                  id="ep-status"
                  type="text"
                  maxLength={60}
                  value={draftStatusNote}
                  onChange={(e) => setDraftStatusNote(e.target.value)}
                  placeholder="Share a quick thought above your avatar..."
                  className="w-full h-10 px-3.5 rounded-xl bg-slate-100 dark:bg-[#0c0d10] border border-black/[0.08] dark:border-white/[0.1] text-sm focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-600 dark:text-neutral-300">Feed interests</p>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_STYLE_CATEGORIES.map((c) => {
                    const active = user.selectedCategories.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onToggleCategory(c.id)}
                        className={`h-7 px-3 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
                          active
                            ? 'bg-violet-600 text-white'
                            : 'bg-black/[0.05] dark:bg-white/[0.08] text-slate-600 dark:text-neutral-300'
                        }`}
                      >
                        {c.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {editError && <p className="text-xs text-rose-500">{editError}</p>}

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="flex-1 h-11 rounded-full border border-black/[0.12] dark:border-white/[0.14] text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 h-11 rounded-full bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold cursor-pointer"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Profile Insights & Analytics Modal */}
      {insightsOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#14161d] border border-black/[0.08] dark:border-white/[0.1] p-6 space-y-5 animate-slide-up">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Creator Insights</h2>
              <button
                type="button"
                onClick={() => setInsightsOpen(false)}
                aria-label="Close insights"
                className="w-9 h-9 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl bg-slate-100 dark:bg-white/[0.06] p-3 text-center">
                <p className="font-display text-lg font-bold tabular-nums">{formatCompactCount(stats.totalViews)}</p>
                <p className="text-[11px] text-slate-500 dark:text-neutral-400">Total views</p>
              </div>
              <div className="rounded-2xl bg-slate-100 dark:bg-white/[0.06] p-3 text-center">
                <p className="font-display text-lg font-bold tabular-nums">{formatCompactCount(stats.totalLikes)}</p>
                <p className="text-[11px] text-slate-500 dark:text-neutral-400">Post likes</p>
              </div>
              <div className="rounded-2xl bg-slate-100 dark:bg-white/[0.06] p-3 text-center">
                <p className="font-display text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {stats.engagementRate}%
                </p>
                <p className="text-[11px] text-slate-500 dark:text-neutral-400">Engagement</p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs text-slate-500 dark:text-neutral-400">
                <span>7-day reach trend</span>
                <span className="text-emerald-500 font-semibold">+24.6%</span>
              </div>
              <div className="rounded-2xl bg-slate-50 dark:bg-[#0c0d10] p-4 border border-black/[0.05] dark:border-white/[0.06]">
                <svg viewBox="0 0 280 100" className="w-full h-24 overflow-visible" aria-hidden="true">
                  <defs>
                    <linearGradient id="nexaChartFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <polygon points={`0,100 ${polyline} 280,100`} fill="url(#nexaChartFill)" />
                  <polyline points={polyline} fill="none" stroke="#8b5cf6" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                    <span key={d}>{d}</span>
                  ))}
                </div>
              </div>
            </div>

            {topPost && (
              <button
                type="button"
                onClick={() => {
                  setInsightsOpen(false);
                  onOpenReel(topPost.id);
                }}
                className="w-full flex items-center gap-3 p-3 rounded-2xl bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200/70 dark:hover:bg-white/[0.1] text-left cursor-pointer"
              >
                <img src={topPost.imageUrl} alt={topPost.caption} className="w-12 h-14 rounded-xl object-cover shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold text-violet-600 dark:text-violet-400">Top post</p>
                  <p className="text-xs font-semibold truncate">{topPost.caption}</p>
                  <p className="text-[11px] text-slate-500 tabular-nums">{formatCompactCount(topPost.views)} views</p>
                </div>
              </button>
            )}
          </div>
        </div>
      )}

      {/* QR Share Card Modal */}
      {qrOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xs rounded-3xl bg-gradient-to-b from-violet-700 via-purple-800 to-[#14141d] p-6 text-white text-center space-y-5 shadow-2xl animate-slide-up">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80">
                <QrCode className="w-3.5 h-3.5" /> Nexa Card
              </span>
              <button
                type="button"
                onClick={() => setQrOpen(false)}
                aria-label="Close QR card"
                className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-white rounded-3xl p-4 shadow-xl space-y-2">
              <ProfileQrSvg seed={user.handle} />
              <p className="font-display font-bold text-slate-900 text-sm">{user.handle}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href).catch(() => {});
                onNotify('Profile link copied');
              }}
              className="w-full h-11 rounded-full bg-white text-violet-900 font-display text-sm font-bold cursor-pointer"
            >
              Copy profile link
            </button>
          </div>
        </div>
      )}

      {/* Following / Followers / Likes Modal */}
      {socialListModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#14161d] border border-black/[0.08] dark:border-white/[0.1] p-5 space-y-4 animate-slide-up max-h-[75vh] flex flex-col">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold capitalize">
                {socialListModal === 'likes'
                  ? `${formatCompactCount(totalLikesDisplay)} Likes`
                  : `${socialListModal} (${formatCompactCount(socialListModal === 'following' ? user.following : user.followers)})`}
              </h2>
              <button
                type="button"
                onClick={() => setSocialListModal(null)}
                aria-label="Close list"
                className="w-8 h-8 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {socialListModal === 'likes' ? (
              <div className="space-y-3 text-center py-4">
                <div className="w-14 h-14 mx-auto rounded-full bg-rose-500/15 text-rose-500 flex items-center justify-center">
                  <Heart className="w-7 h-7 fill-rose-500" />
                </div>
                <p className="text-sm text-slate-600 dark:text-neutral-300">
                  Your {ownReels.length} posts have received <strong className="tabular-nums">{totalLikesDisplay.toLocaleString()}</strong> total likes on Nexa.
                </p>
                <button
                  type="button"
                  onClick={() => setSocialListModal(null)}
                  className="h-10 px-6 rounded-full bg-slate-900 dark:bg-white text-white dark:text-[#0c0d10] text-xs font-semibold cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <div className="overflow-y-auto nexa-scroll divide-y divide-black/[0.06] dark:divide-white/[0.06]">
                {creators.map((c) => {
                  const isFollowing = followedHandles.has(c.handle);
                  return (
                    <div key={c.handle} className="flex items-center gap-3 py-3">
                      <img src={c.avatarUrl} alt={c.name} className="w-11 h-11 rounded-full object-cover object-top shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold flex items-center gap-1 truncate">
                          {c.name}
                          {c.verified && <BadgeCheck className="w-3.5 h-3.5 text-sky-500 shrink-0" />}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-neutral-400 truncate">{c.handle}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleFollowByHandle(c.handle)}
                        className={`h-8 px-3.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                          isFollowing
                            ? 'bg-black/[0.07] dark:bg-white/[0.1] text-slate-700 dark:text-white'
                            : 'bg-violet-600 text-white hover:bg-violet-500'
                        }`}
                      >
                        {isFollowing ? 'Following' : 'Follow'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Story Highlight Viewer */}
      {viewingHighlight && (
        <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4">
          <div className="relative w-full max-w-sm aspect-[9/16] rounded-3xl overflow-hidden bg-black shadow-2xl">
            <MediaImage src={viewingHighlight.imageUrl} alt={viewingHighlight.title} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/80" />
            <div className="absolute top-4 inset-x-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-2.5">
                <img src={user.avatarUrl} alt={user.name} className="w-8 h-8 rounded-full object-cover" />
                <span className="text-sm font-semibold">{viewingHighlight.title}</span>
              </div>
              <button
                type="button"
                onClick={() => setViewingHighlight(null)}
                aria-label="Close highlight"
                className="w-8 h-8 rounded-full bg-black/45 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="absolute bottom-6 inset-x-5 text-white text-sm leading-relaxed">
              {viewingHighlight.caption}
            </p>
          </div>
        </div>
      )}

      {/* Add Highlight Modal */}
      {addHighlightOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateHighlight}
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#14161d] border border-black/[0.08] dark:border-white/[0.1] p-6 space-y-4 animate-slide-up"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold">New Story Highlight</h2>
              <button
                type="button"
                onClick={() => setAddHighlightOpen(false)}
                aria-label="Close"
                className="w-8 h-8 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={newHighlightTitle}
              onChange={(e) => setNewHighlightTitle(e.target.value)}
              placeholder="Title (e.g. Travel, Beats)"
              maxLength={14}
              className="w-full h-11 px-3.5 rounded-xl bg-slate-100 dark:bg-[#0c0d10] border border-black/[0.08] dark:border-white/[0.1] text-sm focus:outline-none"
            />
            <textarea
              rows={2}
              value={newHighlightCaption}
              onChange={(e) => setNewHighlightCaption(e.target.value)}
              placeholder="Caption for this highlight..."
              className="w-full p-3 rounded-xl bg-slate-100 dark:bg-[#0c0d10] border border-black/[0.08] dark:border-white/[0.1] text-sm focus:outline-none resize-none"
            />
            <button
              type="submit"
              className="w-full h-11 rounded-full bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold cursor-pointer"
            >
              Add Highlight
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
