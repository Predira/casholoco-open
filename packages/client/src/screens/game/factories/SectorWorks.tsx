/** Atelier en perspective cavalière. Les volumes, l'enseigne et la ligne de fabrication
 * sont propres au secteur. Les huit paliers visuels ne modifient aucune règle. */
import type { SectorId } from '@muchomoney/core';
import type { SceneModel, SceneTexts } from './PlotScene';
import { factoryLevel } from './model';
import { GREEN, LIT, PAPER, shapeOf } from './parts';

export const PEN = '#21313b';

export const PAINT = {
  energy_drinks: { roof: '#ea5437', dark: '#943d36', wall: '#ffd394', sky: '#8acbd5', light: '#fff0bd' },
  gadgets:       { roof: '#16b6bf', dark: '#186184', wall: '#dff7f2', sky: '#7abddd', light: '#edfcfa' },
  scooters:      { roof: '#ffb52e', dark: '#af5226', wall: '#f9e4b7', sky: '#7dbccb', light: '#ffecb3' },
  yogurts:       { roof: '#579956', dark: '#226659', wall: '#fff5cb', sky: '#8acedc', light: '#fffbc7' },
  crypto:        { roof: '#ad86ee', dark: '#4d426d', wall: '#8884bc', sky: '#758dbd', light: '#f7cdad' },
};

/** Produit aussi visible en rayon, sur les colis et sur le véhicule. Origine centrée. */
export function Emblem({ sector }: { sector: SectorId }) {
  switch (sector) {
    case 'energy_drinks':
      return <g transform="rotate(13)" strokeWidth={2}>
        <path d="M-19-33H19L22-27V27L18 33H-18L-22 27V-27Z" fill="#e54431" />
        <path d="M-21-19L21-28V-20L-21-11ZM-21 22L21 13V18L-21 27Z" fill="#a02b2f" stroke="none" />
        <path d="M-16-26V25" fill="none" stroke="#ff9e7f" strokeWidth="4" />
        <path d="M17-25V24" fill="none" stroke="#a02b2f" strokeWidth="6" />
        <rect x="-20" y="29" width="40" height="5" rx="2.5" fill="#c8d8d6" />
        <ellipse rx="20" ry="5" cy="-33" fill="#d4e5e3" />
        <ellipse rx="7" ry="1.8" cx="-5" cy="-33" fill="#758f96" strokeWidth="1" />
        <path d="M1-22H14L3-6H14L-9 24L-4 4H-15Z" fill="#fff164" />
        <path d="M13 21l3-4m-33-4 3-4M-16-8l5-8" stroke={PAPER} />
      </g>;
    case 'gadgets':
      return <g transform="rotate(11)" strokeWidth="2">
        <rect x="-23" y="-35" width="46" height="70" rx="8" fill="#1291a4" />
        <rect x="-25" y="-36" width="46" height="68" rx="8" fill={PEN} />
        <rect x="-22" y="-33" width="40" height="62" rx="6" fill="#54e1d4" />
        <path d="M-21 4L11-32H-5L-21-14ZM-21 8L14-31L17-27L-21 14Z" fill="#abfff3" stroke="none" />
        <rect x="-12" y="-33" width="20" height="5" rx="2.5" fill={PEN} />
        <path d="M-15-6Q-2-17 11-6M-10 0Q-2-7 6 0M-7 22H3" strokeWidth="4" fill="none" />
        <circle cx="-2" cy="5" r="2" fill={PEN} />
      </g>;
    case 'scooters':
      return <g strokeWidth="3">
        {[-29, 30].map(x => <g key={x}>
          <circle cx={x} cy="18" r="11" fill={PEN} />
          <circle cx={x} cy="18" r="5" fill="#ffda62" stroke="#fff1d2" strokeWidth="2" />
        </g>)}
        <path d="M-42 14Q-31-8-16 13H14L24 0L19-27H26L34 16L27 17L25 10L17 22H-17Q-24 1-42 14Z" fill="#ffad16" />
        <path d="M13-28H33" strokeWidth="6" />
        <path d="M-8 17H10" stroke={PAPER} strokeWidth="2" />
        <path d="M-33-1H-17M-27-9H0M-20-17H-10" />
      </g>;
    case 'yogurts':
      return <g strokeWidth="2">
        <path d="M-29-24H29L20 30Q0 38-20 30Z" fill={PAPER} />
        <path d="M-26-16H26L24-7H-24ZM-20 19Q0 26 20 19L19 28Q0 33-19 28Z" fill="#6cbd6c" stroke="none" />
        <rect x="-33" y="-28" width="66" height="9" rx="4" fill="#e3514c" />
        <ellipse rx="33" ry="6" cy="-27" fill="#ffaf8a" />
        <path d="M-8-7Q-26-17-20-3Q-16 4-10 1M9-7Q26-17 20-3Q16 4 10 1" fill={PEN} />
        <rect x="-13" y="-11" width="26" height="28" rx="9" fill="#fff" />
        <path d="M3-10Q5 3 12 1V-5Q11-11 3-10Z" fill={PEN} />
        <ellipse cy="12" rx="13" ry="7" fill="#ffa795" />
        <path d="M-6-2V0M6-2V0M-6 12H-4M4 12H6" strokeWidth="3" />
      </g>;
    case 'crypto':
      return <g strokeWidth="2" transform="rotate(-13)">
        <circle cx="4" r="31" fill="#bb6d33" />
        <circle r="31" fill="#ffbe30" />
        <circle r="26" fill="#ffdb59" strokeDasharray="2 3" stroke="#99501e" />
        <path d="M-28 1Q-26-25 0-28M14 24L21 18" stroke="#fffac6" strokeWidth="3" fill="none" />
        <path d="M0-20L15 0L0 19L-15 0Z" fill="#ffef80" />
        <path d="M0-20V19L15 0ZM-15 0L0 6V19Z" fill="#c8741e" />
      </g>;
  }
}

function Vent({ moving, speed }: { moving: boolean; speed: number }) {
  return <g>
    <circle r="11" fill={PEN} />
    <g fill="#b9c9de" stroke="none">
      {moving && <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur={speed + 's'} repeatCount="indefinite" />}
      <path d="M0 0Q-3-7 3-9Q8-6 0 0M0 0Q7-3 9 3Q6 8 0 0M0 0Q3 7-3 9Q-8 6 0 0M0 0Q-7 3-9-3Q-6-8 0 0" />
    </g>
    <circle r="2.4" fill="#ebe1f2" />
  </g>;
}

function Chimney({ sector, power, still }: { sector: SectorId; power: number; still: boolean }) {
  const { roof, dark } = PAINT[sector];
  if (sector === 'crypto' || sector === 'gadgets') {
    return <g>
      <path d="M-12 0V-64L0-71L12-64V0Z" fill={dark} />
      <path d="M-10-62H10V0H-10Z" fill={roof} />
      <path d="M0-67V-91M-8-77H8" strokeWidth="2" />
      <circle cy="-91" r="3" fill={power > 0 ? LIT : PAPER} />
      {power > 0 && <path d="M8-97Q13-91 8-85M14-101Q23-91 14-81M-8-97Q-13-91-8-85M-14-101Q-23-91-14-81" fill="none" stroke={dark} strokeWidth="2" />}
    </g>;
  }
  if (sector === 'yogurts') {
    return <g>
      <rect x="-16" y="-72" width="32" height="72" rx="5" fill="#ddf0e2" />
      <path d="M8-71V-1" stroke="#85aba3" strokeWidth="10" />
      <path d="M-18-71L-10-82L0-85L10-82L18-71Z" fill="#df5843" />
      <path d="M-16-63H16M-16-43H16M-8-71V-23M-3-71V-23" />
    </g>;
  }
  return <g>
    <path d="M-11 0L-7-84H7L11 0Z" fill={PAPER} />
    <path d="M-7-82H7V-72H-7ZM-8-62H8V-52H-8Z" fill={roof} />
    <path d="M5-83L8-10" stroke={PEN} opacity=".35" strokeWidth="5" />
    <rect x="-9" y="-88" width="18" height="5" rx="2" fill={dark} />
    {power > 0 && [0, 1, 2].slice(0, Math.ceil(power * 3)).map(i =>
      <circle key={i} fill="#fffcf0" stroke="#94a7a5" strokeWidth=".8" opacity=".88" cx={i * 6} cy={-95 - i * 7} r={4 + i * 2}>
        {!still && <animateTransform attributeName="transform" type="translate" values="-2 4;4 -6;10 -10" dur="3.2s" begin={-i + 's'} repeatCount="indefinite" />}
        {!still && <animate attributeName="opacity" values="0;.85;.85;0" dur="3.2s" begin={-i + 's'} repeatCount="indefinite" />}
      </circle>)}
  </g>;
}

function Hall({ sector, roof, power, still, index }: { sector: SectorId; roof: string; power: number; still: boolean; index: number }) {
  const { wall, dark } = PAINT[sector];
  const running = power > 0;
  const server = sector === 'crypto';
  const flat = server || sector === 'gadgets';
  const barn = sector === 'yogurts';
  return <g transform={`translate(${index * 34} 0)`}>
    <path d="M0 0V-50H34V0Z" fill={wall} />
    {flat ? <>
      <path d="M0-50L24-65H58L34-50Z" fill={roof} />
      <path d="M0-43V-50H34V-43Z" fill={dark} />
      {server && <g transform="translate(17 -31)"><Vent speed={2 - power} moving={running && !still} /></g>}
      {server ? [-18, -10].map((y, i) => <g key={i}>
        <rect x="4" y={y} width="26" height="6" rx="1" fill={PEN} />
        <path d={`M7 ${y + 3}h3m3 0h3m4 0h6`} strokeWidth="2" stroke={running ? '#70f8dd' : '#68788f'} />
      </g>) : <>
        <rect x="4" y="-39" width="26" height="33" fill={running ? '#76ddd1' : '#799293'} />
        <path d="M4-18L20-39H28L4-7ZM12-6L30-29V-24L16-6Z" fill={PAPER} stroke="none" opacity=".7" />
        <path d="M4-23H30M17-39V-6" />
      </>}
    </> : <>
      <path d={barn ? 'M0-50L17-68L34-50H0Z' : 'M0-50V-66L34-50Z'} fill={dark} />
      <path d={barn ? 'M17-68L41-83L58-65L34-50Z' : 'M0-66L24-81L58-65L34-50Z'} fill={roof} />
      <path d={barn ? 'M0-50L17-68L34-50' : 'M0-66L34-50'} fill="none" stroke="#ffe8b6" strokeWidth="2" />
      <path d="M0-46H34V-42H0Z" fill={roof} />
      <rect x="5" y="-37" width="24" height="19" fill={running ? '#ffdb68' : '#739193'} />
      <path d="M5-28H29M13-37V-18M21-37V-18" />
      <path d="M5-14H29M5-10H29M5-6H29" opacity=".5" stroke={dark} />
    </>}
  </g>;
}

/** Atelier de préparation derrière les halles. Les extensions masquent progressivement
 * les ateliers auxiliaires, sans cacher la ligne du premier plan. */
function Processing({ sector, moving }: { sector: SectorId; moving: boolean }) {
  const { roof, dark } = PAINT[sector];
  switch (sector) {
    case 'energy_drinks':
      return <g>
        <path d="M7 0V-38H75V0M70-15H134" stroke={PEN} strokeWidth="7" fill="none" />
        <path d="M70-15H134" stroke="#f1ca8c" strokeWidth="4" />
        {[0, 1, 2].map(i => <g key={i} transform={`translate(${i * 27 + 16} 0)`}>
          <rect x="-13" y="-75" width="26" height="66" rx="9" fill="#b9c9b7" />
          <path d="M7-73V-12" stroke="#688691" strokeWidth="7" />
          <path d="M-8-69V-15" stroke="#f2f3d9" strokeWidth="4" />
          <path d="M-13-61H13V-51H-13ZM-13-27H13V-23H-13Z" fill={roof} />
          <circle cy="-40" r="6" fill={PAPER} />
          <path d="M0-40L3-42" strokeWidth="2" />
        </g>)}
        <path d="M16-75V-87H70V-74M43-87V-75" strokeWidth="6" fill="none" />
        <path d="M16-75V-87H70V-74M43-87V-75" stroke="#e99f5f" strokeWidth="3" fill="none" />
      </g>;
    case 'gadgets':
      return <g>
        <path d="M0 0V-64H88V0Z" fill="#37718a" />
        <path d="M0-64L18-75H106L88-64H0ZM88 0V-64L106-75V-10Z" fill={roof} />
        <rect x="7" y="-57" width="74" height="44" fill="#b3eee2" />
        <path d="M8-30L34-56H48L8-16ZM35-14L76-56H80V-48L47-14Z" fill="#f3fcdf" stroke="none" opacity=".8" />
        <path d="M9-20H78" stroke={PEN} strokeWidth="5" strokeDasharray="9 3" />
        {[1, -1].map(side => <g key={side} transform={`translate(${side > 0 ? 20 : 69} -24) scale(${side} 1)`}>
          <path d="M-5 0L1-20H8L5 0Z" fill="#f59437" />
          <g>
            {moving && <animateTransform attributeName="transform" type="rotate" values="-15 4 -20;10 4 -20;-15 4 -20" dur="2.4s" begin={side > 0 ? '0s' : '-1.2s'} repeatCount="indefinite" />}
            <path d="M4-24L18-15V-9L0-17Z" fill="#ffb430" />
            <circle cx="4" cy="-20" r="5" fill={PAPER} />
            <path d="M14-6L17-11L21-6" fill="none" strokeWidth="2" />
          </g>
        </g>)}
        <path d="M11-7H32M54-7H75" stroke={roof} strokeWidth="4" />
      </g>;
    case 'scooters':
      return <g>
        <path d="M1 0V-56H88V0Z" fill={PEN} />
        <path d="M0-55L21-67H106L88-55Z" fill={dark} />
        <path d="M-4-55H90V-43H-4Z" fill={roof} />
        <path d="M0-53H88M0-45H88" stroke={dark} />
        {[0, 1].map(i => <g key={i} transform={`translate(${24 + 40 * i} -21)`}>
          <circle cy="-2" r="17" stroke="#667b7c" fill="#374b55" />
          <path d="M0-19V15M-17-2H17" stroke="#718685" strokeWidth="2" />
          <g transform="scale(.42)"><Emblem sector="scooters" /></g>
        </g>)}
        <path d="M-2-2H89" stroke={roof} strokeWidth="4" strokeDasharray="6 6" />
        <path d="M7-55L21-69M39-55L53-69M70-55L84-69" />
      </g>;
    case 'yogurts':
      return <g>
        <path d="M-9-6Q19-30 100-20V2H-9Z" fill="#71a35f" stroke="none" />
        <path d="M30-16V-59L62-86L95-59V-16Z" fill="#d96243" />
        <path d="M23-55L61-89L103-55" stroke={PEN} strokeWidth="7" fill="none" />
        <path d="M23-55L61-89L103-55" stroke="#fff4d2" strokeWidth="4" fill="none" />
        <path d="M45-16V-50H79V-16ZM46-49L79-17M46-17L79-49" fill="#a33725" stroke="#ffe2c4" strokeWidth="3" />
        <circle cx="62" cy="-65" r="6" fill={LIT} stroke="#fff4d2" strokeWidth="3" />
        <path d="M0-17H91M0-7H91M5-21V0M28-21V0M51-21V0M74-21V0" fill="none" stroke="#fcf1d2" strokeWidth="3" />
        <g transform="translate(22 -4)" strokeWidth="1.5">
          <path d="M0-11V0M5-11V0M21-11V0M26-11V0M0-23Q-6-21-5-13" strokeWidth="3" fill="none" />
          <rect x="-2" y="-26" width="30" height="18" rx="7" fill={PAPER} />
          <path d="M10-25Q7-18 17-17L20-25ZM-1-14Q4-23 9-9H2Z" fill={PEN} />
          <path d="M28-26Q19-37 23-26L27-23M35-26Q47-37 40-26L35-23" fill={PEN} />
          <rect x="24" y="-30" width="15" height="17" rx="6" fill={PAPER} />
          <path d="M28-24V-23M35-24V-23" strokeWidth="2" />
          <ellipse cx="32" cy="-15" rx="8" ry="4" fill="#ffaea0" />
        </g>
      </g>;
    case 'crypto':
      return <g>
        <path d="M8-45L37-84L52-45Z" fill="#71818c" />
        <path d="M9-94Q44-33 63-75Z" fill="#bac8d6" strokeWidth="2" />
        <path d="M54-85L38-106L23-89" fill="none" />
        <circle cx="38" cy="-106" r="4" fill={LIT} />
        <rect y="-54" width="91" height="54" fill={dark} />
        {[0, 1, 2].map(i => <g key={i} transform={`translate(${i * 28 + 17} -34)`}>
          <Vent moving={moving} speed={1.8} />
          <path d="M-8 17H8M-8 23H8" stroke={roof} strokeWidth="3" />
        </g>)}
      </g>;
  }
}

export function SectorWorks({ model, texts, still }: { model: SceneModel; texts: SceneTexts; still: boolean }) {
  const { sectorId: sector, flow, greenwashing } = model;
  const { dark, roof, wall } = PAINT[sector];
  const trim = greenwashing ? GREEN : roof;
  const level = factoryLevel(flow.capacity, sector);
  const { halls, chimneys, tower, flag } = shapeOf(level);
  const power = flow.capacity ? flow.planned / flow.capacity : 0;
  const width = halls * 34;
  // Le quai reste à x=333, les travées s'ajoutent à gauche.
  const x = 299 - width;
  const building = flow.status === 'building';
  if (building || !halls) {
    return <g transform="translate(157 180)">
      <path d="M0 0L31-20H180L149 0Z" fill="#b8aa91" />
      {[0, 35, 70, 105, 140].map(i => <path key={i} transform={`translate(${i})`} d="M0 0V-63L30-81V-20M0-32L30-51" strokeWidth="4" stroke="#745c43" fill="none" />)}
      <path d="M0-63H140L170-81H30ZM0-32H140M30-51H170" stroke="#ca8130" strokeWidth="4" fill="none" />
      <g transform="translate(80 -68) scale(.8)"><Emblem sector={sector} /></g>
      <rect x="4" y="-35" width="157" height="28" fill={LIT} strokeWidth="2" />
      <text x="82" y="-17" fontSize="12" textAnchor="middle" className="scene-sign" stroke="none">{building ? texts.opening : texts.closed}</text>
    </g>;
  }

  return <g transform={`translate(${x} 180)`} data-stage={level} data-sector={sector}>
    <path d={`M-12 0H${width + 67}L${width + 89} -13H44Z`} fill="#443d32" opacity=".25" stroke="none" />
    <g transform={`translate(${136 - x} -2)`}><Processing sector={sector} moving={!still && power > 0} /></g>
    {Array.from({ length: chimneys }, (_, i) =>
      <g key={i} transform={`translate(${i * 42 + 7} ${-31 - (i % 2) * 9})`}>
        <Chimney sector={sector} power={power} still={still} />
      </g>)}
    {tower > 0 && <g transform={`translate(${width + 10} ${tower === 2 ? -130 : -102})`}>
      <path d="M-20 0L-5-8H25V108H-20Z" fill={dark} />
      <rect x="-20" width="32" height="108" fill={wall} />
      <path d="M-20 0H12V6H-20Z" fill={trim} />
      {[12, 24, 36, 48, 60].map(y => <path key={y} d={`M-14 ${y}h8m4 0h8`} stroke={power ? LIT : PEN} strokeWidth="6" />)}
      {flag && <g><path d="M-7-2V-27" strokeWidth="2" /><path d="M-7-26L16-23L11-17L15-12H-7Z" fill={model.color} /></g>}
    </g>}
    {Array.from({ length: halls }, (_, i) => <Hall key={i} index={i} sector={sector} roof={trim} power={power} still={still} />)}
    <g transform={`translate(${width})`}>
      <path d="M0 0V-55L25-70H57V-16L31 0Z" fill={dark} />
      <path d="M0-55L25-70H57L32-55Z" fill={trim} />
      <path d="M0 0V-55H32V0Z" fill={wall} />
      <rect x="4" y="-36" width="24" height="36" rx="1" fill={PEN} />
      <path d="M2-40H30V-46H2Z" fill={trim} />
      <path d="M6-32H26M6-28H26" stroke="#9eaaa8" strokeWidth="2" />
      {!power && <g className="scene-closed">
        <rect x="-12" y="-27" width="56" height="18" fill={PAPER} />
        <text x="16" y="-14" fontSize="11" fill="#aa2b29" textAnchor="middle" stroke="none" fontWeight="bold">{texts.closed}</text>
      </g>}
      <path d="M37-53L51-62M37-46L51-55M37-39L51-48" stroke={PAPER} opacity=".65" />
    </g>
    <g transform={`translate(${width - 13} -95)`}>
      <path d="M-10 35V0H10V35" strokeWidth="3" fill="none" />
      {sector === 'scooters' && <circle r="42" fill="#fff1c8" strokeWidth="3" />}
      <Emblem sector={sector} />
      {greenwashing && <path d="M24 28Q7 6 42-1Q46 20 24 28ZM24 28L37 8" fill="#61ce6e" />}
    </g>
  </g>;
}
