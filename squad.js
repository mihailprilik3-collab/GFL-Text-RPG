// ===== squad.js: стаки предметов, сон кукол, боевой состав =====
const DOLL_SLEEP_MIN = 240;
function isAsleep(id) { return !!gameState.squad[id].sleepUntil; }
function getBattleDolls() { return getActiveDolls().filter(id => gameState.squad[id].hp > 0 && !isAsleep(id)); }

// Одинаковые предметы складываются; магазины - с одинаковым числом патронов; оружие не стакается
function normalizeInventory() {
    const out = [], seen = {};
    gameState.inventory.forEach(i => {
        const d = getItem(i.itemId);
        if (d.type === 'weapon') { out.push(i); return; }
        const key = i.itemId + (d.type === 'magazine' ? ':' + i.ammo : '');
        const q = i.qty === undefined ? 1 : i.qty;
        if (q <= 0) return;
        if (seen[key]) seen[key].qty += q; else { i.qty = q; seen[key] = i; out.push(i); }
    });
    gameState.inventory = out;
}
function takeOne(idx) {
    const item = gameState.inventory[idx];
    if (item.qty > 1) { item.qty--; return { ...item, qty: 1 }; }
    return gameState.inventory.splice(idx, 1)[0];
}
function bestMagIndex(magId) {
    let best = -1;
    gameState.inventory.forEach((i, n) => { if (i.itemId === magId && i.ammo > 0 && (best === -1 || i.ammo > gameState.inventory[best].ammo)) best = n; });
    return best;
}
function spareRounds(magId) { return gameState.inventory.reduce((s, i) => i.itemId === magId ? s + i.ammo * (i.qty || 1) : s, 0); }
function battleMedkitIndex() {
    const need = gameState.hpMax - gameState.hp;
    const kits = gameState.inventory.map((i, n) => ({ n, heal: getItem(i.itemId).healAmount })).filter(k => k.heal).sort((a, b) => a.heal - b.heal);
    if (!kits.length) return -1;
    return (kits.find(k => k.heal >= need) || kits[kits.length - 1]).n;
}

function wakeDoll(id) {
    const s = gameState.squad[id]; if (!s.sleepUntil) return;
    const max = DATABASE.dolls[id].baseStamina;
    const part = Math.max(0, Math.min(1, 1 - (s.sleepUntil - gameMinutes()) / DOLL_SLEEP_MIN));
    s.stamina = Math.min(max, s.stamina + Math.ceil(max * part));
    s.sleepUntil = null;
    addJournal('[' + formatTime() + '] ' + getDoll(id).name + ' проснулась. Выносливость: ' + s.stamina + '/' + max);
}
function updateSleep() { getAllDolls().forEach(id => { const u = gameState.squad[id].sleepUntil; if (u && gameMinutes() >= u) wakeDoll(id); }); }
function sendToSleep(id) {
    gameState.squad[id].sleepUntil = gameMinutes() + DOLL_SLEEP_MIN;
    gameState.ambientScene = null;
    addJournal('[' + formatTime() + '] ' + getDoll(id).name + ' уходит в казармы спать.');
    openDollProfile(id); saveGame();
}
function wakeFromProfile(id) { wakeDoll(id); openDollProfile(id); saveGame(); }

function showRationSelection(itemId) {
    let h = '<div class="item-card"><h3>Кому дать сухпай?</h3>';
    getAllDolls().filter(id => !isAsleep(id) && gameState.squad[id].stamina < DATABASE.dolls[id].baseStamina)
        .forEach(id => { h += '<a onclick="useRation(\'' + itemId + '\', \'' + id + '\')">' + getDoll(id).name + '</a><br>'; });
    document.getElementById('item-card-container').innerHTML = h + '<br><a onclick="renderInventory()">Закрыть</a></div>';
}
function useRation(itemId, id) {
    const idx = gameState.inventory.findIndex(i => i.itemId === itemId); if (idx === -1) return;
    const s = gameState.squad[id];
    s.stamina = Math.min(DATABASE.dolls[id].baseStamina, s.stamina + getItem(itemId).staminaAmount);
    takeOne(idx);
    addJournal('[' + formatTime() + '] ' + getDoll(id).name + ' съела сухпай. Выносливость: ' + s.stamina);
    renderInventory(); saveGame();
}
