/* Shot meter for player-mode shots. Returns timing-zone results only.
 * The actual make/miss roll stays in history-live.js. */
(function (root) {
  'use strict';

  var BANDS = {
    A: { min: 90, max: 99, effective: 40, gold: 8, effectiveStep: .35, goldStep: .12 },
    B: { min: 80, max: 89, effective: 33, gold: 5.5, effectiveStep: .45, goldStep: .10 },
    C: { min: 60, max: 79, effective: 25, gold: 3.5, effectiveStep: .35, goldStep: .06 },
    D: { min: 40, max: 59, effective: 18, gold: 2, effectiveStep: .13, goldStep: .015 }
  };
  var SHOT_MODIFIERS = { three: .85, mid: 1, lay: 1.15, lowpost: 1.15, ft: 1.10 };
  var SPEEDS = { three: 1.25, mid: 1.15, lay: 1, lowpost: 1, ft: .95 };
  var READY_MS = 400;
  var WINDOW_MS = 8000;
  var active = null;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function widths(grade, score, shotType) {
    var band = BANDS[grade] || BANDS.C;
    var value = clamp(Number(score) || band.min, band.min, band.max);
    var effective = band.effective + (value - band.min) * band.effectiveStep;
    var gold = band.gold + (value - band.min) * band.goldStep;
    var modifier = SHOT_MODIFIERS[shotType] || 1;
    return {
      effective: Math.round(effective * modifier * 10) / 10,
      gold: Math.round(gold * modifier * 10) / 10
    };
  }

  function close() {
    var state = active;
    if (!state) return;
    active = null;
    state.running = false;
    cancelAnimationFrame(state.raf);
    clearTimeout(state.advanceTimer);
    if (state.root && state.root.parentNode) state.root.parentNode.removeChild(state.root);
    document.body.classList.remove('shot-meter-open');
    if (state.resolve && !state.resolvedPromise) {
      state.resolvedPromise = true;
      state.resolve({ attempts: state.results });
    }
  }

  function open(options) {
    if (active) close();
    options = options || {};
    return new Promise(function (resolve) {
      var grade = options.grade || 'C';
      var shotType = options.shotType || 'mid';
      var score = Number(options.score);
      if (!Number.isFinite(score)) score = 70;
      var attempts = clamp(Math.round(options.attempts || 1), 1, 2);
      var baseChance = Number(options.baseChance);
      var zone = widths(grade, score, shotType);
      var speed = SPEEDS[shotType] || 1;
      var userTitle = options.title || '出手';
      var labels = Array.isArray(options.labels) ? options.labels : [];

      var rootNode = document.createElement('div');
      rootNode.className = 'shot-meter-backdrop';
      rootNode.innerHTML = '<section class="shot-meter-panel" role="dialog" aria-modal="true" aria-label="投篮条">'
        + '<header class="shot-meter-head"><div><p class="shot-meter-eyebrow">SHOT METER · <span class="shot-meter-attempt">1 / ' + attempts + '</span></p><h2 class="shot-meter-title"></h2></div><span class="shot-meter-grade"></span></header>'
        + '<p class="shot-meter-chance">有效区命中判定 <b></b></p>'
        + '<div class="shot-meter-track"><div class="shot-meter-zone effective"></div><div class="shot-meter-zone gold"></div><div class="shot-meter-pointer"></div></div>'
        + '<div class="shot-meter-meta"><span>有效区 <b class="shot-meter-effective"></b></span><span>金区 <b class="shot-meter-gold"></b></span><span class="shot-meter-pressure"></span></div>'
        + '<div class="shot-meter-legend"><span class="is-blue">有效区 · 按命中率</span><span class="is-gold">金区 · 必进</span><span class="is-red">区外 · 不中</span></div>'
        + '<div class="shot-meter-bottom"><span class="shot-meter-timer">剩余 <b>8.0</b> 秒</span><button type="button" class="shot-meter-fire" disabled>准备</button></div>'
        + '<p class="shot-meter-feedback" aria-live="polite">视线跟随指针，点击“出手”停止。</p>'
        + '</section>';
      document.body.appendChild(rootNode);
      document.body.classList.add('shot-meter-open');

      var panel = rootNode.querySelector('.shot-meter-panel');
      var titleNode = rootNode.querySelector('.shot-meter-title');
      var gradeNode = rootNode.querySelector('.shot-meter-grade');
      var attemptNode = rootNode.querySelector('.shot-meter-attempt');
      var chanceNode = rootNode.querySelector('.shot-meter-chance b');
      var track = rootNode.querySelector('.shot-meter-track');
      var effectiveNode = rootNode.querySelector('.shot-meter-zone.effective');
      var goldNode = rootNode.querySelector('.shot-meter-zone.gold');
      var pointerNode = rootNode.querySelector('.shot-meter-pointer');
      var effectiveLabel = rootNode.querySelector('.shot-meter-effective');
      var goldLabel = rootNode.querySelector('.shot-meter-gold');
      var pressureNode = rootNode.querySelector('.shot-meter-pressure');
      var timerNode = rootNode.querySelector('.shot-meter-timer b');
      var fireNode = rootNode.querySelector('.shot-meter-fire');
      var feedbackNode = rootNode.querySelector('.shot-meter-feedback');

      gradeNode.textContent = grade;
      gradeNode.className = 'shot-meter-grade grade-' + grade.toLowerCase();
      chanceNode.textContent = Number.isFinite(baseChance) ? Math.round(baseChance * 100) + '%' : '--';
      effectiveLabel.textContent = zone.effective.toFixed(1) + '%';
      goldLabel.textContent = zone.gold.toFixed(1) + '%';

      var state = {
        root: rootNode,
        panel: panel,
        resolve: resolve,
        resolvedPromise: false,
        attempts: attempts,
        attempt: 0,
        results: [],
        running: false,
        ready: false,
        resolved: false,
        center: 50,
        position: 50,
        direction: 1,
        startedAt: 0,
        pointerStart: 0,
        lastTime: 0,
        raf: 0,
        advanceTimer: 0
      };
      active = state;

      function setPointer(value) {
        state.position = clamp(value, 0, 100);
        pointerNode.style.left = state.position + '%';
      }

      function layoutZones() {
        effectiveNode.style.left = (state.center - zone.effective / 2) + '%';
        effectiveNode.style.width = zone.effective + '%';
        goldNode.style.left = (state.center - zone.gold / 2) + '%';
        goldNode.style.width = zone.gold + '%';
      }

      function spreadZone() {
        var margin = 6;
        var half = zone.effective / 2;
        var min = half + margin;
        var max = 100 - half - margin;
        state.center = max <= min ? 50 : min + Math.random() * (max - min);
      }

      function feedback(text, tone) {
        feedbackNode.className = 'shot-meter-feedback' + (tone ? ' is-' + tone : '');
        feedbackNode.textContent = text;
      }

      function startAttempt() {
        state.attempt += 1;
        state.running = true;
        state.ready = true;
        state.resolved = false;
        attemptNode.textContent = state.attempt + ' / ' + attempts;
        titleNode.textContent = labels[state.attempt - 1] || userTitle;
        feedback('准备出手…', '');
        timerNode.textContent = '8.0';
        pressureNode.textContent = '';
        pressureNode.className = 'shot-meter-pressure';
        fireNode.disabled = true;
        fireNode.textContent = '准备';
        spreadZone();
        layoutZones();
        state.direction = Math.random() < .5 ? 1 : -1;
        setPointer(state.direction === 1 ? 1 : 99);
        state.startedAt = performance.now();
        state.lastTime = state.startedAt;
        state.raf = requestAnimationFrame(tick);
      }

      function tick(now) {
        if (!state.running || state.resolved) return;
        if (state.ready) {
          if (now - state.startedAt >= READY_MS) {
            state.ready = false;
            state.pointerStart = now;
            state.lastTime = now;
            fireNode.disabled = false;
            fireNode.textContent = '出手';
            feedback('指针已启动，点击“出手”停止。', '');
            fireNode.focus({ preventScroll: true });
          } else {
            state.raf = requestAnimationFrame(tick);
            return;
          }
        }
        var elapsed = (now - state.pointerStart) / 1000;
        var remaining = Math.max(0, WINDOW_MS / 1000 - elapsed);
        var boost = elapsed >= 7 ? 1.8 : elapsed >= 5 ? 1.5 : elapsed >= 3 ? 1.25 : 1;
        timerNode.textContent = remaining.toFixed(1);
        timerNode.parentNode.classList.toggle('is-pressure', boost > 1.2);
        pressureNode.textContent = boost > 1.2 ? '压力上升' : '';
        pressureNode.classList.toggle('is-on', boost > 1.2);
        var dt = Math.min((now - state.lastTime) / 1000, .05);
        state.lastTime = now;
        state.position += state.direction * speed * boost * 100 * dt;
        if (state.position >= 100) {
          state.position = 100;
          state.direction = -1;
        } else if (state.position <= 0) {
          state.position = 0;
          state.direction = 1;
        }
        pointerNode.style.left = state.position + '%';
        if (remaining <= 0) {
          resolveAttempt(true);
          return;
        }
        state.raf = requestAnimationFrame(tick);
      }

      function resolveAttempt(timedOut) {
        if (!state.running || state.resolved) return;
        state.resolved = true;
        state.running = false;
        cancelAnimationFrame(state.raf);
        fireNode.disabled = true;
        var zoneName = 'red';
        if (!timedOut) {
          var offset = Math.abs(state.position - state.center);
          if (offset <= zone.gold / 2) zoneName = 'gold';
          else if (offset <= zone.effective / 2) zoneName = 'green';
        }
        state.results.push({ zone: zoneName, position: state.position, timedOut: !!timedOut });
        panel.classList.add('is-flash-' + zoneName);
        setTimeout(function () { panel.classList.remove('is-flash-' + zoneName); }, 420);
        if (zoneName === 'gold') feedback('金区 · 必进', 'gold');
        else if (zoneName === 'green') feedback('有效区 · 按命中率判定', 'blue');
        else if (timedOut) feedback('8 秒超时 · 不中', 'red');
        else feedback('区外 · 不中', 'red');
        state.advanceTimer = setTimeout(function () {
          if (state.attempt < attempts) {
            startAttempt();
          } else {
            close();
          }
        }, 650);
      }

      function fire() {
        if (!state.running || state.ready || state.resolved) return;
        resolveAttempt(false);
      }

      fireNode.addEventListener('pointerdown', function (event) {
        event.preventDefault();
        fire();
      });
      fireNode.addEventListener('click', function (event) {
        event.preventDefault();
        fire();
      });
      track.addEventListener('pointerdown', function (event) {
        event.preventDefault();
      });

      startAttempt();
    });
  }

  root.GoatShotMeter = { open: open, close: close, widths: widths };
})(window);
