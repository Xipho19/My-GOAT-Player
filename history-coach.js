(function (root) {
  'use strict';
  const option = (key, label, note) => ({ key, label, note });
  function situation(g) {
    if (g.gameSeconds - g.elapsedSeconds < 60) {
      if (g.ballSide === 'loser' && g.loserScore > g.winnerScore) return 'late-hold';
      if (g.ballSide === 'winner' && Math.abs(g.loserScore - g.winnerScore) <= 3 && g.loserScore <= g.winnerScore) return 'late-foul';
      if (g.ballSide === 'winner' && g.loserScore > g.winnerScore) return 'late-defense';
      if (g.ballSide === 'loser' && Math.abs(g.loserScore - g.winnerScore) <= 3) return 'late-attack';
    }
    return g.opponentStreak >= 2 ? 'run' : 'normal';
  }
  function shouldPrompt(g) {
    const since = g.possession - (g.lastCoachDecision ?? 0), kind = situation(g);
    if (kind.startsWith('late-')) return since >= 1;
    if (kind === 'run' && g.opponentStreak > (g.handledStreak || 0)) return true;
    return since >= 3;
  }
  function choices(g, menu = 'root') {
    if (menu === 'pace') return [option('slow', '压时间磨阵地', '每回合24秒，进攻成功率 +8%；持续3个进攻回合'), option('fast', '打快攻抢回合', '每回合8–10秒，三分增多，失误率 +10%；持续3个进攻回合')];
    if (menu === 'offense') return [option('pickroll', '挡拆战术', '后卫与中锋挡拆，分球空位队友'), option('cut', '空切战术', '前锋底线空切，接抛传空接攻筐'), option('menu:offense-more', '更多进攻战术', '核心单打 / 低位单打 / 多点传导')];
    if (menu === 'offense-more') return [option('isolation', '核心单打', '拉开空间，由核心一对一解决'), option('postup', '低位单打', '内线落低位背身单打，制造2+1机会'), option('passing', '多点传导', '连续传球，寻找空位出手'), option('menu:offense', '挡拆 / 空切', '查看另外两种进攻战术')];
    if (menu === 'defense') return [option('man', '人盯人', '坚持对位，干扰对方核心出手'), option('zone', '收缩联防', '保护篮下，给对方外线投篮空间'), option('double', '包夹核心', '两人夹击，逼核心仓促传球')];
    const kind = situation(g);
    if (kind === 'late-hold') return [option('holdClock', '耗尽比赛时间', '保护球权拖时间；对方抢断失败后会犯规'), option('resume', '继续执行战术', '保留本方球权，正常进攻')];
    if (kind === 'late-foul') return [option('foul', '故意犯规', '送持球对手罚球；末罚不中则拼抢篮板'), option('menu:defense', '布置防守', '争取防住对手，抢下篮板')];
    if (kind === 'late-defense') return choices(g, 'defense');
    if (kind === 'late-attack') return [option('fast', '打快攻抢回合', '抓紧进攻，8–10秒争取一次出手'), option('menu:offense', '进攻战术', '安排最后时刻的进攻配合')];
    if (situation(g) === 'run') return [option('timeout', '暂停调整', '打断连续得分，下一个本方进攻回合成功率 +10%'), option('menu:defense', '防守对位调整', '人盯人 / 收缩联防 / 包夹核心')];
    return [option('menu:pace', '节奏选择', '压时间磨阵地 / 打快攻抢回合'), option('menu:offense', '进攻战术', '根据阵容选择进攻配合'), option('menu:defense', '防守战术', '根据对手选择防守方式')];
  }
  function select(g, key) {
    const p = g.coachPlan;
    if (key === 'slow' || key === 'fast') { p.pace = key; p.paceTurns = 3; }
    if (['pickroll', 'cut', 'isolation', 'postup', 'passing'].includes(key)) { p.offense = key; p.offenseTurns = 3; }
    if (['man', 'zone', 'double'].includes(key)) { p.defense = key; p.defenseTurns = 3; }
    if (key === 'timeout') { g.opponentStreak = 0; p.timeoutBoost = 1; p.timeoutFeedback = 3; }
    if (key === 'foul') p.foulFeedback = 3;
    if (key === 'holdClock') g.holdClock = true;
    g.lastCoachDecision = g.possession; g.handledStreak = g.opponentStreak;
  }
  function afterTurn(g, side, action) {
    const p = g.coachPlan;
    if (side === 'loser' && action !== 'intentionalFoul') {
      for (const key of ['pace', 'offense']) if (p[key + 'Turns'] > 0 && --p[key + 'Turns'] === 0) p[key] = 'normal';
      if (p.timeoutBoost > 0) p.timeoutBoost--;
      if (p.timeoutFeedback > 0) p.timeoutFeedback--;
      if (p.foulFeedback > 0) p.foulFeedback--;
    }
    if (side === 'winner' && p.defenseTurns > 0 && --p.defenseTurns === 0) p.defense = 'normal';
    if (g.opponentStreak === 0) g.handledStreak = 0;
  }
  root.HistoryCoach = { situation, shouldPrompt, choices, select, afterTurn };
  if (typeof module !== 'undefined') module.exports = root.HistoryCoach;
})(globalThis);
