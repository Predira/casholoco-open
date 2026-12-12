import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createGame, getPlayerView, resolveTurn, type Lang } from '@muchomoney/core';
import { fmtFor } from '../src/fmt';
import { GameProvider } from '../src/hooks/useGame';
import { emptyNotebook, observeQuarter } from '../src/notebook';
import { QuarterClose } from '../src/screens/game/QuarterClose';
import { compareProduct, followUp, priceMovements } from '../src/screens/game/quarterly/reading';
import { readingText } from '../src/screens/game/quarterly/readingText';
import { getState, setState, type AppState } from '../src/store';

vi.mock('../src/store', async importOriginal => {
  const actual = await importOriginal<typeof import('../src/store')>();
  return { ...actual, useApp: <T,>(selector: (state: AppState) => T): T => selector(actual.getState()) };
});
const initial = getState();
afterEach(() => setState(initial));
const html = (s: string) => renderToStaticMarkup(createElement(Fragment, null, s));

function fixture(lang: Lang) {
  const game = createGame({ seed: 11, totalTurns: 8, turnSeconds: 0, startYear: 2027, lang }, [
    { id: 'human', name: 'Lou', isBot: false, companyName: 'Gamme', sectorId: 'energy_drinks', connected: true, color: '#123456' },
  ]);
  const notebook = observeQuarter(emptyNotebook(), getPlayerView(game, 'human'));
  resolveTurn(game);
  const view = getPlayerView(game, 'human');
  const recap = view.self!.closeRecap!;
  const company = view.companies.find(c => c.controllerId === view.you)!;
  const product = company.products[0];
  const report = recap.companies!.find(c => c.companyId === company.id)!.report!;
  const actual = report.products.find(p => p.productId === product.id)!;
  const render = () => {
    setState({ lang, view, lobby: null, notebook });
    return renderToStaticMarkup(createElement(GameProvider, { view, children: createElement(QuarterClose, {
      open: true, disableAutoOpen: false, onClose: vi.fn(), onDisableAutoOpen: vi.fn(),
      openIssue: vi.fn(), openFactory: vi.fn(), goTo: vi.fn(),
    }) }));
  };
  return { recap, report, view, company, product, notebook, actual, render };
}

describe.each(['fr', 'en'] as const)('Bilan explicatif (%s)', lang => {
  it('établit la variation de cours sur les actions détenues au départ, même après cession', () => {
    const { recap, report, company, render } = fixture(lang);
    const holding = recap.fortune!.holdings.find(h => h.companyId === company.id)!;
    Object.assign(holding, { sharesBefore: 4000, sharesAfter: 1500, sold: 2500, priceBefore: 5.25, priceAfter: 5 });
    report.netProfit = 543;
    recap.netWorth = recap.fortune!.netWorthBefore! - 1000;
    expect(priceMovements(recap)[0]).toMatchObject({ count: 4000, amount: -1000 });
    const output = render();
    expect(output).toContain(html(readingText(lang).lead(company.name, fmtFor(lang).money(543), true, -1)));
    expect(output).toContain(html(fmtFor(lang).signedMoney(-1000, 'exact')));
    delete holding.priceBefore;
    expect(priceMovements(recap)).toHaveLength(0);
  });

  it('compare le même sous-total avant stock et budgets, jamais la marge brute du rapport', () => {
    const { recap, company, actual, notebook, render } = fixture(lang);
    const forecast = notebook.forecasts[0];
    forecast.productionMargin = 500;
    forecast.margin = 125;
    Object.assign(actual, { margin: 999, produced: 10, revenue: 600, unitCost: 15 });
    const compare = () => compareProduct(recap.turn, company.id, actual, notebook.forecasts);
    expect(compare().find(r => r.key === 'productionMargin')).toEqual({ key: 'productionMargin', expected: 500, actual: 450 });
    expect(render()).toContain(html(readingText(lang).forecastNote));
    delete forecast.productionMargin;
    expect(compare().some(row => row.key === 'productionMargin')).toBe(false);
    expect(render()).not.toContain(html(readingText(lang).forecastNote));
    forecast.turn++;
    expect(compare()).toEqual([]);
    expect(render()).toContain(html(readingText(lang).noForecast));
    forecast.turn--;
    forecast.companyId = 'other';
    expect(compare()).toEqual([]);
  });

  it('isole la prochaine décision des chiffres arrêtés et respecte la perte de contrôle', () => {
    const { view, recap, product, company, render } = fixture(lang);
    const frozen = JSON.stringify(recap);
    const choose = () => followUp(view, recap)?.key;
    const priv = product.private!;
    priv.stock = 0;
    priv.estimatedUnitCost = product.price / 2;
    priv.estimate!.demand = product.capacity * 2;
    priv.production = 0;
    expect(choose()).toBe('idle');
    priv.production = 1;
    expect(choose()).toBe('meetDemand');
    priv.production = product.capacity;
    expect(choose()).toBe('planCapacity');
    priv.pendingCapacity = 5;
    expect(choose()).toBe('construction');
    priv.pendingCapacity = 0;
    product.capacityLimit = product.capacity;
    expect(choose()).toBe('limitReached');
    priv.estimate!.demand = 2;
    expect(choose()).toBe('useStock');
    priv.estimatedUnitCost = product.price * 2;
    expect(choose()).toBe('reviewPrice');
    expect(render()).toContain('data-next-action="reviewPrice"');
    company.controllerId = 'other';
    expect(choose()).toBe('return');
    expect(render()).toContain('data-next-action="return"');
    view.phase = 'finished';
    expect(choose()).toBeUndefined();
    expect(render()).not.toContain('data-next-action');
    expect(JSON.stringify(recap)).toBe(frozen);
  });
});
