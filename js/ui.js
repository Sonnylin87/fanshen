import * as G from './game.js';
import {
  JOBS, STOCKS, SQUARE_INFO, INNER_BOARD, COLORS, AVATARS, LOAN_UNIT, LOAN_PAY, LOAN_CAP_MONTHS,
  OUTER_BOARD, OUTER_INFO, DREAMS, OUTER_DEALS, OUTER_GOAL, OUTER_RENT,
} from './cards.js';
import * as Snd from './sound.js';
import { T, L, lang, setLang } from './i18n.js';
import { botStep } from './bot.js';

const SAVE = 'fanshen-save-v1';
const fmt = G.fmt;
const app = document.getElementById('app');
const modal = document.getElementById('modal');

let S = null;            // 遊戲狀態
let view = 0;            // 報表顯示哪個玩家
let busy = false;        // 動畫中
let visPos = {};         // 棋子畫面上的位置
let sheet = null;        // 自由行動視窗：'money' | null
let help = null;         // 名詞解釋
let stockQty = 1;
let ringView = null;     // null = 跟著目前玩家；'inner' | 'outer'
let confetti = 0;        // 撒花的時間戳
let quiz = null;         // 練習模式：{ cf, wrong, show, items }
// 自動模擬：S.auto = true 時所有玩家都由電腦操作
const SPEEDS = [1, 2, 4, 8, 32];
let speed = +localStorage.getItem('fanshen-speed') || 2;
let paused = false;
let autoRun = 0;         // 目前這個自動迴圈的編號（重新開始時舊迴圈會自己停）
let setup = loadSetup();

// ── 名詞解釋（函式：切換語言後重新產生）──────────────────
function glossary() {
  return {
    cashflow: [T('每月現金流', 'Monthly cash flow'), T('每個月「總收入 − 總支出」。發薪日拿到的就是這個數字。是負的話，每次發薪日都在倒貼。',
      'Total income minus total expenses each month. This is what you get on payday. If it is negative, you pay in every payday.')],
    passive: [T('被動收入', 'Passive income'), T('不用上班也會進來的錢：房租、股息、生意分潤。被動收入 > 總支出，你就財務自由了。',
      'Money that comes in without working: rent, dividends, business profits. When passive income > total expenses, you are financially free.')],
    down: [T('頭期款', 'Down payment'), T('買房或頂讓生意時先付的現金，剩下的跟銀行貸款。頭期越少，用越少的錢撐起越大的資產（但也有貸款）。',
      'The cash you pay up front for a property or business; the bank lends the rest. A small down payment controls a big asset with little money (but you carry a loan).')],
    mortgage: [T('貸款餘額', 'Loan balance'), T('還欠銀行的錢。賣掉資產時，賣價要先扣掉這筆才是你拿到的。',
      'What you still owe the bank. When you sell, this comes off the price before you get the rest.')],
    loan: [T('信用貸款', 'Personal loan'), T(`隨時可以借，每 10 萬每月要多繳 ${fmt(LOAN_PAY)}，上限是月薪 × ${LOAN_CAP_MONTHS}。借錢投資：賺的比利息多就划算，反之就慘。`,
      `Borrow any time. Every 100,000 costs ${fmt(LOAN_PAY)} a month; the limit is ${LOAN_CAP_MONTHS} × your salary. Borrowing to invest only pays if you earn more than the interest.`)],
    roi: [T('年報酬率', 'Annual return'), T('一年的收入 ÷ 你付出的現金（頭期）。例如付 10 萬、每月賺 1,000 → 一年 12,000 → 12%。',
      'One year of income ÷ the cash you put in. Pay 100,000 and earn 1,000 a month → 12,000 a year → 12%.')],
    etf: ['ETF', T('一次買進一籃子股票的基金，在股市交易。高股息 ETF 主打配息，大盤型 ETF 跟著整體股市走。',
      'A fund that holds a basket of stocks and trades like a stock. High-dividend ETFs focus on payouts; index ETFs follow the whole market.')],
    networth: [T('淨資產', 'Net worth'), T('你擁有的東西（現金、股票、房子）扣掉所有負債後剩下的價值。',
      'Everything you own (cash, stocks, property) minus everything you owe.')],
    outer: [T('自由人生', 'Free Life'), T(`被動收入 > 支出後就不用再為錢工作，晉升外圈。在外圈擲兩顆骰子，經過收租日領「被動收入 × ${OUTER_RENT.months} + 自由獎金 ${fmt(OUTER_RENT.bonus)}」。獲勝方法二選一：停在夢想格買下自己的夢想，或讓被動收入比晉升時再多 ${fmt(OUTER_GOAL)}。外圈不能借錢，也不會破產。`,
      `Once passive income > expenses you no longer work for money and move to the outer ring. Roll two dice there; passing Rent Day pays passive income × ${OUTER_RENT.months} + a ${fmt(OUTER_RENT.bonus)} freedom bonus. Win either way: land on a Dream square and buy your dream, or raise passive income ${fmt(OUTER_GOAL)} above where you started. No loans and no bankruptcy out here.`)],
    score: [T('分數', 'Score'), T('回合到了還沒人獲勝時，比「淨資產 + 被動收入 × 12」。',
      'If nobody has won when the rounds run out, compare net worth + passive income × 12.')],
  };
}

// ── 存讀檔 ──────────────────────────────────────────────
function save() { try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} }
function loadGame() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE));
    if (s) { // 舊版存檔補欄位
      s.promo = s.promo || []; s.lastDice = s.lastDice || [];
      for (const p of s.players) { p.ring = p.ring || 'inner'; p.base = p.base || 0; if (p.dream === undefined) p.dream = null; }
    }
    return s;
  } catch (e) { return null; }
}
function loadSetup() {
  try { const x = JSON.parse(localStorage.getItem('fanshen-setup')); if (x && x.rows) return x; } catch (e) {}
  return {
    count: 2, limit: 0, practice: false,
    rows: [0, 1, 2, 3].map((i) => ({ name: T(`玩家${i + 1}`, `Player ${i + 1}`), color: COLORS[i], avatar: AVATARS[i], jobId: JOBS[i * 2].id })),
  };
}
function saveSetup() { localStorage.setItem('fanshen-setup', JSON.stringify(setup)); }

// ── 小工具 ──────────────────────────────────────────────
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const Le = (x) => esc(L(x));
const q = (k) => `<button class="q" data-act="help" data-k="${k}">?</button>`;
const jobOf = (p) => JOBS.find((j) => j.id === p.jobId);
const jobName = (p) => L(jobOf(p).name);
const sign = (n) => (n > 0 ? '+' : '') + fmt(n);
const roundText = (n) => T(`第 ${n} 輪`, `Round ${n}`);
const lots = (n) => T(`${n} 張`, `${n} lot${n === 1 ? '' : 's'}`);
const sep = () => T('：', ': ');

function cellXY(i) {
  if (i <= 6) return [i, 0];
  if (i <= 12) return [6, i - 6];
  if (i <= 18) return [18 - i, 6];
  return [0, 24 - i];
}

const speedLabel = (v) => (v === 32 ? '⚡' : `${v}×`);
const speedBtns = () => SPEEDS.map((v) => `<button class="${v === speed ? 'on' : ''}" data-act="speed" data-v="${v}">${speedLabel(v)}</button>`).join('');

// 自動模擬控制列（固定在畫面上方，蓋在卡片視窗上面）
function autoBarHTML() {
  if (!S || !S.auto) return '';
  return `<div class="autobar">🤖 ${S.phase === 'over' ? T('模擬結束', 'Finished') : paused ? T('暫停中', 'Paused') : T('自動模擬中', 'Auto-playing')}
    ${S.phase === 'over' ? '' : `<button class="btn small" data-act="pause">${paused ? '▶' : '⏸'}</button>`}
    <span class="speeds">${speedBtns()}</span></div>`;
}

// 右下角：靜音、語言
function cornerHTML() {
  return `<div class="corner">
    <button class="btn small" data-act="mute" aria-label="${T('靜音', 'Mute')}">${Snd.muted ? '🔇' : '🔊'}</button>
    <button class="btn small" data-act="lang" aria-label="${T('切換英文', 'Switch to Chinese')}">${T('EN', '中文')}</button>
  </div>`;
}

// ══ 開局畫面 ═════════════════════════════════════════════
function renderSetup() {
  const saved = loadGame();
  const rows = setup.rows.slice(0, setup.count).map((r, i) => {
    const job = JOBS.find((j) => j.id === r.jobId);
    const exp = job.tax + job.living + (job.housing ? job.housing.payment : 0) + job.liabs.reduce((a, l) => a + l.payment, 0);
    return `
    <div class="prow" style="--c:${r.color}">
      <div class="prow-top">
        <span class="big-avatar">${r.avatar}</span>
        <input data-row="${i}" data-f="name" value="${esc(r.name)}" maxlength="10" aria-label="${T('名字', 'Name')}">
      </div>
      <div class="pick">${AVATARS.map((a) => `<button class="${a === r.avatar ? 'on' : ''}" data-act="pick" data-row="${i}" data-f="avatar" data-v="${a}">${a}</button>`).join('')}</div>
      <div class="pick colors">${COLORS.map((c) => `<button class="sw ${c === r.color ? 'on' : ''}" style="background:${c}" data-act="pick" data-row="${i}" data-f="color" data-v="${c}" aria-label="${T('顏色', 'Color')}"></button>`).join('')}</div>
      <select data-row="${i}" data-f="jobId">${JOBS.map((j) => `<option value="${j.id}" ${j.id === r.jobId ? 'selected' : ''}>${j.emoji} ${Le(j.name)}</option>`).join('')}</select>
      <div class="jobline">${T('月薪', 'Salary')} ${fmt(job.salary)}｜${T('支出', 'Expenses')} ${fmt(exp)}｜${T('現金流', 'Cash flow')} <b>${fmt(job.salary - exp)}</b>｜${T('存款', 'Savings')} ${fmt(job.savings)}</div>
    </div>`;
  }).join('');

  app.innerHTML = `
  <div class="setup">
    <h1>🏢 ${T('翻身吧！社畜', 'Clock Out Forever!')}</h1>
    <p class="sub">${T('台灣版理財桌遊｜讓<b>被動收入</b>大於<b>每月支出</b>，就能翻身財務自由！',
      'A Taiwan money board game | Get your <b>passive income</b> above your <b>monthly expenses</b> and you are free!')}</p>
    ${saved && saved.phase !== 'over' ? `<button class="btn primary wide" data-act="continue">▶ ${T(`繼續上一局（第 ${saved.round} 輪）`, `Continue last game (round ${saved.round})`)}</button>` : ''}
    <div class="count">${T('玩家人數', 'Players')}
      ${[1, 2, 3, 4].map((n) => `<button class="${n === setup.count ? 'on' : ''}" data-act="count" data-v="${n}">${n}</button>`).join('')}
    </div>
    <div class="prows">${rows}</div>
    <div class="count">${T('回合上限', 'Round limit')} ${q('score')}
      ${[0, 15, 20, 30].map((n) => `<button class="${n === (setup.limit || 0) ? 'on' : ''}" data-act="limit" data-v="${n}">${n ? T(`${n} 輪`, `${n}`) : T('不限', 'None')}</button>`).join('')}
    </div>
    <label class="toggle"><input type="checkbox" id="practiceChk" ${setup.practice ? 'checked' : ''}> 📝 ${T('練習模式', 'Practice mode')}<small>${T('發薪日先自己算每月現金流', 'work out your cash flow on payday')}</small></label>
    <button class="btn primary wide" data-act="start">${T('開始遊戲', 'Start game')}</button>
    <div class="autobox">
      <button class="btn wide" data-act="startauto">🤖 ${T('自動模擬：看電腦自己玩', 'Auto-play: watch the computer play')}</button>
      <div class="count">${T('速度', 'Speed')} ${speedBtns()}</div>
      <p class="hint">${T('選好人數和職業後按這裡，所有玩家都由電腦操作。可以隨時暫停、換速度。', 'Pick players and jobs, then tap here. The computer plays every seat; pause or change speed any time.')}</p>
    </div>
    <details class="rules"><summary>${T('怎麼玩？', 'How to play')}</summary>
      <ol>${T(`
        <li>輪到你就擲骰子，在棋盤上前進。</li>
        <li>💰 經過或停在<b>發薪日</b>：領每月現金流（薪水 + 被動收入 − 支出）。</li>
        <li>💡 <b>機會</b>：選小投資（股票、小生意）或大投資（房地產、加盟店）。不想買可以轉讓給別人喊價。</li>
        <li>🛍️ <b>亂花錢</b>、📈 <b>市場動態</b>、👶 <b>人生事件</b>：生活就是這麼突然。</li>
        <li>錢不夠可以借信用貸款；付不出來會被迫賣資產，最後破產出局。</li>
        <li>🎉 <b>被動收入 > 每月總支出</b>：財務自由，晉升外圈「自由人生」，選一個夢想。</li>
        <li>🌈 在外圈停在<b>夢想格</b>買下你的夢想，或讓<b>被動收入再多 ${fmt(OUTER_GOAL)}</b>，就獲勝！</li>`, `
        <li>On your turn, roll the die and move around the board.</li>
        <li>💰 Pass or land on <b>Payday</b>: collect your monthly cash flow (salary + passive income − expenses).</li>
        <li>💡 <b>Deal</b>: pick a small deal (stocks, side businesses) or a big deal (property, franchises). Don't want it? Auction it to the other players.</li>
        <li>🛍️ <b>Splurge</b>, 📈 <b>Market</b>, 👶 <b>Life</b>: life happens.</li>
        <li>Short on cash? Take a personal loan. If you still can't pay, you must sell assets, and in the end you go bankrupt.</li>
        <li>🎉 <b>Passive income > total monthly expenses</b>: you're free! Move up to the outer ring, Free Life, and pick a dream.</li>
        <li>🌈 Out there, land on a <b>Dream</b> square and buy your dream, or raise <b>passive income by another ${fmt(OUTER_GOAL)}</b>, to win!</li>`)}
      </ol>
      <p class="hint">${T('提示：薪水高的人支出也高。薪水低反而比較容易翻身？', 'Tip: big salaries come with big expenses. Maybe a small salary is easier to escape?')}</p>
    </details>
  </div>${cornerHTML()}`;
}

// ══ 遊戲畫面 ═════════════════════════════════════════════
const shownRing = () => ringView || G.cur(S).ring;
const ringName = (r) => (r === 'outer' ? T('🌈 自由人生', '🌈 Free Life') : T('🏢 打卡人生', '🏢 Clock-In Life'));

function boardSVG(ring) {
  const C = 100;
  const B = ring === 'outer' ? OUTER_BOARD : INNER_BOARD;
  const INFO = ring === 'outer' ? OUTER_INFO : SQUARE_INFO;
  let cells = '';
  for (let i = 0; i < B.length; i++) {
    const [x, y] = cellXY(i);
    const info = INFO[B[i]];
    cells += `<g class="cell">
      <rect x="${x * C + 3}" y="${y * C + 3}" width="${C - 6}" height="${C - 6}" rx="14" fill="${info.color}" />
      <text x="${x * C + 50}" y="${y * C + 52}" class="ce">${info.emoji}</text>
      <text x="${x * C + 50}" y="${y * C + 82}" class="cn">${Le(info.name)}</text>
    </g>`;
  }
  return `<svg viewBox="0 0 700 700" class="board ${ring}" role="img" aria-label="${T('棋盤', 'Board')}">${cells}<g id="tokens">${tokensSVG()}</g></svg>`;
}

function tokensSVG() {
  const off = [[-24, -24], [24, -24], [-24, 24], [24, 24]];
  const ring = shownRing();
  return S.players.filter((p) => !p.out && p.ring === ring).map((p) => {
    const [x, y] = cellXY(visPos[p.id] ?? p.pos);
    const [dx, dy] = off[p.id];
    const cx = x * 100 + 50 + dx, cy = y * 100 + 50 + dy;
    const me = p.id === S.cur;
    return `<g class="token ${me ? 'me' : ''}">
      <circle cx="${cx}" cy="${cy}" r="${me ? 22 : 18}" fill="#fff" stroke="${p.color}" stroke-width="${me ? 6 : 4}"/>
      <text x="${cx}" y="${cy + 1}" class="te">${p.avatar}</text></g>`;
  }).join('');
}

const DIE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

function centerHTML() {
  const p = G.cur(S);
  let btn = '';
  if (S.phase === 'over') btn = `<button class="btn primary" data-act="showover">🏆 ${T('看結果', 'Results')}</button>`;
  else if (busy) btn = `<div class="hint">${T('移動中…', 'Moving…')}</div>`;
  else if (S.phase === 'roll') btn = `<button class="btn primary big" data-act="roll">🎲 ${T('擲骰子', 'Roll')}</button>`;
  else if (S.phase === 'free') btn = `<button class="btn primary big" data-act="end">✅ ${T('結束回合', 'End turn')}</button>`;
  else btn = `<button class="btn" data-act="reopen">${T('查看卡片', 'Show card')}</button>`;
  const ring = shownRing();
  const dice = S.lastDice && S.lastDice.length ? S.lastDice.map((d) => DIE[d] || d).join('') : '🎲';
  const where = ringName(p.ring).slice(3);
  return `
    <div class="logo">${ringName(ring)}</div>
    <div class="turn" style="--c:${p.color}"><span class="av">${p.avatar}</span> ${esc(p.name)}<small>${p.ring === 'outer' ? T('已財務自由', 'Financially free') : jobName(p)}</small></div>
    ${ring !== p.ring ? `<div class="hint">${T(`（${esc(p.name)} 在${where}）`, `(${esc(p.name)} is in ${where})`)}</div>` : ''}
    <div class="die ${busy ? 'rolling' : ''}" id="die">${dice}</div>
    ${btn}
    ${S.phase === 'free' && !busy ? `<div class="hint">${T('可以先借錢、賣股票、還債再結束', 'You can borrow, sell stocks or repay debts before ending')}</div>` : ''}`;
}

// 報表的每一行收入／支出：[名稱 HTML, 金額]
function incomeItems(p) {
  const rows = [[T('薪水', 'Salary'), p.salary]];
  for (const a of p.assets) {
    const v = G.assetCf(S, a);
    if (v) rows.push([`${Le(G.assetName(a))}${a.type === 'stock' ? ` ×${a.qty}` : ''}`, v]);
  }
  return rows;
}
function expenseItems(p) {
  return [
    [T('稅金＋勞健保', 'Taxes & insurance'), p.tax], [T('生活費', 'Living costs'), p.living],
    ...(p.housing ? [[Le(p.housing.name), p.housing.payment]] : []),
    ...p.liabs.map((l) => [Le(l.name), l.payment]),
    ...(p.children ? [[`${T('小孩', 'Kids')} ×${p.children}`, G.childCost(p)]] : []),
    ...(p.loanUnits ? [[T('信用貸款', 'Personal loan'), G.loanPayment(p)]] : []),
  ];
}

function statementHTML(p) {
  const exp = G.expenses(p), pas = G.passive(S, p), cf = G.cashflow(S, p);
  const hide = quiz && p.id === S.cur; // 練習模式算現金流時，先把總數藏起來
  const H = (html) => (hide ? '？' : html);
  const pct = exp ? Math.min(100, (pas / exp) * 100) : 0;
  const incRows = incomeItems(p).map(([n, v], i) => `<tr class="${i ? 'pas' : ''}"><td>${n}</td><td>${i ? sign(v) : fmt(v)}</td></tr>`);
  const expRows = expenseItems(p).map(([n, v]) => `<tr><td>${n}</td><td>${fmt(v)}</td></tr>`).join('');

  const assets = p.assets.map((a) => {
    if (a.type === 'stock') {
      const pr = S.prices[a.sym], diff = (pr - a.avg) * a.qty;
      return `<li><b>📊 ${Le(STOCKS[a.sym].name)}</b> ${lots(a.qty)}｜${T('市價', 'Price')} ${fmt(pr)}｜${T('成本', 'Cost')} ${fmt(a.avg)}
        <span class="${diff >= 0 ? 'up' : 'down'}">${sign(diff)}</span></li>`;
    }
    return `<li><b>${a.type === 're' ? '🏠' : '🏪'} ${Le(a.name)}</b>｜${T('成本', 'Cost')} ${fmt(a.cost)}｜${T('貸款', 'Loan')} ${fmt(a.mortgage)}｜${T('每月', 'Monthly')} ${sign(a.cf)}</li>`;
  }).join('') || `<li class="none">${T('還沒有資產', 'No assets yet')}</li>`;

  const debts = [
    ...p.liabs.map((l) => `<li>${Le(l.name)} ${fmt(l.balance)}</li>`),
    ...(p.loanUnits ? [`<li>${T('信用貸款', 'Personal loan')} ${fmt(p.loanUnits * LOAN_UNIT)}</li>`] : []),
    ...p.assets.filter((a) => a.mortgage > 0).map((a) => `<li>${Le(a.name)}${T('貸款', ' loan')} ${fmt(a.mortgage)}</li>`),
  ].join('') || `<li class="none">${T('無負債 👍', 'Debt-free 👍')}</li>`;

  return `
  <div class="stmt" style="--c:${p.color}">
    <div class="stmt-head"><span class="av">${p.avatar}</span><b>${esc(p.name)}</b><span class="job">${jobOf(p).emoji} ${jobName(p)}</span>
      ${p.out ? `<span class="tag out">${T('已破產', 'Bankrupt')}</span>` : ''}${p.skip ? `<span class="tag">${T('失業中', 'Unemployed')} ${p.skip}</span>` : ''}</div>
    <div class="kpis">
      <div class="kpi"><span>${T('現金', 'Cash')}</span><b>${fmt(p.cash)}</b></div>
      <div class="kpi"><span>${T('每月現金流', 'Monthly cash flow')} ${q('cashflow')}</span><b class="${cf >= 0 ? 'up' : 'down'}">${H(sign(cf))}</b></div>
    </div>
    ${p.ring === 'outer' ? outerGoalHTML(p) : `<div class="progress">
      <div class="plabel">${T('財務自由進度', 'Road to freedom')} ${q('passive')}<span>${T('被動收入', 'Passive')} ${H(fmt(pas))} / ${T('總支出', 'Expenses')} ${H(fmt(exp))}</span></div>
      <div class="bar"><i style="width:${pct}%"></i></div>
    </div>`}
    <div class="two">
      <table><caption>${T('收入', 'Income')} ${H(fmt(G.income(S, p)))}</caption>${incRows.join('')}</table>
      <table><caption>${T('支出', 'Expenses')} ${H(fmt(exp))}</caption>${expRows}</table>
    </div>
    <h4>${T('資產', 'Assets')}</h4><ul class="list">${assets}</ul>
    <h4>${T('負債', 'Liabilities')}</h4><ul class="list">${debts}</ul>
    <div class="nw">${T('淨資產', 'Net worth')} ${q('networth')} <b>${fmt(G.netWorth(S, p))}</b></div>
  </div>`;
}

function outerGoalHTML(p) {
  const dr = DREAMS[p.dream], pas = G.passive(S, p);
  const goal = G.outerGoal(p);
  const a = Math.min(100, Math.max(0, ((pas - p.base) / OUTER_GOAL) * 100));
  const b = Math.min(100, (p.cash / dr.cost) * 100);
  return `<div class="outerbox">
    <div class="otitle">${ringName('outer')} ${q('outer')}</div>
    <div class="plabel">${T('路線一：買下夢想', 'Path 1: buy your dream')} ${dr.emoji} ${Le(dr.name)}<span>${T('現金', 'Cash')} ${fmt(p.cash)} / ${fmt(dr.cost)}</span></div>
    <div class="bar"><i style="width:${b}%"></i></div>
    <div class="plabel">${T(`路線二：被動收入再多 ${fmt(OUTER_GOAL)}`, `Path 2: passive income +${fmt(OUTER_GOAL)}`)}<span>${fmt(pas)} / ${fmt(goal)}</span></div>
    <div class="bar"><i style="width:${a}%"></i></div>
  </div>`;
}

function renderGame() {
  const keepScroll = document.querySelector('.panel')?.scrollTop || 0;
  const p = G.cur(S);
  const chips = S.players.map((x) => `
    <button class="chip ${x.id === view ? 'on' : ''} ${x.out ? 'outp' : ''} ${x.id === S.cur ? 'cur' : ''}" style="--c:${x.color}" data-act="view" data-v="${x.id}">
      ${x.avatar} ${esc(x.name)}${x.ring === 'outer' ? ' 🌈' : ''}<small>${fmt(x.cash)}</small></button>`).join('');
  const canAct = G.canAct(S) && !busy && !S.pending;
  app.innerHTML = `
  <header class="top">
    <b>🏢 ${T('翻身吧！社畜', 'Clock Out Forever!')}</b>
    <span>${S.roundLimit ? T(`第 ${S.round} / ${S.roundLimit} 輪`, `Round ${S.round} / ${S.roundLimit}`) : roundText(S.round)}</span>
    <button class="btn small ghost" data-act="menu">☰</button>
  </header>
  <main class="game">
    <section class="left">
      ${S.players.some((x) => x.ring === 'outer') ? `<div class="ringtabs">
        ${['inner', 'outer'].map((r) => `<button class="${shownRing() === r ? 'on' : ''}" data-act="ring" data-v="${r}">${ringName(r)}
          ${S.players.filter((x) => !x.out && x.ring === r).map((x) => x.avatar).join('')}</button>`).join('')}
      </div>` : ''}
      <div class="board-wrap">${boardSVG(shownRing())}<div class="center">${centerHTML()}</div></div>
    </section>
    <section class="panel">
      <div class="chips">${chips}</div>
      ${canAct ? `<div class="actions">
        <span>${p.avatar} ${T(`${esc(p.name)} 的理財操作：`, `${esc(p.name)}'s money moves:`)}</span>
        <button class="btn small" data-act="sheet">💼 ${T('借錢／還錢／賣股票', 'Borrow / repay / sell stocks')}</button>
      </div>` : ''}
      ${statementHTML(S.players[view])}
      <h4>${T('紀錄', 'Log')}</h4>
      <ul class="log">${S.log.slice(0, 10).map((l) => `<li><small>${T(`第${l.r}輪`, `R${l.r}`)}</small> ${Le(l.text)}</li>`).join('')}</ul>
    </section>
  </main>${cornerHTML()}${autoBarHTML()}`;
  const panel = document.querySelector('.panel');
  if (panel) panel.scrollTop = keepScroll;
  renderModal();
}

// ══ 視窗 ═════════════════════════════════════════════════
function cardBox(icon, title, body, color) {
  return `<div class="card" style="--cc:${color || '#3fb6a8'}"><div class="card-h">${icon} ${title}</div><div class="card-b">${body}</div></div>`;
}
const linesHTML = (lines) => (lines && lines.length ? `<ul class="lines">${lines.map((l) => `<li>${Le(l)}</li>`).join('')}</ul>` : '');
const OK = () => T('好', 'OK');

function modalContent() {
  if (help) {
    const [t, d] = glossary()[help];
    return cardBox('❓', t, `<p>${d}</p><button class="btn primary wide" data-act="closehelp">${T('懂了', 'Got it')}</button>`, '#8a5a3b');
  }
  if (quiz) return quizHTML();
  if (S.phase === 'over' && !S.pending) return overHTML();
  const pd = S.pending;
  const p = G.cur(S);
  if (!pd) return sheet === 'money' ? moneySheet() : '';

  if (pd.type === 'skip') {
    return cardBox('😮‍💨', T('失業中', 'Unemployed'), `<p>${p.avatar} ${T(`${esc(p.name)} 還在找工作，這回合休息（還剩 ${pd.left} 回合）。`,
      `${esc(p.name)} is still job hunting and skips this turn (${pd.left} left).`)}</p>
      <button class="btn primary wide" data-act="ackskip">${OK()}</button>`, '#b388e0');
  }
  if (pd.type === 'info') {
    return cardBox(pd.icon || '📄', Le(pd.title) + (pd.name ? sep() + Le(pd.name) : ''),
      `${pd.text ? `<p>${Le(pd.text)}</p>` : ''}${linesHTML(pd.lines)}
       <button class="btn primary wide" data-act="ack">${OK()}</button>`, (p.ring === 'outer' ? OUTER_INFO[OUTER_BOARD[p.pos]] : SQUARE_INFO[INNER_BOARD[p.pos]])?.color);
  }
  if (pd.type === 'choose') {
    return cardBox('💡', T('機會來了！', 'A deal!'), `${linesHTML(pd.pre)}
      <p>${T(`你現在有 <b>${fmt(p.cash)}</b>，可以再借 ${fmt(G.loanRoom(p) * LOAN_UNIT)}。要看哪一種？`,
        `You have <b>${fmt(p.cash)}</b> and can borrow ${fmt(G.loanRoom(p) * LOAN_UNIT)} more. Which kind?`)}</p>
      <div class="choose">
        <button class="btn opt" data-act="deal" data-v="small"><b>🪙 ${T('小投資', 'Small deal')}</b><small>${T('5 萬以下：股票、ETF、小生意', 'Under 50,000: stocks, ETFs, side businesses')}</small></button>
        <button class="btn opt" data-act="deal" data-v="big"><b>🏢 ${T('大投資', 'Big deal')}</b><small>${T('頭期 30 萬以上：房地產、加盟店', '300,000+ down: property, franchises')}</small></button>
      </div>`, SQUARE_INFO.O.color);
  }
  if (pd.type === 'deal') return dealHTML(p);
  if (pd.type === 'promote') {
    const w = S.players[pd.pid];
    return cardBox('🎉', T(`${w.avatar} ${esc(w.name)} 財務自由了！`, `${w.avatar} ${esc(w.name)} is financially free!`), `${T(`
      <p>被動收入 <b>${fmt(G.passive(S, w))}</b> 超過每月支出 <b>${fmt(G.expenses(w))}</b>。不用再為錢上班了！</p>
      <p>晉升外圈「🌈 自由人生」：擲兩顆骰子，收租日領 被動收入 × ${OUTER_RENT.months} + ${fmt(OUTER_RENT.bonus)}。</p>
      <p><b>選一個你的夢想</b>（停在夢想格、現金夠就能買下 → 獲勝）：</p>`, `
      <p>Passive income <b>${fmt(G.passive(S, w))}</b> beats monthly expenses <b>${fmt(G.expenses(w))}</b>. No more working for money!</p>
      <p>Move up to 🌈 Free Life: roll two dice; Rent Day pays passive income × ${OUTER_RENT.months} + ${fmt(OUTER_RENT.bonus)}.</p>
      <p><b>Pick your dream</b> (land on a Dream square with enough cash to buy it → you win):</p>`)}
      <div class="dreams">${DREAMS.map((d, i) => `<button class="btn opt" data-act="dreampick" data-v="${i}"><b>${d.emoji} ${Le(d.name)}</b><small>${fmt(d.cost)}</small></button>`).join('')}</div>
      <p class="hint">${T(`或者讓被動收入再多 ${fmt(OUTER_GOAL)}（到 ${fmt(G.passive(S, w) + OUTER_GOAL)}）也算贏。`,
        `Or win by raising passive income another ${fmt(OUTER_GOAL)} (to ${fmt(G.passive(S, w) + OUTER_GOAL)}).`)}</p>`, '#e46fa6');
  }
  if (pd.type === 'dream') {
    const dr = DREAMS[p.dream];
    const can = p.cash >= dr.cost;
    return cardBox('🌈', T('夢想格', 'Dream square'), `${linesHTML(pd.pre)}
      <div class="dreambig">${dr.emoji}<b>${Le(dr.name)}</b><span>${fmt(dr.cost)}</span></div>
      ${can ? `<button class="btn primary wide big" data-act="buydream">${T('實現夢想！', 'Live the dream!')}</button>`
        : `<p class="hint">${T(`現金 ${fmt(p.cash)}，還差 ${fmt(dr.cost - p.cash)}。多賺一點再回來！`, `Cash ${fmt(p.cash)}, still ${fmt(dr.cost - p.cash)} short. Come back richer!`)}</p>`}
      <button class="btn wide" data-act="pass">${can ? T('先不要', 'Not yet') : OK()}</button>`, OUTER_INFO.W.color);
  }
  if (pd.type === 'odeal') {
    const c = OUTER_DEALS[pd.i];
    const can = p.cash >= c.cost;
    return cardBox('🚀', Le(c.name), `${linesHTML(pd.pre)}<p>${Le(c.text)}</p>
      <div class="facts"><div>${T('投資金額（只能用現金）', 'Cost (cash only)')} <b>${fmt(c.cost)}</b></div>
        <div>${T('每月被動收入', 'Passive income')} <b class="up">+${fmt(c.cf)}</b>${c.gamble ? T(`（擲出 ${c.gamble} 以上才成功）`, ` (needs a roll of ${c.gamble}+)`) : ''}</div>
        <div>${T('離目標還差', 'Left to goal')} ${fmt(Math.max(0, G.outerGoal(p) - G.passive(S, p)))}</div></div>
      ${can ? `<button class="btn primary wide" data-act="buyouter">${c.gamble ? T('🎲 投資並擲骰', '🎲 Invest and roll') : T('投資', 'Invest')}</button>`
        : `<p class="hint">${T(`現金不夠（還差 ${fmt(c.cost - p.cash)}）。`, `Not enough cash (${fmt(c.cost - p.cash)} short).`)}</p>`}
      <button class="btn wide" data-act="pass">${T('不要', 'Pass')}</button>`, OUTER_INFO.I.color);
  }
  if (pd.type === 'auction') return auctionHTML();
  if (pd.type === 'market') {
    const rows = pd.offers.map((o, i) => {
      const owner = S.players[o.pid];
      const a = owner.assets.find((x) => x.id === o.aid);
      const name = a ? L(a.name) : T('（已處理）', '(gone)');
      return `<li class="offer"><span>${owner.avatar} ${esc(owner.name)}${sep()}<b>${esc(name)}</b><br>
        <small>${T(`出價 ${fmt(o.price)}，扣掉貸款拿到 <b>${fmt(o.net)}</b>`, `Offer ${fmt(o.price)}, you get <b>${fmt(o.net)}</b> after the loan`)}</small></span>
        ${o.sold ? `<span class="tag">${T('已賣出', 'Sold')}</span>` : a ? `<button class="btn small primary" data-act="sell" data-v="${i}">${T('賣', 'Sell')}</button>` : ''}</li>`;
    }).join('');
    return cardBox('📈', T('市場動態', 'Market News'), `<p>${Le(pd.text)}</p>${linesHTML(pd.lines)}
      <p class="hint">${T('持有的人可以決定要不要賣（不賣就繼續收租）。', 'Owners decide whether to sell (or keep collecting income).')}</p>
      <ul class="offers">${rows}</ul><button class="btn primary wide" data-act="ack">${T('完成', 'Done')}</button>`, SQUARE_INFO.M.color);
  }
  return '';
}

// 練習模式：發薪日先自己算
function quizHTML() {
  const p = G.cur(S);
  if (quiz.show) {
    return cardBox('📝', T('答案', 'Answer'), `<p>${T('每月現金流 = 收入 − 支出', 'Cash flow = income − expenses')} = <b>${sign(quiz.cf)}</b></p>
      <p class="hint">${T('收入：薪水 + 被動收入（房租、股息、生意）。支出：稅、生活費、房租或房貸、各種貸款、小孩。',
        'Income: salary + passive income (rent, dividends, businesses). Expenses: taxes, living costs, rent or mortgage, loans, kids.')}</p>
      <button class="btn primary wide" data-act="quizok">${T('知道了', 'Got it')}</button>`, SQUARE_INFO.P.color);
  }
  const table = (rows) => rows.map(([n, v]) => `<tr><td>${n}</td><td>${fmt(v)}</td></tr>`).join('');
  return cardBox('📝', T('發薪日！先算算看', 'Payday! Do the math first'), `
    <p>${p.avatar} ${T(`${esc(p.name)}，你的<b>每月現金流</b>（總收入 − 總支出）是多少？`, `${esc(p.name)}, what is your <b>monthly cash flow</b> (total income − total expenses)?`)}${q('cashflow')}</p>
    <div class="two">
      <table><caption>${T('收入', 'Income')}</caption>${table(quiz.items[0])}</table>
      <table><caption>${T('支出', 'Expenses')}</caption>${table(quiz.items[1])}</table>
    </div>
    ${quiz.wrong ? `<p class="down">${T(`不對喔，再算一次（第 ${quiz.wrong} 次）。`, `Not quite, try again (miss #${quiz.wrong}).`)}</p>` : ''}
    <div class="custom"><input id="quizIn" type="text" inputmode="numeric" placeholder="${T('例如 6000 或 -3000', 'e.g. 6000 or -3000')}"><button class="btn primary" data-act="quizgo">${T('送出', 'Check')}</button></div>
    <button class="btn wide" data-act="quizpeek">${T('看答案', 'Show answer')}</button>`, SQUARE_INFO.P.color);
}

function dealHTML(p) {
  const c = G.pendingCard(S);
  if (c.kind === 'stock') {
    const st = STOCKS[c.sym];
    const own = p.assets.find((a) => a.type === 'stock' && a.sym === c.sym);
    const maxCash = Math.floor(p.cash / c.price);
    const maxLoan = Math.floor((p.cash + G.loanRoom(p) * LOAN_UNIT) / c.price);
    stockQty = Math.max(1, Math.min(stockQty, Math.max(1, maxLoan)));
    const cost = stockQty * c.price;
    const need = G.unitsNeeded(p, cost);
    const yieldPct = ((st.div * 12 / c.price) * 100).toFixed(1);
    const yieldTxt = st.div ? T(`每張每月配息 ${fmt(st.div)}（年殖利率約 ${yieldPct}%）`, `Pays ${fmt(st.div)} per lot each month (about ${yieldPct}% a year)`)
      : T('不配息，只能賺價差', 'No dividend: you can only profit by selling higher');
    return cardBox('📊', Le(st.name), `
      <p>${Le(c.text)}</p>
      <p class="hint">${Le(st.info)} ${st.div ? q('etf') : ''}</p>
      <div class="facts"><div>${T('每張', 'Per lot')} <b>${fmt(c.price)}</b></div><div>${yieldTxt}</div>
      ${own ? `<div>${T(`你已經有 ${own.qty} 張（平均成本 ${fmt(own.avg)}）`, `You already own ${lots(own.qty)} (avg cost ${fmt(own.avg)})`)}</div>` : ''}</div>
      ${maxLoan >= 1 ? `
      <div class="qty"><button class="btn small" data-act="qty" data-v="-10">-10</button><button class="btn small" data-act="qty" data-v="-1">-1</button>
        <b>${lots(stockQty)}</b><button class="btn small" data-act="qty" data-v="1">+1</button><button class="btn small" data-act="qty" data-v="10">+10</button></div>
      <p class="center-t">${T('總共', 'Total')} <b>${fmt(cost)}</b>${st.div ? T(`，每月配息 +${fmt(st.div * stockQty)}`, `, dividends +${fmt(st.div * stockQty)}/month`) : ''}</p>
      ${need === 0 ? `<button class="btn primary wide" data-act="buystock">${T('買進', 'Buy')}</button>` :
        `<button class="btn warn wide" data-act="buystock" data-loan="1">${T(`借 ${fmt(need * LOAN_UNIT)} 買進`, `Borrow ${fmt(need * LOAN_UNIT)} and buy`)} ${q('loan')}</button>`}
      <p class="hint">${T(`現金最多買 ${maxCash} 張。`, `With cash alone you can buy ${lots(maxCash)}.`)}</p>` : `<p class="hint">${T('錢不夠買一張。', "You can't afford a single lot.")}</p>`}
      ${own ? `<p class="hint">${T('要賣股票：先按「不買」，再到「💼 理財操作」用現在的市價賣。', 'To sell: tap "Pass", then use 💼 money moves to sell at the current price.')}</p>` : ''}
      <button class="btn wide" data-act="pass">${T('不買', 'Pass')}</button>`, SQUARE_INFO.O.color);
  }
  const roi = c.down > 0 ? ((c.cf * 12) / c.down) * 100 : 0;
  const need = G.unitsNeeded(p, c.down);
  const can = G.canAfford(p, c.down);
  const others = S.players.filter((x) => !x.out && x.id !== p.id).length;
  return cardBox(c.kind === 're' ? '🏠' : '🏪', Le(c.name), `
    <p>${Le(c.text)}</p>
    <div class="facts">
      <div>${T('總價', 'Price')} <b>${fmt(c.cost)}</b></div>
      <div>${T('頭期款', 'Down payment')} ${q('down')} <b>${fmt(c.down)}</b></div>
      ${c.cost > c.down ? `<div>${T('貸款', 'Loan')} ${q('mortgage')} ${fmt(c.cost - c.down)}</div>` : ''}
      <div>${T('每月收入（已扣貸款）', 'Monthly income (after loan)')} <b class="${c.cf >= 0 ? 'up' : 'down'}">${sign(c.cf)}</b></div>
      <div>${T('年報酬率', 'Annual return')} ${q('roi')} <b>${roi.toFixed(0)}%</b></div>
    </div>
    ${need === 0 ? `<button class="btn primary wide" data-act="buydeal">${T('買下', 'Buy')}</button>` :
      can ? `<button class="btn warn wide" data-act="buydeal" data-loan="1">${T(`借 ${fmt(need * LOAN_UNIT)} 買下`, `Borrow ${fmt(need * LOAN_UNIT)} and buy`)} ${q('loan')}</button>` :
      `<p class="hint">${T(`就算借到上限也買不起（還差 ${fmt(c.down - p.cash - G.loanRoom(p) * LOAN_UNIT)}）。`,
        `Even with a maxed-out loan you are ${fmt(c.down - p.cash - G.loanRoom(p) * LOAN_UNIT)} short.`)}</p>`}
    ${others ? `<button class="btn wide" data-act="auction">🤝 ${T('轉讓給別人（喊價賺轉讓費）', 'Auction it (earn a transfer fee)')}</button>` : ''}
    <button class="btn wide" data-act="pass">${T('不要', 'Pass')}</button>`, SQUARE_INFO.O.color);
}

function auctionHTML() {
  const a = S.pending, c = G.pendingCard(S);
  const b = G.auctionBidder(S);
  const seller = S.players[a.seller];
  const max = G.maxBid(S, b);
  const min = a.high + 1000;
  const steps = [1000, 5000, 20000, 100000].map((d) => a.high + d).filter((v) => v <= max);
  const hi = a.highPid != null ? S.players[a.highPid] : null;
  return cardBox('🤝', T(`轉讓喊價：${Le(c.name)}`, `Auction: ${Le(c.name)}`), `
    <p>${seller.avatar} ${T(`${esc(seller.name)} 要轉讓這個機會。出價最高的人付「轉讓費」給 ${esc(seller.name)}，再自己付頭期 ${fmt(c.down)} 買下（每月 ${sign(c.cf)}）。`,
      `${esc(seller.name)} is passing on this deal. The highest bidder pays ${esc(seller.name)} a transfer fee, then pays the ${fmt(c.down)} down payment (${sign(c.cf)}/month).`)}</p>
    <div class="facts"><div>${T('目前最高：', 'Highest bid: ')}<b>${hi ? `${hi.avatar} ${esc(hi.name)} ${fmt(a.high)}` : T('還沒有人出價', 'no bids yet')}</b></div>
    <div>${T('還在喊價：', 'Still bidding: ')}${a.bidders.map((id) => S.players[id].avatar).join(' ')}</div></div>
    <div class="bidder" style="--c:${b.color}">${b.avatar} <b>${esc(b.name)}</b>${T('，要出多少？', ', your bid?')}<small>${T(`（最多 ${fmt(max)}）`, ` (max ${fmt(max)})`)}</small></div>
    ${min <= max ? `<div class="bids">${steps.map((v) => `<button class="btn primary" data-act="bid" data-v="${v}">${fmt(v)}</button>`).join('')}</div>
      <div class="custom"><input id="bidIn" type="number" inputmode="numeric" step="1000" min="${min}" max="${max}" placeholder="${T('自己輸入金額', 'Enter an amount')}"><button class="btn" data-act="bidc">${T('出價', 'Bid')}</button></div>`
      : `<p class="hint">${T('你的錢不夠再加價了。', "You can't afford to bid higher.")}</p>`}
    <button class="btn wide" data-act="passbid">${T('放棄', 'Drop out')}</button>`, '#f0a202');
}

function moneySheet() {
  const p = G.cur(S);
  const stocks = p.assets.filter((a) => a.type === 'stock');
  const room = G.loanRoom(p);
  return cardBox('💼', T(`${p.avatar} ${esc(p.name)} 的理財操作`, `${p.avatar} ${esc(p.name)}'s money moves`), `
    <h4>${T('信用貸款', 'Personal loan')} ${q('loan')}</h4>
    <p class="hint">${T(`已借 ${fmt(p.loanUnits * LOAN_UNIT)}（每月繳 ${fmt(G.loanPayment(p))}），`, `Borrowed ${fmt(p.loanUnits * LOAN_UNIT)} (${fmt(G.loanPayment(p))}/month). `)}${p.ring === 'outer'
      ? T('自由人生不能再借錢', 'No borrowing in Free Life') : T(`還能借 ${fmt(room * LOAN_UNIT)}`, `You can borrow ${fmt(room * LOAN_UNIT)} more`)}${T('。', '.')}</p>
    <div class="row">
      ${room >= 1 ? `<button class="btn small" data-act="borrow" data-v="1">${T('借 10 萬', 'Borrow 100k')}</button>` : ''}
      ${room >= 5 ? `<button class="btn small" data-act="borrow" data-v="5">${T('借 50 萬', 'Borrow 500k')}</button>` : ''}
      ${p.loanUnits && p.cash >= LOAN_UNIT ? `<button class="btn small" data-act="repay" data-v="1">${T('還 10 萬', 'Repay 100k')}</button>` : ''}
      ${p.loanUnits && p.cash >= p.loanUnits * LOAN_UNIT ? `<button class="btn small" data-act="repay" data-v="${p.loanUnits}">${T('全部還清', 'Repay all')}</button>` : ''}
    </div>
    <h4>${T('賣股票（照目前市價）', 'Sell stocks (at current price)')}</h4>
    ${stocks.length ? `<ul class="list">${stocks.map((a) => {
      const pr = S.prices[a.sym];
      return `<li>${Le(STOCKS[a.sym].name)} ${lots(a.qty)}｜${T('市價', 'Price')} ${fmt(pr)}（${T('成本', 'cost')} ${fmt(a.avg)}）
        <button class="btn small" data-act="sellstock" data-sym="${a.sym}" data-v="1">${T('賣 1 張', 'Sell 1')}</button>
        <button class="btn small" data-act="sellstock" data-sym="${a.sym}" data-v="${a.qty}">${T('全賣', 'Sell all')} ${fmt(pr * a.qty)}</button></li>`;
    }).join('')}</ul>` : `<p class="hint">${T('沒有股票。', 'No stocks.')}</p>`}
    <h4>${T('提前還清負債', 'Pay off debts early')}</h4>
    <p class="hint">${T('付清餘額，那筆每月付款就消失，現金流變多。', 'Pay the balance and that monthly payment disappears, boosting your cash flow.')}</p>
    ${p.liabs.length ? `<ul class="list">${p.liabs.map((l) => `<li>${Le(l.name)}${sep()}${T('餘額', 'balance')} ${fmt(l.balance)}${T('，每月', ', monthly')} ${fmt(l.payment)}
      ${p.cash >= l.balance ? `<button class="btn small" data-act="payoff" data-v="${l.key}">${T('還清', 'Pay off')}</button>` : ''}</li>`).join('')}</ul>` : `<p class="hint">${T('沒有負債了！', 'No debts left!')}</p>`}
    <button class="btn primary wide" data-act="closesheet">${T('關閉', 'Close')}</button>`, '#8a5a3b');
}

function overHTML() {
  const w = S.winner != null ? S.players[S.winner] : null;
  let title, body;
  if (S.overReason === 'dream') {
    const dr = DREAMS[w.dream];
    title = T(`🌈 ${w.avatar} ${esc(w.name)} 實現夢想！`, `🌈 ${w.avatar} ${esc(w.name)} lives the dream!`);
    body = `<div class="dreambig">${dr.emoji}<b>${Le(dr.name)}</b></div><p>${T(`從${jobName(w)}一路翻身，夢想成真！`, `From ${jobName(w)} all the way to a dream come true!`)}</p>`;
  } else if (S.overReason === 'passive') {
    title = T(`🏆 ${w.avatar} ${esc(w.name)} 被動收入大爆發！`, `🏆 ${w.avatar} ${esc(w.name)}'s passive income explodes!`);
    body = `<p>${T(`每月被動收入 ${fmt(G.passive(S, w))}，比晉升時多了 ${fmt(G.passive(S, w) - w.base)}。錢自己會長大了！`,
      `Passive income is ${fmt(G.passive(S, w))} a month, ${fmt(G.passive(S, w) - w.base)} more than at promotion. The money grows by itself now!`)}</p>`;
  } else if (S.overReason === 'limit') {
    title = T(`⏰ 時間到！${w.avatar} ${esc(w.name)} 分數最高`, `⏰ Time's up! ${w.avatar} ${esc(w.name)} has the top score`);
    body = `<p>${T('分數 = 淨資產 + 被動收入 × 12', 'Score = net worth + passive income × 12')} ${q('score')}</p>`;
  } else if (S.overReason === 'last') {
    title = T(`🏆 ${w.avatar} ${esc(w.name)} 撐到最後！`, `🏆 ${w.avatar} ${esc(w.name)} is the last one standing!`);
    body = `<p>${T('其他人都破產了。', 'Everyone else went bankrupt.')}</p>`;
  } else {
    title = T('💥 破產了', '💥 Bankrupt');
    body = `<p>${T('錢管不好，人生就 Game Over……再來一次吧！', 'Bad money habits mean game over... try again!')}</p>`;
  }
  const rank = [...S.players].sort((a, b) => (a.out - b.out) || G.score(S, b) - G.score(S, a))
    .map((p) => `<li>${p.avatar} ${esc(p.name)}（${jobName(p)}${p.ring === 'outer' ? '・🌈' : ''}）${T('分數', 'score')} ${fmt(G.score(S, p))}<br><small>${T('淨資產', 'Net worth')} ${fmt(G.netWorth(S, p))}｜${T('被動收入', 'Passive')} ${fmt(G.passive(S, p))}${p.out ? T('｜破產', '｜bankrupt') : ''}</small></li>`).join('');
  return cardBox('🏆', title, `${body}<ol class="rank">${rank}</ol>
    <button class="btn primary wide" data-act="newgame">${T('再玩一局', 'Play again')}</button>
    <button class="btn wide" data-act="closeover">${T('看一下棋盤', 'View the board')}</button>`, '#f6c445');
}

let overClosed = false;
function confettiHTML() {
  if (Date.now() - confetti > 3500) return '';
  const bits = ['🎉', '✨', '💰', '🎊', '🌈', '⭐'];
  return `<div class="confetti">${Array.from({ length: 36 }, (_, i) =>
    `<i style="left:${(i * 37) % 100}%;animation-delay:${(i % 9) * 0.12}s;animation-duration:${2 + (i % 5) * 0.3}s">${bits[i % bits.length]}</i>`).join('')}</div>`;
}

let menuOpen = false;
function menuHTML() {
  return cardBox('☰', T('選單', 'Menu'), `
    <button class="btn wide" data-act="togglepractice">📝 ${T('練習模式', 'Practice mode')}${sep()}${S.practice ? T('開', 'on') : T('關', 'off')}</button>
    <button class="btn wide" data-act="tosetup">${T('回到開始畫面（進度會保留）', 'Back to start screen (progress is saved)')}</button>
    <button class="btn warn wide" data-act="newgame">${T('放棄這局、重新開始', 'Quit this game and start over')}</button>
    <button class="btn primary wide" data-act="closemenu">${T('繼續玩', 'Keep playing')}</button>`, '#8a5a3b');
}

function renderModal() {
  let html = '';
  if (!S) html = help ? modalContent() : '';
  else if (menuOpen && !help) html = menuHTML();
  else if (!busy && !(S.phase === 'over' && overClosed && !help)) html = modalContent();
  modal.innerHTML = html ? `${confettiHTML()}<div class="sheet ${S && S.auto && S.phase !== 'over' ? 'auto' : ''}">${html}</div>` : '';
  modal.classList.toggle('hidden', !html);
}

// ══ 動作 ═════════════════════════════════════════════════
function render() {
  document.title = T('翻身吧！社畜', 'Clock Out Forever!');
  if (!S) { renderSetup(); renderModal(); return; }
  renderGame();
}

// 自動模擬 4 倍速以上不出聲，不然太吵
function sfx(name) { if (!(S && S.auto && speed >= 4)) Snd.play(name); }

function commit() {
  const wasBig = commit.last;
  const big = S && ((S.pending && S.pending.type === 'promote') || S.phase === 'over');
  if (big && !wasBig) { confetti = Date.now(); sfx(S.phase === 'over' && S.winner == null ? 'bad' : 'fanfare'); }
  commit.last = big;
  save(); render();
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function toast(text) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1600);
}

async function doRoll() {
  if (busy || S.phase !== 'roll') return;
  busy = true;
  const spd = S.auto ? speed : 1;
  const p = G.cur(S);
  const from = p.pos;
  const before = JSON.parse(JSON.stringify(p)); // 發薪日當下的報表（練習模式用）
  const nd = p.ring === 'outer' ? 2 : 1;
  ringView = null;
  render();
  const die = document.getElementById('die');
  const face = () => DIE[1 + Math.floor(Math.random() * 6)];
  for (let k = 0; k < 8; k++) { if (die) die.textContent = nd === 2 ? face() + face() : face(); sfx('tick'); await sleep(60 / spd); }
  const r = G.roll(S);
  save();
  if (die) die.textContent = S.lastDice.map((d) => DIE[d]).join('');
  await sleep(250 / spd);
  const B = p.ring === 'outer' ? OUTER_BOARD : INNER_BOARD;
  for (let i = 1; i <= r.roll; i++) {
    const pos = (from + i) % B.length;
    visPos[p.id] = pos;
    const t = document.getElementById('tokens');
    if (t) t.innerHTML = tokensSVG();
    sfx(B[pos] === 'P' || B[pos] === 'R' ? 'ding' : 'step');
    await sleep(220 / spd);
  }
  delete visPos[p.id];
  busy = false;
  view = p.id;
  if (S.practice && !S.auto && S.lastPayCf != null && !p.out) quiz = { cf: S.lastPayCf, wrong: 0, items: [incomeItems(before), expenseItems(before)] };
  const sq = B[p.pos];
  sfx(p.out || sq === 'D' || sq === 'X' ? 'bad' : sq === 'P' || sq === 'R' ? '' : 'card');
  commit();
}

// 自動模擬迴圈：每一步之間停一下，讓人看得到卡片
async function autoLoop() {
  const id = ++autoRun;
  while (id === autoRun && S && S.auto && S.phase !== 'over') {
    await sleep(paused ? 200 : 1100 / speed);
    if (id !== autoRun || !S || !S.auto) return;
    if (paused || busy || help || menuOpen) continue;
    const r = botStep(S);
    if (r === 'roll') { await doRoll(); continue; }
    view = S.cur;
    commit();
  }
  // 遊戲在某張卡片上結束（例如轉讓成交剛好獲勝）：讓卡片停一下再關掉，顯示結果
  if (id === autoRun && S && S.auto && S.phase === 'over' && S.pending) {
    await sleep(1100 / speed);
    if (id === autoRun && S && S.pending) { G.ackInfo(S); commit(); }
  }
}

function startAuto() {
  startGame(true);
}

function startGame(auto = false) {
  const rows = setup.rows.slice(0, setup.count);
  S = G.newGame(rows.map((r, i) => ({ ...r, name: r.name.trim() || T(`玩家${i + 1}`, `Player ${i + 1}`) })), { roundLimit: setup.limit || 0, practice: !!setup.practice });
  if (auto === true) { S.auto = true; paused = false; }
  ringView = null;
  G.startTurn(S);
  view = 0; overClosed = false; sheet = null; quiz = null;
  saveSetup();
  commit();
  if (S.auto) autoLoop();
}

const actions = {
  count: (el) => { setup.count = +el.dataset.v; saveSetup(); render(); },
  pick: (el) => { setup.rows[+el.dataset.row][el.dataset.f] = el.dataset.v; saveSetup(); render(); },
  start: () => startGame(false),
  startauto: startAuto,
  speed: (el) => { speed = +el.dataset.v; localStorage.setItem('fanshen-speed', speed); render(); },
  pause: () => { paused = !paused; render(); },
  limit: (el) => { setup.limit = +el.dataset.v; saveSetup(); render(); },
  ring: (el) => { ringView = el.dataset.v; render(); },
  dreampick: (el) => { G.chooseDream(S, +el.dataset.v); ringView = null; commit(); },
  buydream: () => { if (G.buyDream(S)) commit(); },
  buyouter: () => { if (G.buyOuter(S)) { Snd.play(S.pending && S.pending.icon === '🚀' ? 'buy' : 'bad'); commit(); } },
  mute: () => { Snd.toggleMute(); render(); },
  lang: () => { setLang(lang === 'en' ? 'zh' : 'en'); render(); },
  quizgo: () => {
    const el = document.getElementById('quizIn');
    const v = Number(String(el.value).replace(/[,\s]|NT\$/gi, '').replace(/^[−–]/, '-'));
    if (el.value.trim() !== '' && v === quiz.cf) { quiz = null; Snd.play('right'); toast(T('✅ 答對了！', '✅ Correct!')); render(); return; }
    quiz.wrong++; Snd.play('wrong'); render();
  },
  quizpeek: () => { quiz.show = true; render(); },
  quizok: () => { quiz = null; render(); },
  togglepractice: () => { S.practice = !S.practice; save(); renderModal(); },
  continue: () => { S = loadGame(); view = S.cur; overClosed = false; quiz = null; paused = false; render(); if (S.auto) autoLoop(); },
  help: (el) => { help = el.dataset.k; renderModal(); },
  closehelp: () => { help = null; renderModal(); },
  view: (el) => { view = +el.dataset.v; render(); },
  roll: doRoll,
  end: () => { G.endTurn(S); view = S.cur; stockQty = 1; ringView = null; commit(); },
  reopen: () => render(),
  ackskip: () => { G.ackSkip(S); view = S.cur; ringView = null; commit(); },
  ack: () => { G.ackInfo(S); commit(); },
  deal: (el) => { stockQty = 1; G.chooseDeal(S, el.dataset.v); Snd.play('card'); commit(); },
  qty: (el) => { stockQty = Math.max(1, stockQty + +el.dataset.v); render(); },
  buystock: (el) => { if (G.buyStock(S, stockQty, !!el.dataset.loan)) { Snd.play('buy'); commit(); } },
  buydeal: (el) => { if (G.buyDeal(S, !!el.dataset.loan)) { Snd.play('buy'); commit(); } },
  pass: () => { G.passDeal(S); commit(); },
  auction: () => { G.startAuction(S); commit(); },
  bid: (el) => { G.bid(S, +el.dataset.v); commit(); },
  bidc: () => {
    const v = +document.getElementById('bidIn').value;
    if (!G.bid(S, Math.round(v))) { document.getElementById('bidIn').classList.add('bad'); return; }
    commit();
  },
  passbid: () => { G.passBid(S); commit(); },
  sell: (el) => { G.sellOffer(S, +el.dataset.v); commit(); },
  sheet: () => { sheet = 'money'; render(); },
  closesheet: () => { sheet = null; render(); },
  borrow: (el) => { G.borrow(S, +el.dataset.v); commit(); },
  repay: (el) => { G.repay(S, +el.dataset.v); commit(); },
  payoff: (el) => { G.payoffLiab(S, el.dataset.v); commit(); },
  sellstock: (el) => { G.sellStock(S, el.dataset.sym, +el.dataset.v); commit(); },
  showover: () => { overClosed = false; render(); },
  closeover: () => { overClosed = true; render(); },
  newgame: () => { autoRun++; menuOpen = false; quiz = null; localStorage.removeItem(SAVE); S = null; render(); },
  menu: () => { sheet = null; menuOpen = true; renderModal(); },
  closemenu: () => { menuOpen = false; render(); },
  tosetup: () => { autoRun++; menuOpen = false; quiz = null; save(); S = null; render(); },
};

const AUTO_OK = new Set(['view', 'ring', 'help', 'closehelp', 'menu', 'closemenu', 'tosetup', 'newgame', 'mute', 'lang', 'speed', 'pause', 'showover', 'closeover', 'togglepractice']);

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const f = actions[el.dataset.act];
  if (S && S.auto && S.phase !== 'over' && !AUTO_OK.has(el.dataset.act)) { e.preventDefault(); return; } // 自動模擬時不能替電腦按
  if (f) { e.preventDefault(); f(el); }
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  if (e.target.id === 'quizIn') actions.quizgo();
  if (e.target.id === 'bidIn') actions.bidc();
});

document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.id === 'practiceChk') { setup.practice = el.checked; saveSetup(); return; }
  if (el.dataset.row == null) return;
  setup.rows[+el.dataset.row][el.dataset.f] = el.value;
  saveSetup();
  if (el.tagName === 'SELECT') render();
});

// 測試用
window.__fanshen = { get S() { return S; }, G };

setLang(lang);
render();
