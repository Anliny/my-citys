import type {
  AssetConfig, BuildingConfig, BuildingId, CityMap, Direction, FirstCityConfig, FixedDistrict,
  Point, SuggestedSite, WishConfig, WishId,
} from 'city-core';
import { type Check, flag, id, integer, isRecord, list, oneOf, shape, text } from './checks.js';

// 固定允许读取的来源；清单中的路径只用于核对，不允许其引导文件系统访问。
export const FILES = {
  manifest: 'manifest.json',
  map: 'maps/first-city.json',
  buildings: 'buildings/buildings.json',
  economy: 'rules/economy.json',
  service: 'rules/service.json',
  construction: 'rules/construction.json',
  wishes: 'progression/wishes.json',
  assets: 'resources/assets.json',
  initial: 'initial/new-city.json',
};

type Manifest = Pick<FirstCityConfig, 'configVersion' | 'configContentId'> & {
  readonly files: Omit<typeof FILES, 'manifest'>;
};

export const manifest = shape<Manifest>({
  configVersion: oneOf(1),
  configContentId: (value, at): value is string =>
    (typeof value === 'string' && /^[0-9a-f]{64}$/.test(value))
    || at.reject('CFG_CONTENT_ID', value, '64 位小写十六进制 SHA-256 摘要'),
  files: shape<Manifest['files']>({
    map: oneOf(FILES.map), buildings: oneOf(FILES.buildings), economy: oneOf(FILES.economy),
    service: oneOf(FILES.service), construction: oneOf(FILES.construction),
    wishes: oneOf(FILES.wishes), assets: oneOf(FILES.assets), initial: oneOf(FILES.initial),
  }),
});

export const BUILDING_IDS: readonly BuildingId[] = ['residential', 'breakfast-shop', 'park', 'road', 'bridge'];
export const WISH_IDS: readonly WishId[] = ['W1', 'W2', 'W3'];
export const DIRECTIONS: readonly Direction[] = ['n', 'e', 's', 'w'];
const direction = oneOf(...DIRECTIONS);
const buildingId = oneOf(...BUILDING_IDS);
const wishId = oneOf(...WISH_IDS);
const natural = integer();
const positive = integer(1);
const point = shape<Point>({ x: natural, y: natural });

export const map = shape<CityMap>({
  id, width: oneOf(13), height: oneOf(9), river: shape<CityMap['river']>({ column: natural }),
  bridgeSite: point, abutments: shape<CityMap['abutments']>({ west: point, east: point }),
  initialRoads: list(point), mainRoadDistrictId: id,
  fixedDistricts: list(shape<FixedDistrict>({ id, name: text, households: positive, position: point, entrance: point })),
  housingDistrict: shape<CityMap['housingDistrict']>({ id, name: text, from: point, to: point }),
  suggestedSites: list(shape<SuggestedSite>({
    id, typeId: oneOf('residential', 'breakfast-shop', 'park'), position: point, direction,
  })),
});

export const buildings = list(shape<BuildingConfig>({
  id: buildingId, name: text, price: natural,
  footprint: shape<BuildingConfig['footprint']>({ width: oneOf(1), height: oneOf(1) }),
  rotatable: flag, requiresRoad: flag, serviceType: oneOf('breakfast', 'park', null), assetId: id,
}));

export const assets = list(shape<AssetConfig>({
  id, typeId: buildingId, directions: list(direction, 0), layers: list(id),
}));

const fixed = shape<Extract<WishConfig['condition'], { kind: 'all-fixed-served' }>>({
  kind: oneOf('all-fixed-served'), serviceType: oneOf('breakfast'),
});
const homes = shape<Extract<WishConfig['condition'], { kind: 'connected-homes-served' }>>({
  kind: oneOf('connected-homes-served'), serviceType: oneOf('park'), minConnected: positive, minServed: positive,
});
const condition: Check<WishConfig['condition']> = (value, at): value is WishConfig['condition'] => {
  if (isRecord(value) && value.kind === 'connected-homes-served') return homes(value, at);
  if (isRecord(value) && value.kind === 'all-fixed-served') return fixed(value, at);
  return at.at('kind').reject('CFG_ENUM', isRecord(value) ? value.kind : value, 'all-fixed-served / connected-homes-served');
};
const coins = shape<{ kind: 'coins'; amount: number }>({ kind: oneOf('coins'), amount: natural });
const stamp = shape<{ kind: 'stamp'; name: string }>({ kind: oneOf('stamp'), name: text });
const reward: Check<WishConfig['oneTimeReward']> = (value, at): value is WishConfig['oneTimeReward'] => {
  if (isRecord(value) && value.kind === 'coins') return coins(value, at);
  if (isRecord(value) && value.kind === 'stamp') return stamp(value, at);
  return at.at('kind').reject('CFG_ENUM', isRecord(value) ? value.kind : value, 'coins / stamp');
};
export const wishes = list(shape<WishConfig>({
  id: wishId, name: text, districtId: id, requiresBridge: flag, condition, oneTimeReward: reward,
}));
export const initial = shape<FirstCityConfig['initial']>({ cityName: text, coins: natural, mapId: id });
export const economy = shape<FirstCityConfig['economy']>({ breakfastCoinsPerHouseholdPerMinute: natural });
export const service = shape<FirstCityConfig['service']>({
  neighbors: oneOf(4), maxSteps: natural, tieBreak: oneOf('keep-valid-then-lowest-instance-id'),
});
export const construction = shape<FirstCityConfig['construction']>({
  movePrice: natural, demolitionRefund: oneOf('paid-price'),
  bridge: shape<FirstCityConfig['construction']['bridge']>({
    requiredWishes: list(wishId), westAccessDistrictId: id, eastAccessDistrictId: id,
  }),
});
