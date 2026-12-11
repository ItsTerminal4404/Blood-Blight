const statDefinitions = [
  ["vitality", "Vitality", ["Iron Hide", "Crimson Regen", "Toxin Immunity"]],
  ["strength", "Strength", ["Blood Suck", "Rending Claws", "Brute Force"]],
  ["bloodline", "Bloodline", ["Pure Blood", "Lord's Presence", "Sanguine Pool"]],
  ["speed", "Speed", ["Shadow Step", "Bat / Mist Form", "Blur"]],
  ["will", "Will", ["Mesmerize", "Hemomancy", "Daywalker"]]
];

export default class HUD {
  constructor(scene) {
    this.scene = scene;
    this.ui = scene.add.container(0, 0).setScrollFactor(0).setDepth(100);
    this.makeBars();
    this.makeStatsPanel();
    this.makeInteractionPanel();
    this.makeRaidPanel();
    scene.input.keyboard.on("keydown-C", () => this.toggleStats());
    scene.input.keyboard.on("keydown-ESC", () => this.closePanels());
  }

  makeBars() {
    const { scene, ui } = this;
    ui.add(scene.add.rectangle(10, 10, 310, 116, 0x120e13, 0.88).setOrigin(0));
    this.title = scene.add.text(22, 17, "", { fontFamily: "Georgia, serif", fontSize: "16px", color: "#d8bc88" });
    ui.add(this.title);
    this.bars = {};
    [["health", "HEALTH", "#a83b45"], ["blood", "BLOOD", "#70232e"], ["essence", "ESSENCE", "#498191"]]
      .forEach(([key, label], index) => {
        const y = 43 + index * 19;
        ui.add(scene.add.text(22, y, label, { fontFamily: "Arial", fontSize: "9px", color: "#b8aa9b" }));
        ui.add(scene.add.rectangle(92, y + 2, 205, 9, 0x352c33).setOrigin(0));
        this.bars[key] = scene.add.rectangle(92, y + 2, 205, 9, { health: 0xa83b45, blood: 0x70232e, essence: 0x498191 }[key]).setOrigin(0);
        ui.add(this.bars[key]);
      });
    this.clock = scene.add.text(22, 103, "", { fontFamily: "Arial", fontSize: "10px", color: "#d5c6b3" });
    this.statsHint = scene.add.text(1090, 15, "C · STATS", { fontFamily: "Arial", fontSize: "11px", color: "#d7b87b" }).setOrigin(1, 0);
    this.notice = scene.add.text(550, 95, "", {
      fontFamily: "Georgia, serif", fontSize: "15px", color: "#f0d496",
      backgroundColor: "#160f14dd", padding: { x: 10, y: 6 }, align: "center"
    }).setOrigin(0.5).setVisible(false);
    ui.add([this.clock, this.statsHint, this.notice]);
    this.reputation = scene.add.text(1084, 42, "", {
      fontFamily: "Arial", fontSize: "10px", color: "#d7c6ad", align: "right", lineSpacing: 4
    }).setOrigin(1, 0);
    ui.add(this.reputation);
  }

  makeStatsPanel() {
    const { scene, ui } = this;
    this.statsPanel = scene.add.container(340, 90).setVisible(false);
    this.statsPanel.add(scene.add.rectangle(0, 0, 430, 465, 0x120e13, 0.97).setOrigin(0).setStrokeStyle(2, 0x80664c));
    this.statsPanel.add(scene.add.text(18, 12, "BLOODLINE & ATTRIBUTES", {
      fontFamily: "Georgia, serif", fontSize: "19px", color: "#d7b87b"
    }));
    this.pointText = scene.add.text(18, 39, "", { fontFamily: "Arial", fontSize: "12px", color: "#d8d0c4" });
    this.statsPanel.add(this.pointText);
    this.statRows = [];
    statDefinitions.forEach(([key, label, substats], index) => {
      const y = 72 + index * 75;
      const name = scene.add.text(18, y, "", { fontFamily: "Georgia, serif", fontSize: "14px", color: "#eadfcf" });
      this.statsPanel.add(name);
      const coreButton = this.button(this.statsPanel, 350, y - 3, 54, 25, "+ CORE", 0x49332b, () => {
        if (this.scene.spendCorePoint(key)) this.refreshStats();
      }, 10);
      const subs = substats.map((substat, subIndex) => {
        const text = scene.add.text(20 + subIndex * 130, y + 27, "", {
          fontFamily: "Arial", fontSize: "9px", color: "#aa9b8b"
        });
        this.statsPanel.add(text);
        const button = this.button(this.statsPanel, 100 + subIndex * 130, y + 25, 30, 20, "+", 0x332b33, () => {
          if (this.scene.spendSubstat(key, substat)) this.refreshStats();
        }, 12);
        return { substat, text, button };
      });
      this.statRows.push({ key, label, name, coreButton, subs });
    });
    this.statsPanel.add(this.button(this.statsPanel, 372, 431, 42, 24, "X", 0x572d34, () => this.toggleStats(), 12));
    ui.add(this.statsPanel);
  }

  makeInteractionPanel() {
    this.interactionPanel = this.scene.add.container(760, 420).setScrollFactor(0).setDepth(110).setVisible(false);
    this.interactionPanel.add(this.scene.add.rectangle(0, 0, 320, 205, 0x120e13, 0.96).setOrigin(0).setStrokeStyle(1, 0x80664c));
    this.interactionName = this.scene.add.text(14, 10, "", { fontFamily: "Georgia, serif", fontSize: "17px", color: "#d7b87b" });
    this.interactionText = this.scene.add.text(14, 36, "", {
      fontFamily: "Arial", fontSize: "11px", color: "#ddd2c5", wordWrap: { width: 290 }, lineSpacing: 3
    });
    this.interactionPanel.add([this.interactionName, this.interactionText]);
    this.actionButtons = [];
  }

  makeRaidPanel() {
    const { scene } = this;
    this.raidPanel = scene.add.container(0, 0).setScrollFactor(0).setDepth(200).setVisible(false);
    this.raidPanel.add(scene.add.rectangle(550, 325, 1100, 650, 0x07060a, 0.88));
    this.raidPanel.add(scene.add.rectangle(550, 325, 540, 300, 0x1b1118, 1).setStrokeStyle(3, 0xa7474c));
    this.raidTitle = scene.add.text(550, 210, "LAIR UNDER SIEGE!", {
      fontFamily: "Georgia, serif", fontSize: "29px", color: "#e5aa83", fontStyle: "bold"
    }).setOrigin(0.5);
    this.raidDetails = scene.add.text(550, 264, "", {
      fontFamily: "Georgia, serif", fontSize: "16px", color: "#e4d7c8", align: "center", lineSpacing: 8
    }).setOrigin(0.5);
    this.raidPanel.add([this.raidTitle, this.raidDetails]);
    this.button(this.raidPanel, 550, 350, 420, 42, "DISSOLVE INTO MIST · DEFEND", 0x55313b, () => {
      this.scene.resolveRaid("mist");
    }, 13);
    this.button(this.raidPanel, 550, 410, 420, 42, "TRUST YOUR THRALLS · AUTO-RESOLVE", 0x35463c, () => {
      this.scene.resolveRaid("servants");
    }, 12);
  }

  button(parent, x, y, width, height, label, color, callback, fontSize = 11) {
    const background = this.scene.add.rectangle(x, y, width, height, color).setInteractive({ useHandCursor: true });
    const text = this.scene.add.text(x, y, label, {
      fontFamily: "Arial", fontSize: `${fontSize}px`, color: "#f1e4d3", align: "center"
    }).setOrigin(0.5);
    background.on("pointerover", () => background.setFillStyle(color + 0x111111));
    background.on("pointerout", () => background.setFillStyle(color));
    background.on("pointerdown", callback);
    parent.add([background, text]);
    return { background, text };
  }

  toggleStats() {
    if (this.scene.raidActive) return;
    this.statsPanel.setVisible(!this.statsPanel.visible);
    if (this.statsPanel.visible) this.refreshStats();
  }

  refreshStats() {
    const player = this.scene.playerState;
    this.pointText.setText(`Level ${player.level} · XP ${player.xp}/${player.nextXp} · Stat points: ${player.points}`);
    this.statRows.forEach(({ key, label, name, coreButton, subs }) => {
      name.setText(`${label}  ${player.stats[key]}`);
      coreButton.background.setAlpha(player.points > 0 ? 1 : 0.45);
      subs.forEach(({ substat, text, button }) => {
        const rank = player.substats[substat] ?? 0;
        const unlocked = player.stats[key] > 0;
        text.setText(`${unlocked ? substat : "Locked"} ${rank}`);
        text.setColor(unlocked ? "#c4a878" : "#776b70");
        button.background.setAlpha(unlocked && player.points > 0 ? 1 : 0.4);
      });
    });
  }

  showInteraction(npc, actions) {
    this.actionButtons.forEach(({ background, text }) => {
      background.destroy();
      text.destroy();
    });
    this.actionButtons = [];
    this.interactionName.setText(npc.name);
    this.interactionText.setText(npc.servant ? "Your servant awaits your command." : npc.description);
    actions.forEach((action, index) => {
      const row = index % 2;
      const col = Math.floor(index / 2);
      this.actionButtons.push(this.button(
        this.interactionPanel, 83 + col * 155, 112 + row * 39, 140, 30,
        action.label, 0x3c2a30, action.run, 10
      ));
    });
    this.interactionPanel.setVisible(true);
  }

  hideInteraction() {
    this.interactionPanel.setVisible(false);
  }

  showRaid(power, defense, servants) {
    this.raidDetails.setText(`Incoming Raid Power: ${power}\nLair Defense Rating: ${defense}\nStationed Servants: ${servants}`);
    this.raidPanel.setVisible(true);
  }

  closePanels() {
    if (this.raidPanel.visible) return;
    this.statsPanel.setVisible(false);
    this.hideInteraction();
  }

  showNotice(message) {
    this.notice.setText(message).setVisible(true);
    this.scene.time.delayedCall(2300, () => this.notice.setVisible(false));
  }

  update() {
    const { playerState: player, isDay, dayProgress, village } = this.scene;
    const fraction = (value, max) => Phaser.Math.Clamp(value / Math.max(1, max), 0, 1);
    this.bars.health.width = 205 * fraction(player.health, player.maxHealth);
    this.bars.blood.width = 205 * fraction(player.blood, player.maxBlood);
    this.bars.essence.width = 205 * fraction(player.essence, player.maxEssence);
    this.title.setText(`${this.scene.origin.name.toUpperCase()}  ·  LV ${player.level}`);
    this.clock.setText(`${isDay ? "☀ DAY" : "☾ NIGHT"} · ${Math.floor(dayProgress * 100)}%  |  E interact · J attack`);
    this.reputation.setText(`TRUST ${village.trust}  ·  DREAD ${village.dread}\nCOALITION THREAT ${village.threat}%`);
    if (this.statsPanel.visible) this.refreshStats();
  }
}
