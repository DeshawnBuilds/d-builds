import data from "../data/puzzles.json";
import type { PuzzleDef } from "../types";
import type { NumberSystem } from "./NumberSystem";

export interface GroupSpec { item: string; count: number; isTarget: boolean }
export interface RhythmRound { beats: number; gapMs: number }
export interface PatternRound { sequence: string[]; blanks: number[] }

/** Turns puzzle definitions plus the adventure's number into concrete puzzle set-ups. */
export class PuzzleSystem {
  private defs = data.puzzles as unknown as PuzzleDef[];
  constructor(private numbers: NumberSystem) {}

  get(id: string): PuzzleDef {
    const d = this.defs.find((p) => p.id === id);
    if (!d) throw new Error(`Unknown puzzle "${id}"`);
    return d;
  }

  groups(def: PuzzleDef, numberId: string): GroupSpec[] {
    const n = this.numbers.get(numberId).value;
    return (def.groups ?? []).map((g) => {
      const count = Math.max(1, n + g.countOffset);
      return { item: g.item, count, isTarget: count === n };
    });
  }

  rhythmRounds(def: PuzzleDef, numberId: string): RhythmRound[] {
    return (def.rounds ?? []).map((r) => ({ beats: this.numbers.resolve(r.beats, numberId), gapMs: r.gapMs }));
  }

  patternRounds(def: PuzzleDef, numberId: string): { symbols: string[]; rounds: PatternRound[] } {
    const n = Math.min(Math.max(2, this.numbers.get(numberId).value), (def.symbols ?? []).length);
    const symbols = (def.symbols ?? []).slice(0, n);
    const rounds = (def.rounds ?? []).map((r) => {
      const sequence: string[] = [];
      for (let i = 0; i < r.repeats; i++) sequence.push(...symbols);
      return { sequence, blanks: (r.blanks as number[]).filter((b) => b < sequence.length) };
    });
    return { symbols, rounds };
  }
}
