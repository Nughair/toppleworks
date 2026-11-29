// Toppleworks stage geometry, palette and small shared helpers.
// Everything visual is sized off these numbers so the toolbar, the physics
// bounds and the screenshot scenes all agree on one stage: 1280x800.

export const VIEW = { width: 1280, height: 800 };

/** Screen regions: top bar across the top, part toolbar down the left, play field in the rest. */
export const LAYOUT = {
  topbarH: 48,
  toolbarW: 156,
  groundY: 756,
  fieldX: 156,
  fieldW: 1280 - 156,
};

/** Fixed physics step (seconds are faked by the caller; the engine always eats this dt). */
export const STEP_MS = 1000 / 60;

/** Workshop palette: slate steel for the furniture, warm amber for accents, dusk sky behind. */
export const COLORS = {
  ink: '#0d1420',
  panel: '#1c2836',
  panelEdge: '#31445c',
  panelSoft: '#24344a',
  text: '#e8eef6',
  textDim: '#9db2c8',
  amber: '#ffb340',
  amberDeep: '#e08a00',
  teal: '#2fd4c4',
  red: '#ff5a4e',
  green: '#7dd069',
  skyTop: '#2b4a73',
  skyMid: '#51779f',
  skyLow: '#c8a06a',
  ground: '#3a3f4a',
  groundEdge: '#565e6e',
};

/** Deterministic RNG (mulberry32) so screenshot scenes and demo builds never vary. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const lerp = (a, b, t) => a + (b - a) * t;

/** Round-rect path used by every panel, button and card the UI draws. */
export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
