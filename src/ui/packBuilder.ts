import { PACK_SLOT_POS, hexToRgb, mod } from '../config/motion';
import {
  DEFAULT_FLAVOR_INDEX,
  FLAVORS,
  PRICING,
  SPRITE_SHEET,
  formatMoney,
} from '../config/products';
import { applySprite, mustEl, prefersReducedMotion } from '../utils/sprite';
import { flyToCart } from '../animations/flyToCart';

export class PackBuilderController {
  readonly rangeEl = mustEl<HTMLElement>('#range');
  readonly glowEl = mustEl<HTMLElement>('#glow');
  readonly thumbsEl = mustEl<HTMLElement>('#thumbs');
  readonly buyBtn = mustEl<HTMLButtonElement>('#buy');
  readonly buyLabelEl = mustEl<HTMLElement>('#buyLabel');
  readonly buyPriceEl = mustEl<HTMLElement>('#buyPrice');

  private readonly pack: (number | null)[] = [null, null, null];
  private readonly slotEls: HTMLElement[] = [];
  private readonly thumbEls: HTMLButtonElement[] = [];
  private packTouched = false;
  private hasAutoSeeded = false;
  private autoSeedTimers: number[] = [];
  private buyTimer = 0;
  private lastPick = DEFAULT_FLAVOR_INDEX;

  private readonly getActiveFlavor: () => number;
  private readonly onAddThreePack: (flavorIds: [string, string, string]) => void;

  constructor(
    getActiveFlavor: () => number,
    onAddThreePack: (flavorIds: [string, string, string]) => void,
  ) {
    this.getActiveFlavor = getActiveFlavor;
    this.onAddThreePack = onAddThreePack;

    this.buyPriceEl.textContent = formatMoney(PRICING.threePackCents);
    this.buildSlots();
    this.buildThumbs();
    this.bindBuy();
    this.observeInitialEntry();
    this.syncPack();
  }

  onHeroFlavorChanged(flavorIdx: number): void {
    if (this.packTouched || !this.hasAutoSeeded) return;
    this.lastPick = flavorIdx;
    this.pack[0] = flavorIdx;
    this.pack[1] = mod(flavorIdx + 1, FLAVORS.length);
    this.pack[2] = mod(flavorIdx + 2, FLAVORS.length);
    this.syncPack();
  }

  private cancelAutoSeed(): void {
    this.autoSeedTimers.forEach((id) => window.clearTimeout(id));
    this.autoSeedTimers = [];
  }

  private buildSlots(): void {
    PACK_SLOT_POS.forEach((pos, slotIdx) => {
      const slot = document.createElement('div');
      slot.className = 'slot';
      slot.style.left = `${pos[0] * 100}%`;
      slot.style.top = `${pos[1] * 100}%`;
      slot.innerHTML =
        `<i class="spr" aria-hidden="true"></i>` +
        `<button type="button" aria-label="Espaço vazio ${slotIdx + 1}">` +
        `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>` +
        `</button>`;

      slot.querySelector<HTMLButtonElement>('button')!.addEventListener('click', () => {
        if (this.pack[slotIdx] == null) return;
        this.cancelAutoSeed();
        this.pack[slotIdx] = null;
        this.packTouched = true;
        this.syncPack();
      });

      this.glowEl.appendChild(slot);
      this.slotEls.push(slot);
    });
  }

  private buildThumbs(): void {
    FLAVORS.forEach((flavor, flavorIdx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'th';
      btn.dataset.flavorId = flavor.id;
      btn.style.setProperty('--c', flavor.color);
      btn.innerHTML =
        `<span class="sq"><i class="spr" aria-hidden="true"></i></span>` +
        `<b>${flavor.name.replace(' ', '<br>')}</b>` +
        `<span class="ck" aria-hidden="true"></span>`;
      btn.setAttribute('aria-label', `Adicionar ${flavor.name} ao pack de 3`);
      applySprite(btn.querySelector<HTMLElement>('i')!, flavor.barBox, SPRITE_SHEET.barPad);
      btn.addEventListener('click', () => this.addFlavorToPack(flavorIdx));
      this.thumbsEl.appendChild(btn);
      this.thumbEls.push(btn);
    });
  }

  private addFlavorToPack(flavorIdx: number): void {
    const openSlot = this.pack.indexOf(null);
    if (openSlot < 0) return;
    this.cancelAutoSeed();
    this.pack[openSlot] = flavorIdx;
    this.lastPick = flavorIdx;
    this.packTouched = true;
    this.syncPack();
  }

  private syncPack(): void {
    this.pack.forEach((flavorIdx, slotIdx) => {
      const slot = this.slotEls[slotIdx];
      slot.classList.toggle('full', flavorIdx != null);
      if (flavorIdx != null) {
        applySprite(
          slot.querySelector<HTMLElement>('i')!,
          FLAVORS[flavorIdx].barBox,
          SPRITE_SHEET.barPad,
        );
      }
      slot
        .querySelector<HTMLButtonElement>('button')!
        .setAttribute(
          'aria-label',
          flavorIdx != null
            ? `Remover ${FLAVORS[flavorIdx].name} do espaço ${slotIdx + 1}`
            : `Espaço vazio ${slotIdx + 1}`,
        );
    });

    this.thumbEls.forEach((thumb, flavorIdx) => {
      const count = this.pack.filter((picked) => picked === flavorIdx).length;
      const ck = thumb.querySelector<HTMLElement>('.ck')!;
      ck.classList.toggle('on', count > 0);
      ck.innerHTML =
        count === 1
          ? '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2 5 8.6l4.6-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
          : count > 1
            ? String(count)
            : '';
    });

    const filled = this.pack.filter((v): v is number => v != null);
    const col = filled.length
      ? FLAVORS[filled.includes(this.lastPick) ? this.lastPick : filled[filled.length - 1]].color
      : '#94bdb4';
    const [r, g, b] = hexToRgb(col);
    if (!prefersReducedMotion()) {
      this.glowEl.animate([{ opacity: 0.55 }, { opacity: 1 }], {
        duration: 600,
        easing: 'ease-out',
      });
    }
    this.glowEl.style.setProperty('--g', `rgba(${r},${g},${b},.72)`);

    const isFull = filled.length === PRICING.threePackSize;
    this.buyBtn.disabled = !isFull;
    this.buyBtn.classList.remove('done');
    this.buyLabelEl.textContent = isFull
      ? 'Adicionar ao carrinho'
      : `Escolha mais ${PRICING.threePackSize - filled.length}`;
  }

  private bindBuy(): void {
    this.buyBtn.addEventListener('click', () => {
      if (this.pack.some((slot) => slot == null)) return;
      const chosenIds = this.pack.map((idx) => FLAVORS[idx as number].id) as [
        string,
        string,
        string,
      ];
      const sources = this.slotEls.map((slot) => slot.querySelector<HTMLElement>('i')!);
      this.onAddThreePack(chosenIds);
      flyToCart(sources);

      const reduce = prefersReducedMotion();
      window.setTimeout(() => {
        this.cancelAutoSeed();
        this.pack.fill(null);
        this.packTouched = true;
        this.syncPack();
        this.buyBtn.classList.add('done');
        this.buyBtn.disabled = true;
        this.buyLabelEl.textContent = 'Adicionado ao carrinho';
        window.clearTimeout(this.buyTimer);
        this.buyTimer = window.setTimeout(() => this.syncPack(), 1600);
      }, reduce ? 0 : 60);
    });
  }

  private observeInitialEntry(): void {
    const observer = new IntersectionObserver(
      (entries, ob) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          ob.disconnect();
          if (this.packTouched) return;
          this.hasAutoSeeded = true;
          const active = this.getActiveFlavor();
          this.lastPick = active;
          const defaults = [
            active,
            mod(active + 1, FLAVORS.length),
            mod(active + 2, FLAVORS.length),
          ];
          const reduce = prefersReducedMotion();
          defaults.forEach((flavIdx, slotIdx) => {
            const timerId = window.setTimeout(
              () => {
                if (this.packTouched) return;
                this.pack[slotIdx] = flavIdx;
                this.syncPack();
              },
              reduce ? 0 : 250 + slotIdx * 160,
            );
            this.autoSeedTimers.push(timerId);
          });
        });
      },
      { threshold: 0.3 },
    );
    observer.observe(this.rangeEl);
  }
}
