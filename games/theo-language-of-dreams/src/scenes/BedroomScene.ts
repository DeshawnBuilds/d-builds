import Phaser from "phaser";
import { S } from "../core/services";
import { BaseScene } from "./BaseScene";
import { CSS, PALETTE } from "../config";
import { InteractiveObject } from "../components/InteractiveObject";
import { Pips, text } from "../components/ui";
import type { ClueDef } from "../types";

/**
 * ENV-02 — Theo's bedroom, by night (the bed begins a dream) and by day
 * (the waking clues: the adventure's number hiding in ordinary things).
 */
export class BedroomScene extends BaseScene {
  private night = true;
  private theo!: Phaser.GameObjects.Image; private asleep!: Phaser.GameObjects.Image;
  private bedIO!: InteractiveObject;
  private clueIO = new Map<string, InteractiveObject>();
  private birds: Phaser.GameObjects.Image[] = []; private stars: Phaser.GameObjects.Image[] = [];
  private clockText!: Phaser.GameObjects.Text; private clock!: Phaser.GameObjects.Image;
  private counting = false;

  constructor() { super("Bedroom"); }

  create(): void {
    const E = S.engine, reduced = S.save.data.settings.reducedMotion;
    this.night = !E.is("waking", "puzzles");
    this.begin("bedroom", this.night ? "night" : "day");
    this.clueIO.clear(); this.birds = []; this.stars = []; this.counting = false;
    const p = this.env.points, n = E.n;

    // Father's unfinished staircase drawing, with the adventure's stars
    const drawing = S.assets.image(this, "obj.drawing.staircase", p.drawing[0], p.drawing[1]).setOrigin(0.5, 1);
    this.env.add("back", drawing);
    const [sx, sy, sw, sh] = p.drawingStars as number[];
    const left = drawing.x - S.assets.width("obj.drawing.staircase") / 2, top = drawing.y - S.assets.height("obj.drawing.staircase");
    for (let i = 0; i < n; i++) {
      const star = S.assets.image(this, "obj.star", left + sx + (sw * (i + 0.5)) / n, top + sy + sh / 2 + (i % 2 ? -8 : 6), Math.min(0.62, (sw / n / 64) * 0.95)).setAngle(i * 17 - 12);
      this.env.add("back", star); this.stars.push(star);
    }

    // Birds outside the window (daytime)
    if (!this.night) {
      const [bx0, bx1, by] = p.birds as number[];
      for (let i = 0; i < n; i++) {
        const bird = S.assets.image(this, "obj.bird", n === 1 ? (bx0 + bx1) / 2 : bx0 + ((bx1 - bx0) * i) / (n - 1), by + 4, Math.min(0.62, ((bx1 - bx0) / n / 72) * 1.1)).setOrigin(0.5, 1);
        if (i % 2) bird.setFlipX(true);
        this.env.add("far", bird); this.birds.push(bird);
        if (!reduced) this.tweens.add({ targets: bird, y: bird.y - 3, duration: 500 + i * 130, yoyo: true, repeat: -1, repeatDelay: 1800 + i * 600, ease: "Sine.easeOut" });
      }
    }

    // Bedside clock
    this.clock = S.assets.image(this, "obj.clock", p.clock[0], p.clock[1], 0.72).setOrigin(0.5, 1);
    this.env.add("objects", this.clock);
    const cw = S.assets.width("obj.clock") * 0.72, ch = S.assets.height("obj.clock") * 0.72;
    this.clockText = text(this, this.clock.x - cw / 2 + cw * (27 + 48) / 150, this.clock.y - ch + ch * (30 + 22) / 110, this.night ? "11:11" : S.numbers.clock(E.number.id), 22, { color: CSS.gold, weight: "800" });
    this.clockText.setData("noTint", true);
    this.env.add("objects", this.clockText);

    // Theo: awake or asleep
    this.theo = S.assets.image(this, "char.theo.stand", p.theo[0], p.theo[1], 0.86).setOrigin(0.485, 0.987);
    this.asleep = S.assets.image(this, "char.theo.sleep", p.theoSleep[0], p.theoSleep[1]).setOrigin(0.5, 1).setAlpha(0);
    this.env.add("characters", this.asleep); this.env.add("characters", this.theo);
    if (!reduced) {
      this.tweens.add({ targets: this.theo, scaleY: this.theo.scaleY * 1.012, duration: 2300, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      this.tweens.add({ targets: this.asleep, scaleY: this.asleep.scaleY * 1.025, duration: 2900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }

    // Bed
    const [bx, by, bw, bh] = p.bed as number[];
    const bed = this.add.zone(bx + bw / 2, by + bh / 2, bw, bh);
    this.env.add("objects", bed);
    this.bedIO = new InteractiveObject(this, bed, { label: "Theo's bed: go to sleep", sound: "place", glowScale: 0.55, onTap: () => void this.onBed() });

    // Quiet memories
    const glove = this.add.zone(240, 455, 240, 110); this.env.add("objects", glove);
    new InteractiveObject(this, glove, { label: "Baseball glove and ball", onTap: () => { if (!S.dialogue.busy) S.dialogue.caption("bedroom.glove"); } });
    const photos = this.add.zone(1010, 210, 380, 240); this.env.add("objects", photos);
    new InteractiveObject(this, photos, { label: "Family photographs", glowScale: 0.5, onTap: () => { if (!S.dialogue.busy) S.dialogue.caption("bedroom.photos"); } });

    this.setHud();
    this.events.on(Phaser.Scenes.Events.RESUME, () => { this.setHud(); void this.afterPuzzles(); });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.RESUME));
    void this.story();
  }

  private setHud(): void {
    this.hud.enterScene();
    this.hud.setFeather(() => void this.hint());
    this.hud.setBack(() => this.go("Attic"), "Go up to the attic");
  }

  private async story(): Promise<void> {
    const E = S.engine;
    if (E.is("waking")) {
      if (!E.flag("wokeUp")) {
        this.locked = true;
        this.theo.setAlpha(0); this.asleep.setAlpha(1);
        await this.wait(1200);
        await this.say("waking.1");
        await Promise.all([this.tw({ targets: this.asleep, alpha: 0, duration: 700 }), this.tw({ targets: this.theo, alpha: 1, duration: 900 })]);
        await this.say("waking.2");
        E.setFlag("wokeUp");
        this.locked = false;
      }
      this.setupClues();
      if (E.allCluesFound()) void this.cluesDone();
    } else if (E.is("puzzles")) {
      this.setupClues();
      await this.wait(700);
      this.startPuzzles();
    } else if (E.is("sleep", "return-sleep", "complete")) {
      this.bedIO.setInviting(true);
      await this.wait(700);
      if (E.is("return-sleep")) S.dialogue.caption("night.return"); else if (E.is("sleep")) S.dialogue.caption("bedroom.night");
    }
  }

  override async hint(): Promise<void> {
    if (S.dialogue.busy || this.counting) return;
    const E = S.engine;
    if (E.is("puzzles")) { this.startPuzzles(); return; }
    if (E.is("waking")) {
      await this.say("hint.waking");
      for (const [id, io] of this.clueIO) if (!E.progress.cluesFound.includes(id)) io.flash();
      return;
    }
    if (E.is("sleep", "return-sleep", "complete")) { await this.say("hint.sleep"); this.bedIO.flash(); return; }
    await this.say("hint.free");
  }

  // ---------------------------------------------------------------- sleep
  private async onBed(): Promise<void> {
    const E = S.engine;
    if (!this.night) { if (!S.dialogue.busy) void this.hint(); return; }
    if (!E.is("sleep", "return-sleep", "complete")) { void this.hint(); return; }
    this.locked = true;
    this.bedIO.setInviting(false);
    S.audio.sfx("paper", { gain: 0.6 });
    await Promise.all([this.tw({ targets: this.theo, alpha: 0, duration: 600 }), this.tw({ targets: this.asleep, alpha: 1, duration: 900 })]);
    await this.say("bedroom.sleep");
    S.audio.sfx("whoosh", { gain: 0.5 });
    this.go("DreamTransition", undefined, 1600);
  }

  // ---------------------------------------------------------------- waking clues
  private setupClues(): void {
    const E = S.engine, found = E.progress.cluesFound;
    const make = (clue: ClueDef, target: any, label: string, opts: object = {}) => {
      if (this.clueIO.has(clue.id)) return;
      const io = new InteractiveObject(this, target, { label, sound: null, nudge: false, onTap: () => void this.onClue(clue), ...opts });
      this.clueIO.set(clue.id, io);
      if (E.is("waking") && !found.includes(clue.id)) io.setInviting(true);
    };
    const p = this.env.points;
    for (const clue of E.adventure.clues) {
      if (clue.type === "birds") {
        const z = this.add.zone(p.window[0], p.window[1] + 20, p.window[2] * 1.7, p.window[2] * 1.5); this.env.add("objects", z);
        make(clue, z, "Birds outside the window", { glowScale: 0.7 });
      } else if (clue.type === "stars") {
        const z = this.add.zone(p.drawing[0], p.drawing[1] - 150, 240, 300); this.env.add("objects", z);
        make(clue, z, "Dad's staircase drawing", { glowScale: 0.7, glint: { dx: 0, dy: -110 } });
      } else if (clue.type === "clock") {
        make(clue, this.clock, "The bedside clock", { size: { w: 130, h: 110 } });
      }
    }
  }

  private async onClue(clue: ClueDef): Promise<void> {
    const E = S.engine;
    if (this.counting || S.dialogue.busy) return;
    this.counting = true;
    const io = this.clueIO.get(clue.id)!;
    io.setInviting(false);
    const n = E.n;
    const b = io.bounds();
    const pips = new Pips(this, b.centerX, Math.max(70, b.y - 34), n);
    pips.container.setDepth(70);
    const beat = async (i: number, target: any | null) => {
      S.audio.tone(i); pips.fill(i);
      if (target) {
        const s = target.scale;
        this.tweens.add({ targets: target, scale: s * 1.35, duration: 170, yoyo: true, ease: "Sine.easeOut" });
      }
      await this.wait(560);
    };
    if (clue.type === "birds") for (let i = 0; i < n; i++) await beat(i, this.birds[i]);
    else if (clue.type === "stars") for (let i = 0; i < n; i++) await beat(i, this.stars[i]);
    else {
      // The repeating digits on the clock light up one by one.
      const digits = S.numbers.clock(E.number.id).replace(":", "").length;
      for (let i = 0; i < Math.max(n, 1); i++) {
        S.audio.tone(i); pips.fill(i);
        this.tweens.add({ targets: this.clockText, scale: 1.3, duration: 170, yoyo: true });
        await this.wait(digits ? 560 : 560);
      }
    }
    S.audio.sfx("chime", { gain: 0.7 });
    const all = E.findClue(clue.id);
    await this.say(clue.line);
    pips.destroy();
    this.counting = false;
    if (all) await this.cluesDone();
  }

  private async cluesDone(): Promise<void> {
    if (!S.engine.is("waking")) return;
    this.locked = true;
    await this.wait(500);
    S.audio.sfx("wing");
    await this.say("waking.all");
    S.engine.setStep("puzzles");
    this.locked = false;
    this.startPuzzles();
  }

  // ---------------------------------------------------------------- puzzles
  private startPuzzles(): void {
    if (this.scene.isActive("Puzzle") || this.scene.isPaused()) return;
    this.scene.launch("Puzzle");
    this.scene.pause();
  }

  private async afterPuzzles(): Promise<void> {
    const E = S.engine;
    if (!E.is("puzzles") || E.nextPuzzle() !== null) return;
    this.locked = true;
    await this.say("puzzles.done");
    E.setStep("return-sleep");
    this.cameras.main.fadeOut(900, 20, 28, 48);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.restart());
  }
}
