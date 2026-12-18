import { app, dialog, ipcMain, BrowserWindow } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import type { UserData } from '../shared/types'
import { loadAllPacks, importedRoot, readPackDir } from './data-loader'
import { getPortraitMap, fetchPortrait, fetchPortraitAll, recropPortrait, clearPortraits } from './portraits'
import { getAiConfig, setAiConfig, testAiConnection } from './ai-config'
import { generateDataPack, cancelGeneration } from './ai-pack'

/** 底图 GeoJSON：dev 在项目 resources/geo，打包后在安装目录 resources/geo */
function geoDir(): string {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'geo')
    : path.join(app.getAppPath(), 'resources', 'geo')
}

function userDataFile(): string {
  return path.join(app.getPath('userData'), 'user-data.json')
}

function readUserData(): UserData {
  // 主文件读取失败（损坏/截断）时回退到上一次写入前的备份
  for (const file of [userDataFile(), `${userDataFile()}.bak`]) {
    try {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf-8')) as UserData
      if (parsed && Array.isArray(parsed.favorites)) return parsed
    } catch {
      /* 尝试下一个 */
    }
  }
  return { favorites: [], notes: {} }
}

export function registerIpc(): void {
  ipcMain.handle('packs:getAll', () => loadAllPacks())

  ipcMain.handle('userData:get', () => readUserData())

  ipcMain.handle('userData:set', (_event, data: UserData) => {
    const file = userDataFile()
    fs.mkdirSync(path.dirname(file), { recursive: true })
    // 先备份当前文件，再原子替换（写临时文件 + rename），杜绝写一半截断
    try {
      if (fs.existsSync(file)) fs.copyFileSync(file, `${file}.bak`)
    } catch {
      /* 备份失败不阻塞写入 */
    }
    const tmp = `${file}.tmp`
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf-8')
    fs.renameSync(tmp, file)
    // 同步一份可见副本到安装目录 userdata\（主本仍在 %APPDATA% 安全区，副本随卸载删除无碍）
    if (app.isPackaged) {
      try {
        const visibleCopy = path.join(path.dirname(app.getPath('exe')), 'userdata', 'user-data.json')
        fs.mkdirSync(path.dirname(visibleCopy), { recursive: true })
        fs.copyFileSync(file, visibleCopy)
      } catch {
        /* 副本失败不影响主流程 */
      }
    }
    return true
  })

  ipcMain.handle('packs:import', async () => {
    const win = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
    if (!win) return { success: false, message: '没有可用窗口' }

    const res = await dialog.showOpenDialog(win, {
      title: '选择历史数据包文件夹（需包含 meta.json 等 6 个文件）',
      properties: ['openDirectory']
    })
    if (res.canceled || !res.filePaths[0]) return { success: false, message: '已取消选择' }

    const src = res.filePaths[0]
    const { pack, error } = readPackDir(src, path.basename(src), false)
    if (!pack) return { success: false, message: `数据包校验失败：${error}` }

    const dest = path.join(importedRoot(), pack.meta.id)
    if (fs.existsSync(dest)) {
      return { success: false, message: `已存在 ID 为「${pack.meta.id}」的数据包，如需更新请先删除` }
    }

    fs.mkdirSync(path.dirname(dest), { recursive: true })
    fs.cpSync(src, dest, { recursive: true })
    return { success: true, message: `已成功导入「${pack.meta.name}」数据包` }
  })

  ipcMain.handle('packs:remove', (_event, packId: string) => {
    const dir = path.join(importedRoot(), packId)
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true })
    }
    return true
  })

  // —— 人物头像 ——
  ipcMain.handle('portraits:getMap', () => getPortraitMap())

  ipcMain.handle(
    'portraits:fetch',
    (_event, figureId: string, name: string, alts?: string[]) => fetchPortrait(figureId, name, alts ?? [])
  )

  ipcMain.handle('geo:china', () => {
    try {
      return JSON.parse(fs.readFileSync(path.join(geoDir(), 'china.json'), 'utf-8'))
    } catch (e) {
      console.warn(`底图加载失败：${String(e)}`)
      return null
    }
  })

  /** 河流/湖泊图层（地图页通用底层装饰，CHGIS 数据简化而来） */
  ipcMain.handle('geo:overlay', () => {
    try {
      return JSON.parse(fs.readFileSync(path.join(geoDir(), 'overlay.json'), 'utf-8')) as {
        rivers: [number, number][][]
        lakes: [number, number][][]
      }
    } catch {
      return null
    }
  })

  /** 权威疆域图集：可用的朝代 id 列表 */
  ipcMain.handle('geo:atlasList', () => {
    const dir = path.join(geoDir(), 'atlas')
    try {
      return fs
        .readdirSync(dir)
        .filter((f) => /\.(png|jpe?g)$/i.test(f))
        .map((f) => path.basename(f, path.extname(f)))
    } catch {
      return []
    }
  })

  /** 权威疆域图集：单张图片（data URL） */
  ipcMain.handle('geo:atlas', (_event, dynastyId: string) => {
    const safe = dynastyId.replace(/[^a-zA-Z0-9_-]/g, '')
    const dir = path.join(geoDir(), 'atlas')
    for (const ext of ['.jpg', '.jpeg', '.png']) {
      const file = path.join(dir, safe + ext)
      if (fs.existsSync(file)) {
        const buf = fs.readFileSync(file)
        const mime = ext === '.png' ? 'image/png' : 'image/jpeg'
        return `data:${mime};base64,${buf.toString('base64')}`
      }
    }
    return null
  })

  /**
   * 外部精确疆域文件：geo/territories/<dynastyId>.json。两种形态：
   * 1. GeoJSON Feature（Polygon/MultiPolygon）——整体边界
   * 2. GeoJSON FeatureCollection（每要素一个带名子区域，如清 1820 分省）——
   *    返回 regions: [{name, labelPoint, rings}]，用于分省绘制 + 省名标签
   */
  ipcMain.handle('geo:territory', (_event, dynastyId: string) => {
    const safe = dynastyId.replace(/[^a-zA-Z0-9_-]/g, '')
    const file = path.join(geoDir(), 'territories', `${safe}.json`)
    try {
      const data = JSON.parse(fs.readFileSync(file, 'utf-8'))

      // 形态 2：FeatureCollection → 带名子区域（分省）
      if (data.type === 'FeatureCollection' && Array.isArray(data.features)) {
        const regions: { name: string; labelPoint?: [number, number]; rings: [number, number][][] }[] = []
        for (const f of data.features) {
          const g = f.geometry
          if (!g) continue
          const rings: [number, number][][] = []
          if (g.type === 'Polygon' && Array.isArray(g.coordinates?.[0])) rings.push(g.coordinates[0])
          else if (g.type === 'MultiPolygon' && Array.isArray(g.coordinates)) {
            for (const poly of g.coordinates) {
              if (Array.isArray(poly?.[0])) rings.push(poly[0])
            }
          }
          if (!rings.length) continue
          const lp = f.properties?.labelPoint
          regions.push({
            name: f.properties?.name ?? '',
            labelPoint: Array.isArray(lp) && lp.length === 2 ? [Number(lp[0]), Number(lp[1])] : undefined,
            rings
          })
        }
        return regions.length ? { source: 'external', regions } : null
      }

      // 形态 1：整体边界
      const rings: [number, number][][] = []
      const geom = data.geometry ?? data.features?.[0]?.geometry
      const type = geom?.type
      if (type === 'Polygon' && Array.isArray(geom.coordinates?.[0])) {
        rings.push(geom.coordinates[0])
      } else if (type === 'MultiPolygon' && Array.isArray(geom.coordinates)) {
        for (const poly of geom.coordinates) {
          if (Array.isArray(poly?.[0])) rings.push(poly[0])
        }
      }
      return rings.length ? { rings, source: 'external' } : null
    } catch {
      return null // 无外部文件，使用数据包内置示意边界
    }
  })

  ipcMain.handle(
    'portraits:recrop',
    (_event, figureId: string, adjust: { x: number; y: number; zoom: number }) =>
      recropPortrait(figureId, adjust)
  )

  ipcMain.handle('portraits:clear', () => {
    clearPortraits()
    return true
  })

  ipcMain.handle(
    'portraits:fetchAll',
    (event, figures: { id: string; name: string; alts?: string[] }[]) =>
      fetchPortraitAll(figures, (done, total, current) => {
        if (!event.sender.isDestroyed()) {
          event.sender.send('portraits:progress', { done, total, current })
        }
      })
  )

  // —— AI 数据包生成 ——
  ipcMain.handle('ai:getConfig', () => getAiConfig())
  ipcMain.handle(
    'ai:setConfig',
    (_e, baseUrl: string, model: string, apiKey?: string) => {
      setAiConfig(baseUrl, model, apiKey)
      return true
    }
  )
  ipcMain.handle('ai:test', () => testAiConnection())
  ipcMain.handle('ai:cancel', () => {
    cancelGeneration()
    return true
  })
  ipcMain.handle(
    'ai:generate',
    (event, spec: { country: string; intro: string; figureTarget: number; eventTarget: number }) =>
      generateDataPack(spec, (p) => {
        if (!event.sender.isDestroyed()) {
          event.sender.send('ai:progress', p)
        }
      })
  )
}
