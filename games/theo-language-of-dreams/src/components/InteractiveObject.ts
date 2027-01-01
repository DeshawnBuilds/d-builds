import Phaser from "phaser";
import { S } from "../core/services";
import type { Focusable } from "../systems/FocusSystem";
import { PALETTE } from "../config";

export interface InteractiveOpts {
  label: string;
  onTap: () => void;
  /** Hit size in scene pixels. Defaults to the drawn size; never smaller than 92px. */
  size?: { w: number; h: number };
  /** Offset of the visual centre from the object's x/y (needed for containers and zones). */
  centre?: { dx: number; dy: number };
  sound?: string | null;
  glint?: { dx: number; dy: number };
  glowScale?: number;
  /** A small hop when touched (on by default for pictures). */
  nudge?: boolean;
  /** Stays usable while the scene's story is locked: for choices the story itself is waiting on. */
  always?: boolean;
  /** Smallest allowed hit size (default 92). Only lower this for dense tool rows. */
  min?: number;
}

const MIN_TARGET = 92;

/**
 * Anything in the world that can be touched, clicked or reached by keyboard.
 * It answers with warm light, a glint and a sound, and can "invite" the child
 * with a slow golden pulse when it is the next thing worth noticing.
 */
export class InteractiveObject implements Focusable {
  label: string;
  private glow: Phaser.GameObjects.Image;
  private sparkle: Phaser.GameObjects.Image;
  private inviteTweens: Phaser.Tweens.Tween[] = [];
  private on = true;
  private w: number; private h: number; private cdx: number; private cdy: number;
  inviting = false;
  private nudging = false;

  constructor(private scene: Phaser.Scene & { locked?: boolean }, readonly target: any, private opts: InteractiveOpts) {
    this.label = opts.label;
    const isImage = target instanceof Phaser.GameObjects.Image;
    const dw = isImage ? Math.abs(target.displayWidth) : target.width || 0;
    const dh = isImage ? Math.abs(target.displayHeight) : target.height || 0;
    const min = opts.min ?? MIN_TARGET;
    this.w = Math.max(min, opts.size?.w ?? dw);
    this.h = Math.max(min, opts.size?.h ?? dh);
    this.cdx = opts.centre?.dx ?? (isImage ? (0.5 - target.originX) * dw : 0);
    this.cdy = opts.centre?.dy ?? (isImage ? (0.5 - target.originY) * dh : 0);

    let hit: Phaser.Geom.Rectangle;
    if (isImage) {
      const sx = Math.abs(target.scaleX) || 1, sy = Math.abs(target.scaleY) || 1;
      hit = new Phaser.Geom.Rectangle(target.width / 2 - this.w / 2 / sx, target.height / 2 - this.h / 2 / sy, this.w / sx, this.h / sy);
    } else if (target instanceof Phaser.GameObjects.Zone) {
      target.setSize(this.w, this.h);
      hit = new Phaser.Geom.Rectangle(0, 0, this.w, this.h);
    } else {
      hit = new Phaser.Geom.Rectangle(this.cdx - this.w / 2, this.cdy - this.h / 2, this.w, this.h);
    }
    target.setInteractive({ hitArea: hit, hitAreaCallback: Phaser.Geom.Rectangle.Contains, useHandCursor: true });

    const parent: Phaser.GameObjects.Container | null = target.parentContainer;
    const gs = Math.max(this.w, this.h) * 1.7 * (opts.glowScale ?? 1);
    this.glow = S.assets.image(scene, "fx.glow", 0, 0).setBlendMode(Phaser.BlendModes.ADD).setTint(PALETTE.candleGold).setAlpha(0);
    this.glow.setDisplaySize(gs, gs);
    this.sparkle = S.assets.image(scene, "fx.sparkle", 0, 0, 0.7).setBlendMode(Phaser.BlendModes.ADD).setTint(PALETTE.libraryGold).setAlpha(0);
    if (parent) { parent.addAt(this.glow, parent.getIndex(target)); parent.add(this.sparkle); }
    else { this.glow.setDepth((target.depth ?? 0) - 0.1); this.sparkle.setDepth((target.depth ?? 0) + 0.1); }
    this.sync();

    target.on("pointerover", () => { if (this.usable) scene.tweens.add({ targets: this.glow, alpha: Math.max(this.glow.alpha, 0.42), duration: 220 }); });
    target.on("pointerout", () => { if (!this.inviting) scene.tweens.add({ targets: this.glow, alpha: 0, duration: 320 }); });
    target.on("pointerdown", () => this.activate());
    S.focus.add(this);
    target.once("destroy", () => this.destroy());
  }

  private get usable(): boolean { return this.on && (this.opts.always || !this.scene.locked) && this.target.active; }

  /** Re-centre the light after the object moved. */
  sync(): void {
    const cx = this.target.x + this.cdx, cy = this.target.y + this.cdy;
    this.glow.setPosition(cx, cy);
    const g = this.opts.glint ?? { dx: this.w * 0.24, dy: -this.h * 0.28 };
    this.sparkle.setPosition(cx + g.dx, cy + g.dy);
  }

  activate(): void {
    if (!this.usable) return;
    S.audio.unlock();
    if (this.opts.sound !== null) S.audio.sfx(this.opts.sound ?? "tap");
    this.flash();
    const t = this.target;
    if ((this.opts.nudge ?? t instanceof Phaser.GameObjects.Image) && !this.nudging && !S.save.data.settings.reducedMotion) {
      this.nudging = true;
      this.scene.tweens.add({ targets: t, y: t.y - 6, duration: 110, yoyo: true, ease: "Sine.easeOut", onComplete: () => { this.nudging = false; } });
    }
    this.opts.onTap();
  }

  flash(): void {
    this.scene.tweens.add({ targets: this.glow, alpha: { from: 0.75, to: this.inviting ? 0.4 : 0 }, duration: 520, ease: "Sine.easeOut" });
  }

  /** A slow golden pulse and glint: "this is worth a look". */
  setInviting(on: boolean): this {
    if (on === this.inviting) return this;
    this.inviting = on;
    for (const t of this.inviteTweens) t.remove();
    this.inviteTweens = [];
    if (!on) { this.scene.tweens.add({ targets: [this.glow, this.sparkle], alpha: 0, duration: 400 }); return this; }
    const reduced = S.save.data.settings.reducedMotion;
    this.glow.setAlpha(0.3); this.sparkle.setAlpha(reduced ? 0.9 : 0);
    if (reduced) return this;
    this.inviteTweens.push(
      this.scene.tweens.add({ targets: this.glow, alpha: { from: 0.22, to: 0.55 }, duration: 1500, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }),
      this.scene.tweens.add({ targets: this.sparkle, alpha: { from: 0, to: 1 }, angle: { from: -20, to: 25 }, duration: 900, yoyo: true, repeat: -1, repeatDelay: 1400, ease: "Sine.easeInOut" }),
    );
    return this;
  }

  setEnabled(on: boolean): this {
    this.on = on;
    if (this.target.input) this.target.input.enabled = on;
    if (!on) this.setInviting(false);
    return this;
  }

  // Focusable
  enabled(): boolean { return this.usable && this.target.visible !== false; }
  bounds(): Phaser.Geom.Rectangle {
    const m = this.target.getWorldTransformMatrix ? this.target.getWorldTransformMatrix() : null;
    const px = m ? m.tx : this.target.x, py = m ? m.ty : this.target.y;
    return new Phaser.Geom.Rectangle(px + this.cdx - this.w / 2, py + this.cdy - this.h / 2, this.w, this.h);
  }

  destroy(): void {
    S.focus.remove(this);
    for (const t of this.inviteTweens) t.remove();
    this.glow.destroy(); this.sparkle.destroy();
  }
}
