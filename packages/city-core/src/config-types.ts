export type Direction = 'n' | 'e' | 's' | 'w';
export type BuildingId = 'residential' | 'breakfast-shop' | 'park' | 'road' | 'bridge';
export type WishId = 'W1' | 'W2' | 'W3';
export type ServiceType = 'breakfast' | 'park';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface FixedDistrict {
  readonly id: string;
  readonly name: string;
  readonly position: Point;
  readonly entrance: Point;
  readonly households: number;
}

export interface SuggestedSite {
  readonly id: string;
  readonly typeId: 'residential' | 'breakfast-shop' | 'park';
  readonly position: Point;
  readonly direction: Direction;
}

export interface CityMap {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  readonly river: { readonly column: number };
  readonly bridgeSite: Point;
  readonly abutments: { readonly west: Point; readonly east: Point };
  readonly initialRoads: readonly Point[];
  readonly fixedDistricts: readonly FixedDistrict[];
  readonly mainRoadDistrictId: string;
  readonly housingDistrict: {
    readonly id: string;
    readonly name: string;
    readonly from: Point;
    readonly to: Point;
  };
  readonly suggestedSites: readonly SuggestedSite[];
}

/** 由地图特征生成，不含玩家施工或推荐点占用。 */
export interface MapCell extends Point {
  readonly terrain: 'land' | 'river';
  readonly isInitialRoad: boolean;
  readonly isBridgeSite: boolean;
  readonly abutment: 'west' | 'east' | null;
  readonly districtId: string | null;
  readonly fixedHomeId: string | null;
}

export interface BuildingConfig {
  readonly id: BuildingId;
  readonly name: string;
  readonly price: number;
  readonly footprint: { readonly width: number; readonly height: number };
  readonly rotatable: boolean;
  readonly requiresRoad: boolean;
  readonly serviceType: ServiceType | null;
  readonly assetId: string;
}

export interface AssetConfig {
  readonly id: string;
  readonly typeId: BuildingId;
  readonly directions: readonly Direction[];
  readonly layers: readonly string[];
}

export interface WishConfig {
  readonly id: WishId;
  readonly name: string;
  readonly districtId: string;
  readonly requiresBridge: boolean;
  readonly condition:
    | { readonly kind: 'all-fixed-served'; readonly serviceType: 'breakfast' }
    | {
        readonly kind: 'connected-homes-served';
        readonly serviceType: 'park';
        readonly minConnected: number;
        readonly minServed: number;
      };
  readonly oneTimeReward:
    | { readonly kind: 'coins'; readonly amount: number }
    | { readonly kind: 'stamp'; readonly name: string };
}

export interface FirstCityConfig {
  readonly configVersion: number;
  readonly configContentId: string;
  readonly map: CityMap;
  /** 行优先，索引为 y * map.width + x。 */
  readonly cells: readonly MapCell[];
  readonly buildings: readonly BuildingConfig[];
  readonly assets: readonly AssetConfig[];
  readonly wishes: readonly WishConfig[];
  readonly initial: { readonly cityName: string; readonly coins: number; readonly mapId: string };
  readonly economy: { readonly breakfastCoinsPerHouseholdPerMinute: number };
  readonly service: {
    readonly neighbors: 4;
    readonly maxSteps: number;
    readonly tieBreak: 'keep-valid-then-lowest-instance-id';
  };
  readonly construction: {
    readonly movePrice: number;
    readonly demolitionRefund: 'paid-price';
    readonly bridge: {
      readonly requiredWishes: readonly WishId[];
      readonly westAccessDistrictId: string;
      readonly eastAccessDistrictId: string;
    };
  };
}
