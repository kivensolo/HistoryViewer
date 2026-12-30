/** 人物志分类 · 先秦（西周 / 春秋 / 战国 / 秦） */
export const GROUPS_XIANQIN = {
  'd-western-zhou': [
    {
      name: '开国元勋',
      description: '辅佐武王伐纣、奠定周制的开国功臣',
      members: [
        { figureId: 'f-jiangziya', tagline: '愿者上钩，牧野之战的首席军师' },
        { figureId: 'f-zhougongdan', tagline: '制礼作乐，一沐三握发的周公' }
      ]
    },
    {
      name: '周室与红颜',
      description: '周朝的奠基者与烽火戏诸侯的女主角',
      members: [
        { figureId: 'f-jiichang', tagline: '三分天下有其二，演《周易》的西伯' },
        { figureId: 'f-baosi', tagline: '烽火戏诸侯，一笑倾国' }
      ]
    }
  ],
  'd-chunqiu': [
    {
      name: '春秋五霸',
      description: '号令诸侯、尊王攘夷的霸主们',
      members: [
        { figureId: 'f-qihuangong', tagline: '九合诸侯，一匡天下，春秋首霸' },
        { figureId: 'f-jinwengong', tagline: '流亡十九年，城濮一战称霸' },
        { figureId: 'f-chuzhuangwang', tagline: '三年不鸣一鸣惊人，问鼎中原' },
        { figureId: 'f-fuchai', tagline: '卧薪尝胆故事里的胜者，也是败者' },
        { figureId: 'f-goujian', tagline: '卧薪尝胆，三千越甲可吞吴' }
      ]
    },
    {
      name: '贤相谋臣',
      description: '辅佐霸业、运筹帷幄的名相与谋士',
      members: [
        { figureId: 'f-guanzhong', tagline: '相齐四十年，助桓公成霸业' },
        { figureId: 'f-fanli', tagline: '助越灭吴后泛舟五湖，三聚三散的商圣' },
        { figureId: 'f-wuzixu', tagline: '一夜白头过昭关，掘墓鞭尸报父仇' }
      ]
    },
    {
      name: '诸子百家',
      description: '奠定中华思想底色的诸子先声',
      members: [
        { figureId: 'f-kongzi', tagline: '万世师表，有教无类，周游列国十四年' },
        { figureId: 'f-laozi', tagline: '道家鼻祖，五千言《道德经》' },
        { figureId: 'f-sunwu', tagline: '《孙子兵法》十三篇，兵家至圣' }
      ]
    },
    {
      name: '红颜传奇',
      description: '乱世中留下名字的女子',
      members: [{ figureId: 'f-xishi', tagline: '越国献吴的美人，四大美女之首' }]
    }
  ],
  'd-zhanguo': [
    {
      name: '战国名将',
      description: '决定战国格局的将星与败将',
      members: [
        { figureId: 'f-baiqi', tagline: '战国四大名将之首，长平坑杀四十万' },
        { figureId: 'f-lianpo', tagline: '负荆请罪将相和，老当益壮' },
        { figureId: 'f-wangjian', tagline: '灭楚六十万大军，秦统一六国的主将' },
        { figureId: 'f-zhaokuo', tagline: '纸上谈兵，长平之败的悲剧主角' }
      ]
    },
    {
      name: '变法与权臣',
      description: '推动战国格局剧变的君主、改革家与权臣',
      members: [
        { figureId: 'f-qinxiaogong', tagline: '求贤令下重用商鞅，秦国崛起的起点' },
        { figureId: 'f-shangyang', tagline: '变法图强，徙木立信，作法自毙' },
        { figureId: 'f-lvbuwei', tagline: '奇货可居，一字千金《吕氏春秋》' },
        { figureId: 'f-xinlingjun', tagline: '窃符救赵，战国四公子之首' },
        { figureId: 'f-mengchangjun', tagline: '鸡鸣狗盗，门客三千' },
        { figureId: 'f-miyue', tagline: '秦国第一位太后，诱杀义渠王' }
      ]
    },
    {
      name: '诸子百家',
      description: '百家争鸣的思想巨匠',
      members: [
        { figureId: 'f-mengzi', tagline: '亚圣，民贵君轻，性善论' },
        { figureId: 'f-zhuangzi', tagline: '逍遥游，齐物论，道家二祖' },
        { figureId: 'f-xunzi', tagline: '制天命而用之，性恶论，韩非李斯之师' },
        { figureId: 'f-hanfei', tagline: '法家集大成者，《韩非子》法术势' },
        { figureId: 'f-mozi', tagline: '兼爱非攻，止楚攻宋，墨家巨子' }
      ]
    },
    {
      name: '文人义士',
      description: '以文辞与肝胆留名青史的人',
      members: [
        { figureId: 'f-quyuan', tagline: '《离骚》《天问》，投汨罗江的爱国诗人' },
        { figureId: 'f-jingke', tagline: '图穷匕见，风萧萧兮易水寒' },
        { figureId: 'f-linxiangru', tagline: '完璧归赵，渑池之会，将相和' }
      ]
    },
    {
      name: '工程大家',
      description: '泽被千年的工程杰作',
      members: [{ figureId: 'f-libing', tagline: '都江堰，两千年仍在灌溉成都平原' }]
    }
  ],
  'd-qin': [
    {
      name: '秦廷权臣',
      description: '辅秦一统、也葬送秦朝的权臣',
      members: [
        { figureId: 'f-lisi', tagline: '秦朝丞相，废分封行郡县，书同文' },
        { figureId: 'f-zhaogao', tagline: '指鹿为马，沙丘之变，秦亡的推手' }
      ]
    },
    {
      name: '名将忠臣',
      description: '北筑长城的将领与仁厚的公子',
      members: [
        { figureId: 'f-mengtian', tagline: '北筑长城，却匈奴七百余里' },
        { figureId: 'f-fusu', tagline: '仁厚的长子，被矫诏赐死' }
      ]
    },
    {
      name: '起义领袖',
      description: '点燃秦末大起义的两个人',
      members: [
        { figureId: 'f-chensheng', tagline: '王侯将相宁有种乎，大泽乡起义' },
        { figureId: 'f-wuguang', tagline: '篝火狐鸣，与陈胜共同首义' }
      ]
    }
  ]
}
