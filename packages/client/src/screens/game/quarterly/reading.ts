import type { CloseRecap, PlayerView, ProductReport, ProductView } from '@muchomoney/core';
import type { Forecast } from '../../../notebook';
import { productFlow } from '../factories/model';

/** Écart de cours sur la position d'ouverture, exactement comme dans sim/closeRecap.
 * Les achats et les cessions en cours de trimestre ne font pas partie de cette ligne. */
export function priceMovements(recap: CloseRecap) {
  return (recap.fortune?.holdings ?? []).flatMap(h => {
    if (!h.sharesBefore || h.priceBefore === undefined) return [];
    const perShare = h.priceAfter - h.priceBefore;
    if (!perShare) return [];
    return [{ id: h.companyId, name: h.companyName, count: h.sharesBefore, perShare, amount: h.sharesBefore * perShare }];
  }).sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
}

export type Comparison = {
  key: 'sales' | 'demand' | 'production' | 'productionMargin';
  expected: number;
  actual: number;
};

/** La marge brute du rapport inclut la variation de stock. La marge de la fiche de
 * réglages déduit les budgets. Leur seul sous-total comparable est CA − coût de production. */
export function compareProduct(turn: number, companyId: string, report: ProductReport, forecasts: readonly Forecast[]): Comparison[] {
  const forecast = forecasts.find(f => f.turn === turn && f.companyId === companyId && f.productId === report.productId);
  if (!forecast) return [];
  const rows: Comparison[] = [
    { key: 'sales', expected: forecast.sales, actual: report.sold },
    { key: 'production', expected: forecast.production, actual: report.produced },
  ];
  if (report.demand !== undefined) rows.push({ key: 'demand', expected: forecast.demand, actual: report.demand });
  if (forecast.productionMargin !== undefined) rows.push({
    key: 'productionMargin', expected: forecast.productionMargin,
    actual: report.revenue - report.produced * report.unitCost,
  });
  return rows.filter(row => Number.isFinite(row.expected) && Number.isFinite(row.actual));
}

type Prompt = 'idle' | 'reviewPrice' | 'planCapacity' | 'limitReached' | 'meetDemand' | 'useStock' | 'checkPrice' | 'construction';
type FollowUp = { key: 'return' } | { key: Prompt; companyId: string; product: ProductView };

/** Les choix à faire maintenant sont basés sur la vue actuelle et la dernière clôture.
 * Aucun lien vers une usine perdue, liquidée ou devenue inaccessible. */
export function followUp(view: PlayerView, recap: CloseRecap): FollowUp | undefined {
  if (!view.self || view.phase === 'finished' || !recap.companies) return;
  const mine = view.companies.filter(c => c.status === 'active' && c.controllerId === view.you && c.private);
  if (!mine.length) {
    if (!view.companies.some(c => c.status === 'active' && c.controllerId === view.you)) return { key: 'return' };
    return;
  }
  const options: { priority: number; move: FollowUp }[] = [];
  for (const company of mine) {
    const report = recap.companies.find(c => c.companyId === company.id)?.report;
    if (!report) continue;
    for (const p of company.products) {
      if (!p.private || p.comingSoon) continue;
      const actual = report.products.find(r => r.productId === p.id);
      if (!actual) continue;
      const flow = productFlow(p);
      const offer = (key: Prompt, priority: number) => options.push({ priority, move: { key, companyId: company.id, product: p } });
      if (flow.status === 'idle') offer('idle', 6);
      else if (p.price < p.private.estimatedUnitCost) offer('reviewPrice', 5);
      else if (flow.status === 'shortage') {
        if (flow.planned < flow.capacity) offer('meetDemand', 4);
        else if (flow.pending > 0) offer('construction', 4);
        else if (p.capacityLimit !== undefined && flow.capacity >= p.capacityLimit) offer('limitReached', 4);
        else offer('planCapacity', 4);
      } else if (flow.status === 'surplus') offer('useStock', 3);
      else if (flow.pending > 0) offer('construction', 2);
      else if (flow.demand !== null) offer('checkPrice', 1);
    }
  }
  return options.sort((a, b) => b.priority - a.priority)[0]?.move;
}
