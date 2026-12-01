/* Refresh the Lamps status-bar height after rotation/resize. */
(function () {
  'use strict';
  var timer = 0;
  function apply() {
    try { window.LampsGame && window.LampsGame.applyStatusBarSafeTop && window.LampsGame.applyStatusBarSafeTop(); } catch (_) {}
  }
  function schedule() {
    if (timer) clearTimeout(timer);
    timer = setTimeout(apply, 180);
  }
  window.addEventListener('orientationchange', schedule);
  window.addEventListener('resize', schedule);
})();
