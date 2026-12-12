import { describe, expect, it } from 'vitest';
import { boardTerrain, boardTerrains } from '../src/content/boardTerrains';
import { boardCells, hexById } from '../src/content/hexes';
import { distanceKm } from '../src/content/map';
import { createGame, getPlayerView } from '../src/engine';
import { optimiseBudgets } from '../src/sim/botExpert';
import { zoneHexId } from '../src/sim/hexes';
import { activePlantTerrain, terrainMultiplier } from '../src/sim/terrains';
import { ZONE_IDS } from '../src/types';
import { companyOf, config, human } from './helpers';

const square = { mapMode: 'square' } as const;
const hex = { mapMode: 'hex' } as const;

describe('fixed geography and fresh economic projections', () => {
  it.each(['en', 'fr'] as const)('preserves the original nearest grant, tie order and language in %s', lang => {
    const cells = boardCells(square);
    for (const grant of boardTerrains(hex, lang)) {
      const original = hexById(grant.hex)!;
      const candidates = cells.filter(cell => !cell.deposit && (original.terrain === 'island' ? cell.terrain === 'island'
        : original.zone ? cell.zone === original.zone : cell.terrain !== 'island'));
      const nearest = candidates.reduce((a, b) => distanceKm(original, b) < distanceKm(original, a) ? b : a);
      const expected = { ...grant, hex: nearest.id };
      expect(boardTerrain(square, grant.id, lang)).toEqual(expected);
      expect(boardTerrains(square, lang).find(t => t.id === grant.id)).toEqual(expected);
      const local = boardTerrain(square, grant.id, lang)!;
      local.hex = 'edited';
      local.name = 'edited';
      expect(boardTerrain(square, grant.id, lang)).toEqual(expected);
    }
    for (const board of [square, hex]) for (const zone of ZONE_IDS) {
      expect(zoneHexId(zone, board)).toBe(boardCells(board).find(cell => cell.zone === zone)!.id);
    }
    expect(boardTerrain(square, 'unknown', lang)).toBeUndefined();
  });

  it('rechecks ownership, news and the current price effect on each expert decision', () => {
    const state = createGame({ ...config(17, 8), ...square, industryRules: 'network', terrainAssignment: 'host',
      terrains: { a: 'ile-aux-niches', b: 'faubourgs-croissance' } }, [human('a', 'gadgets'), human('b', 'yogurts')]);
    const company = companyOf(state, 'a'), plant = company.products[0];
    const decide = () => {
      const view = getPlayerView(state, 'a');
      const current = view.companies.find(c => c.id === company.id)!;
      return optimiseBudgets(view, current, current.products[0], {
        weight: () => 1, revenueCredit: 0, green: 1, extraMaterials: new Map(), boost: () => 1, mem: { calib: {} },
      });
    };
    const plan = decide(), id = plant.hexId;
    expect(activePlantTerrain(state, plant, company)?.hex).toBe(id);
    plant.hexId = zoneHexId('capital', square);
    expect(activePlantTerrain(state, plant, company)).toBeUndefined();
    plant.hexId = id;
    const before = terrainMultiplier(state, company, plant, 'perceivedPrice');
    state.activeEffects.push({ kind: 'terrain', id: 'test', newsId: 'test',
      terrain: plant.terrainId, lever: 'perceivedPrice', value: 2, turnsLeft: 3 });
    expect(terrainMultiplier(state, company, plant, 'perceivedPrice')).toBe(before * 2);
    expect(decide().v).not.toBe(plan.v);
    state.activeEffects.pop();
    expect(decide()).toEqual(plan);
  });
});
