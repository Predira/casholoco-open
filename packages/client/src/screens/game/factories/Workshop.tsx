/** Explorer les six éléments d'une même scène à la souris, au clavier ou au toucher. */
import { useEffect, useId, useRef, useState } from 'react';
import { useFmt } from '../../../fmt';
import { useT, useUiLang } from '../../../i18n';
import { factoryLevel } from './model';
import { PlotScene, type Station } from './PlotScene';
import { workshopLots, type SceneProps } from './useSceneProps';
import { workshopText } from './workshopText';

export function Workshop({ scene, still, rnd, marketing }: { scene: SceneProps; still: boolean; rnd: number; marketing: number }) {
  const fmt = useFmt();
  const t = useT();
  const text = workshopText(useUiLang());
  const id = useId();
  const [picked, setPicked] = useState<Station>();
  const root = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  // Un réseau peut compter de nombreux sites. Les sites hors écran restent en mode miniature fixe.
  useEffect(() => {
    if (still || !root.current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(root.current);
    return () => observer.disconnect();
  }, [still]);

  const { model, texts: { tips } } = scene;
  const { flow, sectorId } = model;
  const load = flow.capacity ? flow.planned / flow.capacity : 0;
  const values: [Station, string, string][] = [
    ['lab', t.product.rnd, fmt.money(rnd)],
    ['factory', text.production, fmt.lots(flow.planned)],
    ['stock', t.product.stock, workshopLots(fmt, flow.stock)],
    ['shop', t.factories.price, model.priceLabel],
    ['billboard', t.product.marketing, fmt.money(marketing)],
    ['walkers', text.projected, flow.sales !== null ? '≈ ' + workshopLots(fmt, flow.sales) : '—'],
  ];
  const selected = picked && tips[picked] ? picked : undefined;
  const inspect = (station: Station) => setPicked(current => current === station ? undefined : station);
  const tip = selected === 'factory'
    ? [flow.capacity ? text.level(factoryLevel(flow.capacity, sectorId)) : '', flow.capacity || !tips.crane ? tips.factory : '', tips.crane].filter(Boolean).join(' · ')
    : selected ? tips[selected] : text.inspect;
  return <div ref={root} className="workshop">
    <PlotScene {...scene} still={still || !visible} selected={selected} onSelect={inspect} />
    <div role="group" aria-label={text.stations} className="station-select">
      {values.map(([station, label, value]) => <button key={station} type="button" aria-pressed={selected === station}
        aria-controls={id} disabled={!tips[station]} onClick={() => inspect(station)}>
        <span>{label}</span>
        <strong>{value}</strong>
      </button>)}
    </div>
    <p id={id} aria-live="polite" className="station-tip small">{tip}</p>
    <div className="workshop-load">
      <span>{flow.status === 'building' ? text.next : text.load}</span>
      {flow.status === 'building' ? <b>{fmt.lots(flow.pending)}</b> : <>
        <span className="workshop-track" aria-hidden><span style={{ width: load * 100 + '%' }} /></span>
        <b>{fmt.pct(load, 0)}</b>
        <span>{fmt.int(flow.planned)} / {fmt.lots(flow.capacity)}</span>
        {flow.pending > 0 && <span>{t.factories.pending(fmt.lots(flow.pending))}</span>}
      </>}
    </div>
  </div>;
}
