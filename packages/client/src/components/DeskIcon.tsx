/** Drawn at 20px on a shared grid. The adjacent label supplies the accessible name. */
const shapes: Record<string, string> = {
  journal: 'M4 5h14v14H5a3 3 0 0 1-3-3V8h2m1-3v11m3-8h7M8 11h3v4H8zM14 11h1m-1 4h1',
  company: 'M2 18h16M4 18V4h7v14m0-10h5v10M7 7h1m-1 3h1m-1 3h1m5-2h1m-1 3h1',
  map: 'M2 5l5-2 6 2 5-2v12l-5 2-6-2-5 2zm5-2v12m6-10v12',
  stocks: 'M2 3v14h16M5 13l4-5 3 2 5-6m-5 0h5v5',
  commodities: 'M5 3h10v14H5zM4 7h12M4 13h12M9 10h2',
  markets: 'M2 8l2-5h12l2 5M3 8a2.3 2.3 0 0 0 5 0 2 2 0 0 0 4 0 2.3 2.3 0 0 0 5 0M4 11v6h12v-6m-8 6v-4h4v4',
  deals: 'M2 4h12v8H7l-4 3v-3H2zM17 8h1v8h-1v2l-4-2H9M5 8h6',
  ranking: 'M6 3h8v4a4 4 0 0 1-8 0zm0 2H2q0 5 5 5m7-5h4q0 5-5 5m-3 1v6m-4 0h8',
  more: 'M3 5h14M3 10h14M3 15h14',
  factories: 'M2 17V8l5 3V8l5 3 1-8h3l2 14zM6 14h1m3 0h1m3 0h1',
};

export function DeskIcon({ name }: { name: string }) {
  return <svg className="desk-icon" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor"
    strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" aria-hidden="true"><path d={shapes[name]} /></svg>;
}
