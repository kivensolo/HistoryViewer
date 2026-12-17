/**
 * GIS 原始数据 → 应用地理图层转换（一次性，可重跑）：
 *  - 清 1820 省级面（32 面）→ territories/d-qing.json（精确疆域）
 *  - 明代面（4 块）→ territories/d-ming.json（精确疆域）
 *  - 河流 + 湖泊 → overlay.json（地图页通用底层装饰）
 * 输入：.gis-tmp/（ChenSK23/GIS 仓库的导出文件，CHGIS 数据）
 * 输出全部经 Douglas-Peucker 简化，控制体积与渲染性能。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')
const tmp = path.join(root, '.gis-tmp')
const geoDir = path.join(root, 'resources', 'geo')
const terDir = path.join(geoDir, 'territories')

// ---------- Douglas-Peucker（索引版，避免大数组 slice 递归） ----------
function segDist(p, a, b) {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const len = dx * dx + dy * dy
  let t = len === 0 ? 0 : ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len
  t = Math.max(0, Math.min(1, t))
  const x = a[0] + t * dx
  const y = a[1] + t * dy
  return Math.hypot(p[0] - x, p[1] - y)
}

function simplifyRing(pts, tol) {
  if (pts.length < 4) return pts
  const keep = new Uint8Array(pts.length)
  keep[0] = keep[pts.length - 1] = 1
  const stack = [[0, pts.length - 1]]
  while (stack.length) {
    const [s, e] = stack.pop()
    if (e - s < 2) continue
    let maxD = 0
    let idx = -1
    for (let i = s + 1; i < e; i++) {
      const d = segDist(pts[i], pts[s], pts[e])
      if (d > maxD) {
        maxD = d
        idx = i
      }
    }
    if (maxD > tol && idx > 0) {
      keep[idx] = 1
      stack.push([s, idx], [idx, e])
    }
  }
  const out = []
  for (let i = 0; i < pts.length; i++) if (keep[i]) out.push(pts[i])
  return out
}

function toRounded(pts) {
  return pts.map(([lng, lat]) => [Math.round(lng * 1000) / 1000, Math.round(lat * 1000) / 1000])
}

function read(f) {
  return JSON.parse(fs.readFileSync(path.join(tmp, f), 'utf-8'))
}

// ---------- 1. 清 1820 分省精确疆域（保留省名与代表点） ----------
function buildQing() {
  const d = read('Output.json')
  const features = []
  for (const f of d.features) {
    const g = f.geometry
    const p = f.properties ?? {}
    if (!g) continue
    const rings = []
    if (g.type === 'Polygon') {
      const r = simplifyRing(g.coordinates[0], 0.08)
      if (r.length >= 4) rings.push(toRounded(r))
    } else if (g.type === 'MultiPolygon') {
      for (const poly of g.coordinates) {
        const r = simplifyRing(poly[0], 0.08)
        if (r.length >= 4) rings.push(toRounded(r))
      }
    }
    if (!rings.length) continue
    features.push({
      type: 'Feature',
      properties: {
        name: p.NAME_CH || p.NAME_PY || '',
        // CHGIS 提供的省代表点（省名标签锚点）
        labelPoint: [Number(p.X_COORD), Number(p.Y_COORD)]
      },
      geometry: { type: 'MultiPolygon', coordinates: rings.map((r) => [r]) }
    })
  }
  const fc = {
    type: 'FeatureCollection',
    features,
    metadata: { note: '清 1820 分省界（CHGIS，经 ChenSK23/GIS 获取），每要素为一省' }
  }
  fs.mkdirSync(terDir, { recursive: true })
  fs.writeFileSync(path.join(terDir, 'd-qing.json'), JSON.stringify(fc))
  console.log(
    `清朝分省疆域: ${features.length} 省（${features.map((f) => f.properties.name).slice(0, 8).join('、')}…）, ` +
      `${(fs.statSync(path.join(terDir, 'd-qing.json')).size / 1024).toFixed(0)}KB`
  )
}

// ---------- 2. 明代精确疆域 ----------
function buildMing() {
  const d = read('ming_mian.json')
  const geoms = d.type === 'GeometryCollection' ? d.geometries : d.features?.map((f) => f.geometry) ?? []
  const rings = []
  for (const g of geoms) {
    if (!g) continue
    if (g.type === 'Polygon') {
      const r = simplifyRing(g.coordinates[0], 0.1)
      if (r.length >= 4) rings.push(toRounded(r))
    } else if (g.type === 'MultiPolygon') {
      for (const poly of g.coordinates) {
        const r = simplifyRing(poly[0], 0.1)
        if (r.length >= 4) rings.push(toRounded(r))
      }
    }
  }
  const feature = {
    type: 'Feature',
    properties: { name: '明（CHGIS 导出面合并，精确边界）', source: 'CHGIS via ChenSK23/GIS' },
    geometry: { type: 'MultiPolygon', coordinates: rings.map((r) => [r]) }
  }
  fs.writeFileSync(path.join(terDir, 'd-ming.json'), JSON.stringify(feature))
  console.log(`明朝精确疆域: ${rings.length} 环, ${(fs.statSync(path.join(terDir, 'd-ming.json')).size / 1024).toFixed(0)}KB`)
}

// ---------- 3. 河流 + 湖泊图层 ----------
function buildOverlay() {
  // 河流：主干优先（ORDER_ 字段为河流等级，取 >= 3 控制数量；不足则放宽）
  const rivers = read('rivers.json')
  let lines = []
  for (const f of rivers.features) {
    const order = Number(f.properties?.ORDER_ ?? 0)
    const g = f.geometry
    if (!g) continue
    if (order >= 3) {
      if (g.type === 'LineString') lines.push(g.coordinates)
      else if (g.type === 'MultiLineString') lines.push(...g.coordinates)
    }
  }
  if (lines.length < 40) {
    // 等级字段不符预期时退回全量但强简化
    lines = []
    for (const f of rivers.features) {
      const g = f.geometry
      if (!g) continue
      if (g.type === 'LineString') lines.push(g.coordinates)
      else if (g.type === 'MultiLineString') lines.push(...g.coordinates)
    }
  }
  lines = lines
    .map((l) => toRounded(simplifyRing(l, 0.08)))
    .filter((l) => l.length >= 4)
    // 过滤出中国范围内的线（数据可能含境外段）
    .filter((l) => l.some(([x, y]) => x > 70 && x < 140 && y > 15 && y < 56))

  const lakes = read('lakes.json')
  const lakeRings = []
  for (const f of lakes.features ?? []) {
    const g = f.geometry
    if (!g) continue
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []
    for (const poly of polys) {
      const r = toRounded(simplifyRing(poly[0], 0.05))
      if (r.length >= 4 && r.some(([x, y]) => x > 70 && x < 140 && y > 15 && y < 56)) lakeRings.push(r)
    }
  }

  const overlay = { rivers: lines, lakes: lakeRings }
  fs.writeFileSync(path.join(geoDir, 'overlay.json'), JSON.stringify(overlay))
  console.log(
    `图层: 河流 ${lines.length} 条, 湖泊 ${lakeRings.length} 个, ` +
      `${(fs.statSync(path.join(geoDir, 'overlay.json')).size / 1024 / 1024).toFixed(2)}MB`
  )
}

buildQing()
buildMing()
buildOverlay()
console.log('✓ 完成')
