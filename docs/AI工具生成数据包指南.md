# 用 AI 工具（Claude Code 等）生成国家数据包指南

把本文档直接交给 AI 编码助手，即可让它生成一个可通过「数据管理 → 导入数据包」安装的完整国家历史数据包。

---

## 给 AI 助手的指令模板

> 请为本项目生成一个「<国家名>」历史数据包。严格按以下规范输出文件（全部放在一个文件夹内）：
>
> 1. 先阅读 `src/shared/types.ts`（数据模型）与 `resources/data/china/` 下的示例数据（中国包）学习格式。
> 2. 按 `resources/data/china` 的结构生成 6 个 JSON 文件：meta.json、dynasties.json、figures.json、events.json、relationships.json、media.json。
> 3. 生成完成后运行 `node scripts/check-data.mjs <文件夹路径>` 校验，修复所有错误直至通过。
> 4. 规模：约 40 位人物、30 个事件、8~12 个时期、6~10 部影视、20+ 条人物关系。

## 数据规范（AI 助手必读）

### 文件与字段

| 文件 | 必填字段 | 说明 |
|---|---|---|
| `meta.json` | `id, name, description, startYear, endYear` | id 用拼音小写（如 `japan`），全局唯一 |
| `dynasties.json` | `id, name, startYear, endYear, color, description` | 可选：`capital, capitalCoord{name,lng,lat}, territory[[lng,lat]…], emperors[], parentDynastyId, achievements[]` |
| `figures.json` | `id, name, roles[], dynastyIds[], description` | 可选：`aliases{zi,hao,miaoHao,shiHao,chuoHao,other[]}, birthYear, deathYear, quote, assessment` |
| `events.json` | `id, name, year, dynastyId, importance(1-3), description` | 可选：`background`（历史背景）, `impact`（历史影响）, `endYear, location{name,lng,lat}, participants[{figureId,role}]` |
| `relationships.json` | `fromFigureId, toFigureId, type, description` | 双方必须为已生成人物 |
| `media.json` | `id, title, year, type, dynastyIds[], description` | 可选：`rating, characterMappings[{mediaCharacter, figureId?, matchType, note?}]` |

### 硬性规则

1. **纪年：负数 = 公元前**（-221 = 前 221 年）
2. **id 前缀**：朝代 `d-`、人物 `f-`、事件 `e-`、影视 `m-`，后接拼音，仅小写字母数字连字符，全局不重复
3. **引用闭环**：`dynastyId / figureId / participants / relationships / characterMappings.figureId` 只能引用本包已存在的 id（校验器会拒绝悬空引用）
4. `matchType` 仅限四种：`真实人物 / 化名改编 / 综合原型 / 虚构人物`；虚构角色 `figureId` 必须为空
5. 每个时期配 3~4 项 `achievements`（文明成就）；每个人物写 `assessment`（后人评价 80~120 字）；每个事件写 `background`（历史背景：事件发生前的时代环境与直接起因，回答「为什么会发生」，100~200 字）与 `impact`（对当时与后世的影响）。三者分工明确：`background` 讲为何发生、`description` 讲经过、`impact` 讲影响，不要互相重复
6. `territory` 为该时期疆域的示意多边形顶点（8~18 个 [经度,纬度] 点即可，示意级精度）；都城与事件地点给近似经纬度
7. 影视作品不确信的宁缺毋滥；虚构角色必须标注

## 校验与安装

```bash
# 校验（必须通过：0 引用错误）
node scripts/check-data.mjs <数据包文件夹>
```

安装两种方式任选：
- **导入**（推荐）：应用内「数据管理 → 选择文件夹导入数据包」——自动校验并拷贝，顶栏即刻可切换国家
- **内置**：文件夹放入项目 `resources/data/<id>/`，重新打包后成为内置包

导入包位于 `%APPDATA%\shijian-history-userdata\data-packs\<id>\`，可在管理页删除。

## 内容质量要求

- 人物/事件须为主流史学共识下的真实内容；生卒年不确定可省略字段
- 描述精炼（人物生平 80~120 字，事件经过 80~120 字、历史背景 100~200 字），有教育价值；背景要让不了解这段历史的读者看懂「当时是什么局势」
- 与中国史的连接点（如有，如日本遣唐使、鉴真东渡）写入 description 增强可读性
