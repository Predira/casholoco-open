import { useMemo } from 'react';
import { hexPlaceLabel, type PlayerView } from '@muchomoney/core';
import { useFmt } from '../../../fmt';
import { useRoomLang, useUiLang } from '../../../i18n';
import { hexReadabilityMessages } from '../../../i18n/hexReadability';
import { atlasText } from './atlasText';
import { hexEstimate, hexRanks, type HexReference, type HexSupplyReference } from './hexModel';
import { mapDeliveryEstimate } from './mapDeliveryModel';

interface Sites {
  view: PlayerView;
  reference: HexReference | null;
  supplyReference: HexSupplyReference | null;
  selected: string;
  pinned: string | null;
}

export function SitePicker({ view, reference, supplyReference, selected, pinned, choose, toggle, accept }: Sites & {
  choose: (id: string) => void;
  toggle: () => void;
  accept: () => void;
}) {
  const ui = atlasText(useUiLang());
  const roomLang = useRoomLang();
  const fmt = useFmt();
  // Free-site ranking uses national quarterly margins. Delivery heat colours instead describe local demand.
  const rankings = useMemo(() => supplyReference ? [] : [...hexRanks(view, reference)], [view, supplyReference, reference]);
  const place = (id: string) => hexPlaceLabel(id, roomLang, view.siteSlots);
  return <div className="map-site-strip">
    <button type="button" className="btn tiny map-site-pin" onClick={toggle} aria-pressed={Boolean(pinned)}
      aria-label={pinned ? ui.unpin : ui.pinHere(place(selected))}>
      <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M5 13s4-5 4-8a4 4 0 0 0-8 0c0 3 4 8 4 8ZM9 13h6m-3-3v6" /><circle cx="5" cy="5" r="1" />
      </svg>{pinned ? ui.unpin : ui.pin}
    </button>
    {pinned && pinned !== selected && <button type="button" className="btn tiny map-site-use" onClick={accept}>{ui.keepB}</button>}
    {rankings.length > 0 && <div role="group" aria-label={ui.ranked} title={ui.ranked} className="map-site-ranks">
      <span>{ui.rank}</span>
      {rankings.map(([id, rank]) => {
        const value = hexEstimate(view, reference, id)?.margin;
        const label = ui.rankSite(rank, place(id), value == null ? '—' : fmt.signedMoney(value, 2));
        return <button type="button" key={id} className="btn tiny" onClick={() => choose(id)} aria-pressed={selected === id}
          data-atlas-rank={rank} title={label} aria-label={label}>{rank}</button>;
      })}
    </div>}
  </div>;
}

/** Same profile priced twice for a location decision, then the separate local journey from A to B.
 * No quotes for unknown locations, and no new access to controllers' private data. */
export function SiteComparison({ view, reference, supplyReference, selected, pinned, name }: Sites & { name: string }) {
  const lang = useUiLang();
  const ui = atlasText(lang);
  const geography = hexReadabilityMessages(lang);
  const roomLang = useRoomLang();
  const fmt = useFmt();
  if (!pinned) return null;
  const place = (id: string) => hexPlaceLabel(id, roomLang, view.siteSlots);
  const target = selected !== pinned ? selected : null;
  const a = !supplyReference ? hexEstimate(view, reference, pinned) : null;
  const b = !supplyReference && target ? hexEstimate(view, reference, target) : null;
  const { unitCost: costA } = a ?? {}, { unitCost: costB } = b ?? {};
  const route = target && mapDeliveryEstimate(view, reference, supplyReference, target);
  const signed = (amount: number) => fmt.signedMoney(amount, 2);
  const lot = (amount: number) => fmt.lotPrice(amount, 2);
  const demand = (amount: number) => fmt.lots(amount, 2);
  const display = (amount: number | null | undefined, format: (value: number) => string) =>
    amount != null && Number.isFinite(amount) ? format(amount) : '—';
  // Same zero and range in both columns, including a loss next to a profit.
  const marginBar = (value: number | null | undefined) => {
    if (value == null || a?.margin == null || b?.margin == null) return null;
    const low = Math.min(0, a.margin, b.margin);
    const span = Math.max(0, a.margin, b.margin) - low;
    if (!span || !Number.isFinite(span)) return null;
    return <span aria-hidden="true" className="map-site-bar">
      <i style={{ left: `${100 * (Math.min(0, value) - low) / span}%`, width: `${100 * Math.abs(value) / span}%` }} />
      <i style={{ left: `${-100 * low / span}%` }} />
    </span>;
  };
  return <section className="map-site-comparison" aria-label={ui.rates} aria-live="polite">
    <header><span>{ui.pinMap} · {name}</span><strong>A · {place(pinned)}</strong>
      {target && <strong>B · {place(target)}</strong>}
    </header>
    {!target ? <p>{supplyReference ? ui.chooseTarget : ui.chooseB}</p> : <>
      {!supplyReference && <table>
        <caption>{ui.rates}</caption>
        <thead><tr><th scope="col">{ui.site}</th><th scope="col">A</th><th scope="col">B</th></tr></thead>
        <tbody>
          <tr><th scope="row">{ui.margin}</th><td>{display(a?.margin, signed)}{marginBar(a?.margin)}</td><td>{display(b?.margin, signed)}{marginBar(b?.margin)}</td></tr>
          <tr><th scope="row">{ui.demand}</th><td>{display(a && a.demand, demand)}</td><td>{display(b && b.demand, demand)}</td></tr>
          <tr><th scope="row">{ui.freight}</th><td>{display(a && a.transport, lot)}</td><td>{display(b && b.transport, lot)}</td></tr>
          <tr><th scope="row">{ui.cost}</th><td>{display(costA, lot)}</td><td>{display(costB, lot)}</td></tr>
        </tbody>
      </table>}
      {!supplyReference && <p className="map-site-delta">{a && b && a.margin != null && b.margin != null ?
        <><b>{ui.diff(signed(b.margin - a.margin))}.</b> {ui.simulation}</> : ui.unknown}</p>}
      {route && <div className="map-site-delivery"><strong>{ui.destination} · A → B</strong>
        <dl><dt>{ui.transport}</dt><dd>{display(route.transport, lot)}</dd>
          <dt>{supplyReference ? ui.need : ui.routeDemand}</dt><dd>{display(route.demand, demand)}</dd>
          <dt>{ui.localMargin}</dt><dd>{display(route.totalMargin, signed)}</dd></dl>
        <p>{supplyReference ? geography.supplyDemandBasis : geography.fullDemandBasis}</p>
      </div>}
    </>}
  </section>;
}
