import type { JournalIssue, PlayerView } from '@muchomoney/core';
import type { Fmt } from '../../fmt';
import type { Notebook } from '../../notebook';

export function preciseScore(value: number, scores: number[], fmt: Fmt) {
  const others = scores.filter(n => n !== value && fmt.money(n) === fmt.money(value));
  if (!others.length) return fmt.money(value);
  for (const precision of [2, 3, 4, 5, 6]) {
    const label = fmt.money(value, precision);
    if (others.every(n => fmt.money(n, precision) !== label)) return label;
  }
  return fmt.money(value, 'exact');
}

/** Match a news item to public industry tags and current, privately controlled products. */
export function exposure(view: PlayerView, issue: JournalIssue) {
  const controlled = view.companies.filter(c => c.status === 'active' && c.controllerId === view.you);
  const items = issue.articles.filter(a => a.kind === 'news' || a.kind === 'headline');
  for (const story of items) {
    for (const c of controlled) {
      for (const p of c.products) {
        const inputs = view.sectors.find(s => s.id === p.sectorId)?.inputs;
        const commodity = story.commodityIds?.find(id => inputs?.[id]);
        if (commodity || story.sectorIds?.includes(p.sectorId) || story.companyIds?.includes(c.id))
          return { story, company:c, product:p, commodity };
      }
    }
  }
}

export function quarterNotes(view: PlayerView, notes: Notebook, turn: number, fmt: Fmt, fr: boolean) {
  const entries: string[] = [];
  const me = view.players.find(p => p.id === view.you);
  const history = me?.netWorthHistory ?? [];
  const score = history[turn - 1], prior = history[turn - 2];
  const company = (id: string) => view.companies.find(c => c.id === id);
  const rival = (id: string) => view.players.find(p => p.id === id)?.name;
  const replies = notes.replies.filter(r => r.turn === turn);
  for (const r of replies) {
    const name = rival(r.rival), business = company(r.companyId)?.name;
    if (!name || !business) continue;
    entries.push(fr ? `${name} ${r.accepted ? 'accepte' : 'refuse'} votre offre sur ${fmt.int(r.shares)} actions ${business} à ${fmt.sharePrice(r.price)} l’unité.` :
      `${name} ${r.accepted ? 'accepts' : 'declines'} your offer for ${fmt.int(r.shares)} shares in ${business} at ${fmt.sharePrice(r.price)} each.`);
  }
  const stories = view.journal.find(j => j.turn === turn)?.articles ?? [];
  for (const a of stories) {
    const e = a.event;
    if (e && (e.actorId === view.you || e.subjectId === view.you || e.leaderId === view.you || e.leaderIds?.includes(view.you)))
      entries.push(a.title);
  }
  for (const f of notes.forecasts.filter(f => f.turn === turn)) {
    const report = company(f.companyId)?.reports.find(r => r.turn === turn);
    const p = report?.products.find(item => item.productId === f.productId);
    if (!p) continue;
    const stock = p.stockLeft === undefined ? '' : fr ? `, ${fmt.lots(p.stockLeft)} en réserve` : `, ${fmt.lots(p.stockLeft)} left`;
    entries.push(fr ? `${p.name} trouve preneur pour ${fmt.lots(p.sold)} contre ${fmt.lots(f.sales)} prévus${stock}.` :
      `${p.name} sold ${fmt.lots(p.sold)} against a forecast of ${fmt.lots(f.sales)}${stock}.`);
  }
  if (score !== undefined) entries.push(prior === undefined
    ? (fr ? `Première clôture. Votre fortune atteint ${fmt.money(score)}.` : `First close. Your wealth stands at ${fmt.money(score)}.`)
    : (fr ? `Vous terminez à ${fmt.money(score)} (${fmt.signedMoney(score - prior)} depuis la clôture précédente).` :
      `You close at ${fmt.money(score)} (${fmt.signedMoney(score - prior)} since last quarter).`));
  return entries;
}

export function turningPoints(view: PlayerView, notes: Notebook, fmt: Fmt, fr: boolean) {
  const history = view.players.find(p => p.id === view.you)?.netWorthHistory ?? [];
  const changes = history.slice(1).map((value, i) => ({ turn:i+2, delta:value-history[i] }));
  if (changes.length < 2) return [];
  const sorted = [...changes].sort((a,b) => b.delta-a.delta);
  const best = sorted[0], worst = sorted[sorted.length-1];
  const snapshots = (row: typeof best, title:string) => ({
    title, turn:row.turn, text:`${fmt.money(history[row.turn-2])} → ${fmt.money(history[row.turn-1])} (${fmt.signedMoney(row.delta)})`,
  });
  const reply = notes.replies.find(r => !r.accepted) ?? notes.replies[0];
  const event = view.journal.find(j => j.articles.some(a => a.event?.actorId === view.you || a.event?.subjectId === view.you));
  const order = notes.receipts[0];
  const turn = reply?.turn ?? event?.turn ?? order?.turn ?? 1;
  const story = quarterNotes(view, notes, turn, fmt, fr)[0];
  const personal = order && !event && !reply
    ? `${view.companies.find(c => c.id === order.companyId)?.name ?? ''} · ${fmt.signedMoney(order.cashChange)}` : story;
  return [
    snapshots(best, fr ? 'Meilleure variation' : 'Best movement'),
    snapshots(worst, fr ? 'Le passage difficile' : 'Toughest quarter'),
    { turn, title: reply ? (fr ? 'À la table des négociations' : 'At the bargaining table') :
      (fr ? 'Dans votre carnet' : 'In your notebook'), text: personal ?? (fr ? 'Premiers comptes' : 'First accounts') },
  ];
}
