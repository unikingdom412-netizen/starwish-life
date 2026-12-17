// 遊戲核心靜態資料：角色、職業、棋盤、卡牌、怪物與隨機事件
(() => {
const HEROES = [
  {
    id: 'xiaolan',
    name: '小嵐',
    title: '元氣追夢少女',
    avatar: 'assets/hero-girl.jpg',
    desc: '樂觀積極的冒險者，對世界充滿好奇心。',
    trait: '經過起點時額外獲得 200 金幣與 5 點體力回復',
    baseStats: { hp: 100, maxHp: 100, atk: 12, def: 6, int: 10, cha: 12, brv: 12, gold: 600 }
  },
  {
    id: 'azhe',
    name: '阿哲',
    title: '靈感系資優生',
    avatar: 'assets/hero-boy.jpg',
    desc: '總能冷靜分析局勢，擅長運用策略與卡牌連動。',
    trait: '策略與技巧類卡牌威力額外提升 25%',
    baseStats: { hp: 95, maxHp: 95, atk: 10, def: 7, int: 16, cha: 10, brv: 10, gold: 500 }
  }
];

const CAREERS = [
  {
    id: 'novice',
    name: '見習生',
    tier: 1,
    icon: '🌱',
    desc: '剛踏上人生棋盤的初心者，充滿無限可能。',
    req: {},
    bonus: { maxHp: 0, atk: 0, def: 0, salary: 350 },
    exclusiveCard: null
  },
  {
    id: 'intern',
    name: '熱血實習生',
    tier: 2,
    icon: '💼',
    desc: '開始在社會闖蕩，懂得如何應對各種突發狀況。',
    req: { int: 14, brv: 14 },
    bonus: { maxHp: 20, atk: 3, def: 2, salary: 550 },
    exclusiveCard: 'all_out'
  },
  {
    id: 'codemage',
    name: '程式碼魔導士',
    tier: 3,
    icon: '💻',
    desc: '以邏輯編織魔法的現代賢者，能瞬間找出對手破綻。',
    req: { int: 26, level: 3 },
    bonus: { maxHp: 35, atk: 6, def: 4, salary: 850 },
    exclusiveCard: 'debug_storm'
  },
  {
    id: 'idol',
    name: '街頭人氣王',
    tier: 3,
    icon: '🎤',
    desc: '魅力四射的表演者，總能吸引眾人目光與贊助。',
    req: { cha: 26, level: 3 },
    bonus: { maxHp: 40, atk: 5, def: 5, salary: 900 },
    exclusiveCard: 'spotlight'
  },
  {
    id: 'tycoon',
    name: '冒險投資家',
    tier: 3,
    icon: '📈',
    desc: '精準掌握風險與報酬，讓金幣替自己工作。',
    req: { int: 22, gold: 1800, level: 4 },
    bonus: { maxHp: 45, atk: 7, def: 6, salary: 1200 },
    exclusiveCard: 'compound_miracle'
  },
  {
    id: 'legend',
    name: '星願傳說',
    tier: 4,
    icon: '🌟',
    desc: '突破自我極限的傳奇存在，掌握命運棋盤的奧義。',
    req: { int: 38, brv: 38, level: 6 },
    bonus: { maxHp: 80, atk: 12, def: 10, salary: 1600 },
    exclusiveCard: 'starwish_dawn'
  }
];

const CARDS = {
  strike: {
    id: 'strike',
    name: '元氣直拳',
    cost: 1,
    type: 'attack',
    icon: '👊',
    power: 16,
    desc: '對敵人造成基礎物理傷害（受勇氣加成）。'
  },
  guard: {
    id: 'guard',
    name: '冷靜防禦',
    cost: 1,
    type: 'defense',
    icon: '🛡️',
    power: 14,
    desc: '獲得 14 點護盾，抵擋敵方下一次攻擊。'
  },
  bento: {
    id: 'bento',
    name: '特製便當',
    cost: 1,
    type: 'heal',
    icon: '🍱',
    power: 22,
    desc: '回復 22 點生命值，香氣撲鼻！'
  },
  flash_idea: {
    id: 'flash_idea',
    name: '靈光一閃',
    cost: 1,
    type: 'magic',
    icon: '💡',
    power: 20,
    draw: 1,
    desc: '造成 20 點策略傷害（受智力加成），並多抽 1 張牌。'
  },
  burn_boats: {
    id: 'burn_boats',
    name: '破釜沉舟',
    cost: 2,
    type: 'attack',
    icon: '🔥',
    power: 36,
    selfDamage: 8,
    desc: '捨棄退路！消耗 8 HP，造成 36 點強力傷害。'
  },
  hidden_blade: {
    id: 'hidden_blade',
    name: '笑裡藏刀',
    cost: 2,
    type: 'magic',
    icon: '🎭',
    power: 24,
    weaken: 2,
    desc: '造成 24 點傷害，並使敵人虛弱 2 回合（攻擊力下降）。'
  },
  all_out: {
    id: 'all_out',
    name: '全力以赴',
    cost: 2,
    type: 'attack',
    icon: '⚡',
    power: 30,
    shield: 10,
    desc: '造成 30 點傷害，同時獲得 10 點護盾。'
  },
  turn_table: {
    id: 'turn_table',
    name: '逆轉乾坤',
    cost: 2,
    type: 'magic',
    icon: '🌀',
    power: 26,
    heal: 15,
    desc: '造成 26 點傷害並回復自身 15 點生命值。'
  },
  debug_storm: {
    id: 'debug_storm',
    name: '除錯風暴',
    cost: 2,
    type: 'magic',
    icon: '💠',
    power: 42,
    desc: '程式碼魔導士絕技！造成 42 點無視防禦的精準傷害。'
  },
  spotlight: {
    id: 'spotlight',
    name: '全場焦點',
    cost: 2,
    type: 'magic',
    icon: '✨',
    power: 28,
    shield: 20,
    desc: '街頭人氣王絕技！獲得 20 點護盾並造成 28 點傷害。'
  },
  compound_miracle: {
    id: 'compound_miracle',
    name: '複利奇蹟',
    cost: 1,
    type: 'heal',
    icon: '💰',
    power: 30,
    goldBonus: 80,
    desc: '冒險投資家絕技！回復 30 HP 並額外賺取 80 金幣。'
  },
  starwish_dawn: {
    id: 'starwish_dawn',
    name: '星願破曉',
    cost: 3,
    type: 'magic',
    icon: '🌠',
    power: 68,
    heal: 20,
    desc: '星願傳說究極奧義！造成 68 點毀滅傷害並回復 20 HP。'
  }
};

const MONSTERS = [
  {
    id: 'slime',
    name: '怠惰史萊姆王',
    icon: '👾',
    image: 'assets/monster-slime.jpg',
    hp: 65,
    atk: 11,
    exp: 40,
    gold: 180,
    desc: '總是抱著枕頭打瞌睡，靠近它會讓人也想偷懶。'
  },
  {
    id: 'procrastinate',
    name: '拖延小惡魔',
    icon: '😈',
    image: null,
    hp: 85,
    atk: 14,
    exp: 55,
    gold: 240,
    desc: '「明天再做就好了嘛！」在耳邊不斷低語的麻煩傢伙。'
  },
  {
    id: 'anxiety',
    name: '失眠焦慮幽靈',
    icon: '👻',
    image: null,
    hp: 105,
    atk: 17,
    exp: 75,
    gold: 300,
    desc: '會在深夜準時現身，讓人腦袋高速運轉卻無法休息。'
  },
  {
    id: 'bill_titan',
    name: '帳單巨像',
    icon: '🧾',
    image: null,
    hp: 135,
    atk: 20,
    exp: 100,
    gold: 450,
    desc: '月底出現的龐然大物，每一擊都直擊荷包深處。'
  },
  {
    id: 'fate_guardian',
    name: '命運守門人',
    icon: '👑',
    image: null,
    hp: 190,
    atk: 25,
    exp: 200,
    gold: 1000,
    isBoss: true,
    desc: '守護輪迴終點的強大試煉者，唯有準備萬全才能擊敗！'
  }
];

// 20 格 6x6 外框棋盤 (順時針排列：0~5 上排，6~9 右排，10~15 下排，16~19 左排)
const BOARD_TILES = [
  { id: 0, type: 'start', name: '起點發薪', icon: '🏁', color: '#f59e0b' },
  { id: 1, type: 'study', name: '圖書館', icon: '📚', color: '#3b82f6' },
  { id: 2, type: 'work', name: '便利商店', icon: '🏪', color: '#10b981' },
  { id: 3, type: 'event', name: '街角奇遇', icon: '❓', color: '#8b5cf6' },
  { id: 4, type: 'monster', name: '史萊姆巢', icon: '⚔️', color: '#ef4444' },
  { id: 5, type: 'rest', name: '溫泉旅館', icon: '♨️', color: '#ec4899' },
  { id: 6, type: 'charm', name: '才藝教室', icon: '🎨', color: '#f97316' },
  { id: 7, type: 'shop', name: '卡牌商店', icon: '🃏', color: '#06b6d4' },
  { id: 8, type: 'monster', name: '試煉小徑', icon: '⚔️', color: '#ef4444' },
  { id: 9, type: 'work', name: '專案外包', icon: '💼', color: '#10b981' },
  { id: 10, type: 'love', name: '星願公園', icon: '💕', color: '#f43f5e' },
  { id: 11, type: 'study', name: '證照考場', icon: '🎓', color: '#3b82f6' },
  { id: 12, type: 'event', name: '命運轉盤', icon: '🎲', color: '#8b5cf6' },
  { id: 13, type: 'monster', name: '深夜加班', icon: '⚔️', color: '#ef4444' },
  { id: 14, type: 'invest', name: '股海淘金', icon: '📈', color: '#eab308' },
  { id: 15, type: 'rest', name: '甜點咖啡', icon: '🍰', color: '#ec4899' },
  { id: 16, type: 'brave', name: '極限道場', icon: '🥋', color: '#dc2626' },
  { id: 17, type: 'shop', name: '神秘黑市', icon: '🔮', color: '#06b6d4' },
  { id: 18, type: 'event', name: '貴人相助', icon: '✨', color: '#8b5cf6' },
  { id: 19, type: 'boss', name: '命運神殿', icon: '👑', color: '#7c3aed' }
];

const RANDOM_EVENTS = [
  {
    title: '撿到閃亮星幣',
    desc: '在路邊的長椅下發現一個遺失已久的零錢袋！',
    effect: (p) => { p.gold += 250; return '獲得 250 金幣！'; }
  },
  {
    title: '突擊小測驗',
    desc: '路上遇到熱心的教授，順便聊了半小時人生哲學。',
    effect: (p) => { p.int += 3; p.exp += 20; return '智力 +3，經驗 +20！'; }
  },
  {
    title: '暴雨淋濕',
    desc: '突然下起午後雷陣雨，沒帶傘只好淋雨跑回家。',
    effect: (p) => { p.hp = Math.max(10, p.hp - 15); return '生命值 -15（快去休息吧）'; }
  },
  {
    title: '熱心助人',
    desc: '幫迷路的小朋友找到媽媽，心情變得超級好！',
    effect: (p) => { p.cha += 3; p.brv += 2; return '魅力 +3，勇氣 +2！'; }
  },
  {
    title: '靈感湧現',
    desc: '喝了一杯冰拿鐵後突然文思泉湧，學會了新招式！',
    effect: (p) => {
      const pool = ['flash_idea', 'hidden_blade', 'turn_table', 'burn_boats'];
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (!p.deck.includes(pick)) {
        p.deck.push(pick);
        return `領悟了新卡牌「${CARDS[pick].name}」！`;
      }
      p.int += 2;
      p.gold += 120;
      return '智力 +2，金幣 +120！';
    }
  }
];

window.GAME_DATA = { HEROES, CAREERS, CARDS, MONSTERS, BOARD_TILES, RANDOM_EVENTS };
})();
