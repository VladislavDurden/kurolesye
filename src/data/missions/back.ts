import type { Mission, MissionDef } from '../../sim/mission';
import type { Entity } from '../../sim/entity';
import { T } from '../../sim/grid';
import { Painter } from '../../sim/painter';
import { CALM, FOE, GAZE, HUMAN, WILD } from '../../sim/types';
import { hypot } from '../../sim/fmath';

type Pt = [number, number];
const STEP = 0.25;

const clear = (m: Mission, ax: number, ay: number, bx: number, by: number): boolean => {
  const n = Math.ceil(hypot(bx - ax, by - ay) / 0.4);
  for (let i = 1; i < n; i++) if (m.w.grid.at(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n) === T.rock) return false;
  return true;
};

export const gazing = (m: Mission, v: Entity, t: Entity): number => {
  const dx = t.x - v.x;
  const dy = t.y - v.y;
  const d = hypot(dx, dy);
  if (d > GAZE.r || m.w.concealed(t)) return 0;
  if (d > 0.5 && (dx * Math.sin(v.face) + dy * Math.cos(v.face)) / d < Math.cos(GAZE.half)) return 0;
  return clear(m, v.x, v.y, t.x, t.y) ? 1 - d / (GAZE.r * 1.6) : 0;
};

const drop = (m: Mission, e: Entity, x: number, y: number): void => {
  m.w.halt(e);
  e.x = e.px = e.homeX = x;
  e.y = e.py = e.homeY = y;
};

const leave = (m: Mission, tag: string, x: number, y: number, sec: number): void => {
  const us = m.w.tagged(tag);
  for (const e of us) {
    e.tag = 'bye';
    m.w.give(e, { t: 'move', x, y });
  }
  m.after(sec, () => us.forEach((e) => !e.dead && m.w.vanish(e)));
};

const WATCH: Pt[][] = [
  [[57, 37.5], [26, 38]],
  [[47.5, 22], [27, 22], [27, 27], [44, 27]],
  [[12, 30], [12, 19]],
  [[56, 8.5], [38, 9.5], [38, 16.5]],
];

export const k1: MissionDef = {
  id: 'k1', n: 21, front: 1, title: 'Девятый стол', place: 'Конторка Медного Града, первый этаж, ночь', theme: 'office', sides: ['city', 'wild'],
  brief: [
    'Объяснительная. Я, Скрепкин Тихон, батракан, девятый стол, объясняю следующее. Столов в Конторке восемь.',
    'Столы стоят по двое. Рядом с моим стоял десятый, за ним кто-то сидел и [клякса]. Сегодня там светлый прямоугольник на полу, и никто ничего не помнит. Я тоже, но мне тихо.',
    'По ночам ходит Куканоид. В глаза ему смотреть нельзя. Пишу на обороте, чистой бумаги ночью не выдают.',
  ],
  ink: ['вздыхал'],
  after: 'Бумага оказалась не совсем пустая: с другой стороны кто-то ведёт летопись и [клякса]. Попросил его не давить на перо.',
  side: { goal: 'Разбудите четырёх уснувших батраканов, пока их не нашёл обход: 0 из 4', gift: 'двое разбуженных попросятся с вами на выездную Конторку' },
  map() {
    const p = new Painter(80, 50, T.rock, 211);
    p.rect(4, 32, 20, 13, T.stone).rect(24, 36, 20, 4, T.stone).rect(44, 31, 16, 14, T.stone).rect(50, 18, 4, 13, T.stone);
    p.rect(24, 18, 22, 12, T.stone).rect(46, 20, 4, 4, T.stone).rect(10, 17, 4, 15, T.stone).rect(14, 21, 10, 4, T.stone);
    p.rect(4, 5, 18, 12, T.stone).rect(36, 8, 4, 10, T.stone).rect(36, 8, 8, 4, T.stone).rect(44, 4, 14, 10, T.stone);
    p.rect(58, 7, 6, 4, T.path).rect(63, 3, 14, 20, T.grass).rect(74, 3, 3, 20, T.tree).rect(63, 19, 14, 4, T.tree).rect(63, 3, 14, 2, T.tree).disc(73, 13, 1.2, T.tree, 0.2);
    p.rect(19, 40, 2, 2, T.path);
    for (const [x, y] of [[32, 36.6], [40, 39.2], [51, 35], [52, 25], [42, 23], [32, 28], [26, 23], [12.5, 22.5], [10.6, 28], [37, 13.5], [42, 10.5], [50, 6]] as Pt[]) p.disc(x, y, 1.3, T.dew, 0.2, [T.stone]);
    return p;
  },
  setup(m) {
    const { w } = m;
    m.begin(16, 40);
    w.night = true;
    w.players[HUMAN].report = undefined;
    const t = m.add('tihon', HUMAN, 17, 40.5, { passive: true });
    t.ranks.absent = 1;
    t.points = 0;
    const sleep: Pt[] = [];
    for (const [x, y] of [[7, 36], [8.6, 36], [12, 36], [13.6, 36], [7, 41], [8.6, 41], [12, 41], [13.6, 41]] as Pt[]) {
      m.add('stol', CALM, x, y, { safe: true });
      if (x === 12 && y === 36) sleep.push([x, y - 1.1]);
      else m.add('batrakan', CALM, x, y - 1.1, { passive: true, safe: true, tag: 'mate' });
    }
    m.add('stol', CALM, 17, 42, { safe: true });
    for (const [x, y] of [[57.5, 43.5], [26.5, 28.5], [19.5, 14.5]] as Pt[]) {
      m.add('stol', CALM, x, y, { safe: true });
      sleep.push([x, y - 1.1]);
    }
    for (const [x, y] of sleep) w.addBuff(m.add('batrakan', CALM, x, y, { passive: true, safe: true, tag: 'asleep' }), 'sleep', 9999);
    for (let i = 0; i < 6; i++) m.add('shkap', CALM, 46.5 + i * 2, 31.5, { safe: true });
    for (const [x, y] of [[4.5, 32.5], [5.5, 32.5], [22.5, 32.5], [4.5, 5.5], [6.5, 5.5], [8.5, 5.5], [34.5, 18.5], [35.5, 18.5], [45.5, 4.5]] as Pt[]) m.add('shkap', CALM, x, y, { safe: true });
    m.add('stol', CALM, 12.5, 9.5, { safe: true });
    m.add('alesya', CALM, 12.5, 8.2, { passive: true, safe: true, tag: 'alesya' });
    WATCH.forEach(([[x, y]], i) => m.add('kukanoid', CALM, x, y, { passive: true, safe: true, tag: `v${i}` }));
    m.add('koster', CALM, 69, 9);
    m.add('medal', CALM, 69, 7.2, { passive: true, safe: true, tag: 'plot' });
    m.add('klerk', CALM, 70.8, 9, { passive: true, safe: true, tag: 'plot', face: -1.5 });
    m.add('akaky', CALM, 71.2, 12.4, { passive: true, safe: true, tag: 'hat', face: 3.1 });
    m.add('litera', CALM, 44.5, 19);
    m.vars.seen = 0;
    m.vars.notes = 0;
    m.vars.max = 3;
    m.goal('shkap', 'Осмотрите шкапчик соседа в раздевалке на востоке');
    w.emit({ t: 'ping', x: 56, y: 33 });
    m.after(0.5, () => m.talk([
      ['tihon', 'Девятый стол, ночная смена. Рядом стоял десятый. Теперь стоит место.'],
      ['batrakan', 'Какой десятый? Нас тут восемь. Вас, кстати, тоже нет, но вы сидите, не стесняйтесь.'],
      ['tihon', 'Куканоид видит только перед собой. В бумажных завалах меня не видно, а клавиша E вычёркивает меня из ведомости на несколько секунд.'],
    ]));
  },
  triggers: [
    ['first', (m) => m.w.list.some((v) => v.has('gazer') && m.hero('tihon') && hypot(v.x - m.hero('tihon')!.x, v.y - m.hero('tihon')!.y) < 9), (m) => m.talk([['tihon', 'Куканоид один. Просто он сразу в каждом коридоре.'], ['artem', 'Кто там шуршит на обороте?']])],
    ['shkap', (m) => m.within(56, 34, 2.4, 'tihon'), (m) => {
      m.done('shkap');
      m.goal('kvadr', 'Отнесите находку в отдел квадров, на северо-запад');
      m.w.emit({ t: 'ping', x: 12.5, y: 11 });
      m.talk([
        ['tihon', 'Кружка. Два мякиша, один надкушен за меня. Ложка без имени. И личное дело.'],
        ['tihon', 'Имя замазано. Видно, что короткое: четыре буквы, последняя «а».'],
        ['tihon', 'Отнесу в отдел квадров. Там всё про всех знают, а про нас двоих забыли.'],
      ]);
    }],
    ['kvadr', (m) => m.was('shkap') && m.within(12.5, 11, 2.6, 'tihon'), (m) => {
      m.done('kvadr');
      m.talk([
        ['alesya', 'Голубчик, заходи, садись, рассказывай. Кого потерял, зачем нашёл?'],
        ['tihon', 'Соседа. Десятый стол.'],
        ['alesya', 'Десятого стола не было, солнышко. И девятого нет. Я список сама составляла, с любовью.'],
      ]);
      m.after(11, () => m.ask('alesya', 'alesya', 'Папочку оставь, она лишняя. Ещё вопросы у тебя есть, голубчик?', ['Спросить, где сидят те, кого нет', 'Извиниться и сказать, что ошибся дверью']));
    }],
    ['gate', (m) => m.was('kvadr') && m.within(61, 9, 2.4, 'tihon'), (m) => {
      m.done('out');
      m.vars.safe = 1;
      const t = m.hero('tihon');
      if (t) m.w.move([t.id], 65.5, 9.5, false);
      m.w.emit({ t: 'look', x: 68, y: 10 });
      m.talk([
        ['tihon', 'Улица. У нас про неё говорили, что она есть.'],
        ['medal', 'Зелёный в мешке. Сверху пыльцы, чтобы не услышали.'],
        ['klerk', 'Кому приказано отвозить?'],
        ['medal', 'Птозный Эдгар возьмёт. Он везёт муку.'],
        ['tihon', 'В росе бы не расслышал. Но я стоял на сухом, нам ноги мочить не положено.'],
        ['tihon', 'В кустах мокнет красная шляпа в белый горошек. Думает, что её не видно.'],
        ['artem', 'Погодите. У меня в этом месте закрашено. Повторите помедленнее.'],
      ]);
      m.after(36, () => m.win('Соседа не нашёл. Зато узнал, что ведомость врёт, а на улице кого-то везут в мешке.'));
    }],
  ],
  choose(m, id, pick) {
    if (id !== 'alesya') return;
    m.goal('out', 'Выйдите через проходную на северо-востоке');
    m.w.emit({ t: 'ping', x: 57, y: 9 });
    m.flags.alesya = pick === 0 ? 'asked' : 'quiet';
    if (pick === 0) {
      m.talk([['alesya', 'Где раньше, голубчик. Там всё, чего нет. Зря спросил, я ведь теперь тебя запомню.'], ['tihon', 'Куканоиды пошли быстрее. Видимо, она и им сказала ласково.']]);
      for (const v of m.w.list) if (v.has('gazer')) m.w.addBuff(v, 'haste', 45);
    } else {
      m.vars.max = 4;
      m.talk([['alesya', 'Умница. Вот тебе записочка, Куканоид один раз сделает вид, что не заметил.'], ['tihon', 'Я сказал неправду в отделе квадров. Сосед бы вздохнул.']]);
    }
  },
  tick(m) {
    const { w } = m;
    const t = m.hero('tihon');
    if (!t) return m.lose('Тихона больше нигде не числится.');
    WATCH.forEach((pts, i) => w.tagged(`v${i}`).forEach((v) => m.patrol(v, pts)));
    for (const e of w.tagged('asleep'))
      if (hypot(e.x - t.x, e.y - t.y) < 2.3) {
        e.tag = 'awake';
        e.buffs = [];
        const n = w.tagged('awake').length;
        m.say('batrakan', ['Я не спал. Я считал с закрытыми глазами.', 'А? Подшито! Всё подшито!', 'Мне снился выходной. Что это такое, вы не знаете?', 'Спасибо, девятый. Я вас не вспомню, но буду благодарен.'][n - 1]);
        m.goal('side', `Разбудите четырёх уснувших батраканов, пока их не нашёл обход: ${n} из 4`);
        if (n >= 4) m.sideDone();
      }
    if (m.vars.safe) {
      m.meter = null;
      return;
    }
    let k = 0;
    for (const v of w.list) if (!v.dead && v.has('gazer')) k = Math.max(k, gazing(m, v, t));
    m.vars.seen = Math.max(0, Math.min(100, m.vars.seen + (k ? 6 + k * 15 : -5)));
    m.meter = { name: `Замечен. Замечаний ${m.vars.notes} из ${m.vars.max}`, value: m.vars.seen, max: 100 };
    if (m.vars.seen < 100) return;
    m.vars.seen = 0;
    m.vars.notes++;
    if (m.vars.notes >= m.vars.max) return m.lose('Куканоид посмотрел Тихону в глаза и взял его под локоть. Стол девятый признан лишним.');
    drop(m, t, 17, 40.5);
    w.emit({ t: 'look', x: 17, y: 40 });
    w.msg(HUMAN, `Замечание ${m.vars.notes} из ${m.vars.max}. Тихона отвели к столу`, true);
    m.say('kukanoid', ['Место. Девятое.', 'Снова. Девятое.', 'Ещё раз, и без места.'][m.vars.notes - 1]);
  },
};

interface Guest {
  ids: string[];
  who: string;
  text: string;
  options: [string, string];
}

const DESK: Pt = [30, 13.5];
const GUESTS: Guest[] = [
  { ids: ['kazimir'], who: 'kazimir', text: 'Мне бы справку, что я ничего не крал. Можно без даты, я её потом поставлю.', options: ['Выдать справку: 20 кукичей пошлины спишем на Контору', 'Отказать: основания нет'] },
  { ids: ['gribnik', 'gribnik'], who: 'gribnik', text: 'Мы из рощи, в засаде сидим. По летописи первый караван пойдёт севером. Третий день сидим. Он вообще бывает?', options: ['Сказать правду: здесь никто не ездит', 'Промолчать и взять 60 кукичей за место в засаде'] },
  { ids: ['edgar'], who: 'edgar', text: 'Разрешение на муку. Я везу южной дорогой, север, говорят, занят ожиданием. Мешок свежий, местами шевелится.', options: ['Развязать мешок и посмотреть', 'Поставить штамп не глядя: 60 кукичей'] },
  { ids: ['batrakan'], who: 'batrakan', text: 'Я уволился. То есть вышел на обед и не вернулся. Возьмите меня куда-нибудь, где я числюсь.', options: ['Взять к себе', 'Отправить обратно: Град платит 50 кукичей за возврат'] },
  { ids: ['medal'], who: 'medal', text: 'Накладная на груз. Пиши: «груша, одна штука». Чего смотришь? Груша. Она дышит, потому что спелая.', options: ['Спросить, почему у груши есть глаз', 'Написать «груша»: 80 кукичей за понимание'] },
];

export const k2: MissionDef = {
  id: 'k2', n: 22, front: 4, title: 'Приёмный день', place: 'Северная дорога, выездная Конторка', theme: 'forest', sides: ['city', 'city'], sky: { at: 10, day: 170, dark: 80 },
  brief: [
    'Журнал посетителей. Начат на северной дороге. Окно одно, стульев нет.',
    'Утром на столе лежала записюлька от Хозяина. В ней одно слово: «Искать». Что искать, не уточнено. Начальником выездной Конторки назначили меня: [клякса].',
    'Принять надо шестерых. В конце обещали проверяющего. Бобыли в очередь не встают.',
  ],
  ink: ['меня нет в ведомости, значит, и платить не надо'],
  after: 'Шестеро приняты, двое соврали, один дышал в мешке. Накладную на грушу выписал я. Теперь она [клякса] и пошла по инстанциям.',
  side: { goal: 'Верните печать: её унёс матёрый бобыль на юго-восток', gift: 'печать отопрёт короткий ход в подвале Конторки' },
  map() {
    const p = new Painter(74, 62, T.grass, 223);
    p.border(3, T.tree).scatter(T.tree, 28, 1, 2.3, [[21, 24, 14], [56, 47, 11], [34, 40, 5]]);
    p.grove([[40, 20], [44, 28]], 2.2).grove([[22, 46], [27, 54]], 2.2).ridge([[36, 30], [44, 36]], 1.2).ridge([[56, 22], [66, 25]], 1.3).pocket(8, 42, 1.7);
    p.road([[73, 12], [52, 13], [30, 12], [0, 13]], 1.7, T.path, [T.grass, T.tree, T.rock]).road([[24, 28], [34, 40], [56, 47]], 1.3, T.path, [T.grass, T.tree, T.rock]).road([[8, 58], [14, 44], [20, 32]], 1.3, T.path, [T.grass, T.tree, T.rock]);
    p.disc(56, 47, 5, T.grass).disc(62, 52, 2.2, T.mud).hill([[59, 48.5, 9]], [[[52, 45], [47, 43], 2.2]]);
    return p;
  },
  setup(m) {
    const { w } = m;
    m.begin(22, 22);
    w.players[HUMAN].kuk = 260;
    w.players[HUMAN].eda = 80;
    w.players[HUMAN].les = 80;
    m.add('kontorka', HUMAN, 19, 22);
    m.add('okno', HUMAN, 31, 16);
    m.add('stolovaya', HUMAN, 11, 18);
    m.add('yablonya', CALM, 9, 25);
    m.add('yablonya', CALM, 15, 33);
    m.add('polyana', CALM, 8, 31);
    m.add('yablonya', CALM, 8, 42);
    w.herd('gus', 20, 33, 3);
    w.herd('ovca', 30, 27, 3);
    w.herd('kaban', 32, 50, 1);
    const crew = 5 + (m.gift('k1') ? 2 : 0);
    for (let i = 0; i < crew; i++) {
      const b = m.add('batrakan', HUMAN, 13 + i * 0.9, 27);
      if (i < 2) w.sit(b);
      else w.autoGather(b);
    }
    const t = m.add('tihon', HUMAN, 27, 19);
    m.level(t, 2);
    w.learn(t, 'clip');
    w.learn(t, 'absent');
    m.group(['klerk', 'klerk', 'klerk', 'bankir'], HUMAN, 27, 23);
    m.add('bobylb', WILD, 56, 46, { tag: 'thief', maxHp: 420, hp: 420 });
    m.group(['bobyl', 'bobyl', 'bobyl'], WILD, 54, 48);
    m.add('litera', CALM, 60, 45);
    w.players[HUMAN].report!.at = 20 * 150;
    w.players[HUMAN].report!.need = 70;
    m.vars.g = 0;
    m.vars.at = 25;
    m.vars.wave = 0;
    m.goal('queue', 'Примите шестерых посетителей: 0 из 6');
    m.goal('rep', 'Закройте два месяца: 0 из 2');
    m.after(0.5, () => m.talk([
      ['hozyain', 'Искать.'],
      ['tihon', 'Записюлька от Хозяина. Одно слово, и то без подписи. Будем искать, пока не скажут перестать.'],
      ...(m.gift('k1') ? ([['batrakan', 'Мы с вами. Вы нас разбудили, а обратно уснуть не вышло.']] as [string, string][]) : []),
      ['tihon', 'Посетителей принимаю сам, к окну они подходят по дороге. Батраканов за столы, хотя бы троих: норма на выезде выше, а месяц такой же короткий.'],
    ]));
  },
  triggers: [
    ['road', (m) => m.time > 14, (m) => m.talk([['artem', 'На обороте! Вы что, сидите на моей северной дороге?'], ['tihon', 'Дорога казённая. И пустая.'], ['artem', 'Как пустая? Я по ней караван пустил.']])],
    ['stamp', (m) => !m.w.tagged('thief').some((e) => !e.kok), (m) => {
      m.sideDone();
      m.say('tihon', 'Печать была у него за пазухой. Он ею чесался.');
    }],
    ['warn', (m) => m.vars.g === 5, (m) => {
      m.goal('desks', 'Посадите за столы четырёх батраканов до прихода Куканоида');
      m.talk([['tihon', 'Последним идёт Куканоид. Он считает головы за столами. Нужно четыре, остальных он уводит.']]);
    }],
    ['rep', (m) => m.w.players[HUMAN].report!.ok >= 2, (m) => {
      m.done('rep');
      m.say('dusya', 'Выездная, два месяца закрыты. Кукиши высылаю, зубами проверены заранее.');
    }],
    ['queue', (m) => m.vars.g >= 6, (m) => {
      m.goal('queue', 'Примите шестерых посетителей: 6 из 6');
      m.done('queue');
    }],
    ['end', (m) => m.was('rep') && m.was('queue'), (m) => {
      m.talk([['hozyain', 'Вниз.'], ['tihon', 'Вторая записюлька. Почерк тот же. Он мне что-то напоминает.']]);
      m.after(10, () => m.win('Приём окончен. Искать велено внизу, а внизу у нас только подвал.'));
    }],
  ],
  choose(m, id, pick) {
    const p = m.w.players[HUMAN];
    const take = (n: number): number => Math.min(p.kuk, n);
    const yes = pick === 0;
    const t = m.hero('tihon');
    if (id === 'g0') {
      if (yes) {
        p.kuk -= take(20);
        m.talk([['kazimir', 'Вот спасибо. За это скажу: у бобылей на юго-востоке блестит свинцовая буква. Не моя, клянусь справкой.']]);
        m.w.emit({ t: 'ping', x: 60, y: 45 });
      } else {
        p.kuk -= take(40);
        m.talk([['kazimir', 'Понимаю. Порядок есть порядок.'], ['klerk', 'В кассе не хватает сорока кукичей. И бланка справки.']]);
      }
    }
    if (id === 'g1') {
      m.flags.north = yes ? 'told' : 'silent';
      if (yes) {
        m.pairOf('patsanoid', 'patsanoid', HUMAN, 32, 18);
        m.talk([['gribnik', 'Никто? А в летописи написано.'], ['tihon', 'Написано с той стороны. С этой видно дорогу.'], ['gribnik', 'Тогда оставим вам пару. Они всё равно уже отсидели ноги.']]);
      } else {
        p.kuk += 60;
        m.talk([['gribnik', 'Ладно, посидим ещё. Летопись врать не станет.'], ['artem', 'Вот! Хоть кто-то читает внимательно.']]);
      }
    }
    if (id === 'g2') {
      m.flags.sack = yes ? 'seen' : 'blind';
      if (yes) {
        if (t) m.w.gainXp(t, 90);
        m.talk([['tihon', 'Из мешка на меня посмотрели. Зелёное, один глаз сонный. Я извинился и завязал.'], ['edgar', 'Вот видите, мука. Хорошего помола, раз смотрит.']]);
      } else {
        p.kuk += 60;
        m.talk([['edgar', 'Люблю, когда быстро. Снизу вы, кстати, выглядите начальником.']]);
      }
    }
    if (id === 'g3') {
      m.flags.runaway = yes;
      if (yes) {
        const b = m.add('batrakan', HUMAN, DESK[0] - 1, DESK[1] + 1);
        m.w.autoGather(b);
        m.talk([['batrakan', 'А в ведомость впишете?'], ['tihon', 'Меня самого там нет. Садитесь рядом.']]);
      } else {
        p.kuk += 50;
        m.talk([['batrakan', 'Значит, обед кончился.'], ['tihon', 'Пятьдесят кукичей. Пересчитал дважды, легче не стало.']]);
      }
    }
    if (id === 'g4') {
      m.flags.pear = yes ? 'asked' : 'wrote';
      if (yes) {
        m.talk([['medal', 'Любопытный. Любопытных у нас вычёркивают. Накладную я сам напишу, ручку дай.'], ['medal', 'Ребята, у окна очередь без очереди. Наведите порядок.']]);
        m.raid(['klerk', 'klerk', 'klerk', 'auditor'], FOE, 66, 13, 28, 18, { tag: 'sverka' });
      } else {
        p.kuk += 80;
        m.talk([['tihon', 'Написал: «груша, одна штука». Рука не дрогнула, она у меня казённая.'], ['medal', 'Заказчик доволен. Заказчик вообще любит, когда пишут с ошибкой.']]);
      }
    }
    leave(m, 'guest', 70, 12.5, 22);
    m.vars.g++;
    m.vars.at = m.time + 34;
  },
  tick(m) {
    const { w } = m;
    const hall = w.first(HUMAN, 'kontorka');
    if (!hall) return m.lose('Выездную Конторку разобрали на дрова. Бобыли греются отчётами.');
    const r = w.players[HUMAN].report!;
    if (!m.was('rep') && r.n - r.ok >= 2) return m.lose('Два месяца не закрыты. Выездная Конторка признана невыездной.');
    if (r.n > 0) r.need = Math.max(r.need, 90);
    if (!m.was('rep')) m.goal('rep', `Закройте два месяца: ${Math.min(2, r.ok)} из 2`);
    if (!m.was('queue')) m.goal('queue', `Примите шестерых посетителей: ${Math.min(6, m.vars.g)} из 6`);
    const bites = [85, 165, 245, 330, 420, 520];
    if (m.vars.wave < bites.length && m.time > bites[m.vars.wave] && !m.was('end')) {
      const n = m.vars.wave++;
      const from: Pt = n % 2 ? [58, 40] : [9, 56];
      const ids = [...Array<string>(2 + n + (w.diff > 1 ? 1 : 0)).fill('bobyl'), ...Array<string>(Math.floor(n / 2)).fill('bobylb')];
      m.raid(ids, WILD, from[0], from[1], 21, 26);
      w.emit({ t: 'ping', x: from[0], y: from[1] });
      if (n === 0) m.say('klerk', 'Бобыли идут без записи. Выдать им талон или отпор?');
    }
    if (m.vars.g > 5) return;
    const us = w.tagged('guest');
    if (!us.length) {
      if (m.time < m.vars.at || (m.vars.g === 5 && m.time < m.vars.at + 12)) return;
      const ids = GUESTS[m.vars.g]?.ids ?? ['kukanoid'];
      for (const e of m.group(ids, CALM, 69, 12.5, { passive: true, safe: true, tag: 'guest' })) {
        if (e.def.id === 'edgar') w.addBuff(e, 'hands', 60);
        if (e.def.id === 'kukanoid') w.addBuff(e, 'haste', 90);
        w.give(e, { t: 'move', x: m.vars.g === 5 ? 24 : DESK[0] + (e.x - 69), y: m.vars.g === 5 ? 26 : DESK[1] });
      }
      w.msg(HUMAN, m.vars.g === 5 ? 'Идёт Куканоид' : 'К окну идёт посетитель');
      return;
    }
    const e = us[0];
    if (m.vars.g === 5) {
      if (hypot(e.x - 24, e.y - 26) > 1.6) return;
      const n = w.staff(hall).length;
      if (n >= 4) {
        m.done('desks');
        m.talk([['kukanoid', 'Сидят.'], ['tihon', 'Это высшая оценка. Выше только «сидели».']]);
      } else {
        m.fail('desks');
        const idle = w.mine(HUMAN, 'batrakan').filter((b) => b.orders[0]?.t !== 'paper').slice(0, 2);
        for (const b of idle) {
          b.owner = CALM;
          b.safe = b.passive = true;
          b.tag = 'led';
        }
        leave(m, 'led', 70, 12.5, 24);
        m.talk([['kukanoid', 'Стоят. Лишние.'], ['tihon', 'Двоих увёл под локоть. Они даже не обернулись, им неудобно было.']]);
      }
      leave(m, 'guest', 70, 12.5, 24);
      m.vars.g++;
      return;
    }
    if (hypot(e.x - DESK[0], e.y - DESK[1]) > 2) return;
    const g = GUESTS[m.vars.g];
    m.ask(`g${m.vars.g}`, g.who, g.text, g.options);
  },
};

const ROOMS: [x: number, y: number, r: number, deb: number, kred: number][] = [[26, 50, 6, 2, 2], [12, 34, 6, 3, 2], [34, 30, 7, 3, 3], [56, 50, 6, 2, 4], [52, 29, 5, 3, 3]];
const LOST: Pt[] = [[9, 31], [59, 53], [54, 26]];
const STAIRS: Pt = [69, 17];

const ghosts = (m: Mission, deb: number, kred: number, x: number, y: number): Entity[] => {
  m.vars.deb = (m.vars.deb ?? 0) + deb;
  m.vars.kred = (m.vars.kred ?? 0) + kred;
  return m.group([...Array<string>(deb).fill('debik'), ...Array<string>(kred).fill('kredik')], WILD, x, y);
};
const gone = (m: Mission, id: 'debik' | 'kredik'): number => (id === 'debik' ? m.vars.deb : m.vars.kred) - m.w.list.filter((e) => !e.dead && e.def.id === id).length;

export const k3: MissionDef = {
  id: 'k3', n: 23, front: 6, title: 'Слоповина', place: 'Подвал Конторки, во время осады', theme: 'cave', sides: ['city', 'wild'],
  brief: [
    'Акт осмотра подвала. Под Конторкой лежит Слоповина. Туда спускают всё, что [клякса], и тех, кто за этим ходил.',
    'Дебиков и кредиков убавлять поровну. Это не примета, это бухгалтерия.',
    'Наверху сегодня шумно. Говорят, пришли посетители с грибами. Принять их некому, начальство обедает. Пока потолок держится, осматриваю.',
  ],
  ink: ['стыдно выбросить и страшно хранить'],
  after: 'Конторки больше нет, есть вид на небо. На полу лежит третья записюлька: «Обратно». На каждом вычеркнутом деле одна и та же печать, и она [клякса].',
  side: { goal: 'Выведите троих забытых батраканов: найдено 0 из 3', gift: 'забытые батраканы помогут вам на развалинах Града' },
  map() {
    const p = new Painter(78, 64, T.rock, 227);
    p.disc(9, 54, 5.5, T.stone).disc(14, 13, 5.5, T.stone).disc(62, 13, 8, T.stone);
    for (const [x, y, r] of ROOMS) p.disc(x, y, r, T.stone);
    const go = (...pts: Pt[]) => p.road(pts, 1.9, T.stone, undefined, 0.3);
    go([9, 54], [26, 50]);
    go([26, 50], [18, 43], [12, 34]);
    go([12, 34], [11, 24], [14, 13]);
    go([14, 13], [27, 17], [34, 30]);
    go([26, 50], [56, 50]);
    go([56, 50], [57, 40], [52, 29]);
    go([34, 30], [52, 29]);
    go([52, 29], [56, 21], [62, 13]);
    p.rect(29, 34, 2, 12, T.path);
    p.road([[62, 13], STAIRS], 2, T.path, undefined, 0.2);
    for (const [x, y] of [[22, 48], [31, 27], [38, 33], [52, 52]] as Pt[]) p.disc(x, y, 1.2, T.mud, 0.2, [T.stone]);
    return p;
  },
  setup(m) {
    const { w } = m;
    m.begin(9, 54);
    w.players[HUMAN].report = undefined;
    w.players[HUMAN].kuk = 150;
    const t = m.add('tihon', HUMAN, 10, 53);
    m.level(t, 3);
    for (const a of ['clip', 'folder', 'absent']) w.learn(t, a);
    m.group(['klerk', 'klerk', 'klerk', 'klerk', 'klerk', 'bankir', 'bankir', 'auditor'], HUMAN, 8, 55);
    for (const [x, y, , d, k] of ROOMS) ghosts(m, d, k, x, y);
    for (const [x, y] of LOST) w.addBuff(m.add('batrakan', CALM, x, y, { passive: true, safe: true, tag: 'lost' }), 'sleep', 9999);
    for (const [x, y] of [[31, 24.5], [33, 24.5], [35, 24.5], [37, 24.5], [40, 28], [40, 32]] as Pt[]) m.add('shkap', CALM, x, y, { safe: true });
    m.add('tolik', CALM, 13, 9.5, { safe: true, passive: true });
    m.add('vorota', CALM, 30, 40, { safe: true, tag: 'gate' });
    m.add('dver', CALM, 62, 6.5, { safe: true });
    m.add('bigdebik', WILD, 59, 11, { tag: 'bigdebik', passive: true });
    m.add('bigkredik', WILD, 65, 11, { tag: 'bigkredik', passive: true });
    m.add('litera', CALM, 58, 47);
    m.vars.left = [660, 560, 480][w.diff] - (m.gift('m5') ? 40 : 0);
    m.vars.total = m.vars.left;
    m.vars.rock = 50;
    m.vars.bal = 0;
    m.goal('arch', 'Найдите архив вычеркнутых, посередине подвала');
    m.goal('even', 'Убавляйте поровну: дебиков 0, кредиков 0', true);
    w.emit({ t: 'ping', x: 34, y: 30 });
    m.after(0.5, () => m.talk([
      ['tihon', 'Подвал. По документам его нет, поэтому здесь не убирают.'],
      ['klerk', 'Наверху гремит. Это ремонт?'],
      ['tihon', 'Это роща. Ремонт гремел бы только по будням.'],
      ['tihon', 'Серые дебики нагоняют тоску, рыжие кредики тревогу. Перекосим на три, и придёт проверка.'],
    ]));
    if (m.gift('m5')) m.after(20, () => m.say('klerk', 'Охрану наверху сократили: отчёты были слишком хорошие. Потолок, значит, простоит меньше.'));
    if (m.gift('k2')) m.after(26, () => m.say('tihon', 'Печать при мне. На решётке к северу от первого зала как раз сургуч.'));
  },
  triggers: [
    ['up1', (m) => m.vars.total - m.vars.left > 45, (m) => m.talk([['fantas', 'Почтеннейшая публика, просим в ворота!'], ['klerk', 'Посетители ломают здание. Выдайте им талон.'], ['tihon', 'Это сверху. Слышно всё, жалко, что не видно.']])],
    ['up2', (m) => m.vars.total - m.vars.left > 150, (m) => m.talk([['krivin', 'Роща у ворот, а суп на столе. Расставьте приоритеты.'], ['tihon', 'Кривин. Он ещё обедает. Значит, время есть.']])],
    ['up3', (m) => m.vars.left < 150, (m) => m.talk([['klerk', 'Наверху говорят, трещина дошла до второго этажа.'], ['artem', 'Осада, по моим сведениям, скоро закончится. Я бы на вашем месте не дочитывал.']])],
    ['seal', (m) => m.gift('k2') && m.within(30, 45, 3.6), (m) => {
      m.w.tagged('gate').forEach((e) => m.w.vanish(e));
      m.say('tihon', 'Приложил печать. Решётка открылась сама и даже извинилась.');
    }],
    ['nokey', (m) => !m.gift('k2') && m.within(30, 45, 3.6), (m) => m.say('tihon', 'Решётка опечатана. Печать осталась у бобыля. Пойдём в обход.')],
    ['tolik', (m) => m.within(14, 13, 4), (m) => {
      m.say('tihon', 'Котельная. Здесь живёт Толик. Это всё, что про него известно.');
      m.after(4, () => m.ask('tolik', 'tolik', 'Тепло есть. Мякиша нет. Давно.', ['Отдать мякиш соседа', 'Сказать, что мякиша нет']));
    }],
    ['arch', (m) => m.within(34, 27, 3.2, 'tihon'), (m) => {
      m.done('arch');
      m.goal('door', 'Дойдите до старой двери на северо-востоке');
      m.w.emit({ t: 'ping', x: 62, y: 10 });
      m.talk([
        ['tihon', 'Личные дела. Вычеркнутых больше, чем нас. Нас восемь, а их целая стена.'],
        ['tihon', 'На каждом одна печать. Буквы казённые, слово не читается. Если смотреть на просвет, кажется, что это чьё-то имя.'],
        ['artem', 'Не смотрите на просвет. С моей стороны от этого пятна.'],
        ['tihon', 'Дело соседа лежит тут же. Пустое. Осталась только обложка и вздох.'],
      ]);
    }],
    ['hall', (m) => m.within(62, 14, 7.5), (m) => {
      for (const id of ['bigdebik', 'bigkredik']) for (const e of m.w.tagged(id)) e.passive = false;
      m.goal('big', 'Уложите Большого Дебика и Большого Кредика вместе: с разницей не больше 15 секунд');
      m.talk([['bigdebik', 'Всё равно никто не придёт. А, пришли. Всё равно.'], ['bigkredik', 'Вы опоздали! Или рано! Одно из двух, и оба плохо!'], ['tihon', 'Если один упадёт без другого, баланс его поднимет. Валим вместе.']]);
    }],
    ['big', (m) => m.was('hall') && !m.w.tagged('bigdebik').length && !m.w.tagged('bigkredik').length, (m) => {
      m.done('big');
      m.done('door');
      m.vars.hold = 1;
      m.vars.left = Math.max(m.vars.left, 75);
      const d = m.add('medal', CALM, 56, 20, { passive: true, safe: true, tag: 'guest' });
      const v = m.add('vtoroy', CALM, 55, 21, { passive: true, safe: true, tag: 'guest' });
      m.w.give(d, { t: 'move', x: 61.5, y: 9.5 });
      m.w.give(v, { t: 'move', x: 63, y: 9.5 });
      m.talk([['tihon', 'Сошлось. Впервые в жизни вижу ноль.'], ['medal', 'С дороги. У меня груша.'], ['tihon', 'Я выписывал на неё накладную. Груша идёт сама и держится за стену.']]);
      m.after(14, () => m.ask('clip', 'medal', 'Наверху всё рушится, а ты тут с папкой. Отойди от двери, там место для тех, кто без пары.', ['Дать зелёному скрепку, чтобы было за что держаться', 'Молча отойти от двери']));
    }],
    ['fall', (m) => !!m.vars.fall, (m) => {
      m.goal('stairs', 'Выведите Тихона по лестнице на востоке');
      m.w.emit({ t: 'ping', x: STAIRS[0], y: STAIRS[1] });
      m.w.emit({ t: 'fall', def: 'kontorka', owner: CALM, x: 62, y: 13 });
      m.talk([['klerk', 'Посетители вошли. Потолок вышел.'], ['tihon', 'Наверх, все. Кто не числится, тоже.']]);
    }],
    ['up', (m) => m.was('fall') && m.within(STAIRS[0], STAIRS[1], 2.6, 'tihon'), (m) => {
      m.done('stairs');
      m.vars.out = 1;
      if (m.vars.found >= 3 && m.w.tagged('saved').length >= 3) m.sideDone();
      else m.sideFail();
      const f = m.flags;
      m.talk([
        ['tihon', 'Небо. Его тут раньше держал второй этаж.'],
        f.kazna === 'self' ? ['gribnik', 'Казна теперь наша, тяжёлая. Вы местный? Подержите дверь. А, двери нет.'] : ['fantas', 'Посторонитесь, почтеннейший в пыли. Выносим казну. Слон расписался.'],
        f.arepych === 'hunter' ? ['arepych', 'Бобыль? Нет. Жаль. А причёсан аккуратно, кто мастер?'] : ['arepych', 'Простите, Мариинский театр в какую сторону? Я вышел в антракте.'],
        f.t_m6 ? ['batrakan', 'Получки не было. Мы втроём уходим в рощу, там, говорят, мякиш растёт.'] : ['batrakan', 'Вместо получки дали обещания. А шкапчик, чтобы их хранить, сгорел.'],
        f.t_m6 ? ['tihon', 'Идите. Я вас не видел. Меня тут и самого не видели.'] : ['tihon', 'Несите ко мне в папку. Она пустая и, кажется, надолго.'],
      ]);
      m.after(30, () => m.win('Конторка упала, подвал остался. За старой дверью что-то скрипит, будто там двигают столы.'));
    }],
  ],
  choose(m, id, pick) {
    if (id === 'tolik') {
      m.flags.tolik = pick === 0 ? 'fed' : 'lied';
      const us = m.w.mine(HUMAN).filter((e) => e.isUnit);
      for (const e of us) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * (pick === 0 ? 1 : 0.3));
      if (pick === 0) {
        m.vars.left += 45;
        m.vars.total += 45;
        m.talk([['tolik', 'Мягко.'], ['tihon', 'Он чем-то стукнул, и стало тепло. Потолок, кажется, тоже передумал падать. Минуты на полторы меньше, чем на две.']]);
      } else m.talk([['tolik', 'Пахнет.'], ['tihon', 'Он знает, что есть. Мы погрелись и ушли быстро.']]);
    }
    if (id === 'clip') {
      m.flags.clip = pick === 0;
      m.talk(pick === 0
        ? [['vtoroy', 'Холодная. Гладкая. Спасибо.'], ['medal', 'Что ты ему сунул? Скрепку? Она одна. Ладно, пусть, там все по одному.']]
        : [['medal', 'Вот и правильно. Стой, где не стоял.'], ['tihon', 'Я отошёл. Я всю жизнь очень хорошо отхожу.']]);
      m.after(5, () => {
        for (const e of m.w.tagged('guest')) m.w.give(e, { t: 'move', x: 62, y: 8.2 });
      });
      m.after(9, () => {
        for (const e of m.w.tagged('guest')) m.w.vanish(e);
        m.say('tihon', 'Дверь закрылась. С той стороны у неё ручки нет, я заметил.');
      });
      m.after(14, () => {
        m.vars.fall = 1;
        m.vars.hold = 0;
        m.vars.left = m.vars.total = 60;
      });
    }
  },
  tick(m) {
    const { w } = m;
    const t = m.hero('tihon');
    if (m.vars.out) {
      m.meter = null;
      return;
    }
    if (!t) return m.lose('Тихон остался в подвале. Акт осмотра подписать некому.');
    if (!m.vars.hold) m.vars.left -= STEP;
    m.meter = { name: m.vars.fall ? 'Потолок падает' : 'Наверху держатся', value: m.vars.left, max: m.vars.total, low: true };
    if (m.vars.left <= 0) return m.lose('Конторка обрушилась в собственный подвал. Осмотр прекращён ввиду отсутствия.');
    m.vars.found ??= 0;
    for (const e of w.tagged('lost'))
      if (w.mine(HUMAN).some((u) => u.isUnit && hypot(u.x - e.x, u.y - e.y) < 2.4)) {
        e.tag = 'saved';
        e.buffs = [];
        e.owner = HUMAN;
        e.safe = false;
        m.vars.found++;
        w.give(e, { t: 'follow', id: t.id });
        for (const u of w.mine(HUMAN)) if (u.isUnit) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.35);
        w.msg(HUMAN, 'Забытый делится мякишем: отряд подлечился');
        m.say('batrakan', ['Я за скрепками спустился. Какой сейчас год? А, тот же.', 'Меня забыли в инвентаризацию. Я так и стоял, инвентарный.', 'Обед ещё не кончился? Тогда я успел.'][m.vars.found - 1]);
        m.goal('side', `Выведите троих забытых батраканов: найдено ${m.vars.found} из 3`);
      }
    if (m.vars.found > 0 && m.side === 'open' && w.tagged('saved').length < m.vars.found) m.sideFail();
    const d = gone(m, 'debik');
    const k = gone(m, 'kredik');
    m.goal('even', `Убавляйте поровну: дебиков ${d}, кредиков ${k}`);
    if (Math.abs(d - k - m.vars.bal) >= 3) {
      m.vars.bal = d - k;
      const [x, y] = [[2, 0], [-2, 0], [0, 2], [0, -2], [0, 0]].map(([a, b]) => [t.x + a, t.y + b]).find(([a, b]) => w.grid.walk(a, b))!;
      ghosts(m, d > k ? 0 : 2, d > k ? 2 : 0, x, y);
      w.msg(HUMAN, 'Баланс не сошёлся: пришла проверка', true);
      if (!m.vars.audit) m.say('tihon', d > k ? 'Тоски убыло, тревоги прибыло. Я же говорил, поровну.' : 'Тревоги убыло, тоски прибыло. Я же говорил, поровну.');
      m.vars.audit = 1;
    }
    if (m.was('hall') && !m.was('big'))
      for (const [id, mate] of [['bigdebik', 'bigkredik'], ['bigkredik', 'bigdebik']]) {
        const key = `at_${id}`;
        if (w.tagged(id).length || !w.tagged(mate).length) {
          m.vars[key] = 0;
          continue;
        }
        m.vars[key] ||= m.time;
        if (m.time - m.vars[key] < 15) continue;
        const e = m.add(id, WILD, id === 'bigdebik' ? 59 : 65, 11, { tag: id });
        e.hp = e.maxHp * 0.45;
        w.msg(HUMAN, `${e.def.name} поднялся: баланс требует пары`, true);
      }
    m.vars.rock -= STEP;
    if (m.vars.rock <= 0 && !m.vars.hold) {
      m.vars.rock = m.vars.fall ? 7 : 30 + w.rng.range(0, 14);
      const us = w.mine(HUMAN).filter((e) => e.isUnit);
      const u = us[w.rng.int(us.length)];
      const { x, y } = u;
      w.emit({ t: 'ping', x, y });
      w.msg(HUMAN, 'Сыплется потолок, отойдите от метки', true);
      m.after(2.4, () => {
        w.emit({ t: 'fall', def: 'kontorka', owner: CALM, x, y });
        for (const e of w.mine(HUMAN)) if (e.isUnit && hypot(e.x - x, e.y - y) < 1.8) w.harm(e, 45, null);
      });
    }
  },
};

export const BACK: readonly MissionDef[] = [k1, k2, k3];
export const LETTERS: Record<string, string> = { k1: 'Р', k2: 'Г', k3: 'А', k4: 'М', k5: 'С', k6: 'О' };
