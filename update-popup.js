/* One-time history update notice. It waits for the first-run tutorial to finish. */
(function () {
  'use strict';

  const STORAGE_KEY = 'playerForge.historyUpdatePopup.v1';
  const BODY = '改写历史模式新增多场 2021–2025 经典战役，包括 2021 东部半决赛 G7、2022 东部决赛 G7、2022 西部半决赛 G7、2023 湖凯常规赛和 2024-25 总决赛。球员模式比赛新增投篮条，文字直播文案也进行更新。Canvas 动画会同步呈现战术选择、跑位和投篮结果。';
  let shown = false;

  function hasSeen() {
    try { return localStorage.getItem(STORAGE_KEY) === '1'; } catch (_) { return false; }
  }

  function markSeen() {
    try { localStorage.setItem(STORAGE_KEY, '1'); } catch (_) {}
  }

  function tutorialActive() {
    return Boolean(window.GoatTutorial?.getActive?.());
  }

  function close() {
    markSeen();
    document.getElementById('history-update-popup')?.remove();
  }

  function show() {
    if (shown || hasSeen() || tutorialActive() || document.getElementById('history-update-popup')) return;
    shown = true;
    const overlay = document.createElement('div');
    overlay.id = 'history-update-popup';
    overlay.className = 'update-popup-overlay';
    overlay.innerHTML = `<section class="update-popup-dialog" role="dialog" aria-modal="true" aria-label="改写历史模式更新">
      <header class="update-popup-head"><div><p class="eyebrow">GAME UPDATE</p><h2>改写历史模式更新</h2></div><button id="history-update-close" class="update-popup-close" type="button" aria-label="关闭">×</button></header>
      <p class="update-popup-copy">${BODY}</p>
      <button id="history-update-confirm" class="update-popup-confirm" type="button">知道了</button>
    </section>`;
    document.body.appendChild(overlay);
    overlay.querySelector('#history-update-close').onclick = close;
    overlay.querySelector('#history-update-confirm').onclick = close;
  }

  function maybeShow() {
    if (tutorialActive()) return;
    setTimeout(show, 450);
  }

  window.addEventListener('goat:tutorial-finished', () => {
    setTimeout(show, 350);
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', maybeShow);
  else maybeShow();
})();
