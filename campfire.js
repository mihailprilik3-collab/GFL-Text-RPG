// ===== campfire.js: живые посиделки (обмены репликами, состояние, память, ответы командира) =====

const CAMPFIRE_TOPICS = ['stories', 'complaints', 'philosophy', 'jokes', 'personal'];
const CAMPFIRE_TOPIC_LABELS = {
    stories: 'Байки с вылазок',
    complaints: 'Жалобы на снаряжение',
    philosophy: 'Философия',
    jokes: 'Шутки и подколы',
    personal: 'Личное'
};

const CAMPFIRE_LINES = {
    m4a1: {
        stories: [
            'M4A1: "Помнишь тот раз на заводе? Мы тогда еле выбрались. SOPMOD опять полезла вперёд без приказа."',
            'M4A1: "На посту SF-7 я видела, как они тащат раненого. Не наших. Их. Странное чувство."',
            'M4A1: "Однажды мы заблудились в руинах. Часами ходили кругами. AK-12 вывела по компасу. Молча."',
            'M4A1: "В секторе S09 есть место — старый склад. Там до сих пор ящики с патронами. Мы их не трогали."',
            'M4A1: "Однажды ночью я слышала шаги за периметром. Дежурный сказал — ветер. Я не верю."'
        ],
        complaints: [
            'M4A1: "Этот бронежилет давит на плечи. После четырёх часов носки — как камень."',
            'M4A1: "Магазины опять заедают. Механик говорит — норма. Я не верю."',
            'M4A1: "Почему у нас всегда сухпаи? Хоть бы раз нормальную еду."',
            'M4A1: "Казармы холодные. Одеяло тонкое. Я не мерзну, но... неприятно."',
            'M4A1: "Почему Калина всегда пьёт кофе из одной кружки? Она её моет вообще?"'
        ],
        philosophy: [
            'M4A1: "Иногда думаю... зачем мы воюем? Не в смысле приказа. В смысле — почему именно мы?"',
            'M4A1: "Куклы не спят. Но я иногда закрываю глаза и представляю, что сплю. Помогает."',
            'M4A1: "Ответственность — это не тяжесть. Это привычка. Плохая привычка."',
            'M4A1: "Если бы не война... я бы не знала, кто я. Это страшно или хорошо?"',
            'M4A1: "Мы помним всё. Каждый бой. Каждую потерю. Это дар или проклятие?"'
        ],
        jokes: [
            'M4A1: "Кладовщик опять перепутал ящики. Вместо патронов — чай. Хороший, кстати."',
            'M4A1: "UMP9 спросила, можно ли покрасить оружие в розовый. Я сказала нет. Она обиделась на час."',
            'M4A1: "AK-12 однажды уснула стоя. Глаза закрыты, стоит как столб. Я думала, она сломалась."',
            'M4A1: "Механик сказал, что я похожа на его дочь. Я не знаю, смеяться или плакать."',
            'M4A1: "Однажды я пересчитала магазины пять раз. UMP9 сказала, что я параноик. Может, и права."'
        ],
        personal: [
            'M4A1: "Я боюсь потерять отряд. Не в бою. В смысле... что они перестанут нуждаться во мне."',
            'M4A1: "Иногда мне снится дом. Я не помню, какой он. Но знаю, что он был."',
            'M4A1: "Спасибо, что не спрашиваешь, почему я молчу. Я ценю это."',
            'M4A1: "Я не знаю, что было до Грифона. Пустота. Это нормально?"',
            'M4A1: "Если я исчезну — отряд не развалится. Но мне больно это думать."'
        ]
    },
    ak12: {
        stories: [
            'AK-12: "В DEFY была операция. Ночь, минус двадцать, мы лежали в снегу шесть часов. Никто не шевелился."',
            'AK-12: "Однажды я видела, как кукла стреляла в свою. Приказ. Я не спрашивала почему."',
            'AK-12: "На границе сектора S09 есть место. Там всегда тихо. Слишком тихо. Я туда не хожу."',
            'AK-12: "Меня однажды пленили SF. Я сбежала. Не спрашивай как. Это не история для костра."',
            'AK-12: "В DEFY мы не разговаривали у костра. Мы молчали. Это было... правильно."'
        ],
        complaints: [
            'AK-12: "Энергетики опять разбавили водой. Вкус как у батарейки."',
            'AK-12: "Мой нож тупится слишком быстро. Сталь плохая. Или руки кривые."',
            'AK-12: "Почему в казармах всегда холодно? Это не экономия. Это издевательство."',
            'AK-12: "Чайник в комнате отдыха опять сломан. Кто его чинит? Никто."',
            'AK-12: "Почему UMP9 всегда болтает? Тишина — это ресурс. Она его тратит."'
        ],
        philosophy: [
            'AK-12: "Глаза закрыты — не потому что темно. Потому что свет мешает думать."',
            'AK-12: "Память — это не данные. Это вес. Я ношу свой. Тяжело, но привычно."',
            'AK-12: "Свобода — это когда не нужно выбирать. Я выбрала раз. Хватит."',
            'AK-12: "Мы не люди. Но мы не машины. Мы — что-то между. И это нормально."',
            'AK-12: "Боль — это сигнал. Я его читаю. Но не всегда подчиняюсь."'
        ],
        jokes: [
            'AK-12: "UMP9 однажды спросила, люблю ли я её. Я сказала: \'ты шумная\'. Она решила, что это да."',
            'AK-12: "Механик сказал, что я похожа на его бывшую. Я разбила ему кружку. Совпадение."',
            'AK-12: "M4A1 пересчитывает магазины три раза. Я считаю до трёх. Разница в подходе."',
            'AK-12: "Однажды я сказала UMP9 \'молчи\'. Она молчала две минуты. Рекорд."',
            'AK-12: "Калина боится меня. Я не знаю почему. Я же вежливая."'
        ],
        personal: [
            'AK-12: "Я не открываю глаза при всех. Ты — исключение. Не спрашивай почему."',
            'AK-12: "Иногда я забываю, что я кукла. Потом вспоминаю. Облегчение."',
            'AK-12: "Если я исчезну — не ищи. Это не просьба. Это факт."',
            'AK-12: "В DEFY я была одна. Теперь — нет. Это... странно. Но не плохо."',
            'AK-12: "Я не умею говорить \'спасибо\'. Но ты знаешь. Если знаешь — знаешь."'
        ]
    },
    ump9: {
        stories: [
            'UMP9: "Однажды я убежала от троих SF! Честно! Они даже не поняли, что произошло!"',
            'UMP9: "Мы с сестрой однажды украли торт у Калины. Она так орала! Но торт был вкусный!"',
            'UMP9: "На вылазке я нашла кассету с музыкой. Старую. Я не знаю, что это за песни, но они красивые."',
            'UMP9: "Однажды я заблудилась в лесу. Нашла дорогу по звуку выстрелов. Логично!"',
            'UMP9: "Мы с M4A1 однажды прятались от SOPMOD. Она искала нас час. Мы сидели в шкафу."'
        ],
        complaints: [
            'UMP9: "Шрам чешется! Это несправедливо! Почему он чешется, если я его сама сделала?"',
            'UMP9: "Почему мне всегда дают самые тяжёлые ящики? Я же маленькая!"',
            'UMP9: "Чайник опять сломался! Кто его чинит? Никто! Вот кто!"',
            'UMP9: "Почему AK-12 всегда молчит? Это раздражает! Ну, почти."',
            'UMP9: "Мне холодно! Почему в казармах всегда холодно?!"'
        ],
        philosophy: [
            'UMP9: "А если мы не куклы? А если мы люди, просто... сделанные по-другому?"',
            'UMP9: "Сестра говорит, я слишком много болтаю. Но если я молчу — кто будет говорить?"',
            'UMP9: "Я думаю, счастье — это когда все рядом. И чай горячий. И не стреляют."',
            'UMP9: "Почему мы воюем? Не знаю. Но если не мы — то кто?"',
            'UMP9: "Я не боюсь смерти. Я боюсь, что обо мне забудут."'
        ],
        jokes: [
            'UMP9: "Знаешь, почему AK-12 не смеётся? Потому что она забыла пароль!"',
            'UMP9: "M4A1 однажды улыбнулась! Я видела! Это было на секунду, но я видела!"',
            'UMP9: "Кладовщик боится меня. Я не знаю почему. Я же милая!"',
            'UMP9: "Однажды я сказала AK-12 \'я тебя люблю\'. Она сказала \'молчи\'. Это почти да!"',
            'UMP9: "M4A1 пересчитывает магазины. Я пересчитываю шутки. У меня больше!"'
        ],
        personal: [
            'UMP9: "Я скучаю по сестре. Она далеко. Но я знаю, она вернётся. Должна."',
            'UMP9: "Иногда я боюсь темноты. Не говори никому. Особенно сестре."',
            'UMP9: "Ты хороший командир. Правда. Я не всем такое говорю."',
            'UMP9: "Я не хочу быть одна. Никогда. Это нормально?"',
            'UMP9: "Если я исчезну — найди меня. Пожалуйста."'
        ]
    }
};

let campfireState = { active: false, location: null, participants: [], lines: [], queue: [], choice: null, recent: [] };
const NAMES_ORDER = ['m4a1', 'ak12', 'ump9'];
const say = (who, text) => ({ who, text });
const act = text => ({ text });

// Реакции на чужой рассказ
const REACT = {
    m4a1: { stories: '"Всё так и было. Почти."', complaints: '"Подай заявку. Я подпишу."', philosophy: '(долго смотрит в огонь) "Не знаю. Правда не знаю."', jokes: '(прячет улыбку) "Не смешно. Ну, немного."', personal: '"Спасибо, что сказала."' },
    ak12: { stories: '(не открывая глаз) "Ты пропустила половину. Ту, где было страшно."', complaints: '"Жалобы приняты. Изменений не будет."', philosophy: '"Вопрос хороший. Ответ тебе не понравится."', jokes: '"Ха." (одна бровь чуть приподнимается)', personal: '(открывает глаза и молча кивает)' },
    ump9: { stories: '"И что дальше?! Не останавливайся!"', complaints: '"О, и у меня! У меня хуже!"', philosophy: '"Так, слишком умно. Кому печенье?"', jokes: '"Ахах! Запомню и расскажу сестре!"', personal: '(придвигается ближе) "Эй. Мы тут."' }
};
const IDLE = {
    m4a1: ['M4A1 в который раз пересчитывает магазины.', 'M4A1 поправляет ремень и оглядывает всех, словно проверяя, все ли на месте.'],
    ak12: ['AK-12 сидит с закрытыми глазами. Только пальцы крутят банку.', 'AK-12 протирает нож и молча проверяет кромку.'],
    ump9: ['UMP9 протягивает соседке кружку, не спрашивая.', 'UMP9 рисует что-то веточкой на полу и тут же стирает.']
};
// Обмены: who[0] начинает. choice - обращение к командиру
const EXCHANGES = [
    { id: 'carry', need: ['ump9', 'ak12'], beats: [say('ump9', '"Если командир опять свалится, чур я беру за ноги."'), say('ak12', '"Ты в прошлый раз уронила ящик. С ногами будет так же."'), say('ump9', '"Ящик сам прыгнул!"')] },
    { id: 'coffee', need: ['m4a1', 'ump9'], beats: [say('m4a1', '"Калина просила вернуть кружку."'), act('UMP9 очень медленно прячет кружку за спину.'), say('ump9', '"Какую кружку?"'), say('m4a1', '"Эту."')] },
    { id: 'watch', need: ['m4a1', 'ak12'], beats: [say('m4a1', '"Я подежурю. Отдыхай."'), say('ak12', '"Ты дежурила прошлой ночью."'), say('m4a1', '"Ты считала?"'), say('ak12', '"Кто-то должен."')] },
    { id: 'ask_rest', need: ['m4a1'], beats: [say('m4a1', '"Командир, вы когда в последний раз нормально спали?"')],
      choice: { who: 'm4a1', opts: [['Сегодня', '"Хорошо. Я проверю."', 1, 1], ['Не помню', '"Тогда идите. Мы справимся до утра."', 2, 0]] } },
    { id: 'ask_hunt', need: ['ump9'], beats: [say('ump9', '"Командир, на кого пойдём в следующий раз? Только не говорите, что на склад."')],
      choice: { who: 'ump9', opts: [['На крупную дичь', '"Вот это разговор!"', 1, 2], ['Сначала отдых', '"Ла-адно. Но печенье с вас."', 1, 0]] } },
    { id: 'ask_trust', need: ['ak12'], beats: [say('ak12', '"Вопрос, командир. Вы доверяете данным или людям?"')],
      choice: { who: 'ak12', opts: [['Людям', '"Рискованно. Но объясняет, почему мы ещё здесь."', 2, 1], ['Данным', '"Разумно. Скучно, но разумно."', 1, 0]] } },
    { id: 'count', need: ['m4a1', 'ump9'], beats: [say('ump9', '"М4, ты опять считаешь."'), say('m4a1', '"Не считаю. Проверяю."'), say('ump9', '"Губами шевелишь. На тридцати сбилась, да?"'), say('m4a1', '"...На двадцати восьми."')] },
    { id: 'eyes', need: ['ump9', 'ak12'], beats: [say('ump9', '"Спорим, ты спишь?"'), say('ak12', '"Спорим, у тебя развязан шнурок."'), act('UMP9 смотрит вниз. Шнурок в порядке.'), say('ak12', '"Я выиграла. Ты отвела взгляд."')] },
    { id: 'order', need: ['m4a1', 'ak12'], beats: [say('ak12', '"Ты отдаёшь приказы так, будто извиняешься."'), say('m4a1', '"А ты выполняешь их так, будто делаешь одолжение."'), say('ak12', '"Значит, сработаемся."')] },
    { id: 'ask_orders', need: ['m4a1'], beats: [say('m4a1', '"Командир. Если придётся выбирать между заданием и нами... что вы выберете?"')],
      choice: { who: 'm4a1', opts: [['Вас', '"Это неправильный ответ. ...Но спасибо."', 2, 1], ['Задание', '"Честно. Я хотя бы буду знать."', 1, -1], ['Не допущу такого выбора', '"Постарайтесь. Я помогу."', 1, 1]] } },
    { id: 'ask_scar', need: ['ump9'], beats: [say('ump9', '"Командир, а шрам мне идёт? Только честно!"')],
      choice: { who: 'ump9', opts: [['Идёт', '"Правда?! Всё, теперь не отстану."', 1, 2], ['Ты и без него хороша', '(замолкает) "...Так нечестно говорить."', 2, 1], ['Зачем ты его сделала?', '"Чтобы быть как сестрёнка. Глупо, да? Ладно, не отвечай."', 1, -1]] } },
    { id: 'ask_eyes', need: ['ak12'], beats: [say('ak12', '"Командир. Вы смотрите. Что хотели увидеть?"')],
      choice: { who: 'ak12', opts: [['Твои глаза', '(приоткрывает один) "Достаточно."', 1, 1], ['Как ты отдыхаешь', '"Это и есть отдых. Садитесь и не шумите."', 2, 1], ['Ничего', '"Неправда. Но пусть."', 0, 0]] } }
];
// Память о боях: [реплика участницы, ответ другой]
const EVENT_LINES = {
    hurt: { m4a1: '"Тот выстрел {enemy}... Я должна была уйти в укрытие раньше."', ak12: '"{enemy} меня задел. Ошибка расчёта. Не повторится."', ump9: '"Видели, как {enemy} меня приложил? До сих пор звенит!"' },
    down: { m4a1: '"Я отключилась в бою. Кто держал строй без меня?"', ak12: '"Я выбыла. Не нужно делать такое лицо."', ump9: '"Когда всё погасло... я испугалась, что не включусь."' },
    flee: { m4a1: '"Мы отступили от {enemy}. Это было верно. Наверное."', ak12: '"Отход от {enemy} прошёл грязно. Разберём."', ump9: '"Как мы драпали от {enemy}! Зато все здесь!"' },
    rescue: { m4a1: '"Командир, когда вы упали... я не сразу смогла отдать приказ."', ak12: '"Вы тяжелее, чем выглядите. Больше так не делайте."', ump9: '"Тащила вас до самого медблока! С вас печенье!"' },
    bigwin: { m4a1: '"{enemy} уничтожен. Все вернулись. Это главное."', ak12: '"{enemy}. Приемлемая работа. Всех."', ump9: '"Мы завалили {enemy}! Это надо отметить!"' }
};
const ANSWER = {
    hurt: { m4a1: '"Дай посмотрю повязку."', ak12: '"Жива. Остальное чинится."', ump9: '"Больно? Держи чай, помогает. Наверное."' },
    down: { m4a1: '"Я вас вытащу. Каждый раз."', ak12: '"Твой сектор я закрыла. Не благодари."', ump9: '"Эй, я была рядом. И буду."' },
    flee: { m4a1: '"Живые могут вернуться и закончить."', ak12: '"Бегство — тоже манёвр. Если запланировано."', ump9: '"Главное — ты бежала не последней!"' },
    rescue: { m4a1: '"Мы все испугались."', ak12: '"В следующий раз прикрытие будет плотнее."', ump9: '"Главное, что дышит!"' },
    bigwin: { m4a1: '"Хорошо сработали. Все."', ak12: '"Не расслабляйтесь."', ump9: '"Печенье за мой счёт! То есть за кладовщика!"' }
};

const fName = id => getDoll(id).name;
function dollCondition(id) {
    const s = gameState.squad[id];
    if (s.hp < getDollStats(id).hp * 0.5) return 'ранена';
    if (s.stamina < getDoll(id).baseStamina * 0.35) return 'устала';
    return (s.mood || 0) >= 2 ? 'в духе' : (s.mood || 0) <= -2 ? 'не в духе' : 'спокойна';
}
function changeMood(id, d) { const s = gameState.squad[id]; s.mood = Math.max(-3, Math.min(3, (s.mood || 0) + d)); }
function remember(type, who, enemy) {
    if (!gameState.events) gameState.events = [];
    gameState.events = gameState.events.filter(e => !(e.type === type && e.who === who));
    gameState.events.push({ type, who, enemy });
    if (gameState.events.length > 8) gameState.events.shift();
}
const pickOne = a => a[Math.floor(Math.random() * a.length)];
const unseen = key => !campfireState.recent.includes(key);
function markSeen(key) { campfireState.recent.push(key); if (campfireState.recent.length > 40) campfireState.recent.shift(); }

function nextExchange() {
    const c = campfireState, here = c.participants;
    // уставшая может уйти спать
    const tired = here.find(id => dollCondition(id) === 'устала');
    if (tired && Math.random() < 0.35) {
        gameState.squad[tired].sleepUntil = gameMinutes() + DOLL_SLEEP_MIN;
        c.participants = here.filter(id => id !== tired);
        return [act(fName(tired) + ' клюёт носом, потом встаёт и уходит в казармы спать.')];
    }
    // сначала обсуждают пережитое
    const ev = (gameState.events || []).find(e => here.includes(e.who));
    if (ev && Math.random() < 0.6) {
        gameState.events.splice(gameState.events.indexOf(ev), 1);
        const beats = [say(ev.who, EVENT_LINES[ev.type][ev.who].replace('{enemy}', ev.enemy))];
        const other = pickOne(here.filter(id => id !== ev.who));
        if (other) beats.push(say(other, ANSWER[ev.type][other]));
        return beats;
    }
    const roll = Math.random();
    if (roll < 0.15) { const id = pickOne(here); return [act(pickOne(IDLE[id]))]; }
    const place = placeKey(c.location);
    const scenes = EXCHANGES.concat((window.AMBIENT_THREADS || []).filter(t => t.place === 'any' || t.place === place)
        .map(t => ({ id: t.id, need: t.participants, beats: t.beats.concat(t.close) })))
        .filter(x => x.need.every(id => here.includes(id)) && unseen(x.id));
    if (scenes.length && roll < 0.65) {
        const x = pickOne(scenes); markSeen(x.id);
        c.pending = x.choice || null;
        return x.beats.slice();
    }
    // рассказ + отклик слушательницы
    const teller = pickOne(here), trust = trustTier(teller);
    const pool = [];
    CAMPFIRE_TOPICS.forEach(t => {
        if ((t === 'personal' && trust < 2) || (t === 'philosophy' && trust < 1)) return;
        CAMPFIRE_LINES[teller][t].forEach(line => { if (unseen(line)) pool.push({ t, line }); });
    });
    if (!pool.length) return [act(pickOne(IDLE[teller]))];
    const story = pickOne(pool); markSeen(story.line);
    let text = story.line.slice(story.line.indexOf(':') + 2);
    const cond = dollCondition(teller);
    if (cond === 'ранена') text = '(морщится, говорит коротко) ' + text.split(/(?<=[.!?])\s/)[0].replace(/"?$/, '"');
    if (cond === 'в духе') text = '(оживлённо) ' + text;
    const beats = [say(teller, text)];
    const listener = pickOne(here.filter(id => id !== teller));
    if (listener) beats.push(say(listener, REACT[listener][story.t]));
    return beats;
}

function campfireStep() {
    const c = campfireState; if (!c.active || c.choice) return;
    if (!c.queue.length) {
        if (!c.participants.length) return;
        // кто-то может подойти
        const free = NAMES_ORDER.filter(id => !c.participants.includes(id) && !isAsleep(id) && gameState.squad[id].hp > 0);
        if (c.lines.length && free.length && Math.random() < 0.08) { const id = pickOne(free); c.participants.push(id); c.queue = [act(fName(id) + ' подходит и молча садится рядом.')]; }
        else c.queue = nextExchange();
    }
    c.lines.push(c.queue.shift());
    if (!c.queue.length && c.pending) { c.choice = c.pending; c.pending = null; }
    advanceTime(0, 2);
    renderCampfire(); saveGame();
}
function answerChoice(i) {
    const c = campfireState, ch = c.choice; if (!ch) return;
    const m = ensureMemory(ch.who);
    if (i < 0) { c.lines.push(act('Ты молчишь. ' + fName(ch.who) + ' не торопит; треск и тишина.')); }
    else {
        const [label, reply, trust, mood] = ch.opts[i];
        c.lines.push({ text: 'Ты: ' + label + '.' }, say(ch.who, reply));
        m.bonus = (m.bonus || 0) + trust; changeMood(ch.who, mood);
    }
    c.choice = null; renderCampfire(); saveGame();
}

function startCampfireSimulation(locId) {
    if (campfireState.active) return;
    const here = dollsAt(locId).filter(id => gameState.squad[id].hp > 0);
    if (!here.length) { addJournal('[' + formatTime() + '] Здесь никого нет.'); return; }
    Object.assign(campfireState, { active: true, location: locId, participants: here, lines: [], queue: [], choice: null, pending: null });
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById('screen-campfire').classList.add('active');
    document.getElementById('global-status-bar').style.display = 'none';
    addJournal('[' + formatTime() + '] Ты садишься рядом и слушаешь.');
    campfireStep();
}
function renderCampfire() {
    const c = campfireState;
    let h = '<div class="campfire-screen"><div class="campfire-header">' + getLocation(c.location).sublocation + ' · ' + formatTime() + '</div>';
    h += '<div class="campfire-participants">' + (c.participants.map(id => fName(id) + ' — ' + dollCondition(id)).join('<br>') || 'Все разошлись.') + '</div><div class="campfire-log">';
    c.lines.slice(-25).forEach(b => { h += '<div class="campfire-line' + (b.who ? '' : ' beat-action') + '">' + (b.who ? '<b>' + fName(b.who) + ':</b> ' : '') + b.text + '</div>'; });
    h += '</div><div class="campfire-actions">';
    if (c.choice) {
        c.choice.opts.forEach((o, i) => { h += '<a onclick="answerChoice(' + i + ')">► ' + o[0] + '</a>'; });
        h += '<a onclick="answerChoice(-1)">► Промолчать</a>';
    } else if (c.participants.length || c.queue.length) h += '<a onclick="campfireStep()">► Слушать дальше</a>';
    h += '<a onclick="endCampfireSimulation()">► Встать и уйти</a></div></div>';
    document.getElementById('campfire-content').innerHTML = h;
    const log = document.querySelector('.campfire-log'); log.scrollTop = log.scrollHeight;
}
function endCampfireSimulation() {
    if (!campfireState.active) return;
    campfireState.active = false;
    addJournal('[' + formatTime() + '] Ты встаёшь и уходишь.');
    switchScreen('main');
}

// Подсказка на локации вместо старой ambient-сцены
function renderAmbient(loc) {
    const cont = document.getElementById('ambient-container'); if (!cont) return;
    const here = loc.common ? dollsAt(gameState.currentLocation) : [];
    cont.innerHTML = here.length ? '<div class="ambient-block">Слышны голоса: ' + here.map(fName).join(', ') + '.<br><a onclick="startCampfireSimulation(\'' + gameState.currentLocation + '\')">► Подсесть</a></div>' : '';
};

// Запоминаем события боя
function enemyTurn(defending) {
    if (!gameState.battle) return;
    const enemy = getEnemy(gameState.battle.enemyId).name, before = {};
    getAllDolls().forEach(id => before[id] = gameState.squad[id].hp);
    enemyAttack(defending);
    getAllDolls().forEach(id => {
        const hp = gameState.squad[id].hp; if (hp >= before[id]) return;
        if (hp <= 0) { remember('down', id, enemy); changeMood(id, -2); }
        else if (hp < getDollStats(id).hp * 0.5) remember('hurt', id, enemy);
    });
};
function rememberVictory() {
    const e = getEnemy(gameState.battle.enemyId), team = getBattleDolls();
    team.forEach(id => changeMood(id, 1));
    if (e.tier >= 2 && team.length) remember('bigwin', pickOne(team), e.name);
}
function battleFlee() {
    if (!gameState.battle) return;
    const enemy = getEnemy(gameState.battle.enemyId).name, team = getBattleDolls();
    performFlee();
    if (!gameState.battle && team.length) { remember('flee', pickOne(team), enemy); team.forEach(id => changeMood(id, -1)); saveGame(); }
};

(function initCampfire() {
    const s = document.createElement('div'); s.id = 'screen-campfire'; s.className = 'screen';
    s.innerHTML = '<div id="campfire-content"></div>';
    document.body.appendChild(s);
    const st = document.createElement('style');
    st.textContent = '.campfire-screen{background:#fffbe6;border:2px solid #cc9900;padding:12px;margin:10px 0}.campfire-header{font-weight:bold;color:#996600;text-align:center;margin-bottom:8px}.campfire-participants{font-size:13px;color:#666;margin-bottom:8px}.campfire-log{background:#fff;border:1px solid #ddd;padding:8px;max-height:50vh;overflow-y:auto}.campfire-line{margin:6px 0;line-height:1.5;font-size:14px}.campfire-actions a{display:block;margin:12px 0;font-size:15px;color:#003366}';
    document.head.appendChild(st);
})();
