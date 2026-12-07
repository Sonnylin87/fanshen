// bot 平衡模擬：node tools/sim.js [人數] [局數]
// 印出：每局輪數（中位數、p10、p90）、估計時間、第一次有人晉升的輪數、獲勝方式、各職業勝場
import * as G from '../js/game.js';
import { JOBS } from '../js/cards.js';
import { botStep } from '../js/bot.js';
const N = +process.argv[2] || 4, GAMES = +process.argv[3] || 400;
const byJob = {}, byReason = {}; let rounds = [], promoR = [];
for (let g = 0; g < GAMES; g++) {
  const s = G.newGame(Array.from({ length: N }, (_, i) => ({ name: 'P' + i, bot: true, color: '', avatar: '', jobId: JOBS[(g * N + i) % 8].id })));
  G.startTurn(s);
  let t = 0;
  while (s.phase !== 'over' && t++ < 5000) {
    if (botStep(s) === 'roll') { G.roll(s); if (!s.firstPromo && s.players.some((x) => x.ring === 'outer')) s.firstPromo = s.round; }
  }
  rounds.push(s.round); byReason[s.overReason] = (byReason[s.overReason] || 0) + 1;
  if (s.firstPromo) promoR.push(s.firstPromo);
  if (s.winner != null) { const j = s.players[s.winner].jobId; byJob[j] = (byJob[j] || 0) + 1; }
}
rounds.sort((a, b) => a - b);
console.log(N + 'p rounds median', rounds[GAMES >> 1], 'p10', rounds[GAMES / 10 | 0], 'p90', rounds[GAMES * 0.9 | 0]);
// 估計時間：每個玩家每回合約 SEC 秒（擲骰動畫 + 看卡片 + 決定）
const SEC = 25, mins = (r) => Math.round((r * N * SEC) / 60);
console.log(`estimated minutes (${SEC}s/turn): median ${mins(rounds[GAMES >> 1])}, p10 ${mins(rounds[GAMES / 10 | 0])}, p90 ${mins(rounds[GAMES * 0.9 | 0])}`);
promoR.sort((a, b) => a - b);
console.log('first promotion median', promoR[promoR.length >> 1], 'reasons', byReason);
console.log('wins by job', byJob);
