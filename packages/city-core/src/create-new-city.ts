import type { FirstCityConfig, Point } from './config-types.js';

/** 仅表示建城瞬间。固定道路和老宅按地图与配置标识还原，不复制为玩家施工。 */
interface OpeningLayout {
  readonly mapId: string;
  readonly buildings: readonly [];
  readonly roads: readonly [];
  readonly bridgeBuilt: false;
}

export interface NewCityState extends OpeningLayout {
  readonly configVersion: number;
  readonly configContentId: string;
  readonly cityName: string;
  readonly lastActionAtMs: number;
  readonly revision: 0;
  readonly coins: number;
  readonly incomeRemainder: 0;
  readonly connectedHouseholds: number;
  readonly incomePerMinute: 0;
  readonly completedWishes: readonly [];
  readonly album: {
    readonly opening: { readonly layout: OpeningLayout; readonly focus: Point };
  };
}

export type NewCityResult =
  | { readonly ok: true; readonly state: NewCityState }
  | { readonly ok: false; readonly error: { readonly code: 'INVALID_TIME' | 'INVALID_CONFIG' } };

function openingLayout(mapId: string): OpeningLayout {
  return Object.freeze({
    mapId,
    buildings: Object.freeze([] as const),
    roads: Object.freeze([] as const),
    bridgeBuilt: false,
  });
}

/** 输入为已校验的首局配置和外部采样时间。只创建候选状态，不读写存档。 */
export function createNewCity(config: FirstCityConfig, nowMs: number): NewCityResult {
  if (!Number.isSafeInteger(nowMs) || nowMs < 0) {
    return { ok: false, error: { code: 'INVALID_TIME' } };
  }
  // 固定首局仅西岸主路住户已接入，东岸尚未通桥，也没有玩家建筑。
  const { initial, map } = config;
  const main = map.fixedDistricts.find((district) => district.id === map.mainRoadDistrictId);
  if (!main || initial.mapId !== map.id) {
    return { ok: false, error: { code: 'INVALID_CONFIG' } };
  }
  const opening = Object.freeze({
    layout: openingLayout(map.id),
    focus: Object.freeze({ ...map.bridgeSite }),
  });
  const state: NewCityState = Object.freeze({
    ...openingLayout(map.id),
    configVersion: config.configVersion,
    configContentId: config.configContentId,
    cityName: initial.cityName,
    lastActionAtMs: nowMs,
    revision: 0,
    coins: initial.coins,
    incomeRemainder: 0,
    connectedHouseholds: main.households,
    incomePerMinute: 0,
    completedWishes: Object.freeze([] as const),
    album: Object.freeze({ opening }),
  });
  return { ok: true, state };
}
