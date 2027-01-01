import Phaser from "phaser";
import data from "../data/environments.json";
import type { EnvDef, GlowDef, PlaneName } from "../types";
import type { Assets } from "../core/assets";
import type { SaveSystem } from "./SaveSystem";
import { W, H, hex } from "../config";
import { ParallaxLayer } from "../components/ParallaxLayer";

/** How far each plane slides with the pointer (fraction of the maximum shift). */
const PARALLAX: Record<PlaneName, number> = { far: 0.12, back: 0.34, main: 0.6, objects: 0.6, characters: 0.6, atmosphere: 0.7, fg: 1.2 };
const DEPTH: Record<PlaneName, number> = { far: 0, back: 10, main: 20, objects: 30, characters: 40, atmosphere: 46, fg: 50 };
const MAX_SHIFT_X = 30, MAX_SHIFT_Y = 14;

/**
 * One built environment: eight stacked layers with pointer parallax, a slow
 * camera drift, breathing light, particles and an optional lighting variant
 * (for example day / night). Scenes add their sprites to a plane and never
 * deal with layer images directly.
 */
export class Environment {
  readonly planes = {} as Record<PlaneName, Phaser.GameObjects.Container>;
  private parallax: ParallaxLayer[] = [];
  readonly points: Record<string, any>;
  private layerImages = new Map<string, Phaser.GameObjects.Image>();
  private glowLayer: Phaser.GameObjects.Container;
  private warmth: Phaser.GameObjects.Image;
  private px = 0; private py = 0;
  private tint = 0xffffff;
  variant: string | null = null;

  constructor(private scene: Phaser.Scene, readonly def: EnvDef, private assets: Assets, private save: SaveSystem, variant?: string) {
    this.points = def.points;
    for (const name of Object.keys(PARALLAX) as PlaneName[]) {
      const layer = new ParallaxLayer(scene, PARALLAX[name], DEPTH[name]);
      this.parallax.push(layer);
      this.planes[name] = layer.container;
    }
    for (const layer of def.layers) {
      const img = assets.image(scene, layer.asset, W / 2, H / 2);
      this.planes[layer.plane].add(img);
      this.layerImages.set(layer.variantKey ?? layer.plane, img);
    }
    for (const light of def.lights ?? []) {
      const img = assets.image(scene, light.asset, W / 2, H / 2).setBlendMode(Phaser.BlendModes.ADD).setAlpha(light.alpha[0]);
      this.planes.atmosphere.add(img);
      if (!this.reduced) scene.tweens.add({ targets: img, alpha: light.alpha[1], duration: light.periodMs / 2, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      else img.setAlpha((light.alpha[0] + light.alpha[1]) / 2);
    }
    this.glowLayer = scene.add.container(0, 0);
    this.planes.atmosphere.add(this.glowLayer);
    this.setGlows(def.glows ?? []);

    // A warm wash that scenes can raise (the meadow warms as trust grows).
    this.warmth = assets.image(scene, "fx.glow", W / 2, H * 0.72, 1).setBlendMode(Phaser.BlendModes.ADD).setTint(0xf2c878).setAlpha(0);
    this.warmth.setDisplaySize(W * 1.6, H * 1.3);
    this.planes.atmosphere.add(this.warmth);

    for (const p of def.particles ?? []) this.addParticles(p);

    if (def.vignette) {
      const v = assets.image(scene, "fx.vignette", W / 2, H / 2).setDepth(60).setAlpha(def.vignette);
      v.setDisplaySize(W + 8, H + 8);
    }
    if (variant) this.setVariant(variant);
  }

  private get reduced(): boolean { return this.save.data.settings.reducedMotion; }

  /** Put a sprite on a plane; it inherits parallax and the current lighting tint. */
  add<T extends Phaser.GameObjects.GameObject>(plane: PlaneName, obj: T): T {
    this.planes[plane].add(obj);
    if (plane !== "far" && plane !== "atmosphere") this.applyTint(obj);
    return obj;
  }

  applyTint(obj: Phaser.GameObjects.GameObject): void {
    const any = obj as any;
    if (any.getData?.("noTint")) return;
    if (any.list) for (const child of any.list) this.applyTint(child);
    else if (typeof any.setTint === "function" && any.blendMode !== Phaser.BlendModes.ADD) {
      if (this.tint === 0xffffff) any.clearTint?.(); else any.setTint(this.tint);
    }
  }

  setVariant(name: string): void {
    const v = this.def.variants?.[name];
    if (!v) return;
    this.variant = name;
    if (v.far) this.layerImages.get("far")?.setTexture(v.far);
    this.tint = v.tint ? hex(v.tint) : 0xffffff;
    for (const plane of ["back", "main", "objects", "characters", "fg"] as PlaneName[]) this.applyTint(this.planes[plane]);
    this.setGlows(v.glows ?? []);
  }

  private setGlows(glows: GlowDef[]): void {
    this.glowLayer.removeAll(true);
    for (const g of glows) {
      const img = this.assets.image(this.scene, "fx.glow", g.x, g.y).setBlendMode(Phaser.BlendModes.ADD).setTint(hex(g.color)).setAlpha(g.alpha[0]);
      img.setDisplaySize(g.size, g.size);
      this.glowLayer.add(img);
      if (!this.reduced) this.scene.tweens.add({ targets: img, alpha: g.alpha[1], duration: g.periodMs / 2, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }
  }

  private addParticles(p: NonNullable<EnvDef["particles"]>[number]): void {
    const [x, y, w, h] = p.area;
    const slow = this.reduced ? 0.25 : 1;
    const count = Math.max(4, Math.round(p.count * (this.reduced ? 0.4 : 1)));
    const kinds = {
      dust: { key: "fx.dust", life: 11000, sx: 7, sy: [-9, 4], scale: [0.12, 0.42], alpha: 0.75 },
      gold: { key: "fx.dust", life: 9000, sx: 9, sy: [-16, -3], scale: [0.16, 0.5], alpha: 0.9 },
      fireflies: { key: "fx.firefly", life: 8000, sx: 12, sy: [-9, 6], scale: [0.25, 0.6], alpha: 0.95 },
    } as const;
    const k = kinds[p.type];
    const base = this.assets.base(this.scene, k.key);
    const emitter = this.scene.add.particles(0, 0, k.key, {
      x: { min: x, max: x + w }, y: { min: y, max: y + h },
      lifespan: { min: k.life * 0.7, max: k.life * 1.3 },
      speedX: { min: -k.sx * slow, max: k.sx * slow }, speedY: { min: k.sy[0] * slow, max: k.sy[1] * slow },
      scale: { min: k.scale[0] * base, max: k.scale[1] * base },
      alpha: { values: [0, k.alpha, k.alpha * 0.6, k.alpha, 0], interpolation: "linear" } as any,
      tint: hex(p.color), blendMode: Phaser.BlendModes.ADD,
      frequency: k.life / count, maxAliveParticles: count * 2, advance: k.life,
    });
    this.planes.atmosphere.add(emitter);
  }

  /** 0..1 — a warm golden wash across the scene. */
  setWarmth(value: number, duration = 1800): void {
    this.scene.tweens.add({ targets: this.warmth, alpha: Phaser.Math.Clamp(value, 0, 1) * 0.34, duration, ease: "Sine.easeInOut" });
  }

  update(time: number): void {
    if (this.reduced) return;
    const ptr = this.scene.input.activePointer;
    const inside = ptr.worldX > -50 && ptr.worldX < W + 50;
    const tx = inside ? Phaser.Math.Clamp((ptr.worldX - W / 2) / (W / 2), -1, 1) : 0;
    const ty = inside ? Phaser.Math.Clamp((ptr.worldY - H / 2) / (H / 2), -1, 1) : 0;
    this.px += (tx - this.px) * 0.035; this.py += (ty - this.py) * 0.035;
    const driftX = Math.sin(time / 9000) * 0.18, driftY = Math.cos(time / 12000) * 0.16;
    for (const layer of this.parallax) layer.apply(this.px + driftX, this.py + driftY, MAX_SHIFT_X, MAX_SHIFT_Y);
  }
}

/** Builds environments from environments.json. */
export class EnvironmentSystem {
  private defs = data as unknown as Record<string, EnvDef>;
  constructor(private assets: Assets, private save: SaveSystem) {}
  def(id: string): EnvDef {
    const d = this.defs[id];
    if (!d) throw new Error(`Unknown environment "${id}"`);
    return d;
  }
  build(scene: Phaser.Scene, id: string, variant?: string): Environment {
    return new Environment(scene, this.def(id), this.assets, this.save, variant);
  }
}
