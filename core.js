
function getEnemy(id) { return DATABASE.enemies[id]; }
function getItem(id) { return DATABASE.items[id]; }
function getLocation(id) { return DATABASE.locations[id]; }
function getDoll(id) { return DATABASE.dolls[id]; }
function randomRange(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function getRandomEnemy(tier) {
    const pool = Object.entries(DATABASE.enemies).filter(([id, e]) => e.tier === tier);
    if (pool.length === 0) return null;
    const [id, data] = pool[Math.floor(Math.random() * pool.length)];
    return { id, ...data };
}
function generateLoot(enemy) {
    const loot = enemy.loot;
    const result = { exp: 0, credits: 0, ammo: 0, items: [] };
    result.exp = randomRange(loot.exp[0], loot.exp[1]);
    if (Math.random() < 0.7) result.credits = randomRange(loot.credits[0], loot.credits[1]);
    if (Math.random() < 0.8) result.ammo = randomRange(loot.ammo[0], loot.ammo[1]);
    if (loot.medkit && Math.random() < loot.medkit) result.items.push('medkit_normal');
    if (loot.rareItem && Math.random() < loot.rareItem.chance) result.items.push(loot.rareItem.pool[Math.floor(Math.random() * loot.rareItem.pool.length)]);
    return result;
}
function getActiveDolls() { return Object.keys(gameState.squad).filter(id => gameState.squad[id].active); }
function getAllDolls() { return Object.keys(gameState.squad); }

function expToNextLevel(level) {
    if (level >= 20) return Infinity;
    return Math.floor(50 * Math.pow(level, 1.5));
}

function getDollAbility(id) {
    const doll = DATABASE.dolls[id];
    const level = gameState.squad[id].level;
    const ab = doll.ability;
    
    let skillLevel = 1;
    if (level >= 20) skillLevel = 5;
    else if (level >= 15) skillLevel = 4;
    else if (level >= 10) skillLevel = 3;
    else if (level >= 5) skillLevel = 2;
    
    let result = { ...ab, skillLevel };
    
    if (skillLevel >= 2) result.cd = Math.max(1, ab.cd - 1);
    if (skillLevel >= 3) {
        if (result.multiplier !== undefined) result.multiplier = ab.multiplier + 0.04;
        if (result.dmgMult !== undefined) result.dmgMult = ab.dmgMult + 0.04;
    }
    if (skillLevel >= 4) result.cost = Math.max(5, ab.cost - 3);
    if (skillLevel >= 5) result.duration = ab.duration + 1;
    
    return result;
}

function getDollStats(id) {
    const doll = DATABASE.dolls[id];
    const dState = gameState.squad[id];
    const gear = dState.gear;
    const levelBonus = dState.level - 1;
    
    let stats = {
        damage: Math.floor(doll.baseDmg * (1 + levelBonus * 0.03)),
        accuracy: doll.baseAcc + levelBonus * 2,
        evasion: doll.baseEva + levelBonus * 1,
        hp: Math.floor(doll.baseHp * (1 + levelBonus * 0.05)),
        damageReduction: 0
    };
    
    if (gear.armor) { const item = DATABASE.items[gear.armor]; if (item.bonus.damageReduction) stats.damageReduction += item.bonus.damageReduction; }
    if (gear.utility) { const item = DATABASE.items[gear.utility]; if (item.bonus.accuracy) stats.accuracy += item.bonus.accuracy; if (item.bonus.evasion) stats.evasion += item.bonus.evasion; }
    Object.values(gear.weaponMods).forEach(modId => {
        if (!modId) return;
        const item = DATABASE.items[modId];
        if (item.bonus.damage) stats.damage += item.bonus.damage;
        if (item.bonus.accuracy) stats.accuracy += item.bonus.accuracy;
        if (item.bonus.evasion) stats.evasion += item.bonus.evasion;
    });
    
    return stats;
}

const burstAccuracyPenalty = { 'AR': 0.20, 'SMG': 0.15, 'MG': 0.30, 'HG': 0, 'SG': 0, 'RF': 0 };
const stanceMissBonus = { 'standing': 0, 'kneeling': 25, 'lying': 50 };
const stanceNames = { 'standing': 'Стоя', 'kneeling': 'На колене', 'lying': 'Лёжа' };
const fireModeNames = { 'single': 'Одиночные', 'burst': 'Очередь' };
const SQUAD_LIMIT = 3;

let gameState = {
    timeHours: 14, timeMinutes: 32, hp: 30, hpMax: 30, energy: 20, energyMax: 20,
    credits: 150, exp: 0, currentLocation: 'base_courtyard',
    usedQuotesM4: [], usedQuotesUMP45: [],
    journal: ['[14:32] Система инициализирована.'], battle: null,
    medbayLastUse: 0,
    squad: {
        m4a1: { level: 5, exp: 0, hp: 110, stamina: 50, active: true, gear: { armor: null, utility: null, weaponMods: { scope: null, grip: null, muzzle: null, underbarrel: null } } },
        ak12: { level: 1, exp: 0, hp: 100, stamina: 45, active: true, gear: { armor: null, utility: null, weaponMods: { scope: null, grip: null, muzzle: null, underbarrel: null } } },
        ump9: { level: 1, exp: 0, hp: 60, stamina: 45, active: true, gear: { armor: null, utility: null, weaponMods: { scope: null, grip: null, muzzle: null, underbarrel: null } } }
    },
    inventory: [
        { itemId: 'armor_medium', qty: 1 }, { itemId: 'ammo_9x18', qty: 16 }, { itemId: 'ammo_545', qty: 60 },
        { itemId: 'mag_pm', ammo: 0 }, { itemId: 'mag_ak', ammo: 0 }, { itemId: 'mag_ak', ammo: 30 },
        { itemId: 'weapon_aksu', mag: { itemId: 'mag_ak', ammo: 30 }, condition: 100 },
        { itemId: 'medkit_normal', qty: 5 }, { itemId: 'medkit_army', qty: 2 },
        { itemId: 'repairkit_normal', qty: 3 }, { itemId: 'repairkit_field', qty: 1 },
        { itemId: 'gear_armor_light', qty: 1 }, { itemId: 'gear_armor_heavy', qty: 1 },
        { itemId: 'gear_pnv', qty: 1 },
        { itemId: 'mod_scope_acog', qty: 1 }, { itemId: 'mod_scope_red', qty: 1 },
        { itemId: 'mod_grip_vertical', qty: 1 }, { itemId: 'mod_muzzle_silencer', qty: 1 }
    ],
    equipment: {
        head: null, body: null, legs: null, boots: null,
        mainWeapon: { itemId: 'weapon_pm', mag: { itemId: 'mag_pm', ammo: 8 }, condition: 100 }, offWeapon: null
    }
};

function loadGame() {
    const saved = localStorage.getItem('gfl_save_v19');
    if (saved) gameState = JSON.parse(saved);
    getAllDolls().forEach(id => { gameState.squad[id].hp = Math.max(0, gameState.squad[id].hp); });
    if (!gameState.usedQuotesM4) gameState.usedQuotesM4 = [];
    if (!gameState.usedQuotesUMP45) gameState.usedQuotesUMP45 = [];
    if (!gameState.medbayLastUse) gameState.medbayLastUse = 0;
    if (gameState.battle) { renderBattle(); switchScreen('battle'); }
    else { renderLocation(); renderStatusBar(); }
    renderJournal();
}
function saveGame() { normalizeInventory(); localStorage.setItem('gfl_save_v19', JSON.stringify(gameState)); }
function formatTime() { return String(gameState.timeHours).padStart(2, '0') + ':' + String(gameState.timeMinutes).padStart(2, '0'); }

function getEquippedWeapon() { return gameState.equipment.mainWeapon ? getItem(gameState.equipment.mainWeapon.itemId) : null; }
function getEquippedArmor() { return gameState.equipment.body ? getItem(gameState.equipment.body) : null; }
function getMagName(mag) { const d = getItem(mag.itemId); return mag.ammo === 0 ? 'Пустой ' + d.name : (mag.ammo === d.capacity ? d.name : d.name + ' (' + mag.ammo + '/' + d.capacity + ')'); }

function renderStatusBar() {
    const w = getEquippedWeapon();
    let wi = 'Нет оружия';
    if (w && gameState.equipment.mainWeapon) {
        const m = gameState.equipment.mainWeapon.mag;
        wi = w.name + ': ' + m.ammo + '/' + (m.ammo + spareRounds(m.itemId));
    }
    document.getElementById('global-status-bar').innerHTML = formatTime() + ' | HP: ' + gameState.hp + '/' + gameState.hpMax + ' | Эн: ' + gameState.energy + '/' + gameState.energyMax + ' | ' + wi;
}

function actionSleep() {
    gameState.energy = gameState.energyMax; advanceTime(2, 0);
    addJournal('[' + formatTime() + '] Командир поспал. Энергия восстановлена.');
    renderLocation(); saveGame();
}

function getRandomQuote(dollId) {
    const quotes = DATABASE.dollQuotes[dollId];
    const usedKey = 'usedQuotes' + dollId;
    let used = gameState[usedKey];
    if (!used) used = [];
    if (used.length >= quotes.length) used = [];
    const available = [];
    for (let i = 0; i < quotes.length; i++) { if (used.indexOf(i) === -1) available.push(i); }
    const randomIndex = available[Math.floor(Math.random() * available.length)];
    used.push(randomIndex);
    gameState[usedKey] = used;
    return quotes[randomIndex];
}
function actionTalk(dollId) {
    const quote = getRandomQuote(dollId);
    addJournal('[' + formatTime() + '] ' + quote);
    saveGame();
}

function renderSquad() {
    renderStatusBar();
    const all = getAllDolls();
    const active = all.filter(id => gameState.squad[id].active);
    const reserve = all.filter(id => !gameState.squad[id].active);
    let html = '';
    html += '<div class="squad-section-title">В отряде (' + active.length + '/' + SQUAD_LIMIT + '):</div>';
    if (active.length === 0) html += '<p>Никого.</p>';
    active.forEach(id => { html += buildSquadItem(id, false); });
    if (reserve.length > 0) {
        html += '<div class="squad-section-title">Резерв:</div>';
        reserve.forEach(id => { html += buildSquadItem(id, true); });
    }
    document.getElementById('squad-list-container').innerHTML = html;
}

function openDollUpgrade(id) {
    renderStatusBar();
    const dData = getDoll(id); const dState = gameState.squad[id];
    const currentStats = getDollStats(id);
    const expNeeded = expToNextLevel(dState.level);
    const canUpgrade = dState.exp >= expNeeded && dState.level < 20;
    
    let html = '<div class="upgrade-screen"><h3>Улучшение ' + dData.name + '</h3>';
    html += '<div class="upgrade-info">';
    html += 'Текущий уровень: <b>' + dState.level + '</b><br>';
    html += 'Опыт: <b>' + dState.exp + '</b> / ' + (expNeeded === Infinity ? 'МАКС' : expNeeded) + '<br>';
    html += '</div>';
    
    if (dState.level >= 20) {
        html += '<div class="upgrade-info" style="color:#999;">Достигнут максимальный уровень.</div>';
    } else if (!canUpgrade) {
        html += '<div class="upgrade-info">Недостаточно опыта для улучшения.</div>';
        html += '<div class="upgrade-info">Нужно ещё: ' + (expNeeded - dState.exp) + ' опыта.</div>';
    } else {
        const nextLevel = dState.level + 1;
        dState.level++;
        const nextStats = getDollStats(id);
        dState.level--;
        
        html += '<div class="upgrade-info">При повышении до уровня ' + nextLevel + ':</div>';
        html += '<div class="upgrade-stats">';
        html += 'HP: ' + currentStats.hp + ' → ' + nextStats.hp + ' <span class="stat-change">(+' + (nextStats.hp - currentStats.hp) + ')</span><br>';
        html += 'Урон: ' + currentStats.damage + ' → ' + nextStats.damage + ' <span class="stat-change">(+' + (nextStats.damage - currentStats.damage) + ')</span><br>';
        html += 'Точность: ' + currentStats.accuracy + ' → ' + nextStats.accuracy + ' <span class="stat-change">(+' + (nextStats.accuracy - currentStats.accuracy) + ')</span><br>';
        html += 'Уклонение: ' + currentStats.evasion + ' → ' + nextStats.evasion + ' <span class="stat-change">(+' + (nextStats.evasion - currentStats.evasion) + ')</span>';
        html += '</div>';
        
        if (nextLevel % 5 === 0) {
            const currentAb = getDollAbility(id);
            const tempState = { ...dState, level: nextLevel };
            const tempGameState = { ...gameState, squad: { ...gameState.squad, [id]: tempState } };
            const oldGameState = gameState;
            gameState = tempGameState;
            const nextAb = getDollAbility(id);
            gameState = oldGameState;
            
            html += '<div class="level-up-notification">';
            html += '★ Способность улучшена до ур. ' + nextAb.skillLevel + '!<br>';
            if (nextAb.cd !== currentAb.cd) html += 'КД: ' + currentAb.cd + ' → ' + nextAb.cd + ' ходов<br>';
            if (nextAb.cost !== currentAb.cost) html += 'Стоимость: ' + currentAb.cost + ' → ' + nextAb.cost + ' вын<br>';
            if (nextAb.duration !== currentAb.duration) html += 'Длительность: ' + currentAb.duration + ' → ' + nextAb.duration + ' ходов<br>';
            if (nextAb.multiplier !== currentAb.multiplier) html += 'Множитель урона: ' + (currentAb.multiplier * 100).toFixed(0) + '% → ' + (nextAb.multiplier * 100).toFixed(0) + '%<br>';
            if (nextAb.dmgMult !== currentAb.dmgMult) html += 'Множитель урона: ' + (currentAb.dmgMult * 100).toFixed(0) + '% → ' + (nextAb.dmgMult * 100).toFixed(0) + '%';
            html += '</div>';
        }
        
        html += '<div class="upgrade-buttons">';
        html += '<a onclick="confirmUpgrade(\'' + id + '\')">[Улучшить]</a>';
        html += '<a onclick="openDollProfile(\'' + id + '\')">[Отмена]</a>';
        html += '</div>';
    }
    
    html += '</div>';
    document.getElementById('doll-upgrade-content').innerHTML = html;
    switchScreen('doll-upgrade');
}

function openDollGear(id) {
    renderStatusBar();
    const dData = getDoll(id);
    const dState = gameState.squad[id];
    const gear = dState.gear;
    const weapon = DATABASE.items[dData.weapon];
    
    let html = '<div class="gear-screen"><h3>Снаряжение ' + dData.name + '</h3>';
    html += '<div class="gear-section-title">СНАРЯЖЕНИЕ:</div>';
    html += '<div class="gear-slot"><div class="gear-slot-name">Броня:</div>';
    if (gear.armor) {
        const item = DATABASE.items[gear.armor];
        html += '<div class="gear-slot-item">' + item.name + ' <span class="gear-slot-bonus">(-' + Math.round(item.bonus.damageReduction * 100) + '% урона)</span></div>';
        html += '<div class="gear-slot-action"><a onclick="unequipGear(\'' + id + '\', \'armor\')">(Снять)</a></div>';
    } else {
        html += '<div class="gear-slot-item">(Пусто)</div>';
        html += '<div class="gear-slot-action"><a onclick="equipGear(\'' + id + '\', \'armor\')">(Экипировать)</a></div>';
    }
    html += '</div>';
    html += '<div class="gear-slot"><div class="gear-slot-name">Дополнительно:</div>';
    if (gear.utility) {
        const item = DATABASE.items[gear.utility];
        let bonusText = [];
        if (item.bonus.accuracy) bonusText.push('+' + item.bonus.accuracy + ' точн');
        if (item.bonus.evasion) bonusText.push('+' + item.bonus.evasion + ' уклон');
        html += '<div class="gear-slot-item">' + item.name + ' <span class="gear-slot-bonus">(' + bonusText.join(', ') + ')</span></div>';
        html += '<div class="gear-slot-action"><a onclick="unequipGear(\'' + id + '\', \'utility\')">(Снять)</a></div>';
    } else {
        html += '<div class="gear-slot-item">(Пусто)</div>';
        html += '<div class="gear-slot-action"><a onclick="equipGear(\'' + id + '\', \'utility\')">(Экипировать)</a></div>';
    }
    html += '</div>';
    html += '<div class="gear-mod-section"><div class="gear-section-title">ТЮНИНГ ОРУЖИЯ (' + weapon.name + '):</div>';
    const modSlots = [
        { key: 'scope', name: 'Прицел' },
        { key: 'grip', name: 'Рукоять' },
        { key: 'muzzle', name: 'Глушитель' },
        { key: 'underbarrel', name: 'Подствольник' }
    ];
    modSlots.forEach(slot => {
        html += '<div class="gear-mod-slot"><div class="gear-slot-name">' + slot.name + ':</div>';
        if (gear.weaponMods[slot.key]) {
            const item = DATABASE.items[gear.weaponMods[slot.key]];
            let bonusText = [];
            if (item.bonus.damage) bonusText.push((item.bonus.damage > 0 ? '+' : '') + item.bonus.damage + ' урон');
            if (item.bonus.accuracy) bonusText.push('+' + item.bonus.accuracy + ' точн');
            if (item.bonus.evasion) bonusText.push((item.bonus.evasion > 0 ? '+' : '') + item.bonus.evasion + ' уклон');
            html += '<div class="gear-slot-item">' + item.name + ' <span class="gear-slot-bonus">(' + bonusText.join(', ') + ')</span></div>';
            html += '<div class="gear-slot-action"><a onclick="unequipGear(\'' + id + '\', \'mod_' + slot.key + '\')">(Снять)</a></div>';
        } else {
            html += '<div class="gear-slot-item">(Пусто)</div>';
            html += '<div class="gear-slot-action"><a onclick="equipGear(\'' + id + '\', \'mod_' + slot.key + '\')">(Экипировать)</a></div>';
        }
        html += '</div>';
    });
    html += '</div>';
    html += '<hr><a onclick="openDollProfile(\'' + id + '\')">В профиль</a>';
    html += '</div>';
    document.getElementById('doll-gear-content').innerHTML = html;
    switchScreen('doll-gear');
}

function equipGear(dollId, slot) {
    const dData = getDoll(dollId);
    const weapon = DATABASE.items[dData.weapon];
    let filterFn;
    if (slot === 'armor') filterFn = item => item.type === 'gear' && item.gearSlot === 'armor';
    else if (slot === 'utility') filterFn = item => item.type === 'gear' && item.gearSlot === 'utility';
    else if (slot.startsWith('mod_')) {
        const modSlot = slot.replace('mod_', '');
        filterFn = item => item.type === 'gear' && item.gearSlot === modSlot && item.weaponType && item.weaponType.includes(weapon.weaponClass);
    }
    const available = gameState.inventory.filter(item => filterFn(DATABASE.items[item.itemId]));
    if (available.length === 0) {
        addJournal('[' + formatTime() + '] Нет подходящих предметов в инвентаре.');
        openDollGear(dollId);
        return;
    }
    let html = '<div class="item-card"><h3>Выберите предмет:</h3>';
    available.forEach((item) => {
        const itemData = DATABASE.items[item.itemId];
        let bonusText = [];
        if (itemData.bonus.damage) bonusText.push((itemData.bonus.damage > 0 ? '+' : '') + itemData.bonus.damage + ' урон');
        if (itemData.bonus.accuracy) bonusText.push('+' + itemData.bonus.accuracy + ' точн');
        if (itemData.bonus.evasion) bonusText.push((itemData.bonus.evasion > 0 ? '+' : '') + itemData.bonus.evasion + ' уклон');
        if (itemData.bonus.damageReduction) bonusText.push('-' + Math.round(itemData.bonus.damageReduction * 100) + '% урон');
        html += `<a onclick="confirmEquipGear('${dollId}', '${slot}', '${item.itemId}')">${itemData.name} (${bonusText.join(', ')})</a><br>`;
    });
    html += '<br><a onclick="openDollGear(\'' + dollId + '\')">Отмена</a></div>';
    document.getElementById('doll-gear-content').innerHTML = html;
}

function confirmEquipGear(dollId, slot, itemId) {
    const invIdx = gameState.inventory.findIndex(i => i.itemId === itemId);
    if (invIdx === -1) return;
    const dState = gameState.squad[dollId];
    let currentEquipped;
    if (slot === 'armor') currentEquipped = dState.gear.armor;
    else if (slot === 'utility') currentEquipped = dState.gear.utility;
    else if (slot.startsWith('mod_')) { const modSlot = slot.replace('mod_', ''); currentEquipped = dState.gear.weaponMods[modSlot]; }
    if (currentEquipped) gameState.inventory.push({ itemId: currentEquipped, qty: 1 });
    if (slot === 'armor') dState.gear.armor = itemId;
    else if (slot === 'utility') dState.gear.utility = itemId;
    else if (slot.startsWith('mod_')) { const modSlot = slot.replace('mod_', ''); dState.gear.weaponMods[modSlot] = itemId; }
    takeOne(invIdx);
    addJournal('[' + formatTime() + '] ' + getDoll(dollId).name + ': экипировано ' + getItem(itemId).name);
    openDollGear(dollId);
    saveGame();
}

function unequipGear(dollId, slot) {
    const dState = gameState.squad[dollId];
    let currentEquipped;
    if (slot === 'armor') currentEquipped = dState.gear.armor;
    else if (slot === 'utility') currentEquipped = dState.gear.utility;
    else if (slot.startsWith('mod_')) { const modSlot = slot.replace('mod_', ''); currentEquipped = dState.gear.weaponMods[modSlot]; }
    if (!currentEquipped) return;
    gameState.inventory.push({ itemId: currentEquipped, qty: 1 });
    if (slot === 'armor') dState.gear.armor = null;
    else if (slot === 'utility') dState.gear.utility = null;
    else if (slot.startsWith('mod_')) { const modSlot = slot.replace('mod_', ''); dState.gear.weaponMods[modSlot] = null; }
    addJournal('[' + formatTime() + '] ' + getDoll(dollId).name + ': снято ' + getItem(currentEquipped).name);
    openDollGear(dollId);
    saveGame();
}

function addToSquad(id) {
    if (getActiveDolls().length >= SQUAD_LIMIT) { addJournal('[' + formatTime() + '] Отряд полон (макс ' + SQUAD_LIMIT + ').'); openDollProfile(id); return; }
    gameState.squad[id].active = true;
    addJournal('[' + formatTime() + '] ' + getDoll(id).name + ' возвращена в отряд.');
    openDollProfile(id); saveGame();
}
function stubAction(name) { addJournal('[' + formatTime() + '] ' + name + ' — (в разработке)'); }


function rollRandomBattle(tier) { const e = getRandomEnemy(tier); if (e) startBattle(e.id); }


function addBattleLog(t) { if (!gameState.battle) return; gameState.battle.log.push(t); renderBattle(); saveGame(); }
function calculateHit(acc, eva) { return Math.random() * 100 < (acc / (acc + eva) * 100); }
function calculateEnemyHit(eAcc, pEva, stance) { const baseMiss = 100 - (eAcc / (eAcc + pEva) * 100); const finalMiss = Math.min(95, baseMiss + (stanceMissBonus[stance]||0)); return Math.random() * 100 < (100 - finalMiss); }
function calculateDamage(base) { return Math.floor(base * (0.8 + Math.random() * 0.4)); }

function changeStance(s) {
    if (!gameState.battle || gameState.battle.stance === s) return;
    gameState.battle.stance = s;
    let msg = 'Положение: ' + stanceNames[s].toLowerCase() + '. ';
    if (s === 'kneeling') msg += '+25% к промаху врага.'; else if (s === 'lying') msg += '+50% к промаху врага.';
    addBattleLog('[' + formatTime() + '] ' + msg);
}
function changeFireMode(m) {
    if (!gameState.battle) return;
    const w = getEquippedWeapon();
    if (!w || !w.fireModes.includes(m)) return;
    if (m === 'burst' && gameState.equipment.mainWeapon.mag.ammo < 3) { addBattleLog('Мало патронов для очереди!'); return; }
    gameState.battle.fireMode = m;
    addBattleLog('[' + formatTime() + '] Режим: ' + fireModeNames[m] + '.');
}
function openAbilitiesSubmenu() { if (!gameState.battle) return; gameState.battle.submenu = 'abilities'; renderBattle(); saveGame(); }
function closeAbilitiesSubmenu() { if (!gameState.battle) return; gameState.battle.submenu = null; renderBattle(); saveGame(); }

function useDollAbility(id) {
    if (!gameState.battle) return;
    const dData = getDoll(id); const ab = getDollAbility(id); const dState = gameState.squad[id];
    const cdKey = id + 'SkillCd';
    if (isAsleep(id)) return;
    if (dState.hp <= 0) { addBattleLog(dData.name + ' выведена из строя!'); return; }
    if (dState.stamina < ab.cost) { addBattleLog('У ' + dData.name + ' мало выносливости!'); return; }
    if ((gameState.battle[cdKey] || 0) > 0) { addBattleLog('Способность ' + dData.name + ' на перезарядке!'); return; }
    dState.stamina -= ab.cost;
    gameState.battle[cdKey] = ab.cd;
    if (id === 'm4a1') { gameState.battle.m4BuffTurns = ab.duration; gameState.battle.m4BuffMultiplier = ab.multiplier || 1; }
    if (id === 'ak12') { gameState.battle.ak12BuffTurns = ab.duration; gameState.battle.ak12DmgMult = ab.dmgMult || 1; gameState.battle.ak12AccMult = ab.accMult || 1; }
    if (id === 'ump9') { gameState.battle.enemyStunned = ab.duration; }
    gameState.battle.submenu = null;
    addBattleLog('[' + formatTime() + '] ' + dData.name + ': "' + ab.name + '" (Ур.' + ab.skillLevel + ')! ' + ab.desc + '.');
    processDollAttacks(); if (gameState.battle) enemyTurn();
}

function battleReload() {
    if (!gameState.battle) return;
    const w = getEquippedWeapon();
    if (!w || !gameState.equipment.mainWeapon) { addBattleLog('Нет оружия!'); return; }
    const curMag = gameState.equipment.mainWeapon.mag; const magData = getItem(curMag.itemId);
    if (curMag.ammo === magData.capacity) { addBattleLog('Магазин полон!'); return; }
    const idx = bestMagIndex(curMag.itemId);
    if (idx === -1 || gameState.inventory[idx].ammo <= curMag.ammo) { addBattleLog('Нет магазинов полнее!'); return; }
    const newMag = takeOne(idx); gameState.inventory.push(curMag); normalizeInventory();
    gameState.equipment.mainWeapon.mag = newMag;
    gameState.battle.reloading = w.reloadTurns;
    addBattleLog('[' + formatTime() + '] Перезарядка... (' + w.reloadTurns + ' хода)');
    processDollAttacks(); if (gameState.battle) enemyTurn();
}


function battleUseMedkit() {
    if (!gameState.battle) return;
    const idx = battleMedkitIndex();
    if (idx === -1) { addBattleLog('Нет аптечек!'); return; }
    const kit = getItem(takeOne(idx).itemId);
    gameState.hp = Math.min(gameState.hpMax, gameState.hp + kit.healAmount);
    addBattleLog('[' + formatTime() + '] ' + kit.name + ' использована. HP: ' + gameState.hp + '/' + gameState.hpMax);
    processDollAttacks(); if (gameState.battle) enemyTurn();
}
function battleDefend() {
    if (!gameState.battle) return;
    addBattleLog('[' + formatTime() + '] Вы укрылись.');
    processDollAttacks(); if (gameState.battle) enemyTurn(true);
}
function battleChangeWeapon() {
    if (!gameState.battle) return;
    const weapons = gameState.inventory.filter(i => getItem(i.itemId).type === 'weapon');
    if (weapons.length === 0) { addBattleLog('Нет другого оружия!'); return; }
    const nw = weapons[0]; const nwData = getItem(nw.itemId);
    if (gameState.equipment.mainWeapon) gameState.inventory.push(gameState.equipment.mainWeapon);
    gameState.equipment.mainWeapon = { itemId: nw.itemId, mag: nw.mag, condition: nw.condition || 100 };
    gameState.inventory.splice(gameState.inventory.indexOf(nw), 1);
    gameState.battle.fireMode = 'single';
    addBattleLog('[' + formatTime() + '] Вы достали ' + nwData.name + '.');
    processDollAttacks(); if (gameState.battle) enemyTurn();
}



function actionSearchArea() {
    const loc = getLocation(gameState.currentLocation);
    if (!loc || loc.enemyTier === 0) { addJournal('[' + formatTime() + '] Здесь безопасно.'); saveGame(); return; }
    if (gameState.energy < 5) { addJournal('[' + formatTime() + '] Мало энергии.'); saveGame(); return; }
    gameState.energy -= 5;
    if (Math.random() < 0.5) { addJournal('[' + formatTime() + '] Враг!'); startRandomBattle(loc.enemyTier); }
    else {
        const l = randomRange(3, 7); const w = getEquippedWeapon();
        if (w) { const aId = w.caliber === '9x18' ? 'ammo_9x18' : 'ammo_545'; const aIdx = gameState.inventory.findIndex(i => i.itemId === aId); if (aIdx !== -1) gameState.inventory[aIdx].qty += l; else gameState.inventory.push({ itemId: aId, qty: l }); }
        addJournal('[' + formatTime() + '] Найден тайник: ' + l + ' патронов.'); renderLocation(); saveGame();
    }
}
function actionSearchPost() {
    const loc = getLocation(gameState.currentLocation);
    if (!loc || loc.enemyTier === 0) { addJournal('[' + formatTime() + '] Здесь безопасно.'); saveGame(); return; }
    if (gameState.energy < 5) { addJournal('[' + formatTime() + '] Мало энергии.'); saveGame(); return; }
    gameState.energy -= 5;
    if (Math.random() < 0.6) { addJournal('[' + formatTime() + '] Враг!'); startRandomBattle(loc.enemyTier); }
    else {
        const l = randomRange(3, 7); const w = getEquippedWeapon();
        if (w) { const aId = w.caliber === '9x18' ? 'ammo_9x18' : 'ammo_545'; const aIdx = gameState.inventory.findIndex(i => i.itemId === aId); if (aIdx !== -1) gameState.inventory[aIdx].qty += l; else gameState.inventory.push({ itemId: aId, qty: l }); }
        addJournal('[' + formatTime() + '] Найден тайник: ' + l + ' патронов.'); renderLocation(); saveGame();
    }
}
function actionClearPost() {
    const loc = getLocation(gameState.currentLocation);
    if (!loc || loc.enemyTier === 0) { addJournal('[' + formatTime() + '] Здесь безопасно.'); saveGame(); return; }
    if (gameState.energy < 10) { addJournal('[' + formatTime() + '] Мало энергии.'); saveGame(); return; }
    gameState.energy -= 10;
    if (Math.random() < 0.9) { addJournal('[' + formatTime() + '] Зачистка...'); startRandomBattle(loc.enemyTier); }
    else { addJournal('[' + formatTime() + '] Пост пуст.'); renderLocation(); saveGame(); }
}

function toggleBlock(id) { document.getElementById(id).classList.toggle('active'); }

function addJournal(t) { gameState.journal.unshift(t); if (gameState.journal.length > 50) gameState.journal.pop(); renderJournal(); saveGame(); }
function renderJournal() { document.getElementById('journal-entries').innerHTML = gameState.journal.map(t => '<p>' + t + '</p>').join(''); }

function renderInventory() {
    normalizeInventory();
    renderStatusBar();
    let html = '<h3>Предметы:</h3>';
    if (gameState.inventory.length === 0) html += '<p>Пуст.</p>';
    else {
        gameState.inventory.forEach((item, idx) => {
            const d = getItem(item.itemId);
            let dn = d.name, qt = '', at = '';
            if (d.type === 'magazine') { dn = getMagName(item); if (item.qty > 1) qt = ' x' + item.qty; }
            else if (d.type === 'ammo') qt = ' x' + item.qty;
            else if (item.qty > 1) qt = ' x' + item.qty;
            if (d.type === 'weapon' && item.mag) at = ' [' + item.mag.ammo + '/' + getItem(d.magType).capacity + ']';
            html += `<a onclick="openItemCard(${idx})">• ${dn}${qt}${at}</a><br>`;
        });
    }
    html += `<p>💰 Кредиты: ${gameState.credits}</p>`;
    document.getElementById('inventory-list').innerHTML = html;
    document.getElementById('item-card-container').innerHTML = '';
}
function openItemCard(idx) {
    const item = gameState.inventory[idx]; const d = getItem(item.itemId);
    let html = '<div class="item-card"><h3>' + (d.type === 'magazine' ? getMagName(item) : d.name) + '</h3><p>' + d.description + '</p>';
    if (d.type === 'weapon') {
        const mc = getItem(d.magType).capacity;
        html += '<div class="stats">Класс: ' + d.weaponClass + ' | Урон: ' + d.stats.damage + ' | Точн: ' + d.stats.accuracy + '<br>Магазин: ' + item.mag.ammo + '/' + mc + '<br>Режимы: ' + d.fireModes.map(m => fireModeNames[m]).join(', ') + '</div>';
        html += '<br><a onclick="equipItem(' + idx + ')">Экипировать</a>';
    } else if (d.type === 'armor') {
        html += '<div class="stats">Защита: ' + Math.round(d.stats.damageReduction * 100) + '%</div><br><a onclick="equipItem(' + idx + ')">Экипировать</a>';
    } else if (d.type === 'magazine') {
        html += '<div class="stats">Калибр: ' + d.caliber + ' | Патронов: ' + item.ammo + '/' + d.capacity + '</div>';
        if (item.ammo < d.capacity) html += '<br><a onclick="chargeMagazine(' + idx + ')">Зарядить (2 эн)</a>';
    } else if (d.type === 'ammo') { html += '<div class="stats">Калибр: ' + d.caliber + ' | Кол-во: ' + item.qty + '</div>'; }
    else if (d.type === 'gear') {
        let bonusText = [];
        if (d.bonus.damage) bonusText.push((d.bonus.damage > 0 ? '+' : '') + d.bonus.damage + ' урон');
        if (d.bonus.accuracy) bonusText.push('+' + d.bonus.accuracy + ' точн');
        if (d.bonus.evasion) bonusText.push((d.bonus.evasion > 0 ? '+' : '') + d.bonus.evasion + ' уклон');
        if (d.bonus.damageReduction) bonusText.push('-' + Math.round(d.bonus.damageReduction * 100) + '% урон');
        html += '<div class="stats">Тип: ' + d.gearSlot + ' | Бонус: ' + bonusText.join(', ') + '</div>';
        html += '<div class="stats" style="color:#999;font-size:12px;">Экипируется через профиль куклы → Снаряжение.</div>';
    } else if (d.type === 'consumable') {
        let bonusText = [];
        if (d.healAmount) bonusText.push('+' + d.healAmount + ' HP (игрок)');
        if (d.repairAmount) bonusText.push('+' + d.repairAmount + ' HP (кукла)');
        html += '<div class="stats">' + bonusText.join(', ') + '</div>';
        if (d.staminaAmount) html += '<br><a onclick="showRationSelection(\'' + item.itemId + '\')">Дать кукле</a>';
        if (d.healAmount && gameState.hp < gameState.hpMax) {
            html += '<br><a onclick="useMedkit(\'' + item.itemId + '\')">Использовать на себе</a>';
        }
        if (d.repairAmount) {
            html += '<br><a onclick="showDollSelectionForRepair(\'' + item.itemId + '\')">Использовать на кукле</a>';
        }
    }
    html += ' | <a onclick="renderInventory()">Закрыть</a></div>';
    document.getElementById('item-card-container').innerHTML = html;
}
function chargeMagazine(idx) {
    let item = gameState.inventory[idx]; const d = getItem(item.itemId);
    if (gameState.energy < 2) { addJournal('[' + formatTime() + '] Мало энергии.'); renderInventory(); saveGame(); return; }
    const aId = d.caliber === '9x18' ? 'ammo_9x18' : 'ammo_545';
    const aIdx = gameState.inventory.findIndex(i => i.itemId === aId);
    if (aIdx === -1 || gameState.inventory[aIdx].qty <= 0) { addJournal('[' + formatTime() + '] Нет патронов.'); renderInventory(); saveGame(); return; }
    const need = d.capacity - item.ammo; const avail = gameState.inventory[aIdx].qty; const load = Math.min(need, avail);
    gameState.inventory[aIdx].qty -= load;
    item = takeOne(idx); item.ammo += load; gameState.inventory.push(item);
    gameState.energy -= 2;
    addJournal('[' + formatTime() + '] Магазин заряжен: +' + load + ' патр.'); renderInventory(); saveGame();
}
function equipItem(idx) {
    const item = gameState.inventory[idx]; const d = getItem(item.itemId);
    if (d.type === 'gear') { addJournal('[' + formatTime() + '] Снаряжение экипируется через профиль куклы.'); return; }
    const old = gameState.equipment[d.slot];
    if (d.type === 'weapon') gameState.equipment[d.slot] = { itemId: item.itemId, mag: item.mag, condition: item.condition || 100 };
    else gameState.equipment[d.slot] = item.itemId;
    takeOne(idx);
    if (old) gameState.inventory.push(typeof old === 'string' ? { itemId: old, qty: 1 } : old);
    addJournal('[' + formatTime() + '] Экипировано: ' + d.name); renderInventory(); saveGame();
}
function renderProfile() {
    renderStatusBar();
    let html = '<p>Позывной: Командир<br>Ранг: Лейтенант G&K<br>HP: ' + gameState.hp + '/' + gameState.hpMax + '<br>Энергия: ' + gameState.energy + '/' + gameState.energyMax + '<br>Опыт: ' + gameState.exp + '</p>';
    const bs = gameState.stats || { battles: 0, wins: 0 };
    html += '<div>Боёв: ' + bs.battles + ' | Побед: ' + bs.wins + '</div>';
    document.getElementById('profile-stats').innerHTML = html;
    const slots = [{k:'head',l:'Голова'},{k:'body',l:'Тело'},{k:'legs',l:'Ноги'},{k:'boots',l:'Обувь'},{k:'mainWeapon',l:'Оружие'},{k:'offWeapon',l:'Доп. оружие'}];
    let eHtml = '';
    slots.forEach(s => {
        const eq = gameState.equipment[s.k]; let n = '— Пусто —', c = false;
        if (eq) {
            if (typeof eq === 'object' && eq.mag) { const wd = getItem(eq.itemId); n = wd.name + ' [' + eq.mag.ammo + '/' + getItem(wd.magType).capacity + ']'; }
            else if (typeof eq === 'object') n = getItem(eq.itemId).name;
            else n = getItem(eq).name;
            c = true;
        }
        eHtml += '<div class="equip-slot"><span class="slot-label">' + s.l + ':</span> ' + (c ? `<a onclick="openEquipCard('${s.k}')">${n}</a>` : n) + '</div>';
    });
    document.getElementById('equipment-slots').innerHTML = eHtml;
    document.getElementById('equip-card-container').innerHTML = '';
}
function openEquipCard(slot) {
    const eq = gameState.equipment[slot]; if (!eq) return;
    let id, d;
    if (typeof eq === 'object' && eq.mag) { id = eq.itemId; d = getItem(id); }
    else if (typeof eq === 'object') { id = eq.itemId; d = getItem(id); }
    else { id = eq; d = getItem(id); }
    let html = '<div class="item-card"><h3>' + d.name + '</h3><p>' + d.description + '</p>';
    if (d.type === 'weapon') {
        const mc = getItem(d.magType).capacity;
        html += '<div class="stats">Класс: ' + d.weaponClass + ' | Урон: ' + d.stats.damage + '<br>Магазин: ' + eq.mag.ammo + '/' + mc + '</div>';
    } else if (d.type === 'armor') { html += '<div class="stats">Защита: ' + Math.round(d.stats.damageReduction * 100) + '%</div>'; }
    html += '<br><a onclick="unequipItem(\'' + slot + '\')">Снять</a> | <a onclick="renderProfile()">Закрыть</a></div>';
    document.getElementById('equip-card-container').innerHTML = html;
}
function unequipItem(slot) {
    const eq = gameState.equipment[slot]; if (!eq) return;
    const d = (typeof eq === 'object' && eq.mag) ? getItem(eq.itemId) : (typeof eq === 'object' ? getItem(eq.itemId) : getItem(eq));
    gameState.inventory.push(typeof eq === 'string' ? { itemId: eq, qty: 1 } : eq); gameState.equipment[slot] = null;
    addJournal('[' + formatTime() + '] Снято: ' + d.name); renderProfile(); saveGame();
}

window.addEventListener('load', function() { 
    if (typeof loadGame === 'function') loadGame(); 
});
