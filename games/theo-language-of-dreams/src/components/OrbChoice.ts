import Phaser from "phaser";
import { S } from "../core/services";
import { InteractiveObject } from "./InteractiveObject";
import { text } from "./ui";
import { CSS, PALETTE } from "../config";

export interface ChoiceDef { id: string; label: string; asset?: string; assetScale?: number; color?: number; pips?: number; pipAsset?: string }

/**
 * A small set of round illustrated choices with spoken labels. Used for
 * "how would you like to say hello", counting answers and colours.
 * Every choice is a real choice: there is no wrong button to be afraid of.
 */
export class OrbChoice {
  readonly container: Phaser.GameObjects.Container;
  private ios: InteractiveObject[] = [];

  constructor(private scene: Phaser.Scene, x: number, y: number, choices: ChoiceDef[], onPick: (id: string) => void, o: { radius?: number; gap?: number; depth?: number; labels?: boolean } = {}) {
    const r = o.radius ?? 74, gap = o.gap ?? r * 2 + 46;
    this.container = scene.add.container(x, y).setDepth(o.depth ?? 70).setAlpha(0);
    // A soft pool of night behind the choices so they read clearly over any scene.
    const shade = S.assets.image(scene, "fx.glow", 0, 14).setTint(PALETTE.deepNight).setAlpha(0.82);
    shade.setDisplaySize((choices.length - 1) * gap + r * 2 + 380, r * 2 + 330);
    this.container.add(shade);
    choices.forEach((c, i) => {
      const cx = (i - (choices.length - 1) / 2) * gap;
      const item = scene.add.container(cx, 0);
      const halo = S.assets.image(scene, "fx.glow", 0, 0).setBlendMode(Phaser.BlendModes.ADD).setTint(PALETTE.libraryGold).setAlpha(0.32);
      halo.setDisplaySize(r * 3.4, r * 3.4);
      const disc = scene.add.circle(0, 0, r, c.color ?? PALETTE.midnight, c.color ? 1 : 0.9).setStrokeStyle(4, PALETTE.libraryGold, 0.95);
      item.add([halo, disc]);
      if (c.asset) {
        const img = S.assets.image(scene, c.asset, 0, 0, 1);
        const fit = (r * 1.9 * (c.assetScale ?? 1)) / Math.max(S.assets.width(c.asset), S.assets.height(c.asset));
        img.setScale(img.scaleX * fit);
        item.add(img);
      }
      if (c.pips) {
        const cols = Math.min(c.pips, 3), size = r * 0.46;
        for (let p = 0; p < c.pips; p++) {
          const px = ((p % cols) - (Math.min(cols, c.pips - Math.floor(p / cols) * cols) - 1) / 2) * size * 1.15;
          const py = (Math.floor(p / cols) - (Math.ceil(c.pips / cols) - 1) / 2) * size * 1.15;
          const pip = S.assets.image(scene, c.pipAsset ?? "item.hoofprint", px, py, 1);
          pip.setScale(pip.scaleX * (size / S.assets.width(c.pipAsset ?? "item.hoofprint")));
          item.add(pip);
        }
      }
      if (o.labels !== false && c.label) item.add(text(scene, 0, r + 30, c.label, 25, { color: CSS.moon, weight: "800" }).setShadow(0, 2, "#141c30", 6, true, true));
      this.container.add(item);
      this.ios.push(new InteractiveObject(scene, item, {
        label: c.label, size: { w: r * 2 + 16, h: r * 2 + 16 }, sound: "place", glowScale: 0.7, always: true,
        onTap: () => { scene.tweens.add({ targets: item, scale: { from: 1.12, to: 1 }, duration: 320, ease: "Back.easeOut" }); onPick(c.id); },
      }));
    });
    scene.tweens.add({ targets: this.container, alpha: 1, y: { from: y + 18, to: y }, duration: 500, ease: "Sine.easeOut" });
  }

  setEnabled(on: boolean): void { for (const io of this.ios) io.setEnabled(on); }

  close(): Promise<void> {
    this.setEnabled(false);
    return new Promise((resolve) => this.scene.tweens.add({ targets: this.container, alpha: 0, duration: 350, onComplete: () => { this.container.destroy(); resolve(); } }));
  }
}
