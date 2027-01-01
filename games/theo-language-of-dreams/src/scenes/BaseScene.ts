import Phaser from "phaser";
import { S } from "../core/services";
import { H, RS, T, W } from "../config";
import type { Environment } from "../systems/EnvironmentSystem";
import type { HUDScene } from "./HUDScene";

/** Shared behaviour for every playable scene: camera, environment, fades, timing helpers. */
export abstract class BaseScene extends Phaser.Scene {
  env!: Environment;
  /** While true, world objects ignore touches (used during story moments). */
  locked = false;
  private leaving = false;

  protected begin(envId: string | null, variant?: string): void {
    this.locked = false; this.leaving = false;
    this.cameras.main.setZoom(RS).centerOn(W / 2, H / 2);
    const group = this.scene.key;
    S.focus.push(group);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { S.focus.pop(group); this.hud.leaveScene(); });
    if (envId) {
      this.env = S.environment.build(this, envId, variant);
      S.audio.setMusic(this.env.def.music);
      S.audio.setAmbience(this.env.def.ambience);
    }
    this.cameras.main.fadeIn(T(800), 20, 28, 48);
    this.hud.enterScene();
  }

  update(time: number, _delta?: number): void { this.env?.update(time); }

  get hud(): HUDScene { return this.scene.get("HUD") as HUDScene; }

  wait(ms: number): Promise<void> { return new Promise((resolve) => this.time.delayedCall(T(ms), () => resolve())); }

  tw(config: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
    return new Promise((resolve) => this.tweens.add({ ...config, duration: T((config.duration as number) ?? 600), delay: config.delay ? T(config.delay as number) : 0, onComplete: () => resolve() }));
  }

  say(ids: string | string[], extra?: Record<string, string | number>): Promise<void> { return S.dialogue.say(ids, extra); }

  /** Fade to another scene. */
  go(key: string, data?: object, ms = 800, rgb: [number, number, number] = [20, 28, 48]): void {
    if (this.leaving) return;
    this.leaving = true; this.locked = true;
    S.save.flush();
    this.cameras.main.fadeOut(T(ms), rgb[0], rgb[1], rgb[2]);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(key, data));
  }

  /** Amaru's hint for the current moment. Scenes may override for finer context. */
  async hint(): Promise<void> {
    if (S.dialogue.busy) return;
    await this.say(S.engine.stepDef.hint);
  }
}
