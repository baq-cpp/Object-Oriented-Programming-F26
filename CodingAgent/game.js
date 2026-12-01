/* Game Explorer: a self-contained Phaser top-down school game. */
const WORLD = { width: 960, height: 600, tile: 48 };

class Character extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, texture, name, outfitStyle, item) {
    super(scene, x, y, texture);
    this.characterName = name;
    this.outfitStyle = outfitStyle;
    this.item = item;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setCollideWorldBounds(true);
    this.setDepth(10);
    this.createNameplate(scene);
  }

  createNameplate(scene) {
    this.nameplate = scene.add.text(this.x, this.y - 29, this.characterName, {
      fontFamily: "Arial", fontSize: "12px", color: "#ffffff", stroke: "#1e293b", strokeThickness: 3
    }).setOrigin(0.5).setDepth(20);
  }

  updateNameplate() { this.nameplate?.setPosition(this.x, this.y - 29); }

  moveWithVelocity(x, y, speed = 150) {
    const vector = new Phaser.Math.Vector2(x, y).normalize().scale(speed);
    this.setVelocity(vector.x, vector.y);
  }

  stop() { this.setVelocity(0, 0); }

  destroy(fromScene) { this.nameplate?.destroy(); super.destroy(fromScene); }
}

class Player extends Character {
  constructor(scene, x, y) {
    super(scene, x, y, "player", "Maya", "blue hoodie", "school badge");
    this.speed = 180;
    this.inventory = [this.item];
  }

  receiveItem(item) {
    if (!item) return;
    this.inventory.push(item);
    this.item = item;
  }

  giveItem(item) {
    const index = this.inventory.indexOf(item);
    if (index < 0) return false;
    this.inventory.splice(index, 1);
    this.item = this.inventory[this.inventory.length - 1] || "school badge";
    return true;
  }

  update(cursors, keys) {
    let x = 0, y = 0;
    if (cursors.left.isDown || keys.A.isDown) x -= 1;
    if (cursors.right.isDown || keys.D.isDown) x += 1;
    if (cursors.up.isDown || keys.W.isDown) y -= 1;
    if (cursors.down.isDown || keys.S.isDown) y += 1;
    x || y ? this.moveWithVelocity(x, y, this.speed) : this.stop();
    this.updateNameplate();
  }
}

class NPC extends Character {
  constructor(scene, x, y, name, outfitStyle, item, color, dialogue) {
    super(scene, x, y, "npc-" + color, name, outfitStyle, item);
    this.dialogue = dialogue;
    this.patrolTarget = this.randomPatrolTarget();
    this.pauseUntil = 0;
    this.speed = 45;
  }

  randomPatrolTarget() {
    // These destinations are all inside the open quad. Keeping the target
    // list explicit prevents an NPC from choosing a building or wall as a
    // destination and makes the patrol behavior reliably walkable.
    const points = [
      [335, 205], [475, 205], [625, 205],
      [350, 300], [480, 300], [615, 300],
      [350, 395], [480, 395], [615, 395]
    ];
    const [x, y] = Phaser.Utils.Array.GetRandom(points);
    return new Phaser.Math.Vector2(x, y);
  }

  update(time) {
    if (time < this.pauseUntil) { this.stop(); this.updateNameplate(); return; }
    if (Phaser.Math.Distance.Between(this.x, this.y, this.patrolTarget.x, this.patrolTarget.y) < 8) {
      this.pauseUntil = time + 900 + Math.random() * 1000;
      this.patrolTarget = this.randomPatrolTarget();
      this.stop();
    } else {
      const direction = this.patrolTarget.clone().subtract(new Phaser.Math.Vector2(this.x, this.y)).normalize();
      this.moveWithVelocity(direction.x, direction.y, this.speed);
    }
    this.updateNameplate();
  }
}

class SchoolScene extends Phaser.Scene {
  constructor() { super("SchoolScene"); this.collectedItems = 0; }

  create() {
    this.createTextures();
    this.drawSchool();
    this.player = new Player(this, 150, 450);
    this.npcs = [
      new NPC(this, 335, 205, "Alex", "green varsity jacket", "library pass", "green", "The library pass opens the quiet study room. Keep exploring!"),
      new NPC(this, 615, 205, "Jordan", "golden sweater", "lost pencil", "gold", "I dropped a pencil somewhere near the quad. Could you help me find it?"),
      new NPC(this, 480, 395, "Riley", "purple cardigan", "club flyer", "purple", "The robotics club meets after school. Everyone is welcome!")
    ];
    this.items = this.physics.add.staticGroup();
    this.createItems();
    this.createCollisions();
    this.configureInput();
    this.createUi();
    this.npcDialogueCooldown = 0;
  }

  createTextures() {
    const g = this.make.graphics({ add: false });
    const texture = (key, fill, shape = "circle") => { g.clear(); g.fillStyle(fill, 1); shape === "circle" ? g.fillCircle(18, 18, 17) : g.fillRoundedRect(1, 1, 34, 34, 8); g.generateTexture(key, 36, 36); };
    texture("player", 0x4f8cff, "rounded"); texture("npc-green", 0x46b87b, "rounded"); texture("npc-gold", 0xf1b84b, "rounded"); texture("npc-purple", 0xb477e8, "rounded");
    g.clear().fillStyle(0xf8d34a, 1).fillCircle(10, 10, 9).lineStyle(2, 0x7c5b13, 1).strokeCircle(10, 10, 9).generateTexture("badge", 20, 20);
    g.destroy();
  }

  drawSchool() {
    const graphics = this.add.graphics();
    graphics.fillStyle(0x17233d).fillRect(0, 0, WORLD.width, WORLD.height);
    graphics.fillStyle(0x31415f).fillRect(55, 90, 850, 420);
    graphics.fillStyle(0x4e627f).fillRect(78, 113, 804, 374);
    graphics.fillStyle(0x77906b).fillRect(258, 145, 445, 300);
    graphics.fillStyle(0x91ad7b).fillRect(278, 165, 405, 260);
    graphics.lineStyle(4, 0xc7d99c).strokeRect(278, 165, 405, 260);
    graphics.fillStyle(0xc8a676).fillRect(78, 113, 140, 95).fillRect(742, 113, 140, 95).fillRect(78, 392, 140, 95).fillRect(742, 392, 140, 95);
    graphics.fillStyle(0x263755).fillRect(78, 225, 140, 145).fillRect(742, 225, 140, 145);
    graphics.fillStyle(0xe2e8f0).fillRect(395, 92, 170, 42); graphics.lineStyle(2, 0x17233d).strokeRect(395, 92, 170, 42);
    this.add.text(480, 113, "WESTWOOD ACADEMY", { fontFamily: "Arial", fontSize: "16px", color: "#17233d", fontStyle: "bold" }).setOrigin(.5);
    this.add.text(480, 300, "THE QUAD", { fontFamily: "Arial", fontSize: "22px", color: "#dbe7b7", fontStyle: "bold" }).setOrigin(.5).setAlpha(.7);
    this.add.text(148, 150, "LIBRARY", { fontSize: "14px", color: "#17233d", fontStyle: "bold" }).setOrigin(.5);
    this.add.text(812, 150, "CAFETERIA", { fontSize: "14px", color: "#17233d", fontStyle: "bold" }).setOrigin(.5);
    this.add.text(148, 440, "ART ROOM", { fontSize: "14px", color: "#17233d", fontStyle: "bold" }).setOrigin(.5);
    this.add.text(812, 440, "GYM", { fontSize: "14px", color: "#17233d", fontStyle: "bold" }).setOrigin(.5);
    this.add.text(480, 570, "WASD / ARROWS to move  •  E to interact", { fontSize: "16px", color: "#cbd5e1" }).setOrigin(.5);
  }

  createItems() {
    const itemData = [{ x: 410, y: 220, label: "Badge" }, { x: 560, y: 395, label: "Pencil" }, { x: 790, y: 300, label: "Flyer" }];
    itemData.forEach(({ x, y, label }) => {
      const item = this.add.circle(x, y, 10, 0xf8d34a).setStrokeStyle(2, 0x7c5b13).setDepth(5);
      item.itemLabel = label; this.items.add(item);
      item.labelText = this.add.text(x, y + 17, label, { fontSize: "11px", color: "#fff4bb", stroke: "#1e293b", strokeThickness: 3 }).setOrigin(.5).setDepth(5);
    });
  }

  createCollisions() {
    const blockers = this.physics.add.staticGroup();
    [[148, 250, 140, 18], [812, 250, 140, 18], [148, 350, 140, 18], [812, 350, 140, 18], [480, 150, 330, 18], [480, 450, 330, 18]].forEach(([x, y, w, h]) => { const wall = this.add.rectangle(x, y, w, h, 0x243452).setVisible(false); this.physics.add.existing(wall, true); blockers.add(wall); });
    this.physics.add.collider(this.player, blockers); this.npcs.forEach(npc => this.physics.add.collider(npc, blockers));
    // Characters occupy space in the same world: the player cannot walk
    // through an NPC, and NPCs cannot walk through the player.
    this.npcs.forEach(npc => this.physics.add.collider(this.player, npc));
    this.npcs.forEach((npc, index) => { for (let next = index + 1; next < this.npcs.length; next += 1) this.physics.add.collider(npc, this.npcs[next]); });
  }

  configureInput() { this.cursors = this.input.keyboard.createCursorKeys(); this.keys = this.input.keyboard.addKeys("W,A,S,D"); this.interactKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E); }

  createUi() {
    this.dialogueBox = this.add.rectangle(480, 525, 760, 72, 0x101827, .94).setStrokeStyle(2, 0x91a4d2).setDepth(30).setVisible(false);
    this.dialogueText = this.add.text(480, 525, "", { fontFamily: "Arial", fontSize: "17px", color: "#ffffff", align: "center", wordWrap: { width: 680 } }).setOrigin(.5).setDepth(31);
    this.hud = this.add.text(18, 18, "Items: 0 / 3", { fontSize: "16px", color: "#ffffff", backgroundColor: "#17233dcc", padding: { x: 10, y: 7 } }).setDepth(30);
    this.targetIndicator = this.add.graphics().setDepth(25);
    this.targetHint = this.add.text(0, 0, "", { fontFamily: "Arial", fontSize: "13px", color: "#fff4bb", backgroundColor: "#17233dcc", padding: { x: 6, y: 4 } }).setOrigin(.5, 1).setDepth(26).setVisible(false);
    this.statusElement = document.getElementById("status-text");
  }

  nearestTarget(maxDistance = Infinity) {
    const targets = [...this.npcs, ...this.items.getChildren()];
    return targets
      .map(target => ({ target, distance: Phaser.Math.Distance.Between(this.player.x, this.player.y, target.x, target.y) }))
      .filter(entry => entry.distance <= maxDistance)
      .sort((a, b) => a.distance - b.distance)[0]?.target;
  }

  updateTargetIndicator() {
    const target = this.nearestTarget(105);
    this.targetIndicator.clear();
    this.targetHint.setVisible(Boolean(target));
    if (!target) return;
    const isNpc = target instanceof NPC;
    const color = isNpc ? 0xa5b4fc : 0xf8d34a;
    this.targetIndicator.lineStyle(3, color, 0.95).strokeCircle(target.x, target.y, 25);
    this.targetIndicator.lineStyle(2, color, 0.45).strokeCircle(target.x, target.y, 31);
    this.targetHint.setPosition(target.x, target.y - 34).setText(`E · ${isNpc ? "talk / exchange" : "pick up"}`);
  }

  interact() {
    const target = this.nearestTarget(62); if (!target) return;
    if (target instanceof NPC) {
      const offered = this.player.item;
      const received = target.item;
      if (offered && received) {
        this.player.giveItem(offered);
        this.player.receiveItem(received);
        target.item = offered;
        this.showDialogue(target.characterName, `Let’s trade! You gave the ${offered} and received the ${received}.`);
        this.statusElement.textContent = `Exchanged ${offered} for ${received} with ${target.characterName}.`;
      } else {
        this.showDialogue(target.characterName, target.dialogue);
        this.statusElement.textContent = `Talking with ${target.characterName}.`;
      }
    } else {
      this.collectedItems++;
      const label = target.itemLabel;
      this.player.receiveItem(label);
      target.labelText?.destroy();
      target.destroy();
      this.showDialogue("You found something!", `You picked up the ${label}. Bring it to a classmate to trade.`);
      this.hud.setText(`Items: ${this.collectedItems} / 3\nCarrying: ${this.player.item}`);
      this.statusElement.textContent = this.collectedItems === 3 ? "All items collected! Trade with a classmate." : `${label} collected · Keep exploring.`;
    }
  }

  showDialogue(speaker, message) { this.dialogueBox.setVisible(true); this.dialogueText.setText(`${speaker}: ${message}`); this.time.delayedCall(4200, () => { this.dialogueBox.setVisible(false); }); }

  tryNpcDialogue(time) {
    if (time < this.npcDialogueCooldown) return;
    for (let i = 0; i < this.npcs.length; i += 1) {
      for (let j = i + 1; j < this.npcs.length; j += 1) {
        const first = this.npcs[i]; const second = this.npcs[j];
        if (Phaser.Math.Distance.Between(first.x, first.y, second.x, second.y) < 72) {
          first.stop(); second.stop();
          this.showDialogue(`${first.characterName} ↔ ${second.characterName}`, "NPCs can chat while they patrol, but only Maya can pick up or exchange items.");
          this.npcDialogueCooldown = time + 5200;
          return;
        }
      }
    }
  }

  update(time) {
    this.player.update(this.cursors, this.keys);
    this.npcs.forEach(npc => npc.update(time));
    this.tryNpcDialogue(time);
    this.updateTargetIndicator();
    if (Phaser.Input.Keyboard.JustDown(this.interactKey)) this.interact();
  }
}

new Phaser.Game({ type: Phaser.AUTO, parent: "game-container", width: WORLD.width, height: WORLD.height, backgroundColor: "#17233d", physics: { default: "arcade", arcade: { debug: false } }, scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, scene: [SchoolScene] });
