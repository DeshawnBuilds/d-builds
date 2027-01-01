import Phaser from "phaser";

export interface Focusable {
  label: string;
  /** Bounds in scene coordinates (1280x720 space). */
  bounds(): Phaser.Geom.Rectangle;
  activate(): void;
  enabled(): boolean;
}

/**
 * Keyboard and assistive access. Every tappable thing registers here, so the
 * whole game can be played with Tab / arrow keys and Enter or Space, and a
 * screen reader hears each label through a live region. Groups stack: an open
 * dialogue or puzzle takes the keys until it closes.
 */
export class FocusSystem {
  private groups: { id: string; exclusive: boolean; items: Focusable[] }[] = [];
  private persistent: Focusable[] = [];
  private current: Focusable | null = null;
  private keyboardActive = false;
  private live: HTMLElement | null = null;
  onChange: (() => void) | null = null;
  /** Catch-all for Enter/Space when nothing is focused (used to advance dialogue). */
  onConfirm: (() => boolean) | null = null;

  init(): void {
    this.live = document.getElementById("live");
    window.addEventListener("keydown", (e) => this.key(e));
    window.addEventListener("pointerdown", () => { if (this.keyboardActive) { this.keyboardActive = false; this.current = null; this.onChange?.(); } });
  }

  /** Only the newest group is reachable. `exclusive` also hides the HUD buttons (used by dialogue). */
  push(id: string, exclusive = false): void { this.groups.push({ id, exclusive, items: [] }); this.current = null; this.onChange?.(); }
  pop(id: string): void {
    this.groups = this.groups.filter((g) => g.id !== id);
    this.current = null; this.onChange?.();
  }
  /** Items that stay reachable in every non-modal group (the HUD buttons). */
  addPersistent(item: Focusable): void { this.persistent.push(item); }
  add(item: Focusable): Focusable { this.groups[this.groups.length - 1]?.items.push(item); return item; }
  remove(item: Focusable): void {
    for (const g of this.groups) g.items = g.items.filter((i) => i !== item);
    this.persistent = this.persistent.filter((i) => i !== item);
    if (this.current === item) { this.current = null; this.onChange?.(); }
  }

  /** Enabled items of the top group, left-to-right then top-to-bottom. */
  list(): Focusable[] {
    const top = this.groups[this.groups.length - 1];
    if (!top) return this.persistent.filter((i) => i.enabled());
    const items = top.exclusive ? top.items : [...top.items, ...this.persistent];
    return items.filter((i) => i.enabled()).sort((a, b) => {
      const ra = a.bounds(), rb = b.bounds();
      return Math.round(ra.centerY / 140) - Math.round(rb.centerY / 140) || ra.centerX - rb.centerX;
    });
  }
  get focused(): Focusable | null { return this.keyboardActive && this.current?.enabled() ? this.current : null; }

  announce(text: string): void { if (this.live) this.live.textContent = text; }

  /** Used by automated tests and by keyboard users alike. */
  activate(label: string): boolean {
    const item = this.list().find((i) => i.label === label);
    if (!item) return false;
    item.activate();
    return true;
  }

  private key(e: KeyboardEvent): void {
    const target = e.target as HTMLElement | null;
    if (target && target.closest("#parent-area")) return;
    const items = this.list();
    const next = (dir: number) => {
      if (!items.length) return;
      const i = this.current ? items.indexOf(this.current) : -1;
      this.current = items[(i + dir + items.length) % items.length] ?? items[0];
      this.keyboardActive = true;
      this.announce(this.current.label);
      this.onChange?.();
    };
    if (e.key === "Tab") { e.preventDefault(); next(e.shiftKey ? -1 : 1); }
    else if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); next(1); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); next(-1); }
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (e.repeat) return;
      if (this.focused) this.focused.activate();
      else this.onConfirm?.();
    }
  }
}
