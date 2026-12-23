import assert from 'node:assert/strict';
import test from 'node:test';
import { CREATOR_DIRECTORY, INITIAL_STATE } from '../data/seed.ts';
import {
  addOrIncrementCartItem,
  advanceMissionProgress,
  calculateCartSummary,
  computeAverageRating,
  computeProfileStats,
  createFreshAccountState,
  estimateMonthlyRevenue,
  filterAndSortMarketProducts,
  filterGlobalSearch,
  formatCompactCount,
  getAccountStorageKey,
  getEarnMultiplier,
  getPlanMonthlyPrice,
  normalizeHandleInput,
  swapLeeValue,
  toggleCategorySelection,
  toggleReelLike,
  validateAuthForm,
  validateHandle,
} from './nexaLogic.ts';

test('formatCompactCount formats reference views accurately', () => {
  assert.equal(formatCompactCount(39670), '39.67k');
  assert.equal(formatCompactCount(641), '641');
  assert.equal(formatCompactCount(1500000), '1.5M');
});

test('validateAuthForm checks signup name, email, and password length', () => {
  const bad = validateAuthForm('signup', { name: 'A', email: 'bad', password: '123' });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.email);
  assert.ok(bad.errors.password);

  const good = validateAuthForm('signin', { email: 'alex@nexa.app', password: 'password123' });
  assert.equal(good.valid, true);
});

test('validateHandle enforces @ handle pattern matching Firestore rules', () => {
  assert.equal(validateHandle('@nexauser'), true);
  assert.equal(validateHandle('@zetterson10'), true);
  assert.equal(validateHandle('nexauser'), false);
  assert.equal(validateHandle('@a'), false);
});

test('computeAverageRating returns rounded 1-decimal rating', () => {
  assert.equal(computeAverageRating([5, 5, 4]), 4.7);
  assert.equal(computeAverageRating([]), 0);
});

test('calculateCartSummary applies promo codes NEXA10 and LEE5', () => {
  const cart = addOrIncrementCartItem([], {
    productId: 'prod-cotton-shirt',
    quantity: 1,
    size: 'M',
    color: 'Pure White',
  });
  const base = calculateCartSummary(cart, INITIAL_STATE.products);
  assert.equal(base.subtotal, 178);
  assert.equal(base.shipping, 0);

  const nexa10 = calculateCartSummary(cart, INITIAL_STATE.products, 'NEXA10');
  assert.equal(nexa10.discountAmount, 17.8);
  assert.equal(nexa10.appliedPromoLabel, '10% off order');

  const lee5 = calculateCartSummary(cart, INITIAL_STATE.products, 'LEE5');
  assert.equal(lee5.discountAmount, 5);
});

test('filterAndSortMarketProducts filters Electronics and sorts by price', () => {
  const electronics = filterAndSortMarketProducts(
    INITIAL_STATE.products,
    'Electronics',
    '',
    'price-asc'
  );
  assert.ok(electronics.length >= 4);
  assert.equal(electronics[0].title, 'Nexa Smart Watch');
  assert.equal(electronics[electronics.length - 1].title, 'iPhone 17 Pro');
});

test('swapLeeValue converts LEE to USD accurately', () => {
  assert.equal(swapLeeValue(4, 1.25), 5);
  assert.equal(swapLeeValue(-2, 1.25), 0);
});

test('advanceMissionProgress increments matching mission up to target', () => {
  const updated = advanceMissionProgress(INITIAL_STATE.missions, 'scroll', 5);
  const scrollMission = updated.find((m) => m.kind === 'scroll');
  assert.equal(scrollMission?.progress, scrollMission?.target);
});

test('toggleReelLike and toggleCategorySelection update cleanly', () => {
  const liked = toggleReelLike(INITIAL_STATE.reels[0]);
  assert.equal(liked.likedByMe, true);
  assert.equal(liked.likes, INITIAL_STATE.reels[0].likes + 1);

  const nextCats = toggleCategorySelection(['Minimal'], 'Sports');
  assert.deepEqual(nextCats, ['Minimal', 'Sports']);
});

test('normalizeHandleInput cleans spaces, uppercase, and invalid symbols', () => {
  assert.equal(normalizeHandleInput('Alex Rivera!!'), '@alex.rivera');
  assert.equal(normalizeHandleInput('@@Nexa_User 99'), '@nexa_user.99');
  assert.equal(normalizeHandleInput('   '), '@');
});

test('computeProfileStats calculates totals and engagement rate accurately', () => {
  const sample = INITIAL_STATE.reels.filter((r) => r.userCreated);
  const stats = computeProfileStats(sample);
  assert.equal(stats.postCount, 3);
  assert.ok(stats.totalViews > 1_000_000);
  assert.ok(stats.totalLikes > 50_000);
  assert.ok(stats.engagementRate > 0);
});

test('filterGlobalSearch matches creators, reels, and products', () => {
  const res = filterGlobalSearch(
    'iphone',
    INITIAL_STATE.reels,
    INITIAL_STATE.products,
    Object.values(CREATOR_DIRECTORY)
  );
  assert.ok(res.products.some((p) => p.id === 'prod-iphone-17'));
});

test('getAccountStorageKey isolates different user accounts cleanly', () => {
  const keyA = getAccountStorageKey('alice@nexa.app');
  const keyB = getAccountStorageKey('bob@nexa.app');
  assert.notEqual(keyA, keyB);
  assert.ok(keyA.startsWith('nexa_account_'));
});

test('createFreshAccountState creates an isolated account without leaking demo posts or wallet', () => {
  const fresh = createFreshAccountState(
    {
      id: 'new_user_1',
      name: 'Tariro Moyo',
      email: 'tariro@example.com',
      handle: '@tariro.m',
      avatarUrl: '/avatar.jpg',
    },
    INITIAL_STATE
  );
  assert.equal(fresh.user.handle, '@tariro.m');
  assert.equal(fresh.walletBalance, 0);
  assert.equal(fresh.orders.length, 0);
  assert.equal(fresh.reels.filter((r) => r.userCreated).length, 0);
  assert.equal(fresh.leeBalance, 5);
});

test('getEarnMultiplier and getPlanMonthlyPrice return accurate tier values', () => {
  assert.equal(getEarnMultiplier('free'), 1);
  assert.equal(getEarnMultiplier('creator'), 2);
  assert.equal(getEarnMultiplier('elite'), 5);
  assert.equal(getPlanMonthlyPrice('creator', 'monthly'), 9.99);
  assert.equal(getPlanMonthlyPrice('creator', 'yearly'), 7.99);
  assert.equal(getPlanMonthlyPrice('elite', 'yearly'), 23.99);
});

import {
  COMMUNITY_GUIDELINES,
  GALLERY_PHOTOS,
  VIRAL_TRACKS,
} from '../data/contentHub.ts';
import {
  calculateAdCampaignEstimate,
  filterGalleryPhotos,
  filterGuidelines,
  filterViralTracks,
} from './hubLogic.ts';

test('estimateMonthlyRevenue scales up with tier and respects adShare toggle', () => {
  const freeEst = estimateMonthlyRevenue({
    monthlyViews: 100000,
    followers: 2000,
    tier: 'free',
    adShareEnabled: true,
    memberPrice: 9.99,
  });
  const eliteEst = estimateMonthlyRevenue({
    monthlyViews: 100000,
    followers: 2000,
    tier: 'elite',
    adShareEnabled: true,
    memberPrice: 9.99,
  });
  const noAdEst = estimateMonthlyRevenue({
    monthlyViews: 100000,
    followers: 2000,
    tier: 'elite',
    adShareEnabled: false,
    memberPrice: 9.99,
  });
  assert.ok(eliteEst.total > freeEst.total);
  assert.equal(noAdEst.adRevenue, 0);
});

test('filterViralTracks matches Restart by Justin99, Bass on Max, Lekunye, and Dry Wave', () => {
  assert.ok(filterViralTracks(VIRAL_TRACKS, 'All', 'justin99').some((t) => t.title === 'Restart'));
  assert.ok(filterViralTracks(VIRAL_TRACKS, 'Amapiano', 'bass on max').length === 1);
  assert.ok(filterViralTracks(VIRAL_TRACKS, 'Lekompo', 'lekunye').length === 1);
  assert.ok(filterViralTracks(VIRAL_TRACKS, 'Amapiano', 'dry wave').length === 1);
  assert.equal(filterViralTracks(VIRAL_TRACKS, '3-Step', 'nonexistent').length, 0);
});

test('calculateAdCampaignEstimate returns valid reach, clicks, CPC, and daily budget', () => {
  const est = calculateAdCampaignEstimate({
    budgetUsd: 140,
    durationDays: 7,
    objective: 'Sound Viral',
  });
  assert.equal(est.dailyBudget, 20);
  assert.ok(est.estimatedImpressions > est.estimatedReach);
  assert.ok(est.estimatedClicks > 0);
  assert.ok(est.costPerClick > 0);
});

test('filterGalleryPhotos and filterGuidelines filter accurately', () => {
  const musicPics = filterGalleryPhotos(GALLERY_PHOTOS, 'Music');
  assert.ok(musicPics.length >= 1);
  assert.ok(musicPics.every((p) => p.category === 'Music'));

  const musicRules = filterGuidelines(COMMUNITY_GUIDELINES, 'justin99');
  assert.equal(musicRules.length, 1);
  assert.equal(musicRules[0].id, 'g-music');
});

