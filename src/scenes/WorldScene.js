import HUD from "../ui/HUD.js";

const coreStatNames = ["vitality", "strength", "bloodline", "speed", "will"];

export default class WorldScene extends Phaser.Scene {
  constructor() {
    super("WorldScene");
    this.worldWidth = 2300;
    this.origin = null;
    this.enemies = [];
    this.npcs = [];
    this.servants = [];
    this.raidActive = false;
    this.currentNpc = null;
    this.isDay = true;
    this.dayProgress = 0;
    this.dayLength = 75000;
    this.sunDamageTimer = 0;
    this.lastAttack = 0;
    this.lastEnemyAttack = 0;
  }

  init(data) {
    this.origin = data.origin;
    this.playerState = {
      health: 100, maxHealth: 100, blood: 70, maxBlood: 100, essence: 30, maxEssence: 100,
      level: 1, xp: 0, nextXp: 100, points: 0, darkAlchemy: this.origin.id === "witch" ? 1 : 0,
      stats: { ...this.origin.stats },
      substats: {
        "Iron Hide": 0, "Crimson Regen": 0, "Toxin Immunity": this.origin.id === "zombie" ? 1 : 0,
        "Blood Suck": 0, "Rending Claws": 0, "Brute Force": 0,
        "Pure Blood": 0, "Lord's Presence": 0, "Sanguine Pool": 0,
        "Shadow Step": 0, "Bat / Mist Form": 0, Blur: 0,
        Mesmerize: 0, Hemomancy: 0, Daywalker: 0
      },
      evolutionUnlocked: false, minions: 0, potions: 0
    };
    this.village = { trust: this.origin.id === "human" ? 65 : 40, dread: 0, threat: 0 };
    this.lairLevel = 1;
  }

  create() {
    this.physics.world.setBounds(0, 0, this.worldWidth, 650);
    this.cameras.main.setBounds(0, 0, this.worldWidth, 650);
    this.drawBackdrop();
    this.createTerrain();
    this.createPlayer();
    this.createEnemies();
    this.createVillage();
    this.createSunlight();
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys("A,D,W,J,E,Q,SHIFT");
    this.hud = new HUD(this);
    this.add.text(75, 568, "PLAYER LAIR", {
      fontFamily: "Georgia, serif", fontSize: "13px", color: "#d7b87b", fontStyle: "bold"
    }).setScrollFactor(0).setPosition(20, 630).setDepth(99);
    this.add.text(1000, 568, "FOREST HUNTING GROUND", {
      fontFamily: "Georgia, serif", fontSize: "13px", color: "#92a279"
    }).setScrollFactor(0).setPosition(500, 630).setDepth(99);
    this.physics.add.collider(this.player, this.platforms);
    this.enemies.forEach((enemy) => this.physics.add.collider(enemy, this.platforms));
    this.enemies.forEach((enemy) => this.physics.add.overlap(this.player, enemy, () => {
      if (enemy.active) this.touchEnemy(enemy);
    }));
    this.input.keyboard.on("keydown-SPACE", () => this.jump());
    this.input.keyboard.on("keydown-UP", () => this.jump());
    this.input.keyboard.on("keydown-W", () => this.jump());
    this.input.keyboard.on("keydown-J", () => this.attack());
    this.input.keyboard.on("keydown-E", () => this.interact());
    this.input.keyboard.on("keydown-Q", () => this.brew());
    this.input.keyboard.on("keydown-SHIFT", () => this.phaseDash());
    this.input.keyboard.on("keydown-ESC", () => this.hud.closePanels());
    this.hud.showNotice(`${this.origin.name} · Explore, hunt, and test the village`);
    this.events.once("shutdown", () => {
      this.input.keyboard.removeAllListeners();
    });
  }

  drawBackdrop() {
    const graphics = this.add.graphics();
    graphics.fillGradientStyle(0x17141c, 0x17141c, 0x38313a, 0x241d24, 1);
    graphics.fillRect(0, 0, this.worldWidth, 650);
    for (let x = 0; x < this.worldWidth; x += 125) {
      const height = 100 + ((x * 19) % 120);
      graphics.fillStyle(x > 1750 ? 0x382a31 : 0x282731, 0.55);
      graphics.fillTriangle(x - 70, 610, x + 40, 610 - height, x + 145, 610);
    }
    graphics.fillStyle(0x171117, 0.95);
    graphics.fillRect(0, 470, 500, 140);
    graphics.fillStyle(0x32232b, 1);
    graphics.fillRect(38, 510, 420, 100);
    graphics.fillStyle(0x120e13, 1);
    graphics.fillRect(178, 555, 86, 55);
    graphics.fillStyle(0x9b6b48, 1);
    graphics.fillRect(335, 550, 44, 60);
    graphics.fillStyle(0x4f706b, 1);
    graphics.fillCircle(357, 548, 19);
    graphics.fillStyle(0xd0aa63, 1);
    graphics.fillRect(90, 492, 3, 25);
    graphics.fillStyle(0xe5b25c, 1);
    graphics.fillCircle(92, 486, 8);
    graphics.fillStyle(0x302a29, 1);
    graphics.fillRect(1775, 460, 450, 150);
    graphics.fillStyle(0x64434a, 1);
    graphics.fillRect(1815, 500, 95, 110);
    graphics.fillTriangle(1805, 500, 1862, 447, 1920, 500);
    graphics.fillStyle(0x704c4c, 1);
    graphics.fillRect(1960, 480, 105, 130);
    graphics.fillTriangle(1950, 480, 2012, 420, 2075, 480);
    graphics.fillStyle(0x5c4243, 1);
    graphics.fillRect(2110, 515, 76, 95);
    graphics.fillTriangle(2104, 515, 2148, 472, 2192, 515);
    for (let x = 590; x < 1750; x += 160) {
      graphics.fillStyle(0x17221e, 0.95);
      graphics.fillRect(x, 500, 12, 110);
      graphics.fillTriangle(x - 58, 510, x + 6, 410 - ((x * 11) % 70), x + 72, 510);
    }
    this.add.text(58, 445, "COFFIN  ·  ALTAR", { fontSize: "11px", color: "#d7b87b" });
    this.add.text(324, 517, "ALCHEMY CAULDRON", { fontSize: "10px", color: "#91b5a8" });
    this.add.text(1850, 435, "HUMAN VILLAGE", { fontSize: "13px", color: "#d4aa83" });
  }

  createTerrain() {
    this.platforms = this.physics.add.staticGroup();
    const ground = this.add.rectangle(this.worldWidth / 2, 625, this.worldWidth, 50, 0x30262b);
    this.physics.add.existing(ground, true);
    this.platforms.add(ground);
    [[590, 525, 175], [840, 460, 170], [1095, 520, 200], [1360, 450, 180], [1585, 515, 180], [1870, 525, 140]]
      .forEach(([x, y, width]) => {
        const platform = this.add.rectangle(x, y, width, 18, 0x524344);
        this.physics.add.existing(platform, true);
        this.platforms.add(platform);
        this.add.rectangle(x, y - 10, width, 3, 0x8e715a);
      });
    this.physics.world.setBounds(0, 0, this.worldWidth, 650);
  }

  createPlayer() {
    const color = Number.parseInt(this.origin.color.slice(1), 16);
    this.player = this.add.rectangle(160, 560, 32, 48, color);
    this.facing = 1;
    this.physics.add.existing(this.player);
    this.player.body.setSize(25, 45);
    this.player.body.setCollideWorldBounds(true);
    this.player.body.setMaxVelocity(280, 800);
  }

  createEnemies() {
    const entries = [
      [700, "Bandit", 0x9a574c, 36], [925, "Bog Hound", 0x708052, 48],
      [1215, "Bandit", 0x9a574c, 36], [1510, "Wraith", 0x778698, 32]
    ];
    entries.forEach(([x, name, color, hp], index) => {
      const enemy = this.add.rectangle(x, 565, 31, 40, color);
      enemy.name = name;
      enemy.hp = hp;
      enemy.maxHp = hp;
      enemy.lastHit = 0;
      enemy.speed = index % 2 ? 35 : 22;
      this.physics.add.existing(enemy);
      enemy.body.setSize(27, 38).setCollideWorldBounds(true);
      enemy.label = this.add.text(x, 530, name, { fontFamily: "Arial", fontSize: "10px", color: "#e1c4a4" }).setOrigin(0.5);
      this.enemies.push(enemy);
    });
  }

  createVillage() {
    const entries = [
      { x: 1860, name: "Merchant", color: 0xc49b64, description: "A wary trader with a few useful remedies.", role: "merchant" },
      { x: 1995, name: "Alchemist", color: 0x8da88b, description: "A village alchemist, curious about forbidden craft.", role: "alchemist" },
      { x: 2140, name: "Guard", color: 0x9b5b58, description: "A watchful guard with one hand on the sword.", role: "guard" }
    ];
    entries.forEach((entry) => {
      const npc = this.add.rectangle(entry.x, 570, 27, 44, entry.color);
      Object.assign(npc, entry, { servant: false });
      npc.label = this.add.text(entry.x, 536, entry.name, {
        fontFamily: "Arial", fontSize: "10px", color: "#e1c4a4"
      }).setOrigin(0.5);
      this.npcs.push(npc);
    });
  }

  createSunlight() {
    this.sunZones = [];
    [625, 870, 1120, 1395, 1640, 1830].forEach((x) => {
      const beam = this.add.rectangle(x, 330, 46, 560, 0xf3d68b, 0.09).setDepth(1);
      const ray = this.add.rectangle(x, 330, 3, 560, 0xffe6a1, 0.22).setDepth(1);
      this.sunZones.push({ x, width: 23, beam, ray });
    });
  }

  update(_, delta) {
    if (!this.player?.active) return;
    this.updateCycle(delta);
    this.updateLabels();
    this.updateEnemies(delta);
    this.updatePlayer(delta);
    this.updateSunlight(delta);
    this.updateRegeneration(delta);
    this.updateNearbyNpc();
    this.hud.update();
    if (this.village.threat >= 100 && !this.raidActive) this.beginRaid();
    if (this.raidActive) return;
  }

  updatePlayer() {
    if (this.raidActive || this.hud.statsPanel.visible || this.hud.interactionPanel.visible) {
      this.player.body.setVelocityX(0);
      return;
    }
    const left = this.cursors.left.isDown || this.keys.A.isDown;
    const right = this.cursors.right.isDown || this.keys.D.isDown;
    const speed = this.origin.id === "zombie" ? 92 : 165 + this.playerState.stats.speed * 8;
    this.player.body.setVelocityX(left ? -speed : right ? speed : 0);
    if (left) this.facing = -1;
    if (right) this.facing = 1;
  }

  updateCycle(delta) {
    this.dayProgress += delta / this.dayLength;
    if (this.dayProgress >= 1) {
      this.dayProgress = 0;
      this.isDay = !this.isDay;
      this.hud?.showNotice(this.isDay ? "Dawn breaks · sunlight returns" : "Night falls · the shadows stir");
    }
    this.sunZones?.forEach(({ beam, ray }) => {
      beam.setVisible(this.isDay);
      ray.setVisible(this.isDay);
    });
  }

  updateSunlight(delta) {
    if (!this.isDay || this.origin.id !== "vampire" || this.player.x < 520) return;
    this.sunDamageTimer -= delta;
    const insideBeam = this.sunZones.some((zone) => Math.abs(this.player.x - zone.x) < zone.width + 12);
    if (insideBeam && this.sunDamageTimer <= 0) {
      const resistance = this.playerState.substats["Pure Blood"] + this.playerState.substats.Daywalker;
      const damage = Math.max(1, 8 - resistance * 2);
      this.playerState.health = Math.max(0, this.playerState.health - damage);
      this.sunDamageTimer = 1000;
      this.hud.showNotice("Sunlight sears your blood!");
      this.checkPlayerDeath();
    }
  }

  updateEnemies(delta) {
    const now = this.time.now;
    this.enemies.forEach((enemy) => {
      if (!enemy.active) return;
      enemy.label.setPosition(enemy.x, enemy.y - 33);
      const distance = this.player.x - enemy.x;
      if (Math.abs(distance) < 190 && Math.abs(this.player.y - enemy.y) < 70 && !this.raidActive) {
        enemy.body.setVelocityX(Math.sign(distance) * enemy.speed);
      } else {
        enemy.body.setVelocityX(0);
      }
      if (Math.abs(distance) < 38 && now - enemy.lastHit > 1150) {
        enemy.lastHit = now;
        const armor = this.playerState.substats["Iron Hide"];
        this.damagePlayer(Math.max(2, 8 - armor * 2));
      }
    });
  }

  updateLabels() {
    this.npcs.forEach((npc) => npc.label.setPosition(npc.x, npc.y - 34));
  }

  updateRegeneration(delta) {
    const rank = this.playerState.substats["Crimson Regen"];
    if (rank > 0 && this.playerState.health < this.playerState.maxHealth) {
      this.playerState.health = Math.min(this.playerState.maxHealth, this.playerState.health + delta * rank * 0.002);
    }
  }

  updateNearbyNpc() {
    const nearby = this.npcs.find((npc) => !npc.servant && Math.abs(npc.x - this.player.x) < 75 && Math.abs(npc.y - this.player.y) < 70);
    if (!nearby && this.currentNpc) {
      this.currentNpc = null;
      this.hud.hideInteraction();
    }
    if (nearby !== this.currentNpc) this.currentNpc = nearby ?? null;
  }

  jump() {
    if (this.raidActive || this.hud.statsPanel.visible || this.hud.interactionPanel.visible) return;
    if (this.player.body.blocked.down || this.player.body.touching.down) {
      const jumpHeight = this.origin.id === "ghost" ? -430 : -370;
      this.player.body.setVelocityY(jumpHeight);
    }
  }

  phaseDash() {
    if (this.origin.id !== "ghost" && this.playerState.substats["Shadow Step"] === 0) return;
    if (this.raidActive || this.playerState.essence < 5) return;
    const direction = this.facing;
    const multiplier = this.playerState.substats["Bat / Mist Form"] ? 2 : 1.5;
    this.playerState.essence -= 5;
    this.player.body.setVelocityX(direction * 360 * multiplier);
  }

  attack() {
    if (this.raidActive || this.hud.statsPanel.visible || this.hud.interactionPanel.visible || this.time.now - this.lastAttack < 430) return;
    this.lastAttack = this.time.now;
    const feedAttack = this.origin.id === "vampire";
    const damage = 16 + this.playerState.stats.strength * 2 +
      this.playerState.substats["Rending Claws"] * 5 + this.playerState.substats["Brute Force"] * 4;
    const target = this.enemies.find((enemy) => enemy.active &&
      Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y) < (this.origin.id === "werewolf" ? 88 : 66));
    if (!target) {
      this.hud.showNotice(feedAttack ? "Feed / Drain · no target in reach" : "Your attack cuts through empty air");
      return;
    }
    target.hp -= damage + (this.origin.id === "werewolf" ? 14 : 0);
    this.playerState.blood = Math.min(this.playerState.maxBlood, this.playerState.blood + (feedAttack ? 12 : this.playerState.substats["Blood Suck"] * 4));
    target.setAlpha(0.45);
    this.time.delayedCall(100, () => target.active && target.setAlpha(1));
    if (target.hp <= 0) this.killEnemy(target);
    else this.hud.showNotice(`${feedAttack ? "Feed / Drain" : this.origin.id === "werewolf" ? "Heavy Claw" : "Strike"} · ${target.name}`);
  }

  touchEnemy(enemy) {
    if (!enemy.active || this.time.now - (enemy.lastTouch ?? 0) < 1000) return;
    enemy.lastTouch = this.time.now;
    this.damagePlayer(5);
    if (enemy.name === "Bog Hound") this.damagePlayer(4, "poison");
  }

  killEnemy(enemy) {
    this.gainXp(45);
    this.village.threat = Math.min(100, this.village.threat + 12);
    if (this.origin.id === "necromancer") {
      this.playerState.minions += 1;
      this.servants.push({ name: "Skeleton Minion" });
      this.hud.showNotice("The dead rise as a skeleton minion");
    } else {
      this.hud.showNotice(`${enemy.name} slain · 45 XP`);
    }
    enemy.label.destroy();
    this.enemies = this.enemies.filter((entry) => entry !== enemy);
    enemy.destroy();
  }

  interact() {
    if (this.raidActive) return;
    if (this.currentNpc) {
      this.showNpcActions(this.currentNpc);
      return;
    }
    if (this.player.x < 500) {
      this.playerState.health = this.playerState.maxHealth;
      this.playerState.blood = this.playerState.maxBlood;
      this.playerState.essence = this.playerState.maxEssence;
      this.hud.showNotice("Rested at your lair · resources restored");
      return;
    }
    this.hud.showNotice("Approach a villager or return to your lair");
  }

  showNpcActions(npc) {
    const actions = [
      { label: "Talk", run: () => this.talk(npc) },
      { label: "Trade", run: () => this.trade(npc) }
    ];
    if (this.origin.id === "vampire") actions.push({ label: "Feed / Drain", run: () => this.feedNpc(npc) });
    if (this.canTurnServant()) actions.push({ label: "Turn / Raise", run: () => this.turnNpc(npc) });
    this.hud.showInteraction(npc, actions);
  }

  talk(npc) {
    const charisma = this.playerState.substats["Lord's Presence"] + this.playerState.substats.Mesmerize;
    this.village.trust = Phaser.Math.Clamp(this.village.trust + 2 + charisma, 0, 100);
    this.hud.showNotice(npc.role === "guard" ? "The guard eyes you, but lets you pass." : `${npc.name} speaks in hushed tones.`);
    this.hud.hideInteraction();
  }

  trade(npc) {
    if (npc.role === "alchemist") {
      this.playerState.darkAlchemy = Math.min(3, this.playerState.darkAlchemy + 1);
      this.playerState.potions += 1;
      this.playerState.essence = Math.min(this.playerState.maxEssence, this.playerState.essence + 15);
      this.gainXp(30);
      this.hud.showNotice(`Dark Alchemy advanced to Lv. ${this.playerState.darkAlchemy}`);
      this.checkEvolution();
    } else if (this.playerState.essence >= 10) {
      this.playerState.essence -= 10;
      this.playerState.potions += 1;
      this.playerState.health = Math.min(this.playerState.maxHealth, this.playerState.health + 30);
      this.hud.showNotice(`${npc.name} trades a tonic · health restored`);
    } else {
      this.hud.showNotice("You need 10 essence for a tonic");
    }
    this.hud.hideInteraction();
  }

  feedNpc(npc) {
    if (npc.role === "guard" && this.village.trust > 30 && this.playerState.substats.Mesmerize === 0) {
      this.hud.showNotice("The guard resists; unlock Mesmerize or lower village trust");
      return;
    }
    this.playerState.health = Math.min(this.playerState.maxHealth, this.playerState.health + 18);
    this.playerState.blood = Math.min(this.playerState.maxBlood, this.playerState.blood + 25);
    this.village.trust = Phaser.Math.Clamp(this.village.trust - 18, 0, 100);
    this.village.dread = Phaser.Math.Clamp(this.village.dread + 18, 0, 100);
    this.village.threat = Math.min(100, this.village.threat + 22);
    this.hud.showNotice(`You drain ${npc.name} · village dread rises`);
    this.hud.hideInteraction();
  }

  canTurnServant() {
    return this.origin.id === "necromancer" ||
      (this.origin.id === "vampire" && this.playerState.substats["Pure Blood"] > 0);
  }

  turnNpc(npc) {
    if (!this.canTurnServant()) return;
    npc.servant = true;
    npc.label.setText(`${npc.name} · Servant`);
    npc.setFillStyle(0x694957);
    this.servants.push(npc);
    this.village.trust = Phaser.Math.Clamp(this.village.trust - 10, 0, 100);
    this.village.dread = Phaser.Math.Clamp(this.village.dread + 14, 0, 100);
    this.village.threat = Math.min(100, this.village.threat + 18);
    this.hud.showNotice(`${npc.name} is bound as a servant`);
    this.hud.hideInteraction();
  }

  brew() {
    if (this.player.x > 470) {
      this.hud.showNotice("Return to the cauldron in your lair to brew");
      return;
    }
    if (this.playerState.darkAlchemy < 1) {
      this.hud.showNotice("Learn basic alchemy from the village Alchemist");
      return;
    }
    if (this.playerState.blood < 10) {
      this.hud.showNotice("Not enough blood to brew");
      return;
    }
    this.playerState.blood -= 10;
    this.playerState.essence = Math.min(this.playerState.maxEssence, this.playerState.essence + 20);
    this.playerState.potions += 1;
    this.playerState.darkAlchemy = Math.min(3, this.playerState.darkAlchemy + 1);
    this.gainXp(35);
    this.checkEvolution();
    this.hud.showNotice(this.playerState.evolutionUnlocked
      ? "Plague Doctor evolution unlocked!"
      : `Potion brewed · Dark Alchemy Lv. ${this.playerState.darkAlchemy}`);
  }

  checkEvolution() {
    if (this.playerState.darkAlchemy >= 3 && !this.playerState.evolutionUnlocked) {
      this.playerState.evolutionUnlocked = true;
      this.hud.showNotice("HIDDEN EVOLUTION UNLOCKED · PLAGUE DOCTOR");
    }
  }

  spendCorePoint(stat) {
    const player = this.playerState;
    if (!coreStatNames.includes(stat) || player.points < 1) return false;
    player.stats[stat] += 1;
    player.points -= 1;
    if (stat === "vitality") {
      player.maxHealth += 8;
      player.health = Math.min(player.maxHealth, player.health + 8);
    }
    if (stat === "bloodline") player.maxBlood += 8;
    if (stat === "will") player.maxEssence += 8;
    return true;
  }

  spendSubstat(stat, name) {
    const player = this.playerState;
    if (player.points < 1 || player.stats[stat] < 1 || !(name in player.substats)) return false;
    player.substats[name] += 1;
    player.points -= 1;
    if (name === "Sanguine Pool") player.maxBlood += 10;
    if (name === "Hemomancy" && player.blood >= 5) {
      player.blood -= 5;
      player.health = Math.min(player.maxHealth, player.health + 12);
    }
    return true;
  }

  gainXp(amount) {
    const player = this.playerState;
    player.xp += amount;
    while (player.xp >= player.nextXp) {
      player.xp -= player.nextXp;
      player.level += 1;
      player.points += 1;
      player.nextXp = 100 + (player.level - 1) * 50;
      this.hud.showNotice(`Level ${player.level} · 1 stat point gained`);
    }
  }

  damagePlayer(amount, type = "physical") {
    if (type === "poison" && (this.origin.id === "zombie" || this.playerState.substats["Toxin Immunity"])) return;
    const reduction = Math.min(0.9, (this.origin.id === "human" ? 0.08 : 0) +
      (type === "physical" ? this.playerState.substats.Blur * 0.08 : 0));
    this.playerState.health = Math.max(0, this.playerState.health - amount * (1 - reduction));
    this.checkPlayerDeath();
  }

  checkPlayerDeath() {
    if (this.playerState.health > 0) return;
    this.playerState.health = this.playerState.maxHealth;
    this.playerState.blood = Math.max(0, this.playerState.blood - 15);
    this.player.setPosition(160, 560);
    this.player.body.setVelocity(0, 0);
    this.hud.showNotice("You awaken beside the coffin · blood lost");
  }

  beginRaid() {
    this.raidActive = true;
    this.physics.world.pause();
    const power = 35 + this.village.threat;
    const defense = this.lairLevel * 25 + this.servants.length * 18 + this.playerState.stats.will * 2;
    this.raidPower = power;
    this.raidDefense = defense;
    this.hud.showRaid(power, defense, this.servants.length);
  }

  resolveRaid(choice) {
    if (!this.raidActive) return;
    this.hud.raidPanel.setVisible(false);
    this.physics.world.resume();
    this.raidActive = false;
    if (choice === "mist") {
      this.player.setPosition(160, 560);
      this.player.body.setVelocity(0, 0);
      this.playerState.health = Math.max(1, this.playerState.health - Math.max(0, this.raidPower - this.raidDefense) * 0.3);
      this.hud.showNotice(`You dissolve into mist and defend · raid power ${this.raidPower}`);
    } else if (this.raidDefense >= this.raidPower) {
      this.hud.showNotice("Your servants repel the coalition · lair stands");
    } else {
      const losses = Math.min(this.servants.length, Math.ceil((this.raidPower - this.raidDefense) / 18));
      for (let index = 0; index < losses; index += 1) {
        const lost = this.servants.pop();
        if (lost?.name === "Skeleton Minion") this.playerState.minions = Math.max(0, this.playerState.minions - 1);
        if (lost?.servant) {
          lost.servant = false;
          lost.label.setText(lost.name);
          lost.setFillStyle(lost.color);
        }
      }
      this.hud.showNotice(`Raid broke through · ${losses} servant${losses === 1 ? "" : "s"} lost`);
    }
    this.village.threat = 35;
  }
}
