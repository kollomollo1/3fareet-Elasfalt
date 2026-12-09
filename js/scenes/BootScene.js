/**
 * BootScene: Loads all local sprite & texture assets and transitions to GameScene.
 */
class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    this.load.on('progress', (val) => {
      if (window.EgyptUI) {
        window.EgyptUI.setLoadingProgress(val);
      }
    });

    this.load.on('complete', () => {
      if (window.EgyptUI) {
        window.EgyptUI.setLoadingProgress(1);
      }
    });

    this.load.image('road_asphalt', 'assets/images/road_asphalt.jpg');
    this.load.image('village_dirt', 'assets/images/village_dirt.jpg');
    this.load.image('pebbles', 'assets/images/pebbles.png');
    this.load.image('tuktuk', 'assets/images/tuktuk.png');
    for (let i = 1; i <= 8; i++) {
      this.load.image(`player_tuktuk_${i}`, `assets/images/player_tuktuk_${i}.png`);
    }
    this.load.image('coin_egp', 'assets/images/coin_egp.png');
    this.load.image('coin_egp_back', 'assets/images/coin_egp_back.png');
    this.load.image('lamp', 'assets/images/lamp.png');
    this.load.image('vendor_cart', 'assets/images/vendor_cart.png');
    this.load.image('market_stall', 'assets/images/market_stall.png');
    this.load.image('shop_grocery', 'assets/images/shop_grocery.png');

    // Real Egyptian road signs
    this.load.image('signpost', 'assets/images/signpost.png');
    this.load.image('sign_quseir', 'assets/images/sign_quseir.png');
    this.load.image('sign_slow', 'assets/images/sign_slow.png');
    this.load.image('sign_highway', 'assets/images/sign_highway.png');
    this.load.image('sign_kfs', 'assets/images/sign_kfs.png');
    this.load.image('sign_seatbelt', 'assets/images/sign_seatbelt.png');

    // Diverse Egyptian road vehicles (23 vehicles from uploaded sheets: taxi, cars, SUVs, van, pickups, motos, tuktuks, tricycles)
    this.load.image('taxi_white', 'assets/images/taxi_white.png');
    this.load.image('car_chevy_grey', 'assets/images/car_chevy_grey.png');
    this.load.image('car_elantra_red', 'assets/images/car_elantra_red.png');
    this.load.image('car_corolla_white', 'assets/images/car_corolla_white.png');
    this.load.image('car_sportage_blue', 'assets/images/car_sportage_blue.png');
    this.load.image('car_nissan_silver', 'assets/images/car_nissan_silver.png');
    this.load.image('car_logan_yellow', 'assets/images/car_logan_yellow.png');
    this.load.image('car_lancer_grey', 'assets/images/car_lancer_grey.png');
    this.load.image('car_mg_maroon', 'assets/images/car_mg_maroon.png');
    this.load.image('car_mercedes_black', 'assets/images/car_mercedes_black.png');
    this.load.image('car_byd_blue', 'assets/images/car_byd_blue.png');
    this.load.image('van_suzuki_white', 'assets/images/van_suzuki_white.png');

    this.load.image('pickup_toyota_white', 'assets/images/pickup_toyota_white.png');
    this.load.image('pickup_chevy_white', 'assets/images/pickup_chevy_white.png');

    this.load.image('moto_red_hoodie', 'assets/images/moto_red_hoodie.png');
    this.load.image('moto_black_rider', 'assets/images/moto_black_rider.png');
    this.load.image('moto_red_helmet', 'assets/images/moto_red_helmet.png');
    this.load.image('moto_grey_scooter', 'assets/images/moto_grey_scooter.png');
    this.load.image('moto_sport_rider', 'assets/images/moto_sport_rider.png');

    this.load.image('tuktuk_yellow', 'assets/images/tuktuk_yellow.png');
    this.load.image('tuktuk_black', 'assets/images/tuktuk_black.png');
    this.load.image('tricycle_red', 'assets/images/tricycle_red.png');
    this.load.image('tricycle_blue_pne', 'assets/images/tricycle_blue_pne.png');

    // Mega Mod: angled right-lane (rear 3/4) & left-lane (front 3/4) vehicles
    const megaKeys = [
      'mega_right_car_toyota_red', 'mega_right_car_hyundai_purple', 'mega_right_car_nissan_teal',
      'mega_right_taxi_chevy_white', 'mega_right_car_renault_orange', 'mega_right_car_mg_green',
      'mega_right_car_skoda_blue', 'mega_right_car_bmw_silver', 'mega_right_car_mercedes_blue',
      'mega_right_tricycle_red', 'mega_right_tricycle_blue',
      'mega_right_moto_yellow', 'mega_right_moto_purple', 'mega_right_moto_green', 'mega_right_moto_blue',
      'mega_left_car_toyota_grey', 'mega_left_car_hyundai_blue', 'mega_left_car_nissan_silver',
      'mega_left_taxi_chevy_yellow', 'mega_left_car_renault_red', 'mega_left_car_mg_blue',
      'mega_left_car_skoda_green', 'mega_left_car_bmw_white', 'mega_left_car_mercedes_black',
      'mega_left_tricycle_red', 'mega_left_tricycle_blue',
      'mega_left_moto_red', 'mega_left_moto_white', 'mega_left_moto_blue'
    ];
    for (const key of megaKeys) {
      this.load.image(key, `assets/images/${key}.png`);
    }

    // Sidewalk shops, kiosks & Egyptian villagers
    this.load.image('kiosk_snacks', 'assets/images/kiosk_snacks.png');
    this.load.image('shop_cafe', 'assets/images/shop_cafe.png');
    this.load.image('shop_juice', 'assets/images/shop_juice.png');
    this.load.image('bus_stop_people', 'assets/images/bus_stop_people.png');
    this.load.image('pedestrians_waiting', 'assets/images/pedestrians_waiting.png');
    this.load.image('villagers_galabiya_abaya', 'assets/images/villagers_galabiya_abaya.png');
    this.load.image('villagers_women_kids', 'assets/images/villagers_women_kids.png');
    this.load.image('villagers_men_kids', 'assets/images/villagers_men_kids.png');
  }

  create() {
    if (window.EgyptUI) {
      window.EgyptUI.hideLoading();
      window.EgyptUI.showScreen('menu');
    }
    this.scene.start('GameScene');
  }
}

window.BootScene = BootScene;
