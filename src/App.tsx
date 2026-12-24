import { useCallback, useEffect, useState } from 'react';
import type {
  AuthStep,
  BillingCycle,
  BrandDeal,
  ContentReport,
  CreatorProfile,
  MarketingCampaign,
  MonetizationSettings,
  NexaAiConversation,
  NexaAppState,
  NexaSettings,
  OrderRecord,
  PostingJob,
  Product,
  ProfileHighlight,
  Reel,
  ReelDraft,
  ServiceBooking,
  StreamingPlatform,
  StyleCategory,
  SubscriptionTier,
  UserAccount,
  ViewTab,
  ViralTrack,
} from './types/nexa';
import { SEED_MARKETING_CAMPAIGNS } from './data/contentHub';
import {
  ASSETS,
  CREATOR_DIRECTORY,
  INITIAL_STATE,
  LEE_TO_USD_RATE,
  SEED_BRAND_DEALS,
} from './data/seed';
import {
  addOrIncrementCartItem,
  advanceMissionProgress,
  calculateCartSummary,
  createFreshAccountState,
  getEarnMultiplier,
  getOrCreateDeviceId,
  loadAccountState,
  loadLastSession,
  sanitizeAccountId,
  saveAccountState,
  saveLastSession,
  swapLeeValue,
  toggleCategorySelection,
  toggleIdInList,
  toggleReelLike,
} from './utils/nexaLogic';
import { AuthFlow } from './components/AuthFlow';
import { DesktopSidebar, MobileBottomNav } from './components/NavigationShell';
import { WatchFeed } from './components/WatchFeed';
import { MarketView } from './components/MarketView';
import { CategoryProfileView } from './components/CategoryProfileView';
import { EarnView } from './components/EarnView';
import { CreateView } from './components/CreateView';
import { AlertsView } from './components/AlertsView';
import { SettingsView } from './components/SettingsView';
import { WifiOff } from 'lucide-react';
import { AdsProfileView } from './components/AdsProfileView';
import { DiscoverHubView, type DiscoverSubTab } from './components/DiscoverHubView';
import { MusicProfileModal } from './components/MusicProfileModal';
import { MusicStreamingModal } from './components/MusicStreamingModal';
import { NexaAiView } from './components/NexaAiView';
import { MonetizationProView } from './components/MonetizationProView';
import {
  AuthGateModal,
  GuestPreviewBanner,
  WelcomeTutorialModal,
} from './components/GuestOverlays';
import { useFirebase } from './firebase/useFirebaseAuth';
import {
  loadUserProfileFromCloud,
  publishReelToCloud,
  saveOrderToCloud,
  saveShopReviewToCloud,
  syncUserProfileToCloud,
} from './firebase/firestoreService';
import { useNetworkStatus } from './hooks/useNetworkStatus';
import {
  ArTryOnModal,
  BagDrawer,
  CommentsDrawer,
  CreatorProfileModal,
  ProductDetailModal,
  ShareSheetModal,
} from './components/DrawersAndModals';
import { GlobalSearchModal } from './components/GlobalSearchModal';

function buildGuestPreviewState(): NexaAppState {
  const communityReels = INITIAL_STATE.reels
    .filter((r) => !r.userCreated)
    .map((r) => ({
      ...r,
      likedByMe: false,
      savedByMe: false,
      followingCreator: false,
    }));

  return {
    ...INITIAL_STATE,
    isAuthenticated: true,
    isGuest: true,
    accountId: 'guest_preview',
    deviceId: getOrCreateDeviceId(),
    user: {
      id: 'guest_preview',
      name: 'Guest Viewer',
      handle: '@guest',
      email: '',
      location: 'Preview Mode',
      bio: 'Sign in to customize your profile, post videos, shop, and earn rewards.',
      avatarUrl: ASSETS.appLogo,
      verified: false,
      followers: 0,
      following: 0,
      selectedCategories: ['Minimal'],
      joinedAt: new Date().toISOString().slice(0, 10),
      profileComplete: false,
      highlights: [],
    },
    reels: communityReels,
    wishlistIds: [],
    cart: [],
    orders: [],
    walletBalance: 0,
    leeBalance: 0,
    streakDays: 0,
    dailyCheckedIn: false,
    referralCode: 'SIGN-IN-FIRST',
    invitedCount: 0,
    watchSecondsEarned: 0,
    missions: INITIAL_STATE.missions.map((m) => ({ ...m, progress: 0, claimed: false })),
    transactions: [],
    notifications: [],
    conversations: [],
    boostedReelIds: [],
    claimedDealIds: [],
    aiConversations: [],
    subscriptionTier: 'free',
    billingCycle: 'monthly',
    monetization: {
      adShareEnabled: true,
      fanMembershipsEnabled: false,
      membershipPrice: 9.99,
      ppvDropsEnabled: false,
      liveGiftBoostEnabled: false,
    },
    settings: {
      ...INITIAL_STATE.settings,
      autoScroll: false,
    },
  };
}

function getInitialAppState(): NexaAppState {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('guest') === '1') {
      return buildGuestPreviewState();
    }
    const last = loadLastSession();
    if (last && !last.isGuest) {
      const restored = loadAccountState(last.accountId, INITIAL_STATE);
      if (restored) {
        return { ...restored, isAuthenticated: true, isGuest: false };
      }
    }
  }
  return {
    ...INITIAL_STATE,
    isAuthenticated: false,
    isGuest: false,
    deviceId: getOrCreateDeviceId(),
  };
}

export default function App() {
  const [state, setState] = useState<NexaAppState>(getInitialAppState);
  const [activeTab, setActiveTab] = useState<ViewTab>('watch');
  const [activeReelIndex, setActiveReelIndex] = useState(0);
  const [bagOpen, setBagOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [commentReelId, setCommentReelId] = useState<string | null>(null);
  const [shareReelId, setShareReelId] = useState<string | null>(null);
  const [creatorHandleOpen, setCreatorHandleOpen] = useState<string | null>(null);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [arTarget, setArTarget] = useState<{ reel: Reel; product: Product } | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Guest locking & tutorial overlays
  const [authGateLabel, setAuthGateLabel] = useState<string | null>(null);
  const [tutorialOpen, setTutorialOpen] = useState(false);

  // Discover Hub & Create presets
  const [discoverSubTab, setDiscoverSubTab] = useState<DiscoverSubTab>('music');
  const [marketInitialSection, setMarketInitialSection] = useState<'products' | 'services'>('products');
  const [streamingTrack, setStreamingTrack] = useState<ViralTrack | null>(null);
  const [profileTrack, setProfileTrack] = useState<ViralTrack | null>(null);
  const [safeSearch, setSafeSearch] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const saved = window.localStorage.getItem('nexa_safe_search');
    return saved === null ? true : saved === 'true';
  });
  const [preferredStreamPlatform, setPreferredStreamPlatform] = useState<StreamingPlatform>(() => {
    if (typeof window === 'undefined') return 'youtube';
    const saved = window.localStorage.getItem('nexa_preferred_stream') as StreamingPlatform | null;
    return saved || 'youtube';
  });
  const [createPresetSound, setCreatePresetSound] = useState<string | undefined>(undefined);
  const [createPresetImage, setCreatePresetImage] = useState<string | undefined>(undefined);
  const [activeDraft, setActiveDraft] = useState<ReelDraft | null>(null);
  const [postingJob, setPostingJob] = useState<PostingJob | null>(null);

  const toggleSafeSearch = useCallback(() => {
    setSafeSearch((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('nexa_safe_search', String(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const {
    firebaseUser,
    connectionStatus,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    signOutFirebase,
  } = useFirebase();
  const network = useNetworkStatus();

  const isGuest = Boolean(state.isGuest);
  const subscriptionTier: SubscriptionTier = state.subscriptionTier ?? 'free';
  const billingCycle: BillingCycle = state.billingCycle ?? 'monthly';
  const earnMultiplier = getEarnMultiplier(subscriptionTier);
  const monetization: MonetizationSettings = state.monetization ?? {
    adShareEnabled: true,
    fanMembershipsEnabled: false,
    membershipPrice: 9.99,
    ppvDropsEnabled: false,
    liveGiftBoostEnabled: false,
  };

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2400);
  }, []);

  const requireAuth = useCallback(
    (actionLabel: string): boolean => {
      if (state.isGuest) {
        setAuthGateLabel(actionLabel);
        return false;
      }
      return true;
    },
    [state.isGuest]
  );

  // Persist strictly per-account (never one global shared account key!)
  useEffect(() => {
    if (!state.isAuthenticated || state.isGuest || !state.accountId) return;
    saveAccountState(state.accountId, state);
    saveLastSession({ accountId: state.accountId, isGuest: false });
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [state.settings.darkMode]);

  const syncToCloud = useCallback(async () => {
    if (!firebaseUser || !network.isOnline || state.isGuest) return;
    try {
      await syncUserProfileToCloud({
        user: state.user,
        walletBalance: state.walletBalance,
        leeBalance: state.leeBalance,
        streakDays: state.streakDays,
        privateProfile: state.settings.privateProfile,
        connectedWallet: state.settings.connectedWallet,
      });
      const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setState((prev) => ({ ...prev, lastCloudSync: stamp }));
    } catch {
      // Structured Firestore error logged inside firestoreService
    }
  }, [
    firebaseUser,
    network.isOnline,
    state.isGuest,
    state.user,
    state.walletBalance,
    state.leeBalance,
    state.streakDays,
    state.settings.privateProfile,
    state.settings.connectedWallet,
  ]);

  const unreadAlerts = isGuest
    ? 0
    : state.notifications.filter((n) => !n.read).length +
      state.conversations.filter((c) => c.unread).length;
  const cartSummary = calculateCartSummary(state.cart, state.products);
  const commentReel = commentReelId
    ? state.reels.find((r) => r.id === commentReelId) ?? null
    : null;
  const shareReel = shareReelId
    ? state.reels.find((r) => r.id === shareReelId) ?? null
    : null;
  const activeCreator = creatorHandleOpen ? CREATOR_DIRECTORY[creatorHandleOpen] ?? null : null;

  const hydrateFromFirestore = async (uid: string, accountId: string) => {
    if (!network.isOnline) return;
    try {
      const cloudDoc = await loadUserProfileFromCloud(uid);
      if (!cloudDoc) return;
      setState((prev) => {
        if (prev.accountId !== accountId || prev.isGuest) return prev;
        return {
          ...prev,
          walletBalance:
            typeof cloudDoc.walletBalance === 'number' ? cloudDoc.walletBalance : prev.walletBalance,
          leeBalance:
            typeof cloudDoc.leeBalance === 'number' ? cloudDoc.leeBalance : prev.leeBalance,
          streakDays:
            typeof cloudDoc.streakDays === 'number' ? cloudDoc.streakDays : prev.streakDays,
          user: {
            ...prev.user,
            name: typeof cloudDoc.name === 'string' && cloudDoc.name ? cloudDoc.name : prev.user.name,
            handle:
              typeof cloudDoc.handle === 'string' && cloudDoc.handle
                ? cloudDoc.handle
                : prev.user.handle,
            bio: typeof cloudDoc.bio === 'string' ? cloudDoc.bio : prev.user.bio,
            avatarUrl:
              typeof cloudDoc.avatarUrl === 'string' && cloudDoc.avatarUrl
                ? cloudDoc.avatarUrl
                : prev.user.avatarUrl,
            followers:
              typeof cloudDoc.followers === 'number' ? cloudDoc.followers : prev.user.followers,
            following:
              typeof cloudDoc.following === 'number' ? cloudDoc.following : prev.user.following,
          },
          lastCloudSync: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
      });
    } catch {
      // Ignore offline/missing doc errors gracefully
    }
  };

  const handleCompleteAuth = (payload: {
    name: string;
    email: string;
    handle?: string;
    bio?: string;
    avatarUrl?: string;
    isNewUser: boolean;
    uid?: string;
  }) => {
    const cleanEmail = payload.email.trim().toLowerCase();
    const accountId = sanitizeAccountId(payload.uid || cleanEmail);
    const slug =
      payload.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '.')
        .replace(/^\.+|\.+$/g, '') || 'member';
    const resolvedHandle = payload.handle ?? `@${slug}`;

    const existing = loadAccountState(accountId, INITIAL_STATE);
    const nextState =
      existing && !payload.isNewUser
        ? {
            ...existing,
            isAuthenticated: true,
            isGuest: false,
            accountId,
            deviceId: getOrCreateDeviceId(),
            user: {
              ...existing.user,
              name: payload.name || existing.user.name,
              email: cleanEmail,
              handle: payload.handle ?? existing.user.handle,
              avatarUrl: payload.avatarUrl || existing.user.avatarUrl,
            },
          }
        : createFreshAccountState(
            {
              id: accountId,
              name: payload.name,
              email: cleanEmail,
              handle: resolvedHandle,
              bio: payload.bio,
              avatarUrl: payload.avatarUrl || ASSETS.appLogo,
              selectedCategories: state.user.selectedCategories,
              profileComplete: true,
            },
            INITIAL_STATE
          );

    saveAccountState(accountId, nextState);
    saveLastSession({ accountId, isGuest: false });
    setState(nextState);
    setAuthGateLabel(null);
    setTutorialOpen(false);
    setActiveReelIndex(0);
    setActiveTab(payload.isNewUser ? 'profile' : 'watch');
    notify(
      payload.isNewUser
        ? `Welcome to Nexa, ${payload.name}! Your private account is ready.`
        : `Signed in as ${payload.name}`
    );

    if (payload.uid) {
      hydrateFromFirestore(payload.uid, accountId);
    }
  };

  const handleGoogleSignIn = async () => {
    const fbUser = await signInWithGoogle();
    const displayName = fbUser.displayName || 'Nexa Member';
    const emailAddr = (fbUser.email || `${fbUser.uid}@google.nexa`).toLowerCase();
    const handleSlug =
      emailAddr.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 20) || 'nexauser';
    const accountId = sanitizeAccountId(fbUser.uid);

    const existing = loadAccountState(accountId, INITIAL_STATE);
    const nextState = existing
      ? {
          ...existing,
          isAuthenticated: true,
          isGuest: false,
          accountId,
          deviceId: getOrCreateDeviceId(),
          user: {
            ...existing.user,
            email: emailAddr,
            avatarUrl: fbUser.photoURL || existing.user.avatarUrl,
          },
        }
      : createFreshAccountState(
          {
            id: accountId,
            name: displayName,
            email: emailAddr,
            handle: `@${handleSlug}`,
            avatarUrl: fbUser.photoURL || ASSETS.appLogo,
            profileComplete: true,
          },
          INITIAL_STATE
        );

    saveAccountState(accountId, nextState);
    saveLastSession({ accountId, isGuest: false });
    setState(nextState);
    setAuthGateLabel(null);
    setTutorialOpen(false);
    setActiveTab('watch');
    notify(`Signed in privately as ${displayName}`);

    await hydrateFromFirestore(fbUser.uid, accountId);
    if (network.isOnline) {
      syncUserProfileToCloud({
        user: nextState.user,
        walletBalance: nextState.walletBalance,
        leeBalance: nextState.leeBalance,
        streakDays: nextState.streakDays,
        privateProfile: nextState.settings.privateProfile,
        connectedWallet: nextState.settings.connectedWallet,
      }).catch(() => {});
    }
  };

  const handleEmailSignIn = async (email: string, password: string) => {
    try {
      const fbUser = await signInWithEmail(email, password);
      return { uid: fbUser.uid, name: fbUser.displayName ?? undefined };
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      // If Email/Password provider isn't turned on yet in Firebase Console, fall back cleanly to isolated per-email account
      if (msg.includes('operation-not-allowed') || msg.includes('configuration-not-found')) {
        return null;
      }
      if (msg.includes('invalid-credential') || msg.includes('wrong-password')) {
        throw new Error('Incorrect email or password.');
      }
      if (msg.includes('user-not-found')) {
        throw new Error('No account found for this email. Switch to Create Account.');
      }
      throw new Error('Could not sign in right now. Please try again or use Google.');
    }
  };

  const handleEmailSignUp = async (name: string, email: string, password: string) => {
    try {
      const fbUser = await signUpWithEmail(name, email, password);
      return { uid: fbUser.uid };
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('operation-not-allowed') || msg.includes('configuration-not-found')) {
        return null;
      }
      if (msg.includes('email-already-in-use')) {
        throw new Error('That email already has a Nexa account. Switch to Sign In.');
      }
      throw new Error('Could not create your account right now. Please try again.');
    }
  };

  const handleGuestEnter = () => {
    setState(buildGuestPreviewState());
    saveLastSession({ accountId: 'guest_preview', isGuest: true });
    setActiveTab('watch');
    setTutorialOpen(true);
  };

  const handleExitToAuth = (targetStep: AuthStep = 'signin') => {
    setAuthGateLabel(null);
    setTutorialOpen(false);
    setState((prev) => ({ ...prev, isAuthenticated: false, authStep: targetStep }));
  };

  const handleSignOut = () => {
    saveLastSession(null);
    signOutFirebase().catch(() => {});
    setAuthGateLabel(null);
    setTutorialOpen(false);
    setActiveConversationId(null);
    setState({
      ...INITIAL_STATE,
      isAuthenticated: false,
      isGuest: false,
      authStep: 'signin',
      deviceId: getOrCreateDeviceId(),
    });
  };

  const handleReelViewed = useCallback(
    (reelId: string) => {
      setState((prev) => {
        if (prev.isGuest) return prev;
        const target = prev.reels.find((r) => r.id === reelId);
        if (!target) return prev;
        const mult = getEarnMultiplier(prev.subscriptionTier);
        return {
          ...prev,
          watchSecondsEarned: Math.min(300, prev.watchSecondsEarned + 15),
          leeBalance: Number((prev.leeBalance + 0.05 * mult).toFixed(2)),
          missions: advanceMissionProgress(prev.missions, 'scroll', 1),
        };
      });
    },
    []
  );

  const handleToggleCategory = (category: StyleCategory) => {
    if (state.isAuthenticated && !requireAuth('customize your category profile')) return;
    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        selectedCategories: toggleCategorySelection(prev.user.selectedCategories, category),
      },
    }));
  };

  const handleToggleWishlist = (productId: string) => {
    if (!requireAuth('save items to your wishlist')) return;
    setState((prev) => {
      const exists = prev.wishlistIds.includes(productId);
      notify(exists ? 'Removed from wishlist' : 'Saved to wishlist');
      return { ...prev, wishlistIds: toggleIdInList(prev.wishlistIds, productId) };
    });
  };

  const handleAddToBag = (product: Product, size: string, color: string, openBag = false) => {
    if (!requireAuth('add products to your bag and order')) return;
    setState((prev) => ({
      ...prev,
      cart: addOrIncrementCartItem(prev.cart, {
        productId: product.id,
        quantity: 1,
        size,
        color,
      }),
    }));
    if (openBag) setBagOpen(true);
    else notify(`Added ${product.title} to bag`);
  };

  const handleQuickBuy = (product: Product) => {
    handleAddToBag(product, product.sizes[0] ?? 'One Size', product.colors[0] ?? 'Default', true);
  };

  const handleCheckout = (options: {
    promoCode: string;
    shippingAddress: string;
    paymentMethod: string;
  }): OrderRecord | null => {
    if (!requireAuth('place an order')) return null;
    if (state.cart.length === 0) return null;
    const summary = calculateCartSummary(state.cart, state.products, options.promoCode);
    const order: OrderRecord = {
      id: `NX-${Math.floor(4100 + Math.random() * 5800)}`,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      status: 'Confirmed',
      shippingAddress: options.shippingAddress,
      paymentMethod: options.paymentMethod,
      promoCode: options.promoCode || undefined,
      discountAmount: summary.discountAmount || undefined,
      items: state.cart
        .map((c) => {
          const p = state.products.find((prod) => prod.id === c.productId);
          if (!p) return null;
          return {
            productId: p.id,
            title: p.title,
            price: p.price,
            quantity: c.quantity,
            size: c.size,
            imageUrl: p.imageUrl,
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x)),
      total: summary.total,
      rewardEarned: summary.rewardCashback,
    };

    setState((prev) => ({
      ...prev,
      cart: [],
      orders: [order, ...prev.orders],
      walletBalance: Number((prev.walletBalance + order.rewardEarned).toFixed(2)),
      transactions: [
        {
          id: `tx-${Date.now()}`,
          label: `Cashback · Order #${order.id}`,
          detail: '10% Nexa Market reward',
          amount: order.rewardEarned,
          currency: 'USD',
          type: 'earn',
          date: 'Just now',
        },
        ...prev.transactions,
      ],
      notifications: [
        {
          id: `n-${Date.now()}`,
          title: `Order #${order.id} confirmed`,
          message: `Preparing ${order.items.length} item(s). Earned +$${order.rewardEarned.toFixed(2)} cashback.`,
          timeAgo: 'Just now',
          read: false,
          kind: 'order',
        },
        ...prev.notifications,
      ],
    }));

    if (firebaseUser && network.isOnline) {
      saveOrderToCloud(order).catch(() => {});
    }

    return order;
  };

  const handleToggleLike = (reelId: string) => {
    if (!requireAuth('like posts')) return;
    setState((prev) => ({
      ...prev,
      reels: prev.reels.map((r) => (r.id === reelId ? toggleReelLike(r) : r)),
      missions: advanceMissionProgress(prev.missions, 'like', 1),
    }));
  };

  const handleToggleSave = (reelId: string) => {
    if (!requireAuth('bookmark posts')) return;
    setState((prev) => ({
      ...prev,
      reels: prev.reels.map((r) => (r.id === reelId ? { ...r, savedByMe: !r.savedByMe } : r)),
    }));
  };

  const handleToggleFollow = (reelId: string) => {
    if (!requireAuth('follow creators')) return;
    setState((prev) => ({
      ...prev,
      reels: prev.reels.map((r) =>
        r.id === reelId ? { ...r, followingCreator: !r.followingCreator } : r
      ),
      missions: advanceMissionProgress(prev.missions, 'follow', 1),
    }));
  };

  const handleToggleFollowByHandle = (handle: string) => {
    if (!requireAuth('follow creators')) return;
    setState((prev) => {
      const currentlyFollowing = prev.reels.some(
        (r) => r.creatorHandle === handle && r.followingCreator
      );
      return {
        ...prev,
        reels: prev.reels.map((r) =>
          r.creatorHandle === handle ? { ...r, followingCreator: !currentlyFollowing } : r
        ),
        missions: !currentlyFollowing
          ? advanceMissionProgress(prev.missions, 'follow', 1)
          : prev.missions,
      };
    });
  };

  const handleSendLeeTip = (reelId: string, amountLee: number) => {
    if (!requireAuth('send creator tips')) return;
    if (state.leeBalance < amountLee) {
      notify('Not enough LEE tokens — claim a mission in Earn!');
      return;
    }
    const targetReel = state.reels.find((r) => r.id === reelId);
    setState((prev) => ({
      ...prev,
      leeBalance: Number((prev.leeBalance - amountLee).toFixed(2)),
      reels: prev.reels.map((r) =>
        r.id === reelId
          ? { ...r, tipsReceived: Number((r.tipsReceived + amountLee).toFixed(2)) }
          : r
      ),
      missions: advanceMissionProgress(prev.missions, 'tip', 1),
      transactions: [
        {
          id: `tx-${Date.now()}`,
          label: 'Creator LEE Tip',
          detail: `Donated to ${targetReel?.creatorHandle ?? 'creator'}`,
          amount: -amountLee,
          currency: 'LEE',
          type: 'tip',
          date: 'Just now',
        },
        ...prev.transactions,
      ],
    }));
    notify(`Donated ${amountLee} LEE to ${targetReel?.creatorHandle ?? 'creator'}`);
  };

  const handleCopyReelLink = (reel: Reel) => {
    setState((prev) => ({
      ...prev,
      reels: prev.reels.map((r) => (r.id === reel.id ? { ...r, shares: r.shares + 1 } : r)),
    }));
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    notify('Reel link copied');
  };

  const handleSendReelToFriend = (reel: Reel, conversationId: string) => {
    if (!requireAuth('share posts in Direct Messages')) return;
    setState((prev) => ({
      ...prev,
      reels: prev.reels.map((r) => (r.id === reel.id ? { ...r, shares: r.shares + 1 } : r)),
      conversations: prev.conversations.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              messages: [
                ...c.messages,
                {
                  id: `msg-${Date.now()}`,
                  sender: 'me',
                  text: `Check out ${reel.creatorHandle}'s look: "${reel.caption.slice(0, 60)}"`,
                  time: 'Just now',
                  sharedReelId: reel.id,
                },
              ],
            }
          : c
      ),
    }));
    notify('Shared to Direct Messages');
  };

  const handleMessageCreator = (creator: CreatorProfile) => {
    if (!requireAuth(`message ${creator.name}`)) return;
    const existing = state.conversations.find((c) => c.creatorHandle === creator.handle);
    if (existing) {
      setActiveConversationId(existing.id);
    } else {
      const newId = `conv-${Date.now()}`;
      setState((prev) => ({
        ...prev,
        conversations: [
          {
            id: newId,
            creatorHandle: creator.handle,
            creatorName: creator.name,
            creatorAvatar: creator.avatarUrl,
            verified: creator.verified,
            unread: false,
            messages: [
              {
                id: `msg-${Date.now()}`,
                sender: 'them',
                text: `Hey! Thanks for reaching out to ${creator.name}. How can I help?`,
                time: 'Now',
              },
            ],
          },
          ...prev.conversations,
        ],
      }));
      setActiveConversationId(newId);
    }
    setActiveTab('alerts');
  };

  const handleSendMessage = (conversationId: string, text: string) => {
    if (!requireAuth('send messages')) return;
    setState((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              unread: false,
              messages: [
                ...c.messages,
                { id: `msg-${Date.now()}`, sender: 'me', text, time: 'Now' },
                {
                  id: `msg-${Date.now() + 1}`,
                  sender: 'them',
                  text: 'Thanks for the message! Just replied — check our shop link for latest drops.',
                  time: 'Now',
                },
              ],
            }
          : c
      ),
    }));
  };

  const handleAddComment = (reelId: string, text: string) => {
    if (!requireAuth('post comments')) return;
    setState((prev) => ({
      ...prev,
      reels: prev.reels.map((r) =>
        r.id === reelId
          ? {
              ...r,
              comments: [
                {
                  id: `c-${Date.now()}`,
                  authorName: prev.user.name,
                  authorHandle: prev.user.handle,
                  text,
                  createdAt: 'Just now',
                  likes: 0,
                  likedByMe: false,
                },
                ...r.comments,
              ],
            }
          : r
      ),
      missions: advanceMissionProgress(prev.missions, 'comment', 1),
    }));
  };

  const handleLikeComment = (reelId: string, commentId: string) => {
    if (!requireAuth('like comments')) return;
    setState((prev) => ({
      ...prev,
      reels: prev.reels.map((r) =>
        r.id === reelId
          ? {
              ...r,
              comments: r.comments.map((c) =>
                c.id === commentId
                  ? { ...c, likedByMe: !c.likedByMe, likes: c.likes + (c.likedByMe ? -1 : 1) }
                  : c
              ),
            }
          : r
      ),
    }));
  };

  const handlePublishReel = (reel: Reel) => {
    if (!requireAuth('publish reels')) return;
    const reward = Number((1.5 * earnMultiplier).toFixed(2));
    const draftIdToRemove = activeDraft?.id;

    // Start background posting progress pill on Watch
    setPostingJob({
      id: `job-${Date.now()}`,
      title: reel.title || reel.caption.slice(0, 28) || 'New reel',
      imageUrl: reel.imageUrl,
      progress: 18,
    });
    setActiveReelIndex(0);
    setActiveTab('watch');

    const step1 = window.setTimeout(() => {
      setPostingJob((prev) => (prev ? { ...prev, progress: 52 } : null));
    }, 380);
    const step2 = window.setTimeout(() => {
      setPostingJob((prev) => (prev ? { ...prev, progress: 84 } : null));
    }, 820);
    const finish = window.setTimeout(() => {
      setState((prev) => ({
        ...prev,
        reels: [
          { ...reel, userCreated: true, soundTrack: reel.soundTrack || 'Original Audio' },
          ...prev.reels,
        ],
        drafts: draftIdToRemove
          ? (prev.drafts ?? []).filter((d) => d.id !== draftIdToRemove)
          : prev.drafts,
        leeBalance: Number((prev.leeBalance + reward).toFixed(2)),
        transactions: [
          {
            id: `tx-${Date.now()}`,
            label: reel.isStory ? 'Story Published Bonus' : 'Creator Post Bonus',
            detail: `Published ${reel.isStory ? 'story' : 'shoppable reel'} (${earnMultiplier}× rate)`,
            amount: reward,
            currency: 'LEE',
            type: 'earn',
            date: 'Just now',
          },
          ...prev.transactions,
        ],
      }));
      if (firebaseUser && network.isOnline) {
        publishReelToCloud(reel).catch(() => {});
      }
      setActiveDraft(null);
      setCreatePresetImage(undefined);
      setCreatePresetSound(undefined);
      setPostingJob((prev) => (prev ? { ...prev, progress: 100 } : null));
      notify(`${reel.isStory ? 'Story' : 'Reel'} published · +${reward.toFixed(2)} LEE bonus`);
      window.setTimeout(() => setPostingJob(null), 500);
    }, 1250);

    // Avoid unused warning if lint inspects timer handles
    void step1;
    void step2;
    void finish;
  };

  const handleSaveDraft = (draft: ReelDraft) => {
    if (!requireAuth('save drafts')) return;
    setState((prev) => {
      const existing = prev.drafts ?? [];
      const idx = existing.findIndex((d) => d.id === draft.id);
      const nextDrafts =
        idx >= 0
          ? existing.map((d) => (d.id === draft.id ? draft : d))
          : [draft, ...existing];
      return { ...prev, drafts: nextDrafts };
    });
    setActiveDraft(null);
    notify('Saved to Drafts on your profile');
  };

  const handleOpenDraft = (draft: ReelDraft) => {
    setActiveDraft(draft);
    setCreatePresetImage(undefined);
    setCreatePresetSound(undefined);
    setActiveTab('create');
  };

  const handleDeleteDraft = (draftId: string) => {
    if (!requireAuth('delete drafts')) return;
    setState((prev) => ({
      ...prev,
      drafts: (prev.drafts ?? []).filter((d) => d.id !== draftId),
    }));
    if (activeDraft?.id === draftId) setActiveDraft(null);
    notify('Draft deleted');
  };

  const handleToggleRepost = (reelId: string) => {
    if (!requireAuth('repost videos')) return;
    let nowReposted = false;
    setState((prev) => ({
      ...prev,
      reels: prev.reels.map((r) => {
        if (r.id !== reelId) return r;
        nowReposted = !r.repostedByMe;
        const baseCount = r.repostCount ?? 0;
        return {
          ...r,
          repostedByMe: nowReposted,
          repostCount: Math.max(0, baseCount + (nowReposted ? 1 : -1)),
        };
      }),
      repostedReelIds: toggleIdInList(prev.repostedReelIds ?? [], reelId),
    }));
    notify(nowReposted ? 'Reposted to your profile' : 'Repost removed');
  };

  const handleReactEmoji = (reelId: string, emoji: string) => {
    if (!requireAuth('react to videos')) return;
    setState((prev) => ({
      ...prev,
      reels: prev.reels.map((r) => (r.id === reelId ? { ...r, reactionEmoji: emoji } : r)),
    }));
    notify(`Reacted ${emoji}`);
  };

  const handleNotInterested = (reel: Reel) => {
    setState((prev) => ({
      ...prev,
      hiddenReelIds: Array.from(new Set([...(prev.hiddenReelIds ?? []), reel.id])),
    }));
    setActiveReelIndex((prev) => Math.max(0, prev));
    notify('We will show fewer videos like this');
  };

  const handleAddToStory = (reel: Reel) => {
    if (!requireAuth('add to your Story')) return;
    const storyReel: Reel = {
      ...reel,
      id: `story-${Date.now()}`,
      creatorHandle: state.user.handle,
      creatorName: state.user.name,
      creatorAvatar: state.user.avatarUrl,
      caption: `Shared to Story · ${reel.caption}`,
      isStory: true,
      isPrivate: true,
      userCreated: true,
    };
    setState((prev) => ({
      ...prev,
      reels: [storyReel, ...prev.reels],
    }));
    notify('Added to your Story');
  };

  const handleDuetReel = (reel: Reel) => {
    setActiveDraft(null);
    setCreatePresetImage(reel.imageUrl);
    setCreatePresetSound(reel.soundTrack || 'Original Audio');
    setActiveTab('create');
    notify(`Duet ready with ${reel.creatorHandle}`);
  };

  const handleUpdateSettings = (partial: Partial<NexaSettings>) => {
    if (isGuest && !('autoScroll' in partial) && !('darkMode' in partial)) {
      requireAuth('change account settings');
      return;
    }
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  };

  const handleExportBackup = () => {
    if (!requireAuth('export your account backup')) return;
    try {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `nexa-backup-${state.accountId ?? 'account'}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      notify('Export ready');
    }
  };

  const handleUpgradeTier = (tier: SubscriptionTier, cycle: BillingCycle) => {
    if (!requireAuth(`upgrade to ${tier}`)) return;
    setState((prev) => ({
      ...prev,
      subscriptionTier: tier,
      billingCycle: cycle,
      user: {
        ...prev.user,
        verified: tier !== 'free' ? true : prev.user.verified,
      },
      notifications: [
        {
          id: `n-pro-${Date.now()}`,
          title: `Plan updated to ${tier.toUpperCase()}`,
          message: `Enjoy ${getEarnMultiplier(tier)}× Earn multiplier and unlocked monetization tools.`,
          timeAgo: 'Just now',
          read: false,
          kind: 'system',
        },
        ...prev.notifications,
      ],
    }));
    notify(`Activated Nexa ${tier.toUpperCase()} (${getEarnMultiplier(tier)}× Earn rate)!`);
  };

  const handleApplyBrandDeal = (deal: BrandDeal) => {
    if (!requireAuth(`apply to ${deal.brand}`)) return;
    setState((prev) => ({
      ...prev,
      claimedDealIds: [...(prev.claimedDealIds ?? []), deal.id],
      notifications: [
        {
          id: `n-deal-${Date.now()}`,
          title: `Applied: ${deal.brand}`,
          message: `Your application for "${deal.campaign}" ($${deal.payoutUsd}) was submitted.`,
          timeAgo: 'Just now',
          read: false,
          kind: 'reward',
        },
        ...prev.notifications,
      ],
    }));
    notify(`Applied to ${deal.brand} sponsorship!`);
  };

  if (!state.isAuthenticated) {
    return (
      <>
        <AuthFlow
          step={state.authStep}
          selectedCategories={state.user.selectedCategories}
          onStepChange={(step: AuthStep) => setState((prev) => ({ ...prev, authStep: step }))}
          onToggleCategory={handleToggleCategory}
          onCompleteAuth={handleCompleteAuth}
          onEmailSignIn={handleEmailSignIn}
          onEmailSignUp={handleEmailSignUp}
          onGoogleSignIn={handleGoogleSignIn}
          onGuestEnter={handleGuestEnter}
          onOpenTutorial={() => setTutorialOpen(true)}
        />
        <WelcomeTutorialModal
          open={tutorialOpen}
          onClose={() => setTutorialOpen(false)}
          onSignIn={() => {
            setTutorialOpen(false);
            setState((prev) => ({ ...prev, authStep: 'signin' }));
          }}
        />
      </>
    );
  }

  return (
    <div
      className={`w-full flex bg-slate-50 dark:bg-[#0c0d10] text-slate-900 dark:text-white ${
        activeTab === 'watch' || activeTab === 'ai' ? 'h-dvh overflow-hidden' : 'min-h-dvh'
      }`}
    >
      <DesktopSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        cartCount={cartSummary.itemCount}
        unreadAlerts={unreadAlerts}
        walletBalance={state.walletBalance}
        onOpenBag={() => {
          if (requireAuth('open your shopping bag')) setBagOpen(true);
        }}
        onOpenSearch={() => setSearchOpen(true)}
        userName={state.user.name}
        userHandle={state.user.handle}
        userAvatar={state.user.avatarUrl}
        subscriptionTier={subscriptionTier}
        isGuest={isGuest}
      />

      <main
        className={`flex-1 min-w-0 flex flex-col ${
          activeTab === 'watch' || activeTab === 'ai' ? 'h-dvh overflow-hidden' : 'min-h-dvh'
        }`}
      >
        {isGuest && (
          <GuestPreviewBanner
            onSignIn={() => handleExitToAuth('signin')}
            onOpenTutorial={() => setTutorialOpen(true)}
          />
        )}

        <div className={`flex-1 min-w-0 flex flex-col ${activeTab === 'watch' || activeTab === 'ai' ? 'min-h-0 h-full overflow-hidden' : 'min-h-0'}`}>
        {activeTab === 'watch' && (
          <WatchFeed
            reels={state.reels.filter((r) => !(state.hiddenReelIds ?? []).includes(r.id))}
            products={state.products}
            activeIndex={activeReelIndex}
            cartCount={cartSummary.itemCount}
            leeBalance={state.leeBalance}
            autoplay={state.settings.autoplayReels}
            autoScroll={Boolean(state.settings.autoScroll)}
            soundsEnabled={state.settings.soundsEnabled}
            captionsEnabled={state.settings.captionsEnabled}
            playbackSpeed={state.settings.playbackSpeed}
            onChangeIndex={setActiveReelIndex}
            onReelViewed={handleReelViewed}
            onToggleLike={handleToggleLike}
            onToggleSave={handleToggleSave}
            onToggleFollow={handleToggleFollow}
            onToggleRepost={handleToggleRepost}
            onReactEmoji={handleReactEmoji}
            onOpenGlobalSearch={() => setSearchOpen(true)}
            postingJob={postingJob}
            onToggleSound={() =>
              handleUpdateSettings({ soundsEnabled: !state.settings.soundsEnabled })
            }
            onToggleAutoScroll={() => {
              const next = !state.settings.autoScroll;
              handleUpdateSettings({ autoScroll: next });
              notify(next ? 'Auto-Scroll ON' : 'Auto-Scroll OFF');
            }}
            onCycleSpeed={() => {
              const next: 1 | 1.5 | 2 =
                state.settings.playbackSpeed === 1
                  ? 1.5
                  : state.settings.playbackSpeed === 1.5
                    ? 2
                    : 1;
              handleUpdateSettings({ playbackSpeed: next });
            }}
            onSendTip={handleSendLeeTip}
            onOpenShare={(reel) => setShareReelId(reel.id)}
            onOpenComments={(reel) => setCommentReelId(reel.id)}
            onOpenCreator={(handle) => setCreatorHandleOpen(handle)}
            onOpenProduct={setSelectedProduct}
            onQuickBuy={handleQuickBuy}
            onOpenAr={(reel, product) => {
              if (requireAuth('try on products in AR')) setArTarget({ reel, product });
            }}
            onOpenBag={() => {
              if (requireAuth('open your shopping bag')) setBagOpen(true);
            }}
            onOpenEarn={() => setActiveTab('earn')}
            onOpenMarket={() => setActiveTab('market')}
            onOpenAi={() => setActiveTab('ai')}
            onOpenDiscover={(subTab = 'music') => {
              setDiscoverSubTab(subTab);
              setActiveTab('discover');
            }}
            onStreamTrack={(track) => setStreamingTrack(track)}
            onOpenMusicProfile={(track) => setProfileTrack(track)}
          />
        )}

        {activeTab === 'discover' && (
          <DiscoverHubView
            initialTab={discoverSubTab}
            products={state.products}
            savedTrackIds={state.savedTrackIds ?? []}
            savedPhotoIds={state.savedPhotoIds ?? []}
            likedPhotoIds={state.likedPhotoIds ?? []}
            upvotedUpdateIds={state.upvotedUpdateIds ?? []}
            campaigns={state.marketingCampaigns ?? SEED_MARKETING_CAMPAIGNS}
            guidelinesAcceptedAt={state.guidelinesAcceptedAt}
            contentReports={state.contentReports ?? []}
            preferredPlatform={preferredStreamPlatform}
            onChangePreferredPlatform={(p) => {
              setPreferredStreamPlatform(p);
              try {
                window.localStorage.setItem('nexa_preferred_stream', p);
              } catch {
                // ignore storage quota errors
              }
            }}
            onStreamTrack={(track) => setStreamingTrack(track)}
            onOpenMusicProfile={(track) => setProfileTrack(track)}
            safeContentEnabled={safeSearch}
            onToggleSafeContent={() => {
              toggleSafeSearch();
              notify(!safeSearch ? 'Safe Content filter enabled' : 'Safe Content filter relaxed');
            }}
            onBack={() => setActiveTab('watch')}
            onUseSound={(track) => {
              setCreatePresetSound(`${track.title} · ${track.artist.split(',')[0]} (${track.bpm} BPM)`);
              setCreatePresetImage(undefined);
              setActiveTab('create');
              notify(`Sound selected: ${track.title}`);
            }}
            onToggleSaveTrack={(trackId) => {
              if (!requireAuth('save viral sounds')) return;
              setState((prev) => {
                const list = prev.savedTrackIds ?? [];
                const exists = list.includes(trackId);
                notify(exists ? 'Removed from saved sounds' : 'Sound saved to library');
                return { ...prev, savedTrackIds: toggleIdInList(list, trackId) };
              });
            }}
            onToggleSavePhoto={(photoId) => {
              if (!requireAuth('save pictures')) return;
              setState((prev) => {
                const list = prev.savedPhotoIds ?? [];
                const exists = list.includes(photoId);
                notify(exists ? 'Removed from saved pictures' : 'Saved picture to collection');
                return { ...prev, savedPhotoIds: toggleIdInList(list, photoId) };
              });
            }}
            onToggleLikePhoto={(photoId) => {
              if (!requireAuth('like pictures')) return;
              setState((prev) => ({
                ...prev,
                likedPhotoIds: toggleIdInList(prev.likedPhotoIds ?? [], photoId),
              }));
            }}
            onToggleUpvoteUpdate={(updateId) => {
              setState((prev) => ({
                ...prev,
                upvotedUpdateIds: toggleIdInList(prev.upvotedUpdateIds ?? [], updateId),
              }));
            }}
            onCreateCampaign={(campaign: MarketingCampaign) => {
              if (!requireAuth('launch marketing campaigns')) return;
              setState((prev) => ({
                ...prev,
                marketingCampaigns: [campaign, ...(prev.marketingCampaigns ?? SEED_MARKETING_CAMPAIGNS)],
              }));
            }}
            onOpenProduct={setSelectedProduct}
            onCreateFromPhoto={(photo) => {
              setCreatePresetImage(photo.imageUrl);
              setCreatePresetSound(undefined);
              setActiveTab('create');
              notify(`Loaded "${photo.title}" into Studio`);
            }}
            onAcceptGuidelines={() => {
              if (!requireAuth('acknowledge guidelines')) return;
              const stamp = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
              setState((prev) => ({ ...prev, guidelinesAcceptedAt: stamp }));
              notify('Community Guidelines acknowledged');
            }}
            onSubmitReport={(payload) => {
              if (!requireAuth('submit a safety report')) return;
              const report: ContentReport = {
                id: `rep-${Date.now()}`,
                ...payload,
                submittedAt: 'Just now',
                status: 'Under Review',
              };
              setState((prev) => ({
                ...prev,
                contentReports: [report, ...(prev.contentReports ?? [])],
              }));
            }}
            onNotify={notify}
          />
        )}

        {activeTab === 'ai' && (
          <NexaAiView
            conversations={state.aiConversations ?? []}
            subscriptionTier={subscriptionTier}
            isGuest={isGuest}
            onSaveConversations={(next: NexaAiConversation[]) =>
              setState((prev) => ({ ...prev, aiConversations: next }))
            }
            onRequireAuth={requireAuth}
            onOpenPro={() => setActiveTab('pro')}
            onBack={() => setActiveTab('watch')}
          />
        )}

        {activeTab === 'pro' && (
          <MonetizationProView
            currentTier={subscriptionTier}
            billingCycle={billingCycle}
            monetization={monetization}
            brandDeals={SEED_BRAND_DEALS}
            claimedDealIds={state.claimedDealIds ?? []}
            followers={state.user.followers}
            isGuest={isGuest}
            onRequireAuth={requireAuth}
            onSelectBillingCycle={(cycle) => setState((prev) => ({ ...prev, billingCycle: cycle }))}
            onUpgradeTier={handleUpgradeTier}
            onUpdateMonetization={(partial) =>
              setState((prev) => ({
                ...prev,
                monetization: { ...monetization, ...partial },
              }))
            }
            onApplyDeal={handleApplyBrandDeal}
            onBack={() => setActiveTab('earn')}
          />
        )}

        {activeTab === 'market' && (
          <MarketView
            products={state.products}
            wishlistIds={state.wishlistIds}
            cartCount={cartSummary.itemCount}
            serviceBookings={state.serviceBookings ?? []}
            initialSection={marketInitialSection}
            onBookService={(booking: ServiceBooking) => {
              if (!requireAuth('book a verified service')) return;
              setState((prev) => ({
                ...prev,
                serviceBookings: [booking, ...(prev.serviceBookings ?? [])],
              }));
              notify(`Service booked: ${booking.serviceTitle}`);
            }}
            onBack={() => setActiveTab('watch')}
            onOpenProduct={setSelectedProduct}
            onQuickBuy={handleQuickBuy}
            onToggleWishlist={handleToggleWishlist}
            onOpenBag={() => {
              if (requireAuth('open your shopping bag')) setBagOpen(true);
            }}
            onOpenShop={() => setActiveTab('ads')}
          />
        )}

        {activeTab === 'ads' && (
          <AdsProfileView
            products={state.products}
            orders={state.orders}
            reviews={state.shopReviews}
            followed={state.followedShop}
            serviceBookings={state.serviceBookings ?? []}
            onBookService={(booking: ServiceBooking) => {
              if (!requireAuth('book a verified service')) return;
              setState((prev) => ({
                ...prev,
                serviceBookings: [booking, ...(prev.serviceBookings ?? [])],
              }));
              notify(`Service booked: ${booking.serviceTitle}`);
            }}
            onBack={() => setActiveTab('market')}
            onToggleFollow={() => {
              if (!requireAuth('follow Nexa Shop')) return;
              setState((prev) => ({ ...prev, followedShop: !prev.followedShop }));
              notify(state.followedShop ? 'Unfollowed Nexa Shop' : 'Following Nexa Shop!');
            }}
            onMessageShop={() => handleMessageCreator(CREATOR_DIRECTORY['@nexashop'])}
            onOpenProduct={setSelectedProduct}
            onQuickBuy={handleQuickBuy}
            onAddReview={({ rating, comment }) => {
              if (!requireAuth('post a shop review')) return;
              const newRev = {
                id: `rev-${Date.now()}`,
                authorName: state.user.name,
                authorHandle: state.user.handle,
                rating,
                comment,
                date: 'Just now',
                verifiedPurchase: true,
              };
              setState((prev) => ({ ...prev, shopReviews: [newRev, ...prev.shopReviews] }));
              if (firebaseUser && network.isOnline) {
                saveShopReviewToCloud(newRev).catch(() => {});
              }
              notify('Review posted to Nexa Shop!');
            }}
            onShareShop={() => {
              navigator.clipboard?.writeText(window.location.href).catch(() => {});
              notify('Nexa Shop link copied');
            }}
          />
        )}

        {activeTab === 'profile' && (
          <CategoryProfileView
            user={state.user}
            reels={state.reels}
            creators={Object.values(CREATOR_DIRECTORY)}
            unreadAlerts={unreadAlerts}
            boostedReelIds={state.boostedReelIds}
            drafts={state.drafts ?? []}
            onOpenDraft={handleOpenDraft}
            onDeleteDraft={handleDeleteDraft}
            onToggleCategory={handleToggleCategory}
            onUpdateProfile={(
              updates: Partial<
                Pick<
                  UserAccount,
                  | 'name'
                  | 'handle'
                  | 'bio'
                  | 'avatarUrl'
                  | 'bannerUrl'
                  | 'websiteUrl'
                  | 'statusNote'
                  | 'profileComplete'
                >
              >
            ) => {
              if (!requireAuth('edit your profile')) return;
              setState((prev) => ({
                ...prev,
                user: { ...prev.user, ...updates },
                reels: updates.handle
                  ? prev.reels.map((r) =>
                      r.userCreated
                        ? {
                            ...r,
                            creatorHandle: updates.handle!,
                            creatorName: updates.name ?? r.creatorName,
                            creatorAvatar: updates.avatarUrl ?? r.creatorAvatar,
                          }
                        : r
                    )
                  : prev.reels,
              }));
              if (firebaseUser && network.isOnline) {
                syncUserProfileToCloud({
                  user: { ...state.user, ...updates },
                  walletBalance: state.walletBalance,
                  leeBalance: state.leeBalance,
                  streakDays: state.streakDays,
                  privateProfile: state.settings.privateProfile,
                  connectedWallet: state.settings.connectedWallet,
                }).catch(() => {});
              }
            }}
            onAddHighlight={(highlight: ProfileHighlight) => {
              if (!requireAuth('add story highlights')) return;
              setState((prev) => ({
                ...prev,
                user: {
                  ...prev.user,
                  highlights: [highlight, ...(prev.user.highlights ?? [])],
                },
              }));
            }}
            onToggleReelPin={(reelId) => {
              if (!requireAuth('pin posts')) return;
              setState((prev) => ({
                ...prev,
                reels: prev.reels.map((r) =>
                  r.id === reelId ? { ...r, pinned: !r.pinned } : r
                ),
              }));
              notify('Updated pinned post');
            }}
            onToggleReelPrivate={(reelId) => {
              if (!requireAuth('change post privacy')) return;
              setState((prev) => ({
                ...prev,
                reels: prev.reels.map((r) =>
                  r.id === reelId ? { ...r, isPrivate: !r.isPrivate } : r
                ),
              }));
              notify('Updated post privacy');
            }}
            onBoostReel={(reelId) => {
              if (!requireAuth('boost posts')) return;
              setState((prev) => ({
                ...prev,
                boostedReelIds: prev.boostedReelIds.includes(reelId)
                  ? prev.boostedReelIds
                  : [...prev.boostedReelIds, reelId],
                reels: prev.reels.map((r) =>
                  r.id === reelId ? { ...r, views: r.views + 1250, likes: r.likes + 84 } : r
                ),
              }));
              notify('Post boosted · +1.25k reach!');
            }}
            onDeleteReel={(reelId) => {
              if (!requireAuth('delete posts')) return;
              setState((prev) => ({
                ...prev,
                reels: prev.reels.filter((r) => r.id !== reelId),
              }));
              notify('Post deleted');
            }}
            onToggleFollowByHandle={handleToggleFollowByHandle}
            onOpenReel={(reelId) => {
              const idx = state.reels.findIndex((r) => r.id === reelId);
              if (idx >= 0) setActiveReelIndex(idx);
              setActiveTab('watch');
            }}
            onOpenCreate={() => setActiveTab('create')}
            onOpenSearch={() => setSearchOpen(true)}
            onOpenAlerts={() => setActiveTab('alerts')}
            onOpenSettings={() => setActiveTab('settings')}
            onNotify={notify}
          />
        )}

        {activeTab === 'earn' && (
          <EarnView
            walletBalance={state.walletBalance}
            leeBalance={state.leeBalance}
            streakDays={state.streakDays}
            dailyCheckedIn={state.dailyCheckedIn}
            referralCode={state.referralCode}
            invitedCount={state.invitedCount}
            watchSecondsEarned={state.watchSecondsEarned}
            missions={state.missions}
            transactions={state.transactions}
            subscriptionTier={subscriptionTier}
            onOpenPro={() => setActiveTab('pro')}
            onCheckIn={() => {
              if (!requireAuth('claim your daily check-in bonus')) return;
              const bonus = Number((2.5 * earnMultiplier).toFixed(2));
              setState((prev) => ({
                ...prev,
                dailyCheckedIn: true,
                streakDays: Math.min(7, prev.streakDays + 1),
                leeBalance: Number((prev.leeBalance + bonus).toFixed(2)),
                transactions: [
                  {
                    id: `tx-${Date.now()}`,
                    label: 'Daily Check-In Bonus',
                    detail: `Day ${Math.min(7, prev.streakDays + 1)} streak (${earnMultiplier}× rate)`,
                    amount: bonus,
                    currency: 'LEE',
                    type: 'earn',
                    date: 'Just now',
                  },
                  ...prev.transactions,
                ],
              }));
              notify(`Checked in · +${bonus.toFixed(2)} LEE`);
            }}
            onClaimMission={(missionId) => {
              if (!requireAuth('claim mission rewards')) return;
              setState((prev) => {
                const mission = prev.missions.find((m) => m.id === missionId);
                if (!mission || mission.claimed || mission.progress < mission.target) return prev;
                const bonus = Number((mission.rewardLee * earnMultiplier).toFixed(2));
                return {
                  ...prev,
                  leeBalance: Number((prev.leeBalance + bonus).toFixed(2)),
                  missions: prev.missions.map((m) =>
                    m.id === missionId ? { ...m, claimed: true } : m
                  ),
                  transactions: [
                    {
                      id: `tx-${Date.now()}`,
                      label: `Mission: ${mission.title}`,
                      detail: `Daily quest (${earnMultiplier}× rate)`,
                      amount: bonus,
                      currency: 'LEE',
                      type: 'earn',
                      date: 'Just now',
                    },
                    ...prev.transactions,
                  ],
                };
              });
              notify('Mission reward claimed!');
            }}
            onSwapLeeToUsd={(leeAmount) => {
              if (!requireAuth('swap LEE to USD')) return;
              const usd = swapLeeValue(leeAmount, LEE_TO_USD_RATE);
              setState((prev) => ({
                ...prev,
                leeBalance: Number((prev.leeBalance - leeAmount).toFixed(2)),
                walletBalance: Number((prev.walletBalance + usd).toFixed(2)),
                transactions: [
                  {
                    id: `tx-${Date.now()}`,
                    label: `Swapped ${leeAmount.toFixed(2)} LEE`,
                    detail: `Rate: 1 LEE = $${LEE_TO_USD_RATE.toFixed(2)}`,
                    amount: usd,
                    currency: 'USD',
                    type: 'swap',
                    date: 'Just now',
                  },
                  ...prev.transactions,
                ],
              }));
              notify(`Swapped ${leeAmount} LEE for $${usd.toFixed(2)}`);
            }}
            onWithdraw={(amount, method) => {
              if (!requireAuth('withdraw funds')) return;
              setState((prev) => ({
                ...prev,
                walletBalance: Number((prev.walletBalance - amount).toFixed(2)),
                transactions: [
                  {
                    id: `tx-${Date.now()}`,
                    label: `Instant Withdrawal (${method})`,
                    detail: 'Dispatched immediately',
                    amount: -amount,
                    currency: 'USD',
                    type: 'withdraw',
                    date: 'Just now',
                  },
                  ...prev.transactions,
                ],
              }));
              notify(`Withdrew $${amount.toFixed(2)} to ${method}`);
            }}
            luckyDropClaimed={Boolean(state.luckyDropClaimed)}
            onClaimLuckyDrop={() => {
              if (!requireAuth('open the Lucky Reward Drop')) return 0;
              if (state.luckyDropClaimed) return 0;
              const reward = Number(((1 + Math.random() * 4) * earnMultiplier).toFixed(2));
              setState((prev) => ({
                ...prev,
                luckyDropClaimed: true,
                leeBalance: Number((prev.leeBalance + reward).toFixed(2)),
                transactions: [
                  {
                    id: `tx-${Date.now()}`,
                    label: 'Daily Lucky Reward Drop',
                    detail: `Mystery bonus box (${earnMultiplier}× rate)`,
                    amount: reward,
                    currency: 'LEE',
                    type: 'earn',
                    date: 'Just now',
                  },
                  ...prev.transactions,
                ],
              }));
              notify(`Won +${reward.toFixed(2)} LEE!`);
              return reward;
            }}
          />
        )}

        {activeTab === 'create' && (
          <CreateView
            key={activeDraft?.id ?? createPresetImage ?? createPresetSound ?? 'studio'}
            user={state.user}
            products={state.products}
            onPublishReel={handlePublishReel}
            onSaveDraft={handleSaveDraft}
            initialDraft={activeDraft}
            isGuest={isGuest}
            onRequireAuth={requireAuth}
            initialSoundTrack={createPresetSound}
            initialImageUrl={createPresetImage}
            onOpenGuidelines={() => {
              setDiscoverSubTab('guidelines');
              setActiveTab('discover');
            }}
          />
        )}

        {activeTab === 'alerts' && (
          <AlertsView
            notifications={state.notifications}
            conversations={state.conversations}
            creators={CREATOR_DIRECTORY}
            reels={state.reels}
            activeConversationId={activeConversationId}
            onSelectConversation={(id) => {
              if (isGuest) {
                requireAuth('read and send direct messages');
                return;
              }
              setActiveConversationId(id);
              if (id) {
                setState((prev) => ({
                  ...prev,
                  conversations: prev.conversations.map((c) =>
                    c.id === id ? { ...c, unread: false } : c
                  ),
                }));
              }
            }}
            onSendMessage={handleSendMessage}
            onToggleConversationMute={(conversationId) => {
              if (!requireAuth('manage chat settings')) return;
              setState((prev) => ({
                ...prev,
                conversations: prev.conversations.map((c) =>
                  c.id === conversationId ? { ...c, muted: !c.muted } : c
                ),
              }));
            }}
            onToggleConversationPin={(conversationId) => {
              if (!requireAuth('pin chats')) return;
              setState((prev) => ({
                ...prev,
                conversations: prev.conversations.map((c) =>
                  c.id === conversationId ? { ...c, pinned: !c.pinned } : c
                ),
              }));
            }}
            onToggleConversationBlock={(conversationId) => {
              if (!requireAuth('block contacts')) return;
              setState((prev) => ({
                ...prev,
                conversations: prev.conversations.map((c) =>
                  c.id === conversationId ? { ...c, blocked: !c.blocked } : c
                ),
              }));
            }}
            onClearConversationMessages={(conversationId) => {
              if (!requireAuth('clear chat history')) return;
              setState((prev) => ({
                ...prev,
                conversations: prev.conversations.map((c) =>
                  c.id === conversationId ? { ...c, messages: [] } : c
                ),
              }));
            }}
            onToggleFollowByHandle={handleToggleFollowByHandle}
            onOpenReel={(reelId) => {
              const idx = state.reels.findIndex((r) => r.id === reelId);
              if (idx >= 0) setActiveReelIndex(idx);
              setActiveTab('watch');
            }}
            onMarkAllRead={() =>
              setState((prev) => ({
                ...prev,
                notifications: prev.notifications.map((n) => ({ ...n, read: true })),
              }))
            }
            onMarkRead={(id) =>
              setState((prev) => ({
                ...prev,
                notifications: prev.notifications.map((n) =>
                  n.id === id ? { ...n, read: true } : n
                ),
              }))
            }
            onNotify={notify}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            user={state.user}
            settings={state.settings}
            isOnline={network.isOnline}
            effectiveType={network.effectiveType}
            firebaseConnected={connectionStatus === 'connected'}
            firebaseEmail={firebaseUser?.email ?? null}
            lastCloudSync={state.lastCloudSync}
            deviceId={state.deviceId}
            isGuest={isGuest}
            subscriptionTier={subscriptionTier}
            onSyncNow={syncToCloud}
            onOpenAdsShop={() => setActiveTab('ads')}
            onOpenPro={() => setActiveTab('pro')}
            onOpenAi={() => setActiveTab('ai')}
            onOpenDiscover={(subTab) => {
              setDiscoverSubTab(subTab);
              setActiveTab('discover');
            }}
            onBack={() => setActiveTab('profile')}
            onUpdateSettings={handleUpdateSettings}
            onOpenProfile={() => setActiveTab('profile')}
            onExportBackup={handleExportBackup}
            onClearCache={() => notify('Cache cleared')}
            onSignOut={handleSignOut}
          />
        )}
        </div>
      </main>

      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        unreadAlerts={unreadAlerts}
        userAvatar={state.user.avatarUrl}
        userName={state.user.name}
        isGuest={isGuest}
      />

      <AuthGateModal
        open={Boolean(authGateLabel)}
        actionLabel={authGateLabel ?? 'use this feature'}
        onClose={() => setAuthGateLabel(null)}
        onGoSignIn={() => handleExitToAuth('signin')}
        onGoSignUp={() => handleExitToAuth('signup')}
        onOpenTutorial={() => {
          setAuthGateLabel(null);
          setTutorialOpen(true);
        }}
      />

      <WelcomeTutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        onSignIn={() => handleExitToAuth('signin')}
      />

      <BagDrawer
        open={bagOpen}
        onClose={() => setBagOpen(false)}
        cart={state.cart}
        products={state.products}
        onUpdateQty={(idx, delta) =>
          setState((prev) => ({
            ...prev,
            cart: prev.cart
              .map((item, i) =>
                i === idx ? { ...item, quantity: item.quantity + delta } : item
              )
              .filter((item) => item.quantity > 0),
          }))
        }
        onRemoveItem={(idx) =>
          setState((prev) => ({
            ...prev,
            cart: prev.cart.filter((_, i) => i !== idx),
          }))
        }
        onCheckout={handleCheckout}
      />

      <ProductDetailModal
        product={selectedProduct}
        wishlisted={selectedProduct ? state.wishlistIds.includes(selectedProduct.id) : false}
        onToggleWishlist={handleToggleWishlist}
        onClose={() => setSelectedProduct(null)}
        onAddToBag={handleAddToBag}
      />

      <CommentsDrawer
        reel={commentReel}
        onClose={() => setCommentReelId(null)}
        onAddComment={handleAddComment}
        onLikeComment={handleLikeComment}
      />

      <ShareSheetModal
        reel={shareReel}
        conversations={state.conversations}
        onClose={() => setShareReelId(null)}
        onCopyLink={handleCopyReelLink}
        onSendToFriend={handleSendReelToFriend}
        onRepost={(reel) => handleToggleRepost(reel.id)}
        onNotInterested={handleNotInterested}
        onReport={() => {
          setDiscoverSubTab('guidelines');
          setActiveTab('discover');
          notify('Report submitted — review community guidelines');
        }}
        onAddToStory={handleAddToStory}
        onDownload={(reel) => notify(`Saved "${reel.caption.slice(0, 22)}" to device`)}
        onDuet={handleDuetReel}
      />

      <CreatorProfileModal
        creator={activeCreator}
        reels={state.reels}
        products={state.products}
        following={
          activeCreator
            ? state.reels.some((r) => r.creatorHandle === activeCreator.handle && r.followingCreator)
            : false
        }
        onClose={() => setCreatorHandleOpen(null)}
        onToggleFollow={handleToggleFollowByHandle}
        onMessageCreator={handleMessageCreator}
        onSelectReel={(reelId) => {
          const idx = state.reels.findIndex((r) => r.id === reelId);
          if (idx >= 0) setActiveReelIndex(idx);
          setActiveTab('watch');
        }}
        onOpenProduct={setSelectedProduct}
      />

      <ArTryOnModal
        reel={arTarget?.reel ?? null}
        product={arTarget?.product ?? null}
        onClose={() => setArTarget(null)}
        onBuyProduct={handleQuickBuy}
      />

      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        reels={state.reels}
        products={state.products}
        creators={Object.values(CREATOR_DIRECTORY)}
        safeSearch={safeSearch}
        onToggleSafeSearch={() => {
          toggleSafeSearch();
          notify(!safeSearch ? 'Safe Search enabled' : 'Safe Search relaxed');
        }}
        onOpenCreator={(handle) => setCreatorHandleOpen(handle)}
        onOpenReel={(reelId) => {
          const idx = state.reels.findIndex((r) => r.id === reelId);
          if (idx >= 0) setActiveReelIndex(idx);
          setActiveTab('watch');
        }}
        onOpenProduct={setSelectedProduct}
        onOpenMusic={() => {
          setDiscoverSubTab('music');
          setActiveTab('discover');
        }}
        onOpenMusicProfile={(track) => setProfileTrack(track)}
        onStreamTrack={(track) => setStreamingTrack(track)}
        onOpenServices={() => {
          setMarketInitialSection('services');
          setActiveTab('market');
        }}
      />

      <MusicProfileModal
        track={profileTrack}
        reels={state.reels}
        savedTrackIds={state.savedTrackIds ?? []}
        preferredPlatform={preferredStreamPlatform}
        safeSearch={safeSearch}
        onClose={() => setProfileTrack(null)}
        onStreamFull={(track) => {
          setProfileTrack(null);
          setStreamingTrack(track);
        }}
        onSelectTrack={(track) => setProfileTrack(track)}
        onUseSound={(track) => {
          setProfileTrack(null);
          setCreatePresetSound(`${track.title} · ${track.artist.split(',')[0]} (${track.bpm} BPM)`);
          setCreatePresetImage(undefined);
          setActiveTab('create');
          notify(`Sound selected: ${track.title}`);
        }}
        onToggleSaveTrack={(trackId) => {
          if (!requireAuth('save viral sounds')) return;
          setState((prev) => {
            const list = prev.savedTrackIds ?? [];
            const exists = list.includes(trackId);
            notify(exists ? 'Removed from saved sounds' : 'Sound saved to library');
            return { ...prev, savedTrackIds: toggleIdInList(list, trackId) };
          });
        }}
        onOpenReel={(reelId) => {
          setProfileTrack(null);
          const idx = state.reels.findIndex((r) => r.id === reelId);
          if (idx >= 0) setActiveReelIndex(idx);
          setActiveTab('watch');
        }}
        onReportTrack={(track) => {
          setProfileTrack(null);
          setDiscoverSubTab('guidelines');
          setActiveTab('discover');
          notify(`Rights review opened for "${track.title}"`);
        }}
        onNotify={notify}
      />

      <MusicStreamingModal
        track={streamingTrack}
        preferredPlatform={preferredStreamPlatform}
        onChangePreferredPlatform={(p) => {
          setPreferredStreamPlatform(p);
          try {
            window.localStorage.setItem('nexa_preferred_stream', p);
          } catch {
            // ignore storage quota errors
          }
          notify(`Default streaming service updated`);
        }}
        onUseSound={(track) => {
          setCreatePresetSound(`${track.title} · ${track.artist.split(',')[0]} (${track.bpm} BPM)`);
          setCreatePresetImage(undefined);
          setActiveTab('create');
          notify(`Sound selected: ${track.title}`);
        }}
        onClose={() => setStreamingTrack(null)}
      />

      {!network.isOnline && (
        <div
          role="alert"
          className="fixed top-3 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500 text-[#0c0d10] text-xs font-bold shadow-xl"
        >
          <WifiOff className="w-3.5 h-3.5" />
          <span>Internet disconnected — reconnect for live sync</span>
        </div>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-slate-900 dark:bg-white text-white dark:text-[#0c0d10] text-xs font-semibold shadow-xl animate-slide-up whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
