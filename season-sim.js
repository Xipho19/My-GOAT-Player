/* Regular-season standings and playoff bracket simulation.
   Uses the CSV player pool and the canonical team name without the trailing "队". */
(function (root) {
  'use strict';

  const TEAMS = [
    { id: 'ATL', name: '老鹰', displayName: '老鹰队', conference: 'East', division: 'Southeast', logo: 'assets/logos/hawks.png', color: '#e03a3e' },
    { id: 'BOS', name: '凯尔特人', displayName: '凯尔特人', conference: 'East', division: 'Atlantic', logo: 'assets/logos/celtics.png', color: '#007a33' },
    { id: 'BKN', name: '篮网', displayName: '篮网队', conference: 'East', division: 'Atlantic', logo: 'assets/logos/nets.png', color: '#111827' },
    { id: 'CHA', name: '黄蜂', displayName: '黄蜂队', conference: 'East', division: 'Southeast', logo: 'assets/logos/hornets.png', color: '#1d1160' },
    { id: 'CHI', name: '公牛', displayName: '公牛队', conference: 'East', division: 'Central', logo: 'assets/logos/bulls.png', color: '#ce1141' },
    { id: 'CLE', name: '骑士', displayName: '骑士队', conference: 'East', division: 'Central', logo: 'assets/logos/cavaliers.png', color: '#860038' },
    { id: 'DET', name: '活塞', displayName: '活塞队', conference: 'East', division: 'Central', logo: 'assets/logos/pistons.png', color: '#c8102e' },
    { id: 'IND', name: '步行者', displayName: '步行者队', conference: 'East', division: 'Central', logo: 'assets/logos/pacers.png', color: '#002d62' },
    { id: 'MIA', name: '热火', displayName: '热火队', conference: 'East', division: 'Southeast', logo: 'assets/logos/heat.png', color: '#98002e' },
    { id: 'MIL', name: '雄鹿', displayName: '雄鹿队', conference: 'East', division: 'Central', logo: 'assets/logos/bucks.png', color: '#00471b' },
    { id: 'NYK', name: '尼克斯', displayName: '尼克斯队', conference: 'East', division: 'Atlantic', logo: 'assets/logos/knicks.png', color: '#006bb6' },
    { id: 'ORL', name: '魔术', displayName: '魔术队', conference: 'East', division: 'Southeast', logo: 'assets/logos/magic.png', color: '#0077c0' },
    { id: 'PHI', name: '76人', displayName: '76人队', conference: 'East', division: 'Atlantic', logo: 'assets/logos/76ers.png', color: '#006bb6' },
    { id: 'TOR', name: '猛龙', displayName: '猛龙队', conference: 'East', division: 'Atlantic', logo: 'assets/logos/raptors.png', color: '#ce1141' },
    { id: 'WAS', name: '奇才', displayName: '奇才队', conference: 'East', division: 'Southeast', logo: 'assets/logos/wizards.png', color: '#002b5c' },
    { id: 'DAL', name: '独行侠', displayName: '独行侠队', conference: 'West', division: 'Southwest', logo: 'assets/logos/mavericks.png', color: '#00538c' },
    { id: 'DEN', name: '掘金', displayName: '掘金队', conference: 'West', division: 'Northwest', logo: 'assets/logos/nuggets.png', color: '#0e2240' },
    { id: 'GSW', name: '勇士', displayName: '勇士队', conference: 'West', division: 'Pacific', logo: 'assets/logos/warriors.png', color: '#1d428a' },
    { id: 'HOU', name: '火箭', displayName: '火箭队', conference: 'West', division: 'Southwest', logo: 'assets/logos/rockets.png', color: '#ce1141' },
    { id: 'LAC', name: '快船', displayName: '快船队', conference: 'West', division: 'Pacific', logo: 'assets/logos/clippers.png', color: '#c8102e' },
    { id: 'LAL', name: '湖人', displayName: '湖人队', conference: 'West', division: 'Pacific', logo: 'assets/logos/lakers.png', color: '#552583' },
    { id: 'MEM', name: '灰熊', displayName: '灰熊队', conference: 'West', division: 'Southwest', logo: 'assets/logos/grizzlies.png', color: '#5d76a9' },
    { id: 'MIN', name: '森林狼', displayName: '森林狼队', conference: 'West', division: 'Northwest', logo: 'assets/logos/timberwolves.png', color: '#0c2340' },
    { id: 'NOP', name: '鹈鹕', displayName: '鹈鹕队', conference: 'West', division: 'Southwest', logo: 'assets/logos/pelicans.png', color: '#0c2340' },
    { id: 'OKC', name: '雷霆', displayName: '雷霆队', conference: 'West', division: 'Northwest', logo: 'assets/logos/thunder.png', color: '#007ac1' },
    { id: 'PHX', name: '太阳', displayName: '太阳队', conference: 'West', division: 'Pacific', logo: 'assets/logos/suns.png', color: '#1d1160' },
    { id: 'POR', name: '开拓者', displayName: '开拓者队', conference: 'West', division: 'Northwest', logo: 'assets/logos/trail-blazers.png', color: '#e03a3e' },
    { id: 'SAC', name: '国王', displayName: '国王队', conference: 'West', division: 'Pacific', logo: 'assets/logos/kings.png', color: '#5a2d81' },
    { id: 'SAS', name: '马刺', displayName: '马刺队', conference: 'West', division: 'Southwest', logo: 'assets/logos/spurs.png', color: '#c4ced4' },
    { id: 'UTA', name: '爵士', displayName: '爵士队', conference: 'West', division: 'Northwest', logo: 'assets/logos/jazz.png', color: '#002b5c' }
  ];

  const TEAM_BY_NAME = TEAMS.reduce((map, team) => {
    map[team.name] = team;
    return map;
  }, Object.create(null));

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const average = values => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
  const num = value => {
    const match = String(value ?? '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
    return match ? Number(match[0]) : null;
  };

  function normalizeTeamName(value) {
    const name = String(value ?? '').trim().replace(/\s+/g, '');
    if (!name || name === '自由球员') return '';
    if (name === '凯尔特人队') return '凯尔特人';
    if (name === '76人队') return '76人';
    return name.replace(/队$/, '');
  }

  function teamByName(value) {
    return TEAM_BY_NAME[normalizeTeamName(value)] || null;
  }

  function teamNames() {
    return TEAMS.map(team => team.name);
  }

  function createRng(seed) {
    let state = (Number(seed) || 1) >>> 0;
    return function random() {
      state = (state + 0x6D2B79F5) >>> 0;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
  }

  function normal(rng) {
    let u = 0;
    let v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  function rosterFor(teamName, players) {
    const target = normalizeTeamName(teamName);
    return (players || []).filter(player => normalizeTeamName(player.team) === target);
  }

  function topAverage(players, count) {
    const values = (players || [])
      .map(player => num(player['能力']))
      .filter(value => value !== null)
      .sort((a, b) => b - a)
      .slice(0, count);
    return values.length ? average(values) : 75;
  }

  function estimatedPpg(rating) {
    return clamp(2.2 + (Number(rating) - 60) * 0.68, 3, 29);
  }

  function teamStrengthFor(teamName, players, userTeam, userLevel) {
    const team = teamByName(teamName);
    const target = team ? team.name : normalizeTeamName(teamName);
    const roster = rosterFor(target, players);
    const base = topAverage(roster, 8);
    const isUserTeam = target && target === normalizeTeamName(userTeam);
    // 用户球员不是简单 +impact，而是替换掉球队一个轮换位置：
    // 70% 看队友/阵容底子，30% 看用户球员自身赛季总评。
    const strength = isUserTeam
      ? base * 0.70 + clamp(Number(userLevel) || 75, 45, 99) * 0.30
      : base;
    return {
      base: Number(base.toFixed(2)),
      impact: Number((strength - base).toFixed(2)),
      strength: Number(strength.toFixed(2)),
      rosterSize: roster.length
    };
  }

  function compareStanding(a, b) {
    return (b.wins - a.wins)
      || (b.pointDiff - a.pointDiff)
      || (b.strength - a.strength)
      || a.id.localeCompare(b.id);
  }

  function balanceWins(rows, totalWins, rng) {
    let difference = totalWins - rows.reduce((sum, row) => sum + row.wins, 0);
    let guard = 0;
    while (difference !== 0 && guard < 10000) {
      const index = Math.floor(rng() * rows.length);
      const step = difference > 0 ? 1 : -1;
      const next = rows[index].wins + step;
      if (next >= 10 && next <= 72) {
        rows[index].wins = next;
        difference -= step;
      }
      guard += 1;
    }
    rows.forEach(row => { row.losses = 82 - row.wins; });
  }

  function buildStandings(options) {
    const players = options.players || [];
    const userTeam = normalizeTeamName(options.userTeam);
    const userLevel = Number(options.userLevel) || 75;
    const rng = createRng(options.seed);
    const rows = TEAMS.map(team => {
      const rating = teamStrengthFor(team.name, players, userTeam, userLevel);
      return {
        ...team,
        baseStrength: rating.base,
        userImpact: rating.impact,
        strength: rating.strength,
        rosterSize: rating.rosterSize,
        wins: 41,
        losses: 41,
        pointDiff: 0,
        expectedWins: 41,
        conferenceRank: 0,
        seed: null,
        conferenceLabel: team.conference === 'East' ? '东部' : '西部'
      };
    });
    const leagueAvg = average(rows.map(row => row.strength));

    rows.forEach(row => {
      row.expectedWins = 41 + (row.strength - leagueAvg) * 4.0;
      row.wins = clamp(Math.round(row.expectedWins + normal(rng) * 4.5), 10, 72);
      row.pointDiff = Math.round((row.strength - leagueAvg) * 8 + (row.wins - 41) * 2 + normal(rng) * 3);
    });
    // Every team plays 82 games, so the league has 30 * 82 / 2 = 1230 wins.
    balanceWins(rows, TEAMS.length * 41, rng);
    rows.forEach(row => {
      row.pointDiff = Math.round((row.strength - leagueAvg) * 8 + (row.wins - 41) * 2);
    });

    ['East', 'West'].forEach(conference => {
      rows
        .filter(row => row.conference === conference)
        .sort(compareStanding)
        .forEach((row, index) => {
          row.conferenceRank = index + 1;
          row.seed = index < 8 ? index + 1 : null;
        });
    });

    return { teams: rows, leagueAvg: Number(leagueAvg.toFixed(2)) };
  }

  function simulateSeries(high, low, rng, userTeam, userBoost) {
    // 2-2-1-1-1: the better seed hosts games 1, 2, 5 and 7.
    const homePattern = [0, 0, 1, 1, 0, 1, 0];
    let highWins = 0;
    let lowWins = 0;
    const games = [];
    const userTarget = userTeam ? normalizeTeamName(userTeam) : '';
    const boost = Number(userBoost) || 0;

    for (let gameIndex = 0; gameIndex < 7 && highWins < 4 && lowWins < 4; gameIndex += 1) {
      const highHome = homePattern[gameIndex] === 0;
      const home = highHome ? high : low;
      const away = highHome ? low : high;
      const diff = home.strength - away.strength + 2.0;
      // 季后赛战术只修正用户球队参与的比赛，其他系列赛保持原平衡。
      const homeBoost = userTarget
        ? (normalizeTeamName(home.name) === userTarget ? boost : normalizeTeamName(away.name) === userTarget ? -boost : 0)
        : 0;
      const homeChance = clamp(0.5 + diff * 0.06 + homeBoost, 0.20, 0.82);
      const homeWon = rng() < homeChance;
      let homeScore = Math.round(102 + (home.strength - 78) * 0.9 + 2 + (rng() * 10 - 5));
      let awayScore = Math.round(102 + (away.strength - 78) * 0.9 - 2 + (rng() * 10 - 5));
      if (homeWon && homeScore <= awayScore) homeScore = awayScore + 1;
      if (!homeWon && awayScore <= homeScore) awayScore = homeScore + 1;
      const winner = homeWon ? home : away;
      if (winner === high) highWins += 1;
      else lowWins += 1;
      games.push({
        game: gameIndex + 1,
        home: home.name,
        away: away.name,
        homeScore,
        awayScore,
        winner: winner.name
      });
    }

    return {
      high,
      low,
      highWins,
      lowWins,
      winner: highWins === 4 ? high : low,
      loser: highWins === 4 ? low : high,
      games
    };
  }

  function seriesForUser(series, userTeam, round) {
    const isHigh = series.high.name === userTeam;
    if (!isHigh && series.low.name !== userTeam) return null;
    const wins = isHigh ? series.highWins : series.lowWins;
    const losses = isHigh ? series.lowWins : series.highWins;
    const opponent = isHigh ? series.low : series.high;
    return {
      round,
      opponent: opponent.name,
      opponentDisplayName: opponent.displayName,
      opponentSeed: opponent.seed,
      wins,
      losses,
      won: wins === 4
    };
  }

  function simulatePlayoffs(standings, userTeam, seed, userBoost) {
    const rng = createRng((Number(seed) || 1) ^ 0x85EBCA6B);
    const target = normalizeTeamName(userTeam);
    const userStanding = standings.find(row => row.name === target) || null;
    const rounds = [];
    const conferenceWinners = {};
    const boost = Number(userBoost) || 0;

    ['East', 'West'].forEach(conference => {
      const seeds = standings
        .filter(row => row.conference === conference && row.seed)
        .sort((a, b) => a.seed - b.seed);
      const firstRoundPairs = [[0, 7], [3, 4], [2, 5], [1, 6]];
      const firstRound = firstRoundPairs.map(([highIndex, lowIndex]) => simulateSeries(seeds[highIndex], seeds[lowIndex], rng, target, boost));
      const secondRound = [
        simulateSeries(firstRound[0].winner, firstRound[1].winner, rng, target, boost),
        simulateSeries(firstRound[2].winner, firstRound[3].winner, rng, target, boost)
      ];
      const conferenceFinal = simulateSeries(secondRound[0].winner, secondRound[1].winner, rng, target, boost);
      conferenceWinners[conference] = conferenceFinal.winner;
      rounds.push({ conference, round: '第一轮', series: firstRound });
      rounds.push({ conference, round: '第二轮', series: secondRound });
      rounds.push({ conference, round: '分区决赛', series: [conferenceFinal] });
    });

    const finalsHigh = conferenceWinners.East.wins >= conferenceWinners.West.wins ? conferenceWinners.East : conferenceWinners.West;
    const finalsLow = finalsHigh === conferenceWinners.East ? conferenceWinners.West : conferenceWinners.East;
    const finals = simulateSeries(finalsHigh, finalsLow, rng, target, boost);
    rounds.push({ conference: 'Finals', round: '总决赛', series: [finals] });
    const champion = finals.winner;

    const userPath = [];
    const roundOrder = ['第一轮', '第二轮', '分区决赛', '总决赛'];
    if (userStanding && userStanding.seed) {
      roundOrder.forEach(round => {
        const roundGroup = rounds.find(item => item.round === round && (round === '总决赛' || item.conference === userStanding.conference));
        if (!roundGroup) return;
        roundGroup.series.forEach(series => {
          const path = seriesForUser(series, target, round);
          if (path) userPath.push(path);
        });
      });
    }

    let roundReached = '未进季后赛';
    if (userStanding && userStanding.seed) {
      roundReached = '第一轮';
      for (const round of roundOrder) {
        const path = userPath.find(item => item.round === round);
        if (!path) break;
        if (!path.won) {
          roundReached = round;
          break;
        }
        roundReached = round === '总决赛' ? '总冠军' : roundOrder[roundOrder.indexOf(round) + 1];
      }
    }

    const user = {
      team: target,
      conference: userStanding ? userStanding.conference : (teamByName(target)?.conference || null),
      conferenceLabel: userStanding ? userStanding.conferenceLabel : (teamByName(target)?.conference === 'East' ? '东部' : teamByName(target)?.conference === 'West' ? '西部' : ''),
      seed: userStanding ? userStanding.seed : null,
      conferenceRank: userStanding ? userStanding.conferenceRank : null,
      roundReached,
      series: userPath,
      champion: champion.name === target
    };

    return { champion, finals, rounds, user };
  }

  function awardRaces(options) {
    const standings = options.standings || [];
    const players = options.players || [];
    const userTeam = normalizeTeamName(options.userTeam);
    const userStanding = standings.find(row => row.name === userTeam);
    if (!userStanding) return null;
    const season = options.userSeason || {};
    const rng = createRng((Number(options.seed) || 1) ^ 0xC2B2AE35);
    const candidates = [];

    standings.forEach(standing => {
      rosterFor(standing.name, players)
        .sort((a, b) => (num(b['能力']) || 0) - (num(a['能力']) || 0))
        .slice(0, 1)
        .forEach(player => {
          const rating = num(player['能力']) || 70;
          const ppg = Math.max(3, estimatedPpg(rating) + normal(rng) * 2.3);
          const score = rating * 0.40 + ppg * 0.95 + standing.wins * 0.50 + normal(rng) * 8.0;
          const starScore = rating * 0.25 + ppg * 1.20 + standing.wins * 0.35 + normal(rng) * 3.5;
          candidates.push({ name: player.name, team: standing.name, rating, ppg, wins: standing.wins, score, starScore, isUser: false });
        });
    });

    const userLevel = Number(season.level) || 70;
    const userPpg = Number(season.ppg) || 0;
    const userScore = userLevel * 0.40
      + userPpg * 0.95
      + userStanding.wins * 0.50
      + normal(rng) * 8.0;
    const userStarScore = userLevel * 0.25
      + userPpg * 1.20
      + userStanding.wins * 0.35
      + normal(rng) * 3.5;
    candidates.push({
      name: season.name || '你的球员',
      team: userTeam,
      rating: userLevel,
      ppg: userPpg,
      wins: userStanding.wins,
      score: userScore,
      starScore: userStarScore,
      isUser: true
    });

    const byScore = candidates.slice().sort((a, b) => b.score - a.score);
    const byStar = candidates.slice().sort((a, b) => b.starScore - a.starScore);
    const byPpg = candidates.slice().sort((a, b) => b.ppg - a.ppg);
    const userRank = list => list.findIndex(item => item.isUser) + 1;
    const mvpRank = userRank(byScore);
    const allNbaRank = userRank(byScore);
    const allStarRank = userRank(byStar);
    const scoringRank = userRank(byPpg);

    return {
      mvp: { won: mvpRank === 1, rank: mvpRank, winner: byScore[0] },
      allNba: { won: allNbaRank <= 12 && userLevel >= 92, rank: allNbaRank },
      allStar: { won: allStarRank <= 24, rank: allStarRank },
      scoring: { won: scoringRank === 1, rank: scoringRank, leaderPpg: byPpg[0].ppg }
    };
  }

  function simulateSeason(options) {
    const standings = buildStandings(options);
    const playoffs = simulatePlayoffs(standings.teams, options.userTeam, options.seed, options.userBoost);
    const target = normalizeTeamName(options.userTeam);
    return {
      standings: standings.teams,
      leagueAvg: standings.leagueAvg,
      userStanding: standings.teams.find(row => row.name === target) || null,
      playoffs
    };
  }

  const api = {
    teams: TEAMS,
    teamNames,
    normalizeTeamName,
    teamByName,
    teamStrengthFor,
    createRng,
    awardRaces,
    buildStandings,
    simulatePlayoffs,
    simulateSeason
  };

  root.SeasonSim = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
