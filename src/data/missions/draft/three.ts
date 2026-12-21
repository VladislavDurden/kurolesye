import { T } from '../../../sim/grid';
import { hypot } from '../../../sim/fmath';
import type { Entity } from '../../../sim/entity';
import type { Mission, MissionDef } from '../../../sim/mission';
import { Painter } from '../../../sim/painter';
import { CALM, FOE, HUMAN } from '../../../sim/types';
import { alive, foes, many, mend, near, puffs, say, trio, wave } from './util';

const BOOKS: [number, number][] = [[20, 16], [27, 14], [34, 14], [41, 16], [18, 24], [43, 24], [20, 32], [27, 34], [34, 34], [41, 32], [28, 24], [33, 24]];
const HOLES: [number, number][] = [[5, 24], [56, 24], [30, 45]];
const TITLES = ['«Как солить тень»', '«Хрычи: за и против»', '«Опись описей»', '«Пятки. Смех. Причины»', '«Дороги, которых нет»', '«Сны, прошитые ниткой»', '«Кто первый начал»', '«Полный список неполного»', '«Гыча без огня»', '«О пользе ям»', '«Письма без адреса»', '«Пустая, но важная»'];

export const p9: MissionDef = {
  id: 'p9', n: 49, draft: true, title: 'Кто взял книгу', place: 'Грибной архив, читальный зал', theme: 'cave', sides: ['dairy', 'wild'],
  brief: [
    'Страница виноватая. Я помогаю в архиве у Грибного Архивариуса. Он помнит, где что лежит, а я помню, что я туда положил. Обычно это разные места.',
    'В архиве есть две книги про Евлампия. Я точно знаю, что они есть, потому что одну я [клякса].',
    'Евлампий тоже знает. Читать он не любит, поэтому послал жвачников: они унесут всё, что с обложкой.',
  ],
  ink: ['начал есть с оглавления'],
  after: 'Архивариус пересчитал книги и сказал, что столько не было никогда. Он не уточнил, больше или меньше.',
  side: { goal: 'Потеряйте не больше одной книги', gift: 'Архивариус даст закладку: в Старом Зазеркалье откроется короткая дверь' },
  map() {
    const p = new Painter(62, 50, T.rock, 491);
    p.disc(30.5, 24, 15, T.stone, 0.5).road([[5, 24], [18, 24]], 2.2, T.path, undefined, 0.3).road([[56, 24], [43, 24]], 2.2, T.path, undefined, 0.3).road([[30, 45], [30, 34]], 2.2, T.path, undefined, 0.3);
    p.disc(9, 38, 3, T.dew, 0.4).road([[9, 38], [14, 30], [20, 28]], 1.4, T.stone, undefined, 0.3).disc(52, 10, 3, T.stone).road([[52, 10], [42, 16]], 1.4, T.stone, undefined, 0.3);
    return p;
  },
  setup(m) {
    const w = m.w;
    w.rules.gentle = true;
    m.begin(30, 26);
    trio(m, 30, 27, 6);
    m.group(['valentin', 'syrok', 'syrok', 'syrok', 'terka', 'terka'], HUMAN, 28, 30);
    if (m.flags.rimma === 'free') m.add('rimma', HUMAN, 34, 29);
    m.add('arhiv', CALM, 30.5, 20, { passive: true, tag: 'arhiv' });
    m.vars.n = m.gift('p2') ? 12 : 10;
    for (let i = 0; i < m.vars.n; i++) {
      const [x, y] = BOOKS[i];
      m.add('polka', CALM, x, y - 1.5);
      m.add('kniga', CALM, x, y, { tag: `book${i}` });
    }
    m.add('oguzok', CALM, 53, 9);
    m.vars.wave = 0;
    m.vars.lost = 0;
    m.vars.next = m.gift('p2') ? 30 : 18;
    m.goal('books', 'Сберегите книги. Должно остаться хотя бы шесть');
    say(m, 0.5, [
      ['arhiv', 'Артём. Ты опять ставишь по росту. Я просил по важности.'],
      ['artem', 'Важные все были одного роста.'],
      ['arhiv', m.gift('p2') ? 'Страницы твои мне принесли. Почерк узнал, содержание нет. Заходите, полки открыты все.' : 'Две полки заперты, ключ я убрал в надёжное место. Место я тоже убрал.'],
    ]);
  },
  triggers: [
    ['grab', (m) => (m.vars.grabs ?? 0) >= 1, (m) => m.talk([['arhiv', 'Понёс! С обложкой! Поймайте, она библиотечная!'], ['valentin', 'Упавшую книгу достаточно тронуть. Она сама захочет на место.']])],
    ['done', (m) => m.vars.wave >= 7 && m.time > m.vars.next - 20 && !m.w.mine(FOE).length, (m) => {
      m.done('books');
      if (m.vars.lost <= 1) m.sideDone();
      else m.sideFail();
      m.talk([
        ['evlamp', 'Столько книг, и никто не читал. Вы бы видели, как они на вас смотрят.'],
        ['diktor', 'Книгам стало стыдно, что их не читали. От стыда они покраснели, а потом задымились.'],
        ['arhiv', 'Горят обе про него! Артём, рук у тебя две, но книги тяжёлые!'],
      ]);
      m.after(10, () => m.ask('book', 'arhiv', 'Одну вытащишь! Которую?', ['«Как запечатывать. Издание второе, надкушенное»', '«Кто такой Евлампий. Без картинок»']));
    }],
  ],
  choose(m, _id, pick) {
    m.flags.book = pick ? 'who' : 'seal';
    if (pick) m.talk([['artem', 'Тут написано, что он был писарем. У Братьев. Писал всё, что видит, и ничего не вычёркивал.'], ['parmezanna', 'И что с ним сделали?'], ['artem', 'Дальше страница съедена. Кажется, это я.']]);
    else m.talk([['artem', '«Возьмите куб потяжелее. Положите сверху. Не извиняйтесь». Всё, дальше реклама гычи.'], ['valentin', 'Коротко. Настораживает.']]);
    m.after(9, () => m.win(pick ? 'Вторая книга сгорела от стыда. Как запечатывать, теперь придётся догадываться.' : 'Вторая книга сгорела от стыда. Кто такой Евлампий, теперь знает только Евлампий.'));
  },
  tick(m) {
    const w = m.w;
    const v = m.vars;
    mend(m, 'Свита зачиталась и не заметила, как вынесли шкаф, в котором она сидела.', 15);
    for (let i = 0; i < v.n; i++) {
      const s = v[`s${i}`] ?? 0;
      const [hx, hy] = BOOKS[i];
      if (s === 1) {
        const t = w.get(v[`c${i}`]);
        if (t) {
          v[`x${i}`] = t.x;
          v[`y${i}`] = t.y;
        } else {
          v[`s${i}`] = 2;
          m.add('kniga', CALM, v[`x${i}`], v[`y${i}`], { tag: `book${i}` });
          w.msg(HUMAN, `${TITLES[i]} упала. Троньте её`);
        }
      } else if (s === 2) {
        const b = w.tagged(`book${i}`)[0];
        if (b && w.list.some((e) => !e.dead && e.isUnit && e.owner === HUMAN && near(e, b.x, b.y, 1.5))) {
          b.x = b.px = hx;
          b.y = b.py = hy;
          v[`s${i}`] = 0;
          w.emit({ t: 'pick', what: 'kniga', x: hx, y: hy });
        }
      }
    }
    for (const e of w.tagged('thief')) {
      if (e.buff('panic')) continue;
      if (v[`w${e.id}`]) {
        w.addBuff(e, 'slow', 0.6);
        const [x, y] = HOLES[v[`d${e.id}`]];
        if (near(e, x, y, 2.2)) {
          const i = v[`w${e.id}`] - 1;
          v[`s${i}`] = 3;
          v.lost++;
          w.vanish(e);
          w.msg(HUMAN, `Унесли: ${TITLES[i]}`, true);
        } else if (!e.orders.length) w.give(e, { t: 'move', x, y });
        continue;
      }
      let best: Entity | null = null;
      let bi = -1;
      for (let i = 0; i < v.n; i++) {
        if ((v[`s${i}`] ?? 0) % 2) continue;
        const b = w.tagged(`book${i}`)[0];
        if (b && (!best || hypot(b.x - e.x, b.y - e.y) + ((i * 7 + e.id) % 5) * 2 < hypot(best.x - e.x, best.y - e.y) + ((bi * 7 + e.id) % 5) * 2)) {
          best = b;
          bi = i;
        }
      }
      if (!best) continue;
      if (near(e, best.x, best.y, 1.1)) {
        w.vanish(best);
        v[`s${bi}`] = 1;
        v[`c${bi}`] = e.id;
        v[`x${bi}`] = e.x;
        v[`y${bi}`] = e.y;
        v.grabs = (v.grabs ?? 0) + 1;
        v[`w${e.id}`] = bi + 1;
        e.passive = true;
        w.halt(e);
        v[`d${e.id}`] = HOLES.reduce((a, [x, y], i) => (hypot(x - e.x, y - e.y) < hypot(HOLES[a][0] - e.x, HOLES[a][1] - e.y) ? i : a), 0);
        w.emit({ t: 'ping', x: e.x, y: e.y });
      } else if (!e.orders.length || w.tick % 40 === 0) w.give(e, { t: 'move', x: best.x, y: best.y });
    }
    if (v.wave < 7 && m.time > v.next) {
      const k = ++v.wave;
      v.next = m.time + 32;
      const d = w.diff;
      const n = [2, 2, 3, 3, 4, 4, 5][k - 1] + (d > 1 && k > 2 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const [x, y] = HOLES[(k + i) % (k < 3 ? 2 : 3)];
        m.add('zhvach', FOE, x, y + (i % 3) - 1, { tag: 'thief', passive: true });
      }
      const [hx, hy] = HOLES[k % 3];
      if (k > 1) wave(m, [[], ['zaplut'], ['zaplut', 'yazva'], ['zaplut', 'zaplut'], ['kukush', 'kukush', 'zaplut'], ['tumbig', 'yazva'], ['tumbig', 'zaplut', 'zaplut', 'yazva']][k - 1].concat(many(d - 1, 'zaplut')), FOE, [hx, hy], [30, 26]);
      else w.emit({ t: 'ping', x: 5, y: 24 });
    }
    const left = v.n - v.lost;
    m.goal('books', `Сберегите книги: осталось ${left}, нужно хотя бы шесть. Волна ${v.wave} из 7`);
    if (left < 6) return m.lose('В архиве стало просторно. Архивариус сел на пустую полку и поставил себя по росту.');
    m.meter = v.wave < 7 ? { name: `До волны ${v.wave + 1}`, value: Math.max(0, v.next - m.time), max: 32 } : { name: 'Книги на месте', value: left, max: v.n };
  },
};

const OURS = 17;
const THEIRS = 43;

export const p10: MissionDef = {
  id: 'p10', n: 50, draft: true, title: 'Перетягивание ботвы', place: 'Остров мопсосвинов, главная лужа', theme: 'forest', sides: ['dairy', 'wild'],
  brief: [
    'Страница мокрая: её писали на пароме. Третий Брат Мишенев живёт на Острове мопсосвинов и судит состязания.',
    'Мопсосвины умные, у них гаечные ключи и расписание. Гостей они не бьют, а зовут тянуть ботву. Кто перетянет трижды, тому дают [клякса] или то, за чем он пришёл.',
    'Толстомясочка эту игру знает. Дома она играет в неё одна и всегда выигрывает.',
  ],
  ink: ['почётную грязь'],
  after: 'Мопсосвины пожали всем лапы и записали поражение в расписание, на четверг.',
  side: { goal: 'Выиграйте всухую, три к нулю', gift: 'Мопсосвины соберут на заставе две раклетницы' },
  map() {
    const p = new Painter(60, 40, T.water, 501);
    p.disc(30, 20, 14, T.grass, 0.6).disc(14, 20, 10, T.grass, 0.6).disc(46, 20, 10, T.grass, 0.6).rect(12, 17, 37, 7, T.mud).disc(30, 32, 4, T.grass).disc(30, 7, 3, T.grass);
    p.rect(OURS - 1, 14, 1, 13, T.path).rect(THEIRS + 1, 14, 1, 13, T.path);
    for (const [x, y] of [[22, 9], [38, 9], [22, 31], [38, 31]] as [number, number][]) p.disc(x, y, 1.4, T.tree, 0.4, [T.grass]);
    return p;
  },
  setup(m) {
    m.w.rules.gentle = true;
    m.begin(22, 21);
    m.w.players[HUMAN].reveal = 1e9;
    trio(m, 20, 20, 6);
    m.group(['valentin', 'syrok', 'syrok', 'syrok', 'terka'], HUMAN, 17, 24);
    if (m.flags.rimma === 'free') m.add('rimma', HUMAN, 18, 15);
    m.add('botva', CALM, 30, 20, { tag: 'botva' });
    m.add('mishen', CALM, 30, 13, { passive: true });
    m.add('oguzok', CALM, 30, 34);
    m.vars.us = 0;
    m.vars.they = 0;
    m.vars.next = 14;
    m.goal('tug', 'Перетяните ботву на свою половину: 0 из 3');
    say(m, 0.5, [
      ['mishen', 'Правила. Тянет тот, кто стоит у ботвы. Кто лежит, тот не тянет. Кто спит, тот не тянет, но выглядит хорошо.'],
      ['mops', 'Чертёж победы готов. Осталось собрать.'],
      ['artem', 'Толстомясочка тянет за четверых. Герои за двоих. Остальные за себя.'],
      ['myasochka', 'Пых-пых-пых.'],
    ]);
  },
  triggers: [
    ['cake', (m) => (m.vars.us + m.vars.they) >= 1, (m) => m.talk([['pchelisey', 'Доставка болельщиков! Огузки сбрасываю на поле. Кто большая, та пусть и ест.'], ['valentin', 'После огузка она тянет за шестерых. Недолго, но с чувством.']])],
    ['bro', (m) => m.vars.us >= 2, (m) => m.talk([['mishen', 'Что-то лицо у вашего зелёного знакомое. И у второго. И мишень как у меня.'], ['artem', 'Вы братья.'], ['mishen', 'Судья не может быть братом. Дотяните, потом разберёмся.']])],
  ],
  tick(m) {
    const w = m.w;
    const v = m.vars;
    const b = w.tagged('botva')[0];
    if (!b) return;
    if (v.us >= 3 || v.they >= 3) return;
    mend(m, 'Свита села в лужу и не захотела вставать. В луже оказалось тепло.', 12);
    if (v.wait) {
      if (m.time < v.wait) return;
      v.wait = 0;
      b.x = b.px = 30;
      w.emit({ t: 'ping', x: 30, y: 20 });
    }
    const round = v.us + v.they;
    const want = [4, 5, 5, 6, 7][round] + w.diff;
    if (m.time > v.next && w.mine(FOE).length < want) {
      v.next = m.time + [4.4, 3.8, 3.6][w.diff];
      w.give(m.add('mops', FOE, 52, 17 + (w.tick % 7)), { t: 'amove', x: b.x + 2, y: 20 });
    }
    if (w.tick % 60 === 0) for (const e of w.mine(FOE)) if (!e.target && !e.orders.length && !near(e, b.x, 20, 3)) w.give(e, { t: 'amove', x: b.x + 1.5, y: 18.5 + (e.id % 4) });
    if (m.was('cake') && m.time > (v.cake ?? 0)) {
      v.cake = m.time + 20;
      m.add('krosh', CALM, 20 + w.rng.range(0, 8), w.rng.range(18, 23), { tag: 'cake' });
    }
    const big = m.hero('myasochka');
    if (big) {
      const c = w.list.find((e) => e.tag === 'cake' && near(e, big.x, big.y, 1.8));
      if (c && !c.dead) {
        w.vanish(c);
        w.addBuff(big, 'sweet', 14);
        w.emit({ t: 'pick', what: 'krosh', x: big.x, y: big.y });
      }
    }
    const out = (e: Entity): boolean => e.buffs.some((q) => ['sleep', 'stun', 'panic', 'lost', 'napping', 'flopped', 'eating'].includes(q.id));
    let pull = 0;
    for (const e of w.list) {
      if (e.dead || !e.isUnit || e.owner === CALM || !near(e, b.x, 20, 5.5) || out(e)) continue;
      const k = e.owner === FOE ? 1.5 : e.def.id === 'myasochka' ? (e.buff('sweet') ? 6 : 4) : e.def.hero ? 2 : 1;
      pull += e.owner === FOE ? k : -k;
    }
    const step = Math.max(-0.16, Math.min(0.16, pull * 0.014));
    if (m.time > 12) b.x += step;
    b.px = b.x;
    m.meter = { name: pull < -0.5 ? 'Ботва едет к нам' : pull > 0.5 ? 'Ботва едет к ним' : 'Ботва думает', value: THEIRS - b.x, max: THEIRS - OURS };
    if (b.x <= OURS || b.x >= THEIRS) {
      const ours = b.x <= OURS;
      if (ours) v.us++;
      else {
        v.they++;
        m.sideFail();
      }
      v.wait = m.time + 9;
      w.emit({ t: 'pet', x: b.x, y: 20 });
      for (const e of w.mine(FOE)) {
        w.halt(e);
        w.move([e.id], 50, 20, false);
      }
      for (const e of w.mine(HUMAN)) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.35);
      m.goal('tug', `Перетяните ботву на свою половину: ${v.us} из 3, у мопсосвинов ${v.they}`);
      if (v.they >= 3) return m.lose('Мопсосвины перетянули. Ботву они сварили, а нас пригласили на обед как проигравших.');
      if (v.us >= 3) {
        m.done('tug');
        if (!v.they) m.sideDone();
        m.talk([['mops', 'Чертёж был верный. Ошибка в исходных данных: она мягкая.'], ['mishen', 'Победа гостей. Всё, я больше не судья. Можно брататься.'], ['parmezanna', 'Братьев трое, а имён ни одного. Как же вы друг друга зовёте?'], ['mishen', 'Громко.']]);
        m.after(11, () => m.win('Третьего брата увезли на том же пароме. Паром накренился от важности.'));
      } else m.say('mishen', ours ? 'Очко гостям. Ботву на середину.' : 'Очко хозяевам. Ботву на середину.');
    }
  },
};

const STAFFS: [number, number][] = [[13.5, 42.5], [40.5, 54.5], [67.5, 42.5]];
const PATHS: [number, number][] = [[4, 30], [40, 62], [76, 30]];
const NAMES = ['первого', 'второго', 'третьего'];

export const p11: MissionDef = {
  id: 'p11', n: 51, draft: true, title: 'Три посоха', place: 'Раковина на горе, выше облаков', theme: 'sky', sides: ['dairy', 'wild'],
  brief: [
    'Страница высокая. На горе стоит Раковина, и мир в ней варится. Если не мешать, пригорает. Раньше её мешали Братья Мишеневы, а потом забыли зачем.',
    'Если размешать как следует, Раковина откроет дверь в Старое Зазеркалье. Там всё ещё [клякса], и можно спросить у первых, что делать с Евлампием.',
    'Посоха три, братьев три, рук у нас меньше, чем нужно. Придётся разойтись. Я никогда не писал про три места сразу, поэтому не обижайтесь, если строчки поедут.',
  ],
  ink: ['ничего не поделено'],
  after: 'Раковина открылась. Изнутри пахло мёдом и вчерашним днём.',
  side: { goal: 'Пусть все три посоха домешают почти одновременно, за полминуты', gift: 'ОНА запомнит вас и посветит на Террасах: туман там будет реже' },
  map() {
    const p = new Painter(82, 66, T.water, 511);
    p.disc(40.5, 26, 11, T.stone, 0.6).disc(40.5, 26, 14, T.grass, 0.6, [T.water]);
    for (const [x, y] of STAFFS) p.disc(x, y, 7, T.grass, 0.6).disc(x, y, 2.6, T.stone, 0.4);
    p.road([[31, 32], [13, 42]], 2, T.path, [T.water, T.grass]).road([[40, 36], [40, 54]], 2, T.path, [T.water, T.grass]).road([[50, 32], [67, 42]], 2, T.path, [T.water, T.grass]);
    p.road([[13, 42], [4, 30]], 1.6, T.path, [T.water, T.grass]).road([[67, 42], [77, 30]], 1.6, T.path, [T.water, T.grass]).road([[40, 54], [40, 63]], 1.6, T.path, [T.water, T.grass]);
    p.disc(62, 10, 4, T.grass).road([[50, 20], [62, 10]], 1.3, T.path, [T.water, T.grass]);
    return p;
  },
  setup(m) {
    const w = m.w;
    w.rules.gentle = true;
    w.night = true;
    m.begin(40, 30);
    trio(m, 40, 30, 7);
    m.group(['valentin', 'syrok', 'syrok', 'syrok', 'syrok', 'terka', 'terka', 'terka'], HUMAN, 36, 32);
    if (m.flags.rimma === 'free') m.add('rimma', HUMAN, 45, 32);
    if (m.gift('p7')) m.add('efros', CALM, 41, 33, { passive: true });
    m.add('rakovina', CALM, 40, 21);
    m.add('ona', CALM, 48, 18, { passive: true });
    STAFFS.forEach(([x, y], i) => {
      m.add('posoh', CALM, x, y);
      m.add('mishen', HUMAN, 36 + i * 4.5, 27, { tag: `bro${i}` });
      m.vars[`p${i}`] = 0;
    });
    if (m.gift('p8')) for (let i = 0; i < 5; i++) m.add('polip', CALM, 13 + Math.cos(i * 1.26) * 2.4, 42 + Math.sin(i * 1.26) * 2.4, { passive: true, safe: true });
    m.add('oguzok', CALM, 63, 9);
    m.vars.wave = 0;
    m.vars.next = 40;
    m.goal('mix', 'Поставьте по Брату у каждого посоха и охраняйте, пока мешают');
    say(m, 0.5, [
      ['mishen', 'Сначала решим, кто главный. Без главного мешать нельзя, будут комки.'],
      ['mishen', 'Я.'],
      ['mishen', 'Нет, я.'],
      ['valentin', 'Пусть решит кто-нибудь посторонний. Летописец, например.'],
    ]);
    m.after(9, () => m.ask('chief', 'mishen', 'Записывай. Кто из нас главный?', ['Первый: он был в кубе и ждал', 'Второй: он спал и не спорил', 'Третий: он судил честно', 'Никто. Мешайте вместе']));
  },
  triggers: [
    ['ona', (m) => m.vars.wave >= 2, (m) => m.talk([['ona', 'Мешают. Давно не мешали. Было тихо, я даже соскучилась.'], ['artem', 'ОНА с нами разговаривает?'], ['ona', 'Я смотрю. Разговаривать приходится, когда не понимают.']])],
    ['half', (m) => [0, 1, 2].filter((i) => m.vars[`p${i}`] >= 100).length >= 1, (m) => m.say('mishen', 'У меня готово. Без комков. Почти.')],
  ],
  choose(m, _id, pick) {
    m.flags.chief = pick < 3 ? pick + 1 : 'none';
    if (pick < 3) {
      const b = m.w.tagged(`bro${pick}`)[0];
      if (b) {
        b.maxHp += 500;
        b.hp = b.maxHp;
        m.w.addBuff(b, 'proud', 9999);
      }
      m.talk([['mishen', `Записал ${NAMES[pick]}? Хорошо. Остальным легче, можно не думать.`]]);
    } else {
      for (let i = 0; i < 3; i++)
        for (const b of m.w.tagged(`bro${i}`)) {
          b.maxHp += 180;
          b.hp = b.maxHp;
        }
      m.talk([['mishen', 'Никто? А так можно было?'], ['mishen', 'Триста лет спорили, а надо было просто посторонних спросить.']]);
    }
  },
  tick(m) {
    const w = m.w;
    const v = m.vars;
    if (v.open) return;
    mend(m, 'На горе не осталось никого, кто помнит, зачем мешали. Подгорело.', 18);
    let done = 0;
    STAFFS.forEach(([x, y], i) => {
      const key = `p${i}`;
      if (v[key] >= 100) {
        done++;
        return;
      }
      const b = w.tagged(`bro${i}`)[0];
      if (!b) {
        v[`b${i}`] ||= w.tick + 400;
        if (w.tick > v[`b${i}`]) {
          v[`b${i}`] = 0;
          m.add('mishen', HUMAN, 40, 27, { tag: `bro${i}` });
          w.msg(HUMAN, 'Брат посидел у Раковины и готов снова');
        }
      }
      const at = [0, 1, 2].some((k) => w.tagged(`bro${k}`).some((e) => near(e, x, y, 3.2)));
      const bad = foes(m, x, y, 4.5).length;
      if (at && !bad) v[key] = Math.min(100, v[key] + (i === 0 && m.gift('p8') ? 0.18 : 0.13));
      else if (!at) v[key] = Math.max(0, v[key] - 0.04);
      if (v[key] >= 100) {
        done++;
        v.first ??= m.time;
        v.last = m.time;
        w.emit({ t: 'pet', x, y });
      }
    });
    m.goal('mix', `Посохи: ${[0, 1, 2].map((i) => `${Math.floor(v[`p${i}`])}%`).join(', ')}. Брат должен стоять у посоха, чужих рядом быть не должно`);
    if (m.gift('p7') && w.tick % 40 === 0) for (const e of w.mine(HUMAN)) if (e.isUnit) w.addBuff(e, 'rest', 3);
    if (m.time > v.next) {
      const k = ++v.wave;
      v.next = m.time + [40, 34, 30][w.diff];
      const pool = ['zaplut', 'yazva', 'kukush', 'sovyan', 'zhvach', 'tumbig'];
      for (let i = 0; i < 3; i++) {
        if (k === 1 && i !== 1) continue;
        const n = Math.min(4, 1 + Math.floor((k + i) / 3)) + (w.diff > 1 && k % 2 ? 1 : 0);
        const ids = Array.from({ length: n }, (_, q) => pool[(k + i * 2 + q) % (k > 4 ? 6 : 5)]);
        wave(m, ids, FOE, PATHS[i], [STAFFS[i][0], STAFFS[i][1]]);
      }
    }
    m.meter = { name: 'До рассвета', value: Math.max(0, 480 - m.time), max: 480, low: m.time > 400 };
    if (done === 3) {
      v.open = 1;
      m.meter = null;
      m.done('mix');
      if (v.last - v.first <= 30) m.sideDone();
      else m.sideFail();
      w.emit({ t: 'look', x: 40, y: 24 });
      m.talk([['ona', 'Размешали. Дверь растёт, не наступите.'], ['mishen', 'Мы дальше не пойдём. Мы там уже были, и там были мы.'], ['parmezanna', 'Там правда всё было вместе?'], ['ona', 'Там была я, и ОНО тоже было я. Идите, пока дверь помнит, что она дверь.']]);
      m.after(12, () => m.win('Дверь выросла из Раковины, как зуб. За ней было светло и слишком давно.'));
    } else if (m.time > 480) m.lose('Рассвело. Раковина закрылась, а мир слегка пригорел снизу. Этого почти никто не заметит, но мы заметили.');
  },
};

const DOORS: [number, number, number, number][] = [
  [9, 55, 14, 8], [18, 55, 38, 55], [21, 11, 40, 8], [46, 58, 66, 55], [48, 11, 64, 10], [74, 58, 69, 9], [76, 17, 86, 32], [13, 65, 74, 11],
];

const doorAt = (i: number, side: number): [number, number] => [DOORS[i][side * 2], DOORS[i][side * 2 + 1]];

const openDoor = (m: Mission, i: number): void => {
  for (const s of [0, 1]) {
    const [x, y] = doorAt(i, s);
    m.add('dver', CALM, x, y, { tag: `door${i}` });
  }
};

export const p12: MissionDef = {
  id: 'p12', n: 52, draft: true, title: 'Дверь, которая росла', place: 'Старое Зазеркалье, до зеркал', theme: 'old', sides: ['dairy', 'wild'],
  brief: [
    'Страница, которой раньше не было. Старое Зазеркалье сложено из медовых кирпичей, а двери тут растут из земли, как грибы.',
    'Каждая дверь ведёт в чей-нибудь сон. Спящих лучше не будить, а то [клякса], и придётся искать другую.',
    'Где-то здесь стоит Целое. Это ОНО и ОНА, пока их не стало двое. Говорят, Целое помнит, за что закрыли Евлампия. И ещё здесь чан, про который Пармезанна не спрашивает, но думает.',
  ],
  ink: ['дверь закроется вместе с тобой'],
  after: 'Дверь закрылась сама. На её месте осталась ямка, и дед Ченя потом сказал, что хорошая.',
  side: { goal: 'Побывайте во всех пяти снах', gift: 'Пчелисей соберёт пять сонных огузков, и в последней битве свои будут лечиться быстрее' },
  map() {
    const p = new Painter(96, 74, T.water, 521);
    for (const [x, y, r] of [[13, 61, 9], [16, 14, 9], [41, 61, 9], [43, 14, 9], [69, 61, 9], [69, 16, 10], [86, 38, 9]] as [number, number, number][]) p.disc(x, y, r, T.grass, 0.6).disc(x, y, r * 0.45, T.stone, 0.5);
    p.disc(12, 18, 2.4, T.dew).disc(20, 18, 2, T.mud).disc(46, 65, 2, T.path).disc(38, 17, 2.4, T.path);
    for (const [x, y] of [[8, 11], [21, 8], [36, 8], [50, 18], [35, 66], [63, 66], [76, 66], [76, 24], [62, 22], [92, 42], [81, 43]] as [number, number][]) p.disc(x, y, 1, T.tree, 0.4, [T.grass]);
    return p;
  },
  setup(m) {
    const w = m.w;
    w.rules.gentle = true;
    m.begin(13, 61);
    trio(m, 13, 61, 8);
    m.group(['valentin', 'syrok', 'syrok', 'syrok', 'terka', 'terka'], HUMAN, 10, 64);
    if (m.flags.rimma === 'free') m.add('rimma', HUMAN, 17, 64);
    for (const i of [0, 1, 2, 3, 4, 5]) openDoor(m, i);
    if (m.gift('p9')) openDoor(m, 7);
    const d = w.diff;
    m.group(['patsanoid', 'patsanoid', 'gromik', ...many(d, 'patsanoid')], FOE, 17, 17, { ink: true });
    m.add('frog', CALM, 20, 18);
    m.group(['klerk', 'klerk', 'bankir', 'auditor', 'bankir', ...many(d, 'klerk')], FOE, 42, 64, { ink: true });
    m.add('stol', CALM, 37.5, 61.5);
    m.add('kazna', CALM, 46.5, 62.5);
    m.group([...many(6 + d, 'osa')], FOE, 45, 17);
    for (const [x, y] of [[40, 16], [42, 19], [46, 12], [38, 13]] as [number, number][]) m.add('krosh', CALM, x, y, { tag: 'cake' });
    m.group(['mishen', 'mishen', 'mishen'], FOE, 70, 63, { ink: true });
    m.group(['yazva', 'yazva', ...many(d, 'yazva')], FOE, 65, 64);
    m.add('kuboid', CALM, 69, 67);
    m.add('chan', CALM, 69.5, 16.5);
    m.group(['jongl', 'jongl', 'korova', 'korova', 'jongl', ...many(d, 'korova')], FOE, 70, 22, { ink: true });
    m.add('celoe', CALM, 87.5, 37.5);
    m.add('oguzok', CALM, 11, 7);
    m.vars.cool = 0;
    m.vars.seen = 0;
    m.goal('who', 'Найдите сон, в котором помнят Евлампия');
    m.goal('chan', 'Найдите Молочный чан');
    say(m, 0.5, [
      ['diktor', 'Небо тут было другое. Оно висело ниже и не притворялось, что его нет.'],
      ['parmezanna', 'Кирпичи медовые. Не лизать. Валентин, я сказала не лизать.'],
      ['artem', 'Двери растут. К двери надо подойти, и она решит, что мы вошли.'],
      ...(m.gift('p9') ? ([['arhiv', 'Закладку я вам положил. Третья дверь, внизу. Короткая, пригнитесь.']] as [string, string][]) : []),
    ]);
  },
  triggers: [
    ['a', (m) => m.within(16, 14, 8), (m) => {
      m.vars.seen++;
      m.talk([['diktor', 'Это был сон про росу. Во сне роса доходила до пня и поворачивала обратно.'], ['akaky', m.flags.t_m10 ? 'Я сплю. Жабы квакают, а я иду. Не будите, я ещё не дошёл.' : 'Я сплю. Тут жаба, но она нарисованная. Почти не страшно.'], ['artem', 'Акакий, ты в моей другой книге.'], ['akaky', 'Я знаю. Там сыро.']]);
    }],
    ['b', (m) => m.within(41, 61, 8), (m) => {
      m.vars.seen++;
      m.talk([['krivin', 'Это сон о моей казне. Она полная. Не трогайте, проснусь бедным.'], m.flags.kazna === 'self' ? ['artem', 'Казна теперь в роще, господин Кривин.'] : ['artem', 'Хороший сон. Подробный, с описью.'], ['krivin', 'Вон.']]);
    }],
    ['c', (m) => m.within(43, 14, 8), (m) => {
      m.vars.seen++;
      m.talk([['valentin', 'Печка до горизонта. Огузки. И все калачи настоящие, кроме вон тех.'], ['parmezanna', 'Чей это сон?'], ['myasochka', 'Пых.'], ['diktor', 'Толстомясочка вошла в собственный сон и ничему не удивилась. Она тут бывала каждую ночь.']]);
    }],
    ['d', (m) => m.within(69, 61, 8), (m) => {
      m.vars.seen++;
      m.talk([
        ['mishen', 'Мешаем! Влево мешаем! Мир густеет!'],
        ['evlamp', 'Вы не туда мешаете. Триста лет не туда. Я записал.'],
        ['mishen', 'Вычеркни.'],
        ['evlamp', 'Не могу. Это правда. Я писарь.'],
      ]);
    }],
    ['dd', (m) => m.was('d') && !foes(m, 69, 61, 10).length, (m) => {
      m.done('who');
      m.talk([['diktor', 'Братья посовещались. Правда им не понравилась, а куб стоял рядом.'], ['artem', 'Они его закрыли за то, что он сказал. Не за то, что соврал.'], ['parmezanna', 'И он триста лет говорил это кубу.']]);
      if (m.flags.honest === 'hid') m.after(9, () => m.ask('late', 'parmezanna', 'Летописец, вы опять зелёный. Вы что-то хотите сказать?', ['Это я его выпустил. И молчал', 'Нет. Просто мёд']));
    }],
    ['e', (m) => m.within(69, 16, 9) && !foes(m, 69, 16, 11).length, (m) => {
      m.vars.seen++;
      m.done('chan');
      m.talk([
        ['diktor', 'В чане стояло молоко. Над чаном наклонился кто-то круглый и примерял молоку корону.'],
        ['joe', 'Так. Глаза есть, корона есть. Скажу всем, что принцесса. На принцессу придут, а уйдут с сыром.'],
        ['parmezanna', m.flags.parm === 'told' ? 'Это он. «Искренне твой». Я думала, будет выше.' : 'Это я? Там, в чане?'],
        ...(m.flags.parm === 'told' ? [] : ([['valentin', 'Да, ваше высочество. Летописец читал подпись. Я тоже. Простите нас обоих.']] as [string, string][])),
        ['joe', 'О, созрела. Ты фокус, милая. Хороший фокус. Что скажешь?'],
      ]);
      m.after(15, () => m.ask('trick', 'parmezanna', 'Все смотрят на меня. Летописец, запишите, что я ответила.', ['«Фокус так фокус. Зато удался»', '«Был фокус. Дальше я сама»']));
    }],
    ['open', (m) => m.was('dd') && !!m.vars.trick && m.time > (m.vars.at ?? 0), (m) => {
      openDoor(m, 6);
      m.goal('whole', 'Войдите в дверь у чана и найдите Целое');
      m.w.emit({ t: 'ping', x: 75, y: 18 });
      m.say('valentin', 'За чаном выросла дверь. Большая. Без ручки, но приветливая.');
      const lv = 5;
      for (const [i, id] of ['myasochka', 'parmezanna', 'artem'].entries()) {
        const e = m.add(id, FOE, 84 + i * 1.6, 42, { ink: true });
        m.level(e, lv);
        e.maxHp = e.hp = [1300, 900, 900][i] + m.w.diff * 140;
      }
    }],
    ['f', (m) => m.was('open') && m.within(86, 38, 8), (m) => m.talk([['diktor', 'Перед Целым стояли трое: такие же, только никогда не ошибавшиеся.'], ['artem', 'Это мы, если бы мы были правильные.'], ['parmezanna', 'Какие неприятные.']])],
    ['g', (m) => m.was('f') && !foes(m, 86, 38, 11).length && m.within(86, 38, 6), (m) => {
      m.done('whole');
      if (m.vars.seen >= 5) m.sideDone();
      else m.sideFail();
      m.talk([
        ['celoe', 'Мы пока вместе. Спрашивайте, пока мы одно и отвечаем хором.'],
        ['artem', 'Как закрыть Евлампия?'],
        ['celoe', 'Кубом можно. Уже пробовали. Он под кубом стал только громче.'],
        ['celoe', 'Правду нельзя закрыть. Её можно дослушать. Или усыпить. Или ответить ей.'],
        ['myasochka', 'Хррр.'],
        ['celoe', 'Вот она поняла.'],
      ]);
      m.after(15, () => m.win('Целое посмотрело им вслед двумя глазами. Потом один глаз отвернулся, и началось то, что началось.'));
    }],
  ],
  choose(m, id, pick) {
    if (id === 'late') {
      if (pick) m.say('parmezanna', 'Мёд. Хорошо. Мы ничего не слышали.');
      else {
        m.flags.honest = 'late';
        m.talk([['artem', 'Я подписал. Там была красивая графа.'], ['parmezanna', 'Долго же вы это носили. Оно, наверное, тяжёлое.'], ['myasochka', 'Пых.'], ['diktor', 'Толстомясочка прислонилась к Артёму. Стало тесно, но легче.']]);
      }
      return;
    }
    m.flags.trick = pick ? 'free' : 'own';
    m.vars.at = m.time + 9;
    m.vars.trick = 1;
    const p = m.hero('parmezanna');
    if (p) {
      p.maxHp += 90;
      p.hp = p.maxHp;
      m.w.addBuff(p, 'proud', 9999);
    }
    if (pick) m.talk([['joe', 'Сама? Без меня? А кто тебя придумал?'], ['parmezanna', 'Вы. Спасибо. До свидания.'], ['joe', 'Созрела окончательно. Горжусь. Обидно, но горжусь.']]);
    else m.talk([['joe', 'Ха! Моя школа.'], ['parmezanna', 'Ваша. Но кланяться буду я.'], ['joe', 'Будет туго, зови. Приду с колёсами.']]);
  },
  tick(m) {
    const w = m.w;
    const v = m.vars;
    mend(m, 'Свита уснула в чужом сне. Там её никто не ждал, но место нашлось.', 14);
    for (const e of w.list) {
      if (e.dead || e.owner !== HUMAN || e.def.id !== 'myasochka') continue;
      const c = w.list.find((q) => q.tag === 'cake' && !q.dead && near(q, e.x, e.y, 1.8));
      if (c) {
        w.vanish(c);
        w.addBuff(e, 'sweet', 40);
        e.hp = Math.min(e.maxHp, e.hp + 120);
      }
    }
    const us = alive(m);
    for (const e of us) if (v[`in${e.id}`] && !near(e, v.hx, v.hy, 2.6)) v[`in${e.id}`] = 0;
    if (w.tick < v.cool) return;
    for (let i = 0; i < DOORS.length; i++) {
      if (!w.tagged(`door${i}`).length) continue;
      for (const s of [0, 1]) {
        const [x, y] = doorAt(i, s);
        const who = us.find((e) => !v[`in${e.id}`] && near(e, x, y + 1.7, 1.25));
        if (!who) continue;
        const [tx, ty] = doorAt(i, 1 - s);
        const go = w.list.filter((e) => !e.dead && e.owner === HUMAN && e.isUnit && near(e, x, y, 17));
        go.forEach((e, k) => {
          const p = w.grid.nearest(tx + (k % 4) - 1.5, ty + 2 + Math.floor(k / 4)) ?? [tx, ty + 2];
          [e.x, e.y] = p;
          e.px = e.x;
          e.py = e.y;
          e.homeX = e.x;
          e.homeY = e.y;
          w.halt(e);
          v[`in${e.id}`] = 1;
        });
        v.hx = tx;
        v.hy = ty + 1.7;
        v.cool = w.tick + 30;
        w.emit({ t: 'tube', x, y });
        w.emit({ t: 'tube', x: tx, y: ty + 1 });
        w.emit({ t: 'look', x: tx, y: ty + 2 });
        puffs(m, tx, ty + 1, 2);
        return;
      }
    }
  },
};
