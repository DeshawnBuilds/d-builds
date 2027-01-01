import Phaser from "phaser";
import { CSS, FONT, PALETTE } from "../config";
import { S } from "../core/services";

export type TextOpts = { color?: string; wrap?: number; align?: "left" | "center" | "right"; display?: boolean; weight?: string; origin?: [number, number]; lineSpacing?: number };

/** Crisp text in the house fonts. Respects the grown-ups' "larger text" choice. */
export function text(scene: Phaser.Scene, x: number, y: number, str: string, size: number, o: TextOpts = {}): Phaser.GameObjects.Text {
  const px = Math.round(size * (S.save.data.settings.largeText && !o.display ? 1.18 : 1));
  const t = scene.add.text(x, y, str, {
    fontFamily: o.display ? FONT.display : FONT.body,
    fontSize: `${px}px`, fontStyle: o.display ? "normal" : o.weight ?? "700",
    color: o.color ?? CSS.moon, align: o.align ?? "center",
    wordWrap: o.wrap ? { width: o.wrap, useAdvancedWrap: true } : undefined,
    lineSpacing: o.lineSpacing ?? 6, resolution: 2, padding: { x: 4, y: 4 },
  });
  t.setOrigin(...(o.origin ?? [0.5, 0.5]));
  return t;
}

/** Soft rounded panel drawn in code (interface chrome, not artwork). */
export function panel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, o: { fill?: number; alpha?: number; stroke?: number; strokeAlpha?: number; radius?: number } = {}): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics({ x, y });
  const r = o.radius ?? 26;
  g.fillStyle(PALETTE.deepNight, 0.28); g.fillRoundedRect(-w / 2 + 2, -h / 2 + 6, w, h, r);
  g.fillStyle(o.fill ?? PALETTE.midnight, o.alpha ?? 0.93); g.fillRoundedRect(-w / 2, -h / 2, w, h, r);
  g.lineStyle(2.5, o.stroke ?? PALETTE.libraryGold, o.strokeAlpha ?? 0.75); g.strokeRoundedRect(-w / 2, -h / 2, w, h, r);
  return g;
}

/** Row of soft dots that fill one by one — the visual count used everywhere numbers appear. */
export class Pips {
  readonly container: Phaser.GameObjects.Container;
  private dots: Phaser.GameObjects.Arc[] = [];
  constructor(private scene: Phaser.Scene, x: number, y: number, count: number, private size = 13, gap = 44, private color: number = PALETTE.libraryGold) {
    this.container = scene.add.container(x, y);
    for (let i = 0; i < count; i++) {
      const d = scene.add.circle((i - (count - 1) / 2) * gap, 0, size, color, 0.001).setStrokeStyle(3, color, 0.95);
      this.dots.push(d); this.container.add(d);
    }
  }
  fill(index: number): void {
    const d = this.dots[index]; if (!d) return;
    d.setFillStyle(this.color, 1);
    this.scene.tweens.add({ targets: d, scale: { from: 1.7, to: 1 }, duration: 380, ease: "Back.easeOut" });
  }
  reset(): void { for (const d of this.dots) d.setFillStyle(this.color, 0.001); }
  destroy(): void { this.container.destroy(); }
}
