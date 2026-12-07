// 語言：'zh' 或 'en'。文字可以是字串（只有中文）或 {zh, en}。
const KEY = 'fanshen-lang';
const store = typeof localStorage !== 'undefined' ? localStorage : null;
export let lang = store && store.getItem(KEY) === 'en' ? 'en' : 'zh';

export function setLang(l) {
  lang = l === 'en' ? 'en' : 'zh';
  if (store) store.setItem(KEY, lang);
  if (typeof document !== 'undefined') document.documentElement.lang = lang === 'en' ? 'en' : 'zh-Hant';
}

// 依目前語言挑一個
export const T = (zh, en) => (lang === 'en' ? en : zh);
// 把 {zh, en} 或字串轉成目前語言
export const L = (x) => (x == null ? '' : typeof x === 'string' ? x : x[lang] ?? x.zh);
// 兩種語言都存起來（遊戲紀錄、卡片訊息用，切換語言後也能正確顯示）
export const tx = (zh, en) => ({ zh, en });
// 取某一種語言（舊存檔的字串兩種都回傳同一個）
export const zh = (x) => (typeof x === 'string' ? x : x ? x.zh : '');
export const en = (x) => (typeof x === 'string' ? x : x ? x.en ?? x.zh : '');
