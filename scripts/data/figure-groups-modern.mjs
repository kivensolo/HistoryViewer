/** 人物志分类 · 中国近代史包（晚清 / 北洋政府 / 国民政府十年 / 抗日战争 / 解放战争） */
export const GROUPS_MODERN = {
  'd-wanqing': [
    {
      name: '朝堂权臣',
      description: '执掌中枢、左右晚清朝局的权臣与重臣',
      members: [
        { figureId: 'f-yixin', tagline: '皇族里最清醒的改革者，总理衙门缔造者' },
        { figureId: 'f-cixi', tagline: '垂帘听政四十七年的晚清实际统治者' },
        { figureId: 'f-yuanshikai', tagline: '北洋新军缔造者，逼清帝退位的强人' },
        { figureId: 'f-hongxiuquan', tagline: '四次落第后创拜上帝教，太平天国天王' }
      ]
    },
    {
      name: '民族英雄',
      description: '抵御外侮、以身殉国的人物',
      members: [
        { figureId: 'f-linzhengxu', tagline: '虎门销烟，开眼看世界第一人' },
        { figureId: 'f-dengshichan', tagline: '舰沉人亡，却让一个民族记住了他' },
        { figureId: 'f-fengzicai', tagline: '近七十岁挂帅，镇南关大败法军' },
        { figureId: 'f-dingruchang', tagline: '北洋水师提督，弹尽援绝拒降殉国' }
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
        { figureId: 'f-yanfu', tagline: '译《天演论》，「物竞天择」震醒读书人' },
        { figureId: 'f-weiyuan', tagline: '《海国图志》，提出师夷长技以制夷' }
      ]
    },
    {
      name: '实业与新学',
      description: '以实业、工程与教育救国的实践者',
      members: [
        { figureId: 'f-zhangjian', tagline: '状元下海办纱厂，父教育而母实业' },
        { figureId: 'f-zhantianyou', tagline: '京张铁路，人字形线路的中国工程师' }
      ]
    },
    {
      name: '辛亥志士',
      description: '推翻帝制的革命先行者',
      members: [
        { figureId: 'f-sunzhongshan', tagline: '革命尚未成功，同志仍须努力' },
        { figureId: 'f-huangxing', tagline: '无公则无民国，有史必有斯人' },
        { figureId: 'f-songjiaoren', tagline: '中国宪政之父，遇刺惊醒国人' },
        { figureId: 'f-qiujin', tagline: '鉴湖女侠，休言女子非英物' }
      ]
    }
  ],
  'd-beiyang': [
    {
      name: '北洋群雄',
      description: '北洋政府的总统、总理与各派军阀',
      members: [
        { figureId: 'f-yuanshikai', tagline: '洪宪皇帝梦，众叛亲离' },
        { figureId: 'f-duanqirui', tagline: '北洋之虎，三造共和也三一八' },
        { figureId: 'f-fengyuxiang', tagline: '基督将军，八次倒戈的西北军首领' },
        { figureId: 'f-zhangzuolin', tagline: '东北王，皇姑屯被炸身亡' }
      ]
    },
    {
      name: '护国与辛亥',
      description: '再造共和与革命先行者',
      members: [
        { figureId: 'f-sunzhongshan', tagline: '革命先行者，中华民国缔造者' },
        { figureId: 'f-huangxing', tagline: '无公则无民国，有史必有斯人' },
        { figureId: 'f-songjiaoren', tagline: '中国宪政之父，遇刺惊醒国人' },
        { figureId: 'f-caie', tagline: '为四万万人争人格的护国军统帅' }
      ]
    },
    {
      name: '新文化先驱',
      description: '新文化运动与五四的旗手',
      members: [
        { figureId: 'f-chenduxiu', tagline: '《新青年》，民主与科学' },
        { figureId: 'f-lidazhao', tagline: '铁肩担道义，妙手著文章' },
        { figureId: 'f-caiyuanpei', tagline: '思想自由，兼容并包' },
        { figureId: 'f-hushi', tagline: '大胆的假设，小心的求证' },
        { figureId: 'f-luxun', tagline: '横眉冷对千夫指，民族魂' }
      ]
    },
    {
      name: '中共创建者',
      description: '中国共产党的早期领袖与开国元勋',
      members: [
        { figureId: 'f-maozedong', tagline: '星星之火，可以燎原' },
        { figureId: 'f-zhouenlai', tagline: '为中华之崛起而读书' },
        { figureId: 'f-zhude', tagline: '红军之父，度量大如海' },
        { figureId: 'f-dongbiwu', tagline: '中共一大代表，党内「董老」' }
      ]
    },
    {
      name: '实业与教育',
      description: '以实业、工程兴邦的人',
      members: [
        { figureId: 'f-zhangjian', tagline: '状元下海办纱厂，父教育而母实业' },
        { figureId: 'f-zhantianyou', tagline: '京张铁路，人字形线路的中国工程师' }
      ]
    },
    {
      name: '争议人物',
      description: '近代评价最两极的人物',
      members: [
        { figureId: 'f-wangjingwei', tagline: '引刀成一快到曲线救国的坠落' },
        { figureId: 'f-songqingling', tagline: '孙中山夫人，跨越党派的尊敬' }
      ]
    }
  ],
  'd-guofu': [
    {
      name: '国民政府',
      description: '十年建设的领袖与地方实力派',
      members: [
        { figureId: 'f-jiangjieshi', tagline: '一寸山河一寸血，十万青年十万军' },
        { figureId: 'f-zhangxueliang', tagline: '少帅，西安事变千古功臣' },
        { figureId: 'f-yanghucheng', tagline: '西安事变后囚禁十二年，灭门之祸' },
        { figureId: 'f-lizongren', tagline: '台儿庄大捷，桂系首领' }
      ]
    },
    {
      name: '红色领袖',
      description: '中国共产党与新中国的缔造者们',
      members: [
        { figureId: 'f-maozedong', tagline: '星星之火，可以燎原' },
        { figureId: 'f-zhouenlai', tagline: '为中华之崛起而读书' },
        { figureId: 'f-zhude', tagline: '红军之父，度量大如海' },
        { figureId: 'f-pengdehuai', tagline: '谁敢横刀立马，唯我彭大将军' },
        { figureId: 'f-liubocheng', tagline: '军神，千里跃进大别山' },
        { figureId: 'f-linbiao', tagline: '平型关大捷，四野司令员' },
        { figureId: 'f-dongbiwu', tagline: '中共一大代表，党内「董老」' },
        { figureId: 'f-helong', tagline: '两把菜刀闹革命，南昌起义总指挥' }
      ]
    },
    {
      name: '文人思想',
      description: '鲁迅等新文化运动的文人们',
      members: [
        { figureId: 'f-luxun', tagline: '横眉冷对千夫指，民族魂' },
        { figureId: 'f-hushi', tagline: '大胆的假设，小心的求证' },
        { figureId: 'f-caiyuanpei', tagline: '思想自由，兼容并包' },
        { figureId: 'f-chenduxiu', tagline: '《新青年》，民主与科学' }
      ]
    },
    {
      name: '实业与教育',
      description: '以实业、工程兴邦的人',
      members: [
        { figureId: 'f-zhangjian', tagline: '状元下海办纱厂，父教育而母实业' },
        { figureId: 'f-luzuofu', tagline: '宜昌大撤退，中国实业上的敦刻尔克' }
      ]
    },
    {
      name: '旧军阀与争议',
      description: '北洋余绪与那个复杂的人物',
      members: [
        { figureId: 'f-fengyuxiang', tagline: '基督将军，八次倒戈的西北军首领' },
        { figureId: 'f-zhangzuolin', tagline: '东北王，皇姑屯被炸身亡' },
        { figureId: 'f-wangjingwei', tagline: '引刀成一快到曲线救国的坠落' },
        { figureId: 'f-songqingling', tagline: '孙中山夫人，跨越党派的尊敬' }
      ]
    }
  ],
  'd-kangzhan': [
    {
      name: '抗日将领',
      description: '正面战场的殉国将领与指挥官',
      members: [
        { figureId: 'f-zhangzizhong', tagline: '尽忠报国，抗战军人之魂' },
        { figureId: 'f-tonglinge', tagline: '七七事变后殉国的首位高级将领' },
        { figureId: 'f-zhaodengyu', tagline: '喜峰口大刀队名将，南苑殉国' },
        { figureId: 'f-yangjingyu', tagline: '冰天雪地七年，胃里只有草根棉絮' },
        { figureId: 'f-lizongren', tagline: '台儿庄大捷，正面战场首次重大胜利' }
      ]
    },
    {
      name: '红色领袖',
      description: '中国共产党与新中国的缔造者们',
      members: [
        { figureId: 'f-maozedong', tagline: '星星之火，可以燎原' },
        { figureId: 'f-zhouenlai', tagline: '为中华之崛起而读书' },
        { figureId: 'f-zhude', tagline: '红军之父，度量大如海' },
        { figureId: 'f-pengdehuai', tagline: '百团大战，谁敢横刀立马' },
        { figureId: 'f-liubocheng', tagline: '军神，129 师师长' },
        { figureId: 'f-linbiao', tagline: '平型关大捷，115 师师长' },
        { figureId: 'f-dongbiwu', tagline: '中共一大代表，党内「董老」' },
        { figureId: 'f-helong', tagline: '两把菜刀闹革命，120 师师长' }
      ]
    },
    {
      name: '国民党将领',
      description: '抗战时期的国民政府军政人物',
      members: [
        { figureId: 'f-jiangjieshi', tagline: '抗战领袖，一寸山河一寸血' },
        { figureId: 'f-zhangxueliang', tagline: '少帅，西安事变千古功臣' },
        { figureId: 'f-fuzuoyi', tagline: '五原大捷，促北平和平解放' },
        { figureId: 'f-duyuming', tagline: '昆仑关大捷，远征缅甸的名将' }
      ]
    },
    {
      name: '国际友人',
      description: '远道而来的援华者',
      members: [{ figureId: 'f-bethune', tagline: '一个高尚的人，一个纯粹的人' }]
    },
    {
      name: '实业与教育',
      description: '战时保存民族工业火种的人',
      members: [{ figureId: 'f-luzuofu', tagline: '宜昌大撤退，中国实业上的敦刻尔克' }]
    },
    {
      name: '争议人物',
      description: '那个复杂的人物',
      members: [
        { figureId: 'f-wangjingwei', tagline: '曲线救国的汉奸，千古罪人' },
        { figureId: 'f-songqingling', tagline: '孙中山夫人，抗战中保卫中国同盟' }
      ]
    }
  ],
  'd-jiefang': [
    {
      name: '红色领袖',
      description: '中国共产党与解放战争的指挥者们',
      members: [
        { figureId: 'f-maozedong', tagline: '星星之火，可以燎原' },
        { figureId: 'f-zhouenlai', tagline: '为中华之崛起而读书' },
        { figureId: 'f-zhude', tagline: '红军之父，度量大如海' },
        { figureId: 'f-pengdehuai', tagline: '谁敢横刀立马，唯我彭大将军' },
        { figureId: 'f-liubocheng', tagline: '军神，千里跃进大别山' },
        { figureId: 'f-linbiao', tagline: '辽沈、平津两大战役' },
        { figureId: 'f-dongbiwu', tagline: '中共一大代表，党内「董老」' },
        { figureId: 'f-helong', tagline: '两把菜刀闹革命，南昌起义总指挥' }
      ]
    },
    {
      name: '国民党将领',
      description: '内战中的国民政府军政人物',
      members: [
        { figureId: 'f-jiangjieshi', tagline: '溃退台湾的国民政府领袖' },
        { figureId: 'f-lizongren', tagline: '代总统，晚年毅然回归大陆' },
        { figureId: 'f-fuzuoyi', tagline: '北平和平解放，千年古都免于战火' },
        { figureId: 'f-duyuming', tagline: '淮海兵败被俘，特赦后著史育人' }
      ]
    },
    {
      name: '民主人士',
      description: '跨越党派、走向新中国的女性',
      members: [{ figureId: 'f-songqingling', tagline: '孙中山夫人，1949 年后任国家副主席' }]
    }
  ]
}
