/* 轻量 2D 比赛动画引擎（demo 版）。
 * 只依赖 Canvas 2D，不依赖任何框架。
 * 输入事件：{ text, anim: { type, t, pid, clock, period, points, made, ... } }
 */
(function (root) {
  'use strict';

  var W = 500;
  var H = 250;
  var THREE_LINE_RADIUS = 126;
  var THREE_SHOT_RADIUS = 128;
  var MID_SHOT_RADIUS = 105;

  var TACTIC_LABELS = {
    slow: '耐心组织', fast: '快速反击', pickroll: '挡拆进攻', cut: '底线空切',
    isolation: '核心单打', postup: '低位单打', passing: '多点传导',
    man: '人盯人', zone: '收缩联防', double: '包夹核心', timeout: '暂停调整',
    three: '三分战术', mid: '中投战术', lay: '突破篮下', lowpost: '低位进攻',
    alleyoop: '空中接力', drawFoul: '制造犯规', pass: '转移球权',
    steal: '尝试抢断', distance: '保持距离', tight: '贴身紧逼',
    foul: '故意犯规', holdClock: '控制时间', resume: '继续战术'
  };

  var TACTIC_DURATIONS = {
    slow: 2.3, fast: 1.25, pickroll: 1.9, cut: 1.7, isolation: 1.6,
    postup: 1.8, passing: 2.4, man: 1.2, zone: 1.3, double: 1.3,
    timeout: 1.1, three: 1.45, mid: 1.45, lay: 1.35, lowpost: 1.55,
    alleyoop: 1.65, drawFoul: 1.3, pass: 1.0, steal: 1.05,
    distance: 1.0, tight: 1.0, foul: 1.0, holdClock: 1.0
  };

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function hashString(value) {
    var hash = 2166136261;
    var text = String(value || '');
    for (var i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function darkText(hex) {
    var value = String(hex || '#111111').replace('#', '');
    if (value.length === 3) value = value.split('').map(function (c) { return c + c; }).join('');
    var r = parseInt(value.slice(0, 2), 16) || 0;
    var g = parseInt(value.slice(2, 4), 16) || 0;
    var b = parseInt(value.slice(4, 6), 16) || 0;
    return (r * 299 + g * 587 + b * 114) / 1000 > 160;
  }

  function MatchAnimEngine(canvas, options) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = Math.min(root.devicePixelRatio || 1, 2);
    this.canvas.width = W * this.dpr;
    this.canvas.height = H * this.dpr;
    this.ctx.scale(this.dpr, this.dpr);

    options = options || {};
    this.teams = [
      options.home || { name: '主队', abbrev: 'HOME', color: '#1f6bb8' },
      options.away || { name: '客队', abbrev: 'AWAY', color: '#c0392b' }
    ];
    this.players = [];
    this.byPid = new Map();
    this.userPid = options.userPid || null;
    this.setPlayers(options.players || []);

    this.quarter = options.quarter || 4;
    this.clock = options.clock == null ? 720 : options.clock;
    this.score = (options.score || [0, 0]).slice();
    this.possession = options.possession == null ? 0 : options.possession;
    this.transitionPending = false;
    this.speed = options.speed || 1;
    this.paused = false;

    this.queue = [];
    this.current = null;
    this.scene = null;
    this.wait = 0;
    this.flash = null;
    this.positions = [[], []];
    this.targets = [[], []];
    this.time = 0;
    this.ball = { x: W / 2, y: H / 2, z: 0 };
    this.ballAnchor = { x: W / 2, y: H / 2 };
    this.actor = null;

    this.onUpdate = options.onUpdate || function () {};
    this.onEvent = options.onEvent || function () {};

    this.resetPositions();
    this.tick = this.tick.bind(this);
    this.lastTime = 0;
    this.raf = root.requestAnimationFrame(this.tick);
  }

  MatchAnimEngine.prototype.setUserPid = function (pid) {
    this.userPid = pid || null;
  };

  MatchAnimEngine.prototype.setTeams = function (home, away) {
    if (home) this.teams[0] = home;
    if (away) this.teams[1] = away;
  };

  MatchAnimEngine.prototype.setPlayers = function (players) {
    this.players = (players || []).map(function (player, index) {
      return {
        pid: player.pid,
        name: player.name || ('球员' + (index + 1)),
        t: player.t === 1 ? 1 : 0,
        pos: player.pos || '',
        jersey: player.jersey == null ? String(index + 1) : String(player.jersey),
        imgURL: player.imgURL || '',
        face: player.face || ''
      };
    });
    this.byPid = new Map();
    var self = this;
    this.players.forEach(function (player) {
      self.byPid.set(player.pid, player);
    });
  };

  MatchAnimEngine.prototype.feed = function (event) {
    if (!event || !event.anim || !event.anim.type) return;
    this.queue.push(event);
  };

  MatchAnimEngine.prototype.feedAll = function (events) {
    var self = this;
    (events || []).forEach(function (event) { self.feed(event); });
  };

  MatchAnimEngine.prototype.setPaused = function (paused) {
    this.paused = !!paused;
    this.onUpdate(this.hud());
  };

  MatchAnimEngine.prototype.clearFlash = function () {
    this.flash = null;
    this.draw();
  };

  MatchAnimEngine.prototype.setSpeed = function (speed) {
    this.speed = Number(speed) || 1;
    this.onUpdate(this.hud());
  };

  MatchAnimEngine.prototype.reset = function (options) {
    options = options || {};
    this.queue = [];
    this.current = null;
    this.scene = null;
    this.wait = 0;
    this.flash = null;
    this.quarter = options.quarter || this.quarter;
    this.clock = options.clock == null ? 720 : options.clock;
    this.score = (options.score || [0, 0]).slice();
    this.possession = options.possession == null ? 0 : options.possession;
    this.transitionPending = false;
    this.ball = { x: W / 2, y: H / 2, z: 0 };
    this.ballAnchor = { x: W / 2, y: H / 2 };
    this.actor = null;
    this.resetPositions();
    this.onUpdate(this.hud());
  };

  MatchAnimEngine.prototype.getHUD = function () {
    return this.hud();
  };

  MatchAnimEngine.prototype.hud = function () {
    return {
      quarter: this.quarter,
      clock: this.clock,
      score: this.score.slice(),
      text: this.current ? this.current.text : '',
      possession: this.possession,
      playing: !this.paused
    };
  };

  MatchAnimEngine.prototype.formation = function () {
    var offense = [
      { x: 250, y: 125 },
      { x: 342, y: 55 },
      { x: 342, y: 195 },
      { x: 410, y: 86 },
      { x: 422, y: 164 }
    ];
    var defense = [
      { x: 286, y: 125 },
      { x: 382, y: 66 },
      { x: 382, y: 184 },
      { x: 448, y: 96 },
      { x: 458, y: 154 }
    ];
    var right = this.possession === 0;
    var mirror = function (point) { return right ? point : { x: W - point.x, y: point.y }; };
    return { offense: offense.map(mirror), defense: defense.map(mirror) };
  };

  MatchAnimEngine.prototype.setTeamTargets = function (teamIndex, points) {
    if (!this.targets[teamIndex]) this.targets[teamIndex] = [];
    for (var i = 0; i < 5; i += 1) {
      var point = points[i] || points[0] || { x: W / 2, y: H / 2 };
      this.targets[teamIndex][i] = { x: point.x, y: point.y };
    }
  };

  MatchAnimEngine.prototype.setFormation = function (instant) {
    var shape = this.formation();
    var self = this;
    [0, 1].forEach(function (teamIndex) {
      var points = teamIndex === self.possession ? shape.offense : shape.defense;
      if (!self.positions[teamIndex]) self.positions[teamIndex] = [];
      self.setTeamTargets(teamIndex, points);
      for (var i = 0; i < 5; i += 1) {
        if (instant || !self.positions[teamIndex][i]) {
          self.positions[teamIndex][i] = { x: points[i].x, y: points[i].y };
        }
      }
    });
  };

  MatchAnimEngine.prototype.resetPositions = function () {
    this.positions = [[], []];
    this.targets = [[], []];
    this.setFormation(true);
  };

  MatchAnimEngine.prototype.indexOfPlayer = function (player) {
    var index = 0;
    for (var i = 0; i < this.players.length; i += 1) {
      if (this.players[i].t === player.t) {
        if (this.players[i].pid === player.pid) return index;
        index += 1;
      }
    }
    return 0;
  };

  MatchAnimEngine.prototype.actorFor = function (pid) {
    var player = this.byPid.get(pid);
    if (!player) {
      player = this.players.find(function (p) { return p.t === this.possession; }, this);
    }
    if (!player) return null;
    return { t: player.t, idx: this.indexOfPlayer(player), player: player };
  };

  MatchAnimEngine.prototype.startNext = function () {
    if (this.paused || this.scene || !this.queue.length) return;
    var event = this.queue.shift();
    if (!event || !event.anim) return;
    var anim = event.anim;
    // 每次开始一个新动作都先清掉上一球的横幅，避免出现“不中”还没消失又跳到“命中”
    this.flash = null;
    this.current = event;
    this.quarter = anim.period || this.quarter;
    this.clock = anim.clock == null ? this.clock : anim.clock;
    var previousPossession = this.possession;
    var scenePossession = anim.possessionTeam == null ? (anim.t || 0) : anim.possessionTeam;
    // 防守篮板发生在“原进攻方”的篮下，而不是新持球方即将进攻的篮下
    if (anim.type === 'drb') scenePossession = anim.t === 1 ? 0 : 1;
    this.possession = scenePossession;
    if (this.possession !== previousPossession) this.transitionPending = true;
    if (!this.transitionPending) this.setFormation(false);
    this.actor = anim.type === 'tactic' ? null : this.actorFor(anim.pid);
    this.ballAnchor = null;
    this.scene = {
      event: event,
      type: String(anim.type || ''),
      elapsed: 0,
      duration: this.durationFor(anim.type, anim),
      from: { x: W / 2, y: H / 2 },
      to: { x: W / 2, y: H / 2 },
      height: 30,
      path: null,
      applied: false
    };
    this.setupScene(this.scene, anim);
    this.onEvent(event, this.hud());
    this.onUpdate(this.hud());
  };

  MatchAnimEngine.prototype.durationFor = function (type, anim) {
    if (type === 'tactic') return TACTIC_DURATIONS[(anim && anim.tactic) || ''] || 1.4;
    if (type === 'sub') return 0.65;
    if (type === 'pass') return 0.55;
    if (type === 'advance') return 0.8;
    if (/^fga/.test(type)) return 0.55;
    if (/^fg|^tp|^miss/.test(type)) return 1.15;
    if (type === 'ft') return 0.95;
    if (type === 'orb' || type === 'drb') return 0.85;
    if (type === 'pf') return 0.7;
    return 0.9;
  };

  MatchAnimEngine.prototype.setActionTargets = function (offense, defense) {
    this.setTeamTargets(this.possession, offense);
    this.setTeamTargets(1 - this.possession, defense);
  };

  MatchAnimEngine.prototype.teamPoint = function (point) {
    return this.possession === 0 ? point : { x: W - point.x, y: point.y };
  };

  MatchAnimEngine.prototype.pointsForSide = function (points) {
    var self = this;
    return points.map(function (point) { return self.teamPoint(point); });
  };

  MatchAnimEngine.prototype.threePoint = function (angle) {
    // 以右侧篮筐为圆心，按三分弧半径取点；左侧由 teamPoint 镜像
    var radius = THREE_SHOT_RADIUS;
    return {
      x: 472 - radius * Math.cos(angle),
      y: 125 + radius * Math.sin(angle)
    };
  };

  MatchAnimEngine.prototype.midPoint = function (angle) {
    // 中投点在三分弧内、禁区外
    var radius = MID_SHOT_RADIUS;
    return {
      x: 472 - radius * Math.cos(angle),
      y: 125 + radius * Math.sin(angle)
    };
  };

  MatchAnimEngine.prototype.shotSpot = function (type, actor, anim) {
    // 用球员、回合时钟和节次生成稳定种子；出手和结果事件必须落在同一个点。
    var seed = hashString([
      actor && actor.player && actor.player.pid,
      anim && anim.pid,
      anim && anim.clock,
      anim && anim.period,
      anim && anim.t
    ].join('|'));
    var pick = function (values) { return values[seed % values.length]; };
    var blockY = actor && actor.idx % 2 ? 178 : 72;
    var raw;
    if (/LowPost/.test(type)) raw = { x: 400 + (seed % 4) * 8, y: blockY };
    else if (/MidRange/.test(type)) raw = this.midPoint(pick([-0.75, -0.4, 0.4, 0.75]));
    else if (type === 'tp' || type === 'missTp' || type === 'fgaTp') raw = this.threePoint(pick([-0.55, -0.4, -0.15, 0.15, 0.4, 0.55]));
    else raw = { x: 450 + (seed % 3) * 5, y: 125 + (pick([-1, 0, 1]) * 12) };
    return this.teamPoint(raw);
  };

  MatchAnimEngine.prototype.shotHeight = function (type, anim) {
    if (anim && anim.alleyoop) return 64;
    if (anim && anim.putback) return 28;
    if (type === 'tp' || type === 'missTp') return 80;
    if (/MidRange/.test(type)) return 64;
    if (/LowPost/.test(type)) return 48;
    return 36;
  };

  MatchAnimEngine.prototype.setupPass = function (scene, anim) {
    var passer = this.actor;
    var target = this.byPid.get(anim.targetPid);
    // 传球时其他人保持原位，只让接球人移动到目标点，避免内线球员被阵型推回外线
    for (var teamIndex = 0; teamIndex < 2; teamIndex += 1) {
      for (var playerIndex = 0; playerIndex < 5; playerIndex += 1) {
        var current = this.positions[teamIndex] && this.positions[teamIndex][playerIndex];
        if (current) this.targets[teamIndex][playerIndex] = { x: current.x, y: current.y };
      }
    }
    var from = passer ? this.positions[passer.t][passer.idx] : { x: W / 2, y: H / 2 };
    var to = from;
    if (target) {
      var targetIndex = this.indexOfPlayer(target);
      var passLabel = String(anim.label || '');
      var inside = null;
      if (/顺下|空切|篮下接球|篮下要位/.test(passLabel)) inside = this.teamPoint({ x: 458, y: 125 });
      else if (/低位|背身|要位/.test(passLabel)) inside = this.teamPoint({ x: 410, y: targetIndex % 2 ? 178 : 72 });
      to = inside || this.positions[target.t][targetIndex] || to;
      this.targets[target.t][targetIndex] = { x: to.x, y: to.y };
    }
    scene.from = { x: from.x, y: from.y };
    scene.to = { x: to.x, y: to.y };
    scene.height = /空接|接力/.test(String(anim.label || '')) ? 48 : 24;
    scene.path = null;
    this.ball = { x: from.x, y: from.y, z: 0 };
  };

  MatchAnimEngine.prototype.insideTargetFor = function (label, index) {
    var text = String(label || '');
    if (/篮下|篮筐|上篮|扣篮|杀入|突破|冲击|空切|顺下/.test(text)) return this.teamPoint({ x: 458, y: 125 });
    if (/低位|背身|要位|禁区/.test(text)) return this.teamPoint({ x: 410, y: index % 2 ? 178 : 72 });
    return null;
  };

  MatchAnimEngine.prototype.carrierFor = function (anim) {
    var pid = anim && (anim.carryPid || anim.pid);
    var player = pid ? this.byPid.get(pid) : null;
    if (!player && this.actor) player = this.actor.player;
    if (!player) return { t: this.possession, idx: 0 };
    return { t: player.t, idx: this.indexOfPlayer(player), player: player };
  };

  MatchAnimEngine.prototype.setupAdvance = function (scene, anim) {
    var transition = this.transitionPending;
    this.transitionPending = false;
    // 只有真正的持球人才带着球移动；无球跑位由场上的其他球员完成，球不跟过去
    var carrier = this.carrierFor(anim);
    var index = carrier.idx;
    var label = String(anim.label || '');
    var inside = this.insideTargetFor(label, index);
    var offBallActor = anim.pid && anim.carryPid && anim.pid !== anim.carryPid && this.actor ? this.actor : null;

    // 无球跑位只移动跑位球员，持球人和其他人保持原位，
    // 否则持球人会跟着“阵型重置”飘到三分线外，看起来像把球传出去了
    if (offBallActor) {
      var actorInside = this.insideTargetFor(label, offBallActor.idx);
      var desired = actorInside || (this.targets[offBallActor.t] && this.targets[offBallActor.t][offBallActor.idx]) || this.positions[offBallActor.t][offBallActor.idx];
      for (var teamIndex = 0; teamIndex < 2; teamIndex += 1) {
        for (var playerIndex = 0; playerIndex < 5; playerIndex += 1) {
          var current = this.positions[teamIndex] && this.positions[teamIndex][playerIndex];
          if (current) this.targets[teamIndex][playerIndex] = { x: current.x, y: current.y };
        }
      }
      if (desired && this.targets[offBallActor.t]) this.targets[offBallActor.t][offBallActor.idx] = { x: desired.x, y: desired.y };
      var carrierPos = (this.positions[carrier.t] && this.positions[carrier.t][index]) || { x: this.ball.x, y: this.ball.y };
      scene.from = { x: carrierPos.x, y: carrierPos.y };
      scene.to = { x: carrierPos.x, y: carrierPos.y };
      scene.height = 0;
      scene.path = null;
      scene.carry = true;
      scene.handler = { t: carrier.t, idx: index };
      this.ball = { x: carrierPos.x, y: carrierPos.y, z: 0 };
      return;
    }

    if (transition) {
      // 抢到防守篮板 / 抢断 / 失误后：先持球推进，不把五个人瞬间拉到进攻半场
      var transitionOffense = [
        { x: 250, y: 125 }, { x: 305, y: 55 }, { x: 305, y: 195 },
        { x: 378, y: 85 }, { x: 392, y: 165 }
      ];
      var transitionDefense = [
        { x: 355, y: 125 }, { x: 385, y: 65 }, { x: 385, y: 185 },
        { x: 415, y: 95 }, { x: 415, y: 155 }
      ];
      this.setTeamTargets(this.possession, this.pointsForSide(transitionOffense));
      this.setTeamTargets(1 - this.possession, this.pointsForSide(transitionDefense));
      var handler = this.teamPoint({ x: 275, y: 125 });
      if (this.targets[carrier.t] && this.targets[carrier.t][index]) {
        this.targets[carrier.t][index] = handler;
      }
      var handlerPos = (this.positions[carrier.t] && this.positions[carrier.t][index]) || handler;
      scene.from = { x: handlerPos.x, y: handlerPos.y };
      scene.to = handler;
      scene.height = 10;
      scene.duration = 1.7;
      scene.path = null;
      scene.carry = true;
      scene.handler = { t: carrier.t, idx: index };
      this.ball = { x: handlerPos.x, y: handlerPos.y, z: 0 };
      return;
    }

    var shape = this.formation();
    // 只有持球人移动；其他球员保持原位，避免每次推进都把内线球员推回三分线外
    for (var freezeTeam = 0; freezeTeam < 2; freezeTeam += 1) {
      for (var freezeIndex = 0; freezeIndex < 5; freezeIndex += 1) {
        var freezePoint = this.positions[freezeTeam] && this.positions[freezeTeam][freezeIndex];
        if (freezePoint) this.targets[freezeTeam][freezeIndex] = { x: freezePoint.x, y: freezePoint.y };
      }
    }
    var formationPoints = carrier.t === this.possession ? shape.offense : shape.defense;
    var target = inside || formationPoints[index] || { x: 250, y: 125 };
    if (this.targets[carrier.t]) this.targets[carrier.t][index] = target;
    var driftScale = inside ? .25 : 1;
    var drift = (index % 2 ? 1 : -1) * 16 * driftScale;
    var to = {
      x: clamp(target.x + (carrier.t === 0 ? drift : -drift), 24, W - 24),
      y: clamp(target.y + (index % 2 ? 14 : -10) * driftScale, 24, H - 24)
    };
    if (this.targets[carrier.t]) this.targets[carrier.t][index] = to;
    var handlerPos = (this.positions[carrier.t] && this.positions[carrier.t][index]) || to;
    scene.from = { x: handlerPos.x, y: handlerPos.y };
    scene.to = to;
    scene.height = 10;
    scene.path = null;
    scene.carry = true;
    scene.handler = { t: carrier.t, idx: index };
    this.ball = { x: handlerPos.x, y: handlerPos.y, z: 0 };
  };

  MatchAnimEngine.prototype.setupTactic = function (scene, anim) {
    var key = anim.tactic || 'resume';
    var right = this.possession === 0;
    var mirror = function (point) { return right ? point : { x: W - point.x, y: point.y }; };
    var off = [
      { x: 250, y: 125 }, { x: 340, y: 55 }, { x: 340, y: 195 },
      { x: 415, y: 78 }, { x: 420, y: 172 }
    ];
    var def = [
      { x: 285, y: 125 }, { x: 380, y: 65 }, { x: 380, y: 185 },
      { x: 445, y: 95 }, { x: 450, y: 155 }
    ];
    var path = [off[0], off[1]];
    var height = 16;

    if (key === 'slow' || key === 'passing') {
      off = [
        { x: 250, y: 125 }, { x: 345, y: 48 }, { x: 345, y: 202 },
        { x: 405, y: 70 }, { x: 415, y: 180 }
      ];
      path = [off[0], off[1], off[3], off[4], off[2], off[0]];
      height = 14;
    } else if (key === 'pickroll') {
      off[4] = { x: 458, y: 135 };
      // 战术示意只让球员跑位，球先留在控卫手里；真正的分球交给随后的文字事件
      path = [off[0], off[0]];
      height = 0;
    } else if (key === 'cut') {
      off[2] = { x: 458, y: 125 };
      // 空切示意不要把球先扔到篮下再拉回外线，否则会看起来像“传出去又传回来”
      path = [off[0], off[0]];
      height = 0;
    } else if (key === 'isolation') {
      off[3] = { x: 392, y: 125 };
      path = [off[0], off[3]];
    } else if (key === 'postup' || key === 'lowpost') {
      off[4] = { x: 410, y: 175 };
      path = [off[0], off[4]];
      height = 26;
    } else if (key === 'fast') {
      off = [
        { x: 330, y: 125 }, { x: 410, y: 55 }, { x: 410, y: 195 },
        { x: 455, y: 95 }, { x: 455, y: 155 }
      ];
      path = [off[0], off[1], off[3]];
      height = 20;
    } else if (key === 'three') {
      off[1] = this.threePoint(0.55);
      path = [off[0], off[1]];
      height = 34;
    } else if (key === 'mid') {
      off[2] = this.midPoint(0.55);
      path = [off[0], off[2]];
      height = 28;
    } else if (key === 'lay') {
      off[0] = { x: 458, y: 125 };
      path = [off[0], off[0]];
      height = 16;
    } else if (key === 'alleyoop') {
      off[4] = { x: 458, y: 125 };
      path = [off[0], off[4]];
      height = 42;
    } else if (key === 'drawFoul') {
      off[0] = { x: 458, y: 125 };
      path = [off[0], off[0]];
      height = 14;
    } else if (key === 'pass') {
      path = [off[0], off[1], off[3], off[2]];
      height = 18;
    } else if (key === 'zone') {
      def = [
        { x: 340, y: 125 }, { x: 365, y: 80 }, { x: 365, y: 170 },
        { x: 410, y: 95 }, { x: 410, y: 155 }
      ];
      path = [off[0], off[3]];
    } else if (key === 'double') {
      def = [
        { x: 320, y: 125 }, { x: 370, y: 70 }, { x: 370, y: 180 },
        { x: 420, y: 95 }, { x: 420, y: 155 }
      ];
      path = [off[0], off[3]];
    } else if (key === 'distance') {
      def = [
        { x: 320, y: 125 }, { x: 365, y: 70 }, { x: 365, y: 180 },
        { x: 410, y: 95 }, { x: 410, y: 155 }
      ];
      path = [off[0], off[3]];
    } else if (key === 'tight' || key === 'steal') {
      def = [
        { x: key === 'steal' ? 270 : 280, y: 125 },
        { x: 360, y: 60 }, { x: 360, y: 190 },
        { x: 420, y: 85 }, { x: 430, y: 165 }
      ];
      path = [off[0], off[0]];
    } else if (key === 'timeout') {
      off = [
        { x: 250, y: 125 }, { x: 235, y: 95 }, { x: 265, y: 95 },
        { x: 235, y: 155 }, { x: 265, y: 155 }
      ];
      def = [
        { x: 275, y: 125 }, { x: 305, y: 85 }, { x: 225, y: 85 },
        { x: 305, y: 165 }, { x: 225, y: 165 }
      ];
      path = [off[0], off[0]];
      height = 0;
    }

    var freezeBall = ['man', 'zone', 'double', 'distance', 'tight', 'steal', 'timeout', 'foul', 'holdClock', 'resume'].indexOf(key) !== -1;
    if (freezeBall) {
      // 防守类/死球类战术：进攻方保持原位，球留在当前持球人手里，只移动防守阵型
      var offenseFreeze = this.positions[this.possession].map(function (point) {
        return { x: point.x, y: point.y };
      });
      this.setTeamTargets(this.possession, offenseFreeze);
      this.setTeamTargets(1 - this.possession, def.map(mirror));
      var ballPoint = { x: this.ball.x, y: this.ball.y };
      scene.path = [ballPoint, ballPoint];
      scene.from = ballPoint;
      scene.to = ballPoint;
      scene.height = 0;
      this.ball = { x: ballPoint.x, y: ballPoint.y, z: 0 };
    } else {
      this.setTeamTargets(this.possession, off.map(mirror));
      this.setTeamTargets(1 - this.possession, def.map(mirror));
      scene.path = path.map(mirror);
      scene.from = scene.path[0];
      scene.to = scene.path[scene.path.length - 1];
      scene.height = height;
      this.ball = { x: scene.from.x, y: scene.from.y, z: 0 };
    }
    this.flash = { text: anim.label || TACTIC_LABELS[key] || '战术执行', time: Math.max(1.1, scene.duration + 0.25) };
  };

  MatchAnimEngine.prototype.setupScene = function (scene, anim) {
    var right = this.possession === 0;
    var hoop = { x: right ? 472 : 28, y: 125 };
    var actorPos = this.actor ? this.positions[this.actor.t][this.actor.idx] : { x: 250, y: 125 };
    var shooter = { x: right ? 330 : 170, y: 125 };
    var freeThrow = { x: right ? 399 : 101, y: 125 };
    var reboundSpot = { x: right ? 448 : 52, y: 132 };
    var type = scene.type;

    if (type === 'sub') {
      // 换人是死球事件，球员和球都停在原位，不要借机把球带过半场
      var frozen = this.positions.map(function (team) {
        return team.map(function (point) { return { x: point.x, y: point.y }; });
      });
      this.setTeamTargets(0, frozen[0]);
      this.setTeamTargets(1, frozen[1]);
      scene.from = { x: this.ball.x, y: this.ball.y };
      scene.to = { x: this.ball.x, y: this.ball.y };
      scene.height = 0;
      this.ball = { x: this.ball.x, y: this.ball.y, z: 0 };
      this.flash = { text: anim.label || '换人调整', time: .9 };
      return;
    }

    if (type === 'tactic') {
      this.setupTactic(scene, anim);
      return;
    }
    if (type === 'pass') {
      this.setupPass(scene, anim);
      return;
    }
    if (type === 'advance') {
      this.setupAdvance(scene, anim);
      return;
    }
    if (/^fga/.test(type)) {
      var shotSpot = this.shotSpot(type, this.actor, anim);
      var shape = this.formation();
      this.setTeamTargets(this.possession, shape.offense);
      this.setTeamTargets(1 - this.possession, shape.defense);
      if (this.actor) this.targets[this.actor.t][this.actor.idx] = shotSpot;
      scene.from = { x: this.ball.x, y: this.ball.y };
      scene.to = shotSpot;
      scene.height = 12;
      scene.path = null;
      // 出手前让球跟着进攻球员移动：突破时是持球杀入，而不是球先飞到底角/篮下再等人
      if (this.actor) {
        scene.carry = true;
        scene.handler = { t: this.actor.t, idx: this.actor.idx };
      }
      this.ball = { x: scene.from.x, y: scene.from.y, z: 0 };
      return;
    }
    if (/^fg|^tp|^miss/.test(type)) {
      var spot = this.shotSpot(type, this.actor, anim);
      var off = [
        { x: 250, y: 125 }, { x: 350, y: 55 }, { x: 350, y: 195 },
        { x: 405, y: 85 }, { x: 415, y: 165 }
      ];
      var def = [
        { x: 417, y: 125 }, { x: 372, y: 60 }, { x: 372, y: 190 },
        { x: 422, y: 90 }, { x: 422, y: 160 }
      ];
      this.setActionTargets(this.pointsForSide(off), this.pointsForSide(def));
      if (this.actor) this.targets[this.actor.t][this.actor.idx] = spot;
      var missTarget = hoop;
      if (/^miss/.test(type)) {
        var missGap = /Tp/.test(type) ? 38 : /MidRange/.test(type) ? 26 : 16;
        var missSide = this.actor && this.actor.idx % 2 ? 1 : -1;
        missTarget = {
          x: clamp(hoop.x + (right ? -missGap : missGap), 14, W - 14),
          y: clamp(hoop.y + missSide * Math.min(8, missGap * .3), 14, H - 14)
        };
      }
      scene.from = spot;
      scene.to = missTarget;
      scene.height = this.shotHeight(type, anim);
      this.ball = { x: spot.x, y: spot.y, z: 0 };
      return;
    }
    if (type === 'ft') {
      this.setActionTargets(
        right
          ? [{ x: 420, y: 125 }, { x: 360, y: 70 }, { x: 360, y: 180 }, { x: 340, y: 95 }, { x: 340, y: 155 }]
          : [{ x: 80, y: 125 }, { x: 140, y: 70 }, { x: 140, y: 180 }, { x: 160, y: 95 }, { x: 160, y: 155 }],
        right
          ? [{ x: 450, y: 110 }, { x: 458, y: 70 }, { x: 458, y: 180 }, { x: 465, y: 95 }, { x: 465, y: 155 }]
          : [{ x: 50, y: 110 }, { x: 42, y: 70 }, { x: 42, y: 180 }, { x: 35, y: 95 }, { x: 35, y: 155 }]
      );
      if (this.actor) this.targets[this.actor.t][this.actor.idx] = freeThrow;
      var ftMade = !!(anim.made || anim.points > 0);
      var ftTarget = ftMade ? hoop : {
        x: clamp(hoop.x + (right ? -12 : 12), 14, W - 14),
        y: clamp(hoop.y + (this.actor && this.actor.idx % 2 ? 10 : -10), 14, H - 14)
      };
      var ftStart = { x: this.ball.x, y: this.ball.y };
      var needsReset = Math.hypot(ftStart.x - freeThrow.x, ftStart.y - freeThrow.y) > 14;
      if (needsReset) {
        // 犯规/上一罚后球不在罚球线：先让球回到罚球线，再出手，避免瞬间传送。
        scene.path = [ftStart, freeThrow, ftTarget];
        scene.pathHeights = [0, 42];
        scene.from = ftStart;
        scene.to = ftTarget;
        scene.height = 42;
        scene.duration = 1.45;
        this.ball = { x: ftStart.x, y: ftStart.y, z: 0 };
      } else {
        scene.from = freeThrow;
        scene.to = ftTarget;
        scene.height = 42;
        this.ball = { x: freeThrow.x, y: freeThrow.y, z: 0 };
      }
      return;
    }
    if (type === 'orb' || type === 'drb') {
      this.setActionTargets(
        right
          ? [{ x: 420, y: 105 }, { x: 365, y: 60 }, { x: 365, y: 190 }, { x: 450, y: 80 }, { x: 450, y: 170 }]
          : [{ x: 80, y: 105 }, { x: 135, y: 60 }, { x: 135, y: 190 }, { x: 50, y: 80 }, { x: 50, y: 170 }],
        right
          ? [{ x: 445, y: 115 }, { x: 400, y: 70 }, { x: 400, y: 180 }, { x: 462, y: 105 }, { x: 462, y: 145 }]
          : [{ x: 55, y: 115 }, { x: 100, y: 70 }, { x: 100, y: 180 }, { x: 38, y: 105 }, { x: 38, y: 145 }]
      );
      if (this.actor) this.targets[this.actor.t][this.actor.idx] = reboundSpot;
      var boardOrigin = {
        x: clamp(this.ball.x, 14, W - 14),
        y: clamp(this.ball.y, 14, H - 14)
      };
      scene.from = boardOrigin;
      scene.to = reboundSpot;
      scene.height = 18;
      this.ball = { x: boardOrigin.x, y: boardOrigin.y, z: 0 };
      return;
    }
    if (type === 'stl' || type === 'tov' || /^blk/.test(type)) {
      this.setActionTargets(
        right
          ? [{ x: 300, y: 125 }, { x: 350, y: 60 }, { x: 350, y: 190 }, { x: 390, y: 90 }, { x: 395, y: 160 }]
          : [{ x: 200, y: 125 }, { x: 150, y: 60 }, { x: 150, y: 190 }, { x: 110, y: 90 }, { x: 105, y: 160 }],
        right
          ? [{ x: 260, y: 125 }, { x: 330, y: 70 }, { x: 330, y: 180 }, { x: 380, y: 95 }, { x: 385, y: 155 }]
          : [{ x: 240, y: 125 }, { x: 170, y: 70 }, { x: 170, y: 180 }, { x: 120, y: 95 }, { x: 115, y: 155 }]
      );
      var turnoverOrigin = {
        x: clamp(this.ball.x, 14, W - 14),
        y: clamp(this.ball.y, 14, H - 14)
      };
      var isBlock = /^blk/.test(type);
      var isSteal = type === 'stl';
      if (this.actor) this.targets[this.actor.t][this.actor.idx] = (isBlock || isSteal || type === 'tov')
        ? { x: turnoverOrigin.x, y: turnoverOrigin.y }
        : { x: right ? 270 : 230, y: 125 };
      scene.from = turnoverOrigin;
      if (isBlock) {
        // 盖帽不是把球交给防守人，而是从出手点向外扇飞。
        var hoopX = right ? 472 : 28;
        var dx = turnoverOrigin.x - hoopX;
        var dy = turnoverOrigin.y - H / 2;
        var length = Math.hypot(dx, dy) || 1;
        scene.to = {
          x: clamp(turnoverOrigin.x + dx / length * 28, 20, W - 20),
          y: clamp(turnoverOrigin.y + dy / length * 28, 20, H - 20)
        };
      } else if (type === 'tov') {
        // 失误时球脱手滚向对方半场，而不是交回失误球员脚下。
        scene.to = {
          x: clamp(turnoverOrigin.x + (turnoverOrigin.x > W / 2 ? -34 : 34), 20, W - 20),
          y: clamp(turnoverOrigin.y + (turnoverOrigin.y > H / 2 ? -18 : 18), 20, H - 20)
        };
      } else if (isSteal) {
        // 抢断是贴身掏球，球只在持球人附近短距离移动。
        scene.to = {
          x: clamp(turnoverOrigin.x + (actorPos.x - turnoverOrigin.x) * 0.28, 20, W - 20),
          y: clamp(turnoverOrigin.y + (actorPos.y - turnoverOrigin.y) * 0.28, 20, H - 20)
        };
      } else {
        scene.to = actorPos;
      }
      scene.height = 12;
      this.ball = { x: turnoverOrigin.x, y: turnoverOrigin.y, z: 8 };
      return;
    }
    if (type === 'pf') {
      // 犯规是死球：球员和球停在犯规发生的位置，不要把人送到中场。
      var foulFreeze = this.positions.map(function (team) {
        return team.map(function (point) { return { x: point.x, y: point.y }; });
      });
      this.setTeamTargets(0, foulFreeze[0]);
      this.setTeamTargets(1, foulFreeze[1]);
      scene.from = { x: this.ball.x, y: this.ball.y };
      scene.to = { x: this.ball.x, y: this.ball.y };
      scene.height = 0;
      this.ball = { x: this.ball.x, y: this.ball.y, z: 6 };
      this.flash = { text: anim.label || '犯规', time: 1.0 };
      return;
    }
    // 未知事件默认停在原地，避免又出现“把人送到中场”的兜底动作。
    scene.from = actorPos;
    scene.to = actorPos;
    scene.height = 0;
    this.ball = { x: actorPos.x, y: actorPos.y, z: 4 };
  };

  MatchAnimEngine.prototype.updateScene = function (dt) {
    if (!this.scene) return;
    var scene = this.scene;
    scene.elapsed += dt * this.speed;
    var p = clamp(scene.elapsed / scene.duration, 0, 1);
    var e = easeInOut(p);
    if (scene.carry && scene.handler) {
      var handlerPos = (this.positions[scene.handler.t] && this.positions[scene.handler.t][scene.handler.idx]) || scene.from;
      var dribble = Math.sin(scene.elapsed * 10) * 4;
      this.ball.x = handlerPos.x + dribble;
      this.ball.y = handlerPos.y + 2;
      this.ball.z = 2 + Math.abs(Math.sin(scene.elapsed * 10)) * 4;
    } else if (scene.path && scene.path.length > 1) {
      var segments = scene.path.length - 1;
      var segment = Math.min(segments - 1, Math.floor(scene.elapsed / (scene.duration / segments)));
      var local = clamp((scene.elapsed - segment * (scene.duration / segments)) / (scene.duration / segments), 0, 1);
      var from = scene.path[segment];
      var to = scene.path[segment + 1];
      var segmentEase = easeInOut(local);
      var segmentHeight = scene.pathHeights && scene.pathHeights[segment] != null ? scene.pathHeights[segment] : scene.height;
      this.ball.x = lerp(from.x, to.x, segmentEase);
      this.ball.y = lerp(from.y, to.y, segmentEase);
      this.ball.z = Math.sin(Math.PI * local) * segmentHeight;
    } else {
      this.ball.x = lerp(scene.from.x, scene.to.x, e);
      this.ball.y = lerp(scene.from.y, scene.to.y, e);
      this.ball.z = Math.sin(Math.PI * p) * scene.height;
    }

    if (p >= 1 && !scene.applied) {
      scene.applied = true;
      this.applyResult(scene.event.anim);
    }
    if (scene.elapsed > scene.duration + 0.32) {
      this.scene = null;
      this.current = null;
      this.wait = 0.18;
      this.ballAnchor = { x: this.ball.x, y: this.ball.y };
      this.onUpdate(this.hud());
    }
  };

  MatchAnimEngine.prototype.applyResult = function (anim) {
    var type = String(anim.type || '');
    // fga 只是出手准备，不能计分，也不能抢在结果事件前弹“命中”横幅
    if (type.indexOf('fga') === 0) {
      this.onUpdate(this.hud());
      return;
    }
    var team = this.teams[anim.t === 1 ? 1 : 0] || {};
    var prefix = team.name ? team.name + ' ' : '';
    var shotLabel = anim.putback ? '补篮' : anim.alleyoop ? '空接' : (type === 'tp' || type === 'missTp') ? '三分' : /LowPost/.test(type) ? '低位' : /MidRange/.test(type) ? '中投' : '上篮';
    if (/^fg|^tp/.test(type)) {
      var points = anim.points || (type === 'tp' ? 3 : 2);
      this.score[anim.t === 1 ? 1 : 0] += points;
      this.flash = { text: prefix + (anim.perfect ? '完美出手 · ' : '') + shotLabel + '命中 +' + points, time: anim.perfect ? 1.45 : 1.2 };
    } else if (/^miss/.test(type)) {
      var missPrefix = anim.timedOut ? '出手超时 · ' : anim.forcedMiss ? '出手偏差 · ' : '';
      this.flash = { text: prefix + missPrefix + shotLabel + '不中', time: anim.forcedMiss ? 1.2 : 1.0 };
    } else if (type === 'ft') {
      if (anim.made || anim.points > 0) {
        this.score[anim.t === 1 ? 1 : 0] += 1;
        this.flash = { text: prefix + (anim.perfect ? '完美出手 · ' : '') + '罚球命中 +1', time: anim.perfect ? 1.35 : 1.1 };
      } else {
        var ftMissPrefix = anim.timedOut ? '出手超时 · ' : anim.forcedMiss ? '出手偏差 · ' : '';
        this.flash = { text: prefix + ftMissPrefix + '罚球不中', time: anim.forcedMiss ? 1.15 : 1.0 };
      }
    } else if (type === 'orb' || type === 'drb') {
      var previousBoardPossession = this.possession;
      this.possession = anim.t === 1 ? 1 : 0;
      if (this.possession !== previousBoardPossession) this.transitionPending = true;
      this.flash = { text: type === 'orb' ? '前场篮板' : '后场篮板', time: 1.0 };
    } else if (type === 'stl') {
      var previousStealPossession = this.possession;
      this.possession = anim.t === 1 ? 1 : 0;
      if (this.possession !== previousStealPossession) this.transitionPending = true;
      this.flash = { text: '抢断', time: 1.0 };
    } else if (type === 'tov') {
      var previousTurnoverPossession = this.possession;
      this.possession = anim.t === 1 ? 0 : 1;
      if (this.possession !== previousTurnoverPossession) this.transitionPending = true;
      this.flash = { text: '失误', time: 1.0 };
    } else if (/^blk/.test(type)) {
      var previousBlockPossession = this.possession;
      this.possession = anim.t === 1 ? 1 : 0;
      if (this.possession !== previousBlockPossession) this.transitionPending = true;
      this.flash = { text: '盖帽', time: 1.0 };
    } else if (type === 'pf') {
      this.flash = { text: '犯规', time: 1.0 };
    } else if (type === 'tactic') {
      this.flash = { text: anim.label || TACTIC_LABELS[anim.tactic] || '战术执行', time: 1.2 };
    }
    this.onUpdate(this.hud());
  };

  MatchAnimEngine.prototype.updatePlayers = function (dt) {
    this.time += dt;
    var k = 1 - Math.exp(-5.5 * dt * this.speed);
    for (var t = 0; t < 2; t += 1) {
      for (var i = 0; i < 5; i += 1) {
        var pos = this.positions[t][i];
        var target = this.targets[t][i];
        if (!pos || !target) continue;
        pos.x += (target.x - pos.x) * k;
        pos.y += (target.y - pos.y) * k;
        if (!this.scene) {
          pos.x += Math.sin(this.time * 1.3 + t * 2 + i * 1.7) * 0.28;
          pos.y += Math.cos(this.time * 1.1 + t * 3 + i * 1.3) * 0.18;
        }
      }
    }
  };

  MatchAnimEngine.prototype.updateIdle = function (dt) {
    // 事件之间的空档只让球在“上一次结束位置”附近轻微浮动，
    // 不能把它吸向控球后卫，否则突破后下一镜头会看到球倒飞回后场。
    var anchor = this.ballAnchor || this.ball;
    var k = 1 - Math.exp(-4 * dt * this.speed);
    var targetX = anchor.x + Math.sin(this.time * 2.2) * 2;
    var targetY = anchor.y + Math.cos(this.time * 1.8) * 2;
    this.ball.x += (targetX - this.ball.x) * k;
    this.ball.y += (targetY - this.ball.y) * k;
    this.ball.z = 2 + Math.abs(Math.sin(this.time * 5.5)) * 2;
  };

  MatchAnimEngine.prototype.tick = function (now) {
    var dt = this.lastTime ? Math.min((now - this.lastTime) / 1000, 0.05) : 0;
    this.lastTime = now;

    if (!this.paused) {
      if (this.scene) {
        this.updateScene(dt);
      } else if (this.wait > 0) {
        this.wait -= dt;
        if (this.wait <= 0) this.startNext();
      } else {
        this.startNext();
      }
      if (this.flash) {
        this.flash.time -= dt;
        if (this.flash.time <= 0) this.flash = null;
      }
      this.updatePlayers(dt);
      if (this.scene && this.scene.carry && this.scene.handler) {
        var carried = this.positions[this.scene.handler.t] && this.positions[this.scene.handler.t][this.scene.handler.idx];
        if (carried) {
          this.ball.x = carried.x + Math.sin(this.scene.elapsed * 10) * 4;
          this.ball.y = carried.y + 2;
          this.ball.z = 2 + Math.abs(Math.sin(this.scene.elapsed * 10)) * 4;
        }
      }
      if (!this.scene && !this.queue.length) this.updateIdle(dt);
    }

    this.draw();
    this.raf = root.requestAnimationFrame(this.tick);
  };

  MatchAnimEngine.prototype.draw = function () {
    var ctx = this.ctx;
    ctx.clearRect(0, 0, W, H);
    this.drawCourt(ctx);
    this.drawPlayers(ctx);
    this.drawBall(ctx);
    this.drawBanner(ctx);
  };

  MatchAnimEngine.prototype.drawCourt = function (ctx) {
    var wood = ctx.createLinearGradient(0, 0, W, H);
    wood.addColorStop(0, '#d7a463');
    wood.addColorStop(0.5, '#c98f4d');
    wood.addColorStop(1, '#b9793d');
    ctx.fillStyle = wood;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.strokeStyle = 'rgba(255,248,232,0.72)';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 8, W - 20, H - 16);
    ctx.beginPath();
    ctx.moveTo(W / 2, 8);
    ctx.lineTo(W / 2, H - 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, 30, 0, Math.PI * 2);
    ctx.stroke();

    this.drawHalfCourt(ctx, true);
    this.drawHalfCourt(ctx, false);
    ctx.restore();

    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, 0, 7, H);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(W - 7, 0, 7, H);
  };

  MatchAnimEngine.prototype.drawHalfCourt = function (ctx, left) {
    var baseline = left ? 10 : W - 10;
    var hoopX = left ? 28 : W - 28;
    var paintWidth = 91;
    var paintX = left ? baseline : baseline - paintWidth;
    var freeThrowX = left ? baseline + paintWidth : baseline - paintWidth;
    var paintTop = H / 2 - 48;
    var paintBottom = H / 2 + 48;
    var threeRadius = THREE_LINE_RADIUS;
    var cornerY = 15;
    var dy = H / 2 - cornerY;
    var cornerX = left
      ? hoopX + Math.sqrt(Math.max(0, threeRadius * threeRadius - dy * dy))
      : hoopX - Math.sqrt(Math.max(0, threeRadius * threeRadius - dy * dy));
    var cornerAngle = Math.acos(clamp((cornerX - hoopX) / threeRadius, -1, 1));

    ctx.save();
    ctx.strokeStyle = 'rgba(255,248,232,0.72)';
    ctx.lineWidth = 2;

    // 禁区
    ctx.strokeRect(paintX, paintTop, paintWidth, paintBottom - paintTop);
    // 罚球圈
    ctx.beginPath();
    ctx.arc(freeThrowX, H / 2, 30, 0, Math.PI * 2);
    ctx.stroke();
    // 合理冲撞区
    ctx.beginPath();
    if (left) ctx.arc(hoopX, H / 2, 20, -Math.PI / 2, Math.PI / 2);
    else ctx.arc(hoopX, H / 2, 20, Math.PI / 2, Math.PI * 1.5);
    ctx.stroke();

    // 三分线：底角直线 + 圆弧
    ctx.beginPath();
    ctx.moveTo(baseline, cornerY);
    ctx.lineTo(cornerX, cornerY);
    ctx.moveTo(baseline, H - cornerY);
    ctx.lineTo(cornerX, H - cornerY);
    ctx.stroke();
    ctx.beginPath();
    if (left) ctx.arc(hoopX, H / 2, threeRadius, -cornerAngle, cornerAngle);
    else ctx.arc(hoopX, H / 2, threeRadius, Math.PI - cornerAngle, Math.PI + cornerAngle);
    ctx.stroke();

    // 篮板与篮筐
    ctx.beginPath();
    ctx.moveTo(left ? baseline + 10 : baseline - 10, H / 2 - 20);
    ctx.lineTo(left ? baseline + 10 : baseline - 10, H / 2 + 20);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(hoopX, H / 2, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };

  MatchAnimEngine.prototype.drawPlayers = function (ctx) {
    var self = this;
    [0, 1].forEach(function (teamIndex) {
      var team = self.teams[teamIndex];
      var color = team.color || (teamIndex === 0 ? '#1f6bb8' : '#c0392b');
      var textColor = darkText(color) ? '#101317' : '#ffffff';
      var teamPlayers = self.players.filter(function (p) { return p.t === teamIndex; });
      self.positions[teamIndex].forEach(function (pos, index) {
        var player = teamPlayers[index];
        if (!player) return;
        var isActor = self.actor && self.actor.t === teamIndex && self.actor.idx === index;
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y + 11, 11, 4, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 12.2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 10.5, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.lineWidth = isActor ? 3 : 2.2;
        ctx.strokeStyle = isActor ? '#ffd166' : 'rgba(255,255,255,0.9)';
        ctx.stroke();
        ctx.fillStyle = textColor;
        ctx.font = 'bold 9px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(player.jersey || String(index + 1), pos.x, pos.y + 0.5);
        var rawName = String(player.name || '');
        var name = rawName.indexOf('·') !== -1 ? rawName.split('·').pop() : rawName;
        if (name.length > 5) name = name.slice(0, 4) + '…';
        ctx.font = '8px system-ui, sans-serif';
        ctx.textBaseline = 'top';
        var nameWidth = ctx.measureText(name).width;
        ctx.fillStyle = 'rgba(12,18,28,0.62)';
        ctx.fillRect(pos.x - nameWidth / 2 - 2, pos.y + 12, nameWidth + 4, 11);
        ctx.fillStyle = 'rgba(255,255,255,0.95)';
        ctx.shadowColor = 'rgba(0,0,0,0.7)';
        ctx.shadowBlur = 2;
        ctx.fillText(name, pos.x, pos.y + 14);
        if (self.userPid && player.pid === self.userPid) {
          ctx.strokeStyle = '#ffd400';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(pos.x - 13, pos.y - 13, 26, 38);
          ctx.fillStyle = '#ffd400';
          ctx.font = 'bold 7px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText('你', pos.x, pos.y - 15);
        }
        ctx.restore();
      });
    });
  };

  MatchAnimEngine.prototype.drawBall = function (ctx) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(this.ball.x, this.ball.y + 9, 5, 2, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(this.ball.x, this.ball.y - this.ball.z, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ff8c1a';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#8a4a08';
    ctx.stroke();
    ctx.restore();
  };

  MatchAnimEngine.prototype.drawBanner = function (ctx) {
    if (this.flash) {
      ctx.save();
      ctx.globalAlpha = clamp(this.flash.time, 0, 1);
      ctx.fillStyle = 'rgba(12,18,28,0.82)';
      ctx.fillRect(W / 2 - 85, 18, 170, 24);
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.flash.text, W / 2, 30);
      ctx.restore();
    }
  };

  root.MatchAnim = {
    create: function (canvas, options) {
      return new MatchAnimEngine(canvas, options);
    }
  };
})(window);
