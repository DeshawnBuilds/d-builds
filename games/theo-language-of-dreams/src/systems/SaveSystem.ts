import type { SaveData, Settings } from "../types";

const KEY = "soultech.dreamengine.v01";

export const defaultSettings = (): Settings => ({
  music: 0.6, narration: 1, effects: 0.8, voiceOn: true,
  reducedMotion: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false,
  largeText: false, highContrast: false,
});

const fresh = (): SaveData => ({
  version: 1, activeAdventure: "night-runner", settings: defaultSettings(),
  adventures: {}, journal: [], freeSketch: { strokes: [], stamps: [] }, seen: {},
});

/**
 * Keeps everything on this device in localStorage. Nothing is ever sent anywhere.
 * If storage is blocked (private mode, sandbox) the game still runs from memory.
 */
export class SaveSystem {
  data: SaveData = fresh();
  storageAvailable = true;
  private timer: number | undefined;

  load(): void {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SaveData;
        if (parsed && parsed.version === 1) {
          this.data = { ...fresh(), ...parsed, settings: { ...defaultSettings(), ...parsed.settings } };
        }
      }
      localStorage.setItem(KEY + ".probe", "1");
      localStorage.removeItem(KEY + ".probe");
    } catch {
      this.storageAvailable = false;
    }
  }

  /** Writes soon (batched), so frequent small changes stay cheap. */
  save(): void {
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.flush(), 120);
  }

  flush(): void {
    window.clearTimeout(this.timer);
    if (!this.storageAvailable) return;
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { this.storageAvailable = false; }
  }

  /** Clears progress and journal but keeps the grown-up's audio and accessibility choices. */
  resetProgress(): void {
    const settings = this.data.settings;
    this.data = { ...fresh(), settings };
    this.flush();
  }
}
