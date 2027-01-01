import { TIMING, clamp } from '../config/motion';
import { isMobileViewport, prefersReducedMotion } from '../utils/sprite';

let cachedFitCtx: CanvasRenderingContext2D | null | undefined;
function getFitCtx(): CanvasRenderingContext2D | null {
  if (cachedFitCtx === undefined) {
    cachedFitCtx =
      typeof document !== 'undefined'
        ? document.createElement('canvas').getContext('2d')
        : null;
  }
  return cachedFitCtx;
}

export function fitTitle(titleEl: HTMLElement, heroEl: HTMLElement, name: string): void {
  const fitCtx = getFitCtx();
  if (!fitCtx) return;
  fitCtx.font = '400 100px "Archivo Black"';
  const upper = name.toUpperCase();

  if (isMobileViewport()) {
    const base = clamp(window.innerWidth * 0.125, 40, 64);
    const maxWordWidth = Math.max(
      ...upper.split(' ').map((word) => fitCtx.measureText(word).width),
      1,
    );
    titleEl.style.fontSize = `${Math.min(base, ((window.innerWidth - 36) * 100) / maxWordWidth)}px`;
    return;
  }

  const width = Math.max(fitCtx.measureText(upper).width, 1);
  const u = Math.min(window.innerWidth / 1440, heroEl.clientHeight / 900);
  titleEl.style.fontSize = `${Math.min(96 * u, (760 * u * 100) / width)}px`;
}

export function swapText(
  el: HTMLElement,
  lines: string | readonly string[],
  dir = 1,
  instant = false,
): void {
  const reduce = prefersReducedMotion();
  const list: readonly string[] = typeof lines === 'string' ? [lines] : lines;
  let wrap = el.querySelector<HTMLSpanElement>('.swap');
  if (!wrap) {
    wrap = document.createElement('span');
    wrap.className = 'swap';
    el.appendChild(wrap);
  }
  const old = [...wrap.querySelectorAll<HTMLSpanElement>('.ln:not(.out)')];
  const fresh = document.createElement('span');
  fresh.className = 'ln';
  fresh.innerHTML = list
    .map((line) =>
      line
        .split(' ')
        .map(
          (word) =>
            `<span style="display:inline-block;white-space:nowrap">${[...word]
              .map((ch) => `<span class="c">${ch}</span>`)
              .join('')}</span>`,
        )
        .join(' '),
    )
    .join('<br>');

  if (instant || reduce || !old.length) {
    wrap.innerHTML = '';
    wrap.appendChild(fresh);
    return;
  }

  old.forEach((o) => {
    o.classList.add('out');
    [...o.querySelectorAll<HTMLElement>('.c')].forEach((c, i) => {
      c.animate(
        [
          { transform: 'translateY(0)', opacity: 1 },
          { transform: `translateY(${-110 * dir}%)`, opacity: 0 },
        ],
        {
          duration: TIMING.titleOut,
          delay: i * TIMING.letterStagger * 0.5,
          easing: 'cubic-bezier(.45,0,.75,.3)',
          fill: 'forwards',
        },
      );
    });
    window.setTimeout(() => o.remove(), TIMING.titleOut + 500);
  });

  wrap.appendChild(fresh);
  [...fresh.querySelectorAll<HTMLElement>('.c')].forEach((c, i) => {
    c.animate(
      [
        { transform: `translateY(${110 * dir}%)`, opacity: 0 },
        { transform: 'translateY(0)', opacity: 1 },
      ],
      {
        duration: TIMING.titleIn,
        delay: 120 + i * TIMING.letterStagger,
        easing: 'cubic-bezier(.22,1,.36,1)',
        fill: 'backwards',
      },
    );
  });
}

type TokenizedElement = HTMLElement & { _swapToken?: number };

export function fadeSwap(
  el: HTMLElement,
  html: string,
  outMs: number,
  gapMs: number,
  inMs: number,
): void {
  const target = el as TokenizedElement;
  const tok = (target._swapToken = (target._swapToken ?? 0) + 1);
  if (prefersReducedMotion()) {
    target.innerHTML = html;
    return;
  }
  target.animate(
    [
      { opacity: 1, translate: '0 0' },
      { opacity: 0, translate: '0 -10px' },
    ],
    {
      duration: outMs,
      easing: 'cubic-bezier(.5,0,.75,0)',
      fill: 'forwards',
    },
  );
  window.setTimeout(() => {
    if (target._swapToken !== tok) return;
    target.innerHTML = html;
    const inAnim = target.animate(
      [
        { opacity: 0, translate: '0 14px' },
        { opacity: 1, translate: '0 0' },
      ],
      {
        duration: inMs,
        easing: 'cubic-bezier(.22,1,.36,1)',
        fill: 'backwards',
      },
    );
    inAnim.onfinish = () => {
      target.getAnimations().forEach((anim) => anim.cancel());
    };
  }, outMs + gapMs);
}
