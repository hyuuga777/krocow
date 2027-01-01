import { describe, expect, it } from 'vitest';
import { bezier, easeGlide, easeLand, mixHex, mod } from '../src/config/motion';
import { FLAVORS, PRICING, formatMoney } from '../src/config/products';
import { slotAt } from '../src/animations/heroArc';

describe('motion & product invariants', () => {
  it('computes consistent 3-pack bundle savings and formatting', () => {
    expect(FLAVORS).toHaveLength(5);
    expect(PRICING.singleBagCents).toBe(1490);
    expect(PRICING.threePackCents).toBe(3720);
    expect(PRICING.threePackRegularCents).toBe(4470);
    expect(PRICING.threePackSavingsCents).toBe(750);
    expect(formatMoney(PRICING.threePackSavingsCents)).toBe('R$ 7,50');
  });

  it('interpolates hero arc slots symmetrically across positive and negative offsets', () => {
    const center = slotAt(0);
    expect(center.dx).toBe(0);
    expect(center.h).toBe(430);
    expect(center.rz).toBe(0);

    const right1 = slotAt(1);
    const left1 = slotAt(-1);
    expect(right1.dx).toBe(245);
    expect(left1.dx).toBe(-245);
    expect(right1.h).toBe(left1.h);
    expect(right1.rz).toBe(-left1.rz);
  });

  it('handles easing boundaries and modulo wrap-around', () => {
    const linear = bezier(0, 0, 1, 1);
    expect(linear(0)).toBe(0);
    expect(linear(1)).toBe(1);
    expect(easeGlide(0)).toBe(0);
    expect(easeGlide(1)).toBe(1);
    expect(easeLand(0.5)).toBeGreaterThan(0.5);
    expect(mod(-1, 5)).toBe(4);
    expect(mixHex('#000000', '#ffffff', 0.5)).toBe('rgb(128,128,128)');
  });
});
