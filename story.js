// ===== story.js: задания, снабжение, медик, новая игра =====
const QUESTS = [
    { title: 'Чистая дорога', text: 'Уничтожьте 3 врагов за периметром. Начните с окрестностей базы (выход через КПП).', tier: 1, count: 3, credits: 100 },
    { title: 'Заброшенный пост', text: 'Уничтожьте 3 врагов на посту SF или сильнее.', tier: 2, count: 3, credits: 200 },
    { title: 'Зачистка поста', text: 'SF возвращаются. Уничтожьте ещё 5 врагов уровня поста.', tier: 2, count: 5, credits: 300 },
    { title: 'Депо', text: 'Под постом есть депо. Уничтожьте там 3 противников и вернитесь живыми.', tier: 3, count: 3, credits: 600 }
];
const SHOP = [['ammo_545', 30, 20], ['ammo_9x18', 16, 10], ['mag_ak', 1, 25], ['mag_pm', 1, 10], ['medkit_normal', 1, 30], ['medkit_army', 1, 60], ['repairkit_normal', 1, 40], ['dry_ration', 1, 15]];
function quest() { if (!gameState.quest) gameState.quest = { n: 0, taken: false, done: 0 }; return gameState.quest; }
function questLine() {
    const q = quest(), d = QUESTS[q.n];
    if (!d) return 'Кампания пройдена. Свободная игра.';
    if (!q.taken) return 'Калина ждёт в офисе: есть задание.';
    return d.title + ': ' + q.done + '/' + d.count + (q.done >= d.count ? ' — доложите Калине' : '');
}
function panel(html) { document.getElementById('actions-block').innerHTML = '<div class="item-card">' + html + '<br><a onclick="renderLocation()">Назад</a></div>'; }
function openKalina() {
    const q = quest(), d = QUESTS[q.n];
    if (!d) return panel('<p>Калина: "Сектор спокоен. Это ваша заслуга, командир."</p>');
    if (!q.taken) return panel('<h3>' + d.title + '</h3><p>' + d.text + '</p><p>Награда: ' + d.credits + ' кредитов.</p><a onclick="takeQuest()">► Взять задачу</a>');
    if (q.done >= d.count) return panel('<p>Калина: "Рапорт принят."</p><a onclick="finishQuest()">► Получить ' + d.credits + ' кредитов</a>');
    panel('<h3>' + d.title + '</h3><p>' + d.text + '</p><p>Выполнено: ' + q.done + '/' + d.count + '</p>');
}
function takeQuest() { const q = quest(); q.taken = true; q.done = 0; addJournal('[' + formatTime() + '] Новая задача: ' + QUESTS[q.n].title); renderLocation(); saveGame(); }
function finishQuest() {
    const q = quest(), d = QUESTS[q.n]; if (!d || !q.taken || q.done < d.count) return;
    gameState.credits += d.credits; q.n++; q.taken = false; q.done = 0;
    addJournal('[' + formatTime() + '] Задача выполнена: ' + d.title + '.');
    if (!QUESTS[q.n]) addJournal('[' + formatTime() + '] Сектор S09 зачищен. Кампания пройдена!');
    renderLocation(); saveGame();
}
function openShop() {
    let h = '<h3>Снабжение</h3><p>Кредиты: ' + gameState.credits + '</p>';
    SHOP.forEach(([id, n, price], i) => { h += '<a onclick="buyItem(' + i + ')">► ' + getItem(id).name + (n > 1 ? ' x' + n : '') + ' — ' + price + ' кр.</a><br>'; });
    if (needsAid()) h += '<br><a onclick="takeAid()">► Аварийный паёк (бесплатно)</a><br>';
    panel(h);
}
function buyItem(i) {
    const [id, n, price] = SHOP[i];
    if (gameState.credits < price) { addJournal('[' + formatTime() + '] Недостаточно кредитов.'); return; }
    gameState.credits -= price;
    gameState.inventory.push(getItem(id).type === 'magazine' ? { itemId: id, ammo: 0, qty: 1 } : { itemId: id, qty: n });
    saveGame(); renderStatusBar(); openShop();
}
// страховка от тупика: нет денег и патронов для пистолета и автомата
function needsAid() {
    const w = getEquippedWeapon(); if (!w) return false;
    const loose = gameState.inventory.some(i => getItem(i.itemId).type === 'ammo' && getItem(i.itemId).caliber === w.caliber);
    return gameState.credits < 20 && !loose && gameState.equipment.mainWeapon.mag.ammo === 0 && !spareRounds(gameState.equipment.mainWeapon.mag.itemId);
}
function takeAid() { if (!needsAid()) return; gameState.inventory.push({ itemId: getEquippedWeapon().caliber === '9x18' ? 'ammo_9x18' : 'ammo_545', qty: 30 }); saveGame(); openShop(); }
function visitMedic() {
    if (gameState.hp >= gameState.hpMax) return panel('<p>Медик: "Вы здоровы. Не занимайте койку."</p>');
    gameState.hp = gameState.hpMax; advanceTime(1, 0);
    addJournal('[' + formatTime() + '] Медик вас подлатал. HP восстановлено.'); renderLocation(); saveGame();
}
function newGame() { if (confirm('Стереть сохранение и начать заново?')) { localStorage.removeItem('gfl_save_v19'); location.reload(); } }

(function initStory() {
    const L = DATABASE.locations;
    Object.values(L).forEach(l => { l.actions = l.actions.filter(a => a.type !== 'stub'); });
    L.base_office.actions.push({ name: 'Поговорить с Калиной', type: 'quest' });
    L.base_storage.actions.push({ name: 'Получить снаряжение', type: 'shop' });
    L.base_medbay.actions.push({ name: 'Показаться медику (бесплатно, 1 ч)', type: 'medic' });
    L.base_barracks.actions.push({ name: 'Начать игру заново', type: 'new_game' });
})();
const baseHandleAction = handleAction;
handleAction = function (name, type) {
    const mine = { quest: openKalina, shop: openShop, medic: visitMedic, new_game: newGame };
    if (mine[type]) mine[type](); else baseHandleAction(name, type);
};
const baseRenderLocation = renderLocation;
renderLocation = function () {
    baseRenderLocation();
    let el = document.getElementById('quest-line');
    if (!el) { el = document.createElement('div'); el.id = 'quest-line'; el.className = 'item-card'; const act = document.getElementById('actions-block'); act.parentNode.insertBefore(el, act); }
    el.textContent = questLine();
};
const questVictory = endBattleVictory;
endBattleVictory = function () {
    if (!gameState.battle) return;
    const tier = getEnemy(gameState.battle.enemyId).tier, q = quest(), d = QUESTS[q.n];
    if (q.taken && d && tier >= d.tier && q.done < d.count) q.done++;
    questVictory();
};

(function initVersion() {
    const v = document.createElement('div'); v.textContent = 'Версия 1.0 alpha';
    v.style.cssText = 'text-align:center;font-size:10px;color:#999;margin:16px 0 8px';
    document.body.appendChild(v);
})();
