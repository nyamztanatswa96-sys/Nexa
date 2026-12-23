import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Lock,
  MessageSquare,
  PanelLeft,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  NexaAiConversation,
  NexaAiMessage,
  NexaAiMode,
  SubscriptionTier,
} from '../types/nexa';

interface NexaAiViewProps {
  conversations: NexaAiConversation[];
  subscriptionTier: SubscriptionTier;
  isGuest?: boolean;
  onSaveConversations: (next: NexaAiConversation[]) => void;
  onRequireAuth?: (actionLabel: string) => void;
  onOpenPro: () => void;
  onBack: () => void;
}

const STARTER_PROMPTS = [
  {
    title: 'Viral Reel Script',
    prompt: 'Write a 15-second viral Nexa reel script with hook, shot list, and CTA for a streetwear drop.',
  },
  {
    title: 'Monetization Plan',
    prompt: 'Give me a practical 30-day plan to reach $500/month with Nexa Ad Revenue, Fan Memberships, and Brand Deals.',
  },
  {
    title: 'Caption & Hashtags',
    prompt: 'Write 5 punchy captions and high-reach hashtags for a golden-hour eyewear fashion video.',
  },
  {
    title: 'Explain Anything',
    prompt: 'Explain how compound interest works in plain English with a simple $100/month example.',
  },
];

const MODE_OPTIONS: Array<{ id: NexaAiMode; label: string; desc: string; requiresPro?: boolean }> = [
  { id: 'fast', label: 'Fast', desc: 'Instant concise answers' },
  { id: 'creative', label: 'Creative', desc: 'Scripts, captions & ideas' },
  { id: 'pro', label: 'Pro', desc: 'Deep structured reasoning', requiresPro: true },
];

export function NexaAiView({
  conversations,
  subscriptionTier,
  isGuest = false,
  onSaveConversations,
  onRequireAuth,
  onOpenPro,
  onBack,
}: NexaAiViewProps) {
  const [activeId, setActiveId] = useState<string | null>(conversations[0]?.id ?? null);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<NexaAiMode>('creative');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const endRef = useRef<HTMLDivElement | null>(null);

  const activeConv = conversations.find((c) => c.id === activeId) ?? null;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages.length, loading]);

  const startNewChat = () => {
    setActiveId(null);
    setErrorMsg(null);
    setHistoryOpen(false);
  };

  const deleteConversation = (id: string) => {
    const next = conversations.filter((c) => c.id !== id);
    onSaveConversations(next);
    if (activeId === id) {
      setActiveId(next[0]?.id ?? null);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const handleSelectMode = (target: NexaAiMode) => {
    if (target === 'pro' && subscriptionTier === 'free') {
      onOpenPro();
      return;
    }
    setMode(target);
  };

  const sendPrompt = async (promptText: string) => {
    const text = promptText.trim();
    if (!text || loading) return;

    if (isGuest && onRequireAuth) {
      onRequireAuth('chat with Nexa AI');
      return;
    }

    setErrorMsg(null);
    setInput('');

    const userMessage: NexaAiMessage = {
      id: `ai-u-${Date.now()}`,
      role: 'user',
      content: text,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      mode,
    };

    const existing = activeConv;
    const convId = existing?.id ?? `ai-conv-${Date.now()}`;
    const updatedMessages = [...(existing?.messages ?? []), userMessage];
    const nextConv: NexaAiConversation = {
      id: convId,
      title: existing?.title ?? text.slice(0, 42),
      updatedAt: 'Just now',
      messages: updatedMessages,
    };

    const withUser = [nextConv, ...conversations.filter((c) => c.id !== convId)];
    setActiveId(convId);
    onSaveConversations(withUser);
    setLoading(true);

    try {
      const response = await fetch('/api/nexa-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          messages: updatedMessages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = (await response.json().catch(() => ({}))) as { reply?: string; error?: string };

      if (!response.ok || !data.reply) {
        setErrorMsg(data.error || 'Nexa AI could not respond right now. Please try again.');
        return;
      }

      const aiMessage: NexaAiMessage = {
        id: `ai-a-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        mode,
      };

      const completedConv: NexaAiConversation = {
        ...nextConv,
        updatedAt: 'Just now',
        messages: [...updatedMessages, aiMessage],
      };

      onSaveConversations([completedConv, ...withUser.filter((c) => c.id !== convId)]);
    } catch {
      setErrorMsg('Network connection error — check your internet and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendPrompt(input);
  };

  const historySidebar = (
    <div className="flex flex-col h-full bg-white dark:bg-[#101219] border-r border-black/[0.08] dark:border-white/[0.07]">
      <div className="p-3.5 border-b border-black/[0.07] dark:border-white/[0.07] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={startNewChat}
          className="flex-1 h-9 px-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Chat</span>
        </button>
        <button
          type="button"
          onClick={() => setHistoryOpen(false)}
          aria-label="Close history"
          className="md:hidden w-9 h-9 rounded-xl hover:bg-black/[0.06] dark:hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
        {conversations.length === 0 ? (
          <p className="text-xs text-slate-400 dark:text-neutral-500 text-center py-8 px-3">
            Your Nexa AI chat history will appear here.
          </p>
        ) : (
          conversations.map((conv) => {
            const active = conv.id === activeId;
            return (
              <div
                key={conv.id}
                className={`group flex items-center gap-2 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                  active
                    ? 'bg-violet-600/15 text-violet-700 dark:text-violet-200 border border-violet-500/30'
                    : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.05] text-slate-700 dark:text-neutral-300 border border-transparent'
                }`}
                onClick={() => {
                  setActiveId(conv.id);
                  setHistoryOpen(false);
                }}
              >
                <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-70" />
                <span className="flex-1 min-w-0 text-xs font-medium truncate">{conv.title}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteConversation(conv.id);
                  }}
                  aria-label="Delete conversation"
                  className="opacity-0 group-hover:opacity-100 hover:text-rose-500 transition-opacity cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>

      <div className="p-3 border-t border-black/[0.07] dark:border-white/[0.07]">
        <button
          type="button"
          onClick={onOpenPro}
          className="w-full p-2.5 rounded-xl bg-gradient-to-r from-amber-500/15 to-violet-500/15 border border-amber-500/25 flex items-center gap-2 text-left cursor-pointer hover:border-amber-400/50 transition-colors"
        >
          <Crown className="w-4 h-4 text-amber-500 shrink-0" />
          <div className="min-w-0">
            <p className="text-[11px] font-bold truncate">
              {subscriptionTier === 'free' ? 'Upgrade to Pro Mode' : `${subscriptionTier.toUpperCase()} Plan Active`}
            </p>
            <p className="text-[10px] text-slate-500 dark:text-neutral-400 truncate">
              {subscriptionTier === 'free' ? 'Unlock deep reasoning & limits' : 'Priority AI reasoning enabled'}
            </p>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex-1 h-full min-h-0 pb-[78px] lg:pb-0 flex bg-slate-50 dark:bg-[#0b0d12] text-slate-900 dark:text-white overflow-hidden">
      {/* Desktop Conversation Sidebar */}
      <div className="hidden md:block w-[240px] shrink-0 h-full">{historySidebar}</div>

      {/* Mobile History Drawer */}
      {historyOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="w-[265px] max-w-[82vw] h-full shadow-2xl">{historySidebar}</div>
          <div className="flex-1 bg-black/50 backdrop-blur-xs" onClick={() => setHistoryOpen(false)} />
        </div>
      )}

      {/* Main Chat Canvas */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Top Bar */}
        <header className="h-14 px-4 border-b border-black/[0.07] dark:border-white/[0.07] bg-white/80 dark:bg-[#0f1118]/85 backdrop-blur-md flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="lg:hidden w-9 h-9 rounded-full hover:bg-black/[0.05] dark:hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              aria-label="Open chat history"
              className="md:hidden w-9 h-9 rounded-full hover:bg-black/[0.05] dark:hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-600 to-purple-600 text-white flex items-center justify-center shadow-md shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-sm font-bold leading-tight truncate">Nexa AI</h1>
              <p className="text-[10.5px] text-slate-500 dark:text-neutral-400 truncate">
                Your built-in assistant for ideas, code & growth
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-full bg-slate-100 dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08]">
            {MODE_OPTIONS.map((opt) => {
              const locked = Boolean(opt.requiresPro && subscriptionTier === 'free');
              const active = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectMode(opt.id)}
                  title={opt.desc}
                  className={`h-7 px-2.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-all ${
                    active
                      ? 'bg-violet-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-neutral-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {locked && <Lock className="w-2.5 h-2.5" />}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Scrollable Message Thread */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5">
          <div className="max-w-3xl mx-auto space-y-5">
            {isGuest && (
              <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs">
                  <Lock className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Guest Preview — sign in to chat live with Nexa AI and save conversations.</span>
                </div>
                <button
                  type="button"
                  onClick={() => onRequireAuth?.('unlock Nexa AI')}
                  className="h-8 px-4 rounded-full bg-amber-500 hover:bg-amber-400 text-[#0c0d10] text-xs font-bold cursor-pointer"
                >
                  Sign In
                </button>
              </div>
            )}

            {!activeConv ? (
              <div className="py-8 sm:py-14 space-y-7 text-center">
                <div className="space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-[22px] bg-gradient-to-br from-indigo-500 via-violet-600 to-purple-600 text-white flex items-center justify-center shadow-[0_14px_34px_-10px_rgba(124,58,237,0.65)]">
                    <Sparkles className="w-8 h-8" />
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                    How can I help you today?
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-neutral-400 max-w-md mx-auto">
                    Ask anything like ChatGPT — write viral scripts, brainstorm business ideas, plan monetization, debug code, or get instant answers.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left max-w-2xl mx-auto">
                  {STARTER_PROMPTS.map((item) => (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => sendPrompt(item.prompt)}
                      className="p-4 rounded-2xl bg-white dark:bg-[#141720] border border-black/[0.07] dark:border-white/[0.08] hover:border-violet-500/50 transition-all text-left cursor-pointer group"
                    >
                      <p className="font-display text-sm font-bold text-slate-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-300">
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1 line-clamp-2">
                        {item.prompt}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              activeConv.messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                        <Sparkles className="w-4 h-4" />
                      </div>
                    )}
                    <div
                      className={`max-w-[84%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-1.5 ${
                        isUser
                          ? 'bg-violet-600 text-white rounded-br-md'
                          : 'bg-white dark:bg-[#151822] border border-black/[0.07] dark:border-white/[0.08] rounded-bl-md'
                      }`}
                    >
                      <div className="whitespace-pre-wrap break-words">{msg.content}</div>
                      <div
                        className={`flex items-center justify-between gap-3 text-[10px] pt-1 ${
                          isUser ? 'text-white/70' : 'text-slate-400 dark:text-neutral-500'
                        }`}
                      >
                        <span>
                          {msg.createdAt}
                          {msg.mode ? ` · ${msg.mode.toUpperCase()}` : ''}
                        </span>
                        {!isUser && (
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.content)}
                            className="inline-flex items-center gap-1 hover:text-violet-400 cursor-pointer"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="w-3 h-3" /> Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" /> Copy
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}

            {loading && (
              <div className="flex gap-3 items-start">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 animate-pulse" />
                </div>
                <div className="rounded-2xl bg-white dark:bg-[#151822] border border-black/[0.07] dark:border-white/[0.08] px-4 py-3 text-xs text-slate-500 dark:text-neutral-400 inline-flex items-center gap-2">
                  <span className="flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-bounce [animation-delay:120ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-bounce [animation-delay:240ms]" />
                  </span>
                  <span>Thinking ({mode})...</span>
                </div>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="rounded-2xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-xs text-rose-600 dark:text-rose-300"
              >
                {errorMsg}
              </div>
            )}

            <div ref={endRef} />
          </div>
        </div>

        {/* Sticky Composer */}
        <form
          onSubmit={handleSubmit}
          className="px-4 py-3 border-t border-black/[0.07] dark:border-white/[0.07] bg-white/90 dark:bg-[#0f1118]/92 backdrop-blur-md shrink-0"
        >
          <div className="max-w-3xl mx-auto flex items-end gap-2">
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendPrompt(input);
                }
              }}
              placeholder={isGuest ? 'Sign in to ask Nexa AI anything...' : 'Message Nexa AI...'}
              className="flex-1 min-h-[44px] max-h-32 px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-[#171a24] border border-black/[0.08] dark:border-white/[0.1] text-sm focus:outline-none focus:border-violet-500 resize-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message to Nexa AI"
              className="w-11 h-11 rounded-2xl bg-violet-600 hover:bg-violet-500 disabled:opacity-45 text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
