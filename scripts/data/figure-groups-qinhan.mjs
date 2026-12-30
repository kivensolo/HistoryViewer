/** 人物志分类 · 秦汉至三国（西汉 / 东汉 / 蜀汉；曹魏、东吴非君主不足 4 人，不配分类） */
export const GROUPS_QINHAN = {
  'd-western-han': [
    {
      name: '开国功臣',
      description: '助刘邦定天下的汉初三杰与开国丞相',
      members: [
        { figureId: 'f-hanxin', tagline: '胯下之辱到国士无双，功高震主' },
        { figureId: 'f-zhangliang', tagline: '运筹帷幄，决胜千里，功成身退' },
        { figureId: 'f-xiaohe', tagline: '月下追韩信，萧规曹随的汉初丞相' }
      ]
    },
    {
      name: '抗匈名将',
      description: '封狼居胥、北击匈奴的将星',
      members: [
        { figureId: 'f-weiqing', tagline: '七战七捷，从骑奴到大将军' },
        { figureId: 'f-huoqubing', tagline: '十七岁封侯，封狼居胥，饮马瀚海' },
        { figureId: 'f-liuguang', tagline: '飞将军，桃李不言下自成蹊' }
      ]
    },
    {
      name: '外交使节',
      description: '凿空西域与持节不屈的人',
      members: [
        { figureId: 'f-zhangqian', tagline: '凿空西域，丝绸之路的开拓者' },
        { figureId: 'f-suwu', tagline: '牧羊北海十九年，持节不屈' }
      ]
    },
    {
      name: '文史大家',
      description: '以史笔与辞赋留名的人',
      members: [{ figureId: 'f-simaqian', tagline: '究天人之际，通古今之变，成一家之言' }]
    },
    {
      name: '权臣与美人',
      description: '左右朝局的权臣与远嫁和亲的女子',
      members: [
        { figureId: 'f-xiangyu', tagline: '力拔山兮气盖世，西楚霸王' },
        { figureId: 'f-huoguang', tagline: '辅政三朝，废立皇帝，昭宣中兴' },
        { figureId: 'f-wangzhaojun', tagline: '昭君出塞，一曲琵琶胡汉和' }
      ]
    }
  ],
  'd-eastern-han': [
    {
      name: '乱世枭雄',
      description: '汉末群雄与权倾朝野的军阀',
      members: [
        { figureId: 'f-dongzhuo', tagline: '废立皇帝，火烧洛阳，东汉的掘墓人' },
        { figureId: 'f-yuanshao', tagline: '四世三公，官渡一败涂地' },
        { figureId: 'f-caocao', tagline: '治世之能臣，乱世之奸雄' },
        { figureId: 'f-lubu', tagline: '人中吕布，马中赤兔，三姓家奴' }
      ]
    },
    {
      name: '科技医家',
      description: '造纸、地动仪与神医的时代',
      members: [
        { figureId: 'f-cailun', tagline: '改进造纸术，蔡侯纸传遍天下' },
        { figureId: 'f-zhangheng', tagline: '地动仪、浑天仪，文理兼通的科学家' },
        { figureId: 'f-huatuo', tagline: '麻沸散、五禽戏，外科手术的始祖' },
        { figureId: 'f-zhangzhongjing', tagline: '《伤寒杂病论》，医圣' }
      ]
    },
    {
      name: '史家名将',
      description: '投笔从戎的班超与著《汉书》的班固',
      members: [
        { figureId: 'f-banchao', tagline: '投笔从戎，三十六骑定西域' },
        { figureId: 'f-bangu', tagline: '著《汉书》，前四史之一' }
      ]
    },
    {
      name: '红颜传奇',
      description: '文学中的闭月美人',
      members: [{ figureId: 'f-diaochan', tagline: '连环计，闭月之美（文学虚构）' }]
    }
  ],
  'd-shu': [
    {
      name: '蜀汉将相',
      description: '蜀汉的中流砥柱与国士',
      members: [
        { figureId: 'f-zhugeliang', tagline: '鞠躬尽瘁死而后已，隆中对与出师表' },
        { figureId: 'f-guanyu', tagline: '过五关斩六将，武圣关公' },
        { figureId: 'f-zhangfei', tagline: '长坂桥一声断喝，燕人张翼德' },
        { figureId: 'f-zhaoyun', tagline: '常胜将军，单骑救主' },
        { figureId: 'f-jiangwei', tagline: '九伐中原，继丞相遗志' }
      ]
    }
  ],
  'd-wu': [
    {
      name: '江东都督',
      description: '撑起东吴半壁江山的历任大都督',
      members: [
        { figureId: 'f-zhouyu', tagline: '赤壁之战大破曹军，羽扇纶巾' },
        { figureId: 'f-lusu', tagline: '提出鼎足江东，借荆州给刘备' },
        { figureId: 'f-luxun', tagline: '夷陵之战火烧连营，出将入相' }
      ]
    }
  ]
}
