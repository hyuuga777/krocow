import { TIMING } from '../config/motion';
import { mustEl, prefersReducedMotion } from '../utils/sprite';

export class IntroController {
  readonly introEl = mustEl<HTMLElement>('#intro');
  readonly progressEl = mustEl<HTMLElement>('.loading-screen');
  readonly progressTextEl = mustEl<HTMLElement>('#loadingPercent');
  readonly progressBarEl = mustEl<HTMLElement>('#loadingProgress');
  readonly navEl = mustEl<HTMLElement>('#nav');
  readonly ringsEl = mustEl<HTMLElement>('#rings');

  entered = false;
  private readonly onEnterHero: (now: number) => void;
  private startedAt = 0;
  private assetsReady = false;
  private frame = 0;
  private completeTimer = 0;

  constructor(onEnterHero: (now: number) => void) {
    this.onEnterHero = onEnterHero;
  }

  start(): void {
    this.startedAt = performance.now();
    this.frame = window.requestAnimationFrame(this.updateProgress);
  }

  markReady(): void {
    this.assetsReady = true;
  }

  private updateProgress = (now: number): void => {
    if (this.entered) return;

    const elapsed = now - this.startedAt;
    const warmup = Math.min(elapsed / 1500, 1);
    const easedWarmup = 1 - (1 - warmup) ** 2;
    const percent = this.assetsReady
      ? Math.min(100, Math.floor(90 + Math.max(0, elapsed - 1500) / 350 * 10))
      : Math.min(90, Math.floor(easedWarmup * 90));

    this.progressTextEl.textContent = `${percent}%`;
    this.progressEl.setAttribute('aria-valuenow', String(percent));
    this.progressBarEl.style.width = `${percent}%`;

    if (percent >= 100) {
      this.completeTimer = window.setTimeout(this.enterHero, prefersReducedMotion() ? 0 : 180);
      return;
    }

    this.frame = window.requestAnimationFrame(this.updateProgress);
  };

  enterHero = (): void => {
    if (this.entered) return;
    this.entered = true;
    window.cancelAnimationFrame(this.frame);
    window.clearTimeout(this.completeTimer);
    this.introEl.classList.add('gone');
    document.body.classList.remove('locked');
    this.navEl.classList.remove('pre');

    const now = performance.now();
    if (!prefersReducedMotion()) {
      this.navEl.animate(
        [{ transform: 'translateY(-110%)' }, { transform: 'translateY(0)' }],
        { duration: TIMING.enterNav, easing: 'cubic-bezier(.22,.9,.24,1)' },
      );
      this.ringsEl.animate(
        [
          { opacity: 0, transform: 'translate(-50%,-50%) scale(.85)' },
          { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' },
        ],
        { duration: TIMING.enterRings, easing: 'ease-out' },
      );
      ['#play', '#count', '#auto'].forEach((selector, i) => {
        mustEl<HTMLElement>(selector).animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 600,
          delay: 500 + i * 120,
          fill: 'backwards',
        });
      });
    }

    this.onEnterHero(now);
  };
}
