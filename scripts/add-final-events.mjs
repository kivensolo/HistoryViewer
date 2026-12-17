/** 最终补漏：4-5 个重要事件 + 左宗棠人物（一次性，幂等） */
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

// ---- 西汉：昭君出塞（人物已有） ----
add('events-qinhan.json', [
  {
    id: 'e-zhaojun-chusai',
    name: '昭君出塞',
    year: -33,
    dynastyId: 'd-western-han',
    importance: 2,
    description:
      '竟宁元年，匈奴呼韩邪单于第三次入朝请求和亲，宫女王嫱（昭君）自请远嫁。汉元帝以昭君赐单于，号「宁胡阏氏」。此后汉匈之间数十年无战事，边境安宁。',
    location: { name: '长安→漠北', lng: 108.9, lat: 34.3 },
    participants: [{ figureId: 'f-wangzhaojun', role: '和亲主角' }],
    impact:
      '昭君出塞换来了汉匈半世纪的和平，是和亲政策最成功的范例；「落雁」之貌与家国担当使其成为和平使者的最美符号，历代诗词咏叹不绝（杜甫「一去紫台连朔漠」），其形象远超和亲政治本身。'
  }
])

// ---- 五代：石敬瑭割让燕云十六州 ----
add('events-songyuan.json', [
  {
    id: 'e-yanyun-ge-rang',
    name: '石敬瑭割让燕云十六州',
    year: 938,
    dynastyId: 'd-five-dynasties',
    importance: 3,
    description:
      '后唐河东节度使石敬瑭为求契丹助其夺位，认辽太宗为父、自称「儿皇帝」，并将燕云十六州（今北京、天津及河北、山西北部）割让契丹。中原政权自此失去长城防线，门户洞开四百年。',
    location: { name: '太原→幽州', lng: 112.5, lat: 37.9 },
    impact:
      '燕云十六州的丧失使中原失去抵御骑兵的天险，直接造成北宋一百六十七年的军事被动（无险可守、岁币求和），直至明太祖北伐方才收回——一次割让，改写四个世纪的南北格局，「儿皇帝」也成为千古骂名。'
  }
])

// ---- 元：西藏纳入版图 ----
add('events-songyuan.json', [
  {
    id: 'e-xuanzheng-yuan',
    name: '元朝设宣政院·西藏纳入版图',
    year: 1264,
    dynastyId: 'd-yuan',
    importance: 3,
    description:
      '忽必烈设总制院（后改名宣政院），以帝师八思巴领院事，统辖全国佛教事务与吐蕃（西藏）地区军政。中央政府自此在西藏清查户口、设置驿站、驻扎军队、征收赋税，行使完整主权。',
    location: { name: '大都→萨斯迦（西藏）', lng: 88.5, lat: 29.1 },
    impact:
      '这是西藏正式纳入中国版图的历史起点：宣政院的设立标志着中央政权对西藏的行政管辖从制度上确立，此后明清（乌斯藏都司、驻藏大臣、金瓶掣签）一脉相承，奠定了今天中国西南边疆的法理基础。'
  }
])

// ---- 清：左宗棠收复新疆（同时补人物） ----
add('figures-mingqing.json', [
  {
    id: 'f-zuozongtang',
    name: '左宗棠',
    aliases: { chuoHao: '左骡子、湘上农人', other: ['季高（字）'] },
    birthYear: 1812,
    deathYear: 1885,
    dynastyIds: ['d-qing'],
    roles: ['陕甘总督', '钦差大臣', '洋务派代表'],
    description:
      '湖南湘阴人，举人出身，大器晚成。太平天国时期入湖南巡抚幕府崭露头角，后与曾国藩共创湘军系；创办福州船政局、兰州制造局，为洋务运动骨干。1875 年力主「塞防」驳斥李鸿章「海防」弃疆之议，以钦差大臣身份抬棺西征，1876-1878 年收复新疆全境，1880 年屯兵哈密以武力为后盾支持曾纪泽收回伊犁。晚年督办福建军务，病逝于抗法前线。',
    quote: '身无半亩，心忧天下；读破万卷，神交古人',
    assessment:
      '左宗棠是晚清最后的硬骨头：抬棺出征收复约占国土六分之一的新疆，是其不可磨灭的历史功绩——梁启超评其为「五百年以来的第一伟人」虽有夸张，但「绝口不言和议事，千秋独有左文襄」的自白确实当之无愧。他创办的船政与纺织实业也是洋务运动的重要遗产。'
  }
])

add('events-mingqing.json', [
  {
    id: 'e-zuozongtang-xinjiang',
    name: '左宗棠收复新疆',
    year: 1876,
    endYear: 1878,
    dynastyId: 'd-qing',
    importance: 3,
    description:
      '阿古柏入侵新疆并建立政权、沙俄乘机强占伊犁的危局下，左宗棠驳斥「弃新疆、重海防」之议，力主塞防。1875 年以钦差大臣督办新疆军务，「缓进急战、先北后南」，1876 年收复乌鲁木齐，1877 年连克达坂、吐鲁番，阿古柏死，1878 年收复除伊犁外新疆全境；其后以六十余岁高龄「抬棺西征」屯兵哈密，为曾纪泽改约收回伊犁提供军事后盾。',
    location: { name: '乌鲁木齐', lng: 87.6, lat: 43.8 },
    participants: [{ figureId: 'f-zuozongtang', role: '钦差大臣、统帅' }],
    impact:
      '收复新疆是晚清对外战争中唯一的大规模领土收复，保住了约占国土六分之一的疆域，1884 年新疆建省，其治理架构沿用至今；「抬棺出征」的意志力与「先北后南」的战略成为经典范本。此役与曾纪泽虎口夺食收回伊犁，是近代中国外交与军事罕见的双重胜利。'
  }
])

console.log('完成')
