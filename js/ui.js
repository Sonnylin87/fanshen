import * as G from './game.js';
import {
  JOBS, STOCKS, SQUARE_INFO, INNER_BOARD, COLORS, AVATARS, LOAN_UNIT, LOAN_PAY, LOAN_CAP_MONTHS,
  OUTER_BOARD, OUTER_INFO, DREAMS, OUTER_DEALS, OUTER_GOAL, OUTER_RENT,
} from './cards.js';
import * as Snd from './sound.js';

const SAVE = 'fanshen-save-v1';
const fmt = G.fmt;
const L = (x) => (typeof x === 'string' ? x : x ? x.zh : '');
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
let quiz = null;         // 練習模式：{ cf, wrong, show }
let setup = loadSetup();

// ── 名詞解釋 ────────────────────────────────────────────
const GLOSSARY = {
  cashflow: ['每月現金流', '每個月「總收入 − 總支出」。發薪日拿到的就是這個數字。是負的話，每次發薪日都在倒貼。'],
  passive: ['被動收入', '不用上班也會進來的錢：房租、股息、生意分潤。被動收入 > 總支出，你就財務自由了。'],
  down: ['頭期款', '買房或頂讓生意時先付的現金，剩下的跟銀行貸款。頭期越少，用越少的錢撐起越大的資產（但也有貸款）。'],
  mortgage: ['貸款餘額', '還欠銀行的錢。賣掉資產時，賣價要先扣掉這筆才是你拿到的。'],
  loan: ['信用貸款', `隨時可以借，每 10 萬每月要多繳 ${fmt(LOAN_PAY)}，上限是月薪 × ${LOAN_CAP_MONTHS}。借錢投資：賺的比利息多就划算，反之就慘。`],
  roi: ['年報酬率', '一年的收入 ÷ 你付出的現金（頭期）。例如付 10 萬、每月賺 1,000 → 一年 12,000 → 12%。'],
  etf: ['ETF', '一次買進一籃子股票的基金，在股市交易。高股息 ETF 主打配息，大盤型 ETF 跟著整體股市走。'],
  networth: ['淨資產', '你擁有的東西（現金、股票、房子）扣掉所有負債後剩下的價值。'],
  outer: ['自由人生', `被動收入 > 支出後就不用再為錢工作，晉升外圈。在外圈擲兩顆骰子，經過收租日領「被動收入 × ${OUTER_RENT.months} + 自由獎金 ${fmt(OUTER_RENT.bonus)}」。獲勝方法二選一：停在夢想格買下自己的夢想，或讓被動收入比晉升時再多 ${fmt(OUTER_GOAL)}。外圈不能借錢，也不會破產。`],
  score: ['分數', '回合到了還沒人獲勝時，比「淨資產 + 被動收入 × 12」。'],
};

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
    rows: [0, 1, 2, 3].map((i) => ({ name: `玩家${i + 1}`, color: COLORS[i], avatar: AVATARS[i], jobId: JOBS[i * 2].id })),
  };
}
function saveSetup() { localStorage.setItem('fanshen-setup', JSON.stringify(setup)); }

// ── 小工具 ──────────────────────────────────────────────
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const q = (k) => `<button class="q" data-act="help" data-k="${k}">?</button>`;
const jobOf = (p) => JOBS.find((j) => j.id === p.jobId);
const sign = (n) => (n > 0 ? '+' : '') + fmt(n);

function cellXY(i) {
  if (i <= 6) return [i, 0];
  if (i <= 12) return [6, i - 6];
  if (i <= 18) return [18 - i, 6];
  return [0, 24 - i];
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
        <input data-row="${i}" data-f="name" value="${esc(r.name)}" maxlength="8" aria-label="名字">
      </div>
      <div class="pick">${AVATARS.map((a) => `<button class="${a === r.avatar ? 'on' : ''}" data-act="pick" data-row="${i}" data-f="avatar" data-v="${a}">${a}</button>`).join('')}</div>
      <div class="pick colors">${COLORS.map((c) => `<button class="sw ${c === r.color ? 'on' : ''}" style="background:${c}" data-act="pick" data-row="${i}" data-f="color" data-v="${c}" aria-label="顏色"></button>`).join('')}</div>
      <select data-row="${i}" data-f="jobId">${JOBS.map((j) => `<option value="${j.id}" ${j.id === r.jobId ? 'selected' : ''}>${j.emoji} ${j.name}</option>`).join('')}</select>
      <div class="jobline">月薪 ${fmt(job.salary)}｜支出 ${fmt(exp)}｜現金流 <b>${fmt(job.salary - exp)}</b>｜存款 ${fmt(job.savings)}</div>
    </div>`;
  }).join('');

  app.innerHTML = `
  <div class="setup">
    <h1>🏢 翻身吧！社畜</h1>
    <p class="sub">台灣版理財桌遊｜讓<b>被動收入</b>大於<b>每月支出</b>，就能翻身財務自由！</p>
    ${saved && saved.phase !== 'over' ? `<button class="btn primary wide" data-act="continue">▶ 繼續上一局（第 ${saved.round} 輪）</button>` : ''}
    <div class="count">玩家人數
      ${[1, 2, 3, 4].map((n) => `<button class="${n === setup.count ? 'on' : ''}" data-act="count" data-v="${n}">${n}</button>`).join('')}
    </div>
    <div class="prows">${rows}</div>
    <div class="count">回合上限 ${q('score')}
      ${[0, 15, 20, 30].map((n) => `<button class="${n === (setup.limit || 0) ? 'on' : ''}" data-act="limit" data-v="${n}">${n ? n + ' 輪' : '不限'}</button>`).join('')}
    </div>
    <label class="toggle"> <input type="checkbox" id="practiceChk" ${setup.practice ? 'checked' : ''}> 📝 練習模式<small>發薪日先自己算每月現金流</small></label>
    <button class="btn primary wide" data-act="start">開始遊戲</button>
    <details class="rules"><summary>怎麼玩？</summary>
      <ol>
        <li>輪到你就擲骰子，在棋盤上前進。</li>
        <li>💰 經過或停在<b>發薪日</b>：領每月現金流（薪水 + 被動收入 − 支出）。</li>
        <li>💡 <b>機會</b>：選小投資（股票、小生意）或大投資（房地產、加盟店）。不想買可以轉讓給別人喊價。</li>
        <li>🛍️ <b>亂花錢</b>、📈 <b>市場動態</b>、👶 <b>人生事件</b>：生活就是這麼突然。</li>
        <li>錢不夠可以借信用貸款；付不出來會被迫賣資產，最後破產出局。</li>
        <li>🎉 <b>被動收入 > 每月總支出</b>：財務自由，晉升外圈「自由人生」，選一個夢想。</li>
        <li>🌈 在外圈停在<b>夢想格</b>買下你的夢想，或讓<b>被動收入再多 ${fmt(OUTER_GOAL)}</b>，就獲勝！</li>
      </ol>
      <p class="hint">提示：薪水高的人支出也高。薪水低反而比較容易翻身？</p>
    </details>
  </div>${cornerHTML()}`;
}

// 右下角：靜音
function cornerHTML() {
  return `<div class="corner"><button class="btn small" data-act="mute" aria-label="靜音">${Snd.muted ? '🔇' : '🔊'}</button></div>`;
}

// ══ 遊戲畫面 ═════════════════════════════════════════════
const shownRing = () => ringView || G.cur(S).ring;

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
      <text x="${x * C + 50}" y="${y * C + 82}" class="cn">${info.name}</text>
    </g>`;
  }
  return `<svg viewBox="0 0 700 700" class="board ${ring}" role="img" aria-label="棋盤">${cells}<g id="tokens">${tokensSVG()}</g></svg>`;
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
  if (S.phase === 'over') btn = `<button class="btn primary" data-act="showover">🏆 看結果</button>`;
  else if (busy) btn = `<div class="hint">移動中…</div>`;
  else if (S.phase === 'roll') btn = `<button class="btn primary big" data-act="roll">🎲 擲骰子</button>`;
  else if (S.phase === 'free') btn = `<button class="btn primary big" data-act="end">✅ 結束回合</button>`;
  else btn = `<button class="btn" data-act="reopen">查看卡片</button>`;
  const ring = shownRing();
  const dice = S.lastDice && S.lastDice.length ? S.lastDice.map((d) => DIE[d] || d).join('') : '🎲';
  return `
    <div class="logo">${ring === 'outer' ? '🌈 自由人生' : '🏢 打卡人生'}</div>
    <div class="turn" style="--c:${p.color}"><span class="av">${p.avatar}</span> ${esc(p.name)}<small>${p.ring === 'outer' ? '已財務自由' : jobOf(p).name}</small></div>
    ${ring !== p.ring ? `<div class="hint">（${esc(p.name)} 在${p.ring === 'outer' ? '自由人生' : '打卡人生'}）</div>` : ''}
    <div class="die ${busy ? 'rolling' : ''}" id="die">${dice}</div>
    ${btn}
    ${S.phase === 'free' && !busy ? '<div class="hint">可以先借錢、賣股票、還債再結束</div>' : ''}`;
}

// 報表的每一行收入／支出：[名稱 HTML, 金額]
function incomeItems(p) {
  const rows = [['薪水', p.salary]];
  for (const a of p.assets) {
    const v = G.assetCf(S, a);
    if (v) rows.push([`${esc(G.assetName(a))}${a.type === 'stock' ? ` ×${a.qty}` : ''}`, v]);
  }
  return rows;
}
function expenseItems(p) {
  return [
    ['稅金＋勞健保', p.tax], ['生活費', p.living],
    ...(p.housing ? [[p.housing.name, p.housing.payment]] : []),
    ...p.liabs.map((l) => [l.name, l.payment]),
    ...(p.children ? [[`小孩 ×${p.children}`, G.childCost(p)]] : []),
    ...(p.loanUnits ? [['信用貸款', G.loanPayment(p)]] : []),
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
      return `<li><b>📊 ${STOCKS[a.sym].name}</b> ${a.qty} 張｜市價 ${fmt(pr)}｜成本 ${fmt(a.avg)}
        <span class="${diff >= 0 ? 'up' : 'down'}">${sign(diff)}</span></li>`;
    }
    return `<li><b>${a.type === 're' ? '🏠' : '🏪'} ${esc(a.name)}</b>｜成本 ${fmt(a.cost)}｜貸款 ${fmt(a.mortgage)}｜每月 ${sign(a.cf)}</li>`;
  }).join('') || '<li class="none">還沒有資產</li>';

  const debts = [
    ...p.liabs.map((l) => `<li>${l.name} ${fmt(l.balance)}</li>`),
    ...(p.loanUnits ? [`<li>信用貸款 ${fmt(p.loanUnits * LOAN_UNIT)}</li>`] : []),
    ...p.assets.filter((a) => a.mortgage > 0).map((a) => `<li>${esc(a.name)}貸款 ${fmt(a.mortgage)}</li>`),
  ].join('') || '<li class="none">無負債 👍</li>';

  return `
  <div class="stmt" style="--c:${p.color}">
    <div class="stmt-head"><span class="av">${p.avatar}</span><b>${esc(p.name)}</b><span class="job">${jobOf(p).emoji} ${jobOf(p).name}</span>
      ${p.out ? '<span class="tag out">已破產</span>' : ''}${p.skip ? `<span class="tag">失業中 ${p.skip}</span>` : ''}</div>
    <div class="kpis">
      <div class="kpi"><span>現金</span><b>${fmt(p.cash)}</b></div>
      <div class="kpi"><span>每月現金流 ${q('cashflow')}</span><b class="${cf >= 0 ? 'up' : 'down'}">${H(sign(cf))}</b></div>
    </div>
    ${p.ring === 'outer' ? outerGoalHTML(p) : `<div class="progress">
      <div class="plabel">財務自由進度 ${q('passive')}<span>被動收入 ${H(fmt(pas))} / 總支出 ${H(fmt(exp))}</span></div>
      <div class="bar"><i style="width:${pct}%"></i></div>
    </div>`}
    <div class="two">
      <table><caption>收入 ${H(fmt(G.income(S, p)))}</caption>${incRows.join('')}</table>
      <table><caption>支出 ${H(fmt(exp))}</caption>${expRows}</table>
    </div>
    <h4>資產</h4><ul class="list">${assets}</ul>
    <h4>負債</h4><ul class="list">${debts}</ul>
    <div class="nw">淨資產 ${q('networth')} <b>${fmt(G.netWorth(S, p))}</b></div>
  </div>`;
}

function outerGoalHTML(p) {
  const dr = DREAMS[p.dream], pas = G.passive(S, p);
  const goal = G.outerGoal(p);
  const a = Math.min(100, Math.max(0, ((pas - p.base) / OUTER_GOAL) * 100));
  const b = Math.min(100, (p.cash / dr.cost) * 100);
  return `<div class="outerbox">
    <div class="otitle">🌈 自由人生 ${q('outer')}</div>
    <div class="plabel">路線一：買下夢想 ${dr.emoji} ${esc(dr.name)}<span>現金 ${fmt(p.cash)} / ${fmt(dr.cost)}</span></div>
    <div class="bar"><i style="width:${b}%"></i></div>
    <div class="plabel">路線二：被動收入再多 ${fmt(OUTER_GOAL)}<span>${fmt(pas)} / ${fmt(goal)}</span></div>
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
    <b>🏢 翻身吧！社畜</b>
    <span>第 ${S.round}${S.roundLimit ? ` / ${S.roundLimit}` : ''} 輪</span>
    <button class="btn small ghost" data-act="menu">☰</button>
  </header>
  <main class="game">
    <section class="left">
      ${S.players.some((x) => x.ring === 'outer') ? `<div class="ringtabs">
        ${['inner', 'outer'].map((r) => `<button class="${shownRing() === r ? 'on' : ''}" data-act="ring" data-v="${r}">${r === 'inner' ? '🏢 打卡人生' : '🌈 自由人生'}
          ${S.players.filter((x) => !x.out && x.ring === r).map((x) => x.avatar).join('')}</button>`).join('')}
      </div>` : ''}
      <div class="board-wrap">${boardSVG(shownRing())}<div class="center">${centerHTML()}</div></div>
    </section>
    <section class="panel">
      <div class="chips">${chips}</div>
      ${canAct ? `<div class="actions">
        <span>${p.avatar} ${esc(p.name)} 的理財操作：</span>
        <button class="btn small" data-act="sheet">💼 借錢／還錢／賣股票</button>
      </div>` : ''}
      ${statementHTML(S.players[view])}
      <h4>紀錄</h4>
      <ul class="log">${S.log.slice(0, 10).map((l) => `<li><small>第${l.r}輪</small> ${esc(l.text)}</li>`).join('')}</ul>
    </section>
  </main>${cornerHTML()}`;
  const panel = document.querySelector('.panel');
  if (panel) panel.scrollTop = keepScroll;
  renderModal();
}

// ══ 視窗 ═════════════════════════════════════════════════
function cardBox(icon, title, body, color) {
  return `<div class="card" style="--cc:${color || '#3fb6a8'}"><div class="card-h">${icon} ${title}</div><div class="card-b">${body}</div></div>`;
}
const linesHTML = (lines) => (lines && lines.length ? `<ul class="lines">${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : '');

function modalContent() {
  if (help) {
    const [t, d] = GLOSSARY[help];
    return cardBox('❓', t, `<p>${d}</p><button class="btn primary wide" data-act="closehelp">懂了</button>`, '#8a5a3b');
  }
  if (quiz) return quizHTML();
  if (S.phase === 'over' && !S.pending) return overHTML();
  const pd = S.pending;
  const p = G.cur(S);
  if (!pd) return sheet === 'money' ? moneySheet() : '';

  if (pd.type === 'skip') {
    return cardBox('😮‍💨', '失業中', `<p>${p.avatar} ${esc(p.name)} 還在找工作，這回合休息（還剩 ${pd.left} 回合）。</p>
      <button class="btn primary wide" data-act="ackskip">好</button>`, '#b388e0');
  }
  if (pd.type === 'info') {
    return cardBox(pd.icon || '📄', pd.title + (pd.name ? `：${pd.name}` : ''),
      `${pd.text ? `<p>${esc(pd.text)}</p>` : ''}${linesHTML(pd.lines)}
       <button class="btn primary wide" data-act="ack">好</button>`, (p.ring === 'outer' ? OUTER_INFO[OUTER_BOARD[p.pos]] : SQUARE_INFO[INNER_BOARD[p.pos]])?.color);
  }
  if (pd.type === 'choose') {
    return cardBox('💡', '機會來了！', `${linesHTML(pd.pre)}
      <p>你現在有 <b>${fmt(p.cash)}</b>，可以再借 ${fmt(G.loanRoom(p) * LOAN_UNIT)}。要看哪一種？</p>
      <div class="choose">
        <button class="btn opt" data-act="deal" data-v="small"><b>🪙 小投資</b><small>5 萬以下：股票、ETF、小生意</small></button>
        <button class="btn opt" data-act="deal" data-v="big"><b>🏢 大投資</b><small>頭期 30 萬以上：房地產、加盟店</small></button>
      </div>`, SQUARE_INFO.O.color);
  }
  if (pd.type === 'deal') return dealHTML(p);
  if (pd.type === 'promote') {
    const w = S.players[pd.pid];
    return cardBox('🎉', `${w.avatar} ${esc(w.name)} 財務自由了！`, `
      <p>被動收入 <b>${fmt(G.passive(S, w))}</b> 超過每月支出 <b>${fmt(G.expenses(w))}</b>。不用再為錢上班了！</p>
      <p>晉升外圈「🌈 自由人生」：擲兩顆骰子，收租日領 被動收入 × ${OUTER_RENT.months} + ${fmt(OUTER_RENT.bonus)}。</p>
      <p><b>選一個你的夢想</b>（停在夢想格、現金夠就能買下 → 獲勝）：</p>
      <div class="dreams">${DREAMS.map((d, i) => `<button class="btn opt" data-act="dreampick" data-v="${i}"><b>${d.emoji} ${esc(d.name)}</b><small>${fmt(d.cost)}</small></button>`).join('')}</div>
      <p class="hint">或者讓被動收入再多 ${fmt(OUTER_GOAL)}（到 ${fmt(G.passive(S, w) + OUTER_GOAL)}）也算贏。</p>`, '#e46fa6');
  }
  if (pd.type === 'dream') {
    const dr = DREAMS[p.dream];
    const can = p.cash >= dr.cost;
    return cardBox('🌈', '夢想格', `${linesHTML(pd.pre)}
      <div class="dreambig">${dr.emoji}<b>${esc(dr.name)}</b><span>${fmt(dr.cost)}</span></div>
      ${can ? `<button class="btn primary wide big" data-act="buydream">實現夢想！</button>`
        : `<p class="hint">現金 ${fmt(p.cash)}，還差 ${fmt(dr.cost - p.cash)}。多賺一點再回來！</p>`}
      <button class="btn wide" data-act="pass">${can ? '先不要' : '好'}</button>`, OUTER_INFO.W.color);
  }
  if (pd.type === 'odeal') {
    const c = OUTER_DEALS[pd.i];
    const can = p.cash >= c.cost;
    return cardBox('🚀', esc(c.name), `${linesHTML(pd.pre)}<p>${esc(c.text)}</p>
      <div class="facts"><div>投資金額（只能用現金）<b>${fmt(c.cost)}</b></div>
        <div>每月被動收入 <b class="up">+${fmt(c.cf)}</b>${c.gamble ? `（擲出 ${c.gamble} 以上才成功）` : ''}</div>
        <div>離目標還差 ${fmt(Math.max(0, G.outerGoal(p) - G.passive(S, p)))}</div></div>
      ${can ? `<button class="btn primary wide" data-act="buyouter">${c.gamble ? '🎲 投資並擲骰' : '投資'}</button>`
        : `<p class="hint">現金不夠（還差 ${fmt(c.cost - p.cash)}）。</p>`}
      <button class="btn wide" data-act="pass">不要</button>`, OUTER_INFO.I.color);
  }
  if (pd.type === 'auction') return auctionHTML();
  if (pd.type === 'market') {
    const rows = pd.offers.map((o, i) => {
      const owner = S.players[o.pid];
      const a = owner.assets.find((x) => x.id === o.aid);
      const name = a ? a.name : '（已處理）';
      return `<li class="offer"><span>${owner.avatar} ${esc(owner.name)}：<b>${esc(name)}</b><br>
        <small>出價 ${fmt(o.price)}，扣掉貸款拿到 <b>${fmt(o.net)}</b></small></span>
        ${o.sold ? '<span class="tag">已賣出</span>' : a ? `<button class="btn small primary" data-act="sell" data-v="${i}">賣</button>` : ''}</li>`;
    }).join('');
    return cardBox('📈', '市場動態', `<p>${esc(pd.text)}</p>${linesHTML(pd.lines)}
      <p class="hint">持有的人可以決定要不要賣（不賣就繼續收租）。</p>
      <ul class="offers">${rows}</ul><button class="btn primary wide" data-act="ack">完成</button>`, SQUARE_INFO.M.color);
  }
  return '';
}

// 練習模式：發薪日先自己算
function quizHTML() {
  const p = G.cur(S);
  if (quiz.show) {
    return cardBox('📝', '答案', `<p>每月現金流 = 收入 − 支出 = <b>${sign(quiz.cf)}</b></p>
      <p class="hint">收入：薪水 + 被動收入（房租、股息、生意）。支出：稅、生活費、房租或房貸、各種貸款、小孩。</p>
      <button class="btn primary wide" data-act="quizok">知道了</button>`, SQUARE_INFO.P.color);
  }
  return cardBox('📝', '發薪日！先算算看', `
    <p>${p.avatar} ${esc(p.name)}，你的<b>每月現金流</b>（總收入 − 總支出）是多少？${q('cashflow')}</p>
    <div class="two">
      <table><caption>收入</caption>${quiz.items[0].map(([n, v]) => `<tr><td>${n}</td><td>${fmt(v)}</td></tr>`).join('')}</table>
      <table><caption>支出</caption>${quiz.items[1].map(([n, v]) => `<tr><td>${n}</td><td>${fmt(v)}</td></tr>`).join('')}</table>
    </div>
    ${quiz.wrong ? `<p class="down">不對喔，再算一次（第 ${quiz.wrong} 次）。</p>` : ''}
    <div class="custom"><input id="quizIn" type="text" inputmode="numeric" placeholder="例如 6000 或 -3000"><button class="btn primary" data-act="quizgo">送出</button></div>
    <button class="btn wide" data-act="quizpeek">看答案</button>`, SQUARE_INFO.P.color);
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
    const yieldTxt = st.div ? `每張每月配息 ${fmt(st.div)}（年殖利率約 ${((st.div * 12 / c.price) * 100).toFixed(1)}%）` : '不配息，只能賺價差';
    return cardBox('📊', st.name, `
      <p>${esc(c.text)}</p>
      <p class="hint">${st.info} ${st.div ? q('etf') : ''}</p>
      <div class="facts"><div>每張 <b>${fmt(c.price)}</b></div><div>${yieldTxt}</div>
      ${own ? `<div>你已經有 ${own.qty} 張（平均成本 ${fmt(own.avg)}）</div>` : ''}</div>
      ${maxLoan >= 1 ? `
      <div class="qty"><button class="btn small" data-act="qty" data-v="-10">-10</button><button class="btn small" data-act="qty" data-v="-1">-1</button>
        <b>${stockQty} 張</b><button class="btn small" data-act="qty" data-v="1">+1</button><button class="btn small" data-act="qty" data-v="10">+10</button></div>
      <p class="center-t">總共 <b>${fmt(cost)}</b>${st.div ? `，每月配息 +${fmt(st.div * stockQty)}` : ''}</p>
      ${need === 0 ? `<button class="btn primary wide" data-act="buystock">買進</button>` :
        `<button class="btn warn wide" data-act="buystock" data-loan="1">借 ${fmt(need * LOAN_UNIT)} 買進 ${q('loan')}</button>`}
      <p class="hint">現金最多買 ${maxCash} 張。</p>` : '<p class="hint">錢不夠買一張。</p>'}
      ${own ? '<p class="hint">要賣股票：先按「不買」，再到「💼 理財操作」用現在的市價賣。</p>' : ''}
      <button class="btn wide" data-act="pass">不買</button>`, SQUARE_INFO.O.color);
  }
  const roi = c.down > 0 ? ((c.cf * 12) / c.down) * 100 : 0;
  const need = G.unitsNeeded(p, c.down);
  const can = G.canAfford(p, c.down);
  const others = S.players.filter((x) => !x.out && x.id !== p.id).length;
  return cardBox(c.kind === 're' ? '🏠' : '🏪', esc(c.name), `
    <p>${esc(c.text)}</p>
    <div class="facts">
      <div>總價 <b>${fmt(c.cost)}</b></div>
      <div>頭期款 ${q('down')} <b>${fmt(c.down)}</b></div>
      ${c.cost > c.down ? `<div>貸款 ${q('mortgage')} ${fmt(c.cost - c.down)}</div>` : ''}
      <div>每月收入（已扣貸款）<b class="${c.cf >= 0 ? 'up' : 'down'}">${sign(c.cf)}</b></div>
      <div>年報酬率 ${q('roi')} <b>${roi.toFixed(0)}%</b></div>
    </div>
    ${need === 0 ? `<button class="btn primary wide" data-act="buydeal">買下</button>` :
      can ? `<button class="btn warn wide" data-act="buydeal" data-loan="1">借 ${fmt(need * LOAN_UNIT)} 買下 ${q('loan')}</button>` :
      `<p class="hint">就算借到上限也買不起（還差 ${fmt(c.down - p.cash - G.loanRoom(p) * LOAN_UNIT)}）。</p>`}
    ${others ? `<button class="btn wide" data-act="auction">🤝 轉讓給別人（喊價賺轉讓費）</button>` : ''}
    <button class="btn wide" data-act="pass">不要</button>`, SQUARE_INFO.O.color);
}

function auctionHTML() {
  const a = S.pending, c = G.pendingCard(S);
  const b = G.auctionBidder(S);
  const seller = S.players[a.seller];
  const max = G.maxBid(S, b);
  const min = a.high + 1000;
  const steps = [1000, 5000, 20000, 100000].map((d) => a.high + d).filter((v) => v <= max);
  const hi = a.highPid != null ? S.players[a.highPid] : null;
  return cardBox('🤝', `轉讓喊價：${esc(c.name)}`, `
    <p>${seller.avatar} ${esc(seller.name)} 要轉讓這個機會。出價最高的人付「轉讓費」給 ${esc(seller.name)}，再自己付頭期 ${fmt(c.down)} 買下（每月 ${sign(c.cf)}）。</p>
    <div class="facts"><div>目前最高：<b>${hi ? `${hi.avatar} ${esc(hi.name)} ${fmt(a.high)}` : '還沒有人出價'}</b></div>
    <div>還在喊價：${a.bidders.map((id) => S.players[id].avatar).join(' ')}</div></div>
    <div class="bidder" style="--c:${b.color}">${b.avatar} <b>${esc(b.name)}</b>，要出多少？<small>（最多 ${fmt(max)}）</small></div>
    ${min <= max ? `<div class="bids">${steps.map((v) => `<button class="btn primary" data-act="bid" data-v="${v}">${fmt(v)}</button>`).join('')}</div>
      <div class="custom"><input id="bidIn" type="number" inputmode="numeric" step="1000" min="${min}" max="${max}" placeholder="自己輸入金額"><button class="btn" data-act="bidc">出價</button></div>`
      : '<p class="hint">你的錢不夠再加價了。</p>'}
    <button class="btn wide" data-act="passbid">放棄</button>`, '#f0a202');
}

function moneySheet() {
  const p = G.cur(S);
  const stocks = p.assets.filter((a) => a.type === 'stock');
  const room = G.loanRoom(p);
  return cardBox('💼', `${p.avatar} ${esc(p.name)} 的理財操作`, `
    <h4>信用貸款 ${q('loan')}</h4>
    <p class="hint">已借 ${fmt(p.loanUnits * LOAN_UNIT)}（每月繳 ${fmt(G.loanPayment(p))}），${p.ring === 'outer' ? '自由人生不能再借錢' : `還能借 ${fmt(room * LOAN_UNIT)}`}。</p>
    <div class="row">
      ${room >= 1 ? '<button class="btn small" data-act="borrow" data-v="1">借 10 萬</button>' : ''}
      ${room >= 5 ? '<button class="btn small" data-act="borrow" data-v="5">借 50 萬</button>' : ''}
      ${p.loanUnits && p.cash >= LOAN_UNIT ? '<button class="btn small" data-act="repay" data-v="1">還 10 萬</button>' : ''}
      ${p.loanUnits && p.cash >= p.loanUnits * LOAN_UNIT ? `<button class="btn small" data-act="repay" data-v="${p.loanUnits}">全部還清</button>` : ''}
    </div>
    <h4>賣股票（照目前市價）</h4>
    ${stocks.length ? `<ul class="list">${stocks.map((a) => {
      const pr = S.prices[a.sym];
      return `<li>${STOCKS[a.sym].name} ${a.qty} 張｜市價 ${fmt(pr)}（成本 ${fmt(a.avg)}）
        <button class="btn small" data-act="sellstock" data-sym="${a.sym}" data-v="1">賣 1 張</button>
        <button class="btn small" data-act="sellstock" data-sym="${a.sym}" data-v="${a.qty}">全賣 ${fmt(pr * a.qty)}</button></li>`;
    }).join('')}</ul>` : '<p class="hint">沒有股票。</p>'}
    <h4>提前還清負債</h4>
    <p class="hint">付清餘額，那筆每月付款就消失，現金流變多。</p>
    ${p.liabs.length ? `<ul class="list">${p.liabs.map((l) => `<li>${l.name}：餘額 ${fmt(l.balance)}，每月 ${fmt(l.payment)}
      ${p.cash >= l.balance ? `<button class="btn small" data-act="payoff" data-v="${l.key}">還清</button>` : ''}</li>`).join('')}</ul>` : '<p class="hint">沒有負債了！</p>'}
    <button class="btn primary wide" data-act="closesheet">關閉</button>`, '#8a5a3b');
}

function overHTML() {
  const w = S.winner != null ? S.players[S.winner] : null;
  let title, body;
  if (S.overReason === 'dream') {
    const dr = DREAMS[w.dream];
    title = `🌈 ${w.avatar} ${esc(w.name)} 實現夢想！`;
    body = `<div class="dreambig">${dr.emoji}<b>${esc(dr.name)}</b></div><p>從${jobOf(w).name}一路翻身，夢想成真！</p>`;
  } else if (S.overReason === 'passive') {
    title = `🏆 ${w.avatar} ${esc(w.name)} 被動收入大爆發！`;
    body = `<p>每月被動收入 ${fmt(G.passive(S, w))}，比晉升時多了 ${fmt(G.passive(S, w) - w.base)}。錢自己會長大了！</p>`;
  } else if (S.overReason === 'limit') {
    title = `⏰ 時間到！${w.avatar} ${esc(w.name)} 分數最高`;
    body = `<p>分數 = 淨資產 + 被動收入 × 12 ${q('score')}</p>`;
  } else if (S.overReason === 'last') {
    title = `🏆 ${w.avatar} ${esc(w.name)} 撐到最後！`;
    body = '<p>其他人都破產了。</p>';
  } else {
    title = '💥 破產了';
    body = '<p>錢管不好，人生就 Game Over……再來一次吧！</p>';
  }
  const rank = [...S.players].sort((a, b) => (a.out - b.out) || G.score(S, b) - G.score(S, a))
    .map((p) => `<li>${p.avatar} ${esc(p.name)}（${jobOf(p).name}${p.ring === 'outer' ? '・🌈' : ''}）分數 ${fmt(G.score(S, p))}<br><small>淨資產 ${fmt(G.netWorth(S, p))}｜被動收入 ${fmt(G.passive(S, p))}${p.out ? '｜破產' : ''}</small></li>`).join('');
  return cardBox('🏆', title, `${body}<ol class="rank">${rank}</ol>
    <button class="btn primary wide" data-act="newgame">再玩一局</button>
    <button class="btn wide" data-act="closeover">看一下棋盤</button>`, '#f6c445');
}

let overClosed = false;
function confettiHTML() {
  if (Date.now() - confetti > 3500) return '';
  const bits = ['🎉', '✨', '💰', '🎊', '🌈', '⭐'];
  return `<div class="confetti">${Array.from({ length: 36 }, (_, i) =>
    `<i style="left:${(i * 37) % 100}%;animation-delay:${(i % 9) * 0.12}s;animation-duration:${2 + (i % 5) * 0.3}s">${bits[i % bits.length]}</i>`).join('')}</div>`;
}

function renderModal() {
  let html = '';
  if (!S) html = help ? modalContent() : '';
  else if (!busy && !(S.phase === 'over' && overClosed && !help)) html = modalContent();
  modal.innerHTML = html ? `${confettiHTML()}<div class="sheet">${html}</div>` : '';
  modal.classList.toggle('hidden', !html);
}

// ══ 動作 ═════════════════════════════════════════════════
function render() {
  if (!S) { renderSetup(); renderModal(); return; }
  renderGame();
}

function commit() {
  const wasBig = commit.last;
  const big = S && ((S.pending && S.pending.type === 'promote') || S.phase === 'over');
  if (big && !wasBig) { confetti = Date.now(); Snd.play(S.phase === 'over' && S.winner == null ? 'bad' : 'fanfare'); }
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
  const p = G.cur(S);
  const from = p.pos;
  const before = JSON.parse(JSON.stringify(p)); // 發薪日當下的報表（練習模式用）
  const nd = p.ring === 'outer' ? 2 : 1;
  ringView = null;
  render();
  const die = document.getElementById('die');
  const face = () => DIE[1 + Math.floor(Math.random() * 6)];
  for (let k = 0; k < 8; k++) { if (die) die.textContent = nd === 2 ? face() + face() : face(); Snd.play('tick'); await sleep(60); }
  const r = G.roll(S);
  save();
  if (die) die.textContent = S.lastDice.map((d) => DIE[d]).join('');
  await sleep(250);
  const B = p.ring === 'outer' ? OUTER_BOARD : INNER_BOARD;
  for (let i = 1; i <= r.roll; i++) {
    const pos = (from + i) % B.length;
    visPos[p.id] = pos;
    const t = document.getElementById('tokens');
    if (t) t.innerHTML = tokensSVG();
    Snd.play(B[pos] === 'P' || B[pos] === 'R' ? 'ding' : 'step');
    await sleep(220);
  }
  delete visPos[p.id];
  busy = false;
  view = p.id;
  if (S.practice && S.lastPayCf != null && !p.out) quiz = { cf: S.lastPayCf, wrong: 0, items: [incomeItems(before), expenseItems(before)] };
  const sq = B[p.pos];
  Snd.play(p.out ? 'bad' : sq === 'D' || sq === 'X' ? 'bad' : sq === 'P' || sq === 'R' ? '' : 'card');
  commit();
}

function startGame() {
  const rows = setup.rows.slice(0, setup.count);
  S = G.newGame(rows.map((r, i) => ({ ...r, name: r.name.trim() || `玩家${i + 1}` })), { roundLimit: setup.limit || 0, practice: !!setup.practice });
  ringView = null;
  G.startTurn(S);
  view = 0; overClosed = false; sheet = null;
  saveSetup();
  commit();
}

const actions = {
  count: (el) => { setup.count = +el.dataset.v; saveSetup(); render(); },
  pick: (el) => { setup.rows[+el.dataset.row][el.dataset.f] = el.dataset.v; saveSetup(); render(); },
  start: startGame,
  limit: (el) => { setup.limit = +el.dataset.v; saveSetup(); render(); },
  ring: (el) => { ringView = el.dataset.v; render(); },
  dreampick: (el) => { G.chooseDream(S, +el.dataset.v); ringView = null; commit(); },
  buydream: () => { if (G.buyDream(S)) commit(); },
  buyouter: () => { if (G.buyOuter(S)) { Snd.play(S.pending && S.pending.icon === '🚀' ? 'buy' : 'bad'); commit(); } },
  mute: () => { Snd.toggleMute(); render(); },
  quizgo: () => {
    const el = document.getElementById('quizIn');
    const v = Number(String(el.value).replace(/[,\s]|NT\$/gi, '').replace(/^−/, '-'));
    if (el.value.trim() !== '' && v === quiz.cf) { quiz = null; Snd.play('right'); toast('✅ 答對了！'); render(); return; }
    quiz.wrong++; Snd.play('wrong'); render();
  },
  quizpeek: () => { quiz.show = true; render(); },
  quizok: () => { quiz = null; render(); },
  togglepractice: () => { S.practice = !S.practice; save(); actions.menu(); },
  continue: () => { S = loadGame(); view = S.cur; overClosed = false; render(); },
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
  newgame: () => { localStorage.removeItem(SAVE); S = null; render(); },
  menu: () => {
    sheet = null;
    modal.innerHTML = `<div class="sheet">${cardBox('☰', '選單', `
      <button class="btn wide" data-act="togglepractice">📝 練習模式：${S.practice ? '開' : '關'}</button>
      <button class="btn wide" data-act="tosetup">回到開始畫面（進度會保留）</button>
      <button class="btn warn wide" data-act="newgame">放棄這局、重新開始</button>
      <button class="btn primary wide" data-act="closemenu">繼續玩</button>`, '#8a5a3b')}</div>`;
    modal.classList.remove('hidden');
  },
  closemenu: () => render(),
  tosetup: () => { save(); S = null; render(); },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const f = actions[el.dataset.act];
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

render();
