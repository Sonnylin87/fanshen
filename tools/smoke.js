// 隨機亂玩，檢查邏輯不會壞掉：node tools/smoke.js
import * as G from '../js/game.js';
import { JOBS } from '../js/cards.js';
let stats = { dream: 0, passive: 0, limit: 0, last: 0, bankrupt: 0, stuck: 0 }, turns = 0, maxTurns = 0;
for (let g = 0; g < 500; g++) {
  const n = 1 + (g % 4);
  const s = G.newGame(Array.from({ length: n }, (_, i) => ({ name: 'P' + i, color: '#000', avatar: 'x', jobId: JOBS[(g + i) % 8].id })), { roundLimit: [0, 0, 15, 20, 30][g % 5] });
  G.startTurn(s);
  let t = 0;
  while (s.phase !== 'over' && t < 3000) {
    t++;
    const pd = s.pending;
    if (pd) {
      if (pd.type === 'skip') G.ackSkip(s);
      else if (pd.type === 'promote') G.chooseDream(s, Math.floor(Math.random() * 12));
      else if (pd.type === 'dream') { if (Math.random() < 0.3 || !G.buyDream(s)) G.passDeal(s); }
      else if (pd.type === 'odeal') { if (Math.random() < 0.3 || !G.buyOuter(s)) G.passDeal(s); }
      else if (pd.type === 'info') G.ackInfo(s);
      else if (pd.type === 'choose') G.chooseDeal(s, Math.random() < 0.6 ? 'small' : 'big');
      else if (pd.type === 'deal') {
        const c = G.pendingCard(s), p = G.cur(s);
        if (c.kind === 'stock') { const q = Math.floor(p.cash / c.price); if (q > 0 && Math.random() < 0.5) G.buyStock(s, Math.ceil(q / 2), false); else G.passDeal(s); }
        else if (c.cf > 0 && G.canAfford(p, c.down) && Math.random() < 0.8) G.buyDeal(s, true);
        else if (Math.random() < 0.5 && s.players.length > 1) G.startAuction(s);
        else G.passDeal(s);
      } else if (pd.type === 'auction') {
        const b = G.auctionBidder(s);
        if (Math.random() < 0.5 && G.maxBid(s, b) > pd.high + 1000) G.bid(s, pd.high + 1000); else G.passBid(s);
      } else if (pd.type === 'market') {
        pd.offers.forEach((o, i) => { if (Math.random() < 0.5) G.sellOffer(s, i); });
        G.ackInfo(s);
      } else throw new Error('unknown pending ' + pd.type);
    } else if (s.phase === 'roll') G.roll(s);
    else if (s.phase === 'free') {
      const p = G.cur(s);
      for (const a of p.assets) if (a.type === 'stock' && s.prices[a.sym] > a.avg * 1.5) G.sellStock(s, a.sym, a.qty);
      for (const l of [...p.liabs]) if (p.cash > l.balance * 2) G.payoffLiab(s, l.key);
      G.endTurn(s);
    } else throw new Error('bad phase ' + s.phase);
    for (const p of s.players) if (Number.isNaN(p.cash) || (!p.out && p.cash < 0)) throw new Error('bad cash ' + JSON.stringify(p));
  }
  if (s.phase !== 'over') stats.stuck++; else stats[s.overReason]++;
  turns += s.round; maxTurns = Math.max(maxTurns, s.round);
}
console.log(stats, 'avg rounds', (turns / 500).toFixed(1), 'max', maxTurns);
