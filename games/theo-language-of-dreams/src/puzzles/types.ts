import type Phaser from "phaser";
import type { BaseScene } from "../scenes/BaseScene";

export interface Puzzle {
  /** Resolves when the child has finished. There is no way to fail. */
  run(): Promise<void>;
  destroy(): void;
}
export interface PuzzleContext { scene: BaseScene; layer: Phaser.GameObjects.Container; numberId: string }
export const INK = "#3a2a35";
