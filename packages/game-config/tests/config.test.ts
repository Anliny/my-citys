import { test } from 'vitest';
import assert from 'node:assert/strict';
import type { BuildingId, FirstCityConfig } from 'city-core';
import { firstCityConfig as config } from 'game-config';
import { type Issue, validateConfig } from '#validation';
import { contentId, readSources } from '#sources';

const { documents, errors } = readSources();

test('CFG-01 九份源文件与公开入口及摘要一致', () => {
  assert.deepEqual(errors, []);
  assert.equal(Object.keys(documents).length, 9);
  assert.equal(config.configVersion, 1);
  assert.equal(config.configContentId, contentId(documents));
  assert.deepEqual(validateConfig(documents), { ok: true, config });
  assert.deepEqual(config.initial, { mapId: 'first-city', cityName: '两岸小城', coins: 240 });
});

test('CFG-02 117 格、河道、桥位与两桥台、推荐住宅共用待铺入口', () => {
  const { cells, map } = config;
  assert.deepEqual([map.width, map.height, cells.length], [13, 9, 117]);
  for (const [i, cell] of cells.entries()) {
    assert.equal(cell.x, i % 13);
    assert.equal(cell.y, Math.floor(i / 13));
    assert.equal(cell.terrain, cell.x === 8 ? 'river' : 'land');
    assert.equal(cell.isBridgeSite, cell.x === 8 && cell.y === 4);
    assert.equal(cell.isInitialRoad, cell.y === 4 && [0, 1, 2, 3, 4, 7, 9, 10].includes(cell.x));
  }
  assert.deepEqual(
    cells.filter((c) => c.abutment).map((c) => [c.x, c.y, c.abutment]),
    [
      [7, 4, 'west'],
      [9, 4, 'east'],
    ],
  );
  assert.deepEqual(
    map.fixedDistricts.map((d) => [d.id, d.households, d.position, d.entrance]),
    [
      ['liuxiang', 3, { x: 0, y: 3 }, { x: 0, y: 4 }],
      ['yucun', 4, { x: 10, y: 3 }, { x: 10, y: 4 }],
    ],
  );
  assert.equal(map.mainRoadDistrictId, 'liuxiang');
  assert.deepEqual(map.housingDistrict, {
    id: 'xuetangli',
    name: '学堂里',
    from: { x: 4, y: 2 },
    to: { x: 6, y: 6 },
  });
  assert.equal(cells.filter((c) => c.districtId === 'xuetangli').length, 15);
  assert.equal(cells.filter((c) => c.fixedHomeId).length, 2);
  assert.deepEqual(
    map.suggestedSites.map((s) => [s.typeId, s.position.x, s.position.y, s.direction]),
    [
      ['breakfast-shop', 2, 3, 's'],
      ['breakfast-shop', 6, 3, 's'],
      ['residential', 5, 3, 's'],
      ['residential', 5, 5, 'n'],
      ['park', 4, 3, 's'],
    ],
  );
  assert.equal(cells[4 * map.width + 5]?.isInitialRoad, false);
});

test('CFG-03 五种对象、心愿与奖励、经济和服务基线、多层只读', () => {
  assert.deepEqual(
    config.buildings.map((b) => [b.id, b.price]),
    [
      ['residential', 40],
      ['breakfast-shop', 60],
      ['park', 60],
      ['road', 0],
      ['bridge', 120],
    ],
  );
  assert.deepEqual(
    config.wishes.map((w) => [w.id, w.districtId, w.oneTimeReward]),
    [
      ['W1', 'liuxiang', { kind: 'coins', amount: 40 }],
      ['W2', 'xuetangli', { kind: 'coins', amount: 40 }],
      ['W3', 'yucun', { kind: 'stamp', name: '跨河早市' }],
    ],
  );
  assert.deepEqual(config.wishes[1]?.condition, {
    kind: 'connected-homes-served',
    serviceType: 'park',
    minConnected: 2,
    minServed: 2,
  });
  assert.equal(config.construction.movePrice, 0);
  assert.equal(config.economy.breakfastCoinsPerHouseholdPerMinute, 2);
  assert.equal(config.service.maxSteps, 4);
  assert.equal(Reflect.set(config.map.bridgeSite, 'x', 0), false);
  assert.equal(Reflect.set(config.wishes, 0, null), false);
  assert.equal(Reflect.set(config, 'cells', []), false);
  assert.ok(config.cells.every((cell) => Object.isFrozen(cell)));
});

// 路径修改只发生在独立副本中，允许故意写入不符合正式类型的数据。
type Change = readonly [string, unknown];
function variant(...changes: Change[]): Record<string, unknown> {
  const copy = structuredClone(documents);
  for (const [path, value] of changes) {
    const keys = path.split('.');
    const field = keys.pop();
    assert.ok(field);
    let target: unknown = copy;
    for (const key of keys) {
      assert.ok(target !== null && typeof target === 'object', path);
      target = Reflect.get(target, key);
    }
    assert.ok(target !== null && typeof target === 'object', path);
    if (value === undefined) Reflect.deleteProperty(target, field);
    else Reflect.set(target, field, value);
  }
  return copy;
}

function rejected(...changes: Change[]): Issue[] {
  const result = validateConfig(variant(...changes));
  assert.ok(!result.ok, JSON.stringify(changes));
  assert.ok(!('config' in result));
  return result.errors;
}

const invalid: readonly [string, unknown, string][] = [
  ['buildings.0.id', 'breakfast-shop', 'CFG_DUPLICATE_ID'],
  ['map.bridgeSite.x', 13, 'CFG_OUT_OF_BOUNDS'],
  ['map.initialRoads.2.y', 0.5, 'CFG_RANGE'],
  ['map.initialRoads.2.x', -1, 'CFG_RANGE'],
  ['map.initialRoads.2.y', 9, 'CFG_OUT_OF_BOUNDS'],
  ['map.bridgeSite.x', 7, 'CFG_BRIDGE'],
  ['map.fixedDistricts.0.id', 'yucun', 'CFG_DUPLICATE_ID'],
  ['map.fixedDistricts.0.entrance.x', 1, 'CFG_INVALID_ENTRANCE'],
  ['map.initialRoads.2.x', 8, 'CFG_OVERLAP'],
  ['map.initialRoads.2.x', 1, 'CFG_OVERLAP'],
  ['map.abutments.west.x', 6, 'CFG_BRIDGE'],
  ['map.suggestedSites.2.position', { x: 8, y: 4 }, 'CFG_OVERLAP'],
  ['buildings.1.price', -10, 'CFG_RANGE'],
  ['buildings.1.price', '60', 'CFG_TYPE'],
  ['buildings.1.price', Number.MAX_SAFE_INTEGER + 1, 'CFG_RANGE'],
  ['buildings.1.id', undefined, 'CFG_REQUIRED'],
  ['buildings.1.assetId', 'unknown', 'CFG_INVALID_REFERENCE'],
  ['wishes.2.districtId', 'unknown', 'CFG_INVALID_REFERENCE'],
  ['wishes.2.requiresBridge', false, 'CFG_WISH'],
  ['wishes.2.oneTimeReward', { kind: 'coins', amount: 40 }, 'CFG_WISH'],
  ['construction.bridge.requiredWishes', ['W1', 'W3'], 'CFG_INVALID_REFERENCE'],
  ['assets.0.directions.1', 'z', 'CFG_ENUM'],
  ['assets.0.directions', ['s'], 'CFG_DIRECTION'],
  ['map.suggestedSites.0.direction', 'z', 'CFG_ENUM'],
  ['map.housingDistrict.id', 'liuxiang', 'CFG_DUPLICATE_ID'],
  ['initial.mapId', 'unknown', 'CFG_INVALID_REFERENCE'],
  ['initial.bridgeBuilt', true, 'CFG_UNKNOWN_FIELD'],
  ['manifest.files.map', '../outside.json', 'CFG_ENUM'],
  ['manifest.configVersion', 2, 'CFG_ENUM'],
  ['service', null, 'CFG_TYPE'],
  ['service.maxSteps', -1, 'CFG_RANGE'],
  ['initial.coins', 1.5, 'CFG_RANGE'],
  ['wishes.1.condition.minConnected', 0, 'CFG_RANGE'],
  ['assets.0.directions.1', 'n', 'CFG_DUPLICATE_ID'],
];

test.each(invalid)('CFG-04 %s = %j → %s', (path, value, code) => {
  const issues = rejected([path, value]);
  assert.ok(
    issues.some((e) => e.code === code),
    `${path}: ${JSON.stringify(issues)}`,
  );
});

const edge = variant(
  ['map.suggestedSites.0.position', { x: 12, y: 8 }],
  ['map.suggestedSites.0.direction', 'n'],
);

test('CFG-05 禁止图外或河道入口，(12,8) 朝北及零价格合法', () => {
  for (const [x, direction] of [
    [0, 'w'],
    [7, 'e'],
  ] as const) {
    const issues = rejected(
      ['map.suggestedSites.0.position', { x, y: 2 }],
      ['map.suggestedSites.0.direction', direction],
    );
    assert.ok(issues.some((e) => e.code === 'CFG_INVALID_ENTRANCE' && e.objectId === 'old-street'));
  }
  assert.ok(validateConfig(edge).ok);
  assert.ok(validateConfig(variant(['buildings.1.price', 0])).ok);
});

test('CFG-06 一次准确定位三处错误', () => {
  const batch = rejected(
    ['buildings.1.price', '60'],
    ['map.bridgeSite.x', 13],
    ['wishes.2.districtId', 'unknown'],
  );
  assert.deepEqual(
    batch.map((e) => [e.code, e.file, e.objectId, e.path, e.actual]),
    [
      ['CFG_TYPE', 'buildings/buildings.json', 'breakfast-shop', '[1].price', '60'],
      ['CFG_OUT_OF_BOUNDS', 'maps/first-city.json', 'first-city', 'bridgeSite.x', 13],
      ['CFG_INVALID_REFERENCE', 'progression/wishes.json', 'W3', '[2].districtId', 'unknown'],
    ],
  );
  assert.ok(batch.every((e) => e.expected.length > 0));
});

test('CFG-07 BUG-0001 越界时不误报正常桥台，仍能检出独立异常', () => {
  const combined = rejected(
    ['buildings.0.id', 'breakfast-shop'],
    ['map.bridgeSite.x', 13],
    ['map.abutments.west.x', 6],
    ['map.suggestedSites.0.position', { x: 7, y: 2 }],
    ['map.suggestedSites.0.direction', 'e'],
  );
  assert.deepEqual(
    combined.map((e) => [e.code, e.objectId, e.path]),
    [
      ['CFG_DUPLICATE_ID', 'breakfast-shop', '[1].id'],
      ['CFG_OUT_OF_BOUNDS', 'first-city', 'bridgeSite.x'],
      ['CFG_BRIDGE', 'first-city', 'abutments.west'],
      ['CFG_INVALID_ENTRANCE', 'old-street', 'suggestedSites[0].direction'],
    ],
  );
});

test('CFG-08 摘要忽略缩进、键序与自身，保留坐标和数组顺序', () => {
  const shuffled = variant(['manifest.configContentId', 'f'.repeat(64)]);
  shuffled.initial = { mapId: 'first-city', coins: 240, cityName: '两岸小城' };
  assert.equal(contentId(shuffled), config.configContentId);
  assert.equal(contentId(JSON.parse(JSON.stringify(documents, null, 4))), config.configContentId);
  assert.notEqual(contentId(edge), config.configContentId);
  const reordered = variant(['wishes', [...config.wishes].reverse()]);
  assert.notEqual(contentId(reordered), config.configContentId);
});

// 独立金额算例，不模拟施工、发奖或经营时钟。
function balance(data: FirstCityConfig): number[] {
  function price(id: BuildingId): number {
    const item = data.buildings.find((b) => b.id === id);
    assert.ok(item);
    return item.price;
  }
  function reward(id: 'W1' | 'W2'): number {
    const value = data.wishes.find((w) => w.id === id)?.oneTimeReward;
    assert.ok(value?.kind === 'coins');
    return value.amount;
  }
  const shop = data.initial.coins - price('breakfast-shop');
  const first = shop + reward('W1');
  const homes = first - 2 * price('residential');
  const park = homes - price('park');
  const beforeBridge = park + reward('W2');
  return [
    data.initial.coins,
    shop,
    first,
    homes,
    park,
    beforeBridge,
    beforeBridge - price('bridge'),
  ];
}

test('CFG-09 改价 70 后修桥前 110，缺口 10；正式价格修桥后 0', () => {
  const repriced = variant(['buildings.1.price', 70]);
  assert.notEqual(contentId(repriced), config.configContentId);
  const alternate = validateConfig(repriced);
  assert.ok(alternate.ok);
  assert.deepEqual(balance(alternate.config), [240, 170, 210, 130, 70, 110, -10]);
  assert.deepEqual(balance(config), [240, 180, 220, 140, 80, 120, 0]);
  assert.equal(contentId(readSources().documents), config.configContentId);
});
