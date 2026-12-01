/* Persistent player saves and import bridge. Loaded after app-v3.js. */
(function () {
  'use strict';
  const KEY = 'playerForgeSaves.v1';
  const UNLOCK_KEY = 'playerForgeUnlocks.v1';
  const CLOUD_META_KEY = 'playerForgeCloudMeta.v1';
  const CAREER_KEY = 'playerForgeCareer.v1';
  const DAILY_KEY = 'playerForgeDaily.v1';
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (_) { return fallback; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {} };
  const getSaves = () => read(KEY, []).map(normalizeSaveRecord);
  const getUnlocks = () => {
    const unlocks = read(UNLOCK_KEY, { slots: 2, import: false });
    const legacyKeys = ['goatlab.importPlayerUnlocked', 'goatlab_import_unlocked', 'goatlab.importUnlocked', 'my-goat-import-unlocked', 'myPlayersImportUnlocked', 'rewriteHistoryImportUnlocked'];
    unlocks.import = unlocks.import === true || legacyKeys.some(key => localStorage.getItem(key) === '1');
    return unlocks;
  };
  const isLampsRuntime = () => /LampsSDK/.test(String(navigator.userAgent || ''));
  const getCloudTime = () => { try { return Number(localStorage.getItem(CLOUD_META_KEY)) || 0; } catch (_) { return 0; } };
  const markLocalChange = () => { try { localStorage.setItem(CLOUD_META_KEY, String(Date.now())); } catch (_) {} };
  let cloudWrite = Promise.resolve();
  let cloudSaveTimer = 0;
  let cloudSaveInFlight = false;
  let cloudStatus = isLampsRuntime() ? 'loading' : 'ready';
  let cloudMessage = '';
  let cloudLoadPromise = null;
  let cloudLocalOnly = false;
  let cloudNavigating = false;
  const readCareer = () => read(CAREER_KEY, null);
  const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object || {}, key);
  function localUpdateTime() {
    const careerTime = Number(readCareer()?.savedAt) || 0;
    return Math.max(getCloudTime(), careerTime);
  }
  function buildCloudPayload() {
    const career = readCareer();
    return {
      version: 2,
      updatedAt: Date.now(),
      saves: getSaves(),
      unlocks: getUnlocks(),
      career: career && typeof career === 'object' ? career : null,
      daily: read(DAILY_KEY, null)
    };
  }
  function flushCloudSave() {
    if (!isLampsRuntime() || !window.LampsPlatform?.saveGameProgress || cloudLocalOnly) return;
    // 云端还没读完时延后写；读取失败时禁止写回，避免用本机档覆盖云端。
    if (cloudStatus === 'loading') {
      if (cloudSaveTimer) clearTimeout(cloudSaveTimer);
      cloudSaveTimer = setTimeout(() => { cloudSaveTimer = 0; flushCloudSave(); }, 1000);
      return;
    }
    if (cloudStatus !== 'ready') return;
    if (cloudSaveInFlight) { queueCloudSave({ delay: 800 }); return; }
    cloudSaveInFlight = true;
    const payload = buildCloudPayload();
    cloudWrite = cloudWrite
      .then(() => window.LampsPlatform.saveGameProgress(payload))
      .then(result => {
        if (!result || result.ok !== true || result.data == null) {
          const message = result?.message || '云存档未能写入';
          cloudMessage = message;
          notify(`云存档保存失败：${message}`);
          return;
        }
        cloudMessage = '';
      })
      .catch(error => {
        cloudMessage = error?.message || '云存档保存失败';
        notify(`云存档保存失败：${cloudMessage}`);
      })
      .then(() => { cloudSaveInFlight = false; });
  }
  function queueCloudSave(options = {}) {
    if (!isLampsRuntime() || !window.LampsPlatform?.saveGameProgress || cloudLocalOnly) return;
    markLocalChange();
    if (cloudSaveTimer) clearTimeout(cloudSaveTimer);
    cloudSaveTimer = setTimeout(() => { cloudSaveTimer = 0; flushCloudSave(); }, Math.max(0, Number(options.delay) || 0));
  }
  async function applyCloudPayload(payload, remoteTime) {
    if (hasOwn(payload, 'saves') && Array.isArray(payload.saves)) write(KEY, payload.saves.slice(-5));
    if (payload.unlocks && typeof payload.unlocks === 'object') write(UNLOCK_KEY, payload.unlocks);
    if (hasOwn(payload, 'career')) {
      if (payload.career && typeof payload.career === 'object') write(CAREER_KEY, payload.career);
      else { try { localStorage.removeItem(CAREER_KEY); } catch (_) {} }
    }
    if (hasOwn(payload, 'daily') && payload.daily && typeof payload.daily === 'object') write(DAILY_KEY, payload.daily);
    try { localStorage.setItem(CLOUD_META_KEY, String(Number(remoteTime) || Date.now())); } catch (_) {}
    try { if (!window.PlayerForge?.state?.page || window.PlayerForge.state.page === 'start') window.PlayerForge?.startScreen?.(); } catch (_) {}
  }
  async function loadCloudProgress() {
    if (!isLampsRuntime() || !window.LampsPlatform?.getGameProgress) { cloudStatus = 'ready'; return; }
    cloudStatus = 'loading';
    cloudLoadPromise = (async () => {
      try {
        const result = await window.LampsPlatform.getGameProgress();
        if (!result || result.ok !== true) {
          cloudStatus = 'error';
          cloudMessage = result?.message || '云存档读取失败';
          return;
        }
        const record = result.data?.record;
        if (!record || result.data == null) {
          cloudStatus = 'ready';
          if (getSaves().length || readCareer()) queueCloudSave({ delay: 800 });
          migrateSaves();
          return;
        }
        const payload = record.gamePayload && typeof record.gamePayload === 'object' ? record.gamePayload : {};
        const remoteTime = Number(payload.updatedAt) || Date.parse(record.updatedAt) || 0;
        const localTime = localUpdateTime();
        if (remoteTime > localTime) {
          await applyCloudPayload(payload, remoteTime);
        } else if (localTime > remoteTime) {
          queueCloudSave({ delay: 800 });
        }
        cloudStatus = 'ready';
        cloudMessage = '';
        migrateSaves();
      } catch (error) {
        cloudStatus = 'error';
        cloudMessage = error?.message || '云存档读取失败';
      }
    })();
    await cloudLoadPromise;
  }
  async function ensureCloudReady() {
    if (cloudStatus === 'ready' || cloudLocalOnly) return true;
    if (cloudLoadPromise) await cloudLoadPromise;
    return cloudStatus === 'ready';
  }
  function cloudRetryDialog() {
    document.getElementById('cloud-retry-modal')?.remove();
    const overlay = document.createElement('div');
    overlay.id = 'cloud-retry-modal';
    overlay.className = 'save-full-overlay';
    overlay.innerHTML = `<section class="save-full-dialog" role="dialog" aria-modal="true" aria-label="云存档读取失败">
      <header class="save-full-head"><div><p class="eyebrow">CLOUD SAVE</p><h2>云存档读取失败</h2></div><button id="cloud-retry-close" class="save-full-close" type="button" aria-label="关闭">×</button></header>
      <p class="save-full-copy">${esc(cloudMessage || '请检查网络后重试。')}<br>云存档未读取成功前，不能继续生涯或查看我的球员，避免覆盖云端进度。</p>
      <button id="cloud-retry-button" class="save-full-unlock" type="button">重试读取</button>
      <button id="cloud-local-button" class="save-full-cancel" type="button">仅使用本机进度</button>
    </section>`;
    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    overlay.querySelector('#cloud-retry-close').onclick = close;
    overlay.querySelector('#cloud-retry-button').onclick = async event => {
      const button = event.currentTarget;
      button.disabled = true;
      button.textContent = '正在重新读取…';
      await loadCloudProgress();
      if (cloudStatus === 'ready') { close(); notify('云存档已同步'); }
      else { button.disabled = false; button.textContent = '重试读取'; overlay.querySelector('.save-full-copy').innerHTML = `${esc(cloudMessage || '云存档读取失败')}<br>云存档未读取成功前，不能继续生涯或查看我的球员，避免覆盖云端进度。`; }
    };
    overlay.querySelector('#cloud-local-button').onclick = () => {
      cloudLocalOnly = true;
      cloudStatus = 'ready';
      close();
      notify('已选择仅使用本机进度');
    };
  }
  function handleBlockedEntry(target) {
    if (cloudNavigating) return;
    cloudNavigating = true;
    const proceed = () => {
      cloudNavigating = false;
      if (target.id === 'career-resume') window.PlayerForge?.resumeCareer?.();
      else if (target.id === 'saved-players-entry') window.PlayerForgeSaves?.renderSaves?.();
    };
    if (cloudLocalOnly || cloudStatus === 'ready') { proceed(); return; }
    if (cloudStatus === 'loading') {
      notify('正在同步云存档，请稍候');
      ensureCloudReady().then(ready => { if (ready) proceed(); else { cloudNavigating = false; cloudRetryDialog(); } });
      return;
    }
    cloudNavigating = false;
    cloudRetryDialog();
  }
  document.addEventListener('click', event => {
    const target = event.target?.closest?.('#career-resume, #saved-players-entry');
    if (!target || cloudStatus === 'ready' || cloudLocalOnly) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    handleBlockedEntry(target);
  }, true);
  const esc = value => String(value ?? '').replace(/[&<>\"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', "'": '&#39;' }[char]));
  const teamText = value => {
    const text = String(value ?? '').trim();
    return !text || text === 'NBA' || text === '职业联赛' ? '球队未记录' : text;
  };
  const roleText = value => {
    const text = String(value ?? '').trim();
    return !text || text === '篮球运动员' ? '球员' : text;
  };
  const ratingLabels = { three: '三分', mid: '中投', finish: '终结', dribble: '运球', play: '组织', defense: '防守', rebound: '篮板', speed: '速度', clutch: '关键' };
  const ATTR_LABELS = { ...ratingLabels, frame: '身材' };
  const ATTR_ORDER = ['三分', '中投', '终结', '运球', '组织', '防守', '篮板', '速度', '关键', '身材'];
  const TOTALS_LABELS = {
    games: '出场', starts: '首发', minutes: '出场时间', points: '总得分', rebounds: '总篮板',
    offensiveRebounds: '前场篮板', defensiveRebounds: '后场篮板', assists: '总助攻', steals: '抢断',
    blocks: '盖帽', turnovers: '失误', fouls: '犯规', fieldGoalsMade: '投篮命中',
    fieldGoalsAttempted: '投篮出手', threesMade: '三分命中', threeAttempts: '三分出手',
    freeThrowsMade: '罚球命中', freeThrowAttempts: '罚球出手', doubleDoubles: '两双',
    tripleDoubles: '三双', fiftyPointGames: '50+ 场次', singleGameHigh: '单场最高'
  };
  const TOTALS_ORDER = Object.keys(TOTALS_LABELS);
  const CAREER_SNAPSHOT_KEY = 'playerForgeCareer.v1';
  // 旧存档可能直接写入内部字段名（rebound/frame/games…），统一转成中文标签。
  function normalizeAttrs(raw) {
    if (!raw || typeof raw !== 'object') return {};
    const mapped = {};
    Object.entries(raw).forEach(([key, value]) => {
      const label = ATTR_LABELS[key] || key;
      const display = value && typeof value === 'object'
        ? (value.display ?? value.score ?? '—')
        : value;
      mapped[label] = { display: String(display ?? '—'), player: value && typeof value === 'object' ? (value.player || '') : '' };
    });
    const out = {};
    ATTR_ORDER.forEach(label => { if (Object.prototype.hasOwnProperty.call(mapped, label)) out[label] = mapped[label]; });
    Object.keys(mapped).forEach(label => { if (!Object.prototype.hasOwnProperty.call(out, label)) out[label] = mapped[label]; });
    return out;
  }
  function normalizeTotals(raw) {
    if (!raw || typeof raw !== 'object') return {};
    const out = {};
    TOTALS_ORDER.forEach(key => {
      if (Object.prototype.hasOwnProperty.call(raw, key)) out[TOTALS_LABELS[key]] = raw[key];
    });
    Object.keys(raw).forEach(key => { if (!Object.prototype.hasOwnProperty.call(TOTALS_LABELS, key) && !Object.prototype.hasOwnProperty.call(out, key)) out[key] = raw[key]; });
    return out;
  }
  function heightText(value) {
    const raw = String(value ?? '').trim();
    if (!raw) return '';
    if (/cm$/i.test(raw)) return raw;
    const height = Number(raw);
    return Number.isFinite(height) && height > 0 ? `${Math.round(height)} cm` : raw;
  }
  // 生涯最终属性优先取 career.ratings（训练、老化都会改写这里），而不是建号时抽取的展示值。
  function attrsFromRatings(ratings, height) {
    const attrs = {};
    if (!ratings || typeof ratings !== 'object') return attrs;
    Object.keys(ratingLabels).forEach(key => {
      const value = Number(ratings[key]);
      if (Number.isFinite(value)) attrs[ratingLabels[key]] = { display: String(Math.round(value)), player: '' };
    });
    const heightLabel = heightText(height);
    if (heightLabel) attrs['身材'] = { display: heightLabel, player: '' };
    return attrs;
  }
  function careerAttrsFromRatings(career) {
    if (!career) return {};
    return attrsFromRatings(career.ratings, career.height);
  }
  function readCareerSnapshot() {
    try { return JSON.parse(localStorage.getItem(CAREER_SNAPSHOT_KEY)) || null; } catch (_) { return null; }
  }
  function snapshotCareerFor(item) {
    const data = readCareerSnapshot();
    const career = data?.career;
    if (!career || !career.ratings || typeof career.ratings !== 'object') return null;
    // 只用退役后的生涯总览做旧存档迁移，避免把进行中的生涯误当成最终属性。
    if (data.page !== 'career-overview') return null;
    if (Number(career.overall) !== Number(item.ovr)) return null;
    const snapshotSeasons = Array.isArray(career.seasons) ? career.seasons.length : 0;
    const saveSeasons = Array.isArray(item.seasons) ? item.seasons.length : 0;
    if (snapshotSeasons && saveSeasons && snapshotSeasons !== saveSeasons) return null;
    // 再用生涯总得分做一次指纹校验，避免同 OVR、同赛季数的不同球员被误匹配。
    const saveTotals = normalizeTotals(item.totals);
    const savePoints = Number(saveTotals['总得分']);
    const careerPoints = Number(career.totals?.points);
    if (Number.isFinite(savePoints) && savePoints > 0 && Number.isFinite(careerPoints) && Math.abs(savePoints - careerPoints) > 5) return null;
    return career;
  }
  function normalizeSaveRecord(item) {
    if (!item || typeof item !== 'object') return item;
    const seasons = Array.isArray(item.seasons) ? item.seasons : [];
    const firstSeason = seasons[0] || null;
    const lastSeason = seasons[seasons.length - 1] || null;
    const rawTeam = String(item.team || '').trim();
    const team = rawTeam && rawTeam !== 'NBA' && rawTeam !== '职业联赛'
      ? rawTeam
      : (firstSeason?.team || lastSeason?.team || '球队未记录');
    const rawRole = String(item.role || '').trim();
    const role = rawRole && rawRole !== '篮球运动员' ? rawRole : (item.careerRole || '球员');
    const ovr = Number(item.ovr) || Number(lastSeason?.level) || 0;
    const age = item.age || lastSeason?.age || '';
    // 新存档直接写入最终 ratings；旧存档尝试用生涯自动存档补齐，补齐不了再退回原快照。
    const snapshotCareer = item.ratings ? null : snapshotCareerFor(item);
    const ratings = item.ratings && typeof item.ratings === 'object' ? item.ratings : (snapshotCareer?.ratings || null);
    const height = heightText(item.height || snapshotCareer?.height || '');
    const derivedAttrs = attrsFromRatings(ratings, height);
    const attrs = { ...normalizeAttrs(item.attrs), ...derivedAttrs };
    const totalsSource = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    const totals = normalizeTotals({ ...totalsSource(snapshotCareer?.totals), ...totalsSource(item.totals) });
    return { ...item, team, role, ovr, age, height, ratings, attrs, totals };
  }
  const screen = () => document.getElementById('game-screen');
  const notify = (message) => { const old = document.getElementById('save-toast'); old?.remove(); const toast = document.createElement('div'); toast.id = 'save-toast'; toast.className = 'save-toast'; toast.textContent = message; document.body.appendChild(toast); setTimeout(() => toast.remove(), 2400); };
  function snapshotBuilder() { const attrs = {}; document.querySelectorAll('.dummy-callout').forEach(node => { const label = node.querySelector('span')?.textContent?.trim(); const value = node.querySelector('strong')?.textContent?.trim(); const player = node.querySelector('small')?.textContent?.trim(); if (label && value && value !== '—') attrs[label] = { display: value, player }; }); const overall = document.getElementById('live-overall')?.textContent?.trim(); return { attrs, overall: overall && overall !== '--' ? Number(overall) : null }; }
  let latestBuilder = { attrs: {}, overall: null };
  function collectBuilder() { const next = snapshotBuilder(); if (Object.keys(next.attrs).length) latestBuilder = next; }
  const MAX_SAVES = 5;
  const getSlotLimit = () => Math.min(MAX_SAVES, Math.max(2, Number(getUnlocks().slots) || 2));
  function buildCurrentCareerRecord() {
    const retirement = document.querySelector('.retirement-summary');
    if (!retirement) return null;
    const career = window.PlayerForge?.state?.career;
    const seasons = Array.isArray(career?.seasons) ? career.seasons : [];
    const firstSeason = seasons[0] || null;
    const lastSeason = seasons[seasons.length - 1] || null;
    const playerName = retirement.querySelector('.retirement-player')?.textContent?.split('·')[0]?.trim() || '我的球员';
    const domTotals = {};
    retirement.querySelectorAll('.career-total-grid .career-stat').forEach(node => {
      const label = node.querySelector('span')?.textContent?.trim();
      const value = node.querySelector('strong')?.textContent?.trim();
      if (label) domTotals[label] = Number(value) || value || 0;
    });
    const careerTotals = career?.totals && typeof career.totals === 'object' && Object.keys(career.totals).length ? { ...career.totals } : null;
    const totals = careerTotals || domTotals;
    const peak = [...retirement.querySelectorAll('.retirement-peak-stats > div')].map(node => ({ label: node.querySelector('span')?.textContent?.trim(), value: node.querySelector('strong')?.textContent?.trim() }));
    const honors = [...retirement.querySelectorAll('.retirement-honors-panel .award-pill, .retirement-honors .award-pill')].map(node => node.textContent.trim());
    // 生涯球员以退役时的最终属性为准；只有拿不到生涯数据时才回退到构建时的快照。
    const careerAttrs = careerAttrsFromRatings(career);
    const attrs = Object.keys(careerAttrs).length ? careerAttrs : normalizeAttrs(latestBuilder.attrs);
    const ratings = career?.ratings && typeof career.ratings === 'object' ? { ...career.ratings } : null;
    const team = String(career?.team || firstSeason?.team || lastSeason?.team || '').trim() || '球队未记录';
    const role = String(career?.role || '').trim() || '球员';
    const age = career?.age || lastSeason?.age || '';
    const height = heightText(career?.height || latestBuilder.attrs?.['身材']?.display || '');
    const ovr = Number(career?.overall) || Number(latestBuilder.overall) || Number(lastSeason?.level) || 0;
    return { id: Date.now(), name: playerName, team, role, height, age, ovr, attrs, ratings, totals, peak, honors, seasons, seed: career?.seed || null, awards: career?.awards || {}, createdAt: new Date().toISOString() };
  }
  function markCareerSaved() { const button = document.getElementById('save-player-button'); if (button) { button.disabled = true; button.textContent = '已保存'; } }
  function closeSaveFullDialog() { document.getElementById('save-full-modal')?.remove(); }
  function commitCareerRecord(record, targetIndex) {
    const saves = getSaves();
    if (Number.isInteger(targetIndex) && targetIndex >= 0 && targetIndex < saves.length) saves[targetIndex] = record;
    else saves.push(record);
    write(KEY, saves.slice(0, MAX_SAVES));
    queueCloudSave();
    markCareerSaved();
    closeSaveFullDialog();
  }
  function openSaveFullDialog(record, saves, limit) {
    closeSaveFullDialog();
    const canUnlock = limit < MAX_SAVES && saves.length < MAX_SAVES;
    const overlay = document.createElement('div');
    overlay.id = 'save-full-modal';
    overlay.className = 'save-full-overlay';
    overlay.innerHTML = `<section class="save-full-dialog" role="dialog" aria-modal="true" aria-label="存档位已满">
      <header class="save-full-head"><div><p class="eyebrow">PLAYER VAULT</p><h2>存档位已满</h2></div><button id="save-full-close" class="save-full-close" type="button" aria-label="关闭">×</button></header>
      <p class="save-full-copy">${canUnlock ? '选择一个已有球员替换，或者看广告解锁新的存档位。' : '5 个存档位已满，请选择一个已有球员替换。'}</p>
      <div class="save-full-list">${saves.slice(0, MAX_SAVES).map((item, index) => `<button class="save-full-row" type="button" data-replace-index="${index}"><span><strong>${esc(item.name || '我的球员')}</strong><small>OVR ${esc(item.ovr || '--')} · ${esc(roleText(item.role))}</small></span><b>替换</b></button>`).join('')}</div>
      ${canUnlock ? `<button id="save-full-unlock" class="save-full-unlock" type="button">看广告解锁第 ${limit + 1} 个存档位</button>` : '<p class="save-full-note">5 个存档位已全部解锁，请选择一名球员替换。</p>'}
      <button id="save-full-cancel" class="save-full-cancel" type="button">取消</button>
    </section>`;
    document.body.appendChild(overlay);
    overlay.querySelector('#save-full-close').onclick = closeSaveFullDialog;
    overlay.querySelector('#save-full-cancel').onclick = closeSaveFullDialog;
    overlay.querySelectorAll('[data-replace-index]').forEach(button => {
      button.onclick = () => {
        commitCareerRecord(record, Number(button.dataset.replaceIndex));
        notify('已替换保存球员');
      };
    });
    const unlock = overlay.querySelector('#save-full-unlock');
    if (unlock) {
      unlock.onclick = async () => {
        if (!window.GoatRewardAds?.watch) { notify('广告能力暂不可用'); return; }
        unlock.disabled = true;
        const slot = limit + 1;
        const ok = await window.GoatRewardAds.watch(`unlock_player_slot_${slot}`, unlock);
        if (!ok) { unlock.disabled = false; return; }
        const next = getUnlocks();
        next.slots = Math.max(next.slots || 2, slot);
        write(UNLOCK_KEY, next);
        queueCloudSave();
        const current = getSaves();
        commitCareerRecord(record, current.length);
        notify('已解锁新存档位并保存');
      };
    }
  }
  function saveCurrentCareer() {
    const record = buildCurrentCareerRecord();
    if (!record) return;
    const saves = getSaves();
    const limit = getSlotLimit();
    if (saves.length < Math.min(MAX_SAVES, limit)) {
      commitCareerRecord(record);
      notify('球员已成功保存');
      return;
    }
    openSaveFullDialog(record, saves, limit);
  }
  async function unlockSlot(slot, button) {
    if ((getUnlocks().slots || 2) >= slot) return;
    if (!await window.GoatRewardAds.watch(`unlock_player_slot_${slot}`, button)) return;
    const next = getUnlocks();
    next.slots = Math.max(next.slots || 2, slot);
    write(UNLOCK_KEY, next);
    queueCloudSave();
    notify('解锁成功');
    renderSaves();
  }
  function renderSaves(importMode = false) { const root = screen(); if (!root) return; const saves = getSaves(); const unlocks = getUnlocks(); root.innerHTML = `<section class="saved-players-screen"><header class="topbar saved-topbar"><div><p class="eyebrow">PLAYER VAULT</p><h1>${importMode ? '导入我的球员' : '我的球员'}</h1></div><div class="saved-head-actions"><button id="saved-back" class="back-button saved-back-top" type="button">返回开始界面</button><span class="status-chip">${saves.length} / 5 · ${isLampsRuntime() ? '云存档' : '本地'}</span></div></header><p class="intro">${importMode ? '选择一名已保存球员，自动填入构建属性。' : '保存你的生涯球员，随时查看完整数据。'}</p><div class="saved-player-list">${Array.from({ length: 5 }, (_, index) => { const item = saves[index]; if (item) return `<article class="saved-player-card"><button class="saved-player-main" type="button" data-save-index="${index}"><span class="saved-avatar">🏀</span><span><strong>${esc(item.name)}</strong><small>${esc(teamText(item.team))} · ${esc(roleText(item.role))}</small><em>OVR ${esc(item.ovr || '--')}</em></span></button><button class="save-delete" type="button" data-delete-index="${index}">删除</button></article>`; const locked = index >= 2 && (unlocks.slots || 2) <= index; return `<article class="saved-player-card empty ${locked ? 'locked' : ''}"><button class="saved-slot" type="button" data-slot="${index + 1}"><span>${locked ? '🔒' : '＋'}</span><strong>${locked ? '看广告解锁' : '空存档位'}</strong><small>${locked ? '观看广告即可解锁' : '可保存一名球员'}</small></button></article>`; }).join('')}</div></section>`; root.querySelector('#saved-back').onclick = () => window.PlayerForge?.startScreen ? window.PlayerForge.startScreen() : location.reload(); root.querySelectorAll('[data-slot]').forEach(btn => btn.onclick = () => unlockSlot(Number(btn.dataset.slot), btn)); root.querySelectorAll('[data-delete-index]').forEach(btn => btn.onclick = () => { const next = getSaves(); next.splice(Number(btn.dataset.deleteIndex), 1); write(KEY, next); queueCloudSave(); renderSaves(importMode); notify('已删除保存球员'); }); root.querySelectorAll('[data-save-index]').forEach(btn => btn.onclick = () => importMode ? importPlayer(Number(btn.dataset.saveIndex)) : renderSaveDetail(Number(btn.dataset.saveIndex))); }
  function renderSaveDetail(index) {
    const item = getSaves()[index];
    if (!item) return;
    const root = screen();
    const attrs = normalizeAttrs(item.attrs);
    const totals = normalizeTotals(item.totals);
    const totalText = value => typeof value === 'number' && Number.isFinite(value) ? value.toLocaleString('zh-CN') : value;
    const seasons = Array.isArray(item.seasons) ? item.seasons : [];
    const peak = Array.isArray(item.peak) ? item.peak.filter(entry => entry && entry.label) : [];
    const honorList = Array.isArray(item.honors) ? item.honors.filter(Boolean) : [];
    const awardCounts = item.awards && typeof item.awards === 'object'
      ? Object.entries(item.awards).filter(([, count]) => Number(count) > 0)
      : [];
    const honorHtml = [...new Set(honorList)].map(honor => `<span class="award-pill">${esc(honor)}</span>`).join('')
      || awardCounts.map(([honor, count]) => `<span class="award-pill">${esc(honor)}${Number(count) > 1 ? ` ×${Number(count)}` : ''}</span>`).join('');
    const seasonRows = seasons.slice().reverse().map(season => {
      const honors = Array.isArray(season.honors) && season.honors.length
        ? `<div class="award-list">${season.honors.map(honor => `<span class="award-pill">${esc(honor)}</span>`).join('')}</div>`
        : '';
      return `<article class="saved-season-row">
        <div class="saved-season-main"><strong>${esc(season.year || '—')}</strong><small>${esc(season.teamDisplay || season.team || '球队未记录')} · ${esc(season.age ?? '—')} 岁</small></div>
        <div class="saved-season-stats"><b>${esc(season.ppg ?? '—')}</b><span>分</span><b>${esc(season.rpg ?? '—')}</b><span>板</span><b>${esc(season.apg ?? '—')}</b><span>助</span></div>
        <div class="saved-season-outcome"><strong>${esc(season.playoff || '常规赛')}</strong>${honors}</div>
      </article>`;
    }).join('');
    root.innerHTML = `<section class="saved-players-screen"><header class="topbar"><div><p class="eyebrow">PLAYER PROFILE</p><h1>${esc(item.name)}</h1></div><span class="status-chip">OVR ${esc(item.ovr || '--')}</span></header><section class="panel saved-detail"><div class="saved-detail-hero"><span class="saved-avatar large">🏀</span><div><strong>${esc(teamText(item.team))} · ${esc(roleText(item.role))}</strong><small>身高 ${esc(item.height || '—')} · 年龄 ${esc(item.age || '—')}</small></div></div>
      <h2>属性数据</h2><div class="saved-attr-grid">${Object.entries(attrs).map(([label, value]) => `<div><span>${esc(label)}</span><strong>${esc(value.display ?? value)}</strong></div>`).join('') || '<p class="muted">暂无属性快照</p>'}</div>
      <h2>生涯总数据</h2><div class="saved-attr-grid">${Object.entries(totals).map(([label, value]) => `<div><span>${esc(label)}</span><strong>${esc(totalText(value))}</strong></div>`).join('') || '<p class="muted">暂无生涯总数据</p>'}</div>
      ${peak.length ? `<h2>巅峰赛季</h2><div class="saved-peak-grid">${peak.map(entry => `<div><span>${esc(entry.label)}</span><strong>${esc(entry.value ?? '—')}</strong></div>`).join('')}</div>` : ''}
      ${honorHtml ? `<h2>荣誉墙</h2><div class="award-list saved-honor-list">${honorHtml}</div>` : ''}
      ${seasonRows ? `<h2>生涯赛季 · ${seasons.length} 季</h2><div class="saved-season-list">${seasonRows}</div>` : ''}
    </section><button id="saved-detail-back" class="back-button" type="button">返回我的球员</button></section>`;
    root.querySelector('#saved-detail-back').onclick = () => renderSaves();
  }
  function importPlayer(index) { const item = getSaves()[index]; if (!item) return; if (window.PlayerForge?.importPlayer) { window.PlayerForge.importPlayer(item); notify('已导入球员属性'); return; } notify('当前版本暂未连接构建状态，请刷新后重试'); }
  function addStartEntry() { const start = document.querySelector('.start-screen'); if (!start || start.closest('[data-tutorial-stage]') || document.getElementById('saved-players-entry')) return; const button = document.createElement('button'); button.id = 'saved-players-entry'; button.className = 'primary-button saved-entry'; button.type = 'button'; button.innerHTML = '<img class="saved-entry-icon" src="assets/icons/saved.png" alt=""><span>我的球员</span>'; button.onclick = () => renderSaves(); start.querySelector('.mode-list')?.after(button); }
  function addRetirementEntry() { const summary = document.querySelector('.retirement-summary'); if (!summary || document.getElementById('save-player-button')) return; const button = document.createElement('button'); button.id = 'save-player-button'; button.className = 'primary-button save-player-button'; button.type = 'button'; button.textContent = '保存我的球员'; button.onclick = saveCurrentCareer; summary.querySelector('#new-career')?.before(button); }
  function addImportEntry() {
    const build = document.querySelector('.career-screen');
    if (!build || document.getElementById('import-player-button')) return;
    const button = document.createElement('button');
    button.id = 'import-player-button';
    button.className = 'secondary-button import-player-button';
    button.type = 'button';
    button.textContent = '看广告导入我的球员';
    button.onclick = async () => {
      if (!getSaves().length) {
        notify('暂无已保存的球员，请先在模拟生涯模式中完成生涯并保存');
        return;
      }
      if (!getUnlocks().import) {
        if (!await window.GoatRewardAds.watch('history_import_player', button)) return;
        const next = getUnlocks();
        next.import = true;
        write(UNLOCK_KEY, next);
        queueCloudSave();
        notify('解锁成功');
      }
      renderSaves(true);
    };
    build.querySelector('#finish-button')?.after(button);
  }
  // 旧存档迁移：用当前生涯自动存档里的最终 ratings 补齐旧记录，只写回确实补到 ratings 的记录。
  function migrateSaves() {
    const raw = read(KEY, []);
    if (!Array.isArray(raw) || !raw.length) return;
    let changed = false;
    const next = raw.map(item => {
      const normalized = normalizeSaveRecord(item);
      if (!item?.ratings && normalized?.ratings) changed = true;
      return normalized;
    });
    if (changed) { write(KEY, next); if (cloudStatus === 'ready') queueCloudSave(); }
  }
  const render = () => { collectBuilder(); addStartEntry(); addRetirementEntry(); if (window.PlayerForge?.state?.mode === 'history') addImportEntry(); };
  function boot() { if (!screen()) return; migrateSaves(); new MutationObserver(render).observe(screen(), { childList: true, subtree: true }); render(); loadCloudProgress().then(migrateSaves); }
  function markCareerChange() { if (!isLampsRuntime()) return; markLocalChange(); queueCloudSave({ delay: 3000 }); }
  window.PlayerForgeSaves = { getSaves, renderSaves, saveCurrentCareer, markCareerChange, ensureCloudReady };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
