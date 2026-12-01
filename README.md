# 我的GOAT球员

一款以球员构建和生涯模拟为核心的篮球小游戏：从 605 名球员中抽取属性，拼出自己的 GOAT 球员，经历选秀、赛季、合同年、全明星、季后赛和退役，也可以改写历史经典战役。

## 玩法

- **模拟生涯**：抽取并锁定 10 项属性，开始职业生涯。
- **快速生涯**：随机生成一名 OVR 74–86 的球员，一键模拟完整生涯。
- **改写历史**：选择经典战役的败方，用自建球员重打最后一节。
- **我的球员**：保存退役球员，查看属性、巅峰赛季、荣誉墙和完整生涯赛季。
- **每日挑战**：每天一场固定任务，完成可获得连胜记录。
- **赛季系统**：赛季目标、合同年、全明星周末、交易、自由市场、季后赛末节关键回合。
- **排行榜**：生涯总得分榜和总冠军榜。
- **云存档**：在 Lamps 宿主内同步生涯进度、球员存档、解锁状态和每日挑战。

## 运行

项目是纯静态 HTML/JS/CSS，无构建步骤。

```bash
python -m http.server 8000
```

然后打开 `http://127.0.0.1:8000/`。

在普通浏览器中可直接游玩单机内容；云存档、排行榜、激励视频、状态栏安全区等能力需要在 Lamps 宿主中运行。

## 目录

- `index.html`：游戏入口
- `app-v3.js`：球员构建、生涯、比赛与页面逻辑
- `save-features.js`：球员存档、导入与云存档
- `season-sim.js`：赛季、季后赛和奖项模拟
- `assets/lamps/`：Lamps 平台能力桥接
- `data/`：球员数据
- `*-mode.css` / `*.css`：界面样式

## 平台能力

- 游戏进度：`LampsPlatform.saveGameProgress` / `getGameProgress`
- 排行榜：`LampsPlatform.submitLeaderboardScore` / `getLeaderboard`
- 激励视频：`LampsGame.showRewardedVideo`
- 状态栏安全区：`LampsGame.applyStatusBarSafeTop`
