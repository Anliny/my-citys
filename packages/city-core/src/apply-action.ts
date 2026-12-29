// 只用于验证规则调用链，不是城市存档、经营数值或玩家操作。
export interface SampleState {
  readonly count: number;
  readonly lastActionAtMs: number;
}

export interface SampleAction {
  readonly type: 'increment';
  readonly amount: number;
}

export interface SampleConfig {
  readonly maxCount: number;
}

export type RuleErrorCode =
  | 'INVALID_CONFIG'
  | 'INVALID_STATE'
  | 'INVALID_ACTION'
  | 'INVALID_TIME'
  | 'TIME_REVERSED'
  | 'LIMIT_EXCEEDED';

export type ActionResult =
  | { readonly ok: true; readonly state: SampleState }
  | { readonly ok: false; readonly error: { readonly code: RuleErrorCode } };

function isNonNegativeInteger(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

function failure(code: RuleErrorCode): ActionResult {
  return { ok: false, error: { code } };
}

export function applyAction(
  state: SampleState,
  action: SampleAction,
  config: SampleConfig,
  nowMs: number,
): ActionResult {
  if (!isNonNegativeInteger(config?.maxCount)) {
    return failure('INVALID_CONFIG');
  }
  if (
    !isNonNegativeInteger(state?.count) ||
    state.count > config.maxCount ||
    !isNonNegativeInteger(state.lastActionAtMs)
  ) {
    return failure('INVALID_STATE');
  }
  if (action?.type !== 'increment' || !Number.isSafeInteger(action.amount) || action.amount <= 0) {
    return failure('INVALID_ACTION');
  }
  if (!isNonNegativeInteger(nowMs)) {
    return failure('INVALID_TIME');
  }
  if (nowMs < state.lastActionAtMs) {
    return failure('TIME_REVERSED');
  }
  // 先比较剩余额度，避免两个安全整数相加后溢出。
  if (action.amount > config.maxCount - state.count) {
    return failure('LIMIT_EXCEEDED');
  }
  return {
    ok: true,
    state: Object.freeze({ count: state.count + action.amount, lastActionAtMs: nowMs }),
  };
}
