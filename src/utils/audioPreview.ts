import type { ViralTrack } from '../types/nexa';

interface PlayCallbacks {
  onEnded?: () => void;
  onError?: (message: string) => void;
  onProgress?: (currentTime: number, duration: number) => void;
}

/**
 * Real-audio-only HTMLAudioElement playback manager.
 * Never substitutes fake synthesized tones for real songs; if a preview URL
 * is unavailable or blocked, it reports the error cleanly so the UI can open
 * full-length streaming (YouTube / Deezer / Spotify / Apple Music).
 */
class NexaAudioPreviewEngine {
  private audioEl: HTMLAudioElement | null = null;
  private activeTrackId: string | null = null;

  playUrl(id: string, url: string, callbacksOrEnded?: (() => void) | PlayCallbacks) {
    this.stop();
    const callbacks: PlayCallbacks =
      typeof callbacksOrEnded === 'function' ? { onEnded: callbacksOrEnded } : callbacksOrEnded ?? {};

    if (typeof window === 'undefined' || !url) {
      callbacks.onError?.('Snippet unavailable — open Full Song Streaming to listen.');
      return;
    }

    this.activeTrackId = id;
    const audio = new Audio(url);
    audio.volume = 0.85;
    audio.preload = 'auto';

    audio.ontimeupdate = () => {
      if (this.activeTrackId === id && Number.isFinite(audio.duration) && audio.duration > 0) {
        callbacks.onProgress?.(audio.currentTime, audio.duration);
      }
    };

    audio.onended = () => {
      if (this.activeTrackId === id) {
        this.activeTrackId = null;
        callbacks.onEnded?.();
      }
    };

    audio.onerror = () => {
      if (this.activeTrackId === id) {
        this.activeTrackId = null;
        callbacks.onError?.('Audio snippet could not load — use Full Song Streaming instead.');
      }
    };

    audio.play().catch(() => {
      if (this.activeTrackId === id) {
        this.activeTrackId = null;
        callbacks.onError?.('Playback blocked or unavailable — tap Play Full to stream.');
      }
    });

    this.audioEl = audio;
  }

  play(track: ViralTrack, callbacksOrEnded?: (() => void) | PlayCallbacks) {
    if (!track.previewUrl) {
      const callbacks: PlayCallbacks =
        typeof callbacksOrEnded === 'function' ? { onEnded: callbacksOrEnded } : callbacksOrEnded ?? {};
      callbacks.onError?.('No snippet for this track — tap Play Full to stream.');
      return;
    }
    this.playUrl(track.id, track.previewUrl, callbacksOrEnded);
  }

  setVolume(level: number) {
    if (this.audioEl) {
      this.audioEl.volume = Math.max(0, Math.min(1, level));
    }
  }

  seek(timeSec: number) {
    if (this.audioEl && Number.isFinite(this.audioEl.duration)) {
      this.audioEl.currentTime = Math.max(0, Math.min(this.audioEl.duration, timeSec));
    }
  }

  stop() {
    this.activeTrackId = null;
    if (this.audioEl) {
      this.audioEl.ontimeupdate = null;
      this.audioEl.onended = null;
      this.audioEl.onerror = null;
      this.audioEl.pause();
      this.audioEl.src = '';
      this.audioEl = null;
    }
  }

  getActiveTrackId(): string | null {
    return this.activeTrackId;
  }
}

export const audioPreview = new NexaAudioPreviewEngine();
