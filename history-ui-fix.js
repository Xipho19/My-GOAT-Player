(function () {
  'use strict';

  function scrollFeed(feed) {
    if (!feed) return;
    requestAnimationFrame(() => { feed.scrollTop = feed.scrollHeight; });
  }

  function decorateButtons() {
    document.querySelectorAll('button').forEach((button) => {
      const text = button.textContent.replace(/\s+/g, '');
      if (text.includes('保存我的球员')) button.classList.add('save-player-button');
      if (text.includes('锁定10项') || text.includes('锁定10项属性')) {
        button.classList.add('finish-build-button');
        button.textContent = '完成构建';
      }
      if (text.includes('导入我的球员')) button.classList.add('import-player-button');
    });
  }

  function normalizeLiveScreen(screen) {
    decorateButtons();
    const feed = screen.querySelector('.live-feed');
    const actions = screen.querySelector('.live-actions');
    if (!feed) return;

    screen.querySelector('.live-player-bar')?.remove();
    const note = screen.querySelector('.live-note');
    if (note && note.parentElement !== feed) {
      note.classList.add('live-event', 'live-summary');
      feed.insertBefore(note, feed.firstChild);
    }
    screen.querySelector('.live-playback')?.remove();
    const continueButton = screen.querySelector('#live-continue');
    if (continueButton) {
      continueButton.hidden = true;
      if (!continueButton.dataset.autoAdvanced) {
        continueButton.dataset.autoAdvanced = '1';
        setTimeout(() => {
          if (document.body.contains(continueButton)) continueButton.click();
        }, 0);
      }
    }

    if (actions) {
      const choice = actions.querySelector('.live-choice');
      if (choice && choice.parentElement !== feed) {
        feed.appendChild(choice);
        scrollFeed(feed);
      }
      if (!choice && actions.parentElement) actions.remove();
    }
    scrollFeed(feed);
  }

  document.addEventListener('click', (event) => {
    const button = event.target.closest('.live-choice:not(.is-complete) [data-choice]');
    if (!button) return;
    const source = button.closest('.live-choice');
    const screen = button.closest('.history-game-screen');
    const feed = screen?.querySelector('.live-feed');
    if (!source || !feed) return;
    source.remove();
    scrollFeed(feed);
  }, true);

  const observer = new MutationObserver(() => {
    decorateButtons();
    document.querySelectorAll('.history-game-screen').forEach(normalizeLiveScreen);
  });
  observer.observe(document.body, { childList: true, subtree: true });
  normalizeLiveScreen(document.querySelector('.history-game-screen') || document.body);
})();
