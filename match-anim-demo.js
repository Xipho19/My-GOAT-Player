(function () {
  'use strict';

  var players = [
    { pid: 'L-0', name: '詹姆斯·哈登', t: 0, pos: '控球后卫', jersey: '13' },
    { pid: 'L-1', name: '凯文·杜兰特', t: 0, pos: '小前锋', jersey: '7' },
    { pid: 'L-2', name: '凯里·欧文', t: 0, pos: '得分后卫', jersey: '11' },
    { pid: 'L-3', name: '布雷克·格里芬', t: 0, pos: '大前锋', jersey: '2' },
    { pid: 'L-4', name: '尼古拉斯·克拉克斯顿', t: 0, pos: '中锋', jersey: '33' },
    { pid: 'W-0', name: '朱·霍勒迪', t: 1, pos: '控球后卫', jersey: '21' },
    { pid: 'W-1', name: '克里斯·米德尔顿', t: 1, pos: '小前锋', jersey: '22' },
    { pid: 'W-2', name: '扬尼斯·阿德托昆博', t: 1, pos: '大前锋', jersey: '34' },
    { pid: 'W-3', name: 'PJ·塔克', t: 1, pos: '大前锋', jersey: '17' },
    { pid: 'W-4', name: '布鲁克·洛佩斯', t: 1, pos: '中锋', jersey: '11' }
  ];

  function ev(type, t, pid, text, extra) {
    return Object.assign({
      text: text,
      anim: Object.assign({
        type: type,
        t: t,
        pid: pid,
        clock: 300,
        period: 4,
        made: false,
        points: 0
      }, extra || {})
    });
  }

  var events = [
    ev('tp', 0, 'L-1', '杜兰特外线接球，三分出手——命中！', { made: true, points: 3, clock: 286 }),
    ev('missMidRange', 1, 'W-2', '字母哥急停中距离偏出。', { made: false, clock: 279 }),
    ev('drb', 0, 'L-4', '克拉克斯顿保护下后场篮板。', { clock: 278 }),
    ev('fgAtRim', 1, 'W-0', '霍勒迪突破上篮打进。', { made: true, points: 2, clock: 265 }),
    ev('pf', 1, 'W-3', 'PJ·塔克防守犯规。', { clock: 258 }),
    ev('ft', 0, 'L-0', '哈登第一罚命中。', { made: true, points: 1, clock: 258 }),
    ev('ft', 0, 'L-0', '哈登第二罚不中。', { made: false, points: 0, clock: 256 }),
    ev('drb', 1, 'W-4', '洛佩斯收下防守篮板。', { clock: 255 }),
    ev('stl', 0, 'L-2', '欧文眼疾手快，一把切下皮球！', { clock: 242 }),
    ev('tp', 0, 'L-1', '杜兰特追身三分再中！', { made: true, points: 3, clock: 231 }),
    ev('tov', 1, 'W-1', '米德尔顿传球失误，球权转换。', { clock: 220 }),
    ev('fgAtRim', 0, 'L-3', '格里芬顺下接球，篮下打进。', { made: true, points: 2, clock: 205 }),
    ev('missTp', 1, 'W-2', '字母哥外线三分偏出。', { made: false, clock: 190 }),
    ev('orb', 1, 'W-4', '洛佩斯抢到前场篮板。', { clock: 189 }),
    ev('fgAtRim', 1, 'W-4', '洛佩斯补篮命中。', { made: true, points: 2, clock: 184 })
  ];

  var canvas = document.getElementById('court');
  var feed = document.getElementById('feed');
  var currentText = document.getElementById('current-text');
  var scoreHome = document.getElementById('score-home');
  var scoreAway = document.getElementById('score-away');
  var quarterEl = document.getElementById('quarter');
  var clockEl = document.getElementById('clock');
  var pauseBtn = document.getElementById('pause');
  var speedBtns = document.querySelectorAll('[data-speed]');
  var replayBtn = document.getElementById('replay');

  function clockText(seconds) {
    var value = Math.max(0, Math.round(seconds || 0));
    return Math.floor(value / 60) + ':' + String(value % 60).padStart(2, '0');
  }

  function renderHUD(hud) {
    scoreHome.textContent = hud.score[0];
    scoreAway.textContent = hud.score[1];
    quarterEl.textContent = 'Q' + hud.quarter;
    clockEl.textContent = clockText(hud.clock);
    currentText.textContent = hud.text || '准备发球…';
    pauseBtn.textContent = hud.playing ? '暂停' : '继续';
  }

  function appendEvent(event) {
    var anim = event.anim || {};
    var row = document.createElement('div');
    row.className = 'demo-ev';
    row.innerHTML = '<b>Q' + (anim.period || 4) + ' ' + clockText(anim.clock) + '</b><span></span>';
    row.querySelector('span').textContent = event.text;
    feed.appendChild(row);
    while (feed.children.length > 8) feed.removeChild(feed.firstChild);
    feed.scrollTop = feed.scrollHeight;
  }

  var engine = window.MatchAnim.create(canvas, {
    home: { name: '篮网', abbrev: 'BKN', color: '#111827', logo: 'assets/logos/nets.png' },
    away: { name: '雄鹿', abbrev: 'MIL', color: '#00471b', logo: 'assets/logos/bucks.png' },
    players: players,
    quarter: 4,
    clock: 300,
    score: [81, 82],
    onUpdate: renderHUD,
    onEvent: appendEvent
  });

  function startDemo() {
    feed.innerHTML = '';
    engine.reset({ quarter: 4, clock: 300, score: [81, 82], possession: 0 });
    engine.feedAll(events);
    renderHUD(engine.getHUD());
  }

  pauseBtn.addEventListener('click', function () {
    engine.setPaused(!engine.paused);
  });

  speedBtns.forEach(function (button) {
    button.addEventListener('click', function () {
      speedBtns.forEach(function (item) { item.classList.remove('on'); });
      button.classList.add('on');
      engine.setSpeed(Number(button.dataset.speed));
    });
  });

  replayBtn.addEventListener('click', startDemo);

  startDemo();
})();
