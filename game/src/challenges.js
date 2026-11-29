// The three star-rated challenges that give the sandbox its goals.
// Each one builds a fixed stage prop scene, watches the world every tick,
// and pays 1-3 stars for solving it with fewer parts. Props are static
// stage bodies (never counted as player parts); the win checks read only
// positions and the egg's hardest recorded landing.
import { LAYOUT } from './config.js';
import { spawnPart } from './part-factory.js';

const { Bodies, Composite, Body, Sleeping } = window.Matter;

export const CHALLENGES = [
  {
    id: 'topple', name: 'Topple the Tower', icon: '🏰',
    goal: 'Knock every crate off the pedestal. Fewer parts used = more stars.',
    needsLaunch: false,
    starParts: [2, 5],
  },
  {
    id: 'bridge', name: 'Bridge the Gap', icon: '🌉',
    goal: 'Bridge the gorge, then LAUNCH the ball into the goal basket.',
    needsLaunch: true,
    starParts: [4, 7],
  },
  {
    id: 'eggdrop', name: 'Egg Drop', icon: '🥚',
    goal: 'Build a landing pad, then LAUNCH: the egg must survive the fall.',
    needsLaunch: true,
    starParts: [3, 6],
  },
];

export const challengeById = (id) => CHALLENGES.find((c) => c.id === id);

/** Add a static stage prop and remember it on world.props for cleanup. */
function prop(world, body) {
  body.label = 'stage';
  body.plugin.part = 'prop';
  body.plugin.material = 'stone';
  Composite.add(world.engine.world, body);
  (world.props ||= []).push(body);
  return body;
}

/** Remove every prop a challenge setup added. */
export function clearProps(world) {
  for (const b of world.props || []) Composite.remove(world.engine.world, b);
  world.props = [];
}

const rect = (x, y, w, h) => Bodies.rectangle(x, y, w, h, { isStatic: true, friction: 0.7 });

/** Build the named challenge's stage. Returns its live state object. */
export function setupChallenge(world, id) {
  clearProps(world);
  const state = { id, phase: 'build', partsUsed: 0, wonTick: -1, data: {} };
  if (id === 'topple') setupTopple(world, state);
  if (id === 'bridge') setupBridge(world, state);
  if (id === 'eggdrop') setupEggDrop(world, state);
  if (!CHALLENGES.find((c) => c.id === id).needsLaunch) state.phase = 'live';
  return state;
}

function setupTopple(world, state) {
  prop(world, rect(838, 700, 120, 112)); // the pedestal
  const crates = [];
  const rows = [3, 3, 2, 1];
  rows.forEach((n, r) => {
    for (let i = 0; i < n; i += 1) {
      const x = 838 + (i - (n - 1) / 2) * 48;
      const y = 644 - 24 - r * 47;
      crates.push(spawnPart(world, 'crate', x, y));
    }
  });
  const roof = spawnPart(world, 'plank', 838, 644 - 4 * 47 - 12);
  state.data.crates = crates;
  state.data.roof = roof;
}

function setupBridge(world, state) {
  prop(world, rect(468, 658, 188, 196)); // left cliff, top at y=560
  prop(world, rect(992, 658, 188, 196)); // right cliff, top at y=560
  // Goal basket on the right cliff: two lips and a back board.
  prop(world, rect(1052, 528, 10, 64));
  prop(world, rect(964, 528, 10, 64));
  const ball = spawnPart(world, 'ball', 420, 532);
  ball.plugin.challengeBall = true;
  const stopper = prop(world, rect(452, 546, 10, 28));
  state.data.ball = ball;
  state.data.stopper = stopper;
}

function setupEggDrop(world, state) {
  prop(world, rect(952, 588, 46, 336)); // tall pillar, top at y=420
  const eggBody = Bodies.circle(952, 394, 20, { density: 0.001, friction: 0.5, restitution: 0.15, label: 'part' });
  eggBody.plugin.part = 'egg';
  eggBody.plugin.material = 'egg';
  eggBody.plugin.maxHit = 0;
  Composite.add(world.engine.world, eggBody);
  world.parts.push(eggBody);
  const gate = prop(world, rect(928, 402, 8, 36));
  state.data.egg = eggBody;
  state.data.gate = gate;
}

/** LAUNCH button: start the moving part of bridge / egg drop. */
export function launchChallenge(world, state) {
  if (state.phase !== 'build') return;
  state.phase = 'live';
  if (state.id === 'bridge') {
    Composite.remove(world.engine.world, state.data.stopper);
    world.props = world.props.filter((p) => p !== state.data.stopper);
    Sleeping.set(state.data.ball, false);
    Body.setVelocity(state.data.ball, { x: 4.2, y: 0 });
  }
  if (state.id === 'eggdrop') {
    Composite.remove(world.engine.world, state.data.gate);
    world.props = world.props.filter((p) => p !== state.data.gate);
    Sleeping.set(state.data.egg, false);
    Body.setVelocity(state.data.egg, { x: -1.6, y: 0 });
  }
}

/** Stars for a solve: 3 under the tight part budget, 2 under the loose one, else 1. */
export function starsFor(def, partsUsed) {
  if (partsUsed <= def.starParts[0]) return 3;
  if (partsUsed <= def.starParts[1]) return 2;
  return 1;
}

/** Per-tick win/lose watch. Returns 'won' | 'lost' | null. */
export function checkChallenge(world, state) {
  if (state.phase !== 'live') return null;
  if (state.id === 'topple') {
    const down = state.data.crates.every((c) => c.position.y > 690 || Math.abs(c.position.x - 838) > 150);
    return down ? 'won' : null;
  }
  if (state.id === 'bridge') {
    const b = state.data.ball;
    if (b.position.x > 969 && b.position.x < 1047 && b.position.y > 470 && b.position.y < 560 && b.speed < 1.4) return 'won';
    if (b.position.y > 700) return 'lost';
    return null;
  }
  if (state.id === 'eggdrop') {
    const egg = state.data.egg;
    if (egg.plugin.maxHit > 11.5) { egg.plugin.cracked = true; return 'lost'; }
    if (egg.plugin.maxHit > 8) egg.plugin.cracked = true;
    const settled = egg.speed < 0.4 && egg.position.y > 440;
    if (settled && world.tick - (state.data.liveSince ?? world.tick) > 100) return 'won';
    if (egg.speed >= 0.4) state.data.liveSince = world.tick;
    return null;
  }
  return null;
}

/** World-space extras: goal glow, flags and the egg's drop zone. */
export function drawChallengeExtras(state) {
  return (ctx, layer) => {
    if (!state) return;
    if (state.id === 'bridge' && layer === 'above') {
      // Goal flag over the basket, waving by tick-independent geometry.
      ctx.strokeStyle = '#39424f'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(1052, 496); ctx.lineTo(1052, 428); ctx.stroke();
      ctx.fillStyle = '#7dd069';
      ctx.beginPath();
      ctx.moveTo(1052, 428); ctx.lineTo(1096, 440); ctx.lineTo(1052, 452);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(125, 208, 105, 0.16)';
      ctx.fillRect(969, 470, 78, 90);
      ctx.strokeStyle = 'rgba(125, 208, 105, 0.8)'; ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]); ctx.strokeRect(969, 470, 78, 90); ctx.setLineDash([]);
      ctx.fillStyle = '#e8eef6';
      ctx.font = '700 15px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('GOAL', 1008, 458);
    }
    if (state.id === 'eggdrop' && layer === 'below') {
      ctx.strokeStyle = 'rgba(255, 90, 78, 0.75)'; ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.ellipse(952, LAYOUT.groundY - 2, 120, 16, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255, 90, 78, 0.9)';
      ctx.font = '700 14px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('DROP ZONE — PAD IT!', 952, LAYOUT.groundY - 24);
    }
    if (state.id === 'topple' && layer === 'below') {
      ctx.fillStyle = 'rgba(255, 179, 64, 0.1)';
      ctx.fillRect(760, 640, 156, 116);
      ctx.strokeStyle = 'rgba(255, 179, 64, 0.65)'; ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]); ctx.strokeRect(760, 640, 156, 116); ctx.setLineDash([]);
    }
  };
}
