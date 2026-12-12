import { useId } from 'react';

type World = 'classic' | 'hex' | 'square';

/** Small engraved landscapes for the prospectus. All coordinates are local to the illustration. */
export function Prospectus({ world, small = false }: { world: World; small?: boolean }) {
  const id = 'port' + useId().replace(/[^a-zA-Z0-9]/g, '');
  if (small && world !== 'square') return <WorldPrint world={world} />;
  const color = world === 'square' ? '#74ac81' : '#85b3a0';
  const towns = world === 'square' ? [264, 196] : [261, 193];
  const hex = 'M0 -21 19 -11 19 11 0 21 -19 11 -19 -11Z';
  return <svg viewBox={small ? '54 47 381 234' : '0 0 480 316'} preserveAspectRatio="xMidYMid slice" className="prospectus" aria-hidden="true">
    <defs>
      <linearGradient id={id + 'sea'} x1="0" x2="0" y1="0" y2="1">
        <stop stopColor="#f4dbae"/><stop offset=".43" stopColor="#f1bc86"/><stop offset=".44" stopColor="#7cb3aa"/><stop offset="1" stopColor="#19695f"/>
      </linearGradient>
      <pattern id={id + 'dots'} width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".65" fill="#163739" opacity=".27"/></pattern>
      <pattern id={id + 'grid'} width="40" height="64" patternUnits="userSpaceOnUse">
        {world === 'hex' ? <g stroke="#356657" fill="none" strokeWidth="1.5"><path d={hex}/><path d={hex} transform="translate(40 0)"/><path d={hex} transform="translate(20 32)"/><path d={hex} transform="translate(0 64)"/><path d={hex} transform="translate(40 64)"/></g> :
          <path d="M0 0H40V64H0ZM0 32H40" fill="none" stroke="#487764" strokeWidth="1.5"/>}
      </pattern>
      <path id={id + 'land'} d="M19 210 66 172 134 155 179 143 254 138 329 156 402 166 457 198 441 214 363 238 338 262 270 269 232 284 192 277 109 268 83 246 39 236Z"/>
      <g id={id + 'pine'} stroke="#163d36" strokeWidth="1.3" strokeLinejoin="round">
        <path d="M0 0l14 3-10 2-11-3" fill="#214537" opacity=".42" stroke="none"/>
        <path d="M0 0v-8"/><path d="M0-29-8-7 0-3 8-7Z" fill="#22745e"/><path d="M0-29V-3L8-7Z" fill="#113e37"/>
      </g>
    </defs>
    <path d="M0 0h480v320H0z" fill={`url(#${id}sea)`}/>
    <circle cx="344" cy="95" r="67" fill="#ffe5a7"/><circle cx="344" cy="95" r="58" fill="#ffefc2"/>
    <path d="M0 142 47 113 67 120 102 101 130 118 186 91 267 137 309 124 354 140 411 98 480 129V144H0" fill="#b49074"/>
    <path d="M0 143 42 127 89 139 138 120 184 142 248 132 340 145 432 120 480 131V149H0" fill="#5b7d6b"/>
    <path d="M0 0h480v145H0z" fill={`url(#${id}dots)`}/>
    <g fill="#fff3cd">
      <path d="M-20 87h148l-35-6-4-7H63L52 64H26L9 73H-6Z"/>
      <path d="M353 75h143V52h-41l-16 7h-22l-5 9Z"/>
      <path d="M81 44h106l-29-4-8-6h-24l-8 5Z"/>
    </g>
    <g stroke="#edebca" strokeLinecap="round">{Array.from({ length: 60 }, (_, i) =>
      <path key={i} d={`M${(i * 193) % 481} ${151 + (i * 47) % 155}h${7 + i % 5 * 4}`} opacity={.3 + i % 4 * .14}/>)}</g>
    <g stroke="#1b433b" strokeWidth="1.7" strokeLinejoin="round">
      <use href={'#' + id + 'land'} fill="#193e37" transform="translate(0 13)" stroke="#d3ead0" strokeWidth="4"/>
      <use href={'#' + id + 'land'} fill="#945f3c" transform="translate(0 9)"/>
      <use href={'#' + id + 'land'} fill={color}/>
      {world !== 'classic' && <use href={'#' + id + 'land'} fill={`url(#${id}grid)`} opacity=".9"/>}
      <path d="M44 210Q137 202 175 216T265 222L373 191M130 160l29 53-61 31M276 199 333 250" fill="none" strokeWidth="10"/>
      <path d="M44 210Q137 202 175 216T265 222L373 191M130 160l29 53-61 31M276 199 333 250" fill="none" stroke="#f8d78e" strokeWidth="6"/>
      <path d="M37 196 85 146 99 150 134 107 191 177 120 201Z" fill="#5c8760"/>
      <path d="M134 107 117 151 133 145 120 201 191 177Z" fill="#2c5e4d"/>
      <path d="M131 107l-17 25 16-6 10 5 1-7 15 9-22-26" fill="#f3e5b7" stroke="none"/>
      {[[86,185],[111,198],[123,187],[154,178],[351,181],[373,177],[404,199],[303,245],[321,248],[71,236],[131,257],[149,252],[416,210],[268,263],[60,194]].map(([x,y],i) =>
        <use key={i} href={'#' + id + 'pine'} transform={`translate(${x} ${y}) scale(${.55+(i%4)*.16})`}/>)}
      <g transform={`translate(${towns[0]} ${towns[1]})`}>
        {[[2,-17,73],[35,-13,45],[-42,-12,56],[-12,0,105],[19,6,66],[-39,12,42]].map(([x,y,h],i) =>
          <g key={i} transform={`translate(${x} ${y})`}>
            <path fill="#faeac4" d={`M0 0l-17-7v-${h}l17 7Z`}/><path fill={i%2 ? '#0d6059' : '#b66542'} d={`M0 0l17-7v-${h}l-17 7Z`}/>
            <path fill="#ffedbc" d={`M0 -${h}l-17-7 17-7 17 7Z`}/>
            {Array.from({length: Math.floor((h-7)/9)},(_,j)=><path key={j} strokeWidth="3" d={`M-13 -${12+j*9}l9 3`}/>)}
            {i===3 && <path d="M0-113v-25l21 6-21 6" fill="#bc4027"/>}
          </g>)}
      </g>
      <g transform="translate(184 248)">
        <path d="M-15-39-13-105h10l3 66M25-35l3-52h9l5 52" fill="#d55c35"/>
        <path d="M-13-95h10m-10 15h10m31 3h10" stroke="#fff1cd" strokeWidth="6"/>
        <path d="M-43-48-16-60 57-31 13-7Z" fill="#933f29"/>
        <path d="M-43-45l15-9v15l15-9v15l15-9v15l14-9V2l-59-22Z" fill="#f6c074"/>
        <path d="M16-36l41-14v35L16 2Z" fill="#984732"/>
        <path d="M2-27l14-9 41-14-14 8ZM-43-45l15-9 41-14-15 9Z" fill="#f2d89e"/>
        <path d="M-38-33l9 4m5 2 9 4m5 2 9 4m5 2 8 3m11-15 26-10" strokeWidth="6"/>
        <path d="M-9-112q-2-12-24-15t-19-14q-1-8-31-11" stroke="#fff4d7" strokeWidth="9" strokeLinecap="round" fill="none"/>
      </g>
      <path d="M374 237l32 12m-56-6 39 14" strokeWidth="4"/><path d="M368 258l43-16 24 6-7 9-46 15Z" fill="#b54a33"/>
      <path d="M368 258l43-16 24 6-51 16Z" fill="#fce2a8"/>
      <path d="M387 257v-14l12-5 8 4v9Z" fill="#ffefcc"/>
      <path d="M300 54q6-5 11 1 4-6 9-5M372 90q6-4 12 2 5-7 12-6M332 75q4-3 7 1 4-4 8-4" fill="none"/>
    </g>
    <path d="M0 147h480v169H0z" fill={`url(#${id}dots)`} opacity=".5"/>
  </svg>;
}


/** The selector describes the games' different spatial rules before the first click. */
function WorldPrint({ world }: { world: 'hex' | 'classic' }) {
  const tiles = ['#9ec3a0','#dfc879','#e1b067','#8eb7ab','#fbda91','#c6d29b'];
  return <svg viewBox="0 0 180 110" className="prospectus" aria-hidden="true">
    {world === 'classic' ? <>
      <rect width="180" height="110" fill="#6ba6a2" />
      <path d="M-5-5h155l11 17-28 15 11 17-50 13 3 19-30 6-16 32H-5" fill="#ead7a4" stroke="#154842" strokeWidth="2"/>
      <path d="M8 5 54 16 84 1M-5 87 28 60 59 82M73 40l12 15 23-5 12-29" fill="none" stroke="#a48c63" strokeDasharray="3 3"/>
      <g fill="#558069" stroke="#23443e"><path d="M4 35 15 14 29 38ZM19 38 32 19 44 43Z"/>
        <path d="M55 30 67 9 82 30ZM74 30 79 16 91 33Z"/></g>
      <g stroke="#b0462c" fill="none" strokeWidth="3" strokeLinecap="round">
        <path d="M0 56Q56 74 52 108M24 64 72 46 122 22 161 17M71 46l12 25-35 24"/>
        <path strokeDasharray="2 6" d="M83 71q32 47 77 17" />
      </g>
      {[[24,64],[48,95],[83,71],[122,22],[72,46]].map(([x,y],i) =>
        <circle key={i} cx={x} cy={y} r={i===4?8:5} stroke="#25382e" strokeWidth="2" fill={i===4?'#de552d':'#fff3c7'}/>)}
      <g transform="translate(149 68)" stroke="#173731" strokeLinejoin="round">
        <circle r="19" fill="#f3e7c7"/><path d="M0-24 4-4 18 0 4 4 0 23-4 4-18 0-4-4Z" fill="#224739"/>
        <path d="M0-24 4-4 0 0-4-4Z" fill="#b23a27"/>
      </g>
    </> : <>
      <rect width="180" height="110" fill="#274b41"/>
      {Array.from({ length:36 }, (_,i) => {
        const col=i%6, row=Math.floor(i/6), x=col*34+(row%2)*17, y=row*30-5;
        return <g key={i} transform={`translate(${x} ${y})`}>
          <path d="M0-19 16-10V10L0 19-16 10V-10Z" fill={tiles[(i*5+row*3)%tiles.length]}/>
          {(i===15 || i===10 || i===20) && <path d="M-8 7V-4L0-10 8-4V7Z" stroke="#2f4037" strokeWidth="2" fill="#fcf1d0"/>}
          {i%7===0 && <path d="M-6 7 0-9 6 7Z" fill="#075344"/>}
        </g>;
      })}
      <path d="M68 85 102 55 153 25" fill="none" stroke="#a3382a" strokeDasharray="4 3" strokeWidth="2.5"/>
      <path d="M102 37 117 46V64L102 73 87 64V46Z" stroke="#fff4dd" strokeWidth="3" fill="none"/>
      <circle cx="102" cy="55" r="5" fill="#b43821"/>
    </>}
  </svg>;
}
