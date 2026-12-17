/** 补充文化与科技类遗漏事件（一次性，幂等） */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const P = path.join(__dirname, '..', 'resources', 'data', 'china') + path.sep

function add(file, items) {
  const p = P + file
  const arr = JSON.parse(fs.readFileSync(p, 'utf-8'))
  const have = new Set(arr.map((x) => x.id))
  let n = 0
  for (const it of items) {
    if (!have.has(it.id)) {
      arr.push(it)
      n++
    }
  }
  fs.writeFileSync(p, JSON.stringify(arr, null, 2))
  console.log(`${file}: +${n}`)
}

add('events-xianqin.json', [
  {
    id: 'e-shijing-bian',
    name: '《诗经》编定',
    year: -600,
    dynastyId: 'd-chunqiu',
    importance: 2,
    description:
      '《诗经》收录西周至春秋的诗歌三百零五篇，分风、雅、颂三部分。相传由孔子删定。它既是文学总集，也是研究先秦社会生活的百科全书。',
    location: { name: '曲阜', lng: 116.9, lat: 35.6 },
    participants: [{ figureId: 'f-kongzi', role: '整理者（传）' }],
    impact:
      '《诗经》是中国现实主义文学的源头，「诗言志」的传统与赋比兴的艺术手法影响了此后两千余年的中国诗歌；汉代列为五经，成为科举与教育的核心文本。'
  }
])

add('events-qinhan.json', [
  {
    id: 'e-shiji',
    name: '司马迁著《史记》',
    year: -104,
    endYear: -91,
    dynastyId: 'd-western-han',
    importance: 3,
    description:
      '太史令司马迁继承父志，以「究天人之际，通古今之变，成一家之言」为宗旨，历十四年完成《史记》一百三十篇、五十二万六千余字，上起黄帝下迄汉武帝，是中国第一部纪传体通史。',
    location: { name: '长安', lng: 108.9, lat: 34.3 },
    participants: [{ figureId: 'f-simaqian', role: '作者' }],
    impact:
      '《史记》开创的纪传体成为此后两千年正史的体例范本；鲁迅誉为「史家之绝唱，无韵之离骚」，其史学与文学的双重成就至今难以企及。'
  },
  {
    id: 'e-shuowen',
    name: '许慎著《说文解字》',
    year: 100,
    dynastyId: 'd-eastern-han',
    importance: 2,
    description:
      '许慎以三十余年之功著成《说文解字》，收录九千三百五十三字，首创部首编排法（五百四十部），以六书理论系统解析字形、字义与字音，是中国第一部字典。',
    location: { name: '洛阳', lng: 112.5, lat: 34.6 },
    impact:
      '《说文解字》奠定了汉字学（文字学）的基础，其部首体系与六书理论成为此后一千九百年的文字学标准；至今仍是解读甲骨文、金文的必备工具书。'
  }
])

add('events-3kingdoms.json', [
  {
    id: 'e-jianan-wenxue',
    name: '建安文学兴起',
    year: 196,
    endYear: 220,
    dynastyId: 'd-wei',
    importance: 1,
    description:
      '以三曹（曹操、曹丕、曹植）与建安七子（孔融、陈琳、王粲、徐干、阮瑀、应玚、刘桢）为代表的文人集团，在邺下结社唱和，形成「慷慨以任气，磊落以使才」的建安风骨，开创了中国文学自觉的时代。',
    location: { name: '邺城（临漳）', lng: 114.6, lat: 36.3 },
    participants: [
      { figureId: 'f-caocao', role: '领袖' },
      { figureId: 'f-caopi', role: '领袖' },
      { figureId: 'f-caozhi', role: '代表作家' }
    ],
    impact:
      '建安文学是文人五言诗的成熟期，也是中国文学从「诗言志」的政治附庸走向个体抒情自觉的转折点；其风骨为后世文人反复追慕，成为中国古代文学的审美标杆。'
  }
])

add('events-suitang.json', [
  {
    id: 'e-tang-shi',
    name: '唐诗繁荣',
    year: 618,
    endYear: 907,
    dynastyId: 'd-tang',
    importance: 3,
    description:
      '唐诗是中国古典诗歌的黄金时代，《全唐诗》收录诗人两千二百余家、诗作四万八千九百余首。初唐四杰、盛唐李杜、中唐元白韩柳、晚唐小李杜，各领风骚，流派纷呈，体制大备。',
    location: { name: '长安', lng: 108.9, lat: 34.3 },
    participants: [
      { figureId: 'f-libai', role: '代表诗人（诗仙）' },
      { figureId: 'f-dufu', role: '代表诗人（诗圣）' },
      { figureId: 'f-baijuyi', role: '代表诗人（新乐府）' },
      { figureId: 'f-wangwei', role: '代表诗人（山水）' }
    ],
    impact:
      '唐诗是中国诗歌不可逾越的巅峰，其格律、意象与精神深刻塑造了此后千年的中国文学与东亚汉诗圈；李白、杜甫更成为世界文学史上最具影响力的诗人之一。'
  },
  {
    id: 'e-tang-chanzong',
    name: '禅宗兴盛',
    year: 700,
    endYear: 900,
    dynastyId: 'd-tang',
    importance: 2,
    description:
      '禅宗在唐代一花开五叶，慧能南宗顿悟法门成为主流，形成临济、沩仰、曹洞、云门、法眼五家。禅宗以「不立文字、直指人心」的独特方式完成了佛教的中国化。',
    location: { name: '韶州（韶关）', lng: 113.6, lat: 24.8 },
    impact:
      '禅宗是佛教中国化的最高成果，它深刻影响了中国的哲学、文学（王维、苏轼的禅意诗）、艺术（禅画、茶道）与日本的武士道、茶道、庭园；「明心见性」的智慧至今仍是东亚精神生活的重要资源。'
  }
])

add('events-songyuan.json', [
  {
    id: 'e-chengzhu-lixue',
    name: '程朱理学形成',
    year: 1100,
    endYear: 1200,
    dynastyId: 'd-southern-song',
    importance: 3,
    description:
      '北宋程颢、程颐兄弟开创理学，南宋朱熹集其大成，编定《四书章句集注》，以「理」为宇宙本原，提出「存天理、灭人欲」「格物致知」的修养论。理学由此成为此后七百年的官方哲学。',
    location: { name: '建阳（考亭）', lng: 118.1, lat: 27.3 },
    impact:
      '程朱理学在元明清成为科举考试的标准答案，塑造了中国人的伦理观念与社会秩序；其「存天理、灭人欲」的禁欲倾向也引发了后世（如王阳明、戴震）的深刻反思与批判。'
  },
  {
    id: 'e-song-cai',
    name: '宋代五大名窑',
    year: 960,
    endYear: 1279,
    dynastyId: 'd-northern-song',
    importance: 2,
    description:
      '宋代制瓷工艺达到顶峰，汝、官、哥、钧、定五大名窑各擅胜场：汝窑天青、官窑开片、哥窑金丝铁线、钧窑窑变、定窑白瓷刻花，代表了中国陶瓷美学的最高境界。',
    location: { name: '开封', lng: 114.3, lat: 34.8 },
    impact:
      '宋瓷以极简、含蓄、内敛的东方美学征服世界，其「雨过天青」的釉色与自然天成的开片成为后世制瓷的终极追求；南宋以降，瓷器更成为中国最重要的外销商品与文化使者。'
  }
])

add('events-mingqing.json', [
  {
    id: 'e-hongloumeng',
    name: '《红楼梦》成书',
    year: 1740,
    endYear: 1791,
    dynastyId: 'd-qing',
    importance: 3,
    description:
      '曹雪芹「披阅十载，增删五次」，以贾、史、王、薛四大家族的兴衰为背景，以宝黛爱情悲剧为主线，写成《红楼梦》前八十回；程伟元、高鹗后补足一百二十回。小说以细腻笔触刻画数百人物，被誉为中国古典小说的巅峰。',
    location: { name: '北京（江宁织造府）', lng: 116.4, lat: 39.9 },
    impact:
      '《红楼梦》是中国文学史上最伟大的小说，它既是对封建末世的全景式批判，也是中华文化的集大成者；「红学」成为显学，其影响力远超文学，深入哲学、心理学、美学与民俗学诸领域。'
  },
  {
    id: 'e-siku-quanshu',
    name: '编纂《四库全书》',
    year: 1772,
    endYear: 1792,
    dynastyId: 'd-qing',
    importance: 2,
    description:
      '乾隆帝下诏编纂《四库全书》，由纪昀总纂，历时二十年，收录图书三千四百六十余种、七万九千余卷、约八亿字，是中国古代最大规模的丛书。同时大量「违碍」书籍被禁毁。',
    location: { name: '北京', lng: 116.4, lat: 39.9 },
    impact:
      '《四库全书》既是对中国典籍的空前整理与保存，也是一次大规模文化审查与文字狱的顶点——「寓禁于征」的手段使大量珍贵文献永绝于世，成为文化史上的双刃剑。'
  }
])

console.log('完成')
