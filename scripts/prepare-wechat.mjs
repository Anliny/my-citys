import console from 'node:console';
import process from 'node:process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

export function buildDirectory(batch) {
  if (!/^0\.1\.0-dev\.\d{8}\.\d{3}$/.test(batch))
    throw new Error('请指定构建号：0.1.0-dev.YYYYMMDD.NNN');
  return resolve('build', batch);
}

// 真实 AppID 不传给 Creator，也不嵌入代码、构建参数和日志。只在导入前写本地项目描述。
export function prepareWechat(root, required) {
  const file = join(root, 'wechatgame', 'project.config.json');
  const config = JSON.parse(readFileSync(file, 'utf8'));
  if (config.compileType !== 'game') throw new Error('目标不是微信小游戏');
  const env = 'apps/game/.env.local';
  const appid = existsSync(env) ? parseEnv(readFileSync(env, 'utf8')).WECHAT_GAME_APPID : undefined;
  if (!appid && !required) {
    console.warn(
      '缺少本地 AppID，仅生成离线调试包，不能用于目标账号真机验收。请配置 apps/game/.env.local 后执行 pnpm wechat:prepare <构建号>。',
    );
    return;
  }
  if (!/^wx[0-9a-f]{16}$/.test(appid))
    throw new Error('请检查 apps/game/.env.local 中的 WECHAT_GAME_APPID');
  config.appid = appid;
  writeFileSync(file, JSON.stringify(config, null, 2) + '\n');
  console.log('已绑定本机小游戏 AppID，请从微信开发者工具导入', join(root, 'wechatgame'));
}

if (resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  prepareWechat(buildDirectory(process.argv[2]), true);
