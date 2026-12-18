import type MatterNS from "matter-js";
import { gsap } from "@/lib/gsap";
import { dur, ease } from "@/lib/motion";

type Matter = typeof MatterNS;

/** Tuning (plan §4.3). Tweak in review. */
export const PHYS = {
  restitution: 0.85,
  frictionAir: 0.04,
  /** Glyph boxes are shrunk by this fraction on each side. */
  insetX: 0.06,
  insetY: 0.12,
  /** Max slingshot pull, as a fraction of the lander's shorter side. */
  maxPull: 0.22,
  /** Launch speed at 100% power, in px per 60Hz step. */
  maxSpeed: 36,
  /** power ** curve: >1 makes small pulls gentler. */
  curve: 1.3,
  /** Pulls shorter than this (px) are a click, not a shot. */
  cancelPx: 6,
  /** Selected-letter scale. */
  grabScale: 1.08,
  wall: 1000,
  stepMs: 1000 / 60,
  maxStepsPerFrame: 3,
} as const;

type Glyph = {
  el: HTMLElement;
  body: MatterNS.Body;
  /** Rest position (body centre) relative to the lander. */
  x0: number;
  y0: number;
  scale: number;
  /** Has data-moving (its own compositor layer) while awake or held. */
  moving: boolean;
};

/**
 * Carrom board for the headline glyphs: zero gravity, frictionless pucks
 * that glide and settle. Bodies are rectangles from each glyph's measured
 * box; the DOM spans follow their bodies via transform (no canvas). The
 * engine only steps while something is awake, so an idle page costs nothing,
 * and each frame writes only the awake letters, so the cost follows how many
 * letters move, not how many there are (the whole statement is glyphs).
 */
export class CarromWorld {
  readonly glyphs: Glyph[] = [];
  private byEl = new Map<Element, Glyph>();
  readonly width: number;
  readonly height: number;
  private engine: MatterNS.Engine;
  private running = false;
  private visible = true;
  private resetting = false;
  private acc = 0;

  constructor(
    private M: Matter,
    private root: HTMLElement,
    chars: HTMLElement[],
    obstacles: HTMLElement[],
  ) {
    const box = root.getBoundingClientRect();
    this.width = box.width;
    this.height = box.height;
    const { Engine, Bodies, Composite } = M;

    this.engine = Engine.create({
      gravity: { x: 0, y: 0, scale: 0 },
      enableSleeping: true,
    });

    for (const el of chars) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const x0 = r.left - box.left + r.width / 2;
      const y0 = r.top - box.top + r.height / 2;
      const body = Bodies.rectangle(
        x0,
        y0,
        r.width * (1 - 2 * PHYS.insetX),
        r.height * (1 - 2 * PHYS.insetY),
        {
          restitution: PHYS.restitution,
          friction: 0,
          frictionStatic: 0,
          frictionAir: PHYS.frictionAir,
        },
      );
      // Start asleep: nothing ticks until the first shot wakes a letter.
      M.Sleeping.set(body, true);
      const glyph = { el, body, x0, y0, scale: 1, moving: false };
      this.glyphs.push(glyph);
      this.byEl.set(el, glyph);
    }

    // Lander images are static colliders (open decision #3), unless one
    // already overlaps a letter: that would shove letters on the first step.
    const statics: MatterNS.Body[] = [];
    for (const el of obstacles) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const rect = {
        x: r.left - box.left,
        y: r.top - box.top,
        w: r.width,
        h: r.height,
      };
      const overlapsLetter = this.glyphs.some(
        (g) =>
          g.body.bounds.max.x > rect.x &&
          g.body.bounds.min.x < rect.x + rect.w &&
          g.body.bounds.max.y > rect.y &&
          g.body.bounds.min.y < rect.y + rect.h,
      );
      if (overlapsLetter) continue;
      statics.push(
        Bodies.rectangle(
          rect.x + rect.w / 2,
          rect.y + rect.h / 2,
          rect.w,
          rect.h,
          {
            isStatic: true,
            restitution: PHYS.restitution,
            friction: 0,
          },
        ),
      );
    }

    // Thick walls on the lander bounds so fast letters can't tunnel out.
    const t = PHYS.wall;
    const { width: w, height: h } = this;
    const wall = { isStatic: true, restitution: PHYS.restitution, friction: 0 };
    statics.push(
      Bodies.rectangle(w / 2, -t / 2, w + 2 * t, t, wall),
      Bodies.rectangle(w / 2, h + t / 2, w + 2 * t, t, wall),
      Bodies.rectangle(-t / 2, h / 2, t, h + 2 * t, wall),
      Bodies.rectangle(w + t / 2, h / 2, t, h + 2 * t, wall),
    );

    Composite.add(this.engine.world, [
      ...this.glyphs.map((g) => g.body),
      ...statics,
    ]);
  }

  glyphFor(el: Element | null): Glyph | undefined {
    return el ? this.byEl.get(el) : undefined;
  }

  /** Letter whose body is closest to (x, y), in board coords. */
  nearestGlyph(x: number, y: number): Glyph | undefined {
    let best: Glyph | undefined;
    let bestD = Infinity;
    for (const g of this.glyphs) {
      const d = Math.hypot(g.body.position.x - x, g.body.position.y - y);
      if (d < bestD) {
        bestD = d;
        best = g;
      }
    }
    return best;
  }

  get isResetting() {
    return this.resetting;
  }

  /** Max pull distance in px for this board size. */
  get maxPull() {
    return Math.min(this.width, this.height) * PHYS.maxPull;
  }

  /** Grab a letter: stop it where it is and scale it up. */
  grab(g: Glyph) {
    this.M.Body.setVelocity(g.body, { x: 0, y: 0 });
    this.M.Body.setAngularVelocity(g.body, 0);
    g.scale = PHYS.grabScale;
    this.setMoving(g, true);
    this.syncOne(g);
  }

  release(g: Glyph) {
    g.scale = 1;
    this.syncOne(g);
    // Not shot (a click): drop its layer. A shot keeps it until it sleeps.
    if (g.body.isSleeping) this.setMoving(g, false);
  }

  /** Launch along (dx, dy) with power 0–1. */
  shoot(g: Glyph, dx: number, dy: number, power: number) {
    const len = Math.hypot(dx, dy) || 1;
    const speed = PHYS.maxSpeed * Math.pow(power, PHYS.curve);
    const { Body, Sleeping } = this.M;
    Sleeping.set(g.body, false);
    this.setMoving(g, true);
    Body.setVelocity(g.body, { x: (dx / len) * speed, y: (dy / len) * speed });
    Body.setAngularVelocity(g.body, (Math.random() - 0.5) * 0.06);
    this.start();
  }

  setVisible(visible: boolean) {
    this.visible = visible;
    if (!visible) this.stop();
    else if (this.anyAwake()) this.start();
  }

  /** Tween every letter back to its exact rest pose, then reset bodies. */
  resetAnimated(onDone?: () => void) {
    this.stop();
    this.resetting = true;
    // Only displaced letters tween (and get a layer for it).
    const from = this.glyphs
      .map((g) => ({
        g,
        dx: g.body.position.x - g.x0,
        dy: g.body.position.y - g.y0,
        // Shortest way back: no multi-turn unwinding.
        a: Math.atan2(Math.sin(g.body.angle), Math.cos(g.body.angle)),
      }))
      .filter(({ dx, dy, a }) => dx || dy || a);
    for (const { g } of from) this.setMoving(g, true);
    const p = { t: 0 };
    gsap.to(p, {
      t: 1,
      duration: dur.settle,
      ease: ease.inOut,
      onUpdate: () => {
        const k = 1 - p.t;
        for (const { g, dx, dy, a } of from) {
          g.el.style.transform = `translate(${dx * k}px, ${dy * k}px) rotate(${a * k}rad)`;
        }
      },
      onComplete: () => {
        this.resetBodies();
        this.resetting = false;
        onDone?.();
      },
    });
  }

  /** Remove the world and leave the letters exactly as laid out. */
  destroy() {
    this.stop();
    this.resetBodies();
    this.M.Composite.clear(this.engine.world, false);
    this.M.Engine.clear(this.engine);
  }

  private resetBodies() {
    const { Body } = this.M;
    for (const g of this.glyphs) {
      Body.setPosition(g.body, { x: g.x0, y: g.y0 });
      Body.setAngle(g.body, 0);
      Body.setVelocity(g.body, { x: 0, y: 0 });
      Body.setAngularVelocity(g.body, 0);
      this.M.Sleeping.set(g.body, true);
      g.scale = 1;
      g.el.style.transform = "";
      this.setMoving(g, false);
    }
  }

  private setMoving(g: Glyph, on: boolean) {
    if (g.moving === on) return;
    g.moving = on;
    if (on) g.el.dataset.moving = "";
    else delete g.el.dataset.moving;
  }

  private anyAwake() {
    return this.glyphs.some((g) => !g.body.isSleeping);
  }

  private start() {
    if (this.running || !this.visible || this.resetting) return;
    this.running = true;
    this.acc = 0;
    gsap.ticker.add(this.tick);
  }

  private stop() {
    if (!this.running) return;
    this.running = false;
    gsap.ticker.remove(this.tick);
  }

  private tick = (_time: number, deltaMs: number) => {
    // Fixed 60Hz steps, so 120Hz screens don't run the board at 2x speed.
    this.acc += deltaMs;
    let steps = 0;
    while (this.acc >= PHYS.stepMs && steps < PHYS.maxStepsPerFrame) {
      this.M.Engine.update(this.engine, PHYS.stepMs);
      this.acc -= PHYS.stepMs;
      steps++;
    }
    if (steps === PHYS.maxStepsPerFrame) this.acc = 0;

    this.contain();
    // Write only letters that moved this frame: awake ones, plus a last
    // write for each that just fell asleep (then its layer is dropped,
    // unless it is held).
    let awake = false;
    for (const g of this.glyphs) {
      if (!g.body.isSleeping) {
        awake = true;
        this.setMoving(g, true);
        this.syncOne(g);
      } else if (g.moving && g.scale === 1) {
        this.syncOne(g);
        this.setMoving(g, false);
      }
    }
    if (!awake) this.stop();
  };

  /** Safety net on top of the walls: no letter ever leaves the lander. */
  private contain() {
    const { Body } = this.M;
    for (const { body } of this.glyphs) {
      if (body.isSleeping) continue;
      const { x, y } = body.position;
      const cx = Math.min(Math.max(x, 0), this.width);
      const cy = Math.min(Math.max(y, 0), this.height);
      if (cx !== x || cy !== y) {
        Body.setPosition(body, { x: cx, y: cy });
        Body.setVelocity(body, {
          x: cx !== x ? -body.velocity.x : body.velocity.x,
          y: cy !== y ? -body.velocity.y : body.velocity.y,
        });
      }
    }
  }

  private syncOne(g: Glyph) {
    const dx = g.body.position.x - g.x0;
    const dy = g.body.position.y - g.y0;
    g.el.style.transform = `translate(${dx}px, ${dy}px) rotate(${g.body.angle}rad) scale(${g.scale})`;
  }
}
