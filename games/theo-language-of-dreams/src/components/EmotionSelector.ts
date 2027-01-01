import Phaser from "phaser";
import { S } from "../core/services";
import { OrbChoice } from "./OrbChoice";
import { H, W } from "../config";

/**
 * "How did you feel?" — six illustrated, narrated medallions in two gentle rows.
 * Touching one speaks its name; every choice is valid and none is ranked.
 */
export class EmotionSelector {
  private rows: OrbChoice[] = [];

  constructor(scene: Phaser.Scene, onPick: (id: string) => void) {
    const all = S.emotions.emotions;
    const pick = (id: string) => {
      const e = S.emotions.emotion(id)!;
      S.audio.tone(e.tone * 2);
      void S.audio.narrate({ speaker: "narrator", text: e.label });
      for (const r of this.rows) r.setEnabled(false);
      scene.time.delayedCall(700, () => { void this.close(); onPick(id); });
    };
    const toChoice = (e: (typeof all)[number]) => ({ id: e.id, label: e.label, asset: e.asset, assetScale: 1.08 });
    this.rows.push(new OrbChoice(scene, W / 2, H * 0.215, all.slice(0, 3).map(toChoice), pick, { radius: 70, gap: 250 }));
    this.rows.push(new OrbChoice(scene, W / 2, H * 0.215 + 204, all.slice(3).map(toChoice), pick, { radius: 70, gap: 250 }));
  }

  async close(): Promise<void> { await Promise.all(this.rows.map((r) => r.close())); }
}
