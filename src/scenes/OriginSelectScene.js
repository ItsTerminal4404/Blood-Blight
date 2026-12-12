export default class OriginSelectScene extends Phaser.Scene {
  constructor() {
    super("OriginSelectScene");
    this.origins = [];
  }

  preload() {
    this.load.json("origin-data", "data/origins.json");
  }

  create() {
    const data = this.cache.json.get("origin-data");
    this.origins = data?.origins ?? [];
    this.cameras.main.setBackgroundColor("#110d13");
    this.add.text(550, 44, "CHOOSE YOUR ORIGIN", {
      fontFamily: "Georgia, serif", fontSize: "30px", color: "#d7b87b",
      fontStyle: "bold", letterSpacing: 4
    }).setOrigin(0.5);
    this.add.text(550, 79, "A bloodline is a beginning, not a destiny.", {
      fontFamily: "Georgia, serif", fontSize: "16px", color: "#ad9d8b", fontStyle: "italic"
    }).setOrigin(0.5);

    this.origins.forEach((origin, index) => {
      const col = index % 4;
      const row = Math.floor(index / 4);
      const x = 70 + col * 260;
      const y = 124 + row * 194;
      const panel = this.add.rectangle(x + 115, y + 75, 226, 150, 0x211920)
        .setStrokeStyle(2, Number.parseInt(origin.color.slice(1), 16))
        .setInteractive({ useHandCursor: true });
      this.add.rectangle(x + 115, y + 14, 30, 30, Number.parseInt(origin.color.slice(1), 16));
      this.add.text(x + 115, y + 46, origin.name.toUpperCase(), {
        fontFamily: "Georgia, serif", fontSize: "18px", color: origin.color, fontStyle: "bold"
      }).setOrigin(0.5);
      this.add.text(x + 14, y + 65, origin.description, {
        fontFamily: "Arial, sans-serif", fontSize: "12px", color: "#e1d6c6",
        wordWrap: { width: 200 }, lineSpacing: 3
      });
      this.add.text(x + 14, y + 116, origin.perks.join(" · "), {
        fontFamily: "Arial, sans-serif", fontSize: "10px", color: "#b69e76",
        wordWrap: { width: 200 }, lineSpacing: 2
      });
      panel.on("pointerover", () => panel.setFillStyle(0x34232a));
      panel.on("pointerout", () => panel.setFillStyle(0x211920));
      panel.on("pointerdown", () => this.scene.start("WorldScene", { origin }));
    });

    const locked = data?.evolutions?.find((evolution) => evolution.id === "plague-doctor");
    this.add.text(550, 525,
      `${locked?.name ?? "Plague Doctor"} · HIDDEN EVOLUTION · ${locked?.unlockedBy ?? "Dark Alchemy"} Lv. ${locked?.levelRequired ?? 3}`,
      { fontFamily: "Arial, sans-serif", fontSize: "12px", color: "#706672", letterSpacing: 1 }
    ).setOrigin(0.5);
    this.add.text(550, 574, "Choose a card to enter the test village", {
      fontFamily: "Georgia, serif", fontSize: "15px", color: "#9e8d7e", fontStyle: "italic"
    }).setOrigin(0.5);
  }
}
