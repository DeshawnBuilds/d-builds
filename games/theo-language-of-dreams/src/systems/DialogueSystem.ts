import data from "../data/dialogue.json";
import type { Line } from "../types";
import type { DreamEngine } from "./DreamEngine";
import type { NumberSystem } from "./NumberSystem";

export interface DialoguePresenter {
  /** Shows lines one at a time and resolves when the child has moved past the last one. */
  present(lines: (Line & { id: string })[]): Promise<void>;
  /** Shows a line briefly without stopping play. */
  caption(line: Line & { id: string }, holdMs?: number): void;
  readonly busy: boolean;
}

/**
 * All spoken and written words come from dialogue.json. This system fills in
 * the adventure's animal and number, then hands lines to whatever is on screen
 * to show them (the HUD scene registers itself as the presenter).
 */
export class DialogueSystem {
  private lines = data.lines as Record<string, Line>;
  private labels = data.labels as Record<string, string>;
  presenter: DialoguePresenter | null = null;

  constructor(private engine: DreamEngine, private numbers: NumberSystem) {}

  fill(text: string, extra: Record<string, string | number> = {}): string {
    const num = this.engine.number;
    const vars: Record<string, string | number> = {
      n: num.name.toLowerCase(), N: num.name, d: num.value, clock: num.patternRecognition.clock,
      animal: this.engine.animal.shortName ?? this.engine.animal.displayName.toLowerCase(), ...extra,
    };
    if (typeof vars.k === "number") vars.k = this.numbers.wordFor(vars.k);
    return text.replace(/\{(\w+)\}/g, (m, key) => (key in vars ? String(vars[key]) : m));
  }

  line(id: string, extra?: Record<string, string | number>): Line & { id: string } {
    const l = this.lines[id];
    if (!l) return { id, speaker: "narrator", text: id };
    return { ...l, id, text: this.fill(l.text, extra) };
  }
  label(id: string): string { return this.fill(this.labels[id] ?? id); }

  say(ids: string | string[], extra?: Record<string, string | number>): Promise<void> {
    const list = (Array.isArray(ids) ? ids : [ids]).map((id) => this.line(id, extra));
    return this.presenter ? this.presenter.present(list) : Promise.resolve();
  }
  caption(id: string, extra?: Record<string, string | number>, holdMs?: number): void {
    this.presenter?.caption(this.line(id, extra), holdMs);
  }
  get busy(): boolean { return this.presenter?.busy ?? false; }
}
