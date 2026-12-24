import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  ChevronRight,
  Heart,
  Search,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  X,
} from 'lucide-react';
import type { MarketCategory, MarketSort, Product, ServiceBooking } from '../types/nexa';
import { filterAndSortMarketProducts, formatCurrency } from '../utils/nexaLogic';
import { MediaImage } from './MediaImage';
import { ServicesSection } from './ServicesSection';

interface MarketViewProps {
  products: Product[];
  wishlistIds: string[];
  cartCount: number;
  serviceBookings?: ServiceBooking[];
  initialSection?: 'products' | 'services';
  onBookService?: (booking: ServiceBooking) => void;
  onBack: () => void;
  onOpenProduct: (product: Product) => void;
  onQuickBuy: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onOpenBag: () => void;
  onOpenShop: () => void;
}

const MARKET_TABS: MarketCategory[] = ['All', 'Electronics', 'Glasses', 'Apparel', 'Beauty', 'Specials'];

export function MarketView({
  products,
  wishlistIds,
  cartCount,
  serviceBookings = [],
  initialSection = 'products',
  onBookService,
  onBack,
  onOpenProduct,
  onQuickBuy,
  onToggleWishlist,
  onOpenBag,
  onOpenShop,
}: MarketViewProps) {
  const [section, setSection] = useState<'products' | 'services'>(initialSection);
  const [selectedCategory, setSelectedCategory] = useState<MarketCategory>('All');
  const [sortBy, setSortBy] = useState<MarketSort>('featured');
  const [wishlistOnly, setWishlistOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [guaranteeOpen, setGuaranteeOpen] = useState(false);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  const baseProducts = filterAndSortMarketProducts(products, selectedCategory, query, sortBy);
  const visibleProducts = wishlistOnly
    ? baseProducts.filter((p) => wishlistIds.includes(p.id))
    : baseProducts;

  return (
    <div className="flex-1 min-h-dvh pb-20 lg:pb-10 bg-slate-50 dark:bg-[#0c0d10] text-slate-900 dark:text-white overflow-y-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to For You feed"
              className="w-10 h-10 rounded-full bg-black/[0.06] dark:bg-white/[0.08] hover:bg-black/[0.1] dark:hover:bg-white/[0.14] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h1 className="font-display text-2xl font-bold tracking-tight">Market</h1>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-2 h-10 px-3.5 rounded-full bg-white dark:bg-[#16181d] border border-black/[0.08] dark:border-white/[0.08] w-56">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search market..."
                aria-label="Search market"
                className="flex-1 bg-transparent text-sm focus:outline-none placeholder:text-slate-400"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setWishlistOnly((p) => !p)}
              aria-label="Toggle wishlist filter"
              aria-pressed={wishlistOnly}
              className={`h-10 px-3.5 rounded-full border flex items-center gap-1.5 text-sm font-semibold cursor-pointer ${
                wishlistOnly
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-white dark:bg-[#16181d] border-black/[0.08] dark:border-white/[0.08]'
              }`}
            >
              <Heart className={`w-4 h-4 ${wishlistOnly ? 'fill-white' : ''}`} />
              <span className="font-mono-num">{wishlistIds.length}</span>
            </button>
            <button
              type="button"
              onClick={onOpenBag}
              aria-label={`Open bag (${cartCount} items)`}
              className="relative h-10 px-3.5 rounded-full bg-white dark:bg-[#16181d] border border-black/[0.08] dark:border-white/[0.08] flex items-center gap-2 text-sm font-semibold cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="font-mono-num">{cartCount}</span>
            </button>
          </div>
        </header>

        {/* Mobile Search */}
        <div className="sm:hidden flex items-center gap-2 h-11 px-4 rounded-full bg-white dark:bg-[#16181d] border border-black/[0.08] dark:border-white/[0.08]">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pieces, brands, or styles..."
            aria-label="Search market mobile"
            className="flex-1 bg-transparent text-sm focus:outline-none"
          />
        </div>

        {/* Top Section Switcher: Products / Services */}
        <div
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-white/[0.06]"
          role="tablist"
          aria-label="Market sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={section === 'products'}
            onClick={() => setSection('products')}
            className={`h-9 px-4 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
              section === 'products'
                ? 'bg-white dark:bg-[#1b1e27] text-slate-950 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Products ({products.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'services'}
            onClick={() => setSection('services')}
            className={`h-9 px-4 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
              section === 'services'
                ? 'bg-white dark:bg-[#1b1e27] text-slate-950 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>Services (6)</span>
          </button>
        </div>

        {section === 'services' ? (
          <ServicesSection
            bookings={serviceBookings}
            onBookService={(booking) => onBookService?.(booking)}
          />
        ) : (
        <>
        {/* Category Filter Tabs + Sort Dropdown */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Market categories">
            {MARKET_TABS.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={`h-9 px-5 rounded-full text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-[#0c0d10]'
                      : 'bg-white dark:bg-[#16181d] text-slate-600 dark:text-neutral-300 border border-black/[0.08] dark:border-white/[0.08] hover:border-slate-400 dark:hover:border-white/25'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as MarketSort)}
            className="h-9 px-3 rounded-full bg-white dark:bg-[#16181d] border border-black/[0.08] dark:border-white/[0.08] text-xs font-semibold focus:outline-none cursor-pointer"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="reward">Highest Reward</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>

        {/* Risk-Free Guarantee Banner */}
        <button
          type="button"
          onClick={() => setGuaranteeOpen((prev) => !prev)}
          className="w-full text-left p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#16181d] border border-black/[0.08] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/20 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold">Risk-Free Guarantee</h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-neutral-400">
                  Get 1.2x back in 28 days · Use promo code NEXA10 or WELCOME20 at checkout.
                </p>
              </div>
            </div>
            <ChevronRight
              className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${
                guaranteeOpen ? 'rotate-90' : ''
              }`}
            />
          </div>
          {guaranteeOpen && (
            <p className="mt-3 pt-3 border-t border-black/[0.07] dark:border-white/[0.07] text-xs sm:text-sm text-slate-600 dark:text-neutral-300 leading-relaxed">
              Every verified Specials purchase includes complimentary return shipping and up to 1.2x reward credit when you share a style review within 28 days of delivery.
            </p>
          )}
        </button>

        {/* Nexa Shop Official Storefront Banner */}
        <button
          type="button"
          onClick={onOpenShop}
          className="w-full text-left p-4 rounded-2xl bg-gradient-to-r from-violet-600 to-purple-700 text-white flex items-center justify-between gap-4 hover:opacity-95 transition-opacity cursor-pointer shadow-lg shadow-violet-950/25"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-display text-sm sm:text-base font-bold truncate">
                Nexa Shop · Official Ads Store
              </p>
              <p className="text-xs text-white/80 truncate">
                iPhone 17 Pro, PS5 Slim, AirPods Pro 2 & EcoCash delivery
              </p>
            </div>
          </div>
          <span className="h-8 px-3.5 rounded-full bg-white text-violet-700 text-xs font-bold flex items-center shrink-0">
            Visit Shop
          </span>
        </button>

        {/* Balanced 2-Column Product Grid */}
        {visibleProducts.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <p className="font-display text-lg font-semibold">No matching items</p>
            <p className="text-sm text-slate-500 dark:text-neutral-400">
              Try clearing your search or wishlist filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setWishlistOnly(false);
                setQuery('');
              }}
              className="mt-3 h-10 px-5 rounded-full bg-slate-900 dark:bg-white text-white dark:text-[#0c0d10] text-sm font-semibold cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleProducts.map((product) => {
              const wishlisted = wishlistIds.includes(product.id);
              return (
                <article
                  key={product.id}
                  className="flex gap-4 p-3.5 rounded-3xl bg-white dark:bg-[#16181d] border border-black/[0.08] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/20 transition-all"
                >
                  <div className="relative w-32 sm:w-36 aspect-[4/5] rounded-2xl bg-white overflow-hidden shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenProduct(product)}
                      aria-label={`View ${product.title}`}
                      className="w-full h-full block cursor-pointer"
                    >
                      <MediaImage
                        src={product.imageUrl}
                        alt={product.title}
                        objectPosition={product.objectPosition}
                        showHdBadge
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleWishlist(product.id)}
                      aria-label={wishlisted ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
                      className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/45 backdrop-blur-md text-white flex items-center justify-center cursor-pointer"
                    >
                      <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-rose-500 text-rose-500' : ''}`} />
                    </button>
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between py-1">
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs text-slate-500 dark:text-neutral-400">Price</span>
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-0.5 text-[11px] text-amber-500 font-medium">
                            <Star className="w-3 h-3 fill-amber-500" />
                            {product.rating}
                          </span>
                          {product.discountPercent && (
                            <span className="text-xs font-mono-num font-semibold text-emerald-600 dark:text-emerald-400">
                              -{product.discountPercent}%
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="font-mono-num text-xl font-bold leading-none">
                        {formatCurrency(product.price)}
                      </p>
                      <button
                        type="button"
                        onClick={() => onOpenProduct(product)}
                        className="block text-left font-display text-sm font-semibold leading-snug line-clamp-2 hover:underline cursor-pointer pt-1"
                      >
                        {product.title}
                      </button>
                      <p className="text-xs text-slate-500 dark:text-neutral-400">
                        Get up to{' '}
                        <span className="font-mono-num font-medium text-slate-800 dark:text-neutral-200">
                          {formatCurrency(product.earnUpTo)}
                        </span>
                      </p>
                      {(product.authenticityVerified || product.deliveryEta) && (
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-400 flex items-center gap-1 truncate">
                          <ShieldCheck className="w-3 h-3 shrink-0" />
                          <span className="truncate">
                            {product.authenticityVerified ? 'Authentic Sealed' : ''}
                            {product.authenticityVerified && product.deliveryEta ? ' · ' : ''}
                            {product.deliveryEta ?? ''}
                          </span>
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onQuickBuy(product)}
                      className="w-full h-10 mt-3 rounded-full bg-slate-900 dark:bg-white text-white dark:text-[#0c0d10] hover:opacity-90 text-sm font-semibold transition-opacity cursor-pointer"
                    >
                      Buy
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        </>
        )}
      </div>
    </div>
  );
}
