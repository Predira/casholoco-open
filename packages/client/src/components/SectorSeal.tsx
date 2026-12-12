import type { SectorId } from '@muchomoney/core';

const seals: Record<SectorId, [string,string]> = {
  energy_drinks: ['#ffcc7b', 'M10 5h12l-1 3 2 3v15l-2 2H11l-2-2V11l2-3Zm1 3h10m-4 3-5 8h4l-1 6 6-9h-5Z'],
  yogurts: ['#c5deef','M6 10h20v3H6zm2 3 3 14h10l3-14m-8 9c-6-4-1-8 0-5 2-3 6 1 0 5zm1-12 5-6 2 2-4 4'],
  gadgets:['#efb1a2','M8 8h16v16H8zm5 5h6v6h-6zM12 5v3m4-3v3m4-3v3M5 12h3m-3 4h3m-3 4h3m16-8h3m-3 4h3m-3 4h3M12 24v3m4-3v3m4-3v3'],
  scooters:['#b8d7af','M8 20a3 3 0 1 1 0 6 3 3 0 1 1 0-6Zm16 0a3 3 0 1 1 0 6 3 3 0 1 1 0-6ZM8 23h10l4-6m2 6L20 6h-5M9 17h3l2 5'],
  crypto:['#dec4ed','M16 5 26 11v11l-10 5-10-5V11Zm-5 6h7a3 3 0 1 1 0 6h-5m0-6v11m-2 0h8c4 0 4-5-1-5M16 9v2m0 11v2'],
};

export function SectorSeal({ sector, size = 28 }: { sector: SectorId; size?: number }) {
  const [ink,path] = seals[sector] ?? seals.gadgets;
  return <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="sector-seal" data-sector={sector}>
    <circle cx="16" cy="16" r="15.3" fill={ink} stroke="currentColor" />
    <path d={path} fill="none" stroke="#1b302e" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>;
}
