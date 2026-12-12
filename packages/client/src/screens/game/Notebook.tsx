import { useState } from 'react';
import type { JournalIssue } from '@muchomoney/core';
import { useGame } from '../../hooks/useGame';
import { useApp } from '../../store';
import { updateNotebook } from '../../api';
import { firstEviction, pin } from '../../notebook';
import { useUiLang, useContent } from '../../i18n';
import { useFmt } from '../../fmt';
import { STARTUP_MIN_INVESTMENT } from '../../rules';
import { exposure, quarterNotes } from './ledger';
import './notebook.css';

export function Receipts({ turn }: { turn: number }) {
  const { view } = useGame();
  const fmt = useFmt();
  const fr = useUiLang() === 'fr';
  const content = useContent();
  const orders = useApp(s => s.notebook).receipts.filter(o => o.turn === turn);
  if (!orders.length) return null;
  const labels = fr ? { buyShares:'Achat d’actions', sellShares:'Vente d’actions', buyCommodity:'Achat', sellCommodity:'Vente', ceoBonus:'Bonus' }
    : { buyShares:'Bought shares', sellShares:'Sold shares', buyCommodity:'Bought', sellCommodity:'Sold', ceoBonus:'Bonus' };
  return <section className="receipt-book">
    <h4>{fr ? 'Opérations déjà exécutées' : 'Orders already filled'}</h4>
    {orders.map((order, i) => <div key={i}>
      <span>{labels[order.kind]} · {view.companies.find(c => c.id === order.companyId)?.name}
        {order.commodity ? ` · ${content.commodities[order.commodity].name} · ${fmt.lots(order.quantity)}` :
          order.kind !== 'ceoBonus' && ` × ${fmt.int(order.quantity)}`}</span>
      <strong>{order.commodity ? (fr ? 'Entreprise' : 'Company') : (fr ? 'Perso' : 'Personal')} {fmt.signedMoney(order.cashChange)}</strong>
    </div>)}
  </section>;
}

export function PinRumor({ turn, index }: { turn: number; index: number }) {
  const notes = useApp(s => s.notebook);
  const fr = useUiLang() === 'fr';
  const { view } = useGame();
  const selection = notes.pins.find(p => p.turn === turn);
  if (view.phase !== 'playing' || view.turn !== turn || turn === view.config.totalTurns || selection?.choice === 'source') return null;
  return <div className="rumor-choices" role="group" aria-label={fr ? 'Épingler une seule rumeur pour demain' : 'Pin one rumour for next quarter'}>
    {(['trust', 'ignore'] as const).map(choice => {
      const active = selection?.index === index && selection.choice === choice;
      return <button key={choice} type="button" className="btn tiny ghost" aria-pressed={active}
        onClick={() => updateNotebook(active ? { ...notes, pins:notes.pins.filter(p => p.turn !== turn) } : pin(notes, { turn, index, choice }))}>
        {choice === 'trust' ? (fr ? 'J’y crois' : 'I believe it') : (fr ? 'Je l’écarte' : 'I doubt it')}
      </button>;
    })}
    {selection?.index === index && <small>{fr ? 'Épinglée dans votre carnet privé. Suivi au prochain numéro.' : 'Pinned privately. Follow up next issue.'}</small>}
  </div>;
}

export function FollowUp({ turn }: { turn: number }) {
  const { view } = useGame();
  const fmt = useFmt();
  const fr = useUiLang() === 'fr';
  const pinned = useApp(s => s.notebook).pins.find(p => p.turn === turn - 1);
  const previous = view.journal.find(j => j.turn === turn - 1);
  if (!pinned || !previous?.rumors[pinned.index]) return null;
  const news = view.journal.find(j => j.turn === turn)?.articles.find(a => a.followsRumor === pinned.index);
  const checked = view.self?.rumorChecks?.find(c => c.turn === turn-1 && c.index === pinned.index);
  return <aside className="rumor-result">
    <h4>{fr ? 'Une source généralement bien informée' : 'A well-informed source'}</h4>
    <q>{previous.rumors[pinned.index].text}</q>
    <p>{pinned.choice === 'source' ? (fr ? 'Votre renseignement privé' : 'Your private tip') :
      pinned.choice === 'trust' ? (fr ? 'Vous y croyiez' : 'You believed it') : (fr ? 'Vous en doutiez' : 'You doubted it')}
      {' · '}{fmt.money(pinned.paid ?? 0)}{checked && (checked.truthful ? (fr ? ' · Vrai' : ' · True') : (fr ? ' · Faux' : ' · False'))}</p>
    <strong>{news ? (fr ? 'Confirmé dans ce numéro — ' : 'Confirmed in this issue — ') + news.title :
      (fr ? 'Aucune confirmation publique dans ce numéro.' : 'No public confirmation in this issue.')}</strong>
  </aside>;
}

export function NotebookPage({ turn }: { turn: number }) {
  const { view } = useGame();
  const fmt = useFmt();
  const fr = useUiLang() === 'fr';
  const notes = useApp(s => s.notebook);
  const entries = quarterNotes(view, notes, turn, fmt, fr);
  return <div className="notebook-page">
    <h3>{fmt.date(turn, view.config.startYear)}</h3>
    {entries.map((text, i) => <p key={i}>{text}</p>)}
    <Receipts turn={turn} />
    <FollowUp turn={turn} />
    <details><summary>{fr ? 'Feuilleter ce numéro' : 'Read this issue'}</summary>
      {view.journal.find(j => j.turn === turn)?.articles.map(a => <section key={a.id}><h4>{a.title}</h4><p>{a.body}</p></section>)}
    </details>
  </div>;
}

export function Challenge() {
  return <><SideGoal type="pots" /><SideGoal type="comeback" /></>;
}

function SideGoal({ type }: { type: 'pots' | 'comeback' }) {
  const { view, me } = useGame();
  const fmt = useFmt();
  const fr = useUiLang() === 'fr';
  const notes = useApp(s => s.notebook);
  const eviction = firstEviction(view);
  const target = eviction && view.players.find(p => p.id === eviction.rival);
  const start = view.companies.find(c => c.founderId === view.you && (c.foundedSectorId === 'yogurts' || c.products.some(p => p.sectorId === 'yogurts')));
  const pots = [1,2].map(turn => notes.pots?.find(p => p.turn === turn));
  const duel = type === 'comeback';
  const accepted = notes.challenge === type || (!duel && !!notes.potsJoined);
  if (duel && (!eviction || !target || eviction.turn + 2 > view.config.totalTurns)) return null;
  if (!duel && !accepted && (!start || view.turn > 2)) return null;
  const toggle = () => updateNotebook(duel ? {
    ...notes, potsJoined: notes.potsJoined || notes.challenge === 'pots' || undefined,
    challenge: accepted ? undefined : 'comeback',
  } : {
    ...notes, potsJoined: accepted ? undefined : true,
    challenge: notes.challenge === 'comeback' ? 'comeback' : accepted ? undefined : 'pots',
  });
  let success = false;
  let resolved = false;
  let description = '';
  if (duel && eviction && target) {
    const end = eviction.turn + 2;
    const recovery = notes.returnTurn !== undefined && notes.returnTurn <= end;
    const pass = me.netWorthHistory.some((v,i) => i+1 >= eviction.turn && i+1 <= end && v > target.netWorthHistory[i]);
    success = recovery || pass;
    resolved = success || me.netWorthHistory.length >= end;
    if (!accepted && resolved) return null;
    description = fr ? `D’ici fin ${fmt.date(end,view.config.startYear)}, reprenez une direction ou dépassez ${target.name} à une clôture. Start-up dès ${fmt.money(STARTUP_MIN_INVESTMENT)}. Écart actuel ${fmt.signedMoney(me.netWorth-target.netWorth)}.`
      : `By the end of ${fmt.date(end,view.config.startYear)}, run a company again or close ahead of ${target.name}. A startup takes ${fmt.money(STARTUP_MIN_INVESTMENT)}. Live gap ${fmt.signedMoney(me.netWorth-target.netWorth)}.`;
  } else {
    description = fr ? 'Vendez plus de yaourts au deuxième trimestre sans augmenter les lots périmés.' :
      'Sell more yogurt in the second quarter without increasing spoilage.';
    const [a,b] = pots;
    if (a && b) {
      resolved = true;
      success = b.sold > a.sold && b.spoiled <= a.spoiled;
    } else if (me.netWorthHistory.length >= 2) description += fr ? ' Données insuffisantes pour conclure.' : ' Not enough data to decide.';
  }
  return <section className="side-goal">
    <h4>{duel ? (fr ? 'Le conseil d’administration vous remercie' : 'The board thanks you for your service') : (fr ? 'Le dernier pot' : 'The last pot')}</h4>
    <p>{description}</p>
    {!duel && <div className="pot-scores">{pots.map((p,i) => <span key={i}><b>{fr ? 'T' : 'Q'}{i+1}</b> {p ?
      (fr ? `${fmt.num(p.sold)} vendus · ${fmt.num(p.spoiled)} périmés` :
        `${fmt.num(p.sold)} sold · ${fmt.num(p.spoiled)} spoiled`) : '—'}</span>)}</div>}
    {accepted && resolved ? <strong>{success ? (fr ? 'Défi réussi' : 'Challenge met') : (fr ? 'Défi manqué' : 'Challenge missed')}</strong>
      : view.phase === 'playing' && <button type="button" className="btn tiny ghost" onClick={toggle}>
        {accepted ? (fr ? 'Quitter le défi' : 'Leave challenge') : (fr ? 'Relever le défi · hors classement' : 'Accept challenge · no score impact')}
      </button>}
  </section>;
}

export function PersonalColumn({ issue, openStock, openFactory, goTo }: {
  issue: JournalIssue; openCompany?: (id: string) => void; openStock?: (id: string) => void;
  openFactory?: (id: string, product: string) => void; goTo?: (id: 'markets' | 'commodities' | 'map') => void;
}) {
  const { view, me, myCompanies } = useGame();
  const notes = useApp(s => s.notebook);
  const fmt = useFmt();
  const lang = useUiLang();
  const content = useContent();
  const fr = lang === 'fr';
  const [archive, setArchive] = useState(false);
  const current = issue.turn === view.turn;
  const closed = view.phase === 'finished' ? view.turn : issue.turn - 1;
  const hit = current ? exposure(view, issue) : undefined;
  const business = hit?.company ?? myCompanies[0];
  const product = hit?.product ?? business?.products[0];
  const own = product?.private;
  const next = view.turn >= 3 && view.turn <= 5 && myCompanies.reduce((sum,c) => sum+c.products.length,0) === 1;
  const summary = closed > 0 ? quarterNotes(view, notes, closed, fmt, fr) : [];
  const holding = view.companies.find(c => c.holdings[me.id] > 0);
  return <section id="player-journal" tabIndex={-1} className="personal-column" lang={lang}>
    <h3 className="rubric">{fr ? 'Votre journal de bord' : 'Your logbook'}</h3>
    {current && business && product && own && <>
      {hit && <p className="column-related"><b>{hit.commodity ? content.commodities[hit.commodity].name : content.sectors[product.sectorId].name}</b> · {hit.story.title}</p>}
      <p>{hit?.commodity ? (fr ? `${product.name} consomme cette matière. Vérifiez vos réserves avant de commander.` :
        `${product.name} needs this input. Check your reserves before ordering.`) : fr ?
          `${product.name} dispose de ${fmt.lots(own.production+own.stock)} (stock et production). ` :
          `${product.name} has ${fmt.lots(own.production+own.stock)} available including stock. `}
        {!hit?.commodity && own.estimate && (fr ? `Demande estimée à ${fmt.lots(own.estimate.demand)}.` : `Estimated demand is ${fmt.lots(own.estimate.demand)}.`)}</p>
      <div className="column-money">
        <span>{business.name}<b>{fmt.money(business.cash)}</b></span>
        <span>{fr ? 'Votre compte' : 'Your account'}<b>{fmt.money(me.cash)}</b></span>
      </div>
      {openFactory && <button className="btn ghost tiny" type="button" onClick={() => openFactory(business.id, product.id)}>{fr ? 'Voir l’Atelier' : 'Open workshop'} →</button>}
      {hit?.commodity && goTo && <button type="button" className="btn ghost tiny" onClick={() => goTo('commodities')}>{fr ? 'Mes matières' : 'My inputs'} →</button>}
      {next && goTo && <p>{fr ? 'Un seul produit porte vos ventes. Comparez le coût d’un lancement à celui d’une extension.' :
        'All sales depend on one product. Compare the cost of launching a new one with expanding capacity.'}{' '}
        <button type="button" className="btn tiny ghost" onClick={() => goTo('markets')}>{fr ? 'Comparer les secteurs' : 'Compare sectors'}</button></p>}
    </>}
    {current && !business && <>
      <p>{fr ? 'Vous pouvez rester investisseur ou fonder une société.' : 'You can stay an investor or start a new company.'}</p>
      {holding && openStock && <button type="button" className="btn tiny ghost" onClick={() => openStock(holding.id)}>{holding.name} →</button>}
    </>}
    {summary.length > 0 && <div className="column-close"><b>{fr ? 'Clôture' : 'Close'} · {fmt.date(closed,view.config.startYear)}</b>
      <p>{summary[0]}</p>{summary.length > 1 && <p>{summary[summary.length-1]}</p>}</div>}
    <FollowUp turn={issue.turn}/>
    {current && <Challenge />}
    <details onToggle={event => setArchive(event.currentTarget.open)}><summary>{fr ? 'Relire mes décisions' : 'Review my decisions'}</summary>
      {archive && Array.from({ length:issue.turn }, (_,i) => issue.turn-i).map(turn =>
        <details key={turn}><summary>{fmt.date(turn,view.config.startYear)}</summary><NotebookPage turn={turn}/></details>)}
    </details>
  </section>;
}
