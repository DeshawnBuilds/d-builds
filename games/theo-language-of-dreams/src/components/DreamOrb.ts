import Phaser from "phaser";
import { S } from "../core/services";
import { InteractiveObject } from "./InteractiveObject";
import { PALETTE } from "../config";

export type OrbState = "golden" | "sleeping";

/** A dream globe in the Library. Golden globes hold a playable adventure; sleeping globes are future dreams. */
export class DreamOrb {
  readonly container: Phaser.GameObjects.Container;
  readonly io: InteractiveObject;

  constructor(scene: Phaser.Scene, parent: Phaser.GameObjects.Container, x: number, y: number, state: OrbState, label: string, innerAsset: string | null, onTap: () => void, scale = 1) {
    this.container = scene.add.container(x, y);
    parent.add(this.container);
    const halo = S.assets.image(scene, "fx.glow", 0, 0).setBlendMode(Phaser.BlendModes.ADD).setTint(state === "golden" ? PALETTE.libraryGold : PALETTE.starSilver).setAlpha(state === "golden" ? 0.5 : 0.14);
    halo.setDisplaySize(330 * scale, 330 * scale);
    this.container.add(halo);
    if (state === "golden" && innerAsset) this.container.add(S.assets.image(scene, innerAsset, 0, 0, scale));
    this.container.add(S.assets.image(scene, state === "golden" ? "obj.globe.gold" : "obj.globe.sleeping", 0, 0, scale * (state === "golden" ? 1 : 0.72)));
    const size = 170 * scale * (state === "golden" ? 1 : 0.72);
    this.io = new InteractiveObject(scene, this.container, { label, onTap, size: { w: size, h: size }, sound: state === "golden" ? "chime" : "tap", glowScale: 0.8 });
    if (!S.save.data.settings.reducedMotion) {
      scene.tweens.add({ targets: this.container, y: y - (state === "golden" ? 12 : 7), duration: 2600 + Math.random() * 1400, yoyo: true, repeat: -1, ease: "Sine.easeInOut", onUpdate: () => this.io.sync() });
      if (state === "golden") scene.tweens.add({ targets: halo, alpha: 0.72, duration: 2200, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }
  }

  /** A sleepy shimmer for globes that are not ready yet. */
  stir(scene: Phaser.Scene): void {
    scene.tweens.add({ targets: this.container, angle: { from: -4, to: 4 }, duration: 160, yoyo: true, repeat: 2, onComplete: () => this.container.setAngle(0) });
  }
}
