# 两岸小城

一款以两岸街区为起点的微信城市建造小游戏。首局要回答的问题是：修桥之后，如果把早餐铺移到桥头，哪些住户能买到早餐，哪些住户又会失去服务？玩家应能先比较差异，再决定是否迁店。

**从[项目开发任务清单](docs/development-tasks.md)查看下一项和验收进度。** [最小竖屏工程](apps/game/)用于验证启动、触摸与只读新城数据，不执行经营或存档。

## 从哪里开始

| 想了解什么 | 对应文档 |
| --- | --- |
| 首局玩法与设计方向 | [游戏概念](docs/game-plan.md) · [开发主方案](docs/game-development.md) |
| 小游戏、规则核心、服务端和后台的职责 | [架构设计基线与 37 项决策](docs/architecture-review.md) |
| 版本顺序和放行条件 | [开发计划](docs/development-plan.md) |
| 本机工具、复查命令及工程约定 | [本地开发环境](docs/development-guide.md) · [工程目录与编码规范](docs/development-guide.md#工程目录与编码规范) |
| 美术样板、分层导出及交接 | [首批美术资源制作规范](docs/art-production.md) |
| 首局地图、经济计算与存档兼容 | [首局配置与数据规范](docs/first-city-data.md) |
| 检查入口、首局回放、故障与复测 | [测试与质量检查规范](docs/testing-guide.md) |
| 构建编号、证据归档、缺陷与阶段放行 | [交付与验收规范](docs/delivery-guide.md) |
| 每项任务的前置条件、交付物及验收进度 | [开发准备、V0.1 任务与后续里程碑](docs/development-tasks.md) |
| 查看带书签的交付快照 | [主方案 PDF](output/pdf/my-citys-development.pdf) |

## 首次入库范围

初始化前根目录只有 `docs/` 和 `output/`，共 16 个文件、40,345,736 字节。首次提交原样保留 5 份 Markdown、7 张 PNG、3 段 WAV 和 1 份 PDF，另加本页与三份仓库规范文件。`docs/assets/` 是方案评审素材，并非已接入游戏的运行资源。

原方案与 PDF 中的进度是评审时的快照。原件可在首次提交 `b51a8d6` 中复核，后续执行进度只在项目开发任务清单维护。

## 本地启动

1. 仓库根目录执行 `pnpm install --frozen-lockfile`（pnpm 10.10.0），再执行 `pnpm --filter game-config build` 生成两个共享包。共享包变更后重新构建，不必切换系统 Node。
2. 用 Cocos Creator 3.8.8 候选版打开 `apps/game`，不是仓库根目录。等资源导入完成，双击 [Main.scene](apps/game/assets/scenes/Main.scene)，场景面板选 2D。若显示 Untitled，先打开 Main 再预览。
3. 在根目录执行 `pnpm typecheck`。首次打开前没有 `apps/game/temp/tsconfig.cocos.json`，应等待编辑器生成，不手改缓存。
4. 点击编辑器浏览器预览，选择竖屏。应看到「两岸小城」、河道、启动成功和 DEV · P0-006。点击「点击测试」检查变色与次数，刷新后归零。控制台筛选 `[P0-006]`。这是开发预览，不是 Web 或微信发布包。

## Web 与微信最小构建

先在根目录完成冻结安装。以下为 Windows PowerShell，示例批次仅用于演示格式。**复验已有包直接使用其构建号，从第 2 步开始；重新构建须按日期取未使用的流水号**。

1. 构建：

   ```powershell
   $batch = '0.1.0-dev.20261230.006'
   pnpm build:game $batch
   ```

   一次生成无画面对照 `build/<构建号>/reference.json`、`web-mobile/` 和 `wechatgame/`。脚本使用 3.8.8 候选版；安装位置不同可指定 `$env:COCOS_CREATOR`。只看 [Main](apps/game/assets/scenes/Main.scene) 的编辑器预览不能代替以下检查。

2. Web：设好 `$batch` 后执行 `pnpm preview:web $batch`，打开终端显示的本机地址，以竖屏检查。端口占用时可在命令末尾另传端口，按 Ctrl+C 停止。不要直接双击 HTML。
3. 微信：在 `apps/game/` 下将 [.env.example](apps/game/.env.example) 复制成 `.env.local`（已有就不覆盖），只填小游戏的 `WECHAT_GAME_APPID`。在根目录执行 `pnpm wechat:prepare $batch`。若构建时已填写，则自动绑定。打开微信开发者工具，选择**小游戏**，导入 `build/<构建号>/wechatgame`，确认目标账号后编译。不用 AppSecret，不上传版本。
4. 对照：两端均应显示「两岸小城」、240 金币、3 户、每分钟收入 0。点「点击测试」再点「查看完整标识」，将两行拼成的 64 位标识和构建号与 `reference.json` 核对。用手机微信扫开发者工具的「预览」码，检查切后台返回、再次点按，保留脱敏证据。没有真实 AppID 时只能检查本地包，不能代替真机。

[构建目录、故障定位与隐私](docs/development-guide.md#双端构建与本地预览) · [多端复验](docs/testing-guide.md#最小构建复验)

## 自动化测试与一键检查

在仓库根目录用 PowerShell 执行。首次安装或锁文件变化后，先运行 `pnpm install --frozen-lockfile`。纯规则、配置和新城测试不需要启动 Creator。

```powershell
pnpm test
$LASTEXITCODE
```

应看到 `CORE`、`CFG`、`T01` 三组用例全部通过，退出码为 `0`。`T01-02` 用相同配置和固定时钟独立建城两次，比较完整状态并检查两城不共用对象。**日常一键检查用 `pnpm check`**，它还检查类型、代码规范和格式；因包含客户端类型检查，需要先按上文生成 Creator 声明。

要确认测试确实能发现错误，可单独运行以下示范。第一条应返回 `1`，明确定位到 `T01-FAIL`，显示预期 250、实际 240。缺依赖或编译失败不算验证通过。无需改文件，接着运行正常测试应返回 `0`。

```powershell
pnpm test:failure
$LASTEXITCODE
pnpm test
$LASTEXITCODE
```

`pnpm test:core` 只跑规则与新城，`pnpm test:config` 只跑配置。`pnpm test:coverage` 生成 `coverage/index.html` 和 `coverage/coverage-summary.json`。[命令范围与故障复验](docs/testing-guide.md#本地检查入口) · [新城初始化](docs/development-guide.md#无画面创建新城)

## 独立运行规则样例

无需打开 Creator。在仓库根目录执行：

```sh
pnpm install --frozen-lockfile
pnpm --filter city-core verify:sample
```

样例用固定时间 1500 毫秒执行一次加法：初始计数 2，增加 3，上限 5 时得到新计数 5；只把上限改为 4 时返回 `LIMIT_EXCEEDED`，初始计数仍为 2。Vitest 报告包内用例全部通过且退出码为 `0` 表示复算通过。这不是金币规则，也不会修改游戏画面或存档。

只检查规则包及其用例用 `pnpm --filter city-core typecheck`。根命令 `pnpm typecheck` 还会检查首局配置包和客户端，需要上方的 Creator 类型环境。详见[规则核心调用与检查](docs/development-guide.md#规则核心调用与检查)。

## 独立验证首局配置

在仓库根目录打开 PowerShell。首次使用或锁文件有变化时先执行 `pnpm install --frozen-lockfile`。无需打开 Creator，游戏画面不会改变。

```powershell
pnpm --filter game-config verify:sample
$LASTEXITCODE
```

确认输出 **13×9，117 格，5 种对象，3 项心愿**，所有配置用例通过且退出码为 `0`。`CFG-04` 的每个非法副本单独列出，`CFG-06` 核对三处错误能否同时定位。`CFG-09` 核对早餐铺改为 70 时修桥差 10 金币，正式价格下修桥后余额为 0。正式数据不会被改写。

还可在上一步通过后，直接从公开入口查看五种价格、桥位和心愿编号：

```powershell
pnpm --filter game-config exec node --input-type=module -e "import { firstCityConfig as c } from 'game-config'; console.table(c.buildings.map(({name, price}) => ({name, price}))); console.log(c.map.bridgeSite, c.wishes.map(w => w.id));"
```

[首局数据目录](packages/game-config/data/) · [配置构建与维护](docs/development-guide.md#首局配置调用与检查)

## 工程启用顺序

当前 workspace 包含 `apps/game`、`packages/city-core` 和 `packages/game-config`。配置包只引用规则包的类型，客户端使用两个包的公开入口展示临时新城状态。首版只做本地单城。

| 阶段 | 计划启用 | 交付重点 |
| --- | --- | --- |
| P0-002 | `apps/game/` | Cocos Creator 3.8 LTS 系列、TypeScript、最小竖屏场景 |
| P0-003 | `packages/city-core/` | 独立编译纯规则、固定时钟复算 |
| P0-004 | `packages/game-config/` | 校验首局配置、派生逻辑格并核对内容标识 |
| P0-005 | 自动化测试入口 | 统一测试命令、运行 Vitest |
| P0-006 | Web 与微信构建 | 对照配置标识，分别保留调试、构建和真机证据 |
| P3 / P4 | `apps/server/`、`apps/admin/` | 先试接 NestJS 与 PostgreSQL，再建 Vue 3 运营后台 |

## 仓库约定

- `master` 保存稳定基线，`develop` 用于日常集成。较大的改动按需开 `feature/*`、`fix/*` 或 `hotfix/*`，验收后再合入稳定分支。首次提交时未连接远端，后续已配置 `origin`。
- 提交用中文写明实际变更。示例：`feat: 实现道路连通性计算; test: 补充断路与修桥用例`。只列有内容的类型。
- 文本使用 UTF-8、LF 和两空格缩进。资源及配套 `.meta`、必要工程设置、依赖锁文件一并管理；不提交编辑器缓存、私人凭据或调试包。提交前复核暂存差异，不能只依赖忽略规则。
- 不启用 Git LFS。制作源件独立存放和备份，登记版本及备份位置；正式资源按实际用途纳入游戏。`output/` 当前仅跟踪上表引用的 PDF。

## 复核本地基线

在仓库根目录运行以下只读命令。通过 `git branch -vv` 检查当前分支和远程跟踪关系。首次提交说明中包含原件清单的校验信息。

```sh
git status --short --branch
git branch -vv
git remote -v
git log --max-parents=0 -1 --format=%B
git ls-tree -r --name-only b51a8d6
```
