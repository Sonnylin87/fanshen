// 純遊戲邏輯：不碰 DOM。UI 和電腦玩家（bot.js、tools/sim.js）都呼叫這裡的函式。
import {
  JOBS, STOCKS, SMALL, BIG, DOODAD, MARKET, LIFE, INNER_BOARD,
  LOAN_UNIT, LOAN_PAY, LOAN_CAP_MONTHS, MAX_CHILDREN,
  OUTER_BOARD, OUTER_DEALS, RISKS, DREAMS, OUTER_GOAL, OUTER_RENT,
} from './cards.js?v=13';
import { tx, zh as Z, en as E } from './i18n.js?v=13';

export const DECKS = { small: SMALL, big: BIG, doodad: DOODAD, market: MARKET, life: LIFE, outer: OUTER_DEALS, risk: RISKS };
const UNEMPLOY_CAP = 27470;

// 超過一兆改用科學記號（不然玩太久數字會長到撐爆畫面）
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const fmt = (n) => {
  const sgn = n < 0 ? '-' : '', a = Math.abs(n);
  if (!Number.isFinite(a)) return sgn + 'NT$∞';
  if (a < 1e12) return sgn + 'NT$' + Math.round(a).toLocaleString('en-US');
  const [m, e] = a.toExponential(2).split('e');
  return `${sgn}NT$${m}×10${[...String(+e)].map((d) => SUP[d]).join('')}`;
};
export { fmt };

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const fresh = (deck) => shuffle(DECKS[deck].map((_, i) => i));

// ── 建立新遊戲 ──────────────────────────────────────────
// setups: [{name, color, avatar, jobId}]
export function newGame(setups, opts = {}) {
  const players = setups.map((s, i) => {
    const job = JOBS.find((j) => j.id === s.jobId);
    return {
      id: i, name: s.name, color: s.color, avatar: s.avatar, jobId: job.id, bot: !!s.bot,
      salary: job.salary, tax: job.tax, living: job.living, perChild: job.perChild,
      housing: job.housing ? { ...job.housing } : null,
      liabs: job.liabs.map((l) => ({ ...l })),
      hasCar: job.liabs.some((l) => l.key === 'car'),
      children: 0, married: false, loanUnits: 0,
      cash: job.savings, assets: [], pos: 0, skip: 0, out: false,
      ring: 'inner', dream: null, base: 0,
    };
  });
  const prices = {};
  for (const k in STOCKS) prices[k] = STOCKS[k].price;
  return {
    v: 1, players, cur: 0, round: 1, roundLimit: opts.roundLimit || 0,
    prices, decks: Object.fromEntries(Object.keys(DECKS).map((d) => [d, fresh(d)])),
    phase: 'roll', pending: null, lastRoll: 0, lastDice: [], log: [], winner: null, overReason: null, nextAsset: 1,
    promo: [],
  };
}

// ── 財務計算 ────────────────────────────────────────────
export const cur = (s) => s.players[s.cur];
export const loanPayment = (p) => p.loanUnits * LOAN_PAY;
export const childCost = (p) => p.children * p.perChild;
export function expenses(p) {
  return p.tax + p.living + (p.housing ? p.housing.payment : 0) +
    p.liabs.reduce((a, l) => a + l.payment, 0) + childCost(p) + loanPayment(p);
}
export function assetCf(s, a) {
  return a.type === 'stock' ? STOCKS[a.sym].div * a.qty : a.cf;
}
export const passive = (s, p) => p.assets.reduce((t, a) => t + assetCf(s, a), 0);
export const income = (s, p) => p.salary + passive(s, p);
export const cashflow = (s, p) => income(s, p) - expenses(p);
export const loanCap = (p) => Math.floor((p.salary * LOAN_CAP_MONTHS) / LOAN_UNIT);
export const loanRoom = (p) => (p.ring === 'outer' ? 0 : Math.max(0, loanCap(p) - p.loanUnits));
export const boardOf = (p) => (p.ring === 'outer' ? OUTER_BOARD : INNER_BOARD);
export const outerGoal = (p) => p.base + OUTER_GOAL;
export const score = (s, p) => netWorth(s, p) + passive(s, p) * 12;
export const canAfford = (p, amt) => p.cash + loanRoom(p) * LOAN_UNIT >= amt;
export const unitsNeeded = (p, amt) => Math.max(0, Math.ceil((amt - p.cash) / LOAN_UNIT));
export const isFree = (s, p) => passive(s, p) > expenses(p);
export function netWorth(s, p) {
  let w = p.cash - p.loanUnits * LOAN_UNIT - p.liabs.reduce((a, l) => a + l.balance, 0);
  for (const a of p.assets) w += a.type === 'stock' ? a.qty * s.prices[a.sym] : a.cost - a.mortgage;
  return w;
}
export const active = (s) => s.players.filter((p) => !p.out);

// text 是 {zh, en}（用 tx() 產生）
function log(s, text) {
  s.log.unshift({ r: s.round, text });
  if (s.log.length > 60) s.log.pop();
}

// ── 付錢（不夠就借、再不夠就半價賣、再不夠就破產）──────────
export function pay(s, p, amount, lines = []) {
  if (amount <= 0) return lines;
  if (p.ring === 'outer') { p.cash = Math.max(0, p.cash - amount); return lines; }
  if (p.cash < amount) {
    const units = Math.min(unitsNeeded(p, amount), loanRoom(p));
    if (units > 0) {
      p.loanUnits += units; p.cash += units * LOAN_UNIT;
      lines.push(tx(`現金不夠，自動借信貸 ${fmt(units * LOAN_UNIT)}（每月多繳 ${fmt(units * LOAN_PAY)}）`, `Not enough cash: auto-borrowed ${fmt(units * LOAN_UNIT)} (+${fmt(units * LOAN_PAY)}/month)`));
    }
  }
  if (p.cash < amount) {
    // 半價賣資產：從每月收入最少的開始賣
    const sorted = [...p.assets].sort((a, b) => assetCf(s, a) - assetCf(s, b));
    for (const a of sorted) {
      if (p.cash >= amount) break;
      const value = a.type === 'stock' ? Math.floor(a.qty * s.prices[a.sym] * 0.5) : Math.floor(a.down * 0.5);
      p.cash += value;
      p.assets = p.assets.filter((x) => x !== a);
      lines.push(tx(`被迫半價賣掉「${Z(assetName(a))}」，拿回 ${fmt(value)}`, `Forced to sell "${E(assetName(a))}" at half price for ${fmt(value)}`));
    }
  }
  if (p.cash < amount) {
    bankrupt(s, p, lines);
    return lines;
  }
  p.cash -= amount;
  return lines;
}

function bankrupt(s, p, lines) {
  p.out = true; p.cash = 0; p.assets = [];
  lines.push(tx(`💥 ${p.name} 付不出錢，破產出局了！`, `💥 ${p.name} can't pay and goes bankrupt!`));
  log(s, tx(`💥 ${p.name} 破產出局`, `💥 ${p.name} went bankrupt`));
  const left = active(s);
  if (s.players.length > 1 && left.length === 1) endGame(s, left[0], 'last');
  else if (left.length === 0) endGame(s, null, 'bankrupt');
}

function endGame(s, winner, reason) {
  s.phase = 'over';
  s.winner = winner ? winner.id : null;
  s.overReason = reason;
}

export function assetName(a) {
  return a.type === 'stock' ? STOCKS[a.sym].name : a.name;
}

// 財務自由檢查：內圈達成 → 排隊晉升外圈；外圈被動收入達標 → 獲勝
export function checkFree(s) {
  if (s.phase === 'over') return;
  for (const p of active(s)) {
    if (p.ring === 'inner' && isFree(s, p) && !s.promo.includes(p.id)) {
      s.promo.push(p.id);
      log(s, tx(`🎉 ${p.name} 財務自由了！晉升自由人生`, `🎉 ${p.name} is financially free! Moving up to Free Life`));
    }
    if (p.ring === 'outer' && passive(s, p) >= outerGoal(p)) {
      log(s, tx(`🏆 ${p.name} 被動收入達標，獲勝！`, `🏆 ${p.name} hit the passive income goal and wins!`));
      endGame(s, p, 'passive');
      return;
    }
  }
}

// 有人等著晉升 → 跳出晉升視窗，回傳 true
function promoNext(s) {
  while (s.promo.length) {
    const p = s.players[s.promo[0]];
    if (!p.out && p.ring === 'inner' && isFree(s, p)) {
      s.phase = 'busy';
      s.pending = { type: 'promote', pid: p.id };
      return true;
    }
    s.promo.shift();
  }
  return false;
}

// 晉升：選夢想、移到外圈起點
export function chooseDream(s, idx) {
  const p = s.players[s.pending.pid];
  s.promo.shift();
  p.ring = 'outer'; p.pos = 0; p.skip = 0;
  p.base = passive(s, p);
  p.dream = idx;
  log(s, tx(`${p.name} 的夢想：${Z(DREAMS[idx].name)}`, `${p.name}'s dream: ${E(DREAMS[idx].name)}`));
  s.pending = null;
  if (!promoNext(s)) {
    if (cur(s).out) endTurn(s);
    else s.phase = 'free';
  }
}

// ── 回合流程 ────────────────────────────────────────────
export function startTurn(s) {
  const p = cur(s);
  if (p.skip > 0) {
    s.phase = 'busy';
    s.pending = { type: 'skip', pid: p.id, left: p.skip };
  } else {
    s.phase = 'roll';
    s.pending = null;
  }
}

export function ackSkip(s) {
  const p = cur(s);
  p.skip--;
  log(s, tx(`${p.name} 還在找工作，休息一回合`, `${p.name} is still job hunting and skips a turn`));
  endTurn(s);
}

// 擲骰並移動，回傳 { roll, from, paydays }
export function roll(s, forced) {
  const p = cur(s);
  const outer = p.ring === 'outer';
  const B = boardOf(p);
  const d6 = () => 1 + Math.floor(Math.random() * 6);
  const dice = outer ? [d6(), d6()] : [d6()];
  const n = forced || dice.reduce((a, b) => a + b, 0);
  const from = p.pos;
  s.lastRoll = n; s.lastDice = forced ? [n] : dice;
  const paydays = [];
  for (let i = 1; i <= n; i++) {
    const pos = (from + i) % B.length;
    if (!outer && B[pos] === 'P') paydays.push(payday(s, p));
    if (outer && B[pos] === 'R') paydays.push(rentDay(s, p));
    if (p.out) break;
  }
  p.pos = (from + n) % B.length;
  log(s, tx(`${p.name} 擲出 ${n}${outer ? `（${dice.join('+')}）` : ''}`, `${p.name} rolled ${n}${outer ? ` (${dice.join('+')})` : ''}`));
  if (s.phase === 'over' || p.out) {
    if (s.phase !== 'over') s.phase = 'busy';
    s.pending = { type: 'info', title: tx('破產', 'Bankrupt'), icon: '💥', lines: paydays.flat() };
    return { roll: n, from, paydays };
  }
  checkFree(s);
  if (s.phase === 'over') return { roll: n, from, paydays };
  resolveSquare(s, p, paydays.flat());
  return { roll: n, from, paydays };
}

function payday(s, p) {
  const cf = cashflow(s, p);
  const lines = [];
  if (cf >= 0) {
    p.cash += cf;
    lines.push(tx(`💰 發薪日！每月現金流 +${fmt(cf)}`, `💰 Payday! Monthly cash flow +${fmt(cf)}`));
  } else {
    lines.push(tx(`💰 發薪日……每月現金流是 ${fmt(cf)}，要倒貼`, `💰 Payday... your monthly cash flow is ${fmt(cf)}, so you pay in`));
    pay(s, p, -cf, lines);
  }
  log(s, tx(`${p.name} 發薪日 ${cf >= 0 ? '+' : ''}${fmt(cf)}`, `${p.name} payday ${cf >= 0 ? '+' : ''}${fmt(cf)}`));
  return lines;
}

function rentDay(s, p) {
  const g = passive(s, p) * OUTER_RENT.months + OUTER_RENT.bonus;
  p.cash += g;
  log(s, tx(`${p.name} 收租日 +${fmt(g)}`, `${p.name} rent day +${fmt(g)}`));
  return [tx(`🏦 收租日！領 ${OUTER_RENT.months} 個月被動收入${OUTER_RENT.bonus ? ` + 自由獎金 ${fmt(OUTER_RENT.bonus)}` : ''}：+${fmt(g)}`,
    `🏦 Rent day! ${OUTER_RENT.months} months of passive income${OUTER_RENT.bonus ? ` + freedom bonus ${fmt(OUTER_RENT.bonus)}` : ''}: +${fmt(g)}`)];
}

function draw(s, deck) {
  if (!s.decks[deck].length) s.decks[deck] = fresh(deck);
  const i = s.decks[deck].pop();
  return { deck, i, card: DECKS[deck][i] };
}

function resolveSquare(s, p, pre) {
  s.phase = 'busy';
  if (p.ring === 'outer') return resolveOuter(s, p, pre);
  const t = INNER_BOARD[p.pos];
  if (t === 'P') {
    s.pending = { type: 'info', title: tx('發薪日', 'Payday'), icon: '💰', lines: pre };
  } else if (t === 'O') {
    s.pending = { type: 'choose', pre };
  } else if (t === 'D') {
    const d = draw(s, 'doodad');
    const lines = [...pre, ...applyDoodad(s, p, d.card)];
    s.pending = { type: 'info', title: tx('亂花錢', 'Splurge'), icon: '🛍️', name: d.card.name, lines };
  } else if (t === 'M') {
    const d = draw(s, 'market');
    applyMarket(s, p, d, pre);
  } else if (t === 'L') {
    const d = draw(s, 'life');
    const lines = [...pre, ...applyLife(s, p, d.card)];
    s.pending = { type: 'info', title: tx('人生事件', 'Life Event'), icon: '👶', text: d.card.text, lines };
  }
}

function resolveOuter(s, p, pre) {
  const t = OUTER_BOARD[p.pos];
  if (t === 'R') {
    s.pending = { type: 'info', title: tx('收租日', 'Rent Day'), icon: '🏦', lines: pre };
  } else if (t === 'W') {
    s.pending = { type: 'dream', pre };
  } else if (t === 'I') {
    const d = draw(s, 'outer');
    s.pending = { type: 'odeal', i: d.i, pre };
  } else if (t === 'X') {
    const d = draw(s, 'risk');
    const c = d.card;
    const loss = Math.min(p.cash, c.pct ? Math.floor(p.cash * c.pct) : c.amount);
    p.cash -= loss;
    log(s, tx(`${p.name} 人生風險：${Z(c.name)} -${fmt(loss)}`, `${p.name} risk: ${E(c.name)} -${fmt(loss)}`));
    s.pending = { type: 'info', title: tx('人生風險', 'Life Risk'), icon: '⚠️', name: c.name, text: c.text, lines: [...pre, tx(`損失 ${fmt(loss)}`, `Lost ${fmt(loss)}`)] };
  }
}

// 夢想格：現金夠就買下自己的夢想 → 獲勝
export function buyDream(s) {
  const p = cur(s), dr = DREAMS[p.dream];
  if (p.cash < dr.cost) return false;
  p.cash -= dr.cost;
  log(s, tx(`🌈 ${p.name} 實現夢想：${Z(dr.name)}！`, `🌈 ${p.name} lived the dream: ${E(dr.name)}!`));
  s.pending = null;
  endGame(s, p, 'dream');
  return true;
}

// 外圈大型投資（只能用現金）
export function buyOuter(s) {
  const p = cur(s), c = OUTER_DEALS[s.pending.i];
  if (p.cash < c.cost) return false;
  p.cash -= c.cost;
  let ok = true, roll = 0;
  if (c.gamble) { roll = 1 + Math.floor(Math.random() * 6); ok = roll >= c.gamble; }
  if (ok) {
    p.assets.push({ id: s.nextAsset++, type: 'outer', tag: 'outer', name: c.name, cost: c.cost, down: c.cost, mortgage: 0, cf: c.cf });
    log(s, tx(`${p.name} 投資「${Z(c.name)}」每月 +${fmt(c.cf)}`, `${p.name} invested in "${E(c.name)}" +${fmt(c.cf)}/month`));
  } else log(s, tx(`${p.name} 投資「${Z(c.name)}」失敗了`, `${p.name}'s investment in "${E(c.name)}" failed`));
  const lines = [];
  if (c.gamble) lines.push(tx(`擲出 ${roll}（需要 ${c.gamble} 以上）`, `Rolled ${roll} (needed ${c.gamble}+)`));
  lines.push(ok ? tx(`成功！每月被動收入 +${fmt(c.cf)}`, `Success! Passive income +${fmt(c.cf)}/month`) : tx(`失敗……${fmt(c.cost)} 打水漂了`, `It failed... ${fmt(c.cost)} is gone`));
  s.pending = { type: 'info', title: ok ? tx('投資成功', 'Investment paid off') : tx('投資失敗', 'Investment failed'), icon: ok ? '🚀' : '💸', name: c.name, lines };
  return true;
}

// 機會格：選大或小
export function chooseDeal(s, which) {
  const d = draw(s, which);
  if (d.card.kind === 'stock') {
    s.prices[d.card.sym] = d.card.price;
    log(s, tx(`${Z(STOCKS[d.card.sym].name)} 市價變成 ${fmt(d.card.price)}`, `${E(STOCKS[d.card.sym].name)} now trades at ${fmt(d.card.price)}`));
  }
  s.pending = { type: 'deal', deck: which, i: d.i, seller: cur(s).id };
}

export const pendingCard = (s) => DECKS[s.pending.deck][s.pending.i];

// 買股票（qty 張），borrow=true 時不夠就借
export function buyStock(s, qty, borrow) {
  const p = cur(s), c = pendingCard(s);
  const cost = c.price * qty;
  if (qty <= 0) return false;
  if (!buyWithLoan(p, cost, borrow)) return false;
  const a = p.assets.find((x) => x.type === 'stock' && x.sym === c.sym);
  if (a) { a.avg = Math.round((a.avg * a.qty + cost) / (a.qty + qty)); a.qty += qty; }
  else p.assets.push({ id: s.nextAsset++, type: 'stock', sym: c.sym, qty, avg: c.price });
  log(s, tx(`${p.name} 買了 ${qty} 張 ${Z(STOCKS[c.sym].name)}（${fmt(cost)}）`, `${p.name} bought ${qty} × ${E(STOCKS[c.sym].name)} (${fmt(cost)})`));
  finishPending(s);
  return true;
}

function buyWithLoan(p, cost, borrow) {
  if (p.cash < cost) {
    if (!borrow || !canAfford(p, cost)) return false;
    const u = unitsNeeded(p, cost);
    p.loanUnits += u; p.cash += u * LOAN_UNIT;
  }
  p.cash -= cost;
  return true;
}

function giveDeal(s, p, c) {
  p.assets.push({
    id: s.nextAsset++, type: c.kind, tag: c.tag, name: c.name,
    cost: c.cost, down: c.down, mortgage: c.cost - c.down, cf: c.cf,
  });
}

// 買房地產 / 生意
export function buyDeal(s, borrow) {
  const p = cur(s), c = pendingCard(s);
  if (!buyWithLoan(p, c.down, borrow)) return false;
  giveDeal(s, p, c);
  log(s, tx(`${p.name} 買下「${Z(c.name)}」`, `${p.name} bought "${E(c.name)}"`));
  finishPending(s);
  return true;
}

export function passDeal(s) {
  finishPending(s);
}

// 轉讓：開始公開喊價
export function startAuction(s) {
  const c = pendingCard(s);
  const seller = cur(s);
  const bidders = [];
  for (let k = 1; k < s.players.length; k++) {
    const p = s.players[(seller.id + k) % s.players.length];
    if (!p.out && canAfford(p, c.down + 1000)) bidders.push(p.id);
  }
  if (!bidders.length) {
    log(s, tx(`沒有人買得起「${Z(c.name)}」`, `Nobody can afford "${E(c.name)}"`));
    finishPending(s);
    return false;
  }
  s.pending = { ...s.pending, type: 'auction', bidders, at: 0, high: 0, highPid: null };
  return true;
}

export function auctionBidder(s) {
  const a = s.pending;
  return s.players[a.bidders[a.at]];
}

export const maxBid = (s, p) => {
  const c = pendingCard(s);
  return p.cash + loanRoom(p) * LOAN_UNIT - c.down;
};

export function bid(s, amount) {
  const a = s.pending, p = auctionBidder(s);
  if (amount <= a.high || amount > maxBid(s, p)) return false;
  a.high = amount; a.highPid = p.id;
  nextBidder(s);
  return true;
}

export function passBid(s) {
  const a = s.pending;
  a.bidders.splice(a.at, 1);
  if (a.at >= a.bidders.length) a.at = 0;
  settleIfDone(s);
}

function nextBidder(s) {
  const a = s.pending;
  a.at = (a.at + 1) % a.bidders.length;
  settleIfDone(s);
}

function settleIfDone(s) {
  const a = s.pending;
  if (!a.bidders.length) {
    log(s, tx(`「${Z(pendingCard(s).name)}」沒人接手`, `Nobody took "${E(pendingCard(s).name)}"`));
    finishPending(s);
    return;
  }
  if (a.bidders.length === 1 && a.highPid === a.bidders[0]) {
    const c = pendingCard(s);
    const w = s.players[a.highPid], seller = s.players[a.seller];
    buyWithLoan(w, a.high + c.down, true);
    seller.cash += a.high;
    giveDeal(s, w, c);
    log(s, tx(`${w.name} 付轉讓費 ${fmt(a.high)} 給 ${seller.name}，買下「${Z(c.name)}」`, `${w.name} paid ${seller.name} a ${fmt(a.high)} transfer fee and bought "${E(c.name)}"`));
    s.pending = { type: 'info', title: tx('轉讓成交', 'Deal transferred'), icon: '🤝', lines: [
      tx(`${w.name} 付 ${fmt(a.high)} 轉讓費給 ${seller.name}`, `${w.name} pays ${seller.name} a ${fmt(a.high)} transfer fee`),
      tx(`${w.name} 付頭期 ${fmt(c.down)} 買下「${Z(c.name)}」`, `${w.name} pays the ${fmt(c.down)} down payment for "${E(c.name)}"`)] };
    checkFree(s);
    return;
  }
  // 最高出價者不用跟自己競價
  if (a.bidders[a.at] === a.highPid) a.at = (a.at + 1) % a.bidders.length;
}

// 關掉目前的卡片，進入「自由行動」階段
export function finishPending(s) {
  checkFree(s);
  if (s.phase === 'over') { s.pending = null; return; }
  s.pending = null;
  if (promoNext(s)) return;
  if (cur(s).out) endTurn(s);
  else s.phase = 'free';
}

export function ackInfo(s) {
  checkFree(s);
  if (s.phase === 'over') { s.pending = null; return; }
  if (cur(s).out) { s.pending = null; endTurn(s); return; }
  finishPending(s);
}

// ── 亂花錢 ──────────────────────────────────────────────
function applyDoodad(s, p, c) {
  let amt = c.amount || 0;
  if (c.perChild) amt = c.perChild * p.children;
  if (c.needs === 'car' && !p.hasCar) amt = 0;
  const lines = [];
  if (amt === 0) { lines.push(tx('這次不用付錢，好險！', 'Nothing to pay this time. Phew!')); return lines; }
  lines.push(tx(`付 ${fmt(amt)}`, `Pay ${fmt(amt)}`));
  log(s, tx(`${p.name} 亂花錢：${Z(c.name)} ${fmt(amt)}`, `${p.name} splurged: ${E(c.name)} ${fmt(amt)}`));
  pay(s, p, amt, lines);
  return lines;
}

// ── 市場動態 ────────────────────────────────────────────
function applyMarket(s, p, d, pre) {
  const c = d.card;
  const lines = [...pre];
  const base = { type: 'info', title: tx('市場動態', 'Market News'), icon: '📈', text: c.text, lines };
  if (c.kind === 'price') {
    s.prices[c.sym] = c.price;
    if (c.price === 0) {
      for (const q of s.players) {
        const had = q.assets.find((a) => a.type === 'stock' && a.sym === c.sym);
        if (had) { q.assets = q.assets.filter((a) => a !== had); lines.push(tx(`${q.name} 的 ${had.qty} 張歸零了`, `${q.name}'s ${had.qty} lots are now worth nothing`)); }
      }
      s.prices[c.sym] = STOCKS[c.sym].price; // 重新上市（之後的卡會再出現）
    }
    s.pending = base;
  } else if (c.kind === 'offer') {
    const offers = [];
    for (const q of active(s)) for (const a of q.assets) {
      if (c.tags.includes(a.tag)) {
        const price = Math.round((a.cost * c.mult) / 1000) * 1000;
        offers.push({ pid: q.id, aid: a.id, price, net: price - a.mortgage, sold: false });
      }
    }
    if (!offers.length) lines.push(tx('沒有人有符合的資產。', 'Nobody owns a matching asset.'));
    s.pending = { ...base, type: offers.length ? 'market' : 'info', offers };
  } else if (c.kind === 'perAsset') {
    for (const q of active(s)) {
      const n = q.assets.filter((a) => a.type === c.type).length;
      if (n) { lines.push(tx(`${q.name} 有 ${n} 間，付 ${fmt(n * c.amount)}`, `${q.name} owns ${n}, pays ${fmt(n * c.amount)}`)); pay(s, q, n * c.amount, lines); }
    }
    if (lines.length === pre.length) lines.push(tx('沒有人有房地產。', 'Nobody owns property.'));
    s.pending = base;
  } else if (c.kind === 'cfSet') {
    for (const q of s.players) for (const a of q.assets) {
      if (c.tags.includes(a.tag) && a.cf !== c.cf) { a.cf = c.cf; lines.push(tx(`${q.name} 的「${Z(a.name)}」每月收入變成 ${fmt(c.cf)}`, `${q.name}'s "${E(a.name)}" now earns ${fmt(c.cf)}/month`)); }
    }
    if (lines.length === pre.length) lines.push(tx('沒有人受影響。', 'Nobody is affected.'));
    s.pending = base;
  } else if (c.kind === 'dividend') {
    for (const q of active(s)) {
      let g = 0;
      for (const a of q.assets) if (a.type === 'stock' && c.syms.includes(a.sym)) g += STOCKS[a.sym].div * a.qty * c.months;
      if (g) { q.cash += g; lines.push(tx(`${q.name} 多領 ${fmt(g)} 股息`, `${q.name} gets ${fmt(g)} extra dividends`)); }
    }
    if (lines.length === pre.length) lines.push(tx('沒有人持有 ETF。', 'Nobody holds ETFs.'));
    s.pending = base;
  } else {
    s.pending = base;
  }
}

// 市場收購：賣掉某個玩家的資產
export function sellOffer(s, idx) {
  const o = s.pending.offers[idx];
  if (o.sold) return;
  const q = s.players[o.pid];
  const a = q.assets.find((x) => x.id === o.aid);
  if (!a) return;
  q.cash += o.net;
  q.assets = q.assets.filter((x) => x !== a);
  o.sold = true;
  log(s, tx(`${q.name} 賣掉「${Z(a.name)}」，扣掉貸款拿到 ${fmt(o.net)}`, `${q.name} sold "${E(a.name)}" and got ${fmt(o.net)} after the loan`));
}

// ── 人生事件 ────────────────────────────────────────────
function applyLife(s, p, c) {
  const lines = [];
  const round100 = (n) => Math.round(n / 100) * 100;
  switch (c.kind) {
    case 'child':
      if (p.children >= MAX_CHILDREN) { lines.push(tx(`已經有 ${MAX_CHILDREN} 個小孩了，這次沒事。`, `You already have ${MAX_CHILDREN} kids, so nothing happens.`)); break; }
      p.children++;
      lines.push(tx(`小孩 ${p.children} 個，每月支出 +${fmt(p.perChild)}`, `Kids: ${p.children}. Monthly expenses +${fmt(p.perChild)}`));
      pay(s, p, c.pay, lines);
      break;
    case 'fired': {
      const exp = expenses(p);
      const benefit = Math.min(round100(p.salary * 0.6), UNEMPLOY_CAP);
      p.skip = 2;
      lines.push(tx(`付一個月支出 ${fmt(exp)}，領失業給付 ${fmt(benefit)}`, `Pay one month of expenses ${fmt(exp)}, get ${fmt(benefit)} in benefits`));
      if (benefit >= exp) p.cash += benefit - exp;
      else pay(s, p, exp - benefit, lines);
      break;
    }
    case 'married':
      if (p.married) { lines.push(tx('已經結婚了～結婚紀念日吃大餐 3,000。', 'Already married! Anniversary dinner costs 3,000.')); pay(s, p, 3000, lines); break; }
      p.married = true;
      lines.push(tx(`喜宴 ${fmt(p.salary * 3)}，禮金 ${fmt(p.salary * 2)}，淨支出 ${fmt(p.salary)}`, `Banquet ${fmt(p.salary * 3)}, gifts ${fmt(p.salary * 2)}, net cost ${fmt(p.salary)}`));
      pay(s, p, p.salary, lines);
      break;
    case 'raise': {
      const inc = round100(p.salary * c.pct), tinc = round100(p.tax * c.pct);
      p.salary += inc; p.tax += tinc;
      lines.push(tx(`月薪 +${fmt(inc)}，稅 +${fmt(tinc)}`, `Salary +${fmt(inc)}, tax +${fmt(tinc)}`));
      break;
    }
    case 'bonus':
      p.cash += p.salary * c.months;
      lines.push(tx(`拿到 ${fmt(p.salary * c.months)}`, `You get ${fmt(p.salary * c.months)}`));
      break;
    case 'pay':
      pay(s, p, c.amount, lines);
      break;
    case 'gain':
      p.cash += c.amount;
      lines.push(tx(`拿到 ${fmt(c.amount)}`, `You get ${fmt(c.amount)}`));
      break;
    case 'study':
      lines.push(tx(`付 ${fmt(c.pay)}，月薪 +${fmt(c.salary)}`, `Pay ${fmt(c.pay)}, salary +${fmt(c.salary)}`));
      pay(s, p, c.pay, lines);
      if (!p.out) p.salary += c.salary;
      break;
  }
  log(s, tx(`${p.name}：${Z(c.text).split('！')[0].split('。')[0]}`, `${p.name}: ${E(c.text).split(/[.!:]/)[0]}`));
  return lines;
}

// ── 自由行動（自己的回合）──────────────────────────────
export const canAct = (s) => s.phase === 'roll' || s.phase === 'free';

export function borrow(s, units) {
  const p = cur(s);
  if (!canAct(s) || units <= 0 || units > loanRoom(p)) return false;
  p.loanUnits += units; p.cash += units * LOAN_UNIT;
  log(s, tx(`${p.name} 借信貸 ${fmt(units * LOAN_UNIT)}`, `${p.name} borrowed ${fmt(units * LOAN_UNIT)}`));
  return true;
}

export function repay(s, units) {
  const p = cur(s);
  if (!canAct(s) || units <= 0 || units > p.loanUnits || p.cash < units * LOAN_UNIT) return false;
  p.loanUnits -= units; p.cash -= units * LOAN_UNIT;
  log(s, tx(`${p.name} 還信貸 ${fmt(units * LOAN_UNIT)}`, `${p.name} repaid ${fmt(units * LOAN_UNIT)}`));
  checkFree(s);
  return true;
}

export function payoffLiab(s, key) {
  const p = cur(s);
  const l = p.liabs.find((x) => x.key === key);
  if (!canAct(s) || !l || p.cash < l.balance) return false;
  p.cash -= l.balance;
  p.liabs = p.liabs.filter((x) => x !== l);
  log(s, tx(`${p.name} 還清${Z(l.name)}，每月少繳 ${fmt(l.payment)}`, `${p.name} paid off the ${E(l.name).toLowerCase()}: -${fmt(l.payment)}/month`));
  checkFree(s);
  return true;
}

export function sellStock(s, sym, qty) {
  const p = cur(s);
  const a = p.assets.find((x) => x.type === 'stock' && x.sym === sym);
  if (!canAct(s) || !a || qty <= 0 || qty > a.qty) return false;
  const got = qty * s.prices[sym];
  p.cash += got;
  a.qty -= qty;
  if (!a.qty) p.assets = p.assets.filter((x) => x !== a);
  log(s, tx(`${p.name} 賣 ${qty} 張 ${Z(STOCKS[sym].name)}，拿到 ${fmt(got)}`, `${p.name} sold ${qty} × ${E(STOCKS[sym].name)} for ${fmt(got)}`));
  return true;
}

export function endTurn(s) {
  if (s.phase === 'over') return;
  let n = s.cur;
  for (let k = 0; k < s.players.length; k++) {
    n = (n + 1) % s.players.length;
    if (n === 0) s.round++;
    if (!s.players[n].out) break;
  }
  if (s.roundLimit && s.round > s.roundLimit) {
    s.round = s.roundLimit;
    const best = [...active(s)].sort((a, b) => score(s, b) - score(s, a))[0];
    log(s, tx(`⏰ 回合到了！${best.name} 分數最高`, `⏰ Time's up! ${best.name} has the top score`));
    endGame(s, best, 'limit');
    return;
  }
  s.cur = n;
  startTurn(s);
}
