import { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  Copy,
  CreditCard,
  Crown,
  Flame,
  Gift,
  Users,
  Wallet,
} from 'lucide-react';
import type { EarnMission, SubscriptionTier, WalletTransaction } from '../types/nexa';
import { LEE_TO_USD_RATE } from '../data/seed';
import { formatCurrency, formatLee, getEarnMultiplier, swapLeeValue } from '../utils/nexaLogic';

interface EarnViewProps {
  walletBalance: number;
  leeBalance: number;
  streakDays: number;
  dailyCheckedIn: boolean;
  referralCode: string;
  invitedCount: number;
  watchSecondsEarned: number;
  missions: EarnMission[];
  transactions: WalletTransaction[];
  onCheckIn: () => void;
  onClaimMission: (missionId: string) => void;
  onSwapLeeToUsd: (leeAmount: number) => void;
  onWithdraw: (amount: number, method: string) => void;
  luckyDropClaimed?: boolean;
  onClaimLuckyDrop?: () => number;
  subscriptionTier?: SubscriptionTier;
  onOpenPro?: () => void;
}

export function EarnView({
  walletBalance,
  leeBalance,
  streakDays,
  dailyCheckedIn,
  referralCode,
  invitedCount,
  watchSecondsEarned,
  missions,
  transactions,
  onCheckIn,
  onClaimMission,
  onSwapLeeToUsd,
  onWithdraw,
  luckyDropClaimed = false,
  onClaimLuckyDrop,
  subscriptionTier = 'free',
  onOpenPro,
}: EarnViewProps) {
  const earnMultiplier = getEarnMultiplier(subscriptionTier);
  const [dropResult, setDropResult] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [swapInput, setSwapInput] = useState('2.00');
  const [swapError, setSwapError] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('15.00');
  const [withdrawMethod, setWithdrawMethod] = useState<'Card' | 'Bank' | 'Crypto'>('Card');
  const [withdrawError, setWithdrawError] = useState('');

  const watchGoalSec = 300;
  const watchPct = Math.min(100, Math.round((watchSecondsEarned / watchGoalSec) * 100));
  const swapPreviewUsd = swapLeeValue(Number(swapInput));

  const handleCopy = () => {
    navigator.clipboard?.writeText(referralCode).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleSwapSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(swapInput);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setSwapError('Enter a valid LEE amount.');
      return;
    }
    if (numeric > leeBalance) {
      setSwapError('Insufficient LEE balance.');
      return;
    }
    setSwapError('');
    onSwapLeeToUsd(Number(numeric.toFixed(2)));
    setSwapInput('1.00');
  };

  const handleWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(withdrawAmount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setWithdrawError('Enter a valid amount greater than $0.');
      return;
    }
    if (numeric > walletBalance) {
      setWithdrawError('Amount exceeds your available balance.');
      return;
    }
    setWithdrawError('');
    onWithdraw(Number(numeric.toFixed(2)), withdrawMethod);
    setWithdrawAmount('');
  };

  return (
    <div className="flex-1 min-h-dvh pb-20 lg:pb-10 bg-slate-50 dark:bg-[#0c0d10] text-slate-900 dark:text-white overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="font-display text-2xl font-bold tracking-tight">Earn & Rewards</h1>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/25">
                {earnMultiplier}× Rate
              </span>
            </div>
            <p className="text-sm text-slate-500 dark:text-neutral-400">
              Dual-currency wallet — earn LEE tokens scrolling For You, complete missions, swap to USD, or withdraw instantly.
            </p>
          </div>
          {onOpenPro && (
            <button
              type="button"
              onClick={onOpenPro}
              className="h-10 px-4 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-lg shadow-amber-900/25 cursor-pointer shrink-0"
            >
              <Crown className="w-4 h-4" />
              <span>{subscriptionTier === 'free' ? 'Unlock 2×–5× Monetization' : `${subscriptionTier.toUpperCase()} Monetization`}</span>
            </button>
          )}
        </header>

        {/* Dual Wallet Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-3xl bg-slate-900 dark:bg-[#16181d] text-white p-6 border border-white/[0.08] flex flex-col justify-between gap-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-white/60">Cash Balance</p>
                <p className="font-mono-num text-3xl font-bold mt-1 tracking-tight">
                  {formatCurrency(walletBalance)}
                </p>
              </div>
              <div>
                <p className="text-xs text-white/60">LEE Tokens</p>
                <p className="font-mono-num text-3xl font-bold mt-1 tracking-tight text-amber-300">
                  {leeBalance.toFixed(2)}
                </p>
              </div>
            </div>

            {/* 7-Day Streak Check-in */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-white/75">
                <span className="inline-flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  {streakDays}-Day Watch Streak
                </span>
                <span className="font-mono-num">{watchPct}% daily goal</span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                  const done = day <= streakDays;
                  return (
                    <div
                      key={day}
                      className={`h-9 rounded-lg flex flex-col items-center justify-center text-[10px] font-semibold ${
                        done ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40' : 'bg-white/[0.06] text-white/45'
                      }`}
                    >
                      <span>D{day}</span>
                    </div>
                  );
                })}
              </div>
              <button
                type="button"
                disabled={dailyCheckedIn}
                onClick={onCheckIn}
                className="w-full h-11 rounded-full bg-white text-[#0c0d10] disabled:bg-emerald-500 disabled:text-white font-display text-sm font-semibold transition-colors cursor-pointer"
              >
                {dailyCheckedIn ? 'Checked in · +2.50 LEE claimed' : 'Daily Check-In (+2.50 LEE)'}
              </button>
            </div>
          </div>

          {/* Swap LEE -> USD & Instant Withdrawal */}
          <div className="rounded-3xl bg-white dark:bg-[#16181d] border border-black/[0.08] dark:border-white/[0.08] p-6 space-y-5">
            <form onSubmit={handleSwapSubmit} className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label htmlFor="swap-lee" className="text-xs font-semibold flex items-center gap-1.5">
                  <ArrowLeftRight className="w-3.5 h-3.5" /> Swap LEE to USD
                </label>
                <span className="text-[11px] font-mono-num text-slate-500 dark:text-neutral-400">
                  1 LEE = ${LEE_TO_USD_RATE.toFixed(2)}
                </span>
              </div>
              <div className="flex gap-2">
                <input
                  id="swap-lee"
                  type="number"
                  step="0.1"
                  min="0"
                  value={swapInput}
                  onChange={(e) => setSwapInput(e.target.value)}
                  className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-slate-100 dark:bg-[#0c0d10] border border-black/[0.08] dark:border-white/[0.1] text-sm font-mono-num focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-10 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0c0d10] text-xs font-bold cursor-pointer shrink-0"
                >
                  Swap → {formatCurrency(swapPreviewUsd)}
                </button>
              </div>
              {swapError && <p className="text-xs text-rose-500">{swapError}</p>}
            </form>

            <form onSubmit={handleWithdrawSubmit} className="space-y-2.5 pt-4 border-t border-black/[0.07] dark:border-white/[0.07]">
              <div className="flex items-center justify-between">
                <label htmlFor="withdraw-input" className="text-xs font-semibold flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5" /> Instant Withdrawal
                </label>
                <div className="flex gap-1">
                  {(['Card', 'Bank', 'Crypto'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setWithdrawMethod(m)}
                      className={`px-2.5 h-7 rounded-md text-[11px] font-semibold cursor-pointer ${
                        withdrawMethod === m
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-[#0c0d10]'
                          : 'bg-black/[0.05] dark:bg-white/[0.07] text-slate-600 dark:text-neutral-300'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <div className="relative flex-1 min-w-0">
                  <CreditCard className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="withdraw-input"
                    type="number"
                    step="0.01"
                    min="0"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    placeholder="Amount in USD"
                    className="w-full min-w-0 h-10 pl-9 pr-3 rounded-xl bg-slate-100 dark:bg-[#0c0d10] border border-black/[0.08] dark:border-white/[0.1] text-sm font-mono-num focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer shrink-0"
                >
                  Withdraw
                </button>
              </div>
              {withdrawError && <p className="text-xs text-rose-500">{withdrawError}</p>}
            </form>

            {/* Bonus Invite */}
            <div className="pt-4 border-t border-black/[0.07] dark:border-white/[0.07] flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-500/12 text-rose-500 flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold">Bonus Invite ({invitedCount} joined)</p>
                <p className="font-mono-num text-[11px] text-slate-500 truncate">{referralCode}</p>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-[#0c0d10] text-xs font-semibold cursor-pointer shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Daily Lucky Reward Drop Upgrade */}
        {onClaimLuckyDrop && (
          <section className="rounded-3xl bg-gradient-to-r from-violet-700 via-purple-700 to-fuchsia-600 text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_14px_34px_-12px_rgba(124,58,237,0.55)]">
            <div className="space-y-1">
              <p className="font-display text-base font-bold">Daily Lucky Reward Drop</p>
              <p className="text-xs text-white/80">
                {dropResult
                  ? `You unlocked +${dropResult.toFixed(2)} LEE bonus tokens!`
                  : luckyDropClaimed
                    ? 'Come back tomorrow for your next mystery LEE chest.'
                    : 'Open your daily mystery box for 1.00 to 5.00 instant LEE tokens.'}
              </p>
            </div>
            <button
              type="button"
              disabled={luckyDropClaimed}
              onClick={() => {
                const won = onClaimLuckyDrop();
                if (won > 0) setDropResult(won);
              }}
              className="h-11 px-5 rounded-full bg-white text-violet-900 disabled:bg-white/25 disabled:text-white/80 font-display text-sm font-bold cursor-pointer shrink-0 transition-transform active:scale-95"
            >
              {luckyDropClaimed ? (dropResult ? `+${dropResult.toFixed(2)} LEE Claimed` : 'Claimed Today') : 'Open Reward Drop'}
            </button>
          </section>
        )}

        {/* Daily Missions */}
        <section className="rounded-3xl bg-white dark:bg-[#16181d] border border-black/[0.08] dark:border-white/[0.08] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gift className="w-5 h-5 text-rose-500" />
              <h2 className="font-display text-base font-bold">Daily Missions</h2>
            </div>
            <span className="text-xs text-slate-500 dark:text-neutral-400">
              {missions.filter((m) => m.claimed).length} / {missions.length} claimed
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {missions.map((mission) => {
              const complete = mission.progress >= mission.target;
              const pct = Math.min(100, Math.round((mission.progress / mission.target) * 100));
              return (
                <div
                  key={mission.id}
                  className="p-4 rounded-2xl border border-black/[0.07] dark:border-white/[0.07] flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold">{mission.title}</p>
                      <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                        {mission.description}
                      </p>
                    </div>
                    <span className="text-xs font-mono-num font-bold text-amber-500 shrink-0">
                      +{mission.rewardLee} LEE
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2 rounded-full bg-black/[0.08] dark:bg-white/[0.1] overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 transition-[width] duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <button
                      type="button"
                      disabled={!complete || mission.claimed}
                      onClick={() => onClaimMission(mission.id)}
                      className={`h-8 px-3 rounded-full text-xs font-semibold shrink-0 cursor-pointer transition-colors ${
                        mission.claimed
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 cursor-default'
                          : complete
                            ? 'bg-rose-600 hover:bg-rose-500 text-white'
                            : 'bg-black/[0.06] dark:bg-white/[0.08] text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      {mission.claimed ? 'Claimed' : complete ? 'Claim' : `${mission.progress}/${mission.target}`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Transaction Ledger */}
        <section className="rounded-3xl bg-white dark:bg-[#16181d] border border-black/[0.08] dark:border-white/[0.08] overflow-hidden">
          <div className="px-5 py-4 border-b border-black/[0.07] dark:border-white/[0.07]">
            <h2 className="font-display text-base font-bold">Recent Activity</h2>
          </div>
          <div className="divide-y divide-black/[0.06] dark:divide-white/[0.06]">
            {transactions.map((tx) => {
              const positive = tx.amount >= 0;
              return (
                <div key={tx.id} className="flex items-center gap-3.5 px-5 py-3.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      positive
                        ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                        : 'bg-rose-500/12 text-rose-500'
                    }`}
                  >
                    {positive ? (
                      <ArrowDownLeft className="w-4 h-4" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{tx.label}</p>
                    <p className="text-xs text-slate-500 dark:text-neutral-400 truncate">
                      {tx.detail} · {tx.date}
                    </p>
                  </div>
                  <span
                    className={`font-mono-num text-sm font-semibold shrink-0 ${
                      positive
                        ? tx.currency === 'LEE'
                          ? 'text-amber-500'
                          : 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-800 dark:text-neutral-200'
                    }`}
                  >
                    {positive ? '+' : ''}
                    {tx.currency === 'LEE' ? formatLee(tx.amount) : formatCurrency(tx.amount)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
