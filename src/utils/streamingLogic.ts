import type { StreamingPlatform } from '../types/nexa';

export interface StreamingPlatformOption {
  id: StreamingPlatform;
  label: string;
  shortLabel: string;
  badge: string;
  description: string;
  accentHex: string;
  supportsInApp: boolean;
  url: string;
}

export interface StreamableTrackMeta {
  title: string;
  artist: string;
  youtubeVideoId?: string;
  deezerId?: string;
  appleMusicUrl?: string;
}

export const STREAMING_PLATFORM_PREFS: Array<{
  id: StreamingPlatform;
  label: string;
  accentHex: string;
}> = [
  { id: 'youtube', label: 'YouTube Full', accentHex: '#ef4444' },
  { id: 'spotify', label: 'Spotify', accentHex: '#1db954' },
  { id: 'apple-music', label: 'Apple Music', accentHex: '#fa243c' },
  { id: 'youtube-music', label: 'YT Music', accentHex: '#ff0033' },
  { id: 'deezer', label: 'Deezer', accentHex: '#a238ff' },
  { id: 'audiomack', label: 'Audiomack', accentHex: '#ffa200' },
  { id: 'soundcloud', label: 'SoundCloud', accentHex: '#ff5500' },
  { id: 'boomplay', label: 'Boomplay', accentHex: '#00b6f0' },
];

export function formatTrackDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return '0:00';
  const rounded = Math.round(totalSeconds);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function isValidYouTubeId(id?: string): boolean {
  return typeof id === 'string' && /^[a-zA-Z0-9_-]{11}$/.test(id.trim());
}

export function isValidDeezerId(id?: string): boolean {
  return typeof id === 'string' && /^\d{4,14}$/.test(id.trim());
}

export function buildYouTubeEmbedUrl(videoId: string, autoplay = true): string {
  const safeId = isValidYouTubeId(videoId) ? videoId.trim() : '';
  if (!safeId) return '';
  return `https://www.youtube-nocookie.com/embed/${safeId}?autoplay=${autoplay ? '1' : '0'}&rel=0&modestbranding=1&playsinline=1`;
}

export function buildDeezerEmbedUrl(deezerId: string): string {
  const safeId = isValidDeezerId(deezerId) ? deezerId.trim() : '';
  if (!safeId) return '';
  return `https://widget.deezer.com/widget/dark/track/${safeId}`;
}

export function buildStreamingLinks(track: StreamableTrackMeta): StreamingPlatformOption[] {
  const cleanTitle = track.title.replace(/\(feat\.[^)]*\)/gi, '').trim();
  const primaryArtist = track.artist.split(',')[0].split('&')[0].trim();
  const searchQuery = `${cleanTitle} ${primaryArtist}`.trim();
  const enc = encodeURIComponent(searchQuery);
  const validYt = isValidYouTubeId(track.youtubeVideoId) ? track.youtubeVideoId!.trim() : '';
  const validDz = isValidDeezerId(track.deezerId) ? track.deezerId!.trim() : '';

  return [
    {
      id: 'youtube',
      label: 'YouTube',
      shortLabel: 'YouTube',
      badge: 'YT',
      description: 'Official full video & audio',
      accentHex: '#ef4444',
      supportsInApp: true,
      url: validYt
        ? `https://www.youtube.com/watch?v=${validYt}`
        : `https://www.youtube.com/results?search_query=${enc}+official`,
    },
    {
      id: 'youtube-music',
      label: 'YouTube Music',
      shortLabel: 'YT Music',
      badge: 'YM',
      description: 'Full track in YT Music',
      accentHex: '#ff0033',
      supportsInApp: true,
      url: validYt
        ? `https://music.youtube.com/watch?v=${validYt}`
        : `https://music.youtube.com/search?q=${enc}`,
    },
    {
      id: 'spotify',
      label: 'Spotify',
      shortLabel: 'Spotify',
      badge: 'SP',
      description: 'Stream full track on Spotify',
      accentHex: '#1db954',
      supportsInApp: false,
      url: `https://open.spotify.com/search/${enc}`,
    },
    {
      id: 'apple-music',
      label: 'Apple Music',
      shortLabel: 'Apple',
      badge: 'AP',
      description: 'Lossless & Spatial Audio',
      accentHex: '#fa243c',
      supportsInApp: false,
      url: track.appleMusicUrl || `https://music.apple.com/search?term=${enc}`,
    },
    {
      id: 'deezer',
      label: 'Deezer',
      shortLabel: 'Deezer',
      badge: 'DZ',
      description: 'Embedded player & full track',
      accentHex: '#a238ff',
      supportsInApp: Boolean(validDz),
      url: validDz
        ? `https://www.deezer.com/track/${validDz}`
        : `https://www.deezer.com/search/${enc}`,
    },
    {
      id: 'audiomack',
      label: 'Audiomack',
      shortLabel: 'Audiomack',
      badge: 'AM',
      description: 'Free full African & global hits',
      accentHex: '#ffa200',
      supportsInApp: false,
      url: `https://audiomack.com/search?q=${enc}`,
    },
    {
      id: 'soundcloud',
      label: 'SoundCloud',
      shortLabel: 'SoundCloud',
      badge: 'SC',
      description: 'Original mixes & live sets',
      accentHex: '#ff5500',
      supportsInApp: false,
      url: `https://soundcloud.com/search?q=${enc}`,
    },
    {
      id: 'boomplay',
      label: 'Boomplay',
      shortLabel: 'Boomplay',
      badge: 'BP',
      description: 'Full catalog across Africa',
      accentHex: '#00b6f0',
      supportsInApp: false,
      url: `https://www.boomplay.com/search/default/${enc}`,
    },
  ];
}
