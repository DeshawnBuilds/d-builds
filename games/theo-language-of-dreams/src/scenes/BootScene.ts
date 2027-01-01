import Phaser from "phaser";
import { S } from "../core/services";
import { H, PALETTE, RS, W } from "../config";
import type { AssetManifest } from "../types";

/** Loads the asset manifest, then every picture it lists, with a quiet moon-ring progress mark. */
export class BootScene extends Phaser.Scene {
  constructor() { super("Boot"); }

  preload(): void {
    this.load.json("manifest", S.assets.url("manifest.json"));
  }

  create(): void {
    this.cameras.main.setZoom(RS).centerOn(W / 2, H / 2);
    S.assets.manifest = (this.cache.json.get("manifest") as AssetManifest) ?? { version: 1, assets: {} };
    const ring = this.add.graphics();
    const draw = (p: number) => {
      ring.clear();
      ring.lineStyle(6, PALETTE.dreamBlue, 0.35).strokeCircle(W / 2, H / 2, 46);
      ring.lineStyle(6, PALETTE.libraryGold, 1).beginPath();
      ring.arc(W / 2, H / 2, 46, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p, false).strokePath();
    };
    draw(0);
    this.load.on(Phaser.Loader.Events.PROGRESS, draw);
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => console.warn("[assets] could not load", file.key));
    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      S.assets.fillMissing(this);
      this.scene.launch("HUD");
      this.scene.start("Title");
    });
    S.assets.queueAll(this);
    this.load.start();
  }
}
