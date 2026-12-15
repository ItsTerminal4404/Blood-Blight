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
    scene.input.keyboard.on("keydown-K", () => this.toggleStats());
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
    this.statsHint.setText("K · 5-STAT TREE");
    const mute = document.createElement("button");
    mute.className = "mute-toggle";
    mute.textContent = "SOUND ON";
    mute.addEventListener("click", () => {
      const muted = this.scene.soundFX?.toggleMuted() ?? false;
      mute.textContent = muted ? "SOUND MUTED" : "SOUND ON";
    });
    document.querySelector("#game").appendChild(mute);
  }

  makeStatsPanel() {
    const root = document.querySelector("#game");
    const overlay = document.createElement("div");
    overlay.id = "attribute-screen";
    overlay.innerHTML = `
      <header>
        <h2>BLOODLINE &amp; ATTRIBUTES</h2>
        <div class="tabs">
          <button data-tab="stats" class="active">5-Stat Tree</button>
          <button data-tab="evolution">Evolution Paths</button>
          <button class="close">X</button>
        </div>
      </header>
      <div id="stats-view" class="stat-columns"></div>
      <div id="evolution-view" class="evolution-view" style="display:none"></div>
      <footer><span id="attribute-points"></span></footer>
    `;
    root.appendChild(overlay);
    this.statsPanel = {
      visible: false,
      setVisible: (visible) => {
        this.statsPanel.visible = visible;
        overlay.classList.toggle("open", visible);
      }
    };
    overlay.querySelector(".close").addEventListener("click", () => this.toggleStats());
    overlay.querySelectorAll(".tabs button[data-tab]").forEach((button) => {
      button.addEventListener("click", () => this.switchAttributeTab(button.dataset.tab));
    });
    this.buildStatColumns(overlay);
    this.buildEvolutionView(overlay);
  }

  buildStatColumns(overlay) {
    const view = overlay.querySelector("#stats-view");
    const iconFrames = [8, 9, 10, 11, 12];
    statDefinitions.forEach(([key, label, substats], index) => {
      const column = document.createElement("section");
      column.className = "stat-column core";
      column.innerHTML = `
        <canvas class="stat-icon" width="256" height="256"></canvas>
        <h3>${label}</h3>
        <div class="value" data-core="${key}">0</div>
        <button data-core-button="${key}">+ CORE</button>
        <div class="substats"></div>
      `;
      substats.forEach((substat) => {
        const sub = document.createElement("div");
        sub.className = "substat";
        sub.dataset.tip = `${substat}: branch rank bonus`;
        sub.innerHTML = `<span data-sub="${substat}">${substat} 0</span><button data-sub-button="${substat}">+ Upgrade</button>`;
        column.querySelector(".substats").appendChild(sub);
        sub.querySelector("[data-sub-button]").addEventListener("click", () => {
          if (this.scene.spendSubstat(key, substat)) this.refreshStats();
        });
      });
      column.querySelector("[data-core-button]").addEventListener("click", () => {
        if (this.scene.spendCorePoint(key)) this.refreshStats();
      });
      view.appendChild(column);
      this.drawStatIcon(column.querySelector("canvas"), iconFrames[index]);
    });
  }

  drawStatIcon(canvas, frame) {
    if (!this.scene.textures.exists("sheet10_icons")) return;
    const source = this.scene.textures.get("sheet10_icons").getSourceImage();
    const context = canvas.getContext("2d");
    context.drawImage(source, (frame % 4) * 256, Math.floor(frame / 4) * 256, 256, 256, 0, 0, 256, 256);
  }

  buildEvolutionView(overlay) {
    const view = overlay.querySelector("#evolution-view");
    const player = this.scene.playerState;
    const paths = [
      ["Martial", 1],
      ["Dark Alchemy", player.darkAlchemy],
      ["Predatory", Math.max(player.substats["Blood Suck"], player.substats["Rending Claws"])]
    ];
    view.innerHTML = paths.map(([name, rank]) => `
      <article class="evolution-card">
        <h3>${name}</h3>
        <p>${name === "Dark Alchemy" ? "Unlocks Plague Doctor at Lv. 3" : "Advance through combat and trials"}</p>
        <div class="progress"><span style="width:${Math.min(100, rank * 33)}%"></span></div>
        <strong>${rank} / 3</strong>
      </article>
    `).join("");
  }

  switchAttributeTab(tab) {
    const overlay = document.querySelector("#attribute-screen");
    overlay.querySelectorAll(".tabs button[data-tab]").forEach((button) =>
      button.classList.toggle("active", button.dataset.tab === tab));
    overlay.querySelector("#stats-view").style.display = tab === "stats" ? "grid" : "none";
    overlay.querySelector("#evolution-view").style.display = tab === "evolution" ? "grid" : "none";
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
    const overlay = document.querySelector("#attribute-screen");
    overlay.querySelector("#attribute-points").textContent =
      `Level ${player.level} · XP ${player.xp}/${player.nextXp} · Stat points: ${player.points}`;
    statDefinitions.forEach(([key, , substats]) => {
      overlay.querySelector(`[data-core="${key}"]`).textContent = player.stats[key];
      const coreButton = overlay.querySelector(`[data-core-button="${key}"]`);
      coreButton.disabled = player.points < 1;
      substats.forEach((substat) => {
        const rank = player.substats[substat] ?? 0;
        const text = overlay.querySelector(`[data-sub="${substat}"]`);
        const button = overlay.querySelector(`[data-sub-button="${substat}"]`);
        const unlocked = player.stats[key] > 0;
        text.textContent = `${unlocked ? substat : "Locked"} ${rank}`;
        text.style.color = unlocked ? "#c4a878" : "#776b70";
        button.disabled = !unlocked || player.points < 1;
      });
    });
    this.buildEvolutionView(overlay);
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
