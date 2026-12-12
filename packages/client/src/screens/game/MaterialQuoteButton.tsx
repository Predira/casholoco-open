import { useEffect, useRef, useState } from 'react';
import { sendAction } from '../../api';
import { Modal } from '../../components/Modal';
import { useFmt } from '../../fmt';
import { useGame } from '../../hooks/useGame';
import { useContent, useT, useUiLang } from '../../i18n';
import { mapFlowText } from '../../i18n/mapFlows';
import { materialQuoteText } from '../../i18n/materialQuote';
import { getState } from '../../store';
import {
  executeQuote, materialQuote, materialSource, quantitySplit, quoteStillCurrent,
  type MaterialGap, type MaterialQuote, type QuoteOutcome,
} from './materialQuote';
import './materialQuote.css';

export function QuantityBreakdown({ gap }: { gap: MaterialGap }) {
  const ui = materialQuoteText(useUiLang()), text = mapFlowText(useUiLang()), fmt = useFmt();
  if (gap.lots < 1) return null;
  const { required, leftover, uncovered } = quantitySplit(gap.missing, gap.undeliverable, gap.lots);
  const lots = (n: number) => text.lots(fmt.num(n), Math.round(n * 100) / 100);
  if (!leftover && !uncovered) return null;
  return <div className="mq-distribution">{leftover
    ? ui.rounding(lots(required), lots(gap.lots), lots(leftover))
    : ui.partial(lots(gap.lots), lots(uncovered))}</div>;
}

/** Mounted throughout the order, including the final inventory update which clears the last gap. */
export function MaterialQuoteButton({ companyId, showCompany = false }: { companyId: string; showCompany?: boolean }) {
  const { view } = useGame();
  const ui = materialQuoteText(useUiLang()), t = useT(), fmt = useFmt(), content = useContent();
  const [quote, setQuote] = useState<MaterialQuote | null>(null);
  const [outcome, setOutcome] = useState<QuoteOutcome | null>(null);
  const [pending, setPending] = useState(false);
  const lock = useRef(false), mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const source = materialSource(view, companyId, getState().soloVisit);
  if (!quote && !source?.gaps.length) return null;
  const begin = () => {
    if (!source || pending) return;
    lock.current = false; setOutcome(null); setQuote(materialQuote(source));
  };
  const cancel = () => {
    if (pending) return;
    lock.current = false; setOutcome(null); setQuote(null);
  };
  const confirm = async () => {
    if (!quote?.valid || lock.current || outcome) return;
    lock.current = true; setPending(true);
    const report = await executeQuote(quote, () => {
      const current = getState();
      return mounted.current ? materialSource(current.view, companyId, current.soloVisit) : null;
    }, order => sendAction(order, { quiet: true }));
    if (mounted.current) { setOutcome(report); setPending(false); }
  };
  const stale = Boolean(quote && !pending && !outcome && !quoteStillCurrent(quote, source));
  const invalid = quote?.lines.some(line => !line.valid);
  const delta = quote ? quote.wait - quote.now - quote.residual : 0;
  const money = (n: number) => fmt.lotPrice(n, Number.isInteger(n) ? 0 : 1);
  return <>
    {source && source.gaps.length > 0 && <div className="mq-launch">
      {showCompany && <strong>{view.companies.find(c => c.id === companyId)?.name}</strong>}
      <button type="button" className="btn small" disabled={pending} onClick={begin}>{ui.draft}</button>
      <span>{ui.reserved} <b>{fmt.money(source.reserve)}</b> · {ui.spendable} <b>{fmt.money(Math.max(0, source.cash - source.reserve))}</b></span>
    </div>}
    {quote && <Modal title={ui.title} onClose={cancel} wide>
      <div className="mq" aria-busy={pending}>
        {outcome ? <div role="status" className="mq-outcome">
          <h3>{outcome.reason === 'complete' ? ui.success : ui.stopped} · {outcome.accepted.length} / {quote.count}</h3>
          {outcome.reason === 'stale' && <p>{ui.changed}</p>}
          {outcome.reason === 'unconfirmed' && <><p>{outcome.message}</p><p>{ui.check}</p></>}
          {outcome.accepted.length > 0 && <strong>{ui.accepted} · {money(outcome.accepted.reduce((sum, line) => sum + line.now, 0))}</strong>}
          <ul>{outcome.accepted.map(line => <li key={line.commodityId}>{content.commodities[line.commodityId].name}
            {' · '}{fmt.lots(line.lots)} · {money(line.now)}</li>)}</ul>
          <button type="button" className="btn primary" onClick={cancel}>{ui.done}</button>
        </div> : <>
          <p>{ui.intro}</p>
          <dl className="mq-cash">
            <div><dt>{ui.current}</dt><dd>{money(quote.source.cash)}</dd></div>
            <div><dt>{ui.reserved}</dt><dd>{money(quote.source.reserve)}</dd></div>
            <div><dt>{ui.spendable}</dt><dd>{money(Math.max(0, quote.source.cash - quote.source.reserve))}</dd></div>
          </dl>
          {quote.source.risksCut && <p className="warn">{t.materials.closeShort}</p>}
          {quote.lines.map(line => {
            const commodity = content.commodities[line.commodityId];
            return <div key={line.commodityId} className="mq-line">
              <strong>{commodity.emoji} {commodity.name}<small>{ui.need} · {fmt.num(line.required)}</small></strong>
              <label>
                {ui.order}
                <input type="number" inputMode="numeric" min={0} step={1} max={line.max} aria-invalid={!line.valid}
                  aria-label={`${commodity.name} · ${ui.order}`} value={line.input} disabled={pending || stale}
                  onChange={event => {
                    const amounts = Object.fromEntries(quote.lines.map(l => [l.commodityId, l.input]));
                    amounts[line.commodityId] = event.currentTarget.value;
                    setQuote(materialQuote(quote.source, amounts));
                  }} />
                <small>{ui.max} · {line.max}</small>
              </label>
              <dl>
                <div><dt>{ui.now}</dt><dd>{line.valid ? money(line.now) : '—'}</dd></div>
                <div><dt>{ui.wait}</dt><dd>{money(line.wait)}</dd></div>
                {line.valid && <div><dt>{line.uncovered ? ui.remaining : ui.stock}</dt><dd>{fmt.num(line.uncovered || line.leftover)}</dd></div>}
              </dl>
            </div>;
          })}
          <div className="mq-total" aria-live="polite">
            <dl>
              <div><dt>{ui.now}</dt><dd>{invalid ? '—' : money(quote.now)}</dd></div>
              <div><dt>{ui.after}</dt><dd>{invalid ? '—' : money(quote.balance)}</dd></div>
              <div><dt>{ui.residual}</dt><dd>{invalid ? '—' : money(quote.residual)}</dd></div>
              <div><dt>{ui.compare}</dt><dd>{invalid ? '—' : money(quote.now + quote.residual)}</dd></div>
              <div><dt>{ui.wait}</dt><dd>{money(quote.wait)}</dd></div>
              {!invalid && <div className={delta < 0 ? 'down' : 'up'}><dt>{delta < 0 ? ui.extraCost : ui.saving}</dt><dd>{money(Math.abs(delta))}</dd></div>}
            </dl>
            {stale ? <p className="warn">{ui.changed}</p> : !quote.valid && <p className="warn">
              {invalid ? ui.invalid : !quote.count ? ui.empty : ui.unaffordable}
            </p>}
          </div>
          <details><summary>{ui.method}</summary><p>{ui.caveat} {quote.lines.some(l => l.undeliverable > 0) && ui.contracts}</p></details>
          <p>{ui.safety}</p>
          <div className="mq-footer">
            <button type="button" className="btn ghost" onClick={cancel} disabled={pending}>{ui.cancel}</button>
            {stale && source?.gaps.length ? <button type="button" className="btn" onClick={begin}>{ui.refresh}</button>
              : <button type="button" className="btn primary" disabled={!quote.valid || pending || stale} onClick={() => void confirm()}>
                {pending ? ui.sending : ui.submit(quote.count, money(quote.now))}
              </button>}
          </div>
        </>}
      </div>
    </Modal>}
  </>;
}
