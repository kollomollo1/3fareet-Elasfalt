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
    this.load.image('coin_egp', 'assets/images/coin_egp.png');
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

    // Diverse real-photo road vehicles (taxis, cars, SUVs, microbuses, pickup, buses, motorcycles)
    this.load.image('taxi_egypt', 'assets/images/taxi_egypt.png');
    this.load.image('taxi_yellow', 'assets/images/taxi_yellow.png');
    this.load.image('taxi_black', 'assets/images/taxi_black.png');
    this.load.image('car_egypt', 'assets/images/car_egypt.png');
    this.load.image('car_gold', 'assets/images/car_gold.png');
    this.load.image('car_green', 'assets/images/car_green.png');
    this.load.image('car_silver', 'assets/images/car_silver.png');
    this.load.image('car_black', 'assets/images/car_black.png');
    this.load.image('car_hatch_silver', 'assets/images/car_hatch_silver.png');
    this.load.image('microbus_egypt', 'assets/images/microbus_egypt.png');
    this.load.image('microbus_coaster', 'assets/images/microbus_coaster.png');
    this.load.image('pickup_egypt', 'assets/images/pickup_egypt.png');
    this.load.image('bus_egypt', 'assets/images/bus_egypt.png');
    this.load.image('bus_blue', 'assets/images/bus_blue.png');
    this.load.image('bus_silver', 'assets/images/bus_silver.png');
    this.load.image('bus_solaris', 'assets/images/bus_solaris.png');
    this.load.image('moto_sport', 'assets/images/moto_sport.png');
    this.load.image('moto_classic', 'assets/images/moto_classic.png');
    this.load.image('moto_scooter', 'assets/images/moto_scooter.png');
    this.load.image('moto_silver', 'assets/images/moto_silver.png');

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
