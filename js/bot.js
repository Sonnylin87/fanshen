// 電腦玩家：每次呼叫做「一個」決定。跟電腦玩（ui.js）和平衡模擬（tools/sim.js）共用。
// 只有 p.bot 為 true 的玩家才由這裡決定。
import * as G from './game.js?v=13';
import { STOCKS, LOAN_UNIT, DREAMS } from './cards.js?v=13';

// 回傳 'roll' 表示輪到擲骰（讓畫面播動畫再呼叫 G.roll），'over' 表示結束，其他情況已經做完一個動作
export function botStep(s) {
  if (s.phase === 'over') return 'over';
  const pd = s.pending, p = G.cur(s);
  if (pd) {
    if (pd.type === 'skip') G.ackSkip(s);
    else if (pd.type === 'promote') G.chooseDream(s, Math.floor(Math.random() * DREAMS.length));
    else if (pd.type === 'dream') { if (!G.buyDream(s)) G.passDeal(s); }
    else if (pd.type === 'odeal') { if (!G.buyOuter(s)) G.passDeal(s); }
    else if (pd.type === 'info') G.ackInfo(s);
    else if (pd.type === 'choose') G.chooseDeal(s, p.cash + G.loanRoom(p) * LOAN_UNIT * 0.5 >= 300000 ? 'big' : 'small');
    else if (pd.type === 'deal') {
      const c = G.pendingCard(s);
      if (c.kind === 'stock') {
        // 股票：跌到原價 6 成以下才用現金買（撿便宜）
        const cheap = c.price <= 0.6 * STOCKS[c.sym].price;
        const q = Math.floor(p.cash / c.price);
        if (cheap && q > 0) G.buyStock(s, q, false); else G.passDeal(s);
      } else if (c.cf > 0 && (c.cf * 12 / c.down > 0.24 ? G.canAfford(p, c.down) : p.cash >= c.down)) G.buyDeal(s, true); // 報酬率高就借錢買
      else if (G.active(s).length > 1) G.startAuction(s);
      else G.passDeal(s);
    } else if (pd.type === 'auction') {
      const b = G.auctionBidder(s), c = G.pendingCard(s);
      const val = c.cf > 0 ? Math.min(c.cf * 6, G.maxBid(s, b)) : 0; // 最多出半年的收入當轉讓費
      if (val > pd.high + 1000 && b.cash >= c.down) G.bid(s, pd.high + 1000); else G.passBid(s);
    } else if (pd.type === 'market') {
      botMarket(s);
      G.ackInfo(s);
    }
    return 'act';
  }
  if (s.phase === 'roll') return 'roll';
  // 自由行動：股票翻倍就賣、有閒錢就還信貸，然後結束回合
  for (const a of [...p.assets]) if (a.type === 'stock' && s.prices[a.sym] >= a.avg * 2) G.sellStock(s, a.sym, a.qty);
  if (p.loanUnits && p.cash > p.loanUnits * LOAN_UNIT + 50000) G.repay(s, p.loanUnits);
  G.endTurn(s);
  return 'end';
}

// 市場收購：電腦只替自己的資產決定賣不賣（真人的資產讓真人自己按）
export function botMarket(s) {
  s.pending.offers.forEach((o, i) => { if (!o.sold && s.players[o.pid].bot && o.net > 300000) G.sellOffer(s, i); });
}
