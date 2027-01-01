import Phaser from "phaser";
import { S } from "../core/services";
import { BaseScene } from "./BaseScene";
import { H, PALETTE, W } from "../config";
import { InteractiveObject } from "../components/InteractiveObject";
import { text } from "../components/ui";
import type { Drawing, JournalEntry } from "../types";

const INK = "#3a2a35", HEAD = "#8a5a22";
const LX = 380, RX = 900, TOP = 112, WRAP = 400;
type Spread = { label: string; build: (left: Phaser.GameObjects.Container, right: Phaser.GameObjects.Container) => void };
const INKS = ["#3a2a35", "#E3B95C", "#4A6FA5", "#8C78C9", "#E9947A", "#73806B"];

/**
 * The Dream Journal. Every discovery is kept in three separate layers:
 *   What I noticed      — observable facts
 *   Stories people tell — cultural and symbolic ideas, as possibilities
 *   What it means to me — the child's own feeling, colour and picture
 * Pages turn with a paper sound; drawings and stamps are saved on the device.
 */
export class JournalScene extends BaseScene {
  private spreads: Spread[] = []; private index = 0; private turning = false;
  private left!: Phaser.GameObjects.Container; private right!: Phaser.GameObjects.Container;
  private page!: Phaser.GameObjects.Image;
  private prevIO!: InteractiveObject; private nextIO!: InteractiveObject;
  private prevBtn!: Phaser.GameObjects.Container; private nextBtn!: Phaser.GameObjects.Container;
  private returnTo = "Attic";
  private pageItems: InteractiveObject[] = [];
  private listeners: (() => void)[] = [];

  constructor() { super("Journal"); }

  create(data: { returnTo?: string; mode?: string; fresh?: boolean } = {}): void {
    this.begin("attic");
    this.returnTo = data.returnTo ?? "Attic"; this.turning = false; this.pageItems = []; this.listeners = [];
    this.add.rectangle(W / 2, H / 2, W + 200, H + 200, PALETTE.deepNight, 0.74).setDepth(61).setInteractive();
    S.assets.image(this, "journal.book", W / 2, 372).setDepth(62);
    this.left = this.add.container(0, 0).setDepth(63);
    this.right = this.add.container(0, 0).setDepth(63);
    this.page = S.assets.image(this, "journal.page", W / 2, 372).setDepth(64).setVisible(false);

    const arrow = (x: number, icon: string) => {
      const c = this.add.container(x, 372).setDepth(66);
      c.add([this.add.circle(0, 0, 40, PALETTE.midnight, 0.9).setStrokeStyle(3, PALETTE.libraryGold, 0.9), S.assets.image(this, icon, 0, 0, 0.85)]);
      return c;
    };
    this.prevBtn = arrow(70, "ui.icon.back"); this.nextBtn = arrow(W - 70, "ui.icon.next");
    this.prevIO = new InteractiveObject(this, this.prevBtn, { label: "Turn back a page", size: { w: 96, h: 96 }, sound: null, glowScale: 0.6, onTap: () => void this.turn(-1) });
    this.nextIO = new InteractiveObject(this, this.nextBtn, { label: "Turn the page", size: { w: 96, h: 96 }, sound: null, glowScale: 0.6, onTap: () => void this.turn(1) });

    this.buildSpreads();
    const entries = S.save.data.journal;
    const lastEntryStart = entries.length ? 1 + (entries.length - 1) * 3 : 0;
    this.index = data.fresh ? lastEntryStart : data.mode === "sketch" ? (entries.length ? lastEntryStart + 2 : this.spreads.length - 1) : 0;
    this.show();
    if (data.fresh) { S.audio.sfx("page"); this.time.delayedCall(500, () => S.audio.sfx("success")); }

    this.hud.setFeather(() => { if (!S.dialogue.busy) void this.say("hint.journal"); });
    this.hud.setBack(() => this.go(this.returnTo, { fromJournal: true }), "Close the journal");
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { for (const off of this.listeners) off(); S.save.flush(); });
  }

  // ---------------------------------------------------------------- pages
  private show(): void {
    for (const io of this.pageItems) io.destroy();
    this.pageItems = [];
    for (const off of this.listeners) off();
    this.listeners = [];
    this.left.removeAll(true); this.right.removeAll(true);
    this.spreads[this.index].build(this.left, this.right);
    this.prevBtn.setVisible(this.index > 0); this.nextBtn.setVisible(this.index < this.spreads.length - 1);
    this.prevIO.setEnabled(this.index > 0); this.nextIO.setEnabled(this.index < this.spreads.length - 1);
    S.focus.announce(this.spreads[this.index].label);
  }

  private async turn(dir: number, to?: number): Promise<void> {
    const target = to ?? this.index + dir;
    if (this.turning || target < 0 || target >= this.spreads.length || target === this.index) return;
    this.turning = true;
    S.audio.sfx("page");
    if (S.save.data.settings.reducedMotion) {
      await this.tw({ targets: [this.left, this.right], alpha: 0, duration: 200 });
      this.index = target; this.show();
      await this.tw({ targets: [this.left, this.right], alpha: 1, duration: 200 });
    } else {
      const forward = target > this.index, base = this.page.getData("base") as number;
      this.page.setVisible(true).setAlpha(1).setOrigin(forward ? 0 : 1, 0.5).setPosition(W / 2 + (forward ? 18 : -18), 372).setScale(base, base);
      void this.tw({ targets: forward ? this.right : this.left, alpha: 0, duration: 160 });
      await this.tw({ targets: this.page, scaleX: 0.02 * base, duration: 260, ease: "Sine.easeIn" });
      this.index = target; this.show();
      this.left.setAlpha(forward ? 0 : 1); this.right.setAlpha(forward ? 1 : 0);
      this.page.setOrigin(forward ? 1 : 0, 0.5).setX(W / 2 + (forward ? -18 : 18));
      await this.tw({ targets: this.page, scaleX: base, duration: 260, ease: "Sine.easeOut" });
      await Promise.all([this.tw({ targets: this.page, alpha: 0, duration: 180 }), this.tw({ targets: [this.left, this.right], alpha: 1, duration: 220 })]);
      this.page.setVisible(false);
    }
    this.turning = false;
  }

  private item(target: any, opts: ConstructorParameters<typeof InteractiveObject>[2]): InteractiveObject {
    const io = new InteractiveObject(this, target, opts);
    this.pageItems.push(io);
    return io;
  }

  /** A heading with a "listen" button and its lines beneath. Returns the y after the block. */
  private section(c: Phaser.GameObjects.Container, cx: number, y: number, heading: string, lines: string[]): number {
    const h = text(this, cx - WRAP / 2, y, heading, 31, { display: true, color: HEAD, origin: [0, 0] });
    c.add(h);
    const ear = this.add.container(cx + WRAP / 2 - 24, y + 20);
    ear.add([this.add.circle(0, 0, 24, PALETTE.midnight, 0.92), S.assets.image(this, "ui.icon.ear", 0, 0, 0.5)]);
    c.add(ear);
    this.item(ear, { label: `Listen: ${heading}`, size: { w: 92, h: 60 }, min: 60, glowScale: 0.5, onTap: () => void S.audio.narrate({ speaker: "narrator", text: `${heading}. ${lines.join(" ")}` }) });
    let cy = y + 52;
    for (const line of lines) {
      const dot = this.add.circle(cx - WRAP / 2 + 8, cy + 15, 4.5, PALETTE.atticAmber, 1);
      const t = text(this, cx - WRAP / 2 + 26, cy, line, 20, { color: INK, origin: [0, 0], align: "left", wrap: WRAP - 30, weight: "600", lineSpacing: 3 });
      c.add([dot, t]);
      cy += t.height + 8;
    }
    return cy + 8;
  }

  private picture(c: Phaser.GameObjects.Container, key: string, cx: number, y: number, maxW: number, maxH: number): number {
    const img = S.assets.image(this, key, cx, y, 1).setOrigin(0.5, 0);
    const fit = Math.min(maxW / S.assets.width(key), maxH / S.assets.height(key));
    img.setScale(img.scaleX * fit);
    c.add(img);
    return y + S.assets.height(key) * fit;
  }

  private buildSpreads(): void {
    const D = S.dialogue, entries = S.save.data.journal;
    this.spreads = [];

    // Opening spread
    this.spreads.push({ label: "Theo's Dream Journal", build: (l, r) => {
      l.add(text(this, LX, 230, "Theo's", 50, { display: true, color: HEAD }));
      l.add(text(this, LX, 300, "Dream Journal", 56, { display: true, color: HEAD }));
      l.add(S.assets.image(this, "obj.feather", LX, 500, 0.95).setAngle(18));
      l.add(text(this, LX, 590, "Remember Your Future", 21, { color: INK, weight: "700" }));
      if (!entries.length) {
        r.add(S.assets.image(this, "obj.globe.sleeping", RX, 300, 0.9).setAlpha(0.8));
        r.add(text(this, RX, 450, D.label("journal.empty"), 26, { color: INK, wrap: 340, weight: "700" }));
        return;
      }
      r.add(text(this, RX, 150, "My dreams", 38, { display: true, color: HEAD }));
      entries.forEach((e, i) => {
        const adv = S.engine.adventures.find((a) => a.id === e.adventureId);
        const g = this.add.container(RX - 110 + (i % 2) * 220, 300 + Math.floor(i / 2) * 230);
        if (adv) g.add(S.assets.image(this, adv.globe.inner, 0, 0, 0.8));
        g.add(S.assets.image(this, "obj.globe.gold", 0, 0, 0.8));
        g.add(text(this, 0, 100, adv?.title ?? e.adventureId, 22, { color: INK, weight: "800" }));
        r.add(g);
        this.item(g, { label: `Open ${adv?.title ?? "dream"}`, size: { w: 170, h: 170 }, sound: null, glowScale: 0.6, onTap: () => void this.turn(1, 1 + i * 3) });
      });
    } });

    for (const e of entries) this.addEntrySpreads(e);

    // A page for anything
    this.spreads.push({ label: "A page for anything you imagine", build: (l, r) => {
      l.add(text(this, LX, 190, "My own page", 42, { display: true, color: HEAD }));
      l.add(S.assets.image(this, "obj.sketchbook", LX, 350, 1.5));
      l.add(text(this, LX, 500, D.label("journal.freeSketch"), 24, { color: INK, wrap: 340, weight: "700" }));
      this.drawingPage(r, S.save.data.freeSketch, D.label("journal.drawing"));
    } });
  }

  private addEntrySpreads(e: JournalEntry): void {
    const D = S.dialogue, animal = S.animals.get(e.animalId), num = S.numbers.get(e.numberId);
    const adv = S.engine.adventures.find((a) => a.id === e.adventureId);

    // The animal: facts on the left, stories on the right — never mixed.
    this.spreads.push({ label: `${animal.displayName}: what I noticed, and stories people tell`, build: (l, r) => {
      let y = TOP;
      if (animal.assets) y = this.picture(l, animal.assets.journalIllustration, LX, y, 330, 180) + 2;
      l.add(text(this, LX, y + 16, animal.displayName, 36, { display: true, color: INK }));
      this.section(l, LX, y + 48, D.label("journal.noticed"), animal.facts.slice(0, 3));
      this.section(r, RX, TOP + 6, D.label("journal.stories"), S.animals.stories(e.animalId));
    } });

    // The number
    this.spreads.push({ label: `${num.name}: what I noticed, and stories people tell`, build: (l, r) => {
      let y = TOP;
      if (adv) y = this.picture(l, adv.journal.numberIllustration, LX, y, 320, 170) + 2;
      l.add(text(this, LX, y + 16, `${num.name} · ${num.value}`, 36, { display: true, color: INK }));
      this.section(l, LX, y + 48, D.label("journal.noticed"), num.mathFacts.slice(0, 3));
      const stories = [...num.culturalInterpretations.slice(0, 2), `In this game's story, ${num.name.toLowerCase()} stands for ${num.theme.toLowerCase()}.`, ...num.culturalInterpretations.slice(2, 3)];
      this.section(r, RX, TOP + 6, D.label("journal.stories"), stories);
    } });

    // What it means to me
    this.spreads.push({ label: "What it means to me, and my dream picture", build: (l, r) => {
      const emo = S.emotions.emotion(e.emotionId), col = S.emotions.color(e.colorId);
      l.add(text(this, LX, TOP + 26, D.label("journal.me"), 34, { display: true, color: HEAD }));
      if (emo) {
        l.add(S.assets.image(this, emo.asset, LX - 100, 290, 0.95));
        l.add(text(this, LX - 100, 390, emo.label, 24, { color: INK, weight: "800" }));
      }
      if (col) {
        const swatch = this.add.circle(LX + 100, 290, 62, parseInt(col.hex.slice(1), 16), 1).setStrokeStyle(4, 0x8a5a22, 0.55);
        l.add([swatch, text(this, LX + 100, 390, col.label, 24, { color: INK, weight: "800" })]);
      }
      l.add(text(this, LX, 470, `I felt ${emo ? emo.label.toLowerCase() : "something"} when I met the ${animal.shortName ?? animal.displayName.toLowerCase()}.`, 23, { color: INK, wrap: 380, weight: "700" }));
      l.add(text(this, LX, 560, e.visits > 1 ? `I have visited this dream ${e.visits} times.` : "My first visit to this dream.", 19, { color: HEAD, weight: "700" }));
      this.drawingPage(r, e.drawing, D.label("journal.drawing"));
    } });
  }

  // ---------------------------------------------------------------- drawing
  /** A simple drawing and symbol-placement page. Works with a finger, a mouse or the keyboard. */
  private drawingPage(c: Phaser.GameObjects.Container, drawing: Drawing, title: string): void {
    const x0 = RX - 210, y0 = 158, cw = 420, ch = 300;
    c.add(text(this, RX, TOP + 16, title, 30, { display: true, color: HEAD }));
    const frame = this.add.graphics();
    frame.fillStyle(0xffffff, 0.45).fillRoundedRect(x0, y0, cw, ch, 14);
    frame.lineStyle(2.5, 0x8a5a22, 0.45).strokeRoundedRect(x0, y0, cw, ch, 14);
    const ink = this.add.graphics();
    const stampLayer = this.add.container(0, 0);
    c.add([frame, ink, stampLayer]);

    let tool: { kind: "pen"; color: string } | { kind: "stamp"; key: string } = { kind: "pen", color: INKS[0] };
    const history: ("stroke" | "stamp")[] = [];
    const redraw = () => {
      ink.clear();
      for (const s of drawing.strokes) {
        const col = parseInt(s.c.slice(1), 16);
        ink.lineStyle(s.w, col, 1).fillStyle(col, 1);
        ink.beginPath(); ink.moveTo(x0 + s.p[0], y0 + s.p[1]);
        for (let i = 2; i < s.p.length; i += 2) ink.lineTo(x0 + s.p[i], y0 + s.p[i + 1]);
        ink.strokePath();
        for (let i = 0; i < s.p.length; i += 2) ink.fillCircle(x0 + s.p[i], y0 + s.p[i + 1], s.w / 2);
      }
      stampLayer.removeAll(true);
      for (const st of drawing.stamps) {
        const img = S.assets.image(this, st.k, x0 + st.x, y0 + st.y, 1);
        img.setScale(img.scaleX * (54 / S.assets.width(st.k)));
        stampLayer.add(img);
      }
    };
    const placeStamp = (key: string, x: number, y: number) => {
      if (drawing.stamps.length >= 40) drawing.stamps.shift();
      drawing.stamps.push({ k: key, x: Math.round(Phaser.Math.Clamp(x, 26, cw - 26)), y: Math.round(Phaser.Math.Clamp(y, 26, ch - 26)) });
      history.push("stamp"); S.audio.sfx("place"); redraw(); S.save.save();
    };

    // Pointer drawing
    const zone = this.add.zone(x0 + cw / 2, y0 + ch / 2, cw, ch).setInteractive({ useHandCursor: true });
    c.add(zone);
    let stroke: { c: string; w: number; p: number[] } | null = null;
    const local = (p: Phaser.Input.Pointer) => [Phaser.Math.Clamp(p.worldX - x0, 4, cw - 4), Phaser.Math.Clamp(p.worldY - y0, 4, ch - 4)];
    zone.on("pointerdown", (p: Phaser.Input.Pointer) => {
      S.audio.unlock();
      const [x, y] = local(p);
      if (tool.kind === "stamp") { placeStamp(tool.key, x, y); return; }
      if (drawing.strokes.length >= 300) drawing.strokes.shift();
      stroke = { c: tool.color, w: 7, p: [Math.round(x), Math.round(y)] };
      drawing.strokes.push(stroke); history.push("stroke"); redraw();
    });
    const move = (p: Phaser.Input.Pointer) => {
      if (!stroke || !p.isDown) return;
      const [x, y] = local(p), n = stroke.p.length;
      if (Math.hypot(x - stroke.p[n - 2], y - stroke.p[n - 1]) < 3 || n > 1600) return;
      stroke.p.push(Math.round(x), Math.round(y)); redraw();
    };
    const up = () => { if (stroke) { stroke = null; S.save.save(); } };
    this.input.on("pointermove", move); this.input.on("pointerup", up);
    this.listeners.push(() => { this.input.off("pointermove", move); this.input.off("pointerup", up); });

    // Keyboard / switch access: Enter places the chosen symbol on the next free spot.
    const canvasFocus = { label: "Picture page: place the chosen symbol", enabled: () => !this.turning, activate: () => {
      const i = drawing.stamps.length % 12;
      placeStamp(tool.kind === "stamp" ? tool.key : S.emotions.stamps[0], 60 + (i % 4) * 100, 60 + Math.floor(i / 4) * 90);
    }, bounds: () => new Phaser.Geom.Rectangle(x0, y0, cw, ch) };
    S.focus.add(canvasFocus);
    this.listeners.push(() => S.focus.remove(canvasFocus));

    // Tools: colours, undo, stamps
    const mark = this.add.circle(0, 0, 27).setStrokeStyle(4, 0x3a2a35, 0.9).setFillStyle(0, 0);
    c.add(mark);
    const select = (x: number, y: number) => mark.setPosition(x, y);
    INKS.forEach((hexc, i) => {
      const x = x0 + 26 + i * 58, y = y0 + ch + 42;
      const dot = this.add.circle(x, y, 20, parseInt(hexc.slice(1), 16), 1).setStrokeStyle(2, 0x3a2a35, 0.35);
      c.add(dot);
      this.item(dot, { label: `Colour ${i + 1}`, size: { w: 56, h: 60 }, min: 56, sound: "tap", glowScale: 0.5, nudge: false, onTap: () => { tool = { kind: "pen", color: hexc }; select(x, y); } });
      if (i === 0) select(x, y);
    });
    const undo = this.add.container(x0 + cw - 30, y0 + ch + 42);
    undo.add([this.add.circle(0, 0, 24, PALETTE.midnight, 0.92), S.assets.image(this, "ui.icon.eraser", 0, 0, 0.5)]);
    c.add(undo);
    this.item(undo, { label: "Undo the last mark", size: { w: 62, h: 60 }, min: 60, sound: "paper", glowScale: 0.5, onTap: () => {
      const last = history.pop() ?? (drawing.stamps.length ? "stamp" : "stroke");
      if (last === "stamp") drawing.stamps.pop(); else drawing.strokes.pop();
      redraw(); S.save.save();
    } });
    S.emotions.stamps.forEach((key, i) => {
      const x = x0 + 34 + i * 70, y = y0 + ch + 106;
      const img = S.assets.image(this, key, x, y, 1);
      img.setScale(img.scaleX * (50 / S.assets.width(key)));
      c.add(img);
      this.item(img, { label: `Stamp: ${key.split(".").pop()}`, size: { w: 66, h: 62 }, min: 60, sound: "tap", glowScale: 0.5, nudge: false, onTap: () => { tool = { kind: "stamp", key }; select(x, y); } });
    });
    redraw();
  }
}
