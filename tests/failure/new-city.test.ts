import { expect, test } from 'vitest';
import { createNewCity, fixedClock } from 'city-core';
import { firstCityConfig } from 'game-config';

// 只由 pnpm test:failure 执行。只改断言，不改正式价格、初始金币或配置标识。
test('T01-FAIL 故意失败：新城初始金币', () => {
  const result = createNewCity(firstCityConfig, fixedClock(1500).now());
  if (!result.ok) throw new Error(result.error.code);
  expect(result.state.coins).toBe(250);
});
