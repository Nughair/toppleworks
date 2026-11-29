// All of the game's chrome: the top bar with mode tabs, the left part
// palette and tool rack, the challenge banner and the info chip. Drawing
// and hit-testing share one layout function so what you see is what clicks.
import { COLORS, LAYOUT, roundRect } from './config.js';
import { MATERIALS, PARTS } from './parts-catalog.js';
import { CHALLENGES } from './challenges.js';

const SHORT = {
  plank: 'Plank', crate: 'Crate', beam: 'Beam', stone: 'Stone', glass: 'Glass', ice: 'Ice',
  ball: 'Ball', bouncer: 'Bouncer', wheel: 'Wheel', motorwheel: 'Motor', balloon: 'Balloon',
  rocket: 'Rocket', spring: 'Spring', magnet: 'Magnet', bomb: 'Bomb', car: 'Car Kit',
};

export const TOOLS = [
  { id: 'place', name: 'Place' },
  { id: 'drag', name: 'Drag' },
  { id: 'rotate', name: 'Rotate' },
  { id: 'delete', name: 'Delete' },
  { id: 'freeze', name: 'Freeze' },
  { id: 'blast', name: 'Blast' },
];

/** Static rectangles for every clickable thing outside the challenge banner. */
export function uiLayout() {
  const parts = {};
  PARTS.forEach((p, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    parts[p.id] = { x: 8 + col * 74, y: 78 + row * 59, w: 68, h: 53 };
  });
  const tools = {};
  TOOLS.forEach((t, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    tools[t.id] = { x: 8 + col * 74, y: 584 + row * 45, w: 68, h: 39 };
  });
  const modes = { free: { x: 316, y: 7, w: 116, h: 34 } };
  CHALLENGES.forEach((c, i) => {
    modes[c.id] = { x: 440 + i * 126, y: 7, w: 118, h: 34 };
  });
  const buttons = {
    pause: { x: 830, y: 7, w: 66, h: 34 },
    slow: { x: 902, y: 7, w: 66, h: 34 },
    sound: { x: 974, y: 7, w: 74, h: 34 },
    save: { x: 1054, y: 7, w: 66, h: 34 },
    load: { x: 1126, y: 7, w: 66, h: 34 },
    clear: { x: 1198, y: 7, w: 74, h: 34 },
    power: { x: 8, y: 726, w: 140, h: 30 },
  };
  return { parts, tools, modes, buttons };
}

/** Banner rectangles for the active challenge (launch/reset/exit at the right). */
export function bannerLayout() {
  return {
    launch: { x: 946, y: 60, w: 108, h: 34 },
    reset: { x: 1062, y: 60, w: 96, h: 34 },
    exit: { x: 1166, y: 60, w: 96, h: 34 },
  };
}

const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

/** What did the player click? Returns an action or null (a click in the field). */
export function uiHit(x, y, ui) {
  const L = uiLayout();
  if (ui.mode !== 'free' && y >= 52 && y <= 102 && x >= LAYOUT.fieldX) {
    const B = bannerLayout();
    if (inRect(x, y, B.launch)) return { type: 'banner', id: 'launch' };
    if (inRect(x, y, B.reset)) return { type: 'banner', id: 'reset' };
    if (inRect(x, y, B.exit)) return { type: 'banner', id: 'exit' };
    return { type: 'none' };
  }
  if (y < LAYOUT.topbarH) {
    for (const [id, r] of Object.entries(L.modes)) if (inRect(x, y, r)) return { type: 'mode', id };
    for (const [id, r] of Object.entries(L.buttons)) if (id !== 'power' && inRect(x, y, r)) return { type: 'button', id };
    return { type: 'none' };
  }
  if (x < LAYOUT.toolbarW) {
    for (const [id, r] of Object.entries(L.parts)) if (inRect(x, y, r)) return { type: 'part', id };
    for (const [id, r] of Object.entries(L.tools)) if (inRect(x, y, r)) return { type: 'tool', id };
    if (inRect(x, y, L.buttons.power)) return { type: 'button', id: 'power' };
    return { type: 'none' };
  }
  return null;
}

function button(ctx, r, label, active, accent = COLORS.amber) {
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fillStyle = active ? accent : COLORS.panelSoft;
  ctx.fill();
  ctx.strokeStyle = active ? '#fff2cf' : COLORS.panelEdge;
  ctx.lineWidth = active ? 2 : 1.2;
  ctx.stroke();
  ctx.fillStyle = active ? '#23180a' : COLORS.text;
  ctx.font = '700 12.5px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 0.5);
}

/** A five-point star, filled or hollow. */
export function drawStar(ctx, cx, cy, r, filled) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  if (filled) { ctx.fillStyle = COLORS.amber; ctx.fill(); }
  ctx.strokeStyle = COLORS.amber; ctx.lineWidth = 1.4; ctx.stroke();
}

/** Miniature of a part for its palette button: a swatch in the part's material. */
function partSwatch(ctx, part, cx, cy) {
  const mat = MATERIALS[part.material];
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = mat.fill;
  ctx.strokeStyle = mat.dark; ctx.lineWidth = 1.6;
  if (part.kind === 'circle') {
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = mat.light;
    ctx.beginPath(); ctx.arc(-3.5, -3.5, 3.4, 0, Math.PI * 2); ctx.fill();
  } else if (part.id === 'car') {
    ctx.fillRect(-15, -4, 30, 8);
    ctx.strokeRect(-15, -4, 30, 8);
    ctx.fillStyle = '#333a45';
    for (const dx of [-9, 9]) { ctx.beginPath(); ctx.arc(dx, 7, 5.4, 0, Math.PI * 2); ctx.fill(); }
  } else if (part.id === 'rocket') {
    ctx.beginPath();
    ctx.moveTo(0, -13); ctx.lineTo(6, 4); ctx.lineTo(6, 12); ctx.lineTo(-6, 12); ctx.lineTo(-6, 4);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (part.id === 'balloon') {
    ctx.beginPath(); ctx.ellipse(0, -3, 10, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 9); ctx.quadraticCurveTo(4, 13, 0, 16); ctx.stroke();
  } else {
    const w = part.w > 70 ? 30 : 22;
    const h = Math.max(7, Math.min(16, part.h * 0.36));
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeRect(-w / 2, -h / 2, w, h);
  }
  ctx.restore();
}

/** Draw all chrome. `stars` maps challenge id → best stars earned. */
export function drawChrome(ctx, ui, world, challenge, stars) {
  const L = uiLayout();
  // Top bar.
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(0, 0, 1280, LAYOUT.topbarH);
  ctx.fillStyle = COLORS.panelEdge;
  ctx.fillRect(0, LAYOUT.topbarH - 2, 1280, 2);
  // Logo: a tiny tower-and-ball mark plus the wordmark.
  ctx.fillStyle = COLORS.amber;
  ctx.fillRect(14, 26, 10, 14); ctx.fillRect(26, 18, 10, 22); ctx.fillRect(15, 10, 20, 7);
  ctx.beginPath(); ctx.arc(46, 14, 6, 0, Math.PI * 2); ctx.fillStyle = '#e2543e'; ctx.fill();
  ctx.fillStyle = COLORS.text;
  ctx.font = '900 21px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('TOPPLEWORKS', 60, 19);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '700 10.5px system-ui, sans-serif';
  ctx.fillText('P H Y S I C S   S A N D B O X   L A B', 61, 37);

  const TAB = { topple: 'TOPPLE', bridge: 'BRIDGE', eggdrop: 'EGG DROP' };
  button(ctx, L.modes.free, 'FREE BUILD', ui.mode === 'free');
  CHALLENGES.forEach((c) => {
    const r = L.modes[c.id];
    button(ctx, r, TAB[c.id], ui.mode === c.id, COLORS.teal);
    const n = stars[c.id] || 0;
    for (let i = 0; i < 3; i += 1) drawStar(ctx, r.x + r.w - 30 + i * 12, r.y + r.h - 8, 4.6, i < n);
  });
  button(ctx, L.buttons.pause, ui.paused ? 'RESUME' : 'PAUSE', ui.paused);
  button(ctx, L.buttons.slow, 'SLOW-MO', ui.slowmo);
  button(ctx, L.buttons.sound, ui.soundOn ? 'SOUND ON' : 'MUTED', false);
  button(ctx, L.buttons.save, 'SAVE', false);
  button(ctx, L.buttons.load, 'LOAD', false);
  button(ctx, L.buttons.clear, 'CLEAR', false, COLORS.red);

  // Toolbar.
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(0, LAYOUT.topbarH, LAYOUT.toolbarW, 800 - LAYOUT.topbarH);
  ctx.fillStyle = COLORS.panelEdge;
  ctx.fillRect(LAYOUT.toolbarW - 2, LAYOUT.topbarH, 2, 800 - LAYOUT.topbarH);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '800 12px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('PARTS — pick one', 10, 64);
  for (const p of PARTS) {
    const r = L.parts[p.id];
    const active = ui.selectedPart === p.id && ui.tool === 'place';
    roundRect(ctx, r.x, r.y, r.w, r.h, 7);
    ctx.fillStyle = active ? '#3a2c10' : COLORS.panelSoft;
    ctx.fill();
    ctx.strokeStyle = active ? COLORS.amber : COLORS.panelEdge;
    ctx.lineWidth = active ? 2.2 : 1.1;
    ctx.stroke();
    partSwatch(ctx, p, r.x + r.w / 2, r.y + 17);
    ctx.fillStyle = active ? '#ffd76a' : COLORS.text;
    ctx.font = '700 11px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(SHORT[p.id], r.x + r.w / 2, r.y + 38);
    ctx.fillStyle = COLORS.textDim;
    ctx.font = '600 9px system-ui, sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(p.key, r.x + r.w - 5, r.y + 12);
  }
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '800 12px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('TOOLS', 10, 572);
  for (const t of TOOLS) {
    const r = L.tools[t.id];
    button(ctx, r, t.name, ui.tool === t.id, COLORS.teal);
  }
  button(ctx, L.buttons.power, world.powerOn ? 'MOTORS: ON' : 'MOTORS: OFF', world.powerOn, COLORS.teal);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '600 10.5px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`Parts in world: ${world.parts.length}`, 10, 776);
  ctx.fillText('Keys 1-0 Q-Y pick a part · wheel rotates', 10, 790);

  if (challenge) drawBanner(ctx, ui, challenge, stars);
  drawInfoChip(ctx, ui);
}

function drawBanner(ctx, ui, challenge, stars) {
  const def = CHALLENGES.find((c) => c.id === challenge.id);
  const B = bannerLayout();
  roundRect(ctx, LAYOUT.fieldX + 8, 54, 1280 - LAYOUT.fieldX - 16, 46, 10);
  ctx.fillStyle = 'rgba(20, 30, 44, 0.92)';
  ctx.fill();
  ctx.strokeStyle = COLORS.teal; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = COLORS.text;
  ctx.font = '900 16px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(def.name.toUpperCase(), LAYOUT.fieldX + 22, 70);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText(def.goal, LAYOUT.fieldX + 22, 89);
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 12.5px system-ui, sans-serif'; ctx.textAlign = 'right';
  const phaseText = challenge.phase === 'won' ? `SOLVED! ${'★'.repeat(challenge.stars)}`
    : challenge.phase === 'lost' ? 'FAILED — reset and try again'
      : challenge.phase === 'build' ? 'Build mode — place your parts'
        : 'Live — good luck!';
  ctx.fillText(phaseText, 936, 70);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText(`Parts used: ${challenge.partsUsed} · 3★ ≤ ${def.starParts[0]} · 2★ ≤ ${def.starParts[1]}`, 936, 89);
  if (def.needsLaunch && challenge.phase === 'build') button(ctx, B.launch, '▶ LAUNCH', true, COLORS.green);
  else button(ctx, B.launch, 'LAUNCH', false);
  button(ctx, B.reset, 'RESET', false);
  button(ctx, B.exit, 'EXIT', false);
}

/** Bottom-left chip over the field: the selected part's pitch, or a flash message. */
function drawInfoChip(ctx, ui) {
  const text = ui.message || ui.infoText;
  if (!text) return;
  ctx.font = '700 13px system-ui, sans-serif';
  const w = Math.min(560, ctx.measureText(text).width + 28);
  roundRect(ctx, LAYOUT.fieldX + 10, 800 - 40, w, 30, 8);
  ctx.fillStyle = 'rgba(20, 30, 44, 0.88)';
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = COLORS.text;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(text, LAYOUT.fieldX + 24, 800 - 24);
}
