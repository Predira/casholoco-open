import { describe, expect, it } from 'vitest';
import { applyAction, createGame } from '../src/engine';
import { companyOf, config, human, snapshot } from './helpers';

describe.each(['fr', 'en'] as const)('commodity quote guards (%s)', lang => {
  it('rejects stale price, stale balance and duplicate delivery without a side effect', () => {
    const game = createGame({ ...config(17), lang }, [human('a'), human('b')]);
    const company = companyOf(game, 'a');
    const order = { type: 'buyCommodity' as const, companyId: company.id, commodityId: 'oil' as const,
      lots: 1, expectedPrice: game.commodities.oil.price, expectedCash: company.cash };
    const before = snapshot(game);
    for (const stale of [{ expectedPrice: order.expectedPrice + .01 }, { expectedCash: company.cash - 1 }, { expectedPrice: NaN }]) {
      const result = applyAction(game, 'a', { ...order, ...stale });
      expect(result.ok).toBe(false);
      expect(result.message).toMatch(lang === 'fr' ? /devis/ : /quote/);
      expect(snapshot(game)).toBe(before);
    }
    expect(applyAction(game, 'a', order).ok).toBe(true);
    const after = snapshot(game);
    expect(applyAction(game, 'a', order).ok).toBe(false);
    expect(snapshot(game)).toBe(after);
  });
});
