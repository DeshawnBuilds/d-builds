export interface AssetEntry { file: string; type: "svg" | "image"; width: number; height: number; raster?: number; layer?: string; placeholder?: boolean }
export interface AssetManifest { version: number; assets: Record<string, AssetEntry> }

export type Speaker = "narrator" | "amaru" | "theo";
export interface Line { speaker: Speaker; text: string; audio?: string }

export interface NumberRecord {
  id: string; value: number; name: string; theme: string; themeStatus: string; contentStatus: string;
  mathFacts: string[]; countingActivities: string[];
  patternRecognition: { repeating: string; clock: string; skipCount: number[] };
  visual: { pips: number; shape: string | null };
  culturalInterpretations: string[]; emotionalThemes: string[];
  puzzleConfig: Record<string, unknown>; environmentalApplications: string[];
  references: string[]; verificationStatus: string;
}

export interface AnimalRecord {
  id: string; displayName: string; shortName?: string; contentStatus: string; verificationStatus: string;
  assets?: { stand: string; signature: string; greet: string; journalIllustration: string };
  animationStates?: string[]; sounds?: { step: string; voice: string };
  habitat: string; facts: string[]; culturalSymbolism: string[]; dreamInterpretations: string[];
  alternativeInterpretations: string[]; emotionalThemes: string[];
  behavior?: { signature: { action: string; sound: string; ring: boolean; description: string }; leave: string; whenRushed: string; whenCalm: string };
  associatedPuzzles?: string[]; amaruDialogue?: Record<string, string>; references: string[];
}

export interface EmotionRecord { id: string; label: string; asset: string; tone: number; response: string }
export interface ColorRecord { id: string; label: string; hex: string }

export interface StepDef { id: string; cycle: number[]; scene: string; hint: string }
export interface ClueDef { id: string; type: "birds" | "stars" | "clock"; asset?: string; line: string }
export interface RegulationConfig {
  rapidTapCount: number; rapidTapWindowMs: number; baseRatePerSec: number; quietRatePerSec: number;
  breathCycleBonus: number; breathInMs: number; breathOutMs: number; breathCycles: number;
}
export interface AdventureDef {
  id: string; title: string; status: string; animalId: string; numberId: string; emotionalThemes: string[];
  environmentId: string; globe: { inner: string; position: number[] };
  invitation: { sketchAsset: string; line: string }; trace: { asset: string; line: string };
  signature: { count: string | number; gapMs: number }; clues: ClueDef[]; puzzles: string[];
  regulation: RegulationConfig; journal: { numberIllustration: string }; steps: StepDef[];
}
export interface SleepingGlobeDef { id: string; status: string; animalId: string; numberId: string; position: number[] }
export interface FragmentDef { id: string; asset: string; line: string; available: string }

export interface GlowDef { x: number; y: number; size: number; color: string; alpha: number[]; periodMs: number }
export interface EnvDef {
  name: string; music: string; ambience: string;
  layers: { asset: string; plane: PlaneName; variantKey?: string }[];
  lights?: { asset: string; alpha: number[]; periodMs: number }[];
  glows?: GlowDef[];
  particles?: { type: "dust" | "gold" | "fireflies"; area: number[]; count: number; color: string }[];
  vignette?: number;
  variants?: Record<string, { far?: string; tint?: string; glows?: GlowDef[] }>;
  points: Record<string, any>;
}
export type PlaneName = "far" | "back" | "main" | "objects" | "characters" | "fg" | "atmosphere";

export interface PuzzleDef {
  id: string; type: "find-groups" | "rhythm" | "pattern"; title: string; intro: string;
  groups?: { item: string; countOffset: number }[];
  padAsset?: string; rounds?: any[]; symbols?: string[];
}

export interface Stroke { c: string; w: number; p: number[] }
export interface Stamp { k: string; x: number; y: number }
export interface Drawing { strokes: Stroke[]; stamps: Stamp[] }

export interface JournalEntry {
  id: string; adventureId: string; animalId: string; numberId: string;
  emotionId: string | null; colorId: string | null; visits: number; drawing: Drawing;
}
export interface AdventureProgress {
  step: string; cluesFound: string[]; puzzlesDone: string[]; completions: number;
  flags: Record<string, boolean>; emotionId: string | null; colorId: string | null; approach: string | null;
}
export interface Settings {
  music: number; narration: number; effects: number; voiceOn: boolean;
  reducedMotion: boolean; largeText: boolean; highContrast: boolean;
}
export interface SaveData {
  version: 1; activeAdventure: string; settings: Settings;
  adventures: Record<string, AdventureProgress>; journal: JournalEntry[]; freeSketch: Drawing;
  seen: Record<string, boolean>;
}
