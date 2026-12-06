// 純遊戲邏輯：不碰 DOM。UI 和 bot 模擬都呼叫這裡的函式。
import {
  JOBS, STOCKS, SMALL, BIG, DOODAD, MARKET, LIFE, INNER_BOARD,
  LOAN_UNIT, LOAN_PAY, LOAN_CAP_MONTHS, MAX_CHILDREN,
} from './cards.js';

export const DECKS = { small: SMALL, big: BIG, doodad: DOODAD, market: MARKET, life: LIFE };
const UNEMPLOY_CAP = 27470;

const fmt = (n) => (n < 0 ? '-' : '') + 'NT$' + Math.abs(Math.round(n)).toLocaleString('en-US');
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
      id: i, name: s.name, color: s.color, avatar: s.avatar, jobId: job.id,
      salary: job.salary, tax: job.tax, living: job.living, perChild: job.perChild,
      housing: job.housing ? { ...job.housing } : null,
      liabs: job.liabs.map((l) => ({ ...l })),
      hasCar: job.liabs.some((l) => l.key === 'car'),
      children: 0, married: false, loanUnits: 0,
      cash: job.savings, assets: [], pos: 0, skip: 0, out: false,
    };
  });
  const prices = {};
  for (const k in STOCKS) prices[k] = STOCKS[k].price;
  return {
    v: 1, players, cur: 0, round: 1, roundLimit: opts.roundLimit || 0,
    prices, decks: Object.fromEntries(Object.keys(DECKS).map((d) => [d, fresh(d)])),
    phase: 'roll', pending: null, lastRoll: 0, log: [], winner: null, overReason: null, nextAsset: 1,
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
export const loanRoom = (p) => Math.max(0, loanCap(p) - p.loanUnits);
export const canAfford = (p, amt) => p.cash + loanRoom(p) * LOAN_UNIT >= amt;
export const unitsNeeded = (p, amt) => Math.max(0, Math.ceil((amt - p.cash) / LOAN_UNIT));
export const isFree = (s, p) => passive(s, p) > expenses(p);
export function netWorth(s, p) {
  let w = p.cash - p.loanUnits * LOAN_UNIT - p.liabs.reduce((a, l) => a + l.balance, 0);
  for (const a of p.assets) w += a.type === 'stock' ? a.qty * s.prices[a.sym] : a.cost - a.mortgage;
  return w;
}
export const active = (s) => s.players.filter((p) => !p.out);

function log(s, text) {
  s.log.unshift({ r: s.round, text });
  if (s.log.length > 60) s.log.pop();
}

// ── 付錢（不夠就借、再不夠就半價賣、再不夠就破產）──────────
export function pay(s, p, amount, lines = []) {
  if (amount <= 0) return lines;
  if (p.cash < amount) {
    const units = Math.min(unitsNeeded(p, amount), loanRoom(p));
    if (units > 0) {
      p.loanUnits += units; p.cash += units * LOAN_UNIT;
      lines.push(`現金不夠，自動借信貸 ${fmt(units * LOAN_UNIT)}（每月多繳 ${fmt(units * LOAN_PAY)}）`);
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
      lines.push(`被迫半價賣掉「${assetName(a)}」，拿回 ${fmt(value)}`);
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
  lines.push(`💥 ${p.name} 付不出錢，破產出局了！`);
  log(s, `💥 ${p.name} 破產出局`);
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

// 財務自由檢查（第一版：誰先達成誰就贏；第二版改成晉升外圈）
export function checkFree(s) {
  if (s.phase === 'over') return;
  for (const p of active(s)) {
    if (isFree(s, p)) {
      log(s, `🎉 ${p.name} 財務自由了！`);
      endGame(s, p, 'free');
      return;
    }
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
  log(s, `${p.name} 還在找工作，休息一回合`);
  endTurn(s);
}

// 擲骰並移動，回傳 { roll, from, paydays }
export function roll(s, forced) {
  const p = cur(s);
  const n = forced || 1 + Math.floor(Math.random() * 6);
  const from = p.pos;
  s.lastRoll = n;
  const paydays = [];
  for (let i = 1; i <= n; i++) {
    const pos = (from + i) % INNER_BOARD.length;
    if (INNER_BOARD[pos] === 'P') paydays.push(payday(s, p));
    if (p.out) break;
  }
  p.pos = (from + n) % INNER_BOARD.length;
  log(s, `${p.name} 擲出 ${n}`);
  if (s.phase === 'over' || p.out) {
    if (s.phase !== 'over') s.phase = 'busy';
    s.pending = { type: 'info', title: '破產', icon: '💥', lines: paydays.flat() };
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
    lines.push(`💰 發薪日！每月現金流 +${fmt(cf)}`);
  } else {
    lines.push(`💰 發薪日……每月現金流是 ${fmt(cf)}，要倒貼`);
    pay(s, p, -cf, lines);
  }
  log(s, `${p.name} 發薪日 ${cf >= 0 ? '+' : ''}${fmt(cf)}`);
  return lines;
}

function draw(s, deck) {
  if (!s.decks[deck].length) s.decks[deck] = fresh(deck);
  const i = s.decks[deck].pop();
  return { deck, i, card: DECKS[deck][i] };
}

function resolveSquare(s, p, pre) {
  const t = INNER_BOARD[p.pos];
  s.phase = 'busy';
  if (t === 'P') {
    s.pending = { type: 'info', title: '發薪日', icon: '💰', lines: pre };
  } else if (t === 'O') {
    s.pending = { type: 'choose', pre };
  } else if (t === 'D') {
    const d = draw(s, 'doodad');
    const lines = [...pre, ...applyDoodad(s, p, d.card)];
    s.pending = { type: 'info', title: '亂花錢', icon: '🛍️', name: d.card.name, lines };
  } else if (t === 'M') {
    const d = draw(s, 'market');
    applyMarket(s, p, d, pre);
  } else if (t === 'L') {
    const d = draw(s, 'life');
    const lines = [...pre, ...applyLife(s, p, d.card)];
    s.pending = { type: 'info', title: '人生事件', icon: '👶', text: d.card.text, lines };
  }
}

// 機會格：選大或小
export function chooseDeal(s, which) {
  const d = draw(s, which);
  if (d.card.kind === 'stock') {
    s.prices[d.card.sym] = d.card.price;
    log(s, `${STOCKS[d.card.sym].name} 市價變成 ${fmt(d.card.price)}`);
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
  log(s, `${p.name} 買了 ${qty} 張 ${STOCKS[c.sym].name}（${fmt(cost)}）`);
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
  log(s, `${p.name} 買下「${c.name}」`);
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
    log(s, `沒有人買得起「${c.name}」`);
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
    log(s, `「${pendingCard(s).name}」沒人接手`);
    finishPending(s);
    return;
  }
  if (a.bidders.length === 1 && a.highPid === a.bidders[0]) {
    const c = pendingCard(s);
    const w = s.players[a.highPid], seller = s.players[a.seller];
    buyWithLoan(w, a.high + c.down, true);
    seller.cash += a.high;
    giveDeal(s, w, c);
    log(s, `${w.name} 付轉讓費 ${fmt(a.high)} 給 ${seller.name}，買下「${c.name}」`);
    s.pending = { type: 'info', title: '轉讓成交', icon: '🤝', lines: [`${w.name} 付 ${fmt(a.high)} 轉讓費給 ${seller.name}`, `${w.name} 付頭期 ${fmt(c.down)} 買下「${c.name}」`] };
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
  if (cur(s).out) endTurn(s);
  else s.phase = 'free';
}

export function ackInfo(s) {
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
  if (amt === 0) { lines.push('這次不用付錢，好險！'); return lines; }
  lines.push(`付 ${fmt(amt)}`);
  log(s, `${p.name} 亂花錢：${c.name} ${fmt(amt)}`);
  pay(s, p, amt, lines);
  return lines;
}

// ── 市場動態 ────────────────────────────────────────────
function applyMarket(s, p, d, pre) {
  const c = d.card;
  const lines = [...pre];
  const base = { type: 'info', title: '市場動態', icon: '📈', text: c.text, lines };
  if (c.kind === 'price') {
    s.prices[c.sym] = c.price;
    if (c.price === 0) {
      for (const q of s.players) {
        const had = q.assets.find((a) => a.type === 'stock' && a.sym === c.sym);
        if (had) { q.assets = q.assets.filter((a) => a !== had); lines.push(`${q.name} 的 ${had.qty} 張歸零了`); }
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
    if (!offers.length) lines.push('沒有人有符合的資產。');
    s.pending = { ...base, type: offers.length ? 'market' : 'info', offers };
  } else if (c.kind === 'perAsset') {
    for (const q of active(s)) {
      const n = q.assets.filter((a) => a.type === c.type).length;
      if (n) { lines.push(`${q.name} 有 ${n} 間，付 ${fmt(n * c.amount)}`); pay(s, q, n * c.amount, lines); }
    }
    if (lines.length === pre.length) lines.push('沒有人有房地產。');
    s.pending = base;
  } else if (c.kind === 'cfSet') {
    for (const q of s.players) for (const a of q.assets) {
      if (c.tags.includes(a.tag) && a.cf !== c.cf) { a.cf = c.cf; lines.push(`${q.name} 的「${a.name}」每月收入變成 ${fmt(c.cf)}`); }
    }
    if (lines.length === pre.length) lines.push('沒有人受影響。');
    s.pending = base;
  } else if (c.kind === 'dividend') {
    for (const q of active(s)) {
      let g = 0;
      for (const a of q.assets) if (a.type === 'stock' && c.syms.includes(a.sym)) g += STOCKS[a.sym].div * a.qty * c.months;
      if (g) { q.cash += g; lines.push(`${q.name} 多領 ${fmt(g)} 股息`); }
    }
    if (lines.length === pre.length) lines.push('沒有人持有 ETF。');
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
  log(s, `${q.name} 賣掉「${a.name}」，扣掉貸款拿到 ${fmt(o.net)}`);
}

// ── 人生事件 ────────────────────────────────────────────
function applyLife(s, p, c) {
  const lines = [];
  const round100 = (n) => Math.round(n / 100) * 100;
  switch (c.kind) {
    case 'child':
      if (p.children >= MAX_CHILDREN) { lines.push(`已經有 ${MAX_CHILDREN} 個小孩了，這次沒事。`); break; }
      p.children++;
      lines.push(`小孩 ${p.children} 個，每月支出 +${fmt(p.perChild)}`);
      pay(s, p, c.pay, lines);
      break;
    case 'fired': {
      const exp = expenses(p);
      const benefit = Math.min(round100(p.salary * 0.6), UNEMPLOY_CAP);
      p.skip = 2;
      lines.push(`付一個月支出 ${fmt(exp)}，領失業給付 ${fmt(benefit)}`);
      if (benefit >= exp) p.cash += benefit - exp;
      else pay(s, p, exp - benefit, lines);
      break;
    }
    case 'married':
      if (p.married) { lines.push('已經結婚了～結婚紀念日吃大餐 3,000。'); pay(s, p, 3000, lines); break; }
      p.married = true;
      lines.push(`喜宴 ${fmt(p.salary * 3)}，禮金 ${fmt(p.salary * 2)}，淨支出 ${fmt(p.salary)}`);
      pay(s, p, p.salary, lines);
      break;
    case 'raise': {
      const inc = round100(p.salary * c.pct), tinc = round100(p.tax * c.pct);
      p.salary += inc; p.tax += tinc;
      lines.push(`月薪 +${fmt(inc)}，稅 +${fmt(tinc)}`);
      break;
    }
    case 'bonus':
      p.cash += p.salary * c.months;
      lines.push(`拿到 ${fmt(p.salary * c.months)}`);
      break;
    case 'pay':
      pay(s, p, c.amount, lines);
      break;
    case 'gain':
      p.cash += c.amount;
      lines.push(`拿到 ${fmt(c.amount)}`);
      break;
    case 'study':
      lines.push(`付 ${fmt(c.pay)}，月薪 +${fmt(c.salary)}`);
      pay(s, p, c.pay, lines);
      if (!p.out) p.salary += c.salary;
      break;
  }
  log(s, `${p.name}：${c.text.split('！')[0].split('。')[0]}`);
  return lines;
}

// ── 自由行動（自己的回合）──────────────────────────────
export const canAct = (s) => s.phase === 'roll' || s.phase === 'free';

export function borrow(s, units) {
  const p = cur(s);
  if (!canAct(s) || units <= 0 || units > loanRoom(p)) return false;
  p.loanUnits += units; p.cash += units * LOAN_UNIT;
  log(s, `${p.name} 借信貸 ${fmt(units * LOAN_UNIT)}`);
  return true;
}

export function repay(s, units) {
  const p = cur(s);
  if (!canAct(s) || units <= 0 || units > p.loanUnits || p.cash < units * LOAN_UNIT) return false;
  p.loanUnits -= units; p.cash -= units * LOAN_UNIT;
  log(s, `${p.name} 還信貸 ${fmt(units * LOAN_UNIT)}`);
  checkFree(s);
  return true;
}

export function payoffLiab(s, key) {
  const p = cur(s);
  const l = p.liabs.find((x) => x.key === key);
  if (!canAct(s) || !l || p.cash < l.balance) return false;
  p.cash -= l.balance;
  p.liabs = p.liabs.filter((x) => x !== l);
  log(s, `${p.name} 還清${l.name}，每月少繳 ${fmt(l.payment)}`);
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
  log(s, `${p.name} 賣 ${qty} 張 ${STOCKS[sym].name}，拿到 ${fmt(got)}`);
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
  s.cur = n;
  startTurn(s);
}
