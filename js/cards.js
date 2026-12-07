// 所有遊戲資料：職業、股票、卡片。改數值只要改這個檔。
// 文字欄位是 {zh, en}（第三版加英文）；畫面用 i18n.js 的 L() 取目前語言。

export const LOAN_UNIT = 100000;   // 信貸單位
export const LOAN_PAY = 2000;      // 每單位每月要繳
export const LOAN_CAP_MONTHS = 10; // 信貸上限 = 月薪 × 10
export const MAX_CHILDREN = 3;

// ── 職業 ───────────────────────────────────────────────
// liabs：職業卡上的負債，可以用現金還清（balance），還清後 payment 消失
export const JOBS = [
  { id: 'courier', name: { zh: '外送員', en: 'Delivery Rider' }, emoji: '🛵', salary: 32000, tax: 1500, living: 13500, perChild: 6000, savings: 20000,
    housing: { name: { zh: '房租（雅房）', en: 'Rent (shared room)' }, payment: 7000 },
    liabs: [
      { key: 'car', name: { zh: '機車貸款', en: 'Scooter loan' }, payment: 2500, balance: 45000 },
      { key: 'card', name: { zh: '信用卡債', en: 'Credit card debt' }, payment: 1500, balance: 30000 },
    ] },
  { id: 'clerk', name: { zh: '超商店長', en: 'Store Manager' }, emoji: '🏪', salary: 36000, tax: 2000, living: 14000, perChild: 6500, savings: 30000,
    housing: { name: { zh: '房租（套房）', en: 'Rent (studio)' }, payment: 9000 },
    liabs: [
      { key: 'student', name: { zh: '學貸', en: 'Student loan' }, payment: 3000, balance: 120000 },
      { key: 'card', name: { zh: '信用卡債', en: 'Credit card debt' }, payment: 1000, balance: 20000 },
    ] },
  { id: 'youtuber', name: 'YouTuber', emoji: '🎬', salary: 40000, tax: 2500, living: 12000, perChild: 7000, savings: 10000,
    housing: { name: { zh: '房租（套房）', en: 'Rent (studio)' }, payment: 10000 },
    liabs: [
      { key: 'gear', name: { zh: '器材分期', en: 'Gear installments' }, payment: 3000, balance: 60000 },
      { key: 'card', name: { zh: '信用卡債', en: 'Credit card debt' }, payment: 2500, balance: 50000 },
    ] },
  { id: 'civil', name: { zh: '公務員', en: 'Civil Servant' }, emoji: '🗂️', salary: 45000, tax: 3000, living: 14000, perChild: 7000, savings: 80000,
    housing: { name: { zh: '房租', en: 'Rent' }, payment: 9000 },
    liabs: [
      { key: 'student', name: { zh: '學貸', en: 'Student loan' }, payment: 3000, balance: 150000 },
      { key: 'car', name: { zh: '車貸', en: 'Car loan' }, payment: 4000, balance: 200000 },
      { key: 'card', name: { zh: '信用卡債', en: 'Credit card debt' }, payment: 1000, balance: 20000 },
    ] },
  { id: 'nurse', name: { zh: '護理師', en: 'Nurse' }, emoji: '🩺', salary: 50000, tax: 3500, living: 17000, perChild: 8000, savings: 60000,
    housing: { name: { zh: '房租', en: 'Rent' }, payment: 12000 },
    liabs: [
      { key: 'student', name: { zh: '學貸', en: 'Student loan' }, payment: 4000, balance: 200000 },
      { key: 'card', name: { zh: '信用卡債', en: 'Credit card debt' }, payment: 2500, balance: 50000 },
    ] },
  { id: 'teacher', name: { zh: '國小老師', en: 'Teacher' }, emoji: '📚', salary: 55000, tax: 4000, living: 16000, perChild: 9000, savings: 100000,
    housing: null,
    liabs: [
      { key: 'mortgage', name: { zh: '房貸', en: 'Mortgage' }, payment: 15000, balance: 3000000 },
      { key: 'student', name: { zh: '學貸', en: 'Student loan' }, payment: 3000, balance: 100000 },
      { key: 'car', name: { zh: '車貸', en: 'Car loan' }, payment: 4000, balance: 200000 },
      { key: 'card', name: { zh: '信用卡債', en: 'Credit card debt' }, payment: 1000, balance: 20000 },
    ] },
  { id: 'owner', name: { zh: '餐飲小老闆', en: 'Restaurant Owner' }, emoji: '🍜', salary: 90000, tax: 8000, living: 20000, perChild: 12000, savings: 150000,
    housing: null,
    liabs: [
      { key: 'mortgage', name: { zh: '房貸', en: 'Mortgage' }, payment: 22000, balance: 5000000 },
      { key: 'shop', name: { zh: '店面裝潢貸款', en: 'Shop renovation loan' }, payment: 12000, balance: 600000 },
      { key: 'car', name: { zh: '車貸', en: 'Car loan' }, payment: 10000, balance: 500000 },
      { key: 'card', name: { zh: '信用卡債', en: 'Credit card debt' }, payment: 4000, balance: 80000 },
    ] },
  { id: 'engineer', name: { zh: '竹科工程師', en: 'Chip Engineer' }, emoji: '💻', salary: 150000, tax: 22000, living: 35000, perChild: 18000, savings: 300000,
    housing: null,
    liabs: [
      { key: 'mortgage', name: { zh: '房貸（竹北）', en: 'Mortgage (Zhubei)' }, payment: 45000, balance: 12000000 },
      { key: 'car', name: { zh: '車貸', en: 'Car loan' }, payment: 15000, balance: 900000 },
      { key: 'card', name: { zh: '信用卡債', en: 'Credit card debt' }, payment: 8000, balance: 160000 },
    ] },
];

// ── 股票（單位：張；價格是每張；div 是每張每月配息）──────────
export const STOCKS = {
  HDA: { name: { zh: '高股息ETF甲', en: 'High-Dividend ETF A' }, div: 150, price: 32000, info: { zh: '一次買一籃子高配息股票，價格比較穩，每月有配息。', en: 'A basket of high-dividend stocks. Fairly stable price, pays every month.' } },
  HDB: { name: { zh: '高股息ETF乙', en: 'High-Dividend ETF B' }, div: 90, price: 20000, info: { zh: '跟甲類似，單價比較低，月配息。', en: 'Like ETF A but cheaper per lot. Pays monthly.' } },
  T50: { name: { zh: '台灣五十ETF', en: 'Taiwan 50 ETF' }, div: 80, price: 48000, info: { zh: '買進台灣市值最大的 50 家公司，長期跟著大盤走，配息少。', en: 'Holds Taiwan\'s 50 largest companies. Follows the whole market; small dividends.' } },
  AIC: { name: { zh: '智慧雲AI', en: 'SmartCloud AI' }, div: 0, price: 20000, info: { zh: '熱門 AI 概念股，不配息，漲跌很兇。', en: 'Hot AI stock. No dividend, wild price swings.' } },
  SHP: { name: { zh: '長海航運', en: 'LongSea Shipping' }, div: 0, price: 40000, info: { zh: '景氣循環股，運價好時暴漲，運價差時暴跌。', en: 'Cyclical stock: soars when freight rates are high, crashes when they fall.' } },
  BIO: { name: { zh: '新藥生技', en: 'NewMed Biotech' }, div: 0, price: 15000, info: { zh: '新藥成功就飆漲，失敗可能下市歸零。', en: 'Skyrockets if the new drug works; may go to zero if it fails.' } },
  LNC: { name: { zh: '鏈幣', en: 'ChainCoin' }, div: 0, price: 15000, info: { zh: '虛擬貨幣，沒有配息，價格全看市場情緒。', en: 'Crypto. No dividend; price depends purely on mood.' } },
};

// ── 小投資（頭期 5 萬以下）──────────────────────────────
// kind: stock → 設定市價並可以買；re → 房地產；biz → 生意
export const SMALL = [
  { kind: 'stock', sym: 'HDA', price: 26000, text: { zh: '大盤回檔，高股息ETF甲跌到每張 26,000。', en: 'Market pullback: High-Dividend ETF A drops to 26,000 per lot.' } },
  { kind: 'stock', sym: 'HDA', price: 32000, text: { zh: '高股息ETF甲穩穩的，每張 32,000。', en: 'High-Dividend ETF A holds steady at 32,000 per lot.' } },
  { kind: 'stock', sym: 'HDA', price: 38000, text: { zh: '存股族搶買，高股息ETF甲漲到每張 38,000。', en: 'Dividend fans pile in: High-Dividend ETF A rises to 38,000 per lot.' } },
  { kind: 'stock', sym: 'HDB', price: 16000, text: { zh: '高股息ETF乙除息後，每張 16,000。', en: 'After ex-dividend, High-Dividend ETF B is 16,000 per lot.' } },
  { kind: 'stock', sym: 'HDB', price: 20000, text: { zh: '高股息ETF乙每張 20,000。', en: 'High-Dividend ETF B: 20,000 per lot.' } },
  { kind: 'stock', sym: 'HDB', price: 24000, text: { zh: '高股息ETF乙受益人數創新高，每張 24,000。', en: 'High-Dividend ETF B hits a record number of holders: 24,000 per lot.' } },
  { kind: 'stock', sym: 'T50', price: 38000, text: { zh: '外資大賣，台灣五十ETF跌到每張 38,000。', en: 'Foreign investors sell off: Taiwan 50 ETF falls to 38,000 per lot.' } },
  { kind: 'stock', sym: 'T50', price: 48000, text: { zh: '台灣五十ETF每張 48,000。', en: 'Taiwan 50 ETF: 48,000 per lot.' } },
  { kind: 'stock', sym: 'T50', price: 58000, text: { zh: '台股創新高，台灣五十ETF每張 58,000。', en: 'Taiwan stocks at an all-time high: Taiwan 50 ETF 58,000 per lot.' } },
  { kind: 'stock', sym: 'AIC', price: 5000, text: { zh: '智慧雲AI財報難看，股價崩到每張 5,000。', en: 'SmartCloud AI posts ugly earnings and crashes to 5,000 per lot.' } },
  { kind: 'stock', sym: 'AIC', price: 15000, text: { zh: '智慧雲AI每張 15,000。', en: 'SmartCloud AI: 15,000 per lot.' } },
  { kind: 'stock', sym: 'AIC', price: 30000, text: { zh: '智慧雲AI接到大單，每張 30,000。', en: 'SmartCloud AI lands a big order: 30,000 per lot.' } },
  { kind: 'stock', sym: 'AIC', price: 50000, text: { zh: 'AI 熱潮！智慧雲AI衝到每張 50,000。', en: 'AI frenzy! SmartCloud AI shoots to 50,000 per lot.' } },
  { kind: 'stock', sym: 'SHP', price: 10000, text: { zh: '運價崩盤，長海航運跌到每張 10,000。', en: 'Freight rates collapse: LongSea Shipping falls to 10,000 per lot.' } },
  { kind: 'stock', sym: 'SHP', price: 30000, text: { zh: '長海航運每張 30,000。', en: 'LongSea Shipping: 30,000 per lot.' } },
  { kind: 'stock', sym: 'SHP', price: 70000, text: { zh: '塞港潮！長海航運漲到每張 70,000。', en: 'Port congestion! LongSea Shipping climbs to 70,000 per lot.' } },
  { kind: 'stock', sym: 'BIO', price: 4000, text: { zh: '新藥生技解盲前夕，沒人敢買，每張 4,000。', en: 'Right before trial results, nobody dares buy NewMed Biotech: 4,000 per lot.' } },
  { kind: 'stock', sym: 'BIO', price: 15000, text: { zh: '新藥生技每張 15,000。', en: 'NewMed Biotech: 15,000 per lot.' } },
  { kind: 'stock', sym: 'BIO', price: 35000, text: { zh: '新藥生技解盲成功！每張 35,000。', en: 'NewMed Biotech\'s trial succeeds! 35,000 per lot.' } },
  { kind: 'stock', sym: 'LNC', price: 3000, text: { zh: '幣圈寒冬，鏈幣跌到每顆 3,000。', en: 'Crypto winter: ChainCoin falls to 3,000 per coin.' } },
  { kind: 'stock', sym: 'LNC', price: 15000, text: { zh: '鏈幣每顆 15,000。', en: 'ChainCoin: 15,000 per coin.' } },
  { kind: 'stock', sym: 'LNC', price: 45000, text: { zh: '鏈幣 ETF 獲准上市，每顆 45,000。', en: 'A ChainCoin ETF gets approved: 45,000 per coin.' } },
  { kind: 'biz', tag: 'claw', name: { zh: '夾娃娃機台', en: 'Claw machine' }, cost: 40000, down: 40000, cf: 3200, text: { zh: '朋友的夾娃娃店有一台機台要轉手。', en: 'A friend\'s claw-machine arcade is selling one machine.' } },
  { kind: 'biz', tag: 'vending', name: { zh: '自動販賣機', en: 'Vending machine' }, cost: 50000, down: 50000, cf: 2900, text: { zh: '學校附近的自動販賣機，補貨外包。', en: 'A vending machine near a school; restocking is outsourced.' } },
  { kind: 'biz', tag: 'scooter', name: { zh: '出租機車給外送員', en: 'Scooter rental for riders' }, cost: 30000, down: 30000, cf: 1900, text: { zh: '買一台二手機車，月租給外送員。', en: 'Buy a used scooter and rent it monthly to a delivery rider.' } },
  { kind: 'biz', tag: 'powerbank', name: { zh: '共享行動電源站', en: 'Power-bank sharing station' }, cost: 20000, down: 20000, cf: 1300, text: { zh: '在餐廳放一台共享行動電源機台，分潤給你。', en: 'Put a power-bank rental kiosk in a restaurant and share the profit.' } },
  { kind: 'biz', tag: 'books', name: { zh: '二手書網拍', en: 'Online used-book shop' }, cost: 15000, down: 15000, cf: 1000, text: { zh: '收購整批二手書，在網拍慢慢賣。', en: 'Buy used books in bulk and sell them online bit by bit.' } },
  { kind: 'biz', tag: 'boba', name: { zh: '手搖飲小股東', en: 'Bubble-tea shop shareholder' }, cost: 50000, down: 50000, cf: 2400, text: { zh: '朋友開手搖飲店，找你當小股東。', en: 'A friend is opening a bubble-tea shop and wants you as a small shareholder.' } },
  { kind: 'biz', tag: 'sublet', name: { zh: '二房東分租', en: 'Sublet rooms' }, cost: 40000, down: 40000, cf: 4000, text: { zh: '經房東同意整層承租，再分租給學生（押金＋簡單家具）。', en: 'Rent a whole floor with the landlord\'s OK and sublet rooms to students (deposit + basic furniture).' } },
  { kind: 'biz', tag: 'camper', name: { zh: '露營車出租分潤', en: 'Camper van rental share' }, cost: 50000, down: 50000, cf: 3200, text: { zh: '加入露營車出租平台，出資一部分車款分潤。', en: 'Join a camper-van rental platform: pay part of a van, share the profit.' } },
  { kind: 're', tag: 'suite', name: { zh: '法拍小套房（台南）', en: 'Foreclosed studio (Tainan)' }, cost: 1500000, down: 50000, cf: 3200, text: { zh: '台南法拍小套房，親友借一點湊頭期，租給大學生。', en: 'A foreclosed studio in Tainan. Borrow a bit from family for the down payment and rent to students.' } },
  { kind: 're', tag: 'parking', name: { zh: '中古車位（台中）', en: 'Used parking space (Taichung)' }, cost: 600000, down: 40000, cf: 1600, text: { zh: '台中大樓車位要賣，月租 3,500。', en: 'A parking space in a Taichung building is for sale; rents for 3,500 a month.' } },
];

// ── 大投資（頭期 30 萬以上）─────────────────────────────
export const BIG = [
  { kind: 're', tag: 'apartment', name: { zh: '老公寓隔套（新北三重）', en: 'Old flat split into suites (Sanchong)' }, cost: 9000000, down: 900000, cf: 19200, text: { zh: '三重老公寓，合法隔成 4 間套房出租。', en: 'An old flat in Sanchong, legally split into 4 rental suites.' } },
  { kind: 're', tag: 'apartment', name: { zh: '兩房公寓（台中）', en: '2-bedroom flat (Taichung)' }, cost: 6000000, down: 600000, cf: 9600, text: { zh: '台中七期外圍兩房，租給小家庭。', en: 'A 2-bedroom flat in Taichung, rented to a young family.' } },
  { kind: 're', tag: 'house', name: { zh: '透天厝出租（高雄）', en: 'Townhouse rental (Kaohsiung)' }, cost: 8000000, down: 800000, cf: 14400, text: { zh: '高雄三層透天，整棟出租。', en: 'A 3-storey townhouse in Kaohsiung, rented out whole.' } },
  { kind: 're', tag: 'inn', name: { zh: '老屋改合法旅宿（台南）', en: 'Old house turned B&B (Tainan)' }, cost: 5000000, down: 500000, cf: 12800, text: { zh: '台南老屋，申請合法旅宿登記後經營。', en: 'An old house in Tainan, licensed and run as a guesthouse.' } },
  { kind: 're', tag: 'dorm', name: { zh: '學生套房整棟（10 間）', en: 'Student suite building (10 rooms)' }, cost: 15000000, down: 1500000, cf: 40000, text: { zh: '大學旁邊整棟學生套房要賣。', en: 'A whole building of student suites next to a university is for sale.' } },
  { kind: 're', tag: 'apartment', name: { zh: '法拍公寓（桃園）', en: 'Foreclosed flat (Taoyuan)' }, cost: 4000000, down: 400000, cf: 8000, text: { zh: '桃園法拍公寓，整理一下就能出租。', en: 'A foreclosed flat in Taoyuan. Fix it up and rent it out.' } },
  { kind: 're', tag: 'land', name: { zh: '郊區農地（重劃區旁）', en: 'Farmland near a rezoning area' }, cost: 3000000, down: 600000, cf: -2000, text: { zh: '沒有租金，每月還要付貸款。但聽說旁邊要重劃……', en: 'No rent, and you pay the loan every month. But rumour says the area next door will be rezoned...' } },
  { kind: 're', tag: 'parkinglot', name: { zh: '停車場土地出租', en: 'Land leased as a parking lot' }, cost: 10000000, down: 1000000, cf: 22400, text: { zh: '市區空地租給停車場業者。', en: 'An empty city lot leased to a parking operator.' } },
  { kind: 're', tag: 'store', name: { zh: '巷弄店面出租（台北）', en: 'Street shop for rent (Taipei)' }, cost: 20000000, down: 2000000, cf: 48000, text: { zh: '台北巷弄一樓店面，已有咖啡廳承租。', en: 'A ground-floor shop in a Taipei lane, already rented to a café.' } },
  { kind: 'biz', tag: 'franchise', name: { zh: '手搖飲加盟店', en: 'Bubble-tea franchise' }, cost: 1500000, down: 500000, cf: 19200, text: { zh: '知名手搖飲品牌開放加盟，請店長顧店。', en: 'A famous bubble-tea brand is franchising. Hire a manager to run it.' } },
  { kind: 'biz', tag: 'laundry', name: { zh: '自助洗衣店', en: 'Self-service laundromat' }, cost: 1200000, down: 400000, cf: 16000, text: { zh: '學區旁的自助洗衣店，幾乎不用顧。', en: 'A laundromat near schools that almost runs itself.' } },
  { kind: 'biz', tag: 'carwash', name: { zh: '自助洗車場', en: 'Self-service car wash' }, cost: 3000000, down: 800000, cf: 28800, text: { zh: '省道旁的自助洗車場要頂讓。', en: 'A self-service car wash by the highway is up for sale.' } },
  { kind: 'biz', tag: 'clawshop', name: { zh: '整間夾娃娃店', en: 'Whole claw-machine arcade' }, cost: 800000, down: 300000, cf: 11200, text: { zh: '一整間夾娃娃店，12 台機台都出租給台主。', en: 'A whole claw-machine arcade; all 12 machines are rented to operators.' } },
  { kind: 'biz', tag: 'ev', name: { zh: '電動車充電站', en: 'EV charging station' }, cost: 2000000, down: 600000, cf: 17600, text: { zh: '商場停車場的快充站，跟業者分潤。', en: 'Fast chargers in a mall car park; profit shared with the operator.' } },
  { kind: 'biz', tag: 'breakfast', name: { zh: '早餐店頂讓', en: 'Breakfast shop takeover' }, cost: 900000, down: 300000, cf: 9600, text: { zh: '老字號早餐店頂讓，請人經營。', en: 'A long-running breakfast shop is for sale; hire someone to run it.' } },
  { kind: 'biz', tag: 'solar', name: { zh: '屋頂太陽能板', en: 'Rooftop solar panels' }, cost: 1500000, down: 400000, cf: 12800, text: { zh: '在工廠屋頂裝太陽能板，綠電賣給電力公司 20 年。', en: 'Solar panels on a factory roof, selling green power to the utility for 20 years.' } },
];

// ── 亂花錢 ──────────────────────────────────────────────
// amount 固定金額；perChild 每個小孩；needs: 'car' 有車/機車才付
export const DOODAD = [
  { name: { zh: '週年慶刷爆卡', en: 'Maxed out at the anniversary sale' }, amount: 15000 },
  { name: { zh: '換最新款手機', en: 'Newest phone' }, amount: 40000 },
  { name: { zh: '牌照稅＋燃料稅', en: 'Vehicle license + fuel tax' }, amount: 11000, needs: 'car', text: { zh: '沒有車就不用繳！', en: 'No car, no tax!' } },
  { name: { zh: '超速罰單', en: 'Speeding ticket' }, amount: 3000 },
  { name: { zh: '朋友結婚包紅包', en: 'Wedding gift for a friend' }, amount: 3600 },
  { name: { zh: '手機摔壞送修', en: 'Dropped phone repair' }, amount: 8000 },
  { name: { zh: '跟團去日本', en: 'Group tour to Japan' }, amount: 35000 },
  { name: { zh: '演唱會黃牛票', en: 'Scalped concert ticket' }, amount: 12000 },
  { name: { zh: '健身房年費', en: 'Gym yearly fee' }, amount: 18000 },
  { name: { zh: '毛小孩看病', en: 'Vet bill for your pet' }, amount: 10000 },
  { name: { zh: '冷氣壞了換新', en: 'New air conditioner' }, amount: 25000 },
  { name: { zh: '機車大保養', en: 'Scooter service' }, amount: 4000 },
  { name: { zh: '半夜網購衝動', en: 'Late-night impulse shopping' }, amount: 6000 },
  { name: { zh: '小孩補習費', en: 'Kids\' cram school' }, perChild: 8000, text: { zh: '每個小孩 8,000，沒小孩就不用付。', en: '8,000 per child; no kids, no bill.' } },
  { name: { zh: '手遊課金', en: 'Mobile game purchases' }, amount: 5000 },
  { name: { zh: '同學會續攤', en: 'Class reunion after-party' }, amount: 2500 },
  { name: { zh: '年假出國', en: 'Holiday trip abroad' }, amount: 50000 },
  { name: { zh: '牙齒矯正', en: 'Braces' }, amount: 60000 },
];

// ── 市場動態 ────────────────────────────────────────────
// price：改股價（0 = 下市）；offer：有人收購（成本 × mult）；perAsset：每個資產付錢；cfSet：改每月收入；dividend：額外配息 N 個月
export const MARKET = [
  { kind: 'price', sym: 'AIC', price: 3000, text: { zh: 'AI 泡沫破裂！智慧雲AI跌到每張 3,000。', en: 'The AI bubble bursts! SmartCloud AI falls to 3,000 per lot.' } },
  { kind: 'price', sym: 'AIC', price: 70000, text: { zh: '智慧雲AI打進國際大廠供應鏈，每張 70,000！', en: 'SmartCloud AI joins a global giant\'s supply chain: 70,000 per lot!' } },
  { kind: 'price', sym: 'SHP', price: 90000, text: { zh: '運河堵塞，運價飆漲！長海航運每張 90,000。', en: 'A canal is blocked and freight rates soar! LongSea Shipping 90,000 per lot.' } },
  { kind: 'price', sym: 'BIO', price: 0, text: { zh: '新藥解盲失敗，新藥生技下市，股票歸零。', en: 'The drug trial fails. NewMed Biotech is delisted and its shares go to zero.' } },
  { kind: 'price', sym: 'LNC', price: 60000, text: { zh: '鏈幣減半行情！每顆 60,000。', en: 'ChainCoin halving rally! 60,000 per coin.' } },
  { kind: 'price', sym: 'LNC', price: 1000, text: { zh: '交易所倒閉，鏈幣崩到每顆 1,000。', en: 'An exchange collapses. ChainCoin crashes to 1,000 per coin.' } },
  { kind: 'offer', tags: ['apartment', 'house'], mult: 1.35, text: { zh: '房市熱絡，有買家想收購公寓、透天：出價 = 成本 × 1.35。', en: 'Hot housing market: a buyer wants flats and townhouses. Offer = cost × 1.35.' } },
  { kind: 'offer', tags: ['suite', 'dorm'], mult: 1.3, text: { zh: '大學擴招，投資客收購套房：出價 = 成本 × 1.3。', en: 'Universities expand; investors want suites. Offer = cost × 1.3.' } },
  { kind: 'offer', tags: ['land'], mult: 3, text: { zh: '重劃區確定！建商收購農地：出價 = 成本 × 3。', en: 'Rezoning confirmed! A developer buys farmland. Offer = cost × 3.' } },
  { kind: 'offer', tags: ['franchise', 'laundry', 'breakfast', 'clawshop'], mult: 1.5, text: { zh: '連鎖集團想收購小店：出價 = 成本 × 1.5。', en: 'A chain wants to buy small shops. Offer = cost × 1.5.' } },
  { kind: 'offer', tags: ['store', 'parkinglot', 'parking'], mult: 1.4, text: { zh: '捷運新站動工，收購店面、停車場、車位：出價 = 成本 × 1.4。', en: 'A new MRT station is coming: buyers want shops, parking lots and spaces. Offer = cost × 1.4.' } },
  { kind: 'perAsset', type: 're', amount: 20000, text: { zh: '地震後要做結構檢修，每間房地產付 20,000。', en: 'After an earthquake, every property needs a structural check: pay 20,000 each.' } },
  { kind: 'cfSet', tags: ['claw', 'clawshop'], cf: 0, text: { zh: '夾娃娃熱潮退燒，夾娃娃相關收入歸零。', en: 'The claw-machine craze is over. Claw-machine income drops to zero.' } },
  { kind: 'dividend', syms: ['HDA', 'HDB', 'T50'], months: 3, text: { zh: '除息旺季！ETF 多配 3 個月股息。', en: 'Dividend season! ETFs pay an extra 3 months of dividends.' } },
  { kind: 'none', text: { zh: '央行打房，大家觀望，市場沒什麼變化。', en: 'The central bank cools housing; everyone waits and nothing much happens.' } },
];

// ── 人生事件 ────────────────────────────────────────────
export const LIFE = [
  { kind: 'child', pay: 10000, text: { zh: '生小寶寶了！生產費用扣掉生育補助後要付 10,000，每月支出增加（已扣育兒津貼）。', en: 'A baby is born! After the birth subsidy you pay 10,000, and monthly expenses go up (childcare allowance already counted).' } },
  { kind: 'child', pay: 10000, text: { zh: '家裡多一個小成員！生產費用 10,000，每月支出增加（已扣育兒津貼）。', en: 'A new little family member! Birth costs 10,000; monthly expenses go up (childcare allowance already counted).' } },
  { kind: 'child', pay: 10000, text: { zh: '雙方家長催生成功。生產費用 10,000，每月支出增加（已扣育兒津貼）。', en: 'The grandparents finally got their wish. Birth costs 10,000; monthly expenses go up (childcare allowance already counted).' } },
  { kind: 'fired', text: { zh: '公司縮編，你被裁員了！停 2 回合，付一個月支出，但可以領失業給付（月薪 60%，上限 27,470）。', en: 'Downsizing: you\'ve been laid off! Skip 2 turns and pay one month of expenses, but you get unemployment benefits (60% of salary, max 27,470).' } },
  { kind: 'fired', text: { zh: '老闆把工作外包了。停 2 回合，付一個月支出，可以領失業給付（月薪 60%，上限 27,470）。', en: 'Your boss outsourced your job. Skip 2 turns, pay one month of expenses, and get unemployment benefits (60% of salary, max 27,470).' } },
  { kind: 'married', text: { zh: '結婚了！喜宴花費 = 月薪 × 3，收到禮金 = 月薪 × 2。', en: 'You got married! Banquet costs 3 months\' salary; gifts bring in 2 months\' salary.' } },
  { kind: 'raise', pct: 0.1, text: { zh: '升遷！月薪 +10%（稅也跟著多一點）。', en: 'Promotion! Salary +10% (taxes go up a bit too).' } },
  { kind: 'raise', pct: 0.05, text: { zh: '年度調薪 5%。', en: 'Yearly raise of 5%.' } },
  { kind: 'bonus', months: 2, text: { zh: '公司賺錢，年終 2 個月！', en: 'Good year at the company: a 2-month bonus!' } },
  { kind: 'bonus', months: 1, text: { zh: '年終 1 個月。', en: 'Year-end bonus: 1 month.' } },
  { kind: 'pay', amount: 30000, text: { zh: '家人住院，自付醫療費 30,000。', en: 'A family member is in hospital: 30,000 in medical bills.' } },
  { kind: 'study', pay: 20000, salary: 3000, text: { zh: '去考證照：學費 20,000，月薪 +3,000。', en: 'Get a certificate: 20,000 in fees, salary +3,000.' } },
  { kind: 'gain', amount: 200000, text: { zh: '統一發票中二獎 20 萬！', en: 'Your receipt wins the lottery: 200,000!' } },
  { kind: 'gain', amount: 6000, text: { zh: '過年長輩包紅包 6,000。', en: 'Lunar New Year red envelopes: 6,000.' } },
];

// ── 內圈棋盤（24 格，從左上角順時針）──────────────────
// P 發薪日、O 機會、D 亂花錢、M 市場動態、L 人生事件
export const INNER_BOARD = 'PODOMOLO' + 'PODOMODO' + 'POLOMODO';

export const SQUARE_INFO = {
  P: { name: { zh: '發薪日', en: 'Payday' }, emoji: '💰', color: '#f6c445' },
  O: { name: { zh: '機會', en: 'Deal' }, emoji: '💡', color: '#3fb6a8' },
  D: { name: { zh: '亂花錢', en: 'Splurge' }, emoji: '🛍️', color: '#ef7b6b' },
  M: { name: { zh: '市場動態', en: 'Market' }, emoji: '📈', color: '#6b8de3' },
  L: { name: { zh: '人生事件', en: 'Life' }, emoji: '👶', color: '#b388e0' },
};

export const COLORS = ['#e4572e', '#2e86de', '#20a464', '#f0a202', '#9b59b6', '#e84393'];
export const AVATARS = ['🐱', '🐶', '🐻', '🐼', '🐸', '🐧', '🦊', '🐰'];

// ══ 外圈「自由人生」══════════════════════════════════════
// R 收租日、I 大型投資、W 夢想、X 人生風險（24 格：R×4 I×8 W×8 X×4）
export const OUTER_BOARD = 'RIWXWI'.repeat(4);
export const OUTER_INFO = {
  R: { name: { zh: '收租日', en: 'Rent Day' }, emoji: '🏦', color: '#e0a800' },
  I: { name: { zh: '大型投資', en: 'Big Deal' }, emoji: '🚀', color: '#16827a' },
  W: { name: { zh: '夢想', en: 'Dream' }, emoji: '🌈', color: '#e46fa6' },
  X: { name: { zh: '人生風險', en: 'Risk' }, emoji: '⚠️', color: '#c0392b' },
};
export const OUTER_GOAL = 50000;      // 晉升後被動收入再多這麼多就贏
export const OUTER_RENT = { months: 2, bonus: 300000 }; // 收租日 = 被動收入 × months + bonus

// 大型投資：只能用現金；gamble = 擲一顆骰子 ≥ need 才成功
export const OUTER_DEALS = [
  { name: { zh: '整棟商辦出租', en: 'Office building' }, cost: 3000000, cf: 40000, text: { zh: '市中心整棟小型商辦，租給新創公司。', en: 'A small downtown office building rented to startups.' } },
  { name: { zh: '自創連鎖咖啡品牌', en: 'Your own coffee chain' }, cost: 2000000, cf: 30000, text: { zh: '把咖啡店做成品牌，開放加盟。', en: 'Turn a café into a brand and sell franchises.' } },
  { name: { zh: '收購地方超市', en: 'Local supermarket' }, cost: 1500000, cf: 22000, text: { zh: '老闆要退休，整間超市連員工一起接手。', en: 'The owner is retiring; take over the store and its staff.' } },
  { name: { zh: '太陽能電廠股份', en: 'Solar farm shares' }, cost: 2500000, cf: 32000, text: { zh: '參與地面型太陽能電廠，賣綠電 20 年。', en: 'Join a solar farm selling green power for 20 years.' } },
  { name: { zh: '物流倉庫', en: 'Logistics warehouse' }, cost: 4000000, cf: 52000, text: { zh: '電商成長，倉庫租給物流公司。', en: 'E-commerce is booming; lease a warehouse to a logistics company.' } },
  { name: { zh: '遊戲公司股份', en: 'Game studio shares' }, cost: 800000, cf: 11000, text: { zh: '投資朋友的手機遊戲公司，按比例分紅。', en: 'Invest in a friend\'s mobile game studio and share the profits.' } },
  { name: { zh: '溫泉飯店', en: 'Hot-spring hotel' }, cost: 5000000, cf: 66000, text: { zh: '北投溫泉飯店，委託專業團隊經營。', en: 'A Beitou hot-spring hotel run by a professional team.' } },
  { name: { zh: '長照中心', en: 'Elder-care center' }, cost: 2000000, cf: 26000, text: { zh: '高齡化社會的剛性需求。', en: 'An aging society always needs this.' } },
  { name: { zh: '冷鏈物流車隊', en: 'Cold-chain truck fleet' }, cost: 1200000, cf: 16000, text: { zh: '幫生鮮電商送貨的冷藏車隊。', en: 'Refrigerated trucks delivering for online grocers.' } },
  { name: { zh: '吉祥物品牌授權', en: 'Mascot licensing' }, cost: 600000, cf: 8000, text: { zh: '買下一個爆紅吉祥物的授權，賣周邊。', en: 'Buy the license to a viral mascot and sell merch.' } },
  { name: { zh: '夜市整排攤位', en: 'Row of night-market stalls' }, cost: 1000000, cf: 14000, text: { zh: '夜市一整排攤位出租給攤商。', en: 'A whole row of night-market stalls rented to vendors.' } },
  { name: { zh: '投資一部電影', en: 'Fund a movie' }, cost: 1000000, cf: 40000, gamble: 4, text: { zh: '擲骰子 4 以上票房大賣，每月分潤；不然血本無歸。', en: 'Roll 4 or more and it\'s a hit with monthly royalties; otherwise you lose it all.' } },
  { name: { zh: '天使投資 AI 新創', en: 'Angel-invest in an AI startup' }, cost: 500000, cf: 80000, gamble: 6, text: { zh: '擲出 6 就成為獨角獸，其他點數錢全賠光。', en: 'Roll a 6 and it\'s a unicorn; any other roll and the money\'s gone.' } },
  { name: { zh: '電競館', en: 'Esports arena' }, cost: 700000, cf: 15000, gamble: 3, text: { zh: '擲骰子 3 以上生意興隆；不然倒閉。', en: 'Roll 3 or more and business booms; otherwise it closes.' } },
];

// 人生風險：pct 損失現金的比例；amount 固定金額（最多賠到 0）
export const RISKS = [
  { name: { zh: '離婚', en: 'Divorce' }, pct: 0.5, text: { zh: '感情走到盡頭，現金分一半出去。', en: 'The relationship ends; half your cash goes too.' } },
  { name: { zh: '被詐騙', en: 'Scammed' }, pct: 0.3, text: { zh: '加入「保證獲利」投資群組，被騙走現金的 30%。', en: 'You joined a "guaranteed profit" investing group and lost 30% of your cash.' } },
  { name: { zh: '生大病', en: 'Serious illness' }, amount: 500000, text: { zh: '自費新藥和住院，花了 50 萬。', en: 'New drugs and a hospital stay cost 500,000.' } },
  { name: { zh: '被告', en: 'Sued' }, pct: 0.25, text: { zh: '商業糾紛輸了官司，賠償現金的 25%。', en: 'You lost a business lawsuit and pay 25% of your cash.' } },
  { name: { zh: '稅務查核', en: 'Tax audit' }, pct: 0.15, text: { zh: '國稅局查帳，補稅加罰鍰，現金的 15%。', en: 'The tax office audits you: back taxes plus fines, 15% of your cash.' } },
  { name: { zh: '朋友借錢不還', en: 'Unpaid loan to a friend' }, amount: 200000, text: { zh: '好朋友借了 20 萬就消失了。', en: 'A good friend borrowed 200,000 and vanished.' } },
];

// 夢想：晉升外圈時自己選一個，停在任何夢想格、現金夠就能買下 → 獲勝
export const DREAMS = [
  { emoji: '🏡', name: { zh: '花東買地蓋民宿', en: 'Build a B&B in Hualien-Taitung' }, cost: 3000000 },
  { emoji: '🚐', name: { zh: '開露營車環島一整年', en: 'Camp around Taiwan for a whole year' }, cost: 2500000 },
  { emoji: '🐕', name: { zh: '成立流浪動物中途之家', en: 'Open a shelter for stray animals' }, cost: 2000000 },
  { emoji: '🎬', name: { zh: '包下電影院辦全班同學會，再招待大家去沖繩', en: 'Rent a cinema for a class reunion, then take everyone to Okinawa' }, cost: 2000000 },
  { emoji: '✈️', name: { zh: '帶爸媽環遊世界', en: 'Take your parents around the world' }, cost: 2500000 },
  { emoji: '📖', name: { zh: '開一間自己的書店咖啡廳', en: 'Open your own bookstore café' }, cost: 2800000 },
  { emoji: '🏐', name: { zh: '在家鄉蓋一座社區排球館', en: 'Build a community volleyball hall in your hometown' }, cost: 3000000 },
  { emoji: '🎓', name: { zh: '成立偏鄉學生獎學金', en: 'Start a scholarship for rural students' }, cost: 2500000 },
  { emoji: '🧑‍🎓', name: { zh: '出國讀碩士', en: 'Study for a master\'s abroad' }, cost: 2200000 },
  { emoji: '🎥', name: { zh: '拍一部自己的電影', en: 'Make your own movie' }, cost: 3000000 },
  { emoji: '🐧', name: { zh: '去南極看企鵝', en: 'See penguins in Antarctica' }, cost: 1800000 },
  { emoji: '🎮', name: { zh: '創辦自己的遊戲公司', en: 'Found your own game company' }, cost: 3000000 },
];
