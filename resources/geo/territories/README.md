# 外部精确疆域文件（可选）

此目录用于放置**精确历史边界**的 GeoJSON 文件，放置后历史地图页会自动优先使用（替代内置的示意边界）。

## 文件命名

`<dynastyId>.json` —— 与数据包中朝代 id 一致，例如：

| 文件名 | 对应朝代 |
|---|---|
| `d-qin.json` | 秦 |
| `d-western-han.json` | 西汉 |
| `d-tang.json` | 唐 |
| `d-ming.json` | 明 |
| `d-qing.json` | 清 |
| `d-wei.json` / `d-shu.json` / `d-wu.json` | 曹魏 / 蜀汉 / 东吴 |

完整 id 列表见 `resources/data/china/dynasties*.json`。

## 文件格式

标准 GeoJSON（WGS84 经纬度，与底图一致），接受 Feature 或 Geometry：

```json
{
  "type": "Feature",
  "properties": { "name": "唐" },
  "geometry": {
    "type": "Polygon",
    "coordinates": [[[73.5, 40.0], [75.0, 42.0], "..."], [...]]
  }
}
```

- `Polygon`：取外环（内环洞会被忽略，适用于疆域外形展示）
- `MultiPolygon`：每个块取外环，全部绘制（适用于分裂疆域）

## 推荐数据来源（自行获取）

- **CHGIS（中国历史地理信息系统）**：哈佛大学与复旦大学合作项目，CC BY-NC 4.0 许可（非商业/个人学习可自由使用），按朝代分幅的县级历史边界，https://chgis.fas.harvard.edu（需转换为 GeoJSON）
- **谭其骧《中国历史地图集》**数字化版本的社区转换文件
- 在线历史地图站点（如「观沧海」）的导出数据

## 生效方式

放入文件后**切换到该朝代**即自动加载（无需重启）；删除文件则回到内置示意边界。
