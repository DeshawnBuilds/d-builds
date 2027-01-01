import Phaser from "phaser";
import { S } from "../core/services";
import { PALETTE } from "../config";
import { InteractiveObject } from "../components/InteractiveObject";
import { text } from "../components/ui";
import type { PuzzleDef } from "../types";
import { INK, type Puzzle, type PuzzleContext } from "./types";

const LAYOUT: Record<number, number[][]> = {
  1: [[0, 0]], 2: [[-34, 0], [34, 0]], 3: [[-38, 24], [38, 24], [0, -36]],
  4: [[-34, -34], [34, -34], [-34, 34], [34, 34]], 5: [[-42, -40], [42, -40], [0, 0], [-42, 40], [42, 40]],
};
const layout = (n: number): number[][] => LAYOUT[n] ?? Array.from({ length: n }, (_, i) => [((i % 3) - 1) * 52, (Math.floor(i / 3) - (Math.ceil(n / 3) - 1) / 2) * 52]);

/** Puzzle 1 — Find the Groups: touch every group that holds the adventure's number. */
export class FindGroupsPuzzle implements Puzzle {
  private root: Phaser.GameObjects.Container;
  constructor(private ctx: PuzzleContext, private def: PuzzleDef) {
    this.root = ctx.scene.add.container(0, 0);
    ctx.layer.add(this.root);
  }

  run(): Promise<void> {
    const { scene, numberId } = this.ctx;
    const n = S.numbers.get(numberId).value;
    const groups = Phaser.Utils.Array.Shuffle(S.puzzles.groups(this.def, numberId));
    let remaining = groups.filter((g) => g.isTarget).length, busy = false;
    return new Promise((resolve) => {
      groups.forEach((g, i) => {
        const cx = 360 + (i % 3) * 280, cy = 310 + Math.floor(i / 3) * 205;
        const c = scene.add.container(cx, cy);
        const nest = scene.add.circle(0, 0, 96, PALETTE.dustRose, 0.1).setStrokeStyle(3, PALETTE.dustRose, 0.35);
        const gold = scene.add.circle(0, 0, 96, PALETTE.libraryGold, 0.22).setStrokeStyle(5, PALETTE.atticAmber, 1).setAlpha(0);
        c.add([nest, gold]);
        const items = layout(g.count).map(([x, y]) => {
          const img = S.assets.image(scene, g.item, x, y, 1);
          img.setScale(img.scaleX * (58 / Math.max(S.assets.width(g.item), S.assets.height(g.item))));
          c.add(img); return img;
        });
        this.root.add(c);
        let found = false;
        const io = new InteractiveObject(scene, c, { label: `A group of ${S.numbers.wordFor(g.count)}`, size: { w: 200, h: 196 }, sound: null, glowScale: 0.6, onTap: async () => {
          if (busy || found) return;
          busy = true;
          // Count it together, one by one.
          const marks: Phaser.GameObjects.Text[] = [];
          for (let k = 0; k < items.length; k++) {
            S.audio.tone(k);
            const it = items[k], s = it.scale;
            scene.tweens.add({ targets: it, scale: s * 1.3, duration: 150, yoyo: true });
            const mark = text(scene, it.x + 20, it.y - 26, String(k + 1), 24, { color: INK, weight: "800" });
            c.add(mark); marks.push(mark);
            await scene.wait(330);
          }
          if (g.count === n) {
            found = true; remaining -= 1;
            S.audio.sfx("chime");
            scene.tweens.add({ targets: gold, alpha: 1, duration: 400 });
            io.setEnabled(false);
          } else {
            S.audio.sfx("softno");
            scene.tweens.add({ targets: c, x: { from: cx - 5, to: cx + 5 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => c.setX(cx) });
            S.dialogue.caption("puzzle.groups.miss", { k: g.count }, 2600);
            await scene.wait(900);
          }
          await scene.wait(350);
          for (const m of marks) m.destroy();
          busy = false;
          if (remaining === 0) resolve();
        } });
      });
    });
  }

  destroy(): void { this.root.destroy(); }
}
