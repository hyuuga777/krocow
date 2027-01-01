import {
  BRAND,
  FLAVORS,
  PRICING,
  getFlavorById,
  type FlavorProduct,
} from '../config/products';

export interface SingleCartItem {
  readonly key: string;
  readonly kind: 'single';
  readonly flavorId: string;
  quantity: number;
}

export interface ThreePackCartItem {
  readonly key: string;
  readonly kind: 'pack3';
  readonly flavorIds: readonly [string, string, string];
  quantity: number;
}

export type CartItem = SingleCartItem | ThreePackCartItem;

export interface FlavorBreakdownEntry {
  readonly flavor: FlavorProduct;
  readonly count: number;
}

export interface CartSummary {
  readonly items: readonly CartItem[];
  readonly totalItems: number;
  readonly totalBars: number;
  readonly totalSingleBags: number;
  readonly totalThreePacks: number;
  readonly regularSubtotalCents: number;
  readonly discountCents: number;
  readonly totalCents: number;
}

export interface DemoOrderReceipt {
  readonly reference: string;
  readonly createdAtIso: string;
  readonly items: readonly CartItem[];
  readonly totalItems: number;
  readonly totalBars: number;
  readonly regularSubtotalCents: number;
  readonly discountCents: number;
  readonly totalCents: number;
}

type CartListener = (summary: CartSummary) => void;

const VALID_FLAVOR_IDS = new Set(FLAVORS.map((f) => f.id));

function isValidFlavorId(id: unknown): id is string {
  return typeof id === 'string' && VALID_FLAVOR_IDS.has(id);
}

export function canonicalThreePackIds(
  flavorIds: readonly string[],
): [string, string, string] | null {
  if (flavorIds.length !== PRICING.threePackSize) return null;
  if (!flavorIds.every((id) => isValidFlavorId(id))) return null;
  const order = new Map(FLAVORS.map((f, idx) => [f.id, idx]));
  const sorted = [...flavorIds].sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0));
  return [sorted[0], sorted[1], sorted[2]];
}

export function getThreePackBreakdown(
  flavorIds: readonly [string, string, string],
): FlavorBreakdownEntry[] {
  const counts = new Map<string, number>();
  for (const id of flavorIds) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  const result: FlavorBreakdownEntry[] = [];
  for (const flavor of FLAVORS) {
    const count = counts.get(flavor.id);
    if (count) {
      result.push({ flavor, count });
    }
  }
  return result;
}

export function computeCartSummary(items: readonly CartItem[]): CartSummary {
  let totalItems = 0;
  let totalBars = 0;
  let totalSingleBags = 0;
  let totalThreePacks = 0;
  let regularSubtotalCents = 0;
  let discountCents = 0;

  for (const item of items) {
    if (item.quantity <= 0) continue;
    totalItems += item.quantity;
    if (item.kind === 'single') {
      const flavor = getFlavorById(item.flavorId);
      const unitCents = flavor ? flavor.singlePriceCents : PRICING.singleBagCents;
      totalSingleBags += item.quantity;
      totalBars += item.quantity;
      regularSubtotalCents += unitCents * item.quantity;
    } else {
      totalThreePacks += item.quantity;
      totalBars += PRICING.threePackSize * item.quantity;
      regularSubtotalCents += PRICING.threePackRegularCents * item.quantity;
      discountCents += PRICING.threePackSavingsCents * item.quantity;
    }
  }

  return {
    items: items.map((item) =>
      item.kind === 'single'
        ? { ...item }
        : { ...item, flavorIds: [...item.flavorIds] as [string, string, string] },
    ),
    totalItems,
    totalBars,
    totalSingleBags,
    totalThreePacks,
    regularSubtotalCents,
    discountCents,
    totalCents: regularSubtotalCents - discountCents,
  };
}

function sanitizeStoredItems(raw: unknown): CartItem[] {
  if (!Array.isArray(raw)) return [];
  const merged = new Map<string, CartItem>();

  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const candidate = entry as Record<string, unknown>;
    const qty = typeof candidate.quantity === 'number' && Number.isFinite(candidate.quantity)
      ? Math.min(99, Math.max(0, Math.floor(candidate.quantity)))
      : 0;
    if (qty <= 0) continue;

    if (candidate.kind === 'single' && isValidFlavorId(candidate.flavorId)) {
      const key = `single:${candidate.flavorId}`;
      const existing = merged.get(key);
      if (existing && existing.kind === 'single') {
        existing.quantity = Math.min(99, existing.quantity + qty);
      } else {
        merged.set(key, {
          key,
          kind: 'single',
          flavorId: candidate.flavorId,
          quantity: qty,
        });
      }
    } else if (candidate.kind === 'pack3' && Array.isArray(candidate.flavorIds)) {
      const ids = canonicalThreePackIds(candidate.flavorIds as string[]);
      if (!ids) continue;
      const key = `pack3:${ids.join('+')}`;
      const existing = merged.get(key);
      if (existing && existing.kind === 'pack3') {
        existing.quantity = Math.min(99, existing.quantity + qty);
      } else {
        merged.set(key, {
          key,
          kind: 'pack3',
          flavorIds: ids,
          quantity: qty,
        });
      }
    }
  }

  return [...merged.values()];
}

export class DemoCartStore {
  private items: CartItem[] = [];
  private listeners = new Set<CartListener>();
  private readonly storage: Storage | null;
  private readonly storageKey: string;

  constructor(storage: Storage | null = typeof window !== 'undefined' ? window.localStorage : null, storageKey: string = BRAND.storageKey) {
    this.storage = storage;
    this.storageKey = storageKey;
    this.items = this.load();
  }

  private load(): CartItem[] {
    if (!this.storage) return [];
    try {
      const raw = this.storage.getItem(this.storageKey);
      if (!raw) return [];
      return sanitizeStoredItems(JSON.parse(raw));
    } catch {
      return [];
    }
  }

  private persist(): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(this.storageKey, JSON.stringify(this.items));
    } catch {
      // Ignore storage quota / private mode failures cleanly
    }
  }

  private emit(): void {
    this.persist();
    const snapshot = this.getSummary();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  subscribe(listener: CartListener): () => void {
    this.listeners.add(listener);
    listener(this.getSummary());
    return () => {
      this.listeners.delete(listener);
    };
  }

  getSummary(): CartSummary {
    return computeCartSummary(this.items);
  }

  addSingle(flavorId: string, quantity = 1): boolean {
    if (!isValidFlavorId(flavorId) || quantity <= 0) return false;
    const key = `single:${flavorId}`;
    const existing = this.items.find((item) => item.key === key);
    if (existing) {
      existing.quantity = Math.min(99, existing.quantity + Math.floor(quantity));
    } else {
      this.items.push({
        key,
        kind: 'single',
        flavorId,
        quantity: Math.min(99, Math.floor(quantity)),
      });
    }
    this.emit();
    return true;
  }

  addThreePack(flavorIds: readonly string[], quantity = 1): boolean {
    if (quantity <= 0) return false;
    const normalized = canonicalThreePackIds(flavorIds);
    if (!normalized) return false;
    const key = `pack3:${normalized.join('+')}`;
    const existing = this.items.find((item) => item.key === key);
    if (existing) {
      existing.quantity = Math.min(99, existing.quantity + Math.floor(quantity));
    } else {
      this.items.push({
        key,
        kind: 'pack3',
        flavorIds: normalized,
        quantity: Math.min(99, Math.floor(quantity)),
      });
    }
    this.emit();
    return true;
  }

  increment(key: string): boolean {
    const item = this.items.find((entry) => entry.key === key);
    if (!item || item.quantity >= 99) return false;
    item.quantity += 1;
    this.emit();
    return true;
  }

  decrement(key: string): boolean {
    const idx = this.items.findIndex((entry) => entry.key === key);
    if (idx < 0) return false;
    const item = this.items[idx];
    if (item.quantity <= 1) {
      this.items.splice(idx, 1);
    } else {
      item.quantity -= 1;
    }
    this.emit();
    return true;
  }

  remove(key: string): boolean {
    const idx = this.items.findIndex((entry) => entry.key === key);
    if (idx < 0) return false;
    this.items.splice(idx, 1);
    this.emit();
    return true;
  }

  clear(): void {
    if (!this.items.length) return;
    this.items = [];
    this.emit();
  }

  placeDemoOrder(): DemoOrderReceipt | null {
    const summary = this.getSummary();
    if (summary.totalItems === 0) return null;
    const suffix = Math.floor(1000 + Math.random() * 9000);
    const receipt: DemoOrderReceipt = {
      reference: `KK-DEMO-${suffix}`,
      createdAtIso: new Date().toISOString(),
      items: summary.items,
      totalItems: summary.totalItems,
      totalBars: summary.totalBars,
      regularSubtotalCents: summary.regularSubtotalCents,
      discountCents: summary.discountCents,
      totalCents: summary.totalCents,
    };
    this.items = [];
    this.emit();
    return receipt;
  }
}
