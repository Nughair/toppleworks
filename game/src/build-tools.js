// Pointer interaction: placing parts, physics dragging through a soft
// constraint (so builds can be shoved, swung and toppled by hand), and the
// rotate / delete / freeze / blast tools. UI clicks are routed away first
// by uiHit, so this file only ever sees clicks meant for the world.
import { LAYOUT } from './config.js';
import { partById } from './parts-catalog.js';
import { spawnPart } from './part-factory.js';
import { removePart, setFrozen } from './physics-world.js';
import { explosionImpulse } from './part-behaviors.js';
import { uiHit } from './ui-toolbar.js';

const { Constraint, Composite, Body, Sleeping } = window.Matter;

export class PointerTools {
  constructor(game) {
    this.game = game;
    this.drag = null; // { constraint, body }
    this.ghostAngle = 0;
  }

  /** Topmost part under a point, or null. */
  partAt(x, y) {
    const parts = this.game.world.parts;
    for (let i = parts.length - 1; i >= 0; i -= 1) {
      const b = parts[i];
      if (x >= b.bounds.min.x && x <= b.bounds.max.x && y >= b.bounds.min.y && y <= b.bounds.max.y) return b;
    }
    return null;
  }

  /** The translucent placement preview for the current selection. */
  ghost(x, y) {
    const ui = this.game.ui;
    if (ui.tool !== 'place' || x < LAYOUT.fieldX || y < LAYOUT.topbarH) return null;
    const def = partById(ui.selectedPart);
    const w = def.kind === 'kit' ? 92 : (def.w ?? def.r * 2);
    const h = def.kind === 'kit' ? 16 : (def.h ?? def.r * 2);
    return { partId: def.id, material: def.material, w, h, x, y, angle: this.ghostAngle };
  }

  down(x, y) {
    const { game } = this;
    const hit = uiHit(x, y, game.ui);
    if (hit) { game.handleUi(hit); return; }
    if (x < LAYOUT.fieldX || y < LAYOUT.topbarH) return;
    const world = game.world;
    const ui = game.ui;

    if (ui.tool === 'place') {
      const body = spawnPart(world, ui.selectedPart, x, y, this.ghostAngle);
      if (body) {
        game.notePlayerSpawn();
        game.sound.place();
        game.fx.dust(x, y + 6, 4);
      }
      return;
    }
    if (ui.tool === 'drag') {
      const body = this.partAt(x, y);
      if (body && !body.isStatic) {
        const cos = Math.cos(-body.angle);
        const sin = Math.sin(-body.angle);
        const dx = x - body.position.x;
        const dy = y - body.position.y;
        const constraint = Constraint.create({
          pointA: { x, y }, bodyB: body,
          pointB: { x: dx * cos - dy * sin, y: dx * sin + dy * cos },
          stiffness: 0.08, damping: 0.08, length: 0,
        });
        Composite.add(world.engine.world, constraint);
        world.constraints.push(constraint);
        this.drag = { constraint, body };
        Sleeping.set(body, false);
      }
      return;
    }
    if (ui.tool === 'rotate') {
      const body = this.partAt(x, y);
      if (body && !body.isStatic) {
        Body.setAngle(body, body.angle + Math.PI / 12);
        Body.setAngularVelocity(body, 0);
        game.sound.click();
      }
      return;
    }
    if (ui.tool === 'delete') {
      const body = this.partAt(x, y);
      if (body) {
        game.fx.dust(body.position.x, body.position.y, 8);
        removePart(world, body);
        game.sound.pop();
      }
      return;
    }
    if (ui.tool === 'freeze') {
      const body = this.partAt(x, y);
      if (body) {
        setFrozen(body, !body.plugin.frozen);
        game.sound.click();
        game.flash(body.plugin.frozen ? 'Frozen solid — click again to thaw' : 'Thawed');
      }
      return;
    }
    if (ui.tool === 'blast') {
      explosionImpulse(world, x, y, 1);
      game.fx.explosion(x, y);
      game.sound.explosion();
    }
  }

  move(x, y) {
    if (this.drag) {
      this.drag.constraint.pointA.x = x;
      this.drag.constraint.pointA.y = y;
    }
  }

  up() {
    if (!this.drag) return;
    const world = this.game.world;
    Composite.remove(world.engine.world, this.drag.constraint);
    world.constraints = world.constraints.filter((c) => c !== this.drag.constraint);
    this.drag = null;
  }

  /** Mouse wheel rotates the placement ghost in 15° steps. */
  wheel(deltaY) {
    this.ghostAngle += (deltaY > 0 ? 1 : -1) * (Math.PI / 12);
  }
}
