import console from 'node:console';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createNewCity, fixedClock } from 'city-core';
import { firstCityConfig } from 'game-config';
import { buildDirectory, prepareWechat } from './prepare-wechat.mjs';

const batch = process.argv[2];
const root = buildDirectory(batch);
const creator = process.env.COCOS_CREATOR ?? 'C:/ASdk/Cocos/Creator/3.8.8/CocosCreator.exe';
if (!existsSync(creator)) throw new Error('请用 COCOS_CREATOR 指定 Creator 3.8.8 可执行文件');
const input = resolve('apps/game');
const project = join(root, 'game');
const json = (file) => JSON.parse(readFileSync(file, 'utf8'));
const save = (file, data) => writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
const city = createNewCity(firstCityConfig, fixedClock(1500).now());
if (!city.ok) throw new Error(city.error.code);
if (existsSync(root)) throw new Error('构建号已使用，请分配新号，勿覆盖旧包');
mkdirSync(project, { recursive: true });
save(join(root, 'reference.json'), { buildId: batch, ...city.state });
console.log('[P0-006] headless', JSON.stringify({ buildId: batch, ...city.state }));

// 只取运行所需文件。独立导入，不接管正在编辑的工程，不带入 profiles、个人配置或测试。
const settings = ['builder', 'device', 'engine', 'program', 'project'].map(
  (name) => `settings/v2/packages/${name}.json`,
);
for (const file of ['assets', 'package.json', 'tsconfig.json', ...settings]) {
  cpSync(join(input, file), join(project, file), { recursive: true });
}
// 在两次 Creator 进程之间冻结同一份已编译的本地运行包，不让根目录的测试依赖兜底。
for (const name of ['city-core', 'game-config']) {
  const source = join(input, 'node_modules', name);
  const dest = join(project, 'node_modules', name);
  const { type, main, exports } = json(join(source, 'package.json'));
  cpSync(join(source, 'dist/lib'), join(dest, 'dist/lib'), {
    recursive: true,
    filter: (file) => !file.endsWith('.map') && !file.endsWith('.ts'),
  });
  save(join(dest, 'package.json'), { name, type, main, exports });
}
const scene = 'assets/scenes/Main.scene';
const uuid = json(join(project, scene + '.meta')).uuid;
const data = json(join(project, scene));
const bootstrap = data.filter((entry) => Object.hasOwn(entry, 'buildId'));
if (bootstrap.length !== 1) throw new Error('Main 场景必须有唯一的构建标识');
bootstrap[0].buildId = batch;
save(join(project, scene), data);

for (const platform of ['web-mobile', 'wechatgame']) {
  const configPath = join(root, `${platform}.json`);
  save(configPath, {
    platform,
    name: 'game',
    buildPath: root.replaceAll('\\', '/'),
    outputName: platform,
    scenes: [{ url: `db://${scene}`, uuid }],
    startScene: uuid,
    debug: false,
    sourceMaps: false,
    md5Cache: false,
    mainBundleCompressionType: 'merge_dep',
    packages: {
      [platform]:
        platform === 'wechatgame'
          ? { appid: 'touristappid', orientation: 'portrait' }
          : { orientation: 'portrait' },
    },
  });
  console.log(`构建 ${platform} ...`);
  const result = spawnSync(creator, ['--project', project, '--build', `configPath=${configPath}`], {
    windowsHide: true,
    encoding: 'utf8',
    timeout: 600000,
    maxBuffer: 32 * 1024 * 1024,
  });
  const log = join(root, `${platform}.log`);
  writeFileSync(
    log,
    `${result.stdout}\n${result.stderr}\nexit=${result.status}\n`.replace(
      /wx[\da-f]{16}/gi,
      '<redacted>',
    ),
  );
  if (result.error) throw result.error;
  const entry = platform === 'web-mobile' ? 'index.html' : 'game.js';
  if (![0, 36].includes(result.status) || !existsSync(join(root, platform, entry))) {
    throw new Error(`${platform} 未通过构建检查，退出码 ${result.status}，见 ${log}`);
  }
  verifyPackage(join(root, platform), platform);
  console.log(`完成 ${platform} (${result.status}) ${join(root, platform)}`);
}
prepareWechat(root, false);

// 只检查实际发布目录，不能拿 reference.json 或构建参数代替包内数据。
function verifyPackage(dir, platform) {
  if (json(join(dir, 'src/settings.json')).launch.launchScene !== 'db://' + scene)
    throw new Error('启动场景不是 Main');
  if (platform === 'wechatgame' && json(join(dir, 'game.json')).deviceOrientation !== 'portrait')
    throw new Error('小游戏不是竖屏');
  let identifiers = 0;
  let hasBatch = false;
  for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    if (/^(?:\.env|project\.private\.)|\.(?:map|pem|key|p12|ts)$/.test(entry.name))
      throw new Error('包内存在非运行文件：' + entry.name);
    if (!/\.(js|json|html)$/.test(entry.name)) continue;
    const text = readFileSync(join(entry.parentPath, entry.name), 'utf8');
    if (
      /T01-FAIL|vitest\/|apps\/(?:admin|server)\/|-----BEGIN [A-Z ]*PRIVATE KEY-----|WECHAT_GAME_APPID/.test(
        text,
      )
    )
      throw new Error('包内出现测试、后台或私有配置特征：' + entry.name);
    identifiers += text.split(city.state.configContentId).length - 1;
    if (text.includes(batch)) hasBatch = true;
  }
  if (identifiers !== 1 || !hasBatch)
    throw new Error(platform + ' 批次缺失或配置标识数量异常：' + identifiers);
}
