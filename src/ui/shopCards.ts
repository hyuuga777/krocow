import { FLAVORS, SPRITE_SHEET, formatMoney } from '../config/products';
import { applySprite, mustEl, prefersReducedMotion } from '../utils/sprite';
import { flyToCart } from '../animations/flyToCart';

export interface CardTilt {
  x: number;
  y: number;
}

export class ShopCardsController {
  readonly shopStageEl = mustEl<HTMLElement>('#shopProducts');
  readonly cardsEl = mustEl<HTMLElement>('#cards');
  private readonly cards: HTMLElement[] = [];
  private readonly packs: HTMLElement[] = [];
  private readonly tilts: CardTilt[] = FLAVORS.map(() => ({ x: 0, y: 0 }));

  constructor(
    onPokeLiveCard: (now: number) => void,
    onAddSingleFlavor: (flavorId: string) => void,
  ) {
    const finePointer = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
    const reduce = prefersReducedMotion();

    FLAVORS.forEach((flavor, idx) => {
      const card = document.createElement('article');
      card.className = 'card fade';
      card.dataset.flavorId = flavor.id;
      card.style.setProperty('--c', flavor.color);
      card.style.transitionDelay = `${idx * 80}ms`;
      card.innerHTML =
        `<h3 class="disp">${flavor.name.replace(' ', '<br>')}</h3>` +
        `<i class="pk spr" aria-hidden="true"></i>` +
        `<span class="card-price">${formatMoney(flavor.singlePriceCents)}</span>` +
        `<button class="add" type="button" aria-label="Adicionar uma barra de ${flavor.name} (${formatMoney(flavor.singlePriceCents)}) ao carrinho">` +
        `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v12M2 8h12" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>` +
        `</button>`;

      const pk = card.querySelector<HTMLElement>('.pk')!;
      applySprite(pk, flavor.barBox, SPRITE_SHEET.barPad);
      this.cardsEl.appendChild(card);
      this.cards.push(card);
      this.packs.push(pk);

      if (finePointer && !reduce) {
        card.addEventListener('pointermove', (e) => {
          const r = card.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5;
          const y = (e.clientY - r.top) / r.height - 0.5;
          this.tilts[idx] = { x, y };
          card.style.transition = 'transform .15s ease-out,box-shadow .5s';
          card.style.transform = `translateY(-8px) rotateX(${-y * 12}deg) rotateY(${x * 12}deg)`;
          card.style.boxShadow = '0 24px 40px -18px rgba(40,30,20,.35)';
        });
        card.addEventListener('pointerleave', () => {
          this.tilts[idx] = { x: 0, y: 0 };
          card.style.transition = '';
          card.style.transform = '';
          card.style.boxShadow = '';
        });
      }

      card.addEventListener('pointerdown', (e) => {
        if (!(e.target as HTMLElement).closest('.add')) {
          card.classList.add('pressed');
        }
      });
      (['pointerup', 'pointercancel', 'pointerleave'] as const).forEach((ev) => {
        card.addEventListener(ev, () => card.classList.remove('pressed'));
      });

      card.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).closest('.add')) return;
        if (card.classList.contains('live')) {
          onPokeLiveCard(performance.now());
          return;
        }
        pk.classList.remove('poke');
        void pk.offsetWidth;
        pk.classList.add('poke');
      });

      const addBtn = card.querySelector<HTMLButtonElement>('.add')!;
      addBtn.addEventListener('click', () => {
        onAddSingleFlavor(flavor.id);
        flyToCart([pk]);
      });
    });
  }

  setLiveFlavor(flavorIdx: number): void {
    this.cards.forEach((card, idx) => card.classList.toggle('live', idx === flavorIdx));
  }

  getCard(flavorIdx: number): HTMLElement {
    return this.cards[flavorIdx];
  }

  getPackEl(flavorIdx: number): HTMLElement {
    return this.packs[flavorIdx];
  }

  getTilt(flavorIdx: number): CardTilt {
    return this.tilts[flavorIdx];
  }

  centerCard(flavorIdx: number): void {
    const card = this.cards[flavorIdx];
    if (!card) return;
    this.cardsEl.scrollTo({
      left: card.offsetLeft - (this.cardsEl.clientWidth - card.offsetWidth) / 2,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  }
}
