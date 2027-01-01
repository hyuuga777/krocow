import { MOBILE_MEDIA_QUERY } from '../config/motion';
import { SPRITE_SHEET, type SpriteBox } from '../config/products';

export function applySprite(el: HTMLElement, box: SpriteBox, pad = 0): void {
  const x = box[0] - pad;
  const y = box[1] - pad;
  const w = box[2] + pad * 2;
  const h = box[3] + pad * 2;
  el.style.backgroundSize = `${(SPRITE_SHEET.width / w) * 100}% ${(SPRITE_SHEET.height / h) * 100}%`;
  el.style.backgroundPosition = `${(x / (SPRITE_SHEET.width - w)) * 100}% ${(y / (SPRITE_SHEET.height - h)) * 100}%`;
}

export function isMobileViewport(): boolean {
  return window.matchMedia(MOBILE_MEDIA_QUERY).matches;
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function mustEl<T extends HTMLElement>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) {
    throw new Error(`Required element missing: ${selector}`);
  }
  return el;
}
