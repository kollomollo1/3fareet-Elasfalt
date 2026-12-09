/**
 * GameScene: High-FPS 2.5D Egyptian Village Endless Runner.
 * - Rural dirt/gravel roadside surroundings, varied shops/kiosks, and Egyptian villagers
 * - Diverse Egyptian vehicles (taxis, sedans, SUV, microbus, pickup truck, buses)
 * - Tap anywhere left/right half of screen + keyboard controls
 * - Mathematically guaranteed escape route on every spawn wave
 */
class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
    this.state = 'menu'; // 'menu' | 'playing' | 'paused' | 'gameover'
  }

  create() {
    const { GAME_CONFIG } = window.EgyptConfig;
    this.cfg = GAME_CONFIG;
    this.W = GAME_CONFIG.WIDTH;
    this.H = GAME_CONFIG.HEIGHT;
    this.centerX = this.W * 0.5;

    // 1. Pre-baked perspective rural street base + dynamic overlay
    this._createStreetLayers();

    // 2. Initialize Object Pools
    this._initSceneryPool();
    this._initPebblePool();
    this._initCoinPool();
    this._initTrafficPool();
    this._initFxPool();

    // 3. Player Tuk-Tuk + contact shadow
    this._createPlayer();

    // 4. Input bindings (Tap left/right half of screen + Keyboard)
    this._setupInput();

    // 5. Initial ambient street population for Menu preview
    this._resetWorldState();
    this._prepopulateScenery();
    this.state = 'menu';
    this.speed = 0.14;
  }

  /* =========================================================
   * PERSPECTIVE MATH
   * ========================================================= */
  zToY(z) {
    const topY = this.cfg.ROAD_TOP_Y;
    const botY = this.cfg.ROAD_BOTTOM_Y;
    const clamped = Math.max(-0.2, Math.min(1.3, z));
    const p = clamped >= 0 ? Math.pow(clamped, 1.28) : -Math.pow(-clamped, 1.28);
    return topY + (botY - topY) * p;
  }

  yToT(y) {
    return (y - this.cfg.ROAD_TOP_Y) / (this.cfg.ROAD_BOTTOM_Y - this.cfg.ROAD_TOP_Y);
  }

  roadHalfWidthAtY(y) {
    const t = this.yToT(y);
    return this.cfg.ROAD_TOP_HALF_W + (this.cfg.ROAD_BOTTOM_HALF_W - this.cfg.ROAD_TOP_HALF_W) * t;
  }

  curbWidthAtY(y) {
    const t = this.yToT(y);
    return this.cfg.CURB_TOP_W + (this.cfg.CURB_BOTTOM_W - this.cfg.CURB_TOP_W) * t;
  }

  scaleAtY(y) {
    const t = this.yToT(y);
    return Math.max(0.38, 0.46 + 0.64 * t);
  }

  laneXAtY(laneIdx, y) {
    const halfW = this.roadHalfWidthAtY(y);
    return this.centerX + halfW * this.cfg.LANE_FACTORS[laneIdx];
  }

  /* =========================================================
   * RURAL VILLAGE STREET & DIRT EARTH LAYERS
   * ========================================================= */
  _createStreetLayers() {
    const texKey = 'street_base_baked_village';
    if (!this.textures.exists(texKey)) {
      const canvasTex = this.textures.createCanvas(texKey, this.W, this.H);
      const ctx = canvasTex.getContext();

      const dirtSrc = this.textures.get('village_dirt').getSourceImage();
      const rdSrc = this.textures.get('road_asphalt').getSourceImage();

      ctx.fillStyle = '#b9966b';
      ctx.fillRect(0, 0, this.W, this.H);

      if (dirtSrc) {
        ctx.save();
        ctx.globalAlpha = 0.88;
        const pat = ctx.createPattern(dirtSrc, 'repeat');
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, this.W, this.H);
        ctx.restore();
      }

      const topY = this.cfg.ROAD_TOP_Y;
      const botY = this.cfg.ROAD_BOTTOM_Y;
      const topHW = this.cfg.ROAD_TOP_HALF_W;
      const botHW = this.cfg.ROAD_BOTTOM_HALF_W;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(this.centerX - topHW - 14, topY);
      ctx.lineTo(this.centerX + topHW + 14, topY);
      ctx.lineTo(this.centerX + botHW + 28, botY);
      ctx.lineTo(this.centerX - botHW - 28, botY);
      ctx.closePath();
      ctx.fillStyle = 'rgba(176, 144, 102, 0.55)';
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(this.centerX - topHW, topY);
      ctx.lineTo(this.centerX + topHW, topY);
      ctx.lineTo(this.centerX + botHW, botY);
      ctx.lineTo(this.centerX - botHW, botY);
      ctx.closePath();
      ctx.clip();

      ctx.fillStyle = '#5c554b';
      ctx.fillRect(0, 0, this.W, this.H);

      if (rdSrc) {
        ctx.globalAlpha = 0.52;
        const rdPat = ctx.createPattern(rdSrc, 'repeat');
        ctx.fillStyle = rdPat;
        ctx.fillRect(0, 0, this.W, this.H);
      }

      const dustGrad = ctx.createLinearGradient(this.centerX - botHW, 0, this.centerX + botHW, 0);
      dustGrad.addColorStop(0, 'rgba(182, 149, 106, 0.72)');
      dustGrad.addColorStop(0.09, 'rgba(165, 134, 96, 0.22)');
      dustGrad.addColorStop(0.22, 'rgba(40, 32, 24, 0.06)');
      dustGrad.addColorStop(0.5, 'rgba(255, 228, 180, 0.10)');
      dustGrad.addColorStop(0.78, 'rgba(40, 32, 24, 0.06)');
      dustGrad.addColorStop(0.91, 'rgba(165, 134, 96, 0.22)');
      dustGrad.addColorStop(1, 'rgba(182, 149, 106, 0.72)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = dustGrad;
      ctx.fillRect(0, 0, this.W, this.H);

      ctx.strokeStyle = 'rgba(34, 28, 22, 0.12)';
      ctx.lineWidth = 14;
      for (const lf of this.cfg.LANE_FACTORS) {
        ctx.beginPath();
        ctx.moveTo(this.centerX + topHW * lf, topY);
        ctx.lineTo(this.centerX + botHW * lf, botY);
        ctx.stroke();
      }
      ctx.restore();

      canvasTex.refresh();
    }

    this.streetBase = this.add.image(this.centerX, this.H * 0.5, texKey).setDepth(1);
    this.roadOverlayGfx = this.add.graphics().setDepth(3);

    const haze = this.add.graphics().setDepth(4);
    haze.fillGradientStyle(0xe5c79e, 0xe5c79e, 0xe5c79e, 0xe5c79e, 0.36, 0.36, 0, 0);
    haze.fillRect(0, 0, this.W, 95);
  }

  _drawScrollingStreet(scrollPhase) {
    const g = this.roadOverlayGfx;
    g.clear();

    const numBlocks = 12;
    const blockSpan = 1 / numBlocks;
    const phaseFrac = (scrollPhase * numBlocks) % 1;

    for (let i = -1; i <= numBlocks; i++) {
      const d0 = (i + phaseFrac) * blockSpan;
      const d1 = d0 + blockSpan;
      if (d1 <= 0 || d0 >= 1.05) continue;

      const y0 = this.zToY(Math.max(0, d0));
      const y1 = this.zToY(Math.min(1.04, d1));
      if (y1 <= y0) continue;

      const hw0 = this.roadHalfWidthAtY(y0);
      const hw1 = this.roadHalfWidthAtY(y1);
      const cw0 = this.curbWidthAtY(y0);
      const cw1 = this.curbWidthAtY(y1);

      const worldIdx = Math.floor(scrollPhase * numBlocks) - i;
      const isBlack = (((worldIdx % 2) + 2) % 2) === 0;
      if (isBlack) {
        g.fillStyle(0x2c251d, 0.04);
        g.beginPath();
        g.moveTo(this.centerX - hw0, y0);
        g.lineTo(this.centerX + hw0, y0);
        g.lineTo(this.centerX + hw1, y1);
        g.lineTo(this.centerX - hw1, y1);
        g.closePath();
        g.fillPath();

        g.fillStyle(0x7c5e3c, 0.055);
        g.beginPath();
        g.moveTo(0, y0);
        g.lineTo(this.centerX - hw0 - cw0 * 0.8, y0);
        g.lineTo(this.centerX - hw1 - cw1 * 0.8, y1);
        g.lineTo(0, y1);
        g.closePath();
        g.fillPath();

        g.beginPath();
        g.moveTo(this.centerX + hw0 + cw0 * 0.8, y0);
        g.lineTo(this.W, y0);
        g.lineTo(this.W, y1);
        g.lineTo(this.centerX + hw1 + cw1 * 0.8, y1);
        g.closePath();
        g.fillPath();
      }

      // Subtle curb ground shadow outside the painted blocks
      g.fillStyle(0x24180c, 0.28);
      g.beginPath();
      g.moveTo(this.centerX - hw0 - cw0 * 1.05, y0);
      g.lineTo(this.centerX - hw0 - cw0 * 0.8, y0);
      g.lineTo(this.centerX - hw1 - cw1 * 0.8, y1);
      g.lineTo(this.centerX - hw1 - cw1 * 1.05, y1);
      g.closePath();
      g.fillPath();

      g.beginPath();
      g.moveTo(this.centerX + hw0 + cw0 * 0.8, y0);
      g.lineTo(this.centerX + hw0 + cw0 * 1.05, y0);
      g.lineTo(this.centerX + hw1 + cw1 * 1.05, y1);
      g.lineTo(this.centerX + hw1 + cw1 * 0.8, y1);
      g.closePath();
      g.fillPath();

      // Alternating black and white painted roadside curbs
      const curbColor = isBlack ? 0x1b1b1d : 0xf3f1eb;
      g.fillStyle(curbColor, 0.96);

      // Left curb
      g.beginPath();
      g.moveTo(this.centerX - hw0 - cw0 * 0.85, y0);
      g.lineTo(this.centerX - hw0 + 2, y0);
      g.lineTo(this.centerX - hw1 + 3, y1);
      g.lineTo(this.centerX - hw1 - cw1 * 0.85, y1);
      g.closePath();
      g.fillPath();

      // Right curb
      g.beginPath();
      g.moveTo(this.centerX + hw0 - 2, y0);
      g.lineTo(this.centerX + hw0 + cw0 * 0.85, y0);
      g.lineTo(this.centerX + hw1 + cw1 * 0.85, y1);
      g.lineTo(this.centerX + hw1 - 3, y1);
      g.closePath();
      g.fillPath();

      // Inner curb face bevel for 3D depth along the asphalt edge
      g.fillStyle(isBlack ? 0x0d0d0f : 0xc9c4ba, 0.85);
      g.beginPath();
      g.moveTo(this.centerX - hw0 - 1, y0);
      g.lineTo(this.centerX - hw0 + 2, y0);
      g.lineTo(this.centerX - hw1 + 3, y1);
      g.lineTo(this.centerX - hw1 - 2, y1);
      g.closePath();
      g.fillPath();

      g.beginPath();
      g.moveTo(this.centerX + hw0 - 2, y0);
      g.lineTo(this.centerX + hw0 + 1, y0);
      g.lineTo(this.centerX + hw1 + 2, y1);
      g.lineTo(this.centerX + hw1 - 3, y1);
      g.closePath();
      g.fillPath();
    }
  }

  /* =========================================================
   * OBJECT POOLS
   * ========================================================= */
  _initSceneryPool() {
    this.sceneryPool = [];
    for (let i = 0; i < 36; i++) {
      const shadow = this.add.ellipse(0, 0, 72, 26, 0x26180c, 0.26).setVisible(false).setDepth(9);
      const sprite = this.add.image(0, 0, 'lamp').setOrigin(0.5, 0.92).setVisible(false).setDepth(10);
      this.sceneryPool.push({
        active: false,
        z: 0,
        side: -1,
        offsetFromCurb: 34,
        baseScale: 0.42,
        kind: 'lamp',
        sprite,
        shadow
      });
    }
  }

  _initPebblePool() {
    this.pebblePool = [];
    for (let i = 0; i < 18; i++) {
      const sprite = this.add.image(0, 0, 'pebbles').setOrigin(0.5, 0.6).setVisible(false).setDepth(6);
      this.pebblePool.push({
        active: false,
        z: 0,
        side: i % 2 === 0 ? -1 : 1,
        offset: 12 + (i % 5) * 14,
        baseScale: 0.42,
        sprite
      });
    }
  }

  _initCoinPool() {
    this.coinPool = [];
    for (let i = 0; i < 48; i++) {
      const shadow = this.add.ellipse(0, 0, 30, 12, 0x120c06, 0.32).setVisible(false).setDepth(14);
      const sprite = this.add.image(0, 0, 'coin_egp').setOrigin(0.5, 0.5).setVisible(false).setDepth(15);
      this.coinPool.push({
        active: false,
        z: 0,
        lane: 1,
        phase: i * 0.45,
        sprite,
        shadow
      });
    }
  }

  _initTrafficPool() {
    this.trafficPool = [];
    for (let i = 0; i < 18; i++) {
      const shadow = this.add.ellipse(0, 0, 108, 36, 0x120c06, 0.42).setVisible(false).setDepth(28);
      const sprite = this.add.image(0, 0, 'taxi_white').setOrigin(0.5, 0.88).setVisible(false).setDepth(29);
      this.trafficPool.push({
        active: false,
        type: 'taxi_white',
        z: 0,
        lane: 1,
        driveFactor: 0.46,
        baseScale: 0.46,
        sprite,
        shadow
      });
    }
    this.vehicleBag = [];
    this.oncomingBag = [];
    this.lastVehicleType = null;
    this.lastOncomingType = null;
  }

  _initFxPool() {
    this.fxPool = [];
    for (let i = 0; i < 28; i++) {
      const circle = this.add.circle(0, 0, 6, 0xffd754, 1).setVisible(false).setDepth(95);
      this.fxPool.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 0.4,
        node: circle
      });
    }
  }

  /* =========================================================
   * PLAYER TUK-TUK
   * ========================================================= */
  _applyPlayerScale() {
    // Scaled to fit 4-lane two-way road cleanly
    const desiredH = 136;
    this.playerBaseScale = desiredH / Math.max(1, this.player.height);
    this.player.setScale(this.playerBaseScale);
  }

  _createPlayer() {
    const startY = this.zToY(this.cfg.PLAYER_Z);
    const startX = this.laneXAtY(2, startY);
    const initialSkin = (window.EgyptUI && window.EgyptUI.getSelectedSkin()) || 'player_tuktuk_4';

    this.playerShadow = this.add.ellipse(startX, startY + 14, 86, 30, 0x110b06, 0.46).setDepth(78);
    this.player = this.add.image(startX, startY, initialSkin).setOrigin(0.5, 0.78).setDepth(80);
    this._applyPlayerScale();

    this.currentLane = 2;
    this.playerX = startX;
    this.playerTargetX = startX;
    this.playerTilt = 0;
  }

  setPlayerSkin(skinKey) {
    if (!this.player || !this.textures.exists(skinKey)) return;
    this.player.setTexture(skinKey);
    this._applyPlayerScale();
  }

  /* =========================================================
   * INPUT (HOLD LEFT/RIGHT SCREEN HALF + KEYBOARD)
   * ========================================================= */
  _setupInput() {
    this.pointerHoldDir = 0;
    this.activePointerId = null;

    this.input.on('pointerdown', (pointer) => {
      if (this.state !== 'playing') return;
      // Ignore taps inside the very top HUD bar
      if (pointer.y < 85) return;
      this.activePointerId = pointer.id;
      const dir = pointer.x < this.W * 0.5 ? -1 : 1;
      if (this.pointerHoldDir !== dir) {
        window.EgyptAudio.playSwipe();
        const py = this.zToY(this.cfg.PLAYER_Z);
        this._spawnBurst(this.playerX, py + 6, 4, 0xcab08d, 50);
      }
      this.pointerHoldDir = dir;
    });

    this.input.on('pointermove', (pointer) => {
      if (this.state !== 'playing') return;
      if (this.activePointerId === pointer.id && pointer.isDown) {
        this.pointerHoldDir = pointer.x < this.W * 0.5 ? -1 : 1;
      }
    });

    const releasePointer = (pointer) => {
      if (this.activePointerId === pointer.id || !pointer.isDown) {
        this.pointerHoldDir = 0;
        this.activePointerId = null;
      }
    };
    this.input.on('pointerup', releasePointer);
    this.input.on('pointerupoutside', releasePointer);
    this.input.on('gameout', () => {
      this.pointerHoldDir = 0;
      this.activePointerId = null;
    });

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.input.keyboard.on('keydown-ESC', () => {
      if (this.state === 'playing') this.pauseRun();
      else if (this.state === 'paused') this.resumeRun();
    });
  }

  moveLane(dir) {
    if (this.state !== 'playing') return;
    const py = this.zToY(this.cfg.PLAYER_Z);
    const roadHW = this.roadHalfWidthAtY(py);
    const minX = this.centerX - roadHW * 0.76;
    const maxX = this.centerX + roadHW * 0.76;
    const step = (maxX - minX) * 0.45;
    this.playerX = Phaser.Math.Clamp(this.playerX + dir * step, minX, maxX);
    this.playerTargetX = this.playerX;
    window.EgyptAudio.playSwipe();
    this._spawnBurst(this.playerX, py + 6, 4, 0xcab08d, 50);
  }

  /* =========================================================
   * GAME LIFECYCLE
   * ========================================================= */
  _resetWorldState() {
    this.scrollPhase = 0;
    this.speed = this.cfg.START_SPEED;
    this.elapsedSec = 0;
    this.distanceMeters = 0;
    this.coinsCollected = 0;
    this.score = 0;
    this.trafficTimer = 1.15;
    this.vehicleBag = [];
    this.oncomingBag = [];
    this.lastVehicleType = null;
    this.lastOncomingType = null;
    this.hornTimer = 2.6 + Math.random() * 2.2;
    this.coinTimer = 0.35;
    this.sceneryTimer = 0.05;
    this.scenerySideToggle = -1;
    this.exhaustTimer = 0;
    this.hudSyncTimer = 0;

    this.currentLane = 2;
    const py = this.zToY(this.cfg.PLAYER_Z);
    this.playerX = this.laneXAtY(2, py);
    this.playerTargetX = this.playerX;
    this.playerTilt = 0;
    this.steerHoldTime = 0;
    this.recoilVx = 0;
    this.recoilLockTimer = 0;
    this.bumpSlowFactor = 1.0;
    this.pointerHoldDir = 0;
    this.activePointerId = null;
    this.bumpCooldown = 0;
    this.crash = null;
    this.hitVehicleCrash = null;
    if (this.crashMenuTimer) {
      this.crashMenuTimer.remove(false);
      this.crashMenuTimer = null;
    }
    this.player.setOrigin(0.5, 0.78);
    this.player.setPosition(this.playerX, py);
    this.player.setRotation(0);
    this.player.setScale(this.playerBaseScale);
    this.player.setAlpha(1);
    this.player.clearTint();
    this.playerShadow.setScale(1, 1).setAlpha(0.46);

    for (const c of this.coinPool) {
      c.active = false;
      c.sprite.setVisible(false);
      c.shadow.setVisible(false);
    }
    for (const v of this.trafficPool) {
      v.active = false;
      v.sprite.setRotation(0).setVisible(false);
      v.shadow.setAlpha(0.42).setVisible(false);
    }
    for (const s of this.sceneryPool) {
      s.active = false;
      s.sprite.setVisible(false);
      s.shadow.setVisible(false);
    }
    for (const p of this.pebblePool) {
      p.active = false;
      p.sprite.setVisible(false);
    }
    for (const f of this.fxPool) {
      f.active = false;
      f.node.setVisible(false);
    }
  }

  _prepopulateScenery() {
    this._spawnSceneryProp(-1, 0.08, 'kiosk_snacks');
    this._spawnSceneryProp(1, 0.14, 'sign_highway');
    this._spawnSceneryProp(-1, 0.26, 'villagers_galabiya_abaya');
    this._spawnSceneryProp(1, 0.34, 'shop_cafe');
    this._spawnSceneryProp(-1, 0.46, 'signpost');
    this._spawnSceneryProp(1, 0.56, 'villagers_women_kids');
    this._spawnSceneryProp(-1, 0.68, 'shop_grocery');
    this._spawnSceneryProp(1, 0.78, 'sign_slow');

    for (let i = 0; i < 10; i++) {
      this._spawnPebbleCluster(i % 2 === 0 ? -1 : 1, 0.06 + i * 0.095);
    }
  }

  _spawnPebbleCluster(side, startZ) {
    const slot = this.pebblePool.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.z = startZ;
    slot.side = side;
    slot.offset = 28 + Math.random() * 64;
    slot.baseScale = 0.32 + Math.random() * 0.24;
    slot.sprite.setFlipX(Math.random() < 0.5);
    slot.sprite.setVisible(true);
  }

  startNewRun() {
    this._resetWorldState();
    this._prepopulateScenery();
    this.state = 'playing';

    window.EgyptUI.showScreen('gameplay');
    window.EgyptUI.updateHUD({ coins: 0, elapsedSec: 0 });
    window.EgyptAudio.startMusic();
    window.EgyptAudio.startEngine();
  }

  pauseRun() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.pointerHoldDir = 0;
    this.activePointerId = null;
    window.EgyptAudio.stopEngine();
    window.EgyptUI.showScreen('pause');
  }

  resumeRun() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    window.EgyptUI.showScreen('gameplay');
    window.EgyptAudio.startEngine();
  }

  returnToMenu() {
    this._resetWorldState();
    this._prepopulateScenery();
    this.state = 'menu';
    this.speed = 0.14;
    window.EgyptAudio.stopEngine();
    window.EgyptAudio.stopMusic();
    window.EgyptUI.showScreen('menu');
  }

  _triggerGameOver(hitVehicle, hitX) {
    if (this.state !== 'playing') return;
    this.state = 'crashing';
    const hitType = typeof hitVehicle === 'string' ? hitVehicle : hitVehicle && hitVehicle.type;
    window.EgyptAudio.stopEngine();
    window.EgyptAudio.playCrash();
    const hitPan = typeof hitX === 'number' ? Phaser.Math.Clamp((hitX - this.centerX) / (this.W * 0.4), -0.85, 0.85) : 0;
    window.EgyptAudio.playVehicleHorn(this._hornCategoryForType(hitType), hitPan, 1.0);

    const speedRatio = Phaser.Math.Clamp(
      (this.speed - this.cfg.START_SPEED) / (this.cfg.MAX_SPEED - this.cfg.START_SPEED),
      0,
      1
    );
    const isHighSpeedCrash = speedRatio >= 0.18;

    const py = this.zToY(this.cfg.PLAYER_Z);
    if (isHighSpeedCrash) {
      this.cameras.main.shake(240, 0.011);
      this._spawnBurst(this.playerX, py - 12, 16, 0xf2b738, 145);
      this._spawnBurst(this.playerX, py - 12, 12, 0x8f7a62, 110);
      window.EgyptAudio.playCrashHornChorus(2.0);
    } else {
      this.cameras.main.shake(150, 0.006);
      this._spawnBurst(this.playerX, py - 10, 8, 0xf2b738, 95);
      this._spawnBurst(this.playerX, py - 10, 6, 0x8f7a62, 75);
    }

    // Switch origin to center of mass so flips/tumbles look physically natural
    const offsetCenterY = this.player.displayHeight * (0.78 - 0.5);
    const centerGroundY = py - offsetCenterY;
    this.player.setOrigin(0.5, 0.5);
    this.player.setPosition(this.playerX, centerGroundY);

    // Bounce laterally away from impact (or toward road center if near edges)
    let dir = 1;
    if (typeof hitX === 'number' && Math.abs(this.playerX - hitX) > 6) {
      dir = this.playerX >= hitX ? 1 : -1;
    } else {
      dir = this.playerX >= this.centerX ? -1 : 1;
    }

    this.crash = {
      t: 0,
      willFlip: isHighSpeedCrash,
      duration: isHighSpeedCrash ? 1.38 : 0.92,
      x: this.playerX,
      groundY: centerGroundY,
      shadowGroundY: py + 14,
      height: 0,
      vx: isHighSpeedCrash ? dir * (115 + Math.random() * 35) : dir * (68 + Math.random() * 24),
      vh: isHighSpeedCrash ? 560 : 0,
      gravity: 1380,
      angle: this.playerTilt,
      targetTilt: dir * (0.14 + Math.random() * 0.08),
      angVel: isHighSpeedCrash ? dir * 9.8 : 0,
      bounces: 0,
      curbMinX: 90,
      curbMaxX: this.W - 90
    };

    const finalScore = Math.floor(this.score);
    const isNewRecord = window.EgyptUI.saveHighScore(finalScore);

    const cleanType = hitType ? hitType.replace(/^(front_|oncoming_|right_|left_v2_|left_)/, '') : '';
    const shouldOpponentFlip =
      cleanType.startsWith('moto_') ||
      cleanType.startsWith('tuktuk_') ||
      cleanType.startsWith('tricycle_');

    this.hitVehicleCrash = null;
    if (hitVehicle && hitVehicle.sprite) {
      const oppSpr = hitVehicle.sprite;
      const oppShd = hitVehicle.shadow;
      const oppOriginY = oppSpr.originY || 0.89;
      const oppY = oppSpr.y;
      const oppCenterY = oppY - oppSpr.displayHeight * (oppOriginY - 0.5);
      const oppPersp = this.scaleAtY(oppY);
      const oppBaseScale = oppPersp * hitVehicle.baseScale;
      const oppDir = -dir;

      oppSpr.setOrigin(0.5, 0.5);
      oppSpr.setPosition(oppSpr.x, oppCenterY);
      oppSpr.setDepth(82);

      this.hitVehicleCrash = {
        sprite: oppSpr,
        shadow: oppShd,
        baseScale: oppBaseScale,
        shadowW: oppSpr.displayWidth * 0.88,
        shadowH: 26 * oppPersp,
        t: 0,
        willFlip: shouldOpponentFlip,
        x: oppSpr.x,
        groundY: oppCenterY,
        shadowGroundY: oppY + 7 * oppPersp,
        height: 0,
        vx: shouldOpponentFlip ? oppDir * (105 + Math.random() * 35) : oppDir * (58 + Math.random() * 22),
        vh: shouldOpponentFlip ? 490 : 0,
        gravity: 1380,
        angle: 0,
        targetTilt: oppDir * 0.14,
        angVel: shouldOpponentFlip ? oppDir * 9.2 : 0,
        bounces: 0,
        curbMinX: 90,
        curbMaxX: this.W - 90
      };
    }
    let reason = 'اصطدمت بعائق في الطريق';
    if (cleanType.startsWith('bus_')) reason = 'اصطدمت بأتوبيس في الاتجاه المعاكس!';
    else if (cleanType.startsWith('truck_')) reason = 'اصطدمت بعربية نقل في الطريق!';
    else if (cleanType.startsWith('taxi_')) reason = 'اصطدمت بسيارة تاكسي!';
    else if (cleanType.startsWith('van_')) reason = 'اصطدمت بسوزوكي فان في الطريق!';
    else if (cleanType.startsWith('pickup_')) reason = 'اصطدمت بسيارة ربع نقل!';
    else if (cleanType.startsWith('moto_')) reason = 'اصطدمت بموتوسيكل في الطريق!';
    else if (cleanType.startsWith('tuktuk_')) reason = 'اصطدمت بتوك توك في الطريق!';
    else if (cleanType.startsWith('tricycle_')) reason = 'اصطدمت بتروسيكل في الطريق!';
    else if (cleanType.startsWith('car_')) reason = 'اصطدمت بسيارة ملاكي في الطريق!';

    this.crashMenuTimer = this.time.delayedCall(isHighSpeedCrash ? 1420 : 950, () => {
      if (this.state === 'crashing' || this.state === 'gameover') {
        this.state = 'gameover';
        window.EgyptUI.showGameOver({
          score: finalScore,
          coins: this.coinsCollected,
          isNewRecord,
          reason
        });
      }
    });
  }

  _stepCrashBody(c, sprite, shadow, baseScale, isPlayer, dt) {
    c.t += dt;

    // Horizontal motion with curb bounce and friction
    c.x += c.vx * dt;
    if (c.x < c.curbMinX) {
      c.x = c.curbMinX;
      c.vx = Math.abs(c.vx) * (c.willFlip ? 0.65 : 0.45);
      c.angVel *= -0.7;
    } else if (c.x > c.curbMaxX) {
      c.x = c.curbMaxX;
      c.vx = -Math.abs(c.vx) * (c.willFlip ? 0.65 : 0.45);
      c.angVel *= -0.7;
    }

    if (!c.willFlip) {
      // Non-flipping vehicle (car/pickup/van/truck): recoil sideways and rock slightly
      c.vx *= Math.exp(-6.5 * dt);
      const tiltTarget = isPlayer ? c.targetTilt : c.targetTilt * Math.exp(-2.8 * c.t);
      c.angle += (tiltTarget - c.angle) * (1 - Math.exp(-12 * dt));
      sprite.setPosition(c.x, c.groundY);
      sprite.setRotation(c.angle);
      sprite.setScale(baseScale);
      shadow.setPosition(c.x, c.shadowGroundY);
      if (isPlayer) {
        shadow.setScale(1, 1).setAlpha(0.46);
      } else {
        shadow.setSize(c.shadowW, c.shadowH).setAlpha(0.42);
      }
      return;
    }

    // Parabolic height & gravity for flip
    c.vh -= c.gravity * dt;
    c.height += c.vh * dt;

    // Ground bounce restitution
    if (c.height <= 0) {
      c.height = 0;
      if (Math.abs(c.vh) > 95 && c.bounces < 3) {
        c.vh = Math.abs(c.vh) * 0.44;
        c.vx *= 0.72;
        c.angVel *= 0.52;
        c.bounces += 1;
        this.cameras.main.shake(90, 0.004);
        this._spawnBurst(c.x, c.shadowGroundY - 8, 8, 0xcab08d, 75);
      } else {
        c.vh = 0;
        c.vx *= Math.exp(-8 * dt);
        c.angVel *= Math.exp(-10 * dt);
      }
    }

    c.angle += c.angVel * dt;

    const heightScale = 1 + Math.min(0.14, c.height * 0.0011);
    sprite.setPosition(c.x, c.groundY - c.height);
    sprite.setRotation(c.angle);
    sprite.setScale(baseScale * heightScale);

    const shadowShrink = Math.max(0.45, 1 - c.height / 240);
    shadow.setPosition(c.x, c.shadowGroundY);
    if (isPlayer) {
      shadow.setScale(shadowShrink, shadowShrink).setAlpha(0.46 * shadowShrink);
    } else {
      shadow.setSize(c.shadowW * shadowShrink, c.shadowH * shadowShrink).setAlpha(0.42 * shadowShrink);
    }
  }

  _updateCrash(dt) {
    if (this.crash) {
      this._stepCrashBody(this.crash, this.player, this.playerShadow, this.playerBaseScale, true, dt);
    }
    if (this.hitVehicleCrash) {
      const h = this.hitVehicleCrash;
      this._stepCrashBody(h, h.sprite, h.shadow, h.baseScale, false, dt);
    }
  }

  /* =========================================================
   * SPAWNERS + MATHEMATICAL ESCAPE-ROUTE GUARANTEE
   * ========================================================= */
  _spawnSceneryProp(side, startZ, forcedKind) {
    const slot = this.sceneryPool.find((s) => !s.active);
    if (!slot) return;

    const kinds = [
      'villagers_galabiya_abaya',
      'villagers_women_kids',
      'villagers_men_kids',
      'bus_stop_people',
      'kiosk_snacks',
      'shop_cafe',
      'shop_juice',
      'shop_grocery',
      'market_stall',
      'vendor_cart',
      'pedestrians_waiting',
      'lamp',
      'signpost',
      'sign_quseir',
      'sign_slow',
      'sign_highway',
      'sign_kfs',
      'sign_seatbelt'
    ];
    const kind = forcedKind || kinds[Math.floor(Math.random() * kinds.length)];

    slot.active = true;
    slot.z = startZ;
    slot.side = side;
    slot.kind = kind;

    slot.sprite.setTexture(kind);
    slot.sprite.setVisible(true);
    slot.shadow.setVisible(true);

    if (kind === 'lamp') {
      slot.offsetFromCurb = 18;
      slot.baseScale = 0.34;
      slot.sprite.setFlipX(side === -1);
      slot.sprite.setOrigin(0.5, 0.94);
    } else if (kind === 'signpost' || kind === 'sign_quseir' || kind === 'sign_slow' || kind === 'sign_seatbelt') {
      slot.offsetFromCurb = 26;
      const desiredSignW = kind === 'sign_quseir' ? 58 : 68;
      slot.baseScale = desiredSignW / Math.max(1, slot.sprite.width);
      slot.sprite.setFlipX(false);
      slot.sprite.setOrigin(0.5, 0.95);
    } else if (kind === 'sign_highway' || kind === 'sign_kfs') {
      slot.offsetFromCurb = 46;
      const desiredSignW = kind === 'sign_highway' ? 112 : 98;
      slot.baseScale = desiredSignW / Math.max(1, slot.sprite.width);
      slot.sprite.setFlipX(false);
      slot.sprite.setOrigin(0.5, 0.95);
    } else if (kind === 'bus_stop_people') {
      slot.offsetFromCurb = 44;
      slot.baseScale = 0.36;
      slot.sprite.setFlipX(side === 1);
      slot.sprite.setOrigin(0.5, 0.92);
    } else if (
      kind === 'pedestrians_waiting' ||
      kind === 'villagers_galabiya_abaya' ||
      kind === 'villagers_women_kids' ||
      kind === 'villagers_men_kids'
    ) {
      slot.offsetFromCurb = 30;
      slot.baseScale = 0.36;
      slot.sprite.setFlipX(side === 1);
      slot.sprite.setOrigin(0.5, 0.93);
    } else if (kind === 'vendor_cart') {
      slot.offsetFromCurb = 38;
      slot.baseScale = 0.36;
      slot.sprite.setFlipX(side === 1);
      slot.sprite.setOrigin(0.5, 0.88);
    } else if (kind === 'kiosk_snacks') {
      slot.offsetFromCurb = 58;
      slot.baseScale = 0.40;
      slot.sprite.setFlipX(side === 1);
      slot.sprite.setOrigin(0.5, 0.88);
    } else if (kind === 'shop_cafe' || kind === 'shop_juice') {
      slot.offsetFromCurb = 62;
      slot.baseScale = 0.42;
      slot.sprite.setFlipX(side === 1);
      slot.sprite.setOrigin(0.5, 0.88);
    } else if (kind === 'market_stall') {
      slot.offsetFromCurb = 58;
      slot.baseScale = 0.42;
      slot.sprite.setFlipX(side === 1);
      slot.sprite.setOrigin(0.5, 0.86);
    } else {
      slot.offsetFromCurb = 64;
      slot.baseScale = 0.46;
      slot.sprite.setFlipX(side === 1);
      slot.sprite.setOrigin(0.5, 0.86);
    }
  }

  /**
   * Simulates future z-positions across t = 0..4s to guarantee:
   * 1) Never overlaps or rear-ends an existing obstacle/vehicle in the same lane.
   * 2) At EVERY moment in time along the road, at least ONE of the 3 lanes stays wide open
   *    (by >= 0.25 z-units) so the player ALWAYS has a clear escape path.
   */
  _canSafelySpawn(candidateLane, spawnZ, relFactor) {
    const hazards = [];
    for (const v of this.trafficPool) {
      if (v.active) hazards.push({ lane: v.lane, z: v.z, factor: 1.0 - v.driveFactor });
    }

    const vNew = this.speed * relFactor;
    if (Math.abs(vNew) < 0.05) return false;
    const maxTime = vNew > 0 ? (1.15 - spawnZ) / vNew : (-0.10 - spawnZ) / vNew;
    const step = 0.08;

    for (let t = 0; t <= maxTime; t += step) {
      const zNew = spawnZ + vNew * t;
      const blocked = [candidateLane === 0, candidateLane === 1, candidateLane === 2, candidateLane === 3];

      for (const h of hazards) {
        const zh = h.z + this.speed * h.factor * t;
        if (zh > 1.15 || zh < -0.12) continue;

        const dz = Math.abs(zh - zNew);
        // Prevent same-lane overlap/overtaking collision
        if (h.lane === candidateLane && dz < 0.34) {
          return false;
        }
        // Guarantee a generous escape window (0.42 z-units) across the 4 lanes
        if (dz < 0.42 && h.lane >= 0 && h.lane <= 3) {
          blocked[h.lane] = true;
        }
      }

      if (blocked[0] && blocked[1] && blocked[2] && blocked[3]) {
        return false;
      }
    }
    return true;
  }

  _getTrafficSpecs() {
    if (!this._trafficSpecs) {
      this._trafficSpecs = [
        // Sedans & Taxi
        { type: 'right_car_corolla_grey', driveFactor: 0.48, desiredW: 120, originY: 0.89 },
        { type: 'right_car_elantra_blue', driveFactor: 0.49, desiredW: 120, originY: 0.89 },
        { type: 'right_car_sunny_silver', driveFactor: 0.48, desiredW: 118, originY: 0.89 },
        { type: 'right_taxi_aveo_yellow', driveFactor: 0.47, desiredW: 120, originY: 0.89 },
        { type: 'right_car_logan_red', driveFactor: 0.47, desiredW: 118, originY: 0.89 },

        // SUVs
        { type: 'right_car_sportage_white', driveFactor: 0.48, desiredW: 124, originY: 0.89 },
        { type: 'right_car_jeep_black', driveFactor: 0.50, desiredW: 124, originY: 0.89 },
        { type: 'right_car_mg_blue', driveFactor: 0.48, desiredW: 122, originY: 0.89 },
        { type: 'right_car_chery_silver', driveFactor: 0.48, desiredW: 122, originY: 0.89 },
        { type: 'right_car_skoda_green', driveFactor: 0.49, desiredW: 124, originY: 0.89 },

        // Tuk-Tuk, Tricycle, Motos, Pickup & Van
        { type: 'right_tuktuk_yellow', driveFactor: 0.45, desiredW: 102, originY: 0.91 },
        { type: 'right_tricycle_red', driveFactor: 0.43, desiredW: 108, originY: 0.91 },
        { type: 'right_moto_red', driveFactor: 0.53, desiredW: 58, originY: 0.93 },
        { type: 'right_moto_grey', driveFactor: 0.52, desiredW: 58, originY: 0.93 },
        { type: 'right_moto_white', driveFactor: 0.54, desiredW: 58, originY: 0.93 },
        { type: 'right_pickup_chevy_white', driveFactor: 0.42, desiredW: 124, originY: 0.88 },
        { type: 'right_van_suzuki_white', driveFactor: 0.43, desiredW: 114, originY: 0.89 }
      ];
    }
    return this._trafficSpecs;
  }

  _drawNextVehicleSpec() {
    if (!this.vehicleBag || this.vehicleBag.length === 0) {
      this.vehicleBag = this._getTrafficSpecs().slice();
      Phaser.Utils.Array.Shuffle(this.vehicleBag);
      // Avoid immediate repeat across bag boundaries
      if (this.lastVehicleType && this.vehicleBag.length > 1 && this.vehicleBag[this.vehicleBag.length - 1].type === this.lastVehicleType) {
        const swapIdx = Math.floor(Math.random() * (this.vehicleBag.length - 1));
        const lastIdx = this.vehicleBag.length - 1;
        [this.vehicleBag[swapIdx], this.vehicleBag[lastIdx]] = [this.vehicleBag[lastIdx], this.vehicleBag[swapIdx]];
      }
    }
    return this.vehicleBag.pop();
  }

  _getOncomingSpecs() {
    if (!this._oncomingSpecs) {
      this._oncomingSpecs = [
        { type: 'left_v2_car_toyota_red', desiredW: 120, originY: 0.90 },
        { type: 'left_v2_car_kia_blue', desiredW: 122, originY: 0.90 },
        { type: 'left_v2_car_renault_yellow', desiredW: 120, originY: 0.90 },
        { type: 'left_v2_car_skoda_green', desiredW: 120, originY: 0.90 },
        { type: 'left_v2_car_honda_white', desiredW: 120, originY: 0.90 },
        { type: 'left_v2_car_suzuki_silver', desiredW: 118, originY: 0.90 },
        { type: 'left_v2_pickup_mitsubishi_orange', desiredW: 122, originY: 0.89 },
        { type: 'left_v2_car_beetle_blue', desiredW: 116, originY: 0.90 },
        { type: 'left_v2_car_mustang_purple', desiredW: 122, originY: 0.90 },
        { type: 'left_v2_car_bmw_blue', desiredW: 120, originY: 0.90 },
        { type: 'left_v2_truck_jac_gas', desiredW: 126, originY: 0.89 },
        { type: 'left_v2_truck_fuso_sand', desiredW: 128, originY: 0.89 },
        { type: 'left_v2_moto_black', desiredW: 60, originY: 0.93 },
        { type: 'left_v2_moto_red', desiredW: 58, originY: 0.93 },
        { type: 'left_v2_moto_scooter', desiredW: 58, originY: 0.93 },
        { type: 'left_v2_moto_sport', desiredW: 58, originY: 0.93 },
        { type: 'left_v2_tuktuk_yellow', desiredW: 102, originY: 0.91 },
        { type: 'left_v2_tuktuk_black', desiredW: 102, originY: 0.91 },
        { type: 'left_v2_tricycle_red', desiredW: 108, originY: 0.91 },
        { type: 'left_v2_tricycle_blue', desiredW: 108, originY: 0.91 }
      ];
    }
    return this._oncomingSpecs;
  }

  _drawNextOncomingSpec() {
    if (!this.oncomingBag || this.oncomingBag.length === 0) {
      this.oncomingBag = this._getOncomingSpecs().slice();
      Phaser.Utils.Array.Shuffle(this.oncomingBag);
      if (this.lastOncomingType && this.oncomingBag.length > 1 && this.oncomingBag[this.oncomingBag.length - 1].type === this.lastOncomingType) {
        const swapIdx = Math.floor(Math.random() * (this.oncomingBag.length - 1));
        const lastIdx = this.oncomingBag.length - 1;
        [this.oncomingBag[swapIdx], this.oncomingBag[lastIdx]] = [this.oncomingBag[lastIdx], this.oncomingBag[swapIdx]];
      }
    }
    return this.oncomingBag.pop();
  }

  _trySpawnSingleVehicle() {
    const slot = this.trafficPool.find((v) => !v.active);
    if (!slot) return false;

    // Left half (lanes 0, 1): oncoming front-facing vehicles coming toward player;
    // Right half (lanes 2, 3): same-direction rear-view vehicles moving forward slower than player.
    const isOncomingSide = Math.random() < 0.48;
    const spec = isOncomingSide ? this._drawNextOncomingSpec() : this._drawNextVehicleSpec();
    const spawnZ = -0.09 - Math.random() * 0.05;
    const driveFactor = isOncomingSide ? -(0.22 + Math.random() * 0.14) : spec.driveFactor;
    const relFactor = 1.0 - driveFactor;

    const lanes = isOncomingSide ? [0, 1] : [2, 3];
    Phaser.Utils.Array.Shuffle(lanes);
    const chosenLane = lanes.find((ln) => this._canSafelySpawn(ln, spawnZ, relFactor));
    if (chosenLane === undefined) {
      const targetBag = isOncomingSide ? this.oncomingBag : this.vehicleBag;
      const insertAt = Math.floor(Math.random() * (targetBag.length + 1));
      targetBag.splice(insertAt, 0, spec);
      return false;
    }

    if (isOncomingSide) this.lastOncomingType = spec.type;
    else this.lastVehicleType = spec.type;
    slot.active = true;
    slot.bumped = false;
    slot.type = spec.type;
    slot.lane = chosenLane;
    slot.z = spawnZ;
    slot.driveFactor = driveFactor;
    slot.sprite.setTexture(spec.type);
    slot.sprite.setOrigin(0.5, spec.originY || 0.89);
    slot.sprite.setRotation(0);
    slot.shadow.setAlpha(0.42);
    slot.baseScale = (spec.desiredW * 0.84) / Math.max(1, slot.sprite.width);
    slot.sprite.setVisible(true);
    slot.shadow.setVisible(true);
    return true;
  }

  _spawnTrafficVehicle(speedRatio = 0) {
    const spawnedFirst = this._trySpawnSingleVehicle();
    if (!spawnedFirst) return;

    // Frequently spawn a second vehicle in another lane to create a 2-car squeeze
    // that forces quick swerving while _canSafelySpawn still guarantees an open lane.
    const pairChance = 0.48 + Phaser.Math.Clamp(speedRatio, 0, 1) * 0.24;
    if (Math.random() < pairChance) {
      this._trySpawnSingleVehicle();
    }
  }

  _hornCategoryForType(type) {
    if (!type) return 'sedan';
    const clean = type.replace(/^(front_|oncoming_|right_|left_v2_|left_)/, '');
    if (clean.startsWith('bus_')) return 'bus';
    if (clean.startsWith('truck_') || clean.startsWith('pickup_')) return 'truck';
    if (clean.startsWith('moto_')) return 'moto';
    if (clean.startsWith('tuktuk_') || clean.startsWith('tricycle_')) return 'tuktuk';
    if (clean.startsWith('taxi_') || clean.startsWith('van_')) return 'taxi';
    return 'sedan';
  }

  _triggerAmbientHorn() {
    if (!window.EgyptAudio || window.EgyptAudio.sfxMuted) return false;
    const candidates = this.trafficPool.filter((v) => v.active && v.z > 0.14 && v.z < 0.86);
    if (candidates.length === 0) return false;

    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    const pan = (chosen.lane - 1) * 0.45;
    const distRatio = Phaser.Math.Clamp((chosen.z - 0.14) / 0.72, 0, 1);
    const volScale = 0.45 + 0.55 * distRatio;
    window.EgyptAudio.playVehicleHorn(this._hornCategoryForType(chosen.type), pan, volScale);
    return true;
  }

  _spawnCoinLine(lane, startZ, count, zStep) {
    for (let i = 0; i < count; i++) {
      const slot = this.coinPool.find((c) => !c.active);
      if (!slot) break;
      slot.active = true;
      slot.lane = lane;
      slot.z = startZ - i * zStep;
      slot.sprite.setVisible(true);
      slot.shadow.setVisible(true);
    }
  }

  _spawnCoinPattern() {
    // Prefer placing coins in a lane that is clear near the top
    const freeLanes = [0, 1, 2, 3].filter((ln) => {
      for (const v of this.trafficPool) if (v.active && v.lane === ln && v.z < 0.30) return false;
      return true;
    });
    if (freeLanes.length === 0) return;

    const lane = freeLanes[Math.floor(Math.random() * freeLanes.length)];
    const count = 5 + Math.floor(Math.random() * 3);
    this._spawnCoinLine(lane, -0.06, count, 0.05);
  }

  _spawnBurst(x, y, count, color, speed) {
    for (let i = 0; i < count; i++) {
      const slot = this.fxPool.find((f) => !f.active);
      if (!slot) break;
      const ang = Math.random() * Math.PI * 2;
      const mag = (0.35 + Math.random() * 0.65) * speed;
      slot.active = true;
      slot.x = x;
      slot.y = y;
      slot.vx = Math.cos(ang) * mag;
      slot.vy = Math.sin(ang) * mag - 25;
      slot.maxLife = 0.28 + Math.random() * 0.22;
      slot.life = slot.maxLife;
      slot.node.setFillStyle(color, 1);
      slot.node.setRadius(3.5 + Math.random() * 4);
      slot.node.setPosition(x, y);
      slot.node.setVisible(true);
    }
  }

  /* =========================================================
   * MAIN NATIVE-FPS UPDATE LOOP
   * ========================================================= */
  update(time, deltaMs) {
    const dt = Math.min(0.05, deltaMs / 1000);
    const tSec = time / 1000;

    if (this.state === 'paused') return;

    const activeSpeed =
      this.state === 'playing'
        ? this.speed
        : this.state === 'crashing' && this.crash
          ? this.speed * Math.max(0, 1 - this.crash.t / 0.65)
          : this.state === 'menu'
            ? 0.14
            : 0;
    this.scrollPhase += activeSpeed * dt;

    this._drawScrollingStreet(this.scrollPhase);

    if (activeSpeed > 0) {
      this._updateScenery(dt, activeSpeed);
    }

    if (this.state === 'menu') {
      const py = this.zToY(this.cfg.PLAYER_Z);
      const bob = Math.sin(tSec * 3.2) * 1.1;
      this.player.setPosition(this.centerX, py + bob);
      this.playerShadow.setPosition(this.centerX, py + 14);
      return;
    }

    if (this.state === 'crashing') {
      this._updateCrash(dt);
      this._updateFx(dt);
      return;
    }

    if (this.state !== 'playing') {
      this._updateFx(dt);
      return;
    }

    this.elapsedSec += dt;
    const targetSpeed = Math.min(this.cfg.MAX_SPEED, this.cfg.START_SPEED + this.elapsedSec * this.cfg.SPEED_RAMP_PER_SEC);
    this.bumpSlowFactor += (1.0 - this.bumpSlowFactor) * (1 - Math.exp(-1.6 * dt));
    this.speed = targetSpeed * this.bumpSlowFactor;
    this.distanceMeters += this.speed * dt * 42;
    this.score += this.speed * dt * 32;

    const speedRatio = Phaser.Math.Clamp(
      (this.speed - this.cfg.START_SPEED) / (this.cfg.MAX_SPEED - this.cfg.START_SPEED),
      0,
      1
    );
    window.EgyptAudio.updateEngineSpeed(speedRatio);

    const py = this.zToY(this.cfg.PLAYER_Z);
    const roadHW = this.roadHalfWidthAtY(py);
    const minX = this.centerX - roadHW * 0.76;
    const maxX = this.centerX + roadHW * 0.76;

    const keyDir =
      (this.cursors && this.cursors.left.isDown) || (this.keyA && this.keyA.isDown)
        ? -1
        : (this.cursors && this.cursors.right.isDown) || (this.keyD && this.keyD.isDown)
          ? 1
          : 0;
    const moveDir = keyDir !== 0 ? keyDir : this.pointerHoldDir;

    const prevX = this.playerX;
    if (this.recoilLockTimer > 0) {
      this.recoilLockTimer = Math.max(0, this.recoilLockTimer - dt);
    }
    if (moveDir !== 0 && (this.recoilLockTimer <= 0 || Math.sign(moveDir) === Math.sign(this.recoilVx))) {
      const steerSpeed = 460;
      this.playerX += moveDir * steerSpeed * dt;
    }
    if (Math.abs(this.recoilVx) > 1) {
      this.playerX += this.recoilVx * dt;
      this.recoilVx *= Math.exp(-8.5 * dt);
    } else {
      this.recoilVx = 0;
    }
    this.playerX = Phaser.Math.Clamp(this.playerX, minX, maxX);
    if (this.playerX <= minX || this.playerX >= maxX) {
      this.recoilVx = 0;
    }
    this.playerTargetX = this.playerX;
    const actualDx = this.playerX - prevX;
    const isActuallyTurning = moveDir !== 0 && Math.abs(actualDx) > 0.1;

    if (isActuallyTurning) {
      this.steerHoldTime = Math.min(0.45, this.steerHoldTime + dt);
    } else {
      this.steerHoldTime = Math.max(0, this.steerHoldTime - dt * 2.5);
    }

    // Keep currentLane synced to nearest lane (0..3)
    const normX = (this.playerX - this.centerX) / Math.max(1, roadHW);
    this.currentLane = normX < -0.48 ? 0 : normX < 0 ? 1 : normX < 0.48 ? 2 : 3;

    // Natural progressive lean: gentle on short taps, deeper & smooth on sustained turns
    const leanProgress = Phaser.Math.Clamp(this.steerHoldTime / 0.35, 0, 1);
    const easedLean = 1 - Math.pow(1 - leanProgress, 2);
    const targetTilt = isActuallyTurning ? Math.sign(actualDx) * (0.10 + 0.13 * easedLean) : 0;
    const tiltRate = isActuallyTurning ? 10 : 13;
    this.playerTilt += (targetTilt - this.playerTilt) * (1 - Math.exp(-tiltRate * dt));

    const gentleSuspension = Math.sin(tSec * 7.5) * 1.1;
    this.player.setPosition(this.playerX, py + gentleSuspension);
    this.player.setRotation(this.playerTilt);
    if (this.bumpCooldown > 0) {
      this.bumpCooldown = Math.max(0, this.bumpCooldown - dt);
      this.player.setAlpha(this.bumpCooldown > 0 && Math.sin(tSec * 28) > 0 ? 0.65 : 1);
    }
    this.playerShadow.setPosition(this.playerX + this.playerTilt * 14, py + 14);

    this.exhaustTimer -= dt;
    if (this.exhaustTimer <= 0) {
      this.exhaustTimer = 0.18;
      this._spawnBurst(this.playerX - 20, py + 12, 1, 0x9b8c7a, 18);
    }

    this.trafficTimer -= dt;
    if (this.trafficTimer <= 0) {
      this._spawnTrafficVehicle(speedRatio);
      const minTrafficGap = Math.max(0.58, 1.15 - speedRatio * 0.42);
      this.trafficTimer = minTrafficGap + Math.random() * 0.35;
    }

    this.coinTimer -= dt;
    if (this.coinTimer <= 0) {
      this._spawnCoinPattern();
      this.coinTimer = 1.2 + Math.random() * 0.7;
    }

    this.hornTimer -= dt;
    if (this.hornTimer <= 0) {
      if (this._triggerAmbientHorn()) {
        this.hornTimer = 3.2 + Math.random() * 4.4;
      } else {
        this.hornTimer = 0.8 + Math.random() * 0.6;
      }
    }

    this._updateTraffic(dt);
    if (this.state === 'playing') {
      this.player.x = this.playerX;
      this.player.setRotation(this.playerTilt);
      this.playerShadow.x = this.playerX + this.playerTilt * 14;
    }
    this._updateCoins(dt, tSec);
    this._updateFx(dt);

    this.hudSyncTimer -= dt;
    if (this.hudSyncTimer <= 0) {
      this.hudSyncTimer = 0.065;
      window.EgyptUI.updateHUD({
        coins: this.coinsCollected,
        elapsedSec: this.elapsedSec
      });
    }
  }

  _updateScenery(dt, activeSpeed) {
    this.sceneryTimer -= dt;
    if (this.sceneryTimer <= 0) {
      this.sceneryTimer = Math.max(0.24, 0.36 / Math.max(0.32, activeSpeed));
      this._spawnSceneryProp(this.scenerySideToggle, -0.06);
      this._spawnPebbleCluster(-this.scenerySideToggle, -0.04);
      this.scenerySideToggle *= -1;
    }

    for (const p of this.pebblePool) {
      if (!p.active) continue;
      p.z += activeSpeed * dt;
      if (p.z > 1.16) {
        p.active = false;
        p.sprite.setVisible(false);
        continue;
      }
      const py = this.zToY(p.z);
      const phw = this.roadHalfWidthAtY(py);
      const psc = this.scaleAtY(py);
      const px = this.centerX + p.side * (phw + p.offset * psc);
      p.sprite.setPosition(px, py);
      p.sprite.setScale(p.baseScale * psc, p.baseScale * psc * 0.72);
    }

    for (const s of this.sceneryPool) {
      if (!s.active) continue;
      s.z += activeSpeed * dt;
      if (s.z > 1.24) {
        s.active = false;
        s.sprite.setVisible(false);
        s.shadow.setVisible(false);
        continue;
      }

      const y = this.zToY(s.z);
      const hw = this.roadHalfWidthAtY(y);
      const cw = this.curbWidthAtY(y);
      const perspScale = this.scaleAtY(y);
      const x = this.centerX + s.side * (hw + cw + s.offsetFromCurb * perspScale);

      s.sprite.setPosition(x, y);
      s.sprite.setScale(s.baseScale * perspScale);
      s.sprite.setDepth(20 + s.z * 45);

      const isSign = s.kind.startsWith('sign');
      s.shadow.setPosition(x, y - (isSign ? 2 : 4) * perspScale);
      s.shadow.setSize(isSign ? 36 * perspScale : s.sprite.displayWidth * 0.75, (isSign ? 12 : 18) * perspScale);
      s.shadow.setDepth(19 + s.z * 45);
    }
  }

  _positionTrafficVehicle(v) {
    const y = this.zToY(v.z);
    const x = this.laneXAtY(v.lane, y);
    const persp = this.scaleAtY(y);
    const sc = persp * v.baseScale;

    v.sprite.setPosition(x, y);
    v.sprite.setScale(sc);
    v.sprite.setDepth(30 + v.z * 52);

    v.shadow.setPosition(x, y + 7 * persp);
    v.shadow.setSize(v.sprite.displayWidth * 0.88, 26 * persp);
    v.shadow.setDepth(29 + v.z * 52);
    return { x, y };
  }

  _updateTraffic(dt) {
    const pz = this.cfg.PLAYER_Z;
    const zWin = 0.072;

    for (const v of this.trafficPool) {
      if (!v.active) continue;

      const relSpeed = this.speed * (1 - v.driveFactor);
      v.z += relSpeed * dt;
      if (v.z > 1.22 || v.z < -0.14) {
        v.active = false;
        v.sprite.setVisible(false);
        v.shadow.setVisible(false);
        continue;
      }

      const { x, y } = this._positionTrafficVehicle(v);

      if (Math.abs(v.z - pz) < zWin) {
        const roadHW = this.roadHalfWidthAtY(y);
        const laneDist = Math.abs(this.playerX - x);
        const visualSumHalfW = (v.sprite.displayWidth + this.player.displayWidth) * 0.5;
        const hitHalfW = Math.max(roadHW * 0.28, visualSumHalfW * 0.72);
        const solidHalfW = Math.max(roadHW * 0.42, visualSumHalfW * 0.88);
        if (laneDist < hitHalfW) {
          const speedRatio = Phaser.Math.Clamp(
            (this.speed - this.cfg.START_SPEED) / (this.cfg.MAX_SPEED - this.cfg.START_SPEED),
            0,
            1
          );
          if (speedRatio >= 0.18) {
            this._triggerGameOver(v, x);
            return;
          }

          // Low speed only: solid separation + recoil reaction, never clip through
          const py = this.zToY(pz);
          const minX = this.centerX - roadHW * 0.76;
          const maxX = this.centerX + roadHW * 0.76;
          let pushDir = this.playerX >= x ? 1 : -1;
          if (Math.abs(this.playerX - x) <= 8) {
            pushDir = x >= this.centerX ? -1 : 1;
          }
          // If pushing outward would hit the curb, push toward road center instead
          if (pushDir < 0 && x - solidHalfW < minX) pushDir = 1;
          else if (pushDir > 0 && x + solidHalfW > maxX) pushDir = -1;

          if (v.driveFactor < 1.0 && v.z <= pz - 0.02) {
            // Rear-end impact: keep vehicle clearly ahead of tuk-tuk roof (pz - 0.115)
            v.z = Math.min(v.z, pz - 0.115);
            this._positionTrafficVehicle(v);
          } else {
            // Side impact: push tuk-tuk completely outside vehicle's visual width
            this.playerX = Phaser.Math.Clamp(x + pushDir * solidHalfW, minX, maxX);
            this.playerTargetX = this.playerX;
          }

          if (!v.bumped && this.bumpCooldown <= 0) {
            v.bumped = true;
            this.bumpCooldown = 0.75;
            this.bumpSlowFactor = 0.35;
            this.recoilLockTimer = 0.22;
            window.EgyptAudio.playCrash();
            const pan = (v.lane - 1) * 0.45;
            window.EgyptAudio.playVehicleHorn(this._hornCategoryForType(v.type), pan, 1.0);
            this.cameras.main.shake(150, 0.007);
            this._spawnBurst(this.playerX, py - 10, 10, 0xf2b738, 105);
            this._spawnBurst(this.playerX, py - 10, 7, 0x8f7a62, 85);
            this.recoilVx = pushDir * 480;
            this.playerTilt = pushDir * 0.24;
          }
        }
      }
    }
  }

  _updateCoins(dt, tSec) {
    const pz = this.cfg.PLAYER_Z;
    const zWin = this.cfg.COIN_Z_WINDOW;

    for (const c of this.coinPool) {
      if (!c.active) continue;
      c.z += this.speed * dt;
      if (c.z > 1.14) {
        c.active = false;
        c.sprite.setVisible(false);
        c.shadow.setVisible(false);
        continue;
      }

      const y = this.zToY(c.z);
      const x = this.laneXAtY(c.lane, y);
      const persp = this.scaleAtY(y);
      const hover = (12 + Math.sin(tSec * 3.0 + c.phase) * 3.5) * persp;
      const baseCoinScale = persp * 0.23;
      const cosSpin = Math.cos(tSec * 2.6 + c.phase);
      const spinX = baseCoinScale * Math.max(0.14, Math.abs(cosSpin));
      const coinFace = cosSpin >= 0 ? 'coin_egp' : 'coin_egp_back';
      if (c.sprite.texture.key !== coinFace) {
        c.sprite.setTexture(coinFace);
      }

      c.sprite.setPosition(x, y - hover);
      c.sprite.setScale(spinX, baseCoinScale);
      c.sprite.setDepth(35 + c.z * 48);

      c.shadow.setPosition(x, y + 5 * persp);
      c.shadow.setSize(34 * persp, 12 * persp);
      c.shadow.setDepth(14 + c.z * 20);

      if (Math.abs(c.z - pz) < zWin) {
        const laneDist = Math.abs(this.playerX - x);
        const pickHalfW = this.roadHalfWidthAtY(y) * 0.34;
        if (laneDist < pickHalfW) {
          c.active = false;
          c.sprite.setVisible(false);
          c.shadow.setVisible(false);

          this.coinsCollected += 1;
          this.score += 15;
          window.EgyptAudio.playCoin();
          this._spawnBurst(x, y - hover, 7, 0xeaf2fb, 95);
        }
      }
    }
  }

  _updateFx(dt) {
    for (const f of this.fxPool) {
      if (!f.active) continue;
      f.life -= dt;
      if (f.life <= 0) {
        f.active = false;
        f.node.setVisible(false);
        continue;
      }
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += 180 * dt;
      f.node.setPosition(f.x, f.y);
      f.node.setAlpha(Math.max(0, f.life / f.maxLife));
    }
  }
}

window.GameScene = GameScene;
