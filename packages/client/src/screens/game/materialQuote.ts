import { COMMODITIES, COMMODITY_IDS, type Action, type ActionResult, type CommodityId, type CommodityView,
  type CompanyView, type PlayerView, type SupplyContract } from '@muchomoney/core';
import { EMERGENCY_PURCHASE_MARKUP, commodityBuyCost, commodityOrderMax, commodityOutlook, commodityPriceAfter, maxAffordableLots } from '../../rules';

const EPS = 1e-6;

/** Lots à une décimale (« 24,5 ») : les besoins viennent de recettes fractionnaires. */
export const tenths = (n: number) => Math.round(n * 10) / 10;

/** Une matière qui manquera à la clôture : à la production enregistrée, ou aux acheteurs d'un contrat. */
export interface MaterialGap {
  commodityId: CommodityId;
  /** Manque de la production enregistrée (lots, décimaux) : acheté d'urgence à la clôture. */
  missing: number;
  /** Lots dus par contrat que le stock et l'extraction ne couvrent pas : pénalité à la clôture (§7 bis). */
  undeliverable: number;
  /** Lots entiers qui couvriraient tout (le marché ne vend que des lots entiers). */
  wanted: number;
  /** Lots que le bouton achète : `wanted`, borné par le plafond d'un ordre et par la trésorerie hors réserve de la clôture. */
  lots: number;
  /** Ce qui borne l'achat sous `wanted`. */
  cap: 'order' | 'cash' | null;
  /** Coût de l'achat maintenant, hausse du cours comprise (sur `wanted` si rien n'est achetable). */
  now: number;
  /** Ce que la clôture ferait payer pour les mêmes lots : achat d'urgence au cours × 1,1 (une pénalité de contrat revient au même). */
  atClose: number;
  /** Trésorerie après l'achat : jamais sous la réserve de la clôture (`closeReserve`). */
  cashAfter: number;
  /** Acheter maintenant revient moins cher qu'attendre la clôture. */
  cheaperNow: boolean;
  /** Bouton mis en avant : moins cher maintenant, et une clôture qui ne manque pas déjà d'argent. */
  primary: boolean;
}

/** Ce que la clôture prend d'abord sur la trésorerie : ses obligations (sinon faillite), puis les mises en cours. */
export function closeReserve(company: CompanyView): number {
  const plan = company.private?.closePlan;
  return plan ? Math.max(0, plan.obligations.total) + Math.max(0, plan.bids) : 0;
}

/** La clôture manque déjà d'argent (faillite, ou production et marketing réduits) : aucun achat n'est mis en avant. */
export function closeIsShort(company: CompanyView): boolean {
  const plan = company.private?.closePlan;
  return Boolean(plan && (plan.bankrupt || plan.shortfall > 0));
}

/**
 * Manques de l'entreprise d'ici la clôture, dans l'ordre du marché (`commodityOutlook`, sur les réglages enregistrés).
 * Les contrats sont servis avant la production : un lot acheté va d'abord au contrat non livrable, d'où un seul manque
 * par matière, contrat compris. Le coût à la clôture est l'achat d'urgence (cours × 1,1, sans hausse du cours) ; pour
 * un lot de contrat non livré, la pénalité (cours × 1,1 − prix du contrat) plus la vente perdue revient au même.
 *
 * L'achat ne touche pas à ce que la clôture prélève d'abord (`closeReserve`) : ses obligations, payées en tête sur la
 * trésorerie (faillite sinon), et les mises en cours ; l'achat d'urgence, lui, ne se paie qu'après, avec le reste et les
 * ventes. Un manque qui s'affiche « 0,0 » (moins de 0,05 lot) n'a pas de ligne : la clôture l'achète pour presque rien.
 */
export function materialGaps(
  company: CompanyView,
  commodities: readonly CommodityView[],
  turn: number,
  contracts: readonly SupplyContract[] = [],
): MaterialGap[] {
  const outlook = commodityOutlook(company, turn, contracts);
  const spendable = Math.max(0, company.cash - closeReserve(company));
  const short = closeIsShort(company);
  const out: MaterialGap[] = [];
  for (const cid of COMMODITY_IDS) {
    const o = outlook[cid];
    const undeliverable = Math.max(0, o.owed - o.contractsOut);
    if (tenths(o.missing) <= 0 && tenths(undeliverable) <= 0) continue;
    const gap = o.missing + undeliverable;
    const price = commodities.find((c) => c.id === cid)?.price ?? COMMODITIES[cid]?.basePrice ?? 0;
    const wanted = Math.max(1, Math.ceil(gap - EPS));
    const orderMax = commodityOrderMax(cid);
    const affordable = maxAffordableLots(cid, price, spendable);
    const lots = Math.min(wanted, orderMax, affordable);
    const cap = lots >= wanted ? null : orderMax <= affordable ? 'order' : 'cash';
    const basis = lots > 0 ? lots : wanted;
    const now = commodityBuyCost(cid, price, basis);
    const atClose = Math.min(gap, basis) * price * EMERGENCY_PURCHASE_MARKUP;
    const cheaperNow = lots > 0 && now < atClose - EPS;
    out.push({
      commodityId: cid,
      missing: o.missing,
      undeliverable,
      wanted,
      lots,
      cap,
      now,
      atClose,
      cashAfter: company.cash - (lots > 0 ? now : 0),
      cheaperNow,
      primary: cheaperNow && !short,
    });
  }
  return out;
}

/** Freeze only quote inputs. A live PlayerView must never be retained across orders. */
export interface MaterialSource {
  visit: number;
  turn: number;
  companyId: string;
  cash: number;
  reserve: number;
  risksCut: boolean;
  gaps: Array<Pick<MaterialGap, 'commodityId' | 'missing' | 'undeliverable' | 'wanted'> & { price: number }>;
}
export function materialSource(view: PlayerView | null, companyId: string, visit: number): MaterialSource | null {
  if (!view || view.phase !== 'playing') return null;
  const company = view.companies.find(c => c.id === companyId && c.status === 'active' && c.controllerId === view.you && c.private);
  if (!company) return null;
  const gaps = materialGaps(company, view.commodities, view.turn, view.self?.contracts).map(
    ({ commodityId, missing, undeliverable, wanted }) => ({
      commodityId, missing, undeliverable, wanted,
      price: view.commodities.find(c => c.id === commodityId)?.price ?? 0,
    }));
  return { visit, turn: view.turn, companyId, cash: company.cash, reserve: closeReserve(company), risksCut: closeIsShort(company), gaps };
}

/** The one-click row and the quote share the same rounding and fractional inventory explanation. */
export function quantitySplit(missing: number, undeliverable: number, bought: number) {
  const required = missing + undeliverable;
  const remainder = bought - required;
  return { required, leftover: remainder > EPS ? remainder : 0, uncovered: remainder < -EPS ? -remainder : 0 };
}

type Amounts = Partial<Record<CommodityId, string>>;
/** By default allocate the spendable balance once in market order. Never change a typed quantity silently. */
export function materialQuote(source: MaterialSource, amounts?: Amounts) {
  let available = Math.max(0, source.cash - source.reserve);
  const lines = source.gaps.map(gap => {
    const { commodityId: id, price } = gap;
    const validPrice = Number.isFinite(price) && price > 0;
    const max = Math.min(gap.wanted, commodityOrderMax(id));
    const suggested = validPrice ? Math.min(max, maxAffordableLots(id, price, available)) : 0;
    const input = amounts?.[id] ?? String(suggested);
    const valid = /^\d+$/.test(input) && Number(input) <= max && validPrice;
    const lots = valid ? Number(input) : 0;
    const now = valid ? commodityBuyCost(id, price, lots) : 0;
    available -= now;
    const { required, leftover, uncovered } = quantitySplit(gap.missing, gap.undeliverable, lots);
    const afterPrice = lots ? commodityPriceAfter(id, price, lots, 'buy') : price;
    return { ...gap, max, input, valid, lots, now, required, leftover, uncovered,
      wait: required * price * EMERGENCY_PURCHASE_MARKUP, residual: uncovered * afterPrice * EMERGENCY_PURCHASE_MARKUP };
  });
  const now = lines.reduce((sum, line) => sum + line.now, 0);
  const wait = lines.reduce((sum, line) => sum + line.wait, 0);
  const residual = lines.reduce((sum, line) => sum + line.residual, 0);
  const count = lines.filter(line => line.lots > 0).length;
  const valid = lines.every(line => line.valid) && count > 0 && available >= 0;
  return { source, lines, now, wait, residual, count, valid, balance: source.cash - now, available };
}

export type MaterialQuote = ReturnType<typeof materialQuote>;
type Line = MaterialQuote['lines'][number];
export type QuoteOutcome = { accepted: Line[]; reason: 'complete' | 'stale' | 'unconfirmed'; message?: string };

function currentOrder(quote: MaterialQuote, current: MaterialSource | null, pending: Line[], cash: number) {
  const { source } = quote;
  return current && source.visit === current.visit && source.turn === current.turn && source.companyId === current.companyId
    && Math.abs(current.cash - cash) <= EPS && source.reserve === current.reserve
    && pending.every(line => {
      const latest = current.gaps.find(gap => gap.commodityId === line.commodityId);
      return latest && line.price === latest.price && line.missing === latest.missing
        && line.undeliverable === latest.undeliverable && line.lots <= commodityOrderMax(line.commodityId);
    });
}

export function quoteStillCurrent(quote: MaterialQuote, current: MaterialSource | null) {
  return Boolean(current && current.gaps.length === quote.lines.length && current.risksCut === quote.source.risksCut
    && currentOrder(quote, current, quote.lines, quote.source.cash));
}

/** Sequential ordinary market orders. A refusal, timeout, lost controller or changed quote stops the
 *  sequence immediately. Never retry an unacknowledged order or spend an extra lot to fill a new gap. */
export async function executeQuote(quote: MaterialQuote, read: () => MaterialSource | null,
  send: (action: Extract<Action, { type: 'buyCommodity' }>) => Promise<ActionResult>): Promise<QuoteOutcome> {
  const accepted: Line[] = [];
  if (!quote.valid || !quoteStillCurrent(quote, read())) return { accepted, reason: 'stale' };
  const pending = quote.lines.filter(line => line.lots > 0);
  let cash = quote.source.cash;
  while (pending.length) {
    const current = read();
    if (!current || !currentOrder(quote, current, pending, cash)) return { accepted, reason: 'stale' };
    const line = pending.shift()!;
    if (line.now > current.cash - current.reserve) return { accepted, reason: 'stale' };
    const expectedCash = current.cash;
    try {
      const result = await send({ type: 'buyCommodity', companyId: current.companyId, commodityId: line.commodityId,
        lots: line.lots, expectedPrice: line.price, expectedCash });
      if (!result.ok) return { accepted, reason: 'unconfirmed', message: result.message };
      accepted.push(line);
      cash = expectedCash - line.now;
    } catch { return { accepted, reason: 'unconfirmed' }; }
  }
  return { accepted, reason: 'complete' };
}
