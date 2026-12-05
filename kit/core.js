// Shared browser runtime for kit games (served at /kit/core.js). Hand-written on a bare
// PIXI.Application (pixi.js 7.4.3, loaded as the global PIXI from /vendor/pixi.min.js).
// Nothing here decides an outcome: the server runs the engine, the page plays back its events.

export const ease = {
  linear: (t) => t,
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: (t) => { const c = 1.7, c3 = c + 1; return 1 + c3 * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
};

export const G = () => new PIXI.Graphics();

/** Pixi 7 core has no drawStar (it lives in graphics-extras). */
export function star(g, x, y, points, outer, inner) {
  const pts = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : outer, a = -Math.PI / 2 + (i * Math.PI) / points;
    pts.push(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  g.drawPolygon(pts);
}

/** Regular polygon helper (diamond = 4, hexagon = 6, ...). */
export function polygon(g, x, y, sides, r, rot = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < sides; i++) { const a = rot + (i * Math.PI * 2) / sides; pts.push(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  g.drawPolygon(pts);
}

export const mix = (a, b, t) => {
  const ar = a >> 16, ag = (a >> 8) & 255, ab = a & 255, br = b >> 16, bg = (b >> 8) & 255, bb = b & 255;
  return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t);
};
export const css = (n) => "#" + n.toString(16).padStart(6, "0");

export function canvasTex(w, h, draw) {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  draw(cv.getContext("2d"), w, h);
  return PIXI.Texture.from(cv);
}

export function txt(s, style) {
  const t = new PIXI.Text(s, new PIXI.TextStyle(style));
  t.anchor.set(0.5);
  return t;
}

export const money = (cents) => (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });

/** Waits for web fonts (e.g. Google Fonts) with a timeout so offline play still starts. */
export async function loadFonts(specs, timeoutMs = 2500) {
  try { await Promise.race([Promise.all(specs.map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, timeoutMs))]); } catch {}
}

/**
 * Creates the Pixi application letterboxed into #stage, plus a tween engine on its ticker.
 * Returns the kit object every other client module takes.
 */
export function createKit({ width = 1280, height = 720, background = 0x0b0d1a, mount = document.getElementById("stage") } = {}) {
  const app = new PIXI.Application({ width, height, backgroundColor: background, antialias: true, resolution: Math.min(window.devicePixelRatio || 1, 2), autoDensity: true });
  mount.prepend(app.view);
  const fit = () => {
    const s = Math.min(innerWidth / width, innerHeight / height);
    const w = Math.floor(width * s), h = Math.floor(height * s);
    Object.assign(app.view.style, { width: w + "px", height: h + "px" });
    Object.assign(mount.style, { width: w + "px", height: h + "px" });
  };
  addEventListener("resize", fit);
  fit();

  const resize=(w,h)=>{
    if(![w,h].every(n=>Number.isFinite(n)&&n>0))throw Error('Canvas dimensions must be positive');
    width=w;height=h;app.renderer.resize(w,h);fit();
  };
  const tweens = new Set();
  function tween(target, to, ms, fn = ease.out, onUpdate) {
    if(!target||typeof target!=='object'||!to||typeof to!=='object'||!Number.isFinite(ms)||ms<0||typeof fn!=='function'||(onUpdate!==undefined&&typeof onUpdate!=='function'))throw Error('Use tween(target, to, milliseconds, easing?, onUpdate(progress)?); animate(milliseconds, progress => ...) animates effects.');
    return new Promise((resolve) => {
      const from = {};
      for (const k in to) from[k] = target[k];
      tweens.add({ target, from, to, ms: Math.max(1, ms), fn, el: 0, resolve, onUpdate });
    });
  }
  // Progress is a scalar from 0 to 1; target tween callbacks observe mutated target fields.
  const animate=(ms,onUpdate,{easing=ease.linear}={})=>{
    if(typeof onUpdate!=='function')throw Error('Use animate(milliseconds, progress => ...)');
    const state={progress:0};
    return tween(state,{progress:1},ms,easing,()=>onUpdate(state.progress));
  };
  const wait = (ms) => tween({ v: 0 }, { v: 1 }, ms, ease.linear);
  app.ticker.add(() => {
    const dt = app.ticker.deltaMS;
    for (const t of [...tweens]) {
      t.el += dt;
      const p = Math.min(1, t.el / t.ms), e = t.fn(p);
      for (const k in t.to) t.target[k] = t.from[k] + (t.to[k] - t.from[k]) * e;
      if (t.onUpdate) t.onUpdate(p);
      if (p >= 1) { tweens.delete(t); t.resolve(); }
    }
  });
  const pulse = (obj, s = 1.18, ms = 160) => tween(obj.scale, { x: s, y: s }, ms).then(() => tween(obj.scale, { x: 1, y: 1 }, ms * 1.6, ease.back));

  /** Draw Graphics directly or add composed children; renders a fixed-size texture. */
  function bake(draw, w, h) {
    const c = G();
    draw(c);
    const t = app.renderer.generateTexture(c, { region: new PIXI.Rectangle(0, 0, w, h), resolution: 2 });
    c.destroy({ children: true });
    return t;
  }
  const imageOf = (texture) => app.renderer.extract.base64(new PIXI.Sprite(texture));

  return { app, W: width, H: height, fit, resize, tween, animate, wait, pulse, bake, imageOf };
}

/** Web Audio synth. Create once; call ensure() from a user gesture. Games add cues with Object.assign. */
export function createSound() {
  return {
    ctx: null, on: true,
    ensure() {
      if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch {} }
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    },
    tone(f, d, { type = "sine", v = 0.15, to = null, at = 0 } = {}) {
      if (!this.on || !this.ctx) return;
      const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(c.destination);
      o.start(t); o.stop(t + d + 0.05);
    },
    noise(d, { v = 0.2, f = 800, to = null, at = 0 } = {}) {
      if (!this.on || !this.ctx) return;
      const c = this.ctx, t = c.currentTime + at;
      const buf = c.createBuffer(1, Math.ceil(c.sampleRate * d), c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource(), filt = c.createBiquadFilter(), g = c.createGain();
      src.buffer = buf;
      filt.type = "lowpass";
      filt.frequency.setValueAtTime(f, t);
      if (to) filt.frequency.exponentialRampToValueAtTime(to, t + d);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      src.connect(filt).connect(g).connect(c.destination);
      src.start(t);
    },
    startMysteryBed() {
      if (!this.on) return;
      if (this._mysteryBedTimer) return;
      const progressions = [
        {
          root: 73.42,
          toRoot: 69.3,
          pad: 110,
          toPad: 116.54,
          arp: [440, 523.25, 659.25, 783.99, 659.25, 880],
          tempo: 1080
        },
        {
          root: 65.41,
          toRoot: 73.42,
          pad: 98.0,
          toPad: 103.83,
          arp: [392.0, 493.88, 587.33, 783.99, 659.25, 987.77],
          tempo: 1140
        },
        {
          root: 82.41,
          toRoot: 77.78,
          pad: 123.47,
          toPad: 110.0,
          arp: [493.88, 587.33, 739.99, 880.0, 739.99, 1046.5],
          tempo: 1040
        },
        {
          root: 55.0,
          toRoot: 61.74,
          pad: 82.41,
          toPad: 92.5,
          arp: [329.63, 440.0, 523.25, 659.25, 587.33, 880.0],
          tempo: 1180
        }
      ];
      let stepIdx = 0;

      const pulse = () => {
        if (!this.on || !this._mysteryBedActive) {
          this.stopMysteryBed();
          return;
        }
        const modeName = String(document.querySelector?.("#stage")?.dataset?.mode || "").toLowerCase();
        const modeShift = modeName.includes("possession")
          ? 0.94387
          : modeName.includes("ufo") || modeName.includes("close")
          ? 1.05946
          : modeName.includes("blackout")
          ? 0.8909
          : 1.0;

        const bar = progressions[stepIdx % progressions.length];
        const flip = Math.floor(stepIdx / progressions.length) % 2 === 1;
        stepIdx += 1;

        const r = bar.root * modeShift;
        const toR = bar.toRoot * modeShift;
        const p = bar.pad * modeShift;
        const toP = bar.toPad * modeShift;
        const notes = flip ? [...bar.arp].reverse() : bar.arp;

        this.tone(r, 1.3, { type: "sawtooth", v: 0.21, to: toR });
        this.tone(p, 1.3, { type: "triangle", v: 0.27, to: toP });

        notes.forEach((f, idx) => {
          const pitch = f * modeShift * (idx === notes.length - 1 && stepIdx % 3 === 0 ? 1.5 : 1.0);
          const wave = idx % 2 === 0 ? "sine" : "triangle";
          this.tone(pitch, 0.22, { type: wave, v: 0.165, to: pitch * 1.01, at: idx * 0.17 });
        });

        this.noise(0.5, {
          v: 0.11,
          f: 850 + (stepIdx % 4) * 280,
          to: 1900 + (stepIdx % 3) * 550,
          at: 0.08
        });

        this._mysteryBedTimer = setTimeout(pulse, bar.tempo);
      };

      this._mysteryBedActive = true;
      pulse();
    },
    stopMysteryBed() {
      this._mysteryBedActive = false;
      if (this._mysteryBedTimer) {
        clearTimeout(this._mysteryBedTimer);
        this._mysteryBedTimer = null;
      }
    },
    pressSpin() {
      if (!this.on) return;
      this.tone(165, 0.075, { type: "triangle", v: 0.8505, to: 390 });
      this.tone(880, 0.045, { type: "square", v: 0.2835, to: 1320, at: 0.01 });
      this.noise(0.06, { v: 0.486, f: 2200, to: 900 });
    },
    bonusWin(heavy = false) {
      if (!this.on) return;
      const boost = heavy ? 1.15 : 1.0;
      // Impact grav + sub-drop
      this.tone(130.81, 0.48, { type: "sawtooth", v: Math.min(0.95, 0.72 * boost), to: 49 });
      this.tone(65.41, 0.55, { type: "triangle", v: Math.min(0.95, 0.78 * boost), to: 36.71 });
      // Acord tensionat / metalic distinct fata de win-ul normal
      [523.25, 622.25, 783.99, 1046.5, 1244.51].forEach((f, idx) => {
        const at = idx * 0.055;
        this.tone(f, 0.28, { type: "sawtooth", v: Math.min(0.95, 0.48 * boost), to: f * 1.02, at });
        this.tone(f * 1.5, 0.22, { type: "square", v: Math.min(0.95, 0.32 * boost), to: f * 1.52, at: at + 0.02 });
      });
      // Burst de impact in spectrul mediu-inalt
      this.noise(0.32, { v: Math.min(0.95, 0.55 * boost), f: 1400, to: 4600, at: 0.02 });
      if (heavy) {
        [1396.91, 1567.98, 2093.0].forEach((f, idx) => {
          this.tone(f, 0.34, { type: "triangle", v: 0.62, to: f * 1.03, at: 0.26 + idx * 0.07 });
        });
      }
    },
    bonusModeSfx(modeId = "") {
      if (!this.on) return;
      const id = String(modeId || "").toLowerCase();
      if (id.includes("possession")) {
        // Pulsație joasă tensionată + sweep metalic
        this.tone(82.41, 0.45, { type: "sawtooth", v: 0.252, to: 55 });
        this.tone(311.13, 0.32, { type: "square", v: 0.14, to: 155.56, at: 0.05 });
        this.noise(0.4, { v: 0.182, f: 700, to: 2600 });
        return;
      }
      if (id.includes("close") || id.includes("ufo") || id.includes("alien")) {
        // Glissando SF / mister cosmic
        this.tone(440, 0.55, { type: "sine", v: 0.196, to: 1174.66 });
        this.tone(659.25, 0.48, { type: "triangle", v: 0.154, to: 1567.98, at: 0.08 });
        this.noise(0.35, { v: 0.112, f: 2200, to: 5400, at: 0.06 });
        return;
      }
      if (id.includes("blackout")) {
        // Cădere bruscă de curent + buzz scurt
        this.tone(220, 0.35, { type: "sawtooth", v: 0.224, to: 48 });
        this.noise(0.32, { v: 0.196, f: 3200, to: 350 });
        return;
      }
      if (id.includes("drive") || id.includes("bora") || id.includes("smen")) {
        // Motor / rev rapid + punch
        this.tone(92.5, 0.38, { type: "sawtooth", v: 0.238, to: 246.94 });
        this.tone(185, 0.25, { type: "triangle", v: 0.196, to: 369.99, at: 0.08 });
        this.noise(0.26, { v: 0.154, f: 1100, to: 3400 });
        return;
      }
      // Fallback distinct pentru alte bonusuri
      [493.88, 659.25, 880, 1244.51].forEach((f, i) => {
        this.tone(f, 0.28, { type: "triangle", v: 0.182, to: f * 1.015, at: i * 0.07 });
      });
    },
    bonusTextSfx() {
      if (!this.on) return;
      this.tone(698.46, 0.11, { type: "triangle", v: 0.42, to: 932.33 });
      this.tone(1046.5, 0.14, { type: "sine", v: 0.34, to: 1396.91, at: 0.055 });
      this.noise(0.08, { v: 0.18, f: 2400, to: 4200, at: 0.02 });
    },
    bonusJingle() {
      if (!this.on) return;
      const notes = [587.33, 783.99, 987.77, 1174.66, 987.77, 1318.51];
      notes.forEach((f, i) => {
        const at = i * 0.085;
        this.tone(f, 0.24, { type: "triangle", v: 0.2646, to: f * 1.01, at });
        this.tone(f * 2, 0.14, { type: "sine", v: 0.1043, at: at + 0.015 });
      });
      this.noise(0.28, { v: 0.1323, f: 1800, to: 5200, at: 0.05 });
    },
    spin() { this.noise(0.4, { v: 0.102, f: 2600, to: 900 }); },
    stop() { this.tone(120, 0.14, { type: "triangle", v: 0.4455, to: 60 }); this.noise(0.05, { v: 0.1215, f: 1500 }); },
    coin() { this.tone(1568, 0.16, { type: "square", v: 0.102 }); this.tone(2093, 0.26, { type: "square", v: 0.0915, at: 0.07 }); },
    thump() { this.tone(80, 0.18, { v: 0.708, to: 45 }); },
    pop() { this.tone(660, 0.08, { type: "triangle", v: 0.243, to: 220 }); this.noise(0.08, { v: 0.102, f: 2400 }); },
    morph() { this.tone(440, 0.25, { type: "sine", v: 0.162, to: 880 }); },
    win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.28, { type: "triangle", v: 0.2025, at: i * 0.09 })); },
    fanfare() {
      this.tone(98, 0.35, { type: "triangle", v: 0.729, to: 196 });
      this.noise(0.45, { v: 0.405, f: 1200, to: 4800 });
      [392, 523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093].forEach((f, i) => {
        this.tone(f, 0.46, { type: "sawtooth", v: 0.264, at: i * 0.08 });
        this.tone(f * 0.5, 0.42, { type: "triangle", v: 0.4455, at: i * 0.08 });
      });
    },
    tick() { this.tone(2600, 0.035, { type: "square", v: 0.121 }); },
    whoosh() { this.noise(0.95, { v: 0.378, f: 3200, to: 180 }); },
  };
}

/** Talks to lib/server.mjs. `?debug` opens the player's debug panel; `?debug=<spec>` forces every
 * spin to that feature (server needs DEBUG_FEATURES=1). spin(bet, { debug }) forces one spin. */
import { createApi } from "./api.js";export { createApi };

// ---------------------------------------------------------------- engine event helpers

/** Splits one engine call's events into passes, each starting at a board-resolve. Events before
 * the first board-resolve (mode-enter carried from a buy, etc.) form a pass with `board: null`. */
export function splitPasses(events) {
  const passes = [];
  let cur = { board: null, resolve: null, events: [] };
  for (const e of events) {
    if (e.type === "board-resolve") {
      if (cur.resolve || cur.events.length) passes.push(cur);
      cur = { board: e.board.cells.map((col) => col.map((c) => c.symbol)), resolve: e, events: [] };
    } else cur.events.push(e);
  }
  if (cur.resolve || cur.events.length) passes.push(cur);
  return passes;
}

/**
 * Board as [col][row] = { sym, val, mult, locked } from a board-resolve. Board cells carry no
 * values: values and multipliers arrive as symbol-mutate events, so `prev` (the previous model)
 * supplies them for cells that kept their symbol, following gravity when holes were destroyed.
 */
export function boardFrom(resolve, prev = null, destroyed = []) {
  const next = resolve.board.cells.map((col) => col.map((c) => ({ sym: c.symbol, val: 0, mult: 0, locked: !!c.locked })));
  if (!prev) return next;
  if (resolve.iteration === 0) {
    // a fresh deal keeps values only on cells that stayed locked (held coins, sticky symbols)
    next.forEach((col, c) => col.forEach((cell, r) => { const old = prev[c]?.[r]; if (cell.locked && old?.sym === cell.sym) { cell.val = old.val; cell.mult = old.mult; } }));
    return next;
  }
  const gone = new Set(destroyed.map(([c, r]) => `${c},${r}`));
  next.forEach((col, c) => {
    const old = prev[c] ?? [];
    const survivors = old.filter((_, r) => !gone.has(`${c},${r}`));
    // gravity: survivors sit at the bottom (down) or top (up) in order; check against the engine's board
    const off = col.length - survivors.length;
    const down = gone.size > 0 && survivors.every((s, k) => col[off + k]?.sym === s.sym);
    const up = !down && gone.size > 0 && survivors.every((s, k) => col[k]?.sym === s.sym);
    col.forEach((cell, r) => {
      const src = down ? survivors[r - off] : up ? survivors[r] : old[r];
      if (src && src.sym === cell.sym) { cell.val = src.val; cell.mult = src.mult; }
    });
  });
  return next;
}

/**
 * Accumulator / spin-counter values with carry-forward. The engine emits no state-update for a
 * write that leaves the value unchanged, so a meter must keep its last known value.
 */
export function createMeters(seeds = {}) {
  const values = { ...seeds };
  return {
    values,
    apply(e) {
      if (e.type !== "state-update") return false;
      values[`${e.namespace}:${e.key}`] = Number(e.newValue);
      return true;
    },
    get: (namespace, key, fallback = 0) => values[`${namespace}:${key}`] ?? fallback,
  };
}

/** Sum of a round's spin-settle totals as a total-bet multiple (display only; the server's
 * totalWin in credits is the authority). */
export const settledMultiple = (events) => events.filter((e) => e.type === "spin-settle").reduce((s, e) => s + Number(e.totalWin), 0);
