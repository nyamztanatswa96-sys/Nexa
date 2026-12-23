export type ViewTab = 'watch' | 'create' | 'earn' | 'market' | 'profile' | 'alerts' | 'settings' | 'ads' | 'ai' | 'pro' | 'discover';

export type AuthStep = 'welcome' | 'signin' | 'signup' | 'create-profile' | 'categories';

export type MarketCategory = 'All' | 'Apparel' | 'Glasses' | 'Beauty' | 'Specials' | 'Electronics';

export type MarketSort = 'featured' | 'price-asc' | 'price-desc' | 'reward' | 'rating';

export type StyleCategory =
  | 'Minimal'
  | 'Tailored'
  | 'Streetwear'
  | 'Beauty'
  | 'Eyewear'
  | 'Bridal & Silk'
  | 'Accessories'
  | 'Sustainable'
  | 'Sports'
  | 'Tech'
  | 'Music';

export type AccentTheme = 'crimson' | 'obsidian' | 'emerald' | 'amber';

export interface ProfileHighlight {
  id: string;
  title: string;
  imageUrl: string;
  caption: string;
}

export interface UserAccount {
  id: string;
  name: string;
  handle: string;
  email: string;
  location: string;
  bio: string;
  avatarUrl: string;
  verified: boolean;
  followers: number;
  following: number;
  selectedCategories: StyleCategory[];
  joinedAt: string;
  profileComplete?: boolean;
  highlights?: ProfileHighlight[];
}

export interface CreatorProfile {
  handle: string;
  name: string;
  location: string;
  bio: string;
  avatarUrl: string;
  verified: boolean;
  followers: number;
  following: number;
  totalLikes: number;
  category: StyleCategory;
}

export interface Product {
  id: string;
  title: string;
  brand: string;
  category: Exclude<MarketCategory, 'All'>;
  styleTag: StyleCategory;
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  earnUpTo: number;
  imageUrl: string;
  objectPosition?: string;
  description: string;
  sizes: string[];
  colors: string[];
  rating: number;
  reviewsCount: number;
  inStock: boolean;
  featuredOnReel?: boolean;
}

export interface ReelComment {
  id: string;
  authorName: string;
  authorHandle: string;
  text: string;
  createdAt: string;
  likes: number;
  likedByMe?: boolean;
}

export type ReelOverlayVariant = 'tips' | 'card' | 'wide-cta';

export interface Reel {
  id: string;
  creatorName: string;
  creatorHandle: string;
  creatorLocation: string;
  creatorVerified: boolean;
  creatorAvatar: string;
  creatorColor?: string;
  imageUrl: string;
  objectPosition?: string;
  backdropTint: string;
  caption: string;
  soundTrack: string;
  category: StyleCategory;
  durationSec: number;
  views: number;
  likes: number;
  commentCountBase?: number;
  comments: ReelComment[];
  shares: number;
  likedByMe: boolean;
  savedByMe: boolean;
  followingCreator: boolean;
  featuredProductId: string;
  secondaryProductId?: string;
  overlayVariant: ReelOverlayVariant;
  tipsReceived: number;
  userCreated?: boolean;
  pinned?: boolean;
  isPrivate?: boolean;
  musicTrackId?: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
  size: string;
  color: string;
}

export interface OrderRecord {
  id: string;
  date: string;
  status: 'Confirmed' | 'Preparing' | 'Shipped';
  shippingAddress?: string;
  paymentMethod?: string;
  promoCode?: string;
  discountAmount?: number;
  items: Array<{
    productId: string;
    title: string;
    price: number;
    quantity: number;
    size: string;
    imageUrl: string;
  }>;
  total: number;
  rewardEarned: number;
}

export interface WalletTransaction {
  id: string;
  label: string;
  detail: string;
  amount: number;
  currency: 'USD' | 'LEE';
  type: 'earn' | 'tip' | 'withdraw' | 'purchase' | 'swap';
  date: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timeAgo: string;
  read: boolean;
  kind: 'order' | 'reward' | 'social' | 'system' | 'gift';
}

export interface ShopReview {
  id: string;
  authorName: string;
  authorHandle: string;
  rating: number;
  comment: string;
  date: string;
  verifiedPurchase: boolean;
}

export interface DirectMessage {
  id: string;
  sender: 'me' | 'them';
  text: string;
  time: string;
  sharedReelId?: string;
}

export interface Conversation {
  id: string;
  creatorHandle: string;
  creatorName: string;
  creatorAvatar: string;
  verified: boolean;
  unread: boolean;
  online?: boolean;
  muted?: boolean;
  pinned?: boolean;
  blocked?: boolean;
  messages: DirectMessage[];
}

export interface EarnMission {
  id: string;
  title: string;
  description: string;
  progress: number;
  target: number;
  rewardLee: number;
  claimed: boolean;
  kind: 'scroll' | 'like' | 'comment' | 'tip' | 'follow';
}

export type SubscriptionTier = 'free' | 'creator' | 'elite';

export type BillingCycle = 'monthly' | 'yearly';

export type NexaAiMode = 'fast' | 'creative' | 'pro';

export interface NexaAiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  mode?: NexaAiMode;
}

export interface NexaAiConversation {
  id: string;
  title: string;
  updatedAt: string;
  messages: NexaAiMessage[];
}

export interface MonetizationSettings {
  adShareEnabled: boolean;
  fanMembershipsEnabled: boolean;
  membershipPrice: 4.99 | 9.99 | 19.99;
  ppvDropsEnabled: boolean;
  liveGiftBoostEnabled: boolean;
}

export interface BrandDeal {
  id: string;
  brand: string;
  campaign: string;
  payoutUsd: number;
  requirement: string;
  category: StyleCategory;
  minTier: SubscriptionTier;
}

export interface NexaSettings {
  darkMode: boolean;
  accentTheme: AccentTheme;
  language: 'English' | 'Spanish' | 'French';
  notificationsEnabled: boolean;
  soundsEnabled: boolean;
  remindersEnabled: boolean;
  eventsEnabled: boolean;
  autoplayReels: boolean;
  autoScroll?: boolean;
  captionsEnabled: boolean;
  playbackSpeed: 1 | 1.5 | 2;
  dataSaver: boolean;
  privateProfile: boolean;
  twoFactorEnabled: boolean;
  connectedWallet: string;
}

export interface NexaAppState {
  isAuthenticated: boolean;
  isGuest?: boolean;
  accountId?: string;
  deviceId?: string;
  authStep: AuthStep;
  user: UserAccount;
  reels: Reel[];
  products: Product[];
  wishlistIds: string[];
  cart: CartItem[];
  orders: OrderRecord[];
  walletBalance: number;
  leeBalance: number;
  streakDays: number;
  dailyCheckedIn: boolean;
  referralCode: string;
  invitedCount: number;
  watchSecondsEarned: number;
  missions: EarnMission[];
  transactions: WalletTransaction[];
  notifications: NotificationItem[];
  conversations: Conversation[];
  shopReviews: ShopReview[];
  followedShop: boolean;
  boostedReelIds: string[];
  luckyDropClaimed?: boolean;
  subscriptionTier?: SubscriptionTier;
  billingCycle?: BillingCycle;
  monetization?: MonetizationSettings;
  claimedDealIds?: string[];
  aiConversations?: NexaAiConversation[];
  savedTrackIds?: string[];
  savedPhotoIds?: string[];
  likedPhotoIds?: string[];
  upvotedUpdateIds?: string[];
  marketingCampaigns?: MarketingCampaign[];
  guidelinesAcceptedAt?: string;
  contentReports?: ContentReport[];
  lastCloudSync?: string;
  settings: NexaSettings;
}

export type MusicGenre = 'All' | 'Amapiano' | 'Lekompo' | '3-Step' | 'Afro-Piano';

export interface ViralTrack {
  id: string;
  title: string;
  artist: string;
  albumOrSource: string;
  genre: Exclude<MusicGenre, 'All'>;
  bpm: number;
  durationSec: number;
  usesCount: number;
  trendTag: string;
  region: string;
  mood: string;
  coverUrl: string;
  objectPosition?: string;
  searchQuery: string;
  accentColor: string;
  /** Distinct chord/log-drum synthesis preset so each track plays a unique preview groove */
  synthPreset: {
    baseFreq: number;
    chords: number[][];
    bassPattern: number[];
    shakerGain: number;
    kickStep: number;
    swing: number;
  };
}

export interface SponsoredAd {
  id: string;
  brand: string;
  headline: string;
  description: string;
  format: 'Video Ad' | 'Carousel' | 'Product Card' | 'Creator Boost';
  imageUrl: string;
  objectPosition?: string;
  ctaLabel: string;
  promoCode: string;
  linkedProductId: string;
  impressions: number;
  ctrPercent: number;
  budgetLabel: string;
  soundTrackId?: string;
}

export type CampaignObjective = 'Reach' | 'Shop Sales' | 'Sound Viral' | 'Profile Growth';

export interface MarketingCampaign {
  id: string;
  name: string;
  objective: CampaignObjective;
  budgetUsd: number;
  durationDays: number;
  audience: string;
  soundLabel: string;
  imageUrl: string;
  status: 'Active' | 'Scheduled' | 'Draft';
  createdAt: string;
  estimatedReach: number;
  estimatedClicks: number;
}

export type GalleryCategory = 'All' | 'Music' | 'Streetwear' | 'Studio' | 'Beauty' | 'Tech';

export interface GalleryPhoto {
  id: string;
  title: string;
  photographer: string;
  handle: string;
  location: string;
  category: Exclude<GalleryCategory, 'All'>;
  imageUrl: string;
  objectPosition?: string;
  aspect: 'portrait' | 'landscape' | 'square';
  caption: string;
  likes: number;
  tags: string[];
  linkedProductId?: string;
  soundTrackId?: string;
}

export type UpdateCategory = 'Feature' | 'Audio' | 'Commerce' | 'Marketing' | 'Safety';

export interface PlatformUpdate {
  id: string;
  version: string;
  title: string;
  summary: string;
  date: string;
  category: UpdateCategory;
  highlights: string[];
  helpfulCount: number;
}

export interface GuidelineSection {
  id: string;
  order: string;
  title: string;
  summary: string;
  doItems: string[];
  dontItems: string[];
  enforcement: string;
  keywords: string;
}

export interface ContentReport {
  id: string;
  target: string;
  reason: string;
  details: string;
  submittedAt: string;
  status: 'Under Review';
}

