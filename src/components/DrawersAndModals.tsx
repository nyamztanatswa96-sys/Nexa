import { useState } from 'react';
import {
  BadgeCheck,
  Check,
  Copy,
  CreditCard,
  Heart,
  Link2,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import type {
  CartItem,
  Conversation,
  CreatorProfile,
  OrderRecord,
  Product,
  Reel,
} from '../types/nexa';
import { calculateCartSummary, formatCompactCount, formatCurrency } from '../utils/nexaLogic';
import { MediaImage } from './MediaImage';

interface BagDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  products: Product[];
  onUpdateQty: (index: number, delta: number) => void;
  onRemoveItem: (index: number) => void;
  onCheckout: (options: {
    promoCode: string;
    shippingAddress: string;
    paymentMethod: string;
  }) => OrderRecord | null;
}

export function BagDrawer({
  open,
  onClose,
  cart,
  products,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
}: BagDrawerProps) {
  const [completedOrder, setCompletedOrder] = useState<OrderRecord | null>(null);
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [promoFeedback, setPromoFeedback] = useState('');
  const [shippingAddress, setShippingAddress] = useState('410 Mercer St, New York, NY 10012');
  const [paymentMethod, setPaymentMethod] = useState('Card ·••• 4821');

  if (!open) return null;

  const summary = calculateCartSummary(cart, products, appliedPromo);

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    const check = calculateCartSummary(cart, products, code);
    if (check.appliedPromoLabel) {
      setAppliedPromo(code);
      setPromoFeedback(`Applied ${code}: ${check.appliedPromoLabel}`);
    } else {
      setAppliedPromo('');
      setPromoFeedback('Try code NEXA10, WELCOME20, or LEE5.');
    }
  };

  const handleCheckout = () => {
    const order = onCheckout({
      promoCode: appliedPromo,
      shippingAddress: shippingAddress.trim() || '410 Mercer St, New York, NY 10012',
      paymentMethod,
    });
    if (order) {
      setCompletedOrder(order);
      setAppliedPromo('');
      setPromoInput('');
      setPromoFeedback('');
    }
  };

  const handleClose = () => {
    setCompletedOrder(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Bag">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={handleClose} />
      <div className="relative z-10 w-full max-w-md bg-white dark:bg-[#14171c] text-slate-900 dark:text-white h-full flex flex-col border-l border-black/[0.08] dark:border-white/[0.08] animate-slide-up">
        <div className="flex items-center justify-between px-5 h-16 border-b border-black/[0.08] dark:border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5" />
            <h2 className="font-display text-lg font-bold">My Bag ({summary.itemCount})</h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close bag"
            className="w-9 h-9 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto nexa-scroll p-5 space-y-4">
          {completedOrder ? (
            <div className="py-10 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                <Check className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-xl font-bold">Order {completedOrder.id} Confirmed</h3>
                <p className="text-sm text-slate-500 dark:text-neutral-400">
                  Shipping to {completedOrder.shippingAddress}
                </p>
                <p className="text-sm text-emerald-600 dark:text-emerald-400 font-semibold font-mono-num">
                  Earned +{formatCurrency(completedOrder.rewardEarned)} cashback
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="h-11 px-6 rounded-full bg-slate-900 dark:bg-white text-white dark:text-[#0c0d10] text-sm font-semibold cursor-pointer"
              >
                Continue Exploring
              </button>
            </div>
          ) : cart.length === 0 ? (
            <div className="py-16 text-center space-y-2 text-slate-500 dark:text-neutral-400">
              <ShoppingBag className="w-10 h-10 mx-auto opacity-40 mb-2" />
              <p className="font-display font-semibold text-slate-900 dark:text-white">Your bag is empty</p>
              <p className="text-sm">Tap Buy on any reel or Market item to add pieces here.</p>
            </div>
          ) : (
            <>
              {summary.subtotal < 75 && (
                <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
                  Add <span className="font-mono-num font-bold">{formatCurrency(75 - summary.subtotal)}</span> more for free shipping.
                </div>
              )}

              {cart.map((item, idx) => {
                const product = products.find((p) => p.id === item.productId);
                if (!product) return null;
                return (
                  <div
                    key={`${item.productId}-${item.size}-${item.color}`}
                    className="flex gap-3.5 pb-4 border-b border-black/[0.07] dark:border-white/[0.07]"
                  >
                    <div className="w-20 h-20 rounded-xl bg-white overflow-hidden shrink-0">
                      <MediaImage
                        src={product.imageUrl}
                        alt={product.title}
                        objectPosition={product.objectPosition}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold leading-snug truncate">{product.title}</p>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(idx)}
                            aria-label={`Remove ${product.title}`}
                            className="text-slate-400 hover:text-rose-500 cursor-pointer shrink-0 p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-neutral-400">
                          {item.size} · {item.color}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-2">
                        <span className="font-mono-num text-sm font-semibold">
                          {formatCurrency(product.price * item.quantity)}
                        </span>
                        <div className="flex items-center gap-2 bg-black/[0.05] dark:bg-white/[0.08] rounded-full px-1.5 h-8">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(idx, -1)}
                            aria-label={`Decrease quantity of ${product.title}`}
                            className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-semibold tabular-nums min-w-[16px] text-center">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(idx, 1)}
                            aria-label={`Increase quantity of ${product.title}`}
                            className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Promo Code */}
              <div className="space-y-1.5 pt-1">
                <label htmlFor="bag-promo" className="flex items-center gap-1.5 text-xs font-semibold">
                  <Tag className="w-3.5 h-3.5" /> Promo code
                </label>
                <div className="flex gap-2">
                  <input
                    id="bag-promo"
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="NEXA10, WELCOME20, LEE5"
                    className="flex-1 h-9 px-3 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-xs uppercase focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    className="h-9 px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-[#0c0d10] text-xs font-semibold cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {promoFeedback && (
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400">{promoFeedback}</p>
                )}
              </div>

              {/* Shipping & Payment */}
              <div className="space-y-2.5 pt-2">
                <div className="space-y-1">
                  <label htmlFor="bag-address" className="flex items-center gap-1.5 text-xs font-semibold">
                    <MapPin className="w-3.5 h-3.5" /> Delivery address
                  </label>
                  <input
                    id="bag-address"
                    type="text"
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-xs focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="bag-payment" className="flex items-center gap-1.5 text-xs font-semibold">
                    <CreditCard className="w-3.5 h-3.5" /> Payment method
                  </label>
                  <select
                    id="bag-payment"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-xs focus:outline-none"
                  >
                    <option value="Card ·••• 4821">Card ·••• 4821</option>
                    <option value="EcoCash Mobile Money">EcoCash Mobile Money</option>
                    <option value="Nexa Cash Balance">Nexa Cash Balance</option>
                    <option value="LEE Token Pay">LEE Token Pay</option>
                  </select>
                </div>
              </div>
            </>
          )}
        </div>

        {!completedOrder && cart.length > 0 && (
          <div className="p-5 border-t border-black/[0.08] dark:border-white/[0.08] space-y-3 bg-slate-50/70 dark:bg-[#101216]">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600 dark:text-neutral-400">
                <span>Subtotal</span>
                <span className="font-mono-num">{formatCurrency(summary.subtotal)}</span>
              </div>
              {summary.discountAmount > 0 && (
                <div className="flex justify-between text-rose-500">
                  <span>Promo ({appliedPromo})</span>
                  <span className="font-mono-num">-{formatCurrency(summary.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600 dark:text-neutral-400">
                <span>Shipping</span>
                <span className="font-mono-num">
                  {summary.shipping === 0 ? 'Free' : formatCurrency(summary.shipping)}
                </span>
              </div>
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                <span>Nexa Cashback (10%)</span>
                <span className="font-mono-num">+{formatCurrency(summary.rewardCashback)}</span>
              </div>
              <div className="flex justify-between font-display font-bold text-base pt-2 border-t border-black/[0.07] dark:border-white/[0.07]">
                <span>Total</span>
                <span className="font-mono-num">{formatCurrency(summary.total)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCheckout}
              className="w-full h-12 rounded-full bg-rose-600 hover:bg-rose-500 text-white font-display text-sm font-semibold transition-colors cursor-pointer"
            >
              Complete Checkout · {formatCurrency(summary.total)}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

interface ProductModalProps {
  product: Product | null;
  wishlisted?: boolean;
  onToggleWishlist?: (productId: string) => void;
  onClose: () => void;
  onAddToBag: (product: Product, size: string, color: string, openBag?: boolean) => void;
}

export function ProductDetailModal({
  product,
  wishlisted = false,
  onToggleWishlist,
  onClose,
  onAddToBag,
}: ProductModalProps) {
  const [size, setSize] = useState(product?.sizes[0] ?? 'M');
  const [color, setColor] = useState(product?.colors[0] ?? 'Default');

  if (!product) return null;

  const activeSize = product.sizes.includes(size) ? size : product.sizes[0];
  const activeColor = product.colors.includes(color) ? color : product.colors[0];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6" role="dialog" aria-modal="true" aria-label={product.title}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-2xl bg-white dark:bg-[#14171c] text-slate-900 dark:text-white rounded-t-3xl sm:rounded-3xl overflow-hidden grid sm:grid-cols-2 border border-black/[0.08] dark:border-white/[0.08] animate-slide-up max-h-[92vh]">
        <div className="relative bg-white aspect-square sm:aspect-auto sm:h-full">
          <MediaImage
            src={product.imageUrl}
            alt={product.title}
            objectPosition={product.objectPosition}
            showHdBadge
            className="w-full h-full object-cover"
          />
          {onToggleWishlist && (
            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              className="absolute top-3 left-3 w-9 h-9 rounded-full bg-black/50 backdrop-blur-md text-white flex items-center justify-center cursor-pointer"
            >
              <Heart className={`w-4 h-4 ${wishlisted ? 'fill-rose-500 text-rose-500' : ''}`} />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="sm:hidden absolute top-3 right-3 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 flex flex-col justify-between overflow-y-auto nexa-scroll gap-5">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-neutral-400">
                  {product.brand} · {product.styleTag}
                </p>
                <h2 className="font-display text-xl font-bold mt-1">{product.title}</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close product details"
                className="hidden sm:flex w-8 h-8 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.08] items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-baseline gap-2.5">
              <span className="font-mono-num text-2xl font-bold">{formatCurrency(product.price)}</span>
              {product.originalPrice && (
                <span className="font-mono-num text-sm line-through text-slate-400">
                  {formatCurrency(product.originalPrice)}
                </span>
              )}
              <span className="ml-auto flex items-center gap-1 text-xs font-medium text-amber-500">
                <Star className="w-3.5 h-3.5 fill-amber-500" />
                {product.rating} ({product.reviewsCount})
              </span>
            </div>

            <p className="text-sm text-slate-600 dark:text-neutral-300 leading-relaxed">
              {product.description}
            </p>

            {(product.authenticityVerified || product.warranty || product.deliveryEta || product.sku) && (
              <div className="rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-black/[0.07] dark:border-white/[0.08] p-3 space-y-2 text-xs">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {product.authenticityVerified && (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Authentic Sealed
                    </span>
                  )}
                  {product.deliveryEta && (
                    <span className="inline-flex items-center gap-1 text-slate-600 dark:text-neutral-300">
                      <Truck className="w-3.5 h-3.5 text-sky-500" />
                      {product.deliveryEta}
                    </span>
                  )}
                </div>
                {(product.warranty || product.sku) && (
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400 font-mono-num">
                    {product.warranty ? `${product.warranty}` : ''}
                    {product.warranty && product.sku ? ' · ' : ''}
                    {product.sku ? `SKU: ${product.sku}` : ''}
                  </p>
                )}
              </div>
            )}

            {product.specs && product.specs.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-slate-500 dark:text-neutral-400">Key Specifications</p>
                <ul className="space-y-1 text-xs text-slate-700 dark:text-neutral-200">
                  {product.specs.map((spec) => (
                    <li key={spec} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{spec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-500 dark:text-neutral-400">Size</p>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSize(s)}
                    className={`h-9 px-3.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      activeSize === s
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-[#0c0d10] dark:border-white'
                        : 'border-black/[0.12] dark:border-white/[0.12] hover:border-slate-500'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-500 dark:text-neutral-400">Color</p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`h-9 px-3.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      activeColor === c
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-[#0c0d10] dark:border-white'
                        : 'border-black/[0.12] dark:border-white/[0.12] hover:border-slate-500'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                onAddToBag(product, activeSize, activeColor, false);
                onClose();
              }}
              className="h-11 rounded-full border border-black/[0.15] dark:border-white/[0.18] text-sm font-semibold hover:bg-black/[0.04] dark:hover:bg-white/[0.06] cursor-pointer"
            >
              Add to Bag
            </button>
            <button
              type="button"
              onClick={() => {
                onAddToBag(product, activeSize, activeColor, true);
                onClose();
              }}
              className="h-11 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold cursor-pointer"
            >
              Buy Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface CommentsDrawerProps {
  reel: Reel | null;
  onClose: () => void;
  onAddComment: (reelId: string, text: string) => void;
  onLikeComment: (reelId: string, commentId: string) => void;
}

const QUICK_REPLIES = ['Obsessed with this look', 'Link please?', 'Just tipped LEE!', 'Instant add to bag'];

export function CommentsDrawer({ reel, onClose, onAddComment, onLikeComment }: CommentsDrawerProps) {
  const [draft, setDraft] = useState('');
  if (!reel) return null;

  const totalCount = (reel.commentCountBase ?? 0) + reel.comments.length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onAddComment(reel.id, text);
    setDraft('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label="Comments">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md bg-white dark:bg-[#14171c] text-slate-900 dark:text-white rounded-t-3xl sm:rounded-3xl border border-black/[0.08] dark:border-white/[0.08] flex flex-col max-h-[78vh] animate-slide-up">
        <div className="flex items-center justify-between px-5 h-14 border-b border-black/[0.08] dark:border-white/[0.08]">
          <h2 className="font-display text-base font-bold">
            Comments ({formatCompactCount(totalCount)})
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comments"
            className="w-8 h-8 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto nexa-scroll p-5 space-y-4">
          {reel.comments.length === 0 ? (
            <p className="text-sm text-center text-neutral-500 py-8">Be the first to share a note on this look.</p>
          ) : (
            reel.comments.map((comment) => (
              <div key={comment.id} className="flex gap-3 items-start">
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900 dark:text-white">{comment.authorName}</span>
                    <span className="text-slate-500 dark:text-neutral-400">{comment.authorHandle}</span>
                    <span className="text-slate-400 ml-auto">{comment.createdAt}</span>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-neutral-300 leading-snug">{comment.text}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onLikeComment(reel.id, comment.id)}
                  aria-label="Like comment"
                  className="flex flex-col items-center gap-0.5 text-slate-400 hover:text-rose-500 cursor-pointer shrink-0 pt-1"
                >
                  <Heart className={`w-3.5 h-3.5 ${comment.likedByMe ? 'fill-rose-500 text-rose-500' : ''}`} />
                  <span className="text-[10px] tabular-nums">{comment.likes}</span>
                </button>
              </div>
            ))
          )}
        </div>

        {/* Quick Reply Pills */}
        <div className="px-4 pt-2 flex gap-1.5 overflow-x-auto no-scrollbar">
          {QUICK_REPLIES.map((qr) => (
            <button
              key={qr}
              type="button"
              onClick={() => onAddComment(reel.id, qr)}
              className="h-7 px-3 rounded-full bg-black/[0.05] dark:bg-white/[0.07] hover:bg-black/[0.1] dark:hover:bg-white/[0.12] text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              {qr}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="p-4 flex gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Write a comment..."
            aria-label="Write a comment"
            className="flex-1 h-10 px-4 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-sm focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Post comment"
            className="w-10 h-10 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

interface ArTryOnModalProps {
  reel: Reel | null;
  product: Product | null;
  onClose: () => void;
  onBuyProduct: (product: Product) => void;
}

export function ArTryOnModal({ reel, product, onClose, onBuyProduct }: ArTryOnModalProps) {
  const [tone, setTone] = useState<'Natural' | 'Velvet' | 'Warm' | 'Noir'>('Natural');
  if (!reel || !product) return null;

  const filterClass =
    tone === 'Velvet'
      ? 'contrast-110 saturate-125'
      : tone === 'Warm'
        ? 'sepia-[.18] saturate-115'
        : tone === 'Noir'
          ? 'grayscale contrast-125'
          : '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Try in AR">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md rounded-3xl overflow-hidden bg-[#0c0d10] border border-white/[0.12] animate-slide-up">
        <div className="relative aspect-[3/4] max-h-[65vh] w-full overflow-hidden">
          <MediaImage
            src={reel.imageUrl}
            alt={`AR preview of ${product.title}`}
            className={`w-full h-full object-cover transition-all duration-300 ${filterClass}`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40" />

          <div className="pointer-events-none absolute inset-8">
            <div className="w-7 h-7 border-t-2 border-l-2 border-white/80 absolute top-0 left-0 rounded-tl-lg" />
            <div className="w-7 h-7 border-t-2 border-r-2 border-white/80 absolute top-0 right-0 rounded-tr-lg" />
            <div className="w-7 h-7 border-b-2 border-l-2 border-white/80 absolute bottom-0 left-0 rounded-bl-lg" />
            <div className="w-7 h-7 border-b-2 border-r-2 border-white/80 absolute bottom-0 right-0 rounded-br-lg" />
          </div>

          <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-full">
              <Sparkles className="w-3.5 h-3.5 text-rose-400" />
              AR Look Studio
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AR try-on"
              className="w-9 h-9 rounded-full bg-black/50 backdrop-blur-md text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="absolute bottom-4 left-4 right-4 space-y-3">
            <div className="flex items-center justify-center gap-1.5">
              {(['Natural', 'Velvet', 'Warm', 'Noir'] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTone(preset)}
                  className={`h-8 px-3 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    tone === preset
                      ? 'bg-white text-[#0c0d10]'
                      : 'bg-black/50 text-white/85 backdrop-blur-md hover:bg-black/70'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <div className="bg-white text-[#0c0d10] rounded-2xl p-3 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl overflow-hidden bg-neutral-100 shrink-0">
                <MediaImage src={product.imageUrl} alt={product.title} objectPosition={product.objectPosition} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{product.title}</p>
                <p className="text-xs font-mono-num text-neutral-600">{formatCurrency(product.price)}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onBuyProduct(product);
                  onClose();
                }}
                className="h-9 px-4 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer shrink-0"
              >
                Add to Bag
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface CreatorProfileModalProps {
  creator: CreatorProfile | null;
  reels: Reel[];
  products: Product[];
  following: boolean;
  onClose: () => void;
  onToggleFollow: (handle: string) => void;
  onMessageCreator: (creator: CreatorProfile) => void;
  onSelectReel: (reelId: string) => void;
  onOpenProduct: (product: Product) => void;
}

export function CreatorProfileModal({
  creator,
  reels,
  products,
  following,
  onClose,
  onToggleFollow,
  onMessageCreator,
  onSelectReel,
  onOpenProduct,
}: CreatorProfileModalProps) {
  if (!creator) return null;
  const creatorReels = reels.filter((r) => r.creatorHandle === creator.handle);
  const creatorProducts = products.filter((p) => p.styleTag === creator.category);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-label={creator.name}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg max-h-[88vh] bg-white dark:bg-[#14171c] text-slate-900 dark:text-white rounded-t-3xl sm:rounded-3xl border border-black/[0.08] dark:border-white/[0.08] overflow-hidden flex flex-col animate-slide-up">
        <div className="flex items-center justify-between px-5 h-14 border-b border-black/[0.08] dark:border-white/[0.08]">
          <div className="flex items-center gap-1.5">
            <span className="font-display text-sm font-bold">{creator.handle}</span>
            {creator.verified && <BadgeCheck className="w-4 h-4 text-sky-500" />}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close creator profile"
            className="w-8 h-8 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto nexa-scroll p-5 space-y-5">
          <div className="flex items-center gap-4">
            <div className="w-18 h-18 rounded-full overflow-hidden border-2 border-black/[0.08] dark:border-white/[0.14] shrink-0">
              <MediaImage src={creator.avatarUrl} alt={creator.name} className="w-full h-full object-cover object-top" />
            </div>
            <div className="flex-1 min-w-0 space-y-1">
              <h2 className="font-display text-xl font-bold truncate">{creator.name}</h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                {creator.location} · {creator.category}
              </p>
              <div className="flex gap-4 pt-1 text-xs">
                <span><strong className="font-mono-num">{formatCompactCount(creator.followers)}</strong> followers</span>
                <span><strong className="font-mono-num">{formatCompactCount(creator.totalLikes)}</strong> likes</span>
              </div>
            </div>
          </div>

          <p className="text-sm text-slate-600 dark:text-neutral-300 leading-relaxed">{creator.bio}</p>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onToggleFollow(creator.handle)}
              className={`h-10 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
                following
                  ? 'border border-black/[0.15] dark:border-white/[0.2] hover:bg-black/[0.04]'
                  : 'bg-rose-600 hover:bg-rose-500 text-white'
              }`}
            >
              {following ? 'Following' : 'Follow'}
            </button>
            <button
              type="button"
              onClick={() => {
                onMessageCreator(creator);
                onClose();
              }}
              className="h-10 rounded-full border border-black/[0.15] dark:border-white/[0.2] text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Message</span>
            </button>
          </div>

          {creatorReels.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-display text-sm font-bold">Reels ({creatorReels.length})</h3>
              <div className="grid grid-cols-3 gap-2">
                {creatorReels.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      onSelectReel(r.id);
                      onClose();
                    }}
                    className="relative aspect-[9/14] rounded-xl overflow-hidden bg-black cursor-pointer"
                  >
                    <MediaImage src={r.imageUrl} alt={r.caption} objectPosition={r.objectPosition} />
                    <span className="absolute bottom-1.5 left-1.5 text-[10px] font-semibold text-white drop-shadow">
                      {formatCompactCount(r.views)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {creatorProducts.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-display text-sm font-bold">Curated Shop</h3>
              <div className="grid grid-cols-2 gap-2.5">
                {creatorProducts.slice(0, 2).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onOpenProduct(p);
                      onClose();
                    }}
                    className="flex items-center gap-2.5 p-2 rounded-xl border border-black/[0.08] dark:border-white/[0.08] text-left cursor-pointer hover:bg-black/[0.03]"
                  >
                    <div className="w-12 h-12 rounded-lg bg-white overflow-hidden shrink-0">
                      <MediaImage src={p.imageUrl} alt={p.title} objectPosition={p.objectPosition} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{p.title}</p>
                      <p className="text-xs font-mono-num text-slate-500">{formatCurrency(p.price)}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface ShareSheetModalProps {
  reel: Reel | null;
  conversations: Conversation[];
  onClose: () => void;
  onCopyLink: (reel: Reel) => void;
  onSendToFriend: (reel: Reel, conversationId: string) => void;
  onRepost?: (reel: Reel) => void;
  onNotInterested?: (reel: Reel) => void;
  onReport?: (reel: Reel) => void;
  onAddToStory?: (reel: Reel) => void;
  onDownload?: (reel: Reel) => void;
  onDuet?: (reel: Reel) => void;
}

export function ShareSheetModal({
  reel,
  conversations,
  onClose,
  onCopyLink,
  onSendToFriend,
  onRepost,
  onNotInterested,
  onReport,
  onAddToStory,
  onDownload,
  onDuet,
}: ShareSheetModalProps) {
  const [copied, setCopied] = useState(false);
  const [friendSearch, setFriendSearch] = useState('');
  if (!reel) return null;

  const filteredFriends = conversations.filter(
    (c) =>
      !friendSearch.trim() ||
      c.creatorName.toLowerCase().includes(friendSearch.toLowerCase()) ||
      c.creatorHandle.toLowerCase().includes(friendSearch.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label="Send to">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md bg-white dark:bg-[#14171c] text-slate-900 dark:text-white rounded-t-3xl sm:rounded-3xl border border-black/[0.08] dark:border-white/[0.08] p-5 space-y-4 animate-slide-up">
        <div className="flex items-center justify-between gap-2">
          <div className="relative flex-1">
            <input
              type="search"
              value={friendSearch}
              onChange={(e) => setFriendSearch(e.target.value)}
              placeholder="Search friends..."
              aria-label="Search friends to share"
              className="w-full h-9 px-3.5 rounded-full bg-slate-100 dark:bg-white/[0.08] text-xs focus:outline-none"
            />
          </div>
          <h2 className="font-display text-sm font-bold shrink-0 px-1">Send to</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share sheet"
            className="w-8 h-8 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.08] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Friend Avatar Row */}
        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
          {filteredFriends.map((conv) => (
            <button
              key={conv.id}
              type="button"
              onClick={() => {
                onSendToFriend(reel, conv.id);
                onClose();
              }}
              className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group"
            >
              <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-transparent group-hover:border-rose-500 transition-colors">
                <MediaImage src={conv.creatorAvatar} alt={conv.creatorName} className="w-full h-full object-cover object-top" />
              </div>
              <span className="text-[11px] font-medium truncate max-w-[64px]">{conv.creatorName}</span>
            </button>
          ))}
        </div>

        {/* Primary Share Channels Row */}
        <div className="grid grid-cols-5 gap-2 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
          <button
            type="button"
            onClick={() => {
              onRepost?.(reel);
              onClose();
            }}
            className="flex flex-col items-center gap-1.5 cursor-pointer"
          >
            <span className={`w-12 h-12 rounded-full flex items-center justify-center text-white text-lg font-bold shadow ${reel.repostedByMe ? 'bg-amber-600' : 'bg-amber-400'}`}>
              ⇄
            </span>
            <span className="text-[10.5px] font-medium">{reel.repostedByMe ? 'Reposted' : 'Repost'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onCopyLink(reel);
              onClose();
            }}
            className="flex flex-col items-center gap-1.5 cursor-pointer"
          >
            <span className="w-12 h-12 rounded-full bg-emerald-500 text-white flex items-center justify-center text-sm font-bold shadow">
              WA
            </span>
            <span className="text-[10.5px] font-medium">WhatsApp</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onCopyLink(reel);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1600);
            }}
            className="flex flex-col items-center gap-1.5 cursor-pointer"
          >
            <span className="w-12 h-12 rounded-full bg-sky-500 text-white flex items-center justify-center shadow">
              {copied ? <Check className="w-5 h-5" /> : <Link2 className="w-5 h-5" />}
            </span>
            <span className="text-[10.5px] font-medium">{copied ? 'Copied' : 'Copy link'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onAddToStory?.(reel);
              onClose();
            }}
            className="flex flex-col items-center gap-1.5 cursor-pointer"
          >
            <span className="w-12 h-12 rounded-full bg-green-500 text-white flex items-center justify-center text-sm font-bold shadow">
              +S
            </span>
            <span className="text-[10.5px] font-medium">Status</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (filteredFriends[0]) onSendToFriend(reel, filteredFriends[0].id);
              onClose();
            }}
            className="flex flex-col items-center gap-1.5 cursor-pointer"
          >
            <span className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold shadow">
              DM
            </span>
            <span className="text-[10.5px] font-medium">Message</span>
          </button>
        </div>

        {/* Utility Actions Row */}
        <div className="grid grid-cols-5 gap-2">
          <button
            type="button"
            onClick={() => {
              onReport?.(reel);
              onClose();
            }}
            className="flex flex-col items-center gap-1.5 cursor-pointer"
          >
            <span className="w-11 h-11 rounded-full bg-slate-100 dark:bg-white/[0.08] flex items-center justify-center text-xs font-bold">
              !
            </span>
            <span className="text-[10.5px] text-slate-600 dark:text-neutral-300">Report</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onNotInterested?.(reel);
              onClose();
            }}
            className="flex flex-col items-center gap-1.5 cursor-pointer"
          >
            <span className="w-11 h-11 rounded-full bg-slate-100 dark:bg-white/[0.08] flex items-center justify-center text-xs font-bold">
              ✕
            </span>
            <span className="text-[10.5px] text-slate-600 dark:text-neutral-300 text-center leading-tight">
              Not interested
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onDownload?.(reel);
              onClose();
            }}
            className="flex flex-col items-center gap-1.5 cursor-pointer"
          >
            <span className="w-11 h-11 rounded-full bg-slate-100 dark:bg-white/[0.08] flex items-center justify-center text-xs font-bold">
              ↓
            </span>
            <span className="text-[10.5px] text-slate-600 dark:text-neutral-300">Download</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onAddToStory?.(reel);
              onClose();
            }}
            className="flex flex-col items-center gap-1.5 cursor-pointer"
          >
            <span className="w-11 h-11 rounded-full bg-slate-100 dark:bg-white/[0.08] flex items-center justify-center text-xs font-bold">
              ⊕
            </span>
            <span className="text-[10.5px] text-slate-600 dark:text-neutral-300 text-center leading-tight">
              Add to Story
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onDuet?.(reel);
              onClose();
            }}
            className="flex flex-col items-center gap-1.5 cursor-pointer"
          >
            <span className="w-11 h-11 rounded-full bg-slate-100 dark:bg-white/[0.08] flex items-center justify-center text-xs font-bold">
              ◐
            </span>
            <span className="text-[10.5px] text-slate-600 dark:text-neutral-300">Duet</span>
          </button>
        </div>
      </div>
    </div>
  );
}
