import type { DreamEngine } from "./DreamEngine";
import type { SaveSystem } from "./SaveSystem";

export interface ProgressOverview {
  adventureTitle: string; stepLabel: string; cycleDone: number; cycleTotal: number;
  cluesFound: number; cluesTotal: number; puzzlesDone: number; puzzlesTotal: number;
  completions: number; journalEntries: number; storageAvailable: boolean;
}

/** Read-only summary for the grown-ups' area, plus the confirmed reset. */
export class ProgressSystem {
  constructor(private save: SaveSystem, private engine: DreamEngine) {}

  overview(): ProgressOverview {
    const a = this.engine.adventure, p = this.engine.progress;
    const idx = this.engine.stepIndex();
    const done = p.step === "complete" ? this.engine.cycle.length : Math.max(0, Math.min(...(this.engine.stepDef.cycle.length ? this.engine.stepDef.cycle : [this.engine.cycle.length + 1])) - 1);
    return {
      adventureTitle: a.title,
      stepLabel: p.step === "complete" ? "Adventure complete — free play" : this.engine.cycle[Math.max(0, done)] ?? a.steps[idx].id,
      cycleDone: done, cycleTotal: this.engine.cycle.length,
      cluesFound: p.cluesFound.length, cluesTotal: a.clues.length,
      puzzlesDone: p.puzzlesDone.length, puzzlesTotal: a.puzzles.length,
      completions: p.completions, journalEntries: this.save.data.journal.length,
      storageAvailable: this.save.storageAvailable,
    };
  }

  reset(): void { this.save.resetProgress(); }
}
