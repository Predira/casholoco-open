import { memo } from 'react';
import { COASTLINE, ISLAND, JUNCTIONS, LAKE, RIVERS, ROADS, roadPoints, type RoadKind } from '@muchomoney/core';
import { smoothPath, type MapScale } from './mapModel';

/** The plate is engraved once in the map's own km. Cells, routes and hit areas share the same projection. */
const SHORE = [COASTLINE, ISLAND, LAKE].map(points => smoothPath(points, true)).join(' ');
const roadPath = (kind: RoadKind) => ROADS.filter(r => r.kind === kind)
  .map(r => 'M' + roadPoints(r).map(p => p.x + ',' + p.y).join('L')).join(' ');
const HIGHWAYS = roadPath('highway');
const ROADS_LOCAL = roadPath('road');
const PASSES = roadPath('mountain');
const PIPES = roadPath('sea');
const PLATFORMS = ROADS.filter(r => r.kind === 'sea').map(road => roadPoints(road)[0]);
const STREAMS = RIVERS.map(points => smoothPath(points, false)).join(' ');
const INK = '#173f46';
const CREAM = '#fff6db';
const FOAM = '#e5fff2';

/** Tiny overhead freight vessels with foamy wakes. Decoration only, distinct from delivery arrows. */
function Freighter({ x, y, angle, scale = 1 }: { x: number; y: number; angle: number; scale?: number }) {
  return <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
    <path d="M22-9 -42-18 -26-8 -63-2 -34 4 -48 14 22 9Z" fill="#b0f3db" opacity=".42" />
    <path d="M22-9 -47-19M-43-6H-24M-56 4H-28M-34 16 26 8" fill="none" stroke={FOAM} strokeWidth="2.4" />
    <g stroke={INK} strokeWidth="2.2">
      <path d="M-25-10H16Q24-10 33 0Q24 10 16 10H-25Q-31 0-25-10Z" fill="#cc5c3a" />
      <path d="M-21-7H17L27 0 17 7H-21Z" fill={INK} />
      <path d="M-22-9H-10V9H-22ZM-20-4H-14V4H-20Z" fill={CREAM} fillRule="evenodd" />
    </g>
    <path d="M-7-6H2V6H-7ZM5 1H14V6H5Z" fill="#eaaa49" />
    <path d="M5-6H14V-1H5Z" fill="#f97346" />
  </g>;
}

function Rose({ scaleBar }: { scaleBar: string }) {
  return <>
    <g transform="translate(934 1149)" stroke={INK} strokeWidth="2">
      <circle r="41" fill={CREAM} />
      <circle r="35" strokeWidth="5" strokeDasharray="1.7 5.17" fill="none" />
      <circle r="28" fill="#f6cf84" />
      {[0, 90, 180, 270].map(deg => <g key={deg} transform={`rotate(${deg})`}>
        <path d="M-3-9 22-22 9 3Z" fill={CREAM} />
        <path d="M-10-10 0-51 10-10 0 0Z" fill={deg ? INK : '#c74622'} />
        <path d="M0-43 8-10 0-3Z" fill={CREAM} stroke="none" />
      </g>)}
      <circle r="6.5" fill="#ecaa4a" />
      <text className="map-serif" y="-55" textAnchor="middle" fill={CREAM} strokeWidth="5" paintOrder="stroke" fontSize="23" fontWeight="bold">N</text>
    </g>
    <g transform="translate(-8 1181)">
      <path d="M0 0H200V10H0Z" stroke={INK} strokeWidth="2" fill={CREAM}/>
      <path d="M0 0H50V10H0ZM100 0H150V10H100Z" fill={INK} />
      <text x="100" y="-7" textAnchor="middle" fontSize="25" fontWeight="bold" fill={CREAM} stroke={INK} strokeWidth="5" paintOrder="stroke">{scaleBar}</text>
    </g>
  </>;
}

export const HexCoast = memo(function HexCoast({ proj, uid, scaleBar, animate }: {
  proj: MapScale;
  uid: string;
  scaleBar: string;
  animate: boolean;
}) {
  const name = (id: string) => 'hc-' + uid + '-' + id;
  const paint = (id: string) => 'url(#' + name(id) + ')';
  const shore = '#' + name('shore');
  const sea = { x: -proj.px(0) / proj.scale, y: -proj.py(0) / proj.scale,
    width: proj.width / proj.scale, height: proj.height / proj.scale };
  return <g className="hx-coast" aria-hidden="true" pointerEvents="none" strokeLinecap="round" strokeLinejoin="round"
    transform={`translate(${proj.px(0)} ${proj.py(0)}) scale(${proj.scale})`}>
    <defs>
      <path id={name('shore')} fillRule="evenodd" d={SHORE} />
      <linearGradient id={name('ocean')} x1="0" y1="0" x2=".35" y2="1">
        <stop stopColor="#205c73" /><stop offset=".45" stopColor="#208b91" /><stop offset="1" stopColor="#1c637b" />
      </linearGradient>
      <linearGradient id={name('paper')} x1=".2" y1="0" x2=".7" y2="1">
        <stop stopColor="#fff2cd" /><stop offset=".4" stopColor="#fff8e4" /><stop offset="1" stopColor="#f7e5b7" />
      </linearGradient>
      <pattern id={name('ripples')} width="155" height="102" patternUnits="userSpaceOnUse" patternTransform="skewX(-11)">
        <path d="M5 7h39M40 11h7M92 59h42M99 62h9M27 81h19M118 25h10" stroke="#164768" strokeWidth="2.5" opacity=".32" />
        <path d="M10 38q6-5 12 0t12 0t12 0M22 44q6-4 12 0t12 0M75 15h13M102 89h18M131 42h19M56 70h11"
          stroke={FOAM} strokeWidth="2.2" opacity=".46" fill="none" />
      </pattern>
      <pattern id={name('paper-fleck')} width="37" height="41" patternUnits="userSpaceOnUse">
        <path d="M2 2h.5M14 24h1M33 8h.4M28 34h1M5 15h1" fill="none" stroke="#927344" strokeWidth="1.7" opacity=".24" />
      </pattern>
    </defs>

    <rect {...sea} fill={paint('ocean')} />
    {/* Concentric depth bands continue along the banks of the lake. */}
    <g fill="none">
      <use href={shore} stroke="#309c9f" strokeWidth="103" opacity=".52" />
      <use href={shore} stroke="#4db9ad" strokeWidth="71" opacity=".73" />
      <use href={shore} stroke="#6bcebb" strokeWidth="48" />
      <use href={shore} stroke="#93dbc1" strokeWidth="32" />
      <use href={shore} stroke="#c1ecd2" strokeWidth="22" />
    </g>
    <rect {...sea} fill={paint('ripples')} />
    <use href={shore} stroke={FOAM} fill="none" strokeWidth="25" strokeDasharray="44 12 20 24 6 50 70 42"
      strokeLinecap="butt" opacity=".38" />
    <use href={shore} stroke={FOAM} fill="none" strokeWidth="17" />
    <use href={shore} stroke="#d39953" strokeWidth="11" fill="none" />
    <use href={shore} stroke="#ffe0a2" strokeWidth="8" fill="none" />
    <use href={shore} stroke={INK} strokeWidth="2.5" fill={paint('paper')} />
    <use href={shore} fill={paint('paper-fleck')} />
    <g className={animate ? 'map-a-wave' : undefined} stroke={FOAM} strokeWidth="2.7" fill="none">
      <path d="M402 103h36m-20 8h29M-3 328h28m-6 7h13M435 606h26m-11 8h19M536 654h26M104 841h38m-20-8h32M660 1197h42" />
    </g>
    <g transform="translate(505 568)" stroke={INK} strokeWidth="2.3">
      <path d="M-20 21h41m-28 5h16M-34 16h11m48 0h8" fill="none" stroke={FOAM} />
      <path d="M-24 8H23L14 17H-17Z" fill="#d55732" />
      <path d="M-4 7V-26M-4-22Q17-12 19 3H-4Z" fill={CREAM} />
      <path d="M-9-14 -22 3H-9Z" fill="#f3be5d" />
    </g>
    <path d={STREAMS} fill="none" stroke="#41979d" strokeWidth="10" />
    <path d={STREAMS} fill="none" stroke="#93ddd5" strokeWidth="5" />
    {/* Roads use the engine's exact polylines. Dashed blue pipelines end at the offshore oil nodes. */}
    <g fill="none">
      <path d={PIPES} stroke={INK} strokeWidth="3.6" strokeDasharray="6 7" opacity=".72" />
      <path d={PASSES} stroke="#865f40" strokeWidth="3.8" strokeDasharray="7 7" />
      <path d={ROADS_LOCAL} stroke="#846b55" strokeWidth="6.5" />
      <path d={ROADS_LOCAL} stroke={CREAM} strokeWidth="3.4" />
      <path d={HIGHWAYS} stroke="#684432" strokeWidth="9" />
      <path d={HIGHWAYS} stroke="#f8b745" strokeWidth="5.6" />
      <path d={HIGHWAYS} stroke={CREAM} strokeWidth="1.8" strokeDasharray="9 7" />
    </g>
    {/* Offshore deposits terminate a pipeline. They are network nodes and have no buildable cell. */}
    {PLATFORMS.map(p => <g key={p.x + '-' + p.y} className="hx-offshore" transform={`translate(${p.x} ${p.y + 10})`}>
      <path d="M-19 9H20M-11 15H11" stroke={FOAM} strokeWidth="2.6" />
      <path d="M-12 8V-3H12V8M-8-4L-3-26H3L8-4" stroke={INK} strokeWidth="7" fill="none" />
      <path d="M-12 8V-3H12V8M-8-4L-3-26H3L8-4M-6-15L7-5M6-15L-7-5" stroke={CREAM} strokeWidth="3" fill="none" />
      <path d="M-20-6H20V1H-20Z" fill="#ed934b" stroke={INK} strokeWidth="2" />
      <path d="M-5-26H5" stroke="#ffb534" strokeWidth="5" />
    </g>)}
    {Object.values(JUNCTIONS).map(p =>
      <circle key={p.x + '-' + p.y} cx={p.x} cy={p.y} r="5.5" fill={CREAM} stroke="#604531" strokeWidth="2" />
    )}

    {/* The three jetties sit just outside Port-Dividende. No additional squares or interactive points. */}
    <path d="M93 583H65V589M95 624H65V618M72 603H97" fill="none" stroke={INK} strokeWidth="9" />
    <path d="M93 583H65V589M95 624H65V618M72 603H97" fill="none" stroke="#eac88c" strokeWidth="4" />
    <path d="M63 597h14v11H63ZM80 597h8v11H80Z" stroke={INK} strokeWidth="2" fill="#e89c42" />
    <Freighter x={92} y={65} angle={-24} />
    <Freighter x={49} y={555} angle={-93} scale={.64} />
    <Freighter x={153} y={804} angle={49} scale={.75} />
    <Freighter x={766} y={1169} angle={-32} scale={.84} />
    <Rose scaleBar={scaleBar} />
  </g>;
});
