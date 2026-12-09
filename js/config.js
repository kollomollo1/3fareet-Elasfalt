/**
 * Game configuration, Arabic numeral formatting, and 2.5D perspective road math.
 */
(function (global) {
  const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

  function toArabicNumerals(val) {
    return String(Math.floor(val)).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)]);
  }

  function formatArabicTime(totalSeconds) {
    const secs = Math.max(0, Math.floor(totalSeconds));
    const mm = String(Math.floor(secs / 60)).padStart(2, '0');
    const ss = String(secs % 60).padStart(2, '0');
    return toArabicNumerals(mm) + ':' + toArabicNumerals(ss);
  }

  const GAME_CONFIG = {
    WIDTH: 540,
    HEIGHT: 1080,
    STORAGE_HIGHSCORE: 'tuktuk_egypt_highscore',
    STORAGE_TOUCH_BTNS: 'tuktuk_show_touch_btns',
    STORAGE_TUKTUK_SKIN: 'tuktuk_player_skin',

    PLAYER_TUKTUK_SKINS: [
      { key: 'player_tuktuk_1', plate: 'الباشا', img: 'assets/images/player_tuktuk_1.png' },
      { key: 'player_tuktuk_2', plate: 'وحش الأسفلت', img: 'assets/images/player_tuktuk_2.png' },
      { key: 'player_tuktuk_3', plate: 'العفريت', img: 'assets/images/player_tuktuk_3.png' },
      { key: 'player_tuktuk_4', plate: 'مفيش نمرة', img: 'assets/images/player_tuktuk_4.png' },
      { key: 'player_tuktuk_5', plate: 'الباشا', img: 'assets/images/player_tuktuk_5.png' },
      { key: 'player_tuktuk_6', plate: 'وحش الأسفلت', img: 'assets/images/player_tuktuk_6.png' },
      { key: 'player_tuktuk_7', plate: 'العفريت', img: 'assets/images/player_tuktuk_7.png' },
      { key: 'player_tuktuk_8', plate: 'مفيش نمرة', img: 'assets/images/player_tuktuk_8.png' }
    ],

    // 2.5D Perspective parameters matching reference screenshot
    HORIZON_Y: 0,
    ROAD_TOP_Y: -24,
    ROAD_BOTTOM_Y: 1080,
    // Road width occupies ~72% at the bottom and converges cleanly toward the top
    ROAD_TOP_HALF_W: 120,
    ROAD_BOTTOM_HALF_W: 196,
    ROAD_TOP_CENTER_X: 125,
    ROAD_BOTTOM_CENTER_X: 365,
    CURB_TOP_W: 10,
    CURB_BOTTOM_W: 22,

    // 4 lanes divided into two equal halves: left half (0,1) down, right half (2,3) up
    LANE_FACTORS: [-0.72, -0.25, 0.25, 0.72],

    // Comfortable, eye-friendly scrolling speeds (z units/sec from 0 -> 1)
    START_SPEED: 0.34,
    MAX_SPEED: 0.78,
    SPEED_RAMP_PER_SEC: 0.0055,
    PLAYER_Z: 0.90,
    COLLISION_Z_WINDOW: 0.046,
    COIN_Z_WINDOW: 0.055
  };

  global.EgyptConfig = {
    GAME_CONFIG,
    toArabicNumerals,
    formatArabicTime
  };
})(window);
