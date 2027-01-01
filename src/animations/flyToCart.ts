import { mustEl, prefersReducedMotion } from '../utils/sprite';

export function flyToCart(sources: readonly HTMLElement[], onLand?: () => void): void {
  const bag = mustEl<HTMLElement>('#cartBtn');
  const br = bag.getBoundingClientRect();
  const list = sources.filter((src) => src.getBoundingClientRect().width > 0);

  if (prefersReducedMotion() || !list.length || br.width === 0 || br.height === 0) {
    onLand?.();
    return;
  }

  const tx = br.left + br.width / 2;
  const ty = br.top + br.height / 2;

  list.forEach((src, index) => {
    const r = src.getBoundingClientRect();
    const cs = window.getComputedStyle(src);
    const flyer = document.createElement('i');
    flyer.className = 'spr';
    flyer.style.cssText =
      `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:70;pointer-events:none;` +
      `background-size:${cs.backgroundSize};background-position:${cs.backgroundPosition};` +
      `filter:drop-shadow(0 10px 14px rgba(0,0,0,.25))`;
    document.body.appendChild(flyer);

    const dx = tx - (r.left + r.width / 2);
    const dy = ty - (r.top + r.height / 2);
    const k = Math.min(0.2, 30 / Math.max(r.height, 1));
    const lift = Math.min(160, Math.abs(dy) * 0.35 + 60);

    const anim = flyer.animate(
      [
        { transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1 },
        {
          transform: `translate(${dx * 0.4}px,${dy * 0.4 - lift}px) scale(${0.45 + k}) rotate(-10deg)`,
          opacity: 1,
          offset: 0.45,
        },
        {
          transform: `translate(${dx}px,${dy}px) scale(${k}) rotate(-18deg)`,
          opacity: 0.15,
        },
      ],
      {
        duration: 900,
        delay: index * 120,
        easing: 'cubic-bezier(.5,0,.2,1)',
        fill: 'both',
      },
    );

    anim.onfinish = () => {
      flyer.remove();
      bag.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }],
        { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' },
      );
      if (index === list.length - 1) {
        onLand?.();
      }
    };
  });
}
