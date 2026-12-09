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

    // Front-facing oncoming vehicles for the left half of the road
    const leftKeys = [
      'left_v2_car_toyota_red', 'left_v2_car_kia_blue', 'left_v2_car_renault_yellow', 'left_v2_car_skoda_green', 'left_v2_car_honda_white',
      'left_v2_car_suzuki_silver', 'left_v2_pickup_mitsubishi_orange', 'left_v2_car_beetle_blue', 'left_v2_car_mustang_purple', 'left_v2_car_bmw_blue',
      'left_v2_truck_jac_gas', 'left_v2_truck_fuso_sand',
      'left_v2_moto_black', 'left_v2_moto_red', 'left_v2_moto_scooter', 'left_v2_moto_sport',
      'left_v2_tuktuk_yellow', 'left_v2_tuktuk_black', 'left_v2_tricycle_red', 'left_v2_tricycle_blue'
    ];
    for (const key of leftKeys) {
      this.load.image(key, `assets/images/${key}.png`);
    }

    // Rear-view vehicles for the right half of the road
    const rightKeys = [
      'right_car_corolla_grey', 'right_car_elantra_blue', 'right_car_sunny_silver', 'right_taxi_aveo_yellow', 'right_car_logan_red',
      'right_car_sportage_white', 'right_car_jeep_black', 'right_car_mg_blue', 'right_car_chery_silver', 'right_car_skoda_green',
      'right_tuktuk_yellow', 'right_tricycle_red', 'right_moto_red', 'right_moto_grey', 'right_moto_white',
      'right_pickup_chevy_white', 'right_van_suzuki_white'
    ];
    for (const key of rightKeys) {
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
