import Phaser from "phaser";

/** One depth plane: a container that slides against the pointer by its own factor. */
export class ParallaxLayer {
  readonly container: Phaser.GameObjects.Container;
  constructor(scene: Phaser.Scene, readonly factor: number, depth: number) {
    this.container = scene.add.container(0, 0).setDepth(depth);
  }
  /** nx, ny are -1..1 pointer offsets (already smoothed). */
  apply(nx: number, ny: number, maxX: number, maxY: number): void {
    this.container.setPosition(-nx * maxX * this.factor, -ny * maxY * this.factor);
  }
}
