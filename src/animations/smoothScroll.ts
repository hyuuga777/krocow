import { clamp } from '../config/motion';
import { prefersReducedMotion } from '../utils/sprite';

export class SmoothScrollController {
  private target = 0;
  private current = 0;
  private active = false;
  private readonly enabled: boolean;

  constructor() {
    this.enabled =
      !prefersReducedMotion() &&
      window.matchMedia('(hover:hover) and (pointer:fine)').matches;

    if (this.enabled) {
      window.addEventListener('wheel', this.onWheel, { passive: false });
      window.addEventListener('keydown', this.cancel, true);
      window.addEventListener('pointerdown', this.cancel, true);
    }
  }

  cancel = (): void => {
    this.active = false;
  };

  step(dt: number): void {
    if (!this.active) return;
    this.current += (this.target - this.current) * (1 - Math.exp(-dt / 120));
    if (Math.abs(this.target - this.current) < 0.5) {
      this.current = this.target;
      this.active = false;
    }
    window.scrollTo(0, this.current);
  }

  private onWheel = (e: WheelEvent): void => {
    if (
      e.ctrlKey ||
      document.body.classList.contains('locked') ||
      document.body.classList.contains('cart-open')
    ) {
      return;
    }
    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest('#cartDrawer')) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;

    e.preventDefault();
    if (!this.active) {
      this.target = window.scrollY;
      this.current = window.scrollY;
    }
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const delta = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? window.innerHeight : 1);
    this.target = clamp(this.target + delta, 0, maxScroll);
    this.active = true;
  };
}
