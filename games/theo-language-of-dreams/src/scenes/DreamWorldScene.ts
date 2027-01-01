import Phaser from "phaser";
import { S } from "../core/services";
import { BaseScene } from "./BaseScene";
import { E2E, H, PALETTE, T, W } from "../config";
import { InteractiveObject } from "../components/InteractiveObject";
import { OrbChoice } from "../components/OrbChoice";
import { EmotionSelector } from "../components/EmotionSelector";
import { BreathingGuide } from "../components/BreathingGuide";
import { Pips } from "../components/ui";
import type { RegulationSession } from "../systems/RegulationSystem";

/** Where the feet (or base) sit inside each pose, as a fraction of the sprite. */
const ORIGINS: Record<string, [number, number]> = {
  "char.theo.stand": [0.485, 0.987], "char.theo.reach": [0.373, 0.987], "char.theo.sit": [0.5, 0.99],
  "animal.horse.stand": [0.545, 0.955], "animal.horse.tap": [0.545, 0.955], "animal.horse.greet": [0.545, 0.955],
};

/**
 * ENV-05 — the dream world. One scene plays every animal adventure from data:
 *   dream   → meet the animal and watch its signature action (count it)
 *   return  → the patience interaction: give space, breathe or wait, earn trust
 *   reflect → Amaru's question, a feeling, a colour
 * Nothing here is specific to the horse or to the number three.
 */
export class DreamWorldScene extends BaseScene {
  private animal!: Phaser.GameObjects.Image; private animalIO!: InteractiveObject;
  private theo!: Phaser.GameObjects.Image;
  private session: RegulationSession | null = null;
  private guide: BreathingGuide | null = null;
  private modeChoice: OrbChoice | null = null;
  private pips: Pips | null = null;
  private far!: { x: number; y: number; s: number }; private near!: { x: number; y: number; s: number };
  private stepBacks = 0; private phase: "dream" | "return" | "greet" | "reflect" | "idle" = "idle";
  private signatureRunning = false;

  constructor() { super("DreamWorld"); }

  create(): void {
    const E = S.engine, reduced = S.save.data.settings.reducedMotion;
    this.begin(E.adventure.environmentId);
    this.session = null; this.guide = null; this.modeChoice = null; this.pips = null; this.stepBacks = 0; this.phase = "idle"; this.signatureRunning = false;
    const p = this.env.points, a = E.animal.assets!;
    this.far = { x: p.animalFar[0], y: p.animalFar[1], s: 0.5 };
    this.near = { x: p.animalNear[0], y: p.animalNear[1], s: 0.8 };

    const amaru = S.assets.image(this, "char.amaru.perch", p.amaru[0], p.amaru[1], 0.52).setOrigin(0.5, 0.975);
    this.env.add("characters", amaru);
    new InteractiveObject(this, amaru, { label: "Amaru the owl", sound: "wing", onTap: () => void this.hint() });

    this.animal = S.assets.image(this, a.stand, this.far.x, this.far.y, this.far.s).setOrigin(...(ORIGINS[a.stand] ?? [0.5, 1]));
    this.env.add("characters", this.animal);
    this.animalIO = new InteractiveObject(this, this.animal, { label: `The ${E.animal.shortName ?? E.animal.displayName}`, sound: null, nudge: false, glowScale: 0.55, size: { w: 250, h: 220 }, centre: { dx: -10, dy: -100 }, onTap: () => void this.onAnimal() });

    this.theo = S.assets.image(this, "char.theo.stand", p.theo[0], p.theo[1], 0.78).setOrigin(...ORIGINS["char.theo.stand"]);
    this.env.add("fg", this.theo);

    const mist = S.assets.image(this, "obj.mist", p.mist[0], p.mist[1]).setAlpha(0.75);
    this.env.add("atmosphere", mist);
    if (!reduced) {
      this.tweens.add({ targets: mist, x: mist.x + 60, alpha: 0.55, duration: 9000, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      this.tweens.add({ targets: amaru, scaleY: amaru.scaleY * 1.015, duration: 2800, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      this.tweens.add({ targets: this.theo, scaleY: this.theo.scaleY * 1.012, duration: 2300, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }

    this.hud.setFeather(() => void this.hint());
    this.hud.setBack(null);
    if (E.is("return")) void this.runReturn();
    else if (E.is("reflect")) { this.placeAnimal(1, true); this.env.setWarmth(1, 10); void this.runReflect(); }
    else { if (!E.is("dream")) E.setStep("dream"); void this.runDream(); }
  }

  update(time: number, delta: number): void {
    super.update(time);
    if (this.phase === "return" && this.session && !this.session.done && !S.dialogue.busy) this.session.update(delta * (E2E ? 8 : 1));
  }

  override async hint(): Promise<void> {
    if (S.dialogue.busy) return;
    await this.say(this.phase === "greet" ? "hint.dream" : S.engine.stepDef.hint);
    if (this.phase === "dream" || this.phase === "greet") this.animalIO.flash();
  }

  private setPose(img: Phaser.GameObjects.Image, key: string): void {
    S.assets.swap(this, img, key);
    img.setOrigin(...(ORIGINS[key] ?? [0.5, 1]));
  }

  private setScale(img: Phaser.GameObjects.Image, s: number): void {
    const flip = img.scaleX < 0 ? -1 : 1, base = img.getData("base") as number;
    img.setScale(base * s * flip, base * s);
  }

  /** t = 0 far away … 1 beside Theo. */
  private placeAnimal(t: number, instant = false, back = 0): Promise<void> {
    const x = Phaser.Math.Linear(this.far.x, this.near.x, t) + back * 34, y = Phaser.Math.Linear(this.far.y, this.near.y, t) - back * 6;
    const s = Phaser.Math.Linear(this.far.s, this.near.s, t) * (this.animal.getData("base") as number);
    if (instant) { this.animal.setPosition(x, y).setScale(s); this.animalIO.sync(); return Promise.resolve(); }
    return this.tw({ targets: this.animal, x, y, scaleX: s, scaleY: s, duration: 1900, ease: "Sine.easeInOut", onUpdate: () => this.animalIO.sync() });
  }

  // ================================================================ Scene B: the dream
  private async runDream(): Promise<void> {
    this.locked = true;
    await this.wait(1300);
    await this.say(["dream.arrive", S.engine.animal.amaruDialogue?.observe ?? "amaru.dream.observe"]);
    this.phase = "dream";
    this.locked = false;
    this.animalIO.setInviting(true);
    // Watching is enough: if the child simply waits, the animal begins on its own.
    this.time.delayedCall(T(10000), () => { if (this.phase === "dream" && !this.signatureRunning) void this.onAnimal(); });
  }

  private async onAnimal(): Promise<void> {
    if (this.phase === "dream") { if (!this.signatureRunning && !S.dialogue.busy) await this.dreamEncounter(); return; }
    if (this.phase === "return") { this.onReturnTap(); return; }
    if (this.phase === "greet") { await this.greet(); }
  }

  private async signature(): Promise<void> {
    const E = S.engine, a = E.animal.assets!, count = E.signatureCount(), gap = E.adventure.signature.gapMs;
    this.pips?.destroy();
    this.pips = new Pips(this, W / 2, 84, count, 15, 52);
    this.pips.container.setDepth(70);
    for (let i = 0; i < count; i++) {
      this.setPose(this.animal, a.signature);
      await this.wait(gap * 0.3);
      this.setPose(this.animal, a.stand);
      S.audio.sfx(E.animal.behavior?.signature.sound ?? "hoof");
      S.audio.tone(i, 0.7);
      this.pips.fill(i);
      if (E.animal.behavior?.signature.ring !== false) this.ring(this.animal.x - 60 * (this.animal.scale / (this.animal.getData("base") as number)), this.animal.y - 4);
      await this.wait(gap * 0.7);
    }
  }

  /** A soft ring of golden light that travels across the grass. */
  private ring(x: number, y: number): void {
    const ring = S.assets.image(this, "fx.ring", x, y, 0.16).setTint(PALETTE.libraryGold).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.95);
    ring.scaleY *= 0.3;
    this.env.planes.main.add(ring);
    const reduced = S.save.data.settings.reducedMotion;
    this.tweens.add({ targets: ring, scaleX: ring.scaleX * (reduced ? 5 : 15), scaleY: ring.scaleY * (reduced ? 5 : 15), alpha: 0, duration: T(2600), ease: "Sine.easeOut", onComplete: () => ring.destroy() });
  }

  private async dreamEncounter(): Promise<void> {
    const E = S.engine, n = E.signatureCount();
    this.signatureRunning = true; this.locked = true;
    this.animalIO.setInviting(false);
    for (;;) {
      await this.signature();
      await this.wait(500);
      await this.say("dream.count.ask");
      const options = [...new Set([Math.max(1, n - 1), n, n + 1])];
      const answer = await new Promise<number>((resolve) => {
        const choice = new OrbChoice(this, W / 2, H * 0.36, options.map((v) => ({ id: String(v), label: S.numbers.wordFor(v), pips: v })), (id) => { void choice.close(); resolve(Number(id)); }, { radius: 78 });
      });
      if (answer === n) break;
      // Not a mistake — simply another chance to watch.
      await this.say("dream.count.again");
    }
    S.audio.sfx("success");
    await this.say("dream.count.yes");
    this.pips?.destroy(); this.pips = null;

    // The animal turns and slips into the mist.
    const exit = this.env.points.animalExit as number[];
    this.animal.setFlipX(true);
    for (let i = 0; i < 3; i++) this.time.delayedCall(T(500 + i * 650), () => S.audio.sfx("hoof", { gain: 0.4 }));
    await this.tw({ targets: this.animal, x: exit[0], y: exit[1], alpha: 0, duration: 3200, ease: "Sine.easeIn" });
    await this.say("dream.leave");
    E.setStep("waking");
    E.setFlag("wokeUp", false);
    this.go("Bedroom", undefined, 1600, [242, 240, 236]);
  }

  // ================================================================ Scene E: the return
  private async runReturn(): Promise<void> {
    const E = S.engine;
    this.locked = true;
    await this.wait(1300);
    await this.say("return.arrive");
    const approach = await new Promise<string>((resolve) => {
      const c = new OrbChoice(this, W / 2, H * 0.32, [
        { id: "sit", label: S.dialogue.label("approach.sit"), asset: "char.theo.sit", assetScale: 0.82 },
        { id: "reach", label: S.dialogue.label("approach.reach"), asset: "char.theo.reach", assetScale: 0.86 },
      ], (id) => { void c.close(); resolve(id); }, { radius: 92, gap: 300 });
    });
    E.progress.approach = approach; S.save.save();
    this.tweens.killTweensOf(this.theo);
    this.setPose(this.theo, approach === "sit" ? "char.theo.sit" : "char.theo.reach");
    this.setScale(this.theo, 0.78);

    await this.say("return.offer");
    this.session = S.regulation.start(E.adventure.regulation, {
      onRush: () => this.onRush(),
      onStage: (stage) => void this.onStage(stage),
    });
    this.phase = "return";
    this.locked = false;
    this.showModeChoice();
  }

  private showModeChoice(): void {
    this.modeChoice = new OrbChoice(this, W / 2, 138, [
      { id: "breathe", label: S.dialogue.label("regulate.breathe"), asset: "fx.ring", assetScale: 0.62 },
      { id: "wait", label: S.dialogue.label("regulate.wait"), asset: "ui.icon.ear", assetScale: 0.5 },
    ], (id) => (id === "breathe" ? this.startBreathing() : this.startWaiting()), { radius: 52, gap: 470 });
  }

  private startBreathing(): void {
    if (!this.session || this.guide) return;
    const r = S.engine.adventure.regulation;
    this.session.mode = "breathing";
    this.guide = new BreathingGuide(this, W / 2, 210, { inMs: r.breathInMs, outMs: r.breathOutMs, cycles: r.breathCycles },
      () => this.session?.breathCycleDone(),
      () => { this.guide?.close(); this.guide = null; if (this.session) this.session.mode = "waiting"; });
  }

  private startWaiting(): void {
    if (!this.session) return;
    this.guide?.close(); this.guide = null;
    this.session.mode = "waiting";
    // Listening: slow, quiet rings around Theo.
    for (let i = 0; i < 3; i++) this.time.delayedCall(i * 900, () => this.ring(this.theo.x, this.theo.y - 10));
  }

  private onReturnTap(): void {
    if (!this.session || this.session.done) return;
    const result = this.session.tap(this.time.now);
    if (result === "ok") {
      S.audio.sfx("tap", { gain: 0.6 });
      this.tweens.add({ targets: this.animal, angle: { from: 0, to: -2 }, duration: 260, yoyo: true });
    }
  }

  /** Several quick taps: the animal gives itself room, Amaru offers a slower way. Never a penalty. */
  private onRush(): void {
    const s = this.session; if (!s) return;
    S.audio.sfx("hoof", { gain: 0.4 });
    this.stepBacks = Math.min(2, this.stepBacks + 1);
    void this.placeAnimal(s.stage / 3, false, this.stepBacks);
    S.dialogue.caption(S.engine.animal.amaruDialogue?.space ?? "amaru.regulation.space");
    if (!this.guide) this.startBreathing();
  }

  private async onStage(stage: number): Promise<void> {
    this.env.setWarmth(stage / 3);
    if (stage >= 3) { await this.arrived(); return; }
    this.stepBacks = 0;
    S.audio.sfx("hoof", { gain: 0.5 });
    this.time.delayedCall(T(500), () => S.audio.sfx("hoof", { gain: 0.45 }));
    S.dialogue.caption(`return.closer.${stage}`);
    await this.placeAnimal(stage / 3);
  }

  private async arrived(): Promise<void> {
    const E = S.engine, a = E.animal.assets!;
    this.phase = "idle"; this.locked = true;
    this.guide?.close(); this.guide = null;
    void this.modeChoice?.close(); this.modeChoice = null;
    for (let i = 0; i < 3; i++) this.time.delayedCall(T(i * 520), () => S.audio.sfx("hoof", { gain: 0.5 }));
    await this.placeAnimal(1);
    this.setPose(this.animal, a.greet);
    this.animalIO.sync();
    S.audio.sfx("nicker");
    S.audio.sfx("chime", { gain: 0.8 });
    await this.wait(700);
    await this.say(E.animal.amaruDialogue?.arrived ?? "amaru.regulation.arrived");
    this.phase = "greet"; this.locked = false;
    this.animalIO.setInviting(true);
  }

  private async greet(): Promise<void> {
    if (this.locked) return;
    this.locked = true;
    this.animalIO.setInviting(false);
    S.audio.sfx("nicker"); S.audio.sfx("glint");
    const base = S.assets.base(this, "fx.sparkle");
    const e = this.add.particles(this.animal.x - 200, this.animal.y - 150, "fx.sparkle", {
      lifespan: 1600, speed: { min: 10, max: 60 }, scale: { start: 0.5 * base, end: 0 }, alpha: { start: 1, end: 0 },
      tint: PALETTE.libraryGold, blendMode: Phaser.BlendModes.ADD, emitting: false,
    });
    this.env.planes.atmosphere.add(e);
    e.explode(S.save.data.settings.reducedMotion ? 6 : 16);
    await this.say("return.touch");
    S.engine.setStep("reflect");
    await this.runReflect();
  }

  // ================================================================ Scene F: reflection
  private async runReflect(): Promise<void> {
    const E = S.engine;
    this.phase = "reflect"; this.locked = true;
    this.setPose(this.animal, E.animal.assets!.greet);
    await this.wait(600);
    await this.say("reflect.ask");
    const emotionId = await new Promise<string>((resolve) => { new EmotionSelector(this, resolve); });
    E.progress.emotionId = emotionId; S.save.save();
    await this.wait(500);
    await this.say([S.emotions.emotion(emotionId)!.response, "reflect.color"]);
    const colorId = await new Promise<string>((resolve) => {
      const c = new OrbChoice(this, W / 2, H * 0.4, S.emotions.colors.map((col) => ({ id: col.id, label: col.label, color: parseInt(col.hex.slice(1), 16) })), (id) => { void c.close(); resolve(id); }, { radius: 58, gap: 168 });
    });
    E.progress.colorId = colorId; S.save.save();
    S.audio.sfx("success");
    await this.say("reflect.close");
    E.createJournalEntry();
    E.setStep("trace");
    E.setFlag("journalShown", false); E.setFlag("traceAsked", false);
    this.go("Attic", undefined, 1800, [242, 232, 200]);
  }
}
