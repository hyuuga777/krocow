import { describe, expect, it } from 'vitest';
import { PRICING } from '../src/config/products';
import {
  DemoCartStore,
  canonicalThreePackIds,
  getThreePackBreakdown,
} from '../src/store/cart';

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length(): number {
    return this.map.size;
  }
  clear(): void {
    this.map.clear();
  }
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  key(index: number): string | null {
    return [...this.map.keys()][index] ?? null;
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

describe('DemoCartStore', () => {
  it('adds single bags and computes exact totals', () => {
    const storage = new MemoryStorage();
    const cart = new DemoCartStore(storage);

    expect(cart.addSingle('berry-oat')).toBe(true);
    expect(cart.addSingle('berry-oat')).toBe(true);
    expect(cart.addSingle('mint-chip')).toBe(true);
    expect(cart.addSingle('non-existent')).toBe(false);

    const summary = cart.getSummary();
    expect(summary.totalItems).toBe(3);
    expect(summary.totalBars).toBe(3);
    expect(summary.regularSubtotalCents).toBe(3 * PRICING.singleBagCents);
    expect(summary.discountCents).toBe(0);
    expect(summary.totalCents).toBe(3 * PRICING.singleBagCents);
  });

  it('rejects 3-packs with fewer or more than 3 valid flavours', () => {
    const cart = new DemoCartStore(new MemoryStorage());

    expect(cart.addThreePack([])).toBe(false);
    expect(cart.addThreePack(['berry-oat', 'mint-chip'])).toBe(false);
    expect(cart.addThreePack(['berry-oat', 'mint-chip', 'strawberry', 'peanut-cocoa'])).toBe(false);
    expect(cart.addThreePack(['berry-oat', 'mint-chip', 'invalid'])).toBe(false);
    expect(cart.getSummary().totalItems).toBe(0);
  });

  it('supports duplicate flavours in a 3-pack and merges canonical combos', () => {
    const storage = new MemoryStorage();
    const cart = new DemoCartStore(storage);

    expect(cart.addThreePack(['mint-chip', 'berry-oat', 'berry-oat'])).toBe(true);
    expect(cart.addThreePack(['berry-oat', 'mint-chip', 'berry-oat'])).toBe(true);

    const summary = cart.getSummary();
    expect(summary.items).toHaveLength(1);
    expect(summary.totalItems).toBe(2);
    expect(summary.totalThreePacks).toBe(2);
    expect(summary.totalBars).toBe(6);
    expect(summary.regularSubtotalCents).toBe(2 * PRICING.threePackRegularCents);
    expect(summary.discountCents).toBe(2 * PRICING.threePackSavingsCents);
    expect(summary.totalCents).toBe(2 * PRICING.threePackCents);

    const pack = summary.items[0];
    expect(pack.kind).toBe('pack3');
    if (pack.kind === 'pack3') {
      const breakdown = getThreePackBreakdown(pack.flavorIds);
      expect(breakdown.map((b) => [b.flavor.id, b.count])).toEqual([
        ['berry-oat', 2],
        ['mint-chip', 1],
      ]);
    }
  });

  it('persists across reloads and handles quantity controls, remove, clear, and demo checkout', () => {
    const storage = new MemoryStorage();
    const cartA = new DemoCartStore(storage);
    cartA.addSingle('peanut-cocoa');
    cartA.addThreePack(['peanut-cocoa', 'salted-caramel', 'strawberry']);

    // Reload into a fresh store instance reading the same storage
    const cartB = new DemoCartStore(storage);
    expect(cartB.getSummary().totalItems).toBe(2);
    expect(cartB.getSummary().totalBars).toBe(4);
    expect(cartB.getSummary().discountCents).toBe(PRICING.threePackSavingsCents);
    expect(cartB.getSummary().totalCents).toBe(PRICING.singleBagCents + PRICING.threePackCents);

    const singleKey = 'single:peanut-cocoa';
    cartB.increment(singleKey);
    expect(cartB.getSummary().totalItems).toBe(3);

    cartB.decrement(singleKey);
    cartB.decrement(singleKey);
    expect(cartB.getSummary().items.find((i) => i.key === singleKey)).toBeUndefined();

    const receipt = cartB.placeDemoOrder();
    expect(receipt).not.toBeNull();
    expect(receipt?.reference).toMatch(/^KK-DEMO-\d{4}$/);
    expect(receipt?.totalCents).toBe(PRICING.threePackCents);
    expect(receipt?.discountCents).toBe(PRICING.threePackSavingsCents);
    expect(cartB.getSummary().totalItems).toBe(0);

    // Reload after checkout stays empty
    const cartC = new DemoCartStore(storage);
    expect(cartC.getSummary().totalItems).toBe(0);
  });

  it('sanitizes corrupted storage data gracefully', () => {
    const storage = new MemoryStorage();
    storage.setItem('krocokar_demo_cart_v1', '{not-valid-json');
    const cart = new DemoCartStore(storage);
    expect(cart.getSummary().totalItems).toBe(0);

    expect(canonicalThreePackIds(['strawberry', 'peanut-cocoa', 'strawberry'])).toEqual([
      'peanut-cocoa',
      'strawberry',
      'strawberry',
    ]);
  });
});
