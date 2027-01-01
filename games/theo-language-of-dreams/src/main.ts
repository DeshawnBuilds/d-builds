import Phaser from "phaser";
import "@fontsource/nunito/600.css";
import "@fontsource/nunito/600-italic.css";
import "@fontsource/nunito/700.css";
import "@fontsource/nunito/800.css";
import "@fontsource/berkshire-swash/400.css";
import "./style.css";
import { H, RS, W } from "./config";
import { S } from "./core/services";
import { BootScene } from "./scenes/BootScene";
import { HUDScene } from "./scenes/HUDScene";
import { TitleScene } from "./scenes/TitleScene";
import { AtticScene } from "./scenes/AtticScene";
import { BedroomScene } from "./scenes/BedroomScene";
import { DreamTransitionScene } from "./scenes/DreamTransitionScene";
import { LibraryScene } from "./scenes/LibraryScene";
import { DreamWorldScene } from "./scenes/DreamWorldScene";
import { PuzzleScene } from "./scenes/PuzzleScene";
import { JournalScene } from "./scenes/JournalScene";

S.save.load();
S.focus.init();
window.addEventListener("pagehide", () => S.save.flush());
window.addEventListener("pointerdown", () => S.audio.unlock(), { capture: true });
window.addEventListener("keydown", () => S.audio.unlock(), { capture: true });

async function start(): Promise<void> {
  // Make sure the house fonts are ready before any text is drawn to the canvas.
  try {
    await Promise.all(['600 20px Nunito', 'italic 600 20px Nunito', '700 20px Nunito', '800 20px Nunito', '400 20px "Berkshire Swash"'].map((f) => document.fonts.load(f)));
  } catch { /* fall back to system fonts */ }

  const game = new Phaser.Game({
    type: Phaser.AUTO, // WebGL, with automatic Canvas fallback
    parent: "game",
    backgroundColor: "#141c30",
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: W * RS, height: H * RS },
    render: { antialias: true, powerPreference: "default" },
    input: { activePointers: 2 },
    banner: false,
    scene: [BootScene, TitleScene, AtticScene, BedroomScene, DreamTransitionScene, LibraryScene, DreamWorldScene, PuzzleScene, JournalScene, HUDScene],
  });
  (window as any).__dream = { game, S };
}
void start();
