/** 影视馆补漏：9 部作品 + 三国演义补挂蜀/吴（一次性，幂等） */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const P = path.join(__dirname, '..', 'resources', 'data', 'china') + path.sep

const works = [
  {
    id: 'm-fengshen',
    title: '封神第一部：朝歌风云',
    year: 2023,
    type: '电影',
    dynastyIds: ['d-shang'],
    rating: 7.8,
    description:
      '乌尔善执导的神话史诗，改编自《封神演义》。以商末纣王暴政与西周崛起为主线，费翔饰演的殷寿、李雪健饰演的姬昌广受好评。注意：封神故事是明人小说对商周的想象，与史实差距极大，当神话看、不当历史看。',
    characterMappings: [
      { mediaCharacter: '殷寿（纣王/帝辛）', figureId: 'f-shangzhouwang', matchType: '化名改编', note: '原型即商纣王帝辛，影片强化其枭雄人格' },
      { mediaCharacter: '姬昌（西伯侯）', figureId: 'f-jiichang', matchType: '真实人物', note: '周文王，被囚羑里、演周易的事迹为史实' },
      { mediaCharacter: '姬发', figureId: 'f-jiifa', matchType: '真实人物', note: '即周武王，伐纣建周' },
      { mediaCharacter: '姜子牙（姜尚）', figureId: 'f-jiangziya', matchType: '真实人物', note: '历史上的太公望；封神榜、打神鞭为小说虚构' },
      { mediaCharacter: '苏妲己', figureId: null, matchType: '综合原型', note: '史有其人（有苏氏之女）但「狐妖祸国」纯属后世小说建构' },
      { mediaCharacter: '申公豹', figureId: null, matchType: '虚构人物', note: '小说虚构的反派道士' },
      { mediaCharacter: '哪吒、杨戬（杨戬殷郊雷震子等）', figureId: null, matchType: '虚构人物', note: '神话人物，非商周真实人物' },
      { mediaCharacter: '比干', figureId: 'f-bigan', matchType: '真实人物', note: '被剖心史有明载（影片改为自剖献心）' }
    ]
  },
  {
    id: 'm-dongzhou-zhanguo',
    title: '东周列国·战国篇',
    year: 1999,
    type: '电视剧',
    dynastyIds: ['d-zhanguo'],
    rating: 8.9,
    description:
      '《东周列国》系列第二部，从三家分晋讲到秦始皇统一，涵盖商鞅变法、孙庞斗智、合纵连横、长平之战、荆轲刺秦等战国大事。台词古雅、群像扎实，历史正剧的标杆。',
    characterMappings: [
      { mediaCharacter: '商鞅', figureId: 'f-shangyang', matchType: '真实人物' },
      { mediaCharacter: '秦孝公（嬴渠梁）', figureId: 'f-qinxiaogong', matchType: '真实人物' },
      { mediaCharacter: '屈原', figureId: 'f-quyuan', matchType: '真实人物' },
      { mediaCharacter: '白起', figureId: 'f-baiqi', matchType: '真实人物' },
      { mediaCharacter: '廉颇', figureId: 'f-lianpo', matchType: '真实人物' },
      { mediaCharacter: '蔺相如', figureId: 'f-linxiangru', matchType: '真实人物' },
      { mediaCharacter: '荆轲', figureId: 'f-jingke', matchType: '真实人物' },
      { mediaCharacter: '苏秦、张仪', figureId: null, matchType: '真实人物', note: '纵横家双璧，本库暂未收录其人物条目' },
      { mediaCharacter: '孙膑、庞涓', figureId: null, matchType: '真实人物', note: '孙庞斗智为战国名局，本库暂未收录' }
    ]
  },
  {
    id: 'm-chibi',
    title: '赤壁（上/下）',
    year: 2008,
    type: '电影',
    dynastyIds: ['d-shu', 'd-wu', 'd-eastern-han'],
    rating: 7.8,
    description:
      '吴宇森执导的三国史诗大片，聚焦赤壁之战全过程：诸葛亮出使东吴、孙刘结盟、火烧连营。梁朝伟（周瑜）、金城武（诸葛亮）的阵容与东方水战的视觉奇观使其成为华语战争片标杆。',
    characterMappings: [
      { mediaCharacter: '曹操', figureId: 'f-caocao', matchType: '真实人物' },
      { mediaCharacter: '周瑜', figureId: 'f-zhouyu', matchType: '真实人物', note: '影片还原了史实中气量恢弘的儒将形象（比演义公正）' },
      { mediaCharacter: '诸葛亮', figureId: 'f-zhugeliang', matchType: '真实人物', note: '「略懂」的幽默化改编；借东风等情节为演义传统' },
      { mediaCharacter: '刘备', figureId: 'f-liubei', matchType: '真实人物' },
      { mediaCharacter: '孙权', figureId: 'f-sunquan', matchType: '真实人物' },
      { mediaCharacter: '赵云', figureId: 'f-zhaoyun', matchType: '真实人物' },
      { mediaCharacter: '小乔', figureId: null, matchType: '综合原型', note: '史有其人但戏份（茶艺退敌）纯属虚构' },
      { mediaCharacter: '孙尚香', figureId: null, matchType: '综合原型', note: '史书仅载孙权妹嫁刘备，女扮男装刺探军情为虚构' }
    ]
  },
  {
    id: 'm-yanyuntai',
    title: '燕云台',
    year: 2020,
    type: '电视剧',
    dynastyIds: ['d-liao'],
    rating: 5.2,
    description:
      '以辽国萧太后（萧燕燕）的一生为主线，讲述她与韩德让的爱情及临朝摄政、推动辽汉融合、澶渊之盟的功业。评分不高，但作为罕见的以辽为主视角的电视剧，可用于了解契丹历史。',
    characterMappings: [
      { mediaCharacter: '萧燕燕（萧绰）', figureId: 'f-xiaochuo', matchType: '真实人物', note: '即承天太后萧绰，澶渊之盟的实际决策者' },
      { mediaCharacter: '韩德让', figureId: null, matchType: '真实人物', note: '汉臣出身、官至摄政王，与太后的情缘传闻载于宋人笔记（本库暂未收录）' },
      { mediaCharacter: '耶律贤（辽景宗）', figureId: null, matchType: '真实人物', note: '萧绰之夫，体弱多病故政事多委于后（本库暂未收录）' },
      { mediaCharacter: '胡辇、乌骨里', figureId: null, matchType: '综合原型', note: '萧氏姐妹，事迹多为艺术加工' }
    ]
  },
  {
    id: 'm-baoqingtian',
    title: '包青天（1993版）',
    year: 1993,
    type: '电视剧',
    dynastyIds: ['d-northern-song'],
    rating: 8.7,
    description:
      '金超群、何家劲主演的经典单元剧，以开封府尹包拯断案为主线，「铡美案」「狸猫换太子」等单元家喻户晓。虽是戏说，但塑造了华人世界最深入人心的清官形象。',
    characterMappings: [
      { mediaCharacter: '包拯', figureId: 'f-baozheng', matchType: '化名改编', note: '历史上确为开封府尹、以刚直著称；日断阳夜断阴为神话' },
      { mediaCharacter: '宋仁宗（赵祯）', figureId: 'f-zhaozhen', matchType: '真实人物', note: '「狸猫换太子」的出身传说是后世演义' },
      { mediaCharacter: '展昭', figureId: null, matchType: '虚构人物', note: '「御猫」为《三侠五义》虚构' },
      { mediaCharacter: '公孙策', figureId: null, matchType: '虚构人物', note: '虚构的幕僚师爷' },
      { mediaCharacter: '陈世美、秦香莲', figureId: null, matchType: '虚构人物', note: '铡美案为民间故事，无史实对应' }
    ]
  },
  {
    id: 'm-zhenghexiaxiyang',
    title: '郑和下西洋',
    year: 2009,
    type: '电视剧',
    dynastyIds: ['d-ming'],
    rating: 8.0,
    description:
      '以郑和七下西洋为主线，从靖难之役讲到永乐盛世的航海伟业。剧作着力呈现宝船队的规模、下西洋的动因与海权思想，是了解这段历史的入门剧。',
    characterMappings: [
      { mediaCharacter: '郑和（马和）', figureId: 'f-zhenghe', matchType: '真实人物', note: '靖难旧侍、七下西洋的正使' },
      { mediaCharacter: '朱棣（明成祖）', figureId: 'f-zhudi', matchType: '真实人物' },
      { mediaCharacter: '姚广孝', figureId: null, matchType: '真实人物', note: '黑衣宰相，靖难总谋主（本库暂未收录）' },
      { mediaCharacter: '朱允炆（建文帝）', figureId: 'f-zhuyunwen', matchType: '真实人物', note: '下落之谜是下西洋的动因之一（剧中采用追寻说）' }
    ]
  },
  {
    id: 'm-yapianzhanzheng',
    title: '鸦片战争',
    year: 1997,
    type: '电影',
    dynastyIds: ['d-qing'],
    rating: 7.7,
    description:
      '谢晋执导的献礼巨制，完整呈现虎门销烟、林则徐革职、定海之战到《南京条约》签订的全过程。对道光帝的犹豫、清廷的腐朽与英国议会的辩论都有冷静刻画，是近代史开端的最佳影像教材。',
    characterMappings: [
      { mediaCharacter: '林则徐', figureId: 'f-linzhengxu', matchType: '真实人物', note: '虎门销烟的钦差大臣，与本库事件「鸦片战争」直接对应' },
      { mediaCharacter: '道光帝（旻宁）', figureId: 'f-minning', matchType: '真实人物', note: '在战与和之间摇摆的决策者' },
      { mediaCharacter: '琦善', figureId: null, matchType: '真实人物', note: '主张抚夷、私许割岛的投降派代表（本库暂未收录）' },
      { mediaCharacter: '关天培', figureId: null, matchType: '真实人物', note: '战死虎门的守将（本库暂未收录）' },
      { mediaCharacter: '义律、懿律', figureId: null, matchType: '真实人物', note: '英国商务/远征军代表（本库暂未收录）' }
    ]
  },
  {
    id: 'm-huoshaoyuanmingyuan',
    title: '火烧圆明园 / 垂帘听政',
    year: 1983,
    type: '电影',
    dynastyIds: ['d-qing'],
    rating: 7.9,
    description:
      '李翰祥执导的清宫三部曲前两部：从咸丰选妃到英法联军焚毁圆明园，再到辛酉政变慈禧垂帘。刘晓庆的慈禧与梁家辉的咸丰堪称经典，是了解第二次鸦片战争与慈禧崛起的影像入门。',
    characterMappings: [
      { mediaCharacter: '慈禧（兰贵人/懿贵妃）', figureId: 'f-cixi', matchType: '真实人物', note: '从选秀到垂帘听政的发迹史' },
      { mediaCharacter: '咸丰帝（奕詝）', figureId: 'f-yizhu', matchType: '真实人物', note: '逃亡热叶的逃亡皇帝' },
      { mediaCharacter: '肃顺', figureId: null, matchType: '真实人物', note: '顾命八大臣之首，辛酉政变中被处决（本库暂未收录）' },
      { mediaCharacter: '慈安（钮祜禄·东太后）', figureId: null, matchType: '真实人物', note: '注意与本库「孝圣宪皇后」非同一人——慈安为咸丰皇后（本库暂未收录）' },
      { mediaCharacter: '丽妃', figureId: null, matchType: '综合原型', note: '原型为庄静皇贵妃，剧中被做成人彘的情节纯属虚构（影射慈禧）' }
    ]
  },
  {
    id: 'm-zaixiangluoguo',
    title: '宰相刘罗锅',
    year: 1996,
    type: '电视剧',
    dynastyIds: ['d-qing'],
    rating: 8.2,
    description:
      '李保田、张国立、王刚主演的经典古装喜剧，刘罗锅与和珅斗智的民间叙事令「刘罗锅」「和大人」深入人心。戏说成分极重，但官场生态的讽刺入木三分。',
    characterMappings: [
      { mediaCharacter: '刘墉（刘罗锅）', figureId: null, matchType: '真实人物', note: '历史上确为乾隆朝名臣、书法家；「罗锅」与斗和珅多为民间演绎（本库暂未收录）' },
      { mediaCharacter: '和珅', figureId: 'f-heshen', matchType: '真实人物', note: '王刚塑造的和珅形象成为国民记忆' },
      { mediaCharacter: '乾隆（弘历）', figureId: 'f-hongli', matchType: '真实人物' },
      { mediaCharacter: '六王爷', figureId: null, matchType: '虚构人物', note: '艺术创作的皇室长辈角色' }
    ]
  }
]

const mediaFile = P + 'media-songyuan-mingqing.json'
const arr = JSON.parse(fs.readFileSync(mediaFile, 'utf-8'))
const have = new Set(arr.map((m) => m.id))
let n = 0
for (const w of works) {
  if (!have.has(w.id)) {
    arr.push(w)
    n++
  }
}
fs.writeFileSync(mediaFile, JSON.stringify(arr, null, 2))
console.log(`影视 +${n}`)

// 三国演义补挂蜀汉/东吴（子朝代页也能看到）
const xqFile = P + 'media-xianqin-qinhan.json'
const xq = JSON.parse(fs.readFileSync(xqFile, 'utf-8'))
const sanguo = xq.find((m) => m.id === 'm-sanguo-yanyi')
if (sanguo && !sanguo.dynastyIds.includes('d-shu')) {
  sanguo.dynastyIds = ['d-eastern-han', 'd-three-kingdoms', 'd-wei', 'd-shu', 'd-wu']
  fs.writeFileSync(xqFile, JSON.stringify(xq, null, 2))
  console.log('三国演义：已补挂 魏蜀吴 子朝代')
}
