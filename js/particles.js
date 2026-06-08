/**
 * particles.js — Particle Effect System for Grow Singapore 2050
 *
 * Provides a high-performance, visually rich particle system with object
 * pooling and seven distinct particle types. Each type has unique physics,
 * rendering, and color palettes to bring the game world to life.
 *
 * Usage:
 *   const ps = new GS.ParticleSystem(ctx);
 *   ps.emit(400, 300, 'sparkle', 12);
 *   // in game loop:
 *   ps.update(dt);
 *   ps.draw(ctx);
 */
window.GS = window.GS || {};

(function () {
  'use strict';

  // ─── Color Palettes ──────────────────────────────────────────────────
  const PALETTES = {
    sparkle:      ['#FFD700', '#FFF176', '#FFFFFF', '#FFEB3B', '#FFC107'],
    construction: ['#8D6E63', '#A1887F', '#D7CCC8', '#BCAAA4', '#795548'],
    leaves:       ['#4CAF50', '#66BB6A', '#81C784', '#388E3C', '#A5D6A7', '#2E7D32'],
    confetti:     ['#FF1744', '#2979FF', '#00E676', '#FFEA00', '#D500F9', '#FF9100', '#00E5FF'],
    smoke:        ['#9E9E9E', '#BDBDBD', '#E0E0E0', '#757575', '#EEEEEE'],
    electric:     ['#00B0FF', '#18FFFF', '#40C4FF', '#80D8FF', '#E0F7FA', '#FFFFFF'],
    water:        ['#29B6F6', '#4FC3F7', '#81D4FA', '#039BE5', '#B3E5FC']
  };

  // ─── Type-specific defaults ───────────────────────────────────────────
  const TYPE_DEFAULTS = {
    sparkle: {
      speed: [40, 100],      // min/max initial speed
      life: [0.6, 1.4],      // min/max lifetime (seconds)
      size: [2, 5],
      gravity: -30,           // floats upward
      rotationSpeed: [1, 4],
      drag: 0.97
    },
    construction: {
      speed: [30, 90],
      life: [0.3, 0.8],
      size: [1.5, 4],
      gravity: 180,           // falls with gravity
      rotationSpeed: [0, 0],
      drag: 0.99
    },
    leaves: {
      speed: [15, 50],
      life: [1.5, 3.0],
      size: [3, 7],
      gravity: 20,
      rotationSpeed: [1, 5],
      drag: 0.98
    },
    confetti: {
      speed: [30, 100],
      life: [1.5, 3.5],
      size: [3, 6],
      gravity: 40,
      rotationSpeed: [2, 8],
      drag: 0.985
    },
    smoke: {
      speed: [10, 30],
      life: [1.0, 2.5],
      size: [4, 10],
      gravity: -15,
      rotationSpeed: [0, 0.5],
      drag: 0.96
    },
    electric: {
      speed: [80, 200],
      life: [0.08, 0.3],
      size: [1, 3],
      gravity: 0,
      rotationSpeed: [0, 0],
      drag: 0.90
    },
    water: {
      speed: [50, 120],
      life: [0.5, 1.2],
      size: [2, 4],
      gravity: 200,
      rotationSpeed: [0, 1],
      drag: 0.99
    }
  };

  // ─── Utility helpers ──────────────────────────────────────────────────
  const TAU = Math.PI * 2;

  /** Random float in [min, max] */
  const rand = (min, max) => min + Math.random() * (max - min);

  /** Pick a random element from an array */
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];

  /** Clamp value between min and max */
  const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;

  /** Ease-out cubic */
  const easeOut = (t) => 1 - (1 - t) * (1 - t) * (1 - t);

  // ─── Particle Object ─────────────────────────────────────────────────
  /**
   * Lightweight particle struct. Reused via object pooling — never
   * garbage-collected during gameplay.
   */
  class Particle {
    constructor() {
      this.active = false;
      this.x = 0;
      this.y = 0;
      this.vx = 0;
      this.vy = 0;
      this.life = 0;
      this.maxLife = 1;
      this.size = 2;
      this.baseSize = 2;
      this.rotation = 0;
      this.rotationSpeed = 0;
      this.color = '#fff';
      this.alpha = 1;
      this.type = 'sparkle';
      this.gravity = 0;
      this.drag = 1;
      // Type-specific extras
      this.wobblePhase = 0;
      this.wobbleSpeed = 0;
      this.wobbleAmp = 0;
      this.expansionRate = 0;  // for smoke
      this.trailX = 0;        // for electric
      this.trailY = 0;
    }

    /** Reset / initialize this particle for a new emission */
    init(x, y, type) {
      const cfg = TYPE_DEFAULTS[type] || TYPE_DEFAULTS.sparkle;

      this.active = true;
      this.type = type;
      this.x = x;
      this.y = y;

      const angle = rand(0, TAU);
      const speed = rand(cfg.speed[0], cfg.speed[1]);
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;

      this.maxLife = rand(cfg.life[0], cfg.life[1]);
      this.life = this.maxLife;

      this.baseSize = rand(cfg.size[0], cfg.size[1]);
      this.size = this.baseSize;

      this.rotation = rand(0, TAU);
      this.rotationSpeed = rand(cfg.rotationSpeed[0], cfg.rotationSpeed[1]) * (Math.random() < 0.5 ? 1 : -1);

      this.color = pick(PALETTES[type] || PALETTES.sparkle);
      this.alpha = 1;
      this.gravity = cfg.gravity;
      this.drag = cfg.drag;

      // Type-specific initialization
      switch (type) {
        case 'sparkle':
          // Mostly float upward
          this.vy = -Math.abs(this.vy) - 20;
          this.wobblePhase = rand(0, TAU);
          this.wobbleSpeed = rand(4, 10);
          this.wobbleAmp = rand(15, 40);
          break;

        case 'construction':
          // Eject upward then fall
          this.vy = -Math.abs(this.vy) * 0.8;
          this.vx *= 1.2;
          break;

        case 'leaves':
          // Mostly drift sideways
          this.vx = rand(-30, 30);
          this.vy = rand(-10, 5);
          this.wobblePhase = rand(0, TAU);
          this.wobbleSpeed = rand(2, 5);
          this.wobbleAmp = rand(20, 50);
          break;

        case 'confetti':
          // Eject upward in a cone
          this.vy = -Math.abs(this.vy) * 1.5;
          this.vx *= 0.8;
          break;

        case 'smoke':
          // Rise slowly, mostly upward
          this.vy = -Math.abs(rand(15, 35));
          this.vx = rand(-8, 8);
          this.expansionRate = rand(6, 14); // pixels per second growth
          this.alpha = rand(0.3, 0.6);
          break;

        case 'electric':
          // Random snap direction — very fast, very short
          this.trailX = this.x;
          this.trailY = this.y;
          break;

        case 'water':
          // Arc upward then fall
          this.vy = -Math.abs(this.vy) * 1.1;
          this.vx *= 0.7;
          break;
      }

      return this;
    }

    /** Advance physics & lifetime by dt seconds */
    update(dt) {
      if (!this.active) return;

      this.life -= dt;
      if (this.life <= 0) {
        this.active = false;
        return;
      }

      const lifeRatio = clamp(this.life / this.maxLife, 0, 1); // 1→0

      // Apply gravity
      this.vy += this.gravity * dt;

      // Apply drag
      this.vx *= this.drag;
      this.vy *= this.drag;

      // Type-specific updates
      switch (this.type) {
        case 'sparkle':
          this.wobblePhase += this.wobbleSpeed * dt;
          this.x += Math.sin(this.wobblePhase) * this.wobbleAmp * dt;
          this.alpha = lifeRatio;
          this.size = this.baseSize * (0.5 + 0.5 * lifeRatio);
          break;

        case 'construction':
          this.alpha = lifeRatio;
          this.size = this.baseSize * (0.4 + 0.6 * lifeRatio);
          break;

        case 'leaves':
          this.wobblePhase += this.wobbleSpeed * dt;
          this.x += Math.sin(this.wobblePhase) * this.wobbleAmp * dt;
          this.alpha = Math.min(1, lifeRatio * 2);
          break;

        case 'confetti':
          this.alpha = lifeRatio < 0.3 ? lifeRatio / 0.3 : 1;
          break;

        case 'smoke':
          this.size = this.baseSize + this.expansionRate * (1 - lifeRatio) * this.maxLife;
          this.alpha = clamp(lifeRatio * 0.5, 0, 0.5);
          // Gentle random drift
          this.vx += rand(-10, 10) * dt;
          break;

        case 'electric':
          // Save previous position for line trail
          this.trailX = this.x;
          this.trailY = this.y;
          // Random jitter
          this.vx += rand(-600, 600) * dt;
          this.vy += rand(-600, 600) * dt;
          this.alpha = lifeRatio > 0.5 ? 1 : lifeRatio * 2;
          break;

        case 'water':
          this.alpha = lifeRatio;
          this.size = this.baseSize * (0.6 + 0.4 * lifeRatio);
          break;
      }

      // Integrate position
      this.x += this.vx * dt;
      this.y += this.vy * dt;

      // Rotation
      this.rotation += this.rotationSpeed * dt;
    }
  }

  // ─── Particle System ─────────────────────────────────────────────────
  const POOL_SIZE = 200;

  class ParticleSystem {
    /**
     * @param {CanvasRenderingContext2D} ctx — the primary rendering context
     */
    constructor(ctx) {
      this.ctx = ctx;

      // Pre-allocate particle pool
      this.particles = new Array(POOL_SIZE);
      for (let i = 0; i < POOL_SIZE; i++) {
        this.particles[i] = new Particle();
      }

      // Active stream emitters
      this._streams = [];
    }

    // ── Pool management ───────────────────────────────────────────────
    /** Grab an inactive particle from the pool (or steal the oldest) */
    _acquire() {
      // First pass: find an inactive particle
      for (let i = 0; i < this.particles.length; i++) {
        if (!this.particles[i].active) return this.particles[i];
      }
      // Pool exhausted — grow it (double up to a sane cap)
      if (this.particles.length < 1000) {
        const p = new Particle();
        this.particles.push(p);
        return p;
      }
      // Hard cap — recycle the particle with the least remaining life
      let oldest = this.particles[0];
      for (let i = 1; i < this.particles.length; i++) {
        if (this.particles[i].life < oldest.life) oldest = this.particles[i];
      }
      oldest.active = false;
      return oldest;
    }

    // ── Public API ────────────────────────────────────────────────────

    /**
     * Emit `count` particles of `type` at (x, y).
     * @param {number} x
     * @param {number} y
     * @param {string} type — one of: sparkle, construction, leaves, confetti, smoke, electric, water
     * @param {number} count
     */
    emit(x, y, type, count) {
      count = count || 1;
      for (let i = 0; i < count; i++) {
        this._acquire().init(x, y, type);
      }
    }

    /**
     * Convenience: instant burst of particles.
     * Same as emit() — named for clarity in calling code.
     */
    emitBurst(x, y, type, count) {
      this.emit(x, y, type, count || 10);
    }

    /**
     * Emit a continuous stream of particles over a duration.
     * @param {number} x
     * @param {number} y
     * @param {string} type
     * @param {number} rate — particles per second
     * @param {number} duration — total seconds to emit
     */
    emitStream(x, y, type, rate, duration) {
      this._streams.push({
        x, y, type,
        rate,
        remaining: duration,
        accumulator: 0
      });
    }

    /**
     * Deactivate all particles and cancel streams.
     */
    clear() {
      for (let i = 0; i < this.particles.length; i++) {
        this.particles[i].active = false;
      }
      this._streams.length = 0;
    }

    // ── Simulation ────────────────────────────────────────────────────

    /**
     * Update all active particles and stream emitters.
     * @param {number} dt — delta time in seconds
     */
    update(dt) {
      // Cap dt to avoid physics explosions on tab-refocus
      if (dt > 0.1) dt = 0.1;

      // Update streams
      for (let i = this._streams.length - 1; i >= 0; i--) {
        const s = this._streams[i];
        s.remaining -= dt;
        if (s.remaining <= 0) {
          this._streams.splice(i, 1);
          continue;
        }
        s.accumulator += s.rate * dt;
        while (s.accumulator >= 1) {
          s.accumulator -= 1;
          this.emit(s.x, s.y, s.type, 1);
        }
      }

      // Update particles
      for (let i = 0; i < this.particles.length; i++) {
        if (this.particles[i].active) {
          this.particles[i].update(dt);
        }
      }
    }

    // ── Rendering ─────────────────────────────────────────────────────

    /**
     * Draw all active particles to the given context.
     * @param {CanvasRenderingContext2D} ctx
     */
    draw(ctx) {
      ctx = ctx || this.ctx;
      ctx.save();

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        if (!p.active || p.alpha <= 0) continue;
        this._drawParticle(ctx, p);
      }

      ctx.restore();
    }

    /** Dispatch to the correct drawing routine */
    _drawParticle(ctx, p) {
      switch (p.type) {
        case 'sparkle':      this._drawSparkle(ctx, p); break;
        case 'construction': this._drawConstruction(ctx, p); break;
        case 'leaves':       this._drawLeaf(ctx, p); break;
        case 'confetti':     this._drawConfetti(ctx, p); break;
        case 'smoke':        this._drawSmoke(ctx, p); break;
        case 'electric':     this._drawElectric(ctx, p); break;
        case 'water':        this._drawWater(ctx, p); break;
        default:             this._drawConstruction(ctx, p); break;
      }
    }

    // ── Individual draw routines ──────────────────────────────────────

    /** 4-pointed star sparkle */
    _drawSparkle(ctx, p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.globalAlpha = p.alpha;

      const s = p.size;
      const inner = s * 0.3;

      // Glow
      ctx.shadowColor = p.color;
      ctx.shadowBlur = s * 3;

      ctx.fillStyle = p.color;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * TAU;
        const midAngle = angle + TAU / 8;
        ctx.lineTo(Math.cos(angle) * s, Math.sin(angle) * s);
        ctx.lineTo(Math.cos(midAngle) * inner, Math.sin(midAngle) * inner);
      }
      ctx.closePath();
      ctx.fill();

      // Bright center dot
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = p.alpha * 0.8;
      ctx.beginPath();
      ctx.arc(0, 0, inner * 0.6, 0, TAU);
      ctx.fill();

      ctx.restore();
    }

    /** Small filled circle for construction dust */
    _drawConstruction(ctx, p) {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    /** Leaf shape — two symmetric arcs */
    _drawLeaf(ctx, p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;

      const s = p.size;
      ctx.beginPath();
      // Top curve
      ctx.moveTo(0, -s);
      ctx.quadraticCurveTo(s * 0.8, -s * 0.3, 0, s);
      // Bottom curve (mirror)
      ctx.quadraticCurveTo(-s * 0.8, -s * 0.3, 0, -s);
      ctx.closePath();
      ctx.fill();

      // Leaf vein
      ctx.strokeStyle = 'rgba(0,0,0,0.15)';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.8);
      ctx.lineTo(0, s * 0.8);
      ctx.stroke();

      ctx.restore();
    }

    /** Tumbling colored rectangle */
    _drawConfetti(ctx, p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;

      // Slightly elongated rectangle, with perspective squash
      const w = p.size;
      const h = p.size * (0.5 + 0.5 * Math.abs(Math.cos(p.rotation * 2)));
      ctx.fillRect(-w / 2, -h / 2, w, h);

      // Subtle highlight edge
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fillRect(-w / 2, -h / 2, w, h * 0.3);

      ctx.restore();
    }

    /** Soft expanding smoke puff */
    _drawSmoke(ctx, p) {
      ctx.save();
      ctx.globalAlpha = p.alpha;

      // Radial gradient for softness
      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
      grad.addColorStop(0, p.color);
      grad.addColorStop(1, 'rgba(200,200,200,0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.fill();

      ctx.restore();
    }

    /** Quick bright electric spark line */
    _drawElectric(ctx, p) {
      ctx.save();
      ctx.globalAlpha = p.alpha;

      // Outer glow line
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size + 1;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.lineCap = 'round';

      ctx.beginPath();
      ctx.moveTo(p.trailX, p.trailY);
      // Add a jagged midpoint for that electric feel
      const mx = (p.x + p.trailX) / 2 + rand(-4, 4);
      const my = (p.y + p.trailY) / 2 + rand(-4, 4);
      ctx.lineTo(mx, my);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();

      // Bright core
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(0.5, p.size * 0.4);
      ctx.beginPath();
      ctx.moveTo(p.trailX, p.trailY);
      ctx.lineTo(mx, my);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();

      ctx.restore();
    }

    /** Water droplet with subtle glow */
    _drawWater(ctx, p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = p.alpha;

      // Glow
      ctx.shadowColor = '#4FC3F7';
      ctx.shadowBlur = p.size * 2;

      // Drop body
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, TAU);
      ctx.fill();

      // Specular highlight
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(-p.size * 0.25, -p.size * 0.25, p.size * 0.35, 0, TAU);
      ctx.fill();

      ctx.restore();
    }
  }

  // ── Export to global namespace ──────────────────────────────────────
  window.GS.ParticleSystem = ParticleSystem;
})();
