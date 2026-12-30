// ===== data.js: база данных игры =====

const DATABASE = {
    items: {
        armor_light: { name: 'Лёгкий бронежилет', type: 'armor', slot: 'body', description: 'Базовая защита. Лёгкий, не стесняет движений.', stats: { damageReduction: 0.35 } },
        armor_medium: { name: 'Средний бронежилет G&K', type: 'armor', slot: 'body', description: 'Стандартная защита оперативника Грифона.', stats: { damageReduction: 0.50 } },
        armor_heavy: { name: 'Тяжёлый бронежилет "Бастион"', type: 'armor', slot: 'body', description: 'Максимальная защита. Тяжёлый, но спасает жизнь.', stats: { damageReduction: 0.80 } },
        ammo_9x18: { name: 'Патроны 9×18', type: 'ammo', description: 'Патроны для ПМ. Россыпь.', caliber: '9x18', stats: {} },
        ammo_545: { name: 'Патроны 5.45×39', type: 'ammo', description: 'Патроны для АК/АКСУ. Россыпь.', caliber: '545', stats: {} },
        mag_pm: { name: 'Магазин ПМ', type: 'magazine', description: 'Магазин для ПМ. Ёмкость: 8 патронов 9×18.', caliber: '9x18', capacity: 8, stats: {} },
        mag_ak: { name: 'Магазин АК', type: 'magazine', description: 'Магазин для АК/АКСУ. Ёмкость: 30 патронов 5.45×39.', caliber: '545', capacity: 30, stats: {} },
        weapon_pm: { name: 'ПМ', type: 'weapon', slot: 'mainWeapon', description: 'Пистолет Макарова. Надёжный, но слабый.', weaponClass: 'HG', caliber: '9x18', magType: 'mag_pm', reloadTurns: 1, fireModes: ['single'], stats: { damage: 10, accuracy: 50, rof: 40 } },
        weapon_aksu: { name: 'АКС-74У', type: 'weapon', slot: 'mainWeapon', description: 'Компактный автомат. Хорош для ближнего и среднего боя.', weaponClass: 'AR', caliber: '545', magType: 'mag_ak', reloadTurns: 1, fireModes: ['single', 'burst'], stats: { damage: 25, accuracy: 65, rof: 70 } },
        weapon_m4a1: { name: 'M4A1', type: 'weapon', slot: 'mainWeapon', description: 'Штурмовая винтовка M4A1.', weaponClass: 'AR', caliber: '545', magType: 'mag_ak', reloadTurns: 1, fireModes: ['single', 'burst'], stats: { damage: 46, accuracy: 48, rof: 79 } },
        weapon_ak12: { name: 'AK-12', type: 'weapon', slot: 'mainWeapon', description: 'Элитная штурмовая винтовка AK-12.', weaponClass: 'AR', caliber: '545', magType: 'mag_ak', reloadTurns: 1, fireModes: ['single', 'burst'], stats: { damage: 52, accuracy: 65, rof: 75 } },
        weapon_ump9: { name: 'UMP9', type: 'weapon', slot: 'mainWeapon', description: 'Пистолет-пулемёт UMP9.', weaponClass: 'SMG', caliber: '9x18', magType: 'mag_pm', reloadTurns: 1, fireModes: ['single', 'burst'], stats: { damage: 28, accuracy: 35, rof: 80 } },
        medkit_small: { name: 'Малая аптечка', type: 'consumable', description: 'Восстанавливает 15 HP.', healAmount: 15, stats: {} },
        medkit_normal: { name: 'Обычная аптечка', type: 'consumable', description: 'Восстанавливает 25 HP.', healAmount: 25, stats: {} },
        medkit_army: { name: 'Армейская аптечка', type: 'consumable', description: 'Восстанавливает 50 HP.', healAmount: 50, stats: {} },
        repairkit_normal: { name: 'Обычный ремкомплект', type: 'consumable', description: 'Восстанавливает 30 HP кукле.', repairAmount: 30, stats: {} },
        repairkit_field: { name: 'Полевой ремкомплект', type: 'consumable', description: 'Восстанавливает 50 HP кукле.', repairAmount: 50, stats: {} },
        dry_ration: { name: 'Сухпай', type: 'consumable', description: 'Восстанавливает 15 выносливости.', staminaAmount: 15, stats: {} },
        gear_armor_light: { name: 'Лёгкий бронежилет (для кукол)', type: 'gear', gearSlot: 'armor', description: 'Лёгкий тактический жилет. Снижает входящий урон.', bonus: { damageReduction: 0.35 } },
        gear_armor_heavy: { name: 'Тяжёлый бронежилет (для кукол)', type: 'gear', gearSlot: 'armor', description: 'Тяжёлый тактический жилет. Максимальная защита.', bonus: { damageReduction: 0.50 } },
        gear_pnv: { name: 'ПНВ', type: 'gear', gearSlot: 'utility', description: 'Прибор ночного видения. Улучшает обнаружение целей.', bonus: { accuracy: 10 } },
        mod_scope_acog: { name: 'ACOG x4', type: 'gear', gearSlot: 'scope', weaponType: ['AR', 'SMG'], description: 'Оптический прицел. Тяжелее, мешает маневрировать.', bonus: { accuracy: 10, evasion: -5 } },
        mod_scope_red: { name: 'Коллиматор', type: 'gear', gearSlot: 'scope', weaponType: ['AR', 'SMG'], description: 'Коллиматорный прицел.', bonus: { accuracy: 5 } },
        mod_grip_vertical: { name: 'Вертикальная рукоять', type: 'gear', gearSlot: 'grip', weaponType: ['AR', 'SMG'], description: 'Вертикальная рукоять. Стабилизирует оружие.', bonus: { accuracy: 5 } },
        mod_muzzle_silencer: { name: 'Глушитель', type: 'gear', gearSlot: 'muzzle', weaponType: ['AR', 'SMG'], description: 'Глушитель. Логика работы будет доработана позже.', bonus: { evasion: 5, damage: -3 } }
    },

    dolls: {
        m4a1: {
            id: 'm4a1', name: 'M4A1', class: 'AR', image: 'm4a1.jpg', weapon: 'weapon_m4a1',
            baseHp: 110, baseStamina: 50, baseDmg: 46, baseAcc: 48, baseEva: 48, baseRof: 79,
            description: 'Штурмовая винтовка. Лидер отряда AR Team. Тихая, преданная, с лёгкой меланхолией. Держит на себе ответственность за весь отряд.',
            ability: { name: 'Усиление урона', desc: '+40% урона на 2 хода', cost: 15, cd: 4, duration: 2, multiplier: 1.4 }
        },
        ak12: {
            id: 'ak12', name: 'AK-12', class: 'AR', image: 'ak12.jpg', weapon: 'weapon_ak12',
            baseHp: 100, baseStamina: 45, baseDmg: 52, baseAcc: 65, baseEva: 40, baseRof: 75,
            description: 'Элитная штурмовая винтовка из Task Force DEFY. Глаза обычно закрыты — так она экономит вычислительные ресурсы, фильтруя лишнюю информацию. В бою открывает их, и тогда ей нет равных.',
            ability: { name: 'Глаз снежного волка', desc: '+30% урона и +15% точности на 2 хода', cost: 15, cd: 4, duration: 2, dmgMult: 1.3, accMult: 1.15 }
        },
        ump9: {
            id: 'ump9', name: 'UMP9', class: 'SMG', image: 'ump9.jpg', weapon: 'weapon_ump9',
            baseHp: 60, baseStamina: 45, baseDmg: 28, baseAcc: 35, baseEva: 70, baseRof: 80,
            description: 'Пистолет-пулемёт, сестра UMP45. Жизнерадостная, болтливая, с шрамом на правом глазу — сделала его сама, чтобы быть похожей на сестру. Хрупкая, но её почти невозможно поймать.',
            ability: { name: 'Светошумовая граната', desc: 'Оглушает врага на 1 ход (враг пропускает атаку)', cost: 12, cd: 5, duration: 1, stun: true }
        }
    },

    enemies: {
        sf_prowler: { name: 'Prowler (Бродяга)', tier: 1, hp: 40, hpMax: 40, damage: 8, accuracy: 30, evasion: 10, loot: { exp: [8, 12], credits: [10, 20], ammo: [3, 8], medkit: 0.10, rareItem: { chance: 0.03, pool: ['mag_pm', 'dry_ration'] } } },
        sf_scout: { name: 'Scout (Разведчик)', tier: 1, hp: 35, hpMax: 35, damage: 10, accuracy: 35, evasion: 15, loot: { exp: [8, 12], credits: [10, 20], ammo: [3, 8], medkit: 0.10, rareItem: { chance: 0.03, pool: ['mag_pm', 'dry_ration'] } } },
        sf_ripper: { name: 'Ripper (Потрошитель)', tier: 1, hp: 50, hpMax: 50, damage: 12, accuracy: 40, evasion: 60, loot: { exp: [12, 18], credits: [15, 30], ammo: [5, 10], medkit: 0.12, rareItem: { chance: 0.04, pool: ['mag_pm', 'dry_ration', 'armor_light'] } } },
        sf_vespid: { name: 'Vespid (Оса)', tier: 2, hp: 80, hpMax: 80, damage: 20, accuracy: 50, evasion: 30, loot: { exp: [18, 28], credits: [25, 45], ammo: [8, 15], medkit: 0.15, rareItem: { chance: 0.05, pool: ['mag_ak', 'dry_ration', 'armor_light'] } } },
        sf_striker: { name: 'Striker (Ударник)', tier: 2, hp: 70, hpMax: 70, damage: 15, accuracy: 35, evasion: 5, loot: { exp: [18, 28], credits: [25, 45], ammo: [10, 20], medkit: 0.15, rareItem: { chance: 0.05, pool: ['mag_ak', 'dry_ration', 'armor_light'] } } },
        sf_brute: { name: 'Brute (Зверь)', tier: 2, hp: 60, hpMax: 60, damage: 25, accuracy: 20, evasion: 15, loot: { exp: [18, 28], credits: [25, 45], ammo: [8, 15], medkit: 0.15, rareItem: { chance: 0.05, pool: ['mag_ak', 'dry_ration', 'armor_light'] } } },
        sf_jaeger: { name: 'Jaeger (Егерь)', tier: 2, hp: 60, hpMax: 60, damage: 45, accuracy: 95, evasion: 10, loot: { exp: [25, 35], credits: [40, 60], ammo: [12, 20], medkit: 0.20, rareItem: { chance: 0.08, pool: ['mag_ak', 'armor_light', 'armor_medium'] } } },
        sf_dragoon: { name: 'Dragoon (Драгун)', tier: 3, hp: 150, hpMax: 150, damage: 35, accuracy: 55, evasion: 20, loot: { exp: [40, 60], credits: [60, 100], ammo: [15, 25], medkit: 0.25, rareItem: { chance: 0.10, pool: ['mag_ak', 'armor_medium', 'armor_heavy'] } } },
        sf_guard: { name: 'Guard (Страж)', tier: 3, hp: 200, hpMax: 200, damage: 10, accuracy: 45, evasion: 15, loot: { exp: [40, 60], credits: [60, 100], ammo: [15, 25], medkit: 0.25, rareItem: { chance: 0.10, pool: ['armor_medium', 'armor_heavy', 'dry_ration'] } } },
        sf_aegis: { name: 'Aegis (Эгида)', tier: 3, hp: 180, hpMax: 180, damage: 12, accuracy: 25, evasion: 0, armor: 35, loot: { exp: [40, 60], credits: [60, 100], ammo: [15, 25], medkit: 0.25, rareItem: { chance: 0.10, pool: ['armor_medium', 'armor_heavy', 'dry_ration'] } } },
        sf_dragoon_elite: { name: 'Драгун «Палач Депо»', named: true, tier: 3, hp: 320, hpMax: 320, damage: 40, accuracy: 60, evasion: 20, loot: { exp: [90, 110], credits: [150, 200], ammo: [30, 40], medkit: 1, rareItem: { chance: 1, pool: ['armor_heavy'] } } },
        sf_goliath: { name: 'Goliath (Голиаф)', tier: 3, hp: 100, hpMax: 100, damage: 100, accuracy: 0, evasion: 0, loot: { exp: [50, 70], credits: [80, 120], ammo: [20, 30], medkit: 0.30, rareItem: { chance: 0.12, pool: ['armor_heavy', 'mag_ak'] } } }
    },

    locations: {
        base_courtyard: { sector: 'S09', location: 'База Грифона', sublocation: 'Двор', danger: 'нет', enemyTier: 0, npcs: ['Патруль G&K (2 чел.)'], description: '<p>Внутренний двор базы Грифона. Бетонные плиты под ногами, по периметру — колючая проволока и вышки с прожекторами. Ровный гул дизель-генераторов не стихает ни на минуту.</p><p>Отсюда видны все ключевые здания: штаб с антеннами связи, казармы отряда, ангар с техникой, склад и медблок. В центре двора — флагшток с эмблемой G&K. Безопасно, но по ночам слышно далёкие очереди — это патрули за периметром зачищают мелочь.</p>', actions: [{ name: 'Осмотреться', type: 'stub' }], transitions: [{ name: 'КПП базы', target: 'base_kpp' }, { name: 'Офис Калины', target: 'base_office' }, { name: 'Казармы', target: 'base_barracks' }, { name: 'Ангар', target: 'base_hangar' }, { name: 'Склад', target: 'base_storage' }, { name: 'Медблок', target: 'base_medbay' }] },
        base_kpp: { sector: 'S09', location: 'База Грифона', sublocation: 'КПП', danger: 'нет', enemyTier: 0, npcs: ['Дежурный сержант'], description: '<p>Контрольно-пропускной пункт базы. Тяжёлые ворота из бронелиста, по обе стороны — мешки с песком и позиции дежурных. За воротами — дорога, уходящая в серую дымку сектора S09.</p><p>Дежурный сержант лениво листает журнал посещений. Рядом на столе — старый терминал связи и термос с кофе.</p>', actions: [{ name: 'Поговорить с дежурным', type: 'stub' }, { name: 'Изучить журнал посещений', type: 'stub' }], transitions: [{ name: 'Выйти во двор базы', target: 'base_courtyard' }, { name: 'Выйти в Сектор S09', target: 'sector_s09_outskirts' }] },
        base_office: { sector: 'S09', location: 'База Грифона', sublocation: 'Офис Калины', danger: 'нет', enemyTier: 0, npcs: ['Калина'], description: '<p>Небольшой офис начальника логистики Грифона. На столе — стопки накладных, полупустая кружка с остывшим кофе и старый терминал связи. Калина что-то быстро печатает, время от времени поправляя очки. Пахнет бумагой и дешёвым кофе.</p><p>На стене — карта сектора с пометками и доска с текущими задачами отряда.</p>', actions: [{ name: 'Поговорить с Калиной', type: 'stub' }, { name: 'Оперативная обстановка', type: 'stub' }, { name: 'Взять задачу', type: 'stub' }], transitions: [{ name: 'Выйти во двор базы', target: 'base_courtyard' }] },
        base_barracks: { sector: 'S09', location: 'База Грифона', sublocation: 'Казармы', danger: 'нет', enemyTier: 0, npcs: [], description: '<p>Общежитие оперативной группы. Длинные коридоры с металлическими дверями, общие помещения с диванами и телевизором. В воздухе — лёгкий запах машинного масла и чая.</p><p>Здесь же — комната Командира: узкая кровать, письменный стол и личный шкафчик, запирающийся на кодовый замок. Место, где можно восстановиться после вылазки.</p>', actions: [{ name: 'Поспать (восстановить энергию)', type: 'sleep' }], transitions: [{ name: 'Выйти во двор базы', target: 'base_courtyard' }] },
        base_hangar: { sector: 'S09', location: 'База Грифона', sublocation: 'Ангар', danger: 'нет', enemyTier: 0, npcs: ['Механик'], description: '<p>Огромное помещение с высокими потолками. Под навесом — пара бронированных грузовиков G&K и гусеничный транспортер. Пахнет соляркой, сваркой и металлической стружкой.</p><p>Механик в замасленных перчатках возится с двигателем, время от времени бросая матерное слово в адрес отечественного автопрома.</p>', actions: [{ name: 'Поговорить с механиком', type: 'stub' }, { name: 'Осмотреть технику', type: 'stub' }], transitions: [{ name: 'Выйти во двор базы', target: 'base_courtyard' }] },
        base_storage: { sector: 'S09', location: 'База Грифона', sublocation: 'Склад', danger: 'нет', enemyTier: 0, npcs: ['Кладовщик'], description: '<p>Ряды металлических стеллажей от пола до потолка. Ящики с маркировкой: "Патроны 5.56", "Пайки", "Медикаменты", "Запчасти". В глубине — зона для сдачи трофеев с полей.</p><p>Кладовщик с планшетом в руках ведёт учёт, не поднимая глаз.</p>', actions: [{ name: 'Получить снаряжение', type: 'stub' }, { name: 'Сдать хабар', type: 'stub' }, { name: 'Проверить складские запасы', type: 'stub' }], transitions: [{ name: 'Выйти во двор базы', target: 'base_courtyard' }] },
        base_medbay: { sector: 'S09', location: 'База Грифона', sublocation: 'Медблок', danger: 'нет', enemyTier: 0, npcs: ['Медик'], description: '<p>Чистое, хорошо освещённое помещение. Ряды медицинских коек, в углу — ремонтная станция для Т-Кукол с подключенными диагностическими кабелями. Пахнет антисептиком.</p><p>Медик в белом халате проверяет показания монитора одной из кукол после последнего вылета.</p>', actions: [{ name: 'Полечиться (использовать аптечку)', type: 'medbay_heal_self' }, { name: 'Отремонтировать кукол в медблоке', type: 'medbay_repair_dolls' }, { name: 'Поговорить с медиком', type: 'stub' }], transitions: [{ name: 'Выйти во двор базы', target: 'base_courtyard' }] },
        sector_s09_outskirts: { sector: 'S09', location: 'Сектор S09', sublocation: 'Окрестности базы', danger: 'низкая', enemyTier: 1, npcs: [], description: '<p>Разбитая дорога за периметром базы. По обочинам — остовы брошенных гражданских машин, покосившиеся столбы ЛЭП. Вдалеке — силуэты разрушенных жилых многоэтажек.</p><p>Тишина здесь обманчива: по ночам из руин доносится металлический скрежет — это мелкие страйкеры SF бродят в поисках запчастей. Днём безопаснее, но расслабляться не стоит.</p>', actions: [{ name: 'Обыскать брошенную машину (5 энергии, 50% шанс боя)', type: 'search_area' }, { name: 'Осмотреться', type: 'stub' }], transitions: [{ name: 'Вернуться на КПП базы', target: 'base_kpp' }, { name: 'Идти к заброшенному посту SF', target: 'sector_s09_sf_outpost' }] },
        sector_s09_sf_outpost: { sector: 'S09', location: 'Сектор S09', sublocation: 'Заброшенный пост SF', danger: 'средняя', enemyTier: 2, npcs: [], description: '<p>Бывший укреплённый пост Сангвис Ферри. Бетонные блоки, рваные следы от пуль, сгоревший бронетранспортёр с логотипом SF. В воздухе — слабый сладковатый запах: следы Коллапсной жидкости.</p><p>Пост брошен после последнего боя, но внутри могут остаться уцелевшие модули и данные. И, возможно, не самые дружелюбные хозяева.</p>', actions: [{ name: 'Обыскать пост (5 энергии, 60% шанс боя)', type: 'search_post' }, { name: 'Устроить зачистку (10 энергии, 90% шанс боя)', type: 'clear_post' }, { name: 'Осмотреться', type: 'stub' }], transitions: [{ name: 'Вернуться к окрестностям базы', target: 'sector_s09_outskirts' }, { name: 'Спуститься в депо SF (опасно)', target: 'sector_s09_sf_depot' }] },
        sector_s09_sf_depot: { sector: 'S09', location: 'Сектор S09', sublocation: 'Депо SF', danger: 'высокая', enemyTier: 3, npcs: [], description: '<p>Подземное депо Сангвис Ферри под заброшенным постом. Аварийные лампы, ряды ремонтных рам, где-то в темноте гудят тяжёлые приводы.</p>', actions: [{ name: 'Устроить зачистку (10 энергии, 90% шанс боя)', type: 'clear_post' }], transitions: [{ name: 'Подняться к посту SF', target: 'sector_s09_sf_outpost' }] }
    },

    dollQuotes: {
        M4A1: [
            'M4A1: "Командир, вы хорошо выглядите сегодня. Отдыхали?"',
            'M4A1: "AR-15... Я надеюсь, она в безопасности."',
            'M4A1: "Не волнуйтесь, командир. Я прикрою вас."',
            'M4A1: "Иногда мне снятся старые миссии. Но это нормально, правда?"',
            'M4A1: "SOPMOD сегодня опять что-то натворила... Опять."',
            'M4A1: "Вы уверены, что всё просчитали? Давайте проверим ещё раз."',
            'M4A1: "Спасибо, что верите в нас. Это значит больше, чем вы думаете."'
        ],
        UMP45: [
            'UMP45: "Командир, хочешь совет? Никогда не доверяй улыбкам. Особенно моим."',
            'UMP45: "Хм? Что-то случилось? Или просто скучно?"',
            'UMP45: "404 — не просто отряд. Это семья. Со всеми её прелестями."',
            'UMP45: "Знаешь, командир, иногда молчание говорит больше, чем слова."',
            'UMP45: "UMP9... Она где-то там. Я чувствую это."',
            'UMP45: "Улыбочку, командир. Камеры Грифона всё снимают."',
            'UMP45: "Не смотри на меня так. Я не кусаюсь. Обычно."'
        ]
    }
};