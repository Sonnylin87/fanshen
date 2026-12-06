// 所有遊戲資料：職業、股票、卡片。改數值只要改這個檔。
// 文字欄位可以是字串（只有中文）或 {zh, en}（第三版加英文）。

export const LOAN_UNIT = 100000;   // 信貸單位
export const LOAN_PAY = 2000;      // 每單位每月要繳
export const LOAN_CAP_MONTHS = 10; // 信貸上限 = 月薪 × 10
export const MAX_CHILDREN = 3;

// ── 職業 ───────────────────────────────────────────────
// liabs：職業卡上的負債，可以用現金還清（balance），還清後 payment 消失
export const JOBS = [
  { id: 'courier', name: '外送員', emoji: '🛵', salary: 32000, tax: 1500, living: 13500, perChild: 6000, savings: 20000,
    housing: { name: '房租（雅房）', payment: 7000 },
    liabs: [
      { key: 'car', name: '機車貸款', payment: 2500, balance: 45000 },
      { key: 'card', name: '信用卡債', payment: 1500, balance: 30000 },
    ] },
  { id: 'clerk', name: '超商店長', emoji: '🏪', salary: 36000, tax: 2000, living: 14000, perChild: 6500, savings: 30000,
    housing: { name: '房租（套房）', payment: 9000 },
    liabs: [
      { key: 'student', name: '學貸', payment: 3000, balance: 120000 },
      { key: 'card', name: '信用卡債', payment: 1000, balance: 20000 },
    ] },
  { id: 'youtuber', name: 'YouTuber', emoji: '🎬', salary: 40000, tax: 2500, living: 12000, perChild: 7000, savings: 10000,
    housing: { name: '房租（套房）', payment: 10000 },
    liabs: [
      { key: 'gear', name: '器材分期', payment: 3000, balance: 60000 },
      { key: 'card', name: '信用卡債', payment: 2500, balance: 50000 },
    ] },
  { id: 'civil', name: '公務員', emoji: '🗂️', salary: 45000, tax: 3000, living: 14000, perChild: 7000, savings: 80000,
    housing: { name: '房租', payment: 9000 },
    liabs: [
      { key: 'student', name: '學貸', payment: 3000, balance: 150000 },
      { key: 'car', name: '車貸', payment: 4000, balance: 200000 },
      { key: 'card', name: '信用卡債', payment: 1000, balance: 20000 },
    ] },
  { id: 'nurse', name: '護理師', emoji: '🩺', salary: 50000, tax: 3500, living: 17000, perChild: 8000, savings: 60000,
    housing: { name: '房租', payment: 12000 },
    liabs: [
      { key: 'student', name: '學貸', payment: 4000, balance: 200000 },
      { key: 'card', name: '信用卡債', payment: 2500, balance: 50000 },
    ] },
  { id: 'teacher', name: '國小老師', emoji: '📚', salary: 55000, tax: 4000, living: 16000, perChild: 9000, savings: 100000,
    housing: null,
    liabs: [
      { key: 'mortgage', name: '房貸', payment: 15000, balance: 3000000 },
      { key: 'student', name: '學貸', payment: 3000, balance: 100000 },
      { key: 'car', name: '車貸', payment: 4000, balance: 200000 },
      { key: 'card', name: '信用卡債', payment: 1000, balance: 20000 },
    ] },
  { id: 'owner', name: '餐飲小老闆', emoji: '🍜', salary: 90000, tax: 8000, living: 20000, perChild: 12000, savings: 150000,
    housing: null,
    liabs: [
      { key: 'mortgage', name: '房貸', payment: 22000, balance: 5000000 },
      { key: 'shop', name: '店面裝潢貸款', payment: 12000, balance: 600000 },
      { key: 'car', name: '車貸', payment: 10000, balance: 500000 },
      { key: 'card', name: '信用卡債', payment: 4000, balance: 80000 },
    ] },
  { id: 'engineer', name: '竹科工程師', emoji: '💻', salary: 150000, tax: 22000, living: 35000, perChild: 18000, savings: 300000,
    housing: null,
    liabs: [
      { key: 'mortgage', name: '房貸（竹北）', payment: 45000, balance: 12000000 },
      { key: 'car', name: '車貸', payment: 15000, balance: 900000 },
      { key: 'card', name: '信用卡債', payment: 8000, balance: 160000 },
    ] },
];

// ── 股票（單位：張；價格是每張；div 是每張每月配息）──────────
export const STOCKS = {
  HDA: { name: '高股息ETF甲', div: 150, price: 32000, info: '一次買一籃子高配息股票，價格比較穩，每月有配息。' },
  HDB: { name: '高股息ETF乙', div: 90, price: 20000, info: '跟甲類似，單價比較低，月配息。' },
  T50: { name: '台灣五十ETF', div: 80, price: 48000, info: '買進台灣市值最大的 50 家公司，長期跟著大盤走，配息少。' },
  AIC: { name: '智慧雲AI', div: 0, price: 20000, info: '熱門 AI 概念股，不配息，漲跌很兇。' },
  SHP: { name: '長海航運', div: 0, price: 40000, info: '景氣循環股，運價好時暴漲，運價差時暴跌。' },
  BIO: { name: '新藥生技', div: 0, price: 15000, info: '新藥成功就飆漲，失敗可能下市歸零。' },
  LNC: { name: '鏈幣', div: 0, price: 15000, info: '虛擬貨幣，沒有配息，價格全看市場情緒。' },
};

// ── 小投資（頭期 5 萬以下）──────────────────────────────
// kind: stock → 設定市價並可以買；re → 房地產；biz → 生意
export const SMALL = [
  { kind: 'stock', sym: 'HDA', price: 26000, text: '大盤回檔，高股息ETF甲跌到每張 26,000。' },
  { kind: 'stock', sym: 'HDA', price: 32000, text: '高股息ETF甲穩穩的，每張 32,000。' },
  { kind: 'stock', sym: 'HDA', price: 38000, text: '存股族搶買，高股息ETF甲漲到每張 38,000。' },
  { kind: 'stock', sym: 'HDB', price: 16000, text: '高股息ETF乙除息後，每張 16,000。' },
  { kind: 'stock', sym: 'HDB', price: 20000, text: '高股息ETF乙每張 20,000。' },
  { kind: 'stock', sym: 'HDB', price: 24000, text: '高股息ETF乙受益人數創新高，每張 24,000。' },
  { kind: 'stock', sym: 'T50', price: 38000, text: '外資大賣，台灣五十ETF跌到每張 38,000。' },
  { kind: 'stock', sym: 'T50', price: 48000, text: '台灣五十ETF每張 48,000。' },
  { kind: 'stock', sym: 'T50', price: 58000, text: '台股創新高，台灣五十ETF每張 58,000。' },
  { kind: 'stock', sym: 'AIC', price: 5000, text: '智慧雲AI財報難看，股價崩到每張 5,000。' },
  { kind: 'stock', sym: 'AIC', price: 15000, text: '智慧雲AI每張 15,000。' },
  { kind: 'stock', sym: 'AIC', price: 30000, text: '智慧雲AI接到大單，每張 30,000。' },
  { kind: 'stock', sym: 'AIC', price: 50000, text: 'AI 熱潮！智慧雲AI衝到每張 50,000。' },
  { kind: 'stock', sym: 'SHP', price: 10000, text: '運價崩盤，長海航運跌到每張 10,000。' },
  { kind: 'stock', sym: 'SHP', price: 30000, text: '長海航運每張 30,000。' },
  { kind: 'stock', sym: 'SHP', price: 70000, text: '塞港潮！長海航運漲到每張 70,000。' },
  { kind: 'stock', sym: 'BIO', price: 4000, text: '新藥生技解盲前夕，沒人敢買，每張 4,000。' },
  { kind: 'stock', sym: 'BIO', price: 15000, text: '新藥生技每張 15,000。' },
  { kind: 'stock', sym: 'BIO', price: 35000, text: '新藥生技解盲成功！每張 35,000。' },
  { kind: 'stock', sym: 'LNC', price: 3000, text: '幣圈寒冬，鏈幣跌到每顆 3,000。' },
  { kind: 'stock', sym: 'LNC', price: 15000, text: '鏈幣每顆 15,000。' },
  { kind: 'stock', sym: 'LNC', price: 45000, text: '鏈幣 ETF 獲准上市，每顆 45,000。' },
  { kind: 'biz', tag: 'claw', name: '夾娃娃機台', cost: 40000, down: 40000, cf: 3200, text: '朋友的夾娃娃店有一台機台要轉手。' },
  { kind: 'biz', tag: 'vending', name: '自動販賣機', cost: 50000, down: 50000, cf: 2900, text: '學校附近的自動販賣機，補貨外包。' },
  { kind: 'biz', tag: 'scooter', name: '出租機車給外送員', cost: 30000, down: 30000, cf: 1900, text: '買一台二手機車，月租給外送員。' },
  { kind: 'biz', tag: 'powerbank', name: '共享行動電源站', cost: 20000, down: 20000, cf: 1300, text: '在餐廳放一台共享行動電源機台，分潤給你。' },
  { kind: 'biz', tag: 'books', name: '二手書網拍', cost: 15000, down: 15000, cf: 1000, text: '收購整批二手書，在網拍慢慢賣。' },
  { kind: 'biz', tag: 'boba', name: '手搖飲小股東', cost: 50000, down: 50000, cf: 2400, text: '朋友開手搖飲店，找你當小股東。' },
  { kind: 'biz', tag: 'sublet', name: '二房東分租', cost: 40000, down: 40000, cf: 4000, text: '經房東同意整層承租，再分租給學生（押金＋簡單家具）。' },
  { kind: 'biz', tag: 'camper', name: '露營車出租分潤', cost: 50000, down: 50000, cf: 3200, text: '加入露營車出租平台，出資一部分車款分潤。' },
  { kind: 're', tag: 'suite', name: '法拍小套房（台南）', cost: 1500000, down: 50000, cf: 3200, text: '台南法拍小套房，親友借一點湊頭期，租給大學生。' },
  { kind: 're', tag: 'parking', name: '中古車位（台中）', cost: 600000, down: 40000, cf: 1600, text: '台中大樓車位要賣，月租 3,500。' },
];

// ── 大投資（頭期 30 萬以上）─────────────────────────────
export const BIG = [
  { kind: 're', tag: 'apartment', name: '老公寓隔套（新北三重）', cost: 9000000, down: 900000, cf: 19200, text: '三重老公寓，合法隔成 4 間套房出租。' },
  { kind: 're', tag: 'apartment', name: '兩房公寓（台中）', cost: 6000000, down: 600000, cf: 9600, text: '台中七期外圍兩房，租給小家庭。' },
  { kind: 're', tag: 'house', name: '透天厝出租（高雄）', cost: 8000000, down: 800000, cf: 14400, text: '高雄三層透天，整棟出租。' },
  { kind: 're', tag: 'inn', name: '老屋改合法旅宿（台南）', cost: 5000000, down: 500000, cf: 12800, text: '台南老屋，申請合法旅宿登記後經營。' },
  { kind: 're', tag: 'dorm', name: '學生套房整棟（10 間）', cost: 15000000, down: 1500000, cf: 40000, text: '大學旁邊整棟學生套房要賣。' },
  { kind: 're', tag: 'apartment', name: '法拍公寓（桃園）', cost: 4000000, down: 400000, cf: 8000, text: '桃園法拍公寓，整理一下就能出租。' },
  { kind: 're', tag: 'land', name: '郊區農地（重劃區旁）', cost: 3000000, down: 600000, cf: -2000, text: '沒有租金，每月還要付貸款。但聽說旁邊要重劃……' },
  { kind: 're', tag: 'parkinglot', name: '停車場土地出租', cost: 10000000, down: 1000000, cf: 22400, text: '市區空地租給停車場業者。' },
  { kind: 're', tag: 'store', name: '巷弄店面出租（台北）', cost: 20000000, down: 2000000, cf: 48000, text: '台北巷弄一樓店面，已有咖啡廳承租。' },
  { kind: 'biz', tag: 'franchise', name: '手搖飲加盟店', cost: 1500000, down: 500000, cf: 19200, text: '知名手搖飲品牌開放加盟，請店長顧店。' },
  { kind: 'biz', tag: 'laundry', name: '自助洗衣店', cost: 1200000, down: 400000, cf: 16000, text: '學區旁的自助洗衣店，幾乎不用顧。' },
  { kind: 'biz', tag: 'carwash', name: '自助洗車場', cost: 3000000, down: 800000, cf: 28800, text: '省道旁的自助洗車場要頂讓。' },
  { kind: 'biz', tag: 'clawshop', name: '整間夾娃娃店', cost: 800000, down: 300000, cf: 11200, text: '一整間夾娃娃店，12 台機台都出租給台主。' },
  { kind: 'biz', tag: 'ev', name: '電動車充電站', cost: 2000000, down: 600000, cf: 17600, text: '商場停車場的快充站，跟業者分潤。' },
  { kind: 'biz', tag: 'breakfast', name: '早餐店頂讓', cost: 900000, down: 300000, cf: 9600, text: '老字號早餐店頂讓，請人經營。' },
  { kind: 'biz', tag: 'solar', name: '屋頂太陽能板', cost: 1500000, down: 400000, cf: 12800, text: '在工廠屋頂裝太陽能板，綠電賣給電力公司 20 年。' },
];

// ── 亂花錢 ──────────────────────────────────────────────
// amount 固定金額；perChild 每個小孩；needs: 'car' 有車/機車才付
export const DOODAD = [
  { name: '週年慶刷爆卡', amount: 15000 },
  { name: '換最新款手機', amount: 40000 },
  { name: '牌照稅＋燃料稅', amount: 11000, needs: 'car', text: '沒有車就不用繳！' },
  { name: '超速罰單', amount: 3000 },
  { name: '朋友結婚包紅包', amount: 3600 },
  { name: '手機摔壞送修', amount: 8000 },
  { name: '跟團去日本', amount: 35000 },
  { name: '演唱會黃牛票', amount: 12000 },
  { name: '健身房年費', amount: 18000 },
  { name: '毛小孩看病', amount: 10000 },
  { name: '冷氣壞了換新', amount: 25000 },
  { name: '機車大保養', amount: 4000 },
  { name: '半夜網購衝動', amount: 6000 },
  { name: '小孩補習費', perChild: 8000, text: '每個小孩 8,000，沒小孩就不用付。' },
  { name: '手遊課金', amount: 5000 },
  { name: '同學會續攤', amount: 2500 },
  { name: '年假出國', amount: 50000 },
  { name: '牙齒矯正', amount: 60000 },
];

// ── 市場動態 ────────────────────────────────────────────
// price：改股價（0 = 下市）；offer：有人收購（成本 × mult）；perAsset：每個資產付錢；cfSet：改每月收入；dividend：額外配息 N 個月
export const MARKET = [
  { kind: 'price', sym: 'AIC', price: 3000, text: 'AI 泡沫破裂！智慧雲AI跌到每張 3,000。' },
  { kind: 'price', sym: 'AIC', price: 70000, text: '智慧雲AI打進國際大廠供應鏈，每張 70,000！' },
  { kind: 'price', sym: 'SHP', price: 90000, text: '運河堵塞，運價飆漲！長海航運每張 90,000。' },
  { kind: 'price', sym: 'BIO', price: 0, text: '新藥解盲失敗，新藥生技下市，股票歸零。' },
  { kind: 'price', sym: 'LNC', price: 60000, text: '鏈幣減半行情！每顆 60,000。' },
  { kind: 'price', sym: 'LNC', price: 1000, text: '交易所倒閉，鏈幣崩到每顆 1,000。' },
  { kind: 'offer', tags: ['apartment', 'house'], mult: 1.35, text: '房市熱絡，有買家想收購公寓、透天：出價 = 成本 × 1.35。' },
  { kind: 'offer', tags: ['suite', 'dorm'], mult: 1.3, text: '大學擴招，投資客收購套房：出價 = 成本 × 1.3。' },
  { kind: 'offer', tags: ['land'], mult: 3, text: '重劃區確定！建商收購農地：出價 = 成本 × 3。' },
  { kind: 'offer', tags: ['franchise', 'laundry', 'breakfast', 'clawshop'], mult: 1.5, text: '連鎖集團想收購小店：出價 = 成本 × 1.5。' },
  { kind: 'offer', tags: ['store', 'parkinglot', 'parking'], mult: 1.4, text: '捷運新站動工，收購店面、停車場、車位：出價 = 成本 × 1.4。' },
  { kind: 'perAsset', type: 're', amount: 20000, text: '地震後要做結構檢修，每間房地產付 20,000。' },
  { kind: 'cfSet', tags: ['claw', 'clawshop'], cf: 0, text: '夾娃娃熱潮退燒，夾娃娃相關收入歸零。' },
  { kind: 'dividend', syms: ['HDA', 'HDB', 'T50'], months: 3, text: '除息旺季！ETF 多配 3 個月股息。' },
  { kind: 'none', text: '央行打房，大家觀望，市場沒什麼變化。' },
];

// ── 人生事件 ────────────────────────────────────────────
export const LIFE = [
  { kind: 'child', pay: 10000, text: '生小寶寶了！生產費用扣掉生育補助後要付 10,000，每月支出增加（已扣育兒津貼）。' },
  { kind: 'child', pay: 10000, text: '家裡多一個小成員！生產費用 10,000，每月支出增加（已扣育兒津貼）。' },
  { kind: 'child', pay: 10000, text: '雙方家長催生成功。生產費用 10,000，每月支出增加（已扣育兒津貼）。' },
  { kind: 'fired', text: '公司縮編，你被裁員了！停 2 回合，付一個月支出，但可以領失業給付（月薪 60%，上限 27,470）。' },
  { kind: 'fired', text: '老闆把工作外包了。停 2 回合，付一個月支出，可以領失業給付（月薪 60%，上限 27,470）。' },
  { kind: 'married', text: '結婚了！喜宴花費 = 月薪 × 3，收到禮金 = 月薪 × 2。' },
  { kind: 'raise', pct: 0.1, text: '升遷！月薪 +10%（稅也跟著多一點）。' },
  { kind: 'raise', pct: 0.05, text: '年度調薪 5%。' },
  { kind: 'bonus', months: 2, text: '公司賺錢，年終 2 個月！' },
  { kind: 'bonus', months: 1, text: '年終 1 個月。' },
  { kind: 'pay', amount: 30000, text: '家人住院，自付醫療費 30,000。' },
  { kind: 'study', pay: 20000, salary: 3000, text: '去考證照：學費 20,000，月薪 +3,000。' },
  { kind: 'gain', amount: 200000, text: '統一發票中二獎 20 萬！' },
  { kind: 'gain', amount: 6000, text: '過年長輩包紅包 6,000。' },
];

// ── 內圈棋盤（24 格，從左上角順時針）──────────────────
// P 發薪日、O 機會、D 亂花錢、M 市場動態、L 人生事件
export const INNER_BOARD = 'PODOMOLO' + 'PODOMODO' + 'POLOMODO';

export const SQUARE_INFO = {
  P: { name: '發薪日', emoji: '💰', color: '#f6c445' },
  O: { name: '機會', emoji: '💡', color: '#3fb6a8' },
  D: { name: '亂花錢', emoji: '🛍️', color: '#ef7b6b' },
  M: { name: '市場動態', emoji: '📈', color: '#6b8de3' },
  L: { name: '人生事件', emoji: '👶', color: '#b388e0' },
};

export const COLORS = ['#e4572e', '#2e86de', '#20a464', '#f0a202', '#9b59b6', '#e84393'];
export const AVATARS = ['🐱', '🐶', '🐻', '🐼', '🐸', '🐧', '🦊', '🐰'];

// ══ 外圈「自由人生」══════════════════════════════════════
// R 收租日、I 大型投資、W 夢想、X 人生風險（24 格：R×4 I×8 W×8 X×4）
export const OUTER_BOARD = 'RIWXWI'.repeat(4);
export const OUTER_INFO = {
  R: { name: '收租日', emoji: '🏦', color: '#e0a800' },
  I: { name: '大型投資', emoji: '🚀', color: '#16827a' },
  W: { name: '夢想', emoji: '🌈', color: '#e46fa6' },
  X: { name: '人生風險', emoji: '⚠️', color: '#c0392b' },
};
export const OUTER_GOAL = 50000;      // 晉升後被動收入再多這麼多就贏
export const OUTER_RENT = { months: 2, bonus: 300000 }; // 收租日 = 被動收入 × months + bonus

// 大型投資：只能用現金；gamble = 擲一顆骰子 ≥ need 才成功
export const OUTER_DEALS = [
  { name: '整棟商辦出租', cost: 3000000, cf: 40000, text: '市中心整棟小型商辦，租給新創公司。' },
  { name: '自創連鎖咖啡品牌', cost: 2000000, cf: 30000, text: '把咖啡店做成品牌，開放加盟。' },
  { name: '收購地方超市', cost: 1500000, cf: 22000, text: '老闆要退休，整間超市連員工一起接手。' },
  { name: '太陽能電廠股份', cost: 2500000, cf: 32000, text: '參與地面型太陽能電廠，賣綠電 20 年。' },
  { name: '物流倉庫', cost: 4000000, cf: 52000, text: '電商成長，倉庫租給物流公司。' },
  { name: '遊戲公司股份', cost: 800000, cf: 11000, text: '投資朋友的手機遊戲公司，按比例分紅。' },
  { name: '溫泉飯店', cost: 5000000, cf: 66000, text: '北投溫泉飯店，委託專業團隊經營。' },
  { name: '長照中心', cost: 2000000, cf: 26000, text: '高齡化社會的剛性需求。' },
  { name: '冷鏈物流車隊', cost: 1200000, cf: 16000, text: '幫生鮮電商送貨的冷藏車隊。' },
  { name: '吉祥物品牌授權', cost: 600000, cf: 8000, text: '買下一個爆紅吉祥物的授權，賣周邊。' },
  { name: '夜市整排攤位', cost: 1000000, cf: 14000, text: '夜市一整排攤位出租給攤商。' },
  { name: '投資一部電影', cost: 1000000, cf: 40000, gamble: 4, text: '擲骰子 4 以上票房大賣，每月分潤；不然血本無歸。' },
  { name: '天使投資 AI 新創', cost: 500000, cf: 80000, gamble: 6, text: '擲出 6 就成為獨角獸，其他點數錢全賠光。' },
  { name: '電競館', cost: 700000, cf: 15000, gamble: 3, text: '擲骰子 3 以上生意興隆；不然倒閉。' },
];

// 人生風險：pct 損失現金的比例；amount 固定金額（最多賠到 0）
export const RISKS = [
  { name: '離婚', pct: 0.5, text: '感情走到盡頭，現金分一半出去。' },
  { name: '被詐騙', pct: 0.3, text: '加入「保證獲利」投資群組，被騙走現金的 30%。' },
  { name: '生大病', amount: 500000, text: '自費新藥和住院，花了 50 萬。' },
  { name: '被告', pct: 0.25, text: '商業糾紛輸了官司，賠償現金的 25%。' },
  { name: '稅務查核', pct: 0.15, text: '國稅局查帳，補稅加罰鍰，現金的 15%。' },
  { name: '朋友借錢不還', amount: 200000, text: '好朋友借了 20 萬就消失了。' },
];

// 夢想：晉升外圈時自己選一個，停在任何夢想格、現金夠就能買下 → 獲勝
export const DREAMS = [
  { emoji: '🏡', name: '花東買地蓋民宿', cost: 3000000 },
  { emoji: '🚐', name: '開露營車環島一整年', cost: 2500000 },
  { emoji: '🐕', name: '成立流浪動物中途之家', cost: 2000000 },
  { emoji: '🎬', name: '包下電影院辦全班同學會，再招待大家去沖繩', cost: 2000000 },
  { emoji: '✈️', name: '帶爸媽環遊世界', cost: 2500000 },
  { emoji: '📖', name: '開一間自己的書店咖啡廳', cost: 2800000 },
  { emoji: '🏐', name: '在家鄉蓋一座社區排球館', cost: 3000000 },
  { emoji: '🎓', name: '成立偏鄉學生獎學金', cost: 2500000 },
  { emoji: '🧑‍🎓', name: '出國讀碩士', cost: 2200000 },
  { emoji: '🎥', name: '拍一部自己的電影', cost: 3000000 },
  { emoji: '🐧', name: '去南極看企鵝', cost: 1800000 },
  { emoji: '🎮', name: '創辦自己的遊戲公司', cost: 3000000 },
];
