import {
  HERO_BITS,
  HERO_SLOTS,
  TIMING,
  clamp,
  easeGlide,
  easeLand,
  lerp,
  mod,
  type EasingFn,
} from '../config/motion';
import { DEFAULT_FLAVOR_INDEX, FLAVORS, SPRITE_SHEET } from '../config/products';
import { applySprite, isMobileViewport, mustEl, prefersReducedMotion } from '../utils/sprite';
import { fadeSwap, fitTitle, swapText } from './textSwap';
import type { BarScreenState, WebGLBarEngine } from './webglBars';

export interface HeroGeometry {
  u: number;
  sx: number;
  cx: number;
  cy: number;
}

interface ArcTween {
  from: number;
  to: number;
  start: number;
  dur: number;
  ease?: EasingFn;
}

interface RevealState {
  c: string;
  cx: number;
  cy: number;
  R: number;
  start: number;
}

interface DragState {
  id: number;
  x0: number;
  y0: number;
  pos0: number;
  axis: 'none' | 'x' | 'y';
  moved: boolean;
  lx: number;
  lt: number;
  v: number;
}

export function slotAt(k: number): {
  dx: number;
  dy: number;
  h: number;
  rz: number;
  ry: number;
  a: number;
} {
  const a = Math.min(Math.abs(k), 4);
  const i = Math.min(Math.floor(a), 3);
  const t = a - i;
  const s = Math.sign(k) || 1;
  const A = HERO_SLOTS[i];
  const B = HERO_SLOTS[i + 1];
  const interp = (key: keyof typeof A) => A[key] + (B[key] - A[key]) * t;
  return {
    dx: s * interp('dx'),
    dy: interp('dy'),
    h: interp('h'),
    rz: s * interp('rz'),
    ry: s * interp('ry'),
    a,
  };
}

export class HeroArcController {
  readonly heroEl = mustEl<HTMLElement>('#flavors');
  readonly arcEl = mustEl<HTMLElement>('#arc');
  readonly revealEl = mustEl<HTMLElement>('#reveal');
  readonly titleEl = mustEl<HTMLElement>('#title');
  readonly countEl = mustEl<HTMLElement>('#count');
  readonly playBtn = mustEl<HTMLButtonElement>('#play');
  readonly autoBtn = mustEl<HTMLButtonElement>('#auto');
  readonly bitsEl = mustEl<HTMLElement>('#bits');

  pos = DEFAULT_FLAVOR_INDEX;
  target = DEFAULT_FLAVOR_INDEX;
  geo: HeroGeometry = { u: 1, sx: 1, cx: 720, cy: 450 };

  private tween: ArcTween | null = null;
  private revealState: RevealState | null = null;
  private revealTimer = 0;
  private drag: DragState | null = null;
  private autoplay = !prefersReducedMotion();
  private lastInteract = 0;
  private bitEls: HTMLElement[] = [];
  private readonly engine: WebGLBarEngine;
  private readonly onFlavorChange: (flavorIdx: number) => void;
  private readonly isOverlayOpen: () => boolean;

  constructor(
    engine: WebGLBarEngine,
    onFlavorChange: (flavorIdx: number) => void,
    isOverlayOpen: () => boolean,
  ) {
    this.engine = engine;
    this.onFlavorChange = onFlavorChange;
    this.isOverlayOpen = isOverlayOpen;

    this.createBits();
    this.bindEvents();
    this.syncAutoButton();
  }

  getActiveFlavorIndex(): number {
    return mod(Math.round(this.target), FLAVORS.length);
  }

  measure(): void {
    const vw = window.innerWidth;
    const vh = this.heroEl.clientHeight;
    const mobile = isMobileViewport();
    const u = mobile ? Math.min(vw / 560, vh / 980) : Math.min(vw / 1440, vh / 900);
    this.geo = {
      u,
      sx: mobile ? 1.02 : 1,
      cx: vw / 2,
      cy: mobile ? vh * 0.4 : vh / 2 - 78 * u,
    };
    this.placeBits();
    fitTitle(this.titleEl, this.heroEl, FLAVORS[this.getActiveFlavorIndex()].name);
  }

  heroState(j: number, now: number, top: number): BarScreenState {
    const reduce = prefersReducedMotion();
    const k = j - this.pos;
    const s = slotAt(k);
    const u = this.geo.u;
    const bob = reduce ? 0 : Math.sin((now / 4600) * Math.PI * 2 + j * 1.37);
    return {
      x: this.geo.cx + s.dx * u * this.geo.sx,
      y: top + this.geo.cy + s.dy * u - (bob * 0.5 + 0.5) * 9 * u,
      h: s.h * u,
      rz: s.rz + bob * 0.4,
      ry: s.ry,
      z: -s.a * 34 * u,
      op: s.a <= 3.3 ? 1 : Math.max(0, 1 - (s.a - 3.3) / 0.6),
    };
  }

  setFlavorColor(color: string): void {
    document.documentElement.style.setProperty('--flav', color);
    const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (themeMeta) themeMeta.content = color;
  }

  initDefaultDisplay(): void {
    const idx = DEFAULT_FLAVOR_INDEX;
    this.setFlavorColor(FLAVORS[idx].color);
    swapText(this.titleEl, FLAVORS[idx].name.toUpperCase(), 1, true);
    this.countEl.textContent = String(idx + 1).padStart(2, '0');
    fitTitle(this.titleEl, this.heroEl, FLAVORS[idx].name);
  }

  startEntrance(now: number): void {
    const reduce = prefersReducedMotion();
    this.lastInteract = now + TIMING.enterBars;
    if (reduce) {
      this.goTo(DEFAULT_FLAVOR_INDEX, 0, true);
      this.driftBits();
      return;
    }
    this.pos = -2.6;
    this.target = DEFAULT_FLAVOR_INDEX;
    this.tween = {
      from: -2.6,
      to: DEFAULT_FLAVOR_INDEX,
      start: now,
      dur: TIMING.enterBars,
      ease: easeLand,
    };
    this.driftBits();
  }

  goTo(to: number, dur?: number, quiet = false): void {
    const reduce = prefersReducedMotion();
    const from = this.pos;
    const steps = Math.abs(to - from);
    const finalDur =
      dur ?? (reduce ? 0 : TIMING.slide + Math.max(0, Math.round(steps) - 1) * TIMING.slideExtra);
    const prevF = mod(Math.round(this.target), FLAVORS.length);
    this.target = to;
    const f = mod(to, FLAVORS.length);
    if (f !== prevF || quiet) {
      this.handleFlavorSelected(f, to > from ? 1 : -1, finalDur, quiet);
    }
    if (!finalDur) {
      this.pos = to;
      this.tween = null;
      return;
    }
    this.tween = { from, to, start: performance.now(), dur: finalDur };
    this.lastInteract = performance.now();
  }

  step(now: number, entered: boolean): void {
    this.stepReveal(now);

    if (this.tween) {
      const t = clamp((now - this.tween.start) / this.tween.dur);
      this.pos = lerp(this.tween.from, this.tween.to, (this.tween.ease ?? easeGlide)(t));
      if (t >= 1) this.tween = null;
    }

    const hr = this.heroEl.getBoundingClientRect();
    if (
      this.autoplay &&
      entered &&
      !this.tween &&
      !this.drag &&
      !document.hidden &&
      !this.isOverlayOpen() &&
      hr.bottom > window.innerHeight * 0.6 &&
      now - this.lastInteract > TIMING.autoplay
    ) {
      this.goTo(this.target + 1);
    }
  }

  private drawReveal(progress: number): void {
    if (!this.revealState) return;
    const r = this.revealState.R * progress;
    const f = Math.max(60, r * 0.35);
    const mask = `radial-gradient(circle at ${this.revealState.cx}px ${this.revealState.cy}px, #000 ${Math.max(0, r - f)}px, transparent ${r}px)`;
    this.revealEl.style.webkitMaskImage = mask;
    this.revealEl.style.maskImage = mask;
  }

  private finishReveal(): void {
    if (!this.revealState) return;
    this.setFlavorColor(this.revealState.c);
    this.revealEl.style.setProperty('--rv', 'transparent');
    this.revealEl.style.webkitMaskImage = 'none';
    this.revealEl.style.maskImage = 'none';
    this.revealState = null;
  }

  private revealTo(color: string): void {
    if (this.revealState) this.finishReveal();
    const { cx, cy } = this.geo;
    const w = this.heroEl.clientWidth;
    const h = this.heroEl.clientHeight;
    this.revealState = {
      c: color,
      cx,
      cy,
      R: Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) * 1.45,
      start: performance.now(),
    };
    this.revealEl.style.setProperty('--rv', color);
    this.drawReveal(0);
  }

  private stepReveal(now: number): void {
    if (!this.revealState) return;
    const t = clamp((now - this.revealState.start) / TIMING.reveal);
    this.drawReveal(easeGlide(t));
    if (t >= 1) this.finishReveal();
  }

  private handleFlavorSelected(f: number, dir: number, dur: number, quiet: boolean): void {
    const reduce = prefersReducedMotion();
    const flavor = FLAVORS[f];
    window.setTimeout(
      () => fitTitle(this.titleEl, this.heroEl, flavor.name),
      quiet || reduce ? 0 : dur * TIMING.revealAt,
    );
    window.clearTimeout(this.revealTimer);
    const at = dur * TIMING.revealAt;

    if (quiet || reduce) {
      this.setFlavorColor(flavor.color);
      swapText(this.titleEl, flavor.name.toUpperCase(), dir, true);
      this.countEl.textContent = String(f + 1).padStart(2, '0');
    } else {
      this.revealTimer = window.setTimeout(() => {
        this.revealTo(flavor.color);
        swapText(this.titleEl, flavor.name.toUpperCase(), dir);
        fadeSwap(
          this.countEl,
          String(f + 1).padStart(2, '0'),
          TIMING.countOut,
          TIMING.countGap,
          TIMING.countIn,
        );
      }, at);
    }

    this.onFlavorChange(f);
  }

  private createBits(): void {
    this.bitEls = HERO_BITS.map((b) => {
      const el = document.createElement('i');
      el.className = 'bit spr';
      applySprite(el, SPRITE_SHEET.bitBoxes[b.f], SPRITE_SHEET.bitPad);
      this.bitsEl.appendChild(el);
      return el;
    });
  }

  private placeBits(): void {
    const vw = window.innerWidth;
    const vh = this.heroEl.clientHeight;
    const mobile = isMobileViewport();
    HERO_BITS.forEach((b, i) => {
      const el = this.bitEls[i];
      const s = b.s * this.geo.u * (mobile ? 1.3 : 1);
      const box = SPRITE_SHEET.bitBoxes[b.f];
      el.style.width = `${s}px`;
      el.style.height = `${(s * box[3]) / box[2]}px`;
      el.style.left = `${b.x * vw - s / 2}px`;
      el.style.top = `${b.y * vh - s / 2}px`;
      el.style.transform = `rotate(${b.r}deg)`;
      el.style.display = mobile && (i === 1 || i === 3 || i === 4) ? 'none' : '';
    });
  }

  private driftBits(): void {
    if (prefersReducedMotion()) {
      this.bitEls.forEach((el) => {
        el.style.opacity = '0.55';
      });
      return;
    }
    this.bitEls.forEach((el, i) => {
      el.animate([{ opacity: 0 }, { opacity: 0.6 }], {
        duration: 900,
        delay: 300 + i * 90,
        fill: 'forwards',
      });
      el.animate(
        [
          { translate: '0 0', rotate: '0deg' },
          {
            translate: `${i % 2 ? 14 : -12}px ${-22 - i * 3}px`,
            rotate: `${i % 2 ? 10 : -12}deg`,
          },
          { translate: '0 0', rotate: '0deg' },
        ],
        {
          duration: 7000 + i * 900,
          iterations: Infinity,
          easing: 'ease-in-out',
          composite: 'add',
        },
      );
    });
  }

  private syncAutoButton(): void {
    this.autoBtn.classList.toggle('off', !this.autoplay);
    this.autoBtn.setAttribute('aria-pressed', String(this.autoplay));
  }

  private clickAt(e: PointerEvent): void {
    const bar = this.engine.hitBar(e);
    if (!bar || bar.j == null) return;
    const k = Math.round(bar.j - this.target);
    if (k) this.goTo(this.target + k);
  }

  private endDrag(e: PointerEvent, cancel: boolean): void {
    if (!this.drag || e.pointerId !== this.drag.id) return;
    const d = this.drag;
    this.drag = null;
    document.body.classList.remove('dragging');

    // Vertical touch scroll was detected — never treat as tap or drag
    if (d.axis === 'y') return;

    if (!d.moved) {
      if (!cancel) this.clickAt(e);
      return;
    }
    if (cancel && Math.abs(this.pos - Math.round(this.pos)) < 0.02) return;
    const to = Math.round(this.pos + clamp(d.v * 220, -2, 2));
    const reduce = prefersReducedMotion();
    this.goTo(
      to,
      reduce ? 0 : Math.max(380, TIMING.slide * Math.min(1, Math.abs(to - this.pos) + 0.35)),
    );
  }

  private bindEvents(): void {
    this.arcEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || this.isOverlayOpen()) return;
      this.drag = {
        id: e.pointerId,
        x0: e.clientX,
        y0: e.clientY,
        pos0: this.pos,
        axis: 'none',
        moved: false,
        lx: e.clientX,
        lt: performance.now(),
        v: 0,
      };
    });

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse' && !this.drag && !this.isOverlayOpen()) {
        this.arcEl.style.cursor = this.engine.hitBar(e) ? 'pointer' : 'grab';
      }
      if (!this.drag || e.pointerId !== this.drag.id) return;

      const dx = e.clientX - this.drag.x0;
      const dy = e.clientY - this.drag.y0;

      // Disambiguate vertical touch scrolling from horizontal carousel dragging
      if (this.drag.axis === 'none') {
        if (Math.hypot(dx, dy) < 8) return;
        if (e.pointerType !== 'mouse' && Math.abs(dy) > Math.abs(dx) * 1.1) {
          this.drag.axis = 'y';
          return;
        }
        if (Math.abs(dx) >= 6) {
          this.drag.axis = 'x';
          this.drag.moved = true;
          this.tween = null;
          this.drag.pos0 = this.pos;
          this.drag.x0 = e.clientX;
          try {
            this.arcEl.setPointerCapture(e.pointerId);
          } catch {
            // Pointer capture may fail if already released
          }
          document.body.classList.add('dragging');
        }
      }

      if (this.drag.axis !== 'x' || !this.drag.moved) return;
      const slotPx = 245 * this.geo.u * this.geo.sx;
      const now = performance.now();
      this.pos = this.drag.pos0 - (e.clientX - this.drag.x0) / slotPx;
      this.drag.v = lerp(
        this.drag.v,
        -(e.clientX - this.drag.lx) / slotPx / Math.max(1, now - this.drag.lt),
        0.4,
      );
      this.drag.lx = e.clientX;
      this.drag.lt = now;
      this.lastInteract = now;
    });

    window.addEventListener('pointerup', (e) => this.endDrag(e, false));
    window.addEventListener('pointercancel', (e) => this.endDrag(e, true));

    this.playBtn.addEventListener('click', () => this.goTo(this.target + 1));

    this.autoBtn.addEventListener('click', () => {
      this.autoplay = !this.autoplay;
      this.lastInteract = performance.now();
      this.syncAutoButton();
    });

    window.addEventListener('keydown', (e) => {
      if (this.isOverlayOpen() || document.body.classList.contains('locked')) return;
      if (this.heroEl.getBoundingClientRect().bottom < window.innerHeight * 0.5) return;
      if (e.key === 'ArrowRight') this.goTo(this.target + 1);
      if (e.key === 'ArrowLeft') this.goTo(this.target - 1);
    });
  }
}
