/** 人物志分类 · 明清（明 / 清；清含此前已配的 5 类） */
export const GROUPS_MINGQING = {
  'd-ming': [
    {
      name: '开国与靖难',
      description: '从布衣天子到永乐盛世',
      members: [
        { figureId: 'f-mahuanghou', tagline: '大脚马皇后，朱元璋屠刀下的柔软' },
        { figureId: 'f-zhenghe', tagline: '七下西洋，宝船远达东非' },
        { figureId: 'f-yuqian', tagline: '北京保卫战，粉骨碎身浑不怕' }
      ]
    },
    {
      name: '改革名臣',
      description: '力挽明中后期颓势的改革者与清官',
      members: [
        { figureId: 'f-zhangjuzheng', tagline: '一条鞭法，吾非相乃摄也' },
        { figureId: 'f-hairui', tagline: '抬棺上《治安疏》，海青天' },
        { figureId: 'f-yansong', tagline: '青词宰相，明代最长专权首辅' }
      ]
    },
    {
      name: '思想与文艺',
      description: '心学宗师与江南才子',
      members: [
        { figureId: 'f-wangyangming', tagline: '知行合一，立德立功立言三不朽' },
        { figureId: 'f-tangyin', tagline: '江南第一风流才子，桃花庵主' },
        { figureId: 'f-lishizhen', tagline: '二十七年成《本草纲目》，药圣' }
      ]
    },
    {
      name: '抗倭名将',
      description: '荡平倭患的将星',
      members: [
        { figureId: 'f-qijiguang', tagline: '封侯非我意，但愿海波平' },
        { figureId: 'f-yuanchonghuan', tagline: '宁锦防线，凌迟而死的蓟辽督师' }
      ]
    },
    {
      name: '末路枭雄',
      description: '明末的权宦、闯王与国难人物',
      members: [
        { figureId: 'f-weizhongxian', tagline: '九千九百岁，生祠遍天下' },
        { figureId: 'f-lichengzong', tagline: '迎闯王不纳粮，攻破北京的大顺皇帝' },
        { figureId: 'f-wusangui', tagline: '冲冠一怒为红颜，引清兵入关' },
        { figureId: 'f-chenyuanyuan', tagline: '秦淮八艳之一，恸哭六军俱缟素' },
        { figureId: 'f-zhengchenggong', tagline: '国姓爷，驱逐荷兰收复台湾' }
      ]
    }
  ],
  'd-qing': [
    {
      name: '朝堂权臣',
      description: '执掌中枢、左右朝局的权臣与重臣',
      members: [
        { figureId: 'f-duoergun', tagline: '把清廷从中原门外送进紫禁城的摄政王' },
        { figureId: 'f-aobai', tagline: '开国猛将，成了少年天子的第一块垫脚石' },
        { figureId: 'f-liwei', tagline: '不走科举路，照样成了雍正最信任的能臣' },
        { figureId: 'f-heshen', tagline: '乾隆的影子，嘉庆的钱袋子' },
        { figureId: 'f-liuyong', tagline: '民间叫他「刘罗锅」，朝堂上是硬骨头' },
        { figureId: 'f-jixiaolan', tagline: '《四库全书》总纂官，清代文臣的代言人' }
      ]
    },
    {
      name: '民族英雄',
      description: '抵御外侮、收复疆土的人物',
      members: [
        { figureId: 'f-zhengchenggong', tagline: '驱逐荷兰殖民者，把台湾收回中国人手里' },
        { figureId: 'f-shiqiang', tagline: '攻克澎湖，一战定台海，促成台湾归附' },
        { figureId: 'f-linzhengxu', tagline: '虎门销烟，编译《四洲志》，睁眼看世界' },
        { figureId: 'f-dengshichan', tagline: '舰沉人亡，却让一个民族记住了他' }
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
        { figureId: 'f-yanfu', tagline: '译《天演论》，「物竞天择」震醒读书人' }
      ]
    },
    {
      name: '文坛名家',
      description: '清代文学与学术的代表人物',
      members: [
        { figureId: 'f-caoxueqin', tagline: '一部《红楼梦》，养活了两百年的研究者' },
        { figureId: 'f-pusongling', tagline: '写鬼写妖，句句说的都是人心' },
        { figureId: 'f-wujingzi', tagline: '一部《儒林外史》，给读书人照了面镜子' },
        { figureId: 'f-nalanxingde', tagline: '「人生若只如初见」，一句词传了三百年' }
      ]
    }
  ]
}
