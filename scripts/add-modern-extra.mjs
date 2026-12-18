/** 按用户对照表补漏（v2）：人物 + 影视 + 关联事件补充 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const P = path.join(__dirname, '..', 'resources', 'data', 'china-modern') + path.sep

function add(file, items, key = 'id') {
  const p = P + file
  const arr = JSON.parse(fs.readFileSync(p, 'utf-8'))
  const have = new Set(arr.map((x) => x[key]))
  let n = 0
  for (const it of items) {
    if (!have.has(it[key])) {
      arr.push(it)
      n++
    }
  }
  fs.writeFileSync(p, JSON.stringify(arr, null, 2))
  console.log(`${file}: +${n}`)
}

// ---------- 人物 ----------
add('figures-2.json', [
  {
    id: 'f-hongxiuquan',
    name: '洪秀全',
    birthYear: 1814,
    deathYear: 1864,
    dynastyIds: ['d-wanqing'],
    roles: ['太平天国天王'],
    description:
      '广东花县农家子，四次科举落第后创拜上帝教，1851 年金田起义建号太平天国，1853 年定都天京。后期深居宫中不理政事，天京事变自毁栋梁，1864 年天京陷落前病逝。',
    quote: '斩邪留正解民悬',
    assessment:
      '洪秀全是旧式农民战争与现代宗教组织混合的奇特产物：一场席卷半个中国的运动因其领袖的思想局限而自我崩解——《天朝田亩制度》的理想从未落地，天京事变的内讧则证明缺乏现代纲领的起义难成大事；但「均分田地」的口号客观上动摇了千年土地秩序。'
  },
  {
    id: 'f-dongbiwu',
    name: '董必武',
    birthYear: 1886,
    deathYear: 1975,
    dynastyIds: ['d-beiyang', 'd-guofu', 'd-kangzhan', 'd-jiefang'],
    roles: ['中共一大代表', '开国元勋'],
    description:
      '湖北红安人，前清秀才参加辛亥革命，后成为武汉共产主义小组创始人、中共一大代表。长征、抗战（国民参政会）、建国后任政务院副总理、国家副主席，党内尊称「董老」。',
    assessment:
      '董必武是从前清秀才到共和国副主席的完整跨越者：一大代表中与毛泽东同见于开国大典的仅此二人；其一生横跨旧学与新政，被视为党内学问与人品俱佳的长者典范。'
  },
  {
    id: 'f-helong',
    name: '贺龙',
    aliases: { chuoHao: '两把菜刀闹革命' },
    birthYear: 1896,
    deathYear: 1969,
    dynastyIds: ['d-guofu', 'd-kangzhan', 'd-jiefang'],
    roles: ['元帅', '南昌起义总指挥'],
    description:
      '湘西哥老会龙头，以两把菜刀起家拉起队伍；北伐中战功赫赫，1927 年任南昌起义总指挥（起义途中入党）；抗战任 120 师师长，解放战争率部解放西南，1955 年授元帅衔。',
    assessment:
      '贺龙是传奇色彩最浓的元帅：两把菜刀起家的叙事与爽直豪侠的性格浑然一体；南昌起义总指挥的身份使其军史地位尊崇，晚年（1969）含冤去世的结局令人扼腕（1974 年平反）。'
  },
  {
    id: 'f-tonglinge',
    name: '佟麟阁',
    birthYear: 1892,
    deathYear: 1937,
    dynastyIds: ['d-kangzhan'],
    roles: ['二十九军副军长'],
    description:
      '七七事变时驻守南苑，与赵登禹誓死抵抗，身负重伤仍指挥作战，壮烈殉国——全面抗战爆发后牺牲的第一位高级将领。北京佟麟阁路、赵登禹路以两位烈士之名命名至今。',
    assessment:
      '佟麟阁是七七殉国的首位高级将领：将军血洒南苑与赵登禹同日殉国，1937 年即以生命为全民族抗战代言；北京的两条街道使后人日日铭记。'
  },
  {
    id: 'f-zhaodengyu',
    name: '赵登禹',
    birthYear: 1898,
    deathYear: 1937,
    dynastyIds: ['d-kangzhan'],
    roles: ['二十九军 132 师师长'],
    description:
      '喜峰口大刀队名将（长城抗战中率大刀队夜袭砍杀日军成名），七七事变中守南苑血战殉国，与佟麟阁同日阵亡，年仅三十九。《大刀进行曲》即献给二十九军。',
    assessment:
      '赵登禹与佟麟阁同日殉国成为七七事变的烈士双璧；大刀队的威名使其成为抗战初期最响亮的名字之一，牺牲时家中犹有老母幼子，闻者无不动容。'
  }
])

// ---------- 影视 ----------
add('media.json', [
  {
    id: 'm-taiping-tianguo',
    title: '太平天国',
    year: 2000,
    type: '电视剧',
    dynastyIds: ['d-wanqing'],
    rating: 7.9,
    description:
      '陈家林执导的太平天国全景正剧：金田起义到天京陷落，洪秀全杨秀清石达开李秀成的兴衰群像，天京事变的内讧刻画尤为深刻。',
    characterMappings: [
      { mediaCharacter: '洪秀全', figureId: 'f-hongxiuquan', matchType: '真实人物' },
      { mediaCharacter: '曾国藩', figureId: 'f-zengguofan', matchType: '真实人物' },
      { mediaCharacter: '左宗棠', figureId: 'f-zuozongtang', matchType: '真实人物' },
      { mediaCharacter: '杨秀清、石达开、李秀成', figureId: null, matchType: '真实人物', note: '太平军核心将领（本库暂未收录）' }
    ]
  },
  {
    id: 'm-bjian-daye',
    title: '建军大业',
    year: 2017,
    type: '电影',
    dynastyIds: ['d-guofu'],
    rating: 6.0,
    description:
      '献礼建军九十周年：四一二清党后，南昌起义、秋收起义、井冈山会师的全过程。刘烨（毛泽东）、朱亚文（周恩来）、欧豪（叶挺）群星阵容。',
    characterMappings: [
      { mediaCharacter: '周恩来', figureId: 'f-zhouenlai', matchType: '真实人物' },
      { mediaCharacter: '贺龙', figureId: 'f-helong', matchType: '真实人物' },
      { mediaCharacter: '朱德', figureId: 'f-zhude', matchType: '真实人物' },
      { mediaCharacter: '毛泽东', figureId: 'f-maozedong', matchType: '真实人物' },
      { mediaCharacter: '蒋介石', figureId: 'f-jiangjieshi', matchType: '真实人物' }
    ]
  },
  {
    id: 'm-jinggangshan',
    title: '井冈山',
    year: 2008,
    type: '电视剧',
    dynastyIds: ['d-guofu'],
    rating: 7.2,
    description:
      '从秋收起义失利到井冈山根据地建立的电视剧：三湾改编、朱毛会师、黄洋界保卫战，展现「农村包围城市」道路的起点。',
    characterMappings: [
      { mediaCharacter: '毛泽东', figureId: 'f-maozedong', matchType: '真实人物' },
      { mediaCharacter: '朱德', figureId: 'f-zhude', matchType: '真实人物', note: '朱毛会师的另一半' }
    ]
  },
  {
    id: 'm-changzheng-1996',
    title: '长征（1996 电视剧）',
    year: 1996,
    type: '电视剧',
    dynastyIds: ['d-guofu'],
    rating: 8.0,
    description:
      '早期经典长征剧，侧重遵义会议与四渡赤水的军事细节，与 2001 版《长征》互补观看。',
    characterMappings: [
      { mediaCharacter: '毛泽东', figureId: 'f-maozedong', matchType: '真实人物' },
      { mediaCharacter: '周恩来', figureId: 'f-zhouenlai', matchType: '真实人物' },
      { mediaCharacter: '朱德', figureId: 'f-zhude', matchType: '真实人物' }
    ]
  },
  {
    id: 'm-songhuajiang-shang',
    title: '松花江上',
    year: 2007,
    type: '电视剧',
    dynastyIds: ['d-guofu'],
    rating: 6.9,
    description:
      '以东北沦陷为背景的家族剧：九一八事变、伪满洲国与东北人民的流亡抗争，主题曲《松花江上》贯穿全剧。',
    characterMappings: [
      { mediaCharacter: '张学良', figureId: 'f-zhangxueliang', matchType: '真实人物', note: '不抵抗决策的当事者' },
      { mediaCharacter: '蒋介石', figureId: 'f-jiangjieshi', matchType: '真实人物' },
      { mediaCharacter: '李家兄妹等家族线', figureId: null, matchType: '虚构人物', note: '虚构的东北家族角色' }
    ]
  }
])

console.log('完成')
