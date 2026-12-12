import { describe, expect, it } from 'vitest';
import { createSoloRuntime } from '../src/solo/runtime';
import { decodeSoloSave } from '../src/solo/session';
import { drawLineup } from '../src/solo/setup';
import { emptyNotebook, firstEviction, observeQuarter, pin, readNotebook, recordOrder } from '../src/notebook';
import { exposure, preciseScore, quarterNotes, turningPoints } from '../src/screens/game/ledger';
import { fmtFor } from '../src/fmt';
import { bonusImpact } from '../src/rules';
import { PRICE_FLOOR } from '@muchomoney/core';

describe('private player notebook', () => {
  it('stores the last pre-close forecast and receipts, carries them through a text transfer and never sends them to the engine', () => {
    const run = createSoloRuntime(null);
    const before = run.startSolo({ seed: 98, totalTurns: 8, sectorId: 'yogurts', botCount: 2 });
    const c = before.companies.find(c => c.controllerId === before.you)!;
    let notes = observeQuarter(emptyNotebook(), before);
    run.connectNotebook(() => notes);
    run.applySoloAction({ type:'setProductDecisions',companyId:c.id,productId:c.products[0].id, production: 12 });
    notes = observeQuarter(notes, run.getSoloView()!);
    expect(notes.forecasts[0].production).toBe(12);
    const order = { type:'buyShares', companyId:c.id, shares:50 } as const;
    const prev = run.getSoloView()!;
    expect(run.applySoloAction(order).ok).toBe(true);
    notes = recordOrder(notes,order,prev,run.getSoloView()!);
    expect(notes.receipts[0].cashChange).toBeLessThan(0);
    notes = pin(notes, { turn:1,index:0,choice:'trust' });
    notes = pin(notes, { turn:1,index:1,choice:'ignore' });
    expect(notes.pins).toHaveLength(1);
    expect(run.advanceSoloTurn(1).ok).toBe(true);
    notes = observeQuarter(notes,run.getSoloView()!);
    expect(notes.forecasts.find(f => f.turn === 1)?.production).toBe(12);
    const raw = run.exportSoloSave()!;
    const restored = createSoloRuntime(null);
    expect(restored.importSoloSave(raw).ok).toBe(true);
    expect(restored.restoredNotebook()).toEqual(notes);
    expect(decodeSoloSave(raw)?.state).not.toHaveProperty('notebook');
    expect(readNotebook({ ...notes, pins: [null] })).toBeUndefined();
    expect(readNotebook({ ...notes, forecasts:[{ turn:1, sales:'oops' }] })).toBeUndefined();
    const lines = quarterNotes(run.getSoloView()!, notes, 1,fmtFor('fr'),true);
    expect(lines.some(x => x.includes(c.products[0].name))).toBe(true);
    for(let i=2;i<=8;i++) { run.advanceSoloTurn(i); notes=observeQuarter(notes,run.getSoloView()!); }
    expect(turningPoints(run.getSoloView()!,notes,fmtFor('en'),false)).toHaveLength(3);
  });
  it('records each filled order exactly once even when both were issued from the same view', () => {
    const run = createSoloRuntime(null);
    const before = run.startSolo({ seed: 1, totalTurns: 8 });
    const companyId = before.companies.find(c => c.controllerId === before.you)!.id;
    let notes = emptyNotebook();
    for (const shares of [25,35]) {
      const order = { type:'buyShares', companyId, shares } as const;
      const result = run.applySoloAction(order);
      expect(result.ok).toBe(true);
      expect(result.cashChange).toBeLessThan(0);
      notes = recordOrder(notes,order,before,run.getSoloView()!,result.cashChange);
    }
    const cash = (v: typeof before) => v.players.find(p => p.id === v.you)!.cash;
    expect(notes.receipts).toHaveLength(2);
    expect(notes.receipts.reduce((v,r) => v+r.cashChange, 0)).toBeCloseTo(cash(run.getSoloView()!) - cash(before), 6);
  });
  it('keeps already observed yogurt results when a player loses control of the dairy', () => {
    const run = createSoloRuntime(null);
    const v = run.startSolo({ seed:1, sectorId:'yogurts', botCount:2, totalTurns:8 });
    const companyId = v.companies.find(c => c.controllerId === v.you)!.id;
    let notes = emptyNotebook();
    for (const turn of [1,2]) {
      run.advanceSoloTurn(turn);
      notes = observeQuarter(notes,run.getSoloView()!);
    }
    expect(notes.pots).toHaveLength(2);
    expect(run.applySoloAction({ type:'sellShares',companyId,shares:4000 }).ok).toBe(true);
    const later = run.getSoloView()!;
    expect(later.companies.find(c => c.id === companyId)?.controllerId).not.toBe(later.you);
    expect(readNotebook(observeQuarter(notes,later))?.pots).toEqual(notes.pots);
  });
  it('only treats a genuine takeover of this player as a comeback and uses public tags for exposure', () => {
    const run = createSoloRuntime(null);
    const v = run.startSolo({ seed:12 });
    const j = v.journal[0];
    const a = j.articles[0];
    a.event = { type:'takeover', actorId:'bot1' };
    expect(firstEviction(v)).toBeUndefined();
    a.event.subjectId = v.you;
    expect(firstEviction(v)?.rival).toBe('bot1');
    a.sectorIds = ['energy_drinks'];
    expect(exposure(v,j)?.product.sectorId).toBe('energy_drinks');
  });
  it('matches the engine for personal wealth and the floor after a bonus', () => {
    const run = createSoloRuntime(null);
    const v = run.startSolo({ seed:90 });
    const c = v.companies.find(c => c.controllerId === v.you)!;
    const me = v.players.find(p => p.id === v.you)!;
    const value = bonusImpact(c, me.id, 500);
    expect(run.applySoloAction({type:'ceoBonus', companyId:c.id, amount:500}).ok).toBe(true);
    expect(run.getSoloView()!.players.find(p => p.id === v.you)!.netWorth - me.netWorth).toBeCloseTo(value.gain, 6);
    expect(value.gain).toBeCloseTo(300);
    expect(bonusImpact({...c, sharePrice:PRICE_FLOOR},me.id,500).portfolio).toBe(0);
  });
  it('separates tightly matched scores and draws a reproducible cast', () => {
    const scores = [18400.011,18400.012];
    for (const lang of ['fr','en'] as const) {
      expect(new Set(scores.map(n => preciseScore(n,scores,fmtFor(lang)))).size).toBe(2);
    }
    expect(drawLineup(6,15)).toEqual(drawLineup(6,15));
    expect(new Set(drawLineup(6,15)).size).toBe(6);
  });
});
