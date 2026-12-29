/** 由调用方提供同一时间基准下的整数毫秒，不读取设备时间。 */
export interface Clock {
  now(): number;
}

export function fixedClock(nowMs: number): Clock {
  return { now: () => nowMs };
}
