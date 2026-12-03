/**
 * EgyptUI: Manages Arabic RTL HTML overlays, HUD counters,
 * settings toggles, and localStorage high-score persistence.
 */
(function (global) {
  const { GAME_CONFIG, toArabicNumerals, formatArabicTime } = global.EgyptConfig;

  class EgyptUIController {
    constructor() {
      this.els = {
        loading: document.getElementById('loading-screen'),
        loadingBar: document.getElementById('loading-bar-fill'),
        hud: document.getElementById('hud'),
        hudScoreBadge: document.getElementById('hud-score-badge'),
        hudCoins: document.getElementById('hud-coins'),
        hudTimer: document.getElementById('hud-timer'),
        hudDistance: document.getElementById('hud-distance'),
        hudScore: document.getElementById('hud-score'),
        btnHudMusic: document.getElementById('btn-hud-music'),
        btnHudPause: document.getElementById('btn-hud-pause'),

        screenMenu: document.getElementById('screen-menu'),
        menuHeroImg: document.getElementById('menu-hero-img'),
        menuSkinPlate: document.getElementById('menu-skin-plate'),
        tuktukPicker: document.getElementById('tuktuk-picker'),
        menuHighscore: document.getElementById('menu-highscore'),
        btnPlay: document.getElementById('btn-play'),
        btnOpenSettings: document.getElementById('btn-open-settings'),

        screenSettings: document.getElementById('screen-settings'),
        btnToggleMusic: document.getElementById('btn-toggle-music'),
        btnToggleSfx: document.getElementById('btn-toggle-sfx'),
        btnCloseSettings: document.getElementById('btn-close-settings'),

        screenPause: document.getElementById('screen-pause'),
        btnResume: document.getElementById('btn-resume'),
        btnPauseSettings: document.getElementById('btn-pause-settings'),
        btnPauseMenu: document.getElementById('btn-pause-menu'),

        screenGameOver: document.getElementById('screen-gameover'),
        gameoverNewRecord: document.getElementById('gameover-new-record'),
        gameoverReason: document.getElementById('gameover-reason'),
        gameoverScore: document.getElementById('gameover-score'),
        gameoverCoins: document.getElementById('gameover-coins'),
        gameoverBest: document.getElementById('gameover-best'),
        btnRestart: document.getElementById('btn-restart'),
        btnGameOverMenu: document.getElementById('btn-gameover-menu')
      };

      this.settingsReturnScreen = 'menu';
      this.callbacks = {
        onStart: null,
        onPause: null,
        onResume: null,
        onRestart: null,
        onReturnMenu: null,
        onMoveLeft: null,
        onMoveRight: null,
        onSelectSkin: null
      };

      const skins = GAME_CONFIG.PLAYER_TUKTUK_SKINS || [];
      const savedSkin = localStorage.getItem(GAME_CONFIG.STORAGE_TUKTUK_SKIN);
      this.selectedSkin = skins.some((s) => s.key === savedSkin) ? savedSkin : (skins[0] ? skins[0].key : 'player_tuktuk_1');

      this._renderSkinPicker();
      this._bindEvents();
      this.syncAudioUI();
      this.syncHighScoreUI();
      this.syncSkinUI();
    }

    getSelectedSkin() {
      return this.selectedSkin;
    }

    selectSkin(skinKey) {
      const skins = GAME_CONFIG.PLAYER_TUKTUK_SKINS || [];
      if (!skins.some((s) => s.key === skinKey)) return;
      this.selectedSkin = skinKey;
      localStorage.setItem(GAME_CONFIG.STORAGE_TUKTUK_SKIN, skinKey);
      this.syncSkinUI();
      if (this.callbacks.onSelectSkin) {
        this.callbacks.onSelectSkin(skinKey);
      }
    }

    _renderSkinPicker() {
      const container = this.els.tuktukPicker;
      if (!container) return;
      const skins = GAME_CONFIG.PLAYER_TUKTUK_SKINS || [];
      container.innerHTML = '';
      skins.forEach((skin, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tuktuk-option';
        btn.dataset.skinKey = skin.key;
        btn.title = skin.plate;
        btn.setAttribute('aria-label', `توك توك ${idx + 1} - ${skin.plate}`);
        const img = document.createElement('img');
        img.src = skin.img;
        img.alt = skin.plate;
        btn.appendChild(img);
        btn.addEventListener('click', () => {
          global.EgyptAudio.playClick();
          this.selectSkin(skin.key);
        });
        container.appendChild(btn);
      });
    }

    syncSkinUI() {
      const skins = GAME_CONFIG.PLAYER_TUKTUK_SKINS || [];
      const active = skins.find((s) => s.key === this.selectedSkin) || skins[0];
      if (!active) return;
      if (this.els.menuHeroImg) {
        this.els.menuHeroImg.src = active.img;
      }
      if (this.els.menuSkinPlate) {
        this.els.menuSkinPlate.textContent = `اللوحة: ${active.plate}`;
      }
      if (this.els.tuktukPicker) {
        const buttons = this.els.tuktukPicker.querySelectorAll('.tuktuk-option');
        buttons.forEach((b) => {
          const isSelected = b.dataset.skinKey === active.key;
          b.classList.toggle('active', isSelected);
          b.setAttribute('aria-checked', isSelected ? 'true' : 'false');
        });
      }
    }

    setCallbacks(cbs) {
      Object.assign(this.callbacks, cbs);
    }

    getHighScore() {
      const val = parseInt(localStorage.getItem(GAME_CONFIG.STORAGE_HIGHSCORE) || '0', 10);
      return Number.isFinite(val) ? val : 0;
    }

    saveHighScore(score) {
      const best = this.getHighScore();
      if (score > best) {
        localStorage.setItem(GAME_CONFIG.STORAGE_HIGHSCORE, String(Math.floor(score)));
        return true;
      }
      return false;
    }

    syncHighScoreUI() {
      const best = this.getHighScore();
      this.els.menuHighscore.textContent = toArabicNumerals(best);
      this.els.gameoverBest.textContent = toArabicNumerals(best);
    }

    setLoadingProgress(p) {
      this.els.loadingBar.style.width = `${Math.round(p * 100)}%`;
    }

    hideLoading() {
      this.els.loading.classList.add('hidden');
    }

    showScreen(name) {
      const {
        hud, hudScoreBadge,
        screenMenu, screenSettings, screenPause, screenGameOver
      } = this.els;

      screenMenu.classList.add('hidden');
      screenSettings.classList.add('hidden');
      screenPause.classList.add('hidden');
      screenGameOver.classList.add('hidden');

      if (name === 'gameplay') {
        hud.classList.remove('hidden');
        hudScoreBadge.classList.remove('hidden');
      } else {
        if (name === 'menu') {
          hud.classList.add('hidden');
          hudScoreBadge.classList.add('hidden');
          this.syncHighScoreUI();
          screenMenu.classList.remove('hidden');
        } else if (name === 'settings') {
          screenSettings.classList.remove('hidden');
        } else if (name === 'pause') {
          screenPause.classList.remove('hidden');
        } else if (name === 'gameover') {
          hud.classList.add('hidden');
          hudScoreBadge.classList.add('hidden');
          screenGameOver.classList.remove('hidden');
        }
      }
    }

    updateHUD({ coins, elapsedSec, distance, score }) {
      this.els.hudCoins.textContent = toArabicNumerals(coins);
      this.els.hudTimer.textContent = formatArabicTime(elapsedSec);
      this.els.hudDistance.textContent = toArabicNumerals(distance);
      this.els.hudScore.textContent = toArabicNumerals(score);
    }

    showGameOver({ score, coins, isNewRecord, reason }) {
      this.syncHighScoreUI();
      this.els.gameoverScore.textContent = toArabicNumerals(score);
      this.els.gameoverCoins.textContent = toArabicNumerals(coins);
      this.els.gameoverBest.textContent = toArabicNumerals(this.getHighScore());
      this.els.gameoverReason.textContent = reason || 'اصطدمت بعائق في الطريق';
      this.els.gameoverNewRecord.classList.toggle('hidden', !isNewRecord);
      this.showScreen('gameover');
    }

    syncAudioUI() {
      const musicMuted = global.EgyptAudio.musicMuted;
      const sfxMuted = global.EgyptAudio.sfxMuted;

      this.els.btnHudMusic.classList.toggle('muted', musicMuted);
      this.els.btnToggleMusic.textContent = musicMuted ? 'صامت' : 'مفعل';
      this.els.btnToggleMusic.classList.toggle('off', musicMuted);

      this.els.btnToggleSfx.textContent = sfxMuted ? 'صامت' : 'مفعل';
      this.els.btnToggleSfx.classList.toggle('off', sfxMuted);
    }

    _bindEvents() {
      const audio = global.EgyptAudio;

      this.els.btnPlay.addEventListener('click', () => {
        audio.playClick();
        if (this.callbacks.onStart) this.callbacks.onStart();
      });

      this.els.btnOpenSettings.addEventListener('click', () => {
        audio.playClick();
        this.settingsReturnScreen = 'menu';
        this.syncAudioUI();
        this.showScreen('settings');
      });

      this.els.btnPauseSettings.addEventListener('click', () => {
        audio.playClick();
        this.settingsReturnScreen = 'pause';
        this.syncAudioUI();
        this.showScreen('settings');
      });

      this.els.btnCloseSettings.addEventListener('click', () => {
        audio.playClick();
        this.showScreen(this.settingsReturnScreen);
      });

      this.els.btnToggleMusic.addEventListener('click', () => {
        audio.toggleMusic();
        audio.playClick();
        this.syncAudioUI();
      });

      this.els.btnHudMusic.addEventListener('click', () => {
        audio.toggleMusic();
        audio.playClick();
        this.syncAudioUI();
      });

      this.els.btnToggleSfx.addEventListener('click', () => {
        audio.toggleSfx();
        audio.playClick();
        this.syncAudioUI();
      });

      this.els.btnHudPause.addEventListener('click', () => {
        audio.playClick();
        if (this.callbacks.onPause) this.callbacks.onPause();
      });

      this.els.btnResume.addEventListener('click', () => {
        audio.playClick();
        if (this.callbacks.onResume) this.callbacks.onResume();
      });

      this.els.btnPauseMenu.addEventListener('click', () => {
        audio.playClick();
        if (this.callbacks.onReturnMenu) this.callbacks.onReturnMenu();
      });

      this.els.btnRestart.addEventListener('click', () => {
        audio.playClick();
        if (this.callbacks.onRestart) this.callbacks.onRestart();
      });

      this.els.btnGameOverMenu.addEventListener('click', () => {
        audio.playClick();
        if (this.callbacks.onReturnMenu) this.callbacks.onReturnMenu();
      });
    }
  }

  global.EgyptUI = new EgyptUIController();
})(window);
