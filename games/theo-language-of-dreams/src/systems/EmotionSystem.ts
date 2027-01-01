import data from "../data/emotions.json";
import type { ColorRecord, EmotionRecord } from "../types";

/**
 * Emotion choices for reflection. The game only stores what the child chose to say
 * about the dream; it never infers or labels how the child actually feels.
 */
export class EmotionSystem {
  readonly emotions = data.emotions as EmotionRecord[];
  readonly colors = data.colors as ColorRecord[];
  readonly stamps = data.stamps as string[];
  emotion(id: string | null): EmotionRecord | undefined { return this.emotions.find((e) => e.id === id); }
  color(id: string | null): ColorRecord | undefined { return this.colors.find((c) => c.id === id); }
}
