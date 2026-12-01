(function () {
  'use strict';

  const config = {
    timing: { headerStep: 300, firstLine: 1200, short: 800, long: 1500, turn: 2000, fade: 550, card: 650, confettiMin: 2000, confetti: 3000 },
    confettiCount: 20,
    cardLabel: '改写历史',
    buttonLabel: '开始你的征程 →',
    playingHint: '点击任意位置，跳过动画',
    readyHint: '点击任意位置，开始你的征程',
    stories: [
      {
        year: '2011-12', eyebrow: '总决赛 · 2012年6月', title: '青春风暴', subtitle: '俄克拉荷马雷霆',
        lines: [
          ['凯文·杜兰特 · 23岁', 'short', 'data'],
          ['拉塞尔·威斯布鲁克 · 23岁', 'short', 'data'],
          ['詹姆斯·哈登 · 22岁', 'short', 'data'],
          ['赛尔吉·伊巴卡 · 22岁', 'short', 'data'],
          ['年轻的四少在总决赛先拔头筹，', 'long'],
          ['让整个联盟见识到了青春风暴的威力。', 'long'],
          ['却被老辣的热火三巨头连扳四局', 'turn', 'turn'],
          ['输掉了人生第一次总决赛之旅。', 'long'],
          ['休赛期哈登被交易至休斯顿，', 'turn', 'turn'],
          ['四少变成三少，再变成后来的双少。', 'long']
        ],
        invitation: '这一次，你能带领雷霆夺冠吗？'
      },
      {
        year: '2015-16', eyebrow: '总决赛 · 2016年6月', title: '73胜的遗憾', subtitle: '金州勇士',
        lines: [
          ['常规赛 73胜9负', 'short', 'data'],
          ['打破公牛保持了20年的纪录', 'long'],
          ['库里全票当选常规赛最有价值球员', 'long'],
          ['总决赛 3比1领先', 'short', 'data'],
          ['只差一场就能捧起奥布莱恩杯', 'long'],
          ['格林被禁赛一场', 'turn', 'turn'],
          ['博古特膝盖重伤赛季报销', 'turn', 'turn'],
          ['历史上第一次总决赛1比3落后还能翻盘的球队', 'long'],
          ['是对面的克利夫兰骑士', 'turn', 'turn'],
          ['73胜9负 最终却成了"总亚军"的代名词', 'turn', 'turn']
        ],
        invitation: '这一次，你能守住那个3比1的优势吗？'
      },
      {
        year: '2017-18', eyebrow: '总决赛 · 2018年6月', title: '最后4.7秒', subtitle: '克利夫兰骑士',
        lines: [
          ['欧文夏天被交易离队', 'long'],
          ['勒布朗单核扛着整支球队', 'long'],
          ['东部决赛抢七打满48分钟才过关', 'long'],
          ['总决赛第一场 勒布朗狂砍51分', 'long', 'data'],
          ['最后4.7秒 乔治·希尔罚球不中', 'turn', 'turn'],
          ['J.R.·史密斯抢到进攻篮板', 'long'],
          ['却以为球队领先，慢悠悠运球跑出了三分线外', 'turn', 'turn'],
          ['比赛进了加时', 'short'],
          ['骑士耗尽了最后一口气', 'long'],
          ['然后被横扫出局', 'turn', 'turn'],
          ['那个夏天，勒布朗走了', 'long'],
          ['这座城市又一次失去了希望', 'long']
        ],
        invitation: '这一次，你能改写历史吗？'
      },
      {
        year: '2024-25', eyebrow: '总决赛 · 2025年6月', title: '抢七第一节的崩塌', subtitle: '印第安纳步行者',
        lines: [
          ['泰雷斯·哈利伯顿 25岁', 'short', 'data'],
          ['职业生涯第一次站在总决赛地板上', 'long'],
          ['他是带着小腿伤势硬撑完整个系列赛的', 'long'],
          ['和雷霆大战七场', 'short'],
          ['每一场都拼到了最后一刻', 'long'],
          ['抢七第一节', 'turn', 'turn'],
          ['哈利伯顿无对抗倒地', 'long'],
          ['右跟腱断裂，只打了7分钟就离场', 'turn', 'turn'],
          ['没有了核心的步行者', 'long'],
          ['第三节被一波带走', 'turn', 'turn'],
          ['不仅输掉了总冠军', 'long'],
          ['还赔上了整整一个赛季', 'long']
        ],
        invitation: '这一次，你能带领步行者登顶吗？'
      },
      {
        year: '2021-ECSF-BKN-MIL', eyebrow: '东部半决赛 G7 · 2021年6月', title: '踩线的最后一投', subtitle: '布鲁克林篮网',
        lines: [
          ['凯文·杜兰特打满53分钟', 'short', 'data'],
          ['砍下48分，把球队扛在肩上', 'long'],
          ['哈登拖着一条腿筋出战', 'long'],
          ['欧文穿着保护靴坐在场边', 'turn', 'turn'],
          ['常规时间最后1秒', 'turn', 'turn'],
          ['杜兰特转身跳投命中，比分定格在109平', 'long'],
          ['但回放显示，他的脚尖踩在三分线上', 'turn', 'turn'],
          ['加时赛，雄鹿连拿6分', 'short'],
          ['篮网只得到2分', 'short'],
          ['三巨头的第一年，止步东部半决赛', 'long']
        ],
        invitation: '这一次，你能让布鲁克林走到最后吗？'
      },
      {
        year: '2021-ECSF-PHI-ATL', eyebrow: '东部半决赛 G7 · 2021年6月', title: '相信过程的终点', subtitle: '费城76人',
        lines: [
          ['76人是东部第一', 'short', 'data'],
          ['恩比德带伤出战，砍下31分', 'long'],
          ['老鹰只是一支年轻的第五种子', 'long'],
          ['抢七夜，费城主场', 'turn', 'turn'],
          ['本·西蒙斯全场只出手4次', 'turn', 'turn'],
          ['最后时刻，他面对空篮选择传球', 'turn', 'turn'],
          ['终场哨响，76人输掉了系列赛', 'long'],
          ['里弗斯的球队又一次倒在抢七', 'turn', 'turn'],
          ['“相信过程”在嘘声中结束', 'long']
        ],
        invitation: '这一次，你能让费城跨过这道坎吗？'
      },
      {
        year: '2023-REG-LAL-BOS', eyebrow: '常规赛 · 2023年1月', title: '没有响的哨声', subtitle: '洛杉矶湖人',
        lines: [
          ['2023年1月28日，波士顿', 'short', 'data'],
          ['詹姆斯砍下41分', 'short', 'data'],
          ['湖人在最后时刻把比赛拖入决胜回合', 'long'],
          ['常规时间最后一攻', 'turn', 'turn'],
          ['詹姆斯突破上篮，塔图姆的手打在他的手臂上', 'long'],
          ['哨声没有响', 'turn', 'turn'],
          ['詹姆斯跪在地板上，双手抱头', 'long'],
          ['比赛进入加时，湖人121-125输掉', 'long'],
          ['赛后裁判报告承认：这是一次漏判', 'turn', 'turn'],
          ['但比分已经无法更改', 'long']
        ],
        invitation: '这一次，你能让那个哨声响起来吗？'
      },
      {
        year: '2022-ECF-MIA-BOS', eyebrow: '东部决赛 G7 · 2022年5月', title: '巴特勒的三分', subtitle: '迈阿密热火',
        lines: [
          ['热火在主场把东部决赛拖进抢七', 'short', 'data'],
          ['巴特勒砍下35分，阿德巴约25分', 'long'],
          ['对面是塔图姆、布朗和斯玛特', 'long'],
          ['最后16秒，热火落后2分', 'turn', 'turn'],
          ['巴特勒持球推进，选择干拔三分', 'turn', 'turn'],
          ['球弹框而出', 'short'],
          ['凯尔特人抢下篮板，100-96', 'long'],
          ['热火的总决赛之门关上了', 'turn', 'turn'],
          ['巴特勒站在中场，久久没有离开', 'long']
        ],
        invitation: '这一次，最后一攻会由谁来执行？'
      },
      {
        year: '2022-WCSF-PHX-DAL', eyebrow: '西部半决赛 G7 · 2022年5月', title: '64胜的沉默', subtitle: '菲尼克斯太阳',
        lines: [
          ['太阳是联盟第一，64胜18负', 'short', 'data'],
          ['主场抢七，所有人都以为他们会进西决', 'long'],
          ['半场结束，独行侠57-27领先30分', 'turn', 'turn'],
          ['东契奇35分，布伦森24分', 'long', 'data'],
          ['丁威迪替补砍下30分', 'short', 'data'],
          ['布克11分，保罗10分', 'turn', 'turn'],
          ['第三节，分差继续扩大', 'long'],
          ['主场球迷提前离场', 'turn', 'turn'],
          ['终场123-90，联盟第一轰然倒下', 'long'],
          ['凤凰城的那个夏天，安静得可怕', 'long']
        ],
        invitation: '这一次，你能让64胜的太阳避免崩塌吗？'
      }
    ]
  };

  function mount(container, year, onContinue) {
    const story = config.stories.find(item => item.year === year);
    if (!story) throw new Error(`Missing history intro: ${year}`);
    const root = document.createElement('section');
    root.className = 'history-intro';
    root.tabIndex = 0;
    root.setAttribute('aria-label', `${story.title}，点击跳过动画，再次点击继续`);
    root.style.setProperty('--intro-fade', `${config.timing.fade}ms`);
    root.style.setProperty('--intro-card-duration', `${config.timing.card}ms`);
    const timers = new Set();
    let active = true;
    let ready = false;
    let celebrated = false;
    const schedule = (callback, delay) => {
      const timer = setTimeout(() => { timers.delete(timer); if (active) callback(); }, delay);
      timers.add(timer);
    };
    const revealText = (parent, tag, className, text, delay) => {
      const element = document.createElement(tag);
      element.className = `intro-reveal ${className}`;
      element.textContent = text;
      element.style.animationDelay = `${delay}ms`;
      parent.appendChild(element);
      return element;
    };
    const header = document.createElement('header');
    root.appendChild(header);
    revealText(header, 'p', 'intro-eyebrow', story.eyebrow, 0);
    revealText(header, 'h1', 'intro-title', story.title, config.timing.headerStep);
    revealText(header, 'p', 'intro-subtitle', story.subtitle, config.timing.headerStep * 2);
    const script = document.createElement('div');
    script.className = 'intro-script';
    root.appendChild(script);
    let delay = config.timing.firstLine;
    story.lines.forEach(([text, pace, emphasis]) => {
      revealText(script, 'p', `intro-line${emphasis ? ` intro-${emphasis}` : ''}`, text, delay);
      delay += config.timing[pace];
    });
    const card = document.createElement('div');
    card.className = 'intro-card';
    card.style.animationDelay = `${delay}ms`;
    revealText(card, 'p', 'intro-card-label', config.cardLabel, delay);
    revealText(card, 'h2', 'intro-invitation', story.invitation, delay);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'intro-continue';
    button.textContent = config.buttonLabel;
    button.disabled = true;
    card.appendChild(button);
    root.appendChild(card);
    const hint = document.createElement('p');
    hint.className = 'intro-hint';
    hint.textContent = config.playingHint;
    root.appendChild(hint);
    const confetti = document.createElement('div');
    confetti.className = 'intro-confetti';
    confetti.setAttribute('aria-hidden', 'true');
    root.appendChild(confetti);

    function celebrate() {
      if (celebrated) { schedule(() => confetti.replaceChildren(), config.timing.confetti); return; }
      celebrated = true;
      for (let i = 0; i < config.confettiCount; i += 1) {
        const particle = document.createElement('span');
        particle.className = `intro-particle${i % 3 === 0 ? ' is-round' : ''}`;
        particle.style.left = `${5 + Math.random() * 90}%`;
        particle.style.backgroundColor = ['#f97316', '#2563eb', '#1e3a8a', '#e5e7eb'][i % 4];
        particle.style.setProperty('--drift', `${Math.random() * 80 - 40}px`);
        particle.style.setProperty('--spin', `${Math.random() * 720 - 360}deg`);
        particle.style.animationDuration = `${config.timing.confettiMin + Math.random() * (config.timing.confetti - config.timing.confettiMin)}ms`;
        confetti.appendChild(particle);
      }
      schedule(() => confetti.replaceChildren(), config.timing.confetti);
    }
    function finish() {
      ready = true;
      button.disabled = false;
      hint.textContent = config.readyHint;
      root.setAttribute('aria-label', `${story.title}，点击继续`);
    }
    function clearPending() { timers.forEach(clearTimeout); timers.clear(); }
    function cleanup() {
      if (!active) return;
      active = false;
      clearPending();
      root.removeEventListener('click', activate);
      root.removeEventListener('keydown', keyboardActivate);
      confetti.replaceChildren();
    }
    function activate() {
      if (!active) return;
      if (!ready) {
        clearPending();
        root.classList.add('intro-revealed');
        finish();
        celebrate();
        return;
      }
      cleanup();
      onContinue();
    }
    function keyboardActivate(event) {
      // Native buttons already turn Enter/Space into a click.
      if (event.target !== root || (event.key !== 'Enter' && event.key !== ' ')) return;
      event.preventDefault();
      activate();
    }
    root.addEventListener('click', activate);
    root.addEventListener('keydown', keyboardActivate);
    container.replaceChildren(root);
    container.scrollTop = 0;
    schedule(celebrate, delay);
    schedule(finish, delay + config.timing.card);
    root.focus({ preventScroll: true });
    return cleanup;
  }

  window.HistoryIntro = { config, mount };
})();
