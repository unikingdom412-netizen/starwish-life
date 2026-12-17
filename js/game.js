const { HEROES, CAREERS, CARDS, MONSTERS, BOARD_TILES, RANDOM_EVENTS } = window.GAME_DATA;

const SAVE_KEY = 'starwish_life_save_v1';

// 儲存整個遊戲進度（含多輪迴永久加成）
let gameState = {
  reincarnations: 1,
  starPoints: 0,
  permBonus: { maxHp: 0, atk: 0, int: 0, cha: 0, brv: 0 },
  player: null
};

let isMoving = false;
let battleState = null;

// DOM 捷徑
const $ = (id) => document.getElementById(id);

// ===== 初始化 =====
function init() {
  loadMeta();
  renderHeroSelect();
  bindEvents();
}

function loadMeta() {
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return;
  try {
    const saved = JSON.parse(raw);
    gameState.reincarnations = saved.reincarnations || 1;
    gameState.starPoints = saved.starPoints || 0;
    gameState.permBonus = saved.permBonus || { maxHp: 0, atk: 0, int: 0, cha: 0, brv: 0 };
    if (saved.player) {
      gameState.player = saved.player;
      $('btn-continue').classList.remove('hidden');
    }
    if (gameState.reincarnations > 1 || gameState.starPoints > 0) {
      $('reincarnation-banner').classList.remove('hidden');
      $('select-gen').textContent = gameState.reincarnations;
      $('select-star').textContent = gameState.starPoints;
    }
  } catch (e) {
    console.warn('讀取存檔失敗', e);
  }
}

function saveGame() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(gameState));
}

function bindEvents() {
  $('btn-continue').addEventListener('click', () => {
    if (gameState.player) {
      switchScreen('screen-game');
      renderBoard();
      updateHUD();
    }
  });

  $('btn-roll').addEventListener('click', handleRollDice);
  $('btn-career').addEventListener('click', openCareerModal);
  $('btn-deck').addEventListener('click', openDeckModal);
  $('btn-reset').addEventListener('click', handleResetPrompt);
  $('btn-reincarnate-now').addEventListener('click', openReincarnateModal);
  $('btn-end-turn').addEventListener('click', handleEndTurn);
  $('modal-close').addEventListener('click', closeModal);
  $('modal-overlay').addEventListener('click', (e) => {
    if (e.target === $('modal-overlay')) closeModal();
  });
}

function switchScreen(screenId) {
  document.querySelectorAll('.screen').forEach((el) => el.classList.remove('active'));
  $(screenId).classList.add('active');
}

// ===== 選角畫面 =====
function renderHeroSelect() {
  const container = $('hero-list');
  container.innerHTML = '';

  HEROES.forEach((hero) => {
    const card = document.createElement('div');
    card.className = 'hero-card';
    card.innerHTML = `
      <img src="${hero.avatar}" alt="${hero.name}" />
      <div class="hero-card-body">
        <h3>${hero.name} <span class="hero-role">${hero.title}</span></h3>
        <p>${hero.desc}</p>
        <div class="hero-trait">✨ 天賦：${hero.trait}</div>
      </div>
    `;
    card.addEventListener('click', () => startNewLife(hero));
    container.appendChild(card);
  });
}

function startNewLife(hero) {
  const b = gameState.permBonus;
  gameState.player = {
    heroId: hero.id,
    name: hero.name,
    avatar: hero.avatar,
    careerId: 'novice',
    level: 1,
    exp: 0,
    maxExp: 50,
    age: 18,
    maxAge: 68,
    pos: 0,
    hp: hero.baseStats.hp + b.maxHp,
    maxHp: hero.baseStats.maxHp + b.maxHp,
    atk: hero.baseStats.atk + b.atk,
    def: hero.baseStats.def,
    int: hero.baseStats.int + b.int,
    cha: hero.baseStats.cha + b.cha,
    brv: hero.baseStats.brv + b.brv,
    gold: hero.baseStats.gold,
    battlesWon: 0,
    deck: ['strike', 'strike', 'guard', 'bento', 'flash_idea']
  };
  saveGame();
  switchScreen('screen-game');
  renderBoard();
  updateHUD();
  setEventLog(`歡迎「${hero.name}」來到第 ${gameState.reincarnations} 世的星願棋盤！點擊下方擲骰出發吧！`);
}

// ===== 棋盤繪製與更新 =====
function getTileGridPos(index) {
  if (index <= 5) return { row: 1, col: index + 1 };
  if (index <= 9) return { row: index - 4, col: 6 };
  if (index <= 15) return { row: 6, col: 6 - (index - 10) };
  return { row: 6 - (index - 15), col: 1 };
}

function renderBoard() {
  const grid = $('board-grid');
  grid.querySelectorAll('.tile').forEach((el) => el.remove());

  BOARD_TILES.forEach((tile) => {
    const pos = getTileGridPos(tile.id);
    const el = document.createElement('div');
    el.className = 'tile';
    el.dataset.id = tile.id;
    el.style.gridRow = pos.row;
    el.style.gridColumn = pos.col;
    el.style.borderTopColor = tile.color;
    el.innerHTML = `
      <span class="tile-icon">${tile.icon}</span>
      <span class="tile-name">${tile.name}</span>
    `;
    grid.appendChild(el);
  });

  updatePlayerToken();
}

function updatePlayerToken() {
  const grid = $('board-grid');
  grid.querySelectorAll('.player-token').forEach((el) => el.remove());
  grid.querySelectorAll('.tile').forEach((el) => el.classList.remove('active-tile'));

  const p = gameState.player;
  const activeTile = grid.querySelector(`.tile[data-id="${p.pos}"]`);
  if (activeTile) {
    activeTile.classList.add('active-tile');
    const token = document.createElement('img');
    token.src = p.avatar;
    token.className = 'player-token';
    activeTile.appendChild(token);
  }
}

function updateHUD() {
  const p = gameState.player;
  const career = CAREERS.find((c) => c.id === p.careerId) || CAREERS[0];

  $('hud-avatar').src = p.avatar;
  $('hud-name').textContent = p.name;
  $('hud-career').textContent = `${career.icon} ${career.name}`;
  $('hud-level').textContent = `Lv.${p.level}`;
  $('hud-hp-text').textContent = `${p.hp} / ${p.maxHp}`;
  $('hud-hp-bar').style.width = `${Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100))}%`;
  $('hud-gold').textContent = p.gold;
  $('hud-age').textContent = p.age;
  $('hud-gen').textContent = gameState.reincarnations;

  $('stat-atk').textContent = p.atk;
  $('stat-int').textContent = p.int;
  $('stat-cha').textContent = p.cha;
  $('stat-brv').textContent = p.brv;

  if (p.age >= p.maxAge) {
    $('btn-reincarnate-now').classList.remove('hidden');
  } else {
    $('btn-reincarnate-now').classList.add('hidden');
  }
}

function setEventLog(text) {
  $('event-log').innerHTML = text;
}

// ===== 擲骰與移動 =====
async function handleRollDice() {
  if (isMoving) return;
  isMoving = true;
  $('btn-roll').disabled = true;

  const diceEl = $('dice-display');
  diceEl.classList.add('rolling');
  await sleep(420);
  diceEl.classList.remove('rolling');

  const steps = Math.floor(Math.random() * 6) + 1;
  const diceFaces = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  diceEl.textContent = diceFaces[steps - 1];

  const p = gameState.player;
  const career = CAREERS.find((c) => c.id === p.careerId) || CAREERS[0];
  let passStartMsg = '';

  for (let i = 0; i < steps; i++) {
    p.pos = (p.pos + 1) % BOARD_TILES.length;
    updatePlayerToken();

    if (p.pos === 0) {
      let salary = career.bonus.salary;
      if (p.heroId === 'xiaolan') salary += 200;
      p.gold += salary;
      p.age += 2;
      if (p.heroId === 'xiaolan') {
        p.hp = Math.min(p.maxHp, p.hp + 5);
      }
      passStartMsg = `🎉 經過起點！領取薪水 ${salary} 金幣，歲數 +2！<br>`;
    }
    await sleep(170);
  }

  updateHUD();
  await triggerTileEvent(BOARD_TILES[p.pos], passStartMsg);

  saveGame();
  isMoving = false;
  $('btn-roll').disabled = false;
}

async function triggerTileEvent(tile, prefixMsg = '') {
  const p = gameState.player;
  let msg = '';

  switch (tile.type) {
    case 'start': {
      p.gold += 200;
      p.hp = Math.min(p.maxHp, p.hp + 15);
      msg = '🏁 停在起點發薪日！額外領取 200 金幣並回復 15 HP。';
      break;
    }
    case 'study': {
      const intGain = 3 + Math.floor(Math.random() * 3);
      p.int += intGain;
      gainExp(25);
      msg = `📚 在「${tile.name}」認真進修！智力 +${intGain}，經驗 +25。`;
      break;
    }
    case 'work': {
      const earn = 180 + p.int * 6 + p.cha * 4;
      p.gold += earn;
      gainExp(18);
      msg = `💼 在「${tile.name}」打工順利！賺取 ${earn} 金幣，經驗 +18。`;
      break;
    }
    case 'charm': {
      const chaGain = 3 + Math.floor(Math.random() * 3);
      p.cha += chaGain;
      gainExp(20);
      msg = `🎨 參加「${tile.name}」大受好評！魅力 +${chaGain}，經驗 +20。`;
      break;
    }
    case 'brave': {
      p.brv += 4;
      p.atk += 1;
      gainExp(25);
      msg = `🥋 通過「${tile.name}」魔鬼特訓！勇氣 +4，攻擊 +1，經驗 +25。`;
      break;
    }
    case 'rest': {
      const heal = Math.floor(p.maxHp * 0.45);
      p.hp = Math.min(p.maxHp, p.hp + heal);
      msg = `♨️ 在「${tile.name}」好好放鬆！回復 ${heal} 點生命值。`;
      break;
    }
    case 'love': {
      p.cha += 2;
      if (p.cha >= 18) {
        p.gold += 220;
        p.hp = Math.min(p.maxHp, p.hp + 15);
        msg = '💕 在星願公園遇見仰慕者送來祝福！魅力 +2，金幣 +220，HP +15！';
      } else {
        msg = '💕 在星願公園散步，心情變好了！魅力 +2。';
      }
      break;
    }
    case 'invest': {
      const winChance = Math.min(0.85, 0.5 + p.int * 0.008);
      if (Math.random() < winChance) {
        const profit = 250 + Math.floor(Math.random() * 300);
        p.gold += profit;
        msg = `📈 股海淘金眼光精準！大賺 ${profit} 金幣！`;
      } else {
        const loss = Math.min(p.gold, 150);
        p.gold -= loss;
        msg = `📉 市場小小回檔，虧損了 ${loss} 金幣…`;
      }
      break;
    }
    case 'event': {
      const ev = RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
      const res = ev.effect(p);
      msg = `❓ 【${ev.title}】${ev.desc} → <strong>${res}</strong>`;
      break;
    }
    case 'shop': {
      setEventLog(`${prefixMsg}🃏 來到「${tile.name}」，挑選喜歡的卡牌或補給吧！`);
      openShopModal();
      updateHUD();
      return;
    }
    case 'monster': {
      const maxIdx = Math.min(MONSTERS.length - 2, Math.floor((p.level - 1) / 1.5));
      const idx = Math.floor(Math.random() * (maxIdx + 1));
      const monster = { ...MONSTERS[idx] };
      setEventLog(`${prefixMsg}⚔️ 遭遇「${monster.name}」！準備進入卡牌戰鬥！`);
      await sleep(450);
      startBattle(monster);
      return;
    }
    case 'boss': {
      const boss = { ...MONSTERS[MONSTERS.length - 1] };
      setEventLog(`${prefixMsg}👑 踏入命運神殿，迎戰「${boss.name}」！`);
      await sleep(450);
      startBattle(boss);
      return;
    }
  }

  setEventLog(prefixMsg + msg);
  updateHUD();
}

function gainExp(amount) {
  const p = gameState.player;
  p.exp += amount;
  while (p.exp >= p.maxExp) {
    p.exp -= p.maxExp;
    p.level += 1;
    p.maxExp = Math.floor(p.maxExp * 1.35);
    p.maxHp += 15;
    p.hp = p.maxHp;
    p.atk += 2;
    p.def += 1;
  }
}

// ===== 卡牌戰鬥系統 =====
function startBattle(monster) {
  const p = gameState.player;
  battleState = {
    enemy: {
      ...monster,
      maxHp: monster.hp,
      weakenTurns: 0
    },
    turn: 1,
    energy: 3,
    maxEnergy: 3,
    shield: 0,
    hand: []
  };

  drawHand(4);
  switchScreen('screen-battle');
  renderBattle();
  $('battle-log').textContent = `遭遇了「${monster.name}」！${monster.desc}`;
}

function drawHand(count) {
  const deck = gameState.player.deck;
  battleState.hand = [];
  for (let i = 0; i < count; i++) {
    const cardId = deck[Math.floor(Math.random() * deck.length)];
    battleState.hand.push({ ...CARDS[cardId] });
  }
}

function renderBattle() {
  const p = gameState.player;
  const e = battleState.enemy;

  $('battle-turn').textContent = `第 ${battleState.turn} 回合`;
  $('enemy-name').textContent = e.name;
  $('enemy-hp-text').textContent = `${Math.max(0, e.hp)} / ${e.maxHp}`;
  $('enemy-hp-bar').style.width = `${Math.max(0, (e.hp / e.maxHp) * 100)}%`;

  const enemyVis = $('enemy-visual');
  if (e.image) {
    enemyVis.innerHTML = `<img src="${e.image}" alt="${e.name}" />`;
  } else {
    enemyVis.textContent = e.icon;
  }

  $('enemy-status').textContent = e.weakenTurns > 0 ? `😵 虛弱（剩餘 ${e.weakenTurns} 回合，傷害減半）` : `💢 預計攻擊：${e.atk}`;

  $('battle-player-img').src = p.avatar;
  $('battle-player-name').textContent = p.name;
  $('battle-hp-text').textContent = `${Math.max(0, p.hp)} / ${p.maxHp}`;
  $('battle-hp-bar').style.width = `${Math.max(0, (p.hp / p.maxHp) * 100)}%`;
  $('battle-energy').textContent = `${battleState.energy} / ${battleState.maxEnergy}`;

  const shieldBadge = $('player-shield-badge');
  if (battleState.shield > 0) {
    shieldBadge.textContent = `🛡️ ${battleState.shield}`;
    shieldBadge.classList.remove('hidden');
  } else {
    shieldBadge.classList.add('hidden');
  }

  const handEl = $('battle-hand');
  handEl.innerHTML = '';
  battleState.hand.forEach((card, idx) => {
    const btn = document.createElement('button');
    btn.className = 'card-btn';
    btn.disabled = battleState.energy < card.cost;
    btn.innerHTML = `
      <div class="card-top">
        <span>${card.icon} ${card.name}</span>
        <span class="card-cost">⚡${card.cost}</span>
      </div>
      <div class="card-desc">${card.desc}</div>
    `;
    btn.addEventListener('click', () => playCard(idx));
    handEl.appendChild(btn);
  });
}

function playCard(handIndex) {
  const card = battleState.hand[handIndex];
  if (!card || battleState.energy < card.cost) return;

  const p = gameState.player;
  const e = battleState.enemy;

  battleState.energy -= card.cost;
  battleState.hand.splice(handIndex, 1);

  let logs = [`使用「${card.name}」`];

  if (card.selfDamage) {
    p.hp = Math.max(1, p.hp - card.selfDamage);
    logs.push(`消耗 ${card.selfDamage} HP`);
  }

  if (card.type === 'attack' || card.type === 'magic') {
    let dmg = card.power;
    if (card.type === 'attack') {
      dmg += Math.floor(p.atk * 0.7 + p.brv * 0.35);
    } else {
      dmg += Math.floor(p.atk * 0.5 + p.int * 0.55);
      if (p.heroId === 'azhe') dmg = Math.floor(dmg * 1.25);
    }
    e.hp = Math.max(0, e.hp - dmg);
    logs.push(`造成 ${dmg} 點傷害`);
  }

  if (card.type === 'defense') {
    const sh = card.power + Math.floor(p.def * 0.8);
    battleState.shield += sh;
    logs.push(`獲得 ${sh} 護盾`);
  }

  if (card.shield) {
    battleState.shield += card.shield;
    logs.push(`獲得 ${card.shield} 護盾`);
  }

  if (card.type === 'heal' || card.heal) {
    const healAmt = card.type === 'heal' ? card.power : card.heal;
    p.hp = Math.min(p.maxHp, p.hp + healAmt);
    logs.push(`回復 ${healAmt} HP`);
  }

  if (card.weaken) {
    e.weakenTurns += card.weaken;
    logs.push(`敵方虛弱 ${card.weaken} 回合`);
  }

  if (card.goldBonus) {
    p.gold += card.goldBonus;
    logs.push(`獲得 ${card.goldBonus} 金幣`);
  }

  if (card.draw) {
    const deck = p.deck;
    const extraId = deck[Math.floor(Math.random() * deck.length)];
    battleState.hand.push({ ...CARDS[extraId] });
    logs.push(`抽 1 張牌`);
  }

  $('battle-log').textContent = logs.join('，') + '！';

  if (e.hp <= 0) {
    handleBattleWin();
    return;
  }

  renderBattle();
}

async function handleEndTurn() {
  if (!battleState) return;
  $('btn-end-turn').disabled = true;

  const p = gameState.player;
  const e = battleState.enemy;

  let enemyAtk = e.atk;
  if (e.weakenTurns > 0) {
    enemyAtk = Math.floor(enemyAtk * 0.5);
    e.weakenTurns -= 1;
  }

  const reduced = Math.max(1, enemyAtk - Math.floor(p.def * 0.4));
  let actualDmg = reduced;

  if (battleState.shield > 0) {
    const absorbed = Math.min(battleState.shield, actualDmg);
    battleState.shield -= absorbed;
    actualDmg -= absorbed;
  }

  p.hp = Math.max(0, p.hp - actualDmg);
  $('battle-log').textContent = `${e.name} 發動攻擊，造成 ${actualDmg} 點傷害！`;
  renderBattle();

  await sleep(550);

  if (p.hp <= 0) {
    handleBattleLose();
    $('btn-end-turn').disabled = false;
    return;
  }

  battleState.turn += 1;
  battleState.energy = battleState.maxEnergy;
  drawHand(4);
  renderBattle();
  $('btn-end-turn').disabled = false;
}

function handleBattleWin() {
  const p = gameState.player;
  const e = battleState.enemy;
  const prevLv = p.level;

  p.gold += e.gold;
  p.battlesWon += 1;
  gainExp(e.exp);

  let winMsg = `🏆 擊敗「${e.name}」！獲得 ${e.gold} 金幣、${e.exp} 經驗值！`;
  if (p.level > prevLv) {
    winMsg += ` 🎉 升級至 Lv.${p.level}！`;
  }

  // 有機率掉落新卡
  if (Math.random() < 0.45) {
    const dropPool = ['all_out', 'turn_table', 'burn_boats', 'hidden_blade'];
    const pick = dropPool[Math.floor(Math.random() * dropPool.length)];
    if (!p.deck.includes(pick)) {
      p.deck.push(pick);
      winMsg += `<br>🃏 額外獲得新卡牌「${CARDS[pick].name}」！`;
    }
  }

  battleState = null;
  saveGame();
  switchScreen('screen-game');
  updateHUD();
  setEventLog(winMsg);

  if (e.isBoss) {
    openModal('👑 制霸命運神殿！', `
      <p style="font-size:13px;line-height:1.6;">
        太厲害了！你成功擊敗了「命運守門人」，證明了你在這一世的非凡成就！<br><br>
        你可以選擇<strong>立即開啟星願輪迴</strong>帶走永久天賦加成，或是繼續在棋盤上探索累積更多財富。
      </p>
      <button class="btn-roll" style="margin-top:10px;" onclick="document.getElementById('btn-reincarnate-now').click()">🌟 開啟星願輪迴</button>
    `);
  }
}

function handleBattleLose() {
  const p = gameState.player;
  const lostGold = Math.min(p.gold, 120);
  p.gold -= lostGold;
  p.hp = Math.floor(p.maxHp * 0.6);
  p.pos = 0;

  battleState = null;
  saveGame();
  switchScreen('screen-game');
  updatePlayerToken();
  updateHUD();
  setEventLog(`💫 體力不支被送回起點休養！損失 ${lostGold} 金幣，恢復 60% 生命值。`);
}

// ===== 商店 / 轉職 / 牌組 / 輪迴彈窗 =====
function openShopModal() {
  const p = gameState.player;
  const shopCards = ['bento', 'flash_idea', 'hidden_blade', 'burn_boats', 'turn_table', 'all_out'];

  let html = `<p style="font-size:12px;color:#fde68a;">目前金幣：💰 ${p.gold}</p>`;
  html += `
    <div class="list-item">
      <div class="list-item-info">
        <h4>🧪 活力補給藥水</h4>
        <p>立即回復 50 點生命值</p>
      </div>
      <button class="btn-small" id="buy-potion" ${p.gold < 120 ? 'disabled' : ''}>💰 120</button>
    </div>
  `;

  shopCards.forEach((cid) => {
    const c = CARDS[cid];
    const owned = p.deck.includes(cid);
    html += `
      <div class="list-item">
        <div class="list-item-info">
          <h4>${c.icon} ${c.name} (⚡${c.cost})</h4>
          <p>${c.desc}</p>
        </div>
        <button class="btn-small buy-card-btn" data-cid="${cid}" ${(p.gold < 260 || owned) ? 'disabled' : ''}>
          ${owned ? '已擁有' : '💰 260'}
        </button>
      </div>
    `;
  });

  openModal('🃏 卡牌與補給商店', html);

  const potionBtn = document.getElementById('buy-potion');
  if (potionBtn) {
    potionBtn.addEventListener('click', () => {
      if (p.gold < 120) return;
      p.gold -= 120;
      p.hp = Math.min(p.maxHp, p.hp + 50);
      saveGame();
      updateHUD();
      openShopModal();
    });
  }

  document.querySelectorAll('.buy-card-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cid = btn.dataset.cid;
      if (p.gold < 260 || p.deck.includes(cid)) return;
      p.gold -= 260;
      p.deck.push(cid);
      saveGame();
      updateHUD();
      openShopModal();
    });
  });
}

function openCareerModal() {
  const p = gameState.player;
  let html = '';

  CAREERS.forEach((c) => {
    const isCurrent = p.careerId === c.id;
    const reqs = [];
    let met = true;

    if (c.req.int) { reqs.push(`智≥${c.req.int}`); if (p.int < c.req.int) met = false; }
    if (c.req.cha) { reqs.push(`魅≥${c.req.cha}`); if (p.cha < c.req.cha) met = false; }
    if (c.req.brv) { reqs.push(`勇≥${c.req.brv}`); if (p.brv < c.req.brv) met = false; }
    if (c.req.gold) { reqs.push(`幣≥${c.req.gold}`); if (p.gold < c.req.gold) met = false; }
    if (c.req.level) { reqs.push(`Lv≥${c.req.level}`); if (p.level < c.req.level) met = false; }

    const reqText = reqs.length ? `條件：${reqs.join('、')}` : '初始職業';

    html += `
      <div class="list-item">
        <div class="list-item-info">
          <h4>${c.icon} ${c.name} ${isCurrent ? '<span style="color:#10b981;">(目前)</span>' : ''}</h4>
          <p>${c.desc}<br>薪水：${c.bonus.salary} ｜ ${reqText}</p>
        </div>
        <button class="btn-small career-btn" data-id="${c.id}" ${(isCurrent || !met) ? 'disabled' : ''}>
          ${isCurrent ? '就職中' : (met ? '轉職' : '未達標')}
        </button>
      </div>
    `;
  });

  openModal('💼 職業轉職中心', html);

  document.querySelectorAll('.career-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = CAREERS.find((c) => c.id === btn.dataset.id);
      if (!target) return;
      p.careerId = target.id;
      p.maxHp += target.bonus.maxHp;
      p.hp = Math.min(p.maxHp, p.hp + target.bonus.maxHp);
      p.atk += target.bonus.atk;
      p.def += target.bonus.def;

      let extra = '';
      if (target.exclusiveCard && !p.deck.includes(target.exclusiveCard)) {
        p.deck.push(target.exclusiveCard);
        extra = `並領悟專屬絕技「${CARDS[target.exclusiveCard].name}」！`;
      }

      saveGame();
      updateHUD();
      closeModal();
      setEventLog(`🎉 成功轉職為「${target.icon} ${target.name}」！${extra}`);
    });
  });
}

function openDeckModal() {
  const p = gameState.player;
  let html = `<p style="font-size:12px;color:#94a3b8;">共持有 ${p.deck.length} 張卡牌（戰鬥每回合隨機抽出 4 張）：</p>`;
  p.deck.forEach((cid) => {
    const c = CARDS[cid];
    html += `
      <div class="list-item">
        <div class="list-item-info">
          <h4>${c.icon} ${c.name} <span style="color:#f59e0b;">(⚡${c.cost})</span></h4>
          <p>${c.desc}</p>
        </div>
      </div>
    `;
  });
  openModal('🃏 我的戰鬥牌組', html);
}

function openReincarnateModal() {
  const p = gameState.player;
  const earnedStars = Math.max(2, Math.floor(p.level * 1.5 + p.battlesWon * 0.5 + p.gold / 800));

  const renderBody = () => {
    const b = gameState.permBonus;
    let html = `
      <div style="background:rgba(245,158,11,0.14);padding:10px;border-radius:12px;font-size:12px;line-height:1.5;">
        ✨ 本世結算可獲得 <strong>${earnedStars}</strong> 點星願點數！<br>
        目前持有星願點數：<strong>${gameState.starPoints}</strong>（點擊「確定轉生」後將結算並回到選角）
      </div>
      <div class="list-item">
        <div class="list-item-info"><h4>❤️ 輪迴體魄 (+15 初始HP)</h4><p>目前永久加成：+${b.maxHp}</p></div>
        <button class="btn-small perm-btn" data-stat="maxHp" data-val="15" ${gameState.starPoints < 1 ? 'disabled' : ''}>🌟 1點</button>
      </div>
      <div class="list-item">
        <div class="list-item-info"><h4>⚔️ 輪迴武魂 (+3 初始攻擊)</h4><p>目前永久加成：+${b.atk}</p></div>
        <button class="btn-small perm-btn" data-stat="atk" data-val="3" ${gameState.starPoints < 1 ? 'disabled' : ''}>🌟 1點</button>
      </div>
      <div class="list-item">
        <div class="list-item-info"><h4>📖 輪迴慧根 (+4 初始智力)</h4><p>目前永久加成：+${b.int}</p></div>
        <button class="btn-small perm-btn" data-stat="int" data-val="4" ${gameState.starPoints < 1 ? 'disabled' : ''}>🌟 1點</button>
      </div>
      <button id="confirm-reincarnate" class="btn-roll" style="margin-top:8px;">🌀 確定轉生，開啟第 ${gameState.reincarnations + 1} 世</button>
    `;
    openModal('🌟 星願輪迴祭壇', html);

    document.querySelectorAll('.perm-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (gameState.starPoints < 1) return;
        const stat = btn.dataset.stat;
        const val = Number(btn.dataset.val);
        gameState.starPoints -= 1;
        gameState.permBonus[stat] += val;
        saveGame();
        renderBody();
      });
    });

    document.getElementById('confirm-reincarnate').addEventListener('click', () => {
      gameState.reincarnations += 1;
      gameState.starPoints += earnedStars;
      gameState.player = null;
      saveGame();
      closeModal();
      $('btn-continue').classList.add('hidden');
      $('reincarnation-banner').classList.remove('hidden');
      $('select-gen').textContent = gameState.reincarnations;
      $('select-star').textContent = gameState.starPoints;
      switchScreen('screen-select');
    });
  };

  renderBody();
}

function handleResetPrompt() {
  openModal('🔄 重新開始本世？', `
    <p style="font-size:13px;line-height:1.5;">確定要放棄本世進度並回到選角畫面嗎？（已累積的輪迴次數與永久加成會保留）</p>
    <button id="confirm-reset" class="btn-roll" style="margin-top:10px;background:#ef4444;">確定重開本世</button>
  `);
  document.getElementById('confirm-reset').addEventListener('click', () => {
    gameState.player = null;
    saveGame();
    closeModal();
    $('btn-continue').classList.add('hidden');
    switchScreen('screen-select');
  });
}

function openModal(title, html) {
  $('modal-title').textContent = title;
  $('modal-body').innerHTML = html;
  $('modal-overlay').classList.remove('hidden');
}

function closeModal() {
  $('modal-overlay').classList.add('hidden');
}

function sleep(ms) {
  return new Promise((res) => setTimeout(res, ms));
}

init();
