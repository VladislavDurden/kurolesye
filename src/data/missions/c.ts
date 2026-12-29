import type { Mission, MissionDef } from '../../sim/mission';
import { T } from '../../sim/grid';
import { Painter } from '../../sim/painter';
import { CALM, FOE, HUMAN, WILD } from '../../sim/types';
import { hypot } from '../../sim/fmath';

const INK = ['patsanoid', 'klerk', 'jongl', 'vedma', 'luzha', 'bankir', 'gromik', 'korova', 'polenych', 'bitub'];

const inkWave = (m: Mission, n: number, hard: number, x: number, y: number, tx: number, ty: number): void => {
  const ids: string[] = [];
  for (let i = 0; i < n; i++) ids.push(INK[m.w.rng.int(Math.min(INK.length, 3 + hard))]);
  m.raid(ids, FOE, x, y, tx, ty, { ink: true });
};

const groveBase = (m: Mission, x: number, y: number, big: boolean): void => {
  const w = m.w;
  m.add('pen', HUMAN, x, y);
  m.add('altar', HUMAN, x + 5, y - 6);
  m.add('parnaya', HUMAN, x + 6.5, y + 2.5);
  m.add('suhostoy', HUMAN, x + 1.5, y + 7.5);
  m.add('kuhnya', HUMAN, x - 4, y - 7);
  m.add('kuhnya', HUMAN, x, y - 8);
  m.add('kuhnya', HUMAN, x + 7, y + 8);
  if (big) m.add('kuhnya', HUMAN, x - 4, y + 9);
  m.add('yablonya', CALM, x - 6, y - 3);
  m.add('yablonya', CALM, x - 6, y + 3);
  m.add('polyana', CALM, x - 2, y + 6);
  for (let i = 0; i < 7; i++) w.autoGather(m.add('gribnik', HUMAN, x - 3 + i * 0.8, y + 3));
};

const recalled = (m: Mission, x: number, y: number): void => {
  if (m.flags.arepych === 'george') {
    const a = m.add('arepych', HUMAN, x, y, { maxHp: 850, hp: 850 });
    a.buffs = [{ id: 'smile', until: 1e9, k: 1, x: 0, y: 0 }];
  } else {
    m.add('arepych', HUMAN, x, y);
    m.group(['bobylb', 'bobylb', 'bobyl', 'bobyl'], HUMAN, x + 2, y + 1, { tag: 'hired' });
  }
};

export const m9: MissionDef = {
  id: 'm9', n: 9, title: 'Вопрос Истукануса', place: 'Гремучая поляна', theme: 'forest', sides: ['grove', 'wild'], sky: { at: 50 },
  brief: [
    'Запись девятая. Имена раздаёт Истуканус. Он прочёл мою летопись и дал имя пустому месту. С тех пор пустое место ходит.',
    'Осмагр идёт к Истуканусу, чтобы имена остались у него одного. С ним идут Опечатки: вы, только с ошибкой.',
    'Если Истуканус устоит, он задаст вопрос. Отвечать придётся [клякса].',
  ],
  ink: ['не мне'],
  after: 'Истуканус услышал ответ и записал его на коре. Гремучее дерево после этого не гремело.',
  side: { goal: 'Не дайте Истуканусу потерять больше половины коры', gift: 'Истуканус назовёт ваше войско по именам, и первый раскол Осмагра не подействует' },
  map() {
    const p = new Painter(76, 76, T.grass, 91);
    p.border(3, T.tree).scatter(T.tree, 30, 1, 2.2, [[38, 38, 16], [28, 43, 12]]);
    p.grove([[18, 16], [28, 24]], 2.4).grove([[52, 60], [60, 50]], 2.2).grove([[6, 48], [14, 52]], 2).ridge([[48, 25], [56, 19]], 1.4).ridge([[62, 28], [68, 25]], 1.2).ridge([[42, 56], [46, 64]], 1.3).ridge([[14, 30], [20, 36]], 1.2).pocket(12, 38, 1.7).disc(38, 38, 12, T.grass);
    p.road([[38, 38], [72, 38]], 1.5, T.path, [T.grass, T.tree]).road([[38, 38], [38, 4]], 1.5, T.path, [T.grass, T.tree]).road([[38, 38], [10, 68]], 1.5, T.path, [T.grass, T.tree]);
    return p;
  },
  setup(m) {
    const w = m.w;
    m.begin(36, 42);
    w.players[HUMAN].kuk = 600;
    w.players[HUMAN].eda = 350;
    w.players[HUMAN].les = 350;
    m.add('istukan', HUMAN, 38.5, 35.5);
    m.add('yablonya', CALM, 12, 38);
    w.herd('ovca', 30, 32, 3);
    w.herd('zayac', 24, 56, 2);
    w.herd('kaban', 50, 46, 1);
    groveBase(m, 32, 42, true);
    m.add('pyhun', HUMAN, 46, 37);
    m.add('pyhun', HUMAN, 38, 27);
    const a = m.add('akaky', HUMAN, 41, 39);
    m.level(a, 5);
    const e = m.add('edgar', HUMAN, 42, 40);
    m.level(e, 4);
    m.pairOf('patsanoid', 'patsanoid', HUMAN, 43, 38);
    m.pairOf('patsanoid', 'patsanoid', HUMAN, 40, 31);
    m.pairOf('polenych', 'kolenych', HUMAN, 41, 32);
    recalled(m, 36, 46);
    if (m.gift('m4')) w.players[HUMAN].kuk += 300;
    if (m.gift('m6')) for (let i = 0; i < 3; i++) w.autoGather(m.add('batrakan', HUMAN, 27 + i * 0.9, 47));
    m.add('spoon', CALM, 68, 8);
    m.add('lavka', CALM, 58.5, 58.5);
    m.group(['bobylb', 'bobylb', 'bobylb'], WILD, 66, 10);
    m.vars.wave = 0;
    m.goal('hold', 'Защитите Истукануса: волна 0 из 6');
    m.after(0.5, () => m.talk([['istukan', 'Я даю имена. Я прочёл: Осмагр. Я дал. Было пусто, стало занято.'], ['akaky', 'А отобрать имя можно?'], ['istukan', 'Можно спросить. Я спрошу. Потом.'], ['artem', 'Первая волна Опечаток через минуту. Идут с востока, с севера и с юго-запада.']]));
    m.after(14, () => {
      if (m.gift('m4')) m.say('edgar', 'Муку из тех караванов я продал. Триста кукичей ваши, я и так виноват.');
      if (m.gift('m6')) m.talk([['batrakan', 'Нам месяц не платили. Говорят, в роще за работу дают мякиш.'], ['artem', 'Батраканы из Града. Носят кукичи, как грибники, только каждую ягоду записывают.']]);
    });
  },
  triggers: [
    ['ink', (m) => m.vars.wave >= 1, (m) => m.talk([['vtoroy', 'Это мы. Только наоборот.'], ['edgar', 'Раньше я бы убежал, на руках это быстрее. Сегодня стою на ногах.']])],
    ['betray', (m) => m.vars.wave >= 4 && m.flags.kazna === 'self', (m) => {
      m.raid(['jongl', 'jongl', 'jongl', 'korova', 'korova', 'feodal', 'feodal'], FOE, 70, 38, 38, 38);
      const f = m.add('fantas', FOE, 71, 38, { tag: 'traitor' });
      m.level(f, 4);
      f.ranks = { firering: 2, multiply: 1 };
      m.w.give(f, { t: 'amove', x: 38, y: 38 });
      m.talk([['fantas', 'Ничего личного, почтеннейшие. Осмагр предложил кукичи. Вписал прямо в летопись.'], ['edgar', 'Дядюшка, это чернила. Они не стоят ничего.'], ['fantas', 'Зато сколько их.']]);
    }],
    ['help', (m) => m.vars.wave >= 4 && m.flags.kazna === 'circus', (m) => {
      const f = m.add('fantas', HUMAN, 34, 48);
      m.level(f, 4);
      m.group(['jongl', 'jongl', 'korova', 'korova'], HUMAN, 34, 50);
      m.say('fantas', 'Почтеннейшая роща. Второе отделение. Мы с вами, за нас уплачено.');
    }],
    ['ask', (m) => m.vars.wave >= 6 && !m.w.mine(FOE).length, (m) => {
      m.done('hold');
      m.sideDone();
      m.talk([['diktor', 'Опечатки кончились. Гремучее дерево замолчало. Истуканус повернул голову, чего раньше не умел.']]);
      m.after(6, () => m.ask('question', 'istukan', 'Акакий. Кто ты, если тебе не с кем быть в паре?', ['Грустный гриб. Но стоять рядом умею с любым', 'Тот, кто ещё ищет', 'Никто. Пара не нужна, нужен порядок']));
    }],
  ],
  choose(m, _id, pick) {
    m.flags.answer = ['beside', 'seek', 'order'][pick];
    m.say('istukan', ['Записал. Это имя подходит.', 'Записал. Искать разрешено.', 'Записал. В Граде обрадуются.'][pick]);
    m.after(6, () => m.win('Вопрос задан, ответ записан. Осмагр отступил туда, где о нём ещё ничего не написано.'));
  },
  tick(m) {
    const w = m.w;
    const ist = w.list.find((e) => !e.dead && e.def.id === 'istukan');
    if (!ist) return m.lose('Истуканус рухнул. Теперь никого никак не зовут.');
    if (ist.hp < ist.maxHp * 0.5) m.sideFail();
    const next = 65 + m.vars.wave * 62;
    if (m.vars.wave < 6 && m.time > next) {
      const k = ++m.vars.wave;
      const n = [4, 5, 7, 8, 10, 12][k - 1] + w.diff;
      const from: [number, number][] = [[71, 38], [38, 5], [10, 67]];
      const used = k < 3 ? [from[k - 1]] : k < 5 ? [from[2], from[k % 2]] : from;
      for (const [x, y] of used) inkWave(m, Math.ceil(n / used.length), k, x, y, 39, 38);
      const chat: Record<number, [string, string][]> = {
        2: [['osmagr', 'Не сердитесь на Опечаток. Вы все пишетесь с ошибками, я их просто собрал.']],
        3: [['istukan', 'Эти не настоящие. Я бы тоже перепутал, если бы не раздавал имена.']],
        5: [['osmagr', 'Истуканус, отдай мне последнее имя. У тебя их много, у меня одно.'], ['istukan', 'Одно у всех. Больше не бывает.']],
        6: [['istukan', 'Последние. Потом спрошу.']],
      };
      if (chat[k]) m.talk(chat[k]);
      w.emit({ t: 'ping', x: used[0][0], y: used[0][1] });
      m.goal('hold', `Защитите Истукануса: волна ${k} из 6`);
    }
    if (m.vars.wave < 6) m.meter = { name: `До волны ${m.vars.wave + 1}`, value: Math.max(0, next - m.time), max: 65 };
    else m.meter = null;
  },
};

export const ENDINGS = {
  erase: {
    title: 'Вычеркнуть',
    text: [
      'Артём взял перо и впервые в жизни не стал его есть. Он нашёл строку и провёл по ней черту. Осмагр посмотрел на черту, потом на Акакия и сказал: «Жаль. Мне нравилось, как звучит». И его не стало.',
      'Кристалл раскрылся. Пацаноиды стукнулись лбами и покатились. Пары по всему Зазеркалью встали на место.',
      'Акакий вышел утром на росу. Дошёл до пня. Постоял. Кто-то всё-таки был рядом, но чернила уже высохли.',
    ],
  },
  pair: {
    title: 'Вторая половинка',
    text: [
      'Акакий подошёл к Осмагру и встал рядом. Больше он ничего не сделал. Осмагр ждал удара, потом ждал объяснений, потом просто ждал.',
      '«Ты зачем тут?» «Постоять». «Со мной никто не стоял. Меня же нет». «Теперь есть. У тебя имя и я». Кристалл раскрылся сам: держать чужие половинки стало незачем.',
      'По утрам они ходят до пня и обратно. Когда квакают жабы, Осмагр вычёркивает кваканье. Акакий говорит, что так не бывает. Осмагр говорит, что его самого тоже не бывает.',
      'Синьор Понполомео получил свои ложки и устроил ужин. Мальчик-педаль и Пальчик-медаль сидели на одном стуле.',
    ],
  },
  order: {
    title: 'Правильный мир',
    text: [
      'Осмагр побеждён, но казна осталась у победителей, а с ней и Медный Град. Пары признали нерациональными. Каждому выдали номер, стол и улыбку.',
      'Пацаноиды работают в разных отделах. Видятся на отчётах: завтрак, обед, ужин.',
      'Акакий теперь начальник рощи. Роса по расписанию, жабы уволены. Он улыбается. Он не помнит ни одного слова. Когда-то помнил два.',
    ],
  },
};

const FIRST = 'На полях последней страницы есть отдельная строка, написанная криво, но разборчиво: «Через болото Акакий шёл первым. Жабы квакали. Он не свернул».';

export const fates = (f: Mission['flags'], key: keyof typeof ENDINGS, spoons = 0): string[] => {
  const out: string[] = [];
  if (f.arepych === 'george') out.push('Георгий Николаевич ушёл домой через зеркало в тот же вечер. Говорят, в Мариинке теперь иногда пахнет бобылём.');
  else out.push('Сатор Арепыч остался в роще. Бобыли приходят к нему сами, уже причёсанные, и просят кокнуть для порядка.');
  if (f.kazna === 'circus') out.push('Цирк Фантасмагора снова на гастролях. В афише новый номер «Роща и казна», билет стоит один кукич.');
  else if (key !== 'order') out.push('Фантасмагор вернулся от Осмагра ни с чем: чернилами в Зазеркалье не расплатишься. Шатёр он теперь чинит сам.');
  if (f.medal === 'spared' && key !== 'pair') out.push('Пальчик-медаль больше не надевает ленточку. Мальчик-педаль говорит, что так брат честнее.');
  if (f.medal === 'taken') out.push('Пальчик-медаль так и остался в Сладком хлеву. Мальчик-педаль носит ему варенье по четвергам.');
  out.push(key === 'order' ? 'Птозный Эдгар ходит на ногах, как положено.' : 'Птозный Эдгар ходит на ногах. По праздникам встаёт на руки, и ОНО делает вид, что не заметило.');
  if (spoons >= 10) out.push('Казимир завязал. Ложку теперь носит одну, для супа, и показывает её всем, кто спросит.');
  else if (spoons >= 5) out.push('Казимир ворует по-прежнему, но теперь сначала спрашивает, не ваша ли это ложка.');
  return out;
};

const finish = (m: Mission): void => {
  const spared = m.flags.medal === 'spared';
  const key = m.flags.kazna === 'self' && m.flags.answer === 'order' ? 'order' : m.flags.answer !== 'order' && spared && m.spoons + (m.vars.spoon ?? 0) >= 8 ? 'pair' : 'erase';
  m.flags.ending = key;
  m.ending = { ...ENDINGS[key], text: m.side === 'done' ? [...ENDINGS[key].text, FIRST] : ENDINGS[key].text, fates: fates(m.flags, key, m.spoons + (m.vars.spoon ?? 0)) };
  m.win(ENDINGS[key].title);
};

export const m10: MissionDef = {
  id: 'm10', n: 10, title: 'Равновесие', place: 'Пустое место на карте', theme: 'swamp', sides: ['grove', 'wild'], sky: { at: 0, day: 240, dark: 90 },
  side: { goal: 'Пусть Акакий войдёт в болото первым, раньше всего войска', gift: 'на полях летописи появится отдельная строка про Акакия' },
  brief: [
    'Запись последняя. Место, где сидит Осмагр, на картах не обозначено. Я сам его не обозначил, потому что [клякса].',
    'Между нами и ним жабье болото. Самое большое. Акакий сказал, что пойдёт первым.',
    'Читатель, если эта страница кончится на полуслове, значит',
  ],
  ink: ['боюсь'],
  map() {
    const p = new Painter(94, 70, T.grass, 101);
    p.border(3, T.tree).scatter(T.tree, 26, 1, 2.2, [[14, 35, 14], [80, 35, 15], [48, 35, 14]]);
    p.grove([[28, 14], [34, 22]], 2.2).grove([[28, 56], [34, 49]], 2.2).ridge([[58, 16], [66, 21]], 1.3).ridge([[58, 54], [66, 49]], 1.3).pocket(20, 58, 1.7);
    p.disc(48, 35, 13, T.mud).disc(43, 28, 2.4, T.water).disc(50, 42, 2.6, T.water).disc(54, 30, 2.2, T.water).disc(44, 44, 1.8, T.water);
    p.rect(46, 3, 3, 18, T.water).rect(46, 50, 3, 17, T.water).road([[16, 35], [36, 35]], 1.6, T.path, [T.grass, T.tree]).road([[60, 35], [80, 35]], 1.6, T.stone, [T.grass, T.tree]).disc(80, 35, 11, T.stone, 0.6, [T.grass, T.tree]);
    return p;
  },
  setup(m) {
    const w = m.w;
    m.begin(16, 35);
    w.rules.croak = 4;
    w.players[HUMAN].kuk = 900;
    m.add('yablonya', CALM, 20, 58);
    w.herd('ovca', 28, 28, 3);
    w.herd('kaban', 30, 44, 1);
    w.players[HUMAN].eda = 500;
    w.players[HUMAN].les = 500;
    groveBase(m, 13, 35, true);
    m.add('kuhnya', HUMAN, 17, 46);
    m.add('kuhnya', HUMAN, 13, 47);
    m.add('pyhun', HUMAN, 24, 33);
    m.add('pyhun', HUMAN, 24, 38);
    const a = m.add('akaky', HUMAN, 20, 35);
    m.level(a, 6);
    const pe = m.add('pedal', HUMAN, 21, 36);
    m.level(pe, 5);
    const ed = m.add('edgar', HUMAN, 21, 34);
    m.level(ed, 5);
    const ru = m.add('rudessa', HUMAN, 20, 33);
    m.level(ru, 5);
    if (m.flags.medal === 'spared') {
      const me = m.add('medal', HUMAN, 22, 37);
      m.level(me, 5);
    }
    if (m.gift('m7')) m.level(m.add('joe', HUMAN, 18, 38), 5);
    if (m.gift('m8')) m.level(m.add('zhele', HUMAN, 19, 30), 5);
    if (m.spoons >= 6) {
      m.add('kazimir', HUMAN, 17, 36);
      m.after(20, () => m.talk([['kazimir', 'Синьор Понполомео прислал меня за вами присмотреть. Ложки, говорит, у вас, значит, и удача тоже.'], ['akaky', 'А ложку вы с собой взяли?'], ['kazimir', 'Одну. Для супа. Честно.']]));
    }
    for (const id of ['pollen', 'look']) w.learn(a, id);
    m.pairOf('patsanoid', 'patsanoid', HUMAN, 23, 35);
    m.pairOf('patsanoid', 'patsanoid', HUMAN, 23, 33);
    m.pairOf('polenych', 'kolenych', HUMAN, 22, 39);
    m.group(['vedma', 'vedma', 'jongl', 'jongl'], HUMAN, 20, 38);
    m.add('skripach', HUMAN, 19, 37);
    recalled(m, 18, 32);
    if (m.flags.kazna === 'circus') m.group(['korova', 'korova', 'jongl', 'jongl'], HUMAN, 18, 40);
    for (let i = 0; i < 13; i++) m.add('frog', CALM, 41 + (i % 5) * 3.4, 26 + Math.floor(i / 5) * 8 + (i % 2) * 2);
    m.group(['klerk', 'klerk', 'jongl', 'jongl', 'vedma', 'vedma', 'patsanoid', 'patsanoid', 'korova'], FOE, 60, 35, { ink: true });
    m.group(['bankir', 'bankir', 'gromik', 'gromik', 'korova', 'polenych', 'klerk'], FOE, 68, 30, { ink: true });
    m.group(['bankir', 'bankir', 'gromik', 'gromik', 'korova', 'polenych', 'klerk'], FOE, 68, 41, { ink: true });
    m.group(['bitub', 'bitub', 'bitub', 'vedma', 'vedma', 'vedma', 'bankir', 'polenych', 'polenych'], FOE, 76, 35, { ink: true });
    const hp = [3900, 4700, 6200][w.diff];
    m.add('osmagr', FOE, 82, 35, { tag: 'osmagr', face: -1.57, maxHp: hp, hp });
    m.add('spoon', CALM, 80, 24);
    m.vars.wave = 0;
    m.vars.phase = 0;
    m.vars.off = 0;
    m.goal('osmagr', 'Дойдите до Яшки Осмагра и остановите его');
    m.after(0.5, () => m.talk([['osmagr', 'Здравствуйте. Меня зовут Яшка Осмагр. Больше про меня ничего не написано.'], ['akaky', 'Отдайте пацаноида.'], ['osmagr', 'У вас у всех по двое. У меня ни одного. Я только уравниваю.']]));
    m.after(11, () => {
      if (m.flags.medal === 'spared') m.talk([['pedal', 'Держись рядом, брат. Нас уже раскалывали.'], ['medal', 'Я блестящий, меня видно издалека. Иди на блеск.']]);
      if (m.gift('m7')) m.say('joe', 'Я дозрел окончательно. Пришёл посмотреть на пустое место.');
      if (m.gift('m8')) m.say('zhele', 'Его сиятельство прибыло. Болото? Прекрасно, я как раз из него.');
      if (m.gift('m9')) m.say('istukan', 'Я назвал каждого вашего по имени. Одно раскалывание имена выдержат.');
    });
  },
  triggers: [
    ['swamp', (m) => m.within(35, 35, 4, 'akaky'), (m) => {
      const a = m.hero();
      if (a) a.tag = 'brave';
      m.sideDone();
      m.talk([['skripach', 'Сыграть?'], ['akaky', 'Не надо. Квакайте, пожалуйста. Я всё равно иду.'], ['diktor', 'Жабы квакнули. Мухомор вздрогнул и не свернул. В роще такого не записывали.']]);
    }],
    ['near', (m) => m.within(74, 35, 6), (m) => m.say('osmagr', 'Вы дошли парами. Сейчас поправим.')],
    ['low', (m) => m.was('near') && m.w.tagged('osmagr').some((e) => e.hp < e.maxHp * 0.5), (m) => {
      m.say('osmagr', 'Странно. Этот гриб не делится. У него и делить нечего.');
      if (m.flags.arepych === 'george') m.say('arepych', 'Вижу зеркало за ним. Там ложа, бархат и мой стул. Прикрою вас и пойду.');
    }],
  ],
  tick(m) {
    const w = m.w;
    const o = w.tagged('osmagr')[0];
    if (!w.first(HUMAN, 'pen') && !m.hero()) return m.lose('Роща вычеркнута. Вместе с предложением, в котором она стояла.');
    if (!m.was('swamp') && w.mine(HUMAN).some((e) => e.isUnit && e.def.id !== 'akaky' && !e.def.worker && hypot(e.x - 48, e.y - 35) < 12.5)) m.sideFail();
    if (m.vars.off && w.tick > m.vars.off) {
      m.vars.off = 0;
      w.rules.noPairs = false;
      w.msg(HUMAN, 'Пары снова держатся');
    }
    if (o) {
      const k = o.hp / o.maxHp;
      const phase = k < 0.25 ? 3 : k < 0.5 ? 2 : k < 0.75 ? 1 : 0;
      if (phase > m.vars.phase && m.gift('m9') && !m.vars.named) {
        m.vars.phase = phase;
        m.vars.named = 1;
        w.emit({ t: 'cast', id: o.id, ab: 'shatter', x: o.x, y: o.y, r: 9 });
        m.talk([['osmagr', 'Раскалываю.'], ['diktor', 'Пары не раскололись. У каждой половинки было имя, и половинки за него держались.']]);
      }
      if (phase > m.vars.phase) {
        m.vars.phase = phase;
        w.rules.noPairs = true;
        m.vars.off = w.tick + 20 * 18;
        w.msg(HUMAN, 'Осмагр расколол все пары', true);
        w.emit({ t: 'cast', id: o.id, ab: 'shatter', x: o.x, y: o.y, r: 9 });
        const near = w.mine(HUMAN).filter((e) => e.isUnit && !e.def.hero && !e.def.worker && hypot(e.x - o.x, e.y - o.y) < 14).slice(0, 3 + w.diff);
        for (const e of near) {
          const c = w.copy(e, FOE, 60);
          c.ink = true;
        }
        inkWave(m, 4 + phase + w.diff, 6, o.x + 5, o.y, o.x - 6, o.y);
      }
      if (o.hp < o.maxHp * 0.06 && !m.was('fin')) {
        m.fired.add('fin');
        o.safe = true;
        o.passive = true;
        w.halt(o);
        for (const e of w.mine(FOE)) if (e !== o) w.take(e, null);
        m.done('osmagr');
        m.talk([['osmagr', 'Хорошо. Вычёркивайте. Я привык, меня и не было.'], ['artem', 'Перо у меня. Акакий, вам решать.']]);
        m.after(9, () => finish(m));
      }
      m.vars.ruler ??= 0;
      if (m.was('near') && !m.was('fin') && w.tick > m.vars.ruler) {
        const prey = w.mine(HUMAN).filter((e) => e.isUnit && !e.kok && hypot(e.x - o.x, e.y - o.y) < 6);
        if (prey.length) {
          m.vars.ruler = w.tick + 20 * [13, 11, 9][w.diff];
          w.emit({ t: 'cast', id: o.id, ab: 'shatter', x: o.x, y: o.y, r: 6 });
          for (const e of prey) w.harm(e, (e.def.hero ? 18 : 24) + w.diff * 10, o);
        }
      }
      m.meter = m.was('near') ? { name: 'Яшка Осмагр', value: o.hp, max: o.maxHp } : null;
    }
    if (m.time > 100 + m.vars.wave * 85 && m.vars.wave < 12 && !m.was('fin')) {
      m.vars.wave++;
      inkWave(m, 3 + Math.floor(m.vars.wave / 2) + w.diff, m.vars.wave + 1, 62, 35, 16, 35);
    }
  },
};

export const bonus: MissionDef = {
  id: 'club', n: 11, title: 'Клуб, которого нет', place: 'Подземная труба у имения Кривина', theme: 'cave', sides: ['grove', 'wild'],
  brief: [
    'Вкладыш между страниц. Евген хочет попасть в подпольный щекоточный клуб Григория. Говорит, что не хочет.',
    'Вышибалы смотрят на уши. Покрасневшие уши выдают всё. Бархатные шторы прячут, если не дышать.',
  ],
  after: 'Евген вошёл. Что внутри, он не рассказал. Но [клякса] и смеялся до вторника.',
  map() {
    const p = new Painter(56, 40, T.rock, 113);
    p.disc(6, 34, 4, T.stone).road([[6, 34], [18, 34], [18, 22], [30, 22]], 2.4, T.stone, undefined, 0.2).disc(30, 22, 5, T.stone).road([[30, 22], [30, 8], [44, 8]], 2.4, T.stone, undefined, 0.2).road([[30, 22], [42, 28], [48, 18], [48, 10]], 2.2, T.stone, undefined, 0.2).disc(49, 8, 4, T.stone);
    for (const [x, y] of [[12, 33], [18, 28], [24, 21.5], [30, 25], [30, 16], [36, 8], [38, 27], [47, 20]]) p.disc(x, y, 1.4, T.dew, 0.2, [T.stone]);
    return p;
  },
  setup(m) {
    m.begin(6, 34);
    m.add('evgen', HUMAN, 6, 34, { passive: true });
    const g: [number, number][] = [[15, 34], [18, 25], [30, 20], [30, 11], [42, 8], [45, 24]];
    g.forEach(([x, y], i) => m.add('vyshib', CALM, x, y, { tag: `v${i}`, passive: true }));
    m.add('duplo', CALM, 51.5, 5.5);
    m.vars.red = 0;
    m.goal('in', 'Проведите Евгена к двери клуба на северо-востоке');
    m.after(0.5, () => m.talk([['evgen', 'Я не в клуб. Я мимо клуба. Очень близко мимо.'], ['artem', 'Держитесь дальше от вышибал или стойте в шторах. Уши не должны покраснеть.']]));
  },
  triggers: [
    ['mid', (m) => m.within(30, 22, 4), (m) => m.say('evgen', 'Слышу смех. Мне всё равно. Просто интересно, чей.')],
    ['end', (m) => m.within(50, 8, 3.2, 'evgen'), (m) => {
      m.done('in');
      m.win('Дверь открылась. Евген сказал: «Я случайно». Ему никто не поверил, и его впустили.');
    }],
  ],
  tick(m) {
    const e = m.w.first(HUMAN, 'evgen');
    if (!e) return;
    const ways: [number, number][][] = [[[9, 33], [17, 34.5]], [[17, 31], [18.5, 22]], [[27, 20], [33, 24]], [[30, 18], [30, 8]], [[34, 8], [46, 8]], [[41, 28], [48, 17]]];
    ways.forEach((pts, i) => m.w.tagged(`v${i}`).forEach((v) => m.patrol(v, pts)));
    const close = m.w.list.some((v) => v.def.id === 'vyshib' && hypot(v.x - e.x, v.y - e.y) < (m.w.grid.at(e.x, e.y) === T.dew ? 1 : 3.4));
    m.vars.red = Math.max(0, Math.min(100, m.vars.red + (close ? 5 : -1.5)));
    m.meter = { name: 'Уши', value: m.vars.red, max: 100 };
    if (m.vars.red >= 100) m.lose('Уши покраснели. Вышибала всё понял и очень расстроился.');
  },
};
