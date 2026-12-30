import type { FirstCityConfig } from 'city-core';
import { type Issue, isRecord, Location } from './validation/checks.js';
import { checkMap, makeCells } from './validation/map.js';
import { checkAssets, checkBridge, checkBuildings, checkWishes } from './validation/references.js';
import * as schema from './validation/schema.js';

export { FILES } from './validation/schema.js';
export { type Issue, isRecord } from './validation/checks.js';

export type ValidationResult =
  | { ok: false; errors: Issue[] }
  | { ok: true; config: FirstCityConfig };

/** 输入是这一批 JSON 的独立解析结果；结构不合格的部分不能参与关联检查。 */
export function validateConfig(input: unknown): ValidationResult {
  const errors: Issue[] = [];
  const at = (key: keyof typeof schema.FILES): Location => new Location(errors, schema.FILES[key]);
  if (!isRecord(input)) {
    at('manifest').reject('CFG_TYPE', input, '成套配置对象');
    return { ok: false, errors };
  }
  const { manifest, map, buildings, assets, initial, economy, construction, service, wishes } = input;
  const hasManifest = schema.manifest(manifest, at('manifest'));
  const hasMap = schema.map(map, at('map'));
  const hasBuildings = schema.buildings(buildings, at('buildings'));
  const hasAssets = schema.assets(assets, at('assets'));
  const hasInitial = schema.initial(initial, at('initial'));
  const hasEconomy = schema.economy(economy, at('economy'));
  const hasConstruction = schema.construction(construction, at('construction'));
  const hasService = schema.service(service, at('service'));
  const hasWishes = schema.wishes(wishes, at('wishes'));

  if (hasMap) checkMap(map, at('map'));
  if (hasAssets) checkAssets(assets, at('assets'));
  if (hasBuildings) checkBuildings(buildings, hasAssets ? assets : undefined, at('buildings'));
  if (hasWishes) checkWishes(wishes, hasMap ? map : undefined, at('wishes'));
  if (hasConstruction) checkBridge(construction.bridge, hasMap ? map : undefined, at('construction').at('bridge'));
  if (hasInitial && hasMap && initial.mapId !== map.id) {
    at('initial').at('mapId').reject('CFG_INVALID_REFERENCE', initial.mapId, `引用地图 ${map.id}`);
  }
  if (!hasManifest || !hasMap || !hasBuildings || !hasAssets || !hasInitial || !hasEconomy
    || !hasConstruction || !hasService || !hasWishes || errors.length > 0) {
    return { ok: false, errors };
  }
  const { configVersion, configContentId } = manifest;
  return {
    ok: true,
    config: {
      configVersion, configContentId, map, cells: makeCells(map), buildings, assets,
      initial, economy, construction, service, wishes,
    },
  };
}
