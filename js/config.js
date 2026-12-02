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

    // 2.5D Perspective parameters matching reference screenshot
    HORIZON_Y: 0,
    ROAD_TOP_Y: -24,
    ROAD_BOTTOM_Y: 1080,
    // Road width occupies ~72% at the bottom and converges cleanly toward the top
    ROAD_TOP_HALF_W: 116,
    ROAD_BOTTOM_HALF_W: 196,
    CURB_TOP_W: 10,
    CURB_BOTTOM_W: 22,

    // Lane offsets in normalized road space (-1 .. +1)
    LANE_FACTORS: [-0.64, 0, 0.64],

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
