(function (root) {
  'use strict';
  const templates = {
    advance: ['[球员名]运球过半场！', '[球员名]示意队友拉开！', '[球员名]压时间组织！'],
    plays: ['[控球后卫]和[中锋]挡拆！', '[控球后卫]分球到弱侧[小前锋]！', '[得分后卫]借掩护跑位！', '[控球后卫]把球交给[核心球员]！', '拉开低位，[核心球员]单打！'],
    // 出手（结果未定）
    threeRelease: ['[球员名]外线接球，三分出手', '[球员名]拉到外线，果断三分', '[球员名]借一个挡拆，三分线外出手'],
    midRelease: ['[球员名]急停中距离跳投', '[球员名]借掩护干拔中距离', '[球员名]接球两步，中距离出手', '[球员名]运球变向，急停中距离'],
    layRelease: ['[球员名]杀入禁区，强起上篮', '[球员名]接球切入，篮下硬抗出手', '[球员名]直杀篮下，强行上篮'],
    lowPostRelease: ['[球员名]落位低位，背身要球单打', '[球员名]接到背传，低位转身出手', '[球员名]在低位缠斗后强行翻身跳投'],
    tipInRelease: ['[球员名]切入篮下，[助攻球员]抛传空接', '[球员名]滑翔空接，[助攻球员]抛传'],
    // 命中
    threeMade: ['三分线外一箭穿心！', '三分命中！球应声入网', '外线手起刀落，三分到手'],
    midMade: ['中距离应声入网', '中距离稳稳命中', '中距离空心入网'],
    layMade: ['[球员名]篮下稳稳命中', '[球员名]上篮打进', '[球员名]篮下擦板入网'],
    lowPostMade: ['低位擦板命中', '低位勾手打进'],
    tipInMade: ['空接配合直接放进！', '空接暴扣！'],
    // 未命中
    threeMiss: ['三分不中！砸筐而出', '外线打铁', '三分偏出，篮板被收下'],
    midMiss: ['中距离打铁', '中距离出手偏出', '急停跳投没进'],
    layMiss: ['篮下出手不中', '上篮被干扰，没进'],
    lowPostMiss: ['低位投篮不中', '低位翻身跳投偏出'],
    tipInMiss: ['空接没接住', '空接上篮滑筐而出'],
    // 篮板
    attackBoard: ['[球员名]强硬的进攻篮板', '[球员名]抢到进攻篮板', '[球员名]拼下前场板'],
    defenseBoard: ['[球员名]收下防守篮板', '[球员名]保护下后场篮板', '[球员名]摘下防守板'],
    // 盖帽
    blockRim: ['[球员名]篮下钉板大帽！', '[球员名]火锅直接扇飞！'],
    blockMid: ['[球员名]封盖中距离出手！'],
    blockThree: ['[球员名]追身大帽三分！', '[球员名]排球式封盖三分'],
    blockLowPost: ['[球员名]帽掉低位出手'],
    blockTipIn: ['[球员名]拒绝空接！'],
    blockPutBack: ['[球员名]补篮也被盖！'],
    // 抢断 / 失误
    steal: ['[球员名]眼疾手快完成抢断', '[球员名]死亡缠绕抢断成功', '[球员名]一把切下皮球'],
    turnover: ['[球员名]失误！', '[球员名]传球被破坏，失误', '[球员名]运球失误，丢掉球权'],
    // 犯规 / 罚球
    foul: ['[球员名]犯规', '[球员名]被吹犯规', '防守犯规'],
    freeThrowMade: ['罚球命中', '罚球稳稳命中', '罚球空心入网'],
    freeThrowMiss: ['罚球不中', '罚球打铁'],
    // 2+1 / 3+1
    andOneRim: ['[球员名]强起打成 2+1！还要加罚', '[球员名]篮下扛着防守人命中，还造了犯规', '[球员名]杀入禁区打成and-one！'],
    andOneLowPost: ['低位打进还有加罚', '低位强硬命中并造成犯规'],
    andOneMid: ['中距离命中还有加罚！', '急停跳投打成2+1'],
    andOneThree: ['三分命中还有加罚！', '外线打成3+1！'],
    // 节段 / 暂停 / 跳球 / 换人
    jumpBall: ['跳球：[我方中锋] vs [对方中锋]'],
    overtimeStart: ['加时赛开打'],
    gameOver: ['全场比赛结束'],
    endOfPeriod: ['本节时间耗完', '24秒违例 / 节末耗光'],
    timeout: ['暂停', '教练请求暂停'],
    sub: ['换人调整', '阵容轮换'],
    // 二次进攻
    putBackRelease: ['[球员名]冲抢前场板，二次进攻补篮', '[球员名]抢到进攻篮板后直接补篮'],
    putBackMade: ['补篮命中！', '前场板后直接补进'],
    putBackMiss: ['补篮不中', '二次进攻补篮打铁'],
    // 流程解说（模板未覆盖，保留原文）
    opponentAdvance: ['[球员名]持球推进！', '[球员名]示意挡拆！'],
    contest: ['你的防守干扰了这次出手！', '你死死罩住[对方球员]！'],
    beaten: ['[对方核心]加速突破！直接甩开了你！', '你重心失了，[对方核心]杀到篮下！'],
    stealMiss: ['你尝试抢断，结果扑空了！', '下手慢了一步，[对方核心]已经突破过去了！'],
    fastFail: ['快攻传球被截断！', '[球员名]下快攻太急，接长传失误了！']
  };
  const other = side => side === 'loser' ? 'winner' : 'loser';
  const choose = (items, random) => items[Math.floor(random() * items.length)];
  const core = rows => rows.reduce((best, row) => row[2] > best[2] ? row : best);
  const at = (rows, position) => rows.find(row => row[0] === position);
  const clampValue = (value, min, max) => Math.max(min, Math.min(max, value));

  function attributeFor(g, locked, who, key, fallback = 70) {
    if (!who) return fallback;
    if (who === g.userPlayer) {
      const lockedValue = Number(locked && locked[key] && locked[key].score);
      if (Number.isFinite(lockedValue)) return lockedValue;
    }
    const raw = who[3] ? who[3][key] : null;
    const value = raw == null ? NaN : Number(raw);
    if (Number.isFinite(value)) return value;
    const overall = Number(who[2]);
    return Number.isFinite(overall) ? overall : fallback;
  }

  function shotChanceFor(g, locked, who, type, attackSide) {
    if (!who) return .15;
    const key = { three: 'three', mid: 'mid', lay: 'finish', lowpost: 'finish' }[type] || 'finish';
    const rating = attributeFor(g, locked, who, key, 70);
    let value = .48 + (rating - 70) * .005 - (type === 'three' ? .10 : 0);
    const defenders = g.lineups[other(attackSide)];
    const primaryDefender = at(defenders, who[0]) || core(defenders);
    value -= (attributeFor(g, locked, primaryDefender, 'defense', 70) - 70) * .0015;
    if (g.gameSeconds - g.elapsedSeconds <= 120) value += (attributeFor(g, locked, who, 'clutch', 70) - 70) * .0015;
    if (g.identity === 'coach') {
      const plan = g.coachPlan || {};
      if (attackSide === 'loser') value += (plan.pace === 'slow' ? .08 : 0) + (plan.timeoutBoost ? .10 : 0);
      else if (plan.defense === 'man' && who === core(g.lineups.winner)) value -= .08;
      else if (plan.defense === 'zone') value += type === 'three' ? .10 : (type === 'lay' || type === 'lowpost') ? -.18 : -.04;
      else if (plan.defense === 'double') value += who === core(g.lineups.winner) ? -.18 : .05;
    }
    return clampValue(value, .15, .85);
  }

  function freeThrowChanceFor(g, locked, who) {
    const rating = (attributeFor(g, locked, who, 'mid', 70) + attributeFor(g, locked, who, 'clutch', 70)) / 2;
    return .60 + rating / 500;
  }

  function drawFoulChanceFor(g, locked, who) {
    return clampValue(.30 + attributeFor(g, locked, who, 'finish', 70) / 300, .35, .75);
  }

  function drawFoulOutcome(g, locked, who, random = Math.random) {
    return random() < drawFoulChanceFor(g, locked, who);
  }

  function meterInfoFor(g, locked, who, choice) {
    const map = {
      three: { key: 'three', shotType: 'three', label: '三分出手' },
      mid: { key: 'mid', shotType: 'mid', label: '中投出手' },
      lay: { key: 'finish', shotType: 'lay', label: '突破上篮' },
      lowpost: { key: 'finish', shotType: 'lowpost', label: '低位单打' },
      alleyoop: { key: 'finish', shotType: 'lay', label: '空中接力' },
      drawFoul: { key: 'finish', shotType: 'lay', label: '突破造犯规' }
    };
    const meta = map[choice];
    if (!meta || !who) return null;
    const score = attributeFor(g, locked, who, meta.key, 70);
    const ftScore = (attributeFor(g, locked, who, 'mid', 70) + attributeFor(g, locked, who, 'clutch', 70)) / 2;
    return {
      key: meta.key,
      shotType: meta.shotType,
      label: meta.label,
      score,
      ftScore,
      baseChance: shotChanceFor(g, locked, who, meta.shotType, g.ballSide === 'winner' ? 'winner' : 'loser'),
      freeThrowChance: freeThrowChanceFor(g, locked, who)
    };
  }

  function meterMissText(type) {
    if (type === 'three') return '[球员名]出手时机偏差，三分偏出！';
    if (type === 'mid') return '[球员名]出手时机偏差，中投打铁！';
    if (type === 'lowpost') return '[球员名]出手时机偏差，低位出手偏出！';
    return '[球员名]出手时机偏差，上篮滑筐而出！';
  }

  function perfectMakeText(type) {
    if (type === 'three') return '[球员名]完美出手，三分空心入网！';
    if (type === 'mid') return '[球员名]完美出手，中距离稳稳命中！';
    if (type === 'lowpost') return '[球员名]完美出手，低位勾手打进！';
    return '[球员名]完美出手，上篮稳稳命中！';
  }

  const PERIOD_NUM = { '第1节': 1, '第2节': 2, '第3节': 3, '第4节': 4, '加时1': 5, '加时2': 6, '加时3': 7 };
  function periodNumber(period) {
    if (PERIOD_NUM[period]) return PERIOD_NUM[period];
    const match = String(period || '').match(/(\d+)/);
    return match ? Number(match[1]) : 1;
  }
  function remainingClock(g) {
    const total = g.period === '第3节' ? 720 : g.gameSeconds;
    return Math.max(0, total - g.elapsedSeconds);
  }
  function sideIndex(side) { return side === 'loser' ? 0 : 1; }
  function sideOfActor(g, name) {
    if (!g.lineups) return 'loser';
    if (g.lineups.loser.some(row => row[1] === name)) return 'loser';
    return 'winner';
  }
  function registerAnimPlayers(g) {
    g.animPlayers = [];
    g.animPid = { loser: new Map(), winner: new Map() };
    g.animPidByRow = new Map();
    for (const side of ['loser', 'winner']) {
      g.lineups[side].forEach((row, index) => {
        const pid = (side === 'loser' ? 'L' : 'W') + '-' + index;
        g.animPid[side].set(row[1], pid);
        g.animPidByRow.set(row, pid);
        g.animPlayers.push({ pid, name: row[1], t: sideIndex(side), pos: row[0], jersey: String(index + 1), imgURL: '', face: '' });
      });
    }
  }
  function pidFor(g, side, who) {
    if (g.animPidByRow && g.animPidByRow.has(who)) return g.animPidByRow.get(who);
    const name = who && who[1];
    return (g.animPid && g.animPid[side] && g.animPid[side].get(name)) || null;
  }
  function animForEntry(g, entry, turn, shotType) {
    if (!entry || !entry.stage) return null;
    const actorSide = sideOfActor(g, entry.actor);
    const base = {
      t: sideIndex(actorSide),
      actorTeam: sideIndex(actorSide),
      possessionTeam: sideIndex(entry.side),
      pid: pidFor(g, actorSide, entry.actor ? [null, entry.actor] : null),
      clock: remainingClock(g),
      period: periodNumber(g.period)
    };
    // 玩家选择会覆盖 turn.type；补篮/空接固定是篮下；快攻固定是篮下终结
    const entryText = String(entry.text || '');
    const isPutback = /补篮|补进/.test(entryText);
    const isAlleyOop = /空接/.test(entryText);
    const effectiveShotType = entry.stage === 'fast'
      ? 'lay'
      : ((isPutback || isAlleyOop) ? 'lay' : (shotType || (turn && turn.type) || 'lay'));
    let type = null;
    if (entry.stage === 'shot') {
      const zone = effectiveShotType;
      if (entry.phase === 'release') {
        type = { three: 'fgaTp', mid: 'fgaMidRange', lowpost: 'fgaLowPost', lay: 'fgaAtRim' }[zone];
      } else if (entry.made) {
        type = { three: 'tp', mid: 'fgMidRange', lowpost: 'fgLowPost', lay: 'fgAtRim' }[zone];
      } else {
        type = { three: 'missTp', mid: 'missMidRange', lowpost: 'missLowPost', lay: 'missAtRim' }[zone];
      }
    } else if (entry.stage === 'pass') {
      type = 'pass';
    } else if (entry.stage === 'rebound') {
      type = entry.offensive ? 'orb' : 'drb';
    } else if (entry.stage === 'turnover') {
      // “球权转换，我们进攻”只是转场文案，不重复播放失误动画
      if (entry.steal) type = 'stl';
      else if (entry.turnover) type = 'tov';
    } else if (entry.stage === 'foul') {
      // 真正的罚球事件带 freeThrow/andOne；故意犯规的“上罚球线”提示仍按犯规处理
      type = (entry.freeThrow || entry.andOne) ? 'ft' : 'pf';
    } else if (entry.stage === 'defense') {
      if (/抢断|切下|断球|掏球/.test(entry.text || '')) type = 'stl';
      else if (/盖帽|大帽|封盖|火锅|帽掉|拒绝/.test(entry.text || '')) type = effectiveShotType === 'three' ? 'blkTp' : 'blkAtRim';
      else if (/不中|没进|偏出|打铁/.test(entry.text || '')) {
        type = { three: 'missTp', mid: 'missMidRange', lowpost: 'missLowPost', lay: 'missAtRim' }[effectiveShotType];
      }
    } else if (entry.stage === 'fast') {
      if (entry.turnover) type = 'tov';
      else if (entry.points) type = 'fgAtRim';
      else if (/不中|没进|偏出|失误|中断/.test(entry.text || '')) type = 'missAtRim';
    }
    if (!type) return null;
    return Object.assign(base, {
      type,
      shotType: effectiveShotType,
      made: !!entry.made,
      points: entry.points || 0,
      freeThrow: entry.freeThrow || 0,
      andOne: !!entry.andOne,
      offensive: !!entry.offensive,
      targetPid: entry.targetPid || null,
      putback: isPutback,
      alleyoop: isAlleyOop,
      perfect: !!entry.perfect,
      forcedMiss: !!entry.forcedMiss,
      timedOut: !!entry.timedOut
    });
  }
  function initialize(g, picked, locked) {
    const cloneRow = row => [row[0], row[1], row[2], row[3] ? { ...row[3] } : null];
    g.lineups = { loser: g.series.loserPlayers.map(cloneRow), winner: g.series.winnerPlayers.map(cloneRow) };
    const slot = picked?.[0] || '小前锋';
    const values = Object.entries(locked).filter(([key]) => key !== 'frame').map(([, value]) => value.score);
    const rating = values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 75;
    g.userPlayer = g.lineups.loser.find(row => row[0] === slot);
    g.userPlayer.splice(1, 2, g.player, rating);
    g.userPlayer[3] = null;
    g.ballSide = 'loser';
    g.ballHolder = at(g.lineups.loser, '控球后卫');
    registerAnimPlayers(g);
  }
  function context(g, side, actor, extra = {}) {
    const rows = g.lineups[side], enemy = g.lineups.winner;
    return Object.assign(Object.fromEntries(rows.map(row => [row[0], row[1]])), {
      核心球员: core(rows)[1], 对方核心: core(enemy)[1],
      对方角色球员: enemy.find(row => row !== core(enemy))[1],
      对方中锋: at(enemy, '中锋')[1], 我方中锋: at(g.lineups.loser, '中锋')[1],
      助攻球员: extra.assistName || at(rows, '控球后卫')[1],
      对方球员: side === 'winner' ? actor[1] : core(enemy)[1], 球员名: actor[1]
    }, extra);
  }
  function fill(text, names) {
    return text.replace(/\[([^\]]+)\]/g, (_, role) => {
      if (!names[role]) throw new Error(`未填充的球员位置：${role}`);
      return names[role];
    });
  }
  function begin(g, playerDecision = false, random = Math.random) {
    const side = g.ballSide, rows = g.lineups[side], pg = at(rows, '控球后卫');
    // 谁抢到篮板/完成抢断，下一回合就由谁先持球推进，不要强行换回控卫再传回来
    const initiator = g.ballHolder && rows.indexOf(g.ballHolder) !== -1 ? g.ballHolder : pg;
    const turn = { side, actor: initiator, assister: null, type: 'lay', entries: [] };
    let playIndex = -1;
    const emit = (text, actor = initiator, extra = {}) => turn.entries.push({ type: side === 'loser' ? '进攻推进' : '防守回合', text: fill(text, context(g, side, actor)), stage: 'advance', actor: actor[1], ...extra });
    // 目前只有五名首发数据，没有替补席可换；不要只发“阵容轮换”文字却没有换人动画。
    if (side === 'winner') {
      turn.actor = core(rows);
      // 对手也由实际持球人发起；如果持球人不是核心，先明确传给核心
      emit(choose(templates.opponentAdvance, random), initiator);
      if (initiator !== turn.actor) {
        emit(initiator[1] + '把球交给[对方核心]！', turn.actor);
        turn.assister = initiator;
      }
      if (g.identity === 'coach' && g.coachPlan.defense === 'man') emit('全队坚持人盯人，不轻易换防！', initiator, { noAnim: true });
      if (g.identity === 'coach' && g.coachPlan.defense === 'zone') emit('教练布置收缩联防，篮下两人协防，外线留出投篮空间！', initiator, { noAnim: true });
      const doubling = g.identity === 'coach' && g.coachPlan.defense === 'double';
      if (doubling) emit('两名防守球员包夹[对方核心]！', initiator, { noAnim: true });
      if (!playerDecision && (doubling || random() < .45)) {
        const role = choose(rows.filter(row => row !== core(rows)), random);
        emit(doubling ? '[对方核心]被逼得仓促传球给[球员名]！' : '[对方核心]分出来给[球员名]！', role);
        turn.assister = turn.actor; turn.actor = role;
        turn.hurriedPass = doubling;
      }
    } else {
      const coach = g.identity === 'coach', plan = g.coachPlan;
      emit(coach && plan.pace === 'slow' ? initiator[1] + '耐心组织，尽量耗完24秒才出手！' : coach && plan.pace === 'fast' ? initiator[1] + '发动转换进攻，快速反击！' : choose(templates.advance, random), initiator);
      if (coach && plan.timeoutFeedback > 0) emit(plan.timeoutBoost ? '暂停效果明显！球队按新布置组织，战术执行成功！' : '暂停后的调整继续生效，球队重新站稳阵脚！', initiator, { noAnim: true });
      if (coach && plan.foulFeedback > 0) emit('犯规战术过后，本方抓紧组织进攻！', initiator, { noAnim: true });
      if (playerDecision) {
        turn.actor = g.userPlayer;
        if (turn.actor !== initiator) { emit(initiator[1] + '把球传给[球员名]！', turn.actor); turn.assister = initiator; }
      } else if (coach && plan.offense === 'pickroll') {
        turn.actor = at(rows, '小前锋');
        if (turn.actor === initiator) {
          emit('[球员名]持球，借挡拆进攻！', initiator);
        } else {
          emit(initiator[1] + '和[中锋]挡拆！', initiator);
          emit(initiator[1] + '分出来给空位的[小前锋]！', turn.actor);
          turn.assister = initiator;
        }
      } else if (coach && plan.offense === 'cut') {
        turn.actor = at(rows, '小前锋');
        if (turn.actor === initiator) {
          emit('[球员名]持球，从底线切入！', initiator);
        } else {
          emit('[小前锋]从底线空切！', turn.actor);
          emit(initiator[1] + '送出高空接力传球！', initiator);
          emit('[小前锋]在篮下接球！', turn.actor);
          turn.assister = initiator;
        }
      } else if (coach && plan.offense === 'isolation') {
        turn.actor = core(rows);
        if (turn.actor !== initiator) emit(initiator[1] + '把球交给[核心球员]！', turn.actor);
        emit('队友拉开，[核心球员]一对一单打！', turn.actor);
        if (turn.actor !== initiator) turn.assister = initiator;
      } else if (coach && plan.offense === 'postup') {
        turn.actor = random() < .5 ? at(rows, '中锋') : core(rows);
        if (turn.actor !== initiator) {
          emit(initiator[1] + '把球吊给低位的[球员名]！', turn.actor);
          turn.assister = initiator;
        }
        emit('[球员名]背身单打！', turn.actor);
      } else if (coach && plan.offense === 'passing') {
        let holder = initiator;
        for (const target of rows.filter(row => row !== initiator)) {
          emit(holder[1] + '把球传给[球员名]！', target);
          turn.assister = holder; holder = target;
        }
        turn.actor = holder;
        emit('球在全队传导了一圈，[球员名]获得空位出手机会！', holder);
      } else {
        let play = Math.floor(random() * 5);
        // 内线球员持球发起时，不要跑成“中锋给得分后卫做无球掩护、后卫再背身单打”的怪战术
        if ((initiator[0] === '中锋' || initiator[0] === '大前锋') && play === 2) play = 0;
        playIndex = play;
        turn.actor = [at(rows, '中锋'), at(rows, '小前锋'), at(rows, '得分后卫'), core(rows), core(rows)][play];
        if (turn.actor === initiator) {
          emit('[球员名]持球单打！', initiator);
        } else if (play === 0) {
          emit(initiator[1] + '和[中锋]挡拆！', initiator);
          emit(initiator[1] + '把球传给[球员名]！', turn.actor);
          emit('[球员名]顺下接球！', turn.actor);
        } else if (play === 1) {
          emit(initiator[1] + '分球到弱侧[小前锋]！', turn.actor);
        } else if (play === 2) {
          emit('[得分后卫]借掩护跑位！', turn.actor);
          emit(initiator[1] + '把球传给[球员名]！', turn.actor);
        } else if (play === 3) {
          emit(initiator[1] + '把球交给[核心球员]！', turn.actor);
        } else {
          emit(initiator[1] + '把球交给[核心球员]！', turn.actor);
          emit('拉开低位，[核心球员]单打！', turn.actor);
        }
        if (turn.actor !== initiator) turn.assister = initiator;
      }
    }
    const shot = random();
    const threeCut = side === 'loser' && g.identity === 'coach' && g.coachPlan.pace === 'fast' ? .50 : .30;
    turn.type = shot < threeCut ? 'three' : shot < threeCut + .22 ? 'mid' : shot < threeCut + .34 ? 'lowpost' : 'lay';
    if (side === 'loser' && g.identity === 'coach' && g.coachPlan.offense === 'cut') turn.type = 'lay';
    if (side === 'loser' && g.identity === 'coach' && g.coachPlan.offense === 'postup') turn.type = 'lowpost';
    if (playIndex === 0) turn.type = random() < .7 ? 'lay' : 'lowpost';
    if (side === 'winner' && g.identity === 'coach' && g.coachPlan.defense === 'zone') turn.type = shot < .55 ? 'three' : shot < .75 ? 'mid' : 'lay';
    if (turn.type === 'lay' && turn.assister && turn.assister !== turn.actor) {
      turn.alleyOop = random() < (g.coachPlan?.offense === 'cut' ? .55 : .12);
    }
    return turn;
  }
  function play(g, locked, turn, choice = null, random = Math.random, meter = null) {
    const events = [], side = turn.side, rows = g.lineups[side];
    let actor = turn.actor, assister = turn.assister, shotType = turn.type, opponentScored = false;
    const meterShot = meter && meter.shot && actor === g.userPlayer ? meter.shot : null;
    const stat = (who, key) => { if (who === g.userPlayer) g.playerStats[key] += 1; };
    const heightOf = who => {
      if (who === g.userPlayer) {
        const match = String(locked.frame?.display ?? '').match(/\d+/);
        if (match) return Number(match[0]);
      }
      const height = Number(who[3]?.frame);
      return Number.isFinite(height) && height > 0 ? height : 200;
    };
    const attr = (who, key, fallback = 70) => attributeFor(g, locked, who, key, fallback);
    const clampRate = (value, min, max) => Math.max(min, Math.min(max, value));
    const weightedPick = (items, weightFn, randomFn) => {
      const weights = items.map(item => Math.max(1, Number(weightFn(item)) || 1));
      const total = weights.reduce((sum, value) => sum + value, 0);
      let roll = randomFn() * total;
      for (let index = 0; index < items.length; index += 1) {
        roll -= weights[index];
        if (roll <= 0) return items[index];
      }
      return items[items.length - 1];
    };
    const reboundWeight = row => Math.pow(Math.max(15, attr(row, 'rebound', 70)), 2) * (1 + Math.max(0, heightOf(row) - 200) / 80);
    const defenseWeight = row => Math.max(10, attr(row, 'defense', 70)) + Math.max(0, heightOf(row) - 200) * .6;
    const emit = (stage, text, who = actor, effect, attackSide = side, extra = {}) => {
      const entry = { type: ({ shot: '投篮结果', rebound: '篮板转换', defense: '防守回合', foul: '罚球回合', turnover: '失误转换', fast: '快攻', pass: '传球', clock: '节奏' })[stage], stage,
        text: fill(text, context(g, attackSide, who, extra)), actor: who[1], side: attackSide,
        action: !!choice && g.identity === 'player', user: who === g.userPlayer, highlight: false, ...extra };
      if (attackSide === 'winner' && g.identity === 'coach') entry.text = entry.text.replace(/你/g, at(g.lineups.loser, '控球后卫')[1]);
      if (effect) entry.apply = effect;
      events.push(entry); return entry;
    };
    const finalize = list => {
      for (const entry of list) entry.anim = animForEntry(g, entry, turn, shotType);
      return list;
    };
    function score(attackSide, who, points, assist = null) {
      g[attackSide + 'Score'] += points;
      if (attackSide === 'loser' && who === g.userPlayer) g.playerStats.points += points;
      if (attackSide === 'loser' && assist && assist !== who) stat(assist, 'assists');
      if (attackSide === 'loser') g.opponentStreak = 0;
      else if (!opponentScored) { g.opponentStreak += 1; opponentScored = true; }
    }
    function chance(who, type, attackSide) {
      return shotChanceFor(g, locked, who, type, attackSide);
    }
    const releaseFor = type => type === 'three' ? templates.threeRelease : type === 'mid' ? templates.midRelease : type === 'lowpost' ? templates.lowPostRelease : templates.layRelease;
    const madeFor = type => type === 'three' ? templates.threeMade : type === 'mid' ? templates.midMade : type === 'lowpost' ? templates.lowPostMade : templates.layMade;
    const missFor = type => type === 'three' ? templates.threeMiss : type === 'mid' ? templates.midMiss : type === 'lowpost' ? templates.lowPostMiss : templates.layMiss;
    const blockFor = type => type === 'three' ? templates.blockThree : type === 'mid' ? templates.blockMid : type === 'lowpost' ? templates.blockLowPost : templates.blockRim;
    const isOop = () => !!turn.alleyOop && shotType === 'lay' && !!assister && assister !== actor;
    const oopExtra = () => ({ assistName: assister?.[1] || at(rows, '控球后卫')[1] });
    function rebound(attackSide, allowPutback = true, afterPossession = null) {
      const front = random() < .27, boardSide = front ? attackSide : other(attackSide), boardRows = g.lineups[boardSide];
      const rebounder = weightedPick(boardRows, reboundWeight, random);
      emit('rebound', choose(front ? templates.attackBoard : templates.defenseBoard, random), rebounder, () => { if (boardSide === 'loser') stat(rebounder, 'rebounds'); g.ballSide = boardSide; g.ballHolder = rebounder; if (afterPossession) { g.elapsedSeconds = Math.min(g.gameSeconds, g.elapsedSeconds + 1); afterPossession(boardSide); } }, boardSide, { offensive: front });
      const beforeBuzzer = g.elapsedSeconds < (g.period === '第3节' ? 720 : g.gameSeconds);
      if (front && allowPutback && beforeBuzzer) {
        emit('shot', choose(templates.putBackRelease, random), rebounder, null, boardSide, { phase: 'release' });
        if (random() < chance(rebounder, 'lay', boardSide)) made(boardSide, rebounder, 2, null, 'shot', choose(templates.putBackMade, random));
        else {
          const defenseRows = g.lineups[other(boardSide)];
          const bestDefense = Math.max(...defenseRows.map(row => attr(row, 'defense', 70)));
          const blockChance = clampRate(.06 + (bestDefense - 50) * .002, .03, .30);
          if (random() < blockChance) {
            const blocker = weightedPick(defenseRows, defenseWeight, random);
            emit('defense', choose(templates.blockPutBack, random), blocker, null, boardSide);
          } else emit('shot', choose(templates.putBackMiss, random), rebounder, null, boardSide, { phase: 'result', made: false });
          defensiveBoard(boardSide);
        }
      }
    }
    function defensiveBoard(attackSide) {
      const boardSide = other(attackSide), boardRows = g.lineups[boardSide];
      const rebounder = weightedPick(boardRows, reboundWeight, random);
      emit('rebound', choose(templates.defenseBoard, random), rebounder, () => { if (boardSide === 'loser') stat(rebounder, 'rebounds'); g.ballSide = boardSide; g.ballHolder = rebounder; }, boardSide, { offensive: false });
    }
    function made(attackSide, who, points, assist = null, stage = 'shot', text = null, andOne = false, extra = {}) {
      const buzzerThree = points === 3 && who === core(g.lineups[attackSide]) && g.elapsedSeconds === (g.period === '第3节' ? 720 : g.gameSeconds);
      emit(stage, text || (buzzerThree ? '[球员名]三分压哨命中！' : choose(madeFor(shotType), random)), who,
        () => { score(attackSide, who, points, assist); if (!andOne) { g.ballSide = other(attackSide); g.ballHolder = at(g.lineups[g.ballSide], '控球后卫'); } }, attackSide,
        Object.assign({ points, highlight: g.gameSeconds - g.elapsedSeconds <= 60, phase: 'result', made: true }, extra));
      if (andOne) freeThrowSingle(attackSide, who);
    }
    function freeThrowSingle(attackSide, who) {
      const hit = random() < freeThrowChanceFor(g, locked, who);
      emit('foul', choose(hit ? templates.freeThrowMade : templates.freeThrowMiss, random), who,
        hit ? () => { score(attackSide, who, 1); g.ballSide = other(attackSide); g.ballHolder = at(g.lineups[g.ballSide], '控球后卫'); } : null,
        attackSide, { points: hit ? 1 : 0, freeThrow: 1, andOne: true });
      if (!hit) rebound(attackSide, false);
    }
    function freeThrows(attackSide, who, intentional = false, afterPossession = null, meterResults = null) {
      if (intentional) emit('foul', '[球员名]上罚球线，获得两次罚球！', who, () => { g.ballHolder = who; }, attackSide);
      else {
        const fouler = choose(g.lineups[other(attackSide)], random);
        emit('foul', choose(templates.foul, random), fouler, () => { g.ballHolder = who; }, attackSide);
      }
      const zones = who === g.userPlayer ? meterResults : null;
      const ftChance = freeThrowChanceFor(g, locked, who);
      const rollFreeThrow = index => {
        const attempt = zones && zones[index] ? zones[index] : null;
        const zone = attempt ? attempt.zone : null;
        if (zone === 'gold') return { hit: true, perfect: true, forcedMiss: false, timedOut: false };
        if (zone === 'red') return { hit: false, perfect: false, forcedMiss: true, timedOut: !!attempt.timedOut };
        return { hit: random() < ftChance, perfect: false, forcedMiss: false, timedOut: false };
      };
      const firstRoll = rollFreeThrow(0);
      const secondRoll = rollFreeThrow(1);
      const first = firstRoll.hit, second = secondRoll.hit;
      emit('foul', choose(first ? templates.freeThrowMade : templates.freeThrowMiss, random), who, first ? () => score(attackSide, who, 1) : null, attackSide, { points: first ? 1 : 0, freeThrow: 1, perfect: firstRoll.perfect, forcedMiss: firstRoll.forcedMiss, timedOut: firstRoll.timedOut });
      emit('foul', choose(second ? templates.freeThrowMade : templates.freeThrowMiss, random), who,
        () => { if (second) { score(attackSide, who, 1); g.ballSide = other(attackSide); g.ballHolder = at(g.lineups[g.ballSide], '控球后卫'); if (afterPossession) afterPossession(other(attackSide)); } }, attackSide, { points: second ? 1 : 0, freeThrow: 2, perfect: secondRoll.perfect, forcedMiss: secondRoll.forcedMiss, timedOut: secondRoll.timedOut });
      if (!second) rebound(attackSide, !intentional, afterPossession);
    }
    function fastBreak(attackSide) {
      const runner = attackSide === 'loser' && g.identity === 'player' ? g.userPlayer : at(g.lineups[attackSide], '控球后卫');
      const speed = attr(runner, 'speed', 70);
      const finish = attr(runner, 'finish', 70);
      const failChance = clampRate(.24 - (attr(runner, 'play', 70) - 70) * .003 - (speed - 70) * .002, .08, .35);
      const makeChance = clampRate(.62 + (speed - 70) * .006 + (finish - 70) * .004, .35, .92);
      emit('fast', attackSide === 'winner' ? '对方直接打快攻！' : '球权转换，我们发动快攻！', runner, null, attackSide);
      if (random() < failChance) emit('fast', choose(templates.fastFail, random), runner, () => { g.ballSide = other(attackSide); g.ballHolder = at(g.lineups[g.ballSide], '控球后卫'); }, attackSide, { turnover: true });
      else {
        emit('fast', '[球员名]冲向篮筐！', runner, null, attackSide);
        if (random() < makeChance) made(attackSide, runner, 2, null, 'fast', attackSide === 'winner' ? '[球员名]快攻扣篮得分！' : '[球员名]上空篮命中！');
        else { emit('fast', '[球员名]快攻上篮不中！', runner, null, attackSide, { phase: 'result', made: false }); rebound(attackSide); }
      }
    }
    if (choice === 'holdClock' && side === 'loser') {
      const holder = actor, defender = at(g.lineups.winner, '控球后卫');
      const afterPossession = ballSide => {
        g.holdClock = ballSide === 'loser';
        g.opponentTimeout = ballSide === 'winner' && g.elapsedSeconds < g.gameSeconds;
      };
      let remaining = Math.max(0, g.gameSeconds - g.elapsedSeconds);
      const timed = (stage, text, seconds, who = holder, effect = null, attackSide = 'loser', extra = {}) => {
        const spent = Math.min(remaining, seconds); remaining -= spent;
        emit(stage, text, who, () => { g.elapsedSeconds = Math.min(g.gameSeconds, g.elapsedSeconds + spent); if (effect) effect(); }, attackSide, extra);
      };
      emit('clock', '[球员名]护住球，开始消耗剩余比赛时间！', holder);
      if (remaining <= 1) {
        timed('clock', '对方来不及完成抢断或犯规，[球员名]护住球耗尽比赛时间！', remaining, holder, () => { g.holdClock = false; });
        return finalize(events);
      }
      timed('defense', defender[1] + '上前尝试抢断' + holder[1] + '！', Math.min(2, remaining - 1), defender, null, 'winner');
      const stealChance = clampRate(.10 + (attr(defender, 'defense', 70) - 70) * .004 - (attr(holder, 'play', 70) - 70) * .003, .04, .32);
      if (random() < stealChance) {
        emit('turnover', defender[1] + '抢断成功！对方拿到球权！', defender, () => { g.ballSide = 'winner'; g.ballHolder = defender; afterPossession('winner'); }, 'loser', { turnover: true, steal: true });
        return finalize(events);
      }
      emit('defense', '[球员名]护球成功，对方抢断无果！', holder);
      timed('foul', defender[1] + '对' + holder[1] + '故意犯规，停止计时！', Math.min(1, remaining - 1), holder);
      freeThrows('loser', holder, true, afterPossession);
      return finalize(events);
    }
    if (choice === 'intentionalFoul' && side === 'winner') {
      const shooter = actor;
      emit('defense', '故意犯规！送对方上罚球线！', shooter, () => { g.elapsedSeconds = Math.min(g.gameSeconds, g.elapsedSeconds + Math.min(2, Math.max(0, g.gameSeconds - g.elapsedSeconds - 1))); }, 'winner');
      freeThrows('winner', shooter, true, () => {}); return finalize(events);
    }
    if (choice === 'intentionalFoul' || choice === 'holdClock') choice = null;
    if (side === 'loser' && choice === 'pass') {
      const target = choose(rows.filter(row => row !== actor), random);
      emit('pass', '[球员名]把球传给' + target[1] + '！', actor, null, side, { targetPid: pidFor(g, side, target) });
      if (random() < clampRate(.14 - (attr(actor, 'play', 70) - 70) * .003, .03, .25)) {
        emit('turnover', choose(templates.turnover, random), actor, () => { g.ballSide = 'winner'; g.ballHolder = at(g.lineups.winner, '控球后卫'); }, side, { turnover: true });
        fastBreak('winner'); return finalize(events);
      }
      assister = actor; actor = target;
    }
    if (side === 'loser' && ['three', 'mid', 'lay', 'lowpost'].includes(choice)) shotType = choice;
    if (side === 'loser' && choice === 'alleyoop') {
      shotType = 'lay';
      turn.alleyOop = true;
      if (!assister || assister === actor) assister = at(rows, '控球后卫') === actor ? at(rows, '中锋') : at(rows, '控球后卫');
    }
    if (side === 'loser' && choice === 'drawFoul') {
      const fouled = meter && typeof meter.foulForced === 'boolean'
        ? meter.foulForced
        : drawFoulOutcome(g, locked, actor, random);
      if (fouled) {
        freeThrows(side, actor, false, null, meter && meter.freeThrows);
        return finalize(events);
      }
      emit('defense', '[球员名]突破没有造成犯规！');
      shotType = 'lay';
    }
    if (side === 'winner' && choice === 'steal') {
      const successful = random() < clampRate(.18 + attr(g.userPlayer, 'defense', 70) / 350 + attr(g.userPlayer, 'speed', 70) / 1200, .10, .55);
      if (successful) { emit('defense', choose(templates.steal, random), g.userPlayer, () => { g.ballSide = 'loser'; g.ballHolder = g.userPlayer; }); fastBreak('loser'); return finalize(events); }
      emit('defense', choose(templates.stealMiss, random));
      emit('defense', choose(templates.beaten, random), core(g.lineups.winner)); actor = core(g.lineups.winner); shotType = 'lay';
    } else if (side === 'winner' && choice) {
      const stopped = random() < clampRate(.25 + attr(g.userPlayer, 'defense', 70) / 300, .20, .80);
      if (stopped) {
        emit('defense', choose(templates.contest, random));
        const oop = isOop();
        emit('shot', choose(oop ? templates.tipInRelease : releaseFor(shotType), random), actor, null, side, Object.assign({ phase: 'release' }, oop ? oopExtra() : {}));
        const defenseRows = g.lineups[other(side)];
        const bestDefense = Math.max(...defenseRows.map(row => attr(row, 'defense', 70)));
        const blockBase = oop ? .30 : shotType === 'lay' ? .35 : .12;
        const blockChance = clampRate(blockBase * (0.6 + bestDefense / 160), .05, .55);
        if (random() < blockChance) {
          const blocker = weightedPick(defenseRows, defenseWeight, random);
          emit('defense', choose(oop ? templates.blockTipIn : blockFor(shotType), random), blocker);
        } else {
          emit('defense', choose(oop ? templates.tipInMiss : missFor(shotType), random));
        }
        rebound(side); return finalize(events);
      }
      emit('defense', choose(templates.beaten, random), core(g.lineups.winner)); actor = core(g.lineups.winner); shotType = 'lay';
    }
    const turnoverChance = clampRate(.08 + (70 - attr(actor, 'play', 70)) * .003 + (70 - attr(actor, 'dribble', 70)) * .002 + (side === 'loser' && g.identity === 'coach' && g.coachPlan.pace === 'fast' ? .10 : 0) + (turn.hurriedPass ? .10 : 0), .03, .32);
    if (!choice && random() < turnoverChance) {
      const text = choose(templates.turnover, random);
      emit('turnover', text, actor, () => { g.ballSide = other(side); g.ballHolder = at(g.lineups[g.ballSide], '控球后卫'); }, side, { turnover: true });
      if (side === 'loser' && text.includes('传球被破坏')) fastBreak('winner');
      else emit('turnover', side === 'winner' ? '球权转换，我们进攻！' : '球权转换，对方进攻！', actor, null, side);
      return finalize(events);
    }
    if (!choice && random() < .07) { freeThrows(side, actor); return finalize(events); }
    const oop = isOop();
    if (side === 'winner' && g.identity === 'coach' && g.coachPlan.defense === 'man' && actor === core(rows)) emit('defense', '人盯人防守紧贴[对方核心]，干扰他的出手！');
    if (side === 'winner' && g.identity === 'coach' && g.coachPlan.defense === 'zone' && shotType === 'lay') emit('defense', '[对方球员]突破到篮下，遇到两人包夹！');
    emit('shot', choose(oop ? templates.tipInRelease : releaseFor(shotType), random), actor, null, side, Object.assign({ phase: 'release' }, oop ? oopExtra() : {}));
    const meterZone = meterShot ? meterShot.zone : null;
    const meterTimedOut = !!(meterShot && meterShot.timedOut);
    const perfectShot = meterZone === 'gold';
    const forcedMiss = meterZone === 'red';
    const shotMade = perfectShot ? true : forcedMiss ? false : random() < chance(actor, shotType, side);
    if (shotMade) {
      const points = shotType === 'three' ? 3 : 2;
      const andOneChance = shotType === 'three' ? .04 : shotType === 'mid' ? .06 : .10;
      const perfectExtra = perfectShot ? { perfect: true } : {};
      if (random() < andOneChance) {
        const andOneText = choose(shotType === 'three' ? templates.andOneThree : shotType === 'mid' ? templates.andOneMid : shotType === 'lowpost' ? templates.andOneLowPost : templates.andOneRim, random);
        made(side, actor, points, assister, 'shot', andOneText, true, perfectExtra);
      } else {
        const resultText = perfectShot ? perfectMakeText(shotType) : (oop ? choose(templates.tipInMade, random) : null);
        made(side, actor, points, assister, 'shot', resultText, false, perfectExtra);
      }
    } else if (forcedMiss) {
      // 投篮条点在区外/超时：普通不中，不套用盖帽动画，避免文字和画面矛盾
      emit('shot', meterTimedOut ? '[球员名]出手超时，仓促出手偏出！' : meterMissText(shotType), actor, null, side, { phase: 'result', made: false, forcedMiss: true, timedOut: meterTimedOut });
      rebound(side);
    } else {
      const defenseRows = g.lineups[other(side)];
      const bestDefense = Math.max(...defenseRows.map(row => attr(row, 'defense', 70)));
      const blockBase = shotType === 'lay' ? .18 : .10;
      const blockChance = clampRate(blockBase * (0.6 + bestDefense / 160), .03, .40);
      if (oop) {
        const oopBlock = clampRate(.06 + (bestDefense - 50) * .002, .03, .28);
        if (random() < oopBlock) {
          const blocker = weightedPick(defenseRows, defenseWeight, random);
          emit('defense', choose(templates.blockTipIn, random), blocker);
        } else emit('shot', choose(templates.tipInMiss, random), actor, null, side, { phase: 'result', made: false });
      } else if (random() < blockChance) {
        const blocker = weightedPick(defenseRows, defenseWeight, random);
        emit('defense', choose(blockFor(shotType), random), blocker);
      } else emit('shot', choose(missFor(shotType), random), actor, null, side, { phase: 'result', made: false });
      rebound(side);
    }
    return finalize(events);
  }
  function periodStart(period) {
    const match = String(period ?? '').match(/\d+/);
    return match ? `第${match[0]}节开始` : '本节开始';
  }
  function jumpBall(g) {
    return fill('跳球：[我方中锋] vs [对方中锋]', context(g, 'loser', at(g.lineups.loser, '中锋')));
  }
  const overtimeStart = () => choose(templates.overtimeStart, Math.random);
  const gameOver = () => choose(templates.gameOver, Math.random);
  const endOfPeriod = () => choose(templates.endOfPeriod, Math.random);
  const timeoutText = () => choose(templates.timeout, Math.random);
  root.HistoryLive = {
    initialize, begin, play, fill, templates, periodStart, jumpBall, overtimeStart, gameOver, endOfPeriod, timeoutText,
    attributeFor, shotChanceFor, freeThrowChanceFor, drawFoulChanceFor, drawFoulOutcome, meterInfoFor
  };
  if (typeof module !== 'undefined') module.exports = root.HistoryLive;
})(globalThis);
