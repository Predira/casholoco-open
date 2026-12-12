import type { CommodityId, SectorId } from '@muchomoney/core';

// Engraved silhouettes in a 32 × 32 local frame. The board owns the backing,
// company colours and hit targets. No type or symbol relies on an installed font.
const ink = '#183f3b';
const paper = '#fff8dd';
const brick = '#e85939';
const gold = '#ffbd39';
const line = {
  fill: paper, stroke: ink, strokeWidth: 1.8, strokeLinejoin: 'round', strokeLinecap: 'round',
  pointerEvents: 'none', 'aria-hidden': true,
} as const;

export function HexTown({ city }: { city: string }) {
  switch (city) {
    case 'capital': // Port-Dividende · striped harbour light above the freighter
      return <g {...line}>
        <path d="M-11 5l2-13h6L-1 5Z" />
        <path d="M-8.5-5h5l.6 4h-6.2Z" fill={brick} stroke="none" />
        <path d="M-10-8v-4h8v4ZM-11-8H-1" fill={gold} />
        <path d="M-11-12l5-3 5 3Z" fill={brick} strokeWidth="1.5" />
        <path d="M1 4V-5h5v-4h5V4" fill="#6fb8b4" />
        <path d="M4-2v1m4-5v1m0 3v1" stroke={paper} strokeWidth="1.5" />
        <path d="M-6 4V.5h8V4m0-3.5h7V4" fill={gold} />
        <path d="M-14 4h28l-5 6H-9Z" fill={brick} />
        <path d="M-11 12q2.75 2 5.5 0t5.5 0t5.5 0t5.5 0" fill="none" stroke="#146575" />
      </g>;
    case 'north_east': // Croissance-la-Grande · staggered towers
      return <g {...line}>
        <path d="M0-14v5M-12 11V-5h7v16" fill="#f3a347" />
        <path d="M-6 11V-9h3v-2h6v2h3v20Z" fill="#60c5c6" />
        <path d="M-2.5-6V7M2-6V7" stroke={paper} strokeWidth="2.3" />
        <path d="M5 11V-2l8-4v17Z" fill="#f8d679" />
        <path d="M-9-1V0m0 4v1M9 1v1m0 4v1" />
        <path d="M-14 11H14M-8 14H8" />
      </g>;
    case 'south': // Saint-Bénéfice · dome and arcades
      return <g {...line}>
        <path d="M0-14v5m-2-3h4" />
        <path d="M-7 0q0-7 7-10Q7-7 7 0Z" fill="#3ba780" />
        <path d="M-3.5-3Q-3-6 0-8" stroke={paper} fill="none" strokeWidth="1.3" />
        <path d="M-12 11V2h24v9ZM-7 11V-1H7v12Z" />
        <path d="M-14 2l3-4h22l3 4H7L0-2l-7 4Z" fill={brick} />
        <path d="M-3 11V7a3 3 0 0 1 6 0v4M-13 11h26M-9.5 6v2m19-2v2" fill={gold} />
      </g>;
    case 'east': // Ristourne-le-Bourg · market hall under the clock
      return <g {...line}>
        <path d="M-6-2v-8H6v8M-12 11V2h24v9Z" />
        <path d="M-8-10l8-4 8 4Z" fill={brick} />
        <circle cy="-6" r="3.3" fill="#ffe5a0" strokeWidth="1.3" />
        <path d="M0-8v2h2" fill="none" strokeWidth="1.3" />
        <path d="M-14 4l4-7h20l4 7Z" fill={brick} />
        <path d="M-6-2h4l-1 5h-5ZM2-2h4l2 5H3Z" fill={paper} stroke="none" />
        <path d="M-4 11V7h8v4M-13 11h26" fill="#64a8a3" />
      </g>;
    default: // Petit-Rabais · gabled houses and a tall belfry
      return <g {...line}>
        <path d="M-4 9V-5h8V9Z" />
        <path d="M-6-5l6-9 6 9Z" fill="#307873" />
        <path d="M0-1v3" />
        <path d="M-12 11V4l5-5 7 5 6-7 6 7v7Z" />
        <path d="M-14 4l7-7 7 7 6-9 8 9Z" fill={brick} />
        <path d="M-8 11V7h3v4M4 11V7h4v4M-13 11h26" fill={gold} />
      </g>;
  }
}

// Keep the workshop colours and signs recognisable even on a phone. The
// smokestack and sawtooth roof remain visible behind every product sign.
const roofs: Record<SectorId, string> = {
  energy_drinks: brick, gadgets: '#16b6bf', scooters: gold, yogurts: '#65aa59', crypto: '#ad86ee',
};

function Rooftop({ sector }: { sector: SectorId }) {
  switch (sector) {
    case 'energy_drinks':
      return <g transform="translate(2 -4.5) rotate(12)">
        <path d="M-6-8H6l1 3V7l-2 2H-5l-2-2V-5Z" fill="#ec442c" />
        <path d="M-5-8H5" stroke={paper} strokeWidth="1.5" />
        <path d="M0-6h5L1-1h4L-3 7l1-6h-3Z" fill="#ffe55e" strokeWidth=".8" />
      </g>;
    case 'gadgets':
      return <g transform="translate(2 -4.5) rotate(10)">
        <rect x="-7" y="-9" width="14" height="18" rx="3" fill="#57e4da" />
        <path d="M-4-3q4-3 8 0M-2 0q2-1.6 4 0M0 3h.1M-2 7h4" fill="none" strokeWidth="2" />
      </g>;
    case 'scooters':
      return <g transform="translate(2 -4)">
        <path d="M-6 3H1l4-5-1-7h4l2 11H7L3 6H-6Z" fill={gold} />
        <path d="M2-9h8M-5-4h3M-7-1h4" fill="none" />
        <circle cx="-6" cy="5" r="3" fill={paper} strokeWidth="2.4" />
        <circle cx="9.5" cy="5" r="3" fill={paper} strokeWidth="2.4" />
      </g>;
    case 'yogurts':
      return <g transform="translate(2 -4)">
        <path d="M3-6l5-4q2-1 2 2L6-5" />
        <path d="M-8-5H8L6 7H-6Z" />
        <rect x="-9" y="-8" width="18" height="4" rx="2" fill={brick} />
        <path d="M0 5C-9-1-2-4 0-1 2-4 9-1 0 5Z" fill="#4a9855" strokeWidth="1" />
      </g>;
    case 'crypto':
      return <g transform="translate(2 -5)">
        <path d="M0-9l8 5v8L0 9l-8-5v-8Z" fill="#ffbf3e" />
        <path d="M0-6l5 6-5 6-5-6Z" fill="#fff3a1" strokeWidth="1.3" />
        <path d="M0-4l3.5 4L0 4Z" fill="#9c5e1b" stroke="none" />
      </g>;
  }
}

export function HexPlant({ sector }: { sector?: SectorId }) {
  if (!sector) return <g {...line}>
    <path d="M-12 12l5-5H6l6 5Z" fill="#93b66d" />
    <path d="M-6 8v-21" strokeWidth="2.5" />
    <path d="M-6-12C1-15 4-8 12-11V0C4 3 1-4-6-1Z" fill={brick} />
  </g>;
  const roof = roofs[sector];
  return <g {...line}>
    <path d="M-14 6l1-16h5l1 16Z" />
    <path d="M-12.25-7h3.5l.25 4h-4Z" fill={roof} stroke="none" />
    <path d="M-13 12V3l9-5v5l8-5v5l9-5v14Z" fill={roof} />
    <path d="M-13 12V5h26v7Z" />
    <path d="M-9 8v1m4-1v1m1 3H4V8h6v4" fill={ink} />
    <Rooftop sector={sector} />
  </g>;
}

export function HexResource({ commodity }: { commodity: CommodityId }) {
  switch (commodity) {
    case 'oil':
      return <g {...line}>
        <path d="M0-14C-2-9-10-3-10 4a10 10 0 0 0 20 0C10-3 2-9 0-14Z" fill="#853f28" />
        <path d="M0-7Q10 10-2 11Q12 11 0-7" fill="#492a26" stroke="none" />
        <path d="M-3-3Q-9 4-4 7" fill="none" stroke={paper} strokeWidth="3" />
      </g>;
    case 'lithium':
      return <g {...line}>
        <path d="M11-4h3v8h-3Z" fill="#80c2dd" />
        <rect x="-14" y="-9" width="25" height="18" rx="3" fill="#377bbc" />
        <path d="M-10-5h4M-10 5h4M7-5V5" stroke="#87cfee" />
        <path d="M-8 0H2" strokeWidth="3.2" stroke={paper} />
      </g>;
    case 'sugar':
      return <g {...line}>
        <path d="M0-14l12 6V7l-12 7-12-7V-8Z" fill="#f4a1ac" />
        <path d="M-12-8L0-14l12 6-12 6Z" />
        <path d="M0-2V14l12-7V-8Z" fill="#db6981" />
        <path d="M-8-2v6m4 0v2" stroke={paper} />
      </g>;
    case 'chips':
      return <g {...line} strokeWidth="2.4">
        <path d="M-6-14v28M0-14v28M6-14v28M-14-6h28M-14 0h28M-14 6h28" />
        <rect x="-10" y="-10" width="20" height="20" rx="2" fill="#4d9d53" />
        <rect x="-5" y="-5" width="10" height="10" rx="1" fill="#f6e8aa" strokeWidth="1.8" />
      </g>;
  }
}
