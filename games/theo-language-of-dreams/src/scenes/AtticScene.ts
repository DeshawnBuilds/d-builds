import Phaser from "phaser";
import { S } from "../core/services";
import { BaseScene } from "./BaseScene";
import { H, PALETTE, W } from "../config";
import { InteractiveObject } from "../components/InteractiveObject";
import { GuidanceFeather } from "../components/GuidanceFeather";
import { Pips } from "../components/ui";

/**
 * ENV-01 — the attic hub. The room itself is the menu: father's box (story
 * fragments), the dream journal, the sketchbook, the round window (toward the
 * dream) and Amaru's feather (hints).
 */
export class AtticScene extends BaseScene {
  private box!: Phaser.GameObjects.Image; private boxIO!: InteractiveObject;
  private windowIO!: InteractiveObject; private traceIO: InteractiveObject | null = null;
  private trace: Phaser.GameObjects.Image | null = null;
  private overlay: Phaser.GameObjects.Container | null = null;

  constructor() { super("Attic"); }

  create(data: { fromJournal?: boolean } = {}): void {
    this.begin("attic");
    const p = this.env.points, E = S.engine, reduced = S.save.data.settings.reducedMotion;

    const curtain = S.assets.image(this, "obj.curtain", p.curtain[0], p.curtain[1]).setOrigin(0.5, 0);
    this.env.add("objects", curtain);
    if (!reduced) this.tweens.add({ targets: curtain, angle: { from: -1.2, to: 1.6 }, scaleX: curtain.scaleX * 1.035, duration: 3800, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });

    // Round window → toward the dream
    const win = this.add.zone(p.window[0], p.window[1], p.window[2] * 2, p.window[2] * 2);
    this.env.add("objects", win);
    this.windowIO = new InteractiveObject(this, win, { label: "The round window", sound: "glint", glowScale: 0.75, onTap: () => this.onWindow() });

    // Father's box
    const open = E.flag("sketchFound");
    this.box = S.assets.image(this, open ? "obj.box.open" : "obj.box.closed", p.box[0], p.box[1]).setOrigin(0.5, 1);
    this.env.add("objects", this.box);
    this.boxIO = new InteractiveObject(this, this.box, { label: "Father's old box", sound: null, nudge: false, size: { w: 280, h: 200 }, centre: { dx: 0, dy: -110 }, onTap: () => void this.onBox() });

    // Sketchbook and journal
    const sketchbook = S.assets.image(this, "obj.sketchbook", p.sketchbook[0], p.sketchbook[1], 0.8).setOrigin(0.5, 1);
    this.env.add("objects", sketchbook);
    new InteractiveObject(this, sketchbook, { label: "Sketchbook: draw a picture", sound: "paper", onTap: () => this.go("Journal", { returnTo: "Attic", mode: "sketch" }) });
    const journal = S.assets.image(this, "obj.journal", p.journal[0], p.journal[1], 0.85).setOrigin(0.5, 1);
    this.env.add("objects", journal);
    new InteractiveObject(this, journal, { label: "Dream journal", sound: "paper", onTap: () => this.go("Journal", { returnTo: "Attic" }) });

    // The trace a finished dream leaves behind
    if (E.is("trace", "complete") || E.progress.completions > 0) {
      this.trace = S.assets.image(this, E.adventure.trace.asset, p.trace[0], p.trace[1]).setOrigin(0.5, 1).setBlendMode(Phaser.BlendModes.ADD).setAlpha(E.flag("traceFound") ? 0.7 : 0.45);
      this.env.add("objects", this.trace);
      if (!reduced) this.tweens.add({ targets: this.trace, alpha: this.trace.alpha + 0.25, duration: 2400, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      if (!E.flag("traceFound")) this.traceIO = new InteractiveObject(this, this.trace, { label: "Something golden on the floor", sound: "glint", nudge: false, size: { w: 220, h: 100 }, onTap: () => void this.onTrace() });
    }

    // Theo
    const theo = S.assets.image(this, "char.theo.stand", p.theo[0], p.theo[1], 0.8).setOrigin(0.485, 0.987);
    this.env.add("characters", theo);
    if (!reduced) this.tweens.add({ targets: theo, scaleY: theo.scaleY * 1.012, duration: 2300, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });

    // Amaru's feather lives in the room here, so the HUD copy stays hidden.
    new GuidanceFeather(this, this.env.planes.objects, p.feather[0], p.feather[1], 0.85, () => void this.hint());
    this.hud.setFeather(null); this.hud.setBack(null);

    void this.story(data.fromJournal === true);
  }

  private async story(fromJournal: boolean): Promise<void> {
    const E = S.engine;
    if (E.is("feeling")) {
      this.locked = true;
      await this.wait(1100);
      await this.say(["attic.feeling.1", "attic.feeling.2"]);
      E.setStep("invitation");
      this.locked = false;
    }
    if (E.is("invitation")) {
      if (E.flag("sketchFound")) this.windowIO.setInviting(true); else this.boxIO.setInviting(true);
    } else if (E.is("trace")) {
      if (!E.flag("journalShown")) {
        this.locked = true;
        await this.wait(900);
        await this.say("trace.arrive");
        E.setFlag("journalShown");
        this.go("Journal", { returnTo: "Attic", fresh: true });
        return;
      }
      if (E.flag("traceFound")) { E.finish(); await this.wait(500); S.dialogue.caption("complete"); return; }
      if (fromJournal && !E.flag("traceAsked")) { await this.wait(500); await this.say("trace.look"); E.setFlag("traceAsked"); }
      this.traceIO?.setInviting(true);
    } else if (E.is("sleep", "return-sleep", "waking", "puzzles")) {
      this.windowIO.setInviting(true);
    }
  }

  override async hint(): Promise<void> {
    if (S.dialogue.busy) return;
    const E = S.engine;
    let id = E.stepDef.hint;
    if (E.is("invitation") && E.flag("sketchFound")) id = "hint.window";
    else if (E.is("sleep", "return-sleep", "waking", "puzzles")) id = "hint.window";
    await this.say(id);
    const target = id === "hint.invitation" ? this.boxIO : id === "hint.window" ? this.windowIO : id === "hint.trace" ? this.traceIO : null;
    target?.flash();
  }

  private onWindow(): void {
    const E = S.engine;
    if (E.is("invitation") && !E.flag("sketchFound")) { void this.hint(); return; }
    if (E.is("trace") && !E.flag("traceFound")) { void this.hint(); return; }
    if (E.is("invitation")) E.setStep("sleep");
    S.audio.sfx("whoosh", { gain: 0.6 });
    this.go("Bedroom", undefined, 1100);
  }

  private async onBox(): Promise<void> {
    const E = S.engine;
    if (E.is("invitation") && !E.flag("sketchFound")) {
      this.locked = true;
      this.boxIO.setInviting(false);
      S.audio.sfx("box");
      S.assets.swap(this, this.box, "obj.box.open");
      this.puff(this.box.x, this.box.y - 150);
      await this.wait(700);
      await this.say("box.open");
      await this.showPaper(E.adventure.invitation.sketchAsset, E.adventure.invitation.line);
      E.setFlag("sketchFound");
      await this.say("attic.window.call");
      this.env.setWarmth(0.5, 2600);
      this.windowIO.setInviting(true);
      this.locked = false;
      return;
    }
    S.audio.sfx("creak", { gain: 0.7 });
    await this.showFragments();
  }

  private async onTrace(): Promise<void> {
    const E = S.engine, n = E.n;
    this.locked = true;
    this.traceIO?.setInviting(false);
    const pips = new Pips(this, this.trace!.x, this.trace!.y - 120, n);
    pips.container.setDepth(70);
    for (let i = 0; i < n; i++) { pips.fill(i); S.audio.tone(i); await this.wait(420); }
    this.puff(this.trace!.x, this.trace!.y - 40);
    await this.say([E.adventure.trace.line, "complete"]);
    pips.destroy();
    E.setFlag("traceFound");
    if (E.is("trace")) E.finish();
    this.traceIO?.setEnabled(false);
    this.tweens.add({ targets: this.trace, alpha: 0.7, duration: 800 });
    this.locked = false;
  }

  /** A small breath of golden dust. */
  private puff(x: number, y: number): void {
    const base = S.assets.base(this, "fx.dust");
    const e = this.add.particles(x, y, "fx.dust", {
      lifespan: 1800, speed: { min: 20, max: 90 }, angle: { min: 200, max: 340 }, gravityY: -12,
      scale: { start: 0.5 * base, end: 0.1 * base }, alpha: { start: 0.9, end: 0 }, tint: PALETTE.libraryGold,
      blendMode: Phaser.BlendModes.ADD, emitting: false,
    });
    this.env.planes.atmosphere.add(e);
    e.explode(S.save.data.settings.reducedMotion ? 8 : 26);
    this.time.delayedCall(2400, () => e.destroy());
  }

  // ---------------------------------------------------------------- overlays
  private openOverlay(id: string): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0).setDepth(65);
    const shade = this.add.rectangle(W / 2, H / 2, W + 200, H + 200, PALETTE.deepNight, 0.72).setInteractive();
    c.add(shade); c.setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, duration: 350 });
    S.focus.push(id);
    this.overlay = c;
    return c;
  }
  private async closeOverlay(id: string): Promise<void> {
    const c = this.overlay; if (!c) return;
    this.overlay = null;
    S.focus.pop(id);
    await this.tw({ targets: c, alpha: 0, duration: 300 });
    c.destroy();
  }

  /** Hold a drawing up to the light and hear about it. */
  private async showPaper(asset: string, line: string): Promise<void> {
    const c = this.openOverlay("paper");
    const paper = S.assets.image(this, asset, W / 2, H / 2 - 60, 1).setAngle(-2);
    const fit = Math.min(1, 520 / S.assets.height(asset), 860 / S.assets.width(asset));
    paper.setScale(paper.scaleX * fit);
    c.add(paper);
    S.audio.sfx("paper");
    const s = paper.scale;
    paper.setScale(s * 0.6);
    await this.tw({ targets: paper, scale: s, duration: 500, ease: "Back.easeOut" });
    await this.say(line);
    await this.closeOverlay("paper");
  }

  /** Father's box: the fragments found so far. Unknown things stay unknown. */
  private async showFragments(): Promise<void> {
    const c = this.openOverlay("box");
    const list = S.engine.fragments.filter((f) => S.engine.fragmentAvailable(f));
    const hidden = S.engine.fragments.length - list.length + 1;
    const total = list.length + 1, gap = Math.min(300, 1000 / total);
    let busy = false;
    list.forEach((f, i) => {
      const x = W / 2 + (i - (total - 1) / 2) * gap;
      const img = S.assets.image(this, f.asset, x, 320, 1).setAngle((i % 2 ? 3 : -3));
      const fit = Math.min(230 / S.assets.width(f.asset), 260 / S.assets.height(f.asset), 2.4);
      img.setScale(img.scaleX * fit);
      c.add(img);
      new InteractiveObject(this, img, { label: `From the box: ${f.id.replace(/-/g, " ")}`, sound: "paper", onTap: async () => {
        if (busy) return; busy = true;
        if (S.assets.width(f.asset) > 200) { this.hud.setBack(null); await this.closeOverlay("box"); await this.showPaper(f.asset, f.line); }
        else { await this.say(f.line); busy = false; }
      } });
    });
    const x = W / 2 + ((total - 1) / 2) * gap;
    const mystery = S.assets.image(this, "fx.glow", x, 320).setBlendMode(Phaser.BlendModes.ADD).setTint(PALETTE.softViolet).setAlpha(0.5);
    mystery.setDisplaySize(190, 190);
    c.add(mystery);
    if (hidden > 0) new InteractiveObject(this, mystery, { label: "Something still waiting", sound: "glint", nudge: false, size: { w: 170, h: 170 }, onTap: () => void this.say("fragment.locked") });
    this.hud.setBack(async () => { this.hud.setBack(null); await this.closeOverlay("box"); }, "Close the box");
    await this.say("attic.box.again");
  }
}
