import {
  STEP_ANGLES,
  STEP_SPAN,
  STORM_AT,
  TIMING,
  clamp,
  easeSine,
  lerp,
} from '../config/motion';
import { FLAVORS, INSIDE_STEPS, SPRITE_SHEET } from '../config/products';
import { applySprite, isMobileViewport, mustEl, prefersReducedMotion } from '../utils/sprite';
import { fadeSwap } from './textSwap';

interface StormParticle {
  el: HTMLElement;
  a: number;
  ph: number;
  spin: number;
  size: number;
  own: boolean;
  alt: number;
}

const STORM_COUNT = 20;

export class InsideStoryController {
  readonly insideEl = mustEl<HTMLElement>('#inside');
  readonly inFrontEl = mustEl<HTMLElement>('#inFront');
  readonly inBarBox = mustEl<HTMLElement>('#inBar');
  readonly inDarkEl = mustEl<HTMLElement>('#inDark');
  readonly inFrameEl = mustEl<HTMLElement>('#inFrame');
  readonly inFrame2El = mustEl<HTMLElement>('#inFrame2');
  readonly inHeadEl = mustEl<HTMLElement>('#inHead');
  readonly inNumEl = mustEl<HTMLElement>('#inNum');
  readonly inCapEl = mustEl<HTMLElement>('#inCap');
  readonly stormEl = mustEl<HTMLElement>('#storm');
  readonly inIcons: HTMLButtonElement[];

  private step = -1;
  private spin = { from: 0, to: 0, start: 0, dur: 0 };
  private stepTimer = 0;
  private stormParticles: StormParticle[] = [];
  private stormFlavor = -1;
  private readonly getActiveFlavor: () => number;
  private readonly onBeforeScrollJump: () => void;

  constructor(getActiveFlavor: () => number, onBeforeScrollJump: () => void) {
    this.getActiveFlavor = getActiveFlavor;
    this.onBeforeScrollJump = onBeforeScrollJump;
    this.inIcons = [...mustEl<HTMLElement>('#inIcons').children] as HTMLButtonElement[];
    this.createStormParticles();
    this.bindStepButtons();
    this.setStep(0, true);
  }

  fit(): void {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const mobile = isMobileViewport();
    const k = mobile ? Math.min(vw / 390, vh / 780) : Math.min(vw / 1440, vh / 900);
    this.inFrameEl.style.setProperty('--k', String(k));
    this.inFrame2El.style.setProperty('--k', String(k));
  }

  headHtml(stepIdx: number): string {
    const lines = INSIDE_STEPS[stepIdx].heading ?? FLAVORS[this.getActiveFlavor()].name.split(' ');
    const long = Math.max(...lines.map((l) => l.length)) > 9;
    return `<span style="font-size:${long ? '.72em' : '1em'}">${lines
      .map((s) => s.toUpperCase())
      .join('<br>')}</span>`;
  }

  refreshFlavorStepHeading(): void {
    if (this.step === 3) {
      fadeSwap(this.inHeadEl, this.headHtml(3), TIMING.textOut, 0, TIMING.textIn);
    }
  }

  spinNow(now: number): number {
    if (!this.spin.dur) return this.spin.to;
    const t = clamp((now - this.spin.start) / this.spin.dur);
    return lerp(this.spin.from, this.spin.to, easeSine(t));
  }

  setStep(i: number, instant = false): void {
    if (i === this.step) return;
    const reduce = prefersReducedMotion();
    const now = performance.now();
    this.step = i;
    const from = this.spinNow(now);
    const to = STEP_ANGLES[i];
    const dur = instant || reduce ? 0 : TIMING.halfTurn * clamp(Math.abs(to - from) / 180, 0.4, 2);
    this.spin = { from, to, start: now, dur };

    const textAt = Math.min(dur, TIMING.halfTurn) * TIMING.textOutAt;
    const num = String(i + 1).padStart(2, '0');
    if (!dur) {
      this.inHeadEl.innerHTML = this.headHtml(i);
      this.inNumEl.textContent = num;
      this.inCapEl.innerHTML = INSIDE_STEPS[i].captionHtml;
    } else {
      window.clearTimeout(this.stepTimer);
      this.stepTimer = window.setTimeout(() => {
        fadeSwap(this.inHeadEl, this.headHtml(i), TIMING.textOut, 40, TIMING.textIn);
        fadeSwap(this.inNumEl, num, TIMING.textOut, 40, TIMING.textIn);
        fadeSwap(this.inCapEl, INSIDE_STEPS[i].captionHtml, TIMING.textOut, 40, TIMING.textIn);
      }, textAt);
    }

    this.inIcons.forEach((btn, idx) => btn.classList.toggle('on', idx === i));
  }

  updateScroll(): { ir: DOMRect; p: number; q: number } {
    const ir = this.insideEl.getBoundingClientRect();
    const vh = window.innerHeight;
    const span = Math.max(1, this.insideEl.offsetHeight - vh);
    const p = clamp(-ir.top / span);
    this.setStep(Math.min(3, Math.floor(Math.min(p, STORM_AT - 0.001) / STEP_SPAN)));
    const q = clamp((p - STORM_AT) / (1 - STORM_AT));

    const pinY = ir.top > 0 ? ir.top : ir.bottom < vh ? ir.bottom - vh : 0;
    const inView = ir.top < vh && ir.bottom > 0;
    this.inFrontEl.classList.toggle('vis', inView);

    if (inView) {
      this.inFrontEl.style.transform = `translateY(${pinY}px)`;
      this.inFrame2El.style.opacity = String(1 - clamp(q * 4));
      this.inDarkEl.style.opacity = String(clamp(q * 3.5) * 0.42);
      if (q > 0.02) {
        this.inNumEl.getAnimations().forEach((anim) => anim.cancel());
      }
      this.inNumEl.style.opacity = String(1 - clamp(q * 4));
      this.drawStorm(q);
    }

    return { ir, p, q };
  }

  private createStormParticles(): void {
    for (let i = 0; i < STORM_COUNT; i++) {
      const el = document.createElement('i');
      el.className = 'spr';
      this.stormEl.appendChild(el);
      let s = i * 7919 + 17;
      const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      this.stormParticles.push({
        el,
        a: rnd() * Math.PI * 2,
        ph: i / STORM_COUNT + rnd() * 0.03,
        spin: (rnd() - 0.5) * 720,
        size: 0.7 + rnd() * 0.7,
        own: rnd() < 0.7,
        alt: Math.floor(rnd() * FLAVORS.length),
      });
    }
  }

  private drawStorm(q: number): void {
    const reduce = prefersReducedMotion();
    const f = this.getActiveFlavor();
    if (f !== this.stormFlavor) {
      this.stormFlavor = f;
      this.stormParticles.forEach((p) => {
        const bitIdx = p.own ? FLAVORS[f].bitIndex : p.alt;
        applySprite(p.el, SPRITE_SHEET.bitBoxes[bitIdx], SPRITE_SHEET.bitPad);
      });
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const R = Math.hypot(vw, vh) * 0.55;
    const base = Math.min(vw, vh) * 0.085;
    const fade = clamp(q * 5) * clamp((1 - q) * 6);

    this.stormParticles.forEach((p) => {
      if (reduce || q <= 0 || q >= 1) {
        p.el.style.opacity = '0';
        return;
      }
      const s = clamp((q - p.ph * 0.45) / 0.55);
      if (s <= 0 || s >= 1) {
        p.el.style.opacity = '0';
        return;
      }
      const rad = (0.06 + Math.pow(s, 1.5) * 0.95) * R;
      const sc = (0.2 + s * 1.7) * p.size;
      const x = vw / 2 + Math.cos(p.a) * rad;
      const y = vh / 2 + Math.sin(p.a) * rad * 0.8;
      p.el.style.width = `${base}px`;
      p.el.style.height = `${base}px`;
      p.el.style.transform = `translate(${x - base / 2}px,${y - base / 2}px) scale(${sc}) rotate(${p.spin * s}deg)`;
      p.el.style.opacity = String(Math.sin(s * Math.PI) * fade);
    });
  }

  private bindStepButtons(): void {
    this.inIcons.forEach((btn, i) => {
      btn.addEventListener('click', () => {
        this.onBeforeScrollJump();
        const span = this.insideEl.offsetHeight - window.innerHeight;
        window.scrollTo({
          top: this.insideEl.offsetTop + span * (i + 0.5) * STEP_SPAN,
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        });
      });
    });
  }
}
