import { useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  Check,
  Crown,
  DollarSign,
  Lock,
  Sparkles,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import type {
  BillingCycle,
  BrandDeal,
  MonetizationSettings,
  SubscriptionTier,
} from '../types/nexa';
import {
  estimateMonthlyRevenue,
  formatCurrency,
  getEarnMultiplier,
  getPlanMonthlyPrice,
} from '../utils/nexaLogic';

interface MonetizationProViewProps {
  currentTier: SubscriptionTier;
  billingCycle: BillingCycle;
  monetization: MonetizationSettings;
  brandDeals: BrandDeal[];
  claimedDealIds: string[];
  followers: number;
  isGuest?: boolean;
  onRequireAuth?: (actionLabel: string) => void;
  onSelectBillingCycle: (cycle: BillingCycle) => void;
  onUpgradeTier: (tier: SubscriptionTier, cycle: BillingCycle) => void;
  onUpdateMonetization: (partial: Partial<MonetizationSettings>) => void;
  onApplyDeal: (deal: BrandDeal) => void;
  onBack: () => void;
}

const PLAN_DETAILS: Array<{
  id: SubscriptionTier;
  name: string;
  tagline: string;
  highlight?: boolean;
  features: string[];
}> = [
  {
    id: 'free',
    name: 'Free Starter',
    tagline: 'Watch, create & join the community',
    features: [
      '1× Watch-to-Earn LEE rate',
      'Standard Nexa Camera & Studio',
      'Nexa AI (Fast & Creative modes)',
      'Starter brand deals access',
    ],
  },
  {
    id: 'creator',
    name: 'Nexa Creator',
    tagline: 'Grow faster & multiply earnings',
    highlight: true,
    features: [
      '2× Watch-to-Earn & Mission rewards',
      'Verified Creator badge on profile',
      '85% share on Fan Memberships',
      'Ad Revenue Share ($2.60 est. CPM)',
      'Nexa AI Pro deep reasoning mode',
      'Mid-tier Brand Deal sponsorships',
    ],
  },
  {
    id: 'elite',
    name: 'Nexa Elite Studio',
    tagline: 'Full flagship monetization suite',
    features: [
      '5× Watch-to-Earn & Bonus multipliers',
      'Elite gold halo + priority search',
      '92% Fan Membership & 95% Live Gift share',
      'Top Ad Revenue Share ($4.80 est. CPM)',
      'Exclusive $1,200+ flagship brand deals',
      'Priority Nexa AI & PPV Exclusive Drops',
    ],
  },
];

const TIER_RANK: Record<SubscriptionTier, number> = {
  free: 0,
  creator: 1,
  elite: 2,
};

export function MonetizationProView({
  currentTier,
  billingCycle,
  monetization,
  brandDeals,
  claimedDealIds,
  followers,
  isGuest = false,
  onRequireAuth,
  onSelectBillingCycle,
  onUpgradeTier,
  onUpdateMonetization,
  onApplyDeal,
  onBack,
}: MonetizationProViewProps) {
  const [monthlyViewsInput, setMonthlyViewsInput] = useState(50000);
  const [confirmTier, setConfirmTier] = useState<SubscriptionTier | null>(null);

  const estimate = estimateMonthlyRevenue({
    monthlyViews: monthlyViewsInput,
    followers: Math.max(followers, 500),
    tier: currentTier,
    adShareEnabled: monetization.adShareEnabled,
    memberPrice: monetization.membershipPrice,
  });

  const handleToggle = (key: keyof Pick<MonetizationSettings, 'adShareEnabled' | 'fanMembershipsEnabled' | 'ppvDropsEnabled' | 'liveGiftBoostEnabled'>) => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('configure creator monetization');
      return;
    }
    if ((key === 'ppvDropsEnabled' || key === 'liveGiftBoostEnabled') && currentTier === 'free') {
      setConfirmTier('creator');
      return;
    }
    onUpdateMonetization({ [key]: !monetization[key] });
  };

  return (
    <div className="flex-1 min-h-dvh pb-24 lg:pb-12 bg-slate-50 dark:bg-[#0b0d12] text-slate-900 dark:text-white overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="w-10 h-10 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-2xl font-bold tracking-tight">Monetize & Nexa Pro</h1>
                <span className="text-[10.5px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30">
                  {currentTier} · {getEarnMultiplier(currentTier)}×
                </span>
              </div>
              <p className="text-sm text-slate-500 dark:text-neutral-400">
                Turn your reels, live streams, and audience into recurring monthly income.
              </p>
            </div>
          </div>

          {/* Monthly / Yearly Toggle */}
          <div className="flex items-center gap-1 p-1 rounded-full bg-white dark:bg-[#151822] border border-black/[0.08] dark:border-white/[0.08]">
            {(['monthly', 'yearly'] as const).map((cycle) => (
              <button
                key={cycle}
                type="button"
                onClick={() => onSelectBillingCycle(cycle)}
                className={`h-8 px-3.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                  billingCycle === cycle
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {cycle === 'monthly' ? 'Monthly' : 'Yearly · Save 20%'}
              </button>
            ))}
          </div>
        </header>

        {/* Projected Earnings Estimator Card */}
        <section className="rounded-3xl bg-gradient-to-br from-[#191330] via-[#121625] to-[#0e1018] text-white p-6 border border-violet-500/25 shadow-2xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-wider text-violet-300 font-semibold flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5" /> Estimated Monthly Creator Payout
              </p>
              <p className="font-mono-num text-3xl sm:text-4xl font-bold text-white">
                {formatCurrency(estimate.total)}
                <span className="text-sm font-normal text-white/60"> / month</span>
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 text-right">
              <div>
                <p className="text-[11px] text-white/55">Ad Share</p>
                <p className="font-mono-num text-sm font-bold text-emerald-300">{formatCurrency(estimate.adRevenue)}</p>
              </div>
              <div>
                <p className="text-[11px] text-white/55">Members</p>
                <p className="font-mono-num text-sm font-bold text-violet-300">{formatCurrency(estimate.membershipRevenue)}</p>
              </div>
              <div>
                <p className="text-[11px] text-white/55">Tips</p>
                <p className="font-mono-num text-sm font-bold text-amber-300">{formatCurrency(estimate.tipsEstimate)}</p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-white/75">
              <label htmlFor="views-slider">Projected Monthly Views</label>
              <span className="font-mono-num font-bold text-white">{monthlyViewsInput.toLocaleString()} views</span>
            </div>
            <input
              id="views-slider"
              type="range"
              min={5000}
              max={500000}
              step={5000}
              value={monthlyViewsInput}
              onChange={(e) => setMonthlyViewsInput(Number(e.target.value))}
              className="w-full accent-violet-500 cursor-pointer"
            />
          </div>
        </section>

        {/* Subscription Plans */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PLAN_DETAILS.map((plan) => {
            const price = getPlanMonthlyPrice(plan.id, billingCycle);
            const active = currentTier === plan.id;
            return (
              <div
                key={plan.id}
                className={`rounded-3xl p-6 flex flex-col justify-between gap-5 border transition-all ${
                  plan.highlight
                    ? 'bg-gradient-to-b from-violet-600/12 to-white dark:from-violet-600/20 dark:to-[#141720] border-violet-500/50 shadow-[0_14px_34px_-12px_rgba(124,58,237,0.35)]'
                    : 'bg-white dark:bg-[#141720] border-black/[0.08] dark:border-white/[0.08]'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold">{plan.name}</h2>
                    {plan.id === 'elite' && <Crown className="w-5 h-5 text-amber-500" />}
                    {plan.id === 'creator' && <BadgeCheck className="w-5 h-5 text-violet-500" />}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-neutral-400">{plan.tagline}</p>

                  <div className="flex items-baseline gap-1">
                    <span className="font-mono-num text-3xl font-bold">
                      {price === 0 ? '$0' : `$${price.toFixed(2)}`}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-neutral-400">/ month</span>
                  </div>

                  <ul className="space-y-2.5 text-xs text-slate-700 dark:text-neutral-200">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={active}
                  onClick={() => {
                    if (isGuest && onRequireAuth) {
                      onRequireAuth(`upgrade to ${plan.name}`);
                      return;
                    }
                    setConfirmTier(plan.id);
                  }}
                  className={`w-full h-11 rounded-full text-sm font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 cursor-default'
                      : plan.highlight
                        ? 'bg-violet-600 hover:bg-violet-500 text-white'
                        : plan.id === 'elite'
                          ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white'
                          : 'bg-slate-900 dark:bg-white text-white dark:text-[#0c0d10]'
                  }`}
                >
                  {active ? 'Current Plan' : price === 0 ? 'Switch to Free' : `Upgrade to ${plan.name}`}
                </button>
              </div>
            );
          })}
        </section>

        {/* Monetization Controls */}
        <section className="rounded-3xl bg-white dark:bg-[#141720] border border-black/[0.08] dark:border-white/[0.08] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-500" />
            <h2 className="font-display text-lg font-bold">Creator Monetization Tools</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[
              {
                key: 'adShareEnabled' as const,
                title: 'Ad Revenue Share',
                desc: 'Earn per 1,000 Watch views automatically.',
                icon: TrendingUp,
                proOnly: false,
              },
              {
                key: 'fanMembershipsEnabled' as const,
                title: 'Fan Memberships',
                desc: 'Charge loyal followers monthly for exclusive posts.',
                icon: Users,
                proOnly: false,
              },
              {
                key: 'liveGiftBoostEnabled' as const,
                title: 'Live Gift Commission Booster',
                desc: 'Keep up to 95% of LEE gifts during live streams.',
                icon: Sparkles,
                proOnly: true,
              },
              {
                key: 'ppvDropsEnabled' as const,
                title: 'Pay-Per-View Exclusive Drops',
                desc: 'Lock premium tutorials or early drops behind paid unlock.',
                icon: Zap,
                proOnly: true,
              },
            ].map((item) => {
              const Icon = item.icon;
              const enabled = Boolean(monetization[item.key]);
              const locked = item.proOnly && currentTier === 'free';
              return (
                <div
                  key={item.key}
                  className="flex items-center gap-3.5 p-4 rounded-2xl border border-black/[0.07] dark:border-white/[0.07]"
                >
                  <div className="w-10 h-10 rounded-xl bg-violet-600/12 text-violet-600 dark:text-violet-300 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold flex items-center gap-1.5">
                      <span className="truncate">{item.title}</span>
                      {locked && <Lock className="w-3 h-3 text-amber-500 shrink-0" />}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-neutral-400">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={item.title}
                    onClick={() => handleToggle(item.key)}
                    className={`relative w-12 h-7 rounded-full transition-colors cursor-pointer shrink-0 ${
                      enabled ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-neutral-700'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow-sm transition-transform ${
                        enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>

          {monetization.fanMembershipsEnabled && (
            <div className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] dark:border-white/[0.06]">
              <span className="text-xs font-semibold text-slate-600 dark:text-neutral-300">
                Fan Membership Tier Price
              </span>
              <div className="flex gap-2">
                {([4.99, 9.99, 19.99] as const).map((price) => (
                  <button
                    key={price}
                    type="button"
                    onClick={() => onUpdateMonetization({ membershipPrice: price })}
                    className={`h-9 px-3.5 rounded-full text-xs font-mono-num font-bold cursor-pointer ${
                      monetization.membershipPrice === price
                        ? 'bg-violet-600 text-white'
                        : 'bg-slate-100 dark:bg-white/[0.07]'
                    }`}
                  >
                    ${price.toFixed(2)}/mo
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Brand Sponsorship Deals Board */}
        <section className="rounded-3xl bg-white dark:bg-[#141720] border border-black/[0.08] dark:border-white/[0.08] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-amber-500" />
            <h2 className="font-display text-lg font-bold">Brand Sponsorship Deals</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {brandDeals.map((deal) => {
              const applied = claimedDealIds.includes(deal.id);
              const locked = TIER_RANK[currentTier] < TIER_RANK[deal.minTier];
              return (
                <div
                  key={deal.id}
                  className="p-4 rounded-2xl border border-black/[0.07] dark:border-white/[0.07] flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-violet-600 dark:text-violet-300">{deal.brand}</p>
                      <h3 className="font-display text-sm font-bold">{deal.campaign}</h3>
                      <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">{deal.requirement}</p>
                    </div>
                    <span className="font-mono-num text-sm font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                      ${deal.payoutUsd}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">
                      Min: {deal.minTier}
                    </span>
                    <button
                      type="button"
                      disabled={applied}
                      onClick={() => {
                        if (isGuest && onRequireAuth) {
                          onRequireAuth('apply to Brand Sponsorship Deals');
                          return;
                        }
                        if (locked) {
                          setConfirmTier(deal.minTier);
                          return;
                        }
                        onApplyDeal(deal);
                      }}
                      className={`h-8 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                        applied
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 cursor-default'
                          : locked
                            ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300 hover:bg-amber-500/25'
                            : 'bg-slate-900 dark:bg-white text-white dark:text-[#0c0d10]'
                      }`}
                    >
                      {applied ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Applied
                        </>
                      ) : locked ? (
                        <>
                          <Lock className="w-3 h-3" /> Unlock {deal.minTier}
                        </>
                      ) : (
                        'Apply Now'
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Plan Confirmation Modal */}
      {confirmTier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#141720] border border-white/10 p-6 space-y-4">
            <h3 className="font-display text-lg font-bold">
              Confirm {PLAN_DETAILS.find((p) => p.id === confirmTier)?.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-neutral-400 leading-relaxed">
              {getPlanMonthlyPrice(confirmTier, billingCycle) === 0
                ? 'Switch back to Free Starter? Your creator data stays safe.'
                : `Activate instantly for $${getPlanMonthlyPrice(confirmTier, billingCycle).toFixed(2)}/mo (${billingCycle}). Unlocks ${getEarnMultiplier(confirmTier)}× Earn rate, verified badge, and Pro monetization tools immediately.`}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmTier(null)}
                className="flex-1 h-10 rounded-full bg-slate-100 dark:bg-white/[0.08] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpgradeTier(confirmTier, billingCycle);
                  setConfirmTier(null);
                }}
                className="flex-1 h-10 rounded-full bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold cursor-pointer"
              >
                Confirm Plan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
