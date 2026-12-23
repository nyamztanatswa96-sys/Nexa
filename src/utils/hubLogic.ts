import type {
  CampaignObjective,
  GalleryCategory,
  GalleryPhoto,
  GuidelineSection,
  MusicGenre,
  ViralTrack,
} from '../types/nexa';

export function filterViralTracks(
  tracks: ViralTrack[],
  genre: MusicGenre,
  query: string
): ViralTrack[] {
  const q = query.trim().toLowerCase();
  return tracks.filter((t) => {
    const matchesGenre = genre === 'All' || t.genre === genre;
    if (!matchesGenre) return false;
    if (!q) return true;
    return (
      t.title.toLowerCase().includes(q) ||
      t.artist.toLowerCase().includes(q) ||
      t.genre.toLowerCase().includes(q) ||
      t.mood.toLowerCase().includes(q) ||
      t.trendTag.toLowerCase().includes(q)
    );
  });
}

export function calculateAdCampaignEstimate(input: {
  budgetUsd: number;
  durationDays: number;
  objective: CampaignObjective;
}): {
  estimatedReach: number;
  estimatedImpressions: number;
  estimatedClicks: number;
  costPerClick: number;
  dailyBudget: number;
} {
  const budget = Math.max(10, Number.isFinite(input.budgetUsd) ? input.budgetUsd : 10);
  const days = Math.max(1, Math.min(90, Math.round(input.durationDays || 1)));

  const cpmMap: Record<CampaignObjective, number> = {
    Reach: 1.6,
    'Sound Viral': 1.45,
    'Profile Growth': 2.2,
    'Shop Sales': 3.4,
  };
  const ctrMap: Record<CampaignObjective, number> = {
    Reach: 0.022,
    'Sound Viral': 0.036,
    'Profile Growth': 0.031,
    'Shop Sales': 0.048,
  };

  const cpm = cpmMap[input.objective];
  const ctr = ctrMap[input.objective];

  const estimatedImpressions = Math.round((budget / cpm) * 1000);
  const estimatedReach = Math.round(estimatedImpressions * 0.78);
  const estimatedClicks = Math.max(1, Math.round(estimatedImpressions * ctr));
  const costPerClick = Number((budget / estimatedClicks).toFixed(2));
  const dailyBudget = Number((budget / days).toFixed(2));

  return {
    estimatedReach,
    estimatedImpressions,
    estimatedClicks,
    costPerClick,
    dailyBudget,
  };
}

export function filterGalleryPhotos(
  photos: GalleryPhoto[],
  category: GalleryCategory,
  query = ''
): GalleryPhoto[] {
  const q = query.trim().toLowerCase();
  return photos.filter((p) => {
    const matchesCat = category === 'All' || p.category === category;
    if (!matchesCat) return false;
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.photographer.toLowerCase().includes(q) ||
      p.caption.toLowerCase().includes(q) ||
      p.tags.some((tag) => tag.toLowerCase().includes(q))
    );
  });
}

export function filterGuidelines(
  sections: GuidelineSection[],
  query: string
): GuidelineSection[] {
  const q = query.trim().toLowerCase();
  if (!q) return sections;
  return sections.filter(
    (s) =>
      s.title.toLowerCase().includes(q) ||
      s.summary.toLowerCase().includes(q) ||
      s.keywords.toLowerCase().includes(q) ||
      s.doItems.some((item) => item.toLowerCase().includes(q)) ||
      s.dontItems.some((item) => item.toLowerCase().includes(q))
  );
}
