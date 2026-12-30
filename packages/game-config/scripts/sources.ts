import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { FILES, type Issue, isRecord } from '#validation';

export const dataDir = new URL('../../data/', import.meta.url);

export function readSources(directory: URL = dataDir): { documents: Record<string, unknown>; errors: Issue[] } {
  const documents: Record<string, unknown> = {};
  const errors: Issue[] = [];
  for (const [key, file] of Object.entries(FILES)) {
    try {
      const source = readFileSync(new URL(file, directory), 'utf8');
      documents[key] = JSON.parse(source);
    } catch (error) {
      const syntax = error instanceof SyntaxError;
      errors.push({
        file, path: '$', objectId: '$', code: syntax ? 'CFG_JSON' : 'CFG_READ',
        actual: syntax ? error.message : '读取失败', expected: '可读取的 UTF-8 JSON 文件',
      });
    }
  }
  return { documents, errors };
}

/** 只对源数据做摘要。对象键按 UTF-16 顺序排列，数组保序，忽略清单自身的摘要。 */
export function contentId(documents: Record<string, unknown>): string {
  if (!isRecord(documents.manifest)) throw new Error('缺少有效清单');
  const { configContentId, ...manifest } = documents.manifest;
  const canonical = JSON.stringify({ ...documents, manifest }, (_key, value: unknown) => {
    if (!isRecord(value)) return value;
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]]));
  });
  return createHash('sha256').update(canonical, 'utf8').digest('hex');
}
