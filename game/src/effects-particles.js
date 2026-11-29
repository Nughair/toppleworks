// Juice: dust, sparks, debris, smoke, muzzle-style flashes and screen shake.
// Particles are plain records stepped with the same fixed clock as the
// physics, so a screenshot scene can freeze an explosion mid-bloom.
import { makeRng } from './config.js';

export class Effects {
  constructor(seed = 7) {
    this.particles = [];
    this.shake = 0;
    this.flash = 0;
    this.rng = makeRng(seed);
  }

  burst(x, y, n, opts) {
    for (let i = 0; i < n; i += 1) {
      const a = this.rng() * Math.PI * 2;
      const sp = (opts.speed ?? 3) * (0.3 + this.rng() * 0.9);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * sp + (opts.vx ?? 0), vy: Math.sin(a) * sp + (opts.vy ?? 0) - (opts.lift ?? 0),
        life: 0, ttl: (opts.ttl ?? 40) * (0.6 + this.rng() * 0.8),
        size: (opts.size ?? 3) * (0.6 + this.rng() * 0.9),
        color: opts.colors[Math.floor(this.rng() * opts.colors.length)],
        gravity: opts.gravity ?? 0.12, drag: opts.drag ?? 0.99, shrink: opts.shrink ?? 0.98,
        shape: opts.shape ?? 'dot',
      });
    }
  }

  /** Soft dust where something heavy lands or scrapes. */
  dust(x, y, n = 6) {
    this.burst(x, y, n, { colors: ['#cbb593', '#b7a98f', '#8f8672'], speed: 1.6, ttl: 34, size: 4, gravity: -0.01, drag: 0.96 });
  }

  /** Bright sparks off a steel impact. */
  sparks(x, y, n = 8) {
    this.burst(x, y, n, { colors: ['#ffd76a', '#ffb340', '#fff3c4'], speed: 5, ttl: 18, size: 2, gravity: 0.2, shape: 'streak' });
  }

  /** Wood-chip debris when a structure breaks apart. */
  debris(x, y, n = 10) {
    this.burst(x, y, n, { colors: ['#b9824e', '#8a5a2e', '#d9a868'], speed: 4.2, ttl: 52, size: 4, gravity: 0.22, shape: 'chip' });
  }

  /** Grey smoke that hangs after an explosion. */
  smoke(x, y, n = 12) {
    this.burst(x, y, n, { colors: ['#6b7280', '#4b5563', '#9ca3af'], speed: 2.2, ttl: 80, size: 9, gravity: -0.03, drag: 0.97, shrink: 1.01 });
  }

  /** The full explosion bloom: flash, fire, debris and a hard shake. */
  explosion(x, y) {
    this.flash = 0.55;
    this.shake = Math.min(16, this.shake + 13);
    this.burst(x, y, 22, { colors: ['#fff3c4', '#ffb340', '#ff7a3c', '#e2543e'], speed: 7.5, ttl: 26, size: 6, gravity: 0.05 });
    this.debris(x, y, 14);
    this.smoke(x, y, 12);
  }

  /** Rocket exhaust puff at the nozzle. */
  flame(x, y, dir) {
    this.burst(x, y, 2, {
      colors: ['#ffd76a', '#ff8a3c', '#e2543e'], speed: 1.2, ttl: 14, size: 5, gravity: 0,
      vx: -dir.x * 3.4, vy: -dir.y * 3.4,
    });
  }

  /** A small happy pop (balloon spawn, rocket ignition). */
  pop(x, y) {
    this.burst(x, y, 7, { colors: ['#ff9dbd', '#ffffff', '#ffd76a'], speed: 2.6, ttl: 20, size: 3, gravity: 0.02 });
  }

  /** Ring puff under a pogo spring launch. */
  launch(x, y) {
    this.burst(x, y, 8, { colors: ['#ffffff', '#ffe066', '#f2c230'], speed: 2.4, ttl: 16, size: 3, gravity: 0, vy: 1 });
  }

  /** Step every particle and cool the shake/flash down. */
  update() {
    for (const p of this.particles) {
      p.life += 1;
      p.x += p.vx; p.y += p.vy;
      p.vy += p.gravity; p.vx *= p.drag; p.vy *= p.drag;
      p.size *= p.shrink;
    }
    this.particles = this.particles.filter((p) => p.life < p.ttl && p.size > 0.4);
    this.shake *= 0.88;
    this.flash *= 0.82;
  }

  /** Current camera offset from the shake (deterministic per frame count). */
  shakeOffset(frame) {
    if (this.shake < 0.3) return { x: 0, y: 0 };
    const s = this.shake;
    return { x: Math.sin(frame * 39.7) * s * 0.6, y: Math.cos(frame * 47.3) * s * 0.5 };
  }

  draw(ctx) {
    for (const p of this.particles) {
      const a = 1 - p.life / p.ttl;
      ctx.globalAlpha = Math.max(0, a) * 0.9;
      ctx.fillStyle = p.color;
      if (p.shape === 'streak') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 2.4, p.y - p.vy * 2.4);
        ctx.stroke();
      } else if (p.shape === 'chip') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 0.2 + p.vx);
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    if (this.flash > 0.02) {
      ctx.fillStyle = `rgba(255, 214, 130, ${this.flash * 0.5})`;
      ctx.fillRect(0, 0, 1280, 800);
    }
  }
}
