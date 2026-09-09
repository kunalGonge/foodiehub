/**
 * sound.js — Audio Feedback Plugin for FoodieHub
 * High-performance, zero-dependency sound effects powered by the Web Audio API.
 * Synthesizes crisp chimes without loading external audio assets.
 */

class SoundPlugin {
  constructor() {
    this.ctx = null;
    this.enabled = localStorage.getItem('fh_sound_enabled') !== 'false';
  }

  _initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  isEnabled() {
    return this.enabled;
  }

  setEnabled(state) {
    this.enabled = !!state;
    localStorage.setItem('fh_sound_enabled', this.enabled ? 'true' : 'false');
  }

  toggle() {
    this.setEnabled(!this.enabled);
    if (this.enabled) {
      this.playSuccess();
    }
    return this.enabled;
  }

  /**
   * Play a synthesized tone with frequency, duration, type, and volume envelope
   */
  _playTone(freq, duration = 0.15, type = 'sine', startTimeOffset = 0, gainLevel = 0.15) {
    if (!this.enabled) return;
    try {
      const ctx = this._initContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime + startTimeOffset);

      gain.gain.setValueAtTime(0.001, ctx.currentTime + startTimeOffset);
      gain.gain.exponentialRampToValueAtTime(gainLevel, ctx.currentTime + startTimeOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startTimeOffset + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + startTimeOffset);
      osc.stop(ctx.currentTime + startTimeOffset + duration + 0.05);
    } catch (e) {
      // Audio playback fails silently if browser policy blocks it
    }
  }

  /**
   * Add to Cart: Uplifting double chime (C5 -> E5)
   */
  playCartAdd() {
    if (!this.enabled) return;
    this._playTone(523.25, 0.12, 'sine', 0, 0.18);      // C5
    this._playTone(659.25, 0.22, 'sine', 0.09, 0.20);   // E5
  }

  /**
   * Remove from Cart / Decrease: Gentle descending chime
   */
  playCartRemove() {
    if (!this.enabled) return;
    this._playTone(520.00, 0.12, 'sine', 0, 0.14);
    this._playTone(392.00, 0.20, 'sine', 0.08, 0.12);
  }

  /**
   * Order Placed: Celebratory harmonic fanfare arpeggio (C5 -> E5 -> G5 -> C6)
   */
  playOrderPlaced() {
    if (!this.enabled) return;
    this._playTone(523.25, 0.15, 'triangle', 0, 0.22);     // C5
    this._playTone(659.25, 0.16, 'triangle', 0.10, 0.24);  // E5
    this._playTone(783.99, 0.20, 'triangle', 0.20, 0.26);  // G5
    this._playTone(1046.50, 0.45, 'sine', 0.32, 0.30);    // C6
  }

  /**
   * Tactile Button Click
   */
  playClick() {
    if (!this.enabled) return;
    this._playTone(880, 0.04, 'triangle', 0, 0.08);
  }

  /**
   * Success notification ping
   */
  playSuccess() {
    if (!this.enabled) return;
    this._playTone(659.25, 0.10, 'sine', 0, 0.16);
    this._playTone(880.00, 0.25, 'sine', 0.08, 0.18);
  }

  /**
   * Warning / Error tone
   */
  playError() {
    if (!this.enabled) return;
    this._playTone(330, 0.14, 'sawtooth', 0, 0.12);
    this._playTone(261.63, 0.22, 'sawtooth', 0.10, 0.14);
  }
}

// Singleton instance
export const sound = new SoundPlugin();
export default sound;
