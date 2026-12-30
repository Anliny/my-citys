import type { AssetConfig, BuildingConfig, CityMap, FirstCityConfig, WishConfig } from 'city-core';
import type { Location } from './checks.js';
import { BUILDING_IDS, DIRECTIONS, WISH_IDS } from './schema.js';

export function checkBuildings(
  buildings: readonly BuildingConfig[], assets: readonly AssetConfig[] | undefined, at: Location,
): void {
  for (const type of BUILDING_IDS) {
    if (!buildings.some(b => b.id === type)) at.forId(type).reject('CFG_REQUIRED', undefined, `需要 ${type}`);
  }
  for (const [i, b] of buildings.entries()) {
    const loc = at.at(i).forId(b.id);
    const ordinary = b.id !== 'bridge' && b.id !== 'road';
    const service = b.id === 'breakfast-shop' ? 'breakfast' : b.id === 'park' ? 'park' : null;
    if (b.serviceType !== service) loc.at('serviceType').reject('CFG_SERVICE', b.serviceType, String(service));
    if (b.rotatable !== ordinary) loc.at('rotatable').reject('CFG_DIRECTION', b.rotatable, String(ordinary));
    if (b.requiresRoad !== ordinary) loc.at('requiresRoad').reject('CFG_ROAD', b.requiresRoad, String(ordinary));
    if (assets && !assets.some(a => a.id === b.assetId && a.typeId === b.id)) {
      loc.at('assetId').reject('CFG_INVALID_REFERENCE', b.assetId, `已登记的 ${b.id} 外观`);
    }
  }
}

export function checkAssets(assets: readonly AssetConfig[], at: Location): void {
  for (const [i, asset] of assets.entries()) {
    const loc = at.at(i).forId(asset.id);
    const directional = asset.typeId !== 'road' && asset.typeId !== 'bridge';
    if (asset.directions.length !== (directional ? DIRECTIONS.length : 0)) {
      loc.at('directions').reject('CFG_DIRECTION', asset.directions, directional ? '四向入口齐全' : '无建筑入口朝向');
    }
    if (!asset.layers.includes('body')) loc.at('layers').reject('CFG_REQUIRED', asset.layers, '包含主体层 body');
  }
}

export function checkWishes(wishes: readonly WishConfig[], map: CityMap | undefined, at: Location): void {
  for (const id of WISH_IDS) {
    if (!wishes.some(w => w.id === id)) at.forId(id).reject('CFG_REQUIRED', undefined, `需要 ${id}`);
  }
  for (const [i, wish] of wishes.entries()) {
    const loc = at.at(i).forId(wish.id);
    const isSchool = wish.id === 'W2';
    const isVillage = wish.id === 'W3';
    const condition = isSchool ? 'connected-homes-served' : 'all-fixed-served';
    const reward = isVillage ? 'stamp' : 'coins';
    if (wish.condition.kind !== condition) {
      loc.at('condition').at('kind').reject('CFG_WISH', wish.condition.kind, condition);
    }
    if (wish.oneTimeReward.kind !== reward) {
      loc.at('oneTimeReward').at('kind').reject('CFG_WISH', wish.oneTimeReward.kind, reward);
    }
    if (wish.requiresBridge !== isVillage) loc.at('requiresBridge').reject('CFG_WISH', wish.requiresBridge, String(isVillage));
    if (map) {
      const district = isSchool ? map.housingDistrict.id : map.fixedDistricts.find(d =>
        isVillage ? d.position.x > map.river.column : d.position.x < map.river.column)?.id;
      if (district !== undefined && wish.districtId !== district) {
        loc.at('districtId').reject('CFG_INVALID_REFERENCE', wish.districtId, `引用对应街区 ${district}`);
      }
    }
  }
}

export function checkBridge(
  bridge: FirstCityConfig['construction']['bridge'], map: CityMap | undefined, at: Location,
): void {
  const ids = bridge.requiredWishes;
  if (ids.length !== 2 || !ids.includes('W1') || !ids.includes('W2')) {
    at.at('requiredWishes').reject('CFG_INVALID_REFERENCE', ids, '仅 W1 和 W2，顺序不限');
  }
  if (!map) return;
  const east = map.fixedDistricts.find(d => d.position.x > map.river.column);
  if (bridge.westAccessDistrictId !== map.mainRoadDistrictId) {
    at.at('westAccessDistrictId').reject('CFG_INVALID_REFERENCE', bridge.westAccessDistrictId, '西岸主路住户组');
  }
  if (east && bridge.eastAccessDistrictId !== east.id) {
    at.at('eastAccessDistrictId').reject('CFG_INVALID_REFERENCE', bridge.eastAccessDistrictId, '东岸固定住户组');
  }
}
