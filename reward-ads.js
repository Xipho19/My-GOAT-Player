(function () {
  'use strict';
  let pending = false;

  function notify(message) {
    document.getElementById('save-toast')?.remove();
    const toast = document.createElement('div');
    toast.id = 'save-toast';
    toast.className = 'save-toast';
    toast.setAttribute('role', 'status');
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }

  async function watch(source, button) {
    if (pending) {
      notify('激励视频进行中');
      return false;
    }
    pending = true;
    const screen = document.getElementById('game-screen');
    const wasInert = screen?.inert;
    const wasDisabled = button?.disabled;
    if (button) button.disabled = true;
    if (screen) screen.inert = true;
    const overlay = document.createElement('div');
    overlay.className = 'import-ad-backdrop';
    overlay.setAttribute('role', 'status');
    const card = document.createElement('div');
    card.className = 'import-ad-card';
    const title = document.createElement('strong');
    title.textContent = '正在加载激励视频';
    const copy = document.createElement('p');
    copy.textContent = '完整观看视频后即可获得奖励';
    card.append(title, copy);
    overlay.appendChild(card);
    document.body.appendChild(overlay);
    try {
      const api = window.LampsGame;
      if (!api || typeof api.showRewardedVideo !== 'function') {
        notify('激励视频暂不可用');
        return false;
      }
      const result = await api.showRewardedVideo({ source });
      if (result?.ok === true) return true;
      if (String(result?.code) === '2005') notify('激励视频进行中');
      else notify(result?.message || '观看视频失败，请重试');
      return false;
    } catch (_) {
      notify('观看视频失败，请重试');
      return false;
    } finally {
      overlay.remove();
      if (screen) screen.inert = wasInert;
      if (button) button.disabled = wasDisabled;
      pending = false;
    }
  }

  window.GoatRewardAds = { watch, notify, isPending: () => pending };
})();
