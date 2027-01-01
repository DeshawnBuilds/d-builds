import { Assets } from "./assets";
import { SaveSystem } from "../systems/SaveSystem";
import { NumberSystem } from "../systems/NumberSystem";
import { AnimalSystem } from "../systems/AnimalSystem";
import { EmotionSystem } from "../systems/EmotionSystem";
import { DreamEngine } from "../systems/DreamEngine";
import { DialogueSystem } from "../systems/DialogueSystem";
import { ProgressSystem } from "../systems/ProgressSystem";
import { PuzzleSystem } from "../systems/PuzzleSystem";
import { RegulationSystem } from "../systems/RegulationSystem";
import { AudioSystem } from "../systems/AudioSystem";
import { EnvironmentSystem } from "../systems/EnvironmentSystem";
import { FocusSystem } from "../systems/FocusSystem";

/** One shared set of systems for the whole game. */
const save = new SaveSystem();
const numbers = new NumberSystem();
const animals = new AnimalSystem();
const engine = new DreamEngine(save, animals, numbers);
const assets = new Assets();

export const S = {
  save, numbers, animals, engine, assets,
  emotions: new EmotionSystem(),
  dialogue: new DialogueSystem(engine, numbers),
  progress: new ProgressSystem(save, engine),
  puzzles: new PuzzleSystem(numbers),
  regulation: new RegulationSystem(),
  audio: new AudioSystem(save),
  environment: new EnvironmentSystem(assets, save),
  focus: new FocusSystem(),
};
export type Services = typeof S;
