import Phaser from "phaser";
import { S } from "../core/services";
import { CSS, E2E, H, PALETTE, RS, W } from "../config";
import type { Line } from "../types";
import type { DialoguePresenter } from "../systems/DialogueSystem";
import { InteractiveObject } from "../components/InteractiveObject";
import { panel, text } from "../components/ui";
import { openParentGate } from "../ui/ParentArea";
import type { BaseScene } from "./BaseScene";

/**
 * Layer 8: the few always-available controls (hint feather, back, grown-ups)
 * and the dialogue ribbon. Kept tiny so the painted world stays the interface.
 */
export class HUDScene extends Phaser.Scene implements DialoguePresenter {
  private ribbon!: Phaser.GameObjects.Container;
  private ribbonText!: Phaser.GameObjects.Text;
  private portrait!: Phaser.GameObjects.Container;
  private cue!: Phaser.GameObjects.Triangle;
  private blocker!: Phaser.GameObjects.Zone;
  private ring!: Phaser.GameObjects.Graphics;
  private feather!: Phaser.GameObjects.Container; private featherIO!: InteractiveObject;
  private back!: Phaser.GameObjects.Container; private backIO!: InteractiveObject;
  private key!: Phaser.GameObjects.Container; private keyIO!: InteractiveObject;
  private advance: (() => void) | null = null;
  private captionTimer: Phaser.Time.TimerEvent | null = null;
  private onBack: (() => void) | null = null;
  private onHint: (() => void) | null = null;
  locked = false;
  busy = false;

  constructor() { super("HUD"); }

  create(): void {
    this.cameras.main.setZoom(RS).centerOn(W / 2, H / 2);
    S.dialogue.presenter = this;

    // Dialogue ribbon
    this.blocker = this.add.zone(W / 2, H / 2, W, H).setDepth(90).setInteractive().setVisible(false);
    this.blocker.input!.enabled = false;
    this.blocker.on("pointerdown", () => { S.audio.unlock(); this.advance?.(); });
    this.ribbon = this.add.container(W / 2, H - 104).setDepth(100).setAlpha(0);
    const bg = panel(this, 0, 0, 1060, 148, { alpha: 0.94, radius: 40 });
    this.portrait = this.add.container(-440, -6);
    const ring = this.add.circle(0, 0, 66, PALETTE.midnight, 1).setStrokeStyle(3, PALETTE.libraryGold, 0.9);
    const face = S.assets.image(this, "char.amaru.portrait", 0, 0, 0.72);
    this.portrait.add([ring, face]);
    this.ribbonText = text(this, 0, 0, "", 31, { color: CSS.moon, wrap: 780, weight: "700", lineSpacing: 8 });
    this.cue = this.add.triangle(486, 44, 0, 0, 20, 0, 10, 13, PALETTE.libraryGold).setAlpha(0.9);
    this.ribbon.add([bg, this.portrait, this.ribbonText, this.cue]);
    this.tweens.add({ targets: this.cue, y: 50, duration: 700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });

    // Controls
    const button = (x: number, y: number, r: number, icon: string, iconScale: number, alpha: number) => {
      const c = this.add.container(x, y).setDepth(80);
      c.add(this.add.circle(0, 0, r, PALETTE.midnight, alpha).setStrokeStyle(2.5, PALETTE.libraryGold, 0.7));
      c.add(S.assets.image(this, icon, 0, 0, iconScale));
      return c;
    };
    this.feather = button(66, 66, 42, "obj.feather", 0.42, 0.72);
    this.featherIO = new InteractiveObject(this, this.feather, { label: "Amaru's feather: ask for a hint", size: { w: 96, h: 96 }, sound: "glint", onTap: () => this.onHint?.() });
    this.back = button(66, H - 66, 40, "ui.icon.back", 0.8, 0.72);
    this.backIO = new InteractiveObject(this, this.back, { label: "Go back", size: { w: 96, h: 96 }, onTap: () => this.onBack?.() });
    this.key = button(W - 52, 52, 28, "ui.icon.grownups", 0.5, 0.45).setAlpha(0.75);
    this.keyIO = new InteractiveObject(this, this.key, { label: "Grown-ups area", size: { w: 92, h: 92 }, glowScale: 0.5, onTap: () => openParentGate() });
    for (const io of [this.featherIO, this.backIO, this.keyIO]) { S.focus.remove(io); S.focus.addPersistent(io); }
    this.feather.setVisible(false); this.back.setVisible(false);

    // Keyboard focus ring
    this.ring = this.add.graphics().setDepth(200);
    S.focus.onConfirm = () => { if (this.advance) { this.advance(); return true; } return false; };
  }

  update(): void {
    this.ring.clear();
    const f = S.focus.focused;
    if (!f) return;
    const b = f.bounds();
    this.ring.lineStyle(5, 0x141c30, 0.9).strokeRoundedRect(b.x - 8, b.y - 8, b.width + 16, b.height + 16, 18);
    this.ring.lineStyle(3, PALETTE.moonWhite, 1).strokeRoundedRect(b.x - 8, b.y - 8, b.width + 16, b.height + 16, 18);
  }

  // ------------------------------------------------------------ scene hooks
  enterScene(): void { this.scene.bringToTop(); }
  leaveScene(): void { this.setFeather(null); this.setBack(null); this.hideRibbon(true); }

  /** Show the floating hint feather (scenes with the feather in the world pass null). */
  setFeather(onHint: (() => void) | null): void { this.onHint = onHint; this.feather.setVisible(!!onHint); }
  setBack(onBack: (() => void) | null, label = "Go back"): void {
    this.onBack = onBack; this.back.setVisible(!!onBack);
    (this.backIO as { label: string }).label = label;
  }
  setControlsVisible(on: boolean): void { this.key.setVisible(on); if (!on) { this.feather.setVisible(false); this.back.setVisible(false); } }

  // ------------------------------------------------------------ dialogue
  private show(line: Line): void {
    const amaru = line.speaker === "amaru";
    this.portrait.setVisible(amaru);
    this.ribbonText.setText(line.text).setFontStyle(amaru ? "700" : "600 italic");
    this.ribbonText.setWordWrapWidth(amaru ? 760 : 900);
    this.ribbonText.setX(amaru ? 50 : 0);
    this.tweens.killTweensOf(this.ribbon);
    this.tweens.add({ targets: this.ribbon, alpha: 1, duration: 260 });
    S.focus.announce(line.text);
    void S.audio.narrate(line);
  }

  private hideRibbon(now = false): void {
    this.tweens.killTweensOf(this.ribbon);
    if (now) this.ribbon.setAlpha(0); else this.tweens.add({ targets: this.ribbon, alpha: 0, duration: 320 });
  }

  async present(lines: (Line & { id: string })[]): Promise<void> {
    while (this.busy) await new Promise((r) => this.time.delayedCall(60, r));
    this.busy = true;
    this.captionTimer?.remove();
    this.blocker.setVisible(true); this.blocker.input!.enabled = true;
    this.cue.setVisible(true);
    S.focus.push("dialogue", true);
    for (const line of lines) {
      this.show(line);
      await new Promise<void>((resolve) => {
        let ready = false;
        this.time.delayedCall(E2E ? 20 : 450, () => { ready = true; if (E2E) finish(); });
        const finish = () => { if (!ready) return; this.advance = null; S.audio.sfx("tap", { gain: 0.5 }); resolve(); };
        this.advance = finish;
      });
    }
    S.audio.stopNarration();
    S.focus.pop("dialogue");
    this.blocker.setVisible(false); this.blocker.input!.enabled = false;
    this.hideRibbon();
    this.busy = false;
  }

  caption(line: Line & { id: string }, holdMs = 4200): void {
    if (this.busy) return;
    this.cue.setVisible(false);
    this.show(line);
    this.captionTimer?.remove();
    this.captionTimer = this.time.delayedCall(E2E ? 300 : holdMs + line.text.length * 35, () => { if (!this.busy) this.hideRibbon(); });
  }
}

export type AnyScene = BaseScene;
