import type { ServiceCategory, ServiceOffering, ViralTrack } from '../types/nexa';
import {
  CURATED_MUSIC_PROFILES,
  type MusicTrackProfile,
  type TrackCue,
} from '../data/musicProfiles';

export interface ExternalSearchEngine {
  id: 'google' | 'youtube' | 'bing' | 'duckduckgo' | 'spotify' | 'apple-music' | 'deezer' | 'genius';
  label: string;
  badge: string;
  accentHex: string;
  description: string;
  url: string;
}

export const BLOCKED_UNSAFE_TERMS = ['malware', 'phishing', 'crack keygen', 'warez download'];

export function isContentSafeQuery(query: string): boolean {
  const lower = query.trim().toLowerCase();
  if (!lower) return true;
  return !BLOCKED_UNSAFE_TERMS.some((term) => lower.includes(term));
}

export function getMusicProfileForTrack(track: ViralTrack): MusicTrackProfile {
  const existing = CURATED_MUSIC_PROFILES[track.id];
  if (existing) return existing;

  const isHighEnergy = track.bpm >= 115 || track.genre === 'EDM' || track.genre === '3-Step';
  const primaryArtist = track.artist.split(',')[0].split('&')[0].trim();

  return {
    trackId: track.id,
    releaseYear: '2025',
    recordLabel: track.albumOrSource || 'Official Release',
    isrc: `NX${track.id.replace(/[^a-zA-Z0-9]/g, '').slice(-8).toUpperCase().padEnd(8, '0')}`,
    musicalKey: track.genre === 'EDM' ? 'F Minor' : track.genre === 'Lekompo' ? 'B Minor' : 'C Minor',
    timeSignature: '4/4',
    audioQuality: 'HD 320 kbps · Official Stream',
    loudnessLufs: isHighEnergy ? '-8.8 LUFS' : '-9.6 LUFS',
    contentRating: 'Clean',
    licensingStatus: 'Creator-Safe · Attribution Required',
    artistBio: `${primaryArtist} brings ${track.genre} culture straight to Nexa with ${track.mood.toLowerCase()} production widely featured across ${track.region}.`,
    monthlyListeners: Math.max(120000, Math.round(track.usesCount * 1.45)),
    story: `${track.title} gained momentum as a "${track.trendTag}" sound at ${track.bpm} BPM — ideal for fashion edits, lookbooks, dance reels, and product transitions.`,
    credits: [
      { role: 'Primary Artist', name: track.artist },
      { role: 'Release', name: track.albumOrSource },
      { role: 'Genre & Region', name: `${track.genre} · ${track.region}` },
      { role: 'Attribution', name: 'Verified Nexa Sound Library' },
    ],
    audioDna: {
      energy: isHighEnergy ? 90 : 78,
      danceability: track.genre === 'Amapiano' || track.genre === 'Lekompo' ? 92 : 82,
      groove: track.genre === 'Amapiano' ? 94 : 79,
      vocals: track.genre === 'Pop' || track.genre === 'Afro-Piano' ? 88 : 64,
      acousticness: track.genre === 'Afro-Piano' ? 28 : 14,
    },
    verifiedArtist: true,
    safeContentScore: 'Verified Official Release',
  };
}

export function buildTrackTimelineCues(durationSec: number, genre: string): TrackCue[] {
  const safe = Math.max(60, Math.round(durationSec || 180));
  const c1 = Math.round(safe * 0.14);
  const c2 = Math.round(safe * 0.34);
  const c3 = Math.round(safe * 0.62);
  const c4 = Math.round(safe * 0.84);
  const dropLabel = genre === 'Amapiano' || genre === 'Lekompo' || genre === '3-Step' ? 'Log Drum Drop' : 'Main Drop / Chorus';

  return [
    { label: 'Intro', startSec: 0, endSec: c1, note: 'Opening atmosphere & tempo lock' },
    { label: 'Verse & Build', startSec: c1, endSec: c2, note: 'Vocal hook & shaker groove entry' },
    { label: dropLabel, startSec: c2, endSec: c3, note: 'Best segment for Watch reels & dance cuts' },
    { label: 'Bridge & Switch', startSec: c3, endSec: c4, note: 'Melodic breakdown & rhythmic reset' },
    { label: 'Outro', startSec: c4, endSec: safe, note: 'Clean DJ fade-out for seamless loops' },
  ];
}

export function getSimilarTracks(
  target: ViralTrack,
  allTracks: ViralTrack[],
  limit = 4
): ViralTrack[] {
  return allTracks
    .filter((t) => t.id !== target.id)
    .map((candidate) => {
      let score = 0;
      if (candidate.genre === target.genre) score += 50;
      const bpmDiff = Math.abs(candidate.bpm - target.bpm);
      score += Math.max(0, 30 - bpmDiff);
      if (candidate.region === target.region) score += 10;
      if (candidate.artist.split(',')[0] === target.artist.split(',')[0]) score += 20;
      return { candidate, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.candidate);
}

export function buildExternalSearchEngines(
  rawQuery: string,
  safeSearch = true
): ExternalSearchEngine[] {
  const q = rawQuery.trim() || 'Alan Walker Headlights';
  const enc = encodeURIComponent(q);

  return [
    {
      id: 'google',
      label: 'Google',
      badge: 'GG',
      accentHex: '#4285f4',
      description: safeSearch ? 'SafeSearch Web Results' : 'Web Results',
      url: `https://www.google.com/search?q=${enc}${safeSearch ? '&safe=active' : ''}`,
    },
    {
      id: 'youtube',
      label: 'YouTube',
      badge: 'YT',
      accentHex: '#ef4444',
      description: 'Official Videos & Live Sets',
      url: `https://www.youtube.com/results?search_query=${enc}`,
    },
    {
      id: 'spotify',
      label: 'Spotify',
      badge: 'SP',
      accentHex: '#1db954',
      description: 'Tracks, Albums & Artists',
      url: `https://open.spotify.com/search/${enc}`,
    },
    {
      id: 'apple-music',
      label: 'Apple Music',
      badge: 'AP',
      accentHex: '#fa243c',
      description: 'Lossless & Lyrics',
      url: `https://music.apple.com/search?term=${enc}`,
    },
    {
      id: 'deezer',
      label: 'Deezer',
      badge: 'DZ',
      accentHex: '#a238ff',
      description: 'Streaming & Credits',
      url: `https://www.deezer.com/search/${enc}`,
    },
    {
      id: 'bing',
      label: 'Bing',
      badge: 'BG',
      accentHex: '#0284c7',
      description: safeSearch ? 'Strict Safe Web' : 'Web Search',
      url: `https://www.bing.com/search?q=${enc}${safeSearch ? '&adlt=strict' : ''}`,
    },
    {
      id: 'duckduckgo',
      label: 'DuckDuckGo',
      badge: 'DD',
      accentHex: '#f97316',
      description: 'Private Search Engine',
      url: `https://duckduckgo.com/?q=${enc}${safeSearch ? '&kp=1' : '&kp=-2'}`,
    },
    {
      id: 'genius',
      label: 'Genius',
      badge: 'GN',
      accentHex: '#eab308',
      description: 'Verified Lyrics & Meanings',
      url: `https://genius.com/search?q=${enc}`,
    },
  ];
}

export function filterRealisticServices(
  services: ServiceOffering[],
  category: ServiceCategory,
  query = ''
): ServiceOffering[] {
  const q = query.trim().toLowerCase();
  return services.filter((srv) => {
    const matchesCat = category === 'All' || srv.category === category;
    if (!matchesCat) return false;
    if (!q) return true;
    return (
      srv.title.toLowerCase().includes(q) ||
      srv.provider.toLowerCase().includes(q) ||
      srv.category.toLowerCase().includes(q) ||
      srv.summary.toLowerCase().includes(q)
    );
  });
}
