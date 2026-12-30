// ===== battle.js: группы врагов, выбор цели, поражение =====
const GROUP_SIZE = { 1: [1, 2], 2: [2, 3], 3: [3, 4] };
const GROUP_HP = { 1: 2.5, 2: 1.9, 3: 1.05 };
const GROUP_DMG = { 1: 0.9, 2: 0.75, 3: 0.65 };
function makeEnemy(id) {
    const d = getEnemy(id), hp = Math.round(d.hpMax * GROUP_HP[d.tier]);
    return { id, hp, hpMax: hp, dmg: GROUP_DMG[d.tier], fuse: id === 'sf_goliath' ? 3 : 0 };
}
function startBattle(enemyId) {
    if (huntPending() && getEnemy(enemyId) && getEnemy(enemyId).tier === 3) enemyId = 'sf_dragoon_elite';
    const first = getEnemy(enemyId); if (!first) return;
    const [min, max] = GROUP_SIZE[first.tier], size = min + Math.floor(Math.random() * (max - min + 1));
    const pool = Object.keys(DATABASE.enemies).filter(k => DATABASE.enemies[k].tier === first.tier && k !== 'sf_goliath' && !DATABASE.enemies[k].named);
    const enemies = [makeEnemy(enemyId)];
    while (enemies.length < size) enemies.push(makeEnemy(pool[Math.floor(Math.random() * pool.length)]));
    gameState.battle = { enemyId, enemies, target: 0, turn: 1, stance: 'standing', fireMode: 'single', submenu: null, reloading: 0,
        m4BuffTurns: 0, m4SkillCooldown: 0, enemyStunned: 0, team: getBattleDolls(),
        log: ['[' + formatTime() + '] Бой! Противников: ' + enemies.length + '. Нажмите на врага, чтобы выбрать цель.'] };
    if (!gameState.stats) gameState.stats = { battles: 0, wins: 0 };
    gameState.stats.battles++;
    renderBattle(); switchScreen('battle'); saveGame();
    if (!first.named && Math.random() < 0.12) { addBattleLog('ЗАСАДА! Противник стреляет первым.'); enemyTurn(); }
}
function enemyLabel(i) { return getEnemy(gameState.battle.enemies[i].id).name + (gameState.battle.enemies.length > 1 ? ' №' + (i + 1) : ''); }
function targetIndex() {
    const b = gameState.battle, t = b.enemies[b.target || 0];
    return t && t.hp > 0 ? (b.target || 0) : b.enemies.findIndex(e => e.hp > 0);
}
function setTarget(i) { gameState.battle.target = i; renderBattle(); saveGame(); }
function weakestEnemy() { return gameState.battle.enemies.filter(e => e.hp > 0).sort((a, b) => a.hp - b.hp)[0]; }
function hitEnemy(e, dmg) {
    const armor = getEnemy(e.id).armor;
    if (armor) dmg = Math.floor(dmg * (1 - armor / 100));
    e.hp -= dmg;
    addBattleLog(getEnemy(e.id).name + (armor ? ': броня гасит часть урона.' : ':') + ' HP ' + Math.max(0, e.hp) + '/' + e.hpMax);
}
// урон по командиру или кукле с учётом брони
function hurtTarget(target, dmg) {
    if (target === 'commander') {
        const armor = getEquippedArmor(); if (armor) dmg = Math.floor(dmg * (1 - armor.stats.damageReduction));
        gameState.hp -= dmg; addBattleLog('Вы получаете урон: ' + dmg + '. HP: ' + gameState.hp + '/' + gameState.hpMax);
    } else {
        const stats = getDollStats(target), s = gameState.squad[target];
        if (stats.damageReduction > 0) dmg = Math.floor(dmg * (1 - stats.damageReduction));
        s.hp = Math.max(0, s.hp - dmg); addBattleLog(getDoll(target).name + ' получает урон: ' + dmg + '. HP: ' + s.hp + '/' + stats.hp);
    }
}
function enemyAttack(playerDefending) {
    const b = gameState.battle; if (!b) return;
    if (b.reloading > 0) { b.reloading--; addBattleLog('[' + formatTime() + '] Перезарядка... (' + b.reloading + ')'); }
    if (b.enemyStunned > 0) { b.enemyStunned--; addBattleLog('[' + formatTime() + '] Враги оглушены и пропускают ход.'); }
    else b.enemies.forEach(e => {
        if (e.hp <= 0 || gameState.hp <= 0) return;
        const d = getEnemy(e.id), team = ['commander', ...getBattleDolls()];
        if (e.id === 'sf_goliath') {
            e.fuse = (e.fuse || 3) - 1;
            if (e.fuse > 0) { addBattleLog(d.name + ' приближается! Взрыв через ' + e.fuse + '.'); return; }
            addBattleLog('ГОЛИАФ ВЗРЫВАЕТСЯ!'); e.hp = 0; e.exploded = true;
            team.forEach(t => hurtTarget(t, playerDefending && t === 'commander' ? 20 : 40)); return;
        }
        const target = team[Math.floor(Math.random() * team.length)];
        const name = target === 'commander' ? 'вас' : getDoll(target).name;
        const hit = target === 'commander' ? calculateEnemyHit(d.accuracy, 20, b.stance) : calculateEnemyHit(d.accuracy, getDollStats(target).evasion, 'standing');
        if (!hit) { addBattleLog(d.name + ' стреляет в ' + name + '. Промах.'); return; }
        let dmg = Math.max(1, Math.floor(calculateDamage(d.damage) * (e.dmg || 1)));
        if (playerDefending && target === 'commander') dmg = Math.floor(dmg * 0.5);
        addBattleLog(d.name + ' попадает в ' + name + '!'); hurtTarget(target, dmg);
    });
    if (gameState.hp <= 0) endBattleDefeat();
    else if (!weakestEnemy()) endBattleVictory();
    else {
        getAllDolls().forEach(id => { const k = id + 'SkillCd'; if ((b[k] || 0) > 0) b[k]--; });
        b.turn++; renderBattle(); saveGame();
    }
}
function endBattleDefeat() {
    if (!gameState.battle) return;
    addBattleLog('[' + formatTime() + '] Вы потеряли сознание...');
    const saviors = getBattleDolls();
    gameState.battle = null; gameState.currentLocation = 'base_medbay';
    gameState.hp = Math.ceil(gameState.hpMax / 2); advanceTime(8, 0);
    if (saviors.length) {
        const hero = saviors[Math.floor(Math.random() * saviors.length)];
        ensureMemory(hero).bonus = (ensureMemory(hero).bonus || 0) + 2; remember('rescue', hero, '');
        addJournal('[' + formatTime() + '] ' + getDoll(hero).name + ' с отрядом вынесла вас в медблок. Прошло 8 часов.');
    } else {
        const fee = Math.floor(gameState.credits * 0.3); gameState.credits -= fee;
        gameState.inventory.forEach(i => { const t = getItem(i.itemId).type; if (t === 'ammo' || t === 'consumable') i.qty -= Math.floor((i.qty || 1) / 2); });
        addJournal('[' + formatTime() + '] Вас вытащила спасательная группа Грифона: -' + fee + ' кредитов, потеряна часть припасов.');
    }
    normalizeInventory();
    setTimeout(() => { switchScreen('main'); renderLocation(); saveGame(); }, 2000);
}

function renderBattle() {
    if (!gameState.battle) return;
    const enemyData = getEnemy(gameState.battle.enemyId);
    const weapon = getEquippedWeapon();
    document.getElementById('battle-header').textContent = '⚔ БОЙ: ' + enemyData.name;
    let pHtml = '<div class="group-title">Враг:</div>';
    const tgt = targetIndex();
    gameState.battle.enemies.forEach((e, i) => {
        let line = (i === tgt ? '🎯 ' : '• ') + enemyLabel(i) + ' | HP: ' + Math.max(0, e.hp) + '/' + e.hpMax;
        if (e.hp > 0 && e.fuse) line += ' <span class="reloading-indicator">[Взрыв через ' + e.fuse + ']</span>';
        if (e.hp > 0 && gameState.battle.enemyStunned > 0) line += ' <span class="reloading-indicator">[Оглушён]</span>';
        pHtml += e.hp > 0 ? '<div class="participant" style="padding:8px 0" onclick="setTarget(' + i + ')">' + line + '</div>' : '<div class="participant" style="color:#999;text-decoration:line-through">' + line + '</div>';
    });
    pHtml += '<div class="group-title">Мой отряд:</div>';
    let pInfo = `• Командир | HP: ${gameState.hp}/${gameState.hpMax}`;
    if (weapon && gameState.equipment.mainWeapon) {
        const m = gameState.equipment.mainWeapon.mag;
        pInfo += ` | ${weapon.name}: ${m.ammo}/${m.ammo + spareRounds(m.itemId)}`;
    }
    pInfo += ` | ${stanceNames[gameState.battle.stance]}`;
    if (gameState.battle.reloading > 0) pInfo += ` <span class="reloading-indicator">[Перезарядка: ${gameState.battle.reloading}]</span>`;
    pHtml += `<div class="participant">${pInfo}</div>`;
    getBattleDolls().forEach(id => {
        const dData = getDoll(id); const dState = gameState.squad[id];
        const stats = getDollStats(id);
        let dInfo = `• ${dData.name} (Ур.${dState.level}) | HP: ${dState.hp}/${stats.hp} | Вын: ${dState.stamina}/${dData.baseStamina}`;
        if (id === 'm4a1' && gameState.battle.m4BuffTurns > 0) dInfo += ` <span class="buff-indicator">[Усиление: ${gameState.battle.m4BuffTurns}]</span>`;
        pHtml += `<div class="participant">${dInfo}</div>`;
    });
    document.getElementById('battle-participants').innerHTML = pHtml;
    ['standing', 'kneeling', 'lying'].forEach(s => { document.getElementById('stance-' + s).classList.toggle('active', gameState.battle.stance === s); });
    const fb = document.getElementById('firemode-bar'); const fbb = document.getElementById('firemode-buttons');
    if (weapon && weapon.fireModes && weapon.fireModes.length > 1) {
        fb.style.display = 'block'; let bHtml = '';
        weapon.fireModes.forEach(m => {
            const act = gameState.battle.fireMode === m ? 'active' : '';
            const dis = (m === 'burst' && gameState.equipment.mainWeapon.mag.ammo < 3) ? 'disabled' : '';
            bHtml += `<span class="firemode-btn ${act} ${dis}" onclick="changeFireMode('${m}')">${fireModeNames[m]}</span>`;
        });
        fbb.innerHTML = bHtml;
    } else fb.style.display = 'none';
    let aHtml = '';
    if (gameState.battle.submenu === 'abilities') {
        aHtml += '<div class="section-title">СПОСОБНОСТИ:</div>';
        getBattleDolls().forEach(id => {
            const dData = getDoll(id); const ab = getDollAbility(id); const dState = gameState.squad[id];
            const cdKey = id + 'SkillCd';
            const cd = gameState.battle[cdKey] || 0;
            const canUse = dState.hp > 0 && dState.stamina >= ab.cost && cd === 0;
            const cdTxt = cd > 0 ? `КД: ${cd}` : 'КД: 0';
            const disClass = canUse ? '' : 'style="color:#999;text-decoration:line-through;"';
            const onclick = canUse ? `onclick="useDollAbility('${id}')"` : '';
            aHtml += `<div style="margin-left:10px;"><b>${dData.name} (Ур.${dState.level}):</b></div>`;
            aHtml += `<div style="margin-left:20px;"><a ${disClass} ${onclick}>► ${ab.name} (Ур.${ab.skillLevel}, ${ab.cost} вын, ${cdTxt})</a><br><span style="font-size:11px;color:#666;margin-left:20px;">${ab.desc}</span></div>`;
        });
        aHtml += `<br><a onclick="closeAbilitiesSubmenu()">► Назад</a>`;
    } else {
        aHtml += '<div class="section-title">Действия:</div>';
        if (gameState.battle.reloading > 0) aHtml += `<span style="color:#999;">Перезарядка... (${gameState.battle.reloading})</span><br>`;
        else {
            if (weapon) aHtml += `<a onclick="battleAttackPlayer()">► Атаковать из ${weapon.name} (${fireModeNames[gameState.battle.fireMode]})</a><br>`;
            aHtml += '<a onclick="battleReload()">► Перезарядить</a><br>';
        }
        aHtml += '<a onclick="battleUseMedkit()">► Аптечка</a><br>';
        aHtml += '<a onclick="battleDefend()">► Укрыться</a><br>';
        aHtml += '<a onclick="battleChangeWeapon()">► Сменить оружие</a><br>';
        aHtml += '<a onclick="openAbilitiesSubmenu()">► Способности...</a><br>';
        aHtml += '<a onclick="battleFlee()">► Сбежать</a>';
    }
    document.getElementById('battle-actions').innerHTML = aHtml;
    const logEl = document.getElementById('battle-log');
    logEl.innerHTML = gameState.battle.log.map(t => '<p>' + t + '</p>').join('');
    logEl.scrollTop = logEl.scrollHeight;
}

function processDollAttacks() {
    if (!gameState.battle) return;
    getActiveDolls().forEach(id => {
        const enemy = weakestEnemy(); if (!enemy) return;
        const dData = getDoll(id); const dState = gameState.squad[id];
        const stats = getDollStats(id);
        if (dState.hp <= 0) return;
        if (dState.stamina < 2) { addBattleLog('[' + formatTime() + '] ' + dData.name + ' устала и пропускает ход.'); return; }
        dState.stamina -= 2;
        let dmg = calculateDamage(stats.damage);
        let acc = stats.accuracy;
        if (id === 'm4a1' && gameState.battle.m4BuffTurns > 0) {
            const mult = gameState.battle.m4BuffMultiplier || 1.4;
            dmg = Math.floor(dmg * mult);
            gameState.battle.m4BuffTurns--; if (gameState.battle.m4BuffTurns === 0) addBattleLog('[' + formatTime() + '] Действие "Усиление урона" завершено.');
        }
        if (id === 'ak12' && gameState.battle.ak12BuffTurns > 0) {
            const dmgMult = gameState.battle.ak12DmgMult || 1.3;
            const accMult = gameState.battle.ak12AccMult || 1.15;
            dmg = Math.floor(dmg * dmgMult); acc = Math.floor(acc * accMult);
            gameState.battle.ak12BuffTurns--; if (gameState.battle.ak12BuffTurns === 0) addBattleLog('[' + formatTime() + '] Действие "Глаз снежного волка" завершено.');
        }
        const hit = calculateHit(acc, getEnemy(enemy.id).evasion);
        if (hit) {
            const crit = Math.random() < 0.2;
            if (crit) { dmg = Math.floor(dmg * 1.5); addBattleLog('[' + formatTime() + '] ' + dData.name + ' атакует. Крит! Урон: ' + dmg + '.'); }
            else addBattleLog('[' + formatTime() + '] ' + dData.name + ' атакует. Попадание! Урон: ' + dmg + '.');
            hitEnemy(enemy, dmg);
        } else addBattleLog('[' + formatTime() + '] ' + dData.name + ' атакует. Промах.');
    });
    if (!weakestEnemy()) endBattleVictory();
}

function battleAttackPlayer() {
    if (!gameState.battle) return;
    const w = getEquippedWeapon();
    if (!w || !gameState.equipment.mainWeapon) { addBattleLog('Нет оружия!'); return; }
    if (gameState.battle.reloading > 0) { addBattleLog('Перезарядка!'); return; }
    const mag = gameState.equipment.mainWeapon.mag; const magData = getItem(mag.itemId);
    if (mag.ammo === 0) {
        const idx = bestMagIndex(mag.itemId);
        if (idx !== -1) { addBattleLog('Магазин пуст! Автоперезарядка...'); battleReload(); return; }
        else { addBattleLog('Патроны кончились! Куклы прикрывают вас.'); processDollAttacks(); if (gameState.battle) enemyTurn(); return; }
    }
    const fm = gameState.battle.fireMode;
    let ammoCost = 1, dmgMult = 1, accMult = 1;
    if (fm === 'burst') {
        if (mag.ammo < 3) { addBattleLog('Мало патронов для очереди!'); return; }
        ammoCost = 3; dmgMult = 2.5; accMult = 1 - (burstAccuracyPenalty[w.weaponClass] || 0);
    }
    mag.ammo -= ammoCost;
    const enemy = gameState.battle.enemies[targetIndex()]; const eData = getEnemy(enemy.id);
    const hit = calculateHit(w.stats.accuracy * accMult, eData.evasion);
    if (hit) {
        let dmg = calculateDamage(w.stats.damage * dmgMult);
        const crit = Math.random() < 0.15;
        if (crit) { dmg = Math.floor(dmg * 1.5); addBattleLog('[' + formatTime() + '] Крит! Урон: ' + dmg + '.'); }
        else { addBattleLog('[' + formatTime() + '] ' + (fm==='burst'?'Очередью':'Выстрел') + ' из ' + w.name + '. Попадание! Урон: ' + dmg + '.'); }
        hitEnemy(enemy, dmg);
    } else addBattleLog('[' + formatTime() + '] Промах из ' + w.name + '.');
    if (!weakestEnemy()) endBattleVictory();
    else { processDollAttacks(); if (gameState.battle) enemyTurn(); }
}
