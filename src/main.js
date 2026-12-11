import OriginSelectScene from "./scenes/OriginSelectScene.js";
import WorldScene from "./scenes/WorldScene.js";

const config = {
  type: Phaser.AUTO,
  parent: "game",
  width: 1100,
  height: 650,
  backgroundColor: "#151018",
  pixelArt: true,
  physics: {
    default: "arcade",
    arcade: { gravity: { y: 900 }, debug: false }
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: [OriginSelectScene, WorldScene]
};

new Phaser.Game(config);
