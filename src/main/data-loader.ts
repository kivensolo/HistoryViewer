import { app } from 'electron'
import path from 'node:path'
import fs from 'node:fs'
import type { DataPack } from '../shared/types'
import { validatePack } from '../shared/validate'

/**
 * 数据包目录约定：
 *   meta.json              —— 必需，国家元信息
 *   dynasties*.json        —— 朝代列表（可拆多个文件，如 dynasties.json / dynasties-2.json）
 *   figures*.json          —— 人物（可按时期拆分：figures-xianqin.json …）
 *   events*.json           —— 事件
 *   relationships*.json    —— 人物关系
 *   media*.json            —— 影视作品
 * 同前缀的多个文件会按文件名顺序合并为一个数组。
 */

type CollectionKey = 'dynasties' | 'figures' | 'events' | 'relationships' | 'media'

const COLLECTION_PREFIXES: CollectionKey[] = [
  'dynasties',
  'figures',
  'events',
  'relationships',
  'media'
]

export interface ReadPackResult {
  pack?: DataPack
  error?: string
}

function readCollectionArray(file: string): { data?: unknown[]; error?: string } {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf-8'))
    if (!Array.isArray(parsed)) return { error: `${path.basename(file)} 应为 JSON 数组` }
    return { data: parsed }
  } catch (e) {
    return { error: `解析 ${path.basename(file)} 失败：${String(e)}` }
  }
}

/** 读取并校验一个数据包目录 */
export function readPackDir(dir: string, packId: string, builtin: boolean): ReadPackResult {
  try {
    if (!fs.existsSync(dir)) return { error: `目录不存在：${dir}` }

    const metaFile = path.join(dir, 'meta.json')
    if (!fs.existsSync(metaFile)) return { error: `缺少 meta.json（目录：${dir}）` }
    let meta: DataPack['meta']
    try {
      meta = JSON.parse(fs.readFileSync(metaFile, 'utf-8'))
    } catch (e) {
      return { error: `解析 meta.json 失败：${String(e)}` }
    }

    const files = fs
      .readdirSync(dir)
      .filter((f) => f.endsWith('.json'))
      .sort()

    const collections: Record<CollectionKey, unknown[]> = {
      dynasties: [],
      figures: [],
      events: [],
      relationships: [],
      media: []
    }

    for (const file of files) {
      if (file === 'meta.json') continue
      const prefix = COLLECTION_PREFIXES.find((p) => file === `${p}.json` || file.startsWith(`${p}-`))
      if (!prefix) continue // 忽略无关 json（如 README）
      const { data, error } = readCollectionArray(path.join(dir, file))
      if (error) return { error }
      collections[prefix].push(...(data as Record<string, unknown>[]))
    }

    const pack: DataPack = {
      packId,
      builtin,
      meta,
      dynasties: collections.dynasties as DataPack['dynasties'],
      figures: collections.figures as DataPack['figures'],
      events: collections.events as DataPack['events'],
      relationships: collections.relationships as DataPack['relationships'],
      media: collections.media as DataPack['media']
    }

    const error = validatePack(pack)
    if (error) return { error }
    return { pack }
  } catch (e) {
    return { error: `读取数据包失败：${String(e)}` }
  }
}

/** 内置数据包根目录：dev 在项目 resources/data，打包后在安装目录 resources/data */
function builtinRoot(): string {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'data')
    : path.join(app.getAppPath(), 'resources', 'data')
}

/** 用户导入数据包的存放目录（userData/data-packs） */
export function importedRoot(): string {
  return path.join(app.getPath('userData'), 'data-packs')
}

function readPacksUnder(root: string, builtin: boolean): DataPack[] {
  const packs: DataPack[] = []
  if (!fs.existsSync(root)) return packs
  const seen = new Set<string>()
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const { pack, error } = readPackDir(path.join(root, entry.name), entry.name, builtin)
    if (pack) {
      if (seen.has(pack.meta.id)) {
        console.warn(`跳过重复数据包 id=${pack.meta.id}（目录 ${entry.name}）`)
        continue
      }
      seen.add(pack.meta.id)
      packs.push(pack)
    } else {
      console.warn(`数据包 ${entry.name} 加载失败：${error}`)
    }
  }
  return packs
}

/** 加载全部数据包：内置在前，导入在后 */
export function loadAllPacks(): DataPack[] {
  const packs = readPacksUnder(builtinRoot(), true)
  packs.push(...readPacksUnder(importedRoot(), false))
  return packs
}
