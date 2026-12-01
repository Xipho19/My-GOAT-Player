(function () {
  'use strict';

  const screen = document.getElementById('game-screen');

  function resetScrollPosition() {
    const reset = () => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      if (screen) screen.scrollTop = 0;
      if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
      if (document.documentElement) document.documentElement.scrollTop = 0;
      if (document.body) document.body.scrollTop = 0;
      window.scrollTo(0, 0);
    };
    reset();
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(reset);
    else setTimeout(reset, 0);
    // 部分移动端 WebView 会在点击/焦点处理后恢复旧滚动位置，延迟再校正几次。
    [60, 220, 420, 800, 1200].forEach(delay => setTimeout(reset, delay));
  }
  const ATTRIBUTE_DEFS = [
    { key: 'three', label: '三分', body: '射击手', fields: ['空位三分投篮'] },
    { key: 'mid', label: '中投', body: '肩部', fields: ['空位中投'] },
    { key: 'finish', label: '终结', body: '大腿', fields: ['切入上篮', '切入扣篮'], average: true },
    { key: 'dribble', label: '运球', body: '前臂', fields: ['控球'] },
    { key: 'play', label: '组织', body: '副手', fields: ['传球准确性', '传球智商', '传球视野'], average: true },
    { key: 'defense', label: '防守', body: '肩膀', fields: ['外线防守', '内线防守', '防守稳定性'], average: true },
    { key: 'rebound', label: '篮板', body: '核心', fields: ['进攻篮板', '防守篮板'], average: true },
    { key: 'speed', label: '速度', body: '腿部', fields: ['速度', '加速能力', '运球速度'], average: true },
    { key: 'clutch', label: '关键', body: '头部', fields: ['进攻稳定性'] },
    { key: 'frame', label: '身材', body: '身高', fields: ['身高 · cm', '身高·cm', '身高'] }
  ];

  const TEAM_LOGOS = {
    '76人': 'assets/logos/76ers.png', '公牛': 'assets/logos/bulls.png', '凯尔特人': 'assets/logos/celtics.png',
    '勇士': 'assets/logos/warriors.png', '国王': 'assets/logos/kings.png', '太阳': 'assets/logos/suns.png',
    '奇才': 'assets/logos/wizards.png', '尼克斯': 'assets/logos/knicks.png', '开拓者': 'assets/logos/trail-blazers.png',
    '快船': 'assets/logos/clippers.png', '掘金': 'assets/logos/nuggets.png', '森林狼': 'assets/logos/timberwolves.png',
    '步行者': 'assets/logos/pacers.png', '活塞': 'assets/logos/pistons.png', '湖人': 'assets/logos/lakers.png',
    '火箭': 'assets/logos/rockets.png', '灰熊': 'assets/logos/grizzlies.png', '热火': 'assets/logos/heat.png',
    '爵士': 'assets/logos/jazz.png', '独行侠': 'assets/logos/mavericks.png', '猛龙': 'assets/logos/raptors.png',
    '篮网': 'assets/logos/nets.png', '老鹰': 'assets/logos/hawks.png', '雄鹿': 'assets/logos/bucks.png',
    '雷霆': 'assets/logos/thunder.png', '马刺': 'assets/logos/spurs.png', '骑士': 'assets/logos/cavaliers.png',
    '魔术': 'assets/logos/magic.png', '鹈鹕': 'assets/logos/pelicans.png', '黄蜂': 'assets/logos/hornets.png'
  };
  const teamLogo = name => TEAM_LOGOS[name] || '';
  const logoImg = (name, className = 'team-logo', alt = '') => TEAM_LOGOS[name] ? `<img class="${className}" src="${TEAM_LOGOS[name]}" alt="${alt}">` : '';
  const TEAM_COLORS = {
    '76人': '#006bb6', '公牛': '#ce1141', '凯尔特人': '#007a33', '勇士': '#1d428a',
    '国王': '#5a2d81', '太阳': '#1d1160', '奇才': '#002b5c', '尼克斯': '#006bb6',
    '开拓者': '#e03a3e', '快船': '#c8102e', '掘金': '#0e2240', '森林狼': '#0c2340',
    '步行者': '#002d62', '活塞': '#c8102e', '湖人': '#552583', '火箭': '#ce1141',
    '灰熊': '#5d76a9', '热火': '#98002e', '爵士': '#002b5c', '独行侠': '#00538c',
    '猛龙': '#ce1141', '篮网': '#3b4a63', '老鹰': '#e03a3e', '雄鹿': '#0b6b3a',
    '雷霆': '#007ac1', '马刺': '#c4ced4', '骑士': '#860038', '魔术': '#0077c0',
    '鹈鹕': '#0c2340', '黄蜂': '#1d1160'
  };
  let matchCanvas = null;
  let matchEngine = null;

  const HISTORY_SERIES = [
    { year: '2011-12', loser: '雷霆', winner: '热火', loserPlayers: [['控球后卫', '拉塞尔·威斯布鲁克', 88], ['得分后卫', '萨博·塞弗罗萨', 76], ['小前锋', '凯文·杜兰特', 96], ['大前锋', '赛尔吉·伊巴卡', 87], ['中锋', '肯德里克·帕金斯', 77]], winnerPlayers: [['控球后卫', '马里奥·查尔莫斯', 70], ['得分后卫', '德维恩·韦德', 96], ['小前锋', '勒布朗·詹姆斯', 98], ['大前锋', '克里斯·波什', 88], ['中锋', '乔尔·安东尼', 72]] },
    { year: '2015-16', loser: '勇士', winner: '骑士', loserPlayers: [['控球后卫', '斯蒂芬·库里', 97], ['得分后卫', '克莱·汤普森', 91], ['小前锋', '哈里森·巴恩斯', 79], ['大前锋', '德雷蒙德·格林', 89], ['中锋', '安德鲁·博古特', 78]], winnerPlayers: [['控球后卫', '凯里·欧文', 87], ['得分后卫', 'J.R.·史密斯', 76], ['小前锋', '勒布朗·詹姆斯', 94], ['大前锋', '凯文·乐福', 83], ['中锋', '特里斯坦·汤普森', 77]] },
    { year: '2017-18', loser: '骑士', winner: '勇士', loserPlayers: [['控球后卫', '乔治·希尔', 76], ['得分后卫', 'J.R.·史密斯', 75], ['小前锋', '勒布朗·詹姆斯', 97], ['大前锋', '凯文·乐福', 87], ['中锋', '特里斯坦·汤普森', 78]], winnerPlayers: [['控球后卫', '斯蒂芬·库里', 94], ['得分后卫', '克莱·汤普森', 90], ['小前锋', '凯文·杜兰特', 96], ['大前锋', '德雷蒙德·格林', 88], ['中锋', '扎扎·帕楚里亚', 74]] },
    { year: '2024-25', loser: '步行者', winner: '雷霆', loserPlayers: [['控球后卫', '泰瑞斯·哈利伯顿', 90], ['得分后卫', '安德鲁·内姆布哈德', 81], ['小前锋', '阿隆·内史密斯', 81], ['大前锋', '帕斯卡尔·西亚卡姆', 88], ['中锋', '迈尔斯·特纳', 84]], winnerPlayers: [['控球后卫', '谢伊·吉尔杰斯·亚历山大', 97], ['得分后卫', '吕冈茨·多尔特', 81], ['小前锋', '杰伦·威廉姆斯', 89], ['大前锋', '切特·霍姆格伦', 88], ['中锋', '以赛亚·哈尔滕施泰因', 83]] },
    {
      id: '2021-ECSF-BKN-MIL', year: '2021-22', label: '2021 东部半决赛 G7', roundLabel: '2021 东部半决赛 G7 · 篮网 vs 雄鹿',
      loser: '篮网', winner: '雄鹿', storyId: '2021-ECSF-BKN-MIL',
      moment: { period: '第4节', time: '12:00', gameSeconds: 720, loserScore: 81, winnerScore: 82, note: '杜兰特48分把比赛拖入加时，但常规时间最后一投脚尖踩线；加时雄鹿6-2取胜。' },
      loserPlayers: [
        ['控球后卫', '詹姆斯·哈登', 92, { three: 85, mid: 82, finish: 88, dribble: 97, play: 87, defense: 66, rebound: 57, speed: 87, clutch: 98, frame: 196 }],
        ['得分后卫', '布鲁斯·布朗', 77, { three: 77, mid: 76, finish: 75, dribble: 77, play: 65, defense: 67, rebound: 60, speed: 76, clutch: 70, frame: 193 }],
        ['小前锋', '凯文·杜兰特', 96, { three: 88, mid: 98, finish: 90, dribble: 92, play: 80, defense: 79, rebound: 60, speed: 80, clutch: 98, frame: 208 }],
        ['大前锋', '乔·哈里斯', 76, { three: 90, mid: 80, finish: 56, dribble: 73, play: 58, defense: 52, rebound: 43, speed: 68, clutch: 70, frame: 198 }],
        ['中锋', '布雷克·格里芬', 76, { three: 65, mid: 45, finish: 74, dribble: 77, play: 70, defense: 62, rebound: 66, speed: 68, clutch: 45, frame: 206 }]
      ],
      winnerPlayers: [
        ['控球后卫', '朱·霍勒迪', 85, { three: 85, mid: 95, finish: 72, dribble: 86, play: 76, defense: 78, rebound: 46, speed: 79, clutch: 80, frame: 193 }],
        ['得分后卫', '克里斯·米德尔顿', 86, { three: 81, mid: 86, finish: 75, dribble: 77, play: 73, defense: 81, rebound: 49, speed: 71, clutch: 80, frame: 201 }],
        ['小前锋', 'PJ·塔克', 76, { three: 85, mid: 74, finish: 58, dribble: 65, play: 60, defense: 79, rebound: 59, speed: 57, clutch: 55, frame: 196 }],
        ['大前锋', '扬尼斯·阿德托昆博', 97, { three: 72, mid: 84, finish: 95, dribble: 87, play: 85, defense: 94, rebound: 75, speed: 86, clutch: 98, frame: 211 }],
        ['中锋', '布鲁克·洛佩兹', 78, { three: 76, mid: 83, finish: 68, dribble: 35, play: 48, defense: 74, rebound: 57, speed: 25, clutch: 50, frame: 213 }]
      ]
    },
    {
      id: '2021-ECSF-PHI-ATL', year: '2021-22', label: '2021 东部半决赛 G7', roundLabel: '2021 东部半决赛 G7 · 76人 vs 老鹰',
      loser: '76人', winner: '老鹰', storyId: '2021-ECSF-PHI-ATL',
      moment: { period: '第4节', time: '12:00', gameSeconds: 720, loserScore: 71, winnerScore: 76, note: '赫尔特27分，西蒙斯全场5分；76人主场抢七出局。' },
      loserPlayers: [
        ['控球后卫', '本·西蒙斯', 84, { three: 58, mid: 46, finish: 88, dribble: 86, play: 81, defense: 85, rebound: 62, speed: 89, clutch: 85, frame: 211 }],
        ['得分后卫', '塞斯·库里', 78, { three: 86, mid: 96, finish: 61, dribble: 78, play: 71, defense: 39, rebound: 39, speed: 78, clutch: 85, frame: 188 }],
        ['小前锋', '富尔坎·科尔克马兹', 73, { three: 72, mid: 70, finish: 75, dribble: 73, play: 57, defense: 50, rebound: 44, speed: 68, clutch: 75, frame: 201 }],
        ['大前锋', '托拜厄斯·哈里斯', 83, { three: 79, mid: 88, finish: 78, dribble: 79, play: 74, defense: 59, rebound: 56, speed: 63, clutch: 90, frame: 203 }],
        ['中锋', '乔尔·恩比德', 96, { three: 81, mid: 86, finish: 84, dribble: 57, play: 62, defense: 85, rebound: 82, speed: 66, clutch: 98, frame: 213 }]
      ],
      winnerPlayers: [
        ['控球后卫', '特雷·杨', 90, { three: 86, mid: 97, finish: 60, dribble: 93, play: 89, defense: 39, rebound: 42, speed: 84, clutch: 98, frame: 185 }],
        ['得分后卫', '博格丹·博格达诺维奇', 80, { three: 80, mid: 90, finish: 72, dribble: 79, play: 71, defense: 55, rebound: 45, speed: 74, clutch: 90, frame: 198 }],
        ['小前锋', '凯文·赫尔特', 76, { three: 81, mid: 89, finish: 69, dribble: 76, play: 67, defense: 48, rebound: 43, speed: 78, clutch: 85, frame: 201 }],
        ['大前锋', '约翰·科林斯', 83, { three: 80, mid: 74, finish: 88, dribble: 60, play: 47, defense: 61, rebound: 68, speed: 62, clutch: 95, frame: 206 }],
        ['中锋', '克林特·卡佩拉', 85, { three: 25, mid: 60, finish: 80, dribble: 48, play: 34, defense: 75, rebound: 92, speed: 48, clutch: 75, frame: 208 }]
      ]
    },
    {
      id: '2023-REG-LAL-BOS', year: '2022-23', label: '2023 常规赛', roundLabel: '2023 常规赛 · 湖人 vs 凯尔特人',
      loser: '湖人', winner: '凯尔特人', storyId: '2023-REG-LAL-BOS',
      moment: { period: '第4节', time: '12:00', gameSeconds: 720, loserScore: 81, winnerScore: 81, note: '詹姆斯41分；常规时间最后一攻被塔图姆打手未吹，湖人加时落败。' },
      loserPlayers: [
        ['控球后卫', '丹尼斯·施罗德', 77, { three: 76, mid: 79, finish: 63, dribble: 86, play: 77, defense: 56, rebound: 36, speed: 85, clutch: 65, frame: 185 }],
        ['得分后卫', '帕特里克·贝弗利', 76, { three: 76, mid: 44, finish: 58, dribble: 78, play: 67, defense: 85, rebound: 47, speed: 76, clutch: 40, frame: 185 }],
        ['小前锋', '特洛伊·布朗', 73, { three: 81, mid: 74, finish: 70, dribble: 77, play: 61, defense: 58, rebound: 52, speed: 67, clutch: 55, frame: 198 }],
        ['大前锋', '勒布朗·詹姆斯', 97, { three: 73, mid: 85, finish: 97, dribble: 87, play: 90, defense: 79, rebound: 76, speed: 86, clutch: 98, frame: 206 }],
        ['中锋', '托马斯·布莱恩特', 76, { three: 80, mid: 85, finish: 69, dribble: 53, play: 37, defense: 51, rebound: 76, speed: 57, clutch: 80, frame: 208 }]
      ],
      winnerPlayers: [
        ['控球后卫', '德里克·怀特', 80, { three: 81, mid: 79, finish: 65, dribble: 86, play: 79, defense: 62, rebound: 45, speed: 89, clutch: 80, frame: 193 }],
        ['得分后卫', '杰伦·布朗', 90, { three: 83, mid: 92, finish: 92, dribble: 86, play: 75, defense: 81, rebound: 55, speed: 78, clutch: 98, frame: 198 }],
        ['小前锋', '杰森·塔图姆', 95, { three: 87, mid: 90, finish: 92, dribble: 86, play: 78, defense: 85, rebound: 78, speed: 81, clutch: 98, frame: 203 }],
        ['大前锋', '格兰特·威廉姆斯', 76, { three: 84, mid: 64, finish: 69, dribble: 66, play: 59, defense: 64, rebound: 55, speed: 57, clutch: 60, frame: 198 }],
        ['中锋', '艾尔·霍福德', 80, { three: 87, mid: 86, finish: 65, dribble: 50, play: 71, defense: 78, rebound: 58, speed: 45, clutch: 65, frame: 206 }]
      ]
    },
    {
      id: '2022-ECF-MIA-BOS', year: '2021-22', label: '2022 东部决赛 G7', roundLabel: '2022 东部决赛 G7 · 热火 vs 凯尔特人',
      loser: '热火', winner: '凯尔特人', storyId: '2022-ECF-MIA-BOS',
      moment: { period: '第4节', time: '12:00', gameSeconds: 720, loserScore: 75, winnerScore: 82, note: '巴特勒35分；最后16秒干拔三分不中，热火96-100出局。' },
      loserPlayers: [
        ['控球后卫', '凯尔·洛瑞', 82, { three: 80, mid: 87, finish: 53, dribble: 86, play: 79, defense: 80, rebound: 46, speed: 84, clutch: 60, frame: 183 }],
        ['得分后卫', '马克斯·斯特鲁斯', 75, { three: 83, mid: 76, finish: 67, dribble: 69, play: 58, defense: 46, rebound: 45, speed: 75, clutch: 85, frame: 196 }],
        ['小前锋', '吉米·巴特勒', 92, { three: 72, mid: 84, finish: 86, dribble: 86, play: 81, defense: 85, rebound: 58, speed: 83, clutch: 95, frame: 201 }],
        ['大前锋', 'PJ·塔克', 76, { three: 85, mid: 74, finish: 58, dribble: 65, play: 60, defense: 79, rebound: 59, speed: 57, clutch: 55, frame: 196 }],
        ['中锋', '巴姆·阿德巴约', 87, { three: 69, mid: 72, finish: 81, dribble: 69, play: 70, defense: 87, rebound: 79, speed: 71, clutch: 80, frame: 206 }]
      ],
      winnerPlayers: [
        ['控球后卫', '马库斯·斯玛特', 79, { three: 75, mid: 53, finish: 62, dribble: 74, play: 63, defense: 87, rebound: 43, speed: 77, clutch: 30, frame: 193 }],
        ['得分后卫', '杰伦·布朗', 90, { three: 83, mid: 92, finish: 92, dribble: 86, play: 75, defense: 81, rebound: 55, speed: 78, clutch: 98, frame: 198 }],
        ['小前锋', '杰森·塔图姆', 95, { three: 87, mid: 90, finish: 92, dribble: 86, play: 78, defense: 85, rebound: 78, speed: 81, clutch: 98, frame: 203 }],
        ['大前锋', '艾尔·霍福德', 80, { three: 87, mid: 86, finish: 65, dribble: 50, play: 71, defense: 78, rebound: 58, speed: 45, clutch: 65, frame: 206 }],
        ['中锋', '罗伯特·威廉姆斯三世', 82, { three: 25, mid: 69, finish: 79, dribble: 48, play: 53, defense: 59, rebound: 84, speed: 57, clutch: 85, frame: 206 }]
      ]
    },
    {
      id: '2022-WCSF-PHX-DAL', year: '2021-22', label: '2022 西部半决赛 G7', roundLabel: '2022 西部半决赛 G7 · 太阳 vs 独行侠',
      loser: '太阳', winner: '独行侠', storyId: '2022-WCSF-PHX-DAL',
      moment: { period: '第3节', time: '12:00', gameSeconds: 1440, loserScore: 27, winnerScore: 57, note: '太阳64胜联盟第一；半场27-57落后30分，最终90-123惨败。' },
      loserPlayers: [
        ['控球后卫', '克里斯·保罗', 90, { three: 76, mid: 97, finish: 58, dribble: 93, play: 94, defense: 79, rebound: 44, speed: 80, clutch: 75, frame: 183 }],
        ['得分后卫', '德文·布克', 91, { three: 87, mid: 96, finish: 82, dribble: 87, play: 81, defense: 59, rebound: 47, speed: 78, clutch: 98, frame: 196 }],
        ['小前锋', '米卡尔·布里奇斯', 83, { three: 81, mid: 73, finish: 75, dribble: 79, play: 67, defense: 79, rebound: 45, speed: 77, clutch: 95, frame: 198 }],
        ['大前锋', '杰·克劳德', 76, { three: 78, mid: 87, finish: 69, dribble: 75, play: 61, defense: 74, rebound: 52, speed: 68, clutch: 50, frame: 198 }],
        ['中锋', '德安德烈·艾顿', 86, { three: 70, mid: 81, finish: 75, dribble: 61, play: 52, defense: 64, rebound: 79, speed: 65, clutch: 95, frame: 211 }]
      ],
      winnerPlayers: [
        ['控球后卫', '卢卡·东契奇', 95, { three: 86, mid: 87, finish: 85, dribble: 94, play: 93, defense: 62, rebound: 71, speed: 83, clutch: 98, frame: 201 }],
        ['得分后卫', '杰伦·布伦森', 81, { three: 81, mid: 93, finish: 67, dribble: 86, play: 81, defense: 53, rebound: 44, speed: 82, clutch: 80, frame: 185 }],
        ['小前锋', '雷吉·布洛克', 74, { three: 78, mid: 91, finish: 61, dribble: 71, play: 59, defense: 55, rebound: 45, speed: 62, clutch: 70, frame: 198 }],
        ['大前锋', '多里安·芬尼-史密斯', 78, { three: 82, mid: 71, finish: 81, dribble: 60, play: 54, defense: 74, rebound: 52, speed: 59, clutch: 90, frame: 201 }],
        ['中锋', '德怀特·鲍威尔', 78, { three: 80, mid: 65, finish: 68, dribble: 60, play: 51, defense: 61, rebound: 67, speed: 54, clutch: 85, frame: 208 }]
      ]
    }
  ];

  const HISTORY_MOMENTS = {
    '2011-12': { period: '第4节', time: '5:00', loserScore: 88, winnerScore: 91, note: '雷霆与热火进入第四节最后5分钟；最后13秒热火仅领先3分，G4的赛点走势就在这一段发生。' },
    '2015-16': { period: '第4节', time: '5:00', loserScore: 83, winnerScore: 87, note: '抢七大战从第四节最后5分钟打到终场。历史背景：勇士主场，双方胶着，最终仅差4分，73胜球队遭逆转。' },
    '2017-18': { period: '第4节', time: '5:00', loserScore: 107, winnerScore: 107, note: '总决赛G1从第四节最后5分钟打到终场。历史背景：最后4.7秒107平，JR抢到篮板后犹豫，骑士在加时失利。' },
    '2024-25': { period: '第3节', time: '12:00', loserScore: 48, winnerScore: 47, note: '总决赛G7，步行者半场48比47领先，模拟完整第三节和第四节直到终场。历史背景：雷霆在第三节打出34比20。' }
  };

  const state = { page: 'start', mode: 'career', players: [], current: null, locked: {}, round: 0, drawCount: 0, replaceMode: false, spinning: false, wheelTimer: 0, loadTimers: [], historyTimer: 0, timelineFocusTimer: 0, timelineFocusLock: false, series: null, picked: null, customName: '', identity: '', career: null, careerPhase: '', pendingCareerSeason: null, playoffState: null, playoffLive: null, league: null, draftTeam: '', seasonIndex: 0, timelinePlaybackDone: false };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const num = value => { const match = String(value ?? '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/); return match ? Number(match[0]) : null; };
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const clearTimers = () => { state.introCleanup?.(); state.introCleanup = null; if (state.wheelTimer) clearTimeout(state.wheelTimer); if (state.historyTimer) clearTimeout(state.historyTimer); if (state.timelineFocusTimer) clearTimeout(state.timelineFocusTimer); if (state.playoffLive?.timer) clearTimeout(state.playoffLive.timer); if (state.playoffLive) state.playoffLive.timer = 0; state.wheelTimer = 0; state.historyTimer = 0; state.timelineFocusTimer = 0; state.timelineFocusLock = false; state.loadTimers.forEach(clearTimeout); state.loadTimers = []; };
  const overallOf = player => num(player['能力'] ?? player.overall ?? 0) ?? 0;
  const teamLabel = (value, fallback = '选秀待定') => { const team = String(value ?? '').trim(); return team && team !== '自由球员' ? team : fallback; };
  const heightScore = cm => clamp(Math.round(((cm - 160) / 66) * 100), 0, 100);
  const positionForHeight = cm => {
    const height = Number(cm) || 198;
    if (height >= 208) return 'C/PF';
    if (height >= 206) return 'PF/C';
    if (height >= 203) return 'SF/PF';
    if (height >= 198) return 'SG/SF';
    if (height >= 185) return 'PG/SG';
    return 'PG';
  };
  const attributeGrade = (key, score) => key === 'frame' ? '' : score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 60 ? 'C' : 'D';

  // ---- League finances: 2026-27 salary cap model ----
  const LEAGUE_LEDGER_VERSION = 2;
  const SALARY_CAP = 164.961;
  const TAX_LINE = 200.428;
  const FIRST_APRON = 209.015;
  const SECOND_APRON = 221.686;
  const MIN_SALARY = 1.358;
  const MAX_SALARY = 62.0;
  const SALARY_TIERS = [
    [97, 60], [94, 52], [91, 45], [88, 37], [85, 30], [82, 24],
    [79, 18], [76, 14], [73, 10], [70, 6.5], [67, 4], [0, 2.2]
  ];
  const CAP_STATUS_LABELS = {
    'under-cap': '有薪资空间',
    'over-cap': '超帽',
    'tax': '超奢侈税线',
    'first-apron': '第一土豪线以上',
    'second-apron': '第二土豪线以上'
  };

  const hashText = text => {
    let hash = 2166136261;
    const source = String(text ?? '');
    for (let index = 0; index < source.length; index += 1) {
      hash ^= source.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  };
  const seededFloat = (seed, salt = 0) => {
    let value = (seed ^ Math.imul(salt + 1, 0x9E3779B1)) >>> 0;
    value ^= value >>> 16;
    value = Math.imul(value, 0x7FEB352D);
    value ^= value >>> 15;
    value = Math.imul(value, 0x846CA68B);
    value ^= value >>> 16;
    return (value >>> 0) / 4294967296;
  };
  const roundSalary = value => Math.round(value * 10) / 10;

  function baseMarketSalary(overall) {
    const ovr = clamp(Number(overall) || 0, 0, 99);
    for (const [threshold, salary] of SALARY_TIERS) if (ovr >= threshold) return salary;
    return MIN_SALARY;
  }

  function marketSalaryFor(overall, age = 27, potential = overall) {
    const ovr = clamp(Number(overall) || 0, 0, 99);
    const years = Number(age) || 27;
    const ageFactor = years <= 23 ? .88 : years <= 27 ? 1 : years <= 31 ? 1.05 : years <= 34 ? .92 : .78;
    return clamp(roundSalary(baseMarketSalary(ovr) * ageFactor), MIN_SALARY, MAX_SALARY);
  }

  function generatedAge(overall, potential, seed) {
    const ovr = Number(overall) || 70;
    const pot = Number(potential) || ovr;
    const roll = seededFloat(seed, 11);
    if (pot - ovr >= 8 && ovr < 82) return 20 + Math.floor(roll * 4);
    if (ovr >= 90) return 25 + Math.floor(roll * 8);
    if (ovr >= 82) return 24 + Math.floor(roll * 9);
    return 23 + Math.floor(roll * 12);
  }

  function ledgerPlayerId(player) { return String(player?.id || player?.name || ''); }

  function targetPayrollFor(teamName) {
    const strength = teamStrengthValue(teamName);
    const seed = hashText(`${canonicalTeamName(teamName)}|payroll|${LEAGUE_LEDGER_VERSION}`);
    return clamp(155 + (strength - 72) * 5 + (seededFloat(seed, 31) * 8 - 4), 150, 235);
  }

  function normalizeTeamLedger(teamName) {
    const ledger = state.league;
    if (!ledger?.players) return;
    const team = canonicalTeamName(teamName);
    const metas = Object.values(ledger.players)
      .filter(meta => canonicalTeamName(meta.team) === team)
      .sort((a, b) => b.ovr - a.ovr || b.salary - a.salary);
    if (!metas.length) return;
    const user = (state.career && canonicalTeamName(state.career.team) === team) ? userCapPlayer() : null;
    const others = metas.slice(0, user ? 14 : 15);
    const fixed = user ? Number(user.salary) || 0 : 0;
    const target = Math.max(targetPayrollFor(team), fixed + others.length * MIN_SALARY);
    const remaining = Math.max(0, target - fixed);
    const weights = others.map(meta => Math.pow(Math.max(1, meta.ovr - 55), 2));
    const weightSum = weights.reduce((sum, weight) => sum + weight, 0) || 1;
    const salaries = weights.map(weight => clamp(remaining * weight / weightSum, MIN_SALARY, MAX_SALARY));
    let total = salaries.reduce((sum, salary) => sum + salary, 0);
    let diff = roundSalary(remaining - total);
    if (diff !== 0 && salaries.length) {
      const top = salaries.indexOf(Math.max(...salaries));
      salaries[top] = clamp(roundSalary(salaries[top] + diff), MIN_SALARY, MAX_SALARY);
      total = salaries.reduce((sum, salary) => sum + salary, 0);
      diff = roundSalary(remaining - total);
      if (diff !== 0) {
        const index = salaries.findIndex(salary => salary > MIN_SALARY && salary < MAX_SALARY);
        if (index >= 0) salaries[index] = clamp(roundSalary(salaries[index] + diff), MIN_SALARY, MAX_SALARY);
      }
    }
    others.forEach((meta, index) => { meta.salary = roundSalary(salaries[index]); });
    metas.slice(others.length).forEach(meta => {
      meta.salary = clamp(roundSalary(marketSalaryFor(meta.ovr, meta.age, meta.potential) * .4), MIN_SALARY, 4);
    });
  }

  function buildLeagueLedger() {
    const ledger = { version: LEAGUE_LEDGER_VERSION, players: {} };
    (state.players || []).forEach(player => {
      const id = ledgerPlayerId(player);
      if (!id) return;
      const ovr = overallOf(player);
      const potential = num(player['潜力']) || ovr;
      const seed = hashText(`${id}|${player.name}|${player.team}`);
      const age = generatedAge(ovr, potential, seed);
      const salary = marketSalaryFor(ovr, age, potential);
      const years = 1 + Math.floor(seededFloat(seed, 21) * 4);
      ledger.players[id] = { id, name: player.name, ovr, potential, age, salary, years, team: canonicalTeamName(player.team) };
    });
    state.league = ledger;
    const teams = [...new Set(Object.values(ledger.players).map(meta => canonicalTeamName(meta.team)))];
    teams.forEach(team => normalizeTeamLedger(team));
    ledger.userTeam = state.career ? canonicalTeamName(state.career.team) : null;
    return ledger;
  }

  function applyLeagueLedger() {
    const ledger = state.league;
    if (!ledger?.players) return;
    (state.players || []).forEach(player => {
      const meta = ledger.players[ledgerPlayerId(player)];
      if (!meta) return;
      if (meta.team) player.team = meta.team;
      meta.name = player.name;
      meta.ovr = overallOf(player);
      meta.potential = num(player['潜力']) || meta.ovr;
    });
  }

  function ensureLeagueLedger() {
    if (!state.league || state.league.version !== LEAGUE_LEDGER_VERSION || !state.league.players) {
      state.league = buildLeagueLedger();
    }
    applyLeagueLedger();
    return state.league;
  }

  function canonicalTeamName(name) { return window.SeasonSim?.teamByName?.(name)?.name || String(name || ''); }
  function teamDisplayName(name) { return window.SeasonSim?.teamByName?.(name)?.displayName || canonicalTeamName(name); }
  function playerPositionCode(position) { return String(position || '').split('/')[0].trim().toUpperCase(); }

  function refreshUserContract() {
    const career = state.career;
    if (!career) return;
    const market = marketSalaryFor(career.overall, career.age, career.overall);
    if (!career.contract) career.contract = { years: 1, role: '球员', salary: market };
    career.contract.salary = market;
    career.contract.marketValue = market;
  }

  function userCapPlayer() {
    const career = state.career;
    if (!career) return null;
    const salary = Number(career.contract?.salary) || marketSalaryFor(career.overall, career.age, career.overall);
    return {
      id: '__user__', name: career.name, team: canonicalTeamName(career.team),
      ovr: career.overall, potential: career.overall, age: career.age,
      salary, years: career.contract?.years || 0,
      position: career.position || career.role, isUser: true
    };
  }

  function teamCapRoster(teamName) {
    const team = canonicalTeamName(teamName);
    const roster = [];
    (state.players || []).forEach(player => {
      if (canonicalTeamName(player.team) !== team) return;
      const meta = state.league?.players?.[ledgerPlayerId(player)];
      if (!meta) return;
      roster.push({
        id: ledgerPlayerId(player), name: player.name, team, ovr: meta.ovr,
        potential: meta.potential, age: meta.age, salary: meta.salary,
        years: meta.years, position: player['位置'], player, isUser: false
      });
    });
    let user = null;
    if (state.career && canonicalTeamName(state.career.team) === team) {
      user = userCapPlayer();
      if (user) roster.push(user);
    }
    const sorted = roster.sort((a, b) => b.ovr - a.ovr || b.salary - a.salary);
    if (!user) return sorted.slice(0, 15);
    return sorted.filter(item => !item.isUser).slice(0, 14).concat(user).sort((a, b) => b.ovr - a.ovr || b.salary - a.salary);
  }

  function teamAllRoster(teamName) {
    const team = canonicalTeamName(teamName);
    const roster = (state.players || []).filter(player => canonicalTeamName(player.team) === team);
    if (state.career && canonicalTeamName(state.career.team) === team) roster.push(userCapPlayer());
    return roster;
  }

  function teamPayroll(teamName) {
    return roundSalary(teamCapRoster(teamName).reduce((sum, item) => sum + (Number(item.salary) || 0), 0));
  }

  function capStatus(payroll) {
    const value = Number(payroll) || 0;
    return {
      payroll: roundSalary(value),
      space: roundSalary(SALARY_CAP - value),
      taxSpace: roundSalary(TAX_LINE - value),
      apron1Space: roundSalary(FIRST_APRON - value),
      apron2Space: roundSalary(SECOND_APRON - value),
      status: value > SECOND_APRON ? 'second-apron' : value > FIRST_APRON ? 'first-apron' : value > TAX_LINE ? 'tax' : value > SALARY_CAP ? 'over-cap' : 'under-cap'
    };
  }

  function teamStrengthValue(teamName) {
    return window.SeasonSim?.teamStrengthFor?.(teamName, state.players, '', 75)?.strength ?? 75;
  }

  function teamDirection(teamName) {
    const strength = teamStrengthValue(teamName);
    return strength >= 82 ? 'contend' : strength < 76 ? 'rebuild' : 'balanced';
  }

  function positionNeedFactor(teamName, position) {
    const code = playerPositionCode(position);
    if (!['PG', 'SG', 'SF', 'PF', 'C'].includes(code)) return 1;
    const roster = teamCapRoster(teamName);
    const count = roster.filter(item => playerPositionCode(item.position) === code).length;
    const average = roster.length / 5;
    if (count <= average - 1) return 1.1;
    if (count > average + 1) return .92;
    return 1;
  }

  function tradeValueFor(item, teamName) {
    const ovr = Number(item.ovr) || 0;
    const age = Number(item.age) || 27;
    const potential = Number(item.potential) || ovr;
    const base = Math.pow(Math.max(1, ovr - 55), 2.15);
    const ageFactor = age <= 23 ? 1.15 : age <= 27 ? 1.1 : age <= 30 ? 1 : age <= 33 ? .85 : .65;
    const potentialFactor = 1 + Math.max(0, potential - ovr) * .015;
    const market = marketSalaryFor(ovr, age, potential);
    const salary = Number(item.salary) || market;
    const contractFactor = 1 + clamp((market - salary) / Math.max(1, market), -.5, .5) * .7;
    const needFactor = positionNeedFactor(teamName, item.position);
    const direction = teamDirection(teamName);
    const directionFactor = direction === 'rebuild' ? (age <= 25 ? 1.08 : age >= 32 ? .86 : 1)
      : direction === 'contend' ? (ovr >= 85 ? 1.06 : 1) : 1;
    return base * ageFactor * potentialFactor * contractFactor * needFactor * directionFactor;
  }

  function tradeValueGrade(item) {
    const market = marketSalaryFor(item.ovr, item.age, item.potential);
    const surplus = market - (Number(item.salary) || market);
    let grade = item.ovr >= 90 ? 'S' : item.ovr >= 85 ? 'A' : item.ovr >= 79 ? 'B' : item.ovr >= 72 ? 'C' : 'D';
    if (surplus < -3) grade = grade === 'S' ? 'A' : grade === 'A' ? 'B' : grade === 'B' ? 'C' : 'D';
    return { grade, surplus: roundSalary(surplus) };
  }

  function untouchableIds(teamName) {
    const roster = teamCapRoster(teamName).filter(item => !item.isUser);
    if (!roster.length) return new Set();
    const best = roster.slice().sort((a, b) => b.ovr - a.ovr)[0];
    return new Set(roster.filter(item => item.ovr >= 92 || (item === best && item.ovr >= 88)).map(item => item.id));
  }

  function salaryMatch(teamName, outgoingSalary, incomingSalary) {
    const max = outgoingSalary * 1.25 + .1;
    if (incomingSalary <= max + 1e-6) return { ok: true, mode: 'band' };
    return { ok: false, reason: `薪资差超出区间：送出 $${roundSalary(outgoingSalary)}M，最多收回 $${roundSalary(max)}M，当前收回 $${roundSalary(incomingSalary)}M` };
  }

  function capStatusLabel(status) { return CAP_STATUS_LABELS[status] || '薪资状态未知'; }

  function parseCsv(text) {
    const rows = []; let row = []; let cell = ''; let quoted = false;
    for (let i = 0; i < text.length; i += 1) {
      const char = text[i]; const next = text[i + 1];
      if (char === '"') { if (quoted && next === '"') { cell += '"'; i += 1; } else quoted = !quoted; }
      else if (char === ',' && !quoted) { row.push(cell); cell = ''; }
      else if ((char === '\n' || char === '\r') && !quoted) { if (char === '\r' && next === '\n') i += 1; row.push(cell); if (row.some(item => item.trim())) rows.push(row); row = []; cell = ''; }
      else cell += char;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    const headers = rows.shift().map(item => item.replace(/^\uFEFF/, '').trim());
    return rows.map(values => { const record = {}; headers.forEach((header, index) => { record[header] = String(values[index] ?? '').trim(); }); return record; });
  }

  function attributeValue(player, definition) {
    const values = definition.fields.map(field => num(player[field])).filter(value => value !== null);
    if (!values.length) return { display: '—', score: 0, source: definition.fields[0] };
    if (definition.key === 'frame') return { display: `${Math.round(values[0])} cm`, score: heightScore(values[0]), source: definition.fields[0] };
    const value = definition.average ? Math.round(values.reduce((sum, item) => sum + item, 0) / values.length) : Math.round(values[0]);
    return { display: String(value), score: clamp(value, 0, 100), source: definition.average ? `${definition.fields[0]}等` : definition.fields[0] };
  }

  function hasCompleteBuildData(player) {
    return ATTRIBUTE_DEFS.every(definition => definition.fields.some(field => num(player[field]) !== null));
  }

  // ---- Career progress autosave (playerForgeCareer.v1) ----
  const CAREER_SAVE_KEY = 'playerForgeCareer.v1';
  const CAREER_SAVE_VERSION = 1;
  const CAREER_SAVE_PAGES = ['draft', 'career-training', 'career-hub', 'career-sim', 'career-regular-result', 'career-allstar', 'career-awards', 'career-playoff-round', 'career-playoff-series', 'career-result', 'career-retirement', 'career-free-agency', 'career-free-agency-offers', 'career-overview', 'career-trade', 'career-trade-result'];

  function readCareerSnapshot() {
    try {
      const raw = localStorage.getItem(CAREER_SAVE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || data.version !== CAREER_SAVE_VERSION) return null;
      const draftReady = data.page === 'draft' && Object.keys(data.locked || {}).length === ATTRIBUTE_DEFS.length;
      if (!data.career && !draftReady) return null;
      return data;
    } catch (_) { return null; }
  }

  function clearCareerSnapshot() { try { localStorage.removeItem(CAREER_SAVE_KEY); } catch (_) {} lastCareerSnapshotJson = ''; }

  function writeCareerSnapshot() {
    if (!CAREER_SAVE_PAGES.includes(state.page)) return;
    const draftReady = state.page === 'draft' && Object.keys(state.locked || {}).length === ATTRIBUTE_DEFS.length;
    if (!state.career && !draftReady) return;
    const playoff = state.playoffState ? { ...state.playoffState, rng: undefined } : null;
    const snapshot = {
      version: CAREER_SAVE_VERSION,
      savedAt: Date.now(),
      page: state.page,
      mode: state.mode,
      career: state.career || null,
      locked: state.locked,
      draftPick: state.draftPick || 0,
      draftTeam: state.draftTeam || '',
      pending: state.pendingCareerSeason || null,
      playoff,
      league: state.league || null,
      resultSeason: state.page === 'career-result' ? (state.career?.seasons?.[state.career.seasons.length - 1] || null) : null
    };
    const serialized = JSON.stringify(snapshot);
    if (serialized === lastCareerSnapshotJson) return;
    lastCareerSnapshotJson = serialized;
    try { localStorage.setItem(CAREER_SAVE_KEY, serialized); } catch (_) {}
    try { window.PlayerForgeSaves?.markCareerChange?.(); } catch (_) {}
  }

  let lastCareerSnapshotJson = '';
  let careerSaveTimer = 0;
  function scheduleCareerSnapshot() {
    if (careerSaveTimer) clearTimeout(careerSaveTimer);
    careerSaveTimer = setTimeout(() => { careerSaveTimer = 0; writeCareerSnapshot(); }, 350);
  }

  function initCareerAutosave() {
    if (!screen || screen.dataset.careerAutosave) return;
    screen.dataset.careerAutosave = '1';
    new MutationObserver(() => scheduleCareerSnapshot()).observe(screen, { childList: true });
  }

  async function resumeCareerSnapshot() {
    const data = readCareerSnapshot();
    if (!data) return false;
    state.career = null;
    state.league = data.league || null;
    if (!state.players.length) {
      const loaded = await careerDataLoader();
      if (!loaded) return false;
    } else {
      ensureLeagueLedger();
    }
    clearTimers();
    state.mode = data.mode === 'history' ? 'history' : 'career';
    state.locked = data.locked || {};
    state.draftPick = data.draftPick || 0;
    state.draftTeam = data.draftTeam || '';
    state.pendingCareerSeason = data.pending || null;
    state.playoffState = data.playoff || null;
    if (data.career) { state.career = data.career; state.careerPhase = data.career.phase || ''; }
    if (state.career?.name === '你的新球员') state.career.name = '你的球员';
    ensureLeagueLedger();
    refreshUserContract();
    if (state.career && state.league) {
      const userTeam = canonicalTeamName(state.career.team);
      if (state.league.userTeam !== userTeam) {
        normalizeTeamLedger(userTeam);
        state.league.userTeam = userTeam;
      }
    }
    if (state.playoffState) {
      const seed = Number(state.pendingCareerSeason?.seed);
      state.playoffState.rng = Number.isFinite(seed) && window.SeasonSim?.createRng
        ? window.SeasonSim.createRng((seed ^ 0x7F4A7C15) >>> 0)
        : Math.random;
    }
    const page = data.page;
    if (page === 'draft') { state.page = 'draft'; showDraftReveal(); return true; }
    if (!state.career) return false;
    if (page === 'career-training' && state.career.training) {
      // 旧存档可能停在 0 点的训练界面；补发基础训练点，保证老将仍有提升空间。
      const training = state.career.training;
      if (!training.spent && Number(training.budget) < 8) {
        const extra = 8 - Number(training.budget || 0);
        training.budget = 8;
        training.points = Number(training.points || 0) + extra;
      }
      state.page = page;
      renderCareerTraining();
      return true;
    }
    if (page === 'career-sim' && state.pendingCareerSeason) { state.page = page; showCareerSeasonSimulation(); return true; }
    if (page === 'career-regular-result' && state.pendingCareerSeason) { state.page = page; showCareerRegularSeasonResult(); return true; }
    if (page === 'career-allstar' && state.pendingCareerSeason) { state.page = page; showCareerAllStarWeekend(); return true; }
    if (page === 'career-awards' && state.pendingCareerSeason) { state.page = page; showCareerAwards(); return true; }
    if (page === 'career-playoff-round' && state.playoffState) { state.page = page; showCareerPlayoffRound(); return true; }
    if (page === 'career-playoff-series' && state.playoffState?.series) { state.page = page; renderCareerSeries(); return true; }
    if (page === 'career-result') {
      const season = data.resultSeason || state.career.seasons?.[state.career.seasons.length - 1];
      if (season) { state.page = page; showCareerSeasonResult(season); return true; }
    }
    if (page === 'career-retirement') { state.page = page; showCareerRetirementChoice(); return true; }
    if (page === 'career-free-agency' || page === 'career-free-agency-offers') { state.page = 'career-free-agency'; showCareerFreeAgency(); return true; }
    if (page === 'career-overview') { state.page = page; showCareerOverview(); return true; }
    if (page === 'career-trade' || page === 'career-trade-result') { state.page = 'career-hub'; showCareerHub(); return true; }
    state.page = 'career-hub';
    showCareerHub();
    return true;
  }

  function dailyDateKey(date = new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }
  function dailyHash(text) {
    let hash = 2166136261;
    for (let index = 0; index < text.length; index += 1) {
      hash ^= text.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }
  function readDailyState() {
    try { return JSON.parse(localStorage.getItem(DAILY_SAVE_KEY)) || null; } catch (_) { return null; }
  }
  function writeDailyState(value) {
    try { localStorage.setItem(DAILY_SAVE_KEY, JSON.stringify(value)); } catch (_) {}
  }
  function startDailyChallenge() {
    clearTimers();
    const date = dailyDateKey();
    const previous = readDailyState();
    const saved = previous && previous.date === date
      ? previous
      : { date, completed: false, attempts: 0, streak: Number(previous?.streak) || 0, best: Number(previous?.best) || 0, lastCompleted: previous?.lastCompleted || '' };
    const challenge = DAILY_CHALLENGES[dailyHash(date) % DAILY_CHALLENGES.length];
    const seed = dailyHash(`${date}:${challenge.key}`);
    const ratings = {
      shoot: 78 + (dailyHash(`${date}:shoot`) % 13),
      pass: 76 + (dailyHash(`${date}:pass`) % 15),
      defend: 74 + (dailyHash(`${date}:defend`) % 17)
    };
    state.page = 'daily-challenge';
    state.daily = { date, challenge, ratings, seed, saved, round: 0, points: challenge.base.points, assists: challenge.base.assists, rebounds: challenge.base.rebounds, teamScore: 92, oppScore: 92, log: [], finished: false };
    renderDailyChallenge();
  }
  function dailyObjectiveValue(daily) {
    const challenge = daily.challenge;
    if (challenge.metric === 'margin') return daily.teamScore - daily.oppScore;
    return daily[challenge.metric] || 0;
  }
  function renderDailyChallenge() {
    const daily = state.daily;
    if (!daily) return;
    clearTimers();
    state.page = 'daily-challenge';
    const challenge = daily.challenge;
    const progress = daily.round >= 3;
    const logHtml = daily.log.map(item => `<div class="daily-log-row ${item.success ? 'is-success' : 'is-fail'}"><span>${item.success ? '✓' : '✕'}</span><p>${esc(item.text)}</p></div>`).join('');
    const actions = progress ? '' : `<div class="career-choice-list">${DAILY_ACTIONS.map(action => {
      const rating = daily.ratings[action.rating];
      return `<button class="career-choice" data-daily-action="${action.key}" type="button"><strong>${action.label}</strong><small>${action.note} · 今日${action.rating === 'shoot' ? '投篮' : action.rating === 'pass' ? '组织' : '防守'} ${rating}</small></button>`;
    }).join('')}</div>`;
    screen.innerHTML = `<section class="history-screen career-flow-screen">
      <header class="topbar"><div><p class="eyebrow">DAILY CHALLENGE · ${esc(daily.date)}</p><h1>每日挑战</h1></div><span class="status-chip">${daily.saved.streak || 0} 连胜 · 最佳 ${daily.saved.best || 0}</span></header>
      <section class="panel daily-challenge-card"><div class="daily-challenge-head"><div><p class="eyebrow">TODAY'S MISSION</p><h2>${esc(challenge.title)}</h2><p class="intro">${esc(challenge.desc)}</p></div><strong class="daily-challenge-round">${daily.round} / 3</strong></div><div class="daily-challenge-score"><div><span>${esc(challenge.team)}</span><strong>${daily.teamScore}</strong></div><b>:</b><div><span>${esc(challenge.opponent)}</span><strong>${daily.oppScore}</strong></div></div><div class="daily-challenge-stats"><div><span>得分</span><strong>${daily.points}</strong></div><div><span>助攻</span><strong>${daily.assists}</strong></div><div><span>篮板</span><strong>${daily.rebounds}</strong></div><div><span>目标</span><strong>${esc(challenge.desc)}</strong></div></div></section>
      ${logHtml ? `<div class="panel daily-log">${logHtml}</div>` : ''}
      ${actions}
      ${progress ? `<div class="career-flow-actions"><button id="daily-finish" class="primary-button" type="button">结算挑战</button></div>` : ''}
      <button id="daily-back" class="back-button" type="button">返回开始界面</button>
    </section>`;
    resetScrollPosition();
    screen.querySelectorAll('[data-daily-action]').forEach(button => {
      button.onclick = () => playDailyRound(button.dataset.dailyAction);
    });
    const finish = document.getElementById('daily-finish');
    if (finish) finish.onclick = finishDailyChallenge;
    document.getElementById('daily-back').onclick = startScreen;
  }
  function playDailyRound(actionKey) {
    const daily = state.daily;
    if (!daily || daily.round >= 3 || daily.finished) return;
    const action = DAILY_ACTIONS.find(item => item.key === actionKey) || DAILY_ACTIONS[0];
    const rating = daily.ratings[action.rating] || 75;
    const rng = window.SeasonSim?.createRng
      ? window.SeasonSim.createRng((daily.seed ^ ((daily.round + 1) * 0x9E3779B1) ^ (dailyHash(action.key) * 0x85EBCA6B)) >>> 0)
      : Math.random;
    const success = rng() < clamp(.48 + (rating - 75) * .007, .32, .86);
    let text;
    if (action.key === 'shoot') {
      const gain = success ? 6 + Math.floor(rng() * 4) : 2;
      daily.points += gain;
      daily.teamScore += success ? 3 : -1;
      if (!success) daily.oppScore += 2;
      text = success ? `你连续命中，个人再拿 ${gain} 分。` : `你的出手偏出，只拿到 ${gain} 分，对手反击得手。`;
    } else if (action.key === 'pass') {
      const gain = success ? 2 + Math.floor(rng() * 3) : 0;
      daily.assists += gain;
      daily.teamScore += success ? 3 : -2;
      daily.oppScore += success ? 0 : 3;
      text = success ? `你连续送出 ${gain} 次助攻，队友命中空位。` : '传球被预判，对手抢断反击。';
    } else {
      const rebound = success ? 2 + Math.floor(rng() * 2) : 0;
      daily.rebounds += rebound;
      daily.oppScore += success ? -3 : 3;
      daily.teamScore += success ? 0 : -1;
      text = success ? `你抢下 ${rebound} 个关键篮板，对手本节只得到 3 分。` : '防守轮转慢了半拍，对手连续得分。';
    }
    daily.log.push({ success, text });
    daily.round += 1;
    renderDailyChallenge();
  }
  function finishDailyChallenge() {
    const daily = state.daily;
    if (!daily || daily.finished) return;
    daily.finished = true;
    if (daily.teamScore === daily.oppScore) daily.teamScore += 1;
    const win = daily.teamScore > daily.oppScore;
    const value = dailyObjectiveValue(daily);
    const success = win && value >= daily.challenge.target;
    const saved = daily.saved;
    saved.attempts = (Number(saved.attempts) || 0) + 1;
    if (success && !saved.completed) {
      saved.completed = true;
      const yesterday = dailyDateKey(new Date(Date.now() - 86400000));
      saved.streak = saved.lastCompleted === yesterday ? (Number(saved.streak) || 0) + 1 : 1;
      saved.best = Math.max(Number(saved.best) || 0, saved.streak);
      saved.lastCompleted = daily.date;
    }
    writeDailyState(saved);
    try { window.PlayerForgeSaves?.markCareerChange?.(); } catch (_) {}
    state.page = 'daily-result';
    screen.innerHTML = `<section class="history-screen career-flow-screen">
      <header class="topbar"><div><p class="eyebrow">DAILY RESULT · ${esc(daily.date)}</p><h1>${success ? '挑战完成' : '挑战失败'}</h1></div><span class="status-chip">${saved.streak || 0} 连胜 · 最佳 ${saved.best || 0}</span></header>
      <section class="panel daily-result-card"><div class="daily-challenge-score"><div><span>${esc(daily.challenge.team)}</span><strong>${daily.teamScore}</strong></div><b>:</b><div><span>${esc(daily.challenge.opponent)}</span><strong>${daily.oppScore}</strong></div></div><div class="daily-challenge-stats"><div><span>得分</span><strong>${daily.points}</strong></div><div><span>助攻</span><strong>${daily.assists}</strong></div><div><span>篮板</span><strong>${daily.rebounds}</strong></div><div><span>目标</span><strong>${success ? '已完成' : !win ? '未赢下比赛' : `还差 ${Math.max(0, Math.ceil(daily.challenge.target - value))}`}</strong></div></div><p class="career-sim-note">${esc(daily.challenge.desc)}</p></section>
      <div class="career-flow-actions"><button id="daily-retry" class="secondary-button" type="button">再来一次</button><button id="daily-home" class="primary-button" type="button">返回开始界面</button></div>
    </section>`;
    resetScrollPosition();
    document.getElementById('daily-retry').onclick = startDailyChallenge;
    document.getElementById('daily-home').onclick = startScreen;
  }

  function startScreen() {
    if (matchEngine) matchEngine.setPaused(true);
    clearTimers(); Object.assign(state, { page: 'start', mode: 'career', current: null, locked: {}, round: 0, spinning: false, series: null, picked: null, customName: '', identity: '', career: null, careerPhase: '', pendingCareerSeason: null, playoffState: null, playoffLive: null, draftTeam: '', draftPick: 0, seasonIndex: 0, timelinePlaybackDone: false });
    screen.innerHTML = `<section class="start-screen hard-screen"><h1>我的<span class="hl">GOAT</span><br>球员</h1><p class="intro">选择模式，创造你的GOAT球员。</p><div class="mode-list"><button class="mode-button career" id="career-entry" type="button"><img class="mode-icon-img" src="assets/icons/career.png" alt=""><span><strong class="mode-title">模拟生涯</strong><span class="mode-copy">选取不同球员的属性，拼出你的GOAT球员。</span></span><span class="mode-arrow">›</span></button><button class="mode-button history" id="history-entry" type="button"><img class="mode-icon-img" src="assets/icons/history.png" alt=""><span><strong class="mode-title">改写历史</strong><span class="mode-copy">选择一场经典战役的败方，与你的GOAT球员一起改写历史。</span></span><span class="mode-arrow">›</span></button></div><button class="secondary-button quick-career-entry" id="quick-career-entry" type="button">快速生涯 · 随机球员一键模拟</button><p class="note">球员构建 · 赛季模拟 · 经典战役改写</p><div class="start-action-row"><button id="daily-entry" class="start-top-action daily-entry" type="button"><strong>每日挑战</strong><small>DAILY</small></button><button id="announcement-entry" class="start-top-action announcement-entry" type="button"><strong>公告</strong><small>NEWS</small></button><button id="leaderboard-entry" class="start-top-action leaderboard-entry" type="button"><strong>排行榜</strong><small>TOP 50</small></button></div></section>`;
    document.getElementById('career-entry').onclick = careerMode;
    document.getElementById('history-entry').onclick = rewriteHistoryMode;
    document.getElementById('quick-career-entry').onclick = startQuickCareer;
    document.getElementById('announcement-entry').onclick = showAnnouncements;
    document.getElementById('daily-entry').onclick = startDailyChallenge;
    document.getElementById('leaderboard-entry').onclick = showLeaderboard;
    const saved = readCareerSnapshot();
    if (saved) {
      const draftReady = saved.page === 'draft';
      const career = saved.career;
      const detail = draftReady
        ? '选秀揭晓已完成 · 继续你的生涯'
        : career?.phase === 'retired'
          ? `${career?.teamDisplay || career?.team || '我的球队'} · 生涯已结束 · 查看总结`
          : `${career?.teamDisplay || career?.team || '我的球队'} · 第 ${(career?.seasons?.length || 0) + 1} 季 · OVR ${career?.overall ?? '--'}`;
      const chip = document.createElement('button');
      chip.id = 'career-resume';
      chip.className = 'saved-entry career-resume-entry';
      chip.type = 'button';
      chip.innerHTML = `<span class="career-resume-main"><strong>${draftReady ? '继续选秀' : '继续生涯'}</strong><small>${esc(detail)}</small></span>`;
      const list = document.querySelector('.start-screen .mode-list');
      if (list) list.parentNode.insertBefore(chip, list);
      chip.onclick = async () => {
        chip.disabled = true;
        if (!await resumeCareerSnapshot()) {
          chip.disabled = false;
          chip.remove();
          window.GoatNotice?.show?.('存档已失效，请重新开始生涯');
        }
      };
    }
  }

  const LEADERBOARD_BOARDS = {
    points: { type: 'career_total_points', label: '总得分榜', unit: '分' },
    titles: { type: 'career_championships', label: '总冠军榜', unit: '冠' }
  };
  let leaderboardBoard = 'points';
  let leaderboardRequest = 0;
  const leaderboardNumber = value => Number(value || 0).toLocaleString('zh-CN');
  const GAME_ANNOUNCEMENTS = [
    { date: '2026-11-11', tag: 'NEW', title: '球队运作与交易系统上线', body: '生涯中枢新增「球队运作」。按 2026-27 工资帽为全部球员生成年龄、薪资和合同，前 15 人计入工资帽；可在休赛期和赛季开始前发起最多 4 换 4 的交易。交易判定只看薪资：双方送出/收回薪资差不超过 25%，且交易后双方总薪资不超过第二土豪线。玩家合同已按市场价重算。' },
    { date: '2026-11-11', tag: 'UPDATE', title: '季后赛直播与赛后数据', body: '季后赛每场比赛新增文字直播，沿用改写历史的比赛文案，支持 1×/2×/4× 倍速和一键跳过。每场结束后新增双方球员赛后数据面板，展示球队 logo、最终比分、出场时间、得分、篮板、助攻和投篮命中情况。' },
    { date: '2026-11-10', tag: 'UPDATE', title: '改写历史模式更新', body: '改写历史模式新增多场 2021–2025 经典战役，包括 2021 东部半决赛 G7、2022 东部决赛 G7、2022 西部半决赛 G7、2023 湖凯常规赛和 2024-25 总决赛。球员模式比赛新增投篮条，文字直播文案也进行更新。Canvas 动画会同步呈现战术选择、跑位和投篮结果。' },
    { date: '2026-11-10', tag: 'UPDATE', title: '游戏数值系统优化', body: '本次更新重新校准球队战力、常规赛排名、季后赛和球员荣誉。球队战绩由阵容实力与球员总评共同决定，MVP、最佳阵容、得分王、三双和 50+ 场次也改为按联盟竞争和实际数据计算。' },
    { date: '2026-11-10', tag: 'NEW', title: '排行榜正式上线', body: '新增生涯总得分榜和总冠军榜。完成生涯退役后会自动上报，打开排行榜即可查看前 50 名和自己的最佳排名。' },
    { date: '2026-11-10', tag: 'UPDATE', title: '云存档接入', body: '「我的球员」存档、存档位解锁和导入解锁状态已接入 Lamps 云存档。在 Lamps App 内会自动读取和同步云端进度。' }
  ];

  function showAnnouncements() {
    clearTimers();
    state.page = 'announcement';
    screen.innerHTML = `<section class="announcement-screen hard-screen">
      <header class="announcement-head"><div><p class="eyebrow">LAMPS · NEWS</p><h1>游戏公告</h1></div><button id="announcement-back" class="back-button" type="button">返回开始界面</button></header>
      <div class="announcement-list">${GAME_ANNOUNCEMENTS.map(item => `<article class="announcement-card">
        <div class="announcement-meta"><span class="announcement-tag">${esc(item.tag)}</span><time>${esc(item.date)}</time></div>
        <h2>${esc(item.title)}</h2><p>${esc(item.body)}</p>
      </article>`).join('')}</div>
    </section>`;
    document.getElementById('announcement-back').onclick = startScreen;
  }

  function leaderboardSubline(item) {
    const data = item.dataLoad || {};
    const name = data.playerName && data.playerName !== item.nickname ? data.playerName : '';
    const overall = data.ovr ? `OVR ${data.ovr}` : '';
    return [name, overall].filter(Boolean).join(' · ');
  }

  function leaderboardShell() {
    const board = LEADERBOARD_BOARDS[leaderboardBoard];
    screen.innerHTML = `<section class="leaderboard-screen hard-screen">
      <header class="leaderboard-head"><div><p class="eyebrow">LAMPS · LEADERBOARD</p><h1>排行榜</h1></div><button id="leaderboard-back" class="back-button" type="button">返回开始界面</button></header>
      <div class="leaderboard-tabs">${Object.entries(LEADERBOARD_BOARDS).map(([key, item]) => `<button type="button" class="leaderboard-tab ${key === leaderboardBoard ? 'active' : ''}" data-leaderboard-board="${key}">${item.label}</button>`).join('')}</div>
      <div class="leaderboard-meta" id="leaderboard-meta">正在读取${board.label}…</div>
      <div class="leaderboard-list" id="leaderboard-list"><div class="leaderboard-loading">正在读取排行榜…</div></div>
    </section>`;
    document.getElementById('leaderboard-back').onclick = startScreen;
    screen.querySelectorAll('[data-leaderboard-board]').forEach(button => {
      button.onclick = () => {
        leaderboardBoard = button.dataset.leaderboardBoard;
        leaderboardShell();
      };
    });
    loadLeaderboard();
  }

  async function loadLeaderboard() {
    const token = ++leaderboardRequest;
    const board = LEADERBOARD_BOARDS[leaderboardBoard];
    const list = document.getElementById('leaderboard-list');
    const meta = document.getElementById('leaderboard-meta');
    if (!list || !meta) return;
    list.innerHTML = '<div class="leaderboard-loading">正在读取排行榜…</div>';
    meta.textContent = `正在读取${board.label}…`;
    const platform = window.LampsPlatform;
    if (!platform || typeof platform.getLeaderboard !== 'function' || typeof platform.getMyLeaderboardRecord !== 'function' || typeof platform.getLeaderboardInfo !== 'function') {
      list.innerHTML = '<div class="leaderboard-empty">排行榜能力未加载<br><small>请重新打开游戏</small></div>';
      meta.textContent = '排行榜暂不可用';
      return;
    }
    try {
      const [boardResult, mineResult, infoResult] = await Promise.all([
        platform.getLeaderboard(board.type),
        platform.getMyLeaderboardRecord(board.type),
        platform.getLeaderboardInfo(board.type)
      ]);
      if (token !== leaderboardRequest || state.page !== 'leaderboard') return;
      if (!boardResult || boardResult.ok === false) {
        list.innerHTML = `<div class="leaderboard-empty">${esc(boardResult?.message || '读取排行榜失败')}</div>`;
        meta.textContent = '排行榜暂不可用';
        return;
      }
      const rows = boardResult.data?.list || [];
      const record = mineResult?.ok ? mineResult.data?.record : null;
      const totalCount = infoResult?.ok ? Number(infoResult.data?.totalCount || 0) : 0;
      meta.innerHTML = `<span>共 ${totalCount} 人</span><strong>${record ? `我的最佳：第 ${record.rank} 名 · ${leaderboardNumber(record.score)}${board.unit}` : '我的最佳：暂未上榜'}</strong>`;
      if (!rows.length) {
        list.innerHTML = `<div class="leaderboard-empty">暂无上榜记录<br><small>完成一次生涯后会自动上报${board.label}</small></div>`;
        return;
      }
      list.innerHTML = rows.map((item, index) => {
        const rank = Number.isFinite(Number(item.rank)) ? Number(item.rank) : index + 1;
        const name = item.nickname || item.dataLoad?.playerName || '玩家';
        const sub = leaderboardSubline(item);
        return `<article class="leaderboard-row ${item.isCurrentUser ? 'is-me' : ''}">
          <span class="leaderboard-rank">${rank}</span>
          <span class="leaderboard-player"><strong>${esc(name)}</strong>${sub ? `<small>${esc(sub)}</small>` : ''}</span>
          <b>${leaderboardNumber(item.score)}${board.unit}</b>
        </article>`;
      }).join('');
    } catch (error) {
      if (token !== leaderboardRequest || state.page !== 'leaderboard') return;
      list.innerHTML = `<div class="leaderboard-empty">${esc(error?.message || '读取排行榜失败')}</div>`;
      meta.textContent = '排行榜暂不可用';
    }
  }

  function showLeaderboard() {
    clearTimers();
    state.page = 'leaderboard';
    leaderboardBoard = 'points';
    leaderboardShell();
    // 退役后上报失败时，玩家下次打开排行榜再尝试一次（只在未成功时触发）。
    if (state.career?.phase === 'retired') {
      submitCareerToLeaderboards(state.career).then(() => { if (state.page === 'leaderboard') loadLeaderboard(); });
    }
  }

  async function submitCareerToLeaderboards(career) {
    if (!career || career.leaderboardSubmitted) return;
    const platform = window.LampsPlatform;
    if (!platform || typeof platform.submitLeaderboardScore !== 'function') return;
    const dataLoad = {
      playerName: career.name || '我的球员',
      ovr: Math.round(Number(career.overall) || 0),
      role: career.role || '球员'
    };
    const points = Math.max(0, Math.round(Number(career.totals?.points) || 0));
    const championships = Math.max(0, Math.round(Number(career.awards?.['总冠军']) || 0));
    try {
      const results = await Promise.all([
        platform.submitLeaderboardScore(points, 'career_total_points', dataLoad),
        platform.submitLeaderboardScore(championships, 'career_championships', dataLoad)
      ]);
      const allWritten = results.length === 2 && results.every(result => result && result.ok === true && result.data != null);
      career.leaderboardSubmitted = allWritten;
      if (!allWritten) {
        const message = results.map(result => result?.message).filter(Boolean).join('；') || '排行榜上报失败';
        console.warn(`[leaderboard] ${message}`);
      }
    } catch (error) {
      // Keep the retirement flow usable even when the host is unavailable.
      career.leaderboardSubmitted = false;
      console.warn(`[leaderboard] ${error?.message || '排行榜上报失败'}`);
    }
  }

  function updateLoader(message, progress) { const copy = document.getElementById('loader-copy'); const fill = document.getElementById('loader-fill'); if (copy) copy.textContent = message; if (fill) fill.style.width = `${progress}%`; }
  async function careerDataLoader() {
    state.loadTimers = [setTimeout(() => updateLoader('正在读取球员数据库', 25), 80), setTimeout(() => updateLoader('正在解析球员属性', 52), 240), setTimeout(() => updateLoader('正在整理抽取池', 76), 420)];
    try {
      const csv = window.GOAT_PLAYER_CSV;
      if (typeof csv !== 'string' || !csv.trim()) throw new Error('本地球员数据资源未加载');
      const rows = state.players.length ? state.players : parseCsv(csv).filter(row => row.name && num(row['能力']) !== null && hasCompleteBuildData(row));
      if (!rows.length) throw new Error('CSV 中没有可用球员');
      state.loadTimers.forEach(clearTimeout); state.loadTimers = [];
      state.players = rows; ensureLeagueLedger(); updateLoader(`已读取 ${rows.length} 名球员`, 100); return true;
    } catch (error) { clearTimers(); showCareerError(`球员数据库读取失败：${error.message}。请点击重试。`); return false; }
  }

  function careerMode(mode = 'career') {
    clearTimers(); Object.assign(state, { page: 'career', mode, players: [], current: null, locked: {}, round: 0, drawCount: 0, replaceMode: false, spinning: false, customName: '', draftPick: 0, draftTeam: '', league: null, career: null });
    const modeLabel = mode === 'history' ? 'REWRITE HISTORY · BUILD' : 'PLAYER FORGE · CAREER';
    const modeTitle = mode === 'history' ? '构造替补球员' : '模拟生涯';
    screen.innerHTML = `<section class="career-screen"><header class="topbar"><div><p class="eyebrow">${modeLabel}</p><h1>${modeTitle}</h1></div><span class="status-chip" id="career-state">loading</span></header><section class="panel loader-panel"><div id="loader-copy" class="loader-copy">正在准备读取</div><div class="progress-track"><div id="loader-fill" class="progress-fill"></div></div></section><section class="panel wheel-panel"><div class="panel-title"><div><p class="eyebrow">01 · 球员轮盘</p><h2>抽取一名球员</h2></div><small id="player-count">内置 CSV</small></div><div class="wheel-viewport"><div class="wheel-pointer" aria-hidden="true"></div><div id="wheel-track" class="wheel-track"></div></div><div id="draw-result" class="draw-result">等待数据读取完成</div><button id="draw-button" class="draw-button" type="button" disabled>开始抽取球员</button></section><section class="panel dummy-panel"><div class="lock-summary"><span>已锁定 <strong id="lock-count">0</strong> / 10 项</span><span>当前总评 <strong id="live-overall">--</strong></span></div><div class="dummy-board"><div class="dummy-callouts" id="dummy-callouts"></div><div class="dummy-figure" aria-label="球员假人"><span class="dummy-head"></span><span class="dummy-neck"></span><span class="dummy-torso"></span><span class="dummy-arm dummy-arm-left"></span><span class="dummy-arm dummy-arm-right"></span><span class="dummy-leg dummy-leg-left"></span><span class="dummy-leg dummy-leg-right"></span><span class="dummy-ball">●</span></div></div><p class="dummy-hint">每次抽取只锁定一个属性，锁定值会保留在对应部位。</p><button id="finish-button" class="finish-button" type="button" disabled>锁定 10 项后完成构建</button></section><button id="career-back" class="back-button" type="button">返回开始界面</button></section>`;
    const careerState = document.getElementById('career-state');
    if (careerState) careerState.style.display = 'none';
    const dummyBoard = document.querySelector('.dummy-board');
    if (dummyBoard) {
      dummyBoard.querySelector('.dummy-figure')?.remove();
      const dummyImage = document.createElement('img');
      dummyImage.className = 'dummy-image';
      dummyImage.src = 'assets/player-dummy.png';
      dummyImage.alt = '球员假人';
      dummyBoard.appendChild(dummyImage);
    }
    document.getElementById('career-back').onclick = mode === 'history' ? () => showMatchup(state.series) : startScreen;
    document.getElementById('draw-button').onclick = () => spinWheel(false);
    document.getElementById('finish-button').onclick = completeBuild;
    renderDummy(); updateLockSummary();
    careerDataLoader().then(ok => { if (ok && state.page === 'career') { document.getElementById('career-state').textContent = 'ready'; document.querySelector('.loader-panel')?.classList.add('is-ready'); document.getElementById('player-count').textContent = `${state.players.length} 名球员`; document.getElementById('draw-result').textContent = '数据库已就绪，开始第 1 次锁定'; document.getElementById('draw-button').disabled = false; renderWheel(state.players.slice(0, 5)); } });
  }

  function showCareerError(message) { const status = document.getElementById('career-state'); if (status) status.textContent = 'error'; const copy = document.getElementById('loader-copy'); if (copy) copy.innerHTML = `<span class="error-box">${esc(message)}</span>`; const panel = copy?.closest('.panel'); if (panel && !panel.querySelector('#retry-load')) { const button = document.createElement('button'); button.id = 'retry-load'; button.className = 'secondary-button'; button.textContent = '重试读取'; button.onclick = careerMode; panel.appendChild(button); } }
  function renderWheel(players, selectedIndex = -1, transform = 'translateY(0)') { const track = document.getElementById('wheel-track'); if (!track) return; track.innerHTML = players.map((player, index) => `<article class="wheel-card ${index === selectedIndex ? 'selected' : ''}"><div><strong>${esc(player.name)}</strong><span>${esc(teamLabel(player.team))}</span></div><b>${overallOf(player)}</b></article>`).join(''); track.style.transition = 'none'; track.style.transform = transform; }
function spinWheel(isReroll) {
  if (state.spinning || state.replaceMode && !isReroll || !state.players.length || (!isReroll && (state.drawCount || 0) >= 13) || Object.keys(state.locked).length >= ATTRIBUTE_DEFS.length) return;
  state.spinning = true; state.current = null;
  if (!isReroll) state.drawCount = (state.drawCount || 0) + 1;
  const button = document.getElementById('draw-button'); button.disabled = true; document.getElementById('draw-result').textContent = isReroll ? '广告完成，重新抽取中…' : `第 ${state.drawCount} / 13 次抽取中…`;
    const candidates = Array.from({ length: 17 }, (_, index) => state.players[(index * 37 + Math.floor(Math.random() * state.players.length)) % state.players.length]);
    const targetIndex = 12; const selected = state.players[Math.floor(Math.random() * state.players.length)]; candidates[targetIndex] = selected; renderWheel(candidates);
    const cardHeight = 46; const gap = 5; const viewport = document.querySelector('.wheel-viewport'); const offset = (viewport.clientHeight - cardHeight) / 2 - (targetIndex * (cardHeight + gap) + 5); const track = document.getElementById('wheel-track'); track.offsetHeight; track.style.transition = 'transform 3.8s cubic-bezier(.08,.78,.16,1)'; track.style.transform = `translateY(${offset}px)`;
    state.wheelTimer = setTimeout(() => { if (state.page !== 'career') return; state.current = selected; state.spinning = false; renderWheel(candidates, targetIndex, `translateY(${offset}px)`); document.getElementById('draw-result').innerHTML = `<strong>抽取完成：${esc(selected.name)}</strong> · ${esc(teamLabel(selected.team))} · ${overallOf(selected)} OVR`; openAttributeModal(); }, 4000);
  }

  function openAttributeModal() {
    const modal = document.createElement('div'); modal.className = 'attribute-modal-backdrop'; modal.id = 'attribute-modal';
    modal.innerHTML = `<div class="attribute-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button class="modal-cancel" id="modal-cancel" type="button" aria-label="取消">×</button><p class="eyebrow">PLAYER DATA · LOCK ONE</p><h2 id="modal-title">${esc(state.current.name)}</h2><p class="modal-meta">${esc(teamLabel(state.current.team))} · ${overallOf(state.current)} OVR</p><p class="modal-instruction">点击一项数据锁定到你的球员身上</p><div class="modal-attributes">${ATTRIBUTE_DEFS.map(definition => {
      const value = attributeValue(state.current, definition);
      const locked = state.locked[definition.key];
      const grade = attributeGrade(definition.key, value.score);
      const disabled = state.replaceMode ? !locked : !!locked;
      let lockCompare = '';
      if (locked) {
        const currentNumber = num(value.display) ?? value.score;
        const lockedNumber = num(locked.display) ?? locked.score;
        const diff = currentNumber - lockedNumber;
        const diffClass = diff > 0 ? 'up' : diff < 0 ? 'down' : 'same';
        const diffText = diff > 0 ? `▲ +${diff}` : diff < 0 ? `▼ ${diff}` : '±0';
        lockCompare = `已锁定 ${esc(locked.display)} <em class="lock-diff ${diffClass}">${diffText}</em>`;
      }
      const caption = state.replaceMode ? (locked ? `点击替换 · ${lockCompare}` : '保持未锁定') : locked ? lockCompare : esc(value.source);
      return `<button class="modal-attribute ${locked ? 'is-locked' : ''} ${grade ? 'has-grade' : ''}" type="button" data-modal-key="${definition.key}" ${disabled ? 'disabled' : ''}><span>${definition.label}</span><strong>${esc(value.display)}</strong><small>${caption}</small>${grade ? `<span class="attribute-grade grade-${grade.toLowerCase()}" aria-label="属性评分 ${grade}">${grade}</span>` : ''}</button>`;
    }).join('')}</div><button class="ad-reroll" id="ad-reroll" type="button">▶ 看广告重新抽取</button></div>`;
    screen.appendChild(modal);
    const replaceButton = document.createElement('button');
    replaceButton.id = 'replace-locked-button';
    replaceButton.className = 'replace-locked-button';
    replaceButton.type = 'button';
    replaceButton.innerHTML = state.replaceMode ? '选择要替换的属性' : '看广告可替换<br>原来锁定的属性';
    replaceButton.disabled = state.replaceMode;
    modal.querySelector('.attribute-modal')?.appendChild(replaceButton);
    replaceButton.onclick = async () => {
      if (window.GoatRewardAds.isPending()) return;
      if (!Object.keys(state.locked).length) { window.GoatNotice.show('还没有已锁定的属性'); return; }
      if (!state.current) { window.GoatNotice.show('请先抽取一名球员'); return; }
      if (await window.GoatRewardAds.watch(`${state.mode}_replace_attribute`, replaceButton)) {
        state.replaceMode = true;
        state.replaceDrawCount = state.drawCount || 0;
        replaceButton.disabled = false;
        replaceButton.innerHTML = '选择要替换的属性';
        document.getElementById('attribute-modal')?.remove();
        openAttributeModal();
        window.GoatNotice.show('解锁成功，请选择一个已锁定的属性替换');
      }
    };
    modal.querySelector('#modal-cancel').onclick = () => closeAttributeModal(false);
    modal.querySelector('#ad-reroll').onclick = async event => {
      if (!await window.GoatRewardAds.watch(`${state.mode}_reroll_player`, event.currentTarget)) return;
      state.replaceMode = false;
      delete state.replaceDrawCount;
      closeAttributeModal(true);
      spinWheel(true);
    };
    modal.querySelectorAll('[data-modal-key]:not(:disabled)').forEach(button => { button.onclick = () => lockFromModal(button.dataset.modalKey); });
  }
  function closeAttributeModal(force = false) {
    const lockedCount = Object.keys(state.locked).length;
    const remainingAttributes = ATTRIBUTE_DEFS.length - lockedCount;
    const drawsLeft = 13 - (state.drawCount || 0);
    // The current player has already consumed one draw. Only block skipping
    // when the future draws cannot cover the remaining empty attributes.
    if (!force && !state.replaceMode && remainingAttributes > 0 && drawsLeft < remainingAttributes) {
      window.GoatNotice.show('剩余抽取次数不足，必须锁定一项属性');
      return false;
    }
    document.getElementById('attribute-modal')?.remove();
    if (!force) { state.replaceMode = false; delete state.replaceDrawCount; }
    const button = document.getElementById('draw-button');
    if (button) { button.disabled = false; button.textContent = state.drawCount >= 13 ? '抽取次数已用完' : '继续抽取球员'; }
    return true;
  }
  function lockFromModal(key) {
    if (!state.current) return;
    const definition = ATTRIBUTE_DEFS.find(item => item.key === key);
    if (!definition) return;
    if (state.locked[key] && state.replaceMode) {
      state.locked[key] = { ...attributeValue(state.current, definition), player: state.current.name };
      state.drawCount = Math.max(0, (state.replaceDrawCount ?? state.drawCount) - 1);
      state.replaceMode = false;
      delete state.replaceDrawCount;
      closeAttributeModal(true);
      renderDummy(); updateLockSummary();
      document.getElementById('draw-result').textContent = '已替换锁定属性，可以继续抽取';
      return;
    }
    if (state.locked[key]) return;
    // Even the final available draw must allow locking its selected attribute.
    state.locked[key] = { ...attributeValue(state.current, definition), player: state.current.name };
    state.round += 1;
    closeAttributeModal(true);
    renderDummy(); updateLockSummary();
    const button = document.getElementById('draw-button');
    if (button) {
      button.disabled = state.drawCount >= 13 || Object.keys(state.locked).length >= ATTRIBUTE_DEFS.length;
      button.textContent = Object.keys(state.locked).length >= ATTRIBUTE_DEFS.length ? '所有属性已锁定' : state.drawCount >= 13 ? '抽取次数已用完' : '继续抽取球员';
    }
    document.getElementById('draw-result').textContent = Object.keys(state.locked).length >= ATTRIBUTE_DEFS.length ? '所有属性已锁定，可以完成球员构建' : `已完成第 ${state.drawCount} 次抽取`;
  }

  function renderDummy() {
    const container = document.getElementById('dummy-callouts'); if (!container) return;
    container.innerHTML = ATTRIBUTE_DEFS.map(definition => { const value = state.locked[definition.key]; return `<div class="dummy-callout callout-${definition.key} ${value ? 'filled' : ''}"><span>${definition.label}</span><strong>${value ? esc(value.display) : '—'}</strong><small>${value ? esc(value.player) : definition.body}</small></div>`; }).join('');
  }
  function calculatedOverall() {
    // 身材必须锁定并保留，但不参与球员总评。
    const scores = ATTRIBUTE_DEFS.filter(definition => definition.key !== 'frame').map(definition => state.locked[definition.key]?.score).filter(value => Number.isFinite(value));
    return scores.length ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length) : null;
  }
  function updateLockSummary() { const count = Object.keys(state.locked).length; const countElement = document.getElementById('lock-count'); const overallElement = document.getElementById('live-overall'); const finish = document.getElementById('finish-button'); if (countElement) countElement.textContent = count; if (overallElement) overallElement.textContent = calculatedOverall() ?? '--'; if (finish) { finish.disabled = count !== ATTRIBUTE_DEFS.length; finish.textContent = count === ATTRIBUTE_DEFS.length ? '完成球员构建' : '锁定 10 项后完成构建'; } }
  function completeBuild() { if (Object.keys(state.locked).length !== ATTRIBUTE_DEFS.length) return; clearTimers(); state.page = 'complete'; const overall = calculatedOverall(); screen.innerHTML = `<section class="complete-screen"><p class="eyebrow">PLAYER FORGE · COMPLETE</p><div class="panel complete-card"><h2>球员构建完成</h2><p class="complete-copy">你的 10 项属性已经从不同球员数据中锁定并保留。</p><div class="final-ovr"><div><strong>${overall}</strong><span>FINAL OVR</span></div></div><div class="final-attrs">${ATTRIBUTE_DEFS.map(definition => { const value = state.locked[definition.key]; return `<div class="final-attr"><span>${definition.label}</span><strong>${esc(value.display)}</strong><small>${esc(value.player)}</small></div>`; }).join('')}</div></div><button id="complete-back" class="back-button" type="button">返回开始界面</button></section>`; document.getElementById('complete-back').onclick = startScreen; }

  function rewriteHistoryMode() {
    clearTimers();
    state.page = 'history-seasons';
    screen.innerHTML = `<section class="history-screen hard-screen"><div class="hard-page-head history-head"><p class="eyebrow">PLAYER FORGE · REWRITE HISTORY</p><button id="history-back" class="back-button history-back-top" type="button">返回开始界面</button><h1>改写历史</h1><p class="intro">选择一场经典战役，再从败方球队中挑选一名球员进行重构。</p></div><div class="season-list">${HISTORY_SERIES.map((series, index) => {
      const moment = series.moment || HISTORY_MOMENTS[series.year] || {};
      const tagClass = index % 3 === 0 ? 'red' : index % 3 === 1 ? 'blue' : '';
      const start = moment.loserScore != null ? `${series.loser} ${moment.loserScore} — ${moment.winnerScore} ${series.winner}` : '选择后查看双方名单';
      const clock = moment.time ? `${moment.period || ''} ${moment.time} 开始` : '';
      return `<button class="season-card season-button" type="button" data-index="${index}"><span class="season-color"></span><span class="season-body"><span class="season-meta"><span class="tag ${tagClass}">${esc(series.label || `${series.year} 赛季`)}</span><span class="logos">${logoImg(series.loser, 'season-logo', series.loser)}${logoImg(series.winner, 'season-logo', series.winner)}</span></span><strong>${esc(series.loser)} <i>VS</i> ${esc(series.winner)}</strong><small>${esc(start)}${clock ? ` · ${esc(clock)}` : ''}</small></span><span class="season-arrow">›</span></button>`;
    }).join('')}</div></section>`;
    document.querySelectorAll('.season-button').forEach(button => { button.onclick = () => showHistoryIntro(HISTORY_SERIES[Number(button.dataset.index)]); });
    document.getElementById('history-back').onclick = startScreen;
  }
  function showHistoryIntro(series) {
    clearTimers(); state.page = 'history-intro'; state.series = series; state.picked = null;
    state.introCleanup = HistoryIntro.mount(screen, series.storyId || series.year, () => {
      state.introCleanup = null;
      showMatchup(series);
      resetScrollPosition();
    });
  }
  function showMatchup(series) {
    state.page = 'history-matchup';
    state.series = series;
    state.picked = null;
    const moment = series.moment || HISTORY_MOMENTS[series.year] || {};
    const shortPos = { '控球后卫': 'PG', '得分后卫': 'SG', '小前锋': 'SF', '大前锋': 'PF', '中锋': 'C' };
    screen.innerHTML = `<section class="history-screen hard-screen matchup-screen"><div class="match-head"><span class="match-round">${esc(series.roundLabel || `${series.year} FINALS`)}</span><span class="match-clock">${esc(moment.period || '')} ${esc(moment.time || '')} 开始</span></div><h1>${esc(series.loser)} 对阵 ${esc(series.winner)}</h1><p class="intro">选择一名败方球员，用你的 GOAT 球员替换他。</p><div class="match-hero"><div class="match-team lose">${logoImg(series.loser, 'match-team-logo', series.loser)}<strong>${esc(series.loser)}</strong><span>败方 · 5 名首发</span></div><div class="match-versus"><span>VS</span><b>${moment.loserScore ?? '--'} — ${moment.winnerScore ?? '--'}</b><small>起始比分</small></div><div class="match-team win">${logoImg(series.winner, 'match-team-logo', series.winner)}<strong>${esc(series.winner)}</strong><span>胜方 · 5 名首发</span></div></div><div class="pick-head"><span>选择重构对象</span><em>PICK A PLAYER</em></div><div class="pick-list">${series.loserPlayers.map((player, index) => {
      const opponent = series.winnerPlayers[index] || [];
      return `<button class="pick-row" type="button" data-player="${index}"><span class="pick-pos">${shortPos[player[0]] || '—'}</span><span class="pick-main"><strong>${esc(player[1])} <b class="pick-ovr">${player[2]}</b></strong><small>${esc(player[0])} · ${esc(series.loser)}</small></span><span class="pick-opp"><small>对位</small><b>${esc(opponent[1] || '—')}</b><em>${opponent[2] ?? '--'}</em></span><span class="pick-check empty">›</span></button>`;
    }).join('')}</div><div class="pick-summary" id="pick-summary"><div class="pick-summary-top"><span>尚未选择 / SELECTED</span><span id="pick-summary-ovr">-- OVR</span></div><div class="pick-summary-name" id="pick-summary-name">选择一名败方球员</div><button id="rebuild-button" class="cta" type="button" disabled>开始重构</button></div><button id="matchup-back" class="back-button matchup-back-bottom" type="button">返回赛季选择</button></section>`;
    document.getElementById('matchup-back').onclick = rewriteHistoryMode;
    document.querySelectorAll('.pick-row[data-player]').forEach(button => { button.onclick = () => selectHistoryPlayer(Number(button.dataset.player)); });
    document.getElementById('rebuild-button').onclick = showHistoryConfirmation;
  }
  function selectHistoryPlayer(index) {
    state.picked = state.series.loserPlayers[index];
    document.querySelectorAll('.pick-row[data-player]').forEach(button => {
      const picked = Number(button.dataset.player) === index;
      button.classList.toggle('selected', picked);
      const check = button.querySelector('.pick-check');
      if (check) { check.classList.toggle('empty', !picked); check.textContent = picked ? '✓' : '›'; }
    });
    const summaryName = document.getElementById('pick-summary-name');
    const summaryOvr = document.getElementById('pick-summary-ovr');
    const summaryTop = document.querySelector('#pick-summary .pick-summary-top span');
    if (summaryName) summaryName.innerHTML = `${esc(state.picked[1])} <small>${esc(state.picked[0])} · ${esc(state.series.loser)}</small>`;
    if (summaryOvr) summaryOvr.textContent = `${state.picked[2] ?? '--'} OVR`;
    if (summaryTop) summaryTop.textContent = '已选择 / SELECTED';
    const button = document.getElementById('rebuild-button');
    if (button) { button.disabled = false; button.innerHTML = '<span>开始重构</span><span class="arrow">→</span>'; }
  }
  function showHistoryConfirmation() { state.page = 'history-confirm'; screen.innerHTML = `<section class="history-screen"><p class="eyebrow">REWRITE HISTORY · CONFIRM</p><h1>重构对象已确认</h1><div class="panel"><p class="intro">${esc(state.series.year)} 总决赛中，${esc(state.series.loser)} 的 ${esc(state.picked[1])}（${esc(state.picked[0])}，${state.picked[2]} 总评）将被替换。</p><p class="complete-copy">当前版本完成球员选择与确认流程；替换后的完整总决赛比赛引擎属于后续开发范围。</p></div><button id="confirm-back" class="back-button" type="button">返回赛季对阵</button><button id="confirm-home" class="primary-button" type="button">返回开始界面</button></section>`; document.getElementById('confirm-back').onclick = () => showMatchup(state.series); document.getElementById('confirm-home').onclick = startScreen; }

  function buildRatings() {
    return Object.fromEntries(ATTRIBUTE_DEFS.map(definition => [definition.key, Number(state.locked[definition.key]?.score) || 0]));
  }

  function showDraftReveal() {
    clearTimers(); state.page = 'draft';
    const overall = calculatedOverall() ?? 70;
    const draftYear = new Date().getFullYear();
    const [firstPick, lastPick] = overall >= 90 ? [1, 1] : overall >= 80 ? [2, 13] : overall >= 70 ? [14, 30] : [31, 55];
    const pick = Number(state.draftPick) || firstPick + Math.floor(Math.random() * (lastPick - firstPick + 1));
    state.draftPick = pick;
    if (!state.draftTeam) state.draftTeam = resolveDraftTeam(overall);
    const team = window.SeasonSim?.teamByName?.(state.draftTeam)?.displayName || teamLabel(state.draftTeam, '雷霆队');
    screen.innerHTML = `<section class="draft-screen" id="draft-screen"><div class="draft-content"><p class="draft-eyebrow draft-line">${draftYear} 选秀大会</p><h1 class="draft-title draft-line">你被选中了！</h1><p class="draft-pick draft-line">第 ${pick} 顺位 · ${esc(team)}</p><div class="draft-rule draft-line"></div><strong class="draft-overall draft-line">总评 ${overall}</strong><div class="draft-attributes">${ATTRIBUTE_DEFS.map((definition, index) => {
      const value = state.locked[definition.key];
      const grade = attributeGrade(definition.key, value?.score ?? 0);
      return `<div class="draft-attribute draft-line draft-attr-${index}"><span>${definition.label}</span><span class="draft-attribute-value"><b>${esc(value?.display || '—')}</b>${grade ? `<b class="attribute-grade grade-${grade.toLowerCase()}" aria-label="属性评分 ${grade}">${grade}</b>` : ''}</span></div>`;
    }).join('')}</div><div class="draft-card draft-line"><img src="assets/player-dummy.png" alt="球员头像占位"><div><strong>${overall} OVR</strong><span>${esc(positionForHeight(num(state.locked.frame?.display)))}</span></div></div><p class="draft-hint" id="draft-hint">选秀公布中…</p></div><div class="draft-confetti" aria-hidden="true">${Array.from({ length: 20 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div></section>`;
    const draft = document.getElementById('draft-screen');
    const revealAt = [500, 1500, 2500, 3500, 5000];
    revealAt.forEach(delay => state.loadTimers.push(setTimeout(() => draft?.classList.add(`draft-step-${delay}`), delay)));
    ATTRIBUTE_DEFS.forEach((_, index) => state.loadTimers.push(setTimeout(() => draft?.querySelector(`.draft-attr-${index}`)?.classList.add('is-visible'), 6000 + index * 380)));
    state.loadTimers.push(setTimeout(() => { draft?.classList.add('draft-finished', 'draft-step-10000'); const hint = document.getElementById('draft-hint'); if (hint) hint.textContent = '点击任意位置开始生涯模拟'; }, 10000));
    draft.addEventListener('click', () => { if (state.page === 'draft' && draft.classList.contains('draft-finished')) startInteractiveCareer(); });
  }

  function seasonLevel(overall, age) {
    // 32 岁是峰值；33-35 岁缓慢下滑，35 岁以后再额外加速衰退。
    const baseDecline = Math.pow(Math.max(0, age - 32), 1.32) * 1.12;
    const lateDecline = age > 35 ? Math.pow(age - 35, 1.3) * 0.55 : 0;
    const growth = age <= 27
      ? (age - 20) * 1.35
      : age <= 32
        ? 9.5
        : 9.5 - baseDecline - lateDecline;
    return clamp(Math.round(overall + growth), 45, 99);
  }

  function careerPpg(level) {
    if (level >= 90) return clamp(25 + (level - 90) * .45, 25, 30);
    if (level >= 85) return 18 + (level - 85) * 1.4;
    if (level >= 80) return 12 + (level - 80) * 1.2;
    if (level >= 75) return 8 + (level - 75) * .8;
    if (level >= 70) return 3.8 + (level - 70) * .84;
    return clamp(2.2 + (level - 60) * .16, 1.5, 3);
  }

  // 得分能力由进攻属性决定，而不是只看九项平均总评。
  // 三分/中投/终结是主要得分手段，运球和关键球提供额外加成。
  function careerOffenseRating(ratings) {
    return (Number(ratings.three) || 0) * .32
      + (Number(ratings.mid) || 0) * .26
      + (Number(ratings.finish) || 0) * .28
      + (Number(ratings.dribble) || 0) * .08
      + (Number(ratings.clutch) || 0) * .06;
  }

  function careerPpgFromRatings(ratings, level) {
    const offense = careerOffenseRating(ratings);
    const offensePpg = clamp(4 + Math.pow(Math.max(0, offense - 40) / 60, 1.35) * 30, 2, 32);
    return clamp(careerPpg(level) * .45 + offensePpg * .55, 1.5, 32);
  }

  function careerRpg(ratings, role, activity) {
    const base = role === '内线' ? 4.3 : role === '锋线' ? 3.1 : 2.1;
    const factor = role === '内线' ? .14 : role === '锋线' ? .095 : .06;
    const cap = role === '内线' ? 12 : role === '锋线' ? 8.5 : 6.5;
    return clamp((base + (ratings.rebound - 50) * factor) * activity, 1, cap);
  }

  function careerApg(ratings, role, activity, roleMultiplier) {
    const base = role === '后卫' ? 1.8 : role === '锋线' ? 1.15 : .75;
    const factor = role === '后卫' ? .15 : role === '锋线' ? .10 : .06;
    const cap = role === '后卫' ? 10.5 : role === '锋线' ? 7.5 : 5.5;
    return clamp(((base + (ratings.play - 50) * factor + Math.max(0, ratings.dribble - 70) * .023) * activity) * roleMultiplier.apg, .4, cap);
  }

  function careerSpg(ratings, activity) {
    return clamp((.4 + (ratings.defense - 50) * .02 + (ratings.speed - 50) * .008) * activity, .2, 2.4);
  }

  function careerBpg(ratings, role, activity) {
    const base = role === '内线' ? .5 : role === '锋线' ? .24 : .11;
    const factor = role === '内线' ? .04 : role === '锋线' ? .018 : .01;
    return clamp((base + (ratings.defense - 50) * factor) * activity, .1, role === '内线' ? 2.8 : 1.5);
  }

  function careerTripleDoubleChance(ratings, minutes, level, rpg, apg) {
    // 三双由“组织 + 篮板”的全能程度和实际篮板/助攻共同决定。
    // 95 总评的全能核心可以接近历史级三双产量，普通内线/角色球员则明显更低。
    const allAround = Math.min(Number(ratings.play) || 0, Number(ratings.rebound) || 0);
    if (level < 78 || allAround < 70) return 0;
    const elite = clamp((allAround - 78) / 17, 0, 1);
    const near = Math.min(Number(rpg) || 0, Number(apg) || 0);
    const nearFactor = clamp((near - 4) / 6, 0, 1);
    const baseChance = .002 + elite * .18;
    const minutesFactor = clamp(minutes / 32, 0, 1);
    const levelFactor = clamp((level - 70) / 20, .3, 1);
    return clamp(baseChance * (0.55 + nearFactor * .6) * minutesFactor * levelFactor, 0, .18);
  }

  function simulateCareerTripleDoubles(games, chance, random = Math.random) {
    let count = 0;
    for (let game = 0; game < games; game += 1) {
      if (random() < chance) count += 1;
    }
    return count;
  }

  function buildCareerSimulation() {
    const ratings = buildRatings(); const baseOverall = calculatedOverall() || 70;
    const careerSeed = Math.floor(Math.random() * 0x7fffffff);
    // 总评越低，生涯越短、退役越早
    const retirementAge = baseOverall >= 90 ? 40 : baseOverall >= 85 ? 39 : baseOverall >= 80 ? 38 : baseOverall >= 75 ? 36 : baseOverall >= 70 ? 34 : 32;
    const height = num(state.locked.frame?.display) || 198;
    const role = height <= 193 ? '后卫' : height >= 208 || (height >= 201 && ratings.rebound > ratings.play + 10) ? '内线' : '锋线';
    const seasonCount = retirementAge - 19;
    const initialTeam = window.SeasonSim?.normalizeTeamName?.(teamLabel(state.current?.team, '雷霆队')) || '雷霆';
    const fallbackTeamNames = ['雷霆', '湖人', '勇士', '尼克斯', '热火', '掘金', '凯尔特人', '独行侠', '太阳', '雄鹿'];
    const teamPool = [initialTeam];
    (window.SeasonSim?.teamNames?.() || fallbackTeamNames).forEach(team => { if (!teamPool.includes(team)) teamPool.push(team); });
    // 总评越高越稳定：高总评可能一队终老，或整个生涯只换 1-2 次；
    // 低总评换队更频繁，配合更短的生涯。
    // 以总评为基准的换队次数，再用三角分布做上下波动，避免固定档位
    const baseSwaps = baseOverall >= 90 ? 1 : baseOverall >= 85 ? 1.6 : baseOverall >= 80 ? 2.5 : baseOverall >= 75 ? 3.5 : baseOverall >= 70 ? 4.5 : 5.6;
    const spread = baseOverall >= 90 ? 2.4 : 3.2;
    const jitter = (Math.random() + Math.random() - 1) * spread;
    const swapCount = Math.max(0, Math.round(baseSwaps + jitter));
    const swapLimit = baseOverall < 70 ? Math.floor((seasonCount - 1) * .6) : Math.floor((seasonCount - 1) / 2);
    const swaps = Math.min(swapCount, Math.max(0, swapLimit));
    // 把整段生涯按随机权重分给每个效力阶段，再保证每段至少 1 年。
    // 这样不会出现“前几段都很短、最后一段突然十几年”的情况。
    const segmentCount = swaps + 1;
    const weights = Array.from({ length: segmentCount }, () => .15 + Math.min(3.2, -Math.log(1 - Math.random())));
    const weightTotal = weights.reduce((sum, weight) => sum + weight, 0);
    const tenures = weights.map(weight => Math.max(1, Math.round(seasonCount * weight / weightTotal)));
    let lengthDiff = seasonCount - tenures.reduce((sum, length) => sum + length, 0);
    while (lengthDiff !== 0) {
      const index = Math.floor(Math.random() * segmentCount);
      if (lengthDiff > 0) { tenures[index] += 1; lengthDiff -= 1; }
      else if (tenures[index] > 1) { tenures[index] -= 1; lengthDiff += 1; }
    }
    const teamBySeason = [];
    let teamIndex = 0;
    tenures.forEach((length, segment) => {
      if (segment > 0) {
        let next = Math.floor(Math.random() * (teamPool.length - 1));
        if (next >= teamIndex) next += 1;
        teamIndex = next;
      }
      for (let index = 0; index < length; index += 1) teamBySeason.push(teamPool[teamIndex]);
    });
    const seasons = [];
    for (let age = 20; age <= retirementAge; age += 1) {
      const index = age - 20;
      const level = seasonLevel(baseOverall, age);
      const team = teamBySeason[index];
      const teamInfo = window.SeasonSim?.teamByName?.(team);
      const seasonSeed = (careerSeed + index * 7919) >>> 0;
      const seasonResult = window.SeasonSim?.simulateSeason
        ? window.SeasonSim.simulateSeason({ players: state.players, userTeam: team, userLevel: level, seed: seasonSeed })
        : null;
      const standing = seasonResult?.userStanding || null;
      const playoffResult = seasonResult?.playoffs?.user || null;
      const games = clamp(Math.round(76 + (level - 75) * .15 - Math.max(0, age - 33) * 1.2 + (index % 4 - 1)), 58, 82);
      const minutes = clamp(16 + (level - 65) * .62 - Math.max(0, age - 34) * .35, 12, 37);
      const offensiveSkill = (ratings.three + ratings.mid + ratings.finish) / 3;
      const ppg = clamp(careerPpgFromRatings(ratings, level), 1.5, 32);
      const playoffPpg = Number((ppg * (0.92 + ratings.clutch / 500)).toFixed(1));
      const playoffGames = playoffResult?.series?.reduce((sum, series) => sum + series.wins + series.losses, 0) || 0;
      const fiftyPointChance = clamp((ppg - 24) * .0008 + Math.max(0, level - 90) * .0006, 0, .02);
      const fiftyRng = window.SeasonSim?.createRng
        ? window.SeasonSim.createRng(seasonSeed ^ 0x9E3779B9)
        : Math.random;
      const activity = clamp(minutes / 32, .55, 1.08);
      const rpg = careerRpg(ratings, role, activity);
      const apg = careerApg(ratings, role, activity, { apg: 1 });
      const spg = careerSpg(ratings, activity);
      const bpg = careerBpg(ratings, role, activity);
      const legacyWins = clamp(Math.round(29 + (level - 70) * 1.45 + (ratings.defense - 65) * .1 + ((index * 13) % 7 - 3)), 15, 65);
      const wins = standing ? standing.wins : legacyWins;
      const losses = standing ? standing.losses : 82 - wins;
      const playoff = playoffResult?.roundReached || (legacyWins < 42 ? '未进季后赛' : legacyWins < 47 ? '第一轮' : legacyWins < 52 ? '第二轮' : legacyWins < 58 ? '分区决赛' : legacyWins < 62 ? '总决赛' : '总冠军');
      const seasonAwards = window.SeasonSim?.awardRaces
        ? window.SeasonSim.awardRaces({
          players: state.players,
          standings: seasonResult?.standings,
          userTeam: team,
          userSeason: { name: '你的球员', level, ppg, rpg, apg },
          seed: seasonSeed
        })
        : null;
      const honors = [];
      if (seasonAwards) {
        if (seasonAwards.allStar.won) honors.push('全明星');
        if (seasonAwards.allNba.won) honors.push('最佳阵容一阵');
        if (seasonAwards.mvp.won) honors.push('常规赛 MVP');
        if (seasonAwards.scoring.won) honors.push('得分王');
      } else {
        if (level >= 85 && ppg >= 18) honors.push('全明星');
        if (level >= 90 && ppg >= 24 && wins >= 55) honors.push('最佳阵容一阵');
        if (level >= 90 && ppg >= 25 && wins >= 55) honors.push('常规赛 MVP');
        if (ppg >= 27 && level >= 90) honors.push('得分王');
      }
      if (rpg >= 11.5 && level >= 85) honors.push('篮板王');
      if (apg >= 9.5 && level >= 85) honors.push('助攻王');
      if (playoff === '总冠军') honors.push('总冠军');
      if (playoffResult
        ? (playoffResult.champion && playoffPpg >= 22 && level >= 85)
        : (honors.includes('总冠军') && ppg >= 24)) honors.push('总决赛 MVP');
      const starts = Math.round(games * clamp((level - 66) / 15, .08, 1));
      const freeThrowAttempts = Math.round(games * clamp(ppg * .23, .3, 8));
      const freeThrowsMade = Math.round(freeThrowAttempts * clamp(.68 + (ratings.clutch - 60) * .002, .57, .88));
      const threeAttempts = Math.round(games * clamp((ratings.three - 35) * .085 * Math.min(1, ppg / 17), .2, 8));
      const threesMade = Math.round(threeAttempts * clamp(.29 + (ratings.three - 55) * .0025, .25, .43));
      const twosMade = Math.max(0, Math.round(games * ppg - freeThrowsMade - threesMade * 3) / 2);
      const fieldGoalsMade = Math.round(twosMade + threesMade);
      const fieldGoalsAttempted = Math.round(fieldGoalsMade / clamp(.43 + (offensiveSkill - 65) * .0015, .38, .53));
      const offensiveRebounds = Math.round(games * rpg * (role === '内线' ? .28 : role === '锋线' ? .2 : .13));
      const rebounds = Math.round(games * rpg);
      const totals = {
        games, starts, minutes: Math.round(games * minutes),
        points: fieldGoalsMade * 2 + threesMade + freeThrowsMade,
        rebounds, offensiveRebounds, defensiveRebounds: rebounds - offensiveRebounds,
        assists: Math.round(games * apg), steals: Math.round(games * spg), blocks: Math.round(games * bpg),
        turnovers: Math.round(games * clamp(.6 + ppg * .055 + apg * .12 - ratings.play * .005, .4, 3.8)),
        fouls: Math.round(games * clamp(1.1 + (role === '内线' ? .65 : .2) + ratings.defense * .004, 1, 3)),
        fieldGoalsMade, fieldGoalsAttempted: Math.max(fieldGoalsMade, fieldGoalsAttempted, threeAttempts),
        threesMade, threeAttempts, freeThrowsMade, freeThrowAttempts,
        doubleDoubles: Math.round(games * clamp(.025 + Math.max(0, rpg - 5) * .012 + Math.max(0, apg - 4) * .01 + (level >= 85 ? .018 : 0), .025, .22)),
        tripleDoubles: simulateCareerTripleDoubles(games, careerTripleDoubleChance(ratings, minutes, level, rpg, apg)),
        fiftyPointGames: ppg >= 24 ? Math.floor(games * fiftyPointChance + fiftyRng()) : 0
      };
      // Every triple-double also counts as a double-double.
      totals.doubleDoubles = Math.max(totals.doubleDoubles, totals.tripleDoubles);
      // Generate a season high within the aggregate simulation, consistent with its 50+ count.
      const simulatedHigh = Math.round(ppg * 1.65 + Math.max(0, level - 60) * .3 + (index % 4));
      totals.singleGameHigh = Math.min(totals.points, totals.fiftyPointGames > 0 ? Math.max(50, simulatedHigh) : Math.min(49, simulatedHigh));
      seasons.push({ age, year: `${2026 + index}-${String((2027 + index) % 100).padStart(2, '0')}`, team, teamDisplay: teamInfo?.displayName || team, level, wins, losses, seed: standing?.seed ?? null, conference: standing?.conference || '', conferenceLabel: standing?.conferenceLabel || '', conferenceRank: standing?.conferenceRank ?? null, playoff, playoffResult, playoffPpg, playoffGames, ppg: (totals.points / games).toFixed(1), rpg: (rebounds / games).toFixed(1), apg: (totals.assists / games).toFixed(1), spg: (totals.steals / games).toFixed(1), bpg: (totals.blocks / games).toFixed(1), honors, totals });
    }
    const totals = Object.fromEntries(Object.keys(seasons[0].totals).map(key => [key, key === 'singleGameHigh' ? Math.max(...seasons.map(season => season.totals[key])) : seasons.reduce((sum, season) => sum + season.totals[key], 0)]));
    const awards = {}; seasons.forEach(season => season.honors.forEach(honor => { awards[honor] = (awards[honor] || 0) + 1; }));
    const teamDisplay = window.SeasonSim?.teamByName?.(initialTeam)?.displayName || initialTeam;
    return { overall: baseOverall, name: '你的球员', role, position: positionForHeight(height), height, team: initialTeam, teamDisplay, age: retirementAge, ratings: { ...ratings }, seasons, totals, awards, seed: careerSeed };
  }

  const CAREER_ATTRIBUTE_DEFS = ATTRIBUTE_DEFS.filter(definition => definition.key !== 'frame');
  const CAREER_PLAYOFF_TACTICS = [
    { key: 'core', label: '核心主攻', note: '拉开空间，由你解决进攻', ppg: 1.08, apg: .97, winBoost: .015 },
    { key: 'team', label: '团队进攻', note: '多点传导，提升全队参与度', ppg: .96, apg: 1.08, winBoost: .015 },
    { key: 'defense', label: '防守优先', note: '压低节奏，先锁住对手', ppg: .92, apg: 1.00, winBoost: .018 }
  ];
  const CAREER_ALLSTAR_EVENTS = [
    { key: 'three', title: '三分大赛', rating: 'three', hint: '连续命中空心三分，比拼投篮稳定性。', options: [
      { key: 'steady', label: '稳健出手', bonus: 0, points: 2, honor: '全明星三分王', success: '你稳稳命中最后一球，拿下三分大赛冠军。', fail: '最后的花球偏出，你与冠军擦肩而过。' },
      { key: 'heat', label: '连续命中搏高分', bonus: -.12, points: 3, honor: '全明星三分王', success: '你连续命中花球，刷新了三分大赛纪录。', fail: '节奏太快，连续打铁，分数不理想。' }
    ] },
    { key: 'dunk', title: '扣篮大赛', rating: 'finish', hint: '用爆发力和创意征服评委。', options: [
      { key: 'safe', label: '保守动作', bonus: 0, points: 2, honor: '扣篮王', success: '你完成一记干净利落的大风车，评委给出高分。', fail: '动作完成度一般，评委反应平淡。' },
      { key: 'risk', label: '高难度动作', bonus: -.15, points: 3, honor: '扣篮王', success: '你完成了超高难度动作，全场起立欢呼。', fail: '动作失误，扣篮弹框而出。' }
    ] },
    { key: 'skills', title: '技巧挑战赛', rating: 'play', hint: '传球、运球和终结的综合考验。', options: [
      { key: 'steady', label: '稳妥传球', bonus: 0, points: 2, honor: '技巧王', success: '你一路稳扎稳打，拿下技巧挑战赛冠军。', fail: '最后一传出现偏差，时间被浪费。' },
      { key: 'flash', label: '花式运球', bonus: -.1, points: 3, honor: '技巧王', success: '你用花式运球晃过所有障碍，强势夺冠。', fail: '花式动作失误，球滚出了赛道。' }
    ] }
  ];
  const CAREER_CLUTCH_CHOICES = [
    { key: 'attack', label: '自己接管', note: '连续单打，命中率约六成，失败会被对手反击' },
    { key: 'pass', label: '吸引包夹分球', note: '为队友创造空位三分，失败可能被抢断' },
    { key: 'defense', label: '压节奏拼防守', note: '降低回合数，稳定限制对手得分' }
  ];
  const DAILY_SAVE_KEY = 'playerForgeDaily.v1';
  const DAILY_CHALLENGES = [
    { key: 'scorer', title: '得分狂潮', desc: '赢下比赛，并拿到 30 分以上', team: '凯尔特人', opponent: '湖人', metric: 'points', target: 30, base: { points: 18, assists: 4, rebounds: 5 } },
    { key: 'playmaker', title: '组织大师', desc: '赢下比赛，并送出 10 次以上助攻', team: '掘金', opponent: '勇士', metric: 'assists', target: 10, base: { points: 14, assists: 5, rebounds: 4 } },
    { key: 'glass', title: '篮板机器', desc: '赢下比赛，并抢下 12 个以上篮板', team: '湖人', opponent: '凯尔特人', metric: 'rebounds', target: 12, base: { points: 12, assists: 3, rebounds: 6 } },
    { key: 'closer', title: '关键杀手', desc: '赢下比赛，并净胜 8 分以上', team: '勇士', opponent: '掘金', metric: 'margin', target: 8, base: { points: 20, assists: 4, rebounds: 4 } }
  ];
  const DAILY_ACTIONS = [
    { key: 'shoot', label: '自己出手', note: '用个人得分解决问题', rating: 'shoot' },
    { key: 'pass', label: '组织进攻', note: '带动队友，累积助攻', rating: 'pass' },
    { key: 'defend', label: '专注防守', note: '压低对手得分，保护篮板', rating: 'defend' }
  ];
  const CAREER_ROUND_NAMES = ['第一轮', '第二轮', '分区决赛', '总决赛'];
  const CAREER_EVENTS = [
    {
      id: 'media_slump', category: '媒体', title: '手感低谷',
      text: '连续几场投篮失准，媒体开始质疑你的投篮选择。',
      options: [
        { label: '加练投篮，用表现回应', effect: { attr: 'three', amount: 1 }, result: '你在训练馆留到很晚，下一场手感明显回暖。' },
        { label: '减少出手，先做好防守', effect: { attr: 'defense', amount: 1, form: -.01 }, result: '你把精力放到防守端，球队认可了你的牺牲。' }
      ]
    },
    {
      id: 'locker_room', category: '更衣室', title: '球权之争',
      text: '队友公开抱怨球权分配，更衣室气氛开始变得紧张。',
      options: [
        { label: '召集队友开会，主动沟通', effect: { attr: 'play', amount: 1 }, result: '你把话说开，队友愿意继续信任你的组织。' },
        { label: '用训练和比赛说话', effect: { attr: 'clutch', amount: 1, form: -.01 }, result: '你没有多解释，但训练里的投入被所有人看在眼里。' }
      ]
    },
    {
      id: 'injury_choice', category: '伤病', title: '带伤出战',
      text: '脚踝有些不适，球队正处在冲击排名的关键阶段。',
      options: [
        { label: '咬牙出战，帮助球队', effect: { attr: 'clutch', amount: 1, form: -.02 }, result: '你带伤打完关键比赛，但身体状态出现了波动。' },
        { label: '轮休一场，彻底恢复', effect: { form: .02 }, result: '你选择休息，复出后身体状态更轻盈。' }
      ]
    },
    {
      id: 'coach_role', category: '教练', title: '角色调整',
      text: '教练希望你先从替补打起，换取第二阵容的稳定输出。',
      options: [
        { label: '接受安排，带好第二阵容', effect: { attr: 'play', amount: 1 }, result: '你接受了角色，第二阵容的进攻明显顺畅。' },
        { label: '和教练沟通，争取首发', effect: { attr: 'clutch', amount: 1, form: -.01 }, result: '你表达了态度，教练决定再给你一段时间证明自己。' }
      ]
    },
    {
      id: 'breakthrough', category: '成长', title: '技术突破',
      text: '训练师建议你开发一项新的进攻武器，但这会占用休息时间。',
      options: [
        { label: '每天加练新动作', effect: { attr: 'mid', amount: 1 }, result: '新动作开始进入比赛，你的进攻手段更丰富。' },
        { label: '保持原样，专注恢复', effect: { form: .02 }, result: '你没有急着改变，身体状态保持得不错。' }
      ]
    },
    {
      id: 'fan_backlash', category: '场外', title: '球迷质疑',
      text: '主场球迷对你的表现不满，社交媒体上出现了不少批评。',
      options: [
        { label: '公开回应，承担压力', effect: { attr: 'clutch', amount: 1, form: -.01 }, result: '你把压力揽到自己身上，队友反而更愿意支持你。' },
        { label: '关闭社媒，专注比赛', effect: { form: .01 }, result: '你远离噪音，训练和比赛状态更稳定。' }
      ]
    },
    {
      id: 'trade_rumor', category: '流言', title: '交易流言',
      text: '交易截止日前，你的名字频繁出现在流言里。',
      options: [
        { label: '公开表态愿意留队', effect: { attr: 'play', amount: 1 }, result: '你稳定了更衣室，球队气氛重新凝聚。' },
        { label: '保持沉默，专注比赛', effect: { attr: 'clutch', amount: 1, form: -.01 }, result: '你没有回应流言，把注意力全部放在球场上。' }
      ]
    },
    {
      id: 'veteran_mentor', category: '成长', title: '老将指点',
      text: '一位老将主动找你加练，愿意分享阅读比赛的经验。',
      options: [
        { label: '认真请教，打磨细节', effect: { attr: 'play', amount: 1 }, result: '你从老将身上学到了很多细节，组织进攻更从容。' },
        { label: '保持自己的节奏', effect: { attr: 'clutch', amount: 1 }, result: '你坚持自己的打法，关键时刻更加自信。' }
      ]
    },
    {
      id: 'contract_year', category: '合同', title: '合同年压力',
      condition: career => (career.contract?.years || 0) <= 1,
      text: '合同即将到期，外界都在讨论你的下一份合同。',
      options: [
        { label: '专注赢球，不理会数字', effect: { attr: 'defense', amount: 1 }, result: '你把注意力放在赢球上，防守端的投入更稳定。' },
        { label: '主动承担更多进攻', effect: { attr: 'three', amount: 1, form: -.01 }, result: '你增加了出手，数据更亮眼，但效率出现波动。' }
      ]
    },
    {
      id: 'playoff_push', category: '赛季', title: '冲刺阶段',
      text: '常规赛进入最后阶段，球队需要一波连胜稳住排名。',
      options: [
        { label: '提升强度，每场都拼', effect: { attr: 'clutch', amount: 1, form: -.02 }, result: '你提升了比赛强度，球队打出一波关键连胜。' },
        { label: '合理分配体能', effect: { form: .02 }, result: '你控制了自己的出场强度，为季后赛保留体能。' }
      ]
    },
    {
      id: 'family_time', category: '场外', title: '家庭时间',
      text: '密集赛程让你几乎没有时间陪伴家人。',
      options: [
        { label: '抽时间陪伴家人', effect: { form: .02 }, result: '你得到了难得的放松，回到球场后心态更平稳。' },
        { label: '留在训练馆加练', effect: { attr: 'finish', amount: 1, form: -.01 }, result: '你把时间投入训练，终结手感有所提升。' }
      ]
    },
    {
      id: 'leadership', category: '更衣室', title: '领袖责任',
      text: '球队遭遇连败，年轻球员开始失去信心。',
      options: [
        { label: '站出来鼓舞全队', effect: { attr: 'play', amount: 1 }, result: '你在更衣室里发声，球队重新找回凝聚力。' },
        { label: '用防守带动大家', effect: { attr: 'defense', amount: 1 }, result: '你用防守端的拼劲点燃了全队。' }
      ]
    },
    {
      id: 'coach_trust', category: '教练', title: '教练的信任',
      text: '教练在录像课后单独留下你，问你是否愿意承担更多组织任务。',
      options: [
        { label: '接受更多组织责任', effect: { attr: 'play', amount: 1 }, result: '你开始更多持球，队友也逐渐习惯围绕你跑位。' },
        { label: '先把防守做到极致', effect: { attr: 'defense', amount: 1 }, result: '你把精力放在防守端，教练认可了你的稳定性。' }
      ]
    },
    {
      id: 'all_star_snub', category: '媒体', title: '全明星落选',
      text: '全明星名单公布，你的名字没有出现，外界开始为你鸣不平。',
      options: [
        { label: '把落选当成动力', effect: { attr: 'clutch', amount: 1, form: .01 }, result: '你把不满转化成比赛里的攻击性，关键时刻更果断。' },
        { label: '保持平静，继续赢球', effect: { form: .02 }, result: '你没有让情绪影响球队，状态保持稳定。' }
      ]
    },
    {
      id: 'defensive_assignment', category: '教练', title: '防守任务',
      text: '下一场你将负责盯防对方核心，教练问你是否接受。',
      options: [
        { label: '接下最难的对位', effect: { attr: 'defense', amount: 1 }, result: '你在防守端投入更多，对位能力得到锻炼。' },
        { label: '用速度干扰对手', effect: { attr: 'speed', amount: 1 }, result: '你用脚步和速度限制对手，比赛节奏变得更快。' }
      ]
    },
    {
      id: 'bench_spark', category: '成长', title: '第二阵容',
      text: '球队希望你带领第二阵容，但这意味着你的出场时间会被切碎。',
      options: [
        { label: '接受角色，带动替补', effect: { attr: 'play', amount: 1 }, result: '第二阵容的进攻开始围绕你运转。' },
        { label: '保持个人攻击性', effect: { attr: 'clutch', amount: 1, form: -.01 }, result: '你在有限时间里保持侵略性，数据略有起伏。' }
      ]
    },
    {
      id: 'media_praise', category: '媒体', title: '聚光灯',
      text: '一场高光表现后，媒体开始把你称作球队的未来。',
      options: [
        { label: '保持谦逊，继续训练', effect: { attr: 'play', amount: 1 }, result: '你没有沉浸在赞扬里，训练态度得到认可。' },
        { label: '享受压力，承担更多', effect: { attr: 'clutch', amount: 1, form: .01 }, result: '你开始享受关键时刻的聚光灯。' }
      ]
    },
    {
      id: 'playoff_lesson', category: '季后赛', title: '季后赛教训',
      text: '季后赛的强度让你意识到，常规赛的打法需要调整。',
      options: [
        { label: '研究录像，提升阅读比赛', effect: { attr: 'play', amount: 1 }, result: '你花更多时间研究对手，组织判断更成熟。' },
        { label: '加强关键球训练', effect: { attr: 'clutch', amount: 1 }, result: '你在关键回合的处理更加稳定。' }
      ]
    },
    {
      id: 'legacy_pressure', category: '生涯', title: '历史地位',
      text: '外界开始讨论你的历史地位，每一场比赛都被放在放大镜下。',
      options: [
        { label: '把注意力放回比赛', effect: { attr: 'clutch', amount: 1, form: .01 }, result: '你屏蔽了噪音，关键时刻更加专注。' },
        { label: '用更全面的表现回应', effect: { attr: 'play', amount: 1 }, result: '你用组织和防守回应质疑，比赛影响力更全面。' }
      ]
    }
  ];

  function careerOverallFromRatings(ratings) {
    const values = CAREER_ATTRIBUTE_DEFS.map(definition => Number(ratings[definition.key]) || 0);
    return values.length ? clamp(Math.round(values.reduce((sum, value) => sum + value, 0) / values.length), 40, 99) : 70;
  }

  function careerRealTeamNames() {
    const names = window.SeasonSim?.teamNames?.() || [];
    return names.filter(name => window.SeasonSim?.teamByName?.(name));
  }

  function careerRosterFor(teamName) {
    const target = window.SeasonSim?.normalizeTeamName?.(teamName) || '';
    return (state.players || []).filter(player => (window.SeasonSim?.normalizeTeamName?.(player.team) || '') === target);
  }

  function resolveDraftTeam(overall) {
    const names = careerRealTeamNames();
    const ranked = names.map(name => {
      const rating = window.SeasonSim?.teamStrengthFor?.(name, state.players, '', 75);
      return { name, strength: rating?.strength ?? 75, rosterSize: rating?.rosterSize ?? 0 };
    }).filter(item => item.rosterSize >= 8).sort((a, b) => a.strength - b.strength);
    if (!ranked.length) return '雷霆';
    const pool = overall >= 90 ? ranked.slice(0, 8) : overall >= 80 ? ranked.slice(0, 16) : ranked;
    return pool[Math.floor(Math.random() * pool.length)].name;
  }

  function createInteractiveCareer() {
    const ratings = buildRatings();
    const baseOverall = calculatedOverall() || 70;
    const height = num(state.locked.frame?.display) || 198;
    const role = height <= 193 ? '后卫' : height >= 208 || (height >= 201 && ratings.rebound > ratings.play + 10) ? '内线' : '锋线';
    const retirementAge = baseOverall >= 90 ? 40 : baseOverall >= 85 ? 39 : baseOverall >= 80 ? 38 : baseOverall >= 75 ? 36 : baseOverall >= 70 ? 34 : 32;
    const team = window.SeasonSim?.teamByName?.(state.draftTeam)?.name || resolveDraftTeam(baseOverall);
    const teamInfo = window.SeasonSim?.teamByName?.(team);
    return {
      name: '你的球员',
      role,
      position: positionForHeight(height),
      height,
      baseOverall,
      overall: baseOverall,
      ratings: { ...ratings },
      age: 20,
      team,
      teamDisplay: teamInfo?.displayName || team,
      draftTeam: team,
      draftYear: new Date().getFullYear(),
      startYear: new Date().getFullYear(),
      contract: { years: 4, role: '新秀', salary: marketSalaryFor(baseOverall, 20, baseOverall) },
      retirementAge,
      retirementDecisionAge: Math.max(30, retirementAge - 2),
      form: 1,
      seasons: [],
      totals: {},
      awards: {},
      decisions: [],
      eventIds: [],
      eventShown: false,
      seed: (Math.floor(Math.random() * 0x7fffffff) + 1) >>> 0
    };
  }

  function startInteractiveCareer() {
    clearTimers();
    state.career = createInteractiveCareer();
    state.pendingCareerSeason = null;
    state.playoffState = null;
    ensureLeagueLedger();
    refreshUserContract();
    if (state.league) {
      const userTeam = canonicalTeamName(state.career.team);
      if (state.league.userTeam !== userTeam) {
        normalizeTeamLedger(userTeam);
        state.league.userTeam = userTeam;
      }
    }
    state.page = 'career-hub';
    state.careerPhase = 'training';
    startCareerTraining(true);
  }

  function refreshCareerTotals(career) {
    if (!career.seasons.length) { career.totals = {}; career.awards = {}; return; }
    const keys = Object.keys(career.seasons[0].totals || {});
    career.totals = Object.fromEntries(keys.map(key => [
      key,
      key === 'singleGameHigh'
        ? Math.max(...career.seasons.map(season => Number(season.totals[key]) || 0))
        : career.seasons.reduce((sum, season) => sum + (Number(season.totals[key]) || 0), 0)
    ]));
    career.awards = {};
    career.seasons.forEach(season => season.honors.forEach(honor => { career.awards[honor] = (career.awards[honor] || 0) + 1; }));
  }

  function careerRoleMultiplier(career) {
    const role = career.contract?.role || '新秀';
    return {
      '绝对核心': { ppg: 1.05, apg: 1.02 },
      '双核': { ppg: 1.01, apg: 1.01 },
      '争冠拼图': { ppg: .94, apg: .97 },
      '新秀': { ppg: .98, apg: .98 }
    }[role] || { ppg: 1, apg: 1 };
  }

  function careerTargetRaw(overall, age) {
    const baseDecline = Math.pow(Math.max(0, age - 32), 1.32) * 1.12;
    const lateDecline = age > 35 ? Math.pow(age - 35, 1.3) * .55 : 0;
    const growth = age <= 27
      ? (age - 20) * 1.35
      : age <= 32
        ? 9.5
        : 9.5 - baseDecline - lateDecline;
    return clamp(overall + growth, 45, 99);
  }

  function applyCareerDecline(career) {
    const target = careerTargetRaw(career.baseOverall, career.age);
    let points = Math.max(0, Math.round((career.overall - target) * 9));
    if (!points) return { points: 0, changes: {} };
    const total = points;
    const order = ['speed', 'defense', 'rebound', 'finish', 'mid', 'clutch', 'dribble', 'play', 'three'];
    const changes = {};
    for (const key of order) {
      while (points > 0 && Number(career.ratings[key]) > 45) {
        career.ratings[key] -= 1;
        changes[key] = (changes[key] || 0) + 1;
        points -= 1;
      }
    }
    career.overall = careerOverallFromRatings(career.ratings);
    return { points: total - points, changes };
  }

  function ensureCareerTeam(career) {
    const info = window.SeasonSim?.teamByName?.(career.team);
    const roster = info ? careerRosterFor(info.name) : [];
    if (info && roster.length >= 8) return info.name;
    const fallback = careerRealTeamNames().find(name => careerRosterFor(name).length >= 8) || '雷霆';
    career.team = fallback;
    career.teamDisplay = window.SeasonSim?.teamByName?.(fallback)?.displayName || fallback;
    return fallback;
  }

  function startCareerTraining(isFirst) {
    const career = state.career;
    if (!career) return;
    const decline = applyCareerDecline(career);
    const target = careerTargetRaw(career.baseOverall, career.age);
    let budget = Math.max(0, Math.round((target - career.overall) * 9));
    if (isFirst) budget += 9;
    // 每年至少 8 点训练点，避免达到年龄目标后完全无法提升。
    budget = Math.min(27, Math.max(8, budget));
    const bonus = Math.max(0, Number(career.trainingBonus) || 0);
    career.trainingBonus = 0;
    budget += bonus;
    career.training = {
      budget,
      points: budget,
      bonus,
      spent: 0,
      allocation: {},
      original: { ...career.ratings },
      decline,
      isFirst: !!isFirst
    };
    career.phase = 'training';
    renderCareerTraining();
  }

  function renderCareerTraining() {
    const career = state.career;
    if (!career?.training) return;
    clearTimers();
    state.page = 'career-training';
    const training = career.training;
    const canSpend = CAREER_ATTRIBUTE_DEFS.some(definition => training.points > 0 && Number(career.ratings[definition.key]) < 99);
    if (!canSpend && training.points > 0) training.points = 0;
    const rows = CAREER_ATTRIBUTE_DEFS.map(definition => {
      const value = Number(career.ratings[definition.key]) || 0;
      const disabled = training.points <= 0 || value >= 99;
      const tone = value >= 90 ? '#d92b2b' : value >= 80 ? '#d97706' : value >= 60 ? '#2f6db3' : '#7a7f87';
      return `<div class="career-attribute-row"><div class="career-attribute-name"><strong>${definition.label}</strong></div><div class="career-attribute-bar" aria-hidden="true"><i style="width:${clamp(value, 0, 100)}%;background:${tone}"></i></div><b>${value}</b><button class="career-plus" data-career-attr="${definition.key}" type="button" ${disabled ? 'disabled' : ''}>＋</button></div>`;
    }).join('');
    const declineKeys = Object.keys(training.decline.changes || {});
    const declineText = declineKeys.length
      ? `<p class="career-decline-note">年龄衰退：${declineKeys.map(key => `${CAREER_ATTRIBUTE_DEFS.find(item => item.key === key)?.label || key} −${training.decline.changes[key]}`).join(' · ')}</p>`
      : '';
    screen.innerHTML = `<section class="history-screen career-flow-screen">
      <header class="topbar"><div><p class="eyebrow">TRAINING CAMP</p><h1>休赛期训练</h1></div><button id="career-training-reset" class="secondary-button career-reset-top" type="button" ${training.spent ? '' : 'disabled'}>重置分配</button></header>
      <p class="intro">${training.isFirst ? '新秀训练营：把额外训练点分配到你想强化的能力上。' : '把本赛季的训练点分配到你想提升的属性上。'}${training.bonus ? ` 赛季目标奖励 +${training.bonus} 点。` : ''}</p>
      <section class="panel career-training-panel">
        <div class="career-training-head"><div><span>可分配点数</span><strong>${training.points}</strong></div><div class="career-training-ovr"><span>OVR</span><strong>${careerOverallFromRatings(career.ratings)}</strong></div></div>
        ${declineText}
        <div class="career-attribute-list">${rows}</div>
      </section>
      <div class="career-flow-actions"><button id="career-training-confirm" class="primary-button" type="button" ${training.points > 0 ? 'disabled' : ''}>${training.points > 0 ? `还剩 ${training.points} 点` : '完成训练'}</button></div>
    </section>`;
    resetScrollPosition();
    screen.querySelectorAll('[data-career-attr]').forEach(button => {
      button.onclick = () => {
        const key = button.dataset.careerAttr;
        if (training.points <= 0 || Number(career.ratings[key]) >= 99) return;
        career.ratings[key] = clamp((Number(career.ratings[key]) || 0) + 1, 40, 99);
        training.allocation[key] = (training.allocation[key] || 0) + 1;
        training.points -= 1;
        training.spent += 1;
        renderCareerTraining();
      };
    });
    document.getElementById('career-training-reset').onclick = () => {
      career.ratings = { ...training.original };
      training.points = training.budget;
      training.spent = 0;
      training.allocation = {};
      renderCareerTraining();
    };
    document.getElementById('career-training-confirm').onclick = () => {
      career.overall = careerOverallFromRatings(career.ratings);
      career.decisions.push({ type: 'training', season: career.seasons.length + 1, spent: training.spent, allocation: { ...training.allocation } });
      career.training = null;
      showCareerHub();
    };
  }

  function applyCareerEventEffect(career, effect) {
    if (!effect) return;
    if (effect.attr && effect.amount) {
      career.ratings[effect.attr] = clamp((Number(career.ratings[effect.attr]) || 0) + Number(effect.amount), 40, 99);
    }
    if (effect.form) career.form = clamp((Number(career.form) || 1) + Number(effect.form), .95, 1.05);
    career.overall = careerOverallFromRatings(career.ratings);
  }

  function pickCareerEvent(career) {
    const eligible = CAREER_EVENTS.filter(event => !event.condition || event.condition(career));
    let pool = eligible.filter(event => !career.eventIds.includes(event.id));
    if (!pool.length) pool = eligible;
    if (!pool.length) return null;
    const event = pool[Math.floor(Math.random() * pool.length)];
    career.eventIds.push(event.id);
    return event;
  }

  function showCareerEventModal(event, onDone) {
    const career = state.career;
    if (!career || !event) { onDone?.(); return; }
    document.getElementById('career-event-modal')?.remove();
    const overlay = document.createElement('div');
    overlay.id = 'career-event-modal';
    overlay.className = 'career-event-overlay';
    const effectText = effect => {
      const parts = [];
      if (effect?.attr) parts.push(`${CAREER_ATTRIBUTE_DEFS.find(item => item.key === effect.attr)?.label || effect.attr} ${effect.amount > 0 ? '+' : ''}${effect.amount}`);
      if (effect?.form) parts.push(`本季状态 ${effect.form > 0 ? '+' : ''}${Math.round(effect.form * 100)}%`);
      return parts.join(' · ') || '状态变化';
    };
    overlay.innerHTML = `<section class="career-event-dialog" role="dialog" aria-modal="true" aria-label="${esc(event.title)}">
      <p class="eyebrow">CAREER EVENT · ${esc(event.category)}</p>
      <h2>${esc(event.title)}</h2>
      <p class="career-event-copy">${esc(event.text)}</p>
      <div class="career-modal-options">${event.options.map((option, index) => `<button class="career-modal-option" data-career-event-choice="${index}" type="button"><strong>${esc(option.label)}</strong><small>${effectText(option.effect)}</small></button>`).join('')}</div>
    </section>`;
    document.body.appendChild(overlay);
    overlay.querySelectorAll('[data-career-event-choice]').forEach(button => {
      button.onclick = () => {
        const option = event.options[Number(button.dataset.careerEventChoice)];
        applyCareerEventEffect(career, option.effect);
        career.decisions.push({ type: 'event', season: career.seasons.length + 1, eventId: event.id, choice: option.label });
        overlay.innerHTML = `<section class="career-event-dialog" role="dialog" aria-modal="true" aria-label="${esc(event.title)}">
          <p class="eyebrow">CAREER EVENT · RESULT</p>
          <h2>${esc(event.title)}</h2>
          <p class="career-event-copy">${esc(option.result)}</p>
          <div class="career-result-effects"><span>当前总评</span><strong>${career.overall}</strong><span>本季状态</span><strong>${Math.round((career.form || 1) * 100)}%</strong></div>
          <button id="career-event-resume" class="primary-button" type="button">继续赛季</button>
        </section>`;
        document.getElementById('career-event-resume').onclick = () => {
          overlay.remove();
          onDone?.();
        };
      };
    });
  }

  function showCareerHub() {
    const career = state.career;
    if (!career) return;
    clearTimers();
    ensureLeagueLedger();
    refreshUserContract();
    if (state.league) {
      const hubTeam = canonicalTeamName(career.team);
      if (state.league.userTeam !== hubTeam) {
        normalizeTeamLedger(hubTeam);
        state.league.userTeam = hubTeam;
      }
    }
    const teamInfo = window.SeasonSim?.teamByName?.(career.team);
    if (teamInfo) career.teamDisplay = teamInfo.displayName || teamInfo.name;
    state.page = 'career-hub';
    career.phase = 'ready';
    const nextYear = career.startYear + career.seasons.length;
    const seasons = career.seasons.slice().reverse().map(season => `<article class="career-season-row"><div class="career-season-main"><strong>${esc(season.year)}</strong><small>${esc(season.teamDisplay || season.team)} · ${season.age} 岁</small></div><div class="career-season-stats"><b>${season.ppg}</b><span>分</span><b>${season.rpg}</b><span>板</span><b>${season.apg}</b><span>助</span></div></article>`).join('');
    screen.innerHTML = `<section class="history-screen career-hub-screen">
      <header class="topbar"><div><p class="eyebrow">MY CAREER</p><h1>生涯中枢</h1></div><span class="status-chip">第 ${career.seasons.length + 1} 季</span></header>
      <section class="panel career-player-panel"><div class="career-player-main"><div><p class="eyebrow">${esc(career.teamDisplay)} · ${career.contract?.role || '球员'}</p><h2>${esc(career.name)}</h2><p class="career-player-meta">${career.age} 岁 · ${esc(career.position || career.role)} · OVR ${career.overall}</p></div><div class="career-player-side"><span>合同</span><strong>${career.contract?.years || 0} 年</strong><small>$${Number(career.contract?.salary || 0).toFixed(1)}M</small>${(career.contract?.years || 0) <= 1 ? '<em class="career-contract-year">合同年</em>' : ''}</div></div><div class="career-player-stats"><div><span>总得分</span><strong>${Number(career.totals?.points || 0).toLocaleString('zh-CN')}</strong></div><div><span>总冠军</span><strong>${career.awards?.['总冠军'] || 0}</strong></div><div><span>MVP</span><strong>${career.awards?.['常规赛 MVP'] || 0}</strong></div></div></section>
      <div class="career-flow-actions is-paired"><button id="career-trade-center" class="secondary-button" type="button">球队交易</button><button id="career-start-season" class="primary-button" type="button">开始 ${nextYear}-${String((nextYear + 1) % 100).padStart(2, '0')} 赛季</button></div>
      <section class="panel career-season-log"><div class="career-section-head"><h2>生涯记录</h2><span>${career.seasons.length} SEASONS${career.seasons.length > 4 ? ' · 最近 4 季' : ''}</span></div><div class="career-season-list">${seasons || '<p class="muted">新秀赛季即将开始，你的第一个赛季会从这里写入。</p>'}</div></section>
    </section>`;
    resetScrollPosition();
    document.getElementById('career-trade-center').onclick = () => showTradeCenter();
    document.getElementById('career-start-season').onclick = () => startCareerSeason();
  }

  function tradePlayerRow(item, side) {
    const grade = tradeValueGrade(item);
    const input = item.isUser
      ? '<input type="checkbox" disabled data-locked="1" aria-label="你不能交易自己">'
      : `<input type="checkbox" data-side="${side}" data-id="${esc(item.id)}" aria-label="${esc(item.name)}">`;
    return `<label class="trade-player-row${item.isUser ? ' is-user' : ''}" data-row="${esc(item.id)}">${input}<span class="trade-row-name">${esc(item.name)}${item.isUser ? '<em>你</em>' : ''}</span><small>${esc(playerPositionCode(item.position) || '球员')} · ${item.ovr} OVR</small><b>$${Number(item.salary || 0).toFixed(1)}M</b><em>${item.years || 0}年</em><i class="trade-grade grade-${grade.grade.toLowerCase()}">${grade.grade}</i></label>`;
  }

  function showTradeCenter() {
    const career = state.career;
    if (!career) return;
    clearTimers();
    ensureLeagueLedger();
    refreshUserContract();
    state.page = 'career-trade';
    const team = canonicalTeamName(career.team);
    const info = capStatus(teamPayroll(team));
    const roster = teamCapRoster(team);
    const rows = roster.map(item => {
      const grade = tradeValueGrade(item);
      return `<div class="trade-row${item.isUser ? ' is-user' : ''}"><span class="trade-row-name">${esc(item.name)}${item.isUser ? '（你）' : ''}</span><small>${esc(playerPositionCode(item.position) || '球员')} · ${item.ovr} OVR</small><b>$${Number(item.salary || 0).toFixed(1)}M</b><em>${item.years || 0}年</em><i class="trade-grade grade-${grade.grade.toLowerCase()}">${grade.grade}</i></div>`;
    }).join('');
    screen.innerHTML = `<section class="history-screen career-flow-screen trade-center-screen">
      <header class="topbar"><div><p class="eyebrow">FRONT OFFICE · TRADE CENTER</p><h1>球队交易</h1></div><span class="status-chip">${esc(teamDisplayName(team))}</span></header>
      <section class="panel trade-cap-panel">
        <div class="trade-cap-head"><div><span>球队总薪资</span><strong>$${info.payroll.toFixed(1)}M</strong></div><div><span>工资帽空间</span><strong class="${info.space >= 0 ? 'is-positive' : 'is-negative'}">${info.space >= 0 ? '+' : ''}$${info.space.toFixed(1)}M</strong></div></div>
        <div class="trade-cap-lines"><span>工资帽 $${SALARY_CAP}M</span><span>税线 $${TAX_LINE}M</span><span>第一土豪线 $${FIRST_APRON}M</span><span>第二土豪线 $${SECOND_APRON}M</span></div>
        <p class="trade-cap-status status-${info.status}">${capStatusLabel(info.status)}</p>
      </section>
      <section class="panel trade-roster-panel"><div class="career-section-head"><h2>薪资名单</h2><span>${roster.length} / 15</span></div><div class="trade-roster">${rows}</div></section>
      <p class="intro trade-intro">交易只能在休赛期和赛季开始前进行；每边最多 4 人。交易判定只看薪资：双方薪资差不超过 25%，且交易后双方总薪资不得超过第二土豪线 $221.686M。前 15 人计入工资帽。</p>
      <div class="career-flow-actions is-paired"><button id="trade-back" class="secondary-button" type="button">返回生涯中枢</button><button id="trade-start" class="primary-button" type="button">发起交易</button></div>
    </section>`;
    resetScrollPosition();
    document.getElementById('trade-back').onclick = showCareerHub;
    document.getElementById('trade-start').onclick = showTradeTeams;
  }

  function showTradeTeams() {
    const career = state.career;
    if (!career) return;
    clearTimers();
    ensureLeagueLedger();
    state.page = 'career-trade-teams';
    const userTeam = canonicalTeamName(career.team);
    const teams = careerRealTeamNames().filter(name => canonicalTeamName(name) !== userTeam).map(name => {
      const info = capStatus(teamPayroll(name));
      return { name, display: teamDisplayName(name), strength: teamStrengthValue(name), info };
    }).sort((a, b) => b.strength - a.strength);
    screen.innerHTML = `<section class="history-screen career-flow-screen trade-teams-screen">
      <header class="topbar"><div><p class="eyebrow">TRADE CENTER · SELECT TEAM</p><h1>选择交易球队</h1></div><span class="status-chip">${teams.length} 队</span></header>
      <p class="intro">选择一支球队查看双方薪资名单并构建交易。</p>
      <div class="trade-team-grid">${teams.map(team => `<button class="trade-team-card" data-team="${esc(team.name)}" type="button">${logoImg(team.name, 'trade-team-logo', team.name)}<strong>${esc(team.display)}</strong><small>实力 ${team.strength.toFixed(1)} · $${team.info.payroll.toFixed(1)}M</small><em class="status-${team.info.status}">${capStatusLabel(team.info.status)}</em></button>`).join('')}</div>
      <div class="career-flow-actions"><button id="trade-teams-back" class="secondary-button" type="button">返回</button></div>
    </section>`;
    resetScrollPosition();
    screen.querySelectorAll('[data-team]').forEach(button => {
      button.onclick = () => showTradeBuilder(button.dataset.team);
    });
    document.getElementById('trade-teams-back').onclick = showTradeCenter;
  }

  function showTradeBuilder(partnerName) {
    const career = state.career;
    if (!career) return;
    clearTimers();
    ensureLeagueLedger();
    state.page = 'career-trade-builder';
    const userTeam = canonicalTeamName(career.team);
    const partnerTeam = canonicalTeamName(partnerName);
    const userRoster = teamCapRoster(userTeam);
    const partnerRoster = teamCapRoster(partnerTeam);
    screen.innerHTML = `<section class="history-screen career-flow-screen trade-builder-screen">
      <header class="topbar"><div><p class="eyebrow">TRADE BUILDER</p><h1>${esc(teamDisplayName(userTeam))} ↔ ${esc(teamDisplayName(partnerTeam))}</h1></div><span class="status-chip">每边最多 4 人</span></header>
      <div id="trade-summary" class="panel trade-summary"></div>
      <section class="panel trade-side-panel"><div class="career-section-head"><h2>我方送出</h2><span>${esc(teamDisplayName(userTeam))}</span></div><div class="trade-player-list">${userRoster.map(item => tradePlayerRow(item, 'out')).join('')}</div></section>
      <section class="panel trade-side-panel"><div class="career-section-head"><h2>对方送出</h2><span>${esc(teamDisplayName(partnerTeam))}</span></div><div class="trade-player-list">${partnerRoster.map(item => tradePlayerRow(item, 'in')).join('')}</div></section>
      <div class="career-flow-actions is-paired"><button id="trade-builder-back" class="secondary-button" type="button">返回</button><button id="trade-evaluate" class="primary-button" type="button" disabled>评估交易</button></div>
    </section>`;
    resetScrollPosition();
    const inputs = [...screen.querySelectorAll('input[data-side]')];
    const selected = side => inputs.filter(input => input.dataset.side === side && input.checked).map(input => input.dataset.id);
    const refreshSummary = () => {
      const outIds = selected('out');
      const inIds = selected('in');
      const outgoing = userRoster.filter(item => outIds.includes(item.id));
      const incoming = partnerRoster.filter(item => inIds.includes(item.id));
      const userOut = outgoing.reduce((sum, item) => sum + (Number(item.salary) || 0), 0);
      const userIn = incoming.reduce((sum, item) => sum + (Number(item.salary) || 0), 0);
      const userMatch = salaryMatch(userTeam, userOut, userIn);
      const partnerMatch = salaryMatch(partnerTeam, userIn, userOut);
      const userCount = teamAllRoster(userTeam).length - outgoing.length + incoming.length;
      const partnerCount = teamAllRoster(partnerTeam).length - incoming.length + outgoing.length;
      const userPayrollAfter = roundSalary(teamPayroll(userTeam) - userOut + userIn);
      const partnerPayrollAfter = roundSalary(teamPayroll(partnerTeam) - userIn + userOut);
      document.getElementById('trade-summary').innerHTML = `<div class="trade-summary-team"><span>我方送出</span><strong>$${roundSalary(userOut).toFixed(1)}M</strong><small>收回 $${roundSalary(userIn).toFixed(1)}M · ${userMatch.ok ? '薪资配平通过' : esc(userMatch.reason || '薪资差不通过')}</small></div><div class="trade-summary-team"><span>对方送出</span><strong>$${roundSalary(userIn).toFixed(1)}M</strong><small>收回 $${roundSalary(userOut).toFixed(1)}M · ${partnerMatch.ok ? '薪资配平通过' : esc(partnerMatch.reason || '薪资差不通过')}</small></div><div class="trade-summary-counts"><span>我方名单 ${userCount}</span><span>对方名单 ${partnerCount}</span><span class="${userPayrollAfter > SECOND_APRON ? 'is-over-apron' : ''}">我方交易后 $${userPayrollAfter.toFixed(1)}M</span><span class="${partnerPayrollAfter > SECOND_APRON ? 'is-over-apron' : ''}">对方交易后 $${partnerPayrollAfter.toFixed(1)}M</span><span>上限 $${SECOND_APRON}M</span></div>`;
      document.getElementById('trade-evaluate').disabled = !outgoing.length || !incoming.length;
    };
    const refreshSelection = () => {
      const outCount = selected('out').length;
      const inCount = selected('in').length;
      inputs.forEach(input => {
        if (input.dataset.locked) return;
        const full = input.dataset.side === 'out' ? outCount >= 4 : inCount >= 4;
        input.disabled = !input.checked && full;
        input.closest('.trade-player-row')?.classList.toggle('is-selected', input.checked);
      });
      refreshSummary();
    };
    inputs.forEach(input => { input.onchange = refreshSelection; });
    refreshSelection();
    document.getElementById('trade-builder-back').onclick = showTradeTeams;
    document.getElementById('trade-evaluate').onclick = () => {
      showTradeReview(partnerTeam, selected('out'), selected('in'));
    };
  }

  function evaluateTrade(partnerName, outgoingIds, incomingIds) {
    const career = state.career;
    const userTeam = canonicalTeamName(career.team);
    const partnerTeam = canonicalTeamName(partnerName);
    const userRoster = teamCapRoster(userTeam);
    const partnerRoster = teamCapRoster(partnerTeam);
    const outgoing = userRoster.filter(item => outgoingIds.includes(item.id) && !item.isUser);
    const incoming = partnerRoster.filter(item => incomingIds.includes(item.id));
    const reasons = [];
    if (!outgoing.length) reasons.push('请选择至少一名我方球员');
    if (!incoming.length) reasons.push('请选择至少一名对方球员');
    if (outgoing.length > 4 || incoming.length > 4) reasons.push('每边最多 4 名球员');
    const userOut = outgoing.reduce((sum, item) => sum + (Number(item.salary) || 0), 0);
    const userIn = incoming.reduce((sum, item) => sum + (Number(item.salary) || 0), 0);
    const userAll = teamAllRoster(userTeam).length;
    const partnerAll = teamAllRoster(partnerTeam).length;
    const userCount = userAll - outgoing.length + incoming.length;
    const partnerCount = partnerAll - incoming.length + outgoing.length;
    const userMatch = salaryMatch(userTeam, userOut, userIn);
    if (!userMatch.ok) reasons.push(`我方：${userMatch.reason}`);
    const partnerMatch = salaryMatch(partnerTeam, userIn, userOut);
    if (!partnerMatch.ok) reasons.push(`对方：${partnerMatch.reason}`);
    const userPayrollAfter = roundSalary(teamPayroll(userTeam) - userOut + userIn);
    const partnerPayrollAfter = roundSalary(teamPayroll(partnerTeam) - userIn + userOut);
    if (userPayrollAfter > SECOND_APRON) reasons.push(`我方交易后总薪资 $${userPayrollAfter.toFixed(1)}M 超过第二土豪线 $${SECOND_APRON}M`);
    if (partnerPayrollAfter > SECOND_APRON) reasons.push(`对方交易后总薪资 $${partnerPayrollAfter.toFixed(1)}M 超过第二土豪线 $${SECOND_APRON}M`);
    return {
      ok: reasons.length === 0, reasons, userOut: roundSalary(userOut), userIn: roundSalary(userIn),
      userCount, partnerCount, userMatch, partnerMatch, userPayrollAfter, partnerPayrollAfter
    };
  }

  function executeTrade(partnerName, outgoingIds, incomingIds) {
    const evaluation = evaluateTrade(partnerName, outgoingIds, incomingIds);
    if (!evaluation.ok) return evaluation;
    const userTeam = canonicalTeamName(state.career.team);
    const partnerTeam = canonicalTeamName(partnerName);
    const move = (id, team) => {
      const player = (state.players || []).find(item => ledgerPlayerId(item) === id);
      if (player) player.team = team;
      const meta = state.league?.players?.[id];
      if (meta) meta.team = team;
    };
    outgoingIds.forEach(id => move(id, partnerTeam));
    incomingIds.forEach(id => move(id, userTeam));
    return evaluation;
  }

  function showTradeReview(partnerName, outgoingIds, incomingIds) {
    const career = state.career;
    if (!career) return;
    clearTimers();
    const userTeam = canonicalTeamName(career.team);
    const partnerTeam = canonicalTeamName(partnerName);
    const evaluation = evaluateTrade(partnerTeam, outgoingIds, incomingIds);
    const outgoing = teamCapRoster(userTeam).filter(item => outgoingIds.includes(item.id));
    const incoming = teamCapRoster(partnerTeam).filter(item => incomingIds.includes(item.id));
    state.page = 'career-trade-review';
    const list = items => items.map(item => `<div><strong>${esc(item.name)}</strong><small>${item.ovr} OVR · $${Number(item.salary || 0).toFixed(1)}M</small></div>`).join('') || '<p class="muted">未选择</p>';
    screen.innerHTML = `<section class="history-screen career-flow-screen trade-review-screen">
      <header class="topbar"><div><p class="eyebrow">TRADE REVIEW</p><h1>交易评估</h1></div><span class="status-chip">${esc(teamDisplayName(userTeam))}</span></header>
      <section class="panel trade-review-panel">
        <div class="trade-review-team"><h2>我方送出</h2>${list(outgoing)}</div>
        <div class="trade-review-team"><h2>对方送出</h2>${list(incoming)}</div>
        <div class="trade-review-result ${evaluation.ok ? 'is-ok' : 'is-bad'}">${evaluation.ok ? '交易可以达成' : '交易无法达成'}</div>
        ${evaluation.ok ? '<p class="trade-review-note">双方薪资差在 25% 区间内，且交易后总薪资不超过第二土豪线。确认后将立即更新两队名单与薪资。</p>' : `<ul class="trade-review-reasons">${evaluation.reasons.map(reason => `<li>${esc(reason)}</li>`).join('')}</ul>`}
      </section>
      <div class="career-flow-actions is-paired"><button id="trade-review-back" class="secondary-button" type="button">返回修改</button>${evaluation.ok ? '<button id="trade-confirm" class="primary-button" type="button">确认交易</button>' : ''}</div>
    </section>`;
    resetScrollPosition();
    document.getElementById('trade-review-back').onclick = () => showTradeBuilder(partnerTeam);
    const confirm = document.getElementById('trade-confirm');
    if (confirm) confirm.onclick = () => {
      confirm.disabled = true;
      const result = executeTrade(partnerTeam, outgoingIds, incomingIds);
      if (result.ok) showTradeResult(partnerTeam, outgoing, incoming);
      else showTradeReview(partnerTeam, outgoingIds, incomingIds);
    };
  }

  function showTradeResult(partnerName, outgoing, incoming) {
    const career = state.career;
    if (!career) return;
    clearTimers();
    const userTeam = canonicalTeamName(career.team);
    const partnerTeam = canonicalTeamName(partnerName);
    state.page = 'career-trade-result';
    const info = capStatus(teamPayroll(userTeam));
    const names = items => items.map(item => esc(item.name)).join('、') || '无';
    screen.innerHTML = `<section class="history-screen career-flow-screen trade-result-screen">
      <header class="topbar"><div><p class="eyebrow">TRADE COMPLETE</p><h1>交易达成</h1></div><span class="status-chip">${esc(teamDisplayName(userTeam))}</span></header>
      <section class="panel trade-news-card">
        <div class="trade-news-teams"><div>${logoImg(userTeam, 'trade-news-logo', userTeam)}<span>${esc(teamDisplayName(userTeam))}</span></div><b>⇄</b><div>${logoImg(partnerTeam, 'trade-news-logo', partnerTeam)}<span>${esc(teamDisplayName(partnerTeam))}</span></div></div>
        <div class="trade-news-block"><span>我方送出</span><strong>${names(outgoing)}</strong></div>
        <div class="trade-news-block"><span>我方得到</span><strong>${names(incoming)}</strong></div>
        <p class="trade-news-meta">薪资总额 $${info.payroll.toFixed(1)}M · ${capStatusLabel(info.status)} · 新阵容将在下赛季生效</p>
      </section>
      <div class="career-flow-actions is-paired"><button id="trade-result-center" class="secondary-button" type="button">继续运作</button><button id="trade-result-hub" class="primary-button" type="button">返回生涯中枢</button></div>
    </section>`;
    resetScrollPosition();
    writeCareerSnapshot();
    document.getElementById('trade-result-center').onclick = showTradeCenter;
    document.getElementById('trade-result-hub').onclick = showCareerHub;
  }

  function buildSeasonGoals(career, standing) {
    const preview = careerPreviewStats(career);
    const projectedWins = Math.max(20, Math.min(70, Number(standing?.wins) || 41));
    const winTarget = Math.min(82, projectedWins + 3);
    const ppgTarget = Math.max(10, Math.round(preview.ppg - 1));
    const secondary = career.role === '内线'
      ? { key: 'boards', label: `场均篮板达到 ${Math.max(4, Math.round(preview.rpg - .5))}`, target: Math.max(4, Math.round(preview.rpg - .5)), metric: 'rpg' }
      : { key: 'assists', label: `场均助攻达到 ${Math.max(3, Math.round(preview.apg - .5))}`, target: Math.max(3, Math.round(preview.apg - .5)), metric: 'apg' };
    const contractYear = (Number(career.contract?.years) || 0) <= 1;
    const goals = [
      { key: 'wins', label: `球队赢下 ${winTarget} 场`, target: winTarget, metric: 'wins' },
      { key: 'scoring', label: `场均得分达到 ${ppgTarget}`, target: ppgTarget, metric: 'ppg' },
      secondary,
      { key: 'playoffs', label: '打进季后赛', target: 1, metric: 'playoffs' }
    ];
    if (contractYear) goals.push({ key: 'contract', label: '合同年：完成至少 3 项赛季目标', target: 3, metric: 'completedGoals' });
    return { goals, contractYear };
  }

  function evaluateSeasonGoals(pending, season) {
    const values = {
      wins: Number(season.wins) || 0,
      ppg: Number(season.ppg) || 0,
      rpg: Number(season.rpg) || 0,
      apg: Number(season.apg) || 0,
      // 常规赛结算时季后赛还没打；拿到季后赛种子即视为完成“打进季后赛”。
      playoffs: (season.playoff && season.playoff !== '未进季后赛') || pending.standing?.seed ? 1 : 0
    };
    const results = (pending.goals || []).filter(goal => goal.metric !== 'completedGoals').map(goal => ({
      ...goal,
      value: values[goal.metric] ?? 0,
      done: Number(values[goal.metric] || 0) >= Number(goal.target || 0)
    }));
    const completed = results.filter(goal => goal.done).length;
    (pending.goals || []).filter(goal => goal.metric === 'completedGoals').forEach(goal => {
      results.push({ ...goal, value: completed, done: completed >= Number(goal.target || 0) });
    });
    const totalDone = results.filter(goal => goal.done).length;
    pending.goalResults = results;
    pending.goalCompleted = totalDone;
    pending.goalReward = totalDone * 2 + (totalDone === results.length ? 2 : 0);
    return results;
  }

  function seasonGoalsHtml(pending) {
    const goals = pending.goalResults || pending.goals || [];
    if (!goals.length) return '';
    const done = goals.filter(goal => goal.done).length;
    return `<section class="panel career-goal-panel"><div class="career-section-head"><h2>赛季目标</h2><span>${pending.goalResults ? `${done} / ${goals.length} 完成` : 'SEASON GOALS'}</span></div><div class="career-goal-list">${goals.map(goal => {
      const value = pending.goalResults ? `完成值 ${Number(goal.value).toFixed(goal.metric === 'wins' || goal.metric === 'playoffs' ? 0 : 1)}` : `目标 ${goal.metric === 'playoffs' ? '季后赛' : Number(goal.target).toFixed(goal.metric === 'wins' ? 0 : 1)}`;
      return `<div class="career-goal-row${goal.done ? ' is-done' : pending.goalResults ? ' is-missed' : ''}"><span>${goal.done ? '✓' : pending.goalResults ? '✕' : '·'}</span><strong>${esc(goal.label)}</strong><small>${esc(value)}</small></div>`;
    }).join('')}</div>${pending.goalResults ? `<p class="career-sim-note">完成目标奖励训练点：+${pending.goalReward || 0}${pending.contractYear && pending.goalCompleted >= 3 ? ' · 合同年身价提升' : ''}</p>` : ''}</section>`;
  }

  function startCareerSeason() {
    const career = state.career;
    if (!career) return;
    const team = ensureCareerTeam(career);
    const seed = (career.seed + career.seasons.length * 7919) >>> 0;
    if (!window.SeasonSim?.buildStandings) {
      showCareerHub();
      return;
    }
    const standings = window.SeasonSim.buildStandings({ players: state.players, userTeam: team, userLevel: career.overall, seed });
    const standing = standings.teams.find(row => row.name === team) || null;
    const seasonGoals = buildSeasonGoals(career, standing);
    state.pendingCareerSeason = { standings, standing, seed, team, year: career.startYear + career.seasons.length, seasonEventDone: false, goals: seasonGoals.goals, contractYear: seasonGoals.contractYear };
    career.phase = 'season';
    showCareerSeasonSimulation();
  }

  function careerPreviewStats(career) {
    const level = career.overall;
    const ratings = career.ratings;
    const role = career.role;
    const form = Number(career.form) || 1;
    const roleMultiplier = careerRoleMultiplier(career);
    const minutes = clamp(16 + (level - 65) * .62 - Math.max(0, career.age - 34) * .35, 12, 37);
    const activity = clamp(minutes / 32, .55, 1.08);
    return {
      ppg: clamp(careerPpgFromRatings(ratings, level) * form * roleMultiplier.ppg, 1.5, 32),
      rpg: careerRpg(ratings, role, activity),
      apg: careerApg(ratings, role, activity, roleMultiplier),
      spg: careerSpg(ratings, activity),
      bpg: careerBpg(ratings, role, activity)
    };
  }

  function showCareerSeasonSimulation() {
    const career = state.career;
    const pending = state.pendingCareerSeason;
    if (!career || !pending) return;
    clearTimers();
    state.page = 'career-sim';
    career.phase = 'season';
    const standing = pending.standing;
    const wins = Math.max(0, Math.min(82, Number(standing?.wins) || 41));
    const losses = 82 - wins;
    const results = Array.from({ length: 82 }, (_, index) => index < wins ? 'W' : 'L');
    const rng = window.SeasonSim?.createRng ? window.SeasonSim.createRng(pending.seed ^ 0x51ED270B) : Math.random;
    for (let index = results.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(rng() * (index + 1));
      [results[index], results[swap]] = [results[swap], results[index]];
    }
    const preview = careerPreviewStats(career);
    const seasonTotals = { points: 0, rebounds: 0, assists: 0, steals: 0, blocks: 0 };
    let index = 0;
    let recordWins = 0;
    let recordLosses = 0;
    const seasonEvent = pending.seasonEventDone ? null : (Math.random() >= .25 ? pickCareerEvent(career) : null);
    const eventTrigger = seasonEvent ? 20 + Math.floor(rng() * 45) : -1;
    let eventResolved = !seasonEvent;
    pending.gameLog = [];
    screen.innerHTML = `<section class="history-screen career-flow-screen career-sim-screen">
      <header class="topbar"><div><p class="eyebrow">SEASON SIMULATION · ${pending.year}-${String((pending.year + 1) % 100).padStart(2, '0')}</p><h1>${esc(career.teamDisplay)}</h1></div><span class="status-chip career-sim-record" id="career-sim-record">0 - 0</span></header>
      <section class="panel career-sim-panel">
        <div class="career-sim-title"><div><span>${career.age} 岁 · ${esc(career.position || career.role)}</span><strong>常规赛</strong></div><div class="career-sim-legend"><span><i class="win-dot"></i>胜</span><span><i class="loss-dot"></i>负</span></div></div>
        <div class="career-sim-stats">
          <div><span>得分</span><strong id="career-sim-ppg">${preview.ppg.toFixed(1)}</strong></div>
          <div><span>篮板</span><strong id="career-sim-rpg">${preview.rpg.toFixed(1)}</strong></div>
          <div><span>助攻</span><strong id="career-sim-apg">${preview.apg.toFixed(1)}</strong></div>
          <div><span>抢断</span><strong id="career-sim-spg">${preview.spg.toFixed(1)}</strong></div>
          <div><span>盖帽</span><strong id="career-sim-bpg">${preview.bpg.toFixed(1)}</strong></div>
        </div>
        <div class="career-sim-grid" id="career-sim-grid">${results.map((_, gameIndex) => `<span class="career-game-cell" data-game="${gameIndex}" aria-label="第 ${gameIndex + 1} 场">${gameIndex + 1}</span>`).join('')}</div>
      </section>
      ${seasonGoalsHtml(pending)}
      <div class="career-flow-actions"><button id="career-sim-continue" class="primary-button" type="button" disabled>${standing?.seed ? '进入季后赛' : '查看赛季结果'}</button></div>
    </section>`;
    resetScrollPosition();
    const recordElement = document.getElementById('career-sim-record');
    const progressGrid = document.getElementById('career-sim-grid');
    const statElements = {
      ppg: document.getElementById('career-sim-ppg'),
      rpg: document.getElementById('career-sim-rpg'),
      apg: document.getElementById('career-sim-apg'),
      spg: document.getElementById('career-sim-spg'),
      bpg: document.getElementById('career-sim-bpg')
    };
    let previousCell = null;
    const tick = () => {
      if (state.page !== 'career-sim') return;
      if (index >= results.length) return;
      const gameIndex = index;
      const result = results[index];
      const points = Math.max(0, Math.round(preview.ppg + (rng() * 2 - 1) * Math.max(3, preview.ppg * .35)));
      const rebounds = Math.max(0, Math.round(preview.rpg + (rng() * 2 - 1) * Math.max(1, preview.rpg * .5)));
      const assists = Math.max(0, Math.round(preview.apg + (rng() * 2 - 1) * Math.max(1, preview.apg * .5)));
      const steals = Math.max(0, Math.round((preview.spg + (rng() * 2 - 1) * 1.2) * 10) / 10);
      const blocks = Math.max(0, Math.round((preview.bpg + (rng() * 2 - 1) * 1) * 10) / 10);
      pending.gameLog.push({ game: gameIndex + 1, result, points, rebounds, assists, steals, blocks });
      const cell = progressGrid.querySelector(`[data-game="${gameIndex}"]`);
      if (cell) {
        if (previousCell) previousCell.classList.remove('is-current');
        cell.classList.add(result === 'W' ? 'is-win' : 'is-loss');
        cell.classList.add('is-current');
        previousCell = cell;
      }
      if (result === 'W') recordWins += 1;
      else recordLosses += 1;
      recordElement.textContent = `${recordWins} - ${recordLosses}`;
      seasonTotals.points += points;
      seasonTotals.rebounds += rebounds;
      seasonTotals.assists += assists;
      seasonTotals.steals += steals;
      seasonTotals.blocks += blocks;
      const played = gameIndex + 1;
      statElements.ppg.textContent = (seasonTotals.points / played).toFixed(1);
      statElements.rpg.textContent = (seasonTotals.rebounds / played).toFixed(1);
      statElements.apg.textContent = (seasonTotals.assists / played).toFixed(1);
      statElements.spg.textContent = (seasonTotals.steals / played).toFixed(1);
      statElements.bpg.textContent = (seasonTotals.blocks / played).toFixed(1);
      index += 1;
      if (seasonEvent && !eventResolved && index >= eventTrigger) {
        eventResolved = true;
        showCareerEventModal(seasonEvent, () => {
          pending.seasonEventDone = true;
          state.loadTimers.push(setTimeout(tick, 35));
        });
        return;
      }
      if (index >= results.length) {
        progressGrid.querySelectorAll('.career-game-cell.is-current').forEach(node => node.classList.remove('is-current'));
        const button = document.getElementById('career-sim-continue');
        if (button) button.disabled = false;
        return;
      }
      state.loadTimers.push(setTimeout(tick, 35));
    };
    document.getElementById('career-sim-continue').onclick = () => {
      showCareerRegularSeasonResult();
    };
    state.loadTimers.push(setTimeout(tick, 180));
  }

  function careerPlayoffStrength(teamName) {
    const rating = window.SeasonSim?.teamStrengthFor?.(teamName, state.players, state.career?.team || '', state.career?.overall || 75);
    return Number(rating?.strength) || 75;
  }

  function simulateNpcCareerSeries(a, b, rng) {
    let aWins = 0;
    let bWins = 0;
    const homePattern = [0, 0, 1, 1, 0, 1, 0];
    for (let gameIndex = 0; gameIndex < 7 && aWins < 4 && bWins < 4; gameIndex += 1) {
      const aHome = homePattern[gameIndex] === 0;
      const diff = careerPlayoffStrength(a.name) - careerPlayoffStrength(b.name) + (aHome ? 2 : -2);
      const chance = clamp(.5 + diff * .06, .2, .82);
      if (rng() < chance) aWins += 1;
      else bWins += 1;
    }
    return aWins === 4 ? a : b;
  }

  function buildCareerPlayoffBracket(career, pending) {
    const standing = pending.standing;
    if (!standing) return null;
    const seeds = pending.standings.teams.filter(team => team.conference === standing.conference && team.seed).sort((a, b) => a.seed - b.seed);
    const otherSeeds = pending.standings.teams.filter(team => team.conference !== standing.conference && team.seed).sort((a, b) => a.seed - b.seed);
    if (seeds.length < 8 || otherSeeds.length < 8) return null;
    const pairs = [[0, 7], [3, 4], [2, 5], [1, 6]];
    const userPairIndex = pairs.findIndex(([high, low]) => seeds[high].name === career.team || seeds[low].name === career.team);
    if (userPairIndex < 0) return null;
    const rng = window.SeasonSim?.createRng ? window.SeasonSim.createRng(pending.seed ^ 0x7F4A7C15) : Math.random;
    const firstWinners = pairs.map(([high, low], index) => index === userPairIndex ? null : simulateNpcCareerSeries(seeds[high], seeds[low], rng));
    const userPair = pairs[userPairIndex];
    const firstOpponent = seeds[userPair[0]].name === career.team ? seeds[userPair[1]] : seeds[userPair[0]];
    const secondOpponent = firstWinners[userPairIndex % 2 === 0 ? userPairIndex + 1 : userPairIndex - 1];
    const otherHalfPairs = userPairIndex < 2 ? [2, 3] : [0, 1];
    const otherHalfWinner = simulateNpcCareerSeries(firstWinners[otherHalfPairs[0]], firstWinners[otherHalfPairs[1]], rng);
    const otherFirst = pairs.map(([high, low]) => simulateNpcCareerSeries(otherSeeds[high], otherSeeds[low], rng));
    const otherSecond = [
      simulateNpcCareerSeries(otherFirst[0], otherFirst[1], rng),
      simulateNpcCareerSeries(otherFirst[2], otherFirst[3], rng)
    ];
    const otherChampion = simulateNpcCareerSeries(otherSecond[0], otherSecond[1], rng);
    return {
      seeds,
      otherSeeds,
      userPairIndex,
      firstOpponent,
      secondOpponent,
      thirdOpponent: otherHalfWinner,
      finalsOpponent: otherChampion,
      rng
    };
  }

  function startCareerPlayoffs() {
    const career = state.career;
    const pending = state.pendingCareerSeason;
    if (!career || !pending?.standing?.seed) return;
    const bracket = buildCareerPlayoffBracket(career, pending);
    if (!bracket) return;
    state.playoffState = { ...bracket, round: 1, roundName: CAREER_ROUND_NAMES[0], path: [], series: null, opponent: null, hasHome: false };
    state.page = 'career-playoff-round';
    career.phase = 'playoffs';
    showCareerPlayoffRound();
  }

  function showCareerPlayoffRound() {
    const career = state.career;
    const pending = state.pendingCareerSeason;
    const ps = state.playoffState;
    if (!career || !pending || !ps) return;
    const opponent = ps.round === 1 ? ps.firstOpponent : ps.round === 2 ? ps.secondOpponent : ps.round === 3 ? ps.thirdOpponent : ps.finalsOpponent;
    if (!opponent) return;
    ps.opponent = opponent;
    ps.roundName = CAREER_ROUND_NAMES[ps.round - 1] || '季后赛';
    ps.series = null;
    ps.hasHome = ps.round === 4 ? (pending.standing.wins >= opponent.wins) : (pending.standing.seed < opponent.seed);
    clearTimers();
    state.page = 'career-playoff-round';
    career.phase = 'playoffs';
    const pathRows = ps.path.map(item => `<div class="career-series-path-row"><span>${esc(item.round)}</span><strong>${esc(item.opponentDisplayName || item.opponent)}</strong><small>${item.wins}-${item.losses}</small></div>`).join('');
    screen.innerHTML = `<section class="history-screen career-flow-screen">
      <header class="topbar"><div><p class="eyebrow">PLAYOFFS · ${esc(ps.roundName)}</p><h1>${esc(ps.roundName)} · vs ${esc(opponent.displayName || opponent.name)}</h1></div><span class="status-chip">${esc(pending.standing.conferenceLabel || '')} · ${pending.standing.seed} 号种子</span></header>
      <section class="panel career-matchup-panel"><div class="career-matchup-row"><div class="career-matchup-team"><span>你</span><strong>${esc(career.teamDisplay)}</strong><small>${esc(pending.standing.conferenceLabel || '')}第 ${pending.standing.seed} 种子</small></div><b class="career-matchup-vs">VS</b><div class="career-matchup-team away"><span>对手</span><strong>${esc(opponent.displayName || opponent.name)}</strong><small>${esc(opponent.conferenceLabel || '')}第 ${opponent.seed} 种子</small></div></div></section>
      ${pathRows ? `<section class="panel career-series-path">${pathRows}</section>` : ''}
      <p class="intro">先到 4 胜晋级。每场比赛开始前都会选择本场战术。</p>
      <div class="career-flow-actions"><button id="career-round-start" class="primary-button" type="button">进入系列赛</button></div>
    </section>`;
    resetScrollPosition();
    document.getElementById('career-round-start').onclick = () => startCareerSeries(null);
  }

  function startCareerSeries(tactic) {
    const ps = state.playoffState;
    if (!ps) return;
    ps.series = { userWins: 0, oppWins: 0, games: [], tactic, pendingTactic: null, adOffered: {}, adUsed: false };
    state.page = 'career-playoff-series';
    renderCareerSeries();
  }

  function showCareerGameTactic() {
    const career = state.career;
    const ps = state.playoffState;
    const series = ps?.series;
    if (!career || !ps || !series) return;
    clearTimers();
    state.page = 'career-game-tactic';
    const gameNumber = series.games.length + 1;
    const opponent = ps.opponent;
    screen.innerHTML = `<section class="history-screen career-flow-screen">
      <header class="topbar"><div><p class="eyebrow">G${gameNumber} · 战术选择</p><h1>${esc(career.teamDisplay)} vs ${esc(opponent.displayName || opponent.name)}</h1></div><span class="status-chip">${series.userWins} - ${series.oppWins}</span></header>
      <p class="intro">每一场比赛开始前都要选择本场战术。战术只影响这一场，选好后立即开始比赛。</p>
      <div class="career-choice-list career-tactic-list">${CAREER_PLAYOFF_TACTICS.map(tactic => `<button class="career-choice" data-game-tactic="${tactic.key}" type="button"><strong>${tactic.label}</strong><small>${tactic.note}</small><em>得分 ×${tactic.ppg.toFixed(2)} · 助攻 ×${tactic.apg.toFixed(2)}</em></button>`).join('')}</div>
      <div class="career-flow-actions"><button id="career-tactic-back" class="secondary-button" type="button">返回系列赛</button></div>
    </section>`;
    resetScrollPosition();
    screen.querySelectorAll('[data-game-tactic]').forEach(button => {
      button.onclick = () => {
        series.pendingTactic = CAREER_PLAYOFF_TACTICS.find(item => item.key === button.dataset.gameTactic) || CAREER_PLAYOFF_TACTICS[0];
        const gameNumber = series.games.length + 1;
        // 系列赛后段、赛点战和抢七才插入末节关键回合，避免每场都打断节奏。
        if (gameNumber >= 5 || series.userWins === 3 || series.oppWins === 3) showCareerClutchMoment();
        else maybeCareerAdBeforeGame();
      };
    });
    document.getElementById('career-tactic-back').onclick = renderCareerSeries;
  }

  function resolveCareerClutch(key) {
    const ps = state.playoffState;
    const rng = ps?.rng || Math.random;
    if (key === 'attack') {
      return rng() < 0.62
        ? { key, label: '自己接管', text: '你在末节连续单打命中，个人连拿 6 分。', points: 6, assists: 0, rebounds: 0, oppDelta: 0, winBoost: .04 }
        : { key, label: '自己接管', text: '你强行出手打铁，对手抓住机会反击得手。', points: 0, assists: 0, rebounds: 0, oppDelta: 3, winBoost: -.03 };
    }
    if (key === 'pass') {
      return rng() < 0.6
        ? { key, label: '吸引包夹分球', text: '你吸引包夹后连续送出妙传，队友命中两记三分。', points: 0, assists: 3, rebounds: 0, oppDelta: 0, winBoost: .05 }
        : { key, label: '吸引包夹分球', text: '传球线路被对手预判抢断，反击丢分。', points: 0, assists: 0, rebounds: 0, oppDelta: 3, winBoost: -.03 };
    }
    return { key: 'defense', label: '压节奏拼防守', text: '你压住节奏并送出关键防守，对手末节只得到 3 分。', points: 0, assists: 0, rebounds: 2, oppDelta: -3, winBoost: .03 };
  }

  function showCareerClutchMoment() {
    const career = state.career;
    const ps = state.playoffState;
    const series = ps?.series;
    if (!career || !ps || !series) return;
    clearTimers();
    state.page = 'career-clutch';
    const gameNumber = series.games.length + 1;
    screen.innerHTML = `<section class="history-screen career-flow-screen">
      <header class="topbar"><div><p class="eyebrow">G${gameNumber} · CLUTCH TIME</p><h1>末节关键回合</h1></div><span class="status-chip">${series.userWins} - ${series.oppWins}</span></header>
      <section class="panel career-clutch-panel"><div class="career-clutch-score"><div><span>你</span><strong>${esc(career.teamDisplay)}</strong></div><b>VS</b><div class="away"><span>对手</span><strong>${esc(ps.opponent.displayName || ps.opponent.name)}</strong></div></div>
      <p class="intro">比赛最后两分钟，双方分差在一个回合内。选择你的处理方式，结果会直接影响本场比分和胜负概率。</p>
      <div class="career-choice-list">${CAREER_CLUTCH_CHOICES.map(choice => `<button class="career-choice" data-clutch-choice="${choice.key}" type="button"><strong>${choice.label}</strong><small>${choice.note}</small></button>`).join('')}</div>
      </section>
      <div class="career-flow-actions"><button id="career-clutch-skip" class="secondary-button" type="button">交给队友，直接模拟</button><button id="career-clutch-back" class="back-button" type="button">返回战术选择</button></div>
    </section>`;
    resetScrollPosition();
    screen.querySelectorAll('[data-clutch-choice]').forEach(button => {
      button.onclick = () => {
        series.pendingClutch = resolveCareerClutch(button.dataset.clutchChoice);
        maybeCareerAdBeforeGame();
      };
    });
    document.getElementById('career-clutch-skip').onclick = () => { series.pendingClutch = null; maybeCareerAdBeforeGame(); };
    document.getElementById('career-clutch-back').onclick = showCareerGameTactic;
  }

  function renderCareerSeries() {
    const career = state.career;
    const ps = state.playoffState;
    const series = ps?.series;
    if (!career || !ps || !series) return;
    clearTimers();
    state.page = 'career-playoff-series';
    career.phase = 'playoffs';
    const opponent = ps.opponent;
    const gameCells = Array.from({ length: 7 }, (_, index) => {
      const game = series.games[index];
      const className = game ? (game.win ? 'is-win' : 'is-loss') : (index === series.games.length ? 'is-next' : '');
      return `<span class="career-series-game ${className}">G${index + 1}</span>`;
    }).join('');
    const last = series.games[series.games.length - 1];
    const lastReport = last
      ? `<div class="career-series-last"><strong>G${last.game} ${last.win ? '胜' : '负'} ${last.userScore}-${last.oppScore}</strong><small>${last.points} 分 · ${last.rebounds} 板 · ${last.assists} 助${last.clutch ? ` · 关键回合：${esc(last.clutch.label)}` : ''}${last.home ? ' · 主场' : ' · 客场'}</small></div>`
      : '<p class="career-sim-note">系列赛尚未开始，先模拟第 1 场。</p>';
    screen.innerHTML = `<section class="history-screen career-flow-screen">
      <header class="topbar"><div><p class="eyebrow">PLAYOFFS · ${esc(ps.roundName)}</p><h1>${esc(career.teamDisplay)} vs ${esc(opponent.displayName || opponent.name)}</h1></div><span class="status-chip">${series.userWins} - ${series.oppWins}</span></header>
      <section class="panel career-series-panel">
        <div class="career-series-score"><div><span>你</span><strong>${esc(career.teamDisplay)}</strong><small>${esc(pendingSeedText(ps))}</small></div><b>${series.userWins}<em>:</em>${series.oppWins}</b><div class="away"><span>对手</span><strong>${esc(opponent.displayName || opponent.name)}</strong><small>${esc(opponent.conferenceLabel || '')}第 ${opponent.seed} 种子</small></div></div>
        <div class="career-series-games">${gameCells}</div>
        ${lastReport}
      </section>
      <p class="career-sim-note">先到 4 胜晋级 · ${ps.hasHome ? '你拥有主场优势' : '对手拥有主场优势'} · ${series.games.length ? '上一场战术' : '本场战术'}：${esc(series.tactic?.label || '未选择')} · 大比分 2-2 或对手赛点时可观看广告锁定本场胜利</p>
      <div class="career-flow-actions"><button id="career-series-next" class="primary-button" type="button">选择战术 · 第 ${series.games.length + 1} 场</button></div>
    </section>`;
    resetScrollPosition();
    document.getElementById('career-series-next').onclick = () => showCareerGameTactic();
  }

  function pendingSeedText(ps) {
    const pending = state.pendingCareerSeason;
    return pending?.standing?.seed ? `${pending.standing.conferenceLabel || ''}第 ${pending.standing.seed} 种子` : '你的球队';
  }

  function showCareerAdOffer(onResult) {
    const ps = state.playoffState;
    const series = ps?.series;
    if (!series) return;
    document.getElementById('career-ad-modal')?.remove();
    const overlay = document.createElement('div');
    overlay.id = 'career-ad-modal';
    overlay.className = 'career-event-overlay';
    const label = series.userWins === 2 && series.oppWins === 2 ? '大比分 2-2' : '对手拿到赛点';
    overlay.innerHTML = `<section class="career-event-dialog career-ad-dialog" role="dialog" aria-modal="true" aria-label="决胜时刻">
      <p class="eyebrow">DECISION · ${label}</p>
      <h2>决胜时刻</h2>
      <p class="career-event-copy">本场将决定系列赛走势。观看广告可以锁定本场胜利。</p>
      <div class="career-ad-actions"><button id="career-ad-watch" class="primary-button" type="button">看广告锁定本场胜利</button><button id="career-ad-skip" class="secondary-button" type="button">继续比赛</button></div>
    </section>`;
    document.body.appendChild(overlay);
    document.getElementById('career-ad-skip').onclick = () => { overlay.remove(); onResult(false); };
    document.getElementById('career-ad-watch').onclick = async () => {
      const button = document.getElementById('career-ad-watch');
      if (!window.GoatRewardAds?.watch) { window.GoatNotice?.show('广告能力暂不可用'); return; }
      button.disabled = true;
      const ok = await window.GoatRewardAds.watch('career_playoff_force_win', button);
      if (ok) {
        series.adUsed = true;
        overlay.remove();
        onResult(true);
      } else {
        button.disabled = false;
      }
    };
  }

  function maybeCareerAdBeforeGame() {
    const ps = state.playoffState;
    const series = ps?.series;
    if (!series || series.userWins >= 4 || series.oppWins >= 4) return;
    const offerKey = series.userWins === 2 && series.oppWins === 2 ? 'tied' : series.oppWins === 3 ? 'match-point' : '';
    if (offerKey && !series.adOffered[offerKey]) {
      series.adOffered[offerKey] = true;
      showCareerAdOffer(forceWin => simulateCareerPlayoffGame(forceWin));
      return;
    }
    simulateCareerPlayoffGame(false);
  }

  // ---- Playoff game broadcast + box score ----
  const CAREER_POSITION_LABELS = { PG: '控卫', SG: '分卫', SF: '小前', PF: '大前', C: '中锋' };
  const careerPositionLabel = position => CAREER_POSITION_LABELS[String(position || '').split('/')[0].trim().toUpperCase()] || '球员';
  const careerPositionCode = position => String(position || '').split('/')[0].trim().toUpperCase();

  function careerGameRng(seed) {
    const value = (Number(seed) >>> 0) || 1;
    return window.SeasonSim?.createRng ? window.SeasonSim.createRng(value) : Math.random;
  }

  function careerAllocate(total, weights) {
    const out = weights.map(() => 0);
    if (!(total > 0) || !weights.length) return out;
    const sum = weights.reduce((acc, weight) => acc + Math.max(0, weight), 0) || 1;
    const raw = weights.map(weight => total * Math.max(0, weight) / sum);
    let rest = total;
    raw.forEach((value, index) => { out[index] = Math.floor(value); rest -= out[index]; });
    const order = raw.map((value, index) => ({ index, frac: value - Math.floor(value) })).sort((a, b) => b.frac - a.frac);
    for (let index = 0; rest > 0 && order.length; index += 1, rest -= 1) out[order[index % order.length].index] += 1;
    return out;
  }

  function careerWeightedPick(rows, weightOf, rng) {
    if (!rows.length) return null;
    const weights = rows.map(row => Math.max(0, Number(weightOf(row)) || 0));
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    if (!(total > 0)) return rows[Math.floor(rng() * rows.length)];
    let roll = rng() * total;
    for (let index = 0; index < rows.length; index += 1) {
      roll -= weights[index];
      if (roll <= 0) return rows[index];
    }
    return rows[rows.length - 1];
  }

  function careerShootingLine(points, posCode, rating, rng) {
    const guard = posCode === 'PG' || posCode === 'SG';
    let threes = 0;
    const maxThrees = Math.min(6, Math.floor(points / 3));
    const chance = (guard ? .5 : posCode === 'SF' ? .32 : .12) * (.6 + rating / 200);
    while (threes < maxThrees && rng() < chance) threes += 1;
    const remaining = points - threes * 3;
    const ftm = remaining % 2;
    const twos = Math.max(0, (remaining - ftm) / 2);
    const fgm = threes + twos;
    const fga = fgm + Math.max(0, Math.round(fgm * (.5 + rng() * .4) + rng() * 2));
    const tpa = threes + Math.max(0, Math.round(threes * .8 + rng() * 3));
    const fta = ftm + Math.round(rng() * (ftm ? 2 : 3));
    return { fgm, fga, tpm: threes, tpa, ftm, fta };
  }

  function buildCareerTeamBox(teamName, score, rng, userLine) {
    const roster = careerRosterFor(teamName).slice().sort((a, b) => (num(b['能力']) || 0) - (num(a['能力']) || 0));
    const picked = [];
    if (userLine) picked.push({ name: userLine.name, position: userLine.position, rating: userLine.rating, height: userLine.height, user: true, fixed: userLine });
    roster.forEach(player => {
      if (picked.length >= 9) return;
      if (userLine && player.name === userLine.name) return;
      picked.push({ name: player.name, position: player['位置'], rating: num(player['能力']) || 70, height: num(player['身高 · cm']) || 198, user: false });
    });
    while (picked.length < 9) picked.push({ name: `替补 ${picked.length + 1}`, position: 'SF', rating: 68, height: 198, user: false });
    const minutesPattern = [35, 34, 33, 32, 31, 26, 20, 15, 14];
    const rows = picked.map((player, index) => ({
      name: player.name || '球员',
      position: player.position,
      posLabel: careerPositionLabel(player.position),
      posCode: careerPositionCode(player.position),
      rating: player.rating,
      height: player.height || 198,
      min: minutesPattern[index] || 12,
      user: !!player.user,
      fixed: player.fixed || null
    }));
    const fixedPoints = userLine ? Math.max(0, Math.min(score, userLine.points)) : 0;
    const points = careerAllocate(Math.max(0, score - fixedPoints), rows.map(row => row.user ? 0 : Math.pow(Math.max(4, row.rating - 42), 1.55) * (['PG', 'SG'].includes(row.posCode) ? 1.08 : row.posCode === 'C' ? .92 : 1)));
    rows.forEach((row, index) => { row.pts = row.fixed ? fixedPoints : points[index]; });
    const totalRebounds = Math.round(40 + rng() * 9);
    const fixedRebounds = userLine ? Math.max(0, Math.min(totalRebounds, userLine.rebounds)) : 0;
    const reboundShares = careerAllocate(Math.max(0, totalRebounds - fixedRebounds), rows.map(row => row.user ? 0 : Math.max(1, (row.height - 190) * .9 + (row.rating - 60) * .5 + (row.posCode === 'C' ? 8 : row.posCode === 'PF' ? 5 : row.posCode === 'SF' ? 2 : 0))));
    rows.forEach((row, index) => { row.reb = row.fixed ? fixedRebounds : reboundShares[index]; });
    const totalAssists = Math.round(23 + rng() * 7);
    const fixedAssists = userLine ? Math.max(0, Math.min(totalAssists, userLine.assists)) : 0;
    const assistShares = careerAllocate(Math.max(0, totalAssists - fixedAssists), rows.map(row => row.user ? 0 : Math.max(1, (row.rating - 60) * .6 + (row.posCode === 'PG' ? 9 : row.posCode === 'SG' ? 3 : row.posCode === 'SF' ? 2 : 0))));
    rows.forEach((row, index) => { row.ast = row.fixed ? fixedAssists : assistShares[index]; });
    rows.forEach(row => Object.assign(row, careerShootingLine(row.pts, row.posCode, row.rating, rng)));
    return rows.sort((a, b) => b.min - a.min || b.pts - a.pts);
  }

  function buildCareerGameBox(career, opponent, result, rng) {
    return {
      user: buildCareerTeamBox(career.team, result.userScore, rng, { name: career.name, position: career.position || career.role, rating: career.overall, height: career.height, points: result.points, rebounds: result.rebounds, assists: result.assists }),
      opponent: buildCareerTeamBox(opponent.name, result.oppScore, rng, null)
    };
  }

  function careerTemplateFill(text, names) {
    return String(text || '').replace(/\[([^\]]+)\]/g, (_, key) => names[key] || names['球员名'] || '');
  }

  function careerFeedNames(rows, rivalRows, actor, assister) {
    const byPosition = label => (rows.find(row => row.posLabel === label) || rows[0] || {}).name || '队友';
    const topScorer = list => (list.slice().sort((a, b) => b.pts - a.pts)[0] || {}).name || '核心';
    return {
      球员名: (actor && actor.name) || topScorer(rows),
      控球后卫: byPosition('控卫'),
      得分后卫: byPosition('分卫'),
      小前锋: byPosition('小前'),
      大前锋: byPosition('大前'),
      中锋: byPosition('中锋'),
      核心球员: topScorer(rows),
      对方核心: topScorer(rivalRows),
      对方角色球员: (rivalRows[1] || rivalRows[0] || {}).name || '对手',
      对方中锋: (rivalRows.find(row => row.posLabel === '中锋') || rivalRows[0] || {}).name || '对手',
      我方中锋: byPosition('中锋'),
      助攻球员: (assister && assister.name) || byPosition('控卫'),
      对方球员: (actor && actor.name) || topScorer(rivalRows)
    };
  }

  function careerPickTemplate(key, rng, fallback) {
    const list = window.HistoryLive?.templates?.[key];
    if (Array.isArray(list) && list.length) return list[Math.floor(rng() * list.length)];
    return fallback;
  }

  function careerJoinShot(release, made) {
    const head = String(release || '').trim();
    let tail = String(made || '').trim();
    if (head.includes('三分')) tail = tail.replace(/^三分线外/, '').replace(/^三分/, '');
    if (head.includes('中距离')) tail = tail.replace(/^中距离/, '');
    if (head.includes('低位')) tail = tail.replace(/^低位/, '');
    if (head.includes('篮下')) tail = tail.replace(/^篮下/, '');
    if (!tail) tail = '命中！';
    return `${head}，${tail}`;
  }

  function careerPlayText(play, box, rng) {
    const own = play.side === 'user' ? box.user : box.opponent;
    const rival = play.side === 'user' ? box.opponent : box.user;
    const names = careerFeedNames(own, rival, play.scorer, play.assister);
    const fill = text => careerTemplateFill(text, names);
    if (!play.points) {
      const action = rng();
      if (action < .44) {
        const key = (play.scorer.posCode === 'C' || play.scorer.posCode === 'PF') && rng() < .55 ? 'lowPostRelease' : (rng() < .5 ? 'midRelease' : 'layRelease');
        const missKey = key === 'lowPostRelease' ? 'lowPostMiss' : key === 'midRelease' ? 'midMiss' : 'layMiss';
        const rebound = careerWeightedPick(rival, row => row.reb + 1, rng) || rival[0];
        const boardText = careerTemplateFill(careerPickTemplate('defenseBoard', rng, '[球员名]收下防守篮板'), careerFeedNames(rival, own, rebound, null));
        return `${fill(careerPickTemplate(key, rng, '[球员名]出手'))}，${fill(careerPickTemplate(missKey, rng, '投篮不中'))}。${boardText}`;
      }
      if (action < .63) {
        const stealer = careerWeightedPick(rival, row => (row.rating || 70) + 20, rng) || rival[0];
        return careerTemplateFill(careerPickTemplate('steal', rng, '[球员名]完成抢断'), careerFeedNames(rival, own, stealer, null));
      }
      if (action < .78) {
        const blocker = careerWeightedPick(rival, row => (row.rating || 70) + (row.posCode === 'C' ? 25 : 0), rng) || rival[0];
        return careerTemplateFill(careerPickTemplate('blockRim', rng, '[球员名]送出封盖'), careerFeedNames(rival, own, blocker, null));
      }
      if (action < .92) return fill(careerPickTemplate('turnover', rng, '[球员名]失误！'));
      return careerPickTemplate('timeout', rng, '暂停');
    }
    if (play.points === 3) {
      const text = careerJoinShot(fill(careerPickTemplate('threeRelease', rng, '[球员名]外线出手')), fill(careerPickTemplate('threeMade', rng, '命中！').replace(/^\[球员名\]/, '')));
      return play.assister ? `${text}（${play.assister.name} 助攻）` : text;
    }
    if (play.points === 2) {
      const key = (play.scorer.posCode === 'C' || play.scorer.posCode === 'PF') && rng() < .55 ? 'lowPostRelease' : (rng() < .5 ? 'midRelease' : 'layRelease');
      const madeKey = key === 'lowPostRelease' ? 'lowPostMade' : key === 'midRelease' ? 'midMade' : 'layMade';
      const text = careerJoinShot(fill(careerPickTemplate(key, rng, '[球员名]出手')), fill(careerPickTemplate(madeKey, rng, '命中！').replace(/^\[球员名\]/, '')));
      return play.assister ? `${text}（${play.assister.name} 助攻）` : text;
    }
    return `${play.scorer.name}造成犯规，${careerPickTemplate('freeThrowMade', rng, '罚球命中')}，拿到 1 分`;
  }

  function careerShuffle(values, rng) {
    const list = values.slice();
    for (let index = list.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(rng() * (index + 1));
      [list[index], list[swap]] = [list[swap], list[index]];
    }
    return list;
  }

  function careerScoreChunks(score, count, rng) {
    const chunks = Array(count).fill(2);
    const extra = Math.max(0, Math.min(count, Math.round(score) - count * 2));
    const order = careerShuffle(Array.from({ length: count }, (_, index) => index), rng);
    for (let index = 0; index < extra; index += 1) chunks[order[index]] += 1;
    return careerShuffle(chunks, rng);
  }

  function careerBuildPlays(result, box, rng) {
    const minScore = Math.min(result.userScore, result.oppScore);
    const maxScore = Math.max(result.userScore, result.oppScore);
    const rawCount = Math.round((result.userScore + result.oppScore) / 4.8);
    const count = Math.max(1, Math.max(Math.ceil(maxScore / 3), Math.min(Math.floor(minScore / 2), rawCount)));
    const sides = {
      user: { rows: box.user, chunks: careerScoreChunks(result.userScore, count, rng), index: 0, points: 0 },
      opponent: { rows: box.opponent, chunks: careerScoreChunks(result.oppScore, count, rng), index: 0, points: 0 }
    };
    const plays = [];
    while (sides.user.index < count || sides.opponent.index < count) {
      const order = [];
      if (sides.user.index < count) order.push('user');
      if (sides.opponent.index < count) order.push('opponent');
      if (order.length === 2 && rng() < .5) order.reverse();
      order.forEach(side => {
        const current = sides[side];
        const points = current.chunks[current.index] || 0;
        current.index += 1;
        current.points += points;
        const pool = current.rows.filter(row => row.pts > 0);
        const scorer = careerWeightedPick(pool, row => Math.max(1, row.pts) * (points === 3 && ['PG', 'SG', 'SF'].includes(row.posCode) ? 1.7 : 1), rng) || current.rows[0];
        const assister = points >= 2 && rng() < .55 ? careerWeightedPick(current.rows.filter(row => row !== scorer && row.ast > 0), row => Math.max(1, row.ast), rng) : null;
        plays.push({ side, points, scorer, assister, userScore: sides.user.points, oppScore: sides.opponent.points });
        if (rng() < .18) {
          const other = side === 'user' ? 'opponent' : 'user';
          const otherRows = sides[other].rows;
          plays.push({ side: other, points: 0, scorer: careerWeightedPick(otherRows, row => row.min, rng) || otherRows[0], assister: null, userScore: sides.user.points, oppScore: sides.opponent.points });
        }
      });
    }
    return plays;
  }

  function buildCareerPlayFeed(result, box, career, opponent, rng) {
    const plays = careerBuildPlays(result, box, rng);
    const userDisplay = career.teamDisplay;
    const oppDisplay = opponent.displayName || opponent.name;
    const events = [];
    let lastUser = 0;
    let lastOpp = 0;
    const userCenter = (box.user.find(row => row.posLabel === '中锋') || {}).name || '中锋';
    const oppCenter = (box.opponent.find(row => row.posLabel === '中锋') || {}).name || '中锋';
    events.push({ period: 1, clock: '12:00', type: '跳球', text: `跳球：${userCenter} vs ${oppCenter}`, userScore: 0, oppScore: 0, highlight: false });
    const perQuarter = Math.ceil(plays.length / 4) || 1;
    for (let quarter = 1; quarter <= 4; quarter += 1) {
      events.push({ period: quarter, clock: '12:00', type: '节间', text: `第${quarter}节开始`, userScore: lastUser, oppScore: lastOpp, highlight: false });
      const slice = plays.slice((quarter - 1) * perQuarter, quarter * perQuarter);
      slice.forEach((play, index) => {
        const secondsLeft = Math.max(0, 720 - ((index + 1) / (slice.length + 1)) * 720);
        const clock = `${Math.floor(secondsLeft / 60)}:${String(Math.floor(secondsLeft % 60)).padStart(2, '0')}`;
        events.push({
          period: quarter,
          clock,
          type: play.points ? '得分' : '攻防',
          text: careerPlayText(play, box, rng),
          userScore: play.userScore,
          oppScore: play.oppScore,
          highlight: play.points === 3
        });
        lastUser = play.userScore;
        lastOpp = play.oppScore;
      });
      if (quarter < 4) events.push({ period: quarter, clock: '0:00', type: '节间', text: `第${quarter}节结束 · ${userDisplay} ${lastUser}-${lastOpp} ${oppDisplay}`, userScore: lastUser, oppScore: lastOpp, highlight: false });
    }
    events.push({ period: 4, clock: '0:00', type: '终场', text: `全场比赛结束，${userDisplay} ${result.userScore}-${result.oppScore} ${oppDisplay}`, userScore: result.userScore, oppScore: result.oppScore, highlight: true });
    return events.map(event => ({ ...event, time: `第${event.period}节 ${event.clock}`, score: `${event.userScore}-${event.oppScore}` }));
  }

  function showCareerPlayoffLive(result, box, onDone) {
    const career = state.career;
    const ps = state.playoffState;
    if (!career || !ps) return;
    clearTimers();
    state.page = 'career-playoff-live';
    const opponent = ps.opponent;
    const rng = careerGameRng(((state.pendingCareerSeason?.seed || 1) ^ ((result.game + 4) * 0x9E3779B1)) >>> 0);
    const events = buildCareerPlayFeed(result, box, career, opponent, rng);
    if (result.clutch) {
      // 插在终场哨响之前，让玩家在直播流里看到自己的关键回合结果。
      events.splice(Math.max(0, events.length - 1), 0, { period: 4, clock: '1:30', type: '关键回合', text: result.clutch.text, userScore: result.userScore, oppScore: result.oppScore, highlight: true });
    }
    const live = { events, index: 0, speed: 1, timer: 0 };
    state.playoffLive = live;
    screen.innerHTML = `<section class="history-screen career-flow-screen career-live-screen">
      <header class="topbar"><div><p class="eyebrow">PLAYOFFS · ${esc(ps.roundName)} · G${result.game}</p><h1>文字直播</h1></div><span class="status-chip">${result.home ? '主场' : '客场'}</span></header>
      <div class="live-top"><span id="career-live-period">第1节</span><strong id="career-live-clock">12:00</strong><small>${result.home ? '主场' : '客场'}</small></div>
      <div class="live-score career-live-score">
        <div>${logoImg(career.team, 'live-team-logo', career.team)}<span>${esc(career.teamDisplay)}</span><strong id="career-live-user-score">0</strong></div>
        <b>:</b>
        <div>${logoImg(opponent.name, 'live-team-logo', opponent.name)}<span>${esc(opponent.displayName || opponent.name)}</span><strong id="career-live-opp-score">0</strong></div>
      </div>
      <div class="career-live-controls">
        <div class="career-live-speeds" role="group" aria-label="播放倍速"><button type="button" data-live-speed="1" class="is-active">1×</button><button type="button" data-live-speed="2">2×</button><button type="button" data-live-speed="4">4×</button></div>
        <button id="career-live-skip" class="career-live-skip" type="button">跳过</button>
      </div>
      <div class="live-feed career-live-feed" id="career-live-feed"></div>
    </section>`;
    resetScrollPosition();
    const feed = document.getElementById('career-live-feed');
    const scoreUser = document.getElementById('career-live-user-score');
    const scoreOpp = document.getElementById('career-live-opp-score');
    const periodNode = document.getElementById('career-live-period');
    const clockNode = document.getElementById('career-live-clock');
    const finish = () => {
      if (state.page !== 'career-playoff-live') return;
      if (live.timer) clearTimeout(live.timer);
      live.timer = 0;
      state.playoffLive = null;
      showCareerPostGame(result, box, onDone);
    };
    const append = event => {
      const node = document.createElement('article');
      node.className = `live-event${event.highlight ? ' highlight' : ''}`;
      node.innerHTML = `<small>${esc(event.time)} · ${esc(event.type)} · ${esc(event.score)}</small><p>${esc(event.text)}</p>`;
      feed.appendChild(node);
      feed.scrollTop = feed.scrollHeight;
      scoreUser.textContent = event.userScore;
      scoreOpp.textContent = event.oppScore;
      periodNode.textContent = `第${event.period}节`;
      clockNode.textContent = event.clock;
    };
    const step = () => {
      if (state.playoffLive !== live || state.page !== 'career-playoff-live') return;
      if (live.index >= events.length) { live.timer = setTimeout(finish, 650); return; }
      append(events[live.index]);
      live.index += 1;
      live.timer = setTimeout(step, 520 / live.speed);
    };
    document.getElementById('career-live-skip').onclick = finish;
    document.querySelectorAll('[data-live-speed]').forEach(button => {
      button.onclick = () => {
        live.speed = Number(button.dataset.liveSpeed) || 1;
        document.querySelectorAll('[data-live-speed]').forEach(item => item.classList.toggle('is-active', item === button));
        if (live.timer) clearTimeout(live.timer);
        live.timer = setTimeout(step, 120);
      };
    });
    step();
  }

  function showCareerPostGame(result, box, onDone) {
    const career = state.career;
    const ps = state.playoffState;
    if (!career || !ps) return;
    clearTimers();
    state.page = 'career-postgame';
    state.playoffLive = null;
    const opponent = ps.opponent;
    const logoMarkup = (name, className = 'postgame-logo') => {
      const src = TEAM_LOGOS[name];
      return src ? `<img class="${className}" src="${src}" alt="${esc(name)}">` : `<span class="postgame-logo-fallback">${esc(String(name || '').slice(0, 1))}</span>`;
    };
    const tableFor = rows => `<table class="postgame-table"><colgroup><col class="col-name"><col class="col-time"><col><col><col><col><col><col></colgroup><thead><tr><th class="name">球员</th><th>时间</th><th>得分</th><th>篮板</th><th>助攻</th><th>投篮</th><th>三分</th><th>罚球</th></tr></thead><tbody>${rows.map(row => `<tr><td class="name"><span class="pg-name"><strong>${esc(row.name)}</strong><small>${esc(row.posLabel)}</small></span></td><td>${row.min}:00</td><td class="pts">${row.pts}</td><td>${row.reb}</td><td>${row.ast}</td><td>${row.fgm}/${row.fga}</td><td>${row.tpm}/${row.tpa}</td><td>${row.ftm}/${row.fta}</td></tr>`).join('')}</tbody></table>`;
    // 赛后按钮文案必须和真实去向一致：抢七输球（或任何一场让系列赛结束的失利）要显示「查看赛季总结」。
    const series = ps.series;
    const seriesEndsNow = !!series && (result.win ? series.userWins === 3 : series.oppWins === 3);
    const continueLabel = !seriesEndsNow
      ? '返回系列赛'
      : result.win
        ? (ps.round === 4 ? '查看夺冠结果' : '继续季后赛')
        : '查看赛季总结';
    screen.innerHTML = `<section class="history-screen career-flow-screen career-postgame-screen">
      <header class="topbar"><div><p class="eyebrow">FINAL · ${esc(ps.roundName)} · G${result.game}</p><h1>赛后数据</h1></div><span class="status-chip">${result.win ? '胜' : '负'} ${result.userScore}-${result.oppScore}</span></header>
      <section class="postgame-hero panel">
        <div class="postgame-logos">
          <div>${logoMarkup(career.team)}<span>${esc(career.teamDisplay)}</span></div>
          <b>:</b>
          <div>${logoMarkup(opponent.name)}<span>${esc(opponent.displayName || opponent.name)}</span></div>
        </div>
        <div class="postgame-score"><strong class="${result.win ? 'is-winner' : 'is-loser'}">${result.userScore}</strong><em>:</em><strong class="${result.win ? 'is-loser' : 'is-winner'}">${result.oppScore}</strong></div>
        <small class="postgame-meta">${result.home ? '主场' : '客场'} · ${esc(opponent.conferenceLabel || '')}第 ${opponent.seed} 种子</small>
        ${result.clutch ? `<p class="career-clutch-note">末节关键回合：<strong>${esc(result.clutch.label)}</strong> · ${esc(result.clutch.text)}</p>` : ''}
      </section>
      <div class="postgame-tabs" role="tablist"><button type="button" data-box-tab="user" class="is-active">我方</button><button type="button" data-box-tab="opponent">对手</button></div>
      <div class="postgame-table-wrap" id="career-box-table"></div>
      <div class="career-flow-actions"><button id="career-postgame-continue" class="primary-button" type="button">${continueLabel}</button></div>
    </section>`;
    resetScrollPosition();
    const tableWrap = document.getElementById('career-box-table');
    tableWrap.innerHTML = tableFor(box.user);
    document.querySelectorAll('[data-box-tab]').forEach(button => {
      button.onclick = () => {
        document.querySelectorAll('[data-box-tab]').forEach(item => item.classList.toggle('is-active', item === button));
        tableWrap.innerHTML = tableFor(button.dataset.boxTab === 'opponent' ? box.opponent : box.user);
      };
    });
    document.getElementById('career-postgame-continue').onclick = event => {
      event.currentTarget.disabled = true;
      onDone();
    };
  }

  function finishCareerPlayoffGame(result) {
    const ps = state.playoffState;
    const series = ps?.series;
    if (!series || series.games.some(game => game.game === result.game)) return;
    series.games.push(result);
    if (result.win) series.userWins += 1;
    else series.oppWins += 1;
    state.playoffLive = null;
    if (series.userWins === 4 || series.oppWins === 4) settleCareerPlayoffSeries();
    else renderCareerSeries();
  }

  function simulateCareerPlayoffGame(forceWin) {
    const career = state.career;
    const ps = state.playoffState;
    const series = ps?.series;
    if (!career || !ps || !series || series.userWins >= 4 || series.oppWins >= 4) return;
    const tactic = series.pendingTactic || series.tactic || CAREER_PLAYOFF_TACTICS[0];
    series.pendingTactic = null;
    series.tactic = tactic;
    const clutch = series.pendingClutch || null;
    series.pendingClutch = null;
    const gameIndex = series.games.length;
    const homePattern = [1, 1, -1, -1, 1, -1, 1];
    const userHome = homePattern[gameIndex] * (ps.hasHome ? 1 : -1) > 0;
    const userStrength = careerPlayoffStrength(career.team);
    const oppStrength = careerPlayoffStrength(ps.opponent.name);
    const chance = clamp(.5 + (userStrength - oppStrength + (userHome ? 2 : -2)) * .06 + (tactic?.winBoost || 0) + (clutch?.winBoost || 0), .2, .85);
    const win = !!forceWin || ps.rng() < chance;
    const base = 98 + (userStrength - oppStrength) * .55;
    let userScore = Math.max(78, Math.round(base + (win ? 4 : -3) + (ps.rng() * 10 - 5)));
    let oppScore = Math.max(78, Math.round(base + (win ? -4 : 3) + (ps.rng() * 10 - 5)));
    if (clutch) {
      userScore = Math.max(78, userScore + (Number(clutch.points) || 0));
      oppScore = Math.max(78, oppScore + (Number(clutch.oppDelta) || 0));
    }
    if (win && userScore <= oppScore) userScore = oppScore + 1;
    if (!win && oppScore <= userScore) oppScore = userScore + 1;
    const preview = careerPreviewStats(career);
    const tacticPpg = preview.ppg * (tactic?.ppg || 1);
    const tacticApg = preview.apg * (tactic?.apg || 1);
    const line = {
      points: Math.max(0, Math.round(tacticPpg + (ps.rng() * 2 - 1) * Math.max(3, tacticPpg * .35)) + (Number(clutch?.points) || 0)),
      rebounds: Math.max(0, Math.round(preview.rpg + (ps.rng() * 2 - 1) * Math.max(1, preview.rpg * .5)) + (Number(clutch?.rebounds) || 0)),
      assists: Math.max(0, Math.round(tacticApg + (ps.rng() * 2 - 1) * Math.max(1, tacticApg * .5)) + (Number(clutch?.assists) || 0))
    };
    const result = { game: gameIndex + 1, win, userScore, oppScore, home: userHome, tactic: tactic.key, tacticLabel: tactic.label, clutch: clutch ? { key: clutch.key, label: clutch.label, text: clutch.text } : null, ...line };
    const rng = careerGameRng(((state.pendingCareerSeason?.seed || 1) ^ ((gameIndex + 1) * 0x85EBCA6B)) >>> 0);
    const box = buildCareerGameBox(career, ps.opponent, result, rng);
    showCareerPlayoffLive(result, box, () => finishCareerPlayoffGame(result));
  }

  function settleCareerPlayoffSeries() {
    const career = state.career;
    const pending = state.pendingCareerSeason;
    const ps = state.playoffState;
    const series = ps?.series;
    if (!career || !pending || !ps || !series) return;
    const won = series.userWins === 4;
    ps.path.push({
      round: ps.roundName,
      opponent: ps.opponent.name,
      opponentDisplayName: ps.opponent.displayName || ps.opponent.name,
      opponentSeed: ps.opponent.seed,
      wins: series.userWins,
      losses: series.oppWins,
      won,
      tactic: series.tactic?.key || null
    });
    if (!won) {
      const result = {
        user: {
          team: career.team,
          conference: pending.standing.conference,
          conferenceLabel: pending.standing.conferenceLabel,
          seed: pending.standing.seed,
          roundReached: ps.roundName,
          series: ps.path,
          champion: false
        }
      };
      state.playoffState = null;
      finishCareerSeason(result, series.tactic);
      return;
    }
    if (ps.round === 4) {
      const result = {
        user: {
          team: career.team,
          conference: pending.standing.conference,
          conferenceLabel: pending.standing.conferenceLabel,
          seed: pending.standing.seed,
          roundReached: '总冠军',
          series: ps.path,
          champion: true
        }
      };
      state.playoffState = null;
      finishCareerSeason(result, series.tactic);
      return;
    }
    ps.round += 1;
    ps.series = null;
    showCareerPlayoffRound();
  }

  function buildCareerSeasonRecord(career, pending, playoffs, tactic) {
    const age = career.age;
    const index = career.seasons.length;
    const level = career.overall;
    const ratings = career.ratings;
    const role = career.role;
    const standing = pending.standing;
    const games = standing ? (standing.wins + standing.losses) : 82;
    const minutes = clamp(16 + (level - 65) * .62 - Math.max(0, age - 34) * .35, 12, 37);
    const offensiveSkill = (ratings.three + ratings.mid + ratings.finish) / 3;
    const roleMultiplier = careerRoleMultiplier(career);
    const form = Number(career.form) || 1;
    const ppg = clamp(careerPpgFromRatings(ratings, level) * form * roleMultiplier.ppg, 1.5, 32);
    const playoffResult = playoffs?.user || null;
    const playoffPpg = Number((ppg * (0.92 + ratings.clutch / 500) * (tactic?.ppg || 1)).toFixed(1));
    const playoffGames = playoffResult?.series?.reduce((sum, series) => sum + series.wins + series.losses, 0) || 0;
    const fiftyPointChance = clamp((ppg - 24) * .0008 + Math.max(0, level - 90) * .0006, 0, .02);
    const fiftyRng = window.SeasonSim?.createRng ? window.SeasonSim.createRng(pending.seed ^ 0x9E3779B9) : Math.random;
    const activity = clamp(minutes / 32, .55, 1.08);
    const rpg = careerRpg(ratings, role, activity);
    const apg = careerApg(ratings, role, activity, roleMultiplier);
    const spg = careerSpg(ratings, activity);
    const bpg = careerBpg(ratings, role, activity);
    const wins = standing ? standing.wins : 41;
    const losses = standing ? standing.losses : 41;
    const playoff = playoffResult?.roundReached || '未进季后赛';
    const seasonAwards = window.SeasonSim?.awardRaces ? window.SeasonSim.awardRaces({
      players: state.players,
      standings: pending.standings.teams,
      userTeam: career.team,
      userSeason: { name: career.name, level, ppg, rpg, apg },
      seed: pending.seed
    }) : null;
    const honors = [];
    if (seasonAwards) {
      if (seasonAwards.allStar.won) honors.push('全明星');
      if (seasonAwards.allNba.won) honors.push('最佳阵容一阵');
      if (seasonAwards.mvp.won) honors.push('常规赛 MVP');
      if (seasonAwards.scoring.won) honors.push('得分王');
    }
    if (rpg >= 11.5 && level >= 85) honors.push('篮板王');
    if (apg >= 9.5 && level >= 85) honors.push('助攻王');
    const champion = !!playoffResult?.champion;
    if (champion) honors.push('总冠军');
    if (champion && playoffPpg >= 22 && level >= 85) honors.push('总决赛 MVP');
    const starts = Math.round(games * clamp((level - 66) / 15, .08, 1));
    const freeThrowAttempts = Math.round(games * clamp(ppg * .23, .3, 8));
    const freeThrowsMade = Math.round(freeThrowAttempts * clamp(.68 + (ratings.clutch - 60) * .002, .57, .88));
    const threeAttempts = Math.round(games * clamp((ratings.three - 35) * .085 * Math.min(1, ppg / 17), .2, 8));
    const threesMade = Math.round(threeAttempts * clamp(.29 + (ratings.three - 55) * .0025, .25, .43));
    const twosMade = Math.max(0, Math.round(games * ppg - freeThrowsMade - threesMade * 3) / 2);
    const fieldGoalsMade = Math.round(twosMade + threesMade);
    const fieldGoalsAttempted = Math.round(fieldGoalsMade / clamp(.43 + (offensiveSkill - 65) * .0015, .38, .53));
    const offensiveRebounds = Math.round(games * rpg * (role === '内线' ? .28 : role === '锋线' ? .2 : .13));
    const rebounds = Math.round(games * rpg);
    const totals = {
      games, starts, minutes: Math.round(games * minutes),
      points: fieldGoalsMade * 2 + threesMade + freeThrowsMade,
      rebounds, offensiveRebounds, defensiveRebounds: rebounds - offensiveRebounds,
      assists: Math.round(games * apg), steals: Math.round(games * spg), blocks: Math.round(games * bpg),
      turnovers: Math.round(games * clamp(.6 + ppg * .055 + apg * .12 - ratings.play * .005, .4, 3.8)),
      fouls: Math.round(games * clamp(1.1 + (role === '内线' ? .65 : .2) + ratings.defense * .004, 1, 3)),
      fieldGoalsMade, fieldGoalsAttempted: Math.max(fieldGoalsMade, fieldGoalsAttempted, threeAttempts),
      threesMade, threeAttempts, freeThrowsMade, freeThrowAttempts,
      doubleDoubles: Math.round(games * clamp(.025 + Math.max(0, rpg - 5) * .012 + Math.max(0, apg - 4) * .01 + (level >= 85 ? .018 : 0), .025, .22)),
      tripleDoubles: simulateCareerTripleDoubles(games, careerTripleDoubleChance(ratings, minutes, level, rpg, apg)),
      fiftyPointGames: ppg >= 24 ? Math.floor(games * fiftyPointChance + fiftyRng()) : 0
    };
    totals.doubleDoubles = Math.max(totals.doubleDoubles, totals.tripleDoubles);
    const simulatedHigh = Math.round(ppg * 1.65 + Math.max(0, level - 60) * .3 + (index % 4));
    totals.singleGameHigh = Math.min(totals.points, totals.fiftyPointGames > 0 ? Math.max(50, simulatedHigh) : Math.min(49, simulatedHigh));
    const teamInfo = window.SeasonSim?.teamByName?.(career.team);
    return {
      age, year: `${career.startYear + index}-${String((career.startYear + index + 1) % 100).padStart(2, '0')}`,
      team: career.team, teamDisplay: teamInfo?.displayName || career.team, level, wins, losses,
      seed: standing?.seed ?? null, conference: standing?.conference || '', conferenceLabel: standing?.conferenceLabel || '', conferenceRank: standing?.conferenceRank ?? null,
      playoff, playoffResult, playoffPpg, playoffGames,
      ppg: (totals.points / games).toFixed(1), rpg: (rebounds / games).toFixed(1), apg: (totals.assists / games).toFixed(1),
      spg: (totals.steals / games).toFixed(1), bpg: (totals.blocks / games).toFixed(1),
      honors, awards: seasonAwards, totals, tactic: tactic?.key || null, form
    };
  }

  function showCareerRegularSeasonResult() {
    const career = state.career;
    const pending = state.pendingCareerSeason;
    if (!career || !pending) return;
    clearTimers();
    state.page = 'career-regular-result';
    career.phase = 'seasonResult';
    const season = pending.regularSeason || buildCareerSeasonRecord(career, pending, null, null);
    pending.regularSeason = season;
    if (!pending.goalResults) evaluateSeasonGoals(pending, season);
    const allStar = !!season.awards?.allStar?.won;
    pending.allStarQualified = allStar;
    const standing = pending.standing;
    screen.innerHTML = `<section class="history-screen career-flow-screen">
      <header class="topbar"><div><p class="eyebrow">REGULAR SEASON · ${esc(season.year)}</p><h1>常规赛结算</h1></div><span class="status-chip">${season.wins} 胜 ${season.losses} 负</span></header>
      <section class="panel career-result-panel">
        <div class="career-result-hero"><div><p class="eyebrow">${esc(season.teamDisplay)} · ${season.age} 岁</p><h2>${standing?.seed ? `${season.conferenceLabel}第 ${standing.seed} 种子` : standing?.conferenceRank ? `${standing.conferenceLabel}第 ${standing.conferenceRank} 名` : '常规赛结束'}</h2></div><div class="career-result-ovr"><strong>${season.level}</strong><span>SEASON OVR</span></div></div>
        <div class="career-result-grid"><div><span>场均得分</span><strong>${season.ppg}</strong></div><div><span>场均篮板</span><strong>${season.rpg}</strong></div><div><span>场均助攻</span><strong>${season.apg}</strong></div><div><span>出场</span><strong>${season.totals.games}</strong></div><div><span>抢断</span><strong>${season.spg}</strong></div><div><span>盖帽</span><strong>${season.bpg}</strong></div></div>
      </section>
      ${seasonGoalsHtml(pending)}
      ${allStar ? '<p class="career-sim-note">你入选了本赛季全明星，可以参加全明星周末。</p>' : ''}
      <div class="career-flow-actions">${allStar ? '<button id="career-allstar-entry" class="primary-button" type="button">参加全明星周末</button><button id="career-regular-awards" class="secondary-button" type="button">跳过，查看常规赛奖项</button>' : '<button id="career-regular-awards" class="primary-button" type="button">查看常规赛奖项</button>'}</div>
    </section>`;
    resetScrollPosition();
    document.getElementById('career-regular-awards').onclick = () => showCareerAwards();
    const allStarButton = document.getElementById('career-allstar-entry');
    if (allStarButton) allStarButton.onclick = () => showCareerAllStarWeekend();
  }

  function buildCareerAwardBoard(career, pending, season) {
    const candidates = [];
    (pending.standings?.teams || []).forEach((team, teamIndex) => {
      const roster = careerRosterFor(team.name).slice().sort((a, b) => (num(b['能力']) || 0) - (num(a['能力']) || 0));
      const player = roster[0];
      if (!player) return;
      const rating = num(player['能力']) || 70;
      const height = num(player['身高 · cm']) || 198;
      const rebound = ((num(player['进攻篮板']) ?? 50) + (num(player['防守篮板']) ?? 50)) / 2;
      const play = ((num(player['传球准确性']) ?? 50) + (num(player['传球智商']) ?? 50) + (num(player['传球视野']) ?? 50)) / 3;
      const defense = ((num(player['外线防守']) ?? 50) + (num(player['内线防守']) ?? 50) + (num(player['防守稳定性']) ?? 50)) / 3;
      const jitter = (((teamIndex * 17 + Math.round(rating)) % 11) - 5) * .18;
      const ppg = clamp(2.2 + (rating - 60) * .68 + jitter, 3, 32);
      const rpg = clamp(3 + (rebound - 50) * .18 + (height - 200) * .08, 1, 15);
      const apg = clamp(2.5 + (play - 50) * .16, .5, 12);
      const spg = clamp(.4 + ((num(player['抢断']) ?? 50) - 50) * .04, .2, 2.8);
      const bpg = clamp(.3 + ((num(player['盖帽']) ?? 50) - 50) * .06, .1, 3.5);
      candidates.push({ name: player.name, team: team.name, rating, ppg, rpg, apg, spg, bpg, wins: team.wins || 41, defScore: bpg * 1.6 + spg * 1.4 + defense * .18, isUser: false });
    });
    const user = {
      name: career.name, team: career.team, rating: career.overall,
      ppg: Number(season.ppg) || 0, rpg: Number(season.rpg) || 0, apg: Number(season.apg) || 0,
      spg: Number(season.spg) || 0, bpg: Number(season.bpg) || 0,
      wins: pending.standing?.wins || 41,
      defScore: (Number(season.bpg) || 0) * 1.6 + (Number(season.spg) || 0) * 1.4 + (Number(career.ratings.defense) || 50) * .18,
      isUser: true
    };
    candidates.push(user);
    const leader = key => candidates.slice().sort((a, b) => b[key] - a[key])[0];
    const mvpWinner = season.awards?.mvp?.winner;
    let mvp = season.awards?.mvp?.won ? user : candidates.find(item => item.name === mvpWinner?.name && item.team === mvpWinner?.team);
    if (!mvp) mvp = candidates.slice().sort((a, b) => (b.rating * .4 + b.ppg * .95 + b.wins * .5) - (a.rating * .4 + a.ppg * .95 + a.wins * .5))[0];
    let allNba = candidates.slice().sort((a, b) => (b.rating * .7 + b.ppg * .3) - (a.rating * .7 + a.ppg * .3)).slice(0, 15);
    if (season.awards?.allNba?.won) {
      const userIndex = allNba.indexOf(user);
      if (userIndex === -1) allNba[4] = user;
      else if (userIndex > 4) {
        allNba.splice(userIndex, 1);
        allNba.splice(4, 0, user);
      }
    }
    const allDefense = candidates.slice().sort((a, b) => b.defScore - a.defScore).slice(0, 10);
    return {
      mvp,
      dpoy: leader('defScore'),
      scoring: season.awards?.scoring?.won ? user : leader('ppg'),
      assists: leader('apg'),
      rebounds: leader('rpg'),
      blocks: leader('bpg'),
      steals: leader('spg'),
      allNba,
      allDefense
    };
  }

  function showCareerAllStarWeekend() {
    const career = state.career;
    const pending = state.pendingCareerSeason;
    if (!career || !pending) return;
    if (!pending.allStarQualified) { showCareerAwards(); return; }
    clearTimers();
    state.page = 'career-allstar';
    career.phase = 'allstar';
    if (!pending.allStar) pending.allStar = { results: {}, points: 0, honors: [] };
    const allStar = pending.allStar;
    const doneCount = Object.keys(allStar.results).length;
    const allDone = doneCount === CAREER_ALLSTAR_EVENTS.length;
    if (allDone && allStar.points >= 8 && !allStar.honors.includes('全明星 MVP')) allStar.honors.push('全明星 MVP');
    const cards = CAREER_ALLSTAR_EVENTS.map((event, eventIndex) => {
      const picked = allStar.results[event.key];
      if (picked) {
        return `<article class="career-allstar-card${picked.success ? ' is-success' : ' is-fail'}"><div class="career-allstar-head"><h3>${event.title}</h3><span>${picked.success ? '✓' : '✕'}</span></div><p class="career-allstar-copy">${esc(picked.text)}</p><small>${picked.success ? `+${picked.points} 分${picked.honor ? ` · ${esc(picked.honor)}` : ''}` : '+1 分'}</small></article>`;
      }
      return `<article class="career-allstar-card"><div class="career-allstar-head"><h3>${event.title}</h3><span>待参加</span></div><p class="career-allstar-copy">${esc(event.hint)}</p><div class="career-allstar-options">${event.options.map((option, optionIndex) => `<button class="career-choice" data-allstar-event="${eventIndex}" data-allstar-option="${optionIndex}" type="button"><strong>${option.label}</strong><small>${option.key === 'steady' || option.key === 'safe' ? '稳妥选择' : '高风险高回报'}</small></button>`).join('')}</div></article>`;
    }).join('');
    screen.innerHTML = `<section class="history-screen career-flow-screen">
      <header class="topbar"><div><p class="eyebrow">ALL-STAR WEEKEND · ${esc(pending.regularSeason?.year || '')}</p><h1>全明星周末</h1></div><span class="status-chip">${allStar.points} 分 · ${allStar.honors.length} 项荣誉</span></header>
      <p class="intro">你入选了全明星。依次参加三个项目，表现为你赢得额外荣誉；总分达到 8 分将当选全明星 MVP。</p>
      <div class="career-allstar-grid">${cards}</div>
      <div class="career-flow-actions"><button id="career-allstar-continue" class="primary-button" type="button" ${allDone ? '' : 'disabled'}>${allDone ? '查看常规赛奖项' : `还剩 ${CAREER_ALLSTAR_EVENTS.length - doneCount} 个项目`}</button></div>
    </section>`;
    resetScrollPosition();
    screen.querySelectorAll('[data-allstar-event]').forEach(button => {
      button.onclick = () => {
        const eventIndex = Number(button.dataset.allstarEvent);
        const optionIndex = Number(button.dataset.allstarOption);
        const event = CAREER_ALLSTAR_EVENTS[eventIndex];
        const option = event.options[optionIndex];
        if (!event || !option || allStar.results[event.key]) return;
        const rng = window.SeasonSim?.createRng
          ? window.SeasonSim.createRng((pending.seed ^ ((eventIndex + 1) * 0x9E3779B1) ^ ((optionIndex + 1) * 0x85EBCA6B)) >>> 0)
          : Math.random;
        const rating = Number(career.ratings?.[event.rating]) || 70;
        const chance = clamp(.45 + (rating - 75) * .007 + (option.bonus || 0), .28, .9);
        const success = rng() < chance;
        allStar.results[event.key] = { success, points: success ? option.points : 1, honor: success ? option.honor : '', text: success ? option.success : option.fail };
        allStar.points += success ? option.points : 1;
        if (success && option.honor && !allStar.honors.includes(option.honor)) allStar.honors.push(option.honor);
        showCareerAllStarWeekend();
      };
    });
    document.getElementById('career-allstar-continue').onclick = () => showCareerAwards();
  }

  function showCareerAwards() {
    const career = state.career;
    const pending = state.pendingCareerSeason;
    if (!career || !pending) return;
    clearTimers();
    state.page = 'career-awards';
    career.phase = 'awards';
    const season = pending.regularSeason || buildCareerSeasonRecord(career, pending, null, null);
    const board = buildCareerAwardBoard(career, pending, season);
    const teamName = item => window.SeasonSim?.teamByName?.(item?.team)?.displayName || item?.team || '';
    const row = (label, item, suffix) => `<div class="career-award-row${item?.isUser ? ' is-user' : ''}"><span>${label}</span><strong>${esc(item?.name || '—')}</strong><small>${esc(teamName(item))}${suffix ? ` · ${suffix}` : ''}</small></div>`;
    const teamList = (title, list) => `<section class="panel career-award-team"><h3>${title}</h3><div class="career-award-team-list">${list.map((item, index) => `<div class="${item.isUser ? 'is-user' : ''}"><b>${index + 1}</b><span>${esc(item.name)}</span><small>${esc(teamName(item))}</small></div>`).join('')}</div></section>`;
    const leaderRows = [
      ['常规赛 MVP', board.mvp, `${board.mvp.ppg.toFixed(1)} 分`],
      ['最佳防守球员', board.dpoy, `防守评分 ${board.dpoy.defScore.toFixed(1)}`],
      ['得分王', board.scoring, `${board.scoring.ppg.toFixed(1)} 分`],
      ['助攻王', board.assists, `${board.assists.apg.toFixed(1)} 助`],
      ['篮板王', board.rebounds, `${board.rebounds.rpg.toFixed(1)} 板`],
      ['盖帽王', board.blocks, `${board.blocks.bpg.toFixed(1)} 帽`],
      ['抢断王', board.steals, `${board.steals.spg.toFixed(1)} 断`]
    ].map(([label, item, suffix]) => row(label, item, suffix)).join('');
    screen.innerHTML = `<section class="history-screen career-flow-screen">
      <header class="topbar"><div><p class="eyebrow">AWARDS · ${esc(season.year)}</p><h1>常规赛奖项</h1></div><span class="status-chip">${season.wins} 胜 ${season.losses} 负</span></header>
      <section class="panel career-award-leaders"><div class="career-section-head"><h2>赛季奖项</h2><span>REGULAR SEASON</span></div>${leaderRows}</section>
      ${teamList('最佳阵容一阵', board.allNba.slice(0, 5))}
      ${teamList('最佳阵容二阵', board.allNba.slice(5, 10))}
      ${teamList('最佳阵容三阵', board.allNba.slice(10, 15))}
      ${teamList('最佳防守阵容一阵', board.allDefense.slice(0, 5))}
      ${teamList('最佳防守阵容二阵', board.allDefense.slice(5, 10))}
      <p class="career-sim-note">奖项基于本赛季常规赛数据模拟生成。</p>
      <div class="career-flow-actions"><button id="career-awards-continue" class="primary-button" type="button">${pending.standing?.seed ? '进入季后赛' : '进入休赛期'}</button></div>
    </section>`;
    resetScrollPosition();
    document.getElementById('career-awards-continue').onclick = () => {
      if (pending.standing?.seed) startCareerPlayoffs();
      else finishCareerSeason(null, null, { skipResult: true });
    };
  }

  function finishCareerSeason(playoffs, tactic, options = {}) {
    const career = state.career;
    const pending = state.pendingCareerSeason;
    if (!career || !pending) return;
    const season = buildCareerSeasonRecord(career, pending, playoffs, tactic);
    if (pending.goalResults) {
      career.trainingBonus = (Number(career.trainingBonus) || 0) + (Number(pending.goalReward) || 0);
      if (pending.contractYear && pending.goalCompleted >= 3) career.marketBonus = (Number(career.marketBonus) || 0) + 2;
      season.goals = pending.goalResults.map(goal => ({ key: goal.key, label: goal.label, target: goal.target, value: goal.value, done: goal.done }));
      season.goalReward = Number(pending.goalReward) || 0;
    }
    const allStarHonors = pending.allStar?.honors || [];
    allStarHonors.forEach(honor => { if (honor && !season.honors.includes(honor)) season.honors.push(honor); });
    career.seasons.push(season);
    refreshCareerTotals(career);
    career.decisions.push({ type: 'playoffs', season: career.seasons.length, tactic: tactic?.key || null });
    career.form = 1;
    career.eventShown = false;
    career.phase = 'seasonResult';
    state.pendingCareerSeason = null;
    if (options.skipResult) {
      beginCareerOffseason();
      return;
    }
    showCareerSeasonResult(season);
  }

  function showCareerSeasonResult(season) {
    const career = state.career;
    if (!career) return;
    clearTimers();
    state.page = 'career-result';
    career.phase = 'seasonResult';
    const seriesRows = (season.playoffResult?.series || []).map(item => `<div class="career-series-path-row"><span>${esc(item.round)}</span><strong>${esc(item.opponentDisplayName || item.opponent)}</strong><small>${item.wins}-${item.losses}${item.won ? (item.round === '总决赛' ? ' 夺冠' : ' 晋级') : ' 淘汰'}</small></div>`).join('');
    const goalRows = (season.goals || []).map(goal => `<div class="career-goal-row ${goal.done ? 'is-done' : 'is-missed'}"><span>${goal.done ? '✓' : '✕'}</span><strong>${esc(goal.label)}</strong><small>${esc(goal.metric === 'playoffs' ? (goal.done ? '已进季后赛' : '未进季后赛') : `完成值 ${Number(goal.value).toFixed(goal.metric === 'wins' || goal.metric === 'completedGoals' ? 0 : 1)}`)}</small></div>`).join('');
    screen.innerHTML = `<section class="history-screen career-flow-screen">
      <header class="topbar"><div><p class="eyebrow">SEASON COMPLETE · ${esc(season.year)}</p><h1>赛季结算</h1></div><span class="status-chip">${season.wins} 胜 ${season.losses} 负</span></header>
      <section class="panel career-result-panel">
        <div class="career-result-hero"><div><p class="eyebrow">${esc(season.teamDisplay)} · ${season.age} 岁</p><h2>${esc(season.playoff)}</h2></div><div class="career-result-ovr"><strong>${season.level}</strong><span>SEASON OVR</span></div></div>
        <div class="career-result-grid"><div><span>场均得分</span><strong>${season.ppg}</strong></div><div><span>场均篮板</span><strong>${season.rpg}</strong></div><div><span>场均助攻</span><strong>${season.apg}</strong></div><div><span>出场</span><strong>${season.totals.games}</strong></div><div><span>抢断</span><strong>${season.spg}</strong></div><div><span>盖帽</span><strong>${season.bpg}</strong></div></div>
        ${season.honors?.length ? `<div class="career-result-honors">${awardsText(season.honors)}</div>` : ''}
      </section>
      ${goalRows ? `<section class="panel career-goal-panel"><div class="career-section-head"><h2>赛季目标</h2><span>${season.goals.filter(goal => goal.done).length} / ${season.goals.length} 完成</span></div><div class="career-goal-list">${goalRows}</div><p class="career-sim-note">完成奖励训练点：+${Number(season.goalReward) || 0}</p></section>` : ''}
      ${seriesRows ? `<section class="panel career-series-path"><div class="career-section-head"><h2>季后赛之路</h2><span>PLAYOFF RUN</span></div>${seriesRows}</section>` : ''}
      <div class="career-flow-actions"><button id="career-offseason" class="primary-button" type="button">进入休赛期</button></div>
    </section>`;
    resetScrollPosition();
    document.getElementById('career-offseason').onclick = () => beginCareerOffseason();
  }

  function beginCareerOffseason() {
    const career = state.career;
    if (!career) return;
    career.age += 1;
    career.contract.years = Math.max(0, (career.contract.years || 0) - 1);
    career.form = 1;
    career.eventShown = false;
    if (career.age >= career.retirementAge) { career.phase = 'retired'; showCareerOverview(); return; }
    if (career.age >= career.retirementDecisionAge) { showCareerRetirementChoice(); return; }
    continueCareerOffseason();
  }

  function showCareerRetirementChoice() {
    const career = state.career;
    if (!career) return;
    clearTimers();
    state.page = 'career-retirement';
    career.phase = 'retirement';
    screen.innerHTML = `<section class="history-screen career-flow-screen">
      <header class="topbar"><div><p class="eyebrow">CAREER DECISION</p><h1>去留抉择</h1></div><span class="status-chip">${career.age} 岁</span></header>
      <p class="intro">你已经进入生涯后期。是继续征战，还是在这里结束？</p>
      <div class="career-choice-list"><button class="career-choice" id="career-continue" type="button"><strong>再战一年</strong><small>继续追逐荣誉，但身体状态会进一步下降</small></button><button class="career-choice" id="career-retire" type="button"><strong>就此退役</strong><small>结束生涯，查看最终总结</small></button></div>
    </section>`;
    document.getElementById('career-retire').onclick = () => { career.phase = 'retired'; showCareerOverview(); };
    document.getElementById('career-continue').onclick = () => continueCareerOffseason();
  }

  function continueCareerOffseason() {
    const career = state.career;
    if (!career) return;
    if ((career.contract?.years || 0) <= 0) showCareerFreeAgency();
    else startCareerTraining(false);
  }

  function showCareerFreeAgency() {
    const career = state.career;
    if (!career) return;
    clearTimers();
    state.page = 'career-free-agency';
    career.phase = 'freeAgency';
    screen.innerHTML = `<section class="history-screen career-flow-screen">
      <header class="topbar"><div><p class="eyebrow">FREE AGENCY</p><h1>下一站</h1></div><span class="status-chip">${career.age} 岁 · OVR ${career.overall}</span></header>
      <p class="intro">合同到期。先选择你下一阶段的优先级，再查看真实球队的报价。</p>
      <div class="career-choice-list"><button class="career-choice" data-career-pref="stay" type="button"><strong>留队优先</strong><small>优先考虑当前球队和稳定角色</small></button><button class="career-choice" data-career-pref="contend" type="button"><strong>争冠优先</strong><small>优先考虑强队，角色可能下降</small></button><button class="career-choice" data-career-pref="core" type="button"><strong>核心优先</strong><small>优先考虑能给你绝对球权的球队</small></button></div>
    </section>`;
    resetScrollPosition();
    screen.querySelectorAll('[data-career-pref]').forEach(button => {
      button.onclick = () => renderCareerFreeAgencyOffers(button.dataset.careerPref);
    });
  }

  function renderCareerFreeAgencyOffers(preference) {
    const career = state.career;
    if (!career) return;
    const teams = careerRealTeamNames().map(name => {
      const rating = window.SeasonSim?.teamStrengthFor?.(name, state.players, '', 75);
      return { name, displayName: window.SeasonSim?.teamByName?.(name)?.displayName || name, strength: rating?.strength ?? 75, rosterSize: rating?.rosterSize ?? 0 };
    }).filter(team => team.rosterSize >= 8).sort((a, b) => b.strength - a.strength);
    const current = teams.find(team => team.name === career.team) || null;
    const marketBonus = Math.max(0, Number(career.marketBonus) || 0);
    let offers;
    if (preference === 'contend') offers = teams.slice(0, 4);
    else if (preference === 'core') offers = teams.slice(-4).reverse();
    else offers = current ? [current, ...teams.filter(team => team.name !== current.name).slice(0, 3)] : teams.slice(0, 4);
    if (current && !offers.some(team => team.name === current.name)) offers.unshift(current);
    const seen = new Set();
    offers = offers.filter(team => { if (seen.has(team.name)) return false; seen.add(team.name); return true; }).slice(0, 4);
    const role = preference === 'core' ? '绝对核心' : preference === 'contend' ? '争冠拼图' : '双核';
    state.page = 'career-free-agency-offers';
    career.phase = 'freeAgency';
    screen.innerHTML = `<section class="history-screen career-flow-screen">
      <header class="topbar"><div><p class="eyebrow">FREE AGENCY · OFFERS</p><h1>选择报价</h1></div><span class="status-chip">${esc(career.teamDisplay)}</span></header>
      <p class="intro">所有报价都来自真实球队；签约只改变你的归属，不会重排其他球队的真实阵容。</p>
      <div class="career-offer-list">${offers.map((team, index) => {
        const stars = careerRosterFor(team.name).sort((a, b) => Number(b['能力']) - Number(a['能力'])).slice(0, 3).map(player => player.name);
        const years = 2 + (index % 3);
        const salary = clamp(roundSalary(marketSalaryFor(career.overall, career.age, career.overall) + (role === '绝对核心' ? 2 : role === '双核' ? 1 : 0) + marketBonus), MIN_SALARY, MAX_SALARY);
        return `<button class="career-offer" data-career-offer="${team.name}" data-career-years="${years}" data-career-salary="${salary}" type="button"><div class="career-offer-head"><div class="career-offer-title"><strong>${esc(team.displayName)}</strong>${logoImg(team.name, 'career-offer-logo', team.displayName)}</div><span>实力 ${Number(team.strength).toFixed(1)}</span></div><div class="career-offer-meta"><span>${role}</span><span>${years} 年</span><span>$${salary.toFixed(1)}M</span></div><small>核心：${stars.map(esc).join(' · ') || '真实阵容'}</small></button>`;
      }).join('')}</div>
      <div class="career-flow-actions"><button id="career-offer-back" class="secondary-button" type="button">返回偏好</button></div>
    </section>`;
    resetScrollPosition();
    screen.querySelectorAll('[data-career-offer]').forEach(button => {
      button.onclick = () => {
        const team = offers.find(item => item.name === button.dataset.careerOffer);
        if (!team) return;
        career.team = team.name;
        career.teamDisplay = team.displayName;
        career.contract = { years: Number(button.dataset.careerYears) || 2, role, salary: Number(button.dataset.careerSalary) || 2 };
        career.marketBonus = 0;
        career.decisions.push({ type: 'freeAgency', season: career.seasons.length + 1, team: team.name, role, years: career.contract.years });
        startCareerTraining(false);
      };
    });
    document.getElementById('career-offer-back').onclick = () => showCareerFreeAgency();
  }

  function setTimelineFocus(card, lockScrollFocus = false) {
    const feed = document.getElementById('timeline-feed');
    if (!feed || !card) return;
    const cards = [...feed.querySelectorAll('.timeline-season')];
    cards.forEach(item => {
      const selected = item === card;
      item.classList.toggle('active', selected);
      item.classList.toggle('past', !selected);
      item.setAttribute('aria-current', selected ? 'true' : 'false');
    });
    const index = Number(card.dataset.seasonIndex);
    if (!Number.isInteger(index) || !state.career?.seasons[index]) return;
    state.seasonIndex = index;
    const season = state.career.seasons[index];
    const count = document.getElementById('timeline-count');
    const age = document.getElementById('timeline-age');
    const fill = document.getElementById('timeline-fill');
    if (count) count.textContent = `${index + 1} / ${state.career.seasons.length} 赛季`;
    if (age) age.textContent = `${season.age} 岁`;
    if (fill) fill.style.width = `${(index + 1) / state.career.seasons.length * 100}%`;
    if (lockScrollFocus) {
      state.timelineFocusLock = true;
      if (state.timelineFocusTimer) clearTimeout(state.timelineFocusTimer);
      state.timelineFocusTimer = setTimeout(() => { state.timelineFocusTimer = 0; state.timelineFocusLock = false; }, 500);
    }
  }
  function focusTimelineFromScroll() {
    if (!state.timelinePlaybackDone || state.timelineFocusLock) return;
    const feed = document.getElementById('timeline-feed');
    if (!feed) return;
    const cards = [...feed.querySelectorAll('.timeline-season')];
    if (!cards.length) return;
    const feedRect = feed.getBoundingClientRect();
    const targetLine = feedRect.top + 14;
    const selected = cards.reduce((closest, card) => {
      const distance = Math.abs(card.getBoundingClientRect().top - targetLine);
      return distance < closest.distance ? { card, distance } : closest;
    }, { card: cards[0], distance: Infinity }).card;
      setTimelineFocus(selected, true);
  }
  function bindTimelineBrowsing() {
    const feed = document.getElementById('timeline-feed');
    if (!feed) return;
    feed.addEventListener('scroll', () => {
      if (!state.timelinePlaybackDone) return;
      if (state.timelineFocusTimer) clearTimeout(state.timelineFocusTimer);
      state.timelineFocusTimer = setTimeout(() => { state.timelineFocusTimer = 0; focusTimelineFromScroll(); }, 120);
    }, { passive: true });
    feed.addEventListener('click', event => {
      if (!state.timelinePlaybackDone) return;
      const card = event.target.closest('.timeline-season');
      if (!card || !feed.contains(card)) return;
      setTimelineFocus(card, true);
      card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
  async function startQuickCareer(event, skipConfirm = false) {
    if (!skipConfirm && readCareerSnapshot()) {
      document.getElementById('quick-career-confirm-modal')?.remove();
      const overlay = document.createElement('div');
      overlay.id = 'quick-career-confirm-modal';
      overlay.className = 'save-full-overlay';
      overlay.innerHTML = `<section class="save-full-dialog" role="dialog" aria-modal="true" aria-label="开始快速生涯">
        <header class="save-full-head"><div><p class="eyebrow">QUICK CAREER</p><h2>开始快速生涯？</h2></div><button id="quick-career-close" class="save-full-close" type="button" aria-label="关闭">×</button></header>
        <p class="save-full-copy">开始新的快速生涯会覆盖当前正在进行的生涯进度。已保存的「我的球员」不会受影响。</p>
        <button id="quick-career-confirm" class="save-full-unlock" type="button">覆盖并开始</button>
        <button id="quick-career-cancel" class="save-full-cancel" type="button">取消</button>
      </section>`;
      document.body.appendChild(overlay);
      const close = () => overlay.remove();
      overlay.querySelector('#quick-career-close').onclick = close;
      overlay.querySelector('#quick-career-cancel').onclick = close;
      overlay.querySelector('#quick-career-confirm').onclick = () => { close(); startQuickCareer(null, true); };
      return;
    }
    const button = event?.currentTarget;
    if (button) {
      button.disabled = true;
      const copy = button.querySelector('.mode-copy');
      if (copy) copy.textContent = '正在生成球员…';
      else button.textContent = '正在生成球员…';
    }
    if (!state.players.length) {
      const loaded = await careerDataLoader();
      if (!loaded) {
        if (button) {
          button.disabled = false;
          const copy = button.querySelector('.mode-copy');
          if (copy) copy.textContent = '随机生成一名球员，一键模拟完整生涯。';
          else button.textContent = '快速生涯 · 随机球员一键模拟';
        }
        return;
      }
    }
    state.mode = 'career';
    state.locked = {};
    // 快速生涯直接生成一名 OVR 74-86 的随机球员，避免低概率抽到明显打不了球的阵容。
    const base = 74 + Math.floor(Math.random() * 12);
    ATTRIBUTE_DEFS.forEach(definition => {
      if (definition.key === 'frame') {
        const height = 196 + Math.floor(Math.random() * 18);
        state.locked[definition.key] = { display: `${height} cm`, score: heightScore(height), source: '快速生涯', player: '快速生涯' };
        return;
      }
      const score = clamp(base + Math.floor(Math.random() * 13) - 6, 62, 95);
      state.locked[definition.key] = { display: String(score), score, source: '快速生涯', player: '快速生涯' };
    });
    clearCareerSnapshot();
    startCareerSimulation();
  }

  function startCareerSimulation() {
    clearTimers(); state.page = 'career-timeline'; state.career = buildCareerSimulation(); state.seasonIndex = 0; state.careerPaused = false; state.timelinePlaybackDone = false;
    screen.innerHTML = `<section class="timeline-screen"><header class="timeline-header"><p class="eyebrow">CAREER SIMULATION</p><h1>生涯时间线</h1><div class="timeline-progress"><span id="timeline-count"></span><span id="timeline-age"></span></div><div class="progress-track"><div id="timeline-fill" class="progress-fill"></div></div></header><div class="timeline-feed" id="timeline-feed" aria-label="赛季数据，可滑动浏览" aria-live="polite"></div><footer class="timeline-controls"><button id="timeline-pause" class="secondary-button" type="button">暂停</button><button id="timeline-skip" class="primary-button" type="button">跳至生涯总览</button></footer></section>`;
    bindTimelineBrowsing();
    document.getElementById('timeline-pause').onclick = () => { state.careerPaused = !state.careerPaused; document.getElementById('timeline-pause').textContent = state.careerPaused ? '继续' : '暂停'; if (state.careerPaused) clearTimers(); else scheduleCareerStep(); };
    document.getElementById('timeline-skip').onclick = () => { clearTimers(); state.seasonIndex = state.career.seasons.length - 1; showCareerOverview(); };
    appendCareerSeason(); scheduleCareerStep();
  }
  function awardsText(honors) { return honors.length ? honors.map(honor => `<span class="award-pill">${esc(honor)}</span>`).join('') : '<span class="muted">无</span>'; }
  function appendCareerSeason() {
    const career = state.career; const season = career.seasons[state.seasonIndex];
    document.querySelector('.timeline-season.active')?.classList.replace('active', 'past');
    const feed = document.getElementById('timeline-feed');
    const seedText = season.seed
      ? `${season.conferenceLabel || ''}第 ${season.seed} 种子`
      : season.conferenceRank
        ? `${season.conferenceLabel || ''}第 ${season.conferenceRank} 名`
        : '';
    const pathText = season.playoffResult?.series?.length
      ? season.playoffResult.series.map(series => `${series.round} ${series.wins}-${series.losses}`).join(' · ')
      : '';
    feed.insertAdjacentHTML('beforeend', `<article class="timeline-season active" data-season-index="${state.seasonIndex}" aria-current="true"><div class="timeline-row"><span class="timeline-year">'${season.year.slice(2, 4)}</span><span class="timeline-team">${esc(season.teamDisplay || season.team)}</span><strong>${season.ppg} 分 · ${season.rpg} 板 · ${season.apg} 助</strong></div><div class="timeline-detail"><div class="timeline-meta"><span>第 ${state.seasonIndex + 1} 赛季 · ${season.age} 岁</span><b>总评 ${season.level}</b></div><div class="timeline-statline"><span>${season.wins} 胜 ${season.losses} 负</span><span>${season.totals.games} 场</span><span>${season.spg} 抢断</span><span>${season.bpg} 盖帽</span></div><div class="timeline-outcome"><strong>${esc(season.playoff)}</strong>${seedText ? `<span class="timeline-seed">${esc(seedText)}</span>` : ''}<div class="award-list">${awardsText(season.honors)}</div></div>${pathText ? `<div class="timeline-playoff-path">${esc(pathText)}</div>` : ''}</div></article>`);
    document.getElementById('timeline-count').textContent = `${state.seasonIndex + 1} / ${career.seasons.length} 赛季`;
    document.getElementById('timeline-age').textContent = `${season.age} 岁`;
    document.getElementById('timeline-fill').style.width = `${(state.seasonIndex + 1) / career.seasons.length * 100}%`;
    requestAnimationFrame(() => { if (state.page !== 'career-timeline') return; feed.scrollTo({ top: Math.max(0, feed.scrollHeight - feed.clientHeight), behavior: 'smooth' }); });
  }
  function scheduleCareerStep() {
    if (state.page !== 'career-timeline' || state.careerPaused) return;
    const finished = state.seasonIndex === state.career.seasons.length - 1;
    state.loadTimers.push(setTimeout(() => { if (state.page !== 'career-timeline' || state.careerPaused) return; if (finished) { state.timelinePlaybackDone = true; document.querySelector('.timeline-screen')?.classList.add('timeline-complete'); const lastCard = document.querySelector(`.timeline-season[data-season-index="${state.career.seasons.length - 1}"]`); setTimelineFocus(lastCard); lastCard?.scrollIntoView({ behavior: 'smooth', block: 'start' }); } else { state.seasonIndex += 1; appendCareerSeason(); scheduleCareerStep(); } }, finished ? 2600 : 2000));
  }
  function careerStat(label, value) {
    const isTripleDoubleCount = label === '三双' || label === '三双次数';
    const display = isTripleDoubleCount ? Math.max(0, Math.round(Number(value))).toLocaleString('zh-CN', { maximumFractionDigits: 0 }) : Number(value).toLocaleString('zh-CN');
    return `<div class="career-stat"><strong>${display}</strong><span>${label}</span></div>`;
  }
  function showCareerOverview() {
    clearTimers(); state.page = 'career-overview';
    if (state.career) state.career.phase = 'retired';
    const career = state.career, totals = career.totals, awards = career.awards || {};
    const number = value => Number(value || 0).toLocaleString('zh-CN');
    const avg = value => (Number(value) / Math.max(1, Number(totals.games))).toFixed(1);
    const headlineCells = [
      ['总得分', totals.points, 'red'], ['总篮板', totals.rebounds, 'blue'], ['总助攻', totals.assists, 'orange'],
      ['出战场次', totals.games, 'ink'], ['抢断', totals.steals, 'blue'], ['盖帽', totals.blocks, 'red']
    ].map(([label, value, tone]) => `<div class="overview-headline-cell tone-${tone}"><span>${label}</span><strong>${number(value)}</strong></div>`).join('');
    const statRow = ([label, value]) => `<div class="overview-record-row"><span>${label}</span><b>${number(value)}</b></div>`;
    const statColumns = items => {
      const half = Math.ceil(items.length / 2);
      return `<div class="overview-record-col">${items.slice(0, half).map(statRow).join('')}</div><div class="overview-record-col">${items.slice(half).map(statRow).join('')}</div>`;
    };
    const shooting = [
      ['出手', totals.fieldGoalsAttempted], ['命中', totals.fieldGoalsMade], ['打铁', Math.max(0, totals.fieldGoalsAttempted - totals.fieldGoalsMade)],
      ['三分出手', totals.threeAttempts], ['三分命中', totals.threesMade], ['三分打铁', Math.max(0, totals.threeAttempts - totals.threesMade)],
      ['罚球次数', totals.freeThrowAttempts], ['罚球命中', totals.freeThrowsMade], ['罚球打铁', Math.max(0, totals.freeThrowAttempts - totals.freeThrowsMade)]
    ];
    const defense = [
      ['前场篮板', totals.offensiveRebounds], ['后场篮板', totals.defensiveRebounds], ['失误', totals.turnovers], ['犯规', totals.fouls], ['出场时间', totals.minutes]
    ];
    const milestones = [['两双', totals.doubleDoubles], ['三双', totals.tripleDoubles], ['得分 50+', totals.fiftyPointGames]];
    const honorOrder = ['总冠军', '总决赛 MVP', '常规赛 MVP', '最佳阵容一阵', '全明星', '得分王', '篮板王', '助攻王'];
    const honorEntries = Object.entries(awards).sort((a, b) => {
      const ai = honorOrder.indexOf(a[0]), bi = honorOrder.indexOf(b[0]);
      return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
    });
    const honorTone = honor => honor === '总冠军' ? 'red' : honor.includes('MVP') ? 'blue' : honor === '全明星' ? 'orange' : 'red';
    const honorHTML = honorEntries.length
      ? honorEntries.map(([honor, count]) => `<div class="overview-honor tone-${honorTone(honor)}"><span>${esc(honor.replace(' MVP', 'MVP'))}</span><b>${count} 次</b></div>`).join('')
      : '<div class="overview-no-honors">暂无荣誉记录</div>';
    const honorTotal = honorEntries.reduce((sum, [, count]) => sum + Number(count || 0), 0);
    screen.innerHTML = `<section class="overview-screen retirement-page career-overview-page">
      <header class="retirement-hero">
        <div class="retirement-hero-meta"><p class="eyebrow">CAREER RECORD</p><span class="retirement-stamp">RETIRED</span></div>
        <h1>生涯<span class="hl">总览</span></h1>
        <div class="retirement-player-line"><strong>${esc(career.name)}</strong><span>${esc(career.role || '球员')} · ${career.seasons.length} 个赛季 · 已退役</span><b class="retirement-ovr">OVR ${career.overall || '--'}</b></div>
      </header>
      <section class="retirement-averages"><span class="retirement-avg-label">生涯场均</span><div><b>${avg(totals.points)}</b><span>得分</span></div><div><b>${avg(totals.rebounds)}</b><span>篮板</span></div><div><b>${avg(totals.assists)}</b><span>助攻</span></div></section>
      <section class="retirement-panel">
        <div class="retirement-section-head"><h2>01 · 核心数据</h2><span class="retirement-count">CAREER TOTAL</span></div>
        <div class="overview-headline-grid">${headlineCells}</div>
      </section>
      <section class="retirement-panel">
        <div class="retirement-section-head"><h2>02 · 详细数据</h2><span class="retirement-count">FULL SPLITS</span></div>
        <div class="overview-stat-group"><h3>投篮</h3><div class="overview-record-grid">${statColumns(shooting)}</div></div>
        <div class="overview-stat-group"><h3>篮板与防守</h3><div class="overview-record-grid">${statColumns(defense)}</div></div>
        <div class="overview-stat-group"><h3>里程碑</h3><div class="overview-record-grid">${statColumns(milestones)}</div></div>
      </section>
      <section class="retirement-panel">
        <div class="retirement-section-head"><h2>03 · 荣誉墙</h2><span class="retirement-count">${honorTotal ? honorTotal + ' 次' : '—'}</span></div>
        <div class="overview-honor-grid">${honorHTML}</div>
      </section>
      <div class="retirement-actions"><button id="overview-retire" class="overview-retire-button" type="button">查看退役总结</button></div>
    </section>`;
    resetScrollPosition();
    document.getElementById('overview-retire').onclick = showRetirement;
  }
  function showRetirement() {
    clearTimers();
    const career = state.career; if (!career || !career.seasons.length) return;
    const totals = career.totals; const count = honor => career.awards[honor] || 0;
    const legacyScore = count('总冠军') * 4 + count('常规赛 MVP') * 6 + count('总决赛 MVP') * 5 + count('最佳阵容一阵') * 2 + count('全明星') + count('得分王') * 2;
    const legacy = legacyScore >= 100 && count('常规赛 MVP') >= 3 && count('总冠军') >= 3 ? '历史TOP 10，与乔丹齐名的时代超巨' : legacyScore >= 65 && count('常规赛 MVP') >= 1 ? '历史TOP 25，定义时代的超级巨星' : legacyScore >= 35 ? '名人堂级别，留下传奇的联盟巨星' : legacyScore >= 10 ? '全明星级别，一代球迷的青春记忆' : legacyScore > 0 ? '荣誉加身，在联盟留下自己的印记' : '努力走完全程，属于你的生涯同样值得铭记';
    const peakScore = season => Number(season.ppg) + Number(season.rpg) + Number(season.apg) + season.honors.reduce((sum, honor) => sum + ({ '总冠军': 10, '总决赛 MVP': 12, '常规赛 MVP': 15, '最佳阵容一阵': 5, '全明星': 2, '得分王': 5 }[honor] || 1), 0);
    const peak = career.seasons.reduce((best, season) => peakScore(season) > peakScore(best) ? season : best);
    const honorGroup = (heading, honors, tone) => {
      const earned = honors.filter(honor => count(honor) > 0);
      if (!earned.length) return '';
      return `<section class="retirement-honor-group tone-${tone}"><h3>${heading}</h3><div class="award-list">${earned.map(honor => `<span class="award-pill tone-${tone}">${esc(honor.replace(' MVP', 'MVP'))}<b>×${count(honor)}</b></span>`).join('')}</div></section>`;
    };
    const honorContent = honorGroup('团队荣誉', ['总冠军'], 'red')
      + honorGroup('个人大奖', ['常规赛 MVP', '总决赛 MVP', '最佳阵容一阵', '得分王', '篮板王', '助攻王'], 'blue')
      + honorGroup('全明星', ['全明星'], 'orange');
    const honorTotal = Object.values(career.awards || {}).reduce((sum, value) => sum + Number(value || 0), 0);
    const peakIndex = career.seasons.indexOf(peak) + 1;
    const avg = value => (Number(value) / Math.max(1, Number(totals.games))).toFixed(1);
    const totalCell = (label, value) => `<div class="career-stat retirement-total-cell"><span>${label}</span><strong>${Number(value).toLocaleString('zh-CN')}</strong></div>`;
    const totalCells = [['总得分', totals.points], ['总篮板', totals.rebounds], ['总助攻', totals.assists], ['出战场次', totals.games], ['单场最高得分', totals.singleGameHigh], ['三双次数', totals.tripleDoubles]].map(([label, value]) => totalCell(label, value)).join('');
    const peakHonors = peak.honors.length ? awardsText(peak.honors) : '<span class="retirement-peak-empty">这一季没有主要荣誉</span>';
    const legacyTag = legacyScore >= 65 ? 'HALL OF FAME' : legacyScore > 0 ? 'CAREER LEGACY' : 'CAREER COMPLETE';
    state.page = 'retirement';
    screen.innerHTML = `<section class="retirement-screen retirement-summary retirement-page">
      <header class="retirement-hero">
        <div class="retirement-hero-meta"><p class="eyebrow">CAREER COMPLETE</p><span class="retirement-stamp">RETIRED</span></div>
        <h1>你的生涯<br><span class="hl">谢幕了</span></h1>
        <div class="retirement-player-line"><strong>${esc(career.name)}</strong><span>${esc(career.role || '球员')} · ${career.seasons.length} 个赛季</span><b class="retirement-ovr">OVR ${career.overall || '--'}</b></div>
        <span class="retirement-player" hidden>${esc(career.name)} · ${career.seasons.length} 个赛季</span>
      </header>
      <section class="retirement-peak-card">
        <div class="retirement-peak-watermark">PEAK</div>
        <span class="retirement-section-tag">01 · 巅峰赛季</span>
        <div class="retirement-peak-head"><h2>${esc(peak.year)}</h2><span>第 ${peakIndex} 赛季</span></div>
        <div class="retirement-peak-stats"><div><strong>${esc(peak.ppg)}</strong><span>场均得分</span></div><div><strong>${esc(peak.rpg)}</strong><span>场均篮板</span></div><div><strong>${esc(peak.apg)}</strong><span>场均助攻</span></div></div>
        <div class="retirement-peak-honors">${peakHonors}</div>
      </section>
      <section class="retirement-averages"><span class="retirement-avg-label">生涯场均</span><div><b>${avg(totals.points)}</b><span>得分</span></div><div><b>${avg(totals.rebounds)}</b><span>篮板</span></div><div><b>${avg(totals.assists)}</b><span>助攻</span></div></section>
      <section class="retirement-panel">
        <div class="retirement-section-head"><h2>02 · 生涯总数据</h2><span class="retirement-count">${career.seasons.length} SEASONS</span></div>
        <div class="career-total-grid retirement-totals-grid">${totalCells}</div>
      </section>
      <section class="retirement-panel retirement-honors-panel">
        <div class="retirement-section-head"><h2>03 · 荣誉记录</h2><span class="retirement-count">${honorTotal ? honorTotal + ' 次' : '—'}</span></div>
        <p class="retirement-note">仅展示已获得的荣誉</p>
        ${honorContent || '<div class="retirement-no-honors">生涯暂无主要荣誉</div>'}
      </section>
      <section class="retirement-legacy-block">
        <p class="eyebrow">04 · 历史地位</p>
        <h2>${esc(legacy)}</h2>
        <span class="retirement-legacy-tag">${legacyTag}</span>
        <div class="retirement-watermark">LEGACY</div>
      </section>
      <div class="retirement-actions"><button id="new-career" class="retirement-secondary" type="button">返回开始界面</button></div>
    </section>`;
    resetScrollPosition();
    document.getElementById('new-career').onclick = startScreen;
    submitCareerToLeaderboards(career);
  }

  function showIdentityChoice() {
    state.page = 'identity';
      screen.innerHTML = `<section class="history-screen"><p class="eyebrow">REWRITE HISTORY · ROLE</p><h1>重构球员</h1><p class="intro">属性构建完成。请选择本局的控制身份。</p><div class="identity-list"><button class="identity-card" data-identity="coach" type="button"><strong>教练模式</strong><span>战术、对位、暂停和节奏控制</span><small>不能操作具体进攻动作</small></button><button class="identity-card" data-identity="player" type="button"><strong>球员模式</strong><span>每回合选择进攻、防守和篮板动作</span><small>不能叫暂停或调整全队战术</small></button></div><button id="identity-back" class="back-button" type="button">返回构建</button></section>`;
    document.querySelectorAll('[data-identity]').forEach(button => { button.onclick = () => startHistoryGame(button.dataset.identity); });
      document.getElementById('identity-back').onclick = () => careerMode('history');
  }

  function completeBuild() {
    if (Object.keys(state.locked).length !== ATTRIBUTE_DEFS.length) return;
    clearTimers();
      if (state.mode === 'history') showIdentityChoice();
    else showDraftReveal();
  }

  function showHistoryConfirmation() { if (!state.series || !state.picked) return; careerMode('history'); }

  const pick = list => list[Math.floor(Math.random() * list.length)];
  function historyScore(g) { return `${g.series.loser} ${g.loserScore} - ${g.winnerScore} ${g.series.winner}`; }
  function historyPeriod(g) { return g.period; }
  function historyGameRemaining(g) { return Math.max(0, g.gameSeconds - g.elapsedSeconds); }
  function historyRemaining(g) {
    return Math.max(0, (g.period === '第3节' ? 720 : g.gameSeconds) - g.elapsedSeconds);
  }
  function historyClock(g) { const seconds = historyRemaining(g); return `${historyPeriod(g)} ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`; }
  function animTeam(name) {
    return {
      name,
      abbrev: name,
      color: TEAM_COLORS[name] || '#1f6bb8',
      logo: TEAM_LOGOS[name] || ''
    };
  }
  function animPeriod(period) {
    const map = { '第1节': 1, '第2节': 2, '第3节': 3, '第4节': 4, '加时1': 5, '加时2': 6, '加时3': 7 };
    if (map[period]) return map[period];
    const match = String(period || '').match(/\d+/);
    return match ? Number(match[0]) : 1;
  }
  function ensureMatchEngine(g) {
    if (!window.MatchAnim) return;
    if (!matchCanvas) {
      matchCanvas = document.createElement('canvas');
      matchCanvas.id = 'match-canvas';
      matchCanvas.className = 'match-canvas';
      matchCanvas.width = 500;
      matchCanvas.height = 250;
    }
    const options = {
      home: animTeam(g.series.loser),
      away: animTeam(g.series.winner),
      players: g.animPlayers || [],
      userPid: g.userPid || null,
      quarter: animPeriod(g.period),
      clock: historyRemaining(g),
      score: [g.loserScore, g.winnerScore],
      possession: g.ballSide === 'winner' ? 1 : 0
    };
    if (!matchEngine) {
      matchEngine = window.MatchAnim.create(matchCanvas, options);
    } else {
      matchEngine.setTeams(options.home, options.away);
      matchEngine.setPlayers(options.players);
      matchEngine.setUserPid(options.userPid);
      matchEngine.reset({
        quarter: options.quarter,
        clock: options.clock,
        score: options.score,
        possession: options.possession
      });
    }
    matchEngine.setSpeed(1.25);
    matchEngine.setPaused(false);
    window.__GOAT_MATCH_ENGINE__ = matchEngine;
  }
  const COACH_PLAN_KEYS = new Set(['slow', 'fast', 'pickroll', 'cut', 'isolation', 'postup', 'passing', 'man', 'zone', 'double']);
  const SHOT_METER_KEYS = new Set(['three', 'mid', 'lay', 'lowpost', 'alleyoop', 'drawFoul']);
  function feedMatchTactic(g, key, label) {
    if (!matchEngine || !key) return;
    matchEngine.feed({
      text: label || key,
      anim: {
        type: 'tactic',
        tactic: key,
        label: label || null,
        t: 0,
        possessionTeam: g.ballSide === 'winner' ? 1 : 0,
        clock: historyRemaining(g),
        period: animPeriod(g.period)
      }
    });
  }
  function showChoiceTactic(g, option) {
    if (!matchEngine || !option || option.key === 'pass' || option.key === 'resume' || option.key.startsWith('menu:')) return;
    // 投篮/上篮类选择不再额外播一段“把球放到篮下”的战术场景，
    // 否则会出现“先到篮下、又回到三分线、再传给自己”的重复移动。
    if (['three', 'mid', 'lay', 'lowpost', 'alleyoop', 'drawFoul'].includes(option.key)) return;
    if (g.identity === 'coach' && COACH_PLAN_KEYS.has(option.key)) {
      // 实际战术会在对应回合通过 activeCoachTactic 播放，避免每次选择都先播一次暂停聚拢。
      return;
    }
    feedMatchTactic(g, option.key, option.label);
  }
  function activeCoachTactic(g) {
    if (g.identity !== 'coach') return null;
    if (g.ballSide === 'loser') {
      if (g.coachPlan.offense !== 'normal') return g.coachPlan.offense;
      if (g.coachPlan.pace !== 'normal') return g.coachPlan.pace;
    } else if (g.coachPlan.defense !== 'normal') {
      return g.coachPlan.defense;
    }
    return null;
  }
  function holderPidFor(g) {
    // 先看动画自己追踪到的持球人；g.ballHolder 在“把球交给队友”这类文字事件里不会更新，
    // 只在投篮/篮板/抢断等带 apply 的事件后才会同步回来。
    if (g.animHolderPid) return g.animHolderPid;
    const holder = g.ballHolder;
    return (holder && g.animPid && g.animPid[g.ballSide] && g.animPid[g.ballSide].get(holder[1])) || null;
  }
  function flowAnimFor(g, display) {
    if (!display || display.anim || !display.stage || display.noAnim) return null;
    const actor = (g.animPlayers || []).find(player => player.name === display.actor);
    const actorPid = actor ? actor.pid : null;
    const possessionTeam = display.side ? (display.side === 'winner' ? 1 : 0) : (g.ballSide === 'winner' ? 1 : 0);
    const text = String(display.text || '');
    const holderPid = holderPidFor(g);
    const base = {
      t: actor ? actor.t : possessionTeam,
      possessionTeam,
      clock: historyRemaining(g),
      period: animPeriod(g.period),
      label: display.text
    };
    if (/换人|阵容轮换/.test(text)) {
      return Object.assign(base, { type: 'sub' });
    }
    const passText = /传给|分给|分出来给|分球到|分球给|交给|吊给|回传|长传|击地传给|转移给|转到|送出.*传球/.test(text);
    const receiveText = /接球/.test(text) && !/运球|持球/.test(text);
    // “示意队友拉开”“拉开低位单打”是持球人在指挥/进攻，不是无球跑位
    const onBallText = /示意|指挥|组织|持球|运球|单打|背身|低位|突破|护球|推进|发起/.test(text);
    const offBall = /跑位|掩护|空切|顺下|拉开|落位|要位|卡位|反跑|无球|兜出来/.test(text) && !passText && !receiveText && !onBallText;
    // 文字在描述一次传球：球从当前持球人飞向接球人，而不是直接跟着接球人平移
    if ((passText || receiveText) && actorPid && holderPid && actorPid !== holderPid) {
      g.animHolderPid = actorPid;
      return Object.assign(base, { type: 'pass', pid: holderPid, targetPid: actorPid });
    }
    // 无球跑位不碰球，球仍留在真正的持球人手里
    if (offBall && holderPid) {
      return Object.assign(base, { type: 'advance', pid: actorPid || holderPid, carryPid: holderPid });
    }
    if (actorPid) g.animHolderPid = actorPid;
    return Object.assign(base, { type: 'advance', pid: actorPid, carryPid: actorPid || holderPid });
  }
  function addHistoryEvent(g, event) { g.events.push({ time: historyClock(g), score: historyScore(g), highlight: false, action: false, ...event }); if (g.events.length > 24) g.events.shift(); renderHistoryGame(); }
  function pushHistoryEvent(g, type, text, highlight = false) { addHistoryEvent(g, { type, text, highlight }); }
  function queueHistoryEvents(g, entries, done) {
    g.playback = true;
    let index = 0;
    const waitForAnimation = next => {
      let tries = 0;
      const check = () => {
        if (state.historyGame !== g || state.page !== 'history-game') return;
        const busy = matchEngine && (matchEngine.scene || matchEngine.wait > 0 || (matchEngine.queue && matchEngine.queue.length));
        if (!busy || tries++ > 40) { next(); return; }
        state.historyTimer = setTimeout(check, 100);
      };
      check();
    };
    const playNext = () => {
      if (state.historyGame !== g || state.page !== 'history-game') return;
      if (index >= entries.length) { g.playback = false; renderHistoryGame(); if (done) done(); return; }
      const entry = entries[index]; index += 1;
      const process = () => {
        const { apply, ...display } = entry;
        const flow = flowAnimFor(g, display);
        if (flow) display.anim = flow;
        // 记分牌先保持旧比分，等这次进攻动画结束再结算，避免球还在空中比分就变了。
        const points = Number(entry.points) || 0;
        if (points) {
          const loserPoints = entry.side === 'loser' ? points : 0;
          const winnerPoints = entry.side === 'winner' ? points : 0;
          display.score = `${g.series.loser} ${g.loserScore + loserPoints} - ${g.winnerScore + winnerPoints} ${g.series.winner}`;
        }
        addHistoryEvent(g, display);
        const finish = () => {
          if (apply) {
            apply();
            renderHistoryGame();
          }
          // 投篮、篮板、抢断等事件结束后，持球人已经按真实结果换人，动画也要同步
          if (matchEngine && display.anim && ['advance', 'pass', 'tactic'].indexOf(display.anim.type) === -1) {
            const holder = g.ballHolder;
            const holderPid = holder && g.animPid?.[g.ballSide]?.get(holder[1]);
            if (holderPid) g.animHolderPid = holderPid;
          }
          state.historyTimer = setTimeout(playNext, display.anim ? 120 : 0);
        };
        if (display.anim) {
          window.__GOAT_ANIM_EVENTS__ = window.__GOAT_ANIM_EVENTS__ || [];
          window.__GOAT_ANIM_EVENTS__.push(display);
          if (matchEngine) matchEngine.feed(display);
          waitForAnimation(finish);
        } else {
          state.historyTimer = setTimeout(finish, entry.delay || (display.noAnim ? 650 : 1250));
        }
      };
      const busy = matchEngine && (matchEngine.scene || matchEngine.wait > 0 || (matchEngine.queue && matchEngine.queue.length));
      if (busy) waitForAnimation(process); else process();
    };
    playNext();
  }
  function startHistoryGame(identity) {
    clearTimers(); state.identity = identity; state.page = 'history-game'; const moment = state.series.moment || HISTORY_MOMENTS[state.series.year];
    const fullRemainingSeconds = moment.gameSeconds || (state.series.year === '2024-25' ? 1440 : 300);
    state.historyGame = { identity, series: state.series, player: '重构球员', moment, period: moment.period, gameSeconds: fullRemainingSeconds, elapsedSeconds: 0, possession: 0, playerDecisionIn: 2 + Math.floor(Math.random() * 2), playerDecisionCount: 0, loserScore: moment.loserScore, winnerScore: moment.winnerScore, events: [], pendingChoice: false, ended: false, playerStats: { points: 0, rebounds: 0, assists: 0 }, keyMomentShown: false, opponentStreak: 0, coachPlan: { pace: 'normal', offense: 'normal', defense: 'normal', paceTurns: 0, offenseTurns: 0, defenseTurns: 0, timeoutBoost: 0, timeoutFeedback: 0 } };
    HistoryLive.initialize(state.historyGame, state.picked, state.locked);
    state.historyGame.animHolderPid = state.historyGame.animPid?.[state.historyGame.ballSide]?.get(state.historyGame.ballHolder?.[1]) || null;
    state.historyGame.userPid = identity === 'player'
      ? (state.historyGame.animPid?.loser?.get(state.historyGame.userPlayer?.[1]) || null)
      : null;
    ensureMatchEngine(state.historyGame);
    window.__GOAT_ANIM_EVENTS__ = [];
    window.__GOAT_ANIM_GAME__ = state.historyGame;
    // 只有从节次开头切入时才播报“第X节开始”；第四节剩 5:00 这类中途切入不播报。
    // 跳球只发生在真正的比赛开始和加时开始，中途切入不播报。
    if (moment.time === '12:00') pushHistoryEvent(state.historyGame, '节次', HistoryLive.periodStart(state.historyGame.period));
    pushHistoryEvent(state.historyGame, '名场面', `切入历史时刻：${moment.note}`, true);
    state.historyTimer = setTimeout(advanceHistoryGame, 900);
  }
  function renderHistoryGame() {
    const g = state.historyGame; if (!g || state.page !== 'history-game') return;
    const actions = g.pendingChoice ? `<div class="live-choice"><strong>${g.identity === 'player' ? '选择你的行动' : g.defenseAfterTimeout ? '对方暂停 · 布置防守' : '教练决策时间'}</strong><div class="choice-grid">${g.choiceOptions.map((option, index) => `<button type="button" data-choice="${index}">${esc(option.label)}<small>${esc(option.note)}</small></button>`).join('')}</div></div>` : g.playback ? '<div class="live-playback">文字直播播放中…</div>' : '<button id="live-continue" class="live-continue" type="button">继续比赛</button>';
    screen.innerHTML = `<section class="history-game-screen ${g.identity === 'coach' ? 'coach-mode' : 'player-mode'}"><div class="live-top"><span>${historyPeriod(g)}</span><strong>${historyClock(g).split(' ')[1]}</strong><small>${g.identity === 'coach' ? '教练模式' : '球员模式'}</small></div><div class="live-score"><div>${logoImg(g.series.loser, 'live-team-logo', g.series.loser)}<span>${esc(g.series.loser)}</span><strong>${g.loserScore}</strong></div><b>:</b><div>${logoImg(g.series.winner, 'live-team-logo', g.series.winner)}<span>${esc(g.series.winner)}</span><strong>${g.winnerScore}</strong></div></div><div class="match-slot" id="match-slot"></div><div class="live-player-bar"><span>${esc(g.player)}</span><b>${g.playerStats.points} 分</b><b>${g.playerStats.rebounds} 板</b><b>${g.playerStats.assists} 助</b></div><div class="live-note">${esc(g.moment.note)}</div><div class="live-feed">${g.events.map(event => `<article class="live-event ${event.highlight ? 'highlight' : ''} ${event.action ? 'action' : ''} ${event.type === '观众' ? 'crowd' : ''}"><small>${event.time} · ${event.type} · ${event.score}</small><p>${esc(event.text)}</p></article>`).join('')}</div><div class="live-actions">${actions}</div></section>`;
    const slot = document.getElementById('match-slot');
    if (slot && matchCanvas) slot.appendChild(matchCanvas);
    if (matchEngine) matchEngine.setPaused(g.pendingChoice || g.ended);
    if (g.pendingChoice) screen.querySelectorAll('[data-choice]').forEach(button => { button.onclick = () => resolveHistoryChoice(Number(button.dataset.choice)); });
    else if (!g.playback) document.getElementById('live-continue').onclick = () => { if (state.historyTimer) clearTimeout(state.historyTimer); state.historyTimer = 0; advanceHistoryGame(); };
    const feed = document.querySelector('.live-feed'); if (feed) feed.scrollTop = feed.scrollHeight;
  }
  function showHistoryChoice(g, menu = 'root') {
    const attacking = g.ballSide === 'loser';
    if (g.identity === 'player') {
      g.choiceOptions = attacking ? [{ label: '自己投三分', note: '使用三分属性', key: 'three' }, { label: '自己投中投', note: '使用中投属性', key: 'mid' }, { label: '突破上篮', note: '使用终结属性', key: 'lay' }, { label: '低位单打', note: '背身要球完成终结', key: 'lowpost' }, { label: '空中接力', note: '队友抛传，空接终结', key: 'alleyoop' }, { label: '突破造犯规', note: '争取两次罚球', key: 'drawFoul' }, { label: '传给空位队友', note: '队友命中才计助攻', key: 'pass' }] : [{ label: '保持防守距离', note: '防突破，放投篮', key: 'distance' }, { label: '贴身紧逼', note: '防投篮，容易被过', key: 'tight' }, { label: '尝试抢断', note: '成功后发动转换', key: 'steal' }];
    } else {
      g.coachMenu = menu;
      g.choiceOptions = HistoryCoach.choices(g, menu);
    }
    g.pendingChoice = true; renderHistoryGame();
  }
  function runHistoryPossession(action = null, prefix = [], meter = null) {
    const g = state.historyGame;
    queueHistoryEvents(g, prefix.concat(HistoryLive.play(g, state.locked, g.liveTurn, action, Math.random, meter)), () => {
      if (g.identity === 'coach') HistoryCoach.afterTurn(g, g.liveTurn.side, action);
      state.historyTimer = setTimeout(advanceHistoryGame, 900);
    });
  }
  async function runPlayerShotMeter(g, option) {
    const info = typeof HistoryLive.meterInfoFor === 'function'
      ? HistoryLive.meterInfoFor(g, state.locked, g.userPlayer, option.key)
      : null;
    if (!info || !window.GoatShotMeter) {
      g.pendingChoice = false;
      if (matchEngine) matchEngine.setPaused(false);
      return runHistoryPossession(option.key);
    }
    if (g.meterOpen) return;
    g.meterOpen = true;
    if (matchEngine) matchEngine.setPaused(true);
    let meter = null;
    try {
      if (option.key === 'drawFoul') {
        const forced = window.__GOAT_FORCE_FOUL__;
        const fouled = typeof forced === 'boolean' ? forced : HistoryLive.drawFoulOutcome(g, state.locked, g.userPlayer);
        if (fouled) {
          const result = await window.GoatShotMeter.open({
            title: '罚球',
            grade: attributeGrade('ft', info.ftScore),
            score: info.ftScore,
            shotType: 'ft',
            baseChance: info.freeThrowChance,
            attempts: 2,
            labels: ['罚球 1/2', '罚球 2/2']
          });
          meter = { foulForced: true, freeThrows: result.attempts };
        } else {
          const result = await window.GoatShotMeter.open({
            title: '突破上篮',
            grade: attributeGrade('finish', info.score),
            score: info.score,
            shotType: 'lay',
            baseChance: info.baseChance,
            attempts: 1
          });
          meter = { foulForced: false, shot: result.attempts[0] };
        }
      } else {
        const result = await window.GoatShotMeter.open({
          title: info.label,
          grade: attributeGrade(info.key, info.score),
          score: info.score,
          shotType: info.shotType,
          baseChance: info.baseChance,
          attempts: 1
        });
        meter = { shot: result.attempts[0] };
      }
    } catch (error) {
      if (window.GoatShotMeter && window.GoatShotMeter.close) window.GoatShotMeter.close();
      meter = null;
    }
    g.meterOpen = false;
    if (state.page !== 'history-game' || state.historyGame !== g) return;
    g.pendingChoice = false;
    if (matchEngine) matchEngine.setPaused(false);
    runHistoryPossession(option.key, [], meter);
  }
  async function resolveHistoryChoice(index) {
    const g = state.historyGame;
    if (!g || !g.pendingChoice || !g.choiceOptions[index]) return;
    const option = g.choiceOptions[index];
    if (g.identity === 'coach' && ((option.key === 'foul' && HistoryCoach.situation(g) !== 'late-foul') || (option.key === 'holdClock' && HistoryCoach.situation(g) !== 'late-hold'))) return showHistoryChoice(g);
    if (g.identity === 'coach' && option.key.startsWith('menu:')) return showHistoryChoice(g, option.key.slice(5));
    if (g.identity === 'player' && SHOT_METER_KEYS.has(option.key) && window.GoatShotMeter) {
      return runPlayerShotMeter(g, option);
    }
    g.pendingChoice = false;
    if (matchEngine) matchEngine.setPaused(false);
    if (g.identity === 'player') {
      showChoiceTactic(g, option);
      return runHistoryPossession(option.key);
    }
    showChoiceTactic(g, option);
    HistoryCoach.select(g, option.key);
    g.defenseAfterTimeout = false;
    const prefix = ['foul', 'resume', 'holdClock'].includes(option.key) ? [] : [{ type: option.key === 'timeout' ? '暂停' : '战术', text: option.key === 'timeout' ? '教练叫了暂停，打断对方连续得分，重新布置战术！' : `教练选择${option.label}，接下来3个${['man', 'zone', 'double'].includes(option.key) ? '防守' : '进攻'}回合执行！`, highlight: true, action: true }];
    prepareHistoryPossession(option.key === 'foul' ? 'intentionalFoul' : option.key === 'holdClock' ? 'holdClock' : null, prefix);
  }
  function advanceHistoryGame() {
    const g = state.historyGame; if (!g || g.ended || g.pendingChoice || g.playback) return;
    if (g.period === '第3节' && g.elapsedSeconds === 720) {
      g.period = '第4节';
      queueHistoryEvents(g, [
        { type: '节次', text: HistoryLive.endOfPeriod(), highlight: true },
        { type: '节次', text: `${HistoryLive.periodStart('第4节')}，当前比分：${historyScore(g)}` }
      ], advanceHistoryGame);
      return;
    }
    if (historyGameRemaining(g) === 0) return finishHistoryGame();
    if (g.identity === 'coach' && g.opponentTimeout) {
      g.opponentTimeout = false;
      g.defenseAfterTimeout = true;
      queueHistoryEvents(g, [{ type: '暂停', text: `${g.series.winner}拿到球权，${HistoryLive.timeoutText()}！本方教练需要布置接下来的防守。`, highlight: true }], () => showHistoryChoice(g, 'defense'));
      return;
    }
    if (g.identity === 'coach' && g.holdClock && g.ballSide === 'loser' && g.loserScore > g.winnerScore) return prepareHistoryPossession('holdClock');
    if (g.identity === 'coach' && HistoryCoach.shouldPrompt(g)) return showHistoryChoice(g);
    prepareHistoryPossession();
  }
  function prepareHistoryPossession(action = null, prefix = []) {
    const g = state.historyGame;
    g.possession += 1;
    const ownCoachTurn = g.identity === 'coach' && g.ballSide === 'loser';
    const special = action === 'intentionalFoul' || action === 'holdClock';
    const duration = special ? 0 : ownCoachTurn && g.coachPlan.pace === 'slow' ? 24 : ownCoachTurn && g.coachPlan.pace === 'fast' ? 8 + Math.floor(Math.random() * 3) : 18;
    const paceSeconds = Math.min(historyRemaining(g), duration);
    g.elapsedSeconds += paceSeconds;
    if (!g.keyMomentShown && ((g.series.year === '2015-16' && g.possession > 10) || (g.series.year === '2017-18' && g.possession > 11) || (g.series.year === '2024-25' && g.possession > 7))) { g.keyMomentShown = true; pushHistoryEvent(g, '名场面', '现在就是那个历史时刻！全场的声音突然停了下来。', true); }
    // 球员模式的选择频率：每 2-3 个回合给一次选择，
    // 5 分钟的比赛中大约会得到 5-8 次，而不是固定每 3 回合一次。
    let decision = false;
    if (g.identity === 'player') {
      if (!Number.isFinite(g.playerDecisionIn)) g.playerDecisionIn = 2 + Math.floor(Math.random() * 2);
      g.playerDecisionIn -= 1;
      if (g.playerDecisionIn <= 0) {
        decision = true;
        g.playerDecisionCount = (g.playerDecisionCount || 0) + 1;
        g.playerDecisionIn = 2 + Math.floor(Math.random() * 2);
      }
    }
    g.liveTurn = special ? { side: g.ballSide, actor: g.lineups[g.ballSide].includes(g.ballHolder) ? g.ballHolder : g.lineups[g.ballSide].find(row => row[0] === '控球后卫'), assister: null, type: 'lay', entries: [] } : HistoryLive.begin(g, decision);
    if (!special && !prefix.some(entry => entry.type === '暂停')) {
      const coachTactic = activeCoachTactic(g);
      if (coachTactic) feedMatchTactic(g, coachTactic, null);
    }
    const entries = special ? prefix : prefix.concat(g.liveTurn.entries);
    queueHistoryEvents(g, entries, () => { if (decision) showHistoryChoice(g); else runHistoryPossession(action); });
  }

  function finishHistoryGame() {
    const g = state.historyGame;
    if (!g || g.ended || g.pendingChoice || g.playback || historyGameRemaining(g) > 0) return;
    clearTimers();
    if (g.loserScore === g.winnerScore) {
      g.overtime = (g.overtime || 0) + 1;
      g.period = `加时${g.overtime}`;
      g.gameSeconds += 300;
      queueHistoryEvents(g, [
        { type: '加时', text: `${HistoryLive.overtimeStart()} · 双方${g.loserScore}平，进入第${g.overtime}个加时`, highlight: true },
        { type: '跳球', text: HistoryLive.jumpBall(g) }
      ], advanceHistoryGame);
      return;
    }
    g.ended = true;
    queueHistoryEvents(g, [{ type: '终场', text: `${HistoryLive.gameOver()}，最终比分：${historyScore(g)}。`, highlight: true }], () => showHistoryResult(g));
  }
  function showHistoryResult(g) { if (matchEngine) matchEngine.setPaused(true); const win = g.loserScore > g.winnerScore; state.page = 'history-result'; screen.innerHTML = `<section class="history-result-screen"><p class="eyebrow">FINALS REWRITE · RESULT</p><h1>${win ? '你改写了历史！' : '历史重演了...'}</h1><div class="panel history-result-card"><p>${esc(g.series.label || g.series.year)} · ${esc(g.series.loser)} 对阵 ${esc(g.series.winner)}</p><div class="result-score"><strong>${g.loserScore}</strong><span>—</span><strong>${g.winnerScore}</strong></div><p>${win ? '新球员在最后时刻改变了比赛走势，败方球队完成逆转。' : '新球员已经尽力，但冠军球队守住了最后的领先。'}</p><div class="history-result-stats"><span class="history-result-stats-label">本场个人数据</span><div class="career-total-grid"><div><strong>${g.playerStats.points}</strong><span>得分</span></div><div><strong>${g.playerStats.rebounds}</strong><span>篮板</span></div><div><strong>${g.playerStats.assists}</strong><span>助攻</span></div></div></div></div><button id="retry-history" class="primary-button" type="button">重新挑战这一组</button><button id="history-home" class="back-button" type="button">返回开始界面</button></section>`; document.getElementById('retry-history').onclick = () => startHistoryGame(g.identity); document.getElementById('history-home').onclick = startScreen; }

  const playerForgeApi = {
    state,
    startScreen,
    startCareer: () => careerMode('career'),
    startHistory: rewriteHistoryMode,
    resumeCareer: resumeCareerSnapshot,
    hasCareerSave: () => !!readCareerSnapshot(),
    clearCareerSave: clearCareerSnapshot,
    tutorialData: () => JSON.parse(JSON.stringify({ attributes: ATTRIBUTE_DEFS, series: HISTORY_SERIES, moments: HISTORY_MOMENTS })),
    teamLogo: name => TEAM_LOGOS[name] || '',
    importPlayer(player) {
      if (!player || !player.attrs) return;
      state.mode = 'history';
      state.page = 'career';
      state.locked = {};
      const map = Object.fromEntries(ATTRIBUTE_DEFS.map(definition => [definition.label, definition]));
      Object.entries(player.attrs).forEach(([label, value]) => {
        const definition = map[label] || ATTRIBUTE_DEFS.find(item => item.key === label);
        if (definition) state.locked[definition.key] = { display: value.display, score: Number(value.score) || Number(String(value.display).match(/\\d+/)?.[0]) || 70, player: value.player || player.name };
      });
      careerMode('history');
      Object.entries(player.attrs).forEach(([label, value]) => { const definition = map[label] || ATTRIBUTE_DEFS.find(item => item.key === label); if (definition) state.locked[definition.key] = { display: value.display, score: Number(value.score) || Number(String(value.display).match(/\\d+/)?.[0]) || 70, player: value.player || player.name }; });
      renderDummy(); updateLockSummary();
    }
  };
  if (typeof window !== 'undefined') window.PlayerForge = playerForgeApi;
  else if (typeof globalThis !== 'undefined') globalThis.PlayerForge = playerForgeApi;
  initCareerAutosave();
  startScreen();
})();
