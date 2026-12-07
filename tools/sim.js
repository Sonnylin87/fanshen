// bot 平衡模擬：node tools/sim.js [人數] [局數]
// 印出：每局輪數（中位數、p10、p90）、估計時間、第一次有人晉升的輪數、獲勝方式、各職業勝場
import * as G from '../js/game.js';
import { JOBS, LOAN_UNIT } from '../js/cards.js';
const N = +process.argv[2] || 4, GAMES = +process.argv[3] || 400;
const byJob = {}, byReason = {}; let rounds = [], promoR = [];
for (let g = 0; g < GAMES; g++) {
  const s = G.newGame(Array.from({ length: N }, (_, i) => ({ name: 'P' + i, color: '', avatar: '', jobId: JOBS[(g * N + i) % 8].id })));
  G.startTurn(s);
  let t = 0;
  while (s.phase !== 'over' && t++ < 5000) {
    const pd = s.pending, p = G.cur(s);
    if (pd) {
      if (pd.type === 'skip') G.ackSkip(s);
      else if (pd.type === 'promote') { G.chooseDream(s, Math.floor(Math.random() * 12)); }
      else if (pd.type === 'dream') { if (!G.buyDream(s)) G.passDeal(s); }
      else if (pd.type === 'odeal') { if (!G.buyOuter(s)) G.passDeal(s); }
      else if (pd.type === 'info') G.ackInfo(s);
      else if (pd.type === 'choose') G.chooseDeal(s, p.cash + G.loanRoom(p) * LOAN_UNIT * 0.5 >= 300000 ? 'big' : 'small');
      else if (pd.type === 'deal') {
        const c = G.pendingCard(s);
        if (c.kind === 'stock') {
          const st = c.price <= 0.6 * (await import('../js/cards.js')).STOCKS[c.sym].price;
          const q = Math.floor(p.cash / c.price);
          if (st && q > 0) G.buyStock(s, q, false); else G.passDeal(s);
        } else if (c.cf > 0 && (c.cf * 12 / c.down > 0.24 ? G.canAfford(p, c.down) : p.cash >= c.down)) G.buyDeal(s, true);
        else if (s.players.length > 1) G.startAuction(s); else G.passDeal(s);
      } else if (pd.type === 'auction') {
        const b = G.auctionBidder(s), c = G.pendingCard(s);
        const val = c.cf > 0 ? Math.min(c.cf * 6, G.maxBid(s, b)) : 0;
        if (val > pd.high + 1000 && b.cash >= c.down) G.bid(s, pd.high + 1000); else G.passBid(s);
      } else if (pd.type === 'market') { pd.offers.forEach((o, i) => { if (o.net > 0 && S0(o)) G.sellOffer(s, i); }); G.ackInfo(s); }
    } else if (s.phase === 'roll') { G.roll(s); if (!s.firstPromo && s.players.some((x) => x.ring === 'outer')) s.firstPromo = s.round; }
    else {
      for (const a of [...p.assets]) if (a.type === 'stock' && s.prices[a.sym] >= a.avg * 2) G.sellStock(s, a.sym, a.qty);
      if (p.loanUnits && p.cash > p.loanUnits * LOAN_UNIT + 50000) G.repay(s, p.loanUnits);
      G.endTurn(s);
    }
  }
  function S0(o) { return o.net > 300000; }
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
