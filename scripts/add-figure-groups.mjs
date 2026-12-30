/**
 * 朝代人物志分类注入（幂等）：
 *   - resources/data/china/dynasties-2.json  → d-qing.figureGroups（朝堂权臣/民族英雄/晚清名臣/维新先驱/文坛名家）
 *   - resources/data/china-modern/dynasties.json → d-wanqing.figureGroups（朝堂权臣/民族英雄/晚清名臣/维新先驱）
 * 已有 figureGroups 的朝代默认保留（可能手工改过），--force 才覆盖。
 * 用法：node scripts/add-figure-groups.mjs [--force]
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataRoot = path.join(__dirname, '..', 'resources', 'data')
const force = process.argv.includes('--force')

const GROUPS = {
  china: {
    'd-qing': [
      {
        name: '朝堂权臣',
        description: '执掌中枢、左右朝局的权臣与重臣',
        members: [
          { figureId: 'f-duoergun', tagline: '把清廷从中原门外送进紫禁城的摄政王' },
          { figureId: 'f-aobai', tagline: '开国猛将，成了少年天子的第一块垫脚石' },
          { figureId: 'f-liwei', tagline: '不走科举路，照样成了雍正最信任的能臣' },
          { figureId: 'f-heshen', tagline: '乾隆的影子，嘉庆的钱袋子' },
          { figureId: 'f-liuyong', tagline: '民间叫他「刘罗锅」，朝堂上是硬骨头' },
          { figureId: 'f-jixiaolan', tagline: '《四库全书》总纂官，清代文臣的代言人' }
        ]
      },
      {
        name: '民族英雄',
        description: '抵御外侮、收复疆土的人物',
        members: [
          { figureId: 'f-zhengchenggong', tagline: '驱逐荷兰殖民者，把台湾收回中国人手里' },
          { figureId: 'f-shiqiang', tagline: '攻克澎湖，一战定台海，促成台湾归附' },
          { figureId: 'f-linzhengxu', tagline: '虎门销烟，编译《四洲志》，睁眼看世界' },
          { figureId: 'f-dengshichan', tagline: '舰沉人亡，却让一个民族记住了他' }
        ]
      },
      {
        name: '晚清名臣',
        description: '挽狂澜于既倒的中兴名臣与洋务干将',
        members: [
          { figureId: 'f-zengguofan', tagline: '书生领军平太平天国，以洋务给清朝续命' },
          { figureId: 'f-zuozongtang', tagline: '抬棺出关，把六分之一国土收回来' },
          { figureId: 'f-lihongzhang', tagline: '签最多的约，也扛最多的骂' },
          { figureId: 'f-zhangzhidong', tagline: '一手办实业，一手写《劝学篇》' }
        ]
      },
      {
        name: '维新先驱',
        description: '戊戌前后开眼看世界、力主变法的先行者',
        members: [
          { figureId: 'f-kangyouwei', tagline: '公车上书，戊戌变法的总设计师' },
          { figureId: 'f-liangqichao', tagline: '一支笔搅动全国，影响几代青年' },
          { figureId: 'f-tansitong', tagline: '「我自横刀向天笑」，用命给变法收尾' },
          { figureId: 'f-yanfu', tagline: '译《天演论》，「物竞天择」震醒读书人' }
        ]
      },
      {
        name: '文坛名家',
        description: '清代文学与学术的代表人物',
        members: [
          { figureId: 'f-caoxueqin', tagline: '一部《红楼梦》，养活了两百年的研究者' },
          { figureId: 'f-pusongling', tagline: '写鬼写妖，句句说的都是人心' },
          { figureId: 'f-wujingzi', tagline: '一部《儒林外史》，给读书人照了面镜子' },
          { figureId: 'f-nalanxingde', tagline: '「人生若只如初见」，一句词传了三百年' }
        ]
      }
    ]
  },
  'china-modern': {
    'd-wanqing': [
      {
        name: '朝堂权臣',
        description: '执掌中枢、左右晚清朝局的权臣与重臣',
        members: [
          { figureId: 'f-yixin', tagline: '皇族里最清醒的改革者，总理衙门缔造者' },
          { figureId: 'f-yuanshikai', tagline: '北洋新军缔造者，逼清帝退位的强人' }
        ]
      },
      {
        name: '民族英雄',
        description: '抵御外侮、以身殉国的人物',
        members: [
          { figureId: 'f-linzhengxu', tagline: '虎门销烟，开眼看世界第一人' },
          { figureId: 'f-dengshichan', tagline: '舰沉人亡，却让一个民族记住了他' },
          { figureId: 'f-fengzicai', tagline: '近七十岁挂帅，镇南关大败法军' }
        ]
      },
      {
        name: '晚清名臣',
        description: '挽狂澜于既倒的中兴名臣与洋务干将',
        members: [
          { figureId: 'f-zengguofan', tagline: '书生领军平太平天国，以洋务给清朝续命' },
          { figureId: 'f-zuozongtang', tagline: '抬棺出关，把六分之一国土收回来' },
          { figureId: 'f-lihongzhang', tagline: '签最多的约，也扛最多的骂' },
          { figureId: 'f-zhangzhidong', tagline: '一手办实业，一手写《劝学篇》' }
        ]
      },
      {
        name: '维新先驱',
        description: '戊戌前后开眼看世界、力主变法的先行者',
        members: [
          { figureId: 'f-kangyouwei', tagline: '公车上书，戊戌变法的总设计师' },
          { figureId: 'f-liangqichao', tagline: '一支笔搅动全国，影响几代青年' },
          { figureId: 'f-tansitong', tagline: '「我自横刀向天笑」，用命给变法收尾' },
          { figureId: 'f-yanfu', tagline: '译《天演论》，「物竞天择」震醒读书人' }
        ]
      }
    ]
  }
}

const FILES = {
  china: 'dynasties-2.json',
  'china-modern': 'dynasties.json'
}

/** 找到 JSON 文本中某个朝代对象的 [start, end)（按大括号配对），用于文本级注入、避免整文件重排 */
function findObjectSpan(text, dynId) {
  const idMark = `"id": "${dynId}"`
  const idIdx = text.indexOf(idMark)
  if (idIdx < 0) return null
  const start = text.lastIndexOf('{', idIdx)
  let depth = 0
  for (let i = start; i < text.length; i++) {
    const c = text[i]
    if (c === '{') depth++
    else if (c === '}') {
      depth--
      if (depth === 0) return [start, i + 1]
    }
  }
  return null
}

const indent = (s, n) => s.replace(/\n/g, '\n' + ' '.repeat(n))

for (const [pack, dynGroups] of Object.entries(GROUPS)) {
  const p = path.join(dataRoot, pack, FILES[pack])
  let text = fs.readFileSync(p, 'utf-8')
  let touched = 0
  for (const [dynId, groups] of Object.entries(dynGroups)) {
    const span = findObjectSpan(text, dynId)
    if (!span) {
      console.warn(`跳过：${pack} 包中不存在朝代 ${dynId}`)
      continue
    }
    const [start, end] = span
    const obj = text.slice(start, end)
    if (obj.includes('"figureGroups"')) {
      if (!force) {
        console.log(`${pack}/${dynId}: 已有 figureGroups，保留（--force 覆盖）`)
        continue
      }
      // 文本级替换旧 figureGroups 字段（保持其余字段原有排版）
      const rel = obj.indexOf('"figureGroups"')
      const fieldStart = obj.lastIndexOf(',', rel)
      const bracketStart = obj.indexOf('[', rel)
      let depth = 0
      let bracketEnd = -1
      for (let i = bracketStart; i < obj.length; i++) {
        if (obj[i] === '[') depth++
        else if (obj[i] === ']') {
          depth--
          if (depth === 0) {
            bracketEnd = i + 1
            break
          }
        }
      }
      if (fieldStart >= 0 && bracketEnd > 0) {
        const newField =
          ',\n    "figureGroups": ' + indent(JSON.stringify(groups, null, 2), 4)
        const newObj = obj.slice(0, fieldStart) + newField + obj.slice(bracketEnd)
        text = text.slice(0, start) + newObj + text.slice(end)
        touched++
        continue
      }
    }
    // 在对象末尾（闭合 } 之前）追加 figureGroups 字段
    const closeIdx = end - 1
    const beforeClose = text.slice(0, closeIdx).replace(/\s+$/, '')
    const insert =
      ',\n    "figureGroups": ' + indent(JSON.stringify(groups, null, 2), 4)
    text = beforeClose + insert + '\n  ' + text.slice(closeIdx)
    touched++
  }
  fs.writeFileSync(p, text)
  console.log(`${pack}/${FILES[pack]}: 注入 ${touched} 个朝代的 figureGroups`)
}
