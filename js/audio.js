/**
 * EgyptAudio: Procedural Web Audio API synthesizer + decoded Egyptian Arabic voice shouts
 * ('وسع يابا!' & 'حاسب يخويا!') + Tuk-Tuk horn, engine, tabla/oud music, and SFX.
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
      this.voiceGain = null;
      this.engineGain = null;
      this.engineOsc = null;
      this.engineSubOsc = null;
      this.engineFilter = null;
      this.engineLfo = null;
      this.musicTimer = null;
      this.musicStep = 0;
      this.isPlayingMusic = false;
      this.isEngineRunning = false;

      this.voiceBuffers = {};
      this.voiceLoading = false;
      this.lastShoutTime = 0;

      this.musicMuted = localStorage.getItem(STORAGE_MUSIC_KEY) === 'true';
      this.sfxMuted = localStorage.getItem(STORAGE_SFX_KEY) === 'true';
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

        this.voiceGain = this.ctx.createGain();
        this.voiceGain.gain.value = this.sfxMuted ? 0 : 1.35;
        this.voiceGain.connect(this.masterGain);

        this._preloadVoices();
      }

      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    async _preloadVoices() {
      if (this.voiceLoading || !this.ctx) return;
      this.voiceLoading = true;
      const clips = {
        wassa: 'assets/audio/wassa_yaba.mp3',
        haseb: 'assets/audio/haseb_yakhouya.mp3'
      };
      for (const [key, url] of Object.entries(clips)) {
        try {
          const resp = await fetch(url);
          if (!resp.ok) continue;
          const arrBuf = await resp.arrayBuffer();
          this.voiceBuffers[key] = await this.ctx.decodeAudioData(arrBuf);
        } catch (_) {
          // Will fallback to HTMLAudioElement if fetch/decode unavailable
        }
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
      if (this.voiceGain && this.ctx) {
        this.voiceGain.gain.setTargetAtTime(this.sfxMuted ? 0 : 1.35, this.ctx.currentTime, 0.04);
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

    playHorn() {
      this.init();
      if (!this.ctx || this.sfxMuted) return;
      const now = this.ctx.currentTime;
      // Classic Egyptian Tuk-Tuk double-honk ("peep-peep!")
      [0, 0.14].forEach((offset) => {
        const osc = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        const t = now + offset;
        osc.type = 'sawtooth';
        osc2.type = 'square';
        osc.frequency.setValueAtTime(495, t);
        osc2.frequency.setValueAtTime(622, t);
        filter.type = 'bandpass';
        filter.frequency.value = 1150;
        filter.Q.value = 2.0;
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.26, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
        osc.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc2.start(t);
        osc.stop(t + 0.12);
        osc2.stop(t + 0.12);
      });
    }

    playDriverShout(variant) {
      this.init();
      if (this.sfxMuted) return;

      const nowMs = performance.now();
      if (nowMs - this.lastShoutTime < 1900) return;
      this.lastShoutTime = nowMs;

      // Play quick horn right before shouting
      this.playHorn();

      const key = variant === 'haseb' ? 'haseb' : 'wassa';
      const buf = this.voiceBuffers[key];

      if (this.ctx && buf) {
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        // Slight energetic pitch boost so it sounds urgent/shouting
        src.playbackRate.value = 1.04;
        src.connect(this.voiceGain);
        src.start(this.ctx.currentTime + 0.08);
      } else {
        // Fallback to HTML5 Audio or Web Speech API
        try {
          const url = key === 'haseb' ? 'assets/audio/haseb_yakhouya.mp3' : 'assets/audio/wassa_yaba.mp3';
          const el = new Audio(url);
          el.volume = 1.0;
          el.play().catch(() => {});
        } catch (_) {}
      }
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
