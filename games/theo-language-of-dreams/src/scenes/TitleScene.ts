import Phaser from "phaser";
import { S } from "../core/services";
import { BaseScene } from "./BaseScene";
import { CSS, H, PALETTE, W } from "../config";
import { text } from "../components/ui";
import { InteractiveObject } from "../components/InteractiveObject";

/** Title: the moon doorway, Amaru gliding, one large button. */
export class TitleScene extends BaseScene {
  constructor() { super("Title"); }

  create(): void {
    this.begin("threshold");
    S.audio.setMusic("attic");
    const reduced = S.save.data.settings.reducedMotion;
    const moon = S.assets.image(this, "obj.moon", 930, 300, 0.78);
    this.env.add("back", moon);
    if (!reduced) this.tweens.add({ targets: moon, scale: moon.scale * 1.03, duration: 5200, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });

    const amaru = S.assets.image(this, "char.amaru.fly", 905, 330, 0.42);
    const theo = S.assets.image(this, "char.theo.float", 640, 455, 0.62).setAngle(-8);
    this.env.add("characters", amaru); this.env.add("characters", theo);
    if (!reduced) {
      this.tweens.add({ targets: amaru, y: 316, x: 917, duration: 3400, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      this.tweens.add({ targets: theo, y: 439, angle: -4, duration: 4200, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }

    const title = this.add.container(0, 0).setDepth(70);
    title.add(text(this, 96, 150, "Theo and the", 62, { display: true, color: CSS.gold, origin: [0, 0.5] }).setShadow(0, 4, "#141c30", 14, true, true));
    title.add(text(this, 96, 232, "Language of Dreams", 82, { display: true, color: CSS.gold, origin: [0, 0.5] }).setShadow(0, 4, "#141c30", 14, true, true));
    title.add(text(this, 100, 306, "A Dream Series adventure", 26, { color: CSS.silver, origin: [0, 0.5], weight: "700" }));
    title.add(text(this, W / 2, H - 34, "Soul-Tech Studios · The Dream Engine V0.1 · Remember Your Future", 17, { color: CSS.silver, weight: "600" }).setAlpha(0.7));

    const started = S.engine.step !== "feeling" || S.save.data.journal.length > 0;
    const btn = this.add.container(250, 470).setDepth(70);
    const g = this.add.graphics();
    g.fillStyle(PALETTE.deepNight, 0.35).fillRoundedRect(-148, -38, 300, 92, 46);
    g.fillStyle(PALETTE.libraryGold, 1).fillRoundedRect(-150, -46, 300, 92, 46);
    btn.add([g, text(this, 0, 0, started ? "Keep going" : "Begin", 38, { color: CSS.midnight, weight: "800" })]);
    const io = new InteractiveObject(this, btn, { label: started ? "Keep going" : "Begin", size: { w: 300, h: 96 }, sound: "chime", glowScale: 0.6, onTap: () => this.go(S.engine.resumeScene(), undefined, 1100) });
    io.setInviting(true);
    this.hud.setFeather(null); this.hud.setBack(null);
  }
}
