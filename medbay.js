// ===== medbay.js: система лечения =====

const MEDBAY_COOLDOWN = 180; // 3 часа в минутах
const MEDBAY_PRICE = 50; // кредитов за внеплановое лечение

function actionMedbayHealSelf() {
    const medkits = gameState.inventory.filter(item => {
        const d = getItem(item.itemId);
        return d && d.type === 'consumable' && d.healAmount;
    });
    
    if (medkits.length === 0) {
        addJournal('[' + formatTime() + '] Нет аптечек в инвентаре.');
        saveGame();
        return;
    }
    
    let html = '<div class="item-card"><h3>Выберите аптечку:</h3>';
    medkits.forEach(item => {
        const d = getItem(item.itemId);
        const healAmount = Math.min(d.healAmount, gameState.hpMax - gameState.hp);
        html += '<a onclick="useMedkit(\'' + item.itemId + '\')">' + d.name + ' (+' + healAmount + ' HP) x' + item.qty + '</a><br>';
    });
    html += '<br><a onclick="renderLocation()">Отмена</a></div>';
    document.getElementById('actions-block').innerHTML = html;
}

function useMedkit(itemId) {
    const idx = gameState.inventory.findIndex(i => i.itemId === itemId);
    if (idx === -1) return;
    
    const item = gameState.inventory[idx];
    const d = getItem(itemId);
    
    if (d.healAmount) {
        const healAmount = Math.min(d.healAmount, gameState.hpMax - gameState.hp);
        if (healAmount === 0) {
            addJournal('[' + formatTime() + '] HP уже полное.');
            renderLocation();
            saveGame();
            return;
        }
        gameState.hp += healAmount;
        addJournal('[' + formatTime() + '] Использована ' + d.name + '. HP: ' + gameState.hp + '/' + gameState.hpMax);
    } else if (d.repairAmount) {
        showDollSelectionForRepair(itemId);
        return;
    }
    
    item.qty--;
    if (item.qty <= 0) gameState.inventory.splice(idx, 1);
    renderLocation();
    saveGame();
}

function showDollSelectionForRepair(itemId) {
    const activeDolls = getActiveDolls();
    const d = getItem(itemId);
    let html = '<div class="item-card"><h3>Выберите куклу для ремонта (' + d.name + '):</h3>';
    activeDolls.forEach(id => {
        const doll = getDoll(id);
        const stats = getDollStats(id);
        const dState = gameState.squad[id];
        const repairAmount = Math.min(d.repairAmount, stats.hp - dState.hp);
        if (repairAmount > 0) {
            html += '<a onclick="useRepairKit(\'' + itemId + '\', \'' + id + '\')">' + doll.name + ' (+' + repairAmount + ' HP)</a><br>';
        }
    });
    html += '<br><a onclick="renderInventory()">Отмена</a></div>';
    document.getElementById('item-card-container').innerHTML = html;
}

function useRepairKit(itemId, dollId) {
    const idx = gameState.inventory.findIndex(i => i.itemId === itemId);
    if (idx === -1) return;
    
    const item = gameState.inventory[idx];
    const d = getItem(itemId);
    const doll = getDoll(dollId);
    const stats = getDollStats(dollId);
    const dState = gameState.squad[dollId];
    
    const repairAmount = Math.min(d.repairAmount, stats.hp - dState.hp);
    if (repairAmount === 0) {
        addJournal('[' + formatTime() + '] HP ' + doll.name + ' уже полное.');
        renderInventory();
        saveGame();
        return;
    }
    
    dState.hp += repairAmount;
    item.qty--;
    if (item.qty <= 0) gameState.inventory.splice(idx, 1);
    
    addJournal('[' + formatTime() + '] Использован ' + d.name + ' на ' + doll.name + '. HP: ' + dState.hp + '/' + stats.hp);
    renderInventory();
    saveGame();
}

function actionMedbayRepairDolls() {
    const broken = getAllDolls().filter(id => gameState.squad[id].hp <= 0);
    if (broken.length) {
        broken.forEach(id => { gameState.squad[id].hp = Math.ceil(getDollStats(id).hp / 2); gameState.squad[id].sleepUntil = null; });
        advanceTime(2, 0); addJournal('[' + formatTime() + '] Выбывшие куклы снова в строю (2 часа, бесплатно).');
        renderLocation(); saveGame(); return;
    }
    const currentTime = gameMinutes();
    const lastUse = gameState.medbayLastUse || 0;
    const timeSinceLastUse = currentTime - lastUse;
    const onCooldown = lastUse > 0 && timeSinceLastUse >= 0 && timeSinceLastUse < MEDBAY_COOLDOWN;
    
    const woundedDolls = getActiveDolls().filter(id => {
        const stats = getDollStats(id);
        return gameState.squad[id].hp < stats.hp;
    });
    
    if (woundedDolls.length === 0) {
        addJournal('[' + formatTime() + '] Все куклы в порядке.');
        saveGame();
        return;
    }
    
    if (onCooldown) {
        const remaining = MEDBAY_COOLDOWN - timeSinceLastUse;
        const hours = Math.floor(remaining / 60);
        const mins = remaining % 60;
        let html = '<div class="item-card"><h3>Медблок на кулдауне</h3>';
        html += '<p>Осталось ждать: ' + hours + ' ч ' + mins + ' мин.</p>';
        html += '<p>Стоимость внепланового ремонта: ' + MEDBAY_PRICE + ' кредитов.</p>';
        html += '<a onclick="medbayRepairDollsPaid()">Оплатить и отремонтировать</a><br>';
        html += '<a onclick="renderLocation()">Отмена</a></div>';
        document.getElementById('actions-block').innerHTML = html;
    } else {
        medbayRepairDollsFree(woundedDolls);
    }
}

function medbayRepairDollsFree(woundedDolls) {
    woundedDolls.forEach(id => {
        const doll = getDoll(id);
        const stats = getDollStats(id);
        gameState.squad[id].hp = stats.hp;
        addJournal('[' + formatTime() + '] ' + doll.name + ' полностью отремонтирована в медблоке.');
    });
    gameState.medbayLastUse = gameMinutes();
    saveGame();
    renderLocation();
}

function medbayRepairDollsPaid() {
    if (gameState.credits < MEDBAY_PRICE) {
        addJournal('[' + formatTime() + '] Недостаточно кредитов. Нужно: ' + MEDBAY_PRICE);
        renderLocation();
        saveGame();
        return;
    }
    
    const woundedDolls = getActiveDolls().filter(id => {
        const stats = getDollStats(id);
        return gameState.squad[id].hp < stats.hp;
    });
    
    gameState.credits -= MEDBAY_PRICE;
    woundedDolls.forEach(id => {
        const doll = getDoll(id);
        const stats = getDollStats(id);
        gameState.squad[id].hp = stats.hp;
        addJournal('[' + formatTime() + '] ' + doll.name + ' полностью отремонтирована в медблоке (оплачено).');
    });
    gameState.medbayLastUse = gameMinutes();
    saveGame();
    renderLocation();
}

function checkWoundedDolls() {
    const woundedDolls = getActiveDolls().filter(id => {
        const stats = getDollStats(id);
        return gameState.squad[id].hp < stats.hp * 0.5;
    });
    
    if (woundedDolls.length > 0) {
        const names = woundedDolls.map(id => getDoll(id).name).join(', ');
        return 'Внимание! Ранены: ' + names + '. Рекомендуется лечение перед вылазкой.';
    }
    return null;
}

function startRandomBattle(tier) {
    const warning = checkWoundedDolls();
    if (warning) {
        addJournal('[' + formatTime() + '] ' + warning);
    }
    rollRandomBattle(tier);
}

if (!gameState.medbayLastUse) gameState.medbayLastUse = 0;