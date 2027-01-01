import Phaser from "phaser";
import { S } from "../core/services";
import { BaseScene } from "./BaseScene";
import { PALETTE } from "../config";
import { DreamOrb } from "../components/DreamOrb";
import { InteractiveObject } from "../components/InteractiveObject";

/**
 * ENV-04 — the Great Library of Dreams, where an adventure is chosen.
 * Golden globes are playable dreams; dim globes are dreams still asleep
 * (future content). The far doorway and the navy-violet orb are never explained.
 */
export class LibraryScene extends BaseScene {
  private golden: DreamOrb[] = [];
  constructor() { super("Library"); }

  create(): void {
    this.begin("library");
    this.golden = [];
    const p = this.env.points, E = S.engine, reduced = S.save.data.settings.reducedMotion;

    // The distant doorway
    const [dx, dy, dw, dh] = p.doorway as number[];
    const doorGlow = S.assets.image(this, "fx.glow", dx, dy).setBlendMode(Phaser.BlendModes.ADD).setTint(PALETTE.candleGold).setAlpha(0.12);
    doorGlow.setDisplaySize(240, 260);
    this.env.add("far", doorGlow);
    const door = this.add.zone(dx, dy, dw * 2, dh * 1.4);
    this.env.add("objects", door);
    new InteractiveObject(this, door, { label: "A far-away doorway of gold and black stone", sound: "glint", glowScale: 0.5, onTap: () => {
      this.tweens.add({ targets: doorGlow, alpha: { from: 0.5, to: 0.12 }, duration: 1600, ease: "Sine.easeOut" });
      if (!S.dialogue.busy) S.dialogue.caption("library.door", undefined, 1800);
    } });

    // Floating books
    (p.books as number[][]).forEach(([bx, by], i) => {
      const book = S.assets.image(this, i % 2 ? "obj.book.float.b" : "obj.book.float.a", bx, by, 0.8);
      this.env.add("back", book);
      if (!reduced) this.tweens.add({ targets: book, y: by - 14, angle: i % 2 ? -5 : 5, duration: 3600 + i * 700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    });

    // Dreams still asleep (development placeholders for future adventures)
    for (const g of E.sleepingGlobes) {
      const orb: DreamOrb = new DreamOrb(this, this.env.planes.objects, g.position[0], g.position[1], "sleeping", "A dream that is still sleeping", null, () => {
        orb.stir(this);
        if (!S.dialogue.busy) S.dialogue.caption("library.sleeping");
      });
    }
    // Playable dreams
    for (const a of E.adventures.filter((x) => x.status === "playable")) {
      const orb = new DreamOrb(this, this.env.planes.objects, a.globe.position[0], a.globe.position[1], "golden", `Golden dream: ${a.title}`, a.globe.inner, () => void this.enter(a.id, orb));
      orb.io.setInviting(true);
      this.golden.push(orb);
    }

    // One small navy-violet orb. It notices Theo. That is all.
    const [ox, oy] = p.orb as number[];
    const orb = S.assets.image(this, "obj.orb.navy", ox, oy, 0.8);
    this.env.add("objects", orb);
    const drift = reduced ? null : this.tweens.add({ targets: orb, x: ox + 150, y: oy + 40, duration: 14000, yoyo: true, repeat: -1, ease: "Sine.easeInOut", onUpdate: () => orbIO.sync() });
    const orbIO: InteractiveObject = new InteractiveObject(this, orb, { label: "A small dark-blue orb", sound: null, nudge: false, glowScale: 0.6, onTap: () => {
      drift?.pause();
      S.audio.sfx("chime", { pitch: 0.5, gain: 0.5 });
      this.tweens.add({ targets: orb, scale: orb.scale * 1.25, duration: 700, yoyo: true, ease: "Sine.easeInOut", onComplete: () => drift?.resume() });
    } });

    // Amaru and Theo
    const amaru = S.assets.image(this, "char.amaru.perch", p.amaru[0], p.amaru[1], 0.6).setOrigin(0.5, 0.975);
    const theo = S.assets.image(this, "char.theo.stand", p.theo[0], p.theo[1], 0.72).setOrigin(0.485, 0.987);
    this.env.add("characters", amaru); this.env.add("characters", theo);
    if (!reduced) {
      this.tweens.add({ targets: amaru, scaleY: amaru.scaleY * 1.015, duration: 2800, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      this.tweens.add({ targets: theo, scaleY: theo.scaleY * 1.012, duration: 2300, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }
    new InteractiveObject(this, amaru, { label: "Amaru the owl", sound: "wing", onTap: () => void this.hint() });

    this.hud.setFeather(() => void this.hint());
    this.hud.setBack(() => this.go("Bedroom"), "Wake up");
    void this.arrive();
  }

  private async arrive(): Promise<void> {
    const E = S.engine;
    await this.wait(1200);
    if (!E.flag("metAmaru")) {
      this.locked = true;
      await this.say(["library.arrive.1", "library.arrive.2", "library.arrive.3", "library.choose"]);
      E.setFlag("metAmaru");
      this.locked = false;
    } else {
      S.dialogue.caption("library.back");
    }
  }

  override async hint(): Promise<void> {
    if (S.dialogue.busy) return;
    await this.say("hint.library");
    this.golden[0]?.io.flash();
  }

  private async enter(adventureId: string, orb: DreamOrb): Promise<void> {
    const E = S.engine;
    this.locked = true;
    S.save.data.activeAdventure = adventureId;
    if (E.is("complete")) E.replay(adventureId);
    else if (E.is("sleep")) E.setStep("dream");
    else if (E.is("return-sleep")) E.setStep("return");
    else if (!E.is("dream", "return", "reflect")) E.setStep("dream");
    this.tweens.killTweensOf(orb.container);
    S.audio.sfx("whoosh", { gain: 0.6 });
    void this.tw({ targets: orb.container, scale: 2.4, x: 640, y: 340, duration: 1300, ease: "Sine.easeIn" });
    await this.wait(500);
    this.go("DreamWorld", undefined, 1100, [242, 232, 200]);
  }
}
