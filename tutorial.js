(function () {
  'use strict';
  const STORAGE_KEY = 'goatlab.tutorial.v1';
  const api = window.PlayerForge;
  const views = window.GoatTutorialViews;
  if (!api || !views) return;
  const { attributes: defs, series, moments } = api.tutorialData();
  const shell = document.getElementById('game-shell');
  const main = document.getElementById('game-screen');
  const cancelled = Symbol('tutorial-cancelled');
  let flags;
  try { flags = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; } catch { flags = {}; }
  if (typeof flags !== 'object' || Array.isArray(flags)) flags = {};
  if (!flags.roles || typeof flags.roles !== 'object') flags.roles = {};
  let session = null;
  let stage = null;
  let overlay = null;
  let pending = null;
  let frame = 0;
  let stepNumber = 0;
  const timers = new Set();

  function saveFlags() {
    // Tutorial completion must never modify saved players or ad entitlements.
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(flags)); } catch { /* Still work when storage is unavailable. */ }
  }
  function render(html) {
    stage.innerHTML = html;
    stage.scrollTop = 0;
  }
  function renderBuilder() { render(views.builder(session, defs)); }
  function renderModal() { render(views.modal(session, defs)); }
  function targets() { return pending?.selector ? Array.from(stage.querySelectorAll(pending.selector)) : []; }
  function positionGuide(scroll = false) {
    if (!overlay || !pending) return;
    const guide = overlay.querySelector('.tutorial-guide');
    const spot = overlay.querySelector('.tutorial-spotlight');
    const elements = targets();
    overlay.classList.toggle('is-centered', !elements.length);
    const bounds = shell.getBoundingClientRect();
    let top = Math.round((bounds.height - guide.offsetHeight) / 2);
    if (elements.length) {
      if (scroll) elements[0].scrollIntoView({ block: 'nearest', behavior: 'instant' });
      const rects = elements.map(el => el.getBoundingClientRect());
      const r = {
        left: Math.min(...rects.map(r => r.left)) - bounds.left,
        right: Math.max(...rects.map(r => r.right)) - bounds.left,
        top: Math.min(...rects.map(r => r.top)) - bounds.top,
        bottom: Math.max(...rects.map(r => r.bottom)) - bounds.top
      };
      Object.assign(spot.style, { left: `${Math.max(2, r.left - 4)}px`, top: `${Math.max(2, r.top - 4)}px`, width: `${Math.min(bounds.width - 4, r.right - r.left + 8)}px`, height: `${Math.min(bounds.height - 4, r.bottom - r.top + 8)}px` });
      top = r.bottom + 13;
      if (top + guide.offsetHeight > bounds.height - 12) top = r.top - guide.offsetHeight - 13;
    }
    guide.style.left = `${Math.max(12, (bounds.width - guide.offsetWidth) / 2)}px`;
    guide.style.top = `${Math.max(44, Math.min(bounds.height - guide.offsetHeight - 12, top))}px`;
  }
  function schedulePosition() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => positionGuide());
  }
  function step(selector, title, copy, nextLabel = '知道了') {
    if (!session) return Promise.reject(cancelled);
    stepNumber += 1;
    overlay.innerHTML = `<div class="tutorial-spotlight"></div><section class="tutorial-guide" role="dialog" aria-label="${views.escape(title)}"><small>${session.brief ? '身份操作引导' : session.mode === 'history' ? '改写历史教程' : '模拟生涯教程'} · 第 ${stepNumber} 步</small><h2>${views.escape(title)}</h2><p>${views.escape(copy)}</p>${selector ? '<small class="tutorial-click-hint">点击高亮区域继续</small>' : views.button('next', nextLabel)}</section>${views.button('skip', '跳过教程', 'tutorial-skip')}`;
    return new Promise((resolve, reject) => {
      pending = { selector, resolve, reject };
      targets().forEach(target => { if (!target.matches('button')) target.tabIndex = 0; });
      positionGuide(true);
      (targets()[0] || overlay.querySelector('[data-tutorial-action="next"]'))?.focus({ preventScroll: true });
      schedulePosition();
    });
  }
  const action = name => `[data-tutorial-action="${name}"]`;
  const attr = key => `[data-tutorial-key="${key}"]`;
  function lock(key) {
    session.locked[key] = { value: session.current.attrs[key], name: session.current.name };
    if (session.replacing) session.draws = Math.max(0, session.draws - 1);
    session.replacing = false;
  }
  async function practiceDraws(count) {
    const keys = ['three', 'mid', 'finish'];
    for (let i = 0; i < count; i += 1) {
      renderBuilder();
      await step(action('draw'), `第 ${i + 1} 次抽取`, i ? '点击继续抽取球员，再锁定一项不同的属性。' : '点击开始抽取球员。每名球员都有自己的属性，你可以选取其中一项。');
      session.draws += 1;
      session.current = views.sample(i, defs);
      renderModal();
      await step(attr(keys[i]), `锁定${defs.find(d => d.key === keys[i]).label}`, i ? '每次抽取只能锁定一项。已经锁定的属性不能直接再次锁定。' : '点击高亮的三分卡片，把这位球员的三分数值锁定到你的球员身上。');
      lock(keys[i]);
    }
    renderBuilder();
    await step('[data-tutorial-target="budget"]', '13 次机会，10 项属性', '正式构造共有 13 次普通抽取机会，需要锁定全部 10 项属性。教程只练习几次，不会消耗正式游戏的机会。');
    // The budget is an explanation target, so it is intentionally clickable.
  }
  async function budgetDemo() {
    const previous = JSON.parse(JSON.stringify(session));
    session.locked = Object.fromEntries(defs.slice(0, 7).map(d => [d.key, { value: 80, name: '规则示例' }]));
    // Before this example draw: three available draws and three empty attributes.
    session.draws = 11;
    session.current = views.sample(2, defs);
    renderModal();
    await step(action('close'), '机会不足时不能跳过', '演示：开始这次抽取前，只剩 3 次机会、3 项未锁定属性。试着点击右上角的 ×。');
    await step(null, '剩余抽取次数不足，必须锁定一项属性', '这次抽取必须锁定一项。已经抽出的这名球员也算一次机会，不能关闭卡片跳过。看广告重新抽取仍然可用。');
    await step(attr('speed'), '锁定后才能继续', '点击速度，完成这次必须锁定的操作。');
    lock('speed');
    session = previous;
    renderBuilder();
  }
  async function simulatedAd(copy) {
    await step(null, '广告操作演示', `${copy} 教程使用 3 秒模拟广告，不会解锁正式功能。`, '播放模拟广告');
    overlay.innerHTML = '<section class="tutorial-guide" role="status"><small>教程 · 模拟广告</small><h2>正在播放广告</h2><p>播放结束后获得本次教程奖励。</p><span class="tutorial-ad-count">3 秒</span></section>' + views.button('skip', '跳过教程', 'tutorial-skip');
    overlay.classList.add('is-centered');
    const guide = overlay.querySelector('.tutorial-guide');
    guide.style.left = '30px'; guide.style.top = '300px';
    await new Promise((resolve, reject) => {
      pending = { selector: null, resolve: () => {}, reject };
      let seconds = 3;
      const timer = setInterval(() => {
        seconds -= 1;
        overlay.querySelector('.tutorial-ad-count').textContent = `${seconds} 秒`;
        if (!seconds) { clearInterval(timer); timers.delete(timer); pending = null; resolve(); }
      }, 1000);
      timers.add(timer);
    });
  }
  async function adsDemo() {
    const previous = JSON.parse(JSON.stringify(session));
    session.current = views.sample(2, defs);
    // Separate demonstration: the third draw is still waiting for a lock.
    session.draws = 3;
    session.locked = { three: { value: 97, name: '斯蒂芬·库里' }, mid: { value: 96, name: '凯文·杜兰特' } };
    renderModal();
    await step(action('reroll'), '不喜欢这次抽取？', '底部的看广告重新抽取可以换一名球员，不会增加抽取次数。点击体验。');
    await simulatedAd('重新抽取球员，不增加普通抽取次数。');
    session.current = views.sample(3, defs);
    renderModal();
    await step(null, '重新抽取完成', '示例球员已更换，抽取次数仍是 3 / 13。新球员仍需锁定一项属性。');
    await step(action('replace-ad'), '想替换已经锁定的属性？', '点击右上方的蓝色按钮。广告看完后，可选择一项已锁定属性，替换成当前球员的数据。');
    await simulatedAd('替换已有属性，这次抽取不占用普通抽取次数。');
    session.replacing = true;
    renderModal();
    await step(attr('three'), '替换原来的三分', '点击已锁定的三分。替换后，本次抽取机会会退回；下次普通抽取仍是第 3 次。');
    lock('three');
    renderBuilder();
    await step(null, '替换完成，机会已退回', `三分已替换为 ${session.locked.three.value}，已抽取回到 2 / 13。广告重新抽取不增加次数，广告替换会退回当前这次抽取的机会。接下来恢复之前的练习进度。`);
    session = previous;
  }
  async function importDemo() {
    renderBuilder();
    await step(action('import'), '导入你的生涯球员', '模拟生涯谢幕时可保存球员。改写历史可通过看广告解锁导入，并直接使用保存球员的完整属性。');
    await simulatedAd('正式游戏中，导入功能只需成功解锁一次，之后会保留解锁状态。');
    render(views.importList());
    await step(action('sample'), '选择示例球员', '点击这张卡片，体验导入。正式游戏与开始界面的“我的球员”共用存档；没有存档时会提示你先完成生涯并保存。');
    const p = views.sample(2, defs);
    session.locked = Object.fromEntries(defs.map(d => [d.key, { value: p.attrs[d.key], name: '教程示例球员' }]));
    renderBuilder();
    await step(action('finish'), '属性已全部填入', '导入会填入基本信息和完整属性，无须再抽取或手动锁定。点击完成构建，选择比赛身份。');
  }
  function appendChoice(title, options) {
    const feed = stage.querySelector('.tutorial-feed');
    feed.insertAdjacentHTML('beforeend', views.choice(title, options));
    feed.scrollTop = feed.scrollHeight;
  }
  function completeChoice(label, message) {
    const feed = stage.querySelector('.tutorial-feed');
    // Keep a compact decision record, instead of leaving an active option panel behind.
    feed.querySelector('.live-choice:last-of-type')?.remove();
    feed.insertAdjacentHTML('beforeend', `<article class="live-event live-summary"><small>第4节 · 你的选择</small><p>✓ ${views.escape(label)}</p></article><article class="live-event"><small>第4节 · 比赛继续</small><p>${views.escape(message)}</p></article>`);
    feed.scrollTop = feed.scrollHeight;
  }
  async function liveDemo(role) {
    session.role = role;
    render(views.live(session));
    await step('[data-tutorial-target="score"]', '比分卡片与文字直播', '顶部显示球队、比分和剩余时间。下方整块区域是可滚动直播，最新记录和选择卡片都追加在底部。');
    if (role === 'player') {
      appendChoice('选择你的行动', [{ key: 'three', label: '自己投三分', note: '使用三分属性' }, { key: 'drive', label: '突破上篮', note: '使用终结属性' }, { key: 'pass', label: '传给空位队友', note: '使用组织属性' }]);
      await step('[data-tutorial-choice="three"]', '球员模式：选择动作', '点击自己投三分。正式比赛还会出现防守和篮板动作，你只能控制自己的行动。');
      completeChoice('自己投三分', '重构球员接球出手，三分命中！正式比赛是否命中会受属性和比赛情况影响。');
    } else {
      const menus = [
        ['pace', '节奏选择', '教练模式先选择全队节奏。点击节奏选择，再选择压时间磨阵地。', 'slow', '压时间磨阵地'],
        ['offense', '进攻战术', '根据阵容选择进攻配合。点击进攻战术，再选择挡拆战术。', 'pickroll', '挡拆战术'],
        ['defense', '防守战术', '根据对手选择防守方式。点击防守战术，再选择人盯人。', 'man', '人盯人']
      ];
      for (const [menu, label, copy, pick, pickLabel] of menus) {
        appendChoice('教练决策时间', [{ key: `menu:${menu}`, label, note: '点击进入战术选项' }]);
        await step(`[data-tutorial-choice="menu:${menu}"]`, `教练模式：${label}`, copy);
        stage.querySelector('.live-choice:last-of-type')?.remove();
        const options = window.HistoryCoach.choices({ ballSide: 'loser', loserScore: 88, winnerScore: 91, elapsedSeconds: 0, gameSeconds: 300 }, menu);
        appendChoice(label, options);
        await step(`[data-tutorial-choice="${pick}"]`, `选择${pickLabel}`, '点击高亮战术。正式比赛会根据比分、球权和场上情况出现不同的决策，也可在合适时机暂停调整。');
        completeChoice(pickLabel, '球员根据教练安排继续比赛，新的比赛描述追加到直播底部。');
      }
    }
    await step(null, '选择完成，直播继续', '选项面板收起，你做过的选择成为文字记录。直播会持续滚到最新位置，不需要点击继续比赛。');
    render(views.result());
    await step(action('retry'), '可以重新挑战', '正式比赛结束后，点击重新挑战这一组可使用当前构造球员再次挑战。此处只介绍按钮，不开始新比赛。');
    await step(action('home'), '也可以返回开始界面', '完成挑战后可回到开始界面，选择其他模式或查看保存的球员。');
  }
  async function runCareer() {
    render(`<section class="start-screen tutorial-start-mock"><p class="eyebrow">新手教程 · 练习</p><h1>我的<span class="hl">GOAT</span><br>球员</h1><p class="intro">选择模式，创造你的GOAT球员。</p><div class="mode-list">${views.button('career', '<img class="mode-icon-img" src="assets/icons/career.png" alt=""><span><strong class="mode-title">模拟生涯</strong><span class="mode-copy">选取不同球员的属性，拼出你的GOAT球员。</span></span><span class="mode-arrow">›</span>', 'mode-button career')}</div><p class="note">球员构建 · 赛季模拟 · 经典战役改写</p><div class="start-action-row"><div class="start-top-action announcement-entry tutorial-leaderboard-chip"><strong>公告</strong><small>NEWS</small></div><div class="start-top-action leaderboard-entry tutorial-leaderboard-chip"><strong>排行榜</strong><small>TOP 50</small></div></div></section>`);
    await step(null, '欢迎来到我的GOAT球员', '新手教程将带你练习三次抽取与锁定，再介绍抽取次数和广告操作。练习数据不会保存或消耗正式机会；随时可以跳过。', '开始教程');
    await step(action('career'), '先体验模拟生涯', '点击模拟生涯。通过选取不同球员的属性，构造你的GOAT球员。');
    await practiceDraws(3);
    await budgetDemo();
    await adsDemo();
    renderBuilder();
    await step(null, '生涯教程完成', '正式游戏需要锁定 10 项属性，再点击完成构建进入选秀和生涯模拟。生涯谢幕时可以保存球员。现在开始正式构造，属性清空，拥有完整的 13 次机会。', '开始正式构造');
    finish(false);
  }
  async function runHistory() {
    render(views.seasons(series, moments));
    await step(null, '改写历史新手教程', '选择一场经典战役的败方球员，用你的重构球员替换他，再以球员或教练身份改变比赛。教程不会修改正式存档。', '开始教程');
    await step(`${action('season')}[data-tutorial-index="0"]`, '选择一场经典战役', '先点击 2011-12 雷霆对阵热火的卡片，练习选择比赛。正式游戏还可以挑战季后赛、常规赛和更多历史战役。');
    session.series = series[0];
    render(views.matchup(session, moments));
    await step(`${action('roster')}[data-tutorial-index="4"]`, '选择要替换的败方球员', '点击败方球队的帕金斯。你的重构球员将替换他的位置，胜方球队阵容保持原有配置。');
    session.picked = 4;
    render(views.matchup(session, moments));
    await step(action('rebuild'), '开始构造重构球员', '选择完败方球员后，点击开始重构球员。无需命名，比赛直播中统一称为重构球员。');
    await practiceDraws(flags.career === 'done' ? 1 : 3);
    if (flags.career !== 'done') { await budgetDemo(); await adsDemo(); }
    else await step(null, '沿用相同的构造规则', '仍是 13 次普通抽取、10 项属性；次数不足时必须锁定。广告重新抽取不增加次数，广告替换会退回当前抽取机会。');
    await importDemo();
    render(views.identity());
    const picked = await step(action('identity'), '选择你的控制身份', '球员模式操作具体动作，教练模式安排战术和节奏。任选一种体验；第一次选择另一种身份时还会有简短引导。');
    await liveDemo(picked.dataset.tutorialRole);
    await step(null, '改写历史教程完成', '示例球员、示例广告解锁和练习比赛都会清除。接下来从赛季选择开始正式挑战。', '开始正式挑战');
    finish(false);
  }
  async function runRole() {
    await liveDemo(session.role);
    await step(null, '身份操作引导完成', '现在使用你已经构造好的球员，进入刚才选择的正式比赛。', '开始正式比赛');
    finish(false);
  }
  function finish(skipped) {
    const previous = session;
    if (!previous) return;
    if (previous.brief) flags.roles[previous.role] = skipped ? 'skipped' : 'done';
    else {
      flags[previous.mode] = skipped ? 'skipped' : 'done';
      if (!skipped && previous.role) flags.roles[previous.role] = 'done';
    }
    saveFlags();
    pending?.reject(cancelled);
    pending = null;
    timers.forEach(clearInterval); timers.clear();
    cancelAnimationFrame(frame);
    stage.remove(); overlay.remove(); stage = null; overlay = null; session = null;
    main.inert = false;
    main.removeAttribute('aria-hidden');
    if (previous.brief) previous.resume.click();
    else if (previous.mode === 'history') api.startHistory();
    else api.startCareer();
    if (!previous.brief) window.dispatchEvent(new CustomEvent('goat:tutorial-finished', { detail: { mode: previous.mode, skipped: !!skipped } }));
  }
  function begin(mode, role, resume) {
    if (session) return;
    session = { mode, brief: Boolean(role), role, resume, locked: {}, draws: 0, current: null, replacing: false, series: role ? api.state.series : null, picked: null };
    stepNumber = 0;
    main.inert = true;
    main.setAttribute('aria-hidden', 'true');
    stage = document.createElement('div');
    stage.dataset.tutorialStage = mode;
    stage.setAttribute('aria-label', '新手教程演示画面');
    overlay = document.createElement('div'); overlay.className = 'tutorial-overlay';
    shell.append(stage, overlay);
    stage.addEventListener('scroll', schedulePosition, true);
    const runner = role ? runRole : mode === 'career' ? runCareer : runHistory;
    runner().catch(error => {
      if (error === cancelled) return;
      console.error('新手教程发生错误', error);
      // Do not mark a failed/interrupted tutorial as completed.
      pending = null; timers.forEach(clearInterval); timers.clear();
      stage?.remove(); overlay?.remove(); stage = null; overlay = null; session = null;
      main.inert = false; main.removeAttribute('aria-hidden');
    });
  }

  // Window capture runs before existing document-level import/ad handlers.
  window.addEventListener('click', event => {
    const element = event.target instanceof Element ? event.target : null;
    if (!element) return;
    if (session) {
      event.preventDefault(); event.stopImmediatePropagation();
      const control = element.closest('button');
      if (control?.dataset.tutorialAction === 'skip' && overlay.contains(control)) { finish(true); return; }
      if (!pending) return;
      const target = targets().find(target => target.contains(element));
      const next = !pending.selector && control?.dataset.tutorialAction === 'next' && overlay.contains(control);
      if (!target && !next) return;
      if (target?.disabled) return;
      const resolve = pending.resolve;
      pending = null;
      resolve(target || control);
      return;
    }
    const career = element.closest('#career-entry');
    const history = element.closest('#history-entry');
    const identity = element.closest('[data-identity]');
    if (career && !flags.career || history && !flags.history || identity && !flags.roles[identity.dataset.identity]) {
      event.preventDefault(); event.stopImmediatePropagation();
      if (identity) begin('history', identity.dataset.identity, identity);
      else begin(history ? 'history' : 'career');
    }
  }, true);
  window.addEventListener('keydown', event => {
    if (!session) return;
    const allowed = [...targets().filter(el => !el.disabled), ...overlay.querySelectorAll('button')];
    if (event.key === 'Tab') {
      event.preventDefault(); event.stopImmediatePropagation();
      if (!allowed.length) return;
      const i = allowed.indexOf(document.activeElement);
      allowed[(i + (event.shiftKey ? allowed.length - 1 : 1)) % allowed.length].focus({ preventScroll: true });
    } else if (allowed.includes(event.target) && event.target.matches('[tabindex="0"]') && ['Enter', ' '].includes(event.key)) {
      event.preventDefault(); event.target.click();
    } else if (!allowed.includes(event.target) || event.key === 'Escape') {
      event.preventDefault(); event.stopImmediatePropagation();
    }
  }, true);
  window.addEventListener('resize', schedulePosition);
  window.GoatTutorial = {
    getStatus: () => JSON.parse(JSON.stringify(flags)),
    getActive: () => session ? { mode: session.mode, role: session.role, brief: session.brief, draws: session.draws, locked: JSON.parse(JSON.stringify(session.locked)), step: stepNumber, target: pending?.selector || null } : null
  };
  if (!flags.career) begin('career');
})();
