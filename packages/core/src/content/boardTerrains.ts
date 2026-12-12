import { boardCells, hexById } from './hexes';
import type { BoardConfig } from './hexes';
import { distanceKm } from './map';
import type { Lang, TerrainDef } from '../types';
import { getContent } from './index';

// Only cache a pair of immutable cell IDs. The board catalogs are frozen, but terrain effects,
// translations and returned objects must never enter a shared cache (even between two games).
const squareByHex = new Map<string, string>();
function squareTerrain(terrain: TerrainDef): TerrainDef {
  let hex = squareByHex.get(terrain.hex);
  if (!hex) {
    const original = hexById(terrain.hex)!;
    const candidates = boardCells({ mapMode: 'square' }).filter(cell => !cell.deposit && (original.terrain === 'island' ? cell.terrain === 'island'
      : original.zone ? cell.zone === original.zone : cell.terrain !== 'island'));
    hex = candidates.reduce((best, candidate) => distanceKm(candidate, original) < distanceKm(best, original) ? candidate : best).id;
    squareByHex.set(terrain.hex, hex);
  }
  return { ...terrain, hex };
}

/** Same grants, linked to the square board's matching zone or island; legacy definitions stay untouched. */
export function boardTerrains(config: BoardConfig, lang?: Lang): TerrainDef[] {
  const definitions = getContent(lang).terrains.definitions;
  return config.mapMode === 'square' ? definitions.map(squareTerrain) : definitions;
}

/** A plant's projections only need its own grant, not every translated grant on the board. */
export function boardTerrain(config: BoardConfig, id: string, lang?: Lang): TerrainDef | undefined {
  const terrain = getContent(lang).terrains.definitions.find(t => t.id === id);
  return terrain && config.mapMode === 'square' ? squareTerrain(terrain) : terrain;
}
