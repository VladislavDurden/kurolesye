import { T } from '../../../sim/grid';
import { hypot } from '../../../sim/fmath';
import type { Mission, MissionDef } from '../../../sim/mission';
import { Painter } from '../../../sim/painter';
import { CALM, FOE, HUMAN, WILD } from '../../../sim/types';
import { many, mend, near, puffs, say, trio, wave } from './util';

export const dairyBase = (m: Mission, x: number, y: number, hands: number): void => {
  m.add('dvor', HUMAN, x, y);
  m.add('podium', HUMAN, x + 5, y - 5);
  m.add('pogreb', HUMAN, x - 1, y + 5);
  m.add('yablonya', CALM, x - 7, y - 3);
  m.add('yablonya', CALM, x - 7, y + 3);
  m.add('polyana', CALM, x - 4, y - 7);
  for (let i = 0; i < hands; i++) m.w.autoGather(m.add('podmast', HUMAN, x - 3 + i * 0.8, y + 3));
};

const PECH: [number, number][] = [[35.5, 18.5], [68.5, 14.5], [67.5, 53.5]];
const SLEEPY: [number, number][] = [[24, 34], [44, 46], [48, 12], [62, 36], [76, 30]];

export const p5: MissionDef = {
  id: 'p5', n: 45, draft: true, title: 'Сырный двор', place: 'Южная Плоскость, видно на три шага', theme: 'mist', sides: ['dairy', 'wild'], sky: { at: 30 },
  brief: [
    'Страница хозяйственная. Дальше сквера туман стоит стеной, и стена эта тёплая. Её варят.',
    'На поляне стоят три дымаря. Дров они не просят. В них кидают [клякса], и печка от этого гудит. Пока все три целы, в пустыню дороги не видно.',
    'Принцесса сказала, что у неё должен быть двор, раз она принцесса. Двора не было, поэтому мы его построили.',
  ],
  ink: ['чужие обиды'],
  after: 'Когда последний дымарь погас, стало видно, что поляна очень маленькая. В тумане она казалась государством.',
  side: { goal: 'Разбудите пятерых сидящих в тумане: подведите к ним Толстомясочку', gift: 'Разбуженные придут на заставу и прикатят три сырных колеса' },
  map() {
    const p = new Painter(86, 70, T.grass, 451);
    p.border(3, T.tree).scatter(T.tree, 36, 1, 2.4, [[15, 54, 13], [36, 18, 9], [68, 14, 10], [67, 53, 9], [44, 40, 5]]);
    p.grove([[20, 30], [28, 36]], 2.2).grove([[44, 52], [50, 60]], 2.2).ridge([[50, 24], [54, 14]], 1.3).ridge([[50, 38], [58, 37]], 1.2).ridge([[26, 50], [34, 53]], 1.2).pocket(24, 40, 1.7);
    p.road([[16, 54], [30, 44], [44, 40], [62, 44], [67, 53]], 1.7, T.path, [T.grass, T.tree, T.rock]).road([[44, 40], [40, 28], [36, 20]], 1.6, T.path, [T.grass, T.tree, T.rock]).road([[44, 40], [58, 28], [68, 16]], 1.6, T.path, [T.grass, T.tree, T.rock]);
    for (const [x, y] of SLEEPY) p.disc(x, y, 2, T.grass, 0.5, [T.tree, T.rock]);
    p.disc(52, 58, 4, T.water).disc(22, 16, 4, T.mud);
    return p;
  },
  setup(m) {
    const w = m.w;
    w.rules.mist = 0.55;
    m.begin(17, 53);
    w.players[HUMAN].kuk = 320 + (m.gift('p3') ? 100 : 0);
    w.players[HUMAN].eda = 160;
    w.players[HUMAN].les = 160;
    dairyBase(m, 14, 54, 6);
    m.add('yablonya', CALM, 24, 40);
    w.herd('ovca', 26, 58, 3);
    w.herd('koza', 9, 44, 2);
    w.herd('kaban', 34, 44, 1);
    trio(m, 21, 51, 4);
    m.add('valentin', HUMAN, 19, 50);
    m.group(['syrok', 'syrok', 'syrok'], HUMAN, 22, 54);
    m.add('chenya', HUMAN, 18, 57);
    m.add('lampa', HUMAN, 23.5, 47.5);
    if (m.gift('p3')) for (const [x, y] of [[30.5, 45.5], [26.5, 55.5], [18.5, 44.5]]) m.add('lampa', HUMAN, x, y);
    if (m.gift('p4')) {
      m.add('pogreb', HUMAN, 20, 60);
      m.add('syrnya', HUMAN, 22.5, 57.5);
    }
    PECH.forEach(([x, y], i) => {
      m.add('dymar', FOE, x, y, { tag: `pech${i}` });
      const guard = [['zaplut', 'zaplut', 'zhvach', 'zhvach'], ['zaplut', 'zaplut', 'yazva', 'sovyan', 'zhvach'], ['zaplut', 'zaplut', 'yazva', 'tumbig']][i];
      m.group([...guard, ...many(m.w.diff, 'zaplut')], FOE, x - 3, y + 3);
    });
    SLEEPY.forEach(([x, y]) => m.add('zaplut', CALM, x, y, { passive: true, tag: 'sleepy' }));
    m.group(['bobyl', 'bobyl', 'bobylb'], WILD, 22, 20);
    m.add('oguzok', CALM, 22, 14);
    m.add('lavka', CALM, 40.5, 60.5);
    m.vars.wave = 0;
    m.vars.up = 0;
    m.goal('pech', 'Погасите дымари: 0 из 3');
    say(m, 0.5, [
      ['parmezanna', 'Это двор. Вот тут парадная, вот тут непарадная. Подмастерья, варите.'],
      ['chenya', 'Фонарь поставишь, вокруг видно. Не поставишь, ходи на ощупь. Я ставлю, мне скажите куда.'],
      ['artem', 'Дымарей три. Я пометил их на карте. Карту я потом съел, но помню.'],
    ]);
    if (m.gift('p4')) say(m, 14, [['petka', 'Багеты привёз. Два воза. Дорогу я перешёл сам, но с закрытыми глазами.']]);
  },
  triggers: [
    ['one', (m) => m.w.mine(FOE, 'dymar').length < 3, (m) => m.talk([['diktor', 'Дымарь вздохнул и потух. Из трубы вылетело последнее «сам такой» и растаяло.'], ['valentin', 'Стало спокойнее. Примерно на треть.']])],
    ['two', (m) => m.w.mine(FOE, 'dymar').length < 2, (m) => {
      m.talk([['evlamp', 'Двор, значит. А ты знаешь, девочка, из чего тебя сделали?'], ['parmezanna', m.flags.parm === 'told' ? 'Знаю. Из сыра. Дальше.' : 'Из благородного материала. А почему вы спрашиваете?'], ['evlamp', 'Просто спросил.']]);
      wave(m, ['tumbig', 'zaplut', 'zaplut', 'yazva', ...many(m.w.diff, 'zhvach')], FOE, [80, 40], [16, 54]);
    }],
    ['end', (m) => !m.w.mine(FOE, 'dymar').length, (m) => {
      m.done('pech');
      if (m.vars.up < 5) m.sideFail();
      m.w.rules.mist = 0;
      m.w.players[HUMAN].reveal = m.w.tick + 400;
      m.talk([['artem', 'Видно! Вон пустыня. Вон куб. Вон я на карте, не там.'], ['parmezanna', 'Двор остаётся здесь. Двор всегда остаётся, а мы едем дальше, так устроено.']]);
      m.after(9, () => m.win('Туман над Южной Плоскостью сварить больше не в чем.'));
    }],
  ],
  tick(m) {
    const w = m.w;
    if (!w.first(HUMAN, 'dvor')) return m.lose('Двор растащили по кусочку. Каждый говорил, что взял только попробовать.');
    const left = w.mine(FOE, 'dymar').length;
    m.goal('pech', `Погасите дымари: ${3 - left} из 3`);
    if (left) w.rules.mist = [0, 0.25, 0.4, 0.55][left];
    const big = m.hero('myasochka');
    if (big)
      for (const e of w.tagged('sleepy'))
        if (near(big, e.x, e.y, 2.6)) {
          const { x, y } = e;
          w.vanish(e);
          w.autoGather(m.add('podmast', HUMAN, x, y));
          m.vars.up++;
          w.msg(HUMAN, `Разбужены: ${m.vars.up} из 5. Просится в подмастерья`);
          if (m.vars.up === 1) m.talk([['zaplut', 'Мне сказали, что я никому не нужен. А на меня сейчас села кто-то тёплая.'], ['myasochka', 'Хррр.']]);
          if (m.vars.up === 5) m.sideDone();
        }
    if (!left) return;
    m.vars.next ??= [120, 105, 90][w.diff];
    if (m.time > m.vars.next) {
      const k = ++m.vars.wave;
      m.vars.next = m.time + [95, 80, 68][w.diff] + (3 - left) * 10;
      const src = PECH[(k + 1) % 3];
      const ids = [...many(1 + Math.floor(k / 2), 'zhvach'), ...many(1 + Math.floor(k / 3), 'zaplut'), ...many(Math.floor(k / 4), 'yazva'), ...many(Math.floor(k / 6), 'tumbig')].slice(0, 10 + w.diff);
      wave(m, ids, FOE, [src[0], src[1] + 4], [16, 53]);
    }
    m.meter = { name: `Туман варят в ${left === 1 ? 'одном дымаре' : `${left} дымарях`}`, value: Math.max(0, m.vars.next - m.time), max: 110 };
  },
};

const PACKS: [number, number, number][] = [[20, 46, 4], [30, 36, 5], [44, 42, 5], [48, 24, 6], [60, 32, 5], [22, 22, 5], [36, 14, 5]];
const RIDDLES: [string, string[], number, string][] = [
  ['Что у меня спрашивают чаще всего?', ['Как вас зовут', 'Где выход', 'Почему вы такая белая'], 1, 'Да. А «здравствуйте» говорят уже на пороге, когда уходят.'],
  ['Какой песок тяжелее: который выносят или который остаётся?', ['Который выносят', 'Который остаётся', 'Одинаковый'], 0, 'Верно. За вынесенный отвечать.'],
  ['Кто в этом кубе заперт?', ['Брат Мишенев', 'Мы', 'Вы'], 2, 'Я. Триста лет никто не догадывался, все думали, что сторож сидит снаружи.'],
];

const riddle = (m: Mission): void => {
  const [q, a] = RIDDLES[m.vars.q];
  m.ask('riddle', 'rimma', q, a);
};

export const p6: MissionDef = {
  id: 'p6', n: 46, draft: true, title: 'Запретная пустыня', place: 'Запретная пустыня, бархан второй слева', theme: 'desert', sides: ['dairy', 'wild'],
  brief: [
    'Страница с песком. Песок отсюда выносить нельзя, поэтому прошу эту страницу над столом не трясти.',
    'Бобыли в пустыне особенные. Днём они сердитые, потому что жарко, а ночью [клякса], и мимо них можно пройти, если не топать. Толстомясочка топает. Но мягко.',
    'Посреди пустыни висит Мистический куб. В нём сидит Костяная Римма, белая кокша, и загадывает загадки. А первый Брат Мишенев вошёл туда спросить, который час.',
  ],
  ink: ['спят как камни'],
  after: 'Первый брат вышел из куба и сразу спросил, который час. Ему ответили. Он сказал, что ждал другого.',
  side: { goal: 'Не обидьте ночью ни одного спящего бобыля', gift: 'Бобыли расскажут искрам, что вы приличные, и на танцах будет спокойнее' },
  map() {
    const p = new Painter(78, 58, T.grass, 461);
    p.border(3, T.rock).scatter(T.tree, 46, 0.8, 1.5, [[9, 48, 7], [66, 12, 8], [68, 46, 7]]).scatter(T.rock, 12, 1, 2, [[9, 48, 7], [66, 12, 8], [68, 46, 7]]).ridge([[24, 26], [34, 27]], 1.5).ridge([[52, 32], [58, 40]], 1.5).ridge([[30, 46], [40, 48]], 1.3);
    p.road([[9, 48], [22, 44], [34, 38], [44, 30], [54, 20], [66, 12]], 2.2, T.path, [T.grass, T.tree, T.rock]).road([[66, 12], [68, 30], [68, 47]], 2.2, T.path, [T.grass, T.tree, T.rock]).road([[22, 44], [20, 24], [34, 12], [52, 12], [66, 12]], 1.8, T.grass, [T.tree, T.rock]);
    for (const [x, y] of [[16, 34], [38, 36], [56, 26], [28, 14]] as [number, number][]) p.disc(x, y, 2.4, T.dew, 0.5);
    p.disc(52, 44, 5, T.water).disc(40, 50, 3, T.water).disc(12, 12, 4, T.water);
    return p;
  },
  setup(m) {
    const w = m.w;
    w.rules.gentle = true;
    w.rules.cycle = true;
    w.rules.dayLen = 70;
    w.rules.nightLen = 75;
    w.dayT = 35;
    m.begin(10, 47);
    trio(m, 9, 47, 4);
    m.add('valentin', HUMAN, 7, 46);
    m.group(['syrok', 'syrok', 'terka'], HUMAN, 7, 50);
    PACKS.forEach(([x, y, n], i) => m.group([...many(n - 2, 'bobyl'), 'bobylb', ...many(1 + (i > 3 ? w.diff - 1 : 0), 'bobylb')], WILD, x, y, { tag: 'sand' }));
    m.add('kub', CALM, 66, 11);
    m.add('oguzok', CALM, 13, 20);
    m.vars.q = 0;
    m.goal('kub', 'Дойдите до Мистического куба');
    say(m, 0.5, [
      ['valentin', 'Впереди бобыли. Днём они нервные. Предлагаю постоять до вечера. Вечер наступает, если его ждать.'],
      ['parmezanna', 'Я не могу долго на солнце. Я начинаю становиться соусом.'],
      ['artem', 'Табличка: «Песок не выносить». А если он сам вошёл в ботинок?'],
    ]);
  },
  triggers: [
    ['night', (m) => m.w.night, (m) => m.talk([['diktor', 'Солнце упало за бархан. Бобыли легли где стояли и захрапели по-своему, клокоча.'], ['myasochka', 'Хррр?'], ['valentin', 'Не отвечайте им, пожалуйста. Вы громче.']])],
    ['kub', (m) => m.within(65, 14, 4.5), (m) => {
      m.done('kub');
      m.add('rimma', CALM, 64, 15, { passive: true, tag: 'rimma' });
      m.add('mishen', CALM, 67, 15.5, { passive: true, tag: 'bro' });
      m.goal('riddle', 'Ответьте Костяной Римме');
      m.talk([['rimma', 'Вошли. Все входят. Выходят после трёх загадок, а кто не отгадал, после четырёх.'], ['mishen', 'Не торопитесь. Я тут на первой сижу. Хорошая загадка.']]);
      m.after(8, () => riddle(m));
    }],
    ['go', (m) => m.vars.q >= 3 && m.time > (m.vars.at ?? 0), (m) => m.ask('rimma', 'rimma', 'Отгадали. Дверь там. Стойте. А меня вы загадкой считаете или так?', ['Пойдёмте с нами. Дверь-то открыта', 'Оставайтесь. Вас тут знают'])],
    ['end', (m) => m.was('go') && !!m.vars.out && m.within(68, 46, 4, 'mishen'), (m) => {
      m.done('out');
      if (m.side === 'open') m.sideDone();
      m.win('Пустыня кончилась. Ботинки вытряхнули на границе, по одному, под расписку.');
    }],
  ],
  choose(m, id, pick) {
    if (id === 'riddle') {
      const [, , right, yes] = RIDDLES[m.vars.q];
      if (pick === right) {
        m.vars.q++;
        m.say('rimma', yes);
      } else {
        m.say('rimma', 'Нет. За неправильный ответ полагается погреться.');
        wave(m, many(3 + m.w.diff, 'iskra'), FOE, [60, 20], [65, 14]);
      }
      if (m.vars.q < 3) m.after(pick === right ? 5 : 11, () => riddle(m));
      else {
        m.done('riddle');
        m.vars.at = m.time + 5;
      }
      return;
    }
    m.flags.rimma = pick ? 'stay' : 'free';
    m.vars.out = 1;
    const w = m.w;
    const r = w.tagged('rimma')[0];
    const b = w.tagged('bro')[0];
    if (b) {
      b.owner = HUMAN;
      b.passive = false;
      b.tag = 'bro1';
    }
    if (r && !pick) {
      r.owner = HUMAN;
      r.passive = false;
      m.talk([['rimma', 'А если кто-нибудь придёт за загадкой?'], ['artem', 'Оставим записку: «Отгадайте сами».'], ['rimma', 'Хорошая загадка. Идём.']]);
    } else m.talk([['rimma', 'И правда. Кто-то же должен знать, где выход.'], ['diktor', 'Римма легла на пороге. Порог давно был по её форме.']]);
    m.goal('out', 'Выведите Брата Мишенева на юг, к границе пустыни');
    w.night = false;
    w.dayT = 0;
    w.emit({ t: 'dawn', day: true });
    m.after(6, () => {
      m.say('mishen', 'А, утро. При мне утра ещё не было. Мы его как раз заказывали.');
      for (const y of [28, 38]) m.group(['bobyl', 'bobyl', 'bobyl', 'bobylb', ...many(w.diff, 'bobyl')], WILD, 68, y, { tag: 'sand' });
    });
  },
  tick(m) {
    const w = m.w;
    mend(m, 'Свита перегрелась и легла в тень. Тень ушла, свита осталась.');
    const out = !!m.vars.out;
    if (out && !w.tagged('bro1').length) return m.lose('Брата снова потеряли. Он не заметил, а мы заметили.');
    if (w.night && w.dayT < 4) for (const e of w.mine(HUMAN)) if (e.target && w.get(e.target)?.tag === 'sand') w.halt(e);
    for (const e of w.tagged('sand')) {
      if (e.owner !== WILD) continue;
      if (w.night && !e.kok) {
        const key = `h${e.id}`;
        if (w.dayT < 4) m.vars[key] = e.hp;
        m.vars[key] ??= e.hp;
        const hurt = e.hp < m.vars[key] - 1;
        if (hurt && !m.vars.rude) {
          m.vars.rude = 1;
          m.sideFail();
          m.say('valentin', 'Он спал. Теперь он не спит и расстроен. Очень.');
        }
        if (!hurt) {
          m.vars[key] = e.hp;
          e.passive = true;
          e.target = 0;
          e.orders = [];
          e.buffs = [{ id: 'sleep', until: w.tick + 12, k: 1, x: 0, y: 0 }];
        } else e.passive = false;
      } else {
        delete m.vars[`h${e.id}`];
        e.passive = false;
      }
    }
    const len = w.night ? w.rules.nightLen : w.rules.dayLen;
    m.meter = { name: w.night ? 'Ночь: бобыли спят' : 'День: бобыли сердятся', value: Math.max(0, len - w.dayT), max: len };
  },
};

const STAGE: [number, number][] = [[24, 12], [33, 16], [36, 25], [32, 34], [23, 37], [14, 33], [11, 24], [15, 16]];
const WHO: Record<string, string> = { myasochka: 'Толстомясочка', parmezanna: 'Пармезанна', artem: 'Артём' };

export const p7: MissionDef = {
  id: 'p7', n: 47, draft: true, title: 'Танец у Лавового озера', place: 'Лавовое озеро, танцевальный берег', theme: 'desert', sides: ['dairy', 'wild'],
  brief: [
    'Страница тёплая, держать за край. За пустыней Лавовое озеро. Пройти по нему можно, пока на берегу танцует Ефросинья Валерьевна.',
    'Когда она танцует, лава слушает и [клякса]. Партнёра у неё нет: партнёры быстро остывают или быстро нагреваются.',
    'Она согласилась нас пропустить, если каждый с ней потанцует. Я танцую так же, как рисую карты.',
  ],
  ink: ['застывает корочкой'],
  after: 'Ефросинья Валерьевна поклонилась. Лава поклонилась тоже, и по ней перешли.',
  side: { goal: 'Не пропустите ни одного такта', gift: 'Ефросинья Валерьевна придёт танцевать на гору, и там свои будут двигаться быстрее' },
  map() {
    const p = new Painter(48, 48, T.water, 471);
    p.disc(23.5, 24.5, 17, T.grass, 0.5).disc(23.5, 24.5, 6, T.stone, 0.4).disc(23.5, 24.5, 2, T.path);
    p.disc(40, 8, 4, T.grass, 0.5).road([[33, 14], [40, 8]], 1.3, T.grass);
    for (const [x, y] of [[18, 22], [29, 28], [27, 18], [19, 30]] as [number, number][]) p.disc(x, y, 0.9, T.water, 0.2);
    return p;
  },
  setup(m) {
    m.w.rules.gentle = true;
    m.begin(23, 27);
    m.w.players[HUMAN].reveal = 1e9;
    trio(m, 23, 29, 5);
    m.group(['valentin', 'syrok', 'syrok', 'terka'], HUMAN, 20, 26);
    m.add('mishen', CALM, 27, 24, { passive: true });
    m.add('efros', CALM, 23.5, 24, { passive: true, tag: 'efros' });
    m.add('oguzok', CALM, 41, 7);
    m.vars.bar = 0;
    m.vars.miss = 0;
    m.goal('dance', 'Такт 0 из 16. Вставайте на светлое место, пока оно не остыло');
    say(m, 0.5, [
      ['efros', 'Свет падает, вы встаёте. Кого назову, тот и встаёт. Это не сложно, это танец.'],
      ['parmezanna', 'Меня учили танцевать. Кажется. Во всяком случае, ноги знают.'],
      ['myasochka', 'Топ.'],
      ['efros', 'Вот. Уже чувствует.'],
    ]);
    m.vars.next = 15;
  },
  triggers: [
    ['iskra', (m) => m.vars.bar >= 3, (m) => m.talk([['efros', m.gift('p6') ? 'Искры пришли посмотреть. Бобыли сказали им, что вы приличные, поэтому их немного.' : 'Искры пришли посмотреть. Смотреть они умеют только вплотную.']])],
    ['half', (m) => m.vars.bar >= 9, (m) => m.talk([['efros', 'Быстрее. Озеро любит середину.'], ['artem', 'Я записываю шаги и из-за этого в них не попадаю.']])],
    ['end', (m) => m.vars.bar > 16, (m) => {
      m.done('dance');
      if (!m.vars.miss) m.sideDone();
      m.talk([['efros', 'Спасибо. Большой мягкий ведёт прекрасно. Остальные старались.'], ['mishen', 'Я помню этот танец. Мы им мир замешивали. Братья, кажется, стояли справа.'], ['artem', 'Где они теперь?'], ['mishen', 'Справа.']]);
      m.after(10, () => m.win('Озеро застыло корочкой. Перешли по одному, не останавливаясь и не думая о температуре.'));
    }],
  ],
  tick(m) {
    const w = m.w;
    mend(m, 'Танцевать стало некому. Лава разочарованно булькнула.', 12);
    if (m.vars.bar > 16) {
      m.meter = null;
      return;
    }
    const spot = w.tagged('spot')[0];
    if (!spot) {
      if (m.time < m.vars.next) return;
      const k = ++m.vars.bar;
      if (k > 16) return;
      const at = STAGE[w.rng.int(8)];
      const need = k > 2 ? ['myasochka', 'parmezanna', 'artem'][(k * 2 + w.diff) % 3] : '';
      const [x, y] = at;
      m.add('svet', CALM, x, y, { tag: 'spot' });
      w.emit({ t: 'ping', x, y });
      m.vars.sec = Math.max(8.5, 14 - k * 0.35) + [2.5, 1, 0][w.diff];
      m.vars.till = m.time + m.vars.sec;
      m.vars.need = ['myasochka', 'parmezanna', 'artem'].indexOf(need);
      m.goal('dance', `Такт ${k} из 16. На светлое место встаёт ${need ? WHO[need] : 'кто угодно'}`);
      if (need) w.msg(HUMAN, `Танцует ${WHO[need]}`);
      if (k > 2 && k % 2) wave(m, many(Math.ceil((2 + k / 3 + w.diff) * (m.gift('p6') ? 0.6 : 1)), 'iskra'), FOE, STAGE[(k * 3) % 8], [23, 25]);
      return;
    }
    const need = m.vars.need < 0 ? '' : ['myasochka', 'parmezanna', 'artem'][m.vars.need];
    const lost = need && !m.hero(need);
    const hit = w.list.find((e) => !e.dead && e.owner === HUMAN && e.isUnit && (need ? e.def.id === need : true) && near(e, spot.x, spot.y, 1.9));
    m.meter = { name: `${need ? WHO[need] : 'Кто угодно'}, на свет`, value: Math.max(0, m.vars.till - m.time), max: m.vars.sec, low: m.vars.till - m.time < 4 };
    if (hit || lost) {
      w.vanish(spot);
      w.emit({ t: 'pet', x: spot.x, y: spot.y });
      m.vars.next = m.time + 2.2;
      if (hit) hit.hp = Math.min(hit.maxHp, hit.hp + 40);
    } else if (m.time > m.vars.till) {
      w.vanish(spot);
      m.vars.miss++;
      m.vars.next = m.time + 2.5;
      m.sideFail();
      w.msg(HUMAN, `Мимо такта: ${m.vars.miss} из 4`, true);
      for (const e of w.mine(HUMAN)) if (e.isUnit) w.harm(e, 16, null);
      if (m.vars.miss >= 4) m.lose('Ефросинья Валерьевна остановилась. Лава перестала слушать и пошла по своим делам.');
    }
  },
};

const MUTE: [number, number][] = [[12, 40], [20, 50], [27, 43], [42, 50], [54, 46], [60, 36], [52, 30], [58, 14], [44, 10], [30, 8], [16, 12], [8, 22], [20, 26], [44, 38]];
const OWLS: [number, number][] = [[16, 45], [48, 44], [57, 24], [36, 12], [12, 17]];
const GLADE: [number, number] = [34, 27];

export const p8: MissionDef = {
  id: 'p8', n: 48, draft: true, title: 'Десять полипов', place: 'Сумеречная роща, ночная половина', theme: 'swamp', sides: ['dairy', 'wild'],
  brief: [
    'Страница тихая. Второй Брат Мишенев пропал в Сумеречной роще. Видели его только полипы.',
    'Полипы поодиночке молчат. Чтобы полип заговорил, их нужно десять. Когда их десять, они говорят все сразу, а потом [клякса], и это уже проблема.',
    'По ночам в роще ходят совяне: головы на длинных ногах. Позовут, и полип уйдёт за ними, потому что его раньше никто не звал.',
  ],
  ink: ['слипаются от радости'],
  after: 'Второй брат спал в болоте по шею. Сказал, что так удобнее: шея отдельно, сны отдельно.',
  side: { goal: 'Приведите на поляну всех четырнадцать полипов', gift: 'Полипы придут на гору и помогут мешать у одного из посохов' },
  map() {
    const p = new Painter(68, 58, T.grass, 481);
    p.border(3, T.tree).scatter(T.tree, 74, 1, 2.4, [[34, 27, 8], [34, 52, 5]]).scatter(T.mud, 16, 1.4, 2.8, [[34, 27, 7]]);
    p.disc(34, 27, 6, T.stone, 0.6);
    for (const [x, y] of MUTE) p.disc(x, y, 1.8, T.grass, 0.4, [T.tree]).road([[x, y], GLADE], 1.2, T.grass, [T.tree]);
    p.road([[34, 52], GLADE], 1.8, T.path, [T.grass, T.tree, T.mud]).disc(8, 51, 2.2, T.grass, 0.3, [T.tree]).road([[8, 51], [20, 50]], 1.2, T.grass, [T.tree]).disc(24, 34, 2.6, T.water).disc(46, 22, 3, T.water).disc(22, 18, 2.4, T.dew);
    return p;
  },
  setup(m) {
    const w = m.w;
    w.rules.gentle = true;
    w.night = true;
    m.begin(34, 51);
    trio(m, 34, 52, 5);
    m.group(['valentin', 'syrok', 'syrok', 'terka', 'terka'], HUMAN, 31, 54);
    if (m.flags.rimma === 'free') m.add('rimma', HUMAN, 37, 53);
    MUTE.forEach(([x, y]) => m.add('polip', CALM, x, y, { passive: true, safe: true, tag: 'mute' }));
    OWLS.forEach(([x, y]) => m.group(['sovyan', ...many(m.w.diff > 1 ? 2 : 1, 'zhvach')], FOE, x, y, { tag: 'owl' }));
    m.group(['kukush', 'kukush'], FOE, 28, 37);
    m.group(['kukush', 'zhvach', 'zhvach'], FOE, 44, 18);
    m.add('oguzok', CALM, 8, 51);
    m.goal('ten', 'Соберите полипов на поляне: 0 из 10');
    say(m, 0.5, [
      ['mishen', 'Брат тут. Я его чувствую мишенью.'],
      ['artem', 'Полипы видели. Полипы молчат. Их надо десять, и чтобы стояли рядом.'],
      ['parmezanna', 'Подойдите к полипу и просто идите дальше. Воспитанный полип пойдёт следом.'],
    ]);
  },
  triggers: [
    ['first', (m) => (m.vars.led ?? 0) >= 1, (m) => m.say('valentin', 'Идёт. Молчит, но идёт. Это доверие.')],
    ['lure', (m) => (m.vars.lost ?? 0) >= 1, (m) => m.talk([['sovyan', 'Пойдём. Там хорошо. Там никого.'], ['artem', 'Совянин увёл полипа. Отгоните его, полип постоит и вернётся.']])],
    ['ten', (m) => (m.vars.in ?? 0) >= 10 && m.time > (m.vars.full ?? 1e9), (m) => {
      m.goal('ten', 'Соберите полипов на поляне: десять есть, говорят');
      m.done('ten');
      if (m.vars.in >= 14) m.sideDone();
      else m.sideFail();
      const list = m.w.tagged('home');
      m.talk([['polip', 'Нас десять. Мы теперь можем. Спрашивайте быстро, нам очень приятно, мы долго не продержимся.'], ['artem', 'Где Брат Мишенев?'], ['polip', 'В болоте. По шею. Он хороший. Вы тоже хорошие. Мы вас сейчас обнимем.']]);
      m.after(9, () => {
        for (const e of list) m.w.vanish(e);
        m.w.emit({ t: 'pet', x: GLADE[0], y: GLADE[1] });
        const hp = [1500, 2000, 2700][m.w.diff];
        m.add('pechkoed', FOE, GLADE[0], GLADE[1], { tag: 'love', hp, maxHp: hp });
        m.goal('love', 'Успокойте Любителя печени, пока он всех не заобнимал');
        m.say('pechkoed', 'ОБНИМЕМ. ВСЕХ. ПО ОЧЕРЕДИ. НЕТ, СРАЗУ.');
      });
    }],
  ],
  tick(m) {
    const w = m.w;
    mend(m, 'Свита заблудилась в ночной роще, и её позвали. Она пошла.');
    const love = w.tagged('love')[0];
    if (love) {
      m.meter = { name: 'Любитель печени', value: love.hp, max: love.maxHp };
      if (love.hp < love.maxHp * 0.35) {
        const { x, y } = love;
        w.vanish(love);
        w.emit({ t: 'fall', def: 'pechkoed', owner: FOE, x, y });
        for (let i = 0; i < 10; i++) m.add('polip', CALM, x + Math.cos(i * 0.63) * 2, y + Math.sin(i * 0.63) * 2, { passive: true, safe: true });
        m.done('love');
        m.fired.add('calm');
        m.talk([['polip', '...'], ['valentin', 'Снова десять. Снова молчат. Но улыбаются.'], ['mishen', 'Брат! Вылезай! Нет, я не помню, как тебя зовут!']]);
        m.after(10, () => m.win('Второго брата вытащили из болота за мишень. Он не возражал.'));
      }
      return;
    }
    if (m.was('ten')) return;
    const us = w.list.filter((e) => !e.dead && e.owner === HUMAN && e.isUnit);
    const owls = w.mine(FOE, 'sovyan');
    const [gx, gy] = GLADE;
    for (const e of w.list) {
      if (e.dead || e.def.id !== 'polip') continue;
      if (e.tag === 'home') {
        if (!near(e, gx, gy, 4.5) && !e.orders.length) w.give(e, { t: 'move', x: gx, y: gy });
        continue;
      }
      if (near(e, gx, gy, 5)) {
        e.tag = 'home';
        m.vars.in = (m.vars.in ?? 0) + 1;
        if (m.vars.in === 10) m.vars.full = m.time + 25;
        m.goal('ten', m.vars.in < 10 ? `Соберите полипов на поляне: ${m.vars.in} из 10` : `Десять есть. Сейчас заговорят. Можно успеть привести остальных: ${m.vars.in} из 14`);
        continue;
      }
      const owl = owls.find((o) => near(o, e.x, e.y, 6.5));
      if (owl) {
        if (e.tag === 'led') {
          e.tag = 'lured';
          m.vars.lost = (m.vars.lost ?? 0) + 1;
        }
        if (e.tag === 'lured' && !near(owl, e.x, e.y, 1.6)) w.move([e.id], owl.x, owl.y, false);
        continue;
      }
      const lead = us.filter((u) => near(u, e.x, e.y, e.tag === 'led' ? 9 : 2.6)).sort((a, b) => hypot(a.x - e.x, a.y - e.y) - hypot(b.x - e.x, b.y - e.y))[0];
      if (lead) {
        if (e.tag !== 'led') {
          e.tag = 'led';
          m.vars.led = (m.vars.led ?? 0) + 1;
        }
        if (!near(lead, e.x, e.y, 1.6)) w.move([e.id], lead.x, lead.y, false);
        else if (e.orders.length) w.halt(e);
      } else if (e.tag === 'led') {
        e.tag = 'mute';
        w.halt(e);
      }
    }
    if ((m.vars.in ?? 0) >= 10) m.meter = { name: 'Набирают воздуха', value: Math.max(0, (m.vars.full ?? 0) - m.time), max: 25 };
    if (w.tick % 200 === 0) puffs(m, gx, gy, 2);
  },
};
