/** Cour de stockage, clients et fret. Le trafic est une indication de cadence.
 * Les quantités exactes et l'échelle sont données hors de l'image. */
import { LIT, PAPER, SKINS, COATS } from './parts';
import { PEN, PAINT, Emblem } from './SectorWorks';
import { sceneWalkers, type ProductFlow } from './model';
import type { SceneModel } from './PlotScene';

function Parcel({ digital }: { digital: boolean }) {
  return <g strokeWidth="1">
    <path d="M0 0V-15L6-19H22V-4L16 0Z" fill={digital ? '#7563ab' : '#a66b3f'} />
    <path d="M0-15L6-19H22L16-15Z" fill={digital ? '#a486ff' : '#ffe5a0'} />
    <rect y="-15" width="16" height="15" fill={digital ? '#7363ac' : '#df9953'} />
    {digital ? <path d="M8-13L13-7L8-2L3-7Z" fill={LIT} /> : <path d="M6-9V-15L12-19H16L10-15V-9Z" fill="#ffefb9" stroke="none" />}
  </g>;
}

export function Yard({ model, still }: { model: SceneModel; still: boolean }) {
  const { flow, sectorId } = model;
  const digital = sectorId === 'crypto';
  const power = flow.capacity ? flow.planned / flow.capacity : 0;
  const speed = 4 - 2 * power;
  const crates = Math.min(12, Math.ceil(flow.stock / flow.unit));
  return <g>
    {power > 0 && <>
      <path d="M311 177H392V183H311ZM325 183V189M382 183V189" fill="#56707a" strokeWidth="2" />
      {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={315 + 8 * i} cy="180" r="2" fill={PAPER} />)}
      {Array.from({ length: Math.ceil(power * 3) }, (_, i) =>
        <g key={i} transform={`translate(${316 + 24 * i} 176)`}>
          {!still && <animateTransform attributeName="transform" type="translate" values="314 176;378 176" dur={speed + 's'}
            begin={-i * speed / Math.ceil(power * 3) + 's'} repeatCount="indefinite" />}
          <g transform="scale(.68)"><Parcel digital={digital} /></g>
        </g>)}
    </>}
    <path d="M393 177H458V184H393ZM397 184V188H407V184M444 184V188H454V184" fill="#84634c" />
    <path d="M393 177L406 170H469L458 177Z" fill="#d2ac70" />
    {Array.from({ length: crates }, (_, i) =>
      <g key={i} transform={`translate(${396 + 20 * (i % 3)} ${176 - 16 * Math.floor(i / 3)})`}><Parcel digital={digital} /></g>)}
  </g>;
}

/** Deux files, pour garder les clients mécontents visibles même quand la scène est figée. */
export function Customers({ flow, still }: { flow: ProductFlow; still: boolean }) {
  const { served, unserved } = sceneWalkers(flow);
  return <g>
    {Array.from({ length: served + unserved }, (_, i) => {
      const happy = i < served;
      const n = happy ? i : i - served;
      const count = happy ? served : unserved;
      const y = happy ? 214 : 197;
      const x = 550 + (n + .38) * 157 / count;
      return <g key={i} transform={`translate(${x} ${y})`}>
        {!still && <animateTransform attributeName="transform" type="translate"
          values={happy ? '535 191;550 214;739 214' : '736 197;552 197;552 197'} keyTimes={happy ? '0;.12;1' : '0;.86;1'}
          dur="12s" begin={-12 * (n + .5) / count + 's'} repeatCount="indefinite" />}
        <ellipse rx="11" ry="3" cx="4" fill="#635a40" opacity=".3" stroke="none" />
        <path d="M-3-7L-5 0M3-7L5 0" fill="none" strokeWidth="2.7">
          {!still && <animate attributeName="d" values="M-3-7L-5 0M3-7L5 0;M-3-7L0 0M3-7L1 0;M-3-7L-5 0M3-7L5 0" dur=".65s" begin={-i * .17 + 's'} repeatCount="indefinite" />}
        </path>
        <path d="M-6-6Q-7-19 0-19Q7-19 6-6Z" fill={COATS[i]} />
        <circle cy="-22" r="5" fill={SKINS[(i + 1) % SKINS.length]} />
        <path d="M-5-21Q-7-30 4-27L6-24H-1Z" fill={PEN} />
        {happy ? <>
          <path d="M6-12Q10-20 14-12" fill="none" />
          <path d="M6-12H14L15-3H5Z" fill={LIT} />
        </> : <>
          <circle cy="-38" r="9" stroke={PAPER} strokeWidth="1.8" fill="#b32f24" />
          <path d="M0-43V-38M0-34V-34.5" strokeWidth="2.7" stroke={PAPER} />
        </>}
      </g>;
    })}
  </g>;
}

export function Dispatch({ model, still }: { model: SceneModel; still: boolean }) {
  const { flow, sectorId: sector, color } = model;
  const sales = flow.sales ?? 0;
  if (!sales) return null;
  const speed = 13 - Math.min(1, sales / Math.max(1, flow.capacity)) * 6;
  if (sector === 'crypto') {
    return <g data-route="digital" fill="none" strokeLinecap="round" strokeWidth="2">
      <path d="M0 229H292L310 246H450L466 231H720M0 252H489L506 235H662L682 252H720" stroke="#8acdcc" />
      <path d="M0 229H292L310 246H450L466 231H720M0 252H489L506 235H662L682 252H720" stroke="#fff195" strokeDasharray="12 110" strokeWidth="4">
        {!still && <animate attributeName="stroke-dashoffset" from="122" to="0" dur={speed / 5 + 's'} repeatCount="indefinite" />}
      </path>
      <g transform="translate(390 238) scale(.5)" stroke={PEN}><Emblem sector="crypto" /></g>
    </g>;
  }
  return <g data-route="truck" transform="translate(323 249)" strokeWidth="1.5">
    {!still && <animateTransform attributeName="transform" type="translate"
      values="-110 249;310 249;310 249;735 249" keyTimes="0;.43;.57;1" dur={speed + 's'} repeatCount="indefinite" />}
    <ellipse cx="46" cy="1" rx="57" ry="4" fill="#273c41" opacity=".7" stroke="none" />
    <path d="M1-7H-11M-8-13H-21M-4-20H-14" fill="none" stroke="#dde1cd" />
    <path d="M67-8V-37H85L96-21V-7Z" fill={PAINT[sector].roof} />
    <path d="M74-33H83L92-21H74Z" fill="#8fd3db" />
    <path d="M75-31L82-24" stroke={PAPER} />
    <rect x="4" y="-10" width="95" height="6" rx="2" fill={PEN} />
    <rect x="2" y="-46" width="63" height="36" rx="2.5" fill={PAPER} />
    <path d="M3-40H64M3-15H64" stroke={color} strokeWidth="4" />
    <g transform="translate(33 -28) scale(.4)"><Emblem sector={sector} /></g>
    <path d="M90-13H95" strokeWidth="4" stroke="#fff38e" />
    {[15, 33, 80].map(x => <g key={x}>
      <circle cx={x} cy="-5" r="8" fill={PEN} />
      <circle cx={x} cy="-5" r="4" fill="#b0bfc4" />
    </g>)}
  </g>;
}
