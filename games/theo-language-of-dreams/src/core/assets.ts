import Phaser from "phaser";
import type { AssetEntry, AssetManifest } from "../types";
import { RS } from "../config";

/**
 * Asset registry. Scenes never mention filenames — only asset IDs from
 * public/assets/manifest.json — so artwork can be replaced without code changes.
 */
export class Assets {
  manifest: AssetManifest = { version: 1, assets: {} };
  missing: string[] = [];

  entry(key: string): AssetEntry | undefined { return this.manifest.assets[key]; }
  url(file: string): string { return `${import.meta.env.BASE_URL}assets/${file}`; }

  /** Queue every manifest asset on a scene's loader. */
  queueAll(scene: Phaser.Scene): void {
    for (const [key, a] of Object.entries(this.manifest.assets)) {
      if (a.type === "svg") {
        const k = (a.raster ?? 1) * (a.width >= 1000 ? Math.min(RS, 1.25) : RS >= 1.5 ? 1 : 0.75);
        scene.load.svg(key, this.url(a.file), { width: Math.round(a.width * k), height: Math.round(a.height * k) });
      } else {
        scene.load.image(key, this.url(a.file));
      }
    }
  }

  /** Any asset that failed to load gets a soft stand-in so the game keeps running. */
  fillMissing(scene: Phaser.Scene): void {
    for (const [key, a] of Object.entries(this.manifest.assets)) {
      if (scene.textures.exists(key)) continue;
      this.missing.push(key);
      const w = Math.min(512, a.width), h = Math.min(512, a.height);
      const tex = scene.textures.createCanvas(key, w, h);
      if (!tex) continue;
      const ctx = tex.getContext();
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) / 2);
      g.addColorStop(0, "rgba(242,210,122,0.55)"); g.addColorStop(1, "rgba(74,111,165,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      tex.refresh();
    }
    if (this.missing.length) console.warn("[assets] Missing artwork replaced by stand-ins:", this.missing.join(", "));
  }

  /** Scale that draws a texture at its logical manifest size. */
  base(scene: Phaser.Scene, key: string): number {
    const a = this.entry(key);
    const src = scene.textures.get(key).getSourceImage() as { width: number };
    return a && src?.width ? a.width / src.width : 1;
  }

  /** Adds an image at its logical size (times `scale`). Remember `base` via getData("base"). */
  image(scene: Phaser.Scene, key: string, x: number, y: number, scale = 1): Phaser.GameObjects.Image {
    const img = scene.add.image(x, y, key);
    const base = this.base(scene, key);
    img.setData("base", base);
    img.setScale(base * scale);
    return img;
  }

  /** Swap artwork on an existing image while keeping its on-screen size and flip. */
  swap(scene: Phaser.Scene, img: Phaser.GameObjects.Image, key: string): void {
    const old = img.getData("base") || 1;
    const rx = img.scaleX / old, ry = img.scaleY / old;
    const base = this.base(scene, key);
    img.setTexture(key);
    img.setData("base", base);
    img.setScale(base * rx, base * ry);
  }

  width(key: string): number { return this.entry(key)?.width ?? 64; }
  height(key: string): number { return this.entry(key)?.height ?? 64; }
}
