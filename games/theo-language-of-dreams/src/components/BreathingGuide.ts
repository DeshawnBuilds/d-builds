import Phaser from "phaser";
import { S } from "../core/services";
import { text, Pips } from "./ui";
import { CSS, PALETTE, T } from "../config";

/**
 * An optional, comfortable breathing picture: a ring of light that opens for the
 * in-breath and settles for the out-breath. There is no breath holding, no score
 * and no failure — the child can stop watching at any time and nothing is lost.
 * With reduced motion the ring brightens and dims instead of growing.
 */
export class BreathingGuide {
  readonly container: Phaser.GameObjects.Container;
  private ring: Phaser.GameObjects.Image; private core: Phaser.GameObjects.Image;
  private label: Phaser.GameObjects.Text; private pips: Pips;
  private stopped = false; private timers: Phaser.Time.TimerEvent[] = [];

  constructor(private scene: Phaser.Scene, x: number, y: number, private cfg: { inMs: number; outMs: number; cycles: number }, private onCycle: (n: number) => void, private onDone: () => void) {
    this.container = scene.add.container(x, y).setDepth(72).setAlpha(0);
    this.core = S.assets.image(scene, "fx.glow", 0, 0).setBlendMode(Phaser.BlendModes.ADD).setTint(PALETTE.libraryGold).setAlpha(0.5);
    this.core.setDisplaySize(150, 150);
    this.ring = S.assets.image(scene, "fx.ring", 0, 0).setTint(PALETTE.libraryGold).setAlpha(0.95);
    this.ring.setDisplaySize(120, 120);
    this.label = text(scene, 0, 138, "", 30, { color: CSS.moon, weight: "800" }).setShadow(0, 2, "#141c30", 8, true, true);
    this.pips = new Pips(scene, 0, 186, cfg.cycles, 9, 34);
    this.container.add([this.core, this.ring, this.label, this.pips.container]);
    scene.tweens.add({ targets: this.container, alpha: 1, duration: 600 });
    this.cycle(0);
  }

  private cycle(n: number): void {
    if (this.stopped) return;
    if (n >= this.cfg.cycles) { this.onDone(); return; }
    const reduced = S.save.data.settings.reducedMotion;
    const inMs = T(this.cfg.inMs), outMs = T(this.cfg.outMs);
    this.label.setText(S.dialogue.label("breath.in"));
    S.focus.announce(S.dialogue.label("breath.in"));
    S.audio.sfx("breathIn");
    const grow = reduced ? { alpha: { from: 0.45, to: 1 } } : { displayWidth: 250, displayHeight: 250 };
    const shrink = reduced ? { alpha: { from: 1, to: 0.45 } } : { displayWidth: 120, displayHeight: 120 };
    this.scene.tweens.add({ targets: this.ring, ...grow, duration: inMs, ease: "Sine.easeInOut" });
    this.scene.tweens.add({ targets: this.core, alpha: 0.85, duration: inMs, ease: "Sine.easeInOut" });
    this.timers.push(this.scene.time.delayedCall(inMs, () => {
      if (this.stopped) return;
      this.label.setText(S.dialogue.label("breath.out"));
      S.focus.announce(S.dialogue.label("breath.out"));
      S.audio.sfx("breathOut");
      this.scene.tweens.add({ targets: this.ring, ...shrink, duration: outMs, ease: "Sine.easeInOut" });
      this.scene.tweens.add({ targets: this.core, alpha: 0.45, duration: outMs, ease: "Sine.easeInOut" });
      this.timers.push(this.scene.time.delayedCall(outMs, () => {
        if (this.stopped) return;
        this.pips.fill(n); S.audio.tone(n * 2, 0.5);
        this.onCycle(n + 1);
        this.cycle(n + 1);
      }));
    }));
  }

  close(): void {
    if (this.stopped) return;
    this.stopped = true;
    for (const t of this.timers) t.remove();
    this.scene.tweens.killTweensOf([this.ring, this.core]);
    this.scene.tweens.add({ targets: this.container, alpha: 0, duration: 500, onComplete: () => this.container.destroy() });
  }
}
