// Builds matter-js bodies for every catalog part and stamps each one with
// the plugin record the rest of the game reads: which part it is, its
// material, and the live state its behaviour needs (fuse, fuel, lift...).
import { MATERIALS, partById } from './parts-catalog.js';
import { trackPart } from './physics-world.js';

const { Bodies, Body, Composite, Constraint } = window.Matter;

function stamp(body, def) {
  body.label = 'part';
  body.plugin.part = def.id;
  body.plugin.material = def.material;
  body.plugin.bornTick = -1;
  if (def.id === 'bomb') body.plugin.fuse = -1; // -1 unlit, else ticks left
  if (def.id === 'rocket') { body.plugin.fuel = 150; body.plugin.ignited = false; }
  if (def.id === 'spring') body.plugin.cooldown = 0;
  return body;
}

/** Spawn one part at (x, y). Kits return their lead body; all pieces are tracked. */
export function spawnPart(world, partId, x, y, angle = 0) {
  const def = partById(partId);
  const mat = MATERIALS[def.material];
  const opts = {
    density: mat.density, friction: mat.friction, restitution: mat.restitution,
    frictionStatic: mat.frictionStatic ?? 0.9, angle,
    sleepThreshold: 90,
  };
  if (def.kind === 'kit') return spawnCarKit(world, x, y);
  // matter-js circles brake hard under any contact friction, so the round
  // parts that are meant to roll get near-zero friction of their own; the
  // driven wheels keep their grip — their motors out-torque the braking.
  const ROLL = {
    ball: { friction: 0, frictionAir: 0.001 },
    bouncer: { friction: 0, frictionAir: 0.002 },
    bomb: { friction: 0.1, frictionAir: 0.003 },
  };
  const body = def.kind === 'circle'
    ? Bodies.circle(x, y, def.r, { ...opts, ...(ROLL[def.id] ?? { frictionAir: 0.003 }) })
    : Bodies.rectangle(x, y, def.w, def.h, { ...opts, chamfer: def.id === 'stone' ? { radius: 4 } : undefined });
  Composite.add(world.engine.world, body);
  return trackPart(world, stamp(body, def));
}

/** The Car Kit: a plank chassis on two motor wheels, held by stiff axle pins. */
function spawnCarKit(world, x, y) {
  const chassisDef = partById('plank');
  const wheelDef = partById('motorwheel');
  const chassis = Bodies.rectangle(x, y - 26, 118, 18, {
    density: MATERIALS.wood.density, friction: 0.5, restitution: 0.05,
  });
  stamp(chassis, chassisDef);
  chassis.plugin.part = 'car-chassis';
  const wheels = [-38, 38].map((dx) => {
    const w = Bodies.circle(x + dx, y + 2, 21, {
      density: MATERIALS.wheel.density, friction: 1.0, frictionStatic: 2.0, restitution: 0.1,
    });
    stamp(w, wheelDef);
    return w;
  });
  Composite.add(world.engine.world, [chassis, ...wheels]);
  trackPart(world, chassis);
  wheels.forEach((w) => trackPart(world, w));
  for (const w of wheels) {
    const axle = Constraint.create({
      bodyA: chassis, pointA: { x: w.position.x - x, y: 24 },
      bodyB: w, pointB: { x: 0, y: 0 },
      stiffness: 0.9, damping: 0.12, length: 0,
    });
    Composite.add(world.engine.world, axle);
    world.constraints.push(axle);
  }
  return chassis;
}

/** A plain heavy crate used by challenge setups (same physics as the palette crate). */
export function spawnCrate(world, x, y, angle = 0) {
  return spawnPart(world, 'crate', x, y, angle);
}

/** Set a body's velocity directly (demo scenes use this to start the action). */
export function kick(body, vx, vy) {
  Body.setVelocity(body, { x: vx, y: vy });
}
