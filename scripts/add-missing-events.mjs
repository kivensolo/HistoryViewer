/** 补充遗漏的 13 个重要事件（一次性，幂等） */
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

// ---- 隋唐 ----
add('events-suitang.json', [
  {
    id: 'e-tang-tongyi',
    name: '唐朝统一战争',
    year: 618,
    endYear: 624,
    dynastyId: 'd-tang',
    importance: 3,
    description:
      '唐朝建立后，李世民、李靖等率军逐一平定薛举、刘武周、王世充、窦建德、刘黑闼、辅公祏等割据势力，六年间重新统一全国。虎牢关之战一战擒两王（王世充、窦建德），是统一战争的决定性一役。',
    location: { name: '虎牢关（荥阳）', lng: 113.4, lat: 34.8 },
    participants: [
      { figureId: 'f-lishimin', role: '主帅' },
      { figureId: 'f-liyuan', role: '开国皇帝' }
    ],
    impact:
      '唐朝的统一为贞观之治奠定了疆域与政治基础；李世民的军功也直接埋下了玄武门之变的伏笔——统一战争塑造的军事集团成为唐初权力结构的关键变量。'
  },
  {
    id: 'e-tang-mie-dongtujue',
    name: '唐朝平定东突厥',
    year: 630,
    dynastyId: 'd-tang',
    importance: 2,
    description:
      '李靖率三千骑夜袭阴山，大破东突厥，俘颉利可汗，东突厥灭亡。太宗被西北诸族尊为「天可汗」，唐朝由此确立东亚霸主地位。',
    location: { name: '阴山', lng: 110.0, lat: 41.5 },
    participants: [{ figureId: 'f-lishimin', role: '决策者' }],
    impact:
      '平东突厥是唐初民族政策「天可汗」体系的军事基础，从此唐朝以「天下共主」的身份经营草原与西域，开启了华夷一家的盛唐格局。'
  },
  {
    id: 'e-anxi-duhufu',
    name: '唐朝设安西都护府',
    year: 640,
    dynastyId: 'd-tang',
    importance: 2,
    description:
      '侯君集率军灭高昌国，唐朝于西州设安西都护府，统辖西域。此后安西四镇（龟兹、疏勒、于阗、焉耆）屹立一百五十余年，是唐朝经营西域的核心枢纽。',
    location: { name: '高昌（吐鲁番）', lng: 89.5, lat: 42.9 },
    impact:
      '安西都护府的设立使唐朝疆域直抵中亚，丝绸之路的繁荣与东西方文明交流达到高峰；它也是今天中国西北疆域格局的重要历史源头。'
  },
  {
    id: 'e-keju-wanshan',
    name: '唐朝科举制完善',
    year: 630,
    dynastyId: 'd-tang',
    importance: 2,
    description:
      '唐太宗扩大科举取士规模，设国子监六学，进士科成为士人入仕正途。「天下英雄入吾彀中矣」的慨叹道出科举对人才的吸纳能力；武则天时又开殿试、武举。',
    location: { name: '长安', lng: 108.9, lat: 34.3 },
    impact:
      '科举制打破了门阀对官场的垄断，「朝为田舍郎，暮登天子堂」的社会流动重塑了中国社会结构；这一制度延续一千三百年，成为东亚文明圈普遍效仿的选官制度。'
  }
])

// ---- 宋 ----
add('events-songyuan.json', [
  {
    id: 'e-song-tongyi',
    name: '北宋统一战争',
    year: 963,
    endYear: 979,
    dynastyId: 'd-northern-song',
    importance: 3,
    description:
      '宋太祖制定「先南后北」战略，先后灭荆南、后蜀、南汉、南唐等割据政权；太宗继位后灭北汉，结束五代十国七十余年的分裂。',
    location: { name: '开封', lng: 114.3, lat: 34.8 },
    participants: [{ figureId: 'f-zhaokuangyin', role: '开国皇帝' }],
    impact:
      '宋朝的重新统一为经济文化的空前繁荣提供了和平环境；「先南后北」战略虽功成，却因燕云十六州未能收复，使宋朝从一建立就处于北方军事劣势。'
  },
  {
    id: 'e-qingli-heyi',
    name: '宋夏庆历和议',
    year: 1044,
    dynastyId: 'd-northern-song',
    importance: 1,
    description:
      '西夏与宋交战屡胜，宋军三川口、好水川、定川寨三战皆败。宋廷以「岁赐」银五万两、绢十三万匹换取西夏称臣，史称「庆历和议」，宋夏之间由此维持了较长期的和平。',
    location: { name: '兴庆府（银川）', lng: 106.2, lat: 38.5 },
    impact:
      '庆历和议是北宋以经济手段换取和平的又一实例，与澶渊之盟共同构成宋代「重币轻战」的外交模式；它也加速了西北马匹贸易与民族交融。'
  }
])

// ---- 金 ----
add('events-songyuan.json', [
  {
    id: 'e-jin-mie-liao',
    name: '金灭辽',
    year: 1125,
    dynastyId: 'd-jin-jurchen',
    importance: 2,
    description:
      '完颜阿骨打建立金朝后，以摧枯拉朽之势攻灭辽朝，俘辽天祚帝。金朝的崛起彻底改变了东亚政治格局，辽朝残余势力西迁建立西辽。',
    location: { name: '应州（山西应县）', lng: 113.2, lat: 39.6 },
    impact:
      '金灭辽后随即南下攻宋，直接导致靖康之变与北宋灭亡；女真族的崛起也开创了北方民族入主中原的新范式。'
  },
  {
    id: 'e-jin-qian-dou',
    name: '金朝迁都燕京',
    year: 1153,
    dynastyId: 'd-jin-jurchen',
    importance: 1,
    description:
      '海陵王完颜亮迁都燕京（今北京），改称中都。这是北京第一次成为北方大一统王朝或大区域政权的首都，奠定了此后八百年的都城地位。',
    location: { name: '中都（北京）', lng: 116.4, lat: 39.9 },
    impact:
      '金中都的营建是北京作为全国性政治中心的开端，其城址与规划为元大都、明清北京所继承。'
  },
  {
    id: 'e-dading-zhizhi',
    name: '金世宗大定之治',
    year: 1161,
    endYear: 1189,
    dynastyId: 'd-jin-jurchen',
    importance: 1,
    description:
      '金世宗完颜雍在位期间，整顿吏治、轻徭薄赋、与南宋议和，史称「大定之治」，被后世誉为「小尧舜」。',
    location: { name: '中都（北京）', lng: 116.4, lat: 39.9 },
    impact:
      '大定之治是金朝的全盛时期，也是女真族汉化最深入的阶段；其治世经验成为元好问等士人反思政权兴衰的样本。'
  }
])

// ---- 明 ----
add('events-mingqing.json', [
  {
    id: 'e-ming-tongyi',
    name: '明朝统一战争',
    year: 1368,
    endYear: 1387,
    dynastyId: 'd-ming',
    importance: 2,
    description:
      '朱元璋称帝后，命徐达、常遇春北伐攻占大都，随后用近二十年时间平定山西、陕西、四川、云南等地并平定辽东，完成全国统一。',
    location: { name: '应天（南京）', lng: 118.8, lat: 32.0 },
    participants: [{ figureId: 'f-zhuyuanzhang', role: '开国皇帝' }],
    impact:
      '明朝的统一结束了元末群雄割据的局面，为「洪武之治」的休养生息与永乐盛世的展开创造了条件；云南的重归中央管辖尤其具有深远意义。'
  },
  {
    id: 'e-hongwu-zhizhi',
    name: '洪武之治',
    year: 1368,
    endYear: 1398,
    dynastyId: 'd-ming',
    importance: 2,
    description:
      '朱元璋在位三十一年，轻徭薄赋、丈量土地、兴修水利、严惩贪腐、移民屯田，社会经济从元末战乱中迅速恢复，人口与垦田大幅增长。',
    location: { name: '应天（南京）', lng: 118.8, lat: 32.0 },
    participants: [{ figureId: 'f-zhuyuanzhang', role: '治世之君' }],
    impact:
      '洪武之治是明朝国力恢复的基础，其重农政策与严酷吏治塑造了明代政治的基本面貌；但过度集权（废丞相）与特务政治也为明代留下隐患。'
  }
])

console.log('完成')
