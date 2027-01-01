import Phaser from "phaser";
import { S } from "../core/services";
import { PALETTE } from "../config";
import { InteractiveObject } from "../components/InteractiveObject";
import type { PuzzleDef } from "../types";
import type { Puzzle, PuzzleContext } from "./types";

/**
 * Puzzle 3 — Complete the Pattern. A row of glowing symbols repeats; the child
 * fills the empty places from the tray. Touch a filled place to take it back.
 * Unlimited attempts: a wrong symbol simply floats home.
 */
export class PatternPuzzle implements Puzzle {
  private root: Phaser.GameObjects.Container;
  constructor(private ctx: PuzzleContext, private def: PuzzleDef) {
    this.root = ctx.scene.add.container(0, 0);
    ctx.layer.add(this.root);
  }

  async run(): Promise<void> {
    const { scene, numberId } = this.ctx;
    const { symbols, rounds } = S.puzzles.patternRounds(this.def, numberId);
    const size = 84, name = (k: string) => k.split(".").pop() ?? k;
    const tile = (key: string, x: number, y: number, px = size) => {
      const img = S.assets.image(scene, key, x, y, 1);
      img.setScale(img.scaleX * (px / S.assets.width(key)));
      return img;
    };

    for (let r = 0; r < rounds.length; r++) {
      const round = rounds[r], n = round.sequence.length;
      const gap = Math.min(100, 880 / n), x0 = 640 - ((n - 1) * gap) / 2, y = 320;
      const group = scene.add.container(0, 0);
      this.root.add(group);
      const filled = new Map<number, { key: string; img: Phaser.GameObjects.Image }>();
      const slotIO = new Map<number, InteractiveObject>();
      let checking = false;

      const clear = (i: number, fly = true) => {
        const f = filled.get(i); if (!f) return;
        filled.delete(i);
        if (fly) scene.tweens.add({ targets: f.img, y: y + 190, alpha: 0, duration: 380, ease: "Sine.easeIn", onComplete: () => f.img.destroy() });
        else f.img.destroy();
      };

      await new Promise<void>((resolve) => {
        round.sequence.forEach((key, i) => {
          const x = x0 + i * gap;
          if (!round.blanks.includes(i)) { group.add(tile(key, x, y, Math.min(size, gap - 8))); return; }
          const slot = scene.add.container(x, y);
          const g = scene.add.graphics();
          const s = Math.min(size, gap - 8);
          g.lineStyle(4, PALETTE.dustRose, 0.75).strokeRoundedRect(-s / 2, -s / 2, s, s, 16);
          g.fillStyle(PALETTE.dustRose, 0.12).fillRoundedRect(-s / 2, -s / 2, s, s, 16);
          slot.add(g); group.add(slot);
          slotIO.set(i, new InteractiveObject(scene, slot, { label: `Empty place ${round.blanks.indexOf(i) + 1}`, size: { w: Math.max(92, gap - 4), h: 100 }, sound: "tap", glowScale: 0.5, onTap: () => { if (!checking) clear(i); } }));
        });

        const check = async () => {
          checking = true;
          await scene.wait(450);
          const wrong = round.blanks.filter((i) => filled.get(i)?.key !== round.sequence[i]);
          if (!wrong.length) {
            for (let i = 0; i < n; i++) scene.time.delayedCall(i * 70, () => S.audio.tone(i % symbols.length, 0.5));
            await scene.wait(n * 70 + 500);
            resolve(); return;
          }
          S.audio.sfx("softno");
          for (const i of wrong) clear(i);
          S.dialogue.caption("puzzle.pattern.retry", undefined, 2600);
          await scene.wait(500);
          checking = false;
        };

        symbols.forEach((key, k) => {
          const tx = 640 + (k - (symbols.length - 1) / 2) * 170, ty = y + 190;
          const t = tile(key, tx, ty, 104);
          group.add(t);
          new InteractiveObject(scene, t, { label: `Place the ${name(key)}`, sound: "place", glowScale: 0.7, onTap: () => {
            if (checking) return;
            const next = round.blanks.find((i) => !filled.has(i));
            if (next === undefined) return;
            const img = tile(key, tx, ty, Math.min(size, gap - 8));
            group.add(img);
            filled.set(next, { key, img });
            scene.tweens.add({ targets: img, x: x0 + next * gap, y, duration: 320, ease: "Sine.easeOut" });
            if (round.blanks.every((i) => filled.has(i))) void check();
          } });
        });
      });

      S.audio.sfx("chime", { pitch: 1 + r * 0.12 });
      await scene.wait(600);
      for (const io of slotIO.values()) io.destroy();
      await scene.tw({ targets: group, alpha: 0, duration: 350 });
      group.destroy();
    }
  }

  destroy(): void { this.root.destroy(); }
}
