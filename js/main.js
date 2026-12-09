/**
 * Main entrypoint: Initializes Phaser 3 game running at native display refresh rate
 * (60/90/120/144Hz via requestAnimationFrame) for tear-free, smooth motion.
 */
(function () {
  const { GAME_CONFIG } = window.EgyptConfig;

  const phaserConfig = {
    type: Phaser.AUTO,
    parent: 'phaser-container',
    width: GAME_CONFIG.WIDTH,
    height: GAME_CONFIG.HEIGHT,
    backgroundColor: '#d7b78e',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    render: {
      antialias: true,
      pixelArt: false,
      roundPixels: false,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      powerPreference: 'high-performance'
    },
    fps: {
      smoothStep: true
    },
    scene: [window.BootScene, window.GameScene]
  };

  window.addEventListener('DOMContentLoaded', () => {
    const game = new Phaser.Game(phaserConfig);
    window.EgyptGame = game;

    const getGameScene = () => game.scene.getScene('GameScene');

    window.EgyptUI.setCallbacks({
      onStart: () => {
        const gs = getGameScene();
        if (gs) gs.startNewRun();
      },
      onPause: () => {
        const gs = getGameScene();
        if (gs) gs.pauseRun();
      },
      onResume: () => {
        const gs = getGameScene();
        if (gs) gs.resumeRun();
      },
      onRestart: () => {
        const gs = getGameScene();
        if (gs) gs.startNewRun();
      },
      onReturnMenu: () => {
        const gs = getGameScene();
        if (gs) gs.returnToMenu();
      },
      onMoveLeft: () => {
        const gs = getGameScene();
        if (gs) gs.moveLane(-1);
      },
      onMoveRight: () => {
        const gs = getGameScene();
        if (gs) gs.moveLane(1);
      },
      onSelectSkin: (skinKey) => {
        const gs = getGameScene();
        if (gs) gs.setPlayerSkin(skinKey);
      }
    });

    // Auto-pause if tab goes to background on mobile
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        const gs = getGameScene();
        if (gs && gs.state === 'playing') {
          gs.pauseRun();
        }
      }
    });
  });
})();
