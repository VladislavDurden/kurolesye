import { T } from '../../../sim/grid';
import { hypot } from '../../../sim/fmath';
import type { Mission, MissionDef } from '../../../sim/mission';
import { Painter } from '../../../sim/painter';
import { CALM, FOE, HUMAN } from '../../../sim/types';
import { foes, many, mend, near, puffs, say, trio, wave } from './util';

const BEDS: [number, number][] = [[25, 14], [31, 17], [24, 21], [30, 24], [35, 20]];
const SNORT = 5;
const EXITS: [number, number][] = [[53, 8], [54, 24], [28, 44]];

export const p1: MissionDef = {
  id: 'p1', n: 41, draft: true, title: 'Огузок на завтрак', place: 'Плоскость, огород Бабы Жули', theme: 'forest', sides: ['dairy', 'wild'], sky: { at: 0, day: 200, dark: 80 },
  brief: [
    'Черновик. Никому не показывать, особенно мне. Начинаю с утра, потому что утром ещё ничего не случилось.',
    'Толстомясочка проснулась на печке у Бабы Жули. В огороде морковные пятки, вокруг огорода те, кто любит чужие морковные пятки. Толстомясочка их не бьёт. Она [клякса], и они уходят сами.',
    'Дальше я хотел написать про хорошую погоду. Но к обеду с Каменных Террас пришёл туман. Почему он пришёл, я знаю. Напишу на следующей странице, если не съем её.',
  ],
  ink: ['фыркает'],
  after: 'В яме Деда Чени оказалось сухо и просторно. Дед сказал, что копал её просто так.',
  side: { goal: 'Сохраните хотя бы четыре грядки', gift: 'Баба Жуля возьмёт с собой в яму полный котёл гычи' },
  map() {
    const p = new Painter(58, 50, T.grass, 411);
    p.border(3, T.tree).scatter(T.tree, 20, 1, 2.2, [[26, 19, 15], [15, 14, 7], [46, 40, 6]]).ridge([[43, 17], [50, 17.5]], 1.2).ridge([[34, 36], [36, 43]], 1.2).grove([[20, 42], [21, 46]], 1.6);
    p.road([[16, 18], [30, 20], [40, 30], [46, 40]], 1.6, T.path, [T.grass, T.tree]).road([[30, 20], [54, 24]], 1.3, T.path, [T.grass, T.tree]).road([[31, 16], [53, 8]], 1.2, T.path, [T.grass, T.tree]).road([[28, 26], [28, 45]], 1.2, T.path, [T.grass, T.tree]);
    p.disc(12, 34, 4, T.water).disc(17, 36, 2, T.dew).disc(11, 41, 2.4, T.grass, 0.4).road([[11, 41], [24, 34], [28, 26]], 1.4, T.grass, [T.tree]);
    return p;
  },
  setup(m) {
    const w = m.w;
    w.rules.gentle = true;
    m.begin(18, 18);
    m.add('izba', HUMAN, 14, 14);
    const t = m.add('myasochka', HUMAN, 17, 18);
    m.level(t, 1);
    w.learn(t, 'snort');
    m.add('zhulya', HUMAN, 19, 16.5, { tag: 'zhulya' });
    for (const [x, y] of BEDS) m.add('gryadka', HUMAN, x, y, { tag: 'bed' });
    m.add('yama', CALM, 46.5, 40.5);
    m.add('chenya', CALM, 44, 39, { passive: true, tag: 'ded' });
    m.add('oguzok', CALM, 11, 40);
    m.add('koksha', CALM, 40, 12);
    m.vars.wave = 0;
    m.vars.front = 0;
    m.goal('go', 'Дойдите до огорода');
    say(m, 0.5, [
      ['zhulya', 'Проснулась? Огузок на столе был. Был, я сказала, а не есть.'],
      ['myasochka', 'Пых.'],
      ['zhulya', 'Тогда иди сторожи пятки. Подойдёт кто, фыркни. Бить не надо, они и так нервные.'],
    ]);
  },
  triggers: [
    ['go', (m) => m.within(27, 19, 6, 'myasochka'), (m) => {
      m.done('go');
      m.goal('beds', 'Отпугните воришек: волна 0 из 5, нужны хотя бы три грядки');
      m.talk([['diktor', 'Морковные пятки торчали из грядки и ждали, что их пощекочут. Толстомясочка легла рядом и стала похожа на шестую грядку.'], ['chenya', 'Соседка, у вас там опять ходят. Я бы пришёл, да яма не ждёт.']]);
      m.vars.next = m.time + 9;
    }],
    ['fog', (m) => m.vars.wave >= 5 && !m.w.tagged('thief').length, (m) => {
      const z = m.w.tagged('zhulya')[0];
      m.done('beds');
      if (m.w.tagged('bed').length >= 4) m.sideDone();
      else m.sideFail();
      m.w.rules.mist = 0.3;
      m.add('pchelisey', HUMAN, 22, 20, { passive: true, tag: 'post' });
      m.goal('pit', 'Уведите Толстомясочку и Бабу Жулю в яму Деда Чени, пока не пришёл туман');
      m.talk([
        ['pchelisey', 'Срочная доставка. Огузки, четыре штуки. И туман, целиком. Огузки ваши, туман не заказывали, но он идёт сам.'],
        ['zhulya', 'Опять, значит. Мне бабка рассказывала. Бери ноги в лапы, пойдём к Чене.'],
        ['chenya', 'Лезьте. Я говорил, что яма пригодится. То есть не говорил, но думал.'],
      ]);
      if (z) m.w.emit({ t: 'ping', x: 46, y: 40 });
      m.vars.front = 1;
    }],
    ['late', (m) => m.vars.front > 16, (m) => {
      wave(m, ['zaplut', 'zaplut', 'yazva'], FOE, [5, 22], [22, 20]);
      m.talk([['zhulya', 'Там в тумане кто-то ходит.'], ['yazva', 'Никому ваш огород не нужен.'], ['zhulya', 'А вот это уже хамство.']]);
    }],
    ['end', (m) => m.vars.front > 0 && m.within(46, 40, 4.5, 'myasochka') && m.within(46, 40, 4.5, 'zhulya'), (m) => {
      m.done('pit');
      m.win('Все влезли. Последней влезла Толстомясочка, и яма стала меньше.');
    }],
  ],
  tick(m) {
    const w = m.w;
    if (!m.hero('myasochka')) return m.lose('Толстомясочка легла посреди огорода и решила, что на сегодня хватит.');
    if (!w.tagged('zhulya').length) return m.lose('Баба Жуля потерялась в тумане вместе с платком.');
    const beds = w.tagged('bed');
    const big = m.hero('myasochka')!;
    big.cds.snort = Math.min(big.cds.snort ?? 0, SNORT);
    big.mana = Math.min(big.maxMana, big.mana + 1.5);
    if (!m.was('fog') && beds.length < 3) return m.lose('Пятки растащили. Смеяться в огороде больше некому.');
    if (!m.was('go')) return;
    for (const e of w.tagged('thief')) {
      if (e.buff('panic')) {
        e.tag = 'gone';
        e.passive = true;
        e.target = 0;
        m.vars.scared = (m.vars.scared ?? 0) + 1;
        if (m.vars.scared === 1) m.say('zhulya', 'Во. Одного раза хватает, если от души.');
      }
      if (e.tag === 'thief' && !e.orders.length && !e.target && beds.length) {
        const b = beds.reduce((a, c) => (hypot(c.x - e.x, c.y - e.y) < hypot(a.x - e.x, a.y - e.y) ? c : a));
        w.give(e, { t: 'attack', id: b.id });
      }
    }
    for (const e of w.tagged('gone')) {
      const [ex, ey] = EXITS[e.id % 3];
      if (near(e, ex, ey, 3)) w.vanish(e);
      else if (e.orders[0]?.t !== 'move' && !e.buff('panic')) {
        w.halt(e);
        w.give(e, { t: 'move', x: ex, y: ey });
      }
    }
    if (m.vars.wave < 5 && m.time > m.vars.next) {
      const k = m.vars.wave++;
      m.vars.next = m.time + 34;
      const extra = many(w.diff - 1, 'zhvach');
      const plan: [string[], number][][] = [
        [[['zhvach', 'zhvach'], 0]],
        [[['zhvach', 'zhvach', 'zhvach'], 1]],
        [[['evdokia', 'zhvach', ...extra], 2]],
        [[['zhvach', 'zhvach'], 0], [['zhvach', 'zhvach'], 2]],
        [[['evdokia', 'zhvach', 'zhvach'], 1], [['zhvach', 'zhvach', ...extra], 0]],
      ];
      for (const [ids, at] of plan[k]) for (const e of wave(m, ids, FOE, EXITS[at], BEDS[(k + at) % 5], 'thief')) e.orders = [];
      m.goal('beds', `Отпугните воришек: волна ${k + 1} из 5, нужны хотя бы три грядки`);
      const chat: Record<number, [string, string][]> = {
        0: [['diktor', 'Из кустов вышли жвачники. Они жуют всё подряд, но пятки больше всего.']],
        2: [['evdokia', 'Я не воровать. Я мимо, через огород, туда и обратно.'], ['zhulya', 'Перо у неё зелёное, а совесть какая, не видно.']],
        4: [['chenya', 'Чего-то с Террас сыростью тянет. В яме и то суше.']],
      };
      if (chat[k]) m.talk(chat[k]);
    }
    if (m.vars.front > 0) {
      m.vars.front += 0.2;
      const f = m.vars.front;
      w.rules.mist = Math.min(0.6, 0.3 + f * 0.008);
      if (w.tick % 20 === 0) for (let i = 0; i < 4; i++) puffs(m, f + (i % 2), 6 + i * 12 + (w.tick % 60) / 6, 4);
      for (const e of w.mine(HUMAN)) if (e.isUnit && e.x < f - 1) w.harm(e, 4, null);
      m.meter = { name: 'Туман', value: Math.min(44, f), max: 44 };
    }
  },
};

const G: [number, number][] = [[21, 42], [32, 32], [45, 18]];

const askG = (m: Mission, k: number): void => {
  if (k === 0) m.ask('g0', 'grigoriy', 'Стой. Извинись.', ['За что?', 'Извините', 'Сначала вы']);
  else if (k === 1) m.ask('g1', 'grigoriy', 'Ты на моё наступил. Извинись за то, на что наступил.', ['Извините за хвост', 'Извините за тень', 'Извините за мысль']);
  else m.ask('g2', 'grigoriy', 'Тут одними словами не обойдёшься. Извиняться надо письменно. Вот бланк.', ['Подписать', 'Сначала прочитать', 'Съесть бланк']);
};

const pass = (m: Mission, k: number): void => {
  const g = m.w.tagged(`gate${k}`)[0];
  if (g) m.w.take(g, null, true);
  m.vars.pass = k + 1;
};

const offend = (m: Mission, k: number): void => {
  m.vars.hurt = (m.vars.hurt ?? 0) + 1;
  if (m.vars.hurt >= 3) m.lose('Григории обиделись хором. Обиженную гусеницу не обойти, она длинная.');
  else m.after(5, () => askG(m, k));
};

const release = (m: Mission, how: string): void => {
  m.flags.signed = how;
  pass(m, 2);
  m.after(7, () => {
    const k = m.w.tagged('kuboid')[0];
    if (k) m.w.take(k, null, true);
    m.add('evlamp', CALM, 53, 9, { tag: 'evlamp', passive: true, safe: true });
    m.w.emit({ t: 'look', x: 53, y: 10 });
    m.talk([
      ['diktor', 'Кубоид приподнялся сам, как крышка. Из-под него вышел туман, а из тумана вышел лысый в пальто.'],
      ['evlamp', 'Долго. А впустил-то кто? Летописец. Который всё путает.'],
      ['artem', 'Я не путаю. Я ошибаюсь. Это разное.'],
      ['evlamp', 'Разное. Только никто кроме тебя разницы не видит.'],
    ]);
    m.after(9, () => {
      m.goal('run', 'Бегите обратно к началу Террас. Не давайте Евлампию договорить');
      m.vars.run = 1;
      for (const e of m.w.tagged('gate0')) m.w.take(e, null, true);
      m.group(['zaplut'], FOE, 38, 24);
      m.group(['zaplut', ...many(m.w.diff - 1, 'yazva')], FOE, 27, 37);
      if (m.w.diff > 0) m.group(['zaplut'], FOE, 14, 44);
      for (const g of m.w.tagged('grig')) m.w.vanish(g);
      m.say('artem', 'Дальше в черновике написано «убежал». Зачёркивать не буду.');
    });
  });
};

export const p2: MissionDef = {
  id: 'p2', n: 42, draft: true, title: 'Как было на самом деле', place: 'Каменные Террасы, за день до тумана', theme: 'terrace', sides: ['dairy', 'wild'],
  brief: [
    'Страница, которую я трижды съел и трижды переписал. За день до тумана я пошёл на Каменные Террасы рисовать карту.',
    'На Террасах живут Григории. Это такие гусеницы с лицами. Они никого не пропускают, пока перед ними не [клякса]. Я считал, что это просто воспитание.',
    'Под последним Григорием стоял Кубоид. Про Кубоид в летописи одна строчка: «не трогать». Почерк мой.',
  ],
  ink: ['извинишься'],
  after: 'Я убежал и три дня говорил всем, что туман пришёл сам. Туман так не умеет.',
  side: { goal: 'Соберите четыре страницы черновика, пока ветер не унёс', gift: 'Грибной Архивариус узнает почерк и пустит в архив раньше воров' },
  map() {
    const p = new Painter(62, 54, T.rock, 421);
    p.disc(8, 46, 5, T.stone).road([[8, 46], [15, 42], [27, 42], [27, 32], [38, 32], [39, 18], [51, 18], [53, 10]], 2.6, T.stone, undefined, 0.3);
    p.road([[27, 32], [14, 26], [10, 16], [16, 10]], 2, T.path, undefined, 0.3).disc(16, 10, 3.4, T.grass).road([[38, 32], [50, 36], [54, 44]], 2, T.path, undefined, 0.3).disc(54, 44, 4, T.grass).road([[39, 18], [28, 14]], 1.8, T.path, undefined, 0.3).disc(27, 14, 3, T.grass);
    for (const [x, y] of G) p.rect(x - 2, y - 6, 4, 13, T.rock).rect(x - 2, y - 1, 4, 2, T.stone);
    p.disc(53, 9, 5, T.stone).disc(14, 26, 1.6, T.dew, 0.4, [T.path]).disc(50, 36, 1.6, T.dew, 0.4, [T.path]);
    return p;
  },
  setup(m) {
    m.w.rules.gentle = true;
    m.begin(9, 45);
    const a = m.add('artem', HUMAN, 8, 46);
    m.level(a, 2);
    m.w.learn(a, 'blot');
    m.w.learn(a, 'cross');
    G.forEach(([x, y], i) => {
      m.add('vorota', CALM, x, y, { tag: `gate${i}` });
      m.add('grigoriy', CALM, x - 3.2, y, { passive: true, tag: 'grig', face: -1.57 });
    });
    m.add('kuboid', CALM, 53, 8, { tag: 'kuboid' });
    m.group(['zhvach'], FOE, 14, 27);
    m.group(['kukush'], FOE, 15, 11);
    m.group(['zhvach', 'kukush'], FOE, 51, 40);
    m.group(many(1 + (m.w.diff > 0 ? 1 : 0), 'zhvach'), FOE, 38, 25);
    m.group(['kukush'], FOE, 29, 15);
    for (const [x, y] of [[10, 17], [17, 9], [55, 45], [26, 14]] as [number, number][]) m.add('stranica', CALM, x, y, { tag: 'page' });
    m.add('oguzok', CALM, 56, 42);
    m.vars.pages = 0;
    m.vars.pass = 0;
    m.goal('up', 'Поднимитесь на Террасы. Дорогу держат Григории');
    say(m, 0.5, [
      ['artem', 'Это я. Хожу сам, пишу сам. Рисую карту, чтобы все знали, где что. Себя я обозначу крестиком.'],
      ['diktor', 'Крестик он поставил не там. Но это выяснилось потом.'],
    ]);
  },
  triggers: [
    ['a0', (m) => m.within(17, 42, 3), (m) => {
      m.say('diktor', 'Поперёк дороги лежал Григорий. У Григория было лицо человека, который давно ждёт.');
      askG(m, 0);
    }],
    ['hint', (m) => m.vars.pass === 1 && m.within(27, 38, 3.4), (m) => m.say('diktor', 'Солнце стояло низко, и второй Григорий лежал на дороге дважды: сам и на камнях. Артём шёл и смотрел в карту.')],
    ['a1', (m) => m.vars.pass === 1 && m.within(28, 32, 3), (m) => askG(m, 1)],
    ['a2', (m) => m.vars.pass === 2 && m.within(40.5, 18, 3), (m) => {
      m.say('grigoriy', 'Дошёл. Вежливый. Таких мы и ждали. Лет триста.');
      askG(m, 2);
    }],
    ['end', (m) => m.vars.run > 0 && m.within(8, 46, 4), (m) => {
      m.done('run');
      if (m.vars.pages < 4) m.sideFail();
      m.win('Артём сбежал с Террас. Туман спустился следом, шагом. Ему торопиться некуда.');
    }],
  ],
  choose(m, id, pick) {
    if (id === 'g0') {
      if (pick === 1) {
        m.talk([['grigoriy', 'Принято. А за что, ты потом поймёшь. Проходи.'], ['artem', 'Странно. Стало легче, хотя я ничего не делал.']]);
        pass(m, 0);
      } else {
        m.talk([['grigoriy', pick ? 'Мы не можем. Мы пробовали, у нас лицо не складывается. Ещё раз.' : 'Вот за это. За вопрос. Ещё раз.']]);
        offend(m, 0);
      }
    } else if (id === 'g1') {
      if (pick === 1) {
        m.talk([['grigoriy', 'Заметил. Обычно не замечают. Проходи, но по солнечной стороне.']]);
        pass(m, 1);
      } else {
        m.talk([['grigoriy', pick ? 'Мысли у меня сегодня не было. Ещё раз.' : 'Хвост я подобрал. Ещё раз.']]);
        offend(m, 1);
      }
    } else if (id === 'g2') {
      if (pick === 0) m.talk([['artem', 'Подписал. У меня красивая подпись, жалко, что редко просят.'], ['grigoriy', 'Очень красивая. Вот тут ещё печать. Печать у нас своя.']]);
      else if (pick === 1) m.talk([['artem', 'Тут мелко. «Подателя сего выпустить, претензий не иметь». А кто податель?'], ['grigoriy', 'Ты и подаёшь. Подписывай, перо сохнет.'], ['artem', 'Бланк на обороте с печатью Конторки. Казённая вещь, казённая обманывать не станет.']]);
      else m.talk([['artem', 'Половину съел. От волнения.'], ['grigoriy', 'Подпись осталась на второй половине. Нам хватит.'], ['artem', 'Я ничего не подписывал. Это я ручкой ел.']]);
      release(m, ['blind', 'read', 'ate'][pick]);
    }
  },
  tick(m) {
    const w = m.w;
    const a = m.hero('artem');
    if (!a) return m.lose('Артём сел на камень и стал писать оправдание. Дописать ему не дали.');
    for (const p of w.tagged('page'))
      if (near(a, p.x, p.y, 1.4)) {
        w.vanish(p);
        m.vars.pages++;
        w.emit({ t: 'pick', what: 'stranica', x: p.x, y: p.y });
        w.msg(HUMAN, `Страниц: ${m.vars.pages} из 4`);
        if (m.vars.pages === 4) m.sideDone();
      }
    if (!m.vars.run) return;
    const e = w.tagged('evlamp')[0];
    if (!e) return;
    if (w.tick % 20 === 0) {
      w.give(e, { t: 'move', x: a.x, y: a.y });
      puffs(m, e.x, e.y, 3);
    }
    w.rules.mist = 0.4;
    const close = near(a, e.x, e.y, 4.2);
    m.vars.word = Math.max(0, Math.min(100, (m.vars.word ?? 0) + (close ? 2.4 + w.diff * 0.5 : -1.2)));
    if (close && !m.vars.told) {
      m.vars.told = 1;
      m.say('evlamp', 'Погоди, я не договорил. Про тебя коротко, на одну строчку.');
    }
    m.meter = { name: 'Едкое слово', value: m.vars.word, max: 100 };
    if (m.vars.word >= 100) m.lose('Евлампий договорил. Артём сел и согласился, а это хуже всего.');
  },
};

const LAMPS: [number, number][] = [[23.5, 24.5], [40.5, 24.5], [23.5, 41.5], [40.5, 41.5]];
const DARK: [number, number][] = [[32, 5], [59, 34], [6, 40]];

export const p3: MissionDef = {
  id: 'p3', n: 43, draft: true, title: 'Яма Деда Чени', place: 'Плоскость, где-то в тумане', theme: 'mist', sides: ['dairy', 'wild'], sky: { at: 70, dark: 80 },
  brief: [
    'Страница про яму. Дед Ченя копал её всю жизнь, и все спрашивали зачем. Теперь все сидят внутри и больше не спрашивают.',
    'Кто заблудился в тумане, того находит Едкий Евлампий и говорит ему одно слово. Обычно этого хватает. Человек садится, соглашается и [клякса].',
    'Туман боится света. Фонари у Деда есть, руки у Деда есть. Не хватает только того, кто всё это объяснит. Я шёл к ним два дня и придумывал, как начать.',
  ],
  ink: ['никуда больше не идёт'],
  after: 'Пчелисей сказал, что Евлампия когда-то закрывали Братья Мишеневы. Их трое, и ни один не помнит, где остальные.',
  side: { goal: 'К утру у ямы должны гореть хотя бы четыре фонаря. Погасшие можно ставить заново', gift: 'Дед Ченя соберёт в дорогу три фонаря и сто кукичей' },
  map() {
    const p = new Painter(64, 66, T.grass, 431);
    p.border(3, T.tree).scatter(T.tree, 26, 1, 2.2, [[32, 33, 15]]).grove([[14, 22], [20, 26]], 1.8).grove([[44, 44], [48, 40]], 1.8).ridge([[42, 17], [50, 14]], 1.3).ridge([[16, 46], [24, 52]], 1.3);
    for (const [x, y] of DARK) p.road([[32, 33], [x, y]], 1.7, T.path, [T.grass, T.tree, T.rock]);
    p.disc(50, 52, 4, T.water).disc(14, 14, 3.4, T.mud).disc(46, 50, 2, T.dew);
    return p;
  },
  setup(m) {
    const w = m.w;
    w.rules.gentle = true;
    w.rules.mist = 0.55;
    m.begin(32, 35);
    w.players[HUMAN].kuk = 160;
    w.players[HUMAN].eda = 50;
    w.players[HUMAN].les = 50;
    m.add('yama', HUMAN, 32.5, 32.5);
    for (const [x, y] of LAMPS) m.add('lampa', HUMAN, x, y, { tag: 'lamp' });
    const t = m.add('myasochka', HUMAN, 32, 36);
    m.level(t, 3);
    for (const a of ['snort', 'flop']) w.learn(t, a);
    const z = m.add('zhulya', HUMAN, 30, 35, { tag: 'zhulya' });
    if (m.gift('p1')) z.hp = z.maxHp = 520;
    m.add('chenya', HUMAN, 34, 35);
    m.add('pchelisey', HUMAN, 33, 37);
    m.group(['evdokia', 'evdokia', 'evdokia'], HUMAN, 35, 37);
    m.add('lavka', CALM, 37.5, 28.5);
    m.add('oguzok', CALM, 14, 13);
    m.vars.wave = 0;
    m.goal('hold', 'Защитите яму: ночь, волна 0 из 6');
    say(m, 0.5, [
      ['chenya', 'Фонари горят, значит, видно. Погаснет какой, скажите, я поставлю новый. Тридцать кукичей и щепотка пыльцы.'],
      ['zhulya', m.gift('p1') ? 'Гычи целый котёл. Все пятки целы, так что гыча сытная. Кто ранен, пусть стоит рядом и нюхает.' : 'Гычи мало, пятки подрали. Но кто ранен, пусть стоит рядом и нюхает.'],
      ['evdokia', 'Я не воровать. Я прятаться. И сёстры тоже. Они тоже Евдокии.'],
      ['zhulya', 'Прячьтесь. Только спереди, где дерутся.'],
    ]);
  },
  triggers: [
    ['artem', (m) => m.vars.wave >= 2 && m.time > m.vars.next - 28, (m) => {
      const a = m.add('artem', HUMAN, 9, 41);
      m.level(a, 3);
      for (const q of ['blot', 'cross']) m.w.learn(a, q);
      m.w.move([a.id], 30, 36);
      wave(m, ['zaplut', 'zaplut'], FOE, [6, 40], [32, 34]);
      m.talk([['artem', 'Свои! Я свой! Я в очках!'], ['zhulya', 'Артёмка? Ты чего зелёный?'], ['artem', 'Это чернила. И совесть.']]);
    }],
    ['ask', (m) => m.was('artem') && m.within(31, 35, 5, 'artem') && !foes(m, 32, 34, 12).length, (m) =>
      m.ask('honest', 'zhulya', 'Ты с Террас шёл. Не видал, кто эту гадость выпустил?', ['Это я. Подписал не глядя', 'Не видал. Туман же'])],
    ['done', (m) => (m.vars.calm ?? 0) > 0 && (m.time > m.vars.calm + 45 || m.w.mine(HUMAN, 'lampa').filter((e) => e.built >= 1).length >= 4), (m) => {
      m.done('hold');
      if (m.w.mine(HUMAN, 'lampa').filter((e) => e.built >= 1).length >= 4) m.sideDone();
      else m.sideFail();
      m.talk([
        ['pchelisey', 'Евлампия раньше закрывали Братья Мишеневы. Трое. Адреса нет, я проверял по всем сумкам.'],
        ['artem', 'Я рисовал карту. Я их найду. Я просто обязан.'],
        ['zhulya', 'И Мясочку бери. Она слов не слушает, ей там самое место.'],
        ['myasochka', 'Фыр.'],
      ]);
      m.after(11, () => m.win('Утро было таким же, как ночь, только серым. Но яма стояла, а это главное для ямы.'));
    }],
  ],
  choose(m, _id, pick) {
    const a = m.hero('artem');
    m.flags.honest = pick ? 'hid' : 'told';
    if (pick) {
      m.w.players[HUMAN].kuk += 120;
      m.talk([['zhulya', 'Ну туман так туман. На, купи себе чего-нибудь.'], ['diktor', 'Артём взял сто двадцать кукичей. Они были тёплые и тяжёлые, тяжелее, чем должны.']]);
    } else {
      if (a) a.items.push('shapec');
      m.talk([['zhulya', 'Не глядя. Ну, хоть глядя сказал.'], ['diktor', 'Баба Жуля стукнула его ложкой по очкам, а потом надела на него шапец. С бобылями иначе нельзя.'], ['chenya', 'Я однажды тоже подписал. Теперь у меня яма.']]);
    }
  },
  tick(m) {
    const w = m.w;
    if (!w.first(HUMAN, 'yama')) return m.lose('Яму засыпали. Дед Ченя сказал, что начнёт сначала, но сел.');
    mend(m, 'Толстомясочка уснула, а туман нет.', 12);
    if (w.first(HUMAN, 'chenya')) m.vars.dig = 0;
    else if (!m.vars.dig) m.vars.dig = m.time + 15;
    else if (m.time > m.vars.dig) {
      m.add('chenya', HUMAN, 34, 35);
      m.say('chenya', 'Это я с другой стороны вылез. Там тоже хорошо копается.');
    }
    m.vars.next ??= 26;
    if (m.vars.wave < 6 && m.time > m.vars.next) {
      const k = ++m.vars.wave;
      m.vars.next = m.time + 48;
      m.vars.last = m.time;
      const d = w.diff;
      const packs: string[][][] = [
        [['zhvach', 'zhvach', 'zhvach']],
        [['zaplut', 'zaplut', 'zhvach', 'zhvach']],
        [['yazva', 'zaplut'], ['zhvach', 'zhvach', 'zhvach']],
        [['sovyan', 'zaplut', 'zaplut'], ['yazva', 'zhvach', 'zhvach']],
        [['zaplut', 'zaplut', 'yazva'], ['sovyan', 'zhvach', 'zhvach'], ['zhvach', 'zhvach']],
        [['tumbig', 'zaplut'], ['zaplut', 'sovyan'], ['zhvach', 'zhvach', 'zhvach']],
      ];
      packs[k - 1].forEach((ids, i) => wave(m, [...ids, ...many(i || k > 5 ? 0 : Math.min(1, d), 'zhvach')], FOE, DARK[(k + i) % 3], [32, 34]));
      w.players[HUMAN].kuk += 45;
      w.players[HUMAN].les += 15;
      m.goal('hold', `Защитите яму: ночь, волна ${k} из 6`);
      const chat: Record<number, [string, string][]> = {
        1: [['diktor', 'Из тумана вышли жвачники. Они жевали темноту и были ею недовольны.']],
        3: [['yazva', 'Зачем вы сидите в яме? Вы же сами себя закопали.'], ['chenya', 'Закопал. Качественно.']],
        4: [['zhulya', 'Не смотри на голову с ногами. Позовёт, и пойдёшь.']],
        6: [['evlamp', 'Я не тороплюсь. Я просто мимо. Дед, а ведь яма кривая.'], ['chenya', 'Это не кривая. Это с характером.']],
      };
      if (chat[k]) m.talk(chat[k]);
    }
    const left = foes(m, 32, 33, 40).length;
    if (m.vars.wave >= 6 && !m.vars.calm && m.time > m.vars.last + 4 && !w.mine(FOE).length) {
      m.vars.calm = m.time;
      m.say('chenya', 'Ушли. До рассвета чуть-чуть. Если какой фонарь погас, ещё успею поставить.');
    }
    if (m.vars.calm) {
      m.meter = { name: 'До рассвета', value: Math.max(0, m.vars.calm + 45 - m.time), max: 45 };
      return;
    }
    m.meter = m.vars.wave < 6 ? { name: `До волны ${m.vars.wave + 1}`, value: Math.max(0, m.vars.next - m.time), max: 48 } : left ? { name: 'Осталось в тумане', value: left, max: Math.max(left, 9) } : null;
  },
};

const ROAD: [number, number][] = [[18, 24], [27, 22], [36, 25], [46, 22], [56, 26], [66, 23], [76, 25], [84, 24]];
const NESTS: [number, number, number][] = [[31, 20, 3], [41, 27, 3], [52, 21, 4], [61, 27, 4], [72, 21, 5]];

export const p4: MissionDef = {
  id: 'p4', n: 44, draft: true, title: 'Багетный сквер', place: 'Багетный сквер, половина первого', theme: 'bread', sides: ['dairy', 'wild'], sky: { at: 70, day: 190, dark: 80 },
  brief: [
    'Страница свежая, ещё хрустит. В Багетном сквере багеты растут как деревья, и никто не знает, кто их поливает.',
    'Там мы встретили Принцессу Пармезанну. Она ехала на бал в сырной карете, с пажами и с Валентином Четвёртым. Валентин раньше был пушистый, но [клякса].',
    'В сквере живут осы. Они притворяются калачами. На осу можно сесть, и тогда выяснится, кто калач. Осы не любят только одного: болотной грязи.',
  ],
  ink: ['отдал шерсть, чтобы быть ближе к сыру'],
  after: 'Бала не было. Была поляна, табличка «бал» и следы круглых ног.',
  side: { goal: 'Переведите Петьку через дорогу. Сам он не может', gift: 'Петька принесёт на стройку два воза багетов' },
  map() {
    const p = new Painter(92, 48, T.grass, 441);
    p.border(3, T.tree).scatter(T.tree, 40, 1, 2.2, [[12, 24, 6], [18, 24, 6]]).ridge([[22, 13], [34, 11]], 1.4).ridge([[38, 34], [46, 35]], 1.3).ridge([[55, 35], [63, 34]], 1.3).ridge([[60, 13], [72, 12]], 1.4);
    p.road(ROAD, 2.4, T.path, [T.grass, T.tree]).road([[6, 24], [18, 24]], 2.2, T.path, [T.grass, T.tree]);
    for (const [x, y] of [[36, 21], [47, 26], [57, 22], [67, 27], [77, 21]]) p.disc(x, y, 2.4, T.mud, 0.5, [T.grass, T.tree, T.path]);
    p.road([[50, 8], [50, 40]], 1.6, T.grass, [T.tree]).disc(50, 9, 3, T.grass).disc(50, 40, 3, T.grass).disc(28, 38, 4, T.water).disc(74, 38, 3.4, T.dew).road([[74, 38], [70, 25]], 1.2, T.grass, [T.tree]);
    return p;
  },
  setup(m) {
    const w = m.w;
    w.rules.gentle = true;
    m.begin(9, 24);
    trio(m, 8, 24, 3, ['myasochka', 'artem']);
    m.add('kareta', CALM, 18, 24, { tag: 'kareta', passive: true, maxHp: 1100, hp: 1100 });
    m.add('valentin', CALM, 16, 22, { passive: true, tag: 'court' });
    m.group(['syrok', 'syrok'], CALM, 20, 26, { passive: true, tag: 'court' });
    m.add('parmezanna', CALM, 16, 25, { passive: true, tag: 'court' });
    NESTS.forEach(([x, y, n], i) => m.group(many(n + (i > 1 ? w.diff - 1 : 0), 'osa'), FOE, x, y, { passive: true, tag: `nest${i}` }));
    m.group(['zhvach', 'zhvach', 'zhvach'], FOE, 45, 33);
    m.group(['kukush', 'zhvach'], FOE, 74, 36);
    m.add('petka', CALM, 50, 38, { passive: true, tag: 'petka' });
    m.add('oguzok', CALM, 75, 40);
    m.add('koksha', CALM, 26, 14);
    m.vars.leg = 1;
    m.goal('meet', 'Подойдите к сырной карете');
    say(m, 0.5, [
      ['artem', 'Братьев трое. Первый, говорят, ушёл в пустыню. Пустыня за сквером. Сквер вот.'],
      ['myasochka', 'Пых?'],
      ['artem', 'Нет, это не огузки. Это багеты. Сначала поздороваемся.'],
    ]);
  },
  triggers: [
    ['meet', (m) => m.within(17, 24, 4.5), (m) => {
      m.done('meet');
      for (const e of m.w.tagged('court')) {
        const x = e.x;
        const y = e.y;
        const id = e.def.id;
        m.w.vanish(e);
        const q = m.add(id, HUMAN, x, y);
        if (id === 'parmezanna') {
          m.level(q, 3);
          for (const a of ['wedge', 'rind']) m.w.learn(q, a);
        }
      }
      const k = m.w.tagged('kareta')[0];
      if (k) k.owner = HUMAN;
      m.goal('bal', 'Проводите карету до поляны. Она едет, только если рядом свои и рядом нет чужих');
      m.talk([
        ['parmezanna', 'Стойте. Это процессия. Процессию обходят или к ней присоединяются.'],
        ['valentin', 'Её высочество следует на бал. Приглашение настоящее, я нюхал.'],
        ['artem', 'Там туман. И Евлампий. И нам в ту же сторону.'],
        ['parmezanna', 'Тогда вы свита. Большой мягкий идёт впереди. Очень представительно.'],
        ['myasochka', 'Фыр.'],
      ]);
    }],
    ['mud', (m) => m.vars.stung >= 1, (m) => m.talk([['valentin', 'Это не калачи. Прошу всех в грязь. Осы туда не летают, брезгуют.'], ['parmezanna', 'Я не пойду в грязь. Хорошо, пойду. Но красиво.']])],
    ['petka', (m) => m.within(50, 37, 5), (m) => m.talk([['petka', 'Мне на ту сторону. Только я через дорогу не хожу. Я на ней кончаюсь.'], ['artem', 'Рядом с Толстомясочкой никто не кончается. Она для этого слишком большая.'], ['petka', 'Тогда я за ней. Если она пойдёт.']])],
    ['ask', (m) => m.vars.leg >= ROAD.length, (m) => {
      m.done('bal');
      if (m.side === 'open') m.sideFail();
      m.talk([['valentin', 'Поляна. Табличка «бал». Бала нет. Музыканты, видимо, опаздывают лет на пять.'], ['artem', 'В карете под сиденьем было приглашение. Оно выпало. Там подпись: «Искренне твой создатель, С. Джо».']]);
      m.after(8, () => m.ask('parm', 'valentin', 'Летописец, вы прочли подпись. Её высочество не читала. Она спрашивает, что там.', ['Показать ей письмо', 'Сказать, что подпись расплылась']));
    }],
  ],
  choose(m, _id, pick) {
    m.flags.parm = pick ? 'hid' : 'told';
    if (pick) m.talk([['parmezanna', 'Расплылась? Жаль. Наверное, это был кто-то важный.'], ['valentin', 'Непременно, ваше высочество.'], ['diktor', 'Валентин Четвёртый посмотрел на Артёма очень спокойно. Спокойнее было некуда.']]);
    else m.talk([['parmezanna', '«Создатель». Это титул?'], ['artem', 'Это, кажется, профессия.'], ['parmezanna', 'Понятно. Валентин, мы не поедем на бал. Мы поедем искать того, кто это написал.']]);
    m.after(8, () => m.win(pick ? 'Принцесса решила ехать дальше со свитой. Письмо осталось у Артёма, в том же кармане, где совесть.' : 'Принцесса порвала приглашение на ровные квадратики и раздала свите. Квадратики оказались съедобными.'));
  },
  tick(m) {
    const w = m.w;
    const k = w.tagged('kareta')[0];
    if (!k) return m.lose('Карета развалилась на ломтики. Процессия кончилась, начался завтрак.');
    mend(m, 'Свита села отдохнуть под багетом, а осы нет.');
    NESTS.forEach(([x, y], i) => {
      const nest = w.tagged(`nest${i}`);
      if (nest.length && nest[0].passive && w.list.some((e) => !e.dead && e.isUnit && e.owner === HUMAN && near(e, x, y, 5.2))) {
        for (const e of nest) e.passive = false;
        m.vars.stung = (m.vars.stung ?? 0) + 1;
      }
    });
    for (const e of w.mine(FOE, 'osa')) if (!e.passive && w.grid.at(e.x, e.y) === T.mud && !e.buff('panic')) w.addBuff(e, 'panic', 1.4, 1, e.x + 0.3, e.y + 0.2);
    const pet = w.tagged('petka')[0];
    const big = m.hero('myasochka');
    if (pet && m.was('petka') && m.side === 'open') {
      const lead = big && near(big, pet.x, pet.y, 6) ? big : null;
      if (lead && !near(lead, pet.x, pet.y, 1.8)) w.move([pet.id], lead.x, lead.y, false);
      else if (!lead) w.halt(pet);
      if (pet.y < 14) {
        m.sideDone();
        m.say('petka', 'Та сторона. Она такая же. Спасибо, теперь буду знать.');
      }
    }
    if (!m.was('meet') || m.vars.leg >= ROAD.length) return;
    const [x, y] = ROAD[m.vars.leg];
    if (near(k, x, y, 1.6)) {
      m.vars.leg++;
      if (m.vars.leg === 4) m.say('parmezanna', 'На балу я буду танцевать со всеми по очереди. Очередь уже есть?');
      if (m.vars.leg === 6) m.say('parmezanna', 'Я не помню, как меня учили танцевать. Я вообще не помню, как меня учили. Это потому, что я способная.');
      return;
    }
    if ((m.vars.leg === 4 || m.vars.leg === 6) && m.vars.halt !== m.vars.leg) {
      m.vars.halt = m.vars.leg;
      m.vars.fix = m.time + 24;
      w.halt(k);
      const far = m.vars.leg === 4;
      m.talk(far ? [['valentin', 'Колесо отстало. Оно круглое, оно догонит. Пажи, поправьте.']] : [['valentin', 'Теперь другое колесо. Это солидарность.']]);
      wave(m, [...many(3 + w.diff, 'zhvach'), 'kukush', ...(far ? [] : ['zaplut', 'zaplut'])], FOE, far ? [50, 10] : [70, 38], [k.x, k.y]);
      if (w.diff) wave(m, many(2 + w.diff, 'zhvach'), FOE, far ? [50, 40] : [80, 14], [k.x, k.y]);
    }
    if (m.time < (m.vars.fix ?? 0)) {
      m.meter = { name: 'Пажи поправляют колесо', value: m.vars.fix - m.time, max: 24 };
      return;
    }
    const own = w.list.some((e) => !e.dead && e.isUnit && e.owner === HUMAN && e !== k && near(e, k.x, k.y, 7));
    const bad = foes(m, k.x, k.y, 5.5).length;
    if (own && !bad) {
      if (!k.orders.length) w.give(k, { t: 'move', x, y });
    } else if (k.orders.length) w.halt(k);
    m.meter = { name: own ? (bad ? 'Карета ждёт: чужие рядом' : 'Карета едет') : 'Карете страшно одной', value: k.x - 18, max: 66 };
  },
};
