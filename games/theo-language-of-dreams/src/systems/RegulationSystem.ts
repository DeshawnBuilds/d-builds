import type { RegulationConfig } from "../types";

export type RegulationMode = "free" | "breathing" | "waiting";
export interface RegulationEvents {
  /** Several quick taps in a row: the animal gives itself a little room. */
  onRush?: () => void;
  /** Calm crossed a third: the animal takes a step closer (stage 1..3). */
  onStage?: (stage: number) => void;
}

/**
 * The patience mechanic, as plain logic with no graphics.
 *
 * - Calm always rises with time, so nobody can get stuck and nothing is required.
 * - Quiet waiting or a breathing cycle makes it rise faster.
 * - Quick repeated taps never take calm away; the animal simply steps back a
 *   little and Amaru offers a slower way. The game never says what the child
 *   is feeling and never treats tapping as a mistake.
 */
export class RegulationSession {
  calm = 0;
  stage = 0;
  mode: RegulationMode = "free";
  rushes = 0;
  private taps: number[] = [];
  private quietMs = 0;

  constructor(private cfg: RegulationConfig, private events: RegulationEvents = {}) {}

  tap(nowMs: number): "ok" | "rush" {
    this.quietMs = 0;
    this.taps = this.taps.filter((t) => nowMs - t < this.cfg.rapidTapWindowMs);
    this.taps.push(nowMs);
    if (this.taps.length >= this.cfg.rapidTapCount) {
      this.taps = [];
      this.rushes += 1;
      this.events.onRush?.();
      return "rush";
    }
    return "ok";
  }

  breathCycleDone(): void { this.add(this.cfg.breathCycleBonus); }

  update(dtMs: number): void {
    if (this.calm >= 1) return;
    this.quietMs += dtMs;
    const quiet = this.mode !== "free" || this.quietMs > 2500;
    this.add(((quiet ? this.cfg.quietRatePerSec : this.cfg.baseRatePerSec) * dtMs) / 1000);
  }

  get done(): boolean { return this.calm >= 1; }

  private add(amount: number): void {
    this.calm = Math.min(1, this.calm + amount);
    const stage = this.calm >= 1 ? 3 : this.calm >= 0.66 ? 2 : this.calm >= 0.33 ? 1 : 0;
    while (this.stage < stage) { this.stage += 1; this.events.onStage?.(this.stage); }
  }
}

export class RegulationSystem {
  start(cfg: RegulationConfig, events: RegulationEvents): RegulationSession { return new RegulationSession(cfg, events); }
}
