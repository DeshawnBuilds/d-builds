import Phaser from "phaser";
import { S } from "../core/services";
import { InteractiveObject } from "./InteractiveObject";

/** Amaru's feather. Touch it and Amaru offers a hint for whatever the child is doing now. */
export class GuidanceFeather {
  readonly sprite: Phaser.GameObjects.Image;
  readonly io: InteractiveObject;

  constructor(scene: Phaser.Scene, parent: Phaser.GameObjects.Container | null, x: number, y: number, scale: number, onTap: () => void) {
    this.sprite = S.assets.image(scene, "obj.feather", x, y, scale).setOrigin(0.42, 0.98);
    parent?.add(this.sprite);
    this.io = new InteractiveObject(scene, this.sprite, { label: "Amaru's feather: ask for a hint", onTap, sound: "glint", size: { w: 100, h: 130 } });
    if (!S.save.data.settings.reducedMotion) {
      scene.tweens.add({ targets: this.sprite, angle: { from: -5, to: 6 }, duration: 2600, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }
  }
}
