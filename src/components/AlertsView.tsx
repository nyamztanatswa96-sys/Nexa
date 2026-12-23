import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Ban,
  Bell,
  BellOff,
  CheckCheck,
  Gift,
  Grid3X3,
  Image as ImageIcon,
  Info,
  MessageCircle,
  Mic,
  MicOff,
  Package,
  Phone,
  PhoneOff,
  Pin,
  Play,
  Search,
  Send,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  Video,
  VideoOff,
  Volume2,
  X,
} from 'lucide-react';
import type { Conversation, CreatorProfile, NotificationItem, Reel } from '../types/nexa';
import { formatCompactCount } from '../utils/nexaLogic';
import { MediaImage } from './MediaImage';

interface AlertsViewProps {
  notifications: NotificationItem[];
  conversations: Conversation[];
  creators: Record<string, CreatorProfile>;
  reels: Reel[];
  activeConversationId: string | null;
  onSelectConversation: (id: string | null) => void;
  onSendMessage: (conversationId: string, text: string) => void;
  onToggleConversationMute: (conversationId: string) => void;
  onToggleConversationPin: (conversationId: string) => void;
  onToggleConversationBlock: (conversationId: string) => void;
  onClearConversationMessages: (conversationId: string) => void;
  onToggleFollowByHandle: (handle: string) => void;
  onOpenReel: (reelId: string) => void;
  onMarkAllRead: () => void;
  onMarkRead: (id: string) => void;
  onNotify: (msg: string) => void;
}

export function AlertsView({
  notifications,
  conversations,
  creators,
  reels,
  activeConversationId,
  onSelectConversation,
  onSendMessage,
  onToggleConversationMute,
  onToggleConversationPin,
  onToggleConversationBlock,
  onClearConversationMessages,
  onToggleFollowByHandle,
  onOpenReel,
  onMarkAllRead,
  onMarkRead,
  onNotify,
}: AlertsViewProps) {
  const [section, setSection] = useState<'all' | 'messages' | 'notifications' | 'gifts' | 'orders'>(
    activeConversationId ? 'messages' : 'all'
  );
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [convSearch, setConvSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [showInboxProfile, setShowInboxProfile] = useState(false);
  const [profileSubTab, setProfileSubTab] = useState<'posts' | 'media' | 'about'>('posts');

  // Interactive Audio / Video Call state
  const [callState, setCallState] = useState<{ mode: 'audio' | 'video'; conv: Conversation } | null>(null);
  const [callSec, setCallSec] = useState(0);
  const [micMuted, setMicMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);

  useEffect(() => {
    if (!callState) return;
    setCallSec(0);
    const id = window.setInterval(() => setCallSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [callState]);

  const formatCallTime = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const unreadAlerts = notifications.filter((n) => !n.read).length;
  const unreadMessages = conversations.filter((c) => c.unread).length;

  const baseAlerts =
    section === 'gifts'
      ? notifications.filter((n) => n.kind === 'gift' || n.kind === 'reward')
      : section === 'orders'
        ? notifications.filter((n) => n.kind === 'order')
        : notifications;
  const visibleAlerts = filter === 'unread' ? baseAlerts.filter((n) => !n.read) : baseAlerts;

  const sortedConversations = useMemo(() => {
    const q = convSearch.trim().toLowerCase();
    return [...conversations]
      .filter((c) =>
        q
          ? c.creatorName.toLowerCase().includes(q) || c.creatorHandle.toLowerCase().includes(q)
          : true
      )
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [conversations, convSearch]);

  const activeConv =
    conversations.find((c) => c.id === activeConversationId) ?? sortedConversations[0] ?? conversations[0];

  const activeCreatorProfile: CreatorProfile | null = activeConv
    ? creators[activeConv.creatorHandle] ?? {
        handle: activeConv.creatorHandle,
        name: activeConv.creatorName,
        location: 'Nexa Community',
        bio: 'Active creator and member on Nexa.',
        avatarUrl: activeConv.creatorAvatar,
        verified: activeConv.verified,
        followers: 4200,
        following: 185,
        totalLikes: 19600,
        category: 'Minimal',
      }
    : null;

  const contactReels = activeConv
    ? reels.filter((r) => r.creatorHandle === activeConv.creatorHandle && !r.isPrivate)
    : [];
  const isFollowingContact = activeConv
    ? reels.some((r) => r.creatorHandle === activeConv.creatorHandle && r.followingCreator)
    : false;

  const iconFor = (kind: NotificationItem['kind']) => {
    if (kind === 'order') return Package;
    if (kind === 'reward' || kind === 'gift') return Gift;
    if (kind === 'social') return UserPlus;
    return Sparkles;
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !draft.trim() || activeConv.blocked) return;
    onSendMessage(activeConv.id, draft.trim());
    setDraft('');
  };

  return (
    <div className="flex-1 min-h-dvh pb-28 lg:pb-10 bg-slate-50 dark:bg-[#0c0d10] text-slate-900 dark:text-white overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            {section === 'messages' ? <MessageCircle className="w-5 h-5 text-violet-500" /> : <Bell className="w-5 h-5 text-violet-500" />}
            <h1 className="font-display text-2xl font-bold tracking-tight">Inbox</h1>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-full bg-white dark:bg-[#16181d] border border-black/[0.08] dark:border-white/[0.08] overflow-x-auto no-scrollbar max-w-full">
            {(
              [
                { id: 'all', label: `All (${unreadAlerts + unreadMessages})` },
                { id: 'messages', label: `Messages${unreadMessages ? ` (${unreadMessages})` : ''}` },
                { id: 'notifications', label: 'Notifications' },
                { id: 'gifts', label: 'Gifts' },
                { id: 'orders', label: 'Orders' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSection(tab.id);
                  if (tab.id !== 'messages') setShowInboxProfile(false);
                }}
                className={`h-8 px-3.5 rounded-full text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  section === tab.id
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </header>

        {section !== 'messages' ? (
          <div className="space-y-4">
            {/* Active Contacts Quick Strip (tap avatar to jump directly into Inbox Profile!) */}
            <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-1">
              {conversations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    onSelectConversation(c.id);
                    setSection('messages');
                    setShowInboxProfile(true);
                  }}
                  className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group"
                >
                  <div className="relative">
                    <div className="w-14 h-14 rounded-full p-[2px] bg-gradient-to-tr from-violet-600 to-fuchsia-500">
                      <img
                        src={c.creatorAvatar}
                        alt={c.creatorName}
                        className="w-full h-full rounded-full object-cover object-top border-2 border-slate-50 dark:border-[#0c0d10]"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    {c.online && (
                      <span
                        aria-label="Online"
                        className="w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-slate-50 dark:border-[#0c0d10] absolute bottom-0 right-0"
                      />
                    )}
                  </div>
                  <span className="text-[11px] font-medium truncate max-w-[64px] group-hover:text-violet-500">
                    {c.creatorName}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-2">
                {(['all', 'unread'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilter(tab)}
                    className={`h-9 px-4 rounded-full text-xs font-semibold capitalize cursor-pointer ${
                      filter === tab
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-[#0c0d10]'
                        : 'bg-white dark:bg-[#16181d] text-slate-600 dark:text-neutral-300 border border-black/[0.08] dark:border-white/[0.08]'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-white dark:bg-[#16181d] border border-black/[0.08] dark:border-white/[0.08] text-xs font-semibold cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark all read</span>
              </button>
            </div>

            {visibleAlerts.length === 0 ? (
              <div className="py-16 text-center text-slate-500 dark:text-neutral-400">
                <p className="font-display font-semibold text-slate-900 dark:text-white">All caught up</p>
                <p className="text-sm mt-1">No unread alerts right now.</p>
              </div>
            ) : (
              <div className="rounded-3xl bg-white dark:bg-[#16181d] border border-black/[0.08] dark:border-white/[0.08] divide-y divide-black/[0.06] dark:divide-white/[0.06] overflow-hidden">
                {visibleAlerts.map((item) => {
                  const Icon = iconFor(item.kind);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onMarkRead(item.id)}
                      className={`w-full text-left flex items-start gap-3.5 px-5 py-4 transition-colors cursor-pointer ${
                        item.read
                          ? 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                          : 'bg-violet-500/[0.05] hover:bg-violet-500/[0.09]'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold truncate">{item.title}</p>
                          <span className="text-[11px] text-slate-400 shrink-0">{item.timeAgo}</span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-neutral-400 leading-relaxed">
                          {item.message}
                        </p>
                      </div>
                      {!item.read && (
                        <span className="w-2 h-2 rounded-full bg-violet-500 mt-2 shrink-0" aria-label="Unread" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Direct Messages + Full Inbox Profile Split View */
          <div className="rounded-3xl bg-white dark:bg-[#16181d] border border-black/[0.08] dark:border-white/[0.08] overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[540px]">
            {/* Conversations Sidebar */}
            <div
              className={`md:col-span-4 border-b md:border-b-0 md:border-r border-black/[0.07] dark:border-white/[0.07] flex flex-col ${
                activeConversationId ? 'hidden md:flex' : 'flex'
              }`}
            >
              <div className="p-3 border-b border-black/[0.06] dark:border-white/[0.06]">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={convSearch}
                    onChange={(e) => setConvSearch(e.target.value)}
                    placeholder="Search chats..."
                    className="w-full h-9 pl-8 pr-3 rounded-xl bg-slate-100 dark:bg-white/[0.07] text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div className="divide-y divide-black/[0.05] dark:divide-white/[0.05] overflow-y-auto flex-1">
                {sortedConversations.map((conv) => {
                  const selected = activeConv?.id === conv.id;
                  const lastMsg = conv.messages[conv.messages.length - 1];
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => {
                        onSelectConversation(conv.id);
                        setShowInboxProfile(false);
                      }}
                      className={`w-full text-left flex items-center gap-3 p-3.5 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-violet-500/10 dark:bg-violet-500/15'
                          : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.04]'
                      }`}
                    >
                      <div className="relative shrink-0">
                        <div className="w-11 h-11 rounded-full overflow-hidden">
                          <MediaImage src={conv.creatorAvatar} alt={conv.creatorName} className="w-full h-full object-cover object-top" />
                        </div>
                        {conv.online && (
                          <span className="w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-[#16181d] absolute bottom-0 right-0" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="text-sm font-semibold truncate">{conv.creatorName}</span>
                          {conv.verified && <BadgeCheck className="w-3.5 h-3.5 text-sky-500 shrink-0" />}
                          {conv.pinned && <Pin className="w-3 h-3 text-violet-500 shrink-0 ml-auto" />}
                          {conv.muted && <BellOff className="w-3 h-3 text-slate-400 shrink-0" />}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-neutral-400 truncate mt-0.5">
                          {conv.blocked ? 'Blocked contact' : lastMsg?.text ?? 'Say hello!'}
                        </p>
                      </div>
                      {conv.unread && <span className="w-2 h-2 rounded-full bg-violet-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Chat Thread OR Inbox Contact Profile */}
            <div className={`md:col-span-8 flex flex-col justify-between ${activeConversationId ? 'flex' : 'hidden md:flex'}`}>
              {activeConv && !showInboxProfile && (
                <>
                  <div className="px-4 h-16 border-b border-black/[0.07] dark:border-white/[0.07] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => onSelectConversation(null)}
                        aria-label="Back to conversations"
                        className="md:hidden w-8 h-8 rounded-full hover:bg-black/[0.06] flex items-center justify-center cursor-pointer shrink-0"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowInboxProfile(true)}
                        className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer hover:opacity-80 transition-opacity"
                      >
                        <div className="relative w-9 h-9 rounded-full overflow-hidden shrink-0">
                          <MediaImage src={activeConv.creatorAvatar} alt={activeConv.creatorName} className="w-full h-full object-cover object-top" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold flex items-center gap-1 truncate">
                            {activeConv.creatorName}
                            {activeConv.verified && <BadgeCheck className="w-3.5 h-3.5 text-sky-500 shrink-0" />}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-neutral-400 truncate">
                            {activeConv.online ? 'Active now · Tap for profile' : `${activeConv.creatorHandle} · Tap for profile`}
                          </p>
                        </div>
                      </button>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setCallState({ mode: 'audio', conv: activeConv })}
                        aria-label="Audio call"
                        className="w-9 h-9 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
                      >
                        <Phone className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setCallState({ mode: 'video', conv: activeConv })}
                        aria-label="Video call"
                        className="w-9 h-9 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
                      >
                        <Video className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowInboxProfile(true)}
                        aria-label="Open Inbox Profile"
                        className="w-9 h-9 rounded-full bg-violet-600/12 text-violet-600 dark:text-violet-400 hover:bg-violet-600/20 flex items-center justify-center cursor-pointer"
                      >
                        <Info className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto nexa-scroll p-5 space-y-3 max-h-[390px]">
                    {activeConv.messages.length === 0 ? (
                      <div className="py-12 text-center text-xs text-slate-400">
                        Chat history cleared. Send a message to start a fresh thread.
                      </div>
                    ) : (
                      activeConv.messages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${msg.sender === 'me' ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                              msg.sender === 'me'
                                ? 'bg-violet-600 text-white rounded-br-md'
                                : 'bg-slate-100 dark:bg-white/[0.08] text-slate-900 dark:text-white rounded-bl-md'
                            }`}
                          >
                            {msg.text}
                          </div>
                          <span className="text-[10px] text-slate-400 mt-1 px-1">{msg.time}</span>
                        </div>
                      ))
                    )}
                  </div>

                  <form onSubmit={handleSend} className="p-4 border-t border-black/[0.07] dark:border-white/[0.07] flex gap-2">
                    <input
                      type="text"
                      disabled={Boolean(activeConv.blocked)}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder={
                        activeConv.blocked
                          ? 'Unblock contact in Inbox Profile to message'
                          : `Message ${activeConv.creatorName}...`
                      }
                      aria-label="Message input"
                      className="flex-1 h-10 px-4 rounded-full bg-slate-100 dark:bg-white/[0.07] disabled:opacity-50 text-sm focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={Boolean(activeConv.blocked)}
                      aria-label="Send message"
                      className="w-10 h-10 rounded-full bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </>
              )}

              {/* Dedicated INBOX PROFILE View */}
              {activeConv && activeCreatorProfile && showInboxProfile && (
                <div className="flex-1 overflow-y-auto nexa-scroll">
                  <div className="px-4 h-14 border-b border-black/[0.07] dark:border-white/[0.07] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setShowInboxProfile(false)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold hover:opacity-75 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back to chat</span>
                    </button>
                    <span className="text-xs font-medium text-slate-500 dark:text-neutral-400">Inbox Profile</span>
                  </div>

                  <div className="p-6 space-y-6">
                    <div className="flex flex-col items-center text-center space-y-3">
                      <div className="relative">
                        <div className="w-22 h-22 rounded-full overflow-hidden ring-2 ring-violet-500/80 ring-offset-4 ring-offset-white dark:ring-offset-[#16181d]">
                          <MediaImage
                            src={activeCreatorProfile.avatarUrl}
                            alt={activeCreatorProfile.name}
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                        {activeConv.online && (
                          <span className="w-4 h-4 rounded-full bg-emerald-500 border-[3px] border-white dark:border-[#16181d] absolute bottom-0 right-0" />
                        )}
                      </div>

                      <div>
                        <h2 className="font-display text-xl font-bold inline-flex items-center gap-1.5">
                          {activeCreatorProfile.name}
                          {activeCreatorProfile.verified && <BadgeCheck className="w-5 h-5 text-sky-500" />}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-neutral-400">{activeCreatorProfile.handle}</p>
                      </div>

                      <div className="flex items-center gap-8 text-center pt-1">
                        <div>
                          <p className="font-display text-base font-bold tabular-nums">
                            {formatCompactCount(activeCreatorProfile.following)}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-neutral-400">Following</p>
                        </div>
                        <div>
                          <p className="font-display text-base font-bold tabular-nums">
                            {formatCompactCount(activeCreatorProfile.followers)}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-neutral-400">Followers</p>
                        </div>
                        <div>
                          <p className="font-display text-base font-bold tabular-nums">
                            {formatCompactCount(activeCreatorProfile.totalLikes)}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-neutral-400">Likes</p>
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-neutral-300 max-w-sm leading-relaxed">
                        {activeCreatorProfile.bio}
                      </p>

                      {/* Profile Quick Actions */}
                      <div className="grid grid-cols-4 gap-2 w-full max-w-sm pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            onToggleFollowByHandle(activeCreatorProfile.handle);
                            onNotify(
                              isFollowingContact
                                ? `Unfollowed ${activeCreatorProfile.handle}`
                                : `Following ${activeCreatorProfile.handle}`
                            );
                          }}
                          className={`flex flex-col items-center justify-center gap-1 py-2.5 rounded-2xl text-[11px] font-semibold cursor-pointer ${
                            isFollowingContact
                              ? 'bg-slate-100 dark:bg-white/[0.08]'
                              : 'bg-violet-600 text-white'
                          }`}
                        >
                          {isFollowingContact ? <UserCheck className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                          <span>{isFollowingContact ? 'Following' : 'Follow'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowInboxProfile(false)}
                          className="flex flex-col items-center justify-center gap-1 py-2.5 rounded-2xl bg-slate-100 dark:bg-white/[0.08] text-[11px] font-semibold cursor-pointer"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>Message</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setCallState({ mode: 'audio', conv: activeConv })}
                          className="flex flex-col items-center justify-center gap-1 py-2.5 rounded-2xl bg-slate-100 dark:bg-white/[0.08] text-[11px] font-semibold cursor-pointer"
                        >
                          <Phone className="w-4 h-4" />
                          <span>Audio</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setCallState({ mode: 'video', conv: activeConv })}
                          className="flex flex-col items-center justify-center gap-1 py-2.5 rounded-2xl bg-slate-100 dark:bg-white/[0.08] text-[11px] font-semibold cursor-pointer"
                        >
                          <Video className="w-4 h-4" />
                          <span>Video</span>
                        </button>
                      </div>
                    </div>

                    {/* Tabs inside Inbox Profile */}
                    <div className="grid grid-cols-3 border-b border-black/[0.07] dark:border-white/[0.07]">
                      {(
                        [
                          { id: 'posts', label: `Posts (${contactReels.length})`, icon: Grid3X3 },
                          { id: 'media', label: 'Media', icon: ImageIcon },
                          { id: 'about', label: 'Controls', icon: Info },
                        ] as const
                      ).map(({ id, label, icon: Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setProfileSubTab(id)}
                          className={`h-10 inline-flex items-center justify-center gap-1.5 text-xs font-semibold border-b-2 cursor-pointer transition-colors ${
                            profileSubTab === id
                              ? 'border-violet-600 text-violet-600 dark:text-violet-400'
                              : 'border-transparent text-slate-500 dark:text-neutral-400'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>

                    {profileSubTab === 'posts' && (
                      contactReels.length === 0 ? (
                        <p className="text-xs text-slate-500 text-center py-6">
                          No public posts from {activeCreatorProfile.handle} yet.
                        </p>
                      ) : (
                        <div className="grid grid-cols-3 gap-2">
                          {contactReels.map((r) => (
                            <button
                              key={r.id}
                              type="button"
                              onClick={() => onOpenReel(r.id)}
                              className="relative aspect-[3/4] rounded-xl overflow-hidden bg-black cursor-pointer"
                            >
                              <MediaImage src={r.imageUrl} alt={r.caption} objectPosition={r.objectPosition} />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                              <span className="absolute bottom-1.5 left-2 text-[10px] font-semibold text-white inline-flex items-center gap-1 tabular-nums">
                                <Play className="w-2.5 h-2.5 fill-white" />
                                {formatCompactCount(r.views)}
                              </span>
                            </button>
                          ))}
                        </div>
                      )
                    )}

                    {profileSubTab === 'media' && (
                      <div className="grid grid-cols-3 gap-2">
                        {contactReels.length > 0 ? (
                          contactReels.map((r) => (
                            <button
                              key={`m-${r.id}`}
                              type="button"
                              onClick={() => onOpenReel(r.id)}
                              className="aspect-square rounded-xl overflow-hidden cursor-pointer"
                            >
                              <MediaImage src={r.imageUrl} alt={r.caption} />
                            </button>
                          ))
                        ) : (
                          <div className="col-span-3 text-center py-6 text-xs text-slate-500">
                            Shared photos and videos will appear here.
                          </div>
                        )}
                      </div>
                    )}

                    {profileSubTab === 'about' && (
                      <div className="rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.07] divide-y divide-black/[0.06] dark:divide-white/[0.06] overflow-hidden">
                        <button
                          type="button"
                          onClick={() => onToggleConversationMute(activeConv.id)}
                          className="w-full flex items-center justify-between px-4 py-3.5 text-sm hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2.5">
                            {activeConv.muted ? <BellOff className="w-4 h-4 text-violet-500" /> : <Bell className="w-4 h-4" />}
                            Mute notifications
                          </span>
                          <span className="text-xs font-semibold text-slate-500">{activeConv.muted ? 'On' : 'Off'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleConversationPin(activeConv.id)}
                          className="w-full flex items-center justify-between px-4 py-3.5 text-sm hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2.5">
                            <Pin className="w-4 h-4" />
                            Pin conversation
                          </span>
                          <span className="text-xs font-semibold text-slate-500">{activeConv.pinned ? 'Pinned' : 'Off'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClearConversationMessages(activeConv.id);
                            onNotify('Chat cleared');
                          }}
                          className="w-full flex items-center justify-between px-4 py-3.5 text-sm hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2.5">
                            <Trash2 className="w-4 h-4" />
                            Clear chat history
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleConversationBlock(activeConv.id)}
                          className="w-full flex items-center justify-between px-4 py-3.5 text-sm text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2.5">
                            <Ban className="w-4 h-4" />
                            {activeConv.blocked ? 'Unblock contact' : 'Block contact'}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Live Audio / Video Call Modal */}
      {callState && (
        <div className="fixed inset-0 z-50 bg-[#08090d]/95 backdrop-blur-xl flex flex-col items-center justify-between p-8 text-white">
          <div className="w-full max-w-sm flex justify-between items-center">
            <span className="text-xs font-semibold uppercase tracking-widest text-violet-300">
              Nexa {callState.mode === 'video' ? 'Video Call' : 'Voice Call'}
            </span>
            <button
              type="button"
              onClick={() => setCallState(null)}
              aria-label="Minimize call"
              className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col items-center gap-4 text-center">
            <div className="w-32 h-32 rounded-full overflow-hidden ring-4 ring-violet-500/50 shadow-2xl">
              <img
                src={callState.conv.creatorAvatar}
                alt={callState.conv.creatorName}
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold">{callState.conv.creatorName}</h2>
              <p className="text-sm text-emerald-400 font-mono-num mt-1">{formatCallTime(callSec)}</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setMicMuted((m) => !m)}
              aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
              className={`w-14 h-14 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                micMuted ? 'bg-white text-slate-900' : 'bg-white/15 hover:bg-white/25'
              }`}
            >
              {micMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </button>
            {callState.mode === 'video' && (
              <button
                type="button"
                onClick={() => setCamOff((c) => !c)}
                aria-label={camOff ? 'Turn camera on' : 'Turn camera off'}
                className={`w-14 h-14 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                  camOff ? 'bg-white text-slate-900' : 'bg-white/15 hover:bg-white/25'
                }`}
              >
                {camOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
              </button>
            )}
            <button
              type="button"
              onClick={() => setSpeakerOn((s) => !s)}
              aria-label="Toggle speaker"
              className={`w-14 h-14 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                speakerOn ? 'bg-violet-600' : 'bg-white/15 hover:bg-white/25'
              }`}
            >
              <Volume2 className="w-6 h-6" />
            </button>
            <button
              type="button"
              onClick={() => {
                setCallState(null);
                onNotify('Call ended');
              }}
              aria-label="End call"
              className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-500 flex items-center justify-center cursor-pointer"
            >
              <PhoneOff className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
