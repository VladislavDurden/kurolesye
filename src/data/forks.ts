import type { Cost, Fork, Grow, Tune } from '../sim/types';

export const GROWTH: Record<string, Grow> = {
  akaky: { hp: 56, dmg: 3, mana: 26, armor: 0.2, dmg0: 2 },
  pedal: { hp: 55, dmg: 3.5, mana: 18, armor: 0.3, atk: 0.02, hp0: 125, dmg0: 4 },
  sator: { hp: 75, dmg: 3, mana: 16, armor: 0.4, regen: 0.1, hp0: -70, dmg0: -1 },
  krivin: { hp: 64, dmg: 3, mana: 16, armor: 0.4, hp0: 10, dmg0: 0.5 },
  medal: { hp: 50, dmg: 3.5, mana: 20, atk: 0.025, hp0: -15 },
  yashka: { hp: 50, dmg: 2.5, mana: 26, armor: 0.2, hp0: -70, dmg0: 1 },
  fantas: { hp: 50, dmg: 2.5, mana: 26, hp0: -10, dmg0: -0.5 },
  edgar: { hp: 56, dmg: 3.5, mana: 18, armor: 0.3, atk: 0.015, hp0: -90, dmg0: -4 },
  joe: { hp: 75, dmg: 3, mana: 15, armor: 0.5, hp0: 170, dmg0: 7 },
  rudessa: { hp: 50, dmg: 2.5, mana: 26, hp0: 40, dmg0: 1.5 },
  zhele: { hp: 75, dmg: 2.5, mana: 18, armor: 0.4, regen: 0.1, hp0: -95, dmg0: -3.5 },
  skrip: { hp: 55, dmg: 3.5, mana: 18, armor: 0.3, atk: 0.012, hp0: -65, dmg0: -4.5 },
  fuks: { hp: 54, dmg: 3, mana: 26, armor: 0.2, hp0: -35, dmg0: -1.5 },
  kadry: { hp: 50, dmg: 2.5, mana: 26, armor: 0.2, hp0: -15, dmg0: -1 },
  pompo: { hp: 72, dmg: 3, mana: 17, armor: 0.4, hp0: 140, dmg0: 5 },
  liki: { hp: 70, dmg: 3, mana: 17, armor: 0.4, hp0: 50, dmg0: 2 },
};

export const SPIES: Record<string, number> = {
  svetlyak: 6, auditor: 5, shpreh: 5, vedma: 4, fuks: 5,
  pyhun: 7, okno: 7, pushka: 7, vilka: 7,
};

export const DUEL_UNITS: Record<string, { hp?: number; cost?: Cost }> = {
  jongl: { hp: 194, cost: { kuk: 88, eda: 22 } },
  korova: { hp: 455, cost: { kuk: 145, eda: 45 } },
  feodal: { hp: 28 },
  patsanoid: { hp: 222, cost: { kuk: 125 } },
  klerk: { hp: 206, cost: { kuk: 80 } },
  bankir: { hp: 162, cost: { kuk: 94, eda: 40 } },
  bitub: { hp: 590 },
  vedma: { hp: 234, cost: { kuk: 80, eda: 25 } },
  luzha: { hp: 268, cost: { kuk: 90, eda: 10 } },
  shchekun: { hp: 310, cost: { kuk: 90, eda: 45 } },
};

export const DUEL: Record<string, Tune> = {
  taste: { ab: 'taste', n: 0.8, cd: 1.15 },
  cows: { ab: 'cows', dur: 0.72 },
  barrel: { ab: 'barrel', heal: 0.8, add: [{ do: 'purge', on: 'area', radius: 3, side: 'ally' }], note: 'Чужие чары смывает.' },
  splash: { ab: 'splash', n: 1.5 },
  flood: { ab: 'flood', heal: 1.5 },
  holes: { ab: 'holes', dur: 0.75, swap: { holes: 'sieve' }, note: 'Умения пролетают насквозь и не действуют.' },
  protocol: { ab: 'protocol', n: 1.15 },
  dinner: { ab: 'dinner', n: 0.025 },
  brake: { ab: 'brake', add: [{ do: 'buff', buff: 'stuck', dur: [1, 1.3, 1.6], on: 'area', radius: 3.5, side: 'enemy' }], note: 'На миг приклеивает их к месту.' },
  rotas: { ab: 'rotas', foil: 2.5, note: 'Двойников и временных бьёт намного больнее.' },
  scorn: { ab: 'scorn', add: [{ do: 'purge', on: 'area', radius: 3.5, side: 'enemy' }], note: 'После такой критики усиления слетают.' },
  crystal: { ab: 'crystal', add: [{ do: 'buff', buff: 'dry', dur: [7, 8, 9], on: 'target' }], note: 'Потом цель почти не лечится.' },
  closed: { ab: 'closed', foil: 2.5, note: 'Двойников и временных бьёт намного больнее.' },
  vanish: { ab: 'vanish', add: [{ do: 'purge', on: 'target', side: 'ally' }], note: 'Чужие чары исчезают первыми.' },
  firering: { ab: 'firering', foil: 2.5, note: 'Двойников и временных бьёт намного больнее.' },
  smell: { ab: 'smell', add: [{ do: 'buff', buff: 'dry', dur: [7, 8, 9], on: 'area', radius: 4, side: 'enemy' }], note: 'И почти не лечатся.' },
  bog: { ab: 'bog', add: [{ do: 'purge', on: 'target', side: 'ally' }], note: 'Чужие чары стекают.' },
  string: { ab: 'string', add: [{ do: 'buff', buff: 'mute', dur: [1.4, 1.8, 2.2], on: 'target' }], note: 'На миг враг замолкает.' },
  pollen: { ab: 'pollen', heal: 1.3 },
  look: { ab: 'look', dur: 1.2 },
  barefoot: { ab: 'barefoot', n: 1.2 },
  footprints: { ab: 'footprints', heal: 1.3, add: [{ do: 'buff', buff: 'bare', dur: 8, on: 'area', radius: 3, side: 'enemy' }], note: 'Враги на следах у всех на виду.' },
  press: { ab: 'press', dur: 1.2 },
  dash: { ab: 'dash', n: 1.2 },
  cheese: { ab: 'cheese', n: 1.15 },
};

const f = (id: string, at: 4 | 8, name: string, desc: string, o: Omit<Fork, 'id' | 'at' | 'name' | 'desc'>): Fork => ({ id, at, name, desc, ...o });

export const FORKS: Record<string, Fork[]> = {
  myasochka: [
    f('loud', 4, 'С переливами', 'Фырканье слышно на треть дальше.', { tune: [{ ab: 'snort', radius: 1.33 }] }),
    f('heavy', 4, 'Обед удался', 'Здоровье +140.', { stat: { hp: 140 } }),
    f('sweetnap', 8, 'Сладкие сны', 'Дремлет в полтора раза дольше.', { tune: [{ ab: 'nap', dur: 1.5 }] }),
    f('oftenflop', 8, 'Опять упала', 'Кулебякается на треть чаще.', { tune: [{ ab: 'flop', cd: 0.67 }] }),
  ],
  parmezanna: [
    f('bigwedge', 4, 'Щедрый ломтик', 'Ломтик лечит на треть сильнее.', { tune: [{ ab: 'wedge', n: 1.33 }] }),
    f('oldrind', 4, 'Выдержанная корка', 'Корка держится в полтора раза дольше.', { tune: [{ ab: 'rind', dur: 1.5 }] }),
    f('nolunch', 8, 'Без обеда', 'Пажи задерживаются на треть дольше.', { tune: [{ ab: 'pages', dur: 1.33 }] }),
    f('encore', 8, 'Трюк на бис', 'Трюк перезаряжается на треть быстрее.', { tune: [{ ab: 'trick', cd: 0.67 }] }),
  ],
  artem: [
    f('widerblot', 4, 'Клякса побольше', 'Клякса на треть шире.', { tune: [{ ab: 'blot', radius: 1.33 }] }),
    f('boldcross', 4, 'Жирная черта', 'Вычёркивает на четверть больнее.', { tune: [{ ab: 'cross', n: 1.25 }] }),
    f('inkhabit', 8, 'Чернильная диета', 'Ест чернила вдвое чаще.', { tune: [{ ab: 'inkeat', cd: 0.5 }] }),
    f('fair', 8, 'Красивый почерк', 'Набело переписывает на треть чаще.', { tune: [{ ab: 'clean', cd: 0.67 }] }),
  ],
  tihon: [
    f('pair', 4, 'Вторая скрепка', 'Скрепка держит на треть дольше.', { tune: [{ ab: 'clip', dur: 1.35 }] }),
    f('vanished', 4, 'Не числюсь нигде', 'Из ведомости пропадает чаще и дольше.', { tune: [{ ab: 'absent', dur: 1.3, cd: 0.8 }] }),
    f('thickfolder', 8, 'Папка с завязками', 'Папка держится в полтора раза дольше.', { tune: [{ ab: 'folder', dur: 1.5 }] }),
    f('weekend', 8, 'И в выходной', 'Сверхурочные перезаряжаются на треть быстрее.', { tune: [{ ab: 'overtime', cd: 0.67 }] }),
  ],
  akaky: [
    f('nofrog', 4, 'Жаба? Пусть квакает', 'Акакий больше не боится жаб.', { drop: ['frogFear'] }),
    f('thick', 4, 'Пыльца гуще', 'Облако пыльцы на треть шире.', { tune: [{ ab: 'pollen', radius: 1.3 }] }),
    f('long', 8, 'Два длинных слова', '«Два слова» действуют в полтора раза дольше.', { tune: [{ ab: 'words', dur: 1.5 }] }),
    f('calm', 8, 'Грусть без грусти', 'Грустный взгляд дольше, а сам Акакий не грустит.', { tune: [{ ab: 'look', free: true, dur: 1.25 }] }),
  ],
  pedal: [
    f('noblame', 4, 'Не обижается', 'Нажатие без благодарности: перезарядка не растёт.', { tune: [{ ab: 'press', free: true }] }),
    f('nobrake', 4, 'Тормоз не мой', 'Тормоз не замедляет самого Педаль.', { tune: [{ ab: 'brake', free: true }] }),
    f('tank', 8, 'Полный бак', 'Рывок бьёт сильнее и не отнимает здоровье.', { tune: [{ ab: 'dash', free: true, n: 1.3 }] }),
    f('further', 8, 'До упора и дальше', '«До упора» длится на 40% дольше.', { tune: [{ ab: 'floor', dur: 1.4 }] }),
  ],
  sator: [
    f('mirror', 4, 'Шёпот наоборот', 'Обратный шёпот дольше держит врагов.', { tune: [{ ab: 'backword', dur: 1.4 }] }),
    f('bulk', 4, 'Сытая кашка', 'Ещё 150 здоровья.', { stat: { hp: 150 } }),
    f('aria', 8, 'Ария на бис', 'Мариинка перезаряжается на треть быстрее.', { tune: [{ ab: 'mariinka', cd: 0.67 }] }),
    f('rotor', 8, 'Ротор крутится', 'Колесо сатора шире и бьёт сильнее.', { tune: [{ ab: 'rotas', radius: 1.2, n: 1.2 }] }),
  ],
  krivin: [
    f('cellar', 4, 'Свой погреб', 'Дегустация ничего не стоит.', { tune: [{ ab: 'taste', free: true }] }),
    f('modest', 4, 'Скромная роскошь', 'Аура роскоши работает уже со 100 кукичей.', { tune: [{ ab: 'luxury', rich: 0.5 }] }),
    f('buffet', 8, 'Фуршет', 'На званом ужине едят стоя: никто не замирает.', { tune: [{ ab: 'dinner', free: true }] }),
    f('venom', 8, 'Язвительность', 'Дурной вкус дольше и шире.', { tune: [{ ab: 'scorn', dur: 1.3, radius: 1.2 }] }),
  ],
  medal: [
    f('shine', 4, 'Блестящий кристалл', 'Тёмный кристалл бьёт на четверть сильнее.', { tune: [{ ab: 'crystal', n: 1.25 }] }),
    f('sturdy', 4, 'Клон покрепче', 'Клон не отнимает здоровье и живёт дольше.', { tune: [{ ab: 'selfclone', free: true, dur: 1.25 }] }),
    f('quick', 8, 'Ловкие пальцы', 'Бьёт на 20% чаще.', { stat: { atk: 0.2 } }),
    f('wide', 8, 'Раскол пошире', '«Расколоть надвое» задевает больше врагов.', { tune: [{ ab: 'shatter', radius: 1.25 }] }),
  ],
  yashka: [
    f('neat', 4, 'Аккуратный почерк', 'Протокол перезаряжается быстрее.', { tune: [{ ab: 'protocol', cd: 0.7 }] }),
    f('stamp', 4, 'Тяжёлая печать', 'Печать оглушает дольше.', { tune: [{ ab: 'stamp', dur: 1.5 }] }),
    f('copies', 8, 'В трёх экземплярах', 'Приходит больше понятых.', { tune: [{ ab: 'witness', n: 1.5 }] }),
    f('final', 8, 'Окончательно', '«Дело закрыто» бьёт сильнее.', { tune: [{ ab: 'closed', n: 1.3 }] }),
  ],
  fantas: [
    f('entry', 4, 'Вход свободный', 'Умножение ничего не стоит.', { tune: [{ ab: 'multiply', free: true }] }),
    f('hot', 4, 'Жаркое кольцо', 'Огненное кольцо обжигает на четверть сильнее.', { tune: [{ ab: 'firering', n: 1.25 }] }),
    f('sleight', 8, 'Ловкость рук', 'Исчезновение дольше и чаще.', { tune: [{ ab: 'vanish', dur: 1.4, cd: 0.75 }] }),
    f('encore', 8, 'На бис', '«Гвоздь программы» перезаряжается на четверть быстрее.', { tune: [{ ab: 'finale', cd: 0.75 }] }),
  ],
  edgar: [
    f('quiet', 4, 'Тихие руки', 'Ходьба на руках не привлекает взгляд ОНО.', { tune: [{ ab: 'hands', free: true }] }),
    f('herd', 4, 'Большое стадо', 'Прибегает в полтора раза больше коров.', { tune: [{ ab: 'cows', n: 1.5 }] }),
    f('barrels', 8, 'Две бочки', 'Бочка воды лечит на 40% сильнее.', { tune: [{ ab: 'barrel', heal: 1.4 }] }),
    f('runner', 8, 'Привычка бегать', 'Ходит на 10% быстрее всегда.', { stat: { speed: 0.1 } }),
  ],
  joe: [
    f('aged', 4, 'Выдержанный', 'Броня +3.', { stat: { armor: 3 } }),
    f('heavy', 4, 'Тяжёлая головка', 'Головка сыра оглушает в полтора раза дольше.', { tune: [{ ab: 'cheese', dur: 1.5 }] }),
    f('holey', 8, 'Дырявее некуда', 'Дырки держатся в полтора раза дольше.', { tune: [{ ab: 'holes', dur: 1.5 }] }),
    f('full', 8, 'Полнолуние', 'Сырная луна перезаряжается на 30% быстрее.', { tune: [{ ab: 'moon', cd: 0.7 }] }),
  ],
  rudessa: [
    f('warm', 4, 'Тёплые ноги', 'Тёплые следы не морозят саму Рудессу.', { tune: [{ ab: 'footprints', free: true }] }),
    f('sharp', 4, 'Острый наговор', 'Босой наговор бьёт на четверть сильнее.', { tune: [{ ab: 'barefoot', n: 1.25 }] }),
    f('forks', 8, 'Вилки повсюду', 'Вилка судьбы перезаряжается почти вдвое быстрее.', { tune: [{ ab: 'forkfate', cd: 0.6 }] }),
    f('bigger', 8, 'Вилка побольше', 'Большая вилка задевает больше врагов.', { tune: [{ ab: 'bigfork', radius: 1.25 }] }),
  ],
  zhele: [
    f('sticky', 4, 'Липкий', 'Всплеск замедляет в полтора раза дольше.', { tune: [{ ab: 'splash', dur: 1.5 }] }),
    f('firm', 4, 'Князь крепчает', 'Ещё 150 здоровья.', { stat: { hp: 150 } }),
    f('spill', 8, 'Разлив', 'Потоп на пятую часть шире.', { tune: [{ ab: 'flood', radius: 1.2 }] }),
    f('deep', 8, 'Лужа без дна', 'Его лужайшество перезаряжается почти вдвое быстрее.', { tune: [{ ab: 'puddle', cd: 0.6 }] }),
  ],
  skrip: [
    f('tune', 4, 'Настроенная скрипка', 'Тремоло звучит в полтора раза дольше.', { tune: [{ ab: 'tremolo', dur: 1.5 }] }),
    f('string', 4, 'Тугая струна', 'Струна бьёт на четверть сильнее.', { tune: [{ ab: 'string', n: 1.25 }] }),
    f('marsh', 8, 'Болотный слух', 'Ходит на 10% быстрее и бьёт на 15% чаще.', { stat: { speed: 0.1, atk: 0.15 } }),
    f('requiem', 8, 'Реквием', 'Болотная увертюра перезаряжается на четверть быстрее.', { tune: [{ ab: 'overture', cd: 0.75 }] }),
  ],
  fuks: [
    f('bigacorn', 4, 'Жёлудь покрупнее', 'Жёлудь бьёт и выбивает дух на четверть сильнее.', { tune: [{ ab: 'acorn', n: 1.25 }] }),
    f('gratis', 4, 'По старой дружбе', 'Своим людям слово ничего не стоит, и вспоминают о них чаще.', { tune: [{ ab: 'favor', free: true, cd: 0.85 }] }),
    f('attic', 8, 'Дупло с чердаком', 'Вид из дупла на треть шире и чаще.', { tune: [{ ab: 'hollow', radius: 1.33, cd: 0.75 }] }),
    f('recount', 8, 'Пересчёт', 'Учёт в дупле перезаряжается на треть быстрее.', { tune: [{ ab: 'audit', cd: 0.67 }] }),
  ],
  kadry: [
    f('redpen', 4, 'Красная ручка', 'Вычёркивает на четверть больнее.', { tune: [{ ab: 'unlist', n: 1.25 }] }),
    f('lunch', 4, 'Обеденный перерыв', 'Приём идёт на треть дольше.', { tune: [{ ab: 'hush', dur: 1.33 }] }),
    f('copy', 8, 'Копия верна', 'Справку выдаёт почти вдвое чаще.', { tune: [{ ab: 'spravka', cd: 0.6 }] }),
    f('annex', 8, 'Приложение к списку', 'РГАМСО захватывает на четверть больше.', { tune: [{ ab: 'rgamso', radius: 1.25 }] }),
  ],
  pompo: [
    f('silver', 4, 'Серебряная ложка', 'Ложка на удачу действует на треть дольше.', { tune: [{ ab: 'charm', dur: 1.33 }] }),
    f('soup', 4, 'Тяжёлый черпак', 'Черпак бьёт на треть больнее.', { tune: [{ ab: 'ladle', n: 1.33 }] }),
    f('tails', 8, 'Крепкий фрак', 'Броня +4.', { stat: { armor: 4 } }),
    f('banquet', 8, 'Второй прибор', 'Полный прибор перезаряжается на треть быстрее.', { tune: [{ ab: 'tenspoons', cd: 0.67 }] }),
  ],
  liki: [
    f('door', 4, 'Дверь на замке', '«Не пущу» держит на треть дольше.', { tune: [{ ab: 'notpass', dur: 1.33 }] }),
    f('makeup', 4, 'Грим', 'Чужое лицо примеряет на треть чаще.', { tune: [{ ab: 'newface', cd: 0.67 }] }),
    f('family', 8, 'Семейный портрет', 'Лицо отходит надолго и ничего не стоит.', { tune: [{ ab: 'crowd', free: true, dur: 1.3 }] }),
    f('firm', 8, 'Твёрдое мнение', '«Мнение одно» держится на треть дольше.', { tune: [{ ab: 'opinion', dur: 1.33 }] }),
  ],
};
