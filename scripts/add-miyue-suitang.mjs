/** 补：芈月（宣太后）+ 秦琼/程咬金人物、宣太后主政事件、《芈月传》《隋唐英雄传》影视 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const P = path.join(__dirname, '..', 'resources', 'data', 'china') + path.sep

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
add('figures-xianqin.json', [
  {
    id: 'f-miyue',
    name: '芈八子',
    aliases: { chuoHao: '宣太后、芈月（影视名）', other: ['芈氏'] },
    dynastyIds: ['d-zhanguo'],
    roles: ['秦国太后', '中国第一位临朝执政的太后'],
    description:
      '楚国宗女，秦惠文王之妾，位号「八子」。秦武王举鼎而死无嗣，她在异父弟魏冉支持下立亲子嬴稷（昭襄王），以太后之位临朝称制近四十年。执政期间任用白起、魏冉，伊阙、鄢郢大捷均在其主政期内；又诱杀义渠王、灭义渠国，彻底解除秦国西北边患。范雎入秦后昭襄王亲政，她失势去世，葬芷阳骊山。',
    quote: '妾事先王也，先王以其髀加妾之身，妾困不疲也（《战国策》名言，外交辞令之大胆冠绝古代）',
    assessment:
      '宣太后是中国历史上第一位真正掌权的女性：以妾室之位、借外戚之力定策立君，主政近四十年间秦国从西方强国走向「超强」——白起的崛起、义渠的湮灭都出自她的决断。她开创的太后临朝模式为此后两千年的女主政治（吕后、武则天、慈禧皆可视为其精神后裔）提供了第一个范本；其言行之泼辣坦荡（《战国策》所载言辞）也刷新了后人对战国女性的想象。「芈月」之名虽出自影视，宣太后的历史分量绰绰有余。'
  }
])

add('figures-suitang.json', [
  {
    id: 'f-qinqiong',
    name: '秦琼',
    aliases: { zi: '叔宝', chuoHao: '门神（与尉迟恭并列）' },
    deathYear: 638,
    dynastyIds: ['d-tang'],
    roles: ['唐初名将', '凌烟阁二十四功臣'],
    description:
      '先为隋将来护儿部将，后随张须陀、李密，终归李唐，随李世民南征北战，每战先登、勇冠三军。玄武门之变参与其中，官至左武卫大将军，列凌烟阁二十四功臣（末位）。晚年多病，自言「少长戎马，所伤二百余」。民间与尉迟恭并为门神，守护千家万户。',
    quote: '吾少长戎马，所经二百余阵，屡中重创。计吾前后出血亦数斛矣，安得不病乎？',
    assessment:
      '秦琼是「忠勇」的民间图腾：正史的先登猛将，演义里的义士楷模（秦二哥）；由人到神的跃迁——与尉迟恭成为门神——使其成为中国人日常生活中出现频率最高的历史人物之一，春节贴门神即与他有关。'
  },
  {
    id: 'f-chengyaojin',
    name: '程咬金',
    aliases: { zi: '义贞', chuoHao: '混世魔王（演义）、程知节（改名）' },
    deathYear: 685,
    dynastyIds: ['d-tang'],
    roles: ['唐初名将', '凌烟阁二十四功臣'],
    description:
      '本名程知节（咬金为俗名），济州东阿人，瓦岗军内军骠骑之一，与秦琼同归李唐。随李世民破宋金刚、窦建德、王世充，玄武门之变参与；官至左卫大将军，列凌烟阁二十四功臣。演义中「三板斧」「混世魔王」的形象家喻户晓，与正史的悍将形象相映成趣。享年七十七，是开国功臣中的长寿者。',
    quote: '三板斧——劈脑袋、鬼剔牙、掏耳朵（民间演义虚构招式）',
    assessment:
      '程咬金是历史与演义反差最大的名将之一：正史是沉稳长寿的开国元勋，演义是憨直谐趣的「福将」；「半路杀出个程咬金」「三板斧」等俗语的流行，使其成为中国文化中最具喜剧色彩的历史人物。'
  }
])

// ---------- 事件：宣太后主政·灭义渠 ----------
add('events-xianqin.json', [
  {
    id: 'e-xuantaihou-zhuyi',
    name: '宣太后临朝·诱灭义渠',
    year: -306,
    endYear: -265,
    dynastyId: 'd-zhanguo',
    importance: 2,
    description:
      '秦昭襄王年幼即位，其母宣太后（芈八子）临朝称制，重用弟弟魏冉、芈戎与白起。主政近四十年间，伊阙之战大破韩魏、鄢郢之战重创楚国；前 272 年，宣太后诱义渠王入甘泉宫杀之，发兵灭义渠国，置陇西、北地、上郡——秦国西北边患就此根除，得以专心东进。',
    location: { name: '咸阳', lng: 108.7, lat: 34.4 },
    participants: [
      { figureId: 'f-miyue', role: '临朝主政者' },
      { figureId: 'f-baiqi', role: '其主政期内崛起的名将' }
    ],
    impact:
      '宣太后开创了太后临朝称制的先例，其执政的四十年正是秦国碾压列国的关键期；灭义渠使秦获得稳固的后方与骑兵马源，为长平之战的最终胜利铺平道路。中国此后两千年的女主执政（吕后到慈禧），皆以她为第一范本。'
  }
])

// ---------- 关系 ----------
add(
  'relationships.json',
  [
    { fromFigureId: 'f-miyue', toFigureId: 'f-baiqi', type: '知遇擢拔', description: '白起从行伍到上将军的火箭晋升发生在宣太后主政期，魏冉与太后是其伯乐' },
    { fromFigureId: 'f-miyue', toFigureId: 'f-yingzheng', type: '高祖—曾孙', description: '宣太后是嬴政的高祖母（宣太后→昭襄王→孝文王→庄襄王→嬴政）：她奠定的超强秦国，四代后由曾孙完成统一' },
    { fromFigureId: 'f-qinqiong', toFigureId: 'f-chengyaojin', type: '生死之交', description: '同随隋将、同转瓦岗、同归大唐的同袍兄弟，演义中的「贾柳楼结义」为虚构' },
    { fromFigureId: 'f-lishimin', toFigureId: 'f-qinqiong', type: '君臣', description: '秦琼随李世民屡为先锋，「跃马负枪而进，必刺之万众之中」' },
    { fromFigureId: 'f-lishimin', toFigureId: 'f-chengyaojin', type: '君臣', description: '程知节玄武门之变的参与者，凌烟阁功臣' }
  ],
  (r) => 'fromFigureId'
)

// 影视：《芈月传》
add('media-xianqin-qinhan.json', [
  {
    id: 'm-miyuezhuan',
    title: '芈月传',
    year: 2015,
    type: '电视剧',
    dynastyIds: ['d-zhanguo'],
    rating: 6.8,
    description:
      '郑晓龙执导、孙俪主演的战国大剧：从楚威王的公主到秦惠文王的芈八子，再到中国第一位太后。后半程的临朝主政、义渠之谋与权力博弈有史可依；前半程的宫斗与情感线大幅虚构。看剧时记住：她与嬴政隔着四代人。',
    characterMappings: [
      { mediaCharacter: '芈月（芈八子）', figureId: 'f-miyue', matchType: '化名改编', note: '「芈月」之名出自兵马俑刻字的考古推测，史书仅称芈八子/宣太后；生平主线（惠文王之妾→昭襄王之母→临朝）为史实' },
      { mediaCharacter: '秦惠文王（嬴驷）', figureId: null, matchType: '真实人物', note: '车裂商鞅、东出函谷的君主（本库暂未收录人物条目）' },
      { mediaCharacter: '义渠君（翟骊）', figureId: null, matchType: '综合原型', note: '义渠王史有其人并被宣太后诱杀，姓名与恋情为虚构' },
      { mediaCharacter: '黄歇（春申君）', figureId: null, matchType: '化名改编', note: '春申君黄歇为战国四公子，与芈月的青梅竹马纯属虚构（两人年龄差约三十岁）' },
      { mediaCharacter: '魏琰、芈姝等后宫角色', figureId: null, matchType: '综合原型', note: '以惠文后及诸姬为原型的戏剧加工' },
      { mediaCharacter: '白起', figureId: 'f-baiqi', matchType: '真实人物', note: '剧中为芈月义弟系虚构；其受宣太后魏冉擢拔为史实' },
      { mediaCharacter: '嬴稷（秦昭襄王）', figureId: null, matchType: '真实人物', note: '在位五十六年、长平之战时的秦王（本库暂未收录）' }
    ]
  }
])

// 影视：《隋唐英雄传》
add('media-3kingdoms-suitang.json', [
  {
    id: 'm-suitang-yingxiong',
    title: '隋唐英雄传',
    year: 2003,
    type: '电视剧',
    dynastyIds: ['d-sui', 'd-tang'],
    rating: 7.5,
    description:
      '以秦琼（黄海冰饰）为主角视角的隋末唐初群像剧：从瓦岗聚义到玄武门之变，涵盖贾柳楼四十六友、扬州夺魁、洛阳大战等演义经典段落。虽以《说唐》故事为底本（大量虚构），但隋亡唐兴的历史主线完整清晰，是入门隋唐的通俗好剧。',
    characterMappings: [
      { mediaCharacter: '秦琼（秦叔宝）', figureId: 'f-qinqiong', matchType: '化名改编', note: '正史为勇冠三军的先登猛将；卖马、当锏等落魄桥段为演义虚构' },
      { mediaCharacter: '程咬金', figureId: 'f-chengyaojin', matchType: '化名改编', note: '正史名程知节，悍将；「三板斧」「混世魔王」为演义虚构' },
      { mediaCharacter: '李世民', figureId: 'f-lishimin', matchType: '真实人物', note: '剧中仁厚化处理，真实的秦王更加果决酷烈' },
      { mediaCharacter: '李渊', figureId: 'f-liyuan', matchType: '真实人物' },
      { mediaCharacter: '杨广（隋炀帝）', figureId: 'f-yangguang', matchType: '真实人物', note: '弑父夺位为存疑传说；开运河、征高丽的功过剧中均有呈现' },
      { mediaCharacter: '尉迟恭、单雄信、罗成', figureId: null, matchType: '真实人物/虚构混合', note: '尉迟恭、单雄信史有其人（本库暂未收录）；罗成则为演义虚构（原型罗士信）' },
      { mediaCharacter: '李蓉蓉、哥舒云等女主线', figureId: null, matchType: '虚构人物', note: '戏剧虚构角色' }
    ]
  }
])

console.log('完成')
