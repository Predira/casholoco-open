import { useState } from 'react';
import { CITIES, CITY_IDS, SECTORS, zoneOf, type CompanyView, type PlayerView, type ProductView, type ZoneId } from '@muchomoney/core';
import { useContent, useUiLang } from '../../../i18n';
import { useFmt } from '../../../fmt';
import { freightMessages } from '../../../i18n/freight';
import { zoneRows } from '../zoneChoice';
import { atlasText } from './atlasText';
import { currentProductFreight, productFreightClassic } from './freight';
import { zoneLabel } from './MapSheets';

/** A short route ledger for the tracked company, only when we control its product. */
export function AtlasNetwork({ view, company, product, mobile, onZone, onPort }: {
  view: PlayerView;
  company: CompanyView;
  product: ProductView;
  mobile: boolean;
  onZone: (id: ZoneId) => void;
  onPort: () => void;
}) {
  const language = useUiLang();
  const ui = atlasText(language);
  const text = freightMessages(language);
  const { mapNames } = useContent();
  const fmt = useFmt();
  const zone = zoneOf(product).id;
  const rows = zoneRows(product);
  const [target, setTarget] = useState<ZoneId | null>(null);
  if (!rows) return null;
  const fee = currentProductFreight(view, company, product);
  const price = (value: number) => fmt.lotPrice(value, 2);
  const original = rows.find(row => row.isCurrent);
  const alternative = rows.find(row => row.zoneId === target && !row.isCurrent)
    ?? rows.find(row => row.isBest && !row.isCurrent) ?? rows.find(row => !row.isCurrent);
  const label = (id: ZoneId) => zoneLabel(mapNames, id);
  const { unitCost: costA } = original ?? {}, { unitCost: costB } = alternative ?? {};
  const body = <>
    <div className="atlas-route">
      <button type="button" className="btn small ghost" onClick={onPort}>{text.port}</button>
      <span aria-hidden="true">→</span>
      <button type="button" className="btn small" onClick={() => onZone(zone)}>{label(zone)}</button>
    </div>
    {fee.intangible ? <p>{text.intangible}</p> : <dl>
      <dt>{text.materialsLabel}</dt><dd>{text.lotValue(price(fee.materialsCost))}</dd>
      <dt>{text.deliveryLabel}</dt><dd>{text.lotValue(price(fee.deliveryCost))}</dd>
    </dl>}
    <h4>{ui.markets}</h4>
    <div className="atlas-markets">
      {CITY_IDS.map(city => <button key={city} type="button" onClick={() => onZone(city)}>
        <span>{mapNames.cities[city]}</span>
        <span className="atlas-demand"><i style={{ width: fmtWidth(CITIES[city].share) }} /></span>
        <b>{fmt.pct(CITIES[city].share, 0)}</b>
      </button>)}
    </div>
    {costA != null && costB != null && alternative && <div className="atlas-alternative">
      <h4>{ui.pin} · {ui.cost.toLowerCase()}</h4>
      <div><span>A · {label(zone)}</span><strong>{price(costA)}</strong></div>
      <div><label>B <select value={alternative.zoneId} aria-label={ui.site + ' B'} onChange={event => setTarget(event.target.value as ZoneId)}>
        {rows.filter(row => !row.isCurrent).map(row => <option key={row.zoneId} value={row.zoneId}>{label(row.zoneId)}</option>)}
      </select></label><strong>{price(costB)}</strong></div>
      <button type="button" className="btn small ghost" onClick={() => onZone(alternative.zoneId)}>{ui.seeSite} · B</button>
    </div>}
  </>;
  const headline = <><span>{ui.myPlant} · {ui.totalFreight} <b>{price(fee.total)}</b></span>
    <strong>{SECTORS[product.sectorId].emoji} {product.name}</strong></>;
  return <section className="atlas-network">
    {mobile ? <details><summary>{headline}</summary>{body}</details> : <><header>{headline}</header>{body}</>}
  </section>;
}

/** Same scale across all five cities. */
const fmtWidth = (share: number) => `${100 * share}%`;
