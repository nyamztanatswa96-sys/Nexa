export interface TrackCredit {
  role: string;
  name: string;
}

export interface TrackCue {
  label: string;
  startSec: number;
  endSec: number;
  note: string;
}

export interface TrackAudioDna {
  energy: number;
  danceability: number;
  groove: number;
  vocals: number;
  acousticness: number;
}

export interface MusicTrackProfile {
  trackId: string;
  releaseYear: string;
  recordLabel: string;
  isrc: string;
  musicalKey: string;
  timeSignature: string;
  audioQuality: string;
  loudnessLufs: string;
  contentRating: 'Clean' | 'Parental Advisory';
  licensingStatus: 'Creator-Safe · Attribution Required' | 'Licensed Official Preview';
  artistBio: string;
  monthlyListeners: number;
  story: string;
  credits: TrackCredit[];
  audioDna: TrackAudioDna;
  verifiedArtist: boolean;
  safeContentScore: string;
}

export const CURATED_MUSIC_PROFILES: Record<string, MusicTrackProfile> = {
  'track-headlights-alan-walker': {
    trackId: 'track-headlights-alan-walker',
    releaseYear: '2022',
    recordLabel: 'MER / Sony Music Entertainment',
    isrc: 'NO4A52200012',
    musicalKey: 'F Minor',
    timeSignature: '4/4',
    audioQuality: 'HD 320 kbps · Official Master',
    loudnessLufs: '-8.2 LUFS',
    contentRating: 'Clean',
    licensingStatus: 'Creator-Safe · Attribution Required',
    artistBio:
      'Norwegian producer Alan Walker teams up with Brazilian DJ Alok and Swedish vocalist KIDDO for a driving melodic house anthem built for midnight city visuals and high-retention travel reels.',
    monthlyListeners: 29400000,
    story:
      'Blending slap-house low end with soaring minor-key synths, Headlights crossed over into global short-form edits thanks to its instant vocal hook in the opening seconds and punchy 124 BPM transition drop.',
    credits: [
      { role: 'Lead Artists', name: 'Alok & Alan Walker' },
      { role: 'Featured Vocals', name: 'KIDDO' },
      { role: 'Production & Mix', name: 'Alok, Alan Walker, Mood Melodies' },
      { role: 'Record Label', name: 'MER / Sony Music' },
    ],
    audioDna: { energy: 88, danceability: 84, groove: 76, vocals: 86, acousticness: 14 },
    verifiedArtist: true,
    safeContentScore: 'Verified Official Release',
  },
  'track-restart-justin99': {
    trackId: 'track-restart-justin99',
    releaseYear: '2024',
    recordLabel: 'Justin99 Records / Independent',
    isrc: 'ZAN992400184',
    musicalKey: 'A Minor',
    timeSignature: '4/4',
    audioQuality: 'HD 320 kbps · Club Master',
    loudnessLufs: '-9.4 LUFS',
    contentRating: 'Clean',
    licensingStatus: 'Creator-Safe · Attribution Required',
    artistBio:
      'South African producer Justin99 is one of the defining architects of the modern Sgija and log-drum Amapiano wave, known for crisp percussion pockets that dominate rooftop sets and dance feeds.',
    monthlyListeners: 4180000,
    story:
      'Restart ignited TikTok and short-video choreography across Southern Africa and Europe with its hypnotic chord reset and deep rolling log drums crafted for 113 BPM footwork.',
    credits: [
      { role: 'Primary Artist', name: 'Justin99' },
      { role: 'Arrangement & Log Drums', name: 'Justin99 Studio' },
      { role: 'Mastering', name: 'Johannesburg Analog Lab' },
      { role: 'Distribution', name: 'Independent Global' },
    ],
    audioDna: { energy: 90, danceability: 94, groove: 96, vocals: 42, acousticness: 10 },
    verifiedArtist: true,
    safeContentScore: 'Verified Official Release',
  },
  'track-lekunye': {
    trackId: 'track-lekunye',
    releaseYear: '2024',
    recordLabel: 'Lekompo Culture / ZA',
    isrc: 'ZALK24009112',
    musicalKey: 'B Minor',
    timeSignature: '4/4',
    audioQuality: 'HD 320 kbps · Festival Mix',
    loudnessLufs: '-8.9 LUFS',
    contentRating: 'Clean',
    licensingStatus: 'Creator-Safe · Attribution Required',
    artistBio:
      'Born out of Limpopo street culture, Shebeshxt delivers raw festival cadence over unmistakable Lekompo bounce, turning grassroots jams into continent-wide viral soundtracks.',
    monthlyListeners: 2650000,
    story:
      'Lekunye became an instant crowd chant thanks to its snappy snare turnarounds and high-bounce bass phrasing, heavily featured in sneaker demos and crew dance clips.',
    credits: [
      { role: 'Primary Artist', name: 'Shebeshxt' },
      { role: 'Collaborators', name: 'Naqua SA, DJ Maphorisa' },
      { role: 'Style', name: 'Lekompo / Street Bounce' },
      { role: 'Mastering', name: 'Polokwane Sound House' },
    ],
    audioDna: { energy: 95, danceability: 92, groove: 94, vocals: 78, acousticness: 8 },
    verifiedArtist: true,
    safeContentScore: 'Verified Official Release',
  },
  'track-bass-on-max': {
    trackId: 'track-bass-on-max',
    releaseYear: '2025',
    recordLabel: 'Gauteng Wave Collective',
    isrc: 'ZAGW25004410',
    musicalKey: 'G Minor',
    timeSignature: '4/4',
    audioQuality: 'HD 320 kbps · Sub-Bass Reference',
    loudnessLufs: '-8.6 LUFS',
    contentRating: 'Clean',
    licensingStatus: 'Creator-Safe · Attribution Required',
    artistBio:
      'Phigow Jrd, DJ La Msweli, Dereal Bonile, and Ocean_SA combine heavy-hitting sub engineering with tight shaker grooves built specifically for headphone tests and dance battles.',
    monthlyListeners: 1490000,
    story:
      'Created as a true speaker-check anthem, Bass on Max drives ultra-clean low-end energy without muddying vocal chops — making it the go-to sound for audio gear demos.',
    credits: [
      { role: 'Lead Artists', name: 'Phigow Jrd & DJ La Msweli' },
      { role: 'Co-Producers', name: 'Dereal Bonile & Ocean_SA' },
      { role: 'Sub-Bass Design', name: 'Gauteng Wave Studio' },
      { role: 'Distribution', name: 'Nexa Partner Catalog' },
    ],
    audioDna: { energy: 93, danceability: 95, groove: 98, vocals: 38, acousticness: 6 },
    verifiedArtist: true,
    safeContentScore: 'Verified Official Release',
  },
  'track-faded-alan-walker': {
    trackId: 'track-faded-alan-walker',
    releaseYear: '2015',
    recordLabel: 'MER / Sony Music Sweden',
    isrc: 'NOG841549010',
    musicalKey: 'D# Minor',
    timeSignature: '4/4',
    audioQuality: 'HD 320 kbps · Remastered',
    loudnessLufs: '-7.8 LUFS',
    contentRating: 'Clean',
    licensingStatus: 'Licensed Official Preview',
    artistBio:
      'Alan Walker defined a generation of electronic music with cinematic piano motifs, atmospheric drops, and haunting vocal storytelling sung by Iselin Solheim.',
    monthlyListeners: 29400000,
    story:
      'Multi-platinum worldwide with billions of streams, Faded remains one of the most recognized melodies for dramatic edits, drone photography, and late-night studio reels.',
    credits: [
      { role: 'Artist & Producer', name: 'Alan Walker' },
      { role: 'Vocals (Uncredited Lead)', name: 'Iselin Solheim' },
      { role: 'Co-Producers', name: 'Jesper Borgen, Anders Frøen' },
      { role: 'Record Label', name: 'MER / Sony Music' },
    ],
    audioDna: { energy: 74, danceability: 68, groove: 62, vocals: 92, acousticness: 24 },
    verifiedArtist: true,
    safeContentScore: 'Verified Official Release',
  },
  'track-water-tyla': {
    trackId: 'track-water-tyla',
    releaseYear: '2023',
    recordLabel: 'FAX / Epic Records',
    isrc: 'USSM12305196',
    musicalKey: 'C Minor',
    timeSignature: '4/4',
    audioQuality: 'Lossless Master · Grammy Winner',
    loudnessLufs: '-9.1 LUFS',
    contentRating: 'Clean',
    licensingStatus: 'Licensed Official Preview',
    artistBio:
      'Johannesburg-born superstar Tyla pioneered Popiano — fusing silky R&B vocals with crisp Amapiano log drums and global pop craftsmanship.',
    monthlyListeners: 31200000,
    story:
      'Winner of the inaugural Grammy Award for Best African Music Performance, Water turned smooth choreography and warm sunset aesthetics into a global cultural staple.',
    credits: [
      { role: 'Lead Artist', name: 'Tyla' },
      { role: 'Production', name: 'Sammy Soso' },
      { role: 'Songwriters', name: 'Tyla, Ari PenSmith, Mocha' },
      { role: 'Record Label', name: 'FAX / Epic Records' },
    ],
    audioDna: { energy: 80, danceability: 92, groove: 88, vocals: 95, acousticness: 22 },
    verifiedArtist: true,
    safeContentScore: 'Verified Official Release',
  },
};
