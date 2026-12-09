/**
 * EgyptAudio: Procedural Web Audio API synthesizer for Tuk-Tuk engine,
 * Egyptian tabla + oud background groove, coin chimes, crashes, and UI clicks.
 */
(function (global) {
  const STORAGE_MUSIC_KEY = 'tuktuk_music_muted';
  const STORAGE_SFX_KEY = 'tuktuk_sfx_muted';

  class EgyptAudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.engineGain = null;
      this.engineOsc = null;
      this.engineSubOsc = null;
      this.engineFilter = null;
      this.engineLfo = null;
      this.musicTimer = null;
      this.musicStep = 0;
      this.isPlayingMusic = false;
      this.isEngineRunning = false;

      this.musicMuted = localStorage.getItem(STORAGE_MUSIC_KEY) === 'true';
      this.sfxMuted = localStorage.getItem(STORAGE_SFX_KEY) === 'true';
      this.lastHornKind = null;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.92;
        this.masterGain.connect(this.ctx.destination);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = this.musicMuted ? 0 : 0.24;
        this.musicGain.connect(this.masterGain);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.sfxMuted ? 0 : 0.72;
        this.sfxGain.connect(this.masterGain);
      }

      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    setMusicMuted(muted) {
      this.musicMuted = !!muted;
      localStorage.setItem(STORAGE_MUSIC_KEY, String(this.musicMuted));
      if (this.musicGain && this.ctx) {
        this.musicGain.gain.setTargetAtTime(this.musicMuted ? 0 : 0.24, this.ctx.currentTime, 0.04);
      }
    }

    setSfxMuted(muted) {
      this.sfxMuted = !!muted;
      localStorage.setItem(STORAGE_SFX_KEY, String(this.sfxMuted));
      if (this.sfxGain && this.ctx) {
        this.sfxGain.gain.setTargetAtTime(this.sfxMuted ? 0 : 0.72, this.ctx.currentTime, 0.04);
      }
    }

    toggleMusic() {
      this.init();
      this.setMusicMuted(!this.musicMuted);
      return this.musicMuted;
    }

    toggleSfx() {
      this.init();
      this.setSfxMuted(!this.sfxMuted);
      return this.sfxMuted;
    }

    startEngine() {
      this.init();
      if (!this.ctx || this.isEngineRunning) return;

      const now = this.ctx.currentTime;
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 180;
      this.engineFilter.Q.value = 2.5;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.setValueAtTime(0.001, now);
      this.engineGain.gain.exponentialRampToValueAtTime(0.13, now + 0.35);

      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 46;

      this.engineSubOsc = this.ctx.createOscillator();
      this.engineSubOsc.type = 'triangle';
      this.engineSubOsc.frequency.value = 92;

      this.engineLfo = this.ctx.createOscillator();
      this.engineLfo.type = 'sine';
      this.engineLfo.frequency.value = 14;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 45;
      this.engineLfo.connect(lfoGain);
      lfoGain.connect(this.engineFilter.frequency);

      this.engineOsc.connect(this.engineFilter);
      this.engineSubOsc.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.sfxGain);

      this.engineOsc.start(now);
      this.engineSubOsc.start(now);
      this.engineLfo.start(now);
      this.isEngineRunning = true;
    }

    updateEngineSpeed(speedRatio) {
      if (!this.ctx || !this.isEngineRunning) return;
      const now = this.ctx.currentTime;
      const clamped = Math.max(0, Math.min(1.5, speedRatio));
      const baseFreq = 44 + clamped * 26;
      this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.08);
      this.engineSubOsc.frequency.setTargetAtTime(baseFreq * 2, now, 0.08);
      this.engineLfo.frequency.setTargetAtTime(12 + clamped * 11, now, 0.08);
    }

    stopEngine() {
      if (!this.ctx || !this.isEngineRunning) return;
      const now = this.ctx.currentTime;
      try {
        this.engineGain.gain.setTargetAtTime(0.0001, now, 0.05);
        const osc1 = this.engineOsc;
        const osc2 = this.engineSubOsc;
        const lfo = this.engineLfo;
        setTimeout(() => {
          try { osc1.stop(); osc1.disconnect(); } catch (_) {}
          try { osc2.stop(); osc2.disconnect(); } catch (_) {}
          try { lfo.stop(); lfo.disconnect(); } catch (_) {}
        }, 120);
      } catch (_) {}
      this.isEngineRunning = false;
    }

    playClick() {
      this.init();
      if (!this.ctx || this.sfxMuted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.06);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.08);
    }

    playSwipe() {
      this.init();
      if (!this.ctx || this.sfxMuted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(390, now + 0.08);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.1);
    }

    playCoin() {
      this.init();
      if (!this.ctx || this.sfxMuted) return;
      const now = this.ctx.currentTime;
      const notes = [987.77, 1318.51];
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = now + idx * 0.055;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.22, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.24);
      });
    }

    playCrash() {
      this.init();
      if (!this.ctx || this.sfxMuted) return;
      const now = this.ctx.currentTime;

      const thud = this.ctx.createOscillator();
      const thudGain = this.ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(140, now);
      thud.frequency.exponentialRampToValueAtTime(32, now + 0.35);
      thudGain.gain.setValueAtTime(0.65, now);
      thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      thud.connect(thudGain);
      thudGain.connect(this.sfxGain);
      thud.start(now);
      thud.stop(now + 0.4);

      const bufferSize = Math.floor(this.ctx.sampleRate * 0.32);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.32));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 650;
      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.55, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.sfxGain);
      noise.start(now);
    }

    /**
     * Play one of several distinct Egyptian street horn sounds.
     * @param {'sedan'|'taxi'|'bus'|'truck'|'moto'|'tuktuk'} [category]
     * @param {number} [pan=0] Stereo pan (-1 .. +1)
     * @param {number} [volScale=1] Distance attenuation (0.3 .. 1.0)
     */
    playVehicleHorn(category, pan = 0, volScale = 1) {
      this.init();
      if (!this.ctx || this.sfxMuted) return;

      const stylesByCategory = {
        sedan: ['sedan_double', 'sedan_single'],
        taxi: ['taxi_triplet', 'sedan_double', 'tuktuk_chirp'],
        bus: ['bus_airhorn', 'bus_double_air'],
        truck: ['truck_klaxon', 'bus_airhorn'],
        moto: ['moto_chirp', 'moto_double'],
        tuktuk: ['tuktuk_chirp', 'taxi_triplet']
      };

      const allKinds = [
        'sedan_double',
        'sedan_single',
        'taxi_triplet',
        'bus_airhorn',
        'bus_double_air',
        'truck_klaxon',
        'moto_chirp',
        'moto_double',
        'tuktuk_chirp'
      ];

      let pool = (category && stylesByCategory[category]) ? stylesByCategory[category].slice() : allKinds;
      if (pool.length > 1 && this.lastHornKind) {
        const filtered = pool.filter((k) => k !== this.lastHornKind);
        if (filtered.length > 0) pool = filtered;
      }
      const kind = pool[Math.floor(Math.random() * pool.length)];
      this.lastHornKind = kind;

      const now = this.ctx.currentTime;
      const clampedVol = Math.max(0.25, Math.min(1.0, volScale));
      const clampedPan = Math.max(-0.85, Math.min(0.85, pan));

      let dest = this.sfxGain;
      if (typeof this.ctx.createStereoPanner === 'function') {
        const panner = this.ctx.createStereoPanner();
        panner.pan.setValueAtTime(clampedPan, now);
        panner.connect(this.sfxGain);
        dest = panner;
      }

      if (kind === 'sedan_double') {
        this._hornBlast(dest, now, { freqs: [392, 493.88], dur: 0.11, vol: 0.22 * clampedVol, type: 'sawtooth', filterFreq: 1250 });
        this._hornBlast(dest, now + 0.17, { freqs: [392, 493.88], dur: 0.24, vol: 0.24 * clampedVol, type: 'sawtooth', filterFreq: 1250, drop: 0.97 });
      } else if (kind === 'sedan_single') {
        this._hornBlast(dest, now, { freqs: [349.23, 440], dur: 0.28, vol: 0.23 * clampedVol, type: 'sawtooth', filterFreq: 1120, drop: 0.96 });
      } else if (kind === 'taxi_triplet') {
        this._hornBlast(dest, now, { freqs: [523.25, 659.25], dur: 0.085, vol: 0.20 * clampedVol, type: 'sawtooth', filterFreq: 1550 });
        this._hornBlast(dest, now + 0.13, { freqs: [523.25, 659.25], dur: 0.085, vol: 0.20 * clampedVol, type: 'sawtooth', filterFreq: 1550 });
        this._hornBlast(dest, now + 0.26, { freqs: [587.33, 739.99], dur: 0.20, vol: 0.22 * clampedVol, type: 'sawtooth', filterFreq: 1650, drop: 0.97 });
      } else if (kind === 'bus_airhorn') {
        this._hornBlast(dest, now, { freqs: [138.59, 174.61, 207.65], dur: 0.46, vol: 0.28 * clampedVol, type: 'sawtooth', filterFreq: 720, attack: 0.03, drop: 0.95 });
      } else if (kind === 'bus_double_air') {
        this._hornBlast(dest, now, { freqs: [146.83, 185.00], dur: 0.16, vol: 0.26 * clampedVol, type: 'sawtooth', filterFreq: 760, attack: 0.02 });
        this._hornBlast(dest, now + 0.23, { freqs: [146.83, 185.00], dur: 0.34, vol: 0.28 * clampedVol, type: 'sawtooth', filterFreq: 760, attack: 0.025, drop: 0.95 });
      } else if (kind === 'truck_klaxon') {
        this._hornBlast(dest, now, { freqs: [207.65, 261.63], dur: 0.22, vol: 0.25 * clampedVol, type: 'square', filterFreq: 880, attack: 0.015, drop: 0.94 });
        this._hornBlast(dest, now + 0.28, { freqs: [207.65, 261.63], dur: 0.14, vol: 0.22 * clampedVol, type: 'square', filterFreq: 880, attack: 0.015 });
      } else if (kind === 'moto_chirp') {
        this._hornBlast(dest, now, { freqs: [740], dur: 0.12, vol: 0.17 * clampedVol, type: 'square', filterFreq: 1850, drop: 0.98 });
      } else if (kind === 'moto_double') {
        this._hornBlast(dest, now, { freqs: [698.46], dur: 0.075, vol: 0.16 * clampedVol, type: 'square', filterFreq: 1750 });
        this._hornBlast(dest, now + 0.12, { freqs: [783.99], dur: 0.095, vol: 0.17 * clampedVol, type: 'square', filterFreq: 1850 });
      } else {
        // tuktuk_chirp
        this._hornBlast(dest, now, { freqs: [466.16, 587.33], dur: 0.09, vol: 0.20 * clampedVol, type: 'sawtooth', filterFreq: 1450 });
        this._hornBlast(dest, now + 0.14, { freqs: [466.16, 587.33], dur: 0.16, vol: 0.21 * clampedVol, type: 'sawtooth', filterFreq: 1450, drop: 0.96 });
      }
    }

    /**
     * Play a loud, continuous 2-second multi-vehicle horn chorus when the tuk-tuk flips.
     */
    playCrashHornChorus(durationSec = 2.0) {
      this.init();
      if (!this.ctx || this.sfxMuted) return;

      const now = this.ctx.currentTime;
      const d = Math.max(1.5, durationSec);

      // Sustained overlapping horns from surrounding traffic for ~2 seconds
      this._hornBlast(this.sfxGain, now + 0.02, { freqs: [392, 493.88], dur: 0.65, vol: 0.34, type: 'sawtooth', filterFreq: 1250, drop: 0.97 });
      this._hornBlast(this.sfxGain, now + 0.12, { freqs: [523.25, 659.25], dur: 0.22, vol: 0.30, type: 'sawtooth', filterFreq: 1550 });
      this._hornBlast(this.sfxGain, now + 0.38, { freqs: [523.25, 659.25], dur: 0.36, vol: 0.32, type: 'sawtooth', filterFreq: 1550, drop: 0.98 });
      this._hornBlast(this.sfxGain, now + 0.55, { freqs: [146.83, 185.00], dur: 0.75, vol: 0.36, type: 'sawtooth', filterFreq: 760, attack: 0.02, drop: 0.96 });
      this._hornBlast(this.sfxGain, now + 0.85, { freqs: [349.23, 440], dur: 0.58, vol: 0.33, type: 'sawtooth', filterFreq: 1180, drop: 0.96 });
      this._hornBlast(this.sfxGain, now + 1.15, { freqs: [207.65, 261.63], dur: 0.45, vol: 0.34, type: 'square', filterFreq: 880, attack: 0.015, drop: 0.95 });
      this._hornBlast(this.sfxGain, now + 1.40, { freqs: [392, 493.88], dur: Math.max(0.45, d - 1.40), vol: 0.34, type: 'sawtooth', filterFreq: 1250, drop: 0.95 });
      this._hornBlast(this.sfxGain, now + 1.55, { freqs: [587.33, 739.99], dur: Math.max(0.35, d - 1.55), vol: 0.28, type: 'sawtooth', filterFreq: 1600, drop: 0.96 });
    }

    _hornBlast(dest, startTime, opts) {
      const {
        freqs,
        dur = 0.18,
        vol = 0.22,
        type = 'sawtooth',
        filterFreq = 1200,
        attack = 0.012,
        drop = 1.0
      } = opts;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq, startTime);
      filter.Q.setValueAtTime(1.6, startTime);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(vol, startTime + attack);
      gain.gain.setValueAtTime(vol * 0.92, startTime + Math.max(attack, dur - 0.035));
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

      filter.connect(gain);
      gain.connect(dest);

      const perOscScale = 1 / Math.sqrt(freqs.length);
      freqs.forEach((f) => {
        const osc = this.ctx.createOscillator();
        const oscGain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f, startTime);
        if (drop !== 1.0) {
          osc.frequency.exponentialRampToValueAtTime(f * drop, startTime + dur);
        }
        oscGain.gain.setValueAtTime(perOscScale, startTime);
        osc.connect(oscGain);
        oscGain.connect(filter);
        osc.start(startTime);
        osc.stop(startTime + dur + 0.02);
      });
    }

    startMusic() {
      this.init();
      if (!this.ctx || this.isPlayingMusic) return;
      this.isPlayingMusic = true;
      this.musicStep = 0;

      const oudNotes = [
        293.66, 369.99, 392.00, 440.00, 392.00, 369.99, 311.13, 293.66,
        293.66, 440.00, 466.16, 440.00, 392.00, 369.99, 311.13, 293.66
      ];
      const tablaPattern = ['D', '-', 'T', '-', '-', 'T', 'D', '-', 'T', '-', '-', 'T', 'D', 'T', 'T', '-'];

      const stepMs = 175;
      this.musicTimer = setInterval(() => {
        if (!this.ctx || !this.isPlayingMusic || this.musicMuted) return;
        const now = this.ctx.currentTime;
        const idx = this.musicStep % 16;

        const drum = tablaPattern[idx];
        if (drum === 'D') {
          this._playTablaDoum(now);
        } else if (drum === 'T') {
          this._playTablaTak(now);
        }

        if (idx % 2 === 0 || idx === 7 || idx === 15) {
          this._playOudNote(oudNotes[idx], now);
        }
        this.musicStep++;
      }, stepMs);
    }

    stopMusic() {
      this.isPlayingMusic = false;
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }

    _playTablaDoum(time) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(125, time);
      osc.frequency.exponentialRampToValueAtTime(55, time + 0.14);
      gain.gain.setValueAtTime(0.45, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.17);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(time);
      osc.stop(time + 0.18);
    }

    _playTablaTak(time) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, time);
      osc.frequency.exponentialRampToValueAtTime(220, time + 0.05);
      gain.gain.setValueAtTime(0.22, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(time);
      osc.stop(time + 0.07);
    }

    _playOudNote(freq, time) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, time);
      filter.frequency.exponentialRampToValueAtTime(420, time + 0.25);
      gain.gain.setValueAtTime(0.18, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      osc.start(time);
      osc.stop(time + 0.3);
    }
  }

  global.EgyptAudio = new EgyptAudioEngine();
})(window);
