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
import {
  filterRelatedSearches,
  formatRepostLabel,
  formatVisibilityLabel,
  generateAdVideoCode,
} from './studioLogic.ts';
import {
  buildDeezerEmbedUrl,
  buildStreamingLinks,
  buildYouTubeEmbedUrl,
  formatTrackDuration,
  isValidDeezerId,
  isValidYouTubeId,
} from './streamingLogic.ts';
import { SEED_SERVICES } from '../data/services.ts';
import {
  buildExternalSearchEngines,
  buildTrackTimelineCues,
  filterRealisticServices,
  getMusicProfileForTrack,
  getSimilarTracks,
  isContentSafeQuery,
} from './musicProfileLogic.ts';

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
  assert.equal(electronics[electronics.length - 1].title, 'ProBook 14" M4 Studio Laptop');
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

test('filterViralTracks matches Headlights, Restart, Bass on Max, Lekunye, and Dry Wave with real previews', () => {
  assert.ok(filterViralTracks(VIRAL_TRACKS, 'EDM', 'headlights').some((t) => t.artist.includes('Alan Walker')));
  assert.ok(filterViralTracks(VIRAL_TRACKS, 'EDM', 'faded').some((t) => t.title === 'Faded'));
  assert.ok(filterViralTracks(VIRAL_TRACKS, 'Pop', 'water').some((t) => t.artist === 'Tyla'));
  assert.ok(filterViralTracks(VIRAL_TRACKS, 'All', 'justin99').some((t) => t.title === 'Restart'));
  assert.ok(filterViralTracks(VIRAL_TRACKS, 'Amapiano', 'bass on max').length === 1);
  assert.ok(filterViralTracks(VIRAL_TRACKS, 'Lekompo', 'lekunye').length === 1);
  assert.ok(filterViralTracks(VIRAL_TRACKS, 'Amapiano', 'dry wave').length === 1);
  assert.equal(filterViralTracks(VIRAL_TRACKS, '3-Step', 'nonexistent').length, 0);
  assert.ok(VIRAL_TRACKS.every((t) => typeof t.previewUrl === 'string' && t.previewUrl.startsWith('https://')));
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

test('generateAdVideoCode returns NX-XXXX-XXXX formatted code', () => {
  const code = generateAdVideoCode('reel-demo-1234abcd');
  assert.match(code, /^NX-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
  assert.equal(code, 'NX-1234-ABCD');
});

test('formatRepostLabel formats solo, combined, and count states accurately', () => {
  assert.equal(formatRepostLabel({ repostedByMe: true, repostCount: 1 }), 'You reposted');
  assert.equal(
    formatRepostLabel({ repostedByMe: true, repostCount: 3, repostedByLabel: 'Justin99' }),
    'You & Justin99 reposted'
  );
  assert.equal(formatRepostLabel({ repostCount: 4 }), '4 reposted');
  assert.equal(formatRepostLabel({ repostCount: 0 }), null);
});

test('filterRelatedSearches returns matching curated items or dynamic suggestions', () => {
  const curated = filterRelatedSearches('');
  assert.equal(curated.length, 6);
  const matched = filterRelatedSearches('justin99');
  assert.ok(matched.some((s) => s.includes('justin99')));
  const fallback = filterRelatedSearches('vintage camera');
  assert.ok(fallback.some((s) => s.includes('vintage camera')));
});

test('formatVisibilityLabel maps privacy options to clear labels', () => {
  assert.equal(formatVisibilityLabel('everyone'), 'Everyone can view this post');
  assert.equal(formatVisibilityLabel('friends'), 'Friends can view this post');
  assert.equal(formatVisibilityLabel('only-me'), 'Only you can view this post');
});

test('all curated tracks carry real full-length durations, verified YouTube IDs, and Deezer IDs', () => {
  assert.equal(VIRAL_TRACKS.length, 15);
  for (const t of VIRAL_TRACKS) {
    assert.ok(t.durationSec > 120, `${t.title} should have full-length duration`);
    assert.ok(isValidYouTubeId(t.youtubeVideoId), `${t.title} needs valid YouTube ID`);
    assert.ok(isValidDeezerId(t.deezerId), `${t.title} needs valid Deezer ID`);
  }
});

test('streamingLogic builds safe embed URLs and all 8 streaming platform options', () => {
  assert.equal(formatTrackDuration(158), '2:38');
  assert.equal(formatTrackDuration(342), '5:42');
  assert.equal(formatTrackDuration(0), '0:00');
  assert.equal(
    buildYouTubeEmbedUrl('kyLuzKbgXAs', true),
    'https://www.youtube-nocookie.com/embed/kyLuzKbgXAs?autoplay=1&rel=0&modestbranding=1&playsinline=1'
  );
  assert.equal(buildYouTubeEmbedUrl('bad-id'), '');
  assert.equal(
    buildDeezerEmbedUrl('1633684282'),
    'https://widget.deezer.com/widget/dark/track/1633684282'
  );
  const links = buildStreamingLinks({
    title: 'Headlights (feat. KIDDO)',
    artist: 'Alok & Alan Walker',
    youtubeVideoId: 'kyLuzKbgXAs',
    deezerId: '1633684282',
  });
  assert.equal(links.length, 8);
  assert.equal(links.find((l) => l.id === 'youtube')?.url, 'https://www.youtube.com/watch?v=kyLuzKbgXAs');
  assert.equal(links.find((l) => l.id === 'deezer')?.url, 'https://www.deezer.com/track/1633684282');
  assert.ok(links.find((l) => l.id === 'spotify')?.url.includes('open.spotify.com/search/'));
});

test('getMusicProfileForTrack returns rich curated metadata and online fallback profiles', () => {
  const headlights = VIRAL_TRACKS[0];
  const curated = getMusicProfileForTrack(headlights);
  assert.equal(curated.verifiedArtist, true);
  assert.ok(curated.credits.length >= 3);
  assert.ok(curated.audioDna.energy > 0 && curated.audioDna.energy <= 100);
  assert.ok(curated.isrc.length > 5);

  const onlineFallback = getMusicProfileForTrack({
    id: 'online-99887766',
    title: 'Midnight Groove',
    artist: 'Studio Test',
    albumOrSource: 'Live Search',
    genre: 'Amapiano',
    bpm: 113,
    durationSec: 215,
    usesCount: 5400,
    trendTag: 'Full Track Available',
    region: 'Global',
    mood: 'Official Stream',
    coverUrl: 'https://example.com/cover.jpg',
    previewUrl: 'https://example.com/preview.mp3',
    objectPosition: 'center',
    searchQuery: 'Midnight Groove Studio Test',
    accentColor: '#7c3aed',
  });
  assert.equal(onlineFallback.verifiedArtist, true);
  assert.ok(onlineFallback.isrc.startsWith('NX'));
  assert.equal(onlineFallback.contentRating, 'Clean');
});

test('buildTrackTimelineCues and getSimilarTracks produce valid ordered cues and matches', () => {
  const cues = buildTrackTimelineCues(200, 'Amapiano');
  assert.equal(cues.length, 5);
  assert.equal(cues[0].startSec, 0);
  assert.equal(cues[cues.length - 1].endSec, 200);
  assert.equal(cues[2].label, 'Log Drum Drop');

  const similar = getSimilarTracks(VIRAL_TRACKS[0], VIRAL_TRACKS, 4);
  assert.equal(similar.length, 4);
  assert.ok(similar.every((t) => t.id !== VIRAL_TRACKS[0].id));
});

test('buildExternalSearchEngines respects SafeSearch toggle and covers 8 engines', () => {
  const safe = buildExternalSearchEngines('Headlights Alan Walker', true);
  assert.equal(safe.length, 8);
  assert.ok(safe.find((e) => e.id === 'google')?.url.includes('safe=active'));
  assert.ok(safe.find((e) => e.id === 'bing')?.url.includes('adlt=strict'));
  assert.ok(safe.find((e) => e.id === 'duckduckgo')?.url.includes('kp=1'));

  const relaxed = buildExternalSearchEngines('Headlights Alan Walker', false);
  assert.ok(!relaxed.find((e) => e.id === 'google')?.url.includes('safe=active'));
  assert.ok(relaxed.find((e) => e.id === 'duckduckgo')?.url.includes('kp=-2'));

  assert.equal(isContentSafeQuery('Headlights Alan Walker'), true);
  assert.equal(isContentSafeQuery('free crack keygen download'), false);
});

test('filterRealisticServices and new flagship products carry complete realistic metadata', () => {
  assert.equal(SEED_SERVICES.length, 6);
  const musicServices = filterRealisticServices(SEED_SERVICES, 'Music');
  assert.equal(musicServices.length, 2);
  assert.ok(filterRealisticServices(SEED_SERVICES, 'All', 'delivery').some((s) => s.id === 'srv-same-day-delivery'));

  const newIds = ['prod-macbook-m4', 'prod-dj-controller', 'prod-studio-mic', 'prod-cinema-rig'];
  for (const id of newIds) {
    const product = INITIAL_STATE.products.find((p) => p.id === id);
    assert.ok(product, `Expected product ${id}`);
    assert.equal(product.authenticityVerified, true);
    assert.ok(product.warranty && product.warranty.length > 5);
    assert.ok(product.specs && product.specs.length >= 2);
  }
});

