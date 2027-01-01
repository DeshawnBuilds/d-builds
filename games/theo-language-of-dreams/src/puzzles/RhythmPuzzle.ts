import Phaser from "phaser";
import { S } from "../core/services";
import { PALETTE } from "../config";
import { InteractiveObject } from "../components/InteractiveObject";
import { Pips } from "../components/ui";
import type { PuzzleDef } from "../types";
import type { Puzzle, PuzzleContext } from "./types";

/**
 * Puzzle 2 — Follow the Rhythm. The pad shows and sounds a gentle beat, then
 * the child taps it back. Only the number of taps matters — never the speed —
 * and every beat is also drawn as a filling dot, so it works with the sound off.
 */
export class RhythmPuzzle implements Puzzle {
  private root: Phaser.GameObjects.Container;
  constructor(private ctx: PuzzleContext, private def: PuzzleDef) {
    this.root = ctx.scene.add.container(0, 0);
    ctx.layer.add(this.root);
  }

  async run(): Promise<void> {
    const { scene, numberId } = this.ctx;
    const rounds = S.puzzles.rhythmRounds(this.def, numberId);
    const cx = 640, cy = 420;
    const pad = scene.add.container(cx, cy);
    const halo = S.assets.image(scene, "fx.glow", 0, 0).setBlendMode(Phaser.BlendModes.ADD).setTint(PALETTE.candleGold).setAlpha(0.3);
    halo.setDisplaySize(380, 380);
    const disc = scene.add.circle(0, 0, 112, PALETTE.midnight, 1).setStrokeStyle(6, PALETTE.atticAmber, 1);
    const hoof = S.assets.image(scene, this.def.padAsset ?? "item.hoofprint", 0, 0, 1.9);
    pad.add([halo, disc, hoof]);
    this.root.add(pad);
    let taps = 0, listening = false, demoing = false, onTap: (() => void) | null = null;

    const pulse = (i: number, pips: Pips) => {
      S.audio.sfx("hoof"); S.audio.tone(i, 0.5);
      pips.fill(i);
      scene.tweens.add({ targets: pad, scale: { from: 1.12, to: 1 }, duration: 320, ease: "Sine.easeOut" });
      const ring = S.assets.image(scene, "fx.ring", cx, cy, 0.9).setTint(PALETTE.atticAmber).setAlpha(0.9);
      this.root.add(ring);
      scene.tweens.add({ targets: ring, scale: ring.scale * 1.9, alpha: 0, duration: 900, ease: "Sine.easeOut", onComplete: () => ring.destroy() });
    };
    const padIO = new InteractiveObject(scene, pad, { label: "Tap the hoof beat", size: { w: 240, h: 240 }, sound: null, glowScale: 0.5, onTap: () => { if (listening) onTap?.(); } });

    const again = scene.add.container(cx + 300, cy);
    again.add([scene.add.circle(0, 0, 44, PALETTE.midnight, 0.95).setStrokeStyle(3, PALETTE.atticAmber, 1), S.assets.image(scene, "ui.icon.again", 0, 0, 0.8)]);
    this.root.add(again);
    let replay: (() => void) | null = null;
    new InteractiveObject(scene, again, { label: "Show me again", size: { w: 100, h: 100 }, glowScale: 0.5, onTap: () => { if (!demoing) replay?.(); } });

    for (let r = 0; r < rounds.length; r++) {
      const round = rounds[r];
      const pips = new Pips(scene, cx, cy - 190, round.beats, 15, 54, PALETTE.atticAmber);
      this.root.add(pips.container);
      const demo = async () => {
        demoing = true; listening = false; padIO.setInviting(false); pips.reset(); taps = 0;
        await scene.wait(600);
        for (let i = 0; i < round.beats; i++) { pulse(i, pips); await scene.wait(round.gapMs); }
        await scene.wait(500);
        pips.reset(); taps = 0;
        if (r === 0) S.dialogue.caption("puzzle.rhythm.turn", undefined, 2600);
        demoing = false; listening = true; padIO.setInviting(true);
      };
      await new Promise<void>((resolve) => {
        replay = () => void demo();
        onTap = () => {
          pulse(taps, pips); taps += 1;
          if (taps >= round.beats) { listening = false; padIO.setInviting(false); scene.time.delayedCall(700, () => resolve()); }
        };
        void demo();
      });
      S.audio.sfx("chime", { pitch: 1 + r * 0.12 });
      await scene.wait(700);
      pips.destroy();
    }
  }

  destroy(): void { this.root.destroy(); }
}
