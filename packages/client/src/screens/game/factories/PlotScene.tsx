/** Le panorama interactif et la miniature fixe partagent le même modèle. */
import type { ReactNode } from 'react';
import type { SectorId } from '@muchomoney/core';
import type { ProductFlow } from './model';
import { PEN, SectorWorks } from './SectorWorks';
import { District, Laboratory, Hoist, Storefront, Signboard } from './District';
import { Dispatch, Yard, Customers } from './Dispatch';
export { EmptyPlotScene } from './District';

/** Ce que le terrain montre, déjà traduit en quantités à dessiner. */
export interface SceneModel {
  sectorId: SectorId;
  color: string;
  flow: ProductFlow;
  /** Qualité → taille du centre de R&D (1 à 4). */
  lab: number;
  /** Budget R&D → chercheurs aux fenêtres (0 à 6). */
  researchers: number;
  /** Notoriété → panneaux (1 à 5). */
  billboard: number;
  /** Budget marketing → projecteurs (0 à 3). */
  spots: number;
  productName: string;
  priceLabel: string;
  greenwashing: boolean;
}

export interface SceneTexts {
  closed: string;
  opening: string;
  /** Bulles d'aide (survol) : un texte par élément. */
  tips: { lab: string; factory: string; crane?: string; stock: string; shop: string; billboard: string; walkers?: string };
}


export type Station = 'lab' | 'factory' | 'stock' | 'shop' | 'billboard' | 'walkers';

/** Loupe calée sur l'élément actif. Même rapport que la vue d'ensemble
 * pour que les boutons ne se déplacent pas sous les doigts. */
const zoom: Record<Station, string> = {
  lab: '0 50 384 146',
  factory: '74 3 510 194',
  stock: '243 74 320 122',
  shop: '315 48 400 152',
  billboard: '320 20 400 152',
  walkers: '269 92 451 172',
};

interface Props {
  model: SceneModel;
  texts: SceneTexts;
  ariaLabel: string;
  still: boolean;
  mini?: boolean;
  selected?: Station;
  onSelect?: (station: Station) => void;
}

export function PlotScene({ model, texts, ariaLabel, still, mini, selected, onSelect }: Props) {
  const { flow, sectorId } = model;
  // Les six boutons adjacents sont le pendant clavier et tactile de chaque zone.
  const part = (key: Station, body: ReactNode) => {
    const title = texts.tips[key];
    return <g data-station={key} className={selected === key ? 'is-selected' : undefined}
      onClick={onSelect && title ? () => onSelect(key) : undefined}>
      {title && <title>{title}</title>}
      {body}
    </g>;
  };
  return <svg className={mini ? 'plot-scene plot-scene-mini' : 'plot-scene'} viewBox={selected ? zoom[selected] : '0 0 720 274'}
    role="img" aria-label={ariaLabel} stroke={PEN} strokeWidth="1.25" strokeLinejoin="round" strokeLinecap="round">
    <District sector={sectorId} />
    {part('lab', <Laboratory model={model} />)}
    {flow.pending > 0 && <g onClick={onSelect ? () => onSelect('factory') : undefined}>
      <title>{texts.tips.crane}</title>
      <Hoist still={still} />
    </g>}
    {part('factory', <SectorWorks model={model} texts={texts} still={still} />)}
    {part('stock', <Yard model={model} still={still} />)}
    {part('billboard', <Signboard model={model} />)}
    {part('shop', <Storefront model={model} />)}
    {part('walkers', <>
      <Customers flow={flow} still={still} />
      <Dispatch model={model} still={still} />
    </>)}
  </svg>;
}
