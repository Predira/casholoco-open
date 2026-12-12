/** Décor et bâtiments communs des ateliers. Toutes les coordonnées sont en unités du panorama (720 × 274). */
import { memo, useId } from 'react';
import { LIT, PAPER, SKINS } from './parts';
import { PEN, PAINT, Emblem } from './SectorWorks';
import type { SceneModel } from './PlotScene';

function Tree({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <ellipse cx="9" rx="19" ry="3" fill="#466641" opacity=".45" stroke="none" />
    <path d="M-3 0L-1-30H1L3 0Z" fill="#a16a38" />
    <path d="M-14-17Q-30-28-14-46Q-18-62-4-63Q12-76 16-51Q31-31 16-20Q6-10-14-17Z" fill="#44795b" />
    <path d="M-14-46Q-18-62-4-63Q9-68 10-53Q4-47 6-37Q-8-26-18-31Z" fill="#85b85e" stroke="none" />
    <path d="M-12-47Q-13-59 0-60" stroke="#cfdd79" strokeWidth="4" fill="none" />
    <path d="M0-12V-41M0-20L13-34M0-24L-10-34" strokeWidth="2" fill="none" />
  </g>;
}

export const District = memo(function District({ sector }: { sector: SceneModel['sectorId'] }) {
  const id = useId();
  const paint = PAINT[sector];
  return <g stroke="none">
    <defs>
      <linearGradient id={id + '-sky'} x2="0" y2="100%">
        <stop stopColor={paint.sky} />
        <stop offset="1" stopColor={paint.light} />
      </linearGradient>
      <pattern id={id + '-grain'} patternUnits="userSpaceOnUse" width="4" height="4">
        <circle cx="1" cy="1" r=".7" fill="#476e80" opacity=".25" />
      </pattern>
      <pattern id={id + '-tiles'} patternUnits="userSpaceOnUse" width="33" height="12" patternTransform="skewX(-35)">
        <path d="M0 12V0H33" stroke="#9e9179" strokeWidth=".7" fill="none" />
      </pattern>
    </defs>
    <rect width="720" height="154" fill={`url(#${id}-sky)`} />
    <circle cx="491" cy="60" r="44" fill="#fbeda8" opacity=".75" />
    <circle cx="491" cy="60" r="36" fill="#fff6c1" />
    <path d="M-10 58Q-2 47 20 47Q30 26 56 33Q77-1 116 25Q139 19 152 39Q180 40 185 50H108L85 58ZM314 49Q328 37 353 39Q365 14 391 27Q412 23 422 37Q442 37 447 41L390 45L384 49ZM536 28Q566 20 584 21Q609-8 637 10Q654 7 669 21H701L732 30H622L615 36H566L612 28Z" fill="#fff8e4" opacity=".93" />
    <path d="M41 76H86M123 58H161M15 66H59M330 55H370M632 41H704M424 49H463" stroke={PAPER} strokeWidth="2" />
    <path d="M-6 81L40 61L72 78L133 45L199 81L257 62L316 94L366 65L390 81L411 67L444 78L479 60L519 86L587 56L668 96L726 52V150H-6Z" fill="#849d96" opacity=".67" />
    <path d="M0 115Q96 51 203 103Q278 75 366 97Q422 79 455 93Q535 68 629 105Q682 75 720 87V146H0Z" fill="#78a08b" />
    <path d="M0 77V142H720V73L605 125L454 86L324 116L159 64L59 96Z" fill={`url(#${id}-grain)`} />
    <g fill="#4a7680" opacity=".8">
      <path d="M0 121V86H20V112H32V96H44V111H65V82H70V75H80V81H88V121H142V95H153V105H168V79H180V68H193V103H213V92H229V133H0ZM316 128V75H331V93H348V78H369V120H386V92H399V108H409V80H414V73H423V79H430V102H440V62H453V95H475V85H491V101H499V90H509V78H517V69H535V106H557V86H566V64H577V102H592V80H599V97H621V135H316ZM660 136V111H677V90H693V78H699V62H713V102H720V136Z" />
      <path d="M445 65V50M527 78V67M706 69V50M185 70V54M75 76V66" stroke="#4a7680" strokeWidth="2" />
      <path d="M323 82V126M358 84V114M417 84V115M446 69V109M523 78V109M570 68V105M706 68V94M73 87V109M184 78V104" stroke="#d3dfbc" strokeDasharray="3 5" strokeWidth="5" />
    </g>
    <path d="M0 123H720V155H0Z" fill="#7bb6b0" />
    <path d="M0 126H720M38 131H160M375 130H432M398 136H458M465 130H531M380 141H404M560 135H694" stroke="#fff9dc" strokeWidth="2" />
    <path d="M0 149Q37 121 103 146Q163 116 206 148Q326 117 389 145Q445 131 492 146Q638 95 720 143V187H0Z" fill="#78a259" />
    <path d="M0 166H720V229H0Z" fill="#e5cf9f" />
    <path d="M0 166H720V229H0Z" fill={`url(#${id}-tiles)`} />
    <path d="M0 219H720V225H0Z" fill="#ffefc3" stroke={PEN} />
    <path d="M0 225H720V261H0Z" fill="#50636b" />
    <path d="M0 243H720" stroke="#fff5cd" strokeWidth="3" strokeDasharray="34 22" />
    <path d="M0 258H720V274H0Z" fill="#adca72" />
    <path d="M0 265H720" stroke="#e8d394" strokeWidth="7" />
    <g stroke={PEN}>
      <path d="M178 25q4-3 9 2q2-6 10-6M541 57q3-5 9-3q1-5 8-7M204 44q4-4 9 1q2-5 8-5" fill="none" strokeWidth="1.6" />
      <Tree x={15} y={176} scale={1.6} /><Tree x={126} y={153} scale={1.22} />
      <Tree x={458} y={163} scale={.8} /><Tree x={697} y={166} scale={1.34} /><Tree x={719} y={166} scale={.84} />
    </g>
  </g>;
});

export function Laboratory({ model }: { model: SceneModel }) {
  const h = 63 + (model.lab - 1) * 13;
  return <g transform="translate(30 179)">
    <path d="M-7 0H82L109-14H22Z" stroke="none" fill="#493e32" opacity=".25" />
    <path d={`M68 0L90-13V${-h - 13}L68 ${-h}Z`} fill="#528593" />
    <rect y={-h} width="68" height={h} fill="#e8f4e1" />
    <g transform={`translate(0 ${-h})`}>
      <path d="M-4 0L18-13H92L72 0V6H-4Z" fill="#6ba6b7" />
      <path d="M-4 0H72V6H-4Z" fill="#28536d" />
      <path d="M54-8L66-27L76-18L64-8Z" fill="#faf7e2" />
      <path d="M67-23L68-38M60-35H75M60-30H75" strokeWidth="2" />
      <circle cx="68" cy="-38" r="2" fill="#dd5032" />
      {Array.from({ length: model.lab - 1 }, (_, i) =>
        <rect key={i} x="5" y={11 + i * 13} width="58" height="8" fill="#5c97a6" />)}
    </g>
    <rect x="4" y="-52" width="60" height="22" fill="#30617b" />
    {[0, 1, 2, 3, 4, 5].map(i =>
      <g key={i} transform={`translate(${9 + 10 * i} -32)`} strokeWidth=".8">
        {i < model.researchers ? <>
          <rect x="-4" y="-19" width="8" height="19" fill="#ffdf81" stroke="none" />
          <circle cy="-12" r="3" fill={SKINS[i % SKINS.length]} />
          <path d="M-4 0V-7Q0-10 4-7V0Z" fill="#fff" />
        </> : <path d="M-4-5L4-15V-18L-4-8Z" fill="#99c4cb" stroke="none" />}
      </g>)}
    <rect x="26" y="-24" width="34" height="24" fill="#467483" />
    <path d="M43-24V0" stroke={PAPER} />
    <path d="M11-24H17V-16L23-6H5L11-16Z" fill={model.researchers ? '#5bdbbb' : PAPER} />
    <circle cx="14" cy="-10" r="2" stroke="none" fill={PAPER} />
  </g>;
}

export function Hoist({ still }: { still: boolean }) {
  return <g transform="translate(389 164)" fill="#faba32" strokeWidth="1.6">
    <rect x="-6" y="-125" width="12" height="125" />
    <path d="M-6 0L6-12L-6-24L6-36L-6-48L6-60L-6-72L6-84L-6-96L6-108L-6-120M-101-125L0-153L29-125" fill="none" />
    <path d="M-7-125L0-153L7-125Z" />
    <path d="M-114-125L-92-133H36V-125Z" />
    <rect x="-16" y="-125" width="18" height="17" rx="2" fill="#6095aa" />
    <rect x="17" y="-125" width="19" height="14" fill="#776e60" />
    <g>
      <path d="M-49-133V-86L-62-75H-36L-49-86" strokeWidth="1" fill="none" />
      <rect x="-68" y="-75" width="38" height="8" fill="#d35336" />
      {!still && <animateTransform attributeName="transform" type="translate" values="0 -22;0 14;0 -22" dur="8s" repeatCount="indefinite" />}
    </g>
  </g>;
}

export function Signboard({ model }: { model: SceneModel }) {
  const { sectorId: sector, billboard, spots } = model;
  const w = 88 + billboard * 11;
  const h = 32 + billboard * 3;
  const name = Array.from(model.productName);
  const max = Math.floor(w / 7);
  const text = name.length > max ? name.slice(0, max - 1).join('') + '…' : model.productName;
  return <g transform="translate(635 166)">
    <path d="M-30 0V-81H-24V0ZM24 0V-81H30V0Z" fill="#76563d" />
    <path d="M-25-10L26-61M25-10L-26-61" strokeWidth="3" />
    <g transform={`translate(0 ${-74 - h})`}>
      <rect x={-w / 2 + 3} y="4" width={w} height={h} fill={PEN} />
      <rect x={-w / 2} width={w} height={h} fill={PAPER} strokeWidth="2" />
      <path d={`M${-w / 2 + 4} 6h${w - 8}M${-w / 2 + 4} ${h - 6}h${w - 8}`} stroke={model.color} strokeWidth="4" />
      {Array.from({ length: spots }, (_, i) => <g key={i} transform={`translate(${w * ((i + 1) / (spots + 1) - .5)} 0)`}>
        <path d={`M0 ${h + 4}L-13 1H13Z`} fill={LIT} stroke="none" opacity=".42" />
        <rect x="-6" y={h + 1} width="12" height="6" fill={LIT} />
      </g>)}
      <text className="scene-ad" y={h / 2 + 4} textAnchor="middle" stroke="none" fontSize="12"
        textLength={Math.min(w - 12, (Array.from(text).length + .5) * 7)} lengthAdjust="spacingAndGlyphs">{text}</text>
      {billboard >= 4 && <g transform="translate(0 -14) scale(.5)"><Emblem sector={sector} /></g>}
    </g>
  </g>;
}

export function Storefront({ model }: { model: SceneModel }) {
  const { roof, dark, wall } = PAINT[model.sectorId];
  return <g transform="translate(469 180)">
    <path d="M-7 0H101L125-14H12Z" stroke="none" fill="#453534" opacity=".22" />
    <path d="M89 0L108-12V-83L89-72Z" fill={dark} />
    <path d="M0-72L18-83H108L89-72Z" fill={roof} />
    <rect y="-72" width="89" height="72" fill={wall} />
    <rect x="7" y="-40" width="40" height="34" fill="#b9ece3" />
    <path d="M8-22L25-39H35L8-12Z" fill="#fff" stroke="none" opacity=".7" />
    <g transform="translate(27 -23) scale(.39)"><Emblem sector={model.sectorId} /></g>
    <rect x="56" y="-40" width="25" height="40" fill={PEN} />
    <path d="M57-39H77L68-28H57Z" fill="#54798b" stroke="none" />
    {Array.from({ length: 8 }, (_, i) => <path key={i} transform={`translate(${i * 12 - 4})`}
      d="M6-69H18L12-51Q6-40 0-51Z" fill={i % 2 ? PAPER : roof} />)}
    <path d="M-4-51H92" fill="none" />
    <rect x="10" y="-101" width="71" height="28" rx="5" fill={PAPER} strokeWidth="2" />
    <text className="scene-price" stroke="none" x="45" y="-82" textAnchor="middle" fontSize={Math.min(16, 104 / model.priceLabel.length)}>{model.priceLabel}</text>
    <Tree x={119} y={-1} scale={.65} />
  </g>;
}

/** L'emplacement libre est une vignette horizontale, distincte des sites actifs. */
export function EmptyPlotScene({ sign, ariaLabel }: { sign: string; ariaLabel: string }) {
  return <svg className="plot-scene" viewBox="0 0 234 112" role="img" aria-label={ariaLabel} stroke={PEN} strokeWidth="1.3">
    <path d="M0 0H234V112H0Z" fill="#bee1db" stroke="none" />
    <circle cx="170" cy="32" r="25" fill="#ffedac" stroke="none" />
    <path d="M18 18Q44-8 67 15Q82 10 92 19Z" fill={PAPER} stroke="none" />
    <path d="M0 46L55 29L135 68L199 31L234 66V108H0Z" fill="#649283" stroke="none" />
    <path d="M0 71Q97 48 234 72V112H0Z" fill="#b8ce73" stroke="none" />
    <Tree x={26} y={85} scale={1.1} /><Tree x={206} y={73} scale={.9} />
    <path d="M76 71H197L149 101H28Z" fill="#e3c67d" strokeDasharray="4 3" />
    <g transform="rotate(-5 106 64)">
      <path d="M81 86V46H87V86ZM136 86V46H142V86Z" fill="#a77740" />
      <rect x="53" y="24" width="118" height="42" fill={PAPER} strokeWidth="2" />
      <text x="112" y="51" textAnchor="middle" fontWeight="bold" fontSize="16" fill="#aa3826" stroke="none">{sign}</text>
    </g>
  </svg>;
}
