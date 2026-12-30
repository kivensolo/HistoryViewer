# CLAUDE.md — 史鉴项目规范与约束

「史鉴」是一个 Electron + Vue 3 + TypeScript 的 Windows 桌面历史学习应用：时间线为骨架、人物关系为脉络、影视作品对照为兴趣入口。本文件是所有后续开发必须遵守的规范。

## 常用命令

```bash
npm run dev              # 开发模式（Electron + Vite 热更新）
npm run typecheck        # 全量类型检查（node + web 两个 tsconfig）
node scripts/check-data.mjs                             # 数据包一致性校验（改数据后必跑，默认中国史包）
node scripts/check-data.mjs resources/data/china-modern # 校验近代史包（china-modern）
node scripts/gen-icon.mjs     # 重新生成应用图标（改图标设计后必跑 + 重打包）
npm run build:win        # 生产构建 + NSIS 安装包（输出 dist/）
```

依赖安装已配置国内镜像（`.npmrc`：electron 与 electron-builder 二进制走 npmmirror）。

## 目录结构

```
src/
├─ main/           # Electron 主进程（index 窗口 / ipc 通道 / data-loader / portraits）
├─ preload/        # contextBridge 安全 API（类型来自 src/shared/api.ts）
├─ shared/         # 主/渲染共享：types.ts 数据模型、validate.ts 校验、api.ts 接口契约
└─ renderer/src/
   ├─ views/       # 页面（Home/Map/Dynasty/Figure/Event/Media/Events/Gallery/Search/Favorites/Manage）
   ├─ components/  # 复用组件（TimelineOverall/RelationGraph/EntityAvatar/AvatarCropDialog/EntityActions/FigureCard/ItemCard/SearchDialog）
   ├─ stores/      # Pinia（data 数据反查/user 收藏笔记/portraits 头像）
   └─ styles/main.css  # 全局主题（--sj-* CSS 变量）
resources/data/        # 内置数据包：china/ 中国古代史、china-modern/ 中国近代史
resources/geo/         # 历史地图资源（省界底图 / 河流湖泊 / atlas 图集 / territories 精确疆域）
docs/                  # 功能落地文档（SP_ 编号，见下方规范）
scripts/               # 校验/数据注入/图标/头像脚本
```

## 功能文档规范（重要约束）

1. **每个功能点必须有落地文档**，存放于 `docs/`，命名 `SP_<区号><功能号>_<功能名>.md`（如 `SP_0501_人物详情页.md`）。
2. 编号前 2 位为功能区号、后 2 位为功能 id，一经分配不得复用或重排；新功能在所属功能区顺延编号。
3. 文档必含：属性表（功能区/状态/版本）、功能描述、落地位置（文件路径）、实现要点、验证方式。
4. 新增/变更功能时同步更新 `docs/README.md` 索引。
5. 功能区划分（固定）：

| 区号 | 功能区 | 区号 | 功能区 |
|---|---|---|---|
| 01 | 基础框架与导航 | 07 | 影视 |
| 02 | 数据体系 | 08 | 学习辅助 |
| 03 | 时间线 | 09 | 头像系统 |
| 04 | 朝代 | 10 | 打包发布 |
| 05 | 人物 | 11 | 地图可视化 |
| 06 | 事件 | | |

## 代码规范

- **Vue**：一律 `<script setup lang="ts">`；组件放 `components/`、页面放 `views/`，路由懒加载。
- **类型**：主/渲染共享类型只放 `src/shared/`；renderer 通过 `@shared/...` 别名引用，不得从 main/preload 直接 import 运行时代码。
- **IPC 契约**：新增能力 = `shared/api.ts` 定义 → `main/ipc.ts` 实现 → `preload/index.ts` 暴露，三处同步修改；事件推送类（如 portraits:progress）用 `on*` 返回取消订阅函数的模式。
- **状态**：Pinia setup 风格；跨页反查逻辑集中在 `stores/data.ts`（figureRelations / figureMedia / dynastyEvents 等），页面不重复实现。
- **样式**：颜色/字体一律用 `styles/main.css` 的 `--sj-*` 变量；标题用 `--sj-serif` 衬线；卡片底 `--sj-card`、边框 `--sj-border`；朝代主题色来自数据（`dynasty.color`），不得硬编码朝代颜色。
- **可读性硬指标**（用户明确要求）：工具栏筛选按钮不使用 `size="small"`（用默认 14px）；表格列标题 ≥14px 且加粗；正文 ≥13px。新增 UI 不得出现 12px 以下的可交互文字。

## 数据规范

- 数据包 = 一个目录：`meta.json` 必需；`dynasties*/figures*/events*/relationships*/media*` 同前缀多文件自动合并（内置中国史包按时期拆分维护，先秦至明清；近代史包 1839-1949）。
- **纪年：负数 = 公元前**，展示必须经 `formatYear()`（-221 → 前221年）。
- id 前缀约定：人物 `f-`、朝代 `d-`、事件 `e-`、影视 `m-`；id 只用 `[a-z0-9-]`，禁止箭头、空格、大写。
- 所有跨实体引用（figureId/dynastyId/participants/characterMappings 等）在 `validate.ts` 中必须有对应校验；**数据文件改动后必须跑 `node scripts/check-data.mjs`**（默认只查中国史包；改近代史包数据需带路径参数，见常用命令）。
- 影视对照 `matchType` 仅限四种：真实人物/化名改编/综合原型/虚构人物。
- 人物志分类挂在 `Dynasty.figureGroups`（`{ name, description?, members[{ figureId, tagline? }] }`），成员必须是已挂靠该朝代的 figure，君主（emperors/founderId）不进分类；分类数据维护在 `scripts/data/figure-groups-*.mjs`，用 `node scripts/add-figure-groups.mjs` 注入（幂等，已有分类需 `--force` 覆盖）；清朝补录人物在 `scripts/add-qing-figures.mjs`。
- 事件正文三段式：`background`（历史背景：为什么会发生）→ `description`（经过）→ `impact`（历史影响），三者不互相重复。内置包的背景内容维护在 `scripts/data/event-bg-*.mjs`，用 `node scripts/add-event-background.mjs` 注入（幂等，已有内容需 `--force` 才覆盖）。
- 用户数据（收藏/笔记/掌握进度）写入 userData，不进 asar；掌握状态 key 格式 `<packId>:<eventId>`。

## 注意事项（已踩过的坑）

- **用户数据安全（最高优先级约束）**：userData 必须用独立目录 `%APPDATA%/shijian-history-userdata`（`src/main/index.ts` 的 `setupUserDataDir()`），**不得改回默认 `<name>` 目录**——NSIS「重装=卸载+安装」会清理默认目录，曾导致收藏整体丢失（详见 SP_0206）。渲染端修改用户数据的操作必须 `await init()`。**发布后禁止用静默重装验证数据保留**。
- **ECharts 类型**：graph 节点/边选项类型不可从 `echarts` 命名空间直接导入（GraphNodeOption 等不存在），用本地接口 + 宽松回调参数（`data?: unknown` 再断言）通过 vue-tsc。
- **打包**：rcedit 写 exe 图标需要 Windows「开发者模式」开启（symlink 特权）；偶发 "Unable to commit changes" 是 Defender 扫描锁文件，等待重跑即可；不要加 `signAndEditExecutable: false`（会丢失 exe 图标）。
- **头像联网**：维基百科在大陆可能超时，百度百科为兜底；渲染进程不直接 fetch 外网（CORS），一律走主进程 `https` 模块。
- **本地图片**：renderer 不加载 `file://`（dev 下被拦），统一由主进程读文件转 data URL 下发。
- **vue-router 返回**：`history.state.position` 非响应式，computed 需引用 `route.fullPath` 建立依赖。
