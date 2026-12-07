// 音效：全部用 Web Audio 即時合成，不用音檔。沒有背景音樂。
const KEY = 'fanshen-mute';
let ctx = null;
export let muted = localStorage.getItem(KEY) === '1';

export function toggleMute() {
  muted = !muted;
  localStorage.setItem(KEY, muted ? '1' : '0');
  if (!muted) play('tick');
  return muted;
}

function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// 一個音：頻率 f、開始時間 t（秒，相對現在）、長度 d、音色、音量
function tone(f, t, d, type = 'sine', vol = 0.18, slide = 0) {
  const a = ac();
  if (!a) return;
  const t0 = a.currentTime + t;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t0 + d);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(g).connect(a.destination);
  o.start(t0);
  o.stop(t0 + d + 0.02);
}

const SOUNDS = {
  tick: () => tone(900, 0, 0.04, 'square', 0.05),                 // 骰子滾動
  step: () => tone(620, 0, 0.06, 'triangle', 0.08),               // 棋子走一格
  ding: () => { tone(1319, 0, 0.5, 'sine', 0.2); tone(1760, 0.09, 0.7, 'sine', 0.16); }, // 發薪日「叮」
  buy: () => { tone(523, 0, 0.12, 'triangle'); tone(784, 0.08, 0.2, 'triangle'); },
  bad: () => tone(330, 0, 0.35, 'sawtooth', 0.08, 0.6),           // 花錢、損失
  card: () => tone(700, 0, 0.08, 'sine', 0.1, 1.5),               // 翻卡
  right: () => { tone(660, 0, 0.12, 'sine'); tone(990, 0.1, 0.25, 'sine'); },
  wrong: () => { tone(300, 0, 0.15, 'square', 0.06); tone(220, 0.14, 0.25, 'square', 0.06); },
  fanfare: () => {                                                // 財務自由、獲勝
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.3, 'triangle', 0.16));
    tone(1047, 0.5, 0.8, 'sine', 0.16); tone(1319, 0.5, 0.8, 'sine', 0.12);
    for (let i = 0; i < 6; i++) tone(2000 + Math.random() * 2000, 0.9 + i * 0.15, 0.08, 'sine', 0.05); // 煙火劈啪
  },
};

export function play(name) {
  if (muted || !SOUNDS[name]) return;
  try { SOUNDS[name](); } catch (e) { /* 沒聲音也不影響遊戲 */ }
}
