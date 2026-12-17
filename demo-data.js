/*
 * 示例数据：仅用于演示字段、关联和页面效果。
 * 不包含任何游戏官方图片、图标或美术素材；所有英雄图片均由用户自行上传。
 * 示例中的机制标签、配装、神器名称与版本日期请在导入后按实际情况替换。
 */
window.E7KB_DEMO_DATA = {
  schemaVersion: 1,
  overview: {
    eyebrow: "EPIC SEVEN · PERSONAL KNOWLEDGE BASE",
    title: "把每一场对局，\n变成*可复用的判断*。",
    description: "英雄图片资料、套装加成、配队门槛与威胁对策，全部保存在你这台设备的浏览器里。无需登录，也没有服务器。先记录，再在 BP 和配装时快速翻回来。"
  },
  heroes: [
    {
      id: "hero_iseria",
      nickname: "木飞剑",
      name: "伊赛丽亚",
      element: "自然",
      className: "魔导士",
      acquisition: "圣约召唤",
      mechanicTags: ["破甲", "驱散", "冷却重置", "追加回合"],
      counterHeroIds: ["hero_vildred", "hero_diene"],
      counteredByHeroIds: ["hero_angelica"],
      counterReasons: {
        "hero_vildred": "破甲与驱散先手压制维尔德的护盾循环。",
        "hero_diene": "冷却重置配合追加回合，抢在迪埃妮开大前处理。"
      },
      counteredByReasons: {
        "hero_angelica": "安洁莉卡的高频免疫与治疗会拖过我的爆发窗口。"
      },
      synergyHeroIds: ["hero_diene"],
      synergyNotes: {
        "hero_diene": "木飞剑先手破甲 / 驱散，水琴接拉条让主 C 抢先收尾。"
      },
      notes: "示例条目：以破甲、驱散和帮助队友追加行动为核心。具体技能描述请按游戏内当前版本核对。",
      baseInfo: {
        star: 6,
        constellation: "射手座",
        attack: 1228,
        health: 4321,
        defense: 600,
        speed: 122,
        critRate: 15,
        critDamage: 150,
        effectHit: 0,
        effectResistance: 20,
        imprintSss: "全队攻击力 +12%（示例）",
        imprintConcentration: "自身攻击力 +8%（示例）",
        exclusiveEquipment: "示例专属装备：提升先手稳定性（示例占位）"
      },
      artifacts: [
        { id: "hero_artifact_iseria_1", name: "示例神器A", reason: "提升攻击与暴击，适合先手破甲（示例占位）。" }
      ],
      skills: [
        { id: "hero_skill_iseria_1", name: "先手破甲（示例）", info: "抢先破甲并为队友创造追加行动机会。", soulBurn: "灵魂燃烧示例：延长破甲并提高命中。", transform: "本示例没有变身后技能变化。", priority: "最高" }
      ],
      imageIds: [],
      builds: [
        {
          id: "hero_build_iseria_high",
          tier: "high",
          name: "先手速攻（示例）",
          sets: [
            { setId: "set_speed", name: "速度套", pieces: 4, bonus: "4 件套：速度提升 25%。", value: "速度 +25%" },
            { setId: "set_hit", name: "命中套", pieces: 2, bonus: "2 件套：效果命中提升 20%。", value: "效果命中 +20%" }
          ],
          thresholds: {
            attackMin: 3800,
            defenseMin: 1000,
            hpMin: 11000,
            speedMin: 270,
            critRateMin: 100,
            critDamageMin: 280,
            effectHitMin: 180,
            effectResistanceMin: 100,
            other: "速度尽量高于敌方一速"
          },
          notes: "示例方案：抢先破甲并给队友追加行动；数值请按当前版本调整。",
          createdAt: "2026-12-07T08:00:00.000Z",
          updatedAt: "2026-12-09T08:00:00.000Z"
        },
        {
          id: "hero_build_iseria_high_resist",
          tier: "high",
          name: "抗性先手（示例）",
          sets: [
            { setId: "set_speed", name: "速度套", pieces: 4, bonus: "4 件套：速度提升 25%。", value: "速度 +25%" },
            { setId: "set_immune", name: "免疫套", pieces: 2, bonus: "2 件套：战斗开始时获得 1 回合免疫。", value: "首回合免疫" }
          ],
          thresholds: {
            attackMin: 3600,
            defenseMin: 1000,
            hpMin: 11500,
            speedMin: 265,
            critRateMin: 100,
            critDamageMin: 270,
            effectHitMin: 150,
            effectResistanceMin: 150,
            other: "针对控制队，优先保证免疫与抗性"
          },
          notes: "示例方案：牺牲部分命中换抗性，避免开局被控后无法出手。",
          createdAt: "2026-12-07T08:05:00.000Z",
          updatedAt: "2026-12-09T08:05:00.000Z"
        },
        {
          id: "hero_build_iseria_mid",
          tier: "mid",
          name: "均衡功能（示例）",
          sets: [
            { setId: "set_speed", name: "速度套", pieces: 4, bonus: "4 件套：速度提升 25%。", value: "速度 +25%" },
            { setId: "set_crit", name: "暴击套", pieces: 2, bonus: "2 件套：暴击率提升 12%。", value: "暴击率 +12%" }
          ],
          thresholds: {
            attackMin: 3300,
            defenseMin: 900,
            hpMin: 10000,
            speedMin: 250,
            critRateMin: 100,
            critDamageMin: 250,
            effectHitMin: 150,
            effectResistanceMin: 80,
            other: ""
          },
          notes: "示例方案：命中不足时可以用队友或神器补足。",
          createdAt: "2026-12-07T08:10:00.000Z",
          updatedAt: "2026-12-09T08:10:00.000Z"
        },
        {
          id: "hero_build_iseria_low",
          tier: "low",
          name: "生存过渡（示例）",
          sets: [
            { setId: "set_hp", name: "生命套", pieces: 2, bonus: "2 件套：生命值提升 15%。", value: "生命值 +15%" },
            { setId: "set_def", name: "防御套", pieces: 2, bonus: "2 件套：防御力提升 15%。", value: "防御力 +15%" },
            { setId: "set_immune", name: "免疫套", pieces: 2, bonus: "2 件套：战斗开始时获得 1 回合免疫。", value: "首回合免疫" }
          ],
          thresholds: {
            attackMin: 2800,
            defenseMin: 1000,
            hpMin: 12500,
            speedMin: 210,
            critRateMin: 80,
            critDamageMin: 180,
            effectHitMin: 100,
            effectResistanceMin: 80,
            other: "优先保证功能性与生存"
          },
          notes: "示例方案：抢不到一速时，先保证破甲 / 驱散命中与生存。",
          createdAt: "2026-12-07T08:20:00.000Z",
          updatedAt: "2026-12-09T08:20:00.000Z"
        }
      ],
      status: "current",
      patchVersion: "示例版本",
      lastVerified: "2026-12-08",
      createdAt: "2026-12-01T08:00:00.000Z",
      updatedAt: "2026-12-10T09:20:00.000Z"
    },
    {
      id: "hero_diene",
      nickname: "水琴",
      name: "迪埃妮",
      element: "寒气",
      className: "精灵师",
      acquisition: "限定召唤",
      mechanicTags: ["拉条", "免疫/护盾"],
      counterHeroIds: [],
      counteredByHeroIds: ["hero_iseria"],
      counteredByReasons: {
        "hero_iseria": "伊瑟里亚的驱散会先拆掉我的护盾，再打出破甲。"
      },
      synergyHeroIds: ["hero_iseria"],
      synergyNotes: {
        "hero_iseria": "木飞剑先手破甲 / 驱散，水琴接拉条让主 C 抢先收尾。"
      },
      notes: "示例条目：先手拉条并提供护盾/保护。技能细节与获取方式请按当前版本核对。",
      baseInfo: {
        star: 6,
        constellation: "处女座",
        attack: 900,
        health: 5200,
        defense: 640,
        speed: 110,
        critRate: 15,
        critDamage: 150,
        effectHit: 0,
        effectResistance: 20,
        imprintSss: "全队生命值 +12%（示例）",
        imprintConcentration: "自身速度 +8%（示例）",
        exclusiveEquipment: "示例专属装备：提升辅助能力（示例占位）"
      },
      imageIds: [],
      builds: [
        {
          id: "hero_build_diene_high",
          tier: "high",
          name: "一速保护（示例）",
          sets: [
            { setId: "set_speed", name: "速度套", pieces: 4, bonus: "4 件套：速度提升 25%。", value: "速度 +25%" },
            { setId: "set_immune", name: "免疫套", pieces: 2, bonus: "2 件套：战斗开始时获得 1 回合免疫。", value: "首回合免疫" }
          ],
          thresholds: {
            attackMin: null,
            defenseMin: 1300,
            hpMin: 16000,
            speedMin: 280,
            critRateMin: null,
            critDamageMin: null,
            effectHitMin: 80,
            effectResistanceMin: 150,
            other: "优先保证一速"
          },
          notes: "示例方案：速度与抵抗优先，确保先手保护。",
          createdAt: "2026-12-07T09:00:00.000Z",
          updatedAt: "2026-12-09T09:00:00.000Z"
        },
        {
          id: "hero_build_diene_mid",
          tier: "mid",
          name: "均衡速度（示例）",
          sets: [
            { setId: "set_speed", name: "速度套", pieces: 4, bonus: "4 件套：速度提升 25%。", value: "速度 +25%" },
            { setId: "set_hp", name: "生命套", pieces: 2, bonus: "2 件套：生命值提升 15%。", value: "生命值 +15%" }
          ],
          thresholds: {
            attackMin: null,
            defenseMin: 1200,
            hpMin: 15000,
            speedMin: 250,
            critRateMin: null,
            critDamageMin: null,
            effectHitMin: 60,
            effectResistanceMin: 120,
            other: ""
          },
          notes: "示例方案：速度略降，用生命套提高容错。",
          createdAt: "2026-12-07T09:10:00.000Z",
          updatedAt: "2026-12-09T09:10:00.000Z"
        }
      ],
      status: "current",
      patchVersion: "示例版本",
      lastVerified: "2026-12-08",
      createdAt: "2026-12-01T08:10:00.000Z",
      updatedAt: "2026-12-09T10:00:00.000Z"
    },
    {
      id: "hero_angelica",
      nickname: "光天使",
      name: "光之天使安洁莉卡",
      element: "光明",
      className: "精灵师",
      acquisition: "月光召唤",
      mechanicTags: ["免疫/护盾", "驱散", "复活"],
      counterHeroIds: ["hero_iseria", "hero_vildred"],
      counteredByHeroIds: [],
      counterReasons: {
        "hero_iseria": "持续驱散与复活能力可以扛住伊瑟里亚的破甲爆发。",
        "hero_vildred": "免疫护盾覆盖维尔德的先手，拖入持久战后反打。"
      },
      synergyHeroIds: ["hero_vildred"],
      synergyNotes: {
        "hero_vildred": "光天使提供免疫与复活兜底，暗帝负责收尾输出。"
      },
      notes: "示例条目：以保护、驱散与复活为核心。请按当前版本核对技能与获取方式。",
      baseInfo: {
        star: 6,
        constellation: "双鱼座",
        attack: 860,
        health: 6100,
        defense: 720,
        speed: 108,
        critRate: 15,
        critDamage: 150,
        effectHit: 0,
        effectResistance: 30,
        imprintSss: "全队防御力 +12%（示例）",
        imprintConcentration: "自身生命值 +8%（示例）",
        exclusiveEquipment: "示例专属装备：强化保护与驱散（示例占位）"
      },
      artifacts: [
        { id: "hero_artifact_angelica_1", name: "示例神器B", reason: "提升防护能力，适合保护与复活位（示例占位）。" }
      ],
      skills: [
        { id: "hero_skill_angelica_1", name: "保护结界（示例）", info: "为队伍提供防护并驱散不利状态。", soulBurn: "灵魂燃烧示例：延长防护效果。", transform: "本示例没有变身后技能变化。", priority: "技能3 ＞ 技能2 ＞ 技能1" }
      ],
      imageIds: [],
      builds: [
        {
          id: "hero_build_angelica_high",
          tier: "high",
          name: "高速保护（示例）",
          sets: [
            { setId: "set_speed", name: "速度套", pieces: 4, bonus: "4 件套：速度提升 25%。", value: "速度 +25%" },
            { setId: "set_hp", name: "生命套", pieces: 2, bonus: "2 件套：生命值提升 15%。", value: "生命值 +15%" }
          ],
          thresholds: {
            attackMin: null,
            defenseMin: 1300,
            hpMin: 16000,
            speedMin: 250,
            critRateMin: null,
            critDamageMin: null,
            effectHitMin: 80,
            effectResistanceMin: 160,
            other: "保护位优先速度与抵抗"
          },
          notes: "示例方案：高速保护位，兼顾生命与效果抗性。",
          createdAt: "2026-12-07T10:00:00.000Z",
          updatedAt: "2026-12-09T10:00:00.000Z"
        },
        {
          id: "hero_build_angelica_low",
          tier: "low",
          name: "低速生存（示例）",
          sets: [
            { setId: "set_hp", name: "生命套", pieces: 2, bonus: "2 件套：生命值提升 15%。", value: "生命值 +15%" },
            { setId: "set_def", name: "防御套", pieces: 2, bonus: "2 件套：防御力提升 15%。", value: "防御力 +15%" },
            { setId: "set_immune", name: "免疫套", pieces: 2, bonus: "2 件套：战斗开始时获得 1 回合免疫。", value: "首回合免疫" }
          ],
          thresholds: {
            attackMin: null,
            defenseMin: 1100,
            hpMin: 13000,
            speedMin: 200,
            critRateMin: null,
            critDamageMin: null,
            effectHitMin: 50,
            effectResistanceMin: 100,
            other: ""
          },
          notes: "示例方案：低速但更耐打，适合不能稳定抢速的场合。",
          createdAt: "2026-12-07T10:10:00.000Z",
          updatedAt: "2026-12-09T10:10:00.000Z"
        }
      ],
      status: "current",
      patchVersion: "示例版本",
      lastVerified: "2026-12-08",
      createdAt: "2026-12-01T08:20:00.000Z",
      updatedAt: "2026-12-08T11:30:00.000Z"
    },
    {
      id: "hero_vildred",
      nickname: "暗帝",
      name: "执行官维德瑞",
      element: "黑暗",
      className: "盗贼",
      acquisition: "月光召唤",
      mechanicTags: ["灭亡", "追加回合"],
      counterHeroIds: [],
      counteredByHeroIds: ["hero_iseria", "hero_angelica"],
      counteredByReasons: {
        "hero_iseria": "伊瑟里亚先手破甲驱散，能打断我的追加回合节奏。",
        "hero_angelica": "安洁莉卡的免疫与复活让灭亡收尾难以奏效。"
      },
      synergyHeroIds: ["hero_angelica"],
      synergyNotes: {
        "hero_angelica": "光天使提供免疫与复活兜底，暗帝负责收尾输出。"
      },
      notes: "示例条目：以收尾伤害与灭亡为核心。技能细节请按当前版本核对。",
      baseInfo: {
        star: 6,
        constellation: "白羊座",
        attack: 1300,
        health: 4100,
        defense: 520,
        speed: 128,
        critRate: 15,
        critDamage: 150,
        effectHit: 0,
        effectResistance: 0,
        imprintSss: "全队暴击率 +8%（示例）",
        imprintConcentration: "自身攻击力 +8%（示例）",
        exclusiveEquipment: "示例专属装备：提升收尾爆发（示例占位）"
      },
      imageIds: [],
      builds: [
        {
          id: "hero_build_vildred_high",
          tier: "high",
          name: "收尾爆发（示例）",
          sets: [
            { setId: "set_speed", name: "速度套", pieces: 4, bonus: "4 件套：速度提升 25%。", value: "速度 +25%" },
            { setId: "set_crit", name: "暴击套", pieces: 2, bonus: "2 件套：暴击率提升 12%。", value: "暴击率 +12%" }
          ],
          thresholds: {
            attackMin: 4500,
            defenseMin: 900,
            hpMin: 10000,
            speedMin: 240,
            critRateMin: 100,
            critDamageMin: 300,
            effectHitMin: null,
            effectResistanceMin: null,
            other: "先保证满暴击，再堆暴击伤害"
          },
          notes: "示例方案：先保证暴击率，再提升暴击伤害与速度。",
          createdAt: "2026-12-07T11:00:00.000Z",
          updatedAt: "2026-12-09T11:00:00.000Z"
        }
      ],
      status: "pending",
      patchVersion: "示例版本",
      lastVerified: "2026-11-28",
      createdAt: "2026-12-01T08:30:00.000Z",
      updatedAt: "2026-11-28T09:00:00.000Z"
    }
  ],
  sets: [
    {
      id: "set_atk",
      name: "攻击套",
      pieces: 2,
      statType: "攻击",
      bonus: "2 件套：攻击力提升 15%。",
      value: "攻击力 +15%",
      roleNotes: "泛用输出套装；主C、副C均可考虑。",
      tags: ["输出"],
      status: "current",
      patchVersion: "示例版本",
      lastVerified: "2026-12-05",
      createdAt: "2026-12-01T09:00:00.000Z",
      updatedAt: "2026-12-05T09:00:00.000Z"
    },
    {
      id: "set_hp",
      name: "生命套",
      pieces: 2,
      statType: "生命",
      bonus: "2 件套：生命值提升 15%。",
      value: "生命值 +15%",
      roleNotes: "适合需要生命下限的治疗、保护与前排角色。",
      tags: ["生存"],
      status: "current",
      patchVersion: "示例版本",
      lastVerified: "2026-12-05",
      createdAt: "2026-12-01T09:10:00.000Z",
      updatedAt: "2026-12-05T09:10:00.000Z"
    },
    {
      id: "set_def",
      name: "防御套",
      pieces: 2,
      statType: "防御",
      bonus: "2 件套：防御力提升 15%。",
      value: "防御力 +15%",
      roleNotes: "适合需要承伤或防御下限的前排、骑士与保护位。",
      tags: ["生存"],
      status: "current",
      patchVersion: "示例版本",
      lastVerified: "2026-12-05",
      createdAt: "2026-12-01T09:20:00.000Z",
      updatedAt: "2026-12-05T09:20:00.000Z"
    },
    {
      id: "set_crit",
      name: "暴击套",
      pieces: 2,
      statType: "暴击",
      bonus: "2 件套：暴击率提升 12%。",
      value: "暴击率 +12%",
      roleNotes: "帮助输出位补足暴击率，常与速度套或破坏套组合。",
      tags: ["输出"],
      status: "current",
      patchVersion: "示例版本",
      lastVerified: "2026-12-05",
      createdAt: "2026-12-01T09:30:00.000Z",
      updatedAt: "2026-12-05T09:30:00.000Z"
    },
    {
      id: "set_hit",
      name: "命中套",
      pieces: 2,
      statType: "效果命中",
      bonus: "2 件套：效果命中提升 20%。",
      value: "效果命中 +20%",
      roleNotes: "适合破甲、控制、减益类角色补足效果命中门槛。",
      tags: ["控制", "辅助"],
      status: "current",
      patchVersion: "示例版本",
      lastVerified: "2026-12-05",
      createdAt: "2026-12-01T09:40:00.000Z",
      updatedAt: "2026-12-05T09:40:00.000Z"
    },
    {
      id: "set_res",
      name: "抵抗套",
      pieces: 2,
      statType: "效果抗性",
      bonus: "2 件套：效果抗性提升 20%。",
      value: "效果抗性 +20%",
      roleNotes: "适合需要抵抗关键控制或减益的保护位。",
      tags: ["生存", "辅助"],
      status: "current",
      patchVersion: "示例版本",
      lastVerified: "2026-12-05",
      createdAt: "2026-12-01T09:50:00.000Z",
      updatedAt: "2026-12-05T09:50:00.000Z"
    },
    {
      id: "set_immune",
      name: "免疫套",
      pieces: 2,
      statType: "免疫",
      bonus: "2 件套：战斗开始时获得 1 回合免疫。",
      value: "首回合免疫",
      roleNotes: "用于防开局控制链或关键减益；注意免疫仅覆盖开局阶段。",
      tags: ["免疫", "生存"],
      status: "current",
      patchVersion: "示例版本",
      lastVerified: "2026-12-05",
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-05T10:00:00.000Z"
    },
    {
      id: "set_pen",
      name: "穿透套",
      pieces: 2,
      statType: "穿透",
      bonus: "2 件套：防御穿透提升 15%。",
      value: "防御穿透 +15%",
      roleNotes: "适合针对高防御目标的输出位，可与暴击、速度类套装组合。",
      tags: ["输出"],
      status: "current",
      patchVersion: "示例版本",
      lastVerified: "2026-12-05",
      createdAt: "2026-12-01T10:10:00.000Z",
      updatedAt: "2026-12-05T10:10:00.000Z"
    },
    {
      id: "set_speed",
      name: "速度套",
      pieces: 4,
      statType: "速度",
      bonus: "4 件套：速度提升 25%。",
      value: "速度 +25%",
      roleNotes: "抢速核心套装；常与 2 件套暴击、命中或免疫组合。",
      tags: ["速度", "输出", "辅助"],
      status: "current",
      patchVersion: "示例版本",
      lastVerified: "2026-12-05",
      createdAt: "2026-12-01T10:20:00.000Z",
      updatedAt: "2026-12-05T10:20:00.000Z"
    },
    {
      id: "set_destruction",
      name: "破坏套",
      pieces: 4,
      statType: "暴击伤害",
      bonus: "4 件套：暴击伤害提升 40%。",
      value: "暴击伤害 +40%",
      roleNotes: "适合暴击率已经稳定的爆发型输出位。",
      tags: ["输出"],
      status: "current",
      patchVersion: "示例版本",
      lastVerified: "2026-12-05",
      createdAt: "2026-12-01T10:30:00.000Z",
      updatedAt: "2026-12-05T10:30:00.000Z"
    },
    {
      id: "set_lifesteal",
      name: "吸血套",
      pieces: 4,
      statType: "吸血",
      bonus: "4 件套：造成伤害的 20% 转化为自身生命值。",
      value: "伤害的 20% 转为生命",
      roleNotes: "适合需要自我续航的持续输出位；害怕禁疗与高爆发。",
      tags: ["吸血", "输出", "生存"],
      status: "current",
      patchVersion: "示例版本",
      lastVerified: "2026-12-05",
      createdAt: "2026-12-01T10:40:00.000Z",
      updatedAt: "2026-12-05T10:40:00.000Z"
    },
    {
      id: "set_counter",
      name: "反击套",
      pieces: 4,
      statType: "反击",
      bonus: "4 件套：受到攻击时，有 20% 概率进行反击。",
      value: "20% 概率反击",
      roleNotes: "适合利用反击触发的角色；需要防范被针对与禁被动。",
      tags: ["反击", "生存"],
      status: "current",
      patchVersion: "示例版本",
      lastVerified: "2026-12-05",
      createdAt: "2026-12-01T10:50:00.000Z",
      updatedAt: "2026-12-05T10:50:00.000Z"
    }
  ],
  teams: [
    {
      id: "team_speed",
      name: "木飞剑速攻（示例）",
      modes: ["RTA", "GVG"],
      size: 4,
      slots: [
        { heroId: "hero_diene", role: "拉条手", actionOrder: 1 },
        { heroId: "hero_iseria", role: "破甲 / 驱散手", actionOrder: 2 },
        { heroId: "hero_angelica", role: "保护 / 复活位", actionOrder: 3 },
        { heroId: "hero_vildred", role: "主C / 收尾", actionOrder: 4 }
      ],
      speedChain: ["hero_diene", "hero_iseria", "hero_angelica", "hero_vildred"],
      speedNotes: "示例：1速拉条 > 2速破甲 > 3速保护 > 4速主C；实际速度线见下方配装门槛。",
      synergies: "示例：迪埃妮先手拉条并提供护盾，伊赛丽亚接破甲与驱散，维德瑞负责追加回合与灭亡收尾；安洁莉卡兜底复活。",
      weaknesses: "示例：缺少明确的反击惩罚与禁被动，遇到反击 + 夹击体系时需要靠 BP 或神器补足；一速被超车时容错会下降。",
      builds: [
        {
          id: "build_team_speed_rta",
          name: "RTA 抢速方案",
          modes: ["RTA"],
          sets: [
            { setId: "set_speed", name: "速度套", pieces: 4, bonus: "4 件套：速度提升 25%。", value: "速度 +25%" },
            { setId: "set_crit", name: "暴击套", pieces: 2, bonus: "2 件套：暴击率提升 12%。", value: "暴击率 +12%" }
          ],
          thresholds: {
            speedLine: 250,
            effectHit: 150,
            critRate: 100,
            hpMin: 11000,
            defMin: 900,
            other: "输出位优先保证满暴击"
          },
          artifacts: [
            { name: "示例神器·先手号角", reason: "示例：提高首回合主动权；请替换为你实际使用的神器。" }
          ],
          notes: "示例配装：请按角色基础速度、装备副词条和当前版本效果调整。"
        },
        {
          id: "build_team_speed_gvg",
          name: "GVG 后手反打方案",
          modes: ["GVG"],
          sets: [
            { setId: "set_hp", name: "生命套", pieces: 2, bonus: "2 件套：生命值提升 15%。", value: "生命值 +15%" },
            { setId: "set_def", name: "防御套", pieces: 2, bonus: "2 件套：防御力提升 15%。", value: "防御力 +15%" },
            { setId: "set_immune", name: "免疫套", pieces: 2, bonus: "2 件套：战斗开始时获得 1 回合免疫。", value: "首回合免疫" }
          ],
          thresholds: {
            speedLine: 200,
            effectHit: 120,
            critRate: 85,
            hpMin: 14000,
            defMin: 1300,
            other: ""
          },
          artifacts: [
            { name: "示例神器·后手护符", reason: "示例：提高后手生存与反打空间；请替换为实际神器。" }
          ],
          notes: "示例方案：适合不能稳定抢一速时的 GVG 阵容。"
        }
      ],
      patchVersion: "示例版本",
      lastVerified: "2026-12-10",
      status: "current",
      createdAt: "2026-11-20T08:00:00.000Z",
      updatedAt: "2026-12-10T09:30:00.000Z"
    },
    {
      id: "team_steady",
      name: "三保一续航（示例）",
      modes: ["GVG", "PVE"],
      size: 3,
      slots: [
        { heroId: "hero_iseria", role: "破甲 / 辅助", actionOrder: 1 },
        { heroId: "hero_angelica", role: "保护 / 治疗", actionOrder: 2 },
        { heroId: "hero_vildred", role: "主C", actionOrder: 3 }
      ],
      speedChain: ["hero_iseria", "hero_angelica", "hero_vildred"],
      speedNotes: "示例：破甲先手，保护位跟进，主C收尾。",
      synergies: "示例：伊赛丽亚负责破甲与驱散，安洁莉卡提供保护与复活，维德瑞负责主要伤害与灭亡。",
      weaknesses: "示例：没有拉条位，速度线偏低；缺少反击惩罚，面对反击队时需要换入针对位。",
      builds: [
        {
          id: "build_team_steady_gvg",
          name: "GVG 三保一方案",
          modes: ["GVG", "PVE"],
          sets: [
            { setId: "set_speed", name: "速度套", pieces: 4, bonus: "4 件套：速度提升 25%。", value: "速度 +25%" },
            { setId: "set_hit", name: "命中套", pieces: 2, bonus: "2 件套：效果命中提升 20%。", value: "效果命中 +20%" }
          ],
          thresholds: {
            speedLine: 210,
            effectHit: 150,
            critRate: 80,
            hpMin: 13000,
            defMin: 1200,
            other: ""
          },
          artifacts: [
            { name: "示例神器·破甲增益", reason: "示例：强化破甲后的击杀效率；请替换为实际神器。" }
          ],
          notes: "示例方案：3 人队，适用于 GVG 与常规 PVE。"
        }
      ],
      patchVersion: "示例版本",
      lastVerified: "2026-11-28",
      status: "pending",
      createdAt: "2026-11-18T08:00:00.000Z",
      updatedAt: "2026-11-28T10:00:00.000Z"
    }
  ],
  counters: [
    {
      id: "counter_revive_counter",
      title: "禁被动 + 灭亡拆反击复活",
      threatTags: ["反击+夹击", "复活+不死"],
      enemyExamples: ["蕾姆", "律荷", "光之天使安洁莉卡"],
      counterTeamIds: ["team_speed", "team_steady"],
      keyCards: ["禁被动", "灭亡效果", "驱散", "优先击杀复活位"],
      judgment: "敌方同时具备反击与复活时，优先用禁被动 + 灭亡处理核心，不要拖入持久战。",
      bpNotes: "1. 先确认敌方反击 / 夹击触发器与复活位。\n2. 保留禁被动、灭亡与驱散手段。\n3. 能抢一速时直接压制复活位；不能抢速时先用免疫 / 护盾过渡。",
      patchVersion: "示例版本",
      lastVerified: "2026-12-10",
      status: "current",
      createdAt: "2026-11-25T08:00:00.000Z",
      updatedAt: "2026-12-10T09:40:00.000Z"
    },
    {
      id: "counter_speed",
      title: "抢速压制高速核爆",
      threatTags: ["高速核爆", "免疫+护盾"],
      enemyExamples: ["执行官维德瑞", "迪埃妮"],
      counterTeamIds: ["team_speed"],
      keyCards: ["一速拉条", "免疫/护盾", "驱散"],
      judgment: "敌方一速预估高于我方时，必须带免疫 / 护盾或后手反打位，否则不要硬拼速度。",
      bpNotes: "1. BP 阶段先确认敌方一速与拉条位。\n2. 我方没有速度优势时，补免疫 / 护盾或能后手反打的保护位。\n3. 对手有护盾阵容时，保留驱散手段再进入输出回合。",
      patchVersion: "示例版本",
      lastVerified: "2026-11-28",
      status: "pending",
      createdAt: "2026-11-24T08:00:00.000Z",
      updatedAt: "2026-11-28T11:00:00.000Z"
    }
  ],
  rankings: {
    overall: {
      t0: ["hero_iseria", "hero_angelica"],
      t05: ["hero_diene"],
      t1: ["hero_vildred"],
      t2: [],
      t3: []
    },
    pve: {
      t0: ["hero_vildred"],
      t05: ["hero_iseria"],
      t1: ["hero_diene", "hero_angelica"],
      t2: [],
      t3: []
    },
    gvg: {
      t0: ["hero_angelica", "hero_diene"],
      t05: ["hero_iseria"],
      t1: ["hero_vildred"],
      t2: [],
      t3: []
    },
    rta: {
      t0: ["hero_iseria"],
      t05: ["hero_diene", "hero_vildred"],
      t1: ["hero_angelica"],
      t2: [],
      t3: []
    },
    arena: {
      t0: ["hero_vildred", "hero_iseria"],
      t05: ["hero_diene"],
      t1: ["hero_angelica"],
      t2: [],
      t3: []
    }
  }
};
