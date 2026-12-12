import { describe, expect, it, vi } from 'vitest';
import { applyAction, createGame, getPlayerView } from '@muchomoney/core';
import { commodityBuyCost, commodityOrderMax, commodityPriceAfter, EMERGENCY_PURCHASE_MARKUP } from '../src/rules';
import {
  executeQuote, materialQuote, materialSource, quoteStillCurrent, type MaterialSource,
} from '../src/screens/game/materialQuote';

const sample = (): MaterialSource => ({
  visit: 4, turn: 1, companyId: 'company', cash: 10000, reserve: 500, risksCut: false,
  gaps: [
    { commodityId: 'sugar', missing: 5.3, undeliverable: 0, wanted: 6, price: 30 },
    { commodityId: 'oil', missing: 1.4, undeliverable: 1, wanted: 3, price: 80 },
  ],
});

describe('combined purchase quote', () => {
  it('charges whole lots once and forecasts the uncovered fraction at the new price', () => {
    const quote = materialQuote(sample(), { sugar: '6', oil: '2' });
    expect(quote.valid).toBe(true);
    expect(quote.lines[0].leftover).toBeCloseTo(.7);
    expect(quote.lines[1].uncovered).toBeCloseTo(.4);
    expect(quote.now).toBe(commodityBuyCost('sugar', 30, 6) + commodityBuyCost('oil', 80, 2));
    expect(quote.residual).toBeCloseTo(.4 * commodityPriceAfter('oil', 80, 2, 'buy') * EMERGENCY_PURCHASE_MARKUP);
    expect(quote.wait).toBeCloseTo((5.3 * 30 + 2.4 * 80) * EMERGENCY_PURCHASE_MARKUP);
    expect(quote.balance).toBeCloseTo(10000 - quote.now);
  });

  it('shares one budget and blocks bad inputs and orders over market depth', () => {
    const source = sample();
    source.cash = 705;
    const quote = materialQuote(source);
    expect(quote.lines[0].lots).toBe(6);
    expect(quote.lines[1].lots).toBe(0);
    expect(quote.balance).toBeGreaterThanOrEqual(source.reserve);
    expect(materialQuote(source, { sugar: '6', oil: '1' }).valid).toBe(false);
    for (const sugar of ['', '6.5', '7', '-1', 'Infinity', '1e2']) {
      expect(materialQuote(source, { sugar, oil: '1' }).valid).toBe(false);
    }
    source.gaps[0].wanted = 99999;
    expect(materialQuote(source).lines[0].max).toBe(commodityOrderMax('sugar'));
    expect(materialQuote(source, { sugar: '0', oil: '0' }).valid).toBe(false);
  });

  it('stops before any submission when inputs are stale', async () => {
    const quote = materialQuote(sample());
    for (const changed of [{ turn: 2 }, { visit: 5 }, { reserve: 900 }, { cash: 9999 }, { gaps: [] }]) {
      const current = { ...sample(), ...changed };
      expect(quoteStillCurrent(quote, current)).toBe(false);
      const send = vi.fn();
      expect(await executeQuote(quote, () => current, send)).toEqual({ accepted: [], reason: 'stale' });
      expect(send).not.toHaveBeenCalled();
    }
  });

  it.each(['price', 'cash', 'gap', 'missing ack', 'rejected', 'offline'])('does not repeat accepted orders after %s', async mode => {
    const quote = materialQuote(sample()), source = sample();
    const send = vi.fn(async () => {
      if (send.mock.calls.length === 2) {
        if (mode === 'offline') throw new Error('offline');
        return { ok: false, message: 'refused' };
      }
      if (mode !== 'missing ack') source.cash -= quote.lines[0].now;
      if (mode === 'cash') source.cash += 10;
      if (mode === 'price') source.gaps[1].price += 1;
      if (mode === 'gap') source.gaps[1].missing = 0;
      return { ok: true, message: 'ok' };
    });
    const report = await executeQuote(quote, () => source, send);
    const rejected = mode === 'rejected' || mode === 'offline';
    expect(report.reason).toBe(rejected ? 'unconfirmed' : 'stale');
    expect(send).toHaveBeenCalledTimes(rejected ? 2 : 1);
    expect(report.accepted.map(line => line.commodityId)).toEqual(['sugar']);
  });

  it('submits sequentially against the actual intermediate balance, through ordinary engine actions', async () => {
    const game = createGame({ seed: 39, totalTurns: 8, turnSeconds: 0, startYear: 2027, mapMode: 'square' }, [
      { id: 'human', name: 'Ada', isBot: false, companyName: 'North', sectorId: 'energy_drinks', connected: true, color: '#b07b51' },
    ]);
    const company = Object.values(game.companies).find(c => c.founderId === 'human')!;
    company.products[0].production = 53; company.inventory = {};
    const read = () => materialSource(getPlayerView(game, 'human'), company.id, 0);
    const quote = materialQuote(read()!);
    expect(quote.count).toBe(2);
    const balances: number[] = [];
    const result = await executeQuote(quote, read, async order => {
      balances.push(order.expectedCash!);
      return applyAction(game, 'human', order);
    });
    expect(result.reason).toBe('complete');
    expect(balances).toEqual([quote.source.cash, quote.source.cash - quote.lines[0].now]);
    expect(read()!.cash).toBeCloseTo(quote.balance);
    expect(read()!.gaps).toHaveLength(0);
  });
});
