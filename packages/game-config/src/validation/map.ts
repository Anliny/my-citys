import type { CityMap, Direction, MapCell, Point } from 'city-core';
import type { Location } from './checks.js';

const offset: Record<Direction, Point> = {
  n: { x: 0, y: -1 }, e: { x: 1, y: 0 }, s: { x: 0, y: 1 }, w: { x: -1, y: 0 },
};

function key({ x, y }: Point): string {
  return `${x},${y}`;
}

function same(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y;
}

function inside(p: Point, map: CityMap): boolean {
  return p.x >= 0 && p.x < map.width && p.y >= 0 && p.y < map.height;
}

function inHousing(p: Point, { from, to }: CityMap['housingDistrict']): boolean {
  return p.x >= from.x && p.x <= to.x && p.y >= from.y && p.y <= to.y;
}

export function checkMap(map: CityMap, root: Location): void {
  const at = root.forId(map.id);
  const { width, height, bridgeSite, abutments, housingDistrict, river } = map;
  function bounds(p: Point, loc: Location): boolean {
    if (p.x >= width) loc.at('x').reject('CFG_OUT_OF_BOUNDS', p.x, `0～${width - 1}`);
    if (p.y >= height) loc.at('y').reject('CFG_OUT_OF_BOUNDS', p.y, `0～${height - 1}`);
    return inside(p, map);
  }
  const validRiver = river.column > 0 && river.column < width - 1;
  if (!validRiver) {
    at.at('river').at('column').reject('CFG_OUT_OF_BOUNDS', river.column, '河道两侧各有陆地');
  }
  const bridgeInBounds = bounds(bridgeSite, at.at('bridgeSite'));
  const validBridge = validRiver && bridgeInBounds && bridgeSite.x === river.column;
  if (validRiver && bridgeInBounds && !validBridge) {
    at.at('bridgeSite').reject('CFG_BRIDGE', bridgeSite, '桥位必须位于河道');
  }

  const roads = new Set<string>();
  for (const [i, p] of map.initialRoads.entries()) {
    const loc = at.at('initialRoads').at(i);
    if (!bounds(p, loc)) continue;
    if (roads.has(key(p))) loc.reject('CFG_OVERLAP', p, '道路格不能重复');
    if (p.x === river.column) loc.reject('CFG_OVERLAP', p, '初始道路不能占河');
    roads.add(key(p));
  }
  for (const side of ['west', 'east'] as const) {
    const p = abutments[side];
    const loc = at.at('abutments').at(side);
    if (!bounds(p, loc)) continue;
    // 桥位本身无效时不推断相邻关系，仍独立检查桥台是否在初始道路上。
    const delta = side === 'west' ? -1 : 1;
    const misplaced = validBridge && (p.x !== bridgeSite.x + delta || p.y !== bridgeSite.y);
    if (misplaced || !roads.has(key(p))) {
      loc.reject('CFG_BRIDGE', p, '桥台在桥位对应侧相邻的一格初始道路上');
    }
  }

  const area = at.at('housingDistrict').forId(housingDistrict.id);
  const { from, to } = housingDistrict;
  bounds(from, area.at('from'));
  bounds(to, area.at('to'));
  if (from.x > to.x || from.y > to.y || to.x >= river.column) {
    area.reject('CFG_DISTRICT', housingDistrict, '学堂里是西岸从左上到右下的矩形');
  }
  const homes = new Set<string>();
  for (const [i, group] of map.fixedDistricts.entries()) {
    const loc = at.at('fixedDistricts').at(i).forId(group.id);
    const { position, entrance } = group;
    if (group.id === housingDistrict.id) loc.at('id').reject('CFG_DUPLICATE_ID', group.id, '街区编号唯一');
    if (bounds(position, loc.at('position')) && (homes.has(key(position)) || roads.has(key(position))
      || position.x === river.column || inHousing(position, housingDistrict))) {
      loc.at('position').reject('CFG_OVERLAP', position, '独立的老宅陆地格');
    }
    homes.add(key(position));
    if (bounds(entrance, loc.at('entrance')) && (entrance.x !== position.x
      || entrance.y !== position.y + 1 || !roads.has(key(entrance)))) {
      loc.at('entrance').reject('CFG_INVALID_ENTRANCE', entrance, '老宅正南的初始道路');
    }
  }
  const west = map.fixedDistricts.filter(d => d.position.x < river.column);
  const east = map.fixedDistricts.filter(d => d.position.x > river.column);
  if (west.length !== 1 || east.length !== 1) {
    at.at('fixedDistricts').reject('CFG_DISTRICT', map.fixedDistricts, '两岸各一组固定住户');
  }
  if (west.length === 1 && map.mainRoadDistrictId !== west[0]?.id) {
    at.at('mainRoadDistrictId').reject('CFG_INVALID_REFERENCE', map.mainRoadDistrictId, '西岸固定住户组');
  }

  // 推荐点不占地，入口可以共用、未铺路或暂时被其他普通建筑占用。
  const sites = new Set<string>();
  for (const [i, site] of map.suggestedSites.entries()) {
    const loc = at.at('suggestedSites').at(i).forId(site.id);
    const p = site.position;
    if (!bounds(p, loc.at('position'))) continue;
    if (p.x === river.column || roads.has(key(p)) || homes.has(key(p)) || sites.has(key(p))) {
      loc.at('position').reject('CFG_OVERLAP', p, '不与河道、固定设施或其他推荐点重叠');
    }
    sites.add(key(p));
    if (site.typeId === 'residential' && !inHousing(p, housingDistrict)) {
      loc.at('position').reject('CFG_DISTRICT', p, '首局推荐住宅在学堂里范围内');
    }
    const delta = offset[site.direction];
    const entry = { x: p.x + delta.x, y: p.y + delta.y };
    if (!inside(entry, map) || entry.x === river.column || homes.has(key(entry))) {
      loc.at('direction').reject('CFG_INVALID_ENTRANCE', site.direction, `入口 (${key(entry)}) 必须在图内且可铺路`);
    }
  }
}

export function makeCells(map: CityMap): readonly MapCell[] {
  const roads = new Set(map.initialRoads.map(key));
  const homes = new Map(map.fixedDistricts.map(d => [key(d.position), d.id]));
  const cells: MapCell[] = [];
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const p = { x, y };
      const fixedHomeId = homes.get(key(p)) ?? null;
      cells.push({
        x, y, terrain: x === map.river.column ? 'river' : 'land',
        isInitialRoad: roads.has(key(p)), isBridgeSite: same(p, map.bridgeSite),
        abutment: same(p, map.abutments.west) ? 'west' : same(p, map.abutments.east) ? 'east' : null,
        districtId: inHousing(p, map.housingDistrict) ? map.housingDistrict.id : fixedHomeId,
        fixedHomeId,
      });
    }
  }
  return cells;
}
