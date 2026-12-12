import { useRef, useState } from 'react';
import type { CompanyView } from '@muchomoney/core';
import { COMMODITIES } from '@muchomoney/core';
import { sendAction } from '../../api';
import { IS_PEER } from '../../edition';
import { useGame } from '../../hooks/useGame';
import { InfoTip, Section } from '../../components/bits';
import { EMERGENCY_PURCHASE_MARKUP, commodityOrderMax } from '../../rules';
import { cx } from '../../util';
import { useContent, useT } from '../../i18n';
import { Rich } from '../../i18n/Rich';
import { useFmt } from '../../fmt';
import type { TabId } from '../GameScreen';
import type { MapIntent } from './mapIntent';

import { closeIsShort, closeReserve, materialGaps, tenths, type MaterialGap } from './materialQuote';
import { MaterialQuoteButton, QuantityBreakdown } from './MaterialQuoteButton';
export { closeIsShort, closeReserve, materialGaps, type MaterialGap } from './materialQuote';

const EPS = 1e-6;
/**
 * « Matières pour ce trimestre » (« Mon entreprise », sous les produits) : une ligne par matière qui manquera, avec le
 * coût d'un achat maintenant face à l'achat d'urgence de la clôture et un bouton qui n'achète qu'au clic ; sinon
 * « Matières couvertes ». Lit les réglages enregistrés : avec l'enregistrement au relâcher, ceux à l'écran.
 */
export function CompanyMaterials({ company, goTo, openMapFor }: { company: CompanyView; goTo: (tab: TabId) => void; openMapFor: (intent: MapIntent) => void }) {
  const { view } = useGame();
  const t = useT();
  const m = t.materials;
  const fmt = useFmt();
  const gaps = materialGaps(company, view.commodities, view.turn, view.self?.contracts ?? []);
  const reserve = closeReserve(company);
  // Le lien nomme l'onglet comme la barre, sans son emoji.
  const tab = t.game.tabs.commodities.replace(/^\S+\s/, '');
  return (
    <Section
      title={
        <>
          {m.title} <InfoTip text={m.tip(fmt.num(EMERGENCY_PURCHASE_MARKUP))} align="left" />
        </>
      }
      className="company-materials"
      aside={
        <span className="row wrap company-materials-links">
          <button type="button" className="btn small" onClick={() => openMapFor({ kind: 'deposit', companyId: company.id })}>
            {t.company.bidOnDeposit}
          </button>
          <button type="button" className="btn small ghost" onClick={() => goTo('commodities')}>
            {m.detail(tab)}
          </button>
        </span>
      }
    >
      {gaps.length === 0 ? (
        <p className="small up material-covered">{m.covered}</p>
      ) : (
        <>
          {/* Clôture déjà à court : aucun achat mis en avant, et le bandeau du haut dit quoi faire. */}
          {closeIsShort(company) && <p className="small warn material-short">{m.closeShort}</p>}
          <ul className="material-gaps">
            {gaps.map((gap) => (
              <MaterialGapRow key={gap.commodityId} company={company} gap={gap} reserve={reserve} />
            ))}
          </ul>
        </>
      )}
      <MaterialQuoteButton key={company.id} companyId={company.id} />
    </Section>
  );
}

export function MaterialGapRow({ company, gap, reserve }: { company: CompanyView; gap: MaterialGap; reserve: number }) {
  const t = useT();
  const m = t.materials;
  const fmt = useFmt();
  const content = useContent();
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const { view } = useGame();
  const expectedPrice = view.commodities.find(c => c.id === gap.commodityId)?.price;
  const label = content.commodities[gap.commodityId];
  const name = `**${label?.emoji ?? COMMODITIES[gap.commodityId]?.emoji ?? ''} ${label?.name ?? gap.commodityId}**`;
  const missing = tenths(gap.missing);
  const owed = tenths(gap.undeliverable);
  const head = missing > 0 ? m.gap(name, m.short(fmt.num(missing), missing)) : name;
  const kept = fmt.money(reserve);
  const capNote =
    gap.lots < 1
      ? reserve > 0 ? m.noCashReserve(kept) : m.noCash
      : gap.cap === 'order'
        ? m.cappedOrder(fmt.lots(commodityOrderMax(gap.commodityId)))
        : gap.cap === 'cash'
          ? reserve > 0 ? m.cappedReserve(fmt.lots(gap.lots), kept) : m.cappedCash(fmt.lots(gap.lots))
          : null;
  const notes = [capNote, gap.lots > 0 ? m.cashAfter(fmt.money(gap.cashAfter)) : null].filter(Boolean).join(' · ');
  // Pourquoi le bouton n'est pas mis en avant, ou achète plus que le manque : une bulle atteignable au clavier.
  const tip = [
    gap.lots > 0 && !gap.cheaperNow && m.notCheaper,
    gap.lots > gap.missing + gap.undeliverable + EPS && m.wholeLots(fmt.lots(gap.lots)),
  ]
    .filter((x): x is string => typeof x === 'string')
    .join(' ');
  const buy = async () => {
    if (sending.current || gap.lots < 1) return;
    sending.current = true;
    setBusy(true);
    try {
      await sendAction({ type: 'buyCommodity', companyId: company.id, commodityId: gap.commodityId, lots: gap.lots,
        ...(IS_PEER ? { expectedPrice, expectedCash: company.cash } : {}) });
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };
  return (
    <li className="material-gap" data-commodity={gap.commodityId}>
      <div className="material-gap-text">
        <Rich text={head} /> <span className="muted">— {m.costs(fmt.money(gap.now), fmt.money(gap.atClose), fmt.num(EMERGENCY_PURCHASE_MARKUP))}</span>
        <QuantityBreakdown gap={gap} />
        {notes && <div className="small muted">{notes}</div>}
        {owed > 0 && <div className="small warn">{m.contract(fmt.num(owed), owed)}</div>}
      </div>
      <span className="material-gap-buy">
        <button type="button" className={cx('btn small', gap.primary && 'primary')} disabled={busy || gap.lots < 1} onClick={() => void buy()}>
          {m.buy(fmt.lots(gap.lots > 0 ? gap.lots : gap.wanted))}
        </button>
        {tip && <InfoTip text={tip} align="right" />}
      </span>
    </li>
  );
}
