// Toppleworks entry point: owns the world, the UI state and the fixed-step
// loop, routes input, translates collisions into sound and shattering
// glass, runs the challenge referee, and stages screenshot scenes when
// the page is opened with ?shot=<name>.
import { LAYOUT, STEP_MS } from './config.js';
import { createWorld, stepWorld, clearParts, removePart, escapedParts } from './physics-world.js';
import { tickBehaviors, explosionImpulse } from './part-behaviors.js';
import { Effects } from './effects-particles.js';
import { SoundSynth } from './sound-synth.js';
import { drawScene } from './render.js';
import { drawChrome } from './ui-toolbar.js';
import { PointerTools } from './build-tools.js';
import { saveBlueprint, loadBlueprint } from './save-blueprints.js';
import { partById, PARTS } from './parts-catalog.js';
import {
  challengeById, setupChallenge, clearProps, launchChallenge, checkChallenge, starsFor, drawChallengeExtras,
} from './challenges.js';
import { stageShot } from './demo-scenes.js';

const { Events } = window.Matter;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

class Game {
  constructor() {
    this.world = createWorld();
    this.world.powerOn = true;
    this.fx = new Effects(7);
    this.sound = new SoundSynth();
    this.ui = {
      tool: 'place', selectedPart: 'crate', mode: 'free',
      paused: false, slowmo: false, soundOn: true,
      message: '', messageUntil: 0,
      infoText: 'Pick a part, click the world — build something that stands. Or falls.',
    };
    this.challenge = null;
    this.stars = this.readStars();
    this.mouse = null;
    this.frame = 0;
    this.tools = new PointerTools(this);
    // The fx sink the behaviours talk to: impulses + visuals + sound together.
    this.fxSink = {
      explode: (x, y, power) => {
        explosionImpulse(this.world, x, y, power);
        this.fx.explosion(x, y);
        this.sound.explosion();
      },
      pop: (x, y) => { this.fx.pop(x, y); this.sound.pop(); },
      launch: (x, y) => { this.fx.launch(x, y); this.sound.springBoing(); },
      flame: (x, y, dir) => { this.fx.flame(x, y, dir); },
    };
    this.wireCollisions();
    this.wireInput();
  }

  readStars() {
    try { return JSON.parse(localStorage.getItem('toppleworks.stars.v1') || '{}'); } catch { return {}; }
  }

  writeStars() {
    try { localStorage.setItem('toppleworks.stars.v1', JSON.stringify(this.stars)); } catch { /* best effort */ }
  }

  /** Impact feedback: thuds by energy, glass shatters, the egg remembers its hardest hit. */
  wireCollisions() {
    Events.on(this.world.engine, 'collisionStart', (ev) => {
      for (const pair of ev.pairs) {
        const a = pair.bodyA;
        const b = pair.bodyB;
        const rel = Math.hypot(a.velocity.x - b.velocity.x, a.velocity.y - b.velocity.y);
        if (rel < 2.4) continue;
        const mx = (a.position.x + b.position.x) / 2;
        const my = (a.position.y + b.position.y) / 2;
        this.sound.thud(rel / 15);
        if (rel > 5) this.fx.dust(mx, my, 3);
        for (const body of [a, b]) {
          if (body.plugin.part === 'egg') body.plugin.maxHit = Math.max(body.plugin.maxHit || 0, rel);
          if (body.plugin.part === 'glass' && rel > 7.6 && !body.plugin.frozen) {
            this.fx.burst(mx, my, 12, { colors: ['#bfe6ef', '#eefcff', '#7fb6c6'], speed: 3.6, ttl: 30, size: 3, gravity: 0.25, shape: 'chip' });
            this.sound.glassBreak();
            removePart(this.world, body);
          }
        }
      }
    });
  }

  wireInput() {
    const toGame = (e) => {
      const r = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) / r.width) * 1280,
        y: ((e.clientY - r.top) / r.height) * 800,
      };
    };
    canvas.addEventListener('pointerdown', (e) => {
      this.sound.ensure();
      const p = toGame(e);
      this.mouse = p;
      this.tools.down(p.x, p.y);
    });
    canvas.addEventListener('pointermove', (e) => {
      const p = toGame(e);
      this.mouse = p;
      this.tools.move(p.x, p.y);
    });
    window.addEventListener('pointerup', () => this.tools.up());
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); this.tools.wheel(e.deltaY); }, { passive: false });
    window.addEventListener('keydown', (e) => this.key(e));
  }

  key(e) {
    if (e.key === ' ') { e.preventDefault(); this.ui.paused = !this.ui.paused; return; }
    const k = e.key.toUpperCase();
    const part = PARTS.find((p) => p.key === k);
    if (part) {
      this.ui.selectedPart = part.id;
      this.ui.tool = 'place';
      this.flash(`${part.name} — ${part.blurb}`);
    }
  }

  flash(text) {
    this.ui.message = text;
    this.ui.messageUntil = performance.now() + 2600;
    statusEl.textContent = text;
  }

  /** A player-placed part: counts against the challenge budget. */
  notePlayerSpawn() {
    if (this.challenge && (this.challenge.phase === 'build' || this.challenge.phase === 'live')) {
      this.challenge.partsUsed += 1;
    }
    const def = partById(this.ui.selectedPart);
    if (def) this.ui.infoText = `${def.name} — ${def.blurb}`;
  }

  /** Every chrome click lands here: modes, buttons, palette, tools, banner. */
  handleUi(hit) {
    this.sound.ensure();
    if (hit.type === 'part') {
      this.ui.selectedPart = hit.id;
      this.ui.tool = 'place';
      const def = partById(hit.id);
      this.flash(`${def.name} — ${def.blurb}`);
      this.sound.click();
    } else if (hit.type === 'tool') {
      this.ui.tool = hit.id;
      this.sound.click();
    } else if (hit.type === 'mode') {
      this.setMode(hit.id);
      this.sound.click();
    } else if (hit.type === 'banner') {
      if (hit.id === 'launch' && this.challenge) launchChallenge(this.world, this.challenge);
      if (hit.id === 'reset' && this.challenge) this.setMode(this.challenge.id);
      if (hit.id === 'exit') this.setMode('free');
      this.sound.click();
    } else if (hit.type === 'button') {
      this.button(hit.id);
    }
  }

  button(id) {
    if (id === 'pause') this.ui.paused = !this.ui.paused;
    if (id === 'slow') this.ui.slowmo = !this.ui.slowmo;
    if (id === 'sound') {
      this.ui.soundOn = !this.ui.soundOn;
      this.sound.enabled = this.ui.soundOn;
    }
    if (id === 'power') {
      this.world.powerOn = !this.world.powerOn;
      this.flash(this.world.powerOn ? 'Motor wheels powered' : 'Motor wheels off');
    }
    if (id === 'save') {
      const n = saveBlueprint(this.world);
      this.flash(n ? `Saved a blueprint of ${n} parts` : 'Nothing to save yet');
    }
    if (id === 'load') {
      const parts = loadBlueprint();
      if (!parts) { this.flash('No saved blueprint yet'); return; }
      this.setMode('free');
      for (const p of parts) spawnSavedPart(this.world, p.part, p.x, p.y, p.angle);
      this.flash(`Loaded ${parts.length} parts`);
    }
    if (id === 'clear') {
      clearParts(this.world);
      if (this.challenge) this.setMode(this.challenge.id);
      this.flash('World cleared');
    }
    this.sound.click();
  }

  /** Switch between free build and a challenge: fresh stage every time. */
  setMode(id) {
    clearParts(this.world);
    clearProps(this.world);
    this.challenge = null;
    this.ui.mode = id;
    if (id !== 'free') {
      this.challenge = setupChallenge(this.world, id);
      const def = challengeById(id);
      this.flash(`${def.name}: ${def.goal}`);
    } else {
      this.flash('Free Build — 16 parts, real physics, zero rules');
    }
  }

  /** One fixed step of everything, then a repaint. */
  stepOnce() {
    stepWorld(this.world);
    tickBehaviors(this.world, this.fxSink);
    this.fx.update();
    this.frame += 1;
    if (this.frame % 30 === 0) {
      for (const p of escapedParts(this.world)) removePart(this.world, p);
    }
    if (this.challenge && this.challenge.phase === 'live') {
      const result = checkChallenge(this.world, this.challenge);
      if (result === 'won') {
        this.challenge.phase = 'won';
        const stars = starsFor(challengeById(this.challenge.id), this.challenge.partsUsed);
        this.challenge.stars = stars;
        if (stars > (this.stars[this.challenge.id] || 0)) {
          this.stars[this.challenge.id] = stars;
          this.writeStars();
        }
        this.sound.starChime(stars);
        this.fx.burst(700, 300, 26, { colors: ['#ffd76a', '#ffb340', '#7dd069', '#2fd4c4'], speed: 5, ttl: 60, size: 4, gravity: 0.06 });
        this.flash(`Challenge solved — ${stars} star${stars > 1 ? 's' : ''}!`);
      } else if (result === 'lost') {
        this.challenge.phase = 'lost';
        this.sound.pop();
        this.flash('That did not survive. Reset and try a different design.');
      }
    }
    this.render();
  }

  render() {
    if (this.ui.message && performance.now() > this.ui.messageUntil) this.ui.message = '';
    const shake = this.fx.shakeOffset(this.frame);
    ctx.save();
    ctx.translate(shake.x, shake.y);
    drawScene(ctx, {
      world: this.world,
      fx: this.fx,
      extras: this.challenge ? drawChallengeExtras(this.challenge) : null,
      ghost: this.mouse ? this.tools.ghost(this.mouse.x, this.mouse.y) : null,
    });
    ctx.restore();
    drawChrome(ctx, this.ui, this.world, this.challenge, this.stars);
  }
}

// Blueprint loading needs the factory; a tiny indirection keeps the class tidy.
import { spawnPart as spawnSavedPart } from './part-factory.js';

const game = new Game();
window.__toppleworks = game;

const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  stageShot(game, shot);
} else {
  // A welcoming starter scene for human players: a small tower and a car.
  spawnSavedPart(game.world, 'crate', 700, 733);
  spawnSavedPart(game.world, 'crate', 700, 687);
  spawnSavedPart(game.world, 'crate', 747, 733);
  spawnSavedPart(game.world, 'plank', 700, 652);
  spawnSavedPart(game.world, 'car', 420, 712);
  spawnSavedPart(game.world, 'balloon', 1080, 640);
  let acc = 0;
  let last = performance.now();
  const loop = (now) => {
    acc += Math.min(100, now - last);
    last = now;
    const stepMs = game.ui.slowmo ? STEP_MS * 2 : STEP_MS;
    while (acc >= stepMs) {
      if (!game.ui.paused) game.stepOnce();
      else game.render();
      acc -= stepMs;
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
