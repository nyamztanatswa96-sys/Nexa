import { useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  MessageCircle,
  Package,
  Share2,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Star,
  Store,
  Truck,
  UserPlus,
} from 'lucide-react';
import type { OrderRecord, Product, ServiceBooking, ShopReview } from '../types/nexa';
import { ASSETS } from '../data/seed';
import { computeAverageRating, formatCompactCount, formatCurrency } from '../utils/nexaLogic';
import { MediaImage } from './MediaImage';
import { ServicesSection } from './ServicesSection';

interface AdsProfileViewProps {
  products: Product[];
  orders: OrderRecord[];
  reviews: ShopReview[];
  followed: boolean;
  serviceBookings?: ServiceBooking[];
  onBookService?: (booking: ServiceBooking) => void;
  onBack: () => void;
  onToggleFollow: () => void;
  onMessageShop: () => void;
  onOpenProduct: (product: Product) => void;
  onQuickBuy: (product: Product) => void;
  onAddReview: (review: { rating: number; comment: string }) => void;
  onShareShop: () => void;
}

export function AdsProfileView({
  products,
  orders,
  reviews,
  followed,
  serviceBookings = [],
  onBookService,
  onBack,
  onToggleFollow,
  onMessageShop,
  onOpenProduct,
  onQuickBuy,
  onAddReview,
  onShareShop,
}: AdsProfileViewProps) {
  const [activeTab, setActiveTab] = useState<'products' | 'services' | 'orders' | 'reviews'>('products');
  const [ratingDraft, setRatingDraft] = useState(5);
  const [commentDraft, setCommentDraft] = useState('');

  const shopProducts = products.filter((p) => p.category === 'Electronics' || p.brand === 'Nexa Shop');
  const catalogToDisplay = shopProducts.length > 0 ? shopProducts : products.slice(0, 4);
  const avgRating = computeAverageRating(reviews.map((r) => r.rating)) || 4.8;

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (commentDraft.trim().length < 4) return;
    onAddReview({ rating: ratingDraft, comment: commentDraft.trim() });
    setCommentDraft('');
    setRatingDraft(5);
  };

  return (
    <div className="flex-1 min-h-dvh pb-20 lg:pb-12 bg-slate-50 dark:bg-[#0c0d10] text-slate-900 dark:text-white overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-6">
        {/* Header */}
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back from Nexa Shop"
              className="w-10 h-10 rounded-full bg-black/[0.06] dark:bg-white/[0.08] hover:bg-black/[0.1] dark:hover:bg-white/[0.14] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight flex items-center gap-1.5">
                Nexa Shop
                <BadgeCheck className="w-5 h-5 text-sky-500" />
              </h1>
              <p className="text-xs text-slate-500 dark:text-neutral-400">Official Ads & Business Storefront</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onShareShop}
            aria-label="Share Nexa Shop"
            className="w-10 h-10 rounded-full bg-white dark:bg-[#16181d] border border-black/[0.08] dark:border-white/[0.08] flex items-center justify-center cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </header>

        {/* Business Profile Hero matching both mockups */}
        <section className="rounded-3xl bg-white dark:bg-[#14151c] border border-black/[0.08] dark:border-violet-500/20 p-6 space-y-5 shadow-sm">
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="relative w-22 h-22 rounded-full bg-gradient-to-br from-violet-600 to-purple-700 flex items-center justify-center shadow-xl shadow-violet-900/35 ring-4 ring-violet-500/15">
              <ShoppingBag className="w-10 h-10 text-white" strokeWidth={2.2} />
              <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full overflow-hidden border-2 border-white dark:border-[#14151c]">
                <img src={ASSETS.appLogo} alt="Nexa verified" className="w-full h-full object-cover" />
              </span>
            </div>

            <div className="space-y-1">
              <h2 className="font-display text-xl font-bold flex items-center justify-center gap-1.5">
                Nexa Shop
                <BadgeCheck className="w-5 h-5 text-sky-500" />
              </h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">@nexashop · Shop · Order · Enjoy</p>
              <p className="inline-flex items-center gap-1 text-xs font-semibold text-amber-500">
                <Star className="w-3.5 h-3.5 fill-amber-500" />
                <span>{avgRating.toFixed(1)}</span>
                <span className="text-slate-400 dark:text-neutral-500 font-normal">
                  ({formatCompactCount(125000 + reviews.length)} reviews)
                </span>
              </p>
            </div>

            {/* Stats Row matching reference Ads Profile */}
            <div className="grid grid-cols-3 gap-6 sm:gap-12 pt-1">
              <div>
                <p className="font-mono-num text-lg font-bold">{catalogToDisplay.length + 8}</p>
                <p className="text-xs text-slate-500 dark:text-neutral-400">Ads</p>
              </div>
              <div>
                <p className="font-mono-num text-lg font-bold">
                  {formatCompactCount(56800 + (followed ? 1 : 0))}
                </p>
                <p className="text-xs text-slate-500 dark:text-neutral-400">Followers</p>
              </div>
              <div>
                <p className="font-mono-num text-lg font-bold">245.3K</p>
                <p className="text-xs text-slate-500 dark:text-neutral-400">Likes</p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-center gap-2.5 w-full max-w-sm pt-1">
              <button
                type="button"
                onClick={onToggleFollow}
                className={`flex-1 h-10 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  followed
                    ? 'bg-black/[0.06] dark:bg-white/[0.1] text-slate-900 dark:text-white'
                    : 'bg-violet-600 hover:bg-violet-500 text-white shadow-md shadow-violet-900/30'
                }`}
              >
                {followed ? 'Following' : 'Follow'}
              </button>
              <button
                type="button"
                onClick={onMessageShop}
                className="flex-1 h-10 rounded-xl border border-black/[0.12] dark:border-white/[0.15] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Message</span>
              </button>
              <button
                type="button"
                onClick={onShareShop}
                aria-label="Invite friends to Nexa Shop"
                className="w-10 h-10 rounded-xl border border-black/[0.12] dark:border-white/[0.15] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] flex items-center justify-center cursor-pointer shrink-0"
              >
                <UserPlus className="w-4 h-4" />
              </button>
            </div>

            {/* Bio matching Ads Profile mockup */}
            <div className="text-xs sm:text-sm text-slate-600 dark:text-neutral-300 space-y-1 pt-1">
              <p className="font-medium">Buy · Order · Get Delivered</p>
              <p>Best Prices in Zimbabwe & Global Express</p>
              <p className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                <Truck className="w-3.5 h-3.5" />
                <span>Fast & Safe Delivery · EcoCash, Card & LEE Pay</span>
              </p>
              <p className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px] text-slate-500 dark:text-neutral-400 pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>Authentic Sealed Guarantee · 28-Day Returns · EcoCash & Card Buyer Protection</span>
              </p>
            </div>
          </div>
        </section>

        {/* Tabs */}
        <div
          className="flex items-center gap-1 border-b border-black/[0.08] dark:border-white/[0.08] overflow-x-auto no-scrollbar"
          role="tablist"
          aria-label="Nexa Shop tabs"
        >
          {(
            [
              { id: 'products', label: `Products (${catalogToDisplay.length})`, icon: Store },
              { id: 'services', label: 'Services (6)', icon: Briefcase },
              { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
              { id: 'reviews', label: `Reviews (${reviews.length})`, icon: Star },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-2 px-4 h-11 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-violet-600 text-violet-700 dark:text-violet-300'
                    : 'border-transparent text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Products Grid */}
        {activeTab === 'products' && (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
            {catalogToDisplay.map((product) => (
              <article
                key={product.id}
                className="rounded-2xl bg-white dark:bg-[#16181d] border border-black/[0.08] dark:border-white/[0.08] overflow-hidden flex flex-col justify-between hover:border-violet-500/40 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onOpenProduct(product)}
                  className="block w-full text-left cursor-pointer"
                >
                  <div className="aspect-square bg-slate-100 dark:bg-[#1e2028] overflow-hidden relative">
                    <MediaImage
                      src={product.imageUrl}
                      alt={product.title}
                      objectPosition={product.objectPosition}
                      showHdBadge
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                    {product.discountPercent && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-violet-600 text-white text-[10px] font-bold">
                        -{product.discountPercent}%
                      </span>
                    )}
                  </div>
                  <div className="p-3 space-y-1">
                    <p className="font-display text-sm font-semibold truncate">{product.title}</p>
                    <p className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                      {formatCurrency(product.price)}
                    </p>
                  </div>
                </button>
                <div className="px-3 pb-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onQuickBuy(product)}
                    className="flex-1 h-9 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Order Now
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickBuy(product)}
                    aria-label={`Add ${product.title} to cart`}
                    className="w-9 h-9 rounded-lg bg-black/[0.05] dark:bg-white/[0.08] hover:bg-violet-500/20 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <ShoppingCart className="w-4 h-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Services Tab */}
        {activeTab === 'services' && (
          <ServicesSection
            bookings={serviceBookings}
            onBookService={(booking) => onBookService?.(booking)}
            title="Nexa Shop Verified Services"
            subtitle="Insured dispatch, creator studio sessions, mixing, live DJs, repairs, and NexaCare+ protection."
          />
        )}

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <div className="space-y-3">
            {orders.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                No Nexa Shop orders yet. Tap Order Now on any featured item.
              </p>
            ) : (
              orders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-2xl bg-white dark:bg-[#16181d] border border-black/[0.08] dark:border-white/[0.08] p-4 flex items-center justify-between gap-4"
                >
                  <div className="space-y-0.5 min-w-0">
                    <p className="font-mono-num text-sm font-bold">Order #{order.id}</p>
                    <p className="text-xs text-slate-500 dark:text-neutral-400 truncate">
                      {order.items[0]?.title} · {order.paymentMethod ?? 'EcoCash'}
                    </p>
                    <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                      {order.status} · {order.date}
                    </p>
                  </div>
                  <p className="font-mono-num text-base font-bold shrink-0">
                    {formatCurrency(order.total)}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {/* Reviews Tab */}
        {activeTab === 'reviews' && (
          <div className="space-y-4">
            <form
              onSubmit={handleReviewSubmit}
              className="rounded-2xl bg-white dark:bg-[#16181d] border border-black/[0.08] dark:border-white/[0.08] p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <p className="font-display text-sm font-bold">Write a Shop Review</p>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRatingDraft(star)}
                      aria-label={`Rate ${star} stars`}
                      className="cursor-pointer"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          star <= ratingDraft ? 'text-amber-500 fill-amber-500' : 'text-slate-300 dark:text-neutral-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                rows={2}
                value={commentDraft}
                onChange={(e) => setCommentDraft(e.target.value)}
                placeholder="Share your delivery experience or product quality..."
                className="w-full p-3 rounded-xl bg-slate-100 dark:bg-[#0c0d10] text-sm focus:outline-none resize-none"
              />
              <button
                type="submit"
                className="h-9 px-5 rounded-full bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold cursor-pointer"
              >
                Post Review
              </button>
            </form>

            <div className="space-y-3">
              {reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="rounded-2xl bg-white dark:bg-[#16181d] border border-black/[0.08] dark:border-white/[0.08] p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold">{rev.authorName}</p>
                      <span className="text-xs text-slate-400">{rev.authorHandle}</span>
                    </div>
                    <span className="text-[11px] text-slate-400">{rev.date}</span>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`w-3.5 h-3.5 ${
                          idx < rev.rating ? 'text-amber-500 fill-amber-500' : 'text-slate-300 dark:text-neutral-700'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-sm text-slate-600 dark:text-neutral-300 leading-relaxed">
                    {rev.comment}
                  </p>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
