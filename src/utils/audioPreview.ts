import type { ViralTrack } from '../types/nexa';

/**
 * Lightweight Web Audio API groove synthesizer so users can actually listen
 * to a clean, tempo-accurate Amapiano / 3-Step / Afro-Piano beat preview
 * for every track in the Nexa Viral Sound Library (zero external MP3 failures).
 */
class NexaAudioPreviewEngine {
  private ctx: AudioContext | null = null;
  private timerId: number | null = null;
  private masterGain: GainNode | null = null;
  private activeTrackId: string | null = null;
  private step = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.28;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playKick(ctx: AudioContext, dest: AudioNode, time: number) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
    gain.gain.setValueAtTime(0.65, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + 0.24);
  }

  private playLogDrum(ctx: AudioContext, dest: AudioNode, time: number, freq: number) {
    const osc = ctx.createOscillator();
    const pitchOsc = ctx.createOscillator();
    const pitchGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 1.15, time);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.55, time + 0.19);

    pitchOsc.type = 'sine';
    pitchOsc.frequency.setValueAtTime(freq * 2, time);
    pitchGain.gain.setValueAtTime(freq * 0.8, time);
    pitchGain.gain.exponentialRampToValueAtTime(0.01, time + 0.08);
    pitchOsc.connect(pitchGain);
    pitchGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.55, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    pitchOsc.start(time);
    osc.stop(time + 0.3);
    pitchOsc.stop(time + 0.1);
  }

  private playShaker(ctx: AudioContext, dest: AudioNode, time: number, gainLevel: number) {
    const bufferSize = Math.floor(ctx.sampleRate * 0.045);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 5200;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainLevel, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(time);
  }

  private playChordPad(ctx: AudioContext, dest: AudioNode, time: number, notes: number[], durationSec: number) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1150;
    filter.connect(dest);

    notes.forEach((n) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n, time);
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(0.055, time + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, time + durationSec);
      osc.connect(gain);
      gain.connect(filter);
      osc.start(time);
      osc.stop(time + durationSec + 0.05);
    });
  }

  play(track: ViralTrack, onEnded?: () => void) {
    this.stop();
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.activeTrackId = track.id;
    this.step = 0;
    const { baseFreq, chords, bassPattern, shakerGain, kickStep } = track.synthPreset;
    const sixteenthMs = (60 / track.bpm / 4) * 1000;
    const maxSteps = 64; // ~8-9 seconds clean preview loop

    const tick = () => {
      if (this.activeTrackId !== track.id || !this.ctx || !this.masterGain) return;
      if (this.step >= maxSteps) {
        this.step = 0;
      }
      const now = this.ctx.currentTime + 0.01;
      const localStep = this.step % 16;

      if (localStep % kickStep === 0) {
        this.playKick(this.ctx, this.masterGain, now);
      }

      if (localStep % 2 === 1) {
        this.playShaker(this.ctx, this.masterGain, now, shakerGain);
      } else {
        this.playShaker(this.ctx, this.masterGain, now, shakerGain * 0.45);
      }

      const bassRatio = bassPattern[localStep];
      if (bassRatio > 0) {
        this.playLogDrum(this.ctx, this.masterGain, now, baseFreq * bassRatio);
      }

      if (localStep === 0) {
        const chordIdx = Math.floor(this.step / 16) % chords.length;
        this.playChordPad(this.ctx, this.masterGain, now, chords[chordIdx], (sixteenthMs * 15) / 1000);
      }

      this.step += 1;
    };

    tick();
    this.timerId = window.setInterval(tick, sixteenthMs);
    void onEnded;
  }

  stop() {
    this.activeTrackId = null;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  getActiveTrackId(): string | null {
    return this.activeTrackId;
  }
}

export const audioPreview = new NexaAudioPreviewEngine();
