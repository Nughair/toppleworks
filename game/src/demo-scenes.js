// Deterministic screenshot scenes, staged through ?shot=<name>.
// Each scene builds with the game's own spawn functions, then steps the
// fixed clock synchronously to the exact photogenic tick — tower mid-
// collapse, car mid-flight, ball mid-bridge, bomb mid-blast — and only
// then raises the 'shot-ready' title the capture script waits for.
import { spawnPart, kick } from './part-factory.js';
import { setupChallenge, launchChallenge } from './challenges.js';
import { detonate } from './part-behaviors.js';

const { Constraint, Composite } = window.Matter;

function steps(game, n) {
  for (let i = 0; i < n; i += 1) game.stepOnce();
}

function stringBetween(world, a, b, ax, ay, bx, by, length) {
  const c = Constraint.create({
    bodyA: a, pointA: { x: ax, y: ay },
    bodyB: b, pointB: { x: bx, y: by },
    length, stiffness: 0.85, damping: 0.06,
  });
  Composite.add(world.engine.world, c);
  world.constraints.push(c);
  return c;
}

/** Cover: the whole sandbox in one frame — bridge, balloons, collapse, flight, launch. */
function stageCover(game) {
  const world = game.world;
  // A little bridge on the left, ball already crossing it.
  spawnPart(world, 'stone', 262, 736);
  spawnPart(world, 'stone', 262, 696);
  spawnPart(world, 'stone', 398, 736);
  spawnPart(world, 'stone', 398, 696);
  spawnPart(world, 'plank', 330, 668);
  const crosser = spawnPart(world, 'bouncer', 268, 640);
  kick(crosser, 1.6, 0);
  // A five-storey crate tower in the middle, built to be knocked down.
  const rows = [5, 4, 3, 2, 1];
  rows.forEach((n, r) => {
    for (let i = 0; i < n; i += 1) {
      spawnPart(world, 'crate', 700 + (i - (n - 1) / 2) * 47, 733 - r * 47);
    }
  });
  spawnPart(world, 'plank', 700, 733 - 5 * 47 + 12);
  // A magnet on the ground with a steel ball rolling in.
  spawnPart(world, 'magnet', 905, 740);
  const roller = spawnPart(world, 'ball', 838, 736);
  kick(roller, 1.8, 0);
  // A bomb tucked at the tower's base — the collapse is guaranteed.
  const bomb = spawnPart(world, 'bomb', 618, 736);
  steps(game, 38);
  // The wrecking ball drops off-centre so the tower shears, not balances;
  // a rocket takes the pad at the far right at the same moment.
  const wreck = spawnPart(world, 'ball', 648, 130);
  kick(wreck, 1.1, 0);
  spawnPart(world, 'rocket', 1238, 724);
  steps(game, 26);
  // Balloons hoist a glass pane above the bridge — late, so it is still
  // mid-frame, mid-lift when the shutter falls.
  const pane = spawnPart(world, 'glass', 330, 400);
  const b1 = spawnPart(world, 'balloon', 282, 336);
  const b2 = spawnPart(world, 'balloon', 330, 320);
  const b3 = spawnPart(world, 'balloon', 378, 336);
  stringBetween(world, b1, pane, 0, 20, -34, 0, 30);
  stringBetween(world, b2, pane, 0, 20, 0, 0, 34);
  stringBetween(world, b3, pane, 0, 20, 34, 0, 30);
  steps(game, 20);
  // The bomb goes off at the tower's base: crates everywhere, guaranteed.
  detonate(world, bomb, game.fxSink);
  steps(game, 6);
  // Last beat: a car mid-leap toward its landing stack.
  spawnPart(world, 'crate', 1150, 733);
  spawnPart(world, 'crate', 1150, 687);
  const car = spawnPart(world, 'car', 1008, 592);
  kick(car, 4.2, -3.4);
  steps(game, 9);
  game.ui.infoText = 'Free Build — 16 parts, real physics, zero rules';
}

/** Build: a bridge half-built, ghost plank in hand, materials waiting. */
function stageBuild(game) {
  const world = game.world;
  spawnPart(world, 'stone', 545, 736);
  spawnPart(world, 'stone', 545, 696);
  spawnPart(world, 'stone', 545, 656);
  spawnPart(world, 'stone', 814, 736);
  spawnPart(world, 'stone', 814, 696);
  spawnPart(world, 'stone', 814, 656);
  spawnPart(world, 'plank', 545, 626);
  spawnPart(world, 'plank', 661, 626);
  // Materials staged on the ground, ready to place.
  spawnPart(world, 'crate', 300, 733);
  spawnPart(world, 'crate', 300, 687);
  spawnPart(world, 'crate', 347, 733);
  spawnPart(world, 'beam', 1000, 748);
  spawnPart(world, 'wheel', 1090, 735);
  spawnPart(world, 'spring', 1160, 741);
  steps(game, 42);
  game.ui.selectedPart = 'plank';
  game.ui.tool = 'place';
  game.tools.ghostAngle = 0.1;
  game.mouse = { x: 777, y: 620 };
  game.ui.infoText = 'Building a bridge — span the gorge, plank by plank';
}

/** Challenge: Bridge the Gap mid-play, ball rolling across the player's span. */
function stageChallenge(game) {
  const world = game.world;
  game.challenge = setupChallenge(world, 'bridge');
  game.ui.mode = 'bridge';
  // Two crate towers in the gorge carry a three-plank deck — the honest
  // way across: a butt-jointed deck alone cantilevers off the cliff edge.
  // A plank cap on each tower brings its top flush with the cliff tops.
  for (const tx of [648, 798]) {
    for (let i = 0; i < 4; i += 1) spawnPart(world, 'crate', tx, 733 - i * 47);
    spawnPart(world, 'plank', tx, 562);
  }
  spawnPart(world, 'plank', 600, 550);
  spawnPart(world, 'plank', 723, 550);
  spawnPart(world, 'plank', 846, 550);
  game.challenge.partsUsed = 13;
  steps(game, 24);
  launchChallenge(world, game.challenge);
  // The staged shot catches the run mid-crossing: the ball is placed at
  // the deck's start with its launch speed (a deck's end face is a full
  // plank-thickness step up from the cliff, so the crossing is framed
  // from the deck itself).
  const ball = game.challenge.data.ball;
  window.Matter.Sleeping.set(ball, false);
  window.Matter.Body.setPosition(ball, { x: 580, y: 512 });
  window.Matter.Body.setVelocity(ball, { x: 3.6, y: 0 });
  steps(game, 52);
  game.ui.infoText = '';
}

/** Blast: a wooden fort the moment the bomb inside it goes off. */
function stageBlast(game) {
  const world = game.world;
  // The fort: two crate walls, a plank roof, a glass heart.
  spawnPart(world, 'crate', 782, 733);
  spawnPart(world, 'crate', 782, 687);
  spawnPart(world, 'crate', 938, 733);
  spawnPart(world, 'crate', 938, 687);
  spawnPart(world, 'plank', 860, 652);
  spawnPart(world, 'glass', 906, 714, 1.25);
  const bomb = spawnPart(world, 'bomb', 848, 736);
  // Bystanders for depth: a balloon escaping, a bouncer mid-bounce.
  spawnPart(world, 'balloon', 1120, 300);
  const bouncer = spawnPart(world, 'bouncer', 420, 500);
  kick(bouncer, 1.2, 0);
  spawnPart(world, 'crate', 420, 733);
  spawnPart(world, 'crate', 420, 687);
  steps(game, 26);
  detonate(world, bomb, game.fxSink);
  steps(game, 7);
  game.ui.selectedPart = 'bomb';
  game.ui.infoText = 'The Blast tool and bombs: every build can be un-built';
}

/** Stage the named scene and mark the page ready for capture. */
export function stageShot(game, name) {
  const scenes = { cover: stageCover, build: stageBuild, challenge: stageChallenge, blast: stageBlast };
  const scene = scenes[name] || stageCover;
  scene(game);
  game.render();
  document.title = 'shot-ready';
}
