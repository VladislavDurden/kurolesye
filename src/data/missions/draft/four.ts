import { T } from '../../../sim/grid';
import type { Ending, Mission, MissionDef } from '../../../sim/mission';
import { Painter } from '../../../sim/painter';
import { CALM, FOE, HUMAN } from '../../../sim/types';
import { foes, many, mend, near, puffs, say, trio, wave } from './util';
import { dairyBase } from './two';

const GATES: [number, number][] = [[84, 36], [70, 8], [70, 64]];
const SMOKE: [number, number][] = [[74.5, 18.5], [74.5, 54.5]];

export const p13: MissionDef = {
  id: 'p13', n: 53, draft: true, title: 'Сырная застава', place: 'Перевал у Каменных Террас', theme: 'mist', sides: ['dairy', 'wild'], sky: { at: 40, day: 160, dark: 100 },
  brief: [
    'Предпоследняя страница, самая людная. Мы встали на перевале, потому что дальше только Террасы и Евлампий.',
    'Братья сказали, что куб без верёвки не поднять, а верёвку надо сплести. Плетут они втроём и [клякса]. Нам нужно продержаться семь волн.',
    'Я разослал письма всем, кого знаю. Пчелисей разнёс. Я не был уверен, что кто-нибудь придёт: я же про всех писал.',
  ],
  ink: ['спорят, с какого конца начинать'],
  after: 'Верёвку сплели. Она вышла кривая, зато с характером, как яма.',
  side: { goal: 'Изба Бабы Жули должна устоять', gift: 'Баба Жуля и Дед Ченя пойдут на Террасы вместе с вами' },
  map() {
    const p = new Painter(90, 74, T.grass, 531);
    p.border(3, T.tree).scatter(T.tree, 44, 1, 2.4, [[22, 36, 17], [46, 36, 8], [75, 18, 7], [75, 55, 7]]).grove([[34, 14], [40, 20]], 2.2).grove([[34, 58], [40, 53]], 2.2).ridge([[56, 29], [68, 28]], 1.4).ridge([[56, 43], [68, 45]], 1.4).pocket(10, 55, 1.7);
    p.road([[24, 36], [46, 36], [86, 36]], 2, T.path, [T.grass, T.tree, T.rock]).road([[46, 36], [60, 22], [72, 18], [70, 6]], 1.8, T.path, [T.grass, T.tree, T.rock]).road([[46, 36], [60, 50], [72, 54], [70, 66]], 1.8, T.path, [T.grass, T.tree, T.rock]);
    p.disc(50, 60, 4, T.water).disc(48, 12, 4, T.mud).disc(34, 60, 3, T.dew);
    return p;
  },
  setup(m) {
    const w = m.w;
    const f = m.flags;
    w.rules.mist = 0.45;
    m.begin(24, 37);
    w.players[HUMAN].kuk = 520;
    w.players[HUMAN].eda = 260;
    w.players[HUMAN].les = 260;
    dairyBase(m, 16, 37, 8);
    m.add('yablonya', CALM, 10, 55);
    w.herd('koza', 26, 22, 3);
    w.herd('ovca', 24, 52, 3);
    w.herd('kaban', 44, 56, 1);
    m.add('pogreb', HUMAN, 13, 45);
    m.add('pogreb', HUMAN, 19, 45);
    m.add('syrnya', HUMAN, 22.5, 42.5);
    m.add('syrnya', HUMAN, 22.5, 29.5);
    m.add('izba', HUMAN, 30, 44, { tag: 'izba' });
    m.add('raklet', HUMAN, 33, 34);
    if (m.gift('p10')) {
      m.add('raklet', HUMAN, 33, 39);
      m.add('raklet', HUMAN, 30, 28);
    }
    for (const [x, y] of [[37.5, 36.5], [32.5, 24.5], [36.5, 47.5]] as [number, number][]) m.add('lampa', HUMAN, x, y);
    trio(m, 27, 36, 8, f.parm === 'hid' ? ['myasochka', 'artem'] : undefined);
    m.add('valentin', HUMAN, 26, 34);
    m.add('zhulya', HUMAN, 29, 40, { tag: 'zhulya' });
    m.add('chenya', HUMAN, 28, 40);
    m.group(['syrok', 'syrok', 'syrok', 'syrok', 'terka', 'terka', 'terka'], HUMAN, 30, 36);
    if (m.gift('p5')) m.group(['koleso', 'koleso', 'koleso'], HUMAN, 30, 32);
    if (f.rimma === 'free') m.add('rimma', HUMAN, 27, 32);
    for (let i = 0; i < 3; i++) m.add('mishen', CALM, 11 + i * 1.6, 30, { passive: true });
    SMOKE.forEach(([x, y], i) => {
      m.add('dymar', FOE, x, y, { tag: `smoke${i}` });
      m.group(['zaplut', 'zaplut', 'yazva', 'yazva', 'sovyan', 'tumbig', ...many(w.diff, 'zaplut')], FOE, x - 3, y);
    });
    m.add('oguzok', CALM, 49, 11);
    m.add('lavka', CALM, 40.5, 60.5);
    m.vars.wave = 0;
    m.vars.next = [130, 110, 95][w.diff];
    m.goal('hold', 'Продержитесь, пока плетут верёвку: волна 0 из 7');
    m.goal('smoke', 'Погасите дымари на востоке, волны станут меньше', true);
    say(m, 0.5, [
      ['mishen', 'Верёвку начинаем с середины. С концов начинают те, кто торопится.'],
      ['chenya', 'Место хорошее. Копать легко. Я уже немного начал.'],
      ...(f.parm === 'hid' ? ([['valentin', 'Её высочество просила передать, что она не разговаривает с летописцем. Она рядом, за холмом, и не разговаривает.']] as [string, string][]) : []),
    ]);
  },
  triggers: [
    ['joe', (m) => m.vars.wave >= (m.flags.trick === 'own' ? 1 : 3), (m) => {
      const j = m.add('joe', HUMAN, 8, 40);
      m.level(j, 5);
      m.group(['koleso', 'syrok', 'syrok'], HUMAN, 8, 42);
      m.talk(m.flags.trick === 'own' ? [['joe', 'Фокус звал? Фокус зовёт, Джо приходит. С колесом.']] : [['joe', 'Меня не звали. Я сам. Она же сама, ну и я сам.'], ['valentin', 'Встаньте слева, пожалуйста. Слева у нас гордые.']]);
    }],
    ['parm', (m) => m.flags.parm === 'hid' && m.vars.wave >= 2, (m) => {
      const [p] = trio(m, 10, 36, 8, ['parmezanna']);
      m.w.addBuff(p, 'proud', 90);
      m.talk([['parmezanna', 'Я не с вами. Я просто стою в том же месте и бью тех же.'], ['artem', 'Простите за письмо.'], ['parmezanna', 'Потом. Сейчас я занята, я великодушная.']]);
    }],
    ['akaky', (m) => m.vars.wave >= 4, (m) => {
      if (!m.flags.ending && !m.flags.t_m1) return m.say('pchelisey', 'Письмо в рощу доставил. Адресат читает. Он читает медленно, он грустный.');
      const a = m.add('akaky', HUMAN, 8, 33);
      m.level(a, 5);
      m.pairOf('patsanoid', 'patsanoid', HUMAN, 9, 31);
      m.pairOf('patsanoid', 'patsanoid', HUMAN, 9, 29);
      m.talk([['akaky', 'Здравствуйте. Мне написали. Мне редко пишут.'], ['artem', 'Акакий! Ты из чистовика!'], ['akaky', 'Там всё аккуратно. А тут живо. И сыро.']]);
    }],
    ['tihon', (m) => m.vars.wave >= 5 && m.flags.tolik !== undefined, (m) => {
      const t = m.add('tihon', HUMAN, 8, 45);
      m.level(t, 5);
      m.group(['klerk', 'klerk', 'auditor'], HUMAN, 8, 47);
      m.talk([['tihon', 'Девятый стол. Вы не тут давите на перо, у меня опять проступило: «помогите».'], ['artem', 'Это не вам.'], ['tihon', 'А кому? На обороте только я.']]);
    }],
    ['kaz', (m) => m.vars.wave >= 6 && Number(m.flags.spoons ?? 0) >= 6, (m) => {
      m.add('kazimir', HUMAN, 9, 38);
      m.say('kazimir', 'Я мимо. У Евлампия, говорят, пуговицы светятся. Хочу проверить, крепко ли пришиты.');
    }],
    ['smoke', (m) => !m.w.mine(FOE, 'dymar').length, (m) => {
      m.done('smoke');
      m.w.rules.mist = 0.15;
      m.say('valentin', 'Дымари погасли. Дышится как до обеда.');
    }],
    ['end', (m) => m.vars.wave >= 7 && m.time > m.vars.last + 6 && !m.w.mine(FOE).some((e) => e.isUnit && e.tag === 'wave'), (m) => {
      m.done('hold');
      if (m.w.tagged('izba').length) m.sideDone();
      m.talk([['mishen', 'Готово. Верёвка. Один конец лишний, но пусть будет.'], ['evlamp', 'Пришли, значит, все. А если я каждому скажу, зачем он на самом деле пришёл?'], ['chenya', 'Скажи. Я и сам не знаю.'], ['artem', 'Остаётся одна страница. Мне страшно. Я записал это без клякс.']]);
      m.after(13, () => m.win('Застава выстояла. Туман отошёл на Террасы и сел там, как хозяин.'));
    }],
  ],
  tick(m) {
    const w = m.w;
    const v = m.vars;
    if (!w.first(HUMAN, 'dvor')) return m.lose('Заставу унесло туманом. Верёвку доплели, но привязывать её стало не к чему.');
    if (!w.tagged('izba').length) m.sideFail();
    const left = w.mine(FOE, 'dymar').length;
    if (v.wave < 7 && m.time > v.next) {
      const k = ++v.wave;
      v.next = m.time + [70, 62, 56][w.diff];
      v.last = m.time;
      const base = [5, 7, 9, 12, 14, 17, 21][k - 1] + w.diff * 2 - (2 - left) * Math.ceil(k / 2);
      const pool = ['zhvach', 'zaplut', 'zhvach', 'yazva', 'zaplut', 'sovyan', 'kukush', 'zaplut'];
      const sides = k < 3 ? [0] : k < 5 ? [1, 2] : [0, 1, 2];
      sides.forEach((g, i) => {
        const n = Math.max(2, Math.floor(base / sides.length));
        const ids = Array.from({ length: n }, (_, q) => pool[(q + k + i) % (k < 3 ? 4 : 8)]);
        if (k >= 4 && !i) ids.push('tumbig');
        if (k === 7) ids.push('tumbig');
        wave(m, ids, FOE, GATES[g], [20, 37], 'wave');
      });
      m.goal('hold', `Продержитесь, пока плетут верёвку: волна ${k} из 7`);
      const chat: Record<number, [string, string][]> = {
        2: [['mishen', 'Середину сплели. Теперь ищем, где у неё края.']],
        3: [['zhulya', 'Кто голодный, к избе. Кто раненый, тоже. Кто Евлампий, тот мимо.']],
        5: [['evlamp', 'Летописец, а в чистовике ты про меня ни строчки. Забыл или стыдно?']],
        7: [['mishen', 'Последний узел! Не дышите!'], ['pchelisey', 'Идут все, кто остался. Я пересчитал и расстроился.']],
      };
      if (chat[k]) m.talk(chat[k]);
    }
    if (v.wave >= 7) for (const e of w.tagged('wave')) if (!e.orders.length && !e.target && w.tick % 40 === 0) w.give(e, { t: 'amove', x: 18, y: 37 });
    m.meter = v.wave < 7 ? { name: `До волны ${v.wave + 1}`, value: Math.max(0, v.next - m.time), max: 70 } : null;
  },
};

export const LAST: Record<string, Ending> = {
  seal: {
    title: 'Под кубом',
    text: [
      'Куб поднимали всемером, а опустили сразу. Евлампий не спорил. Он только сказал: «Я подожду. Я умею». Из-под куба это прозвучало глуше, но разборчиво.',
      'Туман сошёл к обеду. Заплутавшие проснулись по домам и решили, что им приснилось. Летописный Артём записал: «Закрыли». Подумал и дописал: «Второй раз».',
      'Пармезанна открыла сырный двор, настоящий, с окнами. Толстомясочка вернулась на печку. Иногда по ночам она поднимает голову и слушает в сторону Террас. Потом говорит «пых» и засыпает.',
    ],
  },
  sorry: {
    title: 'Извините',
    text: [
      'Артём снял очки, потому что без очков страшное видно хуже. «Извините, — сказал он. — Вас закрыли за то, что вы сказали правду. А потом я выпустил вас и три дня врал, что это не я».',
      'Братья Мишеневы переглянулись и вспомнили, как извиняются: надо просто стоять и не уходить. Евлампий молчал долго. Потом сказал: «Триста лет жду. Репетировал, что отвечу. Забыл». И туман, которому стало не на чем держаться, лёг на траву росой.',
      'Теперь Едкий Евлампий сидит в Грибном архиве и читает летопись вслух. Находит ошибки, но говорит о них тихо и по одной. Артём исправляет. Чернил он ест вдвое меньше.',
      'Григории узнали, что кто-то извинился сам, без бланка, и три дня не пускали через Террасы никого: обсуждали.',
    ],
  },
  sleep: {
    title: 'Сладких снов',
    text: [
      'Евлампий как раз говорил Толстомясочке самое едкое, что знал. Говорил уже полчаса. Она дослушала, положила ему на колени медовый огузок, легла рядом и захрапела.',
      'Под такой храп никто ещё не договаривал. Евлампий сказал: «И вообще», зевнул беззубым ртом и уснул, впервые за триста лет не под кубом. Туман свернулся у него в ногах, как кокша.',
      'Будить его не стали. Баба Жуля принесла платок, Дед Ченя поставил рядом фонарь, но не зажёг. По четвергам Пчелисей кладёт спящему на язык огузок, чтобы сны были сладкие.',
      'Говорят, во сне он тоже всё говорит правду. Только во сне она почему-то хорошая.',
    ],
  },
};

const told = (f: Mission['flags'], key: string, cakes: number): string[] => {
  const out: string[] = [];
  if (f.honest === 'told') out.push('Баба Жуля до сих пор зовёт Артёма «который сознался» и наливает ему первому.');
  else if (f.honest === 'late') out.push('Артём признался поздно, зато при всех. Шапец ему всё-таки выдали.');
  else if (key !== 'sorry') out.push('Кто подписал бумагу, в Плоскости так и не узнали. Артём каждый вечер почти говорит.');
  out.push(f.trick === 'own' ? 'Принцесса Пармезанна даёт представления по субботам. Сырный Джо сидит в последнем ряду и плачет сывороткой.' : 'Принцесса Пармезанна правит сама. Сырному Джо присылают приглашения с подписью «искренне ваша, своя собственная».');
  if (f.rimma === 'free') out.push('Костяная Римма живёт у калитки Бабы Жули и спрашивает у каждого, где выход. Ей показывают.');
  else out.push('Костяная Римма сидит в кубе. Кто-то повесил снаружи табличку «Выход», и ей приятно.');
  out.push(f.chief === 'none' ? 'Братья Мишеневы мешают Раковину втроём. Главного нет, комков тоже.' : 'Братья Мишеневы снова не помнят, кто главный. Летопись им не показывают, чтобы не расстраивать.');
  if (key !== 'sleep' && cakes >= 10) out.push('Пчелисей насчитал у Толстомясочки больше огузков, чем разнёс. Расследование он закрыл сам.');
  if (f.t_p8) out.push('Полипы теперь собираются по десять каждую пятницу. Обнимаются под присмотром.');
  return out;
};

const KEYS = ['seal', 'sorry', 'sleep'];
const LINES: Record<string, string> = {
  seal: 'Поднять верёвкой Кубоид и опустить на место',
  sorry: 'Артём хочет сказать ему одно слово',
  sleep: 'Толстомясочка подошла и легла рядом. Не мешать ей',
};

export const p14: MissionDef = {
  id: 'p14', n: 54, draft: true, title: 'Кубоид', place: 'Каменные Террасы, самый верх', theme: 'terrace', sides: ['dairy', 'wild'],
  brief: [
    'Последняя страница. Чернила кончаются, а я почти не ел.',
    'Евлампий сидит наверху, рядом со своим кубом. Он говорит каждому одно слово, и слово всегда верное. Поэтому его [клякса] и закрывали.',
    'Нас трое. Один ошибся, одну придумали, одна ничего не понимает. Если подумать, лучшего отряда не бывает.',
  ],
  ink: ['никто не дослушал'],
  after: 'Черновик окончен. Переписывать набело не буду.',
  side: { goal: 'Дойдите до Евлампия, пока туман не закрыл дорогу: шесть минут', gift: 'в конце черновика останется место ещё на одну строчку' },
  map() {
    const p = new Painter(86, 62, T.rock, 541);
    p.disc(9, 52, 6, T.stone).road([[9, 52], [24, 50], [30, 38], [46, 40], [54, 28], [64, 22]], 3.4, T.stone, undefined, 0.4).disc(30, 38, 5.5, T.stone, 0.5).disc(47, 40, 5, T.stone, 0.5).disc(68, 18, 13, T.stone, 0.6).disc(68, 18, 7, T.path, 0.4, [T.stone]);
    p.road([[30, 38], [18, 28], [20, 14]], 2.2, T.path, undefined, 0.3).disc(20, 13, 4, T.grass).road([[47, 40], [60, 48], [74, 46]], 2.2, T.path, undefined, 0.3).disc(74, 46, 4, T.grass);
    p.disc(40, 40, 1.6, T.dew, 0.4, [T.stone]).disc(58, 25, 1.6, T.dew, 0.4, [T.stone]);
    return p;
  },
  setup(m) {
    const w = m.w;
    const f = m.flags;
    w.rules.gentle = true;
    w.rules.mist = m.gift('p11') ? 0.2 : 0.45;
    m.begin(10, 51);
    trio(m, 10, 50, 9);
    m.group(['valentin', 'syrok', 'syrok', 'syrok', 'syrok', 'terka', 'terka', 'terka', 'koleso'], HUMAN, 8, 54);
    if (f.rimma === 'free') m.add('rimma', HUMAN, 13, 53);
    if (m.gift('p13')) {
      m.add('zhulya', HUMAN, 6, 50);
      m.add('chenya', HUMAN, 6, 52);
      w.players[HUMAN].kuk = 200;
      w.players[HUMAN].eda = 60;
      w.players[HUMAN].les = 60;
    }
    const d = w.diff;
    m.group(['zaplut', 'zaplut', 'yazva', ...many(d, 'zhvach')], FOE, 25, 48);
    m.group(['zaplut', 'zaplut', 'zaplut', 'yazva', 'sovyan', ...many(d, 'zaplut')], FOE, 46, 40);
    m.group(['tumbig', 'yazva', 'zaplut', ...many(d, 'yazva')], FOE, 54, 29);
    m.group(['kukush', 'kukush', 'zhvach', 'zhvach'], FOE, 20, 15);
    m.group(['sovyan', 'zaplut', 'zhvach'], FOE, 73, 46);
    m.add('kuboid', CALM, 74, 12, { tag: 'kuboid' });
    const hp = [6200, 6800, 7000][d];
    m.add('evlamp', FOE, 68, 17, { tag: 'evlamp', hp, maxHp: hp, face: -0.6 });
    m.group(['yazva', 'yazva', 'zaplut', ...many(Math.min(1, d), 'zaplut')], FOE, 66, 21, { tag: 'suite' });
    for (let i = 0; i < 3; i++) m.add('grigoriy', CALM, 29 + i * 1.5, 34.5, { passive: true, tag: 'grig' });
    m.add('oguzok', CALM, 76, 47);
    m.vars.phase = 0;
    m.vars.late = 360;
    m.goal('up', 'Поднимитесь к Кубоиду');
    say(m, 0.5, [
      ['artem', 'Тут я убегал. Вон следы. Они ведут вниз, а мы идём вверх, поэтому читать их надо с конца.'],
      ['parmezanna', 'Процессия, за мной. То есть за большой мягкой.'],
      ['myasochka', 'Фыр.'],
    ]);
  },
  triggers: [
    ['grig', (m) => m.within(30, 39, 5) && !foes(m, 30, 38, 8).length, (m) => m.ask('grig', 'grigoriy', 'Опять ты. Извинись.', ['Извините. Теперь я знаю за что', 'Теперь ваша очередь'])],
    ['near', (m) => m.within(66, 21, 9.5), (m) => {
      m.done('up');
      if (m.side === 'open') m.sideDone();
      m.goal('talk', 'Выслушайте Евлампия. Обычно это больно');
      m.talk([['evlamp', 'Летописец. Сыр. И подушка. Кого из вас сначала?'], ['artem', 'Меня. Я первый начал.']]);
    }],
  ],
  choose(m, id, pick) {
    const w = m.w;
    if (id === 'grig') {
      if (!pick) {
        for (const g of w.tagged('grig')) {
          g.owner = HUMAN;
          g.passive = false;
          g.homeX = g.x;
          g.homeY = g.y;
        }
        m.talk([['grigoriy', 'Вот. Вот так и надо было. Мы три дня без него сидим, нам самим неуютно.'], ['grigoriy', 'Мы с вами. Бланк не нужен.']]);
      } else {
        for (const g of w.tagged('grig')) {
          g.owner = FOE;
          g.passive = false;
        }
        m.talk([['grigoriy', 'Мы?! Извиняться?!'], ['diktor', 'Григории покраснели по всей длине.']]);
      }
      return;
    }
    const key = KEYS[m.vars[`o${pick}`]];
    m.flags.last = key;
    const cakes = m.spoons + (m.vars.spoon ?? 0);
    const text = [...LAST[key].text];
    if (key === 'seal' && m.flags.book === 'who') text.unshift('Как закрывать, было написано в книге, которая сгорела. Поэтому закрывали по памяти, и куб лёг немного криво.');
    if (m.side === 'done') text.push('Внизу последней страницы оставалось место на одну строчку. Артём написал: «Это я его выпустил». И не съел.');
    m.ending = { title: LAST[key].title, text, fates: told(m.flags, key, cakes) };
    m.win(LAST[key].title);
  },
  tick(m) {
    const w = m.w;
    const v = m.vars;
    mend(m, 'Евлампий сказал каждому своё, и все сели. Стало очень тихо и очень справедливо.', 14);
    if (m.gift('p12') && w.tick % 60 === 0) for (const e of w.mine(HUMAN)) if (e.isUnit) w.addBuff(e, 'kashka', 4);
    if (!m.was('near')) {
      if (m.time > v.late) m.sideFail();
      m.meter = m.side === 'open' ? { name: 'Туман закрывает дорогу', value: Math.max(0, v.late - m.time), max: 360, low: v.late - m.time < 60 } : null;
      return;
    }
    const o = w.tagged('evlamp')[0];
    if (!o) return;
    const k = o.hp / o.maxHp;
    m.meter = { name: 'Едкий Евлампий', value: o.hp, max: o.maxHp };
    const phase = k < 0.28 ? 3 : k < 0.55 ? 2 : k < 0.8 ? 1 : 0;
    if (phase > v.phase) {
      v.phase = phase;
      const f = m.flags;
      const hit = (id: string, ok: boolean, sec: number): void => {
        const e = m.hero(id);
        if (!e) return;
        w.emit({ t: 'cast', id: o.id, ab: 'cross', x: e.x, y: e.y, r: 2 });
        w.addBuff(e, ok ? 'proud' : 'acrid', sec);
        if (!ok) w.addBuff(e, 'stun', 2.5);
      };
      if (phase === 1) {
        for (let i = 0; i < 3; i++) w.give(m.add('mishen', HUMAN, 52 + i * 1.3, 29), { t: 'amove', x: o.x, y: o.y });
        m.after(7, () => m.say('mishen', 'Верёвку несём! Кто взял середину? Середину кто-нибудь взял?'));
        const ok = f.honest !== 'hid';
        hit('artem', ok, ok ? 60 : 30);
        m.talk(ok ? [['evlamp', 'Это ты меня выпустил.'], ['artem', 'Я. Все уже знают. Давайте следующее.']] : [['evlamp', 'Это ты меня выпустил. Они знают?'], ['artem', '...'], ['diktor', 'Артём посмотрел на своих и сел. Чернильница перевернулась.']]);
      }
      if (phase === 2) {
        const ok = f.parm === 'told' || f.trick === 'own';
        hit('parmezanna', ok, ok ? 60 : 18);
        m.talk(ok ? [['evlamp', 'Тебя придумали, чтобы продать сыр.'], ['parmezanna', 'Да. И как разошёлся!']] : [['evlamp', 'Тебя придумали, чтобы продать сыр. И свита знала раньше тебя.'], ['parmezanna', 'Это... да. Минуту. Мне нужна минута и зеркало.']]);
      }
      if (phase === 3) {
        v.yawn = w.tick + 20 * 8;
        w.halt(o);
        o.target = 0;
        o.passive = true;
        const b = m.hero('myasochka');
        if (b) w.addBuff(b, 'proud', 60);
        m.talk([['evlamp', 'А ты. Ты вообще ничего не понимаешь.'], ['myasochka', 'Хррр.'], ['evlamp', 'Нет, ты послушай. Ты никчёмная, ты... Она спит?'], ['valentin', 'Да. Продолжайте, она любит, когда бубнят.']]);
      }
      wave(m, [['zaplut', 'zaplut', 'yazva'], ['yazva', 'yazva', 'zaplut', 'sovyan'], ['tumbig', 'zaplut', 'zaplut']][phase - 1].concat(many(Math.min(1, w.diff), 'zaplut')), FOE, [58, 27], [66, 20]);
    }
    if (v.yawn && w.tick > v.yawn) {
      v.yawn = 0;
      o.passive = false;
    }
    if (o.hp < o.maxHp * 0.06 && !m.was('fin')) {
      m.fired.add('fin');
      o.safe = true;
      o.passive = true;
      w.halt(o);
      for (const e of w.mine(FOE)) if (e !== o) w.take(e, null, true);
      m.done('talk');
      m.talk([
        ['evlamp', 'Всё. Я всё сказал. Обычно к этому месту уже никого нет.'],
        ['mishen', 'Верёвка готова. Куб рядом. Говорите, куда тянуть.'],
        ['artem', 'Подождите. Дайте перо.'],
      ]);
      const keys = [0];
      if (m.flags.book === 'who' && m.flags.honest !== 'hid') keys.push(1);
      if (m.spoons + (v.spoon ?? 0) >= 10) keys.push(2);
      keys.forEach((q, i) => (v[`o${i}`] = q));
      m.after(9, () => m.ask('last', 'artem', 'Последняя строчка. Что я пишу?', keys.map((q) => LINES[KEYS[q]])));
      return;
    }
    if (m.was('fin') || v.yawn) return;
    v.word ??= w.tick + 160;
    if (w.tick > v.word) {
      v.word = w.tick + 20 * [12, 10, 9][w.diff];
      const prey = w.mine(HUMAN).filter((e) => e.isUnit && near(e, o.x, o.y, 6));
      if (prey.length) {
        w.emit({ t: 'cast', id: o.id, ab: 'blot', x: o.x, y: o.y, r: 6 });
        puffs(m, o.x, o.y, 5);
        for (const e of prey) {
          w.harm(e, 18 + w.diff * 6, o);
          if (e.def.id !== 'myasochka') w.addBuff(e, 'slow', 2.5);
        }
      }
    }
  },
};

export const son: MissionDef = {
  id: 'son', n: 55, draft: true, title: 'Сон Толстомясочки', place: 'Нигде, но мягко', theme: 'sky', sides: ['dairy', 'wild'],
  brief: [
    'Вкладыш. Толстомясочке положили на язык медовый огузок, и ей приснилось вот что.',
    'Огузков надо съесть двадцать шесть, пока не проснулась. Каждый огузок немного продлевает сон. Калачи с крыльями не есть.',
  ],
  after: 'Утром Толстомясочка отказалась от завтрака. Баба Жуля потрогала ей лоб и позвала Деда Ченю посмотреть.',
  map() {
    const p = new Painter(56, 44, T.water, 551);
    for (const [x, y, r] of [[12, 22, 8], [28, 12, 7], [44, 22, 8], [28, 33, 7]] as [number, number, number][]) p.disc(x, y, r, T.grass, 0.6);
    p.road([[12, 22], [28, 12], [44, 22], [28, 33], [12, 22]], 2.4, T.path, [T.water]).road([[28, 12], [28, 33]], 1.8, T.path, [T.water]);
    return p;
  },
  setup(m) {
    m.w.rules.gentle = true;
    m.begin(12, 22);
    m.w.players[HUMAN].reveal = 1e9;
    const t = m.add('myasochka', HUMAN, 12, 22);
    m.level(t, 4);
    for (const a of ['snort', 'flop', 'nap']) m.w.learn(t, a);
    m.group(['osa', 'osa'], FOE, 28, 22);
    m.vars.ate = 0;
    m.vars.left = [95, 80, 68][m.w.diff];
    m.goal('eat', 'Съедено огузков: 0 из 26');
    say(m, 0.5, [['myasochka', 'Пых!'], ['diktor', 'Во сне Толстомясочка бегала. Наяву у неё только подрагивала лапа.']]);
  },
  triggers: [
    ['half', (m) => m.vars.ate >= 13, (m) => {
      m.say('pchelisey', 'Доставка в сон. Адрес странный, но я нашёл.');
      wave(m, many(3 + m.w.diff, 'osa'), FOE, [50, 40], [28, 22]);
    }],
  ],
  tick(m) {
    const w = m.w;
    const v = m.vars;
    const t = m.hero('myasochka');
    if (!t) return m.lose('Толстомясочка упала во сне и проснулась под печкой. Огузков там не было.');
    v.left -= 0.25;
    const now = w.tagged('cake');
    if (now.length < 7) {
      const isle = [[12, 22], [28, 12], [44, 22], [28, 33]][w.rng.int(4)];
      const x = isle[0] + w.rng.range(-5, 5);
      const y = isle[1] + w.rng.range(-5, 5);
      if (w.grid.walk(x, y)) m.add('krosh', CALM, x, y, { tag: 'cake' });
    }
    for (const c of now)
      if (near(c, t.x, t.y, 1.5)) {
        w.vanish(c);
        w.emit({ t: 'pick', what: 'krosh', x: c.x, y: c.y });
        w.addBuff(t, 'haste', 5);
        w.addBuff(t, 'sweet', 8);
        v.ate++;
        v.left += 2.4;
        m.goal('eat', `Съедено огузков: ${v.ate} из 26`);
        if (v.ate >= 26) {
          m.done('eat');
          return m.win('Толстомясочка съела последний огузок, вздохнула и перевернулась на другой бок. Печка скрипнула.');
        }
      }
    m.meter = { name: 'До утра', value: Math.max(0, v.left), max: 100, low: v.left < 15 };
    if (v.left <= 0) m.lose('Утро. Толстомясочка проснулась голодной и обиделась на рассвет.');
  },
};
