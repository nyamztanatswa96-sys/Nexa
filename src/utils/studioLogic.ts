import type { ReelPostSettings } from '../types/nexa';

export const AD_AUTH_DURATION_OPTIONS = [7, 30, 60, 180, 365] as const;

export const QUICK_REACT_EMOJIS = ['🥰', '😎', '😂', '😁'] as const;

export const DEFAULT_POST_SETTINGS: ReelPostSettings = {
  visibility: 'everyone',
  allowComments: true,
  allowReuse: true,
  altText: '',
  aiGenerated: false,
  allowVisualSearch: true,
  saveToDevice: true,
  downloadWithWatermark: true,
  commercialContent: false,
  adAuthorization: false,
  adAuthDurationDays: 365,
  anchorAuthorization: false,
  onlyShowAsAds: false,
  externalLink: '',
};

export const RELATED_SEARCH_SUGGESTIONS = [
  'restart by justin99',
  'bass on max dance',
  'lekunye street challenge',
  'amapiano creator outfits',
  'monolith suede runner',
  'obsidian studio headphones',
  'sponsored ads tutorial',
  'nexa creator monetization',
] as const;

export function generateAdVideoCode(seed?: string): string {
  const raw = (seed || `${Date.now()}-${Math.random().toString(36).slice(2)}`).replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const tail = raw.slice(-8).padStart(8, '7');
  return `NX-${tail.slice(0, 4)}-${tail.slice(4, 8)}`;
}

export function formatRepostLabel(options: {
  repostedByMe?: boolean;
  repostCount?: number;
  repostedByLabel?: string;
}): string | null {
  const { repostedByMe, repostCount = 0, repostedByLabel } = options;
  if (repostedByMe && repostCount <= 1 && !repostedByLabel) {
    return 'You reposted';
  }
  if (repostedByMe && repostedByLabel) {
    return `You & ${repostedByLabel} reposted`;
  }
  if (repostedByMe) {
    return `You and ${Math.max(1, repostCount - 1)} reposted`;
  }
  if (repostedByLabel) {
    return repostedByLabel;
  }
  if (repostCount > 0) {
    return `${repostCount} reposted`;
  }
  return null;
}

export function filterRelatedSearches(query: string): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return RELATED_SEARCH_SUGGESTIONS.slice(0, 6);
  const direct = RELATED_SEARCH_SUGGESTIONS.filter((item) => item.toLowerCase().includes(q));
  if (direct.length > 0) return direct;
  return [
    `${query.trim()} videos`,
    `${query.trim()} on nexa`,
    `trending ${query.trim()}`,
    `${query.trim()} outfits`,
  ];
}

export function formatVisibilityLabel(visibility: ReelPostSettings['visibility']): string {
  if (visibility === 'friends') return 'Friends can view this post';
  if (visibility === 'only-me') return 'Only you can view this post';
  return 'Everyone can view this post';
}
