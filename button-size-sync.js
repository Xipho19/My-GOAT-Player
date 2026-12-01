(function () {
  'use strict';

  function matchButton(reference, target) {
    if (!reference || !target) return;
    const style = getComputedStyle(reference);
    const width = reference.offsetWidth;
    const height = reference.offsetHeight;
    if (!width || !height) return;
    target.style.boxSizing = 'border-box';
    target.style.width = `${width}px`;
    target.style.height = `${height}px`;
    target.style.minHeight = `${height}px`;
    target.style.maxWidth = '100%';
    target.style.fontFamily = style.fontFamily;
    target.style.fontSize = style.fontSize;
    target.style.fontWeight = style.fontWeight;
    target.style.lineHeight = '1.2';
    target.style.letterSpacing = style.letterSpacing;
    target.style.padding = '0 11px';
    target.style.borderRadius = style.borderRadius;
    target.style.display = 'flex';
    target.style.alignItems = 'center';
    target.style.justifyContent = 'center';
    target.style.flexShrink = '0';
    target.style.color = '#1e3a5f';
    target.style.textAlign = 'center';
    target.style.textIndent = '0';
    target.style.whiteSpace = 'nowrap';
    target.style.marginLeft = 'auto';
    target.style.marginRight = 'auto';
  }

  function updateButtons() {
    const screen = document.getElementById('game-screen');
    const isStart = !!screen?.querySelector(':scope > .start-screen');
    screen?.classList.toggle('is-start-screen', isStart);
    document.body.classList.toggle('start-screen-locked', isStart);
    matchButton(document.getElementById('rebuild-button'), document.getElementById('matchup-back'));
    const backButton = document.getElementById('career-back');
    const header = backButton?.closest('.career-screen')?.querySelector('.topbar');
    if (!backButton || !header) return;
    if (backButton.textContent !== '返回开始界面') backButton.textContent = '返回开始界面';
    if (backButton.parentElement !== header) header.appendChild(backButton);
    Object.assign(header.style, {
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px'
    });
    Object.assign(backButton.style, {
      boxSizing: 'border-box', display: 'inline-flex', alignItems: 'center',
      justifyContent: 'center', flex: '0 0 108px', width: '108px', maxWidth: '108px',
      height: '34px', minHeight: '34px', margin: '0', padding: '0 8px',
      border: '1px solid #d4dfed', borderRadius: '12px', background: '#fff',
      color: '#1e3a5f', fontFamily: 'inherit', fontSize: '12px', fontWeight: '800',
      lineHeight: '1.2', letterSpacing: '0', textIndent: '0', textAlign: 'center',
      whiteSpace: 'nowrap', overflow: 'visible', cursor: 'pointer',
      boxShadow: '0 3px 8px rgba(30, 58, 95, 0.08)'
    });
  }

  let pending = false;
  function scheduleUpdate() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; updateButtons(); });
  }

  new MutationObserver(scheduleUpdate).observe(document.getElementById('game-screen'), { childList: true, subtree: true });
  window.addEventListener('resize', scheduleUpdate);
  document.fonts?.ready.then(scheduleUpdate);
  scheduleUpdate();
})();
