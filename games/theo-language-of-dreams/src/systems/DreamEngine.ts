import data from "../data/dreams.json";
import type { AdventureDef, AdventureProgress, AnimalRecord, FragmentDef, JournalEntry, NumberRecord, SleepingGlobeDef, StepDef } from "../types";
import type { SaveSystem } from "./SaveSystem";
import type { AnimalSystem } from "./AnimalSystem";
import type { NumberSystem } from "./NumberSystem";

/**
 * The Dream Engine: runs any adventure described in dreams.json through the
 * twelve-beat cycle. Nothing here knows about horses or the number three —
 * scenes ask the engine which animal, number, clues and puzzles are active.
 */
export class DreamEngine {
  readonly adventures = data.adventures as unknown as AdventureDef[];
  readonly sleepingGlobes = data.sleepingGlobes as SleepingGlobeDef[];
  readonly fragments = data.fragments as FragmentDef[];
  readonly cycle = data.cycle as string[];

  constructor(private save: SaveSystem, private animals: AnimalSystem, private numbers: NumberSystem) {}

  get adventure(): AdventureDef {
    return this.adventures.find((a) => a.id === this.save.data.activeAdventure) ?? this.adventures[0];
  }
  get animal(): AnimalRecord { return this.animals.get(this.adventure.animalId); }
  get number(): NumberRecord { return this.numbers.get(this.adventure.numberId); }
  get n(): number { return this.number.value; }

  get progress(): AdventureProgress {
    const id = this.adventure.id;
    const all = this.save.data.adventures;
    if (!all[id]) {
      all[id] = { step: this.adventure.steps[0].id, cluesFound: [], puzzlesDone: [], completions: 0, flags: {}, emotionId: null, colorId: null, approach: null };
    }
    return all[id];
  }

  get step(): string { return this.progress.step; }
  get stepDef(): StepDef { return this.adventure.steps.find((s) => s.id === this.step) ?? this.adventure.steps[0]; }
  stepIndex(id = this.step): number { return this.adventure.steps.findIndex((s) => s.id === id); }
  is(...ids: string[]): boolean { return ids.includes(this.step); }
  atOrAfter(id: string): boolean { return this.stepIndex() >= this.stepIndex(id); }

  setStep(id: string): void {
    if (this.stepIndex(id) < 0) throw new Error(`Unknown step "${id}"`);
    this.progress.step = id;
    this.save.save();
  }
  /** Scene that should open when the game is resumed. */
  resumeScene(): string { return this.stepDef.scene; }

  flag(name: string): boolean { return !!this.progress.flags[name]; }
  setFlag(name: string, value = true): void { this.progress.flags[name] = value; this.save.save(); }

  findClue(id: string): boolean {
    const p = this.progress;
    if (!p.cluesFound.includes(id)) { p.cluesFound.push(id); this.save.save(); }
    return this.allCluesFound();
  }
  allCluesFound(): boolean { return this.adventure.clues.every((c) => this.progress.cluesFound.includes(c.id)); }

  completePuzzle(id: string): void {
    const p = this.progress;
    if (!p.puzzlesDone.includes(id)) { p.puzzlesDone.push(id); this.save.save(); }
  }
  nextPuzzle(): string | null { return this.adventure.puzzles.find((id) => !this.progress.puzzlesDone.includes(id)) ?? null; }

  /** Number of signature actions (for example hoof taps) in the dream. */
  signatureCount(): number { return this.numbers.resolve(this.adventure.signature.count, this.adventure.numberId); }

  fragmentAvailable(f: FragmentDef): boolean {
    if (f.available === "always") return true;
    const [adventureId, stepId] = f.available.split(":");
    const p = this.save.data.adventures[adventureId];
    const adv = this.adventures.find((a) => a.id === adventureId);
    if (!p || !adv) return false;
    if (p.completions > 0) return true;
    if (stepId === "invitation") return !!p.flags.sketchFound;
    return adv.steps.findIndex((s) => s.id === p.step) > adv.steps.findIndex((s) => s.id === stepId);
  }

  /** Step 12: write (or refresh) the journal entry for this adventure. */
  createJournalEntry(): JournalEntry {
    const a = this.adventure, p = this.progress, journal = this.save.data.journal;
    let entry = journal.find((e) => e.adventureId === a.id);
    if (!entry) {
      entry = { id: `${a.id}-entry`, adventureId: a.id, animalId: a.animalId, numberId: a.numberId, emotionId: null, colorId: null, visits: 0, drawing: { strokes: [], stamps: [] } };
      journal.push(entry);
    }
    entry.emotionId = p.emotionId; entry.colorId = p.colorId; entry.visits += 1;
    this.save.save();
    return entry;
  }

  finish(): void {
    const p = this.progress;
    p.completions += 1;
    p.step = "complete";
    this.save.save();
  }

  /** Replay: the journal and the trace stay; the dream begins again from the meadow. */
  replay(adventureId: string): void {
    this.save.data.activeAdventure = adventureId;
    const p = this.progress;
    p.step = "dream"; p.cluesFound = []; p.puzzlesDone = []; p.emotionId = null; p.colorId = null; p.approach = null;
    p.flags = { sketchFound: true, metAmaru: true, traceFound: !!p.flags.traceFound };
    this.save.save();
  }
}
