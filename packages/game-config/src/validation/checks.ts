/** 同一位置的诊断共享收集器；有错误时绝不返回部分配置。 */
export interface Issue {
  readonly code: string;
  readonly file: string;
  readonly objectId: string;
  readonly path: string;
  readonly actual: unknown;
  readonly expected: string;
}

export class Location {
  constructor(
    private readonly errors: Issue[],
    private readonly file: string,
    private readonly path = '',
    private readonly objectId = '$',
  ) {}

  at(key: string | number): Location {
    const suffix = typeof key === 'number' ? `[${key}]` : (this.path ? '.' : '') + key;
    return new Location(this.errors, this.file, this.path + suffix, this.objectId);
  }

  forId(id: string): Location {
    return new Location(this.errors, this.file, this.path, id);
  }

  reject(code: string, actual: unknown, expected: string): false {
    this.errors.push({
      code, file: this.file, objectId: this.objectId, path: this.path || '$',
      actual: actual === undefined ? '<缺失>' : actual, expected,
    });
    return false;
  }
}

export type Check<T> = (input: unknown, at: Location) => input is T;

export function isRecord(input: unknown): input is Record<string, unknown> {
  return typeof input === 'object' && input !== null && !Array.isArray(input);
}

/** 每个字段都检查；禁止拼错字段后被静默忽略。 */
export function shape<T extends object>(checks: { [K in keyof T]-?: Check<T[K]> }): Check<T> {
  return (value, at): value is T => {
    if (!isRecord(value)) return at.reject('CFG_TYPE', value, 'JSON 对象');
    if (typeof value.id === 'string') at = at.forId(value.id);
    let valid = true;
    for (const key in checks) {
      if (!Object.prototype.hasOwnProperty.call(value, key)) {
        valid = at.at(key).reject('CFG_REQUIRED', undefined, '必填字段');
      } else if (!checks[key](value[key], at.at(key))) {
        valid = false;
      }
    }
    for (const key of Object.keys(value)) {
      if (!Object.prototype.hasOwnProperty.call(checks, key)) {
        valid = at.at(key).reject('CFG_UNKNOWN_FIELD', value[key], '已声明字段');
      }
    }
    return valid;
  };
}

export function list<T>(item: Check<T>, minimum = 1): Check<readonly T[]> {
  return (value, at): value is readonly T[] => {
    if (!Array.isArray(value)) return at.reject('CFG_TYPE', value, '数组');
    let valid = value.length >= minimum || at.reject('CFG_COUNT', value.length, `至少 ${minimum} 项`);
    const seen = new Set<string>();
    for (const [index, entry] of value.entries()) {
      const location = at.at(index);
      if (!item(entry, location)) valid = false;
      const key: unknown = isRecord(entry) ? entry.id : entry;
      if (typeof key !== 'string') continue;
      if (seen.has(key)) {
        const field = isRecord(entry) ? location.forId(key).at('id') : location;
        valid = field.reject('CFG_DUPLICATE_ID', key, '同一列表中的编号或选项唯一');
      }
      seen.add(key);
    }
    return valid;
  };
}

export function oneOf<T extends string | number | null>(...values: T[]): Check<T> {
  return (value, at): value is T => values.some(option => option === value)
    || at.reject('CFG_ENUM', value, values.map(String).join(' / '));
}

export const text: Check<string> = (value, at): value is string =>
  (typeof value === 'string' && value.trim() !== '') || at.reject('CFG_TYPE', value, '非空文本');

export const id: Check<string> = (value, at): value is string =>
  (typeof value === 'string' && /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(value))
  || at.reject('CFG_ID', value, '小写字母开头，用小写字母、数字和连字符组成');

export const flag: Check<boolean> = (value, at): value is boolean =>
  typeof value === 'boolean' || at.reject('CFG_TYPE', value, '布尔值');

export function integer(minimum = 0): Check<number> {
  return (value, at): value is number => {
    if (typeof value !== 'number') return at.reject('CFG_TYPE', value, '整数');
    return (Number.isSafeInteger(value) && value >= minimum)
      || at.reject('CFG_RANGE', value, `不小于 ${minimum} 的安全整数`);
  };
}
