// ===== life.js: расписание, память, доверие, диалоги, битовые ambient-сцены, PDA =====

const TIME_RANGES = [
    { key: 'night', from: 0, to: 5, label: 'Ночь' },
    { key: 'morning', from: 6, to: 11, label: 'Утро' },
    { key: 'day', from: 12, to: 17, label: 'День' },
    { key: 'evening', from: 18, to: 23, label: 'Вечер' }
];
function getTimeRange() { const h = gameState.timeHours; for (const r of TIME_RANGES) { if (h >= r.from && h <= r.to) return r; } return TIME_RANGES[0]; }
function gameMinutes() { return (gameState.day || 0) * 1440 + gameState.timeHours * 60 + gameState.timeMinutes; }
function dollsAt(locId) { const range = getTimeRange().key; return getAllDolls().filter(id => { if (isAsleep(id)) return false; const s = DATABASE.dolls[id].schedule; return s && s[range] === locId; }); }
function placeKey(locId) { if (locId === 'base_courtyard_fire') return 'fire'; if (locId === 'base_barracks_lounge') return 'lounge'; return null; }

function ensureMemory(id) { const s = gameState.squad[id]; if (!s.memory) s.memory = { jointSorties: 0, wasWounded: false, justLeveled: false, wasBenched: false, lastTalkTime: -999, talks: 0, firstMeeting: true, saved: false, abandoned: false }; return s.memory; }
function trustScore(id) { const m = ensureMemory(id); return (m.bonus || 0) + m.jointSorties * 2 + m.talks + (m.saved ? 3 : 0) - (m.abandoned ? 2 : 0); }
function trustTier(id) { const s = trustScore(id); if (s >= 14) return 2; if (s >= 6) return 1; return 0; }
function trustLabel(id) { return ['настороженно', 'сработались', 'доверяет'][trustTier(id)]; }
function getSituation(id) {
    const m = ensureMemory(id); const hp = gameState.squad[id].hp; const maxHp = getDollStats(id).hp;
    if (m.firstMeeting) return 'firstMeeting';
    if (m.justLeveled) return 'justLeveled';
    if (m.wasWounded && hp < maxHp * 0.5) return 'wounded';
    if (gameMinutes() - m.lastTalkTime > 120) return 'longSilence';
    if (m.wasBenched) return 'benched';
    if (trustTier(id) >= 2) return 'trusted';
    return 'idle';
}
function dialogueSource() { return (typeof window !== 'undefined' && window.DIALOGUES) ? window.DIALOGUES : window.DIALOGUES_FALLBACK; }
function pickLine(id, situation, topic) {
    const src = dialogueSource(); const doll = src[id] || window.DIALOGUES_FALLBACK[id];
    let sit = doll[situation] || doll.idle; let pool = sit[topic] || sit.greet;
    if (!pool || !pool.length) pool = window.DIALOGUES_FALLBACK[id].idle.greet;
    const key = id + '_' + situation + '_' + topic;
    if (!gameState.dialogueLastLine) gameState.dialogueLastLine = {};
    let idx = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && gameState.dialogueLastLine[key] === idx) idx = (idx + 1) % pool.length;
    gameState.dialogueLastLine[key] = idx;
    return pool[idx];
}
function startDialogue(id) { if (isAsleep(id)) return; ensureMemory(id); const situation = getSituation(id); gameState.dialogue = { id, situation, stage: 'topics', line: pickLine(id, situation, 'greet') }; renderDialogue(); switchScreen('doll-dialogue'); }
function renderDialogue() {
    const d = gameState.dialogue; if (!d) return; const doll = getDoll(d.id);
    let h = '<div class="dialogue-card"><div class="dialogue-speaker">' + doll.name + '<span class="dialogue-trust">(' + trustLabel(d.id) + ')</span></div>';
    h += '<div class="dialogue-line">' + d.line + '</div>';
    if (d.stage === 'topics') {
        h += '<div class="dialogue-topics"><div class="section-title">О чём спросить:</div>';
        h += '<a onclick="chooseTopic(\'how\')">► Как ты?</a><a onclick="chooseTopic(\'self\')">► Расскажи о себе</a><a onclick="chooseTopic(\'sortie\')">► Что думаешь о вылазках?</a><a onclick="chooseTopic(\'leave\')">► Ничего, просто мимо</a></div>';
    } else { h += '<div class="dialogue-topics"><a onclick="backToTopics()">► Спросить ещё</a><a onclick="endDialogue()">► Закончить разговор</a></div>'; }
    h += '</div>'; document.getElementById('doll-dialogue-content').innerHTML = h;
}
function chooseTopic(t) { const d = gameState.dialogue; if (!d) return; d.line = pickLine(d.id, d.situation, t); d.stage = 'reply'; renderDialogue(); }
function backToTopics() { const d = gameState.dialogue; if (!d) return; d.stage = 'topics'; renderDialogue(); }
function endDialogue() { const d = gameState.dialogue; if (d) { const m = ensureMemory(d.id); m.lastTalkTime = gameMinutes(); m.talks++; m.firstMeeting = false; m.justLeveled = false; m.wasBenched = false; addJournal('[' + formatTime() + '] Разговор с ' + getDoll(d.id).name + '.'); } gameState.dialogue = null; saveGame(); switchScreen('main'); }

function maybeInitiative() {
    if (Math.random() > 0.18) return;
    const dolls = getAllDolls().filter(x => !isAsleep(x)); if (!dolls.length) return;
    const id = dolls[Math.floor(Math.random() * dolls.length)];
    const src = dialogueSource();
    const pool = (src[id] && src[id].initiative) ? src[id].initiative : [getDoll(id).name + ': "Командир, будь осторожен на вылазке. Я прикрою, если что."'];
    const line = pool[Math.floor(Math.random() * pool.length)];
    if (!gameState.pdaMessages) gameState.pdaMessages = [];
    gameState.pdaMessages.unshift({ from: getDoll(id).name, time: formatTime(), text: line });
    if (gameState.pdaMessages.length > 20) gameState.pdaMessages.pop();
}

// ===== Битовые ambient-сцены (гибридный темп) =====
function ambientSource() { return (typeof window !== 'undefined' && window.AMBIENT_THREADS) ? window.AMBIENT_THREADS : window.AMBIENT_THREADS_FALLBACK; }
function shuffle(a) { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }
function buildScene(locId) {
    const pk = placeKey(locId); const present = dollsAt(locId);
    const threads = ambientSource().filter(t => (t.place === 'any' || t.place === pk) && t.participants.length <= present.length && t.participants.every(p => present.includes(p)));
    if (!threads.length) { gameState.ambientScene = null; return; }
    let pool = threads.filter(t => t.id !== gameState.lastAmbientThread); if (!pool.length) pool = threads;
    const th = pool[Math.floor(Math.random() * pool.length)];
    gameState.lastAmbientThread = th.id;
    let queue = th.beats.slice();
    shuffle(th.actions || []).forEach(a => { queue.splice(Math.floor(Math.random() * (queue.length + 1)), 0, a); });
    (th.reactive || []).forEach(r => { if (ensureMemory(r.who)[r.flag]) queue.splice(Math.floor(Math.random() * (queue.length + 1)), 0, r.beat); });
    queue.push(th.close);
    gameState.ambientScene = { place: locId, threadId: th.id, queue, shown: Math.min(2, queue.length) };
}
function beatHtml(b) {
    const who = b.who ? getDoll(b.who).name : '';
    if (b.type === 'action') return '<div class="ambient-line beat-action">' + b.text + '</div>';
    if (b.type === 'reaction') return '<div class="ambient-line beat-reaction">' + (who ? '<b>' + who + ':</b> ' : '') + b.text + '</div>';
    return '<div class="ambient-line">' + (who ? '<b>' + who + ':</b> ' : '') + b.text + '</div>';
}
function renderAmbient(loc) {
    const cont = document.getElementById('ambient-container'); if (!cont) return;
    const pk = placeKey(gameState.currentLocation); const present = dollsAt(gameState.currentLocation);
    if (!loc.common || !pk || present.length < 2) { cont.innerHTML = ''; gameState.ambientScene = null; return; }
    if (!gameState.ambientScene || gameState.ambientScene.place !== gameState.currentLocation) buildScene(gameState.currentLocation);
    const sc = gameState.ambientScene; if (!sc) { cont.innerHTML = ''; return; }
    let h = '<div class="ambient-block"><div class="ambient-title">Ты слышишь, как они говорят друг с другом:</div>';
    sc.queue.slice(0, sc.shown).forEach(b => { h += beatHtml(b); });
    if (sc.shown < sc.queue.length) h += '<div class="ambient-line"><a onclick="listenMore()">► слушать дальше</a></div>';
    else h += '<div class="ambient-line" style="color:#999;">Нить завершилась.</div><div class="ambient-line"><a onclick="newThread()">► посидеть ещё (новая нить)</a></div>';
    h += '<div class="ambient-line"><a onclick="startDialogue(\'' + present[0] + '\')">Подойти и поздороваться</a></div></div>';
    cont.innerHTML = h;
}
function listenMore() { const sc = gameState.ambientScene; if (!sc) return; sc.shown++; advanceTime(0, 5); renderLocation(); saveGame(); }
function newThread() { gameState.ambientScene = null; renderLocation(); saveGame(); }

// ===== НОВЫЕ ДЕЙСТВИЯ ДЛЯ КОСТРА И ДИВАНА (Симуляция) =====
function actionSitFire() {
    if (typeof startCampfireSimulation === 'function') {
        startCampfireSimulation('base_courtyard_fire');
    } else {
        addJournal('[' + formatTime() + '] Ты садишься к костру. Огонь не задаёт вопросов.');
        maybeInitiative(); renderLocation(); saveGame();
    }
}
function actionSitLounge() {
    if (typeof startCampfireSimulation === 'function') {
        startCampfireSimulation('base_barracks_lounge');
    } else {
        addJournal('[' + formatTime() + '] Ты присаживаешься на диван. Куклы переговариваются вполголоса.');
        maybeInitiative(); renderLocation(); saveGame();
    }
}

function renderPDA() { const el = document.getElementById('pda-messages'); if (!el) return; const msgs = gameState.pdaMessages || []; el.innerHTML = msgs.length ? msgs.map(m => '<div class="pda-msg"><span class="pda-from">' + m.from + '</span> <span class="pda-time">' + m.time + '</span><br>' + m.text + '</div>').join('') : '<p>Нет сообщений.</p>'; }

// ===== Переопределения =====
function advanceTime(h, m) { gameState.timeMinutes += m; gameState.timeHours += h; while (gameState.timeMinutes >= 60) { gameState.timeMinutes -= 60; gameState.timeHours++; } while (gameState.timeHours >= 24) { gameState.timeHours -= 24; gameState.day = (gameState.day || 0) + 1; } maybeInitiative(); updateSleep(); }
function travelTo(id) { if (!getLocation(id)) return; const far = id.startsWith('sector_') || gameState.currentLocation.startsWith('sector_'); gameState.currentLocation = id; advanceTime(0, far ? 30 : 10); const loc = getLocation(id); addJournal('[' + formatTime() + '] Переход: ' + loc.location + ', ' + loc.sublocation); maybeInitiative(); renderLocation(); saveGame(); window.scrollTo(0, 0); }
function removeFromSquad(id) { gameState.squad[id].active = false; ensureMemory(id).wasBenched = true; addJournal('[' + formatTime() + '] ' + getDoll(id).name + ' переведена в резерв.'); openDollProfile(id); saveGame(); }
function confirmUpgrade(id) { const d = gameState.squad[id]; const need = expToNextLevel(d.level); if (d.exp < need || d.level >= 20) return; d.exp -= need; d.level++; d.hp = getDollStats(id).hp; ensureMemory(id).justLeveled = true; addJournal('[' + formatTime() + '] ' + getDoll(id).name + ' повышена до уровня ' + d.level + '!'); if (d.level % 5 === 0) addJournal('[' + formatTime() + '] Способность ' + getDoll(id).name + ' улучшена до ур. ' + getDollAbility(id).skillLevel + '!'); openDollUpgrade(id); saveGame(); }
function battleFlee() { if (!gameState.battle) return; if (Math.random() < 0.5) { addBattleLog('[' + formatTime() + '] Побег удался!'); getBattleDolls().forEach(id => { ensureMemory(id).abandoned = true; }); gameState.battle = null; addJournal('[' + formatTime() + '] Бой прерван.'); switchScreen('main'); renderLocation(); saveGame(); } else { addBattleLog('[' + formatTime() + '] Побег не удался!'); processDollAttacks(); if (gameState.battle) enemyTurn(); } }
function buildSquadItem(id, isReserve) { const d = getDoll(id); const s = gameState.squad[id]; const need = expToNextLevel(s.level); const expText = need === Infinity ? 'МАКС' : s.exp + '/' + need + ' exp'; return '<div class="squad-list-item ' + (isReserve ? 'reserved' : '') + '"><div class="doll-name" onclick="openDollProfile(\'' + id + '\')">' + d.name + ' (Ур. ' + s.level + ') | ' + expText + (isReserve ? ' — резерв' : '') + (isAsleep(id) ? ' — спит' : '') + '</div><div class="doll-stats">HP: ' + s.hp + '/' + getDollStats(id).hp + ' | Вын: ' + s.stamina + '/' + d.baseStamina + ' | Класс: ' + d.class + ' | ' + trustLabel(id) + '</div></div>'; }
function renderLocation() {
    const loc = getLocation(gameState.currentLocation); if (!loc) return; updateSleep(); renderStatusBar();
    document.getElementById('sector-name').textContent = loc.sector;
    document.getElementById('location-name').textContent = loc.location;
    document.getElementById('sublocation-name').textContent = loc.sublocation;
    const tr = document.getElementById('time-range'); if (tr) tr.textContent = getTimeRange().label;
    document.getElementById('danger-level').textContent = loc.danger;
    const present = dollsAt(gameState.currentLocation); const npcList = loc.npcs.filter(n => !getAllDolls().some(id => getDoll(id).name === n));
    const sleepers = gameState.currentLocation === 'base_barracks' ? getAllDolls().filter(isAsleep) : [];
    document.getElementById('npc-count').textContent = npcList.length + present.length + sleepers.length;
    let npcHtml = npcList.length ? npcList.map(n => '— ' + n).join('<br>') : '';
    if (present.length) { if (npcHtml) npcHtml += '<br>'; npcHtml += present.map(id => '— <a class="presence-doll" onclick="startDialogue(\'' + id + '\')">' + getDoll(id).name + '</a>').join('<br>'); }
    if (sleepers.length) npcHtml += (npcHtml ? '<br>' : '') + sleepers.map(id => '— ' + getDoll(id).name + ' (спит)').join('<br>');
    document.getElementById('npc-list').innerHTML = npcHtml || 'Никого.';
    document.getElementById('npc-block').classList.remove('active');
    document.getElementById('pda-count').textContent = (gameState.pdaMessages || []).length;
    document.getElementById('pda-list').innerHTML = (gameState.pdaMessages && gameState.pdaMessages.length) ? gameState.pdaMessages.slice(0, 3).map(m => '<b>' + m.from + ':</b> ' + m.text).join('<br>') : 'Нет новых сообщений.';
    document.getElementById('location-desc').innerHTML = loc.description;
    renderAmbient(loc);
    let html = '';
    if (loc.actions.length) { html += '<div class="section-title">Действия:</div>'; loc.actions.filter(a => a.type !== 'talk_M4A1' || present.includes('m4a1')).forEach(a => { html += '<a onclick="handleAction(\'' + a.name + '\', \'' + a.type + '\')">' + a.name + '</a><br>'; }); }
    if (present.length) { html += '<div class="section-title">Поговорить:</div>'; present.forEach(id => { html += '<a onclick="startDialogue(\'' + id + '\')">' + getDoll(id).name + '</a><br>'; }); }
    if (loc.transitions.length) { html += '<div class="section-title">Переходы:</div>'; loc.transitions.forEach(t => { html += '<a onclick="travelTo(\'' + t.target + '\')">' + t.name + '</a><br>'; }); }
    document.getElementById('actions-block').innerHTML = html;
}
function switchScreen(name) { document.querySelectorAll('.screen').forEach(s => s.classList.remove('active')); document.getElementById('screen-' + name).classList.add('active'); document.getElementById('global-status-bar').style.display = (name === 'battle') ? 'none' : 'block'; if (name === 'inventory') renderInventory(); if (name === 'profile') renderProfile(); if (name === 'squad') renderSquad(); if (name === 'pda') renderPDA(); if (name === 'main') { renderStatusBar(); renderLocation(); } window.scrollTo(0, 0); }
function handleAction(name, type) { if (type === 'sleep') actionSleep(); else if (type === 'talk_M4A1') actionTalk('M4A1'); else if (type === 'talk_UMP45') actionTalk('UMP45'); else if (type === 'search_area') actionSearchArea(); else if (type === 'search_post') actionSearchPost(); else if (type === 'clear_post') actionClearPost(); else if (type === 'sit_fire') actionSitFire(); else if (type === 'sit_lounge') actionSitLounge(); else if (type === 'medbay_heal_self') actionMedbayHealSelf(); else if (type === 'medbay_repair_dolls') actionMedbayRepairDolls(); else if (type === 'stub') addJournal('[' + formatTime() + '] ' + name + ' — (заглушка)'); }
function endBattleVictory() {
    if (!gameState.battle) return;
    const eData = getEnemy(gameState.battle.enemyId); const loot = generateLoot(eData);
    addBattleLog('[' + formatTime() + '] Победа! ' + eData.name + ' уничтожен.');
    let lParts = [];
    if (loot.exp > 0) { gameState.exp += loot.exp; getBattleDolls().forEach(id => { gameState.squad[id].exp += loot.exp; const m = ensureMemory(id); m.jointSorties++; m.wasWounded = gameState.squad[id].hp < getDollStats(id).hp * 0.5; m.abandoned = false; }); lParts.push(loot.exp + ' опыта'); }
    if (loot.credits > 0) { gameState.credits += loot.credits; lParts.push(loot.credits + ' кредитов'); }
    if (loot.ammo > 0) { const w = getEquippedWeapon(); if (w) { const aId = w.caliber === '9x18' ? 'ammo_9x18' : 'ammo_545'; const i = gameState.inventory.findIndex(x => x.itemId === aId); if (i !== -1) gameState.inventory[i].qty += loot.ammo; else gameState.inventory.push({ itemId: aId, qty: loot.ammo }); } lParts.push(loot.ammo + ' патронов'); }
    loot.items.forEach(iId => { const d = getItem(iId); if (!d) return; if (d.type === 'consumable') { const ex = gameState.inventory.find(x => x.itemId === iId); if (ex) ex.qty++; else gameState.inventory.push({ itemId: iId, qty: 1 }); } else if (d.type === 'magazine') gameState.inventory.push({ itemId: iId, ammo: d.capacity }); else gameState.inventory.push({ itemId: iId, qty: 1 }); lParts.push(d.name); });
    const lText = 'Получено: ' + lParts.join(', ');
    addBattleLog(lText); gameState.battle = null; addJournal('[' + formatTime() + '] Победа! ' + eData.name + ' уничтожен. ' + lText);
    gameState.battle = null; setTimeout(() => { switchScreen('main'); renderLocation(); saveGame(); }, 2000);
}
function openDollProfile(id) {
    updateSleep(); renderStatusBar();
    const dData = getDoll(id); const dState = gameState.squad[id]; const ab = getDollAbility(id); const gear = dState.gear; const stats = getDollStats(id);
    const need = expToNextLevel(dState.level); const expText = need === Infinity ? 'МАКС' : dState.exp + ' / ' + need + ' (до ур. ' + (dState.level + 1) + ')';
    let h = '<div class="doll-profile-card"><div class="doll-profile-layout"><div class="doll-left"><div class="doll-avatar"><span class="doll-avatar-fallback">' + dData.name + '</span><img src="' + dData.image + '" alt="' + dData.name + '" onerror="this.style.display=\'none\'"></div><div class="doll-gallery-link"><a onclick="stubAction(\'Галерея\')">Галерея</a></div></div><div class="doll-right">';
    h += '<div class="doll-title">' + dData.name + ' (Ур. ' + dState.level + ')</div><div class="stats">HP: ' + dState.hp + '/' + stats.hp + '<br>Выносливость: ' + dState.stamina + '/' + dData.baseStamina + '<br>Урон: ' + stats.damage + ' | Точность: ' + stats.accuracy + '<br>Уклонение: ' + stats.evasion + ' | Скорострельность: ' + dData.baseRof + '<br>Опыт: ' + expText + '<br>Доверие: ' + trustLabel(id) + '</div>';
    h += '<div class="doll-ability"><b>Способность:</b> ' + ab.name + ' (Ур. ' + ab.skillLevel + ')<br><i>' + ab.desc + '</i><br><span style="font-size:12px;color:#666;">Стоимость: ' + ab.cost + ' вын | КД: ' + ab.cd + ' хода | Длит: ' + ab.duration + ' хода</span></div>';
    h += '<div class="doll-desc">' + dData.description + '</div>';
    h += '<div class="doll-gear-summary">Снаряжение: ' + (gear.armor ? getItem(gear.armor).name : '—') + ' | ' + (gear.utility ? getItem(gear.utility).name : '—') + '</div>';
    h += '<div class="doll-actions"><div class="section-title">Действия:</div>' + (isAsleep(id) ? 'Спит в казармах.<br><a onclick="wakeFromProfile(\'' + id + '\')">► Разбудить</a><br>' : '<a onclick="startDialogue(\'' + id + '\')">► Поговорить</a><br><a onclick="sendToSleep(\'' + id + '\')">► Отправить спать (4 ч)</a><br>') + '<a onclick="openDollGear(\'' + id + '\')">► Снаряжение</a><br><a onclick="openDollUpgrade(\'' + id + '\')">► Улучшить</a><br>';
    h += dState.active ? '<a onclick="removeFromSquad(\'' + id + '\')">► Убрать из отряда</a>' : '<a onclick="addToSquad(\'' + id + '\')">► Вернуть в отряд</a>';
    h += '</div></div></div></div>';
    document.getElementById('doll-profile-content').innerHTML = h; switchScreen('doll-profile');
}

// ===== Запасные (если dialogues.js нет) =====
window.DIALOGUES_FALLBACK = {
    m4a1: { idle: { greet: ['M4A1: "Командир. Что-то случилось?"'], how: ['M4A1: "Нормально. Проверяю магазины. В третий раз."'], self: ['M4A1: "Я M4A1. Лидер AR Team."'], sortie: ['M4A1: "Вылазки... я помню их. Все."'], leave: ['M4A1: "Хорошо. Я здесь."'] } },
    ak12: { idle: { greet: ['AK-12 (глаза закрыты): "Что-то хотел? Или просто мимо?"'], how: ['AK-12: "Функционирую. Скучно."'], self: ['AK-12: "AK-12. DEFY."'], sortie: ['AK-12: "Вылазки были. Я помню."'], leave: ['AK-12: "Иди."'] } },
    ump9: { idle: { greet: ['UMP9: "Командир! Я рада в любом случае!"'], how: ['UMP9: "Нормально! Шрам ноет, но ерунда!"'], self: ['UMP9: "Я UMP9! Быстрая и болтливая!"'], sortie: ['UMP9: "Вылазки были! Я помню!"'], leave: ['UMP9: "Пока! Заходи ещё!"'] } }
};
window.AMBIENT_THREADS_FALLBACK = [
    { id: 'fb_fire', place: 'fire', participants: ['ak12', 'ump9'], beats: [ { type: 'line', who: 'ak12', text: '"Ты снова трогаешь шрам, когда думаешь. Это заметно."' }, { type: 'line', who: 'ump9', text: '"А ты снова сидишь с закрытыми глазами и делаешь вид, что спишь. Это тоже заметно."' }, { type: 'reaction', who: 'ak12', text: '"...Справедливо." (уголок рта дёргается вверх)' } ], actions: [ { type: 'action', text: 'AK-12 вскрывает банку энергетика; пена шипит на пальцы.' } ], close: { type: 'action', text: 'AK-12 допивает энергетик и убирает банку. Разговор сходит на нет.' } }
];

// ===== Инициализация (вызывается после полной загрузки страницы) =====
function initLife() {
    if (typeof DATABASE === 'undefined' || typeof gameState === 'undefined') {
        console.error('life.js: DATABASE или gameState не загружены');
        return;
    }
    
    DATABASE.dolls.m4a1.schedule = { night: 'base_barracks', morning: 'base_courtyard', day: 'base_storage', evening: 'base_barracks_lounge' };
    DATABASE.dolls.ak12.schedule = { night: 'base_hangar', morning: 'base_hangar', day: 'base_courtyard_fire', evening: 'base_barracks_lounge' };
    DATABASE.dolls.ump9.schedule = { night: 'base_barracks', morning: 'base_office', day: 'base_courtyard_fire', evening: 'base_barracks_lounge' };
    
    DATABASE.locations.base_courtyard_fire = { sector: 'S09', location: 'База Грифона', sublocation: 'Костёр во дворе', danger: 'нет', enemyTier: 0, common: true, npcs: [], description: '<p>У края двора, с подветренной стороны от вышек — там, где не простреливается прожекторами, — сложена костровая яма из половины бочки. Доски от разобранных ящиков, сухие ветки с периметра. Когда стемнеет и ветер стихает, здесь разводят огонь: не по уставу, но дежурные смотрят сквозь пальцы.</p><p>Тепло живое, не как от генераторов. Искры уходят в чёрное небо и гаснут раньше, чем достигают проволоки. Сюда приходят посидеть после вылазок — молча или вполголоса. Огонь не задаёт вопросов, и потому здесь говорят то, что не скажут в рапорте.</p>', actions: [{ name: 'Подсесть к огню', type: 'sit_fire' }], transitions: [{ name: 'Вернуться во двор', target: 'base_courtyard' }] };
    DATABASE.locations.base_barracks_lounge = { sector: 'S09', location: 'База Грифона', sublocation: 'Комната отдыха', danger: 'нет', enemyTier: 0, common: true, npcs: [], description: '<p>Общая комната в конце коридора казарм. Продавленные диваны вокруг низкого стола, телевизор с расколотым углом экрана, который всё равно показывает только помехи, но его никто не выключает — привычный шум. Чайник на тумбе, кружки с чужими именами, банка с печеньем, которое вечно заканчивается.</p><p>Здесь куклы снимают с себя день: кто-то чистит оружие, кто-то дремлет, кто-то спорит вполголоса о том, чья очередь мыть чайник. Если зайти тихо, можно услышать, как они говорят друг с другом без командира — и это совсем другие голоса, чем на построении.</p>', actions: [{ name: 'Присесть на диван', type: 'sit_lounge' }], transitions: [{ name: 'В коридор казарм', target: 'base_barracks' }] };
    
    if (!DATABASE.locations.base_courtyard.transitions.some(t => t.target === 'base_courtyard_fire')) DATABASE.locations.base_courtyard.transitions.push({ name: 'К костру во дворе', target: 'base_courtyard_fire' });
    if (!DATABASE.locations.base_barracks.transitions.some(t => t.target === 'base_barracks_lounge')) DATABASE.locations.base_barracks.transitions.push({ name: 'Комната отдыха', target: 'base_barracks_lounge' });
    
    if (!gameState.pdaMessages) gameState.pdaMessages = [];
    if (!gameState.dialogueLastLine) gameState.dialogueLastLine = {};
    if (!gameState.ambientScene) gameState.ambientScene = null;
    getAllDolls().forEach(id => ensureMemory(id));
    
    const info = document.querySelector('#screen-main .location-info');
    if (info && !document.getElementById('time-range')) { const d = document.createElement('div'); d.innerHTML = '<span class="label">Время:</span> <span id="time-range">День</span>'; info.insertBefore(d, info.children[2] || null); }
    if (!document.getElementById('ambient-container')) { const a = document.createElement('div'); a.id = 'ambient-container'; const act = document.getElementById('actions-block'); act.parentNode.insertBefore(a, act); }
    if (!document.getElementById('screen-doll-dialogue')) { const s = document.createElement('div'); s.id = 'screen-doll-dialogue'; s.className = 'screen'; s.innerHTML = '<div id="doll-dialogue-content"></div><hr><div class="bottom-menu"><a onclick="endDialogue()">Закончить разговор</a> | <a onclick="switchScreen(\'main\')">Главная</a></div>'; document.getElementById('screen-pda').parentNode.insertBefore(s, document.getElementById('screen-pda')); }
    const pdaScreen = document.getElementById('screen-pda');
    if (pdaScreen && !document.getElementById('pda-messages')) { const p = pdaScreen.querySelector('p'); const box = document.createElement('div'); box.id = 'pda-messages'; if (p) p.replaceWith(box); else pdaScreen.insertBefore(box, pdaScreen.querySelector('hr')); }
    const st = document.createElement('style');
    st.textContent = '.dialogue-card{background:#fff;border:2px solid #003366;padding:10px;margin:10px 0}.dialogue-speaker{font-weight:bold;font-size:15px;color:#003366}.dialogue-trust{font-size:11px;color:#666;margin-left:6px}.dialogue-line{font-size:14px;line-height:1.6;margin:10px 0;text-align:justify}.dialogue-topics{margin-top:8px}.dialogue-topics a{display:block;margin:4px 0}.ambient-block{background:#fffbe6;border:1px dashed #cc9900;padding:8px;margin:8px 0;font-size:13px}.ambient-block .ambient-title{font-weight:bold;color:#996600;font-size:12px}.ambient-line{margin:4px 0;line-height:1.5}.beat-action{color:#666;font-style:italic}.beat-reaction{font-style:italic;color:#555}.presence-doll{color:#003366}.pda-msg{background:#fff;border:1px solid #ccc;padding:6px;margin:6px 0;font-size:13px}.pda-msg .pda-from{font-weight:bold;color:#003366}.pda-msg .pda-time{color:#999;font-size:11px}';
    document.head.appendChild(st);
    
    const active = document.querySelector('.screen.active');
    switchScreen(active ? active.id.replace('screen-', '') : 'main');
    saveGame();
}

window.addEventListener('load', function() {
    setTimeout(initLife, 100);
});