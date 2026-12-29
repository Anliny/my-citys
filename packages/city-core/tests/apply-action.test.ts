import assert from 'node:assert/strict';
import {
  applyAction,
  fixedClock,
  type ActionResult,
  type Clock,
  type RuleErrorCode,
  type SampleAction,
} from 'city-core';

function expectFailure(result: ActionResult, code: RuleErrorCode): void {
  assert.deepEqual(result, { ok: false, error: { code } });
}

const initial = Object.freeze({ count: 2, lastActionAtMs: 1000 });
const action: SampleAction = Object.freeze({ type: 'increment', amount: 3 });
const config = Object.freeze({ maxCount: 5 });
const clock: Clock = fixedClock(1500);

const first = applyAction(initial, action, config, clock.now());
assert.deepEqual(first, { ok: true, state: { count: 5, lastActionAtMs: 1500 } });
assert.ok(first.ok);
assert.notEqual(first.state, initial);
assert.ok(Object.isFrozen(first.state));
assert.deepEqual(applyAction(initial, action, config, clock.now()), first);
console.log('PASS 固定时钟、重复执行、独立候选状态', first);

const lowerLimit = Object.freeze({ maxCount: 4 });
const rejected = applyAction(initial, action, lowerLimit, clock.now());
expectFailure(rejected, 'LIMIT_EXCEEDED');
assert.deepEqual(applyAction(initial, action, lowerLimit, clock.now()), rejected);
assert.deepEqual(initial, { count: 2, lastActionAtMs: 1000 });
assert.deepEqual(applyAction(initial, action, config, clock.now()), first);
console.log('PASS 仅改上限、失败后原样重试', rejected);

const next = applyAction(first.state, action, { maxCount: 10 }, clock.now());
assert.deepEqual(next, { ok: true, state: { count: 8, lastActionAtMs: 1500 } });
assert.deepEqual(first.state, { count: 5, lastActionAtMs: 1500 });
expectFailure(applyAction(initial, action, config, 999), 'TIME_REVERSED');
console.log('PASS 同毫秒连续操作、时间回退保护', next);

const max = Number.MAX_SAFE_INTEGER;
const one: SampleAction = { type: 'increment', amount: 1 };
assert.deepEqual(applyAction({ count: 0, lastActionAtMs: 0 }, one, config, 0), {
  ok: true,
  state: { count: 1, lastActionAtMs: 0 },
});
assert.deepEqual(applyAction({ count: max - 1, lastActionAtMs: 0 }, one, { maxCount: max }, max), {
  ok: true,
  state: { count: max, lastActionAtMs: max },
});
expectFailure(applyAction({ count: max, lastActionAtMs: 0 }, one, { maxCount: max }, max), 'LIMIT_EXCEEDED');
console.log('PASS 零时刻、安全整数上界、超限保护');

const nowMs = clock.now();
for (const value of [-1, 0.5, NaN, Infinity, max + 1]) {
  expectFailure(applyAction(initial, action, config, value), 'INVALID_TIME');
  expectFailure(applyAction(initial, { ...action, amount: value }, config, nowMs), 'INVALID_ACTION');
  expectFailure(applyAction(initial, action, { maxCount: value }, nowMs), 'INVALID_CONFIG');
  expectFailure(applyAction({ ...initial, count: value }, action, config, nowMs), 'INVALID_STATE');
  expectFailure(applyAction({ ...initial, lastActionAtMs: value }, action, config, nowMs), 'INVALID_STATE');
  console.log('PASS 非法数值检查（时间、操作、配置、状态两字段）', value);
}
expectFailure(applyAction(initial, { ...action, amount: 0 }, config, nowMs), 'INVALID_ACTION');
expectFailure(applyAction(initial, action, { maxCount: 1 }, nowMs), 'INVALID_STATE');
console.log('PASS 零增量、初始计数越界');
