// The per-tick personalities: balloons lift, rockets burn, magnets pull,
// motor wheels drive, pogo springs launch whatever lands on them, and bombs
// count their fuses down to the explosion the effects module draws.
// `fx` is the effects/sound sink: { explode(x,y,power), pop(x,y), launch(x,y) }.
import { removePart } from './physics-world.js';

const { Body, Query } = window.Matter;

const STEEL = new Set(['beam', 'ball']);

/** Run every part's behaviour for this tick. Returns nothing; mutates the world. */
export function tickBehaviors(world, fx) {
  const gravity = world.engine.gravity;
  for (const body of [...world.parts]) {
    const id = body.plugin.part;
    if (body.isStatic) continue;
    if (id === 'balloon') {
      // Buoyancy: a steady lift a little stronger than gravity, plus drag so it sways, not rockets.
      Body.applyForce(body, body.position, { x: 0, y: -body.mass * gravity.y * 0.0016 * 1.7 });
      Body.setVelocity(body, { x: body.velocity.x * 0.985, y: Math.max(body.velocity.y * 0.96, -3.4) });
    } else if (id === 'rocket') {
      tickRocket(world, body, fx);
    } else if (id === 'magnet') {
      tickMagnet(world, body);
    } else if (id === 'motorwheel') {
      tickMotorWheel(world, body);
    } else if (id === 'spring') {
      tickSpring(world, body, fx);
    } else if (id === 'bomb') {
      if (body.plugin.fuse > 0) {
        body.plugin.fuse -= 1;
        if (body.plugin.fuse === 0) { fx.explode(body.position.x, body.position.y, 1); removePart(world, body); }
      } else if (body.plugin.fuse === -1 && body.speed > 7.5) {
        body.plugin.fuse = 26; // a hard knock lights it
      }
    }
  }
}

function tickRocket(world, body, fx) {
  const p = body.plugin;
  if (p.bornTick < 0) p.bornTick = world.tick;
  if (!p.ignited && world.tick - p.bornTick > 24) { p.ignited = true; fx.pop(body.position.x, body.position.y); }
  if (p.ignited && p.fuel > 0) {
    p.fuel -= 1;
    const dir = { x: Math.sin(body.angle), y: -Math.cos(body.angle) };
    Body.applyForce(body, body.position, { x: dir.x * body.mass * 0.0028, y: dir.y * body.mass * 0.0028 });
    fx.flame(body.position.x - dir.x * 34, body.position.y - dir.y * 34, dir);
  }
}

function tickMagnet(world, body) {
  for (const other of world.parts) {
    if (other === body || other.isStatic || !STEEL.has(other.plugin.part)) continue;
    const dx = body.position.x - other.position.x;
    const dy = body.position.y - other.position.y;
    const d2 = dx * dx + dy * dy;
    if (d2 > 150 * 150 || d2 < 4) continue;
    const d = Math.sqrt(d2);
    const pull = (1 - d / 150) * other.mass * 0.0011;
    Body.applyForce(other, other.position, { x: (dx / d) * pull, y: (dy / d) * pull });
  }
}

function tickMotorWheel(world, body) {
  if (!world.powerOn) return;
  // Drive only while touching something, so cars don't spin their wheels in mid-air.
  const touching = Query.region([body], body.bounds).length > 1
    || world.parts.some((o) => o !== body && Math.abs(o.position.x - body.position.x) < 30 && Math.abs(o.position.y - body.position.y) < 46);
  if (!touching) return;
  const target = 0.32; // rad/step forward (the wheel's face direction is +x)
  const next = body.angularVelocity + (target - body.angularVelocity) * 0.25;
  Body.setAngularVelocity(body, next);
}

function tickSpring(world, body, fx) {
  const p = body.plugin;
  if (p.cooldown > 0) { p.cooldown -= 1; return; }
  for (const other of world.parts) {
    if (other === body || other.isStatic) continue;
    const above = other.position.y < body.position.y - 8 && other.velocity.y > 1.2;
    const aligned = Math.abs(other.position.x - body.position.x) < 44;
    const close = body.position.y - other.position.y < 52;
    if (above && aligned && close) {
      Body.setVelocity(other, { x: other.velocity.x * 0.6, y: -Math.max(9, Math.abs(other.velocity.y) * 1.15) });
      p.cooldown = 18;
      p.squash = 6;
      fx.launch(body.position.x, body.position.y - 18);
      break;
    }
  }
}

/** Detonate a bomb body now (the Blast tool's direct hit, or a chain reaction). */
export function detonate(world, body, fx) {
  fx.explode(body.position.x, body.position.y, 1);
  removePart(world, body);
}

/** Radial shove used by bombs and the Blast tool: closer hurts more. */
export function explosionImpulse(world, x, y, power) {
  const RADIUS = 185;
  for (const body of world.parts) {
    if (body.isStatic) continue;
    const dx = body.position.x - x;
    const dy = body.position.y - y;
    const d = Math.max(28, Math.hypot(dx, dy));
    if (d > RADIUS) continue;
    const f = (1 - d / RADIUS) * 16 * power;
    const vx = body.velocity.x + (dx / d) * f;
    const vy = body.velocity.y + (dy / d) * f - 2.2 * power;
    Body.setVelocity(body, { x: vx, y: vy });
    Body.setAngularVelocity(body, body.angularVelocity + (dx >= 0 ? 1 : -1) * f * 0.012);
    if (body.plugin.part === 'bomb' && body.plugin.fuse === -1) body.plugin.fuse = 8 + Math.floor(d / 22); // chain
  }
}
