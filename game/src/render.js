// The canvas painter: dusk skyline behind, a gridded workshop floor, and
// every part drawn as its material — wood grain and nails, riveted steel,
// shining glass, coiled springs — never as bare physics rectangles.
// Bodies cast soft ground shadows scaled by their height so weight reads.
import { COLORS, LAYOUT, clamp, makeRng, roundRect } from './config.js';
import { MATERIALS } from './parts-catalog.js';

/** Whole-frame draw: background, shadows, bodies, links, particles. */
export function drawScene(ctx, view) {
  const { world, fx } = view;
  const all = [...(world.props || []), ...world.parts];
  drawBackground(ctx, world.tick);
  if (view.extras) view.extras(ctx, 'below');
  for (const body of all) drawShadow(ctx, body);
  for (const body of all) drawBody(ctx, body, world.tick);
  drawConstraints(ctx, world);
  fx.draw(ctx);
  if (view.extras) view.extras(ctx, 'above');
  if (view.ghost) drawGhost(ctx, view.ghost);
}

/** Dusk sky, skyline silhouettes with lit windows, and the workshop floor. */
export function drawBackground(ctx, tick) {
  const sky = ctx.createLinearGradient(0, LAYOUT.topbarH, 0, LAYOUT.groundY);
  sky.addColorStop(0, COLORS.skyTop);
  sky.addColorStop(0.62, COLORS.skyMid);
  sky.addColorStop(1, COLORS.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(LAYOUT.fieldX, LAYOUT.topbarH, LAYOUT.fieldW, LAYOUT.groundY - LAYOUT.topbarH);

  // Sun glow low on the horizon.
  const glow = ctx.createRadialGradient(1080, 690, 20, 1080, 690, 340);
  glow.addColorStop(0, 'rgba(255, 190, 90, 0.5)');
  glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(LAYOUT.fieldX, LAYOUT.topbarH, LAYOUT.fieldW, LAYOUT.groundY - LAYOUT.topbarH);

  // Skyline: two silhouette ridges with a construction crane — a builder's city.
  ctx.fillStyle = 'rgba(23, 34, 52, 0.55)';
  ridge(ctx, [210, 300, 262, 372, 330, 300, 420, 388, 350, 470, 300, 520, 402, 452, 560, 330, 640, 420, 585, 700, 372, 760, 452, 690, 800, 360, 872, 452, 812, 940, 402, 1010, 322, 1090, 430, 1030, 1180, 372, 1240, 452, 1280, 452], LAYOUT.groundY);
  ctx.fillStyle = 'rgba(13, 20, 32, 0.75)';
  ridge(ctx, [156, 520, 260, 452, 330, 540, 452, 480, 560, 556, 700, 470, 820, 548, 950, 486, 1080, 552, 1180, 492, 1280, 540], LAYOUT.groundY);
  // Crane over the right ridge.
  ctx.strokeStyle = 'rgba(13, 20, 32, 0.8)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(1150, 640); ctx.lineTo(1150, 452); ctx.lineTo(1030, 452); ctx.lineTo(1216, 452);
  ctx.moveTo(1150, 452); ctx.lineTo(1088, 500);
  ctx.moveTo(1070, 452); ctx.lineTo(1070, 492);
  ctx.stroke();
  ctx.fillStyle = 'rgba(13, 20, 32, 0.8)';
  ctx.fillRect(1056, 492, 28, 20);
  // Lit windows (deterministic twinkle).
  const rng = makeRng(42);
  ctx.fillStyle = 'rgba(255, 205, 110, 0.75)';
  for (let i = 0; i < 46; i += 1) {
    const x = 180 + rng() * 1060;
    const y = 470 + rng() * 240;
    if ((i + (tick >> 6)) % 7 === 0) continue;
    ctx.fillRect(x, y, 5, 7);
  }

  // Floor: slab with a hazard-striped front edge and a faint blueprint grid.
  ctx.fillStyle = COLORS.ground;
  ctx.fillRect(LAYOUT.fieldX, LAYOUT.groundY, LAYOUT.fieldW, 800 - LAYOUT.groundY);
  ctx.fillStyle = COLORS.groundEdge;
  ctx.fillRect(LAYOUT.fieldX, LAYOUT.groundY, LAYOUT.fieldW, 5);
  ctx.save();
  ctx.beginPath();
  ctx.rect(LAYOUT.fieldX, LAYOUT.topbarH, LAYOUT.fieldW, LAYOUT.groundY - LAYOUT.topbarH);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  for (let x = LAYOUT.fieldX + 28; x < 1280; x += 28) { ctx.beginPath(); ctx.moveTo(x, LAYOUT.topbarH); ctx.lineTo(x, LAYOUT.groundY); ctx.stroke(); }
  for (let y = LAYOUT.topbarH + 28; y < LAYOUT.groundY; y += 28) { ctx.beginPath(); ctx.moveTo(LAYOUT.fieldX, y); ctx.lineTo(1280, y); ctx.stroke(); }
  ctx.restore();
}

function ridge(ctx, pts, base) {
  ctx.beginPath();
  ctx.moveTo(pts[0], base);
  for (let i = 0; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.lineTo(pts[pts.length - 2], base);
  ctx.closePath();
  ctx.fill();
}

/** Soft ellipse shadow: darker and tighter the closer the body is to the floor. */
function drawShadow(ctx, body) {
  if (body.position.y > LAYOUT.groundY) return;
  const h = clamp(1 - (LAYOUT.groundY - body.position.y) / 620, 0.12, 1);
  const w = (body.bounds.max.x - body.bounds.min.x) * 0.55 * (0.5 + h * 0.6);
  ctx.fillStyle = `rgba(8, 12, 20, ${0.34 * h})`;
  ctx.beginPath();
  ctx.ellipse(body.position.x, LAYOUT.groundY + 7, w, 6 + h * 4, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Axle pins and any other constraints, drawn as steel links. */
function drawConstraints(ctx, world) {
  for (const c of world.constraints) {
    if (!c.bodyA || !c.bodyB) continue;
    const a = worldPoint(c.bodyA, c.pointA);
    const b = worldPoint(c.bodyB, c.pointB);
    ctx.strokeStyle = '#39424f';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.fillStyle = '#9fb2c8';
    for (const p of [a, b]) { ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, Math.PI * 2); ctx.fill(); }
  }
}

function worldPoint(body, local) {
  const cos = Math.cos(body.angle);
  const sin = Math.sin(body.angle);
  return {
    x: body.position.x + local.x * cos - local.y * sin,
    y: body.position.y + local.x * sin + local.y * cos,
  };
}

/** Draw one body in its material. Fast bodies trail motion streaks. */
export function drawBody(ctx, body, tick) {
  const id = body.plugin.part;
  const mat = MATERIALS[body.plugin.material] || MATERIALS.wood;
  const w = body.bounds.max.x - body.bounds.min.x;
  const h = body.bounds.max.y - body.bounds.min.y;

  if (body.speed > 8.5) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(body.position.x - body.velocity.x * i * 1.6, body.position.y - body.velocity.y * i * 1.6);
      ctx.lineTo(body.position.x - body.velocity.x * (i * 1.6 + 1.1), body.position.y - body.velocity.y * (i * 1.6 + 1.1));
      ctx.stroke();
    }
  }

  ctx.save();
  ctx.translate(body.position.x, body.position.y);
  ctx.rotate(body.angle);
  const paint = PAINTERS[id] || PAINTERS[body.plugin.material] || paintGeneric;
  paint(ctx, body, mat, w, h, tick);
  if (body.plugin.frozen) {
    ctx.fillStyle = 'rgba(140, 200, 255, 0.28)';
    pathBodyLocal(ctx, body);
    ctx.fill();
    ctx.strokeStyle = '#a8d8f0';
    ctx.lineWidth = 2;
    pathBodyLocal(ctx, body);
    ctx.stroke();
  }
  ctx.restore();
}

/** Path of the body's own vertices around its centre (for overlays). */
function pathBodyLocal(ctx, body) {
  const v = body.vertices;
  ctx.beginPath();
  ctx.moveTo(v[0].x - body.position.x, v[0].y - body.position.y);
  for (let i = 1; i < v.length; i += 1) ctx.lineTo(v[i].x - body.position.x, v[i].y - body.position.y);
  ctx.closePath();
}

function rectPath(ctx, w, h, r = 3) {
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, r);
}

function grain(ctx, w, h, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  for (let i = -1; i <= 1; i += 1) {
    const y = (h / 2) * i * 0.55 + Math.sin(w * 0.05 + i) * 1.2;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 5, y);
    ctx.bezierCurveTo(-w / 6, y + 2.4, w / 6, y - 2.4, w / 2 - 5, y);
    ctx.stroke();
  }
}

const PAINTERS = {
  plank(ctx, body, mat, w, h) {
    rectPath(ctx, w, h);
    ctx.fillStyle = mat.fill; ctx.fill();
    grain(ctx, w, h, 'rgba(120, 74, 32, 0.5)');
    ctx.strokeStyle = mat.dark; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = mat.dark;
    for (const dx of [-w / 2 + 8, w / 2 - 8]) { ctx.beginPath(); ctx.arc(dx, 0, 2.2, 0, Math.PI * 2); ctx.fill(); }
  },
  crate(ctx, body, mat, w, h) {
    rectPath(ctx, w, h, 2);
    ctx.fillStyle = mat.fill; ctx.fill();
    ctx.strokeStyle = mat.dark; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 3, -h / 2 + 3); ctx.lineTo(w / 2 - 3, h / 2 - 3);
    ctx.moveTo(w / 2 - 3, -h / 2 + 3); ctx.lineTo(-w / 2 + 3, h / 2 - 3);
    ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = 'rgba(120, 74, 32, 0.45)'; ctx.lineWidth = 1.4;
    ctx.strokeRect(-w / 2 + 7, -h / 2 + 7, w - 14, h - 14);
  },
  'car-chassis'(ctx, body, mat, w, h) {
    PAINTERS.plank(ctx, body, mat, w, h);
    // A little cab on the plank, so the kit reads as a car at a glance.
    ctx.fillStyle = mat.dark;
    ctx.fillRect(w * 0.06, -h / 2 - 14, 32, 14);
    ctx.fillStyle = '#7fc7e8';
    ctx.fillRect(w * 0.06 + 5, -h / 2 - 12, 13, 10);
    ctx.fillStyle = mat.dark;
    ctx.fillRect(w * 0.06 + 21, -h / 2 - 12, 3, 10);
  },
  beam(ctx, body, mat, w, h) {
    const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    grad.addColorStop(0, mat.light); grad.addColorStop(0.5, mat.fill); grad.addColorStop(1, mat.dark);
    rectPath(ctx, w, h, 2);
    ctx.fillStyle = grad; ctx.fill();
    ctx.strokeStyle = mat.dark; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = mat.dark;
    for (const dx of [-w / 2 + 9, -w / 4, 0, w / 4, w / 2 - 9]) { ctx.beginPath(); ctx.arc(dx, 0, 2.1, 0, Math.PI * 2); ctx.fill(); }
  },
  stone(ctx, body, mat, w, h) {
    rectPath(ctx, w, h, 5);
    ctx.fillStyle = mat.fill; ctx.fill();
    ctx.strokeStyle = mat.dark; ctx.lineWidth = 2; ctx.stroke();
    const rng = makeRng(body.id * 31 + 7);
    ctx.fillStyle = 'rgba(40, 42, 50, 0.35)';
    for (let i = 0; i < 7; i += 1) ctx.fillRect(-w / 2 + rng() * w, -h / 2 + rng() * h, 2.4, 2.4);
    ctx.fillStyle = 'rgba(255,255,255,0.13)';
    ctx.fillRect(-w / 2 + 3, -h / 2 + 3, w - 6, 4);
  },
  glass(ctx, body, mat, w, h) {
    rectPath(ctx, w, h, 2);
    ctx.fillStyle = 'rgba(178, 228, 240, 0.55)'; ctx.fill();
    ctx.strokeStyle = mat.dark; ctx.lineWidth = 2; ctx.stroke();
    ctx.save();
    rectPath(ctx, w, h, 2); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-w * 0.2, h / 2); ctx.lineTo(w * 0.12, -h / 2); ctx.stroke();
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(w * 0.08, h / 2); ctx.lineTo(w * 0.34, -h / 2); ctx.stroke();
    ctx.restore();
  },
  ice(ctx, body, mat, w, h) {
    rectPath(ctx, w, h, 4);
    ctx.fillStyle = 'rgba(168, 216, 240, 0.8)'; ctx.fill();
    ctx.strokeStyle = mat.dark; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-w * 0.28, h * 0.2); ctx.lineTo(-w * 0.05, -h * 0.24); ctx.lineTo(w * 0.12, h * 0.05);
    ctx.moveTo(w * 0.05, h * 0.28); ctx.lineTo(w * 0.3, -h * 0.12);
    ctx.stroke();
  },
  ball(ctx, body, mat, w, h) {
    const r = w / 2;
    const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.15, 0, 0, r);
    grad.addColorStop(0, mat.light); grad.addColorStop(0.65, mat.fill); grad.addColorStop(1, mat.dark);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = grad; ctx.fill();
    ctx.strokeStyle = mat.dark; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(30, 40, 55, 0.5)';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0.4, 2.4); ctx.stroke();
  },
  bouncer(ctx, body, mat, w, h) {
    const r = w / 2;
    const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    grad.addColorStop(0, mat.light); grad.addColorStop(0.6, mat.fill); grad.addColorStop(1, mat.dark);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = grad; ctx.fill();
    ctx.strokeStyle = mat.dark; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.8, -0.6, 0.9); ctx.stroke();
  },
  balloon(ctx, body, mat, w, h, tick) {
    const r = w / 2;
    const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.1, 0, 0, r * 1.15);
    grad.addColorStop(0, mat.light); grad.addColorStop(0.55, mat.fill); grad.addColorStop(1, mat.dark);
    ctx.beginPath(); ctx.ellipse(0, -2, r * 0.94, r * 1.06, 0, 0, Math.PI * 2);
    ctx.fillStyle = grad; ctx.fill();
    ctx.strokeStyle = mat.dark; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.ellipse(-r * 0.34, -r * 0.42, r * 0.2, r * 0.3, -0.5, 0, Math.PI * 2); ctx.fill();
    // Knot and a wavy string.
    ctx.fillStyle = mat.dark;
    ctx.beginPath(); ctx.moveTo(-4, r * 1.02); ctx.lineTo(4, r * 1.02); ctx.lineTo(0, r * 1.02 + 7); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(60, 40, 30, 0.7)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, r * 1.02 + 7);
    ctx.bezierCurveTo(6, r + 16, -6, r + 24, 1, r + 34 + Math.sin(tick * 0.1) * 2);
    ctx.stroke();
  },
  rocket(ctx, body, mat, w, h, tick) {
    const p = body.plugin;
    // Flame first, behind the body, flickering with the tick.
    if (p.ignited && p.fuel > 0) {
      const fl = 16 + Math.sin(tick * 2.7) * 5 + (p.fuel % 7);
      const fg = ctx.createLinearGradient(0, h / 2, 0, h / 2 + fl + 14);
      fg.addColorStop(0, '#fff3c4'); fg.addColorStop(0.4, '#ff9a3c'); fg.addColorStop(1, 'rgba(226, 84, 62, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(-w * 0.3, h / 2); ctx.lineTo(w * 0.3, h / 2); ctx.lineTo(0, h / 2 + fl + 14);
      ctx.closePath(); ctx.fill();
    }
    // Fins.
    ctx.fillStyle = '#c23b2e';
    ctx.beginPath();
    ctx.moveTo(-w / 2, h * 0.18); ctx.lineTo(-w / 2 - 8, h / 2); ctx.lineTo(-w / 2, h / 2); ctx.closePath();
    ctx.moveTo(w / 2, h * 0.18); ctx.lineTo(w / 2 + 8, h / 2); ctx.lineTo(w / 2, h / 2); ctx.closePath();
    ctx.fill();
    // Body + nose.
    const grad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    grad.addColorStop(0, mat.dark); grad.addColorStop(0.35, mat.light); grad.addColorStop(1, mat.dark);
    ctx.beginPath();
    ctx.moveTo(0, -h / 2);
    ctx.quadraticCurveTo(w / 2, -h * 0.28, w / 2, 0);
    ctx.lineTo(w / 2, h / 2); ctx.lineTo(-w / 2, h / 2); ctx.lineTo(-w / 2, 0);
    ctx.quadraticCurveTo(-w / 2, -h * 0.28, 0, -h / 2);
    ctx.fillStyle = grad; ctx.fill();
    ctx.strokeStyle = mat.dark; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#c23b2e';
    ctx.beginPath();
    ctx.moveTo(0, -h / 2);
    ctx.quadraticCurveTo(w * 0.3, -h * 0.3, w * 0.31, -h * 0.12);
    ctx.lineTo(-w * 0.31, -h * 0.12);
    ctx.quadraticCurveTo(-w * 0.3, -h * 0.3, 0, -h / 2);
    ctx.fill();
    // Porthole.
    ctx.beginPath(); ctx.arc(0, h * 0.08, w * 0.21, 0, Math.PI * 2);
    ctx.fillStyle = '#7fc7e8'; ctx.fill();
    ctx.strokeStyle = mat.dark; ctx.lineWidth = 2; ctx.stroke();
  },
  spring(ctx, body, mat, w, h) {
    const squash = body.plugin.squash ? 0.55 : 1;
    const hh = h * squash;
    ctx.fillStyle = mat.dark;
    ctx.fillRect(-w / 2, h / 2 - 5, w, 5);
    ctx.fillRect(-w / 2, -h / 2, w, 5);
    ctx.strokeStyle = mat.fill;
    ctx.lineWidth = 4;
    ctx.beginPath();
    const coils = 4;
    for (let i = 0; i <= coils * 2; i += 1) {
      const x = (i % 2 === 0 ? -w * 0.3 : w * 0.3);
      const y = -hh / 2 + 5 + ((hh - 10) * i) / (coils * 2);
      if (i === 0) ctx.moveTo(0, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = mat.light;
    ctx.fillRect(-w / 2, -h / 2 - 2, w, 4);
  },
  magnet(ctx, body, mat, w, h) {
    // A horseshoe: two legs and an arc, silver pole shoes at the tips.
    ctx.strokeStyle = mat.fill;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.arc(0, -2, w * 0.27, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = mat.fill;
    ctx.fillRect(-w * 0.27 - 6.5, -2, 13, h * 0.42);
    ctx.fillRect(w * 0.27 - 6.5, -2, 13, h * 0.42);
    ctx.fillStyle = '#d7dee8';
    ctx.fillRect(-w * 0.27 - 6.5, h * 0.42 - 12, 13, 9);
    ctx.fillRect(w * 0.27 - 6.5, h * 0.42 - 12, 13, 9);
    ctx.strokeStyle = mat.dark; ctx.lineWidth = 1.6;
    ctx.strokeRect(-w * 0.27 - 6.5, -2, 13, h * 0.42);
    ctx.strokeRect(w * 0.27 - 6.5, -2, 13, h * 0.42);
  },
  bomb(ctx, body, mat, w, h, tick) {
    const r = w / 2;
    const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    grad.addColorStop(0, mat.light); grad.addColorStop(0.55, mat.fill); grad.addColorStop(1, mat.dark);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = grad; ctx.fill();
    ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#596270';
    ctx.fillRect(-4, -r - 7, 8, 7);
    ctx.strokeStyle = '#8a6f3c'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, -r - 6); ctx.quadraticCurveTo(6, -r - 13, 11, -r - 10); ctx.stroke();
    if (body.plugin.fuse > 0) {
      const s = 3 + Math.sin(tick * 3.1) * 1.4;
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath(); ctx.arc(11, -r - 10, s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff7a3c';
      ctx.beginPath(); ctx.arc(11, -r - 10, s * 0.5, 0, Math.PI * 2); ctx.fill();
    }
  },
  wheel(ctx, body, mat, w, h) {
    paintWheel(ctx, mat, w / 2, false);
  },
  motorwheel(ctx, body, mat, w, h) {
    paintWheel(ctx, mat, w / 2, true);
  },
  egg(ctx, body, mat, w, h) {
    const grad = ctx.createRadialGradient(-w * 0.16, -h * 0.2, 4, 0, 0, h * 0.62);
    grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.7, '#f6ead2'); grad.addColorStop(1, '#dcc49c');
    ctx.beginPath(); ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fillStyle = grad; ctx.fill();
    ctx.strokeStyle = '#b39b6d'; ctx.lineWidth = 2; ctx.stroke();
    if (body.plugin.cracked) {
      ctx.strokeStyle = 'rgba(90, 70, 40, 0.8)'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-6, -h * 0.3); ctx.lineTo(0, -h * 0.05); ctx.lineTo(-5, h * 0.2); ctx.lineTo(3, h * 0.38);
      ctx.moveTo(0, -h * 0.05); ctx.lineTo(9, h * 0.1);
      ctx.stroke();
    }
  },
};

function paintWheel(ctx, mat, r, motor) {
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = mat.fill; ctx.fill();
  ctx.strokeStyle = mat.dark; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = mat.light; ctx.lineWidth = 4;
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4));
    ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
  ctx.fillStyle = motor ? '#ffb340' : '#9fb2c8'; ctx.fill();
  ctx.strokeStyle = mat.dark; ctx.lineWidth = 2; ctx.stroke();
  if (motor) {
    // A lightning bolt drawn as a polygon — no dependence on emoji fonts.
    const s = r * 0.42;
    ctx.fillStyle = '#7a4d00';
    ctx.beginPath();
    ctx.moveTo(s * 0.25, -s);
    ctx.lineTo(-s * 0.55, s * 0.18);
    ctx.lineTo(-s * 0.05, s * 0.18);
    ctx.lineTo(-s * 0.25, s);
    ctx.lineTo(s * 0.55, -s * 0.18);
    ctx.lineTo(s * 0.05, -s * 0.18);
    ctx.closePath(); ctx.fill();
  }
}

function paintGeneric(ctx, body, mat, w, h) {
  rectPath(ctx, w, h);
  ctx.fillStyle = mat.fill; ctx.fill();
  ctx.strokeStyle = mat.dark; ctx.lineWidth = 2; ctx.stroke();
}

/** Translucent placement preview that follows the mouse in Place mode. */
function drawGhost(ctx, ghost) {
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.translate(ghost.x, ghost.y);
  ctx.rotate(ghost.angle);
  const paint = PAINTERS[ghost.partId];
  const mat = MATERIALS[ghost.material] || MATERIALS.wood;
  if (paint) paint(ctx, { plugin: {}, id: -1, angle: 0 }, mat, ghost.w, ghost.h, 0);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.setLineDash([5, 4]);
  ctx.strokeRect(ghost.x - ghost.w / 2, ghost.y - ghost.h / 2, ghost.w, ghost.h);
  ctx.setLineDash([]);
}
