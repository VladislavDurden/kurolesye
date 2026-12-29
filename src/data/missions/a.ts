import type { MissionDef } from '../../sim/mission';
import { T } from '../../sim/grid';
import { Painter } from '../../sim/painter';
import { CALM, FOE, HUMAN, WILD } from '../../sim/types';
import { hypot } from '../../sim/fmath';

export const m1: MissionDef = {
  id: 'm1', n: 1, title: 'Два слова', place: 'Сумеречная роща, до завтрака', theme: 'forest', sides: ['grove', 'city'], sky: { at: 6, day: 210, dark: 80 },
  brief: [
    'Запись первая. Ведёт Летописный Артём, бобыль в очках. Чернила свежие, вкус неплохой.',
    'Утром Акакий Куролесов вышел погулять по росе. Обычно он гуляет до пня и обратно. Сегодня за прудом кто-то [клякса], и Акакий свернул не туда.',
    'Сведения для читателя: жабы квакают по расписанию. В росе кваканья почти не слышно.',
  ],
  ink: ['шептался'],
  after: 'Акакий запомнил два слова. Остальное заглушила роса. Второй пацаноид дрожит и держится за мой карандаш.',
  side: { goal: 'Соберите по дороге всех пятерых светлячков', gift: 'светлячки полетят за вами на болото, и в третьей записи равновесие будет утекать медленнее' },
  map() {
    const p = new Painter(64, 48, T.tree, 11);
    p.road([[8, 41], [8, 31], [17, 28]], 1.9, T.grass).disc(8, 41, 4, T.grass).disc(20, 27, 6.4, T.grass).disc(20, 23.5, 2.2, T.water);
    p.disc(14.5, 30, 1.6, T.dew, 0.3).disc(20, 31, 1.6, T.dew, 0.3).disc(25, 28.5, 1.6, T.dew, 0.3);
    p.road([[25, 28], [31, 23], [35, 19]], 1.7, T.grass).disc(37, 18, 6.6, T.grass).disc(37, 14, 2, T.water).disc(34, 22.5, 1.2, T.water);
    p.disc(32.5, 19.5, 1.5, T.dew, 0.3).disc(37.5, 18.5, 1.5, T.dew, 0.3).disc(42, 17, 1.5, T.dew, 0.3);
    p.road([[42, 17], [48, 14]], 1.7, T.grass).disc(54, 12, 6, T.grass).disc(49.5, 13.5, 1.9, T.dew, 0.3).road([[57, 12], [63, 12]], 1.4, T.path);
    p.road([[52, 17], [54, 25], [52, 33]], 1.7, T.grass).disc(51, 34, 6.6, T.grass).disc(48.5, 31, 1.9, T.water);
    p.disc(53.5, 28.5, 1.5, T.dew, 0.3).disc(53, 34, 1.5, T.dew, 0.3).disc(46.5, 36, 1.5, T.dew, 0.3);
    p.road([[46, 36], [38, 40], [28, 42]], 1.9, T.grass).disc(26, 42, 4, T.grass).disc(40, 39, 1.4, T.dew, 0.3).disc(33, 41.5, 1.4, T.dew, 0.3);
    p.road([[20, 32], [21, 39]], 1.3, T.grass).disc(21, 38.5, 2, T.grass);
    return p;
  },
  setup(m) {
    m.begin(8, 41);
    m.w.rules.croak = 16;
    const a = m.add('akaky', HUMAN, 8, 41, { passive: true, maxHp: 120, hp: 120 });
    a.ranks.dewstep = 1;
    a.points = 0;
    m.add('frog', CALM, 18, 25.6);
    m.add('frog', CALM, 22.5, 25.4);
    m.add('frog', CALM, 36, 16.4);
    m.add('frog', CALM, 40, 15.5);
    m.add('frog', CALM, 35.5, 21.5);
    m.add('frog', CALM, 50.5, 31.5);
    m.add('frog', CALM, 54.5, 36.5);
    m.add('frog', CALM, 41, 41);
    m.add('frog', CALM, 35.5, 40);
    for (const [x, y] of [[8, 34], [25, 25], [43, 19], [52, 25], [44, 38]]) m.add('firefly', CALM, x, y);
    m.add('spoon', CALM, 21, 39);
    m.add('koster', CALM, 54, 11.5);
    m.add('medal', FOE, 54, 9.6, { passive: true, tag: 'plot', safe: true, face: 0 });
    m.add('klerk', FOE, 55.8, 11.4, { passive: true, tag: 'plot', safe: true, face: -1.5 });
    m.add('klerk', FOE, 53, 16, { tag: 'guard' });
    m.add('klerk', FOE, 51, 8.5, { tag: 'guard2' });
    m.add('vtoroy', CALM, 54.5, 39, { tag: 'lost', face: 3 });
    m.add('zerkalo', CALM, 25, 42);
    m.goal('go', 'Доведите Акакия через пруды к костру за поворотом');
    m.after(0.5, () => m.talk([['diktor', 'Сумеречная роща. Раннее утро. Мухомор вышел погулять и пока не знает, что гуляет в последний раз спокойно.'], ['akaky', 'Роса хорошая. Дойду до пня и обратно.']]));
    m.after(6, () => m.say('artem', 'Правая кнопка мыши ведёт Акакия. Жаба квакнет, он убежит. В высокой росе не услышит.'));
  },
  triggers: [
    ['frog', (m) => m.within(17, 28.5, 4), (m) => m.talk([['akaky', 'Жабы. Целых две.'], ['artem', 'Переходите от росы к росе сразу после кваканья. У вас четыре секунды, если не мешкать. Перед кваканьем жаба надувается.']])],
    ['pond2', (m) => m.within(33, 20, 3.5), (m) => m.say('akaky', 'Ещё пруд. Почему в роще столько прудов и ни одного моста.')],
    ['fire', (m) => m.within(46, 15, 3), (m) => {
      m.done('go');
      m.goal('listen', 'Постойте в росе у костра и послушайте');
      m.talk([['akaky', 'Там костёр. И кто-то блестит.'], ['artem', 'Клерки ходят кругами. Роса скрывает, если не подходить вплотную. Клавиша W, «Шаг по росе», тоже скрывает.']]);
    }],
    ['l1', (m) => m.vars.listen > 1, (m) => m.say('medal', '▒▒▒▒▒▒▒ ▒ ▒▒▒▒▒. ▒▒▒▒▒▒ пыльцы, ▒▒▒▒▒ ▒▒ ▒▒▒▒▒▒▒▒.')],
    ['l2', (m) => m.vars.listen > 4.5, (m) => m.say('klerk', '▒▒▒▒ ▒▒▒▒▒▒▒▒▒ ▒▒▒▒▒▒▒▒?')],
    ['l3', (m) => m.vars.listen > 7.5, (m) => m.say('medal', 'Птозный Эдгар ▒▒▒▒▒▒▒. ▒▒ ▒▒▒▒▒ ▒▒▒▒.')],
    ['heard', (m) => m.vars.listen > 11, (m) => {
      m.done('listen');
      m.talk([['akaky', 'Пыльца. Птозный Эдгар. Остальное роса съела.'], ['vtoroy', 'Ау. Тут есть кто-нибудь? Нас было двое.'], ['akaky', 'Кто-то плачет. На юге, за прудом.']]);
      m.goal('find', 'Найдите того, кто плачет на юге');
      m.w.emit({ t: 'ping', x: 54.5, y: 39 });
      for (const e of [...m.w.tagged('plot'), ...m.w.tagged('guard2')]) {
        e.tag = 'leave';
        m.w.give(e, { t: 'move', x: 62, y: 12 });
      }
      m.after(7, () => m.w.tagged('leave').forEach((e) => m.w.take(e, null, true)));
    }],
    ['found', (m) => m.within(54.5, 39, 2.6, 'akaky'), (m) => {
      const v = m.w.tagged('lost')[0];
      v.owner = HUMAN;
      v.tag = '';
      m.done('go');
      m.done('listen');
      m.done('find');
      m.goal('home', 'Доведите обоих до мутного зеркала на западе');
      m.w.emit({ t: 'ping', x: 25, y: 42 });
      m.talk([['vtoroy', 'Его унесли в мешке. А я остался. Один я шатаюсь.'], ['akaky', 'Я тоже всегда один. Ничего, стоять можно. Пойдём.'], ['artem', 'Теперь под вашим началом двое. Выделите обоих рамкой.']]);
      const a = m.hero();
      if (a) m.w.give(v, { t: 'follow', id: a.id });
    }],
    ['end', (m) => m.was('found') && m.within(25, 43.5, 3.4, 'akaky') && m.within(25, 43.5, 4.5, 'vtoroy'), (m) => {
      m.done('home');
      m.win('Двое дошли до зеркала. Одного по-прежнему не хватает.');
    }],
  ],
  tick(m) {
    const a = m.hero();
    if (!a) return m.lose('Акакия забрали в Сладкий хлев. Там тесно и сладко.');
    if (m.was('found') && !m.w.first(HUMAN, 'vtoroy')) return m.lose('Второй пацаноид не удержался. Теперь пропали оба.');
    for (const g of m.w.tagged('guard')) m.patrol(g, [[50.5, 16.5], [56, 15]]);
    for (const g of m.w.tagged('guard2')) m.patrol(g, [[50.5, 9], [57, 8.5]]);
    m.vars.listen ??= 0;
    if (m.was('fire') && !m.was('heard') && hypot(a.x - 49.5, a.y - 13.5) < 2.4 && m.w.grid.at(a.x, a.y) === T.dew) m.vars.listen += 0.25;
    if (!m.w.list.some((e) => !e.dead && e.def.id === 'firefly')) m.sideDone();
    m.meter = m.was('fire') && !m.was('heard') ? { name: 'Подслушано', value: m.vars.listen, max: 11 } : { name: 'Смелость', value: a.hp, max: a.maxHp, low: true };
  },
};

export const m2: MissionDef = {
  id: 'm2', n: 2, title: 'Не злой, а не окумеканный', place: 'Южный край рощи', theme: 'forest', sides: ['grove', 'wild'], sky: { at: 40 },
  brief: [
    'Запись вторая. Роща приняла второго пацаноида. Одному ему стоять трудно, он прислоняется к Акакию.',
    'С болота приходят бобыли. Они не злые. Я сам бобыль и знаю: в голове просто [клякса], пока тебя не расчешут.',
    'Говорят, неподалёку бродит человек с расчёской. Если встретите, не называйте его Георгием.',
  ],
  ink: ['колтун'],
  after: 'Старший бобыль окумекался и вспомнил, что видел караван. Караван ехал, а хозяин шёл рядом. На руках.',
  side: { goal: 'Наймите трёх окумеканных бобылей: 0 из 3', gift: 'двое причёсанных бобылей пойдут с вами через болото' },
  map() {
    const p = new Painter(72, 72, T.grass, 23);
    p.border(4, T.tree).scatter(T.tree, 30, 1, 2.3, [[16, 55, 13], [56, 14, 11], [36, 36, 7], [60, 52, 9]]);
    p.grove([[4, 40], [18, 39], [29, 34]], 2).grove([[27, 68], [31, 57]], 2.2).grove([[40, 52], [46, 60]], 2.4).ridge([[43, 8], [45, 17]], 1.2).ridge([[55, 27], [66, 27]], 1.2).ridge([[26, 24], [33, 27]], 1.1).pocket(27, 51, 1.7);
    p.road([[16, 55], [28, 46], [36, 36], [46, 26], [56, 15]], 1.4, T.path, [T.grass, T.tree]).road([[36, 36], [48, 44], [60, 52]], 1.3, T.path, [T.grass, T.tree]);
    p.disc(56, 14, 9, T.mud).disc(51, 9, 2.4, T.water).disc(62, 18, 2.6, T.water).disc(60, 8, 2, T.water);
    p.disc(14, 22, 6, T.grass).road([[14, 22], [22, 34], [30, 44]], 1.6, T.grass).hill([[61, 52, 7]], [[[56, 49.5], [51, 46.4], 2]]);
    return p;
  },
  setup(m) {
    m.begin(16, 55);
    m.w.players[HUMAN].kuk = 320;
    m.w.players[HUMAN].eda = 140;
    m.w.players[HUMAN].les = 140;
    m.add('pen', HUMAN, 16, 55);
    m.add('yablonya', CALM, 9, 49);
    m.add('yablonya', CALM, 8, 60);
    m.add('polyana', CALM, 21, 63);
    m.add('yablonya', CALM, 36, 41);
    m.add('yablonya', CALM, 27, 51);
    m.w.herd('ovca', 22, 57, 3);
    m.w.herd('zayac', 9, 45, 2);
    m.w.herd('kaban', 38, 46, 1);
    for (let i = 0; i < 4; i++) m.add('gribnik', HUMAN, 13 + i, 59);
    const a = m.add('akaky', HUMAN, 19, 53);
    m.level(a, 1);
    m.w.learn(a, 'pollen');
    m.add('vtoroy', HUMAN, 20.2, 51.8, { passive: true, maxHp: 420, hp: 420 });
    m.group(['bobyl', 'bobyl', 'bobyl'], WILD, 36, 36);
    m.group(['bobyl', 'bobyl', 'bobylb'], WILD, 48, 24);
    m.group(['bobyl', 'bobyl', 'bobylb', 'bobylb'], WILD, 55, 18);
    m.add('starshiy', WILD, 57, 13);
    m.group(['bobyl', 'bobyl'], WILD, 14, 22);
    m.add('spoon', CALM, 12, 20);
    m.add('koksha', CALM, 60, 52);
    m.add('frog', CALM, 53, 10);
    m.add('frog', CALM, 60, 18);
    m.goal('base', 'Постройте Парную');
    m.after(0.5, () => m.talk([['vtoroy', 'Здесь тихо. Мне от этого не легче.'], ['akaky', 'Надо, чтобы вокруг было много своих. Тогда и стоять проще.'], ['artem', 'Выделите грибников и кликните правой кнопкой по яблоням: это кукичи. Поляна с цветами и овцы — это еда, а деревья — это дерево.'], ['artem', 'Потом выделите грибника и поставьте Парную. На неё нужны кукичи и дерево.']]));
  },
  triggers: [
    ['barn', (m) => m.w.mine(HUMAN, 'parnaya').some((b) => b.built >= 1), (m) => {
      m.done('base');
      m.goal('army', 'Наймите две пары пацаноидов');
      m.say('artem', 'Парная готова. Из неё выходят по двое. Кашки может не хватить, тогда ставьте Кухню.');
    }],
    ['army', (m) => m.w.mine(HUMAN, 'patsanoid').length >= 4, (m) => {
      m.done('army');
      m.say('vtoroy', 'Смотри, они парами. Красиво катятся.');
    }],
    ['w1', (m) => m.time > 130, (m) => {
      m.say('diktor', 'Бобыль не злой. Его просто давно не расчёсывали.');
      m.raid(['bobyl', 'bobyl'], WILD, 46, 27, 16, 55);
    }],
    ['w2', (m) => m.time > 215, (m) => m.raid(['bobyl', 'bobyl', 'bobyl', 'bobylb'], WILD, 46, 27, 16, 55)],
    ['arep', (m) => m.time > 250, (m) => {
      const a = m.add('arepych', HUMAN, 40, 41);
      m.w.give(a, { t: 'amove', x: 20, y: 52 });
      m.raid(['bobyl', 'bobyl'], WILD, 46, 43, 16, 55);
      m.w.emit({ t: 'ping', x: 40, y: 41 });
      m.talk([['arepych', 'Чую бобыля. Пахнет, как в первый день.'], ['akaky', 'Простите, вы кто?'], ['arepych', 'Сатор Арепыч. Кокаю. Не до смерти, до понимания.'], ['artem', 'Побеждённый бобыль лежит полминуты. Потом либо окумекается, либо встанет злее. После Арепыча почти всегда окумекается. Спокойного можно нанять: правый клик, 40 кукичей.']]);
      m.goal('kok', 'Кокните пятерых бобылей: 0 из 5');
      m.goal('hire', 'Наймите одного окумеканного бобыля');
    }],
    ['w3', (m) => m.time > 370, (m) => m.raid(['bobyl', 'bobyl', 'bobyl', 'bobylb', 'bobylb'], WILD, 46, 27, 16, 55)],
    ['hire', (m) => m.was('arep') && m.w.players[HUMAN].stats.hired > 0, (m) => {
      m.done('hire');
      m.say('arepych', 'Видали? Причёсан, вежлив, при деле.');
    }],
    ['boss', (m) => m.was('arep') && m.w.players[HUMAN].stats.koked >= (m.was('hire') ? 5 : 14), (m) => {
      m.done('kok');
      m.done('base');
      m.done('army');
      m.goal('boss', 'Усмирите Старшего бобыля на болоте');
      m.w.emit({ t: 'ping', x: 57, y: 13 });
      m.talk([['arepych', 'На болоте сидит Старший. Пока он клокочет, остальные тоже клокочут.'], ['akaky', 'На болоте, наверное, жабы.'], ['arepych', 'Две. Я считал.']]);
    }],
    ['calm', (m) => m.w.list.some((e) => e.def.id === 'starshiy' && e.kok === 2), (m) => {
      for (const g of m.goals) m.done(g.id);
      m.talk([['arepych', 'Клокочет, но уже по делу. Говорит, видел караван. Хозяин каравана шёл на руках.'], ['akaky', 'Птозный Эдгар. Это второе слово.']]);
      m.after(9, () => m.win('Бобыли окумекались. Второе слово получило ноги. Вернее, руки.'));
    }],
  ],
  tick(m) {
    if (!m.w.first(HUMAN, 'pen')) return m.lose('Главный пень снесли. Роще негде собираться.');
    if (!m.w.first(HUMAN, 'vtoroy')) return m.lose('Второго пацаноида забрали. Равновесия больше нет.');
    const s = m.w.players[HUMAN].stats;
    if (m.was('arep') && !m.was('boss')) m.goal('kok', `Кокните пятерых бобылей: ${Math.min(5, s.koked)} из 5`);
    if (m.side === 'open') m.goal('side', `Наймите трёх окумеканных бобылей: ${Math.min(3, s.hired)} из 3`);
    if (s.hired >= 3) m.sideDone();
    const b = m.w.list.find((e) => e.def.id === 'starshiy' && e.kok === 1);
    if (b && b.kokUntil > m.w.tick + 80) b.kokUntil = m.w.tick + 80;
  },
};

export const m3: MissionDef = {
  id: 'm3', n: 3, title: 'Болотный скрипач', place: 'Жабье болото', theme: 'swamp', sides: ['grove', 'wild'], sky: { at: 100, day: 150, dark: 80 },
  brief: [
    'Запись третья. Эдгар ездит через пустыню, а до пустыни болото. Второй пацаноид слабеет: равновесие вытекает из него, как чернила из [клякса].',
    'Вести надо быстро. Светлячки немного возвращают равновесие.',
    'Читателю на заметку: виноват во всём Яшка Осмагр. Не помню, откуда я это знаю. Видимо, прочёл у себя же.',
  ],
  ink: ['меня'],
  after: 'Прошли. Скрипач остался доигрывать. На полях этой страницы кто-то дописал имя Осмагра. Почерк мой, но я не писал.',
  side: { goal: 'Доведите обе пары пацаноидов целыми', gift: 'пары, прошедшие болото, сами придут к караванной дороге' },
  map() {
    const p = new Painter(92, 46, T.tree, 31);
    p.road([[7, 22], [16, 22], [24, 28], [34, 26], [44, 20], [54, 24], [66, 22], [76, 18], [85, 22]], 3.2, T.mud).road([[34, 26], [36, 14], [38, 10]], 2, T.grass).disc(38, 10, 4, T.grass);
    p.road([[24, 28], [26, 38]], 1.8, T.grass).disc(26, 38, 3, T.grass);
    p.disc(7, 22, 4, T.grass).disc(85, 22, 4.5, T.grass).disc(58, 22, 7, T.mud).disc(58, 17.5, 2.4, T.water).disc(58, 27.5, 2.2, T.water).disc(28, 24.5, 1.5, T.water).disc(47, 23.5, 1.5, T.water);
    for (const [x, y] of [[16, 22], [34, 26], [48, 20], [72, 20]]) p.disc(x, y, 1.6, T.dew, 0.3);
    return p;
  },
  setup(m) {
    m.begin(7, 22);
    m.w.rules.croak = 8;
    const a = m.add('akaky', HUMAN, 7, 21);
    m.level(a, 2);
    m.w.learn(a, 'pollen');
    m.w.learn(a, 'dewstep');
    m.add('vtoroy', HUMAN, 6, 22.5, { tag: 'half', work: 1 });
    m.add('arepych', HUMAN, 9, 22);
    m.pairOf('patsanoid', 'patsanoid', HUMAN, 8, 24);
    m.pairOf('patsanoid', 'patsanoid', HUMAN, 10, 20);
    if (m.gift('m2')) m.group(['bobylb', 'bobylb'], HUMAN, 5, 25, { tag: 'hired' });
    m.group(['bobyl', 'bobyl'], WILD, 22, 27);
    m.group(['bobyl', 'bobyl', 'bobylb'], WILD, 42, 21);
    m.group(['bobyl', 'bobylb', 'bobylb'], WILD, 70, 21);
    for (const [x, y] of [[28, 26.5], [46, 22], [55, 20], [58, 20], [61, 21], [56, 25.5], [60, 25.5], [63, 23.5], [66, 20.5]]) m.add('frog', CALM, x, y);
    for (const [x, y] of [[16, 22], [26, 36], [34, 26], [38, 12], [48, 20], [72, 20]]) m.add('firefly', CALM, x, y, { tag: 'fly' });
    m.add('skripach', CALM, 38, 9);
    m.add('spoon', CALM, 26, 39.5);
    m.vars.bal = 100;
    m.vars.flies = 6;
    m.goal('find', 'Найдите того, кто играет на севере болота');
    m.after(0.5, () => m.talk([['vtoroy', 'Меня качает. Как будто второй где-то падает.'], ['akaky', 'Слышишь музыку? Где музыка, там не квакают.'], ['artem', 'Следите за равновесием сверху. Каждый светлячок его добавляет.']]));
    m.after(8, () => {
      if (m.gift('m1')) m.say('artem', 'Светлячки из первой записи летят следом. Равновесие будет утекать медленнее.');
      if (m.gift('m2')) m.say('arepych', 'Двое причёсанных увязались за нами. Говорят, болото им как дом.');
    });
  },
  triggers: [
    ['join', (m) => m.within(38, 9.5, 3.5), (m) => {
      const s = m.w.first(CALM, 'skripach');
      if (s) s.owner = HUMAN;
      m.done('find');
      m.goal('out', 'Доведите второго пацаноида до сухого берега на востоке');
      m.w.emit({ t: 'ping', x: 85, y: 22 });
      m.talk([['skripach', 'Вы пришли слушать или прятаться?'], ['akaky', 'Прятаться. Но слушать тоже.'], ['skripach', 'Пока смычок идёт, жабы молчат. Двенадцать секунд. Потом мне надо канифоль.']]);
    }],
    ['gate', (m) => m.within(53, 23, 3), (m) => m.say('akaky', 'Их там столько, что болота не видно. Играйте, пожалуйста.')],
    ['end', (m) => m.within(85, 22, 4.5, 'vtoroy'), (m) => {
      m.done('find');
      m.done('out');
      m.sideDone();
      m.win('Болото позади. Впереди песок, по песку идут караваны.');
    }],
  ],
  tick(m) {
    const v = m.w.first(HUMAN, 'vtoroy');
    if (!m.hero()) return m.lose('Акакия забрали. Вести стало некому.');
    const flies = m.w.tagged('fly').length;
    if (flies < m.vars.flies) {
      m.vars.bal = Math.min(100, m.vars.bal + 18 * (m.vars.flies - flies));
      m.vars.flies = flies;
    }
    m.vars.bal -= [0.05, 0.065, 0.08][m.w.diff] * (m.gift('m1') ? 0.75 : 1);
    if (m.w.mine(HUMAN, 'patsanoid').length < 4) m.sideFail();
    if (v) v.work = 0.65 + 0.35 * (m.vars.bal / 100);
    if (!v || m.vars.bal <= 0) return m.lose('Равновесие кончилось. Пацаноид лёг и больше не катится.');
    m.meter = { name: 'Равновесие', value: m.vars.bal, max: 100, low: true };
  },
};

export const m4: MissionDef = {
  id: 'm4', n: 4, title: 'Караван', place: 'Край Запретной пустыни', theme: 'forest', sides: ['grove', 'circus'], sky: { at: 20, day: 170, dark: 80 },
  brief: [
    'Запись четвёртая. Три дороги, шесть караванов. В одном из мешков то, что мы ищем.',
    'Точные сведения: первый караван пойдёт по СЕВЕРНОЙ дороге. Это записано Осмагром лично. [клякса]',
    'Светлячки говорят другое, но кто станет верить светлячкам, когда есть летопись.',
  ],
  ink: ['Почерк, правда, мой.'],
  after: 'В мешках зелёные следы и мука. Эдгар не знал. ОНО забрало его за походку. Я проверил северную дорогу: по ней никто не ехал. Зачем я её вписал?',
  side: { goal: 'Не пропустите ни одного каравана', gift: 'мука из караванов не пропадёт, и в девятой записи у рощи будут лишние кукичи' },
  map() {
    const p = new Painter(84, 66, T.grass, 47);
    p.border(3, T.tree).scatter(T.tree, 24, 1, 2.2, [[15, 33, 12], [62, 44, 9]]);
    p.grove([[30, 23], [35, 20]], 2.2).grove([[30, 44], [38, 45]], 2.2).grove([[66, 22], [76, 24]], 2.2).ridge([[46, 22], [58, 23]], 1.3).ridge([[34, 40], [44, 40]], 1.1).pocket(7, 46, 1.7);
    for (const y of [12, 33, 54]) p.road([[82, y], [60, y + 1], [40, y - 1], [20, y], [1, y]], 1.5, T.path, [T.grass, T.tree, T.rock]);
    p.disc(15, 33, 9, T.grass).road([[82, 33], [2, 33]], 1.4, T.path, [T.grass, T.tree, T.rock]).road([[18, 33], [26, 12]], 1.2, T.path, [T.grass, T.tree, T.rock]).road([[18, 33], [26, 54]], 1.2, T.path, [T.grass, T.tree, T.rock]);
    p.hill([[62, 43.5, 6.2]], [[[58, 43.5], [53, 43.5], 1.9]]);
    return p;
  },
  setup(m) {
    m.begin(15, 33);
    m.w.players[HUMAN].kuk = 320;
    m.w.players[HUMAN].eda = 180;
    m.w.players[HUMAN].les = 180;
    m.w.rules.ono = true;
    m.w.onoNext = 1e9;
    m.add('pen', HUMAN, 14, 28);
    m.add('kuhnya', HUMAN, 20, 26);
    m.add('kuhnya', HUMAN, 8, 24);
    m.add('parnaya', HUMAN, 20.5, 38.5);
    m.add('altar', HUMAN, 10, 38);
    m.add('yablonya', CALM, 7, 29);
    m.add('yablonya', CALM, 16, 21);
    m.add('polyana', CALM, 7, 35);
    m.add('yablonya', CALM, 7, 46);
    m.w.herd('ovca', 24, 44, 3);
    m.w.herd('koza', 26, 20, 2);
    m.w.herd('kaban', 62, 43, 1);
    for (let i = 0; i < 6; i++) {
      const g = m.add('gribnik', HUMAN, 11 + i * 0.8, 32);
      m.w.autoGather(g);
    }
    const a = m.add('akaky', HUMAN, 18, 33);
    m.level(a, 3);
    m.w.learn(a, 'pollen');
    m.w.learn(a, 'look');
    m.add('arepych', HUMAN, 19, 34);
    m.pairOf('patsanoid', 'patsanoid', HUMAN, 20, 32);
    m.pairOf('patsanoid', 'patsanoid', HUMAN, 20, 34);
    if (m.gift('m3')) {
      m.pairOf('patsanoid', 'patsanoid', HUMAN, 22, 30);
      m.after(8, () => m.say('artem', 'Пары, что прошли болото, пришли сами. После болота поле кажется им ровным.'));
    }
    m.group(['bobyl', 'bobylb'], WILD, 46, 44);
    m.add('spoon', CALM, 46, 46);
    m.add('duplo', CALM, 40.5, 22.5);
    m.vars.sent = 0;
    m.vars.robbed = 0;
    m.vars.lost = 0;
    m.goal('rob', 'Перехватите 3 каравана: 0 из 3');
    m.goal('north', 'Ждите первый караван на северной дороге (так в летописи)', true);
    m.after(0.5, () => m.talk([['artem', 'Первый караван пойдёт севером. Так написано.'], ['akaky', 'А светлячки мигают на юге.'], ['artem', 'Светлячки неграмотные.']]));
  },
  triggers: [
    ['edgar', (m) => m.vars.robbed >= 3, (m) => {
      m.done('rob');
      m.sideDone();
      m.fail('north');
      m.goal('edgar', 'Остановите Птозного Эдгара');
      m.talk([['akaky', 'Мука. Мука. И что-то зелёное на дне.'], ['diktor', 'Владелец каравана лично вышел разобраться. Вышел он, по привычке, на руках.']]);
      const e = m.add('edgar', FOE, 80, 33, { tag: 'edgar', maxHp: 900, hp: 900 });
      m.raid(['korova', 'jongl', 'jongl'], FOE, 80, 33, 16, 33);
      m.w.give(e, { t: 'amove', x: 16, y: 33 });
      m.w.emit({ t: 'ping', x: 80, y: 33 });
    }],
    ['stop', (m) => m.was('edgar') && m.w.tagged('edgar').some((e) => e.hp < e.maxHp * 0.3), (m) => {
      const e = m.w.tagged('edgar')[0];
      e.safe = true;
      e.passive = true;
      m.w.halt(e);
      m.done('edgar');
      m.talk([['edgar', 'Хватит. Что вам надо от муки?'], ['akaky', 'В мешках прятали пацаноида. Вы его везли.'], ['edgar', 'Мне сказали: мука. Шевелится, потому что свежая.'], ['edgar', 'Мешок забрал блестящий, у самого Града. Я думал, пекарь.'], ['diktor', 'В этот момент на Птозного Эдгара упал взгляд ОНО. Ходить на руках не положено.']]);
      m.w.ono = { x: e.x + 12, y: e.y - 8, tx: e.x, ty: e.y, until: m.w.tick + 400 };
      m.after(16, () => {
        e.safe = false;
        m.w.take(e, null);
        m.talk([['akaky', 'Его забрали из-за походки.'], ['vtoroy', 'Его вернут?'], ['artem', 'Из Сладкого хлева не возвращаются. Почти.']]);
      });
      m.after(26, () => m.win('Эдгара забрало ОНО. След ведёт в Медный Град.'));
    }],
  ],
  tick(m) {
    const w = m.w;
    if (!w.first(HUMAN, 'pen')) return m.lose('Главный пень снесли. Караваны поехали прямо по нему.');
    if (!m.was('edgar') && m.vars.sent < 7 && m.time > 70 + m.vars.sent * 72) {
      const road = [54, 33, 54, 12, 33, 12, 54][m.vars.sent];
      m.vars.sent++;
      const guards = [['jongl', 'jongl'], ['jongl', 'korova'], ['jongl', 'jongl', 'korova'], ['jongl', 'jongl', 'korova'], ['korova', 'korova', 'jongl'], ['jongl', 'jongl', 'korova', 'shpreh'], ['korova', 'korova', 'jongl', 'jongl']][m.vars.sent - 1];
      const c = m.add('furgon', FOE, 81, road, { tag: 'cart' });
      w.give(c, { t: 'move', x: 2.5, y: road });
      for (const g of m.group(guards, FOE, 79, road, { tag: 'escort' })) w.give(g, { t: 'amove', x: 5, y: road });
      const name = road === 12 ? 'северной' : road === 33 ? 'средней' : 'южной';
      m.say('diktor', `Караван вышел. Светлячки мигают над ${name} дорогой.`);
      w.emit({ t: 'ping', x: 60, y: road });
    }
    const carts = w.tagged('cart');
    for (const c of carts)
      if (c.x < 4.5) {
        m.vars.lost++;
        m.sideFail();
        w.take(c, null, true);
        w.msg(HUMAN, `Караван ушёл. Пропущено: ${m.vars.lost}`, true);
      }
    m.vars.robbed = m.vars.sent - m.vars.lost - w.tagged('cart').length;
    if (!m.was('edgar')) m.goal('rob', `Перехватите 3 каравана: ${Math.min(3, m.vars.robbed)} из 3. Пропущено ${m.vars.lost} из 4`);
    if (m.vars.lost >= 4 || (m.vars.sent >= 7 && !carts.length && m.vars.robbed < 3)) m.lose('Караваны ушли. С ними ушла и зацепка.');
  },
};
