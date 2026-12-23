import type {
  BillingCycle,
  CartItem,
  CreatorProfile,
  EarnMission,
  MarketCategory,
  MarketSort,
  NexaAppState,
  Product,
  Reel,
  StyleCategory,
  SubscriptionTier,
} from '../types/nexa';
import { LEE_TO_USD_RATE } from '../data/seed';

export const STORAGE_KEY = 'nexa_app_state_v2';

export function formatCompactCount(count: number): string {
  if (count >= 1_000_000) {
    const val = count / 1_000_000;
    return `${val % 1 === 0 ? val.toFixed(0) : val.toFixed(1)}M`;
  }
  if (count >= 10_000) {
    const val = count / 1_000;
    return `${val % 1 === 0 ? val.toFixed(0) : val.toFixed(2).replace(/0$/, '')}k`;
  }
  if (count >= 1_000) {
    return `${(count / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return String(count);
}

export function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function formatLee(amount: number): string {
  return `${amount.toFixed(2)} LEE`;
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export interface AuthValidationResult {
  valid: boolean;
  errors: {
    name?: string;
    email?: string;
    password?: string;
  };
}

export function validateAuthForm(
  mode: 'signin' | 'signup',
  input: { name?: string; email: string; password: string }
): AuthValidationResult {
  const errors: AuthValidationResult['errors'] = {};
  if (mode === 'signup') {
    const trimmedName = (input.name ?? '').trim();
    if (trimmedName.length < 2) {
      errors.name = 'Enter your full name (at least 2 characters).';
    }
  }
  if (!validateEmail(input.email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (input.password.trim().length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export const PROMO_CODES: Record<string, { label: string; type: 'percent' | 'flat'; value: number }> = {
  NEXA10: { label: '10% off order', type: 'percent', value: 0.1 },
  WELCOME20: { label: '20% off first order', type: 'percent', value: 0.2 },
  LEE5: { label: '$5.00 instant credit', type: 'flat', value: 5 },
};

export function calculateCartSummary(
  cart: CartItem[],
  products: Product[],
  promoCode = ''
): {
  itemCount: number;
  subtotal: number;
  discountAmount: number;
  appliedPromoLabel: string | null;
  rewardCashback: number;
  shipping: number;
  total: number;
} {
  let itemCount = 0;
  let subtotal = 0;

  for (const item of cart) {
    const product = products.find((p) => p.id === item.productId);
    if (!product) continue;
    itemCount += item.quantity;
    subtotal += product.price * item.quantity;
  }

  subtotal = Number(subtotal.toFixed(2));
  const normalizedPromo = promoCode.trim().toUpperCase();
  const promo = normalizedPromo ? PROMO_CODES[normalizedPromo] : undefined;
  let discountAmount = 0;
  if (promo && subtotal > 0) {
    discountAmount =
      promo.type === 'percent'
        ? Number((subtotal * promo.value).toFixed(2))
        : Math.min(subtotal, promo.value);
  }

  const discountedSubtotal = Number(Math.max(0, subtotal - discountAmount).toFixed(2));
  const shipping = discountedSubtotal === 0 || discountedSubtotal >= 75 ? 0 : 6.95;
  const rewardCashback = Number((discountedSubtotal * 0.1).toFixed(2));
  const total = Number((discountedSubtotal + shipping).toFixed(2));

  return {
    itemCount,
    subtotal,
    discountAmount,
    appliedPromoLabel: promo ? promo.label : null,
    rewardCashback,
    shipping,
    total,
  };
}

export function filterAndSortMarketProducts(
  products: Product[],
  category: MarketCategory,
  searchQuery: string,
  sort: MarketSort = 'featured'
): Product[] {
  const query = searchQuery.trim().toLowerCase();
  const filtered = products.filter((p) => {
    const matchesCategory = category === 'All' || p.category === category;
    if (!matchesCategory) return false;
    if (!query) return true;
    return (
      p.title.toLowerCase().includes(query) ||
      p.brand.toLowerCase().includes(query) ||
      p.styleTag.toLowerCase().includes(query) ||
      p.description.toLowerCase().includes(query)
    );
  });

  const sorted = [...filtered];
  if (sort === 'price-asc') sorted.sort((a, b) => a.price - b.price);
  else if (sort === 'price-desc') sorted.sort((a, b) => b.price - a.price);
  else if (sort === 'reward') sorted.sort((a, b) => b.earnUpTo - a.earnUpTo);
  else if (sort === 'rating') sorted.sort((a, b) => b.rating - a.rating);
  return sorted;
}

// Keep backward-compatible alias
export function filterMarketProducts(
  products: Product[],
  category: MarketCategory,
  searchQuery: string
): Product[] {
  return filterAndSortMarketProducts(products, category, searchQuery, 'featured');
}

export function swapLeeValue(leeAmount: number, rate = LEE_TO_USD_RATE): number {
  if (!Number.isFinite(leeAmount) || leeAmount <= 0) return 0;
  return Number((leeAmount * rate).toFixed(2));
}

export function advanceMissionProgress(
  missions: EarnMission[],
  kind: EarnMission['kind'],
  delta = 1
): EarnMission[] {
  return missions.map((m) =>
    m.kind === kind && !m.claimed
      ? { ...m, progress: Math.min(m.target, m.progress + delta) }
      : m
  );
}

export function toggleReelLike(reel: Reel): Reel {
  const nextLiked = !reel.likedByMe;
  return {
    ...reel,
    likedByMe: nextLiked,
    likes: Math.max(0, reel.likes + (nextLiked ? 1 : -1)),
  };
}

export function toggleCategorySelection(
  current: StyleCategory[],
  category: StyleCategory
): StyleCategory[] {
  if (current.includes(category)) {
    return current.filter((c) => c !== category);
  }
  return [...current, category];
}

export function toggleIdInList(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export function addOrIncrementCartItem(
  cart: CartItem[],
  newItem: CartItem
): CartItem[] {
  const existingIndex = cart.findIndex(
    (item) =>
      item.productId === newItem.productId &&
      item.size === newItem.size &&
      item.color === newItem.color
  );
  if (existingIndex >= 0) {
    return cart.map((item, idx) =>
      idx === existingIndex
        ? { ...item, quantity: item.quantity + newItem.quantity }
        : item
    );
  }
  return [...cart, newItem];
}

export function filterSettingsItems<T extends { label: string; section: string; keywords?: string }>(
  items: T[],
  query: string
): T[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return items;
  return items.filter(
    (item) =>
      item.label.toLowerCase().includes(normalized) ||
      item.section.toLowerCase().includes(normalized) ||
      (item.keywords ?? '').toLowerCase().includes(normalized)
  );
}

export function validateHandle(handle: string): boolean {
  return /^@[a-zA-Z0-9._-]{2,30}$/.test(handle.trim());
}

export function normalizeHandleInput(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/\s+/g, '.')
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 30);
  return cleaned ? `@${cleaned}` : '@';
}

export function computeProfileStats(reels: Reel[]): {
  postCount: number;
  totalViews: number;
  totalLikes: number;
  engagementRate: number;
} {
  const postCount = reels.length;
  const totalViews = reels.reduce((sum, r) => sum + r.views, 0);
  const totalLikes = reels.reduce((sum, r) => sum + r.likes, 0);
  const engagementRate =
    totalViews > 0 ? Number(((totalLikes / totalViews) * 100).toFixed(1)) : 0;
  return { postCount, totalViews, totalLikes, engagementRate };
}

export function filterGlobalSearch(
  query: string,
  reels: Reel[],
  products: Product[],
  creators: CreatorProfile[]
): {
  creators: CreatorProfile[];
  reels: Reel[];
  products: Product[];
} {
  const q = query.trim().toLowerCase();
  if (!q) {
    return {
      creators: creators.slice(0, 6),
      reels: reels.slice(0, 6),
      products: products.slice(0, 6),
    };
  }
  return {
    creators: creators.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.handle.toLowerCase().includes(q) ||
        c.bio.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
    ),
    reels: reels.filter(
      (r) =>
        r.caption.toLowerCase().includes(q) ||
        r.creatorHandle.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
    ),
    products: products.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.styleTag.toLowerCase().includes(q)
    ),
  };
}

export function computeAverageRating(ratings: number[]): number {
  if (ratings.length === 0) return 0;
  const sum = ratings.reduce((acc, r) => acc + r, 0);
  return Number((sum / ratings.length).toFixed(1));
}

export function loadPersistedState(fallback: NexaAppState): NexaAppState {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<NexaAppState>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    const existingReels =
      Array.isArray(parsed.reels) && parsed.reels.length > 0 ? parsed.reels : [];
    const existingReelIds = new Set(existingReels.map((r) => r.id));
    const mergedReels =
      existingReels.length > 0
        ? [...existingReels, ...fallback.reels.filter((r) => !existingReelIds.has(r.id))]
        : fallback.reels;

    const existingConvs =
      Array.isArray(parsed.conversations) && parsed.conversations.length > 0
        ? parsed.conversations
        : [];
    const existingConvIds = new Set(existingConvs.map((c) => c.id));
    const mergedConvs =
      existingConvs.length > 0
        ? [...existingConvs, ...fallback.conversations.filter((c) => !existingConvIds.has(c.id))]
        : fallback.conversations;

    const existingNotifs =
      Array.isArray(parsed.notifications) && parsed.notifications.length > 0
        ? parsed.notifications
        : [];
    const existingNotifIds = new Set(existingNotifs.map((n) => n.id));
    const mergedNotifs =
      existingNotifs.length > 0
        ? [...existingNotifs, ...fallback.notifications.filter((n) => !existingNotifIds.has(n.id))]
        : fallback.notifications;

    return {
      ...fallback,
      ...parsed,
      user: { ...fallback.user, ...(parsed.user ?? {}) },
      settings: { ...fallback.settings, ...(parsed.settings ?? {}) },
      products: fallback.products,
      reels: mergedReels,
      missions:
        Array.isArray(parsed.missions) && parsed.missions.length > 0
          ? parsed.missions
          : fallback.missions,
      conversations: mergedConvs,
      notifications: mergedNotifs,
      shopReviews:
        Array.isArray(parsed.shopReviews) && parsed.shopReviews.length > 0
          ? parsed.shopReviews
          : fallback.shopReviews,
      followedShop: typeof parsed.followedShop === 'boolean' ? parsed.followedShop : fallback.followedShop,
      boostedReelIds: Array.isArray(parsed.boostedReelIds) ? parsed.boostedReelIds : fallback.boostedReelIds,
      luckyDropClaimed: typeof parsed.luckyDropClaimed === 'boolean' ? parsed.luckyDropClaimed : fallback.luckyDropClaimed,
      wishlistIds: Array.isArray(parsed.wishlistIds) ? parsed.wishlistIds : fallback.wishlistIds,
    };
  } catch {
    return fallback;
  }
}

export function savePersistedState(state: NexaAppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in sandboxed contexts
  }
}

/* ---- Per-Account Isolation & Device Session Helpers ---- */

export const LAST_SESSION_KEY = 'nexa_last_session_v1';
export const DEVICE_ID_KEY = 'nexa_device_id_v1';

export function sanitizeAccountId(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 64);
  return cleaned || 'default_user';
}

export function getAccountStorageKey(accountId: string): string {
  return `nexa_account_${sanitizeAccountId(accountId)}`;
}

export function getOrCreateDeviceId(): string {
  if (typeof window === 'undefined') return 'NEXA-SSR';
  try {
    const existing = window.localStorage.getItem(DEVICE_ID_KEY);
    if (existing) return existing;
    const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
    const id = `NXD-${Date.now().toString(36).slice(-4).toUpperCase()}-${rand}`;
    window.localStorage.setItem(DEVICE_ID_KEY, id);
    return id;
  } catch {
    return 'NXD-LOCAL';
  }
}

export function saveLastSession(session: { accountId: string; isGuest: boolean } | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!session) window.localStorage.removeItem(LAST_SESSION_KEY);
    else window.localStorage.setItem(LAST_SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore
  }
}

export function loadLastSession(): { accountId: string; isGuest: boolean } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LAST_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { accountId?: unknown; isGuest?: unknown };
    if (typeof parsed.accountId !== 'string' || !parsed.accountId) return null;
    return { accountId: parsed.accountId, isGuest: Boolean(parsed.isGuest) };
  } catch {
    return null;
  }
}

export function createFreshAccountState(
  payload: {
    id: string;
    name: string;
    email: string;
    handle: string;
    bio?: string;
    avatarUrl: string;
    selectedCategories?: StyleCategory[];
    profileComplete?: boolean;
  },
  template: NexaAppState
): NexaAppState {
  const communityReels = template.reels.filter((r) => !r.userCreated).map((r) => ({
    ...r,
    likedByMe: false,
    savedByMe: false,
    followingCreator: false,
  }));
  const cleanCode = `NEXA-${(payload.handle.replace(/^@/, '').toUpperCase().slice(0, 6) || 'USER')}${Math.floor(10 + Math.random() * 89)}`;

  return {
    ...template,
    isAuthenticated: true,
    isGuest: false,
    accountId: sanitizeAccountId(payload.id),
    deviceId: getOrCreateDeviceId(),
    authStep: 'welcome',
    user: {
      id: sanitizeAccountId(payload.id),
      name: payload.name,
      handle: payload.handle.startsWith('@') ? payload.handle : `@${payload.handle}`,
      email: payload.email,
      location: 'Global',
      bio: payload.bio ?? '',
      avatarUrl: payload.avatarUrl,
      verified: false,
      followers: 0,
      following: 0,
      selectedCategories: payload.selectedCategories?.length
        ? payload.selectedCategories
        : ['Minimal'],
      joinedAt: new Date().toISOString().slice(0, 10),
      profileComplete: payload.profileComplete ?? true,
      highlights: [],
    },
    reels: communityReels,
    products: template.products,
    wishlistIds: [],
    cart: [],
    orders: [],
    walletBalance: 0,
    leeBalance: 5, // Welcome starter reward
    streakDays: 1,
    dailyCheckedIn: false,
    referralCode: cleanCode,
    invitedCount: 0,
    watchSecondsEarned: 0,
    missions: template.missions.map((m) => ({ ...m, progress: 0, claimed: false })),
    transactions: [
      {
        id: `tx-welcome-${Date.now()}`,
        label: 'Welcome Starter Bonus',
        detail: 'New Nexa account reward',
        amount: 5,
        currency: 'LEE',
        type: 'earn',
        date: 'Just now',
      },
    ],
    notifications: [
      {
        id: `n-welcome-${Date.now()}`,
        title: `Welcome to Nexa, ${payload.name}!`,
        message: 'Your private account is isolated to your profile. Start watching, creating, and earning.',
        timeAgo: 'Just now',
        read: false,
        kind: 'system',
      },
    ],
    conversations: [
      {
        id: `conv-support-${sanitizeAccountId(payload.id)}`,
        creatorHandle: '@nexasupport',
        creatorName: 'Nexa Support',
        creatorAvatar: template.products[8]?.imageUrl ?? payload.avatarUrl,
        verified: true,
        unread: true,
        online: true,
        pinned: true,
        messages: [
          {
            id: `msg-welcome-${Date.now()}`,
            sender: 'them',
            text: `Hi ${payload.name}! Welcome to Nexa. Your messages, orders, and earnings belong exclusively to this account.`,
            time: 'Now',
          },
        ],
      },
    ],
    followedShop: false,
    boostedReelIds: [],
    luckyDropClaimed: false,
    subscriptionTier: 'free',
    billingCycle: 'monthly',
    monetization: {
      adShareEnabled: true,
      fanMembershipsEnabled: false,
      membershipPrice: 9.99,
      ppvDropsEnabled: false,
      liveGiftBoostEnabled: false,
    },
    claimedDealIds: [],
    aiConversations: [],
    lastCloudSync: undefined,
    settings: {
      ...template.settings,
      autoScroll: false,
    },
  };
}

export function loadAccountState(accountId: string, fallback: NexaAppState): NexaAppState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getAccountStorageKey(accountId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<NexaAppState>;
    if (!parsed || typeof parsed !== 'object') return null;

    const existingReels = Array.isArray(parsed.reels) ? parsed.reels : [];
    const existingReelIds = new Set(existingReels.map((r) => r.id));
    const mergedReels =
      existingReels.length > 0
        ? [
            ...existingReels,
            ...fallback.reels.filter((r) => !r.userCreated && !existingReelIds.has(r.id)),
          ]
        : fallback.reels.filter((r) => !r.userCreated);

    return {
      ...fallback,
      ...parsed,
      accountId: sanitizeAccountId(accountId),
      deviceId: getOrCreateDeviceId(),
      isGuest: false,
      user: { ...fallback.user, ...(parsed.user ?? {}) },
      settings: { ...fallback.settings, ...(parsed.settings ?? {}) },
      monetization: {
        adShareEnabled: true,
        fanMembershipsEnabled: false,
        membershipPrice: 9.99,
        ppvDropsEnabled: false,
        liveGiftBoostEnabled: false,
        ...(fallback.monetization ?? {}),
        ...(parsed.monetization ?? {}),
      },
      products: fallback.products,
      reels: mergedReels,
      missions: Array.isArray(parsed.missions) && parsed.missions.length > 0 ? parsed.missions : fallback.missions,
      conversations: Array.isArray(parsed.conversations) ? parsed.conversations : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      aiConversations: Array.isArray(parsed.aiConversations) ? parsed.aiConversations : [],
      claimedDealIds: Array.isArray(parsed.claimedDealIds) ? parsed.claimedDealIds : [],
    };
  } catch {
    return null;
  }
}

export function saveAccountState(accountId: string, state: NexaAppState): void {
  if (typeof window === 'undefined' || !accountId) return;
  try {
    window.localStorage.setItem(getAccountStorageKey(accountId), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

/* ---- Monetization & Subscription Logic ---- */

export function getEarnMultiplier(tier: SubscriptionTier = 'free'): number {
  if (tier === 'elite') return 5;
  if (tier === 'creator') return 2;
  return 1;
}

export function getPlanMonthlyPrice(
  tier: SubscriptionTier,
  billing: BillingCycle = 'monthly'
): number {
  if (tier === 'free') return 0;
  if (tier === 'creator') return billing === 'yearly' ? 7.99 : 9.99;
  return billing === 'yearly' ? 23.99 : 29.99;
}

export function estimateMonthlyRevenue(input: {
  monthlyViews: number;
  followers: number;
  tier: SubscriptionTier;
  adShareEnabled: boolean;
  memberPrice: number;
}): {
  adRevenue: number;
  membershipRevenue: number;
  tipsEstimate: number;
  total: number;
} {
  const views = Math.max(0, input.monthlyViews);
  const followers = Math.max(0, input.followers);
  const cpm = input.tier === 'elite' ? 4.8 : input.tier === 'creator' ? 2.6 : 1.0;
  const adRevenue = input.adShareEnabled ? Number(((views / 1000) * cpm).toFixed(2)) : 0;
  const memberConversion = input.tier === 'elite' ? 0.02 : input.tier === 'creator' ? 0.012 : 0.004;
  const memberShare = input.tier === 'elite' ? 0.92 : input.tier === 'creator' ? 0.85 : 0.7;
  const membershipRevenue = Number((followers * memberConversion * input.memberPrice * memberShare).toFixed(2));
  const tipsRate = input.tier === 'elite' ? 0.95 : input.tier === 'creator' ? 0.88 : 0.75;
  const tipsEstimate = Number((((views / 5000) * 1.4) * tipsRate).toFixed(2));
  const total = Number((adRevenue + membershipRevenue + tipsEstimate).toFixed(2));
  return { adRevenue, membershipRevenue, tipsEstimate, total };
}
