/**
 * audio.js — Procedural Audio System for Grow Singapore 2050
 *
 * All sounds are synthesised in real-time with the Web Audio API.
 * No external audio files are required.
 *
 * Usage:
 *   const audio = new GS.AudioSystem();
 *   audio.init();
 *   audio.play('select');
 */

window.GS = window.GS || {};

(function () {
  'use strict';

  // ───────────────────────────────────────────────
  // Musical note frequencies (A4 = 440 Hz, equal temperament)
  // ───────────────────────────────────────────────
  const NOTE = {
    C4:  261.63,
    D4:  293.66,
    E4:  329.63,
    F4:  349.23,
    G4:  392.00,
    Ab4: 415.30,
    A4:  440.00,
    Bb4: 466.16,
    B4:  493.88,
    C5:  523.25,
    D5:  587.33,
    E5:  659.25,
    G5:  783.99,
    C6:  1046.50,
  };

  // ───────────────────────────────────────────────
  // AudioSystem class
  // ───────────────────────────────────────────────
  class AudioSystem {
    constructor() {
      /** @type {AudioContext|null} */
      this.ctx = null;

      /** Master gain node – sits between everything and destination */
      this._masterGain = null;

      /** 0 → 1 */
      this.masterVolume = 0.5;

      /** Quick mute toggle */
      this.muted = false;

      /** Has the AudioContext been unlocked by a user gesture? */
      this._unlocked = false;
    }

    // ─── Lifecycle ───────────────────────────────

    /**
     * Create the AudioContext and wire up the master gain.
     * Call this once, ideally on page load.
     */
    init() {
      if (this.ctx) return;

      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) {
        console.warn('[AudioSystem] Web Audio API not supported');
        return;
      }

      this.ctx = new AC();
      this._masterGain = this.ctx.createGain();
      this._masterGain.gain.value = this.masterVolume;
      this._masterGain.connect(this.ctx.destination);

      // Attempt an immediate resume (works if init is called inside a
      // click handler). Otherwise we wait for unlock().
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().then(() => { this._unlocked = true; });
      } else {
        this._unlocked = true;
      }

      // Auto-unlock on first user gesture
      const gestures = ['click', 'touchstart', 'keydown'];
      const onGesture = () => {
        this.unlock();
        gestures.forEach(e => document.removeEventListener(e, onGesture, { capture: true }));
      };
      gestures.forEach(e => document.addEventListener(e, onGesture, { capture: true, once: false }));
    }

    /**
     * Resume the AudioContext — call on the first user gesture
     * if autoplay policy has suspended it.
     */
    unlock() {
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().then(() => { this._unlocked = true; });
      }
      this._unlocked = true;
    }

    /** Set master volume (0 – 1). */
    setVolume(v) {
      this.masterVolume = Math.max(0, Math.min(1, v));
      if (this._masterGain) {
        this._masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
      }
    }

    /** Toggle mute on/off. Returns the new muted state. */
    toggleMute() {
      this.muted = !this.muted;
      if (this._masterGain) {
        this._masterGain.gain.setValueAtTime(
          this.muted ? 0 : this.masterVolume,
          this.ctx.currentTime
        );
      }
      return this.muted;
    }

    // ─── Core helpers ────────────────────────────

    /**
     * Create a white-noise AudioBuffer of the given duration (seconds).
     * @param {number} duration
     * @returns {AudioBuffer}
     */
    createNoise(duration) {
      const sampleRate = this.ctx.sampleRate;
      const length = Math.ceil(sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    /**
     * Play a single oscillator tone with a gain envelope.
     *
     * @param {number}   freq       Frequency in Hz
     * @param {number}   duration   Total duration (s)
     * @param {string}   type       'sine' | 'square' | 'sawtooth' | 'triangle'
     * @param {object}   env        { attack, decay, sustain, release } (all in seconds, sustain is a level 0–1)
     * @param {number}   [volume=1] Relative volume multiplier
     * @param {number}   [delay=0]  Start offset from now (s)
     * @param {number}   [endFreq]  If set, sweep to this frequency over the duration
     * @returns {{ osc: OscillatorNode, gain: GainNode }}
     */
    createTone(freq, duration, type = 'sine', env = {}, volume = 1, delay = 0, endFreq = null) {
      const now = this.ctx.currentTime + delay;
      const a = env.attack  || 0.01;
      const d = env.decay   || 0.05;
      const s = env.sustain != null ? env.sustain : 0.6;
      const r = env.release || 0.1;

      // Oscillator
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq != null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(endFreq, 1), now + duration);
      }

      // Gain envelope
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + a);
      gain.gain.linearRampToValueAtTime(volume * s, now + a + d);
      // Hold sustain until release
      const releaseStart = now + duration - r;
      gain.gain.setValueAtTime(volume * s, Math.max(releaseStart, now + a + d));
      gain.gain.linearRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this._masterGain);

      osc.start(now);
      osc.stop(now + duration + 0.05);

      return { osc, gain };
    }

    /**
     * Play a noise burst through an optional filter with gain envelope.
     *
     * @param {number} duration
     * @param {object} opts  { filterType, filterFreq, filterQ, attack, decay, volume, delay }
     * @returns {AudioBufferSourceNode}
     */
    _playNoise(duration, opts = {}) {
      const now = this.ctx.currentTime + (opts.delay || 0);
      const vol = opts.volume != null ? opts.volume : 0.3;

      const src = this.ctx.createBufferSource();
      src.buffer = this.createNoise(duration);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + (opts.attack || 0.005));
      gain.gain.linearRampToValueAtTime(0.0001, now + duration);

      if (opts.filterType) {
        const filter = this.ctx.createBiquadFilter();
        filter.type = opts.filterType;
        filter.frequency.setValueAtTime(opts.filterFreq || 1000, now);
        if (opts.filterFreqEnd) {
          filter.frequency.exponentialRampToValueAtTime(opts.filterFreqEnd, now + duration);
        }
        filter.Q.setValueAtTime(opts.filterQ || 1, now);
        src.connect(filter);
        filter.connect(gain);
      } else {
        src.connect(gain);
      }

      gain.connect(this._masterGain);
      src.start(now);
      src.stop(now + duration + 0.05);
      return src;
    }

    // ─── Sound effect library ────────────────────

    /**
     * Play a named sound effect.
     * @param {string} soundName
     */
    play(soundName) {
      if (!this.ctx || this.muted) return;
      // Make sure context is running
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }

      const fn = this._sounds[soundName];
      if (fn) {
        fn.call(this);
      } else {
        console.warn(`[AudioSystem] Unknown sound: "${soundName}"`);
      }
    }
  }

  // ─── Sound definitions ───────────────────────
  // Each method is bound to the AudioSystem instance via play().

  AudioSystem.prototype._sounds = {

    // 1. SELECT — bright blip
    select() {
      this.createTone(800, 0.10, 'sine', {
        attack: 0.005,
        decay: 0.04,
        sustain: 0.3,
        release: 0.04,
      }, 0.35, 0, 1200);
    },

    // 2. PLACE — satisfying thunk + rising tone
    place() {
      // Low noise thunk
      this._playNoise(0.08, {
        volume: 0.4,
        attack: 0.002,
        filterType: 'lowpass',
        filterFreq: 400,
        filterQ: 2,
      });
      // Rising sine sweep
      this.createTone(200, 0.30, 'sine', {
        attack: 0.01,
        decay: 0.08,
        sustain: 0.5,
        release: 0.12,
      }, 0.4, 0.02, 600);
      // Subtle harmonic
      this.createTone(400, 0.20, 'triangle', {
        attack: 0.01,
        decay: 0.06,
        sustain: 0.2,
        release: 0.10,
      }, 0.15, 0.04, 800);
    },

    // 3. LEVELUP — ascending arpeggio C-E-G-C
    levelup() {
      const notes = [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6];
      const step = 0.09;
      notes.forEach((freq, i) => {
        this.createTone(freq, 0.18, 'sine', {
          attack: 0.008,
          decay: 0.04,
          sustain: 0.5,
          release: 0.08,
        }, 0.30, i * step);
        // Subtle octave layer
        this.createTone(freq * 0.5, 0.14, 'triangle', {
          attack: 0.008,
          decay: 0.04,
          sustain: 0.25,
          release: 0.06,
        }, 0.10, i * step);
      });
    },

    // 4. LEVELDOWN — descending sad tones C-Bb-Ab
    leveldown() {
      const notes = [NOTE.C5, NOTE.Bb4, NOTE.Ab4];
      const step = 0.10;
      notes.forEach((freq, i) => {
        this.createTone(freq, 0.20, 'sine', {
          attack: 0.01,
          decay: 0.06,
          sustain: 0.4,
          release: 0.08,
        }, 0.30, i * step);
      });
      // Low undertone for weight
      this.createTone(NOTE.Ab4 * 0.5, 0.30, 'triangle', {
        attack: 0.02,
        decay: 0.10,
        sustain: 0.3,
        release: 0.15,
      }, 0.12, 0.15);
    },

    // 5. GROW — ratcheting construction clicks with rising pitch
    grow() {
      const clicks = 12;
      const totalDuration = 1.0;
      for (let i = 0; i < clicks; i++) {
        const t = (i / clicks) * totalDuration * 0.85;
        const pitch = 300 + (i / clicks) * 500;
        // Click noise
        this._playNoise(0.025, {
          delay: t,
          volume: 0.12 + (i / clicks) * 0.15,
          attack: 0.001,
          filterType: 'bandpass',
          filterFreq: pitch * 2,
          filterQ: 5,
        });
        // Tonal click
        this.createTone(pitch, 0.04, 'square', {
          attack: 0.002,
          decay: 0.015,
          sustain: 0.2,
          release: 0.015,
        }, 0.10, t);
      }
    },

    // 6. COMPLETE — grand chord C-E-G-B, sustained with slow fade
    complete() {
      const chord = [NOTE.C4, NOTE.E4, NOTE.G4, NOTE.B4];
      chord.forEach((freq, i) => {
        // Fundamental
        this.createTone(freq, 2.0, 'sine', {
          attack: 0.05,
          decay: 0.2,
          sustain: 0.6,
          release: 0.8,
        }, 0.22, i * 0.03);
        // Soft octave shimmer
        this.createTone(freq * 2, 1.8, 'sine', {
          attack: 0.08,
          decay: 0.3,
          sustain: 0.3,
          release: 0.7,
        }, 0.08, i * 0.03 + 0.05);
      });
      // Rising sparkle noise
      this._playNoise(0.6, {
        delay: 0.0,
        volume: 0.06,
        attack: 0.05,
        filterType: 'highpass',
        filterFreq: 4000,
        filterFreqEnd: 8000,
        filterQ: 2,
      });
    },

    // 7. PERFECT — triumphant fanfare: rising arpeggio + sustained chord
    perfect() {
      // Quick ascending arpeggio
      const arp = [NOTE.C4, NOTE.E4, NOTE.G4, NOTE.C5, NOTE.E5];
      const arpStep = 0.10;
      arp.forEach((freq, i) => {
        this.createTone(freq, 0.25, 'sine', {
          attack: 0.008,
          decay: 0.06,
          sustain: 0.5,
          release: 0.10,
        }, 0.28, i * arpStep);
      });

      // Sustained triumphant chord (after arpeggio)
      const chordDelay = arp.length * arpStep;
      const finalChord = [NOTE.C4, NOTE.E4, NOTE.G4, NOTE.B4, NOTE.C5];
      finalChord.forEach((freq, i) => {
        this.createTone(freq, 2.5, 'sine', {
          attack: 0.08,
          decay: 0.3,
          sustain: 0.65,
          release: 1.0,
        }, 0.20, chordDelay + i * 0.02);
        // Warm triangle layer
        this.createTone(freq * 2, 2.0, 'triangle', {
          attack: 0.12,
          decay: 0.4,
          sustain: 0.25,
          release: 0.8,
        }, 0.06, chordDelay + i * 0.02 + 0.05);
      });

      // Shimmer burst
      this._playNoise(1.2, {
        delay: chordDelay,
        volume: 0.05,
        attack: 0.1,
        filterType: 'highpass',
        filterFreq: 5000,
        filterFreqEnd: 12000,
        filterQ: 1.5,
      });
    },

    // 8. FAIL — descending wah-wah with sawtooth + LFO
    fail() {
      const now = this.ctx.currentTime;
      const duration = 1.5;

      // Sawtooth oscillator sweeping down
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(500, now);
      osc.frequency.exponentialRampToValueAtTime(80, now + duration);

      // LFO for wah-wah effect on a bandpass filter
      const lfo = this.ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(6, now);       // 6 Hz wobble
      lfo.frequency.linearRampToValueAtTime(3, now + duration); // slow down

      const lfoGain = this.ctx.createGain();
      lfoGain.gain.setValueAtTime(600, now);       // LFO depth in Hz

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(800, now);
      filter.frequency.exponentialRampToValueAtTime(150, now + duration);
      filter.Q.setValueAtTime(4, now);

      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      // Main gain envelope
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.3, now + 0.05);
      gain.gain.setValueAtTime(0.3, now + duration * 0.6);
      gain.gain.linearRampToValueAtTime(0.0001, now + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this._masterGain);

      osc.start(now);
      lfo.start(now);
      osc.stop(now + duration + 0.1);
      lfo.stop(now + duration + 0.1);

      // Sad low tone underneath
      this.createTone(120, 1.2, 'triangle', {
        attack: 0.05,
        decay: 0.2,
        sustain: 0.3,
        release: 0.5,
      }, 0.12, 0.1, 60);
    },

    // 9. HOVER — very subtle soft tick
    hover() {
      this.createTone(1000, 0.03, 'sine', {
        attack: 0.003,
        decay: 0.01,
        sustain: 0.2,
        release: 0.01,
      }, 0.08);
    },

    // 10. WHOOSH — filtered white noise sweep
    whoosh() {
      this._playNoise(0.40, {
        volume: 0.18,
        attack: 0.02,
        filterType: 'bandpass',
        filterFreq: 600,
        filterFreqEnd: 6000,
        filterQ: 1.2,
      });
      // Thin upper layer going the other way
      this._playNoise(0.35, {
        volume: 0.06,
        attack: 0.04,
        delay: 0.03,
        filterType: 'bandpass',
        filterFreq: 4000,
        filterFreqEnd: 800,
        filterQ: 0.8,
      });
    },

    // 11. AMBIENT — low continuous background hum (plays once, ~4 s loop-ish)
    ambient() {
      const now = this.ctx.currentTime;
      const duration = 4.0;

      // Deep sine drone
      const osc1 = this.ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(55, now); // Low A
      // Gentle drift
      osc1.frequency.setValueAtTime(55, now);
      osc1.frequency.linearRampToValueAtTime(57, now + duration * 0.5);
      osc1.frequency.linearRampToValueAtTime(55, now + duration);

      const gain1 = this.ctx.createGain();
      gain1.gain.setValueAtTime(0.0001, now);
      gain1.gain.linearRampToValueAtTime(0.06, now + 0.8);
      gain1.gain.setValueAtTime(0.06, now + duration - 1.2);
      gain1.gain.linearRampToValueAtTime(0.0001, now + duration);

      osc1.connect(gain1);
      gain1.connect(this._masterGain);

      // Fifth harmonic hum
      const osc2 = this.ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(82.5, now); // E below middle C

      const gain2 = this.ctx.createGain();
      gain2.gain.setValueAtTime(0.0001, now);
      gain2.gain.linearRampToValueAtTime(0.025, now + 1.2);
      gain2.gain.setValueAtTime(0.025, now + duration - 1.5);
      gain2.gain.linearRampToValueAtTime(0.0001, now + duration);

      osc2.connect(gain2);
      gain2.connect(this._masterGain);

      // Soft wind-like noise layer
      this._playNoise(duration, {
        volume: 0.015,
        attack: 1.0,
        filterType: 'lowpass',
        filterFreq: 300,
        filterQ: 0.5,
      });

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + duration + 0.1);
      osc2.stop(now + duration + 0.1);
    },
  };

  // ─── Export ────────────────────────────────────
  window.GS.AudioSystem = AudioSystem;

})();
