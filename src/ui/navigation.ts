import { SECTION_IDS, type SectionId } from '../config/products';
import { mustEl, prefersReducedMotion } from '../utils/sprite';

export class NavigationController {
  readonly navEl = mustEl<HTMLElement>('#nav');
  readonly hlEl = mustEl<HTMLElement>('#hl');
  readonly links: HTMLAnchorElement[];
  private readonly onBeforeJump: () => void;

  constructor(onBeforeJump: () => void) {
    this.onBeforeJump = onBeforeJump;
    this.links = [...document.querySelectorAll<HTMLAnchorElement>('.pill a')];
    this.bindAnchors();
  }

  moveHighlight(anchor: HTMLAnchorElement | undefined): void {
    if (!anchor) return;
    this.hlEl.style.left = `${anchor.offsetLeft}px`;
    this.hlEl.style.width = `${anchor.offsetWidth}px`;
    this.links.forEach((link) => link.classList.toggle('on', link === anchor));
  }

  syncHighlight(): void {
    const active = this.links.find((link) => link.classList.contains('on')) ?? this.links[0];
    this.moveHighlight(active);
  }

  updateFromScroll = (): void => {
    const threshold = window.innerHeight * 0.35;
    let current: SectionId = 'flavors';
    for (const id of SECTION_IDS) {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= threshold) {
        current = id;
      }
    }
    const anchor = this.links.find((link) => link.dataset.s === current);
    if (anchor && !anchor.classList.contains('on')) {
      this.moveHighlight(anchor);
    }
    this.navEl.classList.toggle('dark', current === 'range');
    this.navEl.classList.toggle('light', current === 'shop');
  };

  scrollToSection(sectionId: string): void {
    const target = document.getElementById(sectionId);
    if (!target) return;
    this.onBeforeJump();
    target.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    });
  }

  private bindAnchors(): void {
    const anchors = document.querySelectorAll<HTMLAnchorElement>('header.nav a[href^="#"]');
    anchors.forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const href = anchor.getAttribute('href');
        if (!href || href.length < 2) return;
        const id = href.slice(1);
        if (!document.getElementById(id)) return;
        e.preventDefault();
        this.scrollToSection(id);
      });
    });
  }
}
