import { expect, test } from 'vitest';
import { createNewCity, fixedClock, type NewCityState } from 'city-core';
import { firstCityConfig as config } from 'game-config';

const clock = fixedClock(1500);
function start(): NewCityState {
  const result = createNewCity(config, clock.now());
  if (!result.ok) throw new Error(result.error.code);
  return result.state;
}

test('T01-01 默认新城：240 金币、3 户接入、零收入、无桥，只有开局照', () => {
  const layout = { mapId: 'first-city', buildings: [], roads: [], bridgeBuilt: false };
  expect(start()).toStrictEqual({
    ...layout,
    configVersion: 1,
    configContentId: config.configContentId,
    cityName: '两岸小城',
    lastActionAtMs: 1500,
    revision: 0,
    coins: 240,
    incomeRemainder: 0,
    connectedHouseholds: 3,
    incomePerMinute: 0,
    completedWishes: [],
    album: { opening: { layout, focus: { x: 8, y: 4 } } },
  });
});

test('T01-02 相同配置与时钟两次建城，完整状态相同，嵌套对象独立且冻结', () => {
  const first = start();
  const second = start();
  expect(first).toStrictEqual(second);
  function checkObjects(a: unknown, b: unknown): void {
    if (typeof a !== 'object' || a === null) return;
    expect(a).not.toBe(b);
    expect(Object.isFrozen(a)).toBe(true);
    expect(Object.isFrozen(b)).toBe(true);
    if (typeof b !== 'object' || b === null) throw new Error('缺少对应对象');
    for (const key of Object.keys(a)) checkObjects(Reflect.get(a, key), Reflect.get(b, key));
  }
  checkObjects(first, second);
  expect(first.album.opening.focus).not.toBe(config.map.bridgeSite);
  expect(first.album.opening.layout.roads).not.toBe(first.roads);
  expect(Reflect.set(first.album.opening.focus, 'x', 0)).toBe(false);
  expect(Reflect.set(first, 'coins', 0)).toBe(false);
  expect(second).toStrictEqual(start());
});

test('T01-03 零时刻建城，城名、金币、接入户数取自传入配置，不依赖街区顺序', () => {
  const districts = config.map.fixedDistricts
    .map((d) => (d.id === 'liuxiang' ? { ...d, households: 5 } : d))
    .reverse();
  const result = createNewCity(
    {
      ...config,
      initial: { ...config.initial, cityName: '对照城', coins: 0 },
      map: { ...config.map, fixedDistricts: districts },
    },
    fixedClock(0).now(),
  );
  expect(result).toMatchObject({
    ok: true,
    state: { lastActionAtMs: 0, coins: 0, cityName: '对照城', connectedHouseholds: 5 },
  });
  expect(config.initial.coins).toBe(240);
});

test.each([-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])(
  'T01-04 非法时刻 %s 不产生候选状态',
  (now) => {
    expect(createNewCity(config, now)).toStrictEqual({
      ok: false,
      error: { code: 'INVALID_TIME' },
    });
  },
);

test('T01-05 地图编号或主路引用失效时拒绝建城', () => {
  for (const map of [
    { ...config.map, id: 'other' },
    { ...config.map, mainRoadDistrictId: 'missing' },
  ]) {
    expect(createNewCity({ ...config, map }, clock.now())).toStrictEqual({
      ok: false,
      error: { code: 'INVALID_CONFIG' },
    });
  }
  expect(start().coins).toBe(240);
});
