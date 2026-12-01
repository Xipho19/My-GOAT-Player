(function () {
  'use strict';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const button = (action, text, style = 'primary-button', extra = '') => `<button type="button" class="${style}" data-tutorial-action="${action}" ${extra}>${text}</button>`;
  const header = title => `<header class="tutorial-heading"><div><p class="eyebrow">新手教程 · 练习</p><h1>${title}</h1></div><span class="tutorial-badge">演示数据</span></header>`;
  const samples = [
    { name: '斯蒂芬·库里', team: '勇士', values: [97, 88, 75, 94, 91, 68, 49, 85, 98, 191] },
    { name: '凯文·杜兰特', team: '太阳', values: [88, 96, 90, 85, 81, 78, 74, 79, 94, 211] },
    { name: '勒布朗·詹姆斯', team: '湖人', values: [81, 85, 96, 88, 94, 83, 82, 84, 95, 206] },
    { name: '谢伊·吉尔杰斯·亚历山大', team: '雷霆', values: [85, 93, 94, 92, 86, 85, 67, 88, 96, 198] }
  ];
  function sample(index, definitions) {
    const p = samples[index % samples.length];
    return { name: p.name, team: p.team, attrs: Object.fromEntries(definitions.map((d, i) => [d.key, p.values[i]])) };
  }
  const value = (key, n) => n == null || n === '' ? '—' : key === 'frame' ? `${n} cm` : String(n);
  const teamLogo = name => window.PlayerForge?.teamLogo?.(name) || '';
  const logoImg = (name, className = 'season-logo') => {
    const src = teamLogo(name);
    return src ? `<img class="${className}" src="${src}" alt="${escape(name)}">` : '';
  };
  function builder(s, defs) {
    const keys = ['rebound', 'clutch', 'mid', 'defense', 'dribble', 'frame', 'three', 'play', 'finish', 'speed'];
    return `${header(s.mode === 'history' ? '构造替补球员' : '模拟生涯')}
      <section class="panel tutorial-wheel"><p class="eyebrow">01 · 球员轮盘</p><h2>抽取一名球员</h2>
        <div class="tutorial-wheel-preview"><strong>${escape(s.current?.name || '准备抽取你的球员')}</strong><span>${escape(s.current?.team || '练习使用指定球员')}</span></div>
        <p class="tutorial-budget" data-tutorial-target="budget">已抽取 <b>${s.draws}</b> / 13 次 · 剩余 <b>${13 - s.draws}</b> 次</p>
        ${button('draw', s.draws ? '继续抽取球员' : '开始抽取球员')}
      </section><section class="panel tutorial-build-panel">
        <div class="tutorial-summary">已锁定 <b>${Object.keys(s.locked).length}</b> / 10 项<span>球员：重构球员</span></div>
        <div class="tutorial-body"><img src="assets/player-dummy.png" alt="构造球员立绘"><div class="tutorial-attributes">${keys.map(key => {
          const d = defs.find(item => item.key === key), item = s.locked[key];
          return `<div class="tutorial-body-attr ${item ? 'is-locked' : ''}"><strong>${d.label}</strong><b>${value(key, item?.value)}</b><small>${escape(item?.name || d.body)}</small></div>`;
        }).join('')}</div></div>
        <p class="dummy-hint">每次抽取只锁定一项属性。</p>
        ${button('finish', '完成构建', 'primary-button', Object.keys(s.locked).length < 10 ? 'disabled' : '')}
        ${s.mode === 'history' ? button('import', '看广告导入我的球员', 'tutorial-blue') : ''}
      </section>`;
  }
  function modal(s, defs) {
    return `<div class="tutorial-modal-wrap"><section class="attribute-modal tutorial-attribute-modal" role="dialog" aria-modal="true" aria-label="抽取球员属性">
      ${button('close', '×', 'modal-cancel', 'aria-label="关闭属性卡"')}
      <div class="tutorial-modal-heading"><p class="eyebrow">球员数据 · 锁定一项</p><h2>${escape(s.current.name)}</h2><p class="modal-meta">${escape(s.current.team)} · 教程示例</p>
        ${button('replace-ad', '看广告可替换<br>原来锁定的属性', 'tutorial-blue tutorial-replace', Object.keys(s.locked).length ? '' : 'disabled')}
      </div><p class="tutorial-modal-hint">${s.replacing ? '点击一项已锁定属性，替换为当前球员的数据' : '点击一项数据锁定到你的球员身上'}</p>
      <div class="modal-attributes">${defs.map(d => {
        const locked = Boolean(s.locked[d.key]);
        return button('lock', `<span>${d.label}</span><strong>${value(d.key, s.current.attrs[d.key])}</strong><small>${locked ? (s.replacing ? '可替换' : '已锁定') : d.fields[0]}</small>`, `modal-attribute ${locked ? 'is-locked' : ''}`, `data-tutorial-key="${d.key}" ${s.replacing ? (locked ? '' : 'disabled') : (locked ? 'disabled' : '')}`);
      }).join('')}</div><p class="tutorial-modal-budget">已抽取 ${s.draws} / 13 次 · 还需锁定 ${10 - Object.keys(s.locked).length} 项</p>
      ${button('reroll', '▶ 看广告重新抽取', 'tutorial-blue')}
    </section></div>`;
  }
  function seasons(series, moments) {
    return `${header('改写历史')}<p class="intro">选择一场经典战役，再从败方球队中挑选一名球员进行重构。</p><div class="season-list">${series.map((s, i) => {
      const moment = s.moment || (moments && moments[s.year]) || {};
      const tagClass = i % 3 === 0 ? 'red' : i % 3 === 1 ? 'blue' : '';
      const start = moment.loserScore != null ? `${s.loser} ${moment.loserScore} — ${moment.winnerScore} ${s.winner}` : '选择后查看双方名单';
      const clock = moment.time ? `${moment.period || ''} ${moment.time} 开始` : '';
      return `<button class="season-card season-button" type="button" data-tutorial-action="season" data-tutorial-index="${i}"><span class="season-color"></span><span class="season-body"><span class="season-meta"><span class="tag ${tagClass}">${escape(s.label || `${s.year} 赛季`)}</span><span class="logos">${logoImg(s.loser)}${logoImg(s.winner)}</span></span><strong>${escape(s.loser)} <i>VS</i> ${escape(s.winner)}</strong><small>${escape(start)}${clock ? ` · ${escape(clock)}` : ''}</small></span><span class="season-arrow">›</span></button>`;
    }).join('')}</div>`;
  }
  function matchup(s, moments) {
    const series = s.series;
    const moment = series.moment || (moments && moments[series.year]) || {};
    const shortPos = { '控球后卫': 'PG', '得分后卫': 'SG', '小前锋': 'SF', '大前锋': 'PF', '中锋': 'C' };
    const start = moment.loserScore != null ? `${moment.loserScore} — ${moment.winnerScore}` : '—';
    return `${header(`${series.loser} 对阵 ${series.winner}`)}<p class="intro">选择一名败方球员，用你的 GOAT 球员替换他。</p>
      <div class="match-hero"><div class="match-team lose">${logoImg(series.loser, 'match-team-logo')}<strong>${escape(series.loser)}</strong><span>败方 · 5 名首发</span></div><div class="match-versus"><span>VS</span><b>${start}</b><small>起始比分</small></div><div class="match-team win">${logoImg(series.winner, 'match-team-logo')}<strong>${escape(series.winner)}</strong><span>胜方 · 5 名首发</span></div></div>
      <div class="pick-head"><span>选择重构对象</span><em>PICK A PLAYER</em></div><div class="pick-list">${series.loserPlayers.map((p, i) => {
        const opponent = series.winnerPlayers[i] || [];
        return `<button class="pick-row ${s.picked === i ? 'selected' : ''}" type="button" data-tutorial-action="roster" data-tutorial-index="${i}"><span class="pick-pos">${shortPos[p[0]] || '—'}</span><span class="pick-main"><strong>${escape(p[1])} <b class="pick-ovr">${p[2]}</b></strong><small>${escape(p[0])} · ${escape(series.loser)}</small></span><span class="pick-opp"><small>对位</small><b>${escape(opponent[1] || '—')}</b><em>${opponent[2] ?? '--'}</em></span><span class="pick-check ${s.picked === i ? '' : 'empty'}">${s.picked === i ? '✓' : '›'}</span></button>`;
      }).join('')}</div>
      ${button('rebuild', s.picked == null ? '选择败方球员后开始重构' : '开始重构球员', 'cta', s.picked == null ? 'disabled' : '')}`;
  }
  function importList() {
    return `${header('我的球员')}<p class="intro">教程提供一名临时示例球员，正式游戏使用你保存的球员。</p>${button('sample', '<img src="assets/player-dummy.png" alt="示例球员"><span><strong>教程示例球员</strong><small>雷霆 · 小前锋</small><b>90 总评</b></span>', 'tutorial-saved-card')}<p class="note">此示例不会加入你的正式存档。</p>`;
  }
  function identity() {
    return `${header('重构球员')}<p class="intro">同一名重构球员，可以选择不同的控制身份。</p><div class="identity-list">${button('identity', '<strong>球员模式</strong><span>选择具体进攻、防守和篮板动作</span><small>不能叫暂停或调整全队战术</small>', 'identity-card', 'data-tutorial-role="player"')}${button('identity', '<strong>教练模式</strong><span>控制节奏、进攻战术与防守对位</span><small>不能操作具体进攻动作</small>', 'identity-card', 'data-tutorial-role="coach"')}</div>`;
  }
  function live(s) {
    return `<section class="tutorial-live"><p class="eyebrow">新手教程 · 比赛演示</p><div class="live-top"><span>第4节</span><strong>0:30</strong><small>${s.role === 'coach' ? '教练模式' : '球员模式'}</small></div><div class="live-score" data-tutorial-target="score"><div><span>${escape(s.series?.loser || '雷霆')}</span><strong>88</strong></div><b>:</b><div><span>${escape(s.series?.winner || '热火')}</span><strong>91</strong></div></div><div class="live-feed tutorial-feed" aria-label="比赛文字直播"><article class="live-event"><small>第4节 0:30 · 教程场景</small><p>比赛来到关键时刻。重构球员和队友准备发起进攻。</p></article></div></section>`;
  }
  function choice(title, options) {
    return `<article class="live-choice"><strong>${title}</strong><div class="choice-grid">${options.map(o => button('action', `${o.label}<small>${o.note || ''}</small>`, '', `data-tutorial-choice="${o.key}"`)).join('')}</div></article>`;
  }
  function result() {
    return `${header('比赛结果')}<section class="panel tutorial-result"><h2>教程演示结束</h2><div class="result-score"><strong>94</strong><span>—</span><strong>91</strong></div><p>这是一段固定的练习场景。正式比赛的结果会根据球员属性、战术和临场选择变化。</p></section>${button('retry', '重新挑战这一组')}${button('home', '返回开始界面', 'back-button tutorial-home')}`;
  }
  window.GoatTutorialViews = { escape, button, header, sample, builder, modal, seasons, matchup, importList, identity, live, choice, result };
})();
