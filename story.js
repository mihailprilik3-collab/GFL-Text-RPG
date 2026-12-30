// ===== story.js: задания, снабжение, медик, новая игра =====
const QUESTS = [
    { title: 'Чистая дорога', text: 'Уничтожьте 3 врагов за периметром. Начните с окрестностей базы (выход через КПП).', tier: 1, count: 3, credits: 100 },
    { title: 'Заброшенный пост', text: 'Уничтожьте 3 врагов на посту SF или сильнее.', tier: 2, count: 3, credits: 200 },
    { title: 'Зачистка поста', text: 'SF возвращаются. Уничтожьте ещё 5 врагов уровня поста.', tier: 2, count: 5, credits: 300 },
    { title: 'Депо', text: 'Под постом есть депо. Уничтожьте там 3 противников и вернитесь живыми.', tier: 3, count: 3, credits: 600 }
];
const SIDE = {
    patrol: { title: 'Патруль', text: 'Выиграйте 3 боя за периметром (окрестности базы).', count: 3, credits: 90 },
    trophy: { title: 'Трофеи', text: 'Уничтожьте 8 противников уровня поста SF или сильнее.', count: 8, credits: 220 },
    hunt: { title: 'Охота', text: 'В депо замечен усиленный Драгун. Устройте зачистку и уничтожьте его. Опасно!', count: 1, credits: 350 }
};
function huntPending() { const s = gameState.side; return !!s && s.id === 'hunt' && s.done < 1; }
function sideHtml() {
    const s = gameState.side;
    if (!s) return '<h3>Побочные задания</h3>' + Object.entries(SIDE).map(([id, d]) => '<p><b>' + d.title + '</b> (' + d.credits + ' кр.): ' + d.text + '<br><a onclick="takeSide(\'' + id + '\')">► Взять</a></p>').join('');
    const d = SIDE[s.id];
    return '<h3>Побочное: ' + d.title + '</h3><p>' + d.text + '</p><p>' + s.done + '/' + d.count + '</p>' + (s.done >= d.count ? '<a onclick="finishSide()">► Получить ' + d.credits + ' кр.</a>' : '<a onclick="dropSide()">► Отказаться</a>');
}
function takeSide(id) { gameState.side = { id, done: 0 }; saveGame(); renderLocation(); openKalina(); }
function dropSide() { gameState.side = null; saveGame(); renderLocation(); openKalina(); }
function finishSide() {
    const s = gameState.side; if (!s || s.done < SIDE[s.id].count) return;
    gameState.credits += SIDE[s.id].credits; addJournal('[' + formatTime() + '] Побочное задание выполнено: ' + SIDE[s.id].title + '.');
    gameState.side = null; saveGame(); renderStatusBar(); renderLocation(); openKalina();
}
function countSide(killed) {
    const s = gameState.side; if (!s) return;
    const tiers = killed.map(e => getEnemy(e.id).tier);
    const add = s.id === 'patrol' ? (tiers.includes(1) ? 1 : 0) : s.id === 'trophy' ? tiers.filter(t => t >= 2).length : killed.filter(e => e.id === 'sf_dragoon_elite').length;
    s.done = Math.min(SIDE[s.id].count, s.done + add);
}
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
    storyKalina();
    document.querySelector('#actions-block .item-card a:last-child').insertAdjacentHTML('beforebegin', '<hr>' + sideHtml() + '<br>');
}
function storyKalina() {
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
function handleAction(name, type) {
    const mine = { quest: openKalina, shop: openShop, medic: visitMedic, new_game: newGame };
    if (mine[type]) mine[type](); else baseAction(name, type);
}
function renderLocation() {
    drawLocation();
    let el = document.getElementById('quest-line');
    if (!el) { el = document.createElement('div'); el.id = 'quest-line'; el.className = 'item-card'; const act = document.getElementById('actions-block'); act.parentNode.insertBefore(el, act); }
    el.textContent = questLine() + (gameState.side ? ' | ' + SIDE[gameState.side.id].title + ': ' + gameState.side.done + '/' + SIDE[gameState.side.id].count : '');
}
function endBattleVictory() {
    if (!gameState.battle) return;
    const killed = gameState.battle.enemies.filter(e => !e.exploded), q = quest(), d = QUESTS[q.n];
    if (q.taken && d) q.done = Math.min(d.count, q.done + killed.filter(e => getEnemy(e.id).tier >= d.tier).length);
    countSide(killed);
    rememberVictory();
    giveVictoryRewards();
}

(function initVersion() {
    const v = document.createElement('div'); v.textContent = 'Версия 1.1 alpha';
    v.style.cssText = 'text-align:center;font-size:10px;color:#999;margin:16px 0 8px';
    document.body.appendChild(v);
})();
