# 两岸小城 · 开发指南

[本地工具](#工具及启动结果) · [微信调试](#微信小游戏调试准备) · [工程目录与编码规范](#工程目录与编码规范)

核验日期：2026-12-24。环境为 Windows 11 家庭中文版 x64（10.0.26200）、PowerShell 7.7.0。以下是本机实测，不是工程锁定版本。进度和验收结论见[任务清单](development-tasks.md#pre-02-review)。

## 工具及启动结果

| 工具 | 本机入口 | 实测结果 |
| --- | --- | --- |
| Git | `C:\Program Files\Git\cmd\git.exe` | `git --version` 返回 `2.49.0.windows.1`，可读取当前仓库。 |
| nvm-windows | `C:\nvm\nvm\nvm.exe` | `nvm version` 返回 `1.2.2`，`nvm list` 显示当前为 20.19.1。 |
| Node.js | `C:\nvm\nodejs\node.exe` | `node -p` 返回 `v20.19.1`、`x64`；目录链接指向 `C:\nvm\nvm\v20.19.1`。 |
| pnpm | `C:\nvm\nvm\node_global\pnpm.ps1` | `pnpm --version` 返回 `10.10.0`。PATH 有多个入口，复查时以 `Get-Command` 的实际解析结果为准。 |
| 备用 Node.js | `C:\nvm\nvm\v24.9.0\node.exe` | 直接调用返回 `v24.9.0`，可启动同一份 pnpm 并返回 `10.10.0`，未切换系统默认版本。 |
| 微信开发者工具 | `C:\Program Files (x86)\Tencent\微信web开发者工具\` | 安装登记及 `code\package.nw\package.json` 均为 `2.01.2510260`。`微信开发者工具.exe` 存在，`cli.bat --help` 输出命令列表并退出 0。登录态查询见[微信小游戏调试准备](#微信小游戏调试准备)。未验证项目导入或预览。 |
| VS Code（可选） | `%LOCALAPPDATA%\Programs\Microsoft VS Code\bin\code.cmd` | `code --version` 与 `Code.exe` 均为 `1.137.0` x64；安装登记显示 `1.151.1`，以实际启动入口为准。 |
| Cocos Dashboard | `C:\ASdk\Cocos\Dashboard\CocosDashboard.exe` | 主程序 2.2.3，Windows 安装登记 2.2.3.2215。安装器退出码 0，启动后检测到 `Cocos Dashboard` 主窗口，响应正常。 |
| Cocos Creator | `C:\ASdk\Cocos\Creator\3.8.8\CocosCreator.exe` | 官方 Windows ZIP 版 3.8.8，进程初始化成功；Dashboard 已提示 3.8.8 安装成功，未验证工程主界面。 |

## 引擎和运行时选择

- **安装来源**：从 [Cocos 官方下载页](https://www.cocos.com/creator-download) 获取 Windows Dashboard 2.2.3 安装包及 Creator 3.8.8 发行包。安装包与启动诊断保留在 `C:\ASdk\Cocos\Installers`，不放入仓库。Dashboard 采用安装器安装，上表所列 Creator 路径来自官方 ZIP 包的本机解压与检查。
- **完整性**：Dashboard 安装包与官网提供的 MD5 相符。安装包及两个主程序的 Windows 签名均为 `Valid`，签名方为 `Xiamen Yaji Software Co., Ltd.`。Creator ZIP 完整性测试通过；逐项比较解压文件与压缩包，46,257 个文件的路径、大小均一致，共 3,915,570,914 字节。
- **启动边界**：Creator 的 `--help` 和无参数启动均输出 `init **** success`，但未检测到可确认的编辑器主窗口。两次均有 4 条 `Load profile failed` 提示，涉及 `local://editor/packages.json`、`local://editor/package.json`、`project://editor/package.json` 和 `local://packages/ui-kit.json`。提示原因未定，不能据此断言安装损坏或编辑器已可用。两次临时检查进程均已结束。
- **人工复核**：负责人提供的 Dashboard 2.2.3 首页截图显示“Cocos Creator 3.8.8 安装成功”。截图未显示 Dashboard 关联的具体路径。首次创建工程时选择 3.8.8，核对实际使用的路径，并检查上述配置提示是否影响工程加载。
- **版本边界**：按[主方案 §306、§319](game-development.md)，3.8.8 仍是候选补丁。工程场景验证归 P0-002，Web、微信构建与真机验证归 P0-006。
- **Node.js**：按 [Node.js 官方发布计划](https://github.com/nodejs/Release/blob/main/schedule.json)，20 系列维护已于 2026-04-30 结束。建议建项时验证仍受维护的 24 系列补丁与 pnpm、引擎和测试工具的组合。备用 24.9.0 仅做启动对照，不据此锁定具体补丁。不要为本项目擅自切换其他项目共用的默认版本。

## 复查命令（PowerShell）

在仓库根目录执行。以下命令不安装依赖、不切换 Node 版本、不要求微信登录。自定义安装时以实际路径替换示例。

```powershell
Get-Command git, node, pnpm, nvm, code | Select-Object Name, Source
git --version
nvm version
nvm list
node -p 'JSON.stringify({version:process.version,arch:process.arch,path:process.execPath})'
pnpm --version
code --version
& 'C:\nvm\nvm\v24.9.0\node.exe' 'C:\nvm\nvm\node_global\node_modules\pnpm\bin\pnpm.cjs' --version

$wx = 'C:\Program Files (x86)\Tencent\微信web开发者工具'
(Get-Content -LiteralPath "$wx\code\package.nw\package.json" -Raw | ConvertFrom-Json).version
Test-Path -LiteralPath "$wx\微信开发者工具.exe"
& "$wx\cli.bat" --help
$LASTEXITCODE

$cocos = @('C:\ASdk\Cocos\Dashboard\CocosDashboard.exe', 'C:\ASdk\Cocos\Creator\3.8.8\CocosCreator.exe')
foreach ($exe in $cocos) {
  (Get-Item -LiteralPath $exe).VersionInfo | Select-Object ProductName, ProductVersion
  Get-AuthenticodeSignature -LiteralPath $exe | Select-Object Path, Status
}
```

以上为准备期环境记录。最小工程按 [README 本地启动](../README.md#本地启动)操作。使用 3.8.8 的 `empty-2d` 模块设置和 `scene-2d` 模板；750 × 1334，Fit Width 开、Fit Height 关，内容以 Canvas 中心定位，可视高度不足 1120 时等比缩小。编辑器 2D 视图偏好不入库。

## 微信小游戏调试准备

从 PowerShell 复查微信开发者工具登录状态（可能启动工具）：

```powershell
$wx = 'C:\Program Files (x86)\Tencent\微信web开发者工具'
& "$wx\cli.bat" islogin --lang en
$LASTEXITCODE
```

- **账号与项目分开核对。** `login: true` 仅表示工具已登录。由负责人对照目标微信小游戏确认 AppID 已取得、当前微信号的成员角色及开发、预览权限。不要用 Cocos 登录状态或其他项目权限替代。实际检查结果见[核验记录](development-tasks.md#pre-03-review)。
- **设备按实际可用性登记。** 分别记录可供测试的 Android 手机、iPhone 的型号和系统版本，未知或暂缺单列。无需填写序列号、手机号等个人标识。真机启动时再记录测试构建、微信版本和实测结果。
- **配置与凭据。** 本地调试配置、私有配置文件、密钥和生成的微信包不入库。示例文件只写占位符。不要把 AppSecret、上传私钥或登录凭据放入客户端、截图或验收记录。提交前检查暂存差异，不只依赖忽略规则。

## 双端构建与本地预览

[根命令与复验步骤](../README.md#web-与微信最小构建)使用 Node 20.19.1、pnpm 10.10.0 和 Creator 3.8.8 候选版。构建并非发布，脚本不控制原工程窗口、不修改系统默认 Node，也不执行微信上传、提审或发布。

- [构建脚本](../scripts/build-game.mjs)先通过根命令重建共享包。以固定 1500 毫秒调用同一个 `createNewCity`，把完整临时状态和批次写入 `reference.json`。没有存档版本。失败先看终端中的配置字段、来源和原因，不用默认金币兜底。
- 每个批次在根目录 `build/<构建号>/` 单独保存，已有目录拒绝覆盖。`game/` 是隔离副本：仅取客户端资源、必要工程设置及已编译的本地运行包，给副本的 Main 场景写入本批次号。两个目标按顺序共用该输入，不依赖编辑器当前选中的场景。不将此副本导入微信工具。
- 两份平台 JSON 保留参数。两次 Creator 命令均为 `--project <隔离工程> --build configPath=<平台 JSON>`，使用竖屏、非调试、无源码映射。检查各平台同名日志、退出码（本机成功为 36）、入口和场景，再检查包内批次、完整标识仅出现一次、非运行文件及测试或敏感字串。静态检查不证明端上已加载。输入变更须换构建号，原包重测只追加证据。
- [本地预览](../scripts/preview-web.mjs)只监听 127.0.0.1，默认端口 7457，仅提供该批次的 Web 产物。与 Creator 编辑器预览分别核对，后者的展开信息显示「编辑器预览」。
- [微信配置](../scripts/prepare-wechat.mjs)在 Creator 构建完毕后才从 `apps/game/.env.local` 读取 AppID，只写入忽略目录的 `wechatgame/project.config.json`。未填时生成游客占位包；补填后执行 `pnpm wechat:prepare <构建号>` 并重新导入。该操作不改变游戏代码和配置标识，也不证明目标账号有预览权限。不要分享完整构建目录、带 AppID 的截图或二维码。

## 工程目录与编码规范

本节约定建项后的写法，不是可执行命令清单。依据[架构评审 §1、§9～10](architecture-review.md)的 A02～A03、E01～E04 和 WX01～WX05。首版只做本地单城，按实际使用顺序建目录，不提交空壳。

### 工作区与代码归属

根目录用私有 `package.json` 管理共用工具和检查入口，`pnpm-workspace.yaml` 逐项登记已创建的成员，全仓共用并提交一份根 `pnpm-lock.yaml`。在仓库根安装依赖；哪个包使用，哪个包在自己的清单声明，不靠根目录碰巧装了某个库。内部依赖用 `workspace:*`，只在有使用方时添加。

| 规划路径 | 负责什么 | 不放什么 |
| --- | --- | --- |
| `apps/game/` | Cocos 工程、必要工程设置；`assets/` 下的场景、预制体、美术、音频和脚本与 `.meta` 成对入库 | 首局数值副本、编辑器缓存、私人配置、制作源件 |
| `packages/city-core/src/` | 声明规则需要的类型；由状态、已校验配置、操作和显式时间计算结果 | 配置文件读取、系统时钟、存储、Cocos 或微信对象 |
| `packages/game-config/` | `data/` 存唯一正式数据，`src/` 维护校验和运行时数据入口；价格、地图、步数、心愿条件和资源标识在此修改 | 资源二进制、扣款算法、平台凭据 |
| `tests/` | 跨包回放、存档故障及构建一致性样本；包内单元用例放各包 `tests/` | 正式存档、供运行包导入的数据 |

先建最小客户端，再按需加入规则、配置和测试。`tests/` 不单列工作区包。首版不建 `apps/server`、`apps/admin`；出现第二个实际使用方后再评估抽取 `contracts`、`test-fixtures`。

### 允许的依赖与配置流向

- **客户端 → 两个共享包。** `apps/game` 只经包名访问公开入口。`game-config` 可用 `import type` 引用 `city-core` 公开的配置类型，不引入规则运行时代码。`city-core` 不反向依赖配置包或客户端。禁止跨包相对路径、深导入 `src/` 或 `dist/`，也不靠路径别名绕过入口。
- **装配时注入。** 客户端取得校验通过的数据后才创建会话。失败时报告配置来源、字段和原因，不用界面默认值掩盖错误。存档记录所用版本与标识，不作为价格表来源。引擎与平台设置归客户端，私人调试值与凭据按[微信配置约定](#微信小游戏调试准备)处理。
- **先编译，再消费。** 先生成规则包及类型声明，再校验、构建配置包，最后由 Cocos 使用公开产物。共享包变更后重建下游，Web 和微信包共用同一批规则与配置。若工作区链接不兼容，用同源产物生成本地包并复查标识，不复制源码到 `assets/`。

### 规则核心调用与检查

[规则包](../packages/city-core/package.json)的公开入口为 `city-core`，按 ES 模块导出。`pnpm --filter city-core build` 只编译 `src/`，输出 JavaScript 和声明到 `dist/lib/`。仅使用 ES2020 标准库类型，不加载 DOM、Node、微信或 Creator 全局声明。客户端通过 `workspace:*` 使用两个包；`main` 和 `types` 与公开导出指向相同入口，兼容 Creator 的模块和类型解析。

[最小转换](../packages/city-core/src/apply-action.ts)用计数验证调用约定，`SampleState`、`SampleAction` 和 `SampleConfig` 不是正式城市数据。调用方以同一时间基准取样，传入整数毫秒；规则不持有时钟或全局状态。

```ts
import { applyAction, fixedClock } from 'city-core';

const clock = fixedClock(1500);
const initial = { count: 2, lastActionAtMs: 1000 };
const result = applyAction(initial, { type: 'increment', amount: 3 }, { maxCount: 5 }, clock.now());
// result.ok 时读取 result.state；否则读取 result.error.code，保留 initial。
```

- 时间、计数和上限必须是非负安全整数，增量必须是正安全整数。允许同毫秒操作；早于上一操作返回 `TIME_REVERSED`，无效时间返回 `INVALID_TIME`。
- 依次检查上限、原状态、操作和时间；无效上限、状态或操作分别返回 `INVALID_CONFIG`、`INVALID_STATE` 或 `INVALID_ACTION`。原计数已超过上限是无效状态；新增后才超限则返回 `LIMIT_EXCEEDED`。成功仅返回新的只读候选状态，不修改输入。
- [包内复算样例](../packages/city-core/tests/apply-action.test.ts)通过公开入口消费声明和运行产物。`verify:sample` 先构建规则，再从仓库根调用 Vitest 执行包内用例；原有 Node 断言仍有效，测试不进入公开产物。执行方法见 [README](../README.md#独立运行规则样例)。

### 无画面创建新城

[createNewCity](../packages/city-core/src/create-new-city.ts) 接收已校验的 `FirstCityConfig` 和外部传入的非负安全整数毫秒。由调用方组合两个公开入口，规则包不加载配置包，不读取系统时间。根目录的[跨包用例](../tests/scenarios/new-city.test.ts)演示了这种调用：

```ts
import { createNewCity, fixedClock } from 'city-core';
import { firstCityConfig } from 'game-config';

const clock = fixedClock(1500);
const result = createNewCity(firstCityConfig, clock.now());
// 成功取 result.state；失败仅返回 result.error.code，没有候选状态。
```

- 初始城名和金币取自 `initial`。本版固定图只有主路所在的固定住户组接入，按 `mainRoadDistrictId` 取户数，不按数组下标猜测。没有营业建筑，收入为 0。时间非法返回 `INVALID_TIME`，起始地图不匹配或找不到主路住户组返回 `INVALID_CONFIG`；完整的外部输入校验仍由配置包负责。
- 这是只读的建城候选状态，不是存档。`buildings` 和 `roads` 只表示玩家新增部分，开局均为空。`album.opening` 记录独立布局与桥位逻辑焦点，固定设施由地图和配置标识关联；不生成图片、不决定最终镜头缩放，不执行保存或计费。
- 两个共享包编译时生成 source map，使覆盖率能从实际加载的 JavaScript 对应回手写 TypeScript。根 [测试类型配置](../tsconfig.tests.json) 单独检查跨包用例、故意失败示范和 Vitest 配置，不把测试环境类型带进规则源码。

### 首局配置调用与检查

[配置包](../packages/game-config/package.json)从[九份 JSON](first-city-data.md#配置来源cfg-01cfg-02)读取正式数据，类型由 [city-core](../packages/city-core/src/config-types.ts) 声明。包内可用以下方式读取；[启动脚本](../apps/game/assets/scripts/bootstrap/GameBootstrap.ts)通过动态导入同一入口捕获配置校验异常并显示失败提示：

```ts
import { firstCityConfig } from 'game-config';

const { map, cells } = firstCityConfig;
const { x, y } = map.bridgeSite;
const bridgeCell = cells[y * map.width + x]; // (8,4) 是预留桥位，不代表已经通桥。
```

- **构建**：在仓库根执行 `pnpm --filter game-config build`，先编译规则声明和配置包，再按固定文件清单读取数据。[校验器](../packages/game-config/src/validate.ts)检查结构、数值和引用；独立错误一起报告，不用结构错误的文件继续推断关联。配置检查失败会非零退出，不保留上一轮的 `dist/lib/raw-config.js`。
- **标识**：[构建脚本](../packages/game-config/scripts/sources.ts)按清单角色名组合九份解析结果，仅去掉 `manifest.configContentId`。递归排序对象键，数组保序，以无缩进 JSON 的 UTF-8 字节计算 SHA-256，输出 64 位小写十六进制。`configVersion` 表示玩法版本，不能代替内容标识。
- **维护**：日常构建只核对标识，不改源文件。若出现 `CFG_CONTENT_ID`，先核实差异；仅在有意修改正式数据后执行 `pnpm --filter game-config refresh:manifest`，重新生成[清单](../packages/game-config/data/manifest.json)中的标识，再按 [README](../README.md#独立验证首局配置) 复算并检查差异。不要手填摘要或把刷新当作玩法验收。
- **运行**：[公开入口](../packages/game-config/src/index.ts)加载生成的数据并再次校验，由地图特征按行派生逻辑格，递归冻结后导出 `firstCityConfig`。运行时不读文件、不计算摘要，也不引用 Node、Cocos、微信或规则运行时代码。`dist/scripts/` 仅用于构建与复验，包内 `tests/` 由 Vitest 单独加载。

### 客户端脚本边界

`apps/game/assets/scripts/` 内按职责放置代码。只有 `bootstrap` 负责选择具体平台实现并装配依赖。

| 子目录 | 入口与限制 |
| --- | --- |
| `bootstrap/` | 加载配置，装配规则、时钟、存储和 `CitySession`，连接主场景。不要在启动脚本写经营算法。 |
| `view/` | 地图、镜头、手势和面板。向会话发送意图，显示只读结果，不改余额、不直接存档。 |
| `session/` | `CitySession` 管理候选和预览编号，串行确认、调用规则和存储接口。不引用具体画面节点或直接调用微信 API。 |
| `platform/` | 实现 Web、微信的读写和生命周期适配，向会话报告结果。不决定施工是否合法。 |

### 命名、类型检查与格式化

- **命名**：包目录和普通模块用 `kebab-case`，如 `road-network.ts`；类、组件和类型用 `PascalCase`，单一主类文件与类同名，如 `CitySession.ts`。函数与变量用 `camelCase`，布尔量用 `is`、`has` 或 `can` 起头；固定常量用 `UPPER_SNAKE_CASE`，时长显式带单位，如 `elapsedMs`。测试文件用 `*.test.ts`。
- **类型**：手写 TypeScript 启用 `strict`。导出函数标明参数和返回类型，预览输入只读。外部存档和配置先按 `unknown` 接收，校验后再使用；不得用 `any` 或强制断言跳过校验。
- **检查**：共享包、测试和客户端分别检查。共享包先生成所需声明；客户端保留 Creator 生成的类型环境，不手改缓存，规则检查不引入引擎或微信全局类型。各自按项目配置执行 `tsc --noEmit`，类型错误必须修复，不能以编辑器能预览代替检查。声明生成与无输出检查分开执行。
- **格式**：遵守根目录 [`.editorconfig`](../.editorconfig) 和 [`.gitattributes`](../.gitattributes)：UTF-8、两空格、LF、文件末尾换行，Windows 批处理用 CRLF。手写 TS 用单引号和分号，格式检查只读，修复仅针对本次手写文件。排除引擎生成文件、场景、预制体、`.meta`、锁文件和构建产物；不要借格式化批量重写资源。

### 评审时用两个例子检查边界

1. **早餐铺改价**：只在测试副本把 60 改成 70。规则和界面都应取注入值；按架构 §9.2，冻结时钟时修桥前余额应从 120 变为 110。即使格式合法，回放也应拦下偏离基准的配置。若客户端仍显示 60，核对构建输入和配置标识，不改 UI 常量。
2. **迁店预览**：`view` 上报候选格，`CitySession` 只接纳最新预览，`city-core` 计算服务变化。取消不写档；确认后重新校验并串行保存，非当前槽回读成功才展示成功。失败保留原城，结果不明先查有效槽，不重复扣款。

以上是评审预期，不是测试结果。正式配置字段、自动化命令和实测证据分别随对应任务交付。
