import { describe, expect, it, vi } from 'vitest';
import * as core from '@muchomoney/core';
import { createPeerAuthority, type PeerSnapshot } from '../src/peer/authority';

const options = { name: 'Host', companyName: 'Alpha', seed: 481, totalTurns: 8, botCount: 1, botLevel: 'intern', lang: 'en' } as const;
function joined() {
  const authority = createPeerAuthority(options);
  expect(authority.joinPlayer({ id: 'guest', name: 'Guest', companyName: 'Beta', sectorId: 'yogurts' }).ok).toBe(true);
  expect(authority.startGame().ok).toBe(true);
  return authority;
}

describe('peer host authority', () => {
  it.each(['fr', 'en'] as const)('assigns unique automatic names across bots and vacant seats (%s)', lang => {
    const table = createPeerAuthority({ ...options, name: lang === 'fr' ? 'Invité 1' : 'Guest 1', lang, botCount: 3 });
    for (const id of ['one', 'two', 'three']) expect(table.joinPlayer({ id, name: '  ' }).ok).toBe(true);
    table.removePlayer('two');
    expect(table.joinPlayer({ id: 'four', name: '' }).ok).toBe(true);
    const names = table.getLobby().players.map(p => p.name);
    expect(new Set(names).size).toBe(names.length);
    expect(table.joinPlayer({ id: 'five', name: names[0] }).ok).toBe(false);
  });

  it('refuses offers to an absent person even when supplied as a company', () => {
    const table = joined();
    table.setConnected('guest', false);
    const view = table.getView('host')!;
    const mine = view.companies.find(c => c.controllerId === 'host')!;
    const theirs = view.companies.find(c => c.controllerId === 'guest')!;
    const before = table.exportHostSave();
    const actions: core.Action[] = [
      { type: 'offerShares', counterpartyId: 'guest', companyId: mine.id, shares: 1, price: mine.sharePrice, side: 'sell' },
      { type: 'offerContract', sellerCompanyId: mine.id, buyerCompanyId: theirs.id, commodityId: 'oil', price: 10, lots: 1, turns: 2 },
      { type: 'offerContract', sellerCompanyId: theirs.id, buyerCompanyId: mine.id, commodityId: 'oil', price: 10, lots: 1, turns: 2 },
      { type: 'proposeCartel', companyId: mine.id, targetCompanyId: theirs.id, sectorId: 'gadgets' },
    ];
    for (const action of actions) expect(table.applyAction('host', action, 1)).toMatchObject({ ok: false, message: 'This player is disconnected.' });
    expect(table.exportHostSave()).toBe(before);
  });

  it('only exchanges a pending share offer for a valid counteroffer from the intended recipient', () => {
    const table = joined();
    const mine = table.getView('host')!.companies.find(c => c.controllerId === 'host')!;
    const terms = { companyId: mine.id, shares: 25, price: mine.sharePrice };
    expect(table.applyAction('host', { type: 'offerShares', counterpartyId: 'guest', ...terms, side: 'sell' }, 1).ok).toBe(true);
    const id = table.getView('guest')!.self!.offers![0].id;
    const before = table.exportHostSave();
    expect(table.counterOffer('host', id, mine.sharePrice * .98, 1).ok).toBe(false);
    expect(table.counterOffer('guest', id, mine.sharePrice * 100, 1).ok).toBe(false);
    expect(table.counterOffer('guest', id, mine.sharePrice * .98, 2).ok).toBe(false);
    expect(table.exportHostSave()).toBe(before);
    expect(table.counterOffer('guest', id, mine.sharePrice * .98, 1).ok).toBe(true);
    const offers = table.getView('host')!.self!.offers!;
    expect(offers.find(o => o.id === id)?.status).toBe('declined');
    expect(offers.find(o => o.id !== id)).toMatchObject({ ...terms, price: terms.price * .98, side: 'buy', status: 'pending', fromId: 'guest', toId: 'host' });
    expect(table.counterOffer('guest', id, mine.sharePrice * .97, 1).ok).toBe(false);
  });

  it('keeps the supply direction and term fixed when countering a contract', () => {
    const table = joined();
    const view = table.getView('host')!;
    const terms = { sellerCompanyId: view.companies.find(c => c.controllerId === 'host')!.id,
      buyerCompanyId: view.companies.find(c => c.controllerId === 'guest')!.id,
      commodityId: 'oil' as const, price: view.commodities.find(c => c.id === 'oil')!.price, lots: 2, turns: 2 };
    expect(table.applyAction('host', { type: 'offerContract', ...terms }, 1).ok).toBe(true);
    const id = table.getView('guest')!.self!.offers![0].id;
    expect(table.counterOffer('guest', id, terms.price * .99, 1).ok).toBe(true);
    expect(table.getView('host')!.self!.offers!.find(o => o.id !== id)).toMatchObject({ ...terms, price: terms.price * .99, status: 'pending', fromId: 'guest', toId: 'host' });
  });

  it('shares a seed-free lobby and delivers individual views to the correct recipients', () => {
    const received: { id: string; snapshot: PeerSnapshot }[] = [];
    const authority = createPeerAuthority({ ...options, onSnapshot: (id, snapshot) => received.push({ id, snapshot }) });
    authority.joinPlayer({ id: 'guest', name: 'Guest' });
    expect(authority.getLobby('guest').you).toBe('guest');
    expect(authority.getLobby().hostId).toBe('host');
    expect('seed' in authority.getLobby().config).toBe(false);
    const lobby = authority.getLobby();
    lobby.players.length = 0;
    expect(authority.getLobby().players).toHaveLength(3);
    authority.startGame();
    const views = received.filter((event) => event.snapshot.kind === 'game');
    expect(views).toHaveLength(2);
    for (const { id, snapshot } of views) {
      if (snapshot.kind !== 'game') throw new Error('wrong snapshot');
      expect(snapshot.view.you).toBe(id);
      expect('state' in snapshot).toBe(false);
      expect('rngState' in snapshot.view).toBe(false);
      expect('scheduledNews' in snapshot.view).toBe(false);
      expect(snapshot.view.companies.filter((c) => c.private).every((c) => c.controllerId === id)).toBe(true);
    }
    expect(authority.getView('missing')).toBeNull();
    expect(authority.getView('bot1')).toBeNull();
  });

  it('applies actions only for a connected human and enforces ownership and the displayed quarter', () => {
    const authority = joined();
    const host = authority.getView('host')!;
    const company = host.companies.find((c) => c.controllerId === 'host')!;
    const before = authority.exportHostSave();
    expect(authority.applyAction('guest', { type: 'setProductDecisions', companyId: company.id, productId: company.products[0].id, production: 5 }, 1).ok).toBe(false);
    expect(authority.applyAction('bot1', { type: 'takePersonalLoan', amount: 1 }, 1).ok).toBe(false);
    expect(authority.applyAction('constructor', { type: 'takePersonalLoan', amount: 1 }, 1).ok).toBe(false);
    expect(authority.applyAction('guest', { type: 'takePersonalLoan', amount: 1 }, 0).ok).toBe(false);
    expect(authority.exportHostSave()).toBe(before);
    expect(authority.applyAction('guest', { type: 'takePersonalLoan', amount: 1 }, 1).ok).toBe(true);
    authority.setConnected('guest', false);
    expect(authority.applyAction('guest', { type: 'takePersonalLoan', amount: 1 }, 1).ok).toBe(false);
  });

  it('closes once when all connected humans are ready, never on a stale message', () => {
    const authority = joined();
    expect(authority.ready('host', true, 1).ok).toBe(true);
    expect(authority.getView('host')?.turn).toBe(1);
    expect(authority.ready('guest', true, 1).ok).toBe(true);
    expect(authority.getView('host')?.turn).toBe(2);
    const after = authority.exportHostSave();
    expect(authority.ready('guest', true, 1).ok).toBe(false);
    expect(authority.exportHostSave()).toBe(after);
    expect(authority.getView('guest')?.players.every((p) => !p.ready)).toBe(true);
  });

  it('stops waiting for a disconnected guest but pauses when nobody is connected', () => {
    const authority = joined();
    authority.ready('host', true, 1);
    authority.setConnected('guest', false);
    expect(authority.getView('host')?.turn).toBe(2);
    authority.setConnected('host', false);
    expect(authority.getView('host')?.turn).toBe(2);
    expect(authority.ready('host', true, 2).ok).toBe(false);
    authority.setConnected('host', true);
    authority.setConnected('guest', true);
    expect(authority.getView('host')?.turn).toBe(2);
    expect(authority.getView('guest')?.players.find((p) => p.id === 'guest')?.ready).toBe(false);
  });

  it('lets a guest revoke readiness while another human is still deciding', () => {
    const authority = joined();
    authority.ready('guest', true, 1);
    authority.ready('guest', false, 1);
    authority.ready('host', true, 1);
    expect(authority.getView('host')?.turn).toBe(1);
  });

  it('keeps an interrupted final ready signal and its preceding game state atomic', () => {
    const authority = joined();
    authority.ready('host', true, 1);
    const before = authority.exportHostSave();
    const resolve = vi.spyOn(core, 'resolveTurn').mockImplementationOnce((state) => {
      state.turn = 99;
      state.players.host.cash = -1000;
      throw new Error('interruption');
    });
    try {
      expect(authority.ready('guest', true, 1).ok).toBe(false);
      expect(authority.exportHostSave()).toBe(before);
      expect(authority.getView('guest')?.players.find((p) => p.id === 'guest')?.ready).toBe(false);
    } finally { resolve.mockRestore(); }
  });

  it('bounds seats to eight, preserves the host and freezes lobby changes after start', () => {
    const authority = createPeerAuthority({ ...options, botCount: 6 });
    expect(authority.joinPlayer({ id: 'guest', name: 'Guest' }).ok).toBe(true);
    expect(authority.getLobby().players).toHaveLength(8);
    expect(authority.joinPlayer({ id: 'guest2', name: 'Guest 2' }).ok).toBe(false);
    expect(authority.removePlayer('host').ok).toBe(false);
    expect(authority.removePlayer('bot6').ok).toBe(true);
    expect(authority.joinPlayer({ id: 'guest2', name: 'Guest 2' }).ok).toBe(true);
    authority.startGame();
    expect(authority.configure({ totalTurns: 24 }).ok).toBe(false);
    expect(authority.addBot().ok).toBe(false);
    expect(authority.updatePlayer('guest', { name: 'Changed' }).ok).toBe(false);
    expect(authority.joinPlayer({ id: 'extra', name: 'Extra' }).ok).toBe(false);
  });

  it('completes a shared game and rejects further moves after the final results', () => {
    const authority = joined();
    for (let turn = 1; turn <= 8; turn++) {
      expect(authority.ready('host', true, turn).ok).toBe(true);
      expect(authority.ready('guest', true, turn).ok).toBe(true);
    }
    expect(authority.getPhase()).toBe('finished');
    expect(authority.getView('host')?.results?.ranking).toHaveLength(3);
    expect(authority.getView('guest')?.results).toEqual(authority.getView('host')?.results);
    expect(authority.ready('host', true, 8).ok).toBe(false);
    expect(authority.applyAction('guest', { type: 'takePersonalLoan', amount: 1 }, 8).ok).toBe(false);
  });

  it('restores a host save without rerunning bots and waits for new guest channels', () => {
    const authority = joined();
    authority.ready('host', true, 1);
    authority.ready('guest', true, 1);
    const save = authority.exportHostSave();
    const restored = createPeerAuthority({ name: 'Other' });
    expect(restored.importHostSave(save).ok).toBe(true);
    expect(restored.getSessionId()).toBe(authority.getSessionId());
    expect(restored.getView('host')?.turn).toBe(2);
    expect(restored.getView('guest')?.players.find((p) => p.id === 'guest')?.connected).toBe(false);
    expect(restored.joinPlayer({ id: 'guest' }).ok).toBe(true);
    expect(restored.getView('guest')?.players.find((p) => p.id === 'guest')?.connected).toBe(true);
    const originalState = JSON.parse(save).state;
    const restoredState = JSON.parse(restored.exportHostSave()).state;
    for (const p of Object.values(restoredState.players) as { ready: boolean; connected: boolean }[]) {
      p.ready = false;
      p.connected = true;
    }
    expect(restoredState).toEqual(originalState);
  });

  it('refuses malformed host saves without touching the current game', () => {
    const authority = joined();
    const save = authority.exportHostSave();
    const bad = JSON.parse(save);
    bad.state.players.host.cash = null;
    expect(authority.importHostSave(JSON.stringify(bad)).ok).toBe(false);
    expect(authority.importHostSave(save.replace('"players":[', '"__proto__":{},"players":[')).ok).toBe(false);
    expect(authority.importHostSave('{}').ok).toBe(false);
    expect(authority.exportHostSave()).toBe(save);
  });

  it('normalizes lobby names consistently with the engine and retains host edits across settings changes', () => {
    const authority = createPeerAuthority({ ...options, name: 'A   Host' });
    authority.updatePlayer('host', { name: 'The   Host', companyName: 'Friendly  Inc', sectorId: 'crypto' });
    authority.configure({ totalTurns: 12 });
    expect(authority.getLobby().players[0]).toMatchObject({ name: 'The Host', companyName: 'Friendly Inc', sectorId: 'crypto' });
    authority.joinPlayer({ id: 'guest', name: 'A   Guest' });
    authority.startGame();
    const restored = createPeerAuthority();
    expect(restored.importHostSave(authority.exportHostSave()).ok).toBe(true);
  });
});
