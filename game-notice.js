(function () {
  'use strict';
  let dismiss = null;

  function show(message) {
    dismiss?.();
    const screen = document.getElementById('game-screen');
    const shell = document.getElementById('game-shell');
    const previousFocus = document.activeElement;
    const wasInert = screen.inert;
    const overlay = document.createElement('div');
    overlay.className = 'game-notice-backdrop';
    overlay.id = 'game-notice';
    overlay.innerHTML = '<section class="game-notice-card" role="alertdialog" aria-modal="true" aria-labelledby="game-notice-title" aria-describedby="game-notice-message"><button class="game-notice-close" type="button" aria-label="关闭提示">×</button><h2 id="game-notice-title">温馨提示</h2><p id="game-notice-message"></p></section>';
    overlay.querySelector('p').textContent = message;
    const closeButton = overlay.querySelector('button');
    screen.inert = true;
    shell.appendChild(overlay);
    function close() {
      if (!overlay.isConnected) return;
      overlay.remove();
      screen.inert = wasInert;
      dismiss = null;
      const focusTarget = previousFocus?.isConnected ? previousFocus : screen.querySelector('#modal-cancel');
      focusTarget?.focus({ preventScroll: true });
    }
    closeButton.onclick = close;
    overlay.onkeydown = event => {
      if (event.key === 'Escape') { event.preventDefault(); close(); }
      if (event.key === 'Tab') { event.preventDefault(); closeButton.focus(); }
    };
    dismiss = close;
    closeButton.focus({ preventScroll: true });
  }

  window.GoatNotice = { show };
})();
