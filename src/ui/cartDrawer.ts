import {
  BRAND,
  PRICING,
  SPRITE_SHEET,
  formatMoney,
  getFlavorById,
} from '../config/products';
import {
  DemoCartStore,
  getThreePackBreakdown,
  type CartItem,
  type CartSummary,
  type DemoOrderReceipt,
} from '../store/cart';
import { applySprite, mustEl, prefersReducedMotion } from '../utils/sprite';

export class CartDrawerController {
  readonly triggerBtn = mustEl<HTMLButtonElement>('#cartBtn');
  readonly badgeEl = mustEl<HTMLElement>('#badge');
  readonly backdropEl = mustEl<HTMLElement>('#cartBackdrop');
  readonly drawerEl = mustEl<HTMLElement>('#cartDrawer');
  readonly closeBtn = mustEl<HTMLButtonElement>('#cartClose');
  readonly metaEl = mustEl<HTMLElement>('#cartMeta');
  readonly bodyEl = mustEl<HTMLElement>('#cartBody');
  readonly footEl = mustEl<HTMLElement>('#cartFoot');

  private readonly store: DemoCartStore;
  private readonly onNavigateSection: (sectionId: string) => void;
  private openState = false;
  private lastBadgeCount = 0;
  private lastReceipt: DemoOrderReceipt | null = null;

  constructor(store: DemoCartStore, onNavigateSection: (sectionId: string) => void) {
    this.store = store;
    this.onNavigateSection = onNavigateSection;

    this.bindEvents();
    this.store.subscribe((summary) => this.render(summary));
  }

  get isOpen(): boolean {
    return this.openState;
  }

  open(): void {
    if (this.openState) return;
    this.openState = true;
    document.body.classList.add('cart-open');
    this.backdropEl.classList.add('open');
    this.drawerEl.classList.add('open');
    this.backdropEl.setAttribute('aria-hidden', 'false');
    this.drawerEl.setAttribute('aria-hidden', 'false');
    this.triggerBtn.setAttribute('aria-expanded', 'true');
    this.closeBtn.focus();
  }

  close(): void {
    if (!this.openState) return;
    this.openState = false;
    document.body.classList.remove('cart-open');
    this.backdropEl.classList.remove('open');
    this.drawerEl.classList.remove('open');
    this.backdropEl.setAttribute('aria-hidden', 'true');
    this.drawerEl.setAttribute('aria-hidden', 'true');
    this.triggerBtn.setAttribute('aria-expanded', 'false');
    this.triggerBtn.focus();
  }

  private bindEvents(): void {
    this.triggerBtn.addEventListener('click', () => {
      if (this.openState) this.close();
      else this.open();
    });
    this.closeBtn.addEventListener('click', () => this.close());
    this.backdropEl.addEventListener('click', () => this.close());

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.openState) {
        e.preventDefault();
        this.close();
      }
    });
  }

  private render(summary: CartSummary): void {
    // Badge sync + subtle pop animation when count increases
    this.badgeEl.textContent = String(summary.totalItems);
    this.badgeEl.classList.toggle('on', summary.totalItems > 0);
    if (summary.totalItems > this.lastBadgeCount && !prefersReducedMotion()) {
      this.badgeEl.animate(
        [{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }],
        { duration: 350, easing: 'cubic-bezier(.22,.9,.24,1)' },
      );
    }
    this.lastBadgeCount = summary.totalItems;

    // Clear receipt once new items are added
    if (summary.totalItems > 0 && this.lastReceipt) {
      this.lastReceipt = null;
    }

    const itemWord = summary.totalItems === 1 ? 'item' : 'itens';
    const barWord = summary.totalBars === 1 ? 'barra' : 'barras';
    this.metaEl.textContent = `${summary.totalItems} ${itemWord} · ${summary.totalBars} ${barWord}`;

    this.bodyEl.innerHTML = '';
    this.footEl.innerHTML = '';

    if (this.lastReceipt && summary.totalItems === 0) {
      this.renderReceipt(this.lastReceipt);
      return;
    }

    if (summary.totalItems === 0) {
      this.renderEmptyState();
      return;
    }

    for (const item of summary.items) {
      this.bodyEl.appendChild(this.createItemRow(item));
    }

    this.renderFooter(summary);
  }

  private renderEmptyState(): void {
    const empty = document.createElement('div');
    empty.className = 'cart-empty';
    empty.innerHTML =
      `<h3 class="disp">Sua sacola está vazia</h3>` +
      `<p>Adicione barras avulsas na loja ou combine três sabores para economizar ${formatMoney(PRICING.threePackSavingsCents)} por pack de 3.</p>` +
      `<div class="cart-empty-acts">` +
      `<button type="button" class="cart-btn-secondary" data-jump="shop">Ver barras avulsas</button>` +
      `<button type="button" class="cart-btn-primary" data-jump="range">Montar pack de 3</button>` +
      `</div>`;

    empty.querySelectorAll<HTMLButtonElement>('[data-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.jump;
        this.close();
        if (target) this.onNavigateSection(target);
      });
    });

    this.bodyEl.appendChild(empty);
  }

  private renderReceipt(receipt: DemoOrderReceipt): void {
    const card = document.createElement('div');
    card.className = 'cart-receipt';

    const linesHtml = receipt.items
      .map((item) => {
        if (item.kind === 'single') {
          const flavor = getFlavorById(item.flavorId);
          const name = flavor ? flavor.name : item.flavorId;
          const total = formatMoney(
            (flavor?.singlePriceCents ?? PRICING.singleBagCents) * item.quantity,
          );
          return `<div class="cart-row"><span>${item.quantity}× ${name} (Barra avulsa)</span><span class="mono">${total}</span></div>`;
        }
        const mix = getThreePackBreakdown(item.flavorIds)
          .map((e) => (e.count > 1 ? `${e.count}× ${e.flavor.name}` : e.flavor.name))
          .join(', ');
        const total = formatMoney(PRICING.threePackCents * item.quantity);
        return `<div class="cart-row"><span>${item.quantity}× Pack de 3 (${mix})</span><span class="mono">${total}</span></div>`;
      })
      .join('');

    card.innerHTML =
      `<span class="cart-receipt-badge mono">Pedido demo concluído</span>` +
      `<h3 class="disp">Pedido ${receipt.reference}</h3>` +
      `<p>${BRAND.demoCheckoutDisclaimer}</p>` +
      `<div class="cart-receipt-list">${linesHtml}</div>` +
      `<div class="cart-totals">` +
      `<div class="cart-row"><span>Total de barras</span><span class="mono">${receipt.totalBars}</span></div>` +
      (receipt.discountCents > 0
        ? `<div class="cart-row save"><span>Economia no pack de 3</span><span class="mono">-${formatMoney(receipt.discountCents)}</span></div>`
        : '') +
      `<div class="cart-row total"><span>Total demo</span><span class="mono">${formatMoney(receipt.totalCents)}</span></div>` +
      `</div>` +
      `<button type="button" class="cart-btn-primary" id="cartKeepShopping">Continuar explorando sabores</button>`;

    card.querySelector<HTMLButtonElement>('#cartKeepShopping')!.addEventListener('click', () => {
      this.lastReceipt = null;
      this.render(this.store.getSummary());
      this.close();
    });

    this.bodyEl.appendChild(card);
  }

  private createItemRow(item: CartItem): HTMLElement {
    const row = document.createElement('article');
    row.className = 'cart-item';
    row.dataset.itemKey = item.key;

    const thumb = document.createElement('div');
    if (item.kind === 'single') {
      const flavor = getFlavorById(item.flavorId)!;
      thumb.className = 'cart-thumb single';
      thumb.style.setProperty('--item-c', flavor.color);
      const spriteEl = document.createElement('i');
      spriteEl.className = 'spr';
      spriteEl.setAttribute('aria-hidden', 'true');
      applySprite(spriteEl, flavor.barBox, SPRITE_SHEET.barPad);
      thumb.appendChild(spriteEl);

      const lineCents = flavor.singlePriceCents * item.quantity;
      const info = document.createElement('div');
      info.className = 'cart-item-info';
      info.innerHTML =
        `<div class="cart-item-top">` +
        `<div>` +
        `<div class="cart-item-title">${flavor.name}</div>` +
        `<div class="cart-item-kind mono">Barra avulsa · ${formatMoney(flavor.singlePriceCents)}</div>` +
        `</div>` +
        `<button type="button" class="cart-remove mono" aria-label="Remover ${flavor.name}">Remover</button>` +
        `</div>` +
        `<div class="cart-item-bot">` +
        `<div class="cart-qty">` +
        `<button type="button" data-act="dec" aria-label="Diminuir quantidade de ${flavor.name}">−</button>` +
        `<span class="mono" aria-live="polite">${item.quantity}</span>` +
        `<button type="button" data-act="inc" aria-label="Aumentar quantidade de ${flavor.name}">+</button>` +
        `</div>` +
        `<div class="cart-line-price mono">${formatMoney(lineCents)}</div>` +
        `</div>`;

      this.bindRowControls(info, item.key);
      row.append(thumb, info);
      return row;
    }

    // Custom 3-pack row
    thumb.className = 'cart-thumb pack3';
    item.flavorIds.forEach((fid) => {
      const flavor = getFlavorById(fid);
      if (!flavor) return;
      const spriteEl = document.createElement('i');
      spriteEl.className = 'spr';
      spriteEl.setAttribute('aria-hidden', 'true');
      applySprite(spriteEl, flavor.barBox, SPRITE_SHEET.barPad);
      thumb.appendChild(spriteEl);
    });

    const breakdown = getThreePackBreakdown(item.flavorIds);
    const pillsHtml = breakdown
      .map(
        ({ flavor, count }) =>
          `<span class="cart-pill-flav">` +
          `<span class="cart-pill-dot" style="--dot-c:${flavor.color}"></span>` +
          `${count > 1 ? `${count}× ` : ''}${flavor.name}` +
          `</span>`,
      )
      .join('');

    const lineCents = PRICING.threePackCents * item.quantity;
    const regularCents = PRICING.threePackRegularCents * item.quantity;
    const saveCents = PRICING.threePackSavingsCents * item.quantity;

    const info = document.createElement('div');
    info.className = 'cart-item-info';
    info.innerHTML =
      `<div class="cart-item-top">` +
      `<div>` +
      `<div class="cart-item-title">Pack de 3 Personalizado</div>` +
      `<div class="cart-item-kind mono">3 barras · ${formatMoney(PRICING.threePackCents)} cada</div>` +
      `</div>` +
      `<button type="button" class="cart-remove mono" aria-label="Remover Pack de 3 Personalizado">Remover</button>` +
      `</div>` +
      `<div class="cart-item-mix">${pillsHtml}</div>` +
      `<div class="cart-item-bot">` +
      `<div class="cart-qty">` +
      `<button type="button" data-act="dec" aria-label="Diminuir quantidade do Pack de 3 Personalizado">−</button>` +
      `<span class="mono" aria-live="polite">${item.quantity}</span>` +
      `<button type="button" data-act="inc" aria-label="Aumentar quantidade do Pack de 3 Personalizado">+</button>` +
      `</div>` +
      `<div class="cart-line-price mono">` +
      `<span class="cart-line-strike">${formatMoney(regularCents)}</span>` +
      `${formatMoney(lineCents)}` +
      `<span class="cart-line-save">Economize ${formatMoney(saveCents)}</span>` +
      `</div>` +
      `</div>`;

    this.bindRowControls(info, item.key);
    row.append(thumb, info);
    return row;
  }

  private bindRowControls(infoEl: HTMLElement, key: string): void {
    infoEl.querySelector<HTMLButtonElement>('[data-act="inc"]')!.addEventListener('click', () => {
      this.store.increment(key);
    });
    infoEl.querySelector<HTMLButtonElement>('[data-act="dec"]')!.addEventListener('click', () => {
      this.store.decrement(key);
    });
    infoEl.querySelector<HTMLButtonElement>('.cart-remove')!.addEventListener('click', () => {
      this.store.remove(key);
    });
  }

  private renderFooter(summary: CartSummary): void {
    const totals = document.createElement('div');
    totals.className = 'cart-totals';
    totals.innerHTML =
      `<div class="cart-row">` +
      `<span>Preço avulso (${summary.totalBars} ${summary.totalBars === 1 ? 'barra' : 'barras'})</span>` +
      `<span class="mono">${formatMoney(summary.regularSubtotalCents)}</span>` +
      `</div>` +
      (summary.discountCents > 0
        ? `<div class="cart-row save">` +
          `<span>Desconto do pack de 3</span>` +
          `<span class="mono">−${formatMoney(summary.discountCents)}</span>` +
          `</div>`
        : '') +
      `<div class="cart-row total">` +
      `<span>Total demo</span>` +
      `<span class="mono">${formatMoney(summary.totalCents)}</span>` +
      `</div>`;

    const actions = document.createElement('div');
    actions.className = 'cart-actions';
    actions.innerHTML =
      `<button type="button" class="cart-btn-secondary" id="cartClearBtn">Limpar</button>` +
      `<button type="button" class="cart-btn-primary" id="cartCheckoutBtn">Finalizar demo · ${formatMoney(summary.totalCents)}</button>`;

    actions.querySelector<HTMLButtonElement>('#cartClearBtn')!.addEventListener('click', () => {
      this.store.clear();
    });
    actions.querySelector<HTMLButtonElement>('#cartCheckoutBtn')!.addEventListener('click', () => {
      const receipt = this.store.placeDemoOrder();
      if (receipt) {
        this.lastReceipt = receipt;
        this.render(this.store.getSummary());
      }
    });

    this.footEl.append(totals, actions);
  }
}
