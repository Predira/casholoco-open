import { COMMODITY_IDS, type PlayerView, type Action, type CommodityId } from '@muchomoney/core';

export interface Forecast {
  turn: number; companyId: string; productId: string; sales: number; production: number;
  demand: number; margin?: number; productionMargin?: number;
}
export interface Pin { turn: number; index: number; choice: 'trust' | 'ignore' | 'source'; paid?: number }
interface Receipt {
  turn: number; companyId: string; quantity: number; commodity?: CommodityId;
  kind: 'buyShares' | 'sellShares' | 'buyCommodity' | 'sellCommodity' | 'ceoBonus';
  cashChange: number;
}
interface Reply { turn: number; id: string; rival: string; companyId: string; shares: number; price: number; accepted: boolean }
export interface Notebook {
  forecasts: Forecast[];
  receipts: Receipt[];
  pins: Pin[];
  replies: Reply[];
  challenge?: 'pots' | 'comeback';
  pots?: { turn: number; sold: number; spoiled: number }[];
  potsJoined?: boolean;
  personalBest?: number;
  returnTurn?: number;
}

export const emptyNotebook = (): Notebook => ({ forecasts: [], receipts: [], pins: [], replies: [] });
const validText = (t: unknown) => typeof t === 'string' && t.length <= 100;
const count = (n: unknown) => typeof n === 'number' && Number.isInteger(n) && n > 0 && n <= 24;

/** Optional private client notes from a text save never enter the engine or the wire protocol. */
export function readNotebook(raw: unknown): Notebook | undefined {
  if (!raw || typeof raw !== 'object') return;
  const n = raw as Notebook;
  if (![n.forecasts,n.receipts,n.pins,n.replies].every(a => Array.isArray(a) && a.length <= 2048 &&
      a.every(item => item && typeof item === 'object' && count(item.turn)))) return;
  if (!n.forecasts.every(f => validText(f.companyId) && validText(f.productId) &&
      [f.sales,f.production,f.demand].every(Number.isFinite) &&
      [f.margin,f.productionMargin].every(x => x === undefined || Number.isFinite(x)))) return;
  if (!n.receipts.every(r => validText(r.companyId) && Number.isFinite(r.cashChange) && Number.isFinite(r.quantity)
      && ['buyShares','sellShares','sellCommodity','buyCommodity','ceoBonus'].includes(r.kind)
      && (!r.commodity || COMMODITY_IDS.includes(r.commodity)))) return;
  if (!n.pins.every(p => Number.isInteger(p.index) && p.index >= 0 && ['trust','ignore','source'].includes(p.choice)
      && (p.paid === undefined || Number.isFinite(p.paid)))) return;
  if (!n.replies.every(r => [r.id,r.companyId,r.rival].every(validText) && Number.isFinite(r.price) &&
      Number.isFinite(r.shares) && typeof r.accepted === 'boolean')) return;
  return { forecasts:n.forecasts, receipts:n.receipts, pins:n.pins, replies:n.replies,
    pots: Array.isArray(n.pots) && n.pots.length <= 2 && n.pots.every(p => p && [1,2].includes(p.turn) &&
      Number.isFinite(p.sold) && Number.isFinite(p.spoiled)) ? n.pots : undefined,
    potsJoined: n.potsJoined === true ? true : undefined,
    challenge: n.challenge === 'pots' || n.challenge === 'comeback' ? n.challenge : undefined,
    personalBest: Number.isFinite(n.personalBest) ? n.personalBest : undefined,
    returnTurn: count(n.returnTurn) ? n.returnTurn : undefined };
}

export function firstEviction(view: PlayerView) {
  for (const issue of view.journal) {
    const article = issue.articles.find(a => a.event?.type === 'takeover' && a.event.subjectId === view.you && a.event.actorId);
    if (article) return { turn: issue.turn, rival: article.event!.actorId!, article };
  }
}

/** Replace only an open quarter. A new report never recalculates the forecast it is compared to. */
export function observeQuarter(notes: Notebook, view: PlayerView): Notebook {
  const turn = view.turn;
  const forecasts = view.phase === 'playing' ? notes.forecasts.filter(f => f.turn !== turn) : [...notes.forecasts];
  if (view.phase === 'playing') for (const c of view.companies) {
    if (c.controllerId !== view.you || c.status !== 'active') continue;
    for (const p of c.products) {
      const own = p.private, estimate = own?.estimate;
      if (!estimate || !own || p.comingSoon) continue;
      const { sales, margin, demand, revenue } = estimate;
      forecasts.push({ turn, productId:p.id, companyId:c.id, sales, demand, margin, production:own.production,
        productionMargin: revenue - Math.floor(Math.min(own.production, p.capacity)) * own.estimatedUnitCost });
    }
  }
  const replies = [...notes.replies];
  for (const o of view.self?.offers ?? []) {
    if (o.kind !== 'shares' || o.fromId !== view.you || (o.status !== 'declined' && o.status !== 'accepted')
      || replies.some(r => r.id === o.id)) continue;
    replies.push({ turn:o.turn, id:o.id, rival:o.toId, companyId:o.companyId, shares:o.shares, price:o.price, accepted:o.status === 'accepted' });
  }
  // Remember only published figures the player has actually seen. A takeover hides
  // private spoilage on subsequent views, but cannot undo a completed challenge.
  const pots = [...(notes.pots ?? [])];
  const dairy = view.companies.find(c => c.founderId === view.you &&
    (c.foundedSectorId === 'yogurts' || c.products.some(p => p.sectorId === 'yogurts')));
  if (dairy && pots.length < 2) for (const t of [1,2]) {
    const row = dairy.reports.find(r => r.turn === t)?.products.find(p => p.sectorId === 'yogurts');
    if (row && row.spoiled !== undefined && !pots.some(p => p.turn === t))
      pots.push({ turn:t, sold:row.sold, spoiled:row.spoiled });
  }
  const eviction = firstEviction(view);
  const returned = eviction && view.companies.some(c => c.controllerId === view.you && c.status === 'active');
  return { ...notes, pots: pots.length ? pots : undefined, forecasts: forecasts.slice(-2048), replies:replies.slice(-256), returnTurn: notes.returnTurn ?? (returned ? turn : undefined) };
}

export function pin(notes: Notebook, selection: Pin): Notebook {
  return { ...notes, pins: [...notes.pins.filter(p => p.turn !== selection.turn), selection] };
}

/** Only acknowledged actions. Never infer a trade from changes due to rivals or a close. */
export function recordOrder(notes: Notebook, action: Action, before: PlayerView, after: PlayerView, cashChange?: number): Notebook {
  if (action.type === 'checkRumor') {
    return pin(notes, { turn:action.turn, index:action.index, choice:'source', paid:before.self?.rumorCheckPrice });
  }
  if (action.type !== 'buyShares' && action.type !== 'sellShares' && action.type !== 'buyCommodity' &&
      action.type !== 'sellCommodity' && action.type !== 'ceoBonus') return notes;
  const personal = !('lots' in action);
  const cash = (v: PlayerView) => (personal ? v.players.find(p => p.id === v.you) :
    v.companies.find(c => c.id === action.companyId))?.cash;
  const oldCash = cash(before), newCash = cash(after);
  if (oldCash === undefined || newCash === undefined || before.turn !== after.turn || before.you !== after.you || after.phase !== 'playing') return notes;
  const entry: Receipt = { turn:before.turn, companyId:action.companyId, kind:action.type,
    quantity: 'lots' in action ? action.lots : 'shares' in action ? action.shares : action.amount,
    commodity: 'commodityId' in action ? action.commodityId : undefined, cashChange:Number.isFinite(cashChange) ? cashChange! : newCash-oldCash };
  return { ...notes, receipts: [...notes.receipts, entry].slice(-512) };
}
