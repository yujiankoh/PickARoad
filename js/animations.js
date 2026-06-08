/**
 * animations.js — Tween engine and animation sequencer
 * Grow Singapore 2050
 */
window.GS = window.GS || {};

// ─── Easing Functions ──────────────────────────────────────────
const Ease = {
  linear: t => t,
  
  inQuad: t => t * t,
  outQuad: t => t * (2 - t),
  inOutQuad: t => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,

  inCubic: t => t * t * t,
  outCubic: t => (--t) * t * t + 1,
  inOutCubic: t => t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1,

  inQuart: t => t * t * t * t,
  outQuart: t => 1 - (--t) * t * t * t,

  inExpo: t => t === 0 ? 0 : Math.pow(2, 10 * (t - 1)),
  outExpo: t => t === 1 ? 1 : 1 - Math.pow(2, -10 * t),

  inBack: t => t * t * (2.70158 * t - 1.70158),
  outBack: t => { t--; return t * t * (2.70158 * t + 1.70158) + 1; },
  inOutBack: t => {
    const s = 1.70158 * 1.525;
    if ((t *= 2) < 1) return 0.5 * (t * t * ((s + 1) * t - s));
    return 0.5 * ((t -= 2) * t * ((s + 1) * t + s) + 2);
  },

  outBounce: t => {
    if (t < 1 / 2.75) return 7.5625 * t * t;
    if (t < 2 / 2.75) return 7.5625 * (t -= 1.5 / 2.75) * t + 0.75;
    if (t < 2.5 / 2.75) return 7.5625 * (t -= 2.25 / 2.75) * t + 0.9375;
    return 7.5625 * (t -= 2.625 / 2.75) * t + 0.984375;
  },

  outElastic: t => {
    if (t === 0 || t === 1) return t;
    return Math.pow(2, -10 * t) * Math.sin((t - 0.075) * (2 * Math.PI) / 0.3) + 1;
  },

  // Special: spring-like with overshoot
  spring: t => {
    return 1 - Math.cos(t * 4.5 * Math.PI) * Math.exp(-t * 6);
  }
};

// ─── Tween Class ───────────────────────────────────────────────
class Tween {
  /**
   * @param {Object} target - Object whose properties to animate
   * @param {Object} to - Target values { x: 100, y: 200, alpha: 1 }
   * @param {number} duration - Duration in ms
   * @param {Object} options - { ease, delay, onUpdate, onComplete }
   */
  constructor(target, to, duration, options = {}) {
    this.target = target;
    this.to = to;
    this.from = {};
    this.duration = duration;
    this.ease = options.ease || Ease.outCubic;
    this.delay = options.delay || 0;
    this.onUpdate = options.onUpdate || null;
    this.onComplete = options.onComplete || null;
    this.elapsed = 0;
    this.started = false;
    this.finished = false;

    // Capture starting values
    for (const key in to) {
      this.from[key] = target[key] !== undefined ? target[key] : 0;
    }
  }

  update(dt) {
    if (this.finished) return true;

    this.elapsed += dt;

    if (this.elapsed < this.delay) return false;

    if (!this.started) {
      this.started = true;
      // Re-capture starting values in case they changed during delay
      for (const key in this.to) {
        this.from[key] = this.target[key] !== undefined ? this.target[key] : 0;
      }
    }

    const activeTime = this.elapsed - this.delay;
    let t = Math.min(1, activeTime / this.duration);
    const easedT = this.ease(t);

    // Interpolate
    for (const key in this.to) {
      this.target[key] = this.from[key] + (this.to[key] - this.from[key]) * easedT;
    }

    if (this.onUpdate) this.onUpdate(this.target, easedT);

    if (t >= 1) {
      this.finished = true;
      if (this.onComplete) this.onComplete(this.target);
      return true;
    }

    return false;
  }
}

// ─── Animation Queue ───────────────────────────────────────────
// Plays animations sequentially (one after another)
class AnimationQueue {
  constructor() {
    this.queue = [];
    this.current = null;
    this.running = false;
    this.onAllComplete = null;
  }

  /**
   * Add an animation step to the queue.
   * @param {Function} animFn - Function that returns a Tween or { update(dt) => boolean }
   */
  add(animFn) {
    this.queue.push(animFn);
    return this; // chainable
  }

  /**
   * Add a delay step
   */
  addDelay(ms) {
    this.queue.push(() => {
      let elapsed = 0;
      return {
        update(dt) {
          elapsed += dt;
          return elapsed >= ms;
        }
      };
    });
    return this;
  }

  /**
   * Add a callback step (executes immediately, no duration)
   */
  addCallback(fn) {
    this.queue.push(() => {
      fn();
      return { update() { return true; } }; // instant
    });
    return this;
  }

  /**
   * Start playing the queue.
   */
  play(onAllComplete) {
    this.onAllComplete = onAllComplete || null;
    this.running = true;
    this._next();
    return this;
  }

  _next() {
    if (this.queue.length === 0) {
      this.running = false;
      this.current = null;
      if (this.onAllComplete) this.onAllComplete();
      return;
    }
    const animFn = this.queue.shift();
    this.current = animFn();
  }

  update(dt) {
    if (!this.running || !this.current) return;

    const done = this.current.update(dt);
    if (done) {
      this._next();
    }
  }

  isRunning() {
    return this.running;
  }

  skip() {
    // Fast-forward current animation
    if (this.current) {
      this.current.update(99999);
    }
    this._next();
  }

  clear() {
    this.queue = [];
    this.current = null;
    this.running = false;
  }
}

// ─── Parallel Animation Group ──────────────────────────────────
// Runs multiple animations simultaneously
class AnimationGroup {
  constructor(anims) {
    this.anims = anims; // Array of { update(dt) => boolean }
  }

  update(dt) {
    let allDone = true;
    for (const anim of this.anims) {
      if (!anim.update(dt)) {
        allDone = false;
      }
    }
    return allDone;
  }
}

// ─── Animation Manager ────────────────────────────────────────
// Manages all active tweens and queues
class AnimationManager {
  constructor() {
    this.tweens = [];
    this.queues = [];
  }

  /**
   * Create and track a new tween.
   */
  tween(target, to, duration, options) {
    const tw = new Tween(target, to, duration, options);
    this.tweens.push(tw);
    return tw;
  }

  /**
   * Create a new animation queue.
   */
  createQueue() {
    const q = new AnimationQueue();
    this.queues.push(q);
    return q;
  }

  /**
   * Update all active animations.
   * @param {number} dt - Delta time in ms
   */
  update(dt) {
    // Update tweens, remove finished ones
    this.tweens = this.tweens.filter(tw => !tw.update(dt));
    
    // Update queues, remove finished ones
    for (const q of this.queues) {
      q.update(dt);
    }
    this.queues = this.queues.filter(q => q.isRunning());
  }

  /**
   * Check if any animations are active.
   */
  isAnimating() {
    return this.tweens.length > 0 || this.queues.some(q => q.isRunning());
  }

  /**
   * Clear all animations.
   */
  clearAll() {
    this.tweens = [];
    this.queues.forEach(q => q.clear());
    this.queues = [];
  }
}

// ─── Pre-built Animation Factories ────────────────────────────

const AnimationFactory = {
  /**
   * Create a "pop in" animation (scale from 0 to 1 with bounce)
   */
  popIn(target, duration = 500) {
    target.scale = 0;
    return new Tween(target, { scale: 1 }, duration, { ease: Ease.outBack });
  },

  /**
   * Create a float-up-and-fade animation (for score popups)
   */
  floatUp(target, distance = 60, duration = 1000) {
    const startY = target.y;
    target.alpha = 1;
    return new AnimationGroup([
      new Tween(target, { y: startY - distance }, duration, { ease: Ease.outCubic }),
      new Tween(target, { alpha: 0 }, duration * 0.4, { ease: Ease.inQuad, delay: duration * 0.6 })
    ]);
  },

  /**
   * Create a pulsing glow animation
   */
  pulse(target, property = 'glow', min = 0.5, max = 1, duration = 800) {
    let forward = true;
    return {
      update(dt) {
        const speed = (max - min) / duration * dt;
        if (forward) {
          target[property] += speed;
          if (target[property] >= max) { target[property] = max; forward = false; }
        } else {
          target[property] -= speed;
          if (target[property] <= min) { target[property] = min; forward = true; }
        }
        return false; // never finishes (continuous)
      }
    };
  },

  /**
   * Create a shake animation
   */
  shake(target, intensity = 5, duration = 300) {
    const origX = target.x;
    const origY = target.y;
    let elapsed = 0;
    return {
      update(dt) {
        elapsed += dt;
        if (elapsed >= duration) {
          target.x = origX;
          target.y = origY;
          return true;
        }
        const decay = 1 - (elapsed / duration);
        target.x = origX + (Math.random() - 0.5) * intensity * 2 * decay;
        target.y = origY + (Math.random() - 0.5) * intensity * 2 * decay;
        return false;
      }
    };
  },

  /**
   * Create a flying icon animation (from panel to island position)
   */
  flyTo(target, fromX, fromY, toX, toY, duration = 600) {
    target.x = fromX;
    target.y = fromY;
    target.scale = 1.5;
    target.alpha = 1;
    return new AnimationGroup([
      new Tween(target, { x: toX, y: toY }, duration, { ease: Ease.inOutCubic }),
      new Tween(target, { scale: 0.5 }, duration * 0.8, { ease: Ease.inQuad, delay: duration * 0.2 }),
      new Tween(target, { alpha: 0 }, duration * 0.3, { ease: Ease.inQuad, delay: duration * 0.7 })
    ]);
  }
};

// ─── Export ────────────────────────────────────────────────────
GS.Ease = Ease;
GS.Tween = Tween;
GS.AnimationQueue = AnimationQueue;
GS.AnimationGroup = AnimationGroup;
GS.AnimationManager = AnimationManager;
GS.AnimationFactory = AnimationFactory;
