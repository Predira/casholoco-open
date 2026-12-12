import { getContent, SECTOR_IDS, type BotLevel, type GameState, type Lang, type SectorId } from '@muchomoney/core';

export interface SoloSetup {
  companyName: string;
  sectorId: SectorId;
  lineup: number[];
  mixed: boolean;
}

export function parseSetup(value: unknown, state: GameState): SoloSetup | undefined {
  if (!value || typeof value !== 'object') return;
  const { companyName, sectorId, lineup, mixed } = value as SoloSetup;
  if (typeof companyName !== 'string' || companyName.length > 40 || !SECTOR_IDS.includes(sectorId) ||
    !Array.isArray(lineup) || lineup.length !== Object.keys(state.players).length - 1 ||
    !lineup.every(i => Number.isInteger(i) && i >= 0 && i < getContent(state.config.lang ?? 'fr').bots.length) ||
    new Set(lineup).size !== lineup.length || typeof mixed !== 'boolean') return;
  return { companyName, sectorId, lineup, mixed };
}

/** Order only affects the initial cast. It never advances the simulation's RNG. */
export function cast(lang: Lang, count: number, level: BotLevel, mixed = false, order: number[] = []) {
  const bots = getContent(lang).bots;
  const indexes = [...new Set([...order.filter(i => Number.isInteger(i) && i >= 0 && i < bots.length), ...bots.map((_, i) => i)])];
  return indexes.slice(0, count).map((index, i) => ({
    index, bot: bots[index], level: mixed ? (i % 2 ? 'intern' : 'normal') as BotLevel : level,
  }));
}

export function drawLineup(length: number, seed: number) {
  const order = Array.from({ length }, (_, i) => i);
  let n = seed >>> 0;
  for (let i = length - 1; i > 0; i--) {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    const j = Math.floor(n / 4294967296 * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
