const sheets = [
  ["sheet1_hero", "sheet1_hero.png"],
  ["sheet2_werewolf", "sheet2_werewolf.png"],
  ["sheet3_zombie", "sheet3_zombie.png"],
  ["sheet4_plague_doctor", "sheet4_plague_doctor.png"],
  ["sheet5_villager", "sheet5_villager.png"],
  ["sheet6_skeleton", "sheet6_skeleton.png"],
  ["sheet7_enemies", "sheet7_enemies.png"],
  ["sheet8_tileset", "sheet8_tileset.png"],
  ["sheet9_props", "sheet9_props.png"],
  ["sheet10_icons", "sheet10_icons.png"],
  ["sheet11_alchemy", "sheet11_alchemy.png"]
];

const animationGroups = [
  ["hero", "sheet1_hero"],
  ["werewolf", "sheet2_werewolf"],
  ["zombie", "sheet3_zombie"],
  ["plague-doctor", "sheet4_plague_doctor"],
  ["villager", "sheet5_villager"],
  ["skeleton", "sheet6_skeleton"]
];

const enemyGroups = [
  ["bandit", 0],
  ["forest-wolf", 4],
  ["vampire-hunter", 8],
  ["town-guard", 12]
];

const animationTypes = [
  ["idle", 0, 3, -1],
  ["run", 4, 7, -1],
  ["jump", 8, 11, -1],
  ["attack", 12, 15, 0]
];

export default class SpriteLoader {
  static preload(scene) {
    sheets.forEach(([key, filename]) => {
      scene.load.image(`raw-${key}`, `assets/sprites/${filename}`);
    });
    scene.load.image("bg-night", "assets/sprites/bg_gothic_sky.png.jpg");
    scene.load.image("bg-day", "assets/sprites/bg_gothic_sky day.png.jpg");
  }

  static install(scene) {
    sheets.forEach(([key]) => {
      const textureKey = key;
      if (scene.textures.exists(textureKey)) return;

      const image = scene.textures.get(`raw-${key}`).getSourceImage();
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth || image.width;
      canvas.height = image.naturalHeight || image.height;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      context.drawImage(image, 0, 0);

      const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      for (let index = 0; index < pixels.data.length; index += 4) {
        const red = pixels.data[index];
        const green = pixels.data[index + 1];
        const blue = pixels.data[index + 2];
        if (red > 200 && green < 70 && blue > 200) pixels.data[index + 3] = 0;
      }
      context.putImageData(pixels, 0, 0);
      scene.textures.addSpriteSheetFromCanvas(textureKey, canvas, {
        frameWidth: 256,
        frameHeight: 256
      });
    });

    animationGroups.forEach(([name, texture, start = 0]) => {
      animationTypes.forEach(([action, offsetStart, offsetEnd, repeat]) => {
        const key = `${name}-${action}`;
        if (scene.anims.exists(key)) return;
        scene.anims.create({
          key,
          frames: scene.anims.generateFrameNumbers(texture, {
            start: start + offsetStart,
            end: start + offsetEnd
          }),
          frameRate: action === "idle" ? 5 : 9,
          repeat
        });
      });
    });

    enemyGroups.forEach(([name, start]) => {
      const key = `${name}-idle`;
      if (scene.anims.exists(key)) return;
      scene.anims.create({
        key,
        frames: scene.anims.generateFrameNumbers("sheet7_enemies", { start, end: start + 3 }),
        frameRate: 6,
        repeat: -1
      });
    });
  }
}
