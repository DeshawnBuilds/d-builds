import Phaser from "phaser";
import { S } from "../core/services";
import { BaseScene } from "./BaseScene";
import { H, PALETTE, W } from "../config";
import { text } from "../components/ui";
import type { Puzzle } from "../puzzles/types";
import { INK } from "../puzzles/types";
import { FindGroupsPuzzle } from "../puzzles/FindGroupsPuzzle";
import { RhythmPuzzle } from "../puzzles/RhythmPuzzle";
import { PatternPuzzle } from "../puzzles/PatternPuzzle";

/** Scene D — the three puzzles, played on a sheet of paper over the waking room. */
export class PuzzleScene extends BaseScene {
  private current: Puzzle | null = null;
  private introId = "";

  constructor() { super("Puzzle"); }

  create(): void {
    this.begin(null);
    this.current = null;
    this.add.rectangle(W / 2, H / 2, W + 200, H + 200, PALETTE.deepNight, 0.62).setInteractive();
    S.assets.image(this, "ui.paper", W / 2, H / 2 + 10, 1.06);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.current?.destroy(); this.scene.resume("Bedroom"); });
    this.hud.setFeather(() => { if (!S.dialogue.busy && this.introId) void this.say(this.introId); });
    this.hud.setBack(() => this.scene.stop(), "Leave the puzzles");
    void this.runAll();
  }

  private async runAll(): Promise<void> {
    const E = S.engine;
    const title = text(this, W / 2, 128, "", 44, { display: true, color: INK });
    const marks = E.adventure.puzzles.map((_, i) => this.add.circle(W / 2 + (i - (E.adventure.puzzles.length - 1) / 2) * 30, 176, 8, PALETTE.atticAmber, 0.001).setStrokeStyle(2.5, PALETTE.atticAmber, 1));
    const layer = this.add.container(0, 0);
    for (let id = E.nextPuzzle(); id; id = E.nextPuzzle()) {
      const def = S.puzzles.get(id);
      E.adventure.puzzles.forEach((pid, i) => marks[i].setFillStyle(PALETTE.atticAmber, E.progress.puzzlesDone.includes(pid) ? 1 : 0.001));
      title.setText(def.title);
      this.introId = def.intro;
      const ctx = { scene: this, layer, numberId: E.adventure.numberId };
      this.current = def.type === "find-groups" ? new FindGroupsPuzzle(ctx, def) : def.type === "rhythm" ? new RhythmPuzzle(ctx, def) : new PatternPuzzle(ctx, def);
      layer.setAlpha(0);
      this.tweens.add({ targets: layer, alpha: 1, duration: 400 });
      await this.wait(500);
      await this.say(def.intro);
      await this.current.run();
      E.completePuzzle(id);
      S.audio.sfx("success");
      await this.say(def.intro.replace(".intro", ".done"));
      await this.tw({ targets: layer, alpha: 0, duration: 350 });
      this.current.destroy(); this.current = null;
    }
    this.scene.stop();
  }
}
