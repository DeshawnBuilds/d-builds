import data from "../data/animals.json";
import type { AnimalRecord } from "../types";

/** Animal Intelligence: one record per animal. Facts, stories and personal meaning stay separate. */
export class AnimalSystem {
  private byId = new Map<string, AnimalRecord>();
  constructor() {
    for (const a of data.animals as unknown as AnimalRecord[]) this.byId.set(a.id, a);
  }
  get(id: string): AnimalRecord {
    const a = this.byId.get(id);
    if (!a) throw new Error(`Unknown animal "${id}"`);
    return a;
  }
  all(): AnimalRecord[] { return [...this.byId.values()]; }
  isPlayable(id: string): boolean { return this.get(id).contentStatus === "complete"; }
  /** "Stories people tell": symbolism, dream readings and the reminder that nobody knows for sure. */
  stories(id: string): string[] {
    const a = this.get(id);
    return [...a.culturalSymbolism.slice(0, 1), ...a.dreamInterpretations.slice(0, 1), ...a.alternativeInterpretations.slice(0, 1)];
  }
}
