/** 人物志分类 · 宋元（北宋 / 南宋；辽、金、元无可配人物，不配分类） */
export const GROUPS_SONGYUAN = {
  'd-northern-song': [
    {
      name: '名臣贤相',
      description: '北宋的贤相、谏臣与清官',
      members: [
        { figureId: 'f-kouzhun', tagline: '澶渊之盟力主亲征，安定北疆' },
        { figureId: 'f-fanzhongyan', tagline: '先天下之忧而忧，后天下之乐而乐' },
        { figureId: 'f-baozheng', tagline: '包青天，铁面无私辨忠奸' },
        { figureId: 'f-simaguang', tagline: '主编《资治通鉴》，反对新法' }
      ]
    },
    {
      name: '文坛巨匠',
      description: '唐宋八大家与词坛的北宋代表',
      members: [
        { figureId: 'f-ouyangxiu', tagline: '文坛盟主，醉翁之意不在酒' },
        { figureId: 'f-sushi', tagline: '大江东去，一蓑烟雨任平生' },
        { figureId: 'f-liqingzhao', tagline: '婉约宗主，寻寻觅觅冷冷清清' }
      ]
    },
    {
      name: '变法与权臣',
      description: '熙宁变法的主导者与徽宗朝权相',
      members: [
        { figureId: 'f-wanganshi', tagline: '天变不足畏，祖宗不足法，人言不足恤' },
        { figureId: 'f-caijing', tagline: '六贼之首，靖康之变的祸根' }
      ]
    },
    {
      name: '草莽英雄',
      description: '梁山起义的领袖',
      members: [{ figureId: 'f-songjiang', tagline: '及时雨，梁山一百单八将之主' }]
    }
  ],
  'd-southern-song': [
    {
      name: '民族英雄',
      description: '抗金、抗元以生命殉国的人物',
      members: [
        { figureId: 'f-yuefei', tagline: '精忠报国，直捣黄龙府' },
        { figureId: 'f-wentianxiang', tagline: '人生自古谁无死，留取丹心照汗青' }
      ]
    },
    {
      name: '词坛巨擘',
      description: '南宋词人与诗人的代表',
      members: [
        { figureId: 'f-luyou', tagline: '铁马冰河入梦来，一生不忘北定中原' },
        { figureId: 'f-xinqiji', tagline: '醉里挑灯看剑，梦回吹角连营' },
        { figureId: 'f-liqingzhao', tagline: '婉约宗主，从北宋走到南宋的词魂' }
      ]
    },
    {
      name: '权相奸佞',
      description: '以莫须有冤狱断送北伐的权相',
      members: [{ figureId: 'f-qinhui', tagline: '莫须有，风波亭血案的推手' }]
    }
  ]
}
