import SpriteLoader from "../utils/SpriteLoader.js";

export default class OriginSelectScene extends Phaser.Scene {
  constructor() {
    super("OriginSelectScene");
  }

  preload() {
    this.load.json("origin-data", "data/origins.json");
    SpriteLoader.preload(this);
  }

  create() {
    SpriteLoader.install(this);
    const data = this.cache.json.get("origin-data");
    const origins = data?.origins ?? [];
    this.cameras.main.setBackgroundColor("#110d13");

    const gameRoot = document.querySelector("#game");
    const overlay = document.createElement("div");
    overlay.id = "race-screen";
    overlay.innerHTML = `
      <header>
        <div class="sigil">B&amp;B</div>
        <div>
          <h2>CHOOSE YOUR ORIGIN</h2>
          <p>A bloodline is a beginning, not a destiny.</p>
        </div>
      </header>
      <div class="race-grid"></div>
    `;
    gameRoot.appendChild(overlay);

    const grid = overlay.querySelector(".race-grid");
    const sheetFrames = {
      human: 0, vampire: 0, witch: 0, necromancer: 0,
      werewolf: 0, zombie: 0, ghost: 0
    };
    origins.forEach((origin) => {
      const card = document.createElement("button");
      card.className = "race-card";
      card.style.setProperty("--origin", origin.color);
      const weakness = origin.id === "vampire"
        ? "Weakness: Sunlight"
        : origin.id === "werewolf"
          ? "Weakness: Silver"
          : "Weakness: None";
      card.innerHTML = `
        <div class="race-portrait"><canvas width="256" height="256"></canvas></div>
        <div class="race-copy">
          <h3>${origin.name}</h3>
          <p>${origin.description}</p>
          <div class="race-stats">${Object.entries(origin.stats).map(([key, value]) =>
            `<span>${key.slice(0, 3).toUpperCase()} <b>${value}</b></span>`).join("")}</div>
          <div class="race-traits">${origin.perks.join(" · ")}</div>
          <div class="race-weakness">${weakness}</div>
        </div>
      `;
      card.addEventListener("click", () => {
        overlay.remove();
        this.scene.start("WorldScene", { origin });
      });
      grid.appendChild(card);
      this.drawPortrait(card.querySelector("canvas"), origin.id);
    });
  }

  drawPortrait(canvas, originId) {
    const sheetNames = {
      human: "sheet1_hero", vampire: "sheet1_hero", witch: "sheet1_hero",
      necromancer: "sheet1_hero", werewolf: "sheet2_werewolf",
      zombie: "sheet3_zombie", ghost: "sheet4_plague_doctor"
    };
    const sheet = sheetNames[originId];
    const frameOffsets = {
      vampire: 0, witch: 0, necromancer: 0,
      werewolf: 0, zombie: 0, ghost: 0
    };
    const frame = frameOffsets[originId] ?? 0;
    if (!sheet || !this.textures.exists(sheet)) return;
    const source = this.textures.get(sheet).getSourceImage();
    const context = canvas.getContext("2d");
    const column = frame % 4;
    const row = Math.floor(frame / 4);
    context.clearRect(0, 0, 256, 256);
    context.drawImage(source, column * 256, row * 256, 256, 256, 0, 0, 256, 256);
  }

  shutdown() {
    document.querySelector("#race-screen")?.remove();
  }
}
