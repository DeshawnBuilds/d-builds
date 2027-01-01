import Phaser from "phaser";
import { S } from "../core/services";
import { BaseScene } from "./BaseScene";
import { PALETTE } from "../config";

/** ENV-03 — the threshold: Amaru leads Theo, weightless, through a moon that shimmers like water. */
export class DreamTransitionScene extends BaseScene {
  constructor() { super("DreamTransition"); }

  create(): void {
    this.begin("threshold");
    const [mx, my] = this.env.points.moon as number[];
    const reduced = S.save.data.settings.reducedMotion;
    this.hud.setFeather(null); this.hud.setBack(null);

    const moon = S.assets.image(this, "obj.moon", mx, my, 0.8);
    const shimmer = S.assets.image(this, "obj.moon", mx, my, 0.8).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.12);
    this.env.add("back", moon); this.env.add("back", shimmer);
    if (!reduced) {
      this.tweens.add({ targets: shimmer, alpha: 0.3, scaleX: shimmer.scaleX * 1.02, duration: 2600, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      // Ripples across the moon's surface, like water.
      this.time.addEvent({ delay: 1500, loop: true, callback: () => {
        const ring = S.assets.image(this, "fx.ring", mx + Phaser.Math.Between(-60, 60), my + Phaser.Math.Between(-40, 50), 0.1).setTint(PALETTE.moonWhite).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD);
        ring.scaleY *= 0.45;
        this.env.add("back", ring);
        this.tweens.add({ targets: ring, scaleX: ring.scaleX * 9, scaleY: ring.scaleY * 9, alpha: 0, duration: 3600, ease: "Sine.easeOut", onComplete: () => ring.destroy() });
      } });
    }

    const amaru = S.assets.image(this, "char.amaru.fly", -220, 560, 0.62);
    const theo = S.assets.image(this, "char.theo.float", -300, 700, 0.8).setAngle(-6);
    this.env.add("characters", amaru); this.env.add("characters", theo);
    if (!reduced) this.tweens.add({ targets: theo, angle: 2, duration: 2400, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });

    // Anyone who has seen this before can tap to drift through faster.
    const seen = !!S.save.data.seen.threshold;
    if (seen) this.input.once("pointerdown", () => { this.tweens.timeScale = 3; this.time.timeScale = 3; });
    void this.run(amaru, theo, mx, my, seen);
  }

  private async run(amaru: Phaser.GameObjects.Image, theo: Phaser.GameObjects.Image, mx: number, my: number, seen: boolean): Promise<void> {
    const as = amaru.scale, ts = theo.scale;
    await this.wait(700);
    S.audio.sfx("wing");
    S.dialogue.caption(seen ? "threshold.again" : "threshold.1", undefined, 5200);
    await this.tw({ targets: amaru, x: 470, y: 330, duration: 4200, ease: "Sine.easeOut" });
    void this.tw({ targets: theo, x: 330, y: 470, duration: 4600, ease: "Sine.easeOut" });
    await this.wait(seen ? 1400 : 3000);
    if (!seen) S.dialogue.caption("threshold.2", undefined, 5600);
    S.audio.sfx("wing", { gain: 0.8 });
    void this.tw({ targets: amaru, x: mx, y: my, scale: as * 0.18, alpha: 0, duration: 4200, ease: "Sine.easeIn" });
    await this.wait(2000);
    S.audio.sfx("chime", { pitch: 0.75 });
    await this.tw({ targets: theo, x: mx, y: my + 10, scale: ts * 0.16, alpha: 0.2, duration: 4200, ease: "Sine.easeIn" });
    S.save.data.seen.threshold = true; S.save.save();
    S.audio.sfx("whoosh", { gain: 0.7 });
    this.go("Library", undefined, 1500, [242, 232, 200]);
  }
}
