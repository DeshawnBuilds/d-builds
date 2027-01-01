import data from "../data/numbers.json";
import type { NumberRecord } from "../types";

/** Number Intelligence: facts, provisional themes and repeating patterns for 1–12. */
export class NumberSystem {
  private byId = new Map<string, NumberRecord>();
  readonly patterns = data.patterns as { pattern: string; numberId: string }[];

  constructor() {
    for (const n of data.numbers as NumberRecord[]) this.byId.set(n.id, n);
  }

  get(id: string): NumberRecord {
    const n = this.byId.get(String(id));
    if (!n) throw new Error(`Unknown number "${id}"`);
    return n;
  }
  all(): NumberRecord[] { return [...this.byId.values()]; }

  /** "333" → "3:33", "1212" → "12:12" — how the pattern shows on a clock. */
  clock(id: string): string { return this.get(id).patternRecognition.clock; }
  word(id: string): string { return this.get(id).name.toLowerCase(); }

  /** Resolves "$n" style values from content files against a number. */
  resolve(value: string | number, id: string, offset = 0): number {
    const base = typeof value === "number" ? value : value === "$n" ? this.get(id).value : Number(value);
    return Math.max(1, base + offset);
  }
  wordFor(value: number): string {
    return this.byId.get(String(value))?.name.toLowerCase() ?? String(value);
  }
}
