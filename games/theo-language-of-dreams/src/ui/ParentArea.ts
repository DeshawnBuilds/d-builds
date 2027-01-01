import { S } from "../core/services";

/**
 * Grown-ups area. Plain HTML over the game: sound, accessibility, progress,
 * reset (with confirmation), learning goals and a plain explanation of the
 * symbolic content. Opened through a press-and-hold gate.
 */
const root = () => document.getElementById("parent-area")!;

function close(): void {
  const el = root();
  el.hidden = true; el.innerHTML = "";
  (document.querySelector("#game canvas") as HTMLElement | null)?.focus?.();
}

export function openParentGate(): void {
  S.audio.stopNarration();
  const el = root();
  el.hidden = false;
  el.innerHTML = `<div class="pa gate" role="dialog" aria-modal="true" aria-labelledby="pa-gate-title">
    <h1 id="pa-gate-title">For grown-ups</h1>
    <p class="lead">Sound, accessibility, progress and information about the game.</p>
    <button class="hold primary" id="pa-hold"><span>Press and hold for two seconds</span></button>
    <p><button id="pa-cancel">Back to the game</button></p>
  </div>`;
  const hold = el.querySelector<HTMLButtonElement>("#pa-hold")!;
  let start = 0, raf = 0;
  const tick = () => {
    const p = Math.min(1, (performance.now() - start) / 2000);
    hold.style.setProperty("--p", String(p));
    if (p >= 1) { openParentArea(); return; }
    raf = requestAnimationFrame(tick);
  };
  const down = (e: Event) => { e.preventDefault(); if (start) return; start = performance.now(); raf = requestAnimationFrame(tick); };
  const up = () => { cancelAnimationFrame(raf); start = 0; hold.style.setProperty("--p", "0"); };
  hold.addEventListener("pointerdown", down); hold.addEventListener("pointerup", up); hold.addEventListener("pointerleave", up); hold.addEventListener("pointercancel", up);
  hold.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") down(e); });
  hold.addEventListener("keyup", up);
  hold.addEventListener("contextmenu", (e) => e.preventDefault());
  el.querySelector("#pa-cancel")!.addEventListener("click", close);
  hold.focus();
}

const pct = (v: number) => `${Math.round(v * 100)}`;

export function openParentArea(): void {
  const el = root(), st = S.save.data.settings, o = S.progress.overview();
  const animal = S.engine.animal, num = S.engine.number;
  el.hidden = false;
  el.innerHTML = `<div class="pa" role="dialog" aria-modal="true" aria-labelledby="pa-title">
    <div class="bar"><h1 id="pa-title">Grown-ups area</h1><button class="primary" id="pa-close">Back to the game</button></div>
    <p class="lead">Theo and the Language of Dreams · The Dream Engine V0.1 · Soul-Tech Studios</p>

    <h2>Sound</h2>
    ${(["music", "narration", "effects"] as const).map((k) => `<label class="row"><span>${k === "music" ? "Music" : k === "narration" ? "Narration voice" : "Sound effects"}</span>
      <input type="range" min="0" max="100" step="5" value="${pct(st[k])}" data-vol="${k}" aria-label="${k} volume"><output>${pct(st[k])}</output></label>`).join("")}
    <label class="check"><input type="checkbox" data-set="voiceOn" ${st.voiceOn ? "checked" : ""}> Read the words aloud (uses this device's built-in voice)</label>

    <h2>Accessibility</h2>
    <label class="check"><input type="checkbox" data-set="reducedMotion" ${st.reducedMotion ? "checked" : ""}> Reduced motion — no parallax or drifting, calmer particles, breathing guide fades instead of growing</label>
    <label class="check"><input type="checkbox" data-set="largeText" ${st.largeText ? "checked" : ""}> Larger words</label>
    <p class="note">Motion and text changes apply from the next scene. The whole game works with touch, mouse, or keyboard (Tab or arrow keys to move, Enter or Space to choose). Nothing is timed and every activity can be retried without limit.</p>

    <h2>Progress</h2>
    <p><b>${o.adventureTitle}</b> — ${o.stepLabel}</p>
    <div class="steps" role="img" aria-label="${o.cycleDone} of ${o.cycleTotal} story beats reached">${Array.from({ length: o.cycleTotal }, (_, i) => `<i class="${i < o.cycleDone ? "on" : ""}"></i>`).join("")}</div>
    <div class="stats">
      <div class="stat"><b>${o.cluesFound}/${o.cluesTotal}</b>number clues found</div>
      <div class="stat"><b>${o.puzzlesDone}/${o.puzzlesTotal}</b>puzzles finished</div>
      <div class="stat"><b>${o.completions}</b>times completed</div>
      <div class="stat"><b>${o.journalEntries}</b>journal entries</div>
    </div>
    <p class="note">${o.storageAvailable ? "Progress is saved only in this browser on this device." : "This browser is blocking storage, so progress will last only until the page is closed."}</p>
    <button class="danger" id="pa-reset">Reset progress…</button>
    <div id="pa-confirm"></div>

    <h2>What children practise</h2>
    <ul>
      <li><b>Emotional regulation:</b> slowing down, waiting, optional guided breathing, and watching how a calm approach changes what the ${animal.shortName ?? "animal"} does.</li>
      <li><b>Emotional vocabulary:</b> choosing a word for a feeling. Every choice is accepted; the game never tells a child what they feel.</li>
      <li><b>Number sense and patterns:</b> counting to ${num.name.toLowerCase()}, spotting groups of ${num.value}, repeating a ${num.value}-beat rhythm, and completing a repeating pattern.</li>
      <li><b>Observation and memory:</b> noticing what an animal does, then finding the same number again in the waking world.</li>
      <li><b>Animal knowledge:</b> ${animal.facts.slice(0, 2).join(" ")}</li>
      <li><b>Creative expression:</b> choosing a colour for the dream and making a picture in the journal.</li>
    </ul>

    <h2>About the symbolic content</h2>
    <p>This is a story world. The journal keeps three kinds of statement apart on purpose:</p>
    <ul>
      <li><b>What I noticed</b> — observable facts about the animal and the number.</li>
      <li><b>Stories people tell</b> — cultural and symbolic ideas, always worded as “some people say”.</li>
      <li><b>What it means to me</b> — the child's own feeling, colour and drawing.</li>
    </ul>
    <p>Number themes (for example “${num.name}: ${num.theme}”) are a creative mythology for this series. Dream meanings and number meanings are not science and are never presented as predictions, and no number is treated as unlucky. The animal facts are plain common knowledge and have not yet been reviewed by a specialist; no research citations are claimed.</p>

    <h2>Privacy and safety</h2>
    <ul>
      <li>No accounts, no advertising, no analytics, no links out of the game, no chat, no microphone or camera.</li>
      <li>Nothing your child does leaves this device. Saved progress and drawings live in this browser's storage and are removed by “Reset progress”.</li>
      <li>This is an early prototype and has not been formally reviewed against children's privacy or accessibility regulations.</li>
    </ul>
    <p style="text-align:right;margin-top:18px"><button class="primary" id="pa-close2">Back to the game</button></p>
  </div>`;

  el.querySelectorAll<HTMLInputElement>("[data-vol]").forEach((input) => input.addEventListener("input", () => {
    const k = input.dataset.vol as "music" | "narration" | "effects";
    st[k] = Number(input.value) / 100;
    (input.nextElementSibling as HTMLOutputElement).value = input.value;
    S.audio.unlock(); S.audio.applySettings(); S.save.save();
    if (k === "effects") S.audio.sfx("chime", { gain: 0.6 });
  }));
  el.querySelectorAll<HTMLInputElement>("[data-set]").forEach((input) => input.addEventListener("change", () => {
    (st as any)[input.dataset.set!] = input.checked;
    S.save.save();
  }));
  el.querySelector("#pa-close")!.addEventListener("click", close);
  el.querySelector("#pa-close2")!.addEventListener("click", close);
  el.querySelector("#pa-reset")!.addEventListener("click", () => {
    const box = el.querySelector("#pa-confirm")!;
    box.innerHTML = `<div class="confirm" role="alertdialog" aria-label="Confirm reset"><p><b>Erase the adventure progress, the journal and all drawings on this device?</b> This cannot be undone. Sound and accessibility choices are kept.</p>
      <div class="bar"><button id="pa-no">Keep everything</button><button class="danger" id="pa-yes">Yes, erase and start again</button></div></div>`;
    box.querySelector("#pa-no")!.addEventListener("click", () => { box.innerHTML = ""; });
    box.querySelector("#pa-yes")!.addEventListener("click", () => { S.progress.reset(); location.reload(); });
    (box.querySelector("#pa-no") as HTMLElement).focus();
  });
  el.onkeydown = (e) => { if (e.key === "Escape") close(); };
  (el.querySelector("#pa-close") as HTMLElement).focus();
}
