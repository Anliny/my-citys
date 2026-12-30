import { rmSync, writeFileSync } from 'node:fs';
import { FILES, isRecord, validateConfig } from '#validation';
import { contentId, dataDir, readSources } from './sources.js';

function build(refresh: boolean): void {
  // 旧的派生产物不能在本轮配置校验失败后被误用。
  const output = new URL('../lib/raw-config.js', import.meta.url);
  rmSync(output, { force: true });
  const { documents, errors } = readSources();
  const result = validateConfig(documents);
  if (!result.ok) {
    const unreadable = new Set(errors.map(e => e.file));
    errors.push(...result.errors.filter(e => !unreadable.has(e.file)));
  }
  if (!result.ok || errors.length) {
    console.error(JSON.stringify(errors, null, 2));
    process.exitCode = 1;
    return;
  }
  const digest = contentId(documents);
  const config = result.config;
  if (config.configContentId !== digest) {
    if (!refresh) {
      console.error(`CFG_CONTENT_ID ${FILES.manifest} → configContentId: ${config.configContentId}，应为 ${digest}`);
      console.error('确认数据修改后执行 pnpm --filter game-config refresh:manifest');
      process.exitCode = 1;
      return;
    }
    if (!isRecord(documents.manifest)) throw new Error('缺少有效清单');
    documents.manifest.configContentId = digest;
    writeFileSync(new URL(FILES.manifest, dataDir), JSON.stringify(documents.manifest, null, 2) + '\n');
  }
  // 只带入原始特征，117 格在载入时派生。运行包不需要 fs、crypto 或测试数据。
  const bundle = `export default ${JSON.stringify(documents)};\n`;
  writeFileSync(output, bundle);
  console.log(`configVersion=${config.configVersion} configContentId=${digest}`);
  console.log(`${config.map.width}×${config.map.height}，${config.cells.length} 格，${config.buildings.length} 种对象，${config.wishes.length} 项心愿`);
}

build(process.argv.includes('--refresh'));
