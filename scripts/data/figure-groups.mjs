/**
 * 朝代人物志分类数据（按数据包分组；每个朝代一个 figureGroups 数组）
 * 结构：{ name, description, members: [{ figureId, tagline }] }
 * 人物须已挂靠该朝代（validate / check-data 会校验）。
 * 规则：君主（emperors / founderId 指向的人物）不进人物志，仍由「君主世系」展示；
 *       朝代人物数 < 4 不配分类（人物志区块不出现，走原「主要人物」网格）。
 * 按朝代拆分维护：每组一个模块，最终合并为 GROUPS。
 */
import { GROUPS_XIANQIN } from './figure-groups-xianqin.mjs'
import { GROUPS_QINHAN } from './figure-groups-qinhan.mjs'
import { GROUPS_SUITANG } from './figure-groups-suitang.mjs'
import { GROUPS_SONGYUAN } from './figure-groups-songyuan.mjs'
import { GROUPS_MINGQING } from './figure-groups-mingqing.mjs'
import { GROUPS_MODERN } from './figure-groups-modern.mjs'

export const GROUPS = {
  china: {
    ...GROUPS_XIANQIN,
    ...GROUPS_QINHAN,
    ...GROUPS_SUITANG,
    ...GROUPS_SONGYUAN,
    ...GROUPS_MINGQING
  },
  'china-modern': {
    ...GROUPS_MODERN
  }
}
