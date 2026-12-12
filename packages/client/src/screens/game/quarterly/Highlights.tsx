import type { CloseRecap, CloseRecapCompany, PlayerView } from '@muchomoney/core';
import { useFmt } from '../../../fmt';
import { useUiLang } from '../../../i18n';
import { quarterCloseMessages } from '../../../i18n/quarterClose';
import { useApp } from '../../../store';
import { compareProduct, followUp, priceMovements, type Comparison } from './reading';
import { readingText } from './readingText';

/** Les titres, les cours et les quantités de ce bloc sont tous ceux de la clôture. */
export function ScoreStory({ recap, change, breakdown }: {
  recap: CloseRecap;
  change?: number;
  breakdown?: CloseRecap['breakdown'];
}) {
  const fmt = useFmt();
  const ui = useUiLang();
  const text = readingText(ui);
  const close = quarterCloseMessages(ui);
  if (!recap.fortune) return null;
  const companies = recap.companies?.filter(c => c.report?.netProfit) ?? [];
  const lead = companies.sort((a, b) => Math.abs(b.report!.netProfit) - Math.abs(a.report!.netProfit))[0];
  const impact = priceMovements(recap)[0];
  const sources = ['sharePrices', 'personalCosts', 'dividendsAndBonuses', 'otherMovements'] as const;
  const driver = breakdown ? [...sources].sort((a, b) => Math.abs(breakdown[b]) - Math.abs(breakdown[a]))[0] : undefined;
  const price = impact ? fmt.lotPrice(impact.perShare, 5) : '';
  return <div className="recap-story">
    {lead?.report && <h3>{text.lead(lead.companyName, fmt.money(Math.abs(lead.report.netProfit)), lead.report.netProfit > 0, change ?? 0)}</h3>}
    <p>{text.distinction}</p>
    {driver && breakdown?.[driver] ? <p className="recap-driver">{text.driver} · <strong>{close[driver]} {fmt.signedMoney(breakdown[driver], 'exact')}</strong></p> : null}
    {impact && <div className="recap-impact" data-price-impact={impact.id}>
      <div>
        <strong>{impact.name}</strong>
        <span>{text.shares(impact.count, fmt.int(impact.count))} × {impact.perShare > 0 ? '+' : ''}{price}</span>
      </div>
      <div>
        <span>{text.effect}</span>
        <strong className={impact.amount < 0 ? 'down' : 'up'}>≈ {fmt.signedMoney(Math.round(impact.amount), 'exact')}</strong>
      </div>
    </div>}
    {impact && <small>{text.priceNote}</small>}
  </div>;
}

/** Seul encart qui lit les réglages actuels. Aucune valeur courante dans les comptes figés. */
export function NextAction({ view, recap, onProduct, onReturn }: {
  view: PlayerView;
  recap: CloseRecap;
  onProduct: (companyId: string, productId: string) => void;
  onReturn?: () => void;
}) {
  const fmt = useFmt();
  const text = readingText(useUiLang());
  const move = followUp(view, recap);
  if (!move || (move.key === 'return' && !onReturn)) return null;
  const name = move.key === 'return' ? undefined : move.product.name + (move.product.hexId ? ' · ' + move.product.hexId : '');
  return <aside className="recap-next" data-next-action={move.key}>
    <div>
      <strong>{text.current(fmt.date(view.turn, view.config.startYear))}</strong>
      {name && <small>{text.today} · {name}</small>}
      <p>{text.prompts[move.key]}</p>
    </div>
    {move.key === 'return'
      ? <button type="button" className="btn primary" onClick={onReturn}>{text.returnAction}</button>
      : <button type="button" className="btn primary" onClick={() => onProduct(move.companyId, move.product.id)}>{text.visit}</button>}
  </aside>;
}

function ComparisonRow({ row }: { row: Comparison }) {
  const fmt = useFmt();
  const text = readingText(useUiLang());
  const money = row.key === 'productionMargin';
  const rounded = (n: number) => Math.round(n * (money ? 10 : 100)) / (money ? 10 : 100);
  const label = (n: number) => money ? fmt.fixed(rounded(n) || 0, 1) : fmt.num(rounded(n) || 0);
  const delta = rounded(rounded(row.actual) - rounded(row.expected));
  return <tr>
    <th scope="row">{text.metrics[row.key]}{money && ' (' + fmt.unit + ')'}</th>
    <td>{label(row.expected)}</td>
    <td>{label(row.actual)}</td>
    <td className={delta === 0 || !money ? undefined : delta > 0 ? 'up' : 'down'}>{delta > 0 ? '+' : ''}{label(delta)}</td>
  </tr>;
}

/** Les rapports peuvent provenir d'une sauvegarde de l'ancien format ou d'un autre appareil.
 * Sans les observations correspondantes, aucune prévision de remplacement n'est calculée. */
export function ForecastReview({ company, turn }: { company: CloseRecapCompany; turn: number }) {
  const fmt = useFmt();
  const text = readingText(useUiLang());
  const forecasts = useApp(s => s.notebook.forecasts);
  const products = company.report?.products;
  if (!products?.length || company.report?.turn !== turn) return null;
  let hasForecast = false;
  let hasMargin = false;
  const tables = products.map(p => {
    const rows = compareProduct(turn, company.companyId, p, forecasts);
    if (rows.length) hasForecast = true;
    if (rows.some(row => row.key === 'productionMargin')) hasMargin = true;
    const unmet = Math.round(((p.demand ?? p.sold) - p.sold) * 100) / 100;
    const stored = Math.round((p.stockLeft ?? 0) * 100) / 100;
    const finding = unmet > 0 ? text.lost(unmet, fmt.num(unmet)) : stored > 0 ? text.extra(stored, fmt.num(stored)) : '';
    if (!rows.length && !finding) return null;
    return <div key={p.productId} className="recap-comparison">
      <h4>{p.name}{p.hexId && ' · ' + p.hexId}</h4>
      {finding && <p className="recap-finding">{finding}</p>}
      {rows.length > 0 && <table data-forecast={p.productId}>
        <thead><tr>{text.headers.map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
        <tbody>{rows.map(row => <ComparisonRow key={row.key} row={row} />)}</tbody>
      </table>}
    </div>;
  });
  return <div className="recap-review">
    <h3>{text.forecast}</h3>
    <small>{hasForecast ? text.forecastIntro : text.noForecast}</small>
    {tables}
    {hasForecast && <small>{text.targetNote}</small>}
    {hasMargin && <small>{text.forecastNote}</small>}
  </div>;
}
