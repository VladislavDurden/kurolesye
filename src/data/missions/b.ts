import type { MissionDef } from '../../sim/mission';
import { Ai } from '../../sim/ai';
import { T } from '../../sim/grid';
import { Painter } from '../../sim/painter';
import { CALM, FOE, HUMAN, WILD } from '../../sim/types';
import { hypot } from '../../sim/fmath';

const field = (seed: number, w: number, h: number, keep: [number, number, number][], trees = 50): Painter => {
  const p = new Painter(w, h, T.grass, seed);
  p.border(3, T.tree).scatter(T.tree, Math.round(trees * 0.6), 1, 2.3, keep);
  for (const [x, y, r] of keep) p.disc(x, y, r - 2, T.grass, 0.6, [T.tree, T.rock]);
  return p;
};

export const m5: MissionDef = {
  id: 'm5', n: 5, title: 'Квартальный отчёт', place: 'Медный Град', theme: 'city', sides: ['city', 'circus'], sky: { at: 30 },
  brief: [
    'Запись пятая. Чтобы понять врага, читателю придётся немного побыть врагом. Бумага всё стерпит, она [клякса].',
    'Кривин получил задание: разорить цирк Фантасмагора и сдать три отчёта подряд. Провалить можно один.',
    'Отчёт складывают батраканы. Весь месяц перебирают бумажки в Конторке, в конце получают кукиши и меняют их на мякиши. Кукиши не путать с кукичами: кукичами здесь платят другим.',
    'Улыбаться обязательно.',
  ],
  ink: ['и не такое терпела'],
  after: 'Кривин сдал отчёт и увидел заказчика. Точнее, подпись заказчика. Подпись была моей рукой: Осмагр.',
  side: { goal: 'Не провалите ни одного отчёта', gift: 'в шестой записи Град сократит охрану: по отчётам у него и так всё отлично' },
  map() {
    const p = field(53, 74, 74, [[15, 58, 13], [58, 16, 13], [37, 37, 7]], 48);
    p.grove([[36, 14], [38, 24]], 2.4).grove([[44, 46], [58, 54]], 2.6).grove([[26, 62], [31, 58]], 2).ridge([[12, 42], [24, 39]], 1.2).ridge([[46, 36], [54, 40]], 1.2).ridge([[34, 48], [38, 56]], 1.1).pocket(24, 45, 1.7);
    p.road([[15, 58], [28, 50], [37, 37], [48, 26], [58, 16]], 1.8, T.stone, [T.grass, T.tree, T.rock]).hill([[60, 14, 15.5]], [[[51, 23], [46, 28], 2.8]]);
    return p;
  },
  setup(m) {
    m.begin(15, 58);
    const w = m.w;
    w.players[HUMAN].kuk = 440;
    w.players[HUMAN].eda = 160;
    w.players[HUMAN].les = 160;
    m.add('kontorka', HUMAN, 14, 58);
    m.add('buhg', HUMAN, 20.5, 52.5);
    m.add('doska', HUMAN, 9, 53);
    m.add('stolovaya', HUMAN, 20, 62);
    m.add('stolovaya', HUMAN, 8, 66);
    m.add('yablonya', CALM, 7, 58);
    m.add('yablonya', CALM, 14, 66);
    m.add('polyana', CALM, 21, 67);
    m.add('yablonya', CALM, 37, 33);
    m.add('yablonya', CALM, 24, 45);
    w.herd('gus', 10, 49, 3);
    w.herd('ovca', 28, 56, 3);
    w.herd('kaban', 20, 34, 1);
    w.herd('koza', 66, 14, 2);
    for (let i = 0; i < 6; i++) w.autoGather(m.add('batrakan', HUMAN, 11 + i * 0.9, 61.5));
    const k = m.add('krivin', HUMAN, 18, 56);
    m.level(k, 3);
    w.learn(k, 'taste');
    w.learn(k, 'luxury');
    m.group(['klerk', 'klerk', 'klerk', 'klerk', 'bankir', 'bankir'], HUMAN, 21, 57);
    w.players[FOE].kuk = 300;
    w.players[FOE].eda = 150;
    w.players[FOE].les = 150;
    m.add('shapito', FOE, 58, 16);
    m.add('manezh', FOE, 50.5, 19.5);
    m.add('tumba', FOE, 60, 24);
    m.add('bufet', FOE, 64, 11);
    m.add('bufet', FOE, 52, 11);
    m.add('pushka', FOE, 53, 25);
    m.add('yablonya', CALM, 66, 18);
    m.add('yablonya', CALM, 58, 8);
    m.add('polyana', CALM, 65, 24);
    for (let i = 0; i < 5; i++) m.add('nosil', FOE, 56 + i, 20);
    m.group(['jongl', 'jongl', 'korova'], FOE, 54, 24);
    m.group(['bobyl', 'bobyl', 'bobylb'], WILD, 37, 40);
    m.add('lavka', CALM, 30.5, 30.5);
    m.add('spoon', CALM, 8, 40);
    w.ais.push(new Ai(w, FOE, { level: w.diff, first: [500, 430, 345][w.diff] }));
    const r = w.players[HUMAN].report!;
    r.at = 20 * 150;
    r.need = 30;
    m.vars.seen = 0;
    m.goal('desk', 'Посадите двух батраканов за бумажки: правый клик по Конторке');
    m.goal('rep', 'Сдайте три отчёта: 0 из 3');
    m.goal('circus', 'Разорите Шапито');
    m.after(0.5, () => m.talk([['krivin', 'Меня оторвали от второго завтрака. Запишите это кому-нибудь в вину.'], ['klerk', 'Записано на вас.'], ['artem', 'Отчёт раз в месяц, месяц тут две минуты. Выделите батраканов и щёлкните правой кнопкой по Конторке, счётчик бумажек вверху. Пока в казне больше двухсот, войско Кривина бьёт сильнее.']]));
  },
  triggers: [
    ['desk', (m) => {
      const k = m.w.first(HUMAN, 'kontorka');
      return m.w.players[HUMAN].report!.ok >= 1 || (!!k && m.w.staff(k).length >= 2);
    }, (m) => m.done('desk')],
    ['myak', (m) => m.w.players[HUMAN].myak > 0, (m) => m.talk([['bidonya', 'Кукиши принимаю, мякиши выдаю. Вчерашние, зато мягкие.'], ['klerk', 'Мякиши можно раздать войску: выделите Столовую.']])],
    ['r1', (m) => m.w.players[HUMAN].report!.ok >= 1, (m) => m.say('klerk', 'Отчёт принят. Он такой же, как прошлый, но новее.')],
    ['bad', (m) => m.w.players[HUMAN].report!.n - m.w.players[HUMAN].report!.ok >= 1, (m) => {
      m.sideFail();
      m.say('krivin', 'Провал. Ещё один, и меня пересадят к окну номер один.');
    }],
    ['rep', (m) => m.w.players[HUMAN].report!.ok >= 3, (m) => {
      m.done('rep');
      m.sideDone();
      m.say('krivin', 'Три из трёх. Можно обедать дальше.');
    }],
    ['circus', (m) => !m.w.first(FOE, 'shapito'), (m) => {
      m.done('circus');
      m.say('krivin', 'Шатёр сложен. Из него выйдут неплохие салфетки.');
    }],
    ['end', (m) => m.was('rep') && m.was('circus'), (m) => {
      const e = m.add('medal', CALM, 18, 60, { passive: true });
      m.add('vtoroy', CALM, 19.2, 60.6);
      m.w.emit({ t: 'look', x: e.x, y: e.y });
      m.talk([['medal', 'Посылка. Половинка, зелёная, одна штука.'], ['krivin', 'Оно живое. В накладной было «груша».'], ['medal', 'Заказчик сказал: груша. Распишись.'], ['krivin', 'Кто заказчик? Здесь подписано: Осмагр. Я знаю всех, кого стоит знать. Его не знаю.']]);
      m.after(20, () => m.win('Отчёты сданы, цирк разорён. Кривин впервые в жизни не доел.'));
    }],
  ],
  tick(m) {
    const r = m.w.players[HUMAN].report!;
    if (!m.w.first(HUMAN, 'kontorka')) return m.lose('Конторку разобрали на реквизит.');
    if (r.n > (m.vars.paid ?? 0)) {
      const good = r.ok > (m.vars.okn ?? 0);
      m.vars.paid = r.n;
      m.vars.okn = r.ok;
      m.say('dusya', good ? ['Получка выдана. Каждый кукиш проверен на зуб.', 'Кукиши розданы. Кто недоволен, пусть пересчитает, кукиши не обидятся.', 'Месяц закрыт, кукиши выданы, зубы целы.'][(r.ok - 1) % 3] : 'Вместо кукишей выданы обещания. Хранить в шкапчике, не мять.');
    }
    if (!m.was('rep') && r.n - r.ok >= 2) return m.lose('Два отчёта провалены. Кривин переведён в Окно номер один.');
    if (!m.was('rep')) m.goal('rep', `Сдайте три отчёта: ${Math.min(3, r.ok)} из 3`);
  },
};

export const m6: MissionDef = {
  id: 'm6', n: 6, title: 'Медный Град', place: 'Под стенами Града', theme: 'city', sides: ['grove', 'city'], ally: 'circus', sky: { at: 60 },
  brief: [
    'Запись шестая. Роща идёт на Град. Фантасмагор идёт рядом, потому что у него с Градом [клякса] и отобранный шатёр.',
    'Доктор Лист сварил кашку для памяти. Одну порцию.',
    'Осада, по моим сведениям, закончится победой Осмагра. Вычёркиваю. Не вычёркивается.',
  ],
  ink: ['старые счёты'],
  after: 'Град сдался с улыбкой, так положено. Пацаноида нет. Есть моя собственная страница, вырванная, с чужим именем на ней.',
  side: { goal: 'Сорвите Граду месячный отчёт: перебейте батраканов за столами Конторки', gift: 'батраканы, оставшиеся без получки, уйдут искать мякиш в рощу' },
  map() {
    const p = field(61, 92, 74, [[15, 20, 12], [15, 56, 12], [74, 36, 17], [44, 36, 8]], 55);
    p.road([[15, 20], [30, 28], [44, 36], [74, 36]], 1.7, T.stone, [T.grass, T.tree, T.rock]).road([[15, 56], [30, 46], [44, 36]], 1.5, T.path, [T.grass, T.tree, T.rock]);
    p.disc(74, 36, 10, T.stone, 0.6, [T.grass]).grove([[50, 6], [52, 22]], 2.4).grove([[52, 50], [55, 66]], 2.4).grove([[30, 10], [34, 18]], 2).ridge([[26, 37], [34, 37]], 1.3).ridge([[44, 24], [52, 29]], 1.2).ridge([[36, 50], [38, 60]], 1.2).pocket(28, 8, 1.7);
    p.hill([[78, 36, 16.5]], [[[63, 36], [57.5, 36], 3], [[69, 48], [65.5, 53], 2.2]]);
    return p;
  },
  setup(m) {
    const w = m.w;
    m.begin(15, 20);
    w.players[HUMAN].kuk = 450;
    w.players[HUMAN].eda = 250;
    w.players[HUMAN].les = 250;
    m.add('pen', HUMAN, 14, 20);
    m.add('altar', HUMAN, 20, 13);
    m.add('parnaya', HUMAN, 21.5, 22.5);
    m.add('suhostoy', HUMAN, 15.5, 27.5);
    m.add('kuhnya', HUMAN, 10, 12);
    m.add('kuhnya', HUMAN, 14, 11);
    m.add('kuhnya', HUMAN, 22, 27);
    m.add('yablonya', CALM, 7, 17);
    m.add('yablonya', CALM, 7, 24);
    m.add('polyana', CALM, 9, 29);
    m.add('yablonya', CALM, 28, 8);
    w.herd('ovca', 26, 13, 3);
    w.herd('kaban', 36, 22, 1);
    w.herd('zayac', 8, 34, 2);
    w.herd('ovca', 24, 64, 3);
    w.herd('gus', 84, 42, 3);
    for (let i = 0; i < 7; i++) w.autoGather(m.add('gribnik', HUMAN, 11 + i * 0.8, 23.5));
    const a = m.add('akaky', HUMAN, 23, 19);
    m.level(a, 4);
    const e = m.add('arepych', HUMAN, 25, 20);
    e.tag = 'arep';
    m.add('list', HUMAN, 24, 21);
    const pe = m.add('pedal', HUMAN, 24, 17);
    m.level(pe, 3);
    m.pairOf('patsanoid', 'patsanoid', HUMAN, 26, 18);
    m.pairOf('patsanoid', 'patsanoid', HUMAN, 26, 22);
    m.pairOf('polenych', 'kolenych', HUMAN, 27, 20);
    const al = w.players[4];
    al.kuk = 300;
    al.eda = 150;
    al.les = 150;
    m.add('shapito', 4, 14, 56);
    m.add('manezh', 4, 21.5, 52.5);
    m.add('tumba', 4, 20, 60);
    m.add('bufet', 4, 9, 62);
    m.add('bufet', 4, 14, 63);
    m.add('yablonya', CALM, 7, 54);
    m.add('yablonya', CALM, 20, 66);
    m.add('polyana', CALM, 8, 49);
    for (let i = 0; i < 6; i++) m.add('nosil', 4, 12 + i, 59);
    const fa = m.add('fantas', 4, 20, 56);
    m.level(fa, 3);
    const fo = w.players[FOE];
    fo.kuk = 500;
    fo.eda = 250;
    fo.les = 250;
    m.add('kontorka', FOE, 76, 36);
    m.add('kazna', FOE, 82.5, 30.5);
    m.add('buhg', FOE, 69.5, 29.5);
    m.add('otdel', FOE, 69.5, 43.5);
    m.add('doska', FOE, 82, 42);
    for (const [x, y] of [[78, 28], [82, 37], [76, 46]]) m.add('stolovaya', FOE, x, y);
    for (const [x, y] of [[64, 31], [65, 40], [68, 36]]) m.add('okno', FOE, x, y);
    m.add('yablonya', CALM, 85, 34);
    m.add('yablonya', CALM, 80, 49);
    m.add('polyana', CALM, 74, 24);
    for (let i = 0; i < 7; i++) m.add('batrakan', FOE, 76 + i * 0.7, 40);
    m.group(m.gift('m5') ? ['klerk', 'bankir', 'bankir'] : ['klerk', 'klerk', 'klerk', 'bankir', 'bankir', 'auditor'], FOE, 66, 36);
    m.add('bitub', FOE, 70, 35);
    const kr = m.add('krivin', FOE, 74, 39, { tag: 'krivin' });
    m.level(kr, 4);
    m.group(['bobyl', 'bobylb', 'bobylb'], WILD, 44, 18);
    m.add('spoon', CALM, 44, 16);
    m.add('lavka', CALM, 44.5, 52.5);
    w.ais.push(new Ai(w, FOE, { level: w.diff, first: 360, wave: 9 }));
    w.ais.push(new Ai(w, 4, { level: 1, first: 300, wave: 7 }));
    m.goal('siege', 'Разрушьте Конторку Медного Града');
    m.after(0.5, () => m.talk([['fantas', 'Почтеннейшая роща. Мой цирк с вами. До антракта.'], ['akaky', 'А после антракта?'], ['fantas', 'Посмотрим на сборы.'], ['pedal', 'Мой брат служит в Граде медалью. Увижу, сначала обниму, потом спрошу.']]));
    if (m.gift('m5')) m.after(12, () => m.talk([['klerk', 'По отчётам Кривина у нас всё отлично. Охрану сократили за ненадобностью.'], ['artem', 'Хорошая отчётность врагу тоже бывает полезна. Записываю с неудовольствием.']]));
  },
  triggers: [
    ['kashka', (m) => m.time > 40 && !!m.w.tagged('arep')[0], (m) => m.ask('kashka', 'list', 'Я сварил кашку для памяти. Одну. Арепыч её не просил, но ложку держит. Вернуть ему память?', ['Дать кашку: пусть вспомнит, кто он', 'Не давать: он и так счастлив'])],
    ['lost', (m) => m.time > 40 && !m.was('kashka') && !m.w.tagged('arep')[0], (m) => {
      m.flags.arepych = 'hunter';
    }],
    ['spy', (m) => m.time > 25, (m) => m.say('artem', 'Батраканы Града сидят за столами у Конторки и складывают месячный отчёт. Если отчёт не сойдётся, всё войско Града помрачнеет.')],
    ['host', (m) => m.time > 60 && m.w.tagged('krivin').length > 0, (m) => m.talk([['krivin', 'Роща у ворот. Я сдавал отчёты, пока вы искали пацаноида. Теперь вы мешаете мне сдавать следующий.'], ['akaky', 'Мы только посмотрим, что у вас в мешке.'], ['krivin', 'В мешке груша. По накладной.']])],
    ['kr', (m) => m.was('host') && !m.w.tagged('krivin').length && !m.was('fall'), (m) => m.say('klerk', 'Кривина забрали в Сладкий хлев. Отмечаем как командировку.')],
    ['broke', (m) => {
      const r = m.w.players[FOE].report;
      return m.side === 'open' && !!r && r.n > r.ok;
    }, (m) => {
      m.goal('side', m.def.side!.goal);
      m.sideDone();
      m.talk([['dusya', 'Кукишей в этом месяце нет. Выдаю обещания, хранить в шкапчике, не мять.'], ['klerk', 'Отчёт не сошёлся. Улыбки временно отменяются.']]);
    }],
    ['half', (m) => m.w.list.some((e) => e.def.id === 'kontorka' && e.hp < e.maxHp * 0.5), (m) => m.say('klerk', 'Посетители ломают здание. Выдайте им талон.')],
    ['fall', (m) => !m.w.first(FOE, 'kontorka'), (m) => {
      m.done('siege');
      if (m.side === 'open') m.goal('side', m.def.side!.goal);
      m.sideFail();
      m.w.ais.length = 0;
      const kr = m.w.tagged('krivin')[0];
      if (kr) {
        kr.safe = true;
        kr.passive = true;
        m.w.halt(kr);
        m.say('krivin', 'Сдаюсь с улыбкой, так положено. Обед, надеюсь, по расписанию.');
      }
      m.talk([['akaky', 'Пацаноида здесь нет. Только мешок. И страница.'], ['pedal', 'Брата тоже нет. На гвозде висит его ленточка. Он снимал её, когда врал.'], ['artem', 'Это моя страница. Вот клякса, вот след зуба. А имени этого я не писал. Или писал.'], ['artem', 'Яшка Осмагр. Я перепутал листы и вписал его на пустое место.'], ['vtoroy', 'А место оказалось не пустое?']]);
      m.after(17, () => m.ask('kazna', 'fantas', 'Казна Града ваша, почтеннейшие. Две тысячи надкушенных. Мой шатёр, между прочим, тоже стоил денег.', ['Отдать казну цирку', 'Забрать казну себе']));
    }],
  ],
  choose(m, id, pick) {
    if (id === 'kashka') {
      const a = m.w.tagged('arep')[0];
      if (pick === 0) {
        m.flags.arepych = 'george';
        if (a) {
          a.maxHp = a.hp = 850;
          m.w.addBuff(a, 'brave', 60);
          a.buffs = a.buffs.map((b) => ({ ...b, id: 'smile', until: 1e9 }));
        }
        m.talk([['arepych', 'Зеркало. Занавес. Мариинка, второй акт. Меня зовут Георгий Николаевич.'], ['arepych', 'Довоюю и пойду домой. Если дом ещё там.']]);
      } else {
        m.flags.arepych = 'hunter';
        m.talk([['arepych', 'Правильно. От каши тянет в сон, а у меня бобыли.'], ['list', 'Тогда кашку съем я. Что-то я забыл, зачем пришёл.']]);
        if (a)
          for (let i = 0; i < 3; i++) {
            const b = m.add('bobylb', HUMAN, a.x + i, a.y + 1);
            b.tag = 'hired';
          }
      }
    }
    if (id === 'kazna') {
      m.flags.kazna = pick === 0 ? 'circus' : 'self';
      m.say('fantas', pick === 0 ? 'Вот теперь это публика. До встречи на манеже.' : 'Запомним. Цирк вообще хорошо запоминает, у нас слон бухгалтер.');
      m.after(8, () => m.win('Медный Град взят. Врага по имени Осмагр в нём не оказалось. Его вообще нигде не было, пока его не записали.'));
    }
  },
  tick(m) {
    if (!m.w.first(HUMAN, 'pen')) return m.lose('Главный пень снесли. Град выписал счёт за выезд.');
    const r = m.w.players[FOE].report;
    if (r && m.side === 'open' && m.w.first(FOE, 'kontorka')) m.goal('side', `Сорвите Граду месячный отчёт: перебейте батраканов за столами Конторки. Бумажек ${r.got} из ${r.need}, получка через ${Math.max(0, Math.ceil((r.at - m.w.tick) / 20))} с`);
  },
};

export const m7: MissionDef = {
  id: 'm7', n: 7, title: 'Сладкий хлев', place: 'Над Медными скалами, ночь', theme: 'sky', sides: ['circus', 'wild'],
  brief: [
    'Запись седьмая, пишу шёпотом. Сладкий хлев летает над Медными скалами. Туда попадают все, кого забрало ОНО.',
    'Ночью ОНО не смотрит. До рассвета надо войти, найти Эдгара и [клякса], желательно с Эдгаром.',
    'Из хлева не возвращаются. Почти.',
  ],
  ink: ['вернуться'],
  after: 'Эдгар вернулся и первым делом встал на ноги. Говорит, отсюда мир выглядит перевёрнутым.',
  side: { goal: 'Найдите Сырного Джо где-то на юге', gift: 'Сырный Джо дозреет и придёт в последнюю запись' },
  map() {
    const p = new Painter(70, 64, T.water, 71);
    p.disc(34, 32, 24, T.grass, 1.2).disc(10, 54, 7, T.grass, 0.6).road([[10, 54], [18, 46]], 2.2, T.path).disc(54, 14, 8, T.grass, 0.8).road([[44, 22], [54, 14]], 2.5, T.grass);
    p.road([[18, 46], [26, 38], [34, 34], [44, 24], [54, 14]], 1.5, T.path, [T.grass]).scatter(T.tree, 24, 0.8, 1.8, [[10, 54, 7], [54, 14, 6], [18, 46, 4]]).disc(30, 22, 3, T.mud).disc(46, 40, 3, T.mud);
    return p;
  },
  setup(m) {
    const w = m.w;
    m.begin(10, 54);
    w.night = true;
    const f = m.add('fantas', HUMAN, 10, 53);
    m.level(f, 4);
    const a = m.add('akaky', HUMAN, 11.5, 54);
    m.level(a, 4);
    m.group(['jongl', 'jongl', 'jongl', 'shpreh'], HUMAN, 9, 56);
    m.group(['korova', 'korova'], HUMAN, 13, 55);
    m.pairOf('patsanoid', 'patsanoid', HUMAN, 12, 52);
    m.group(['smotr', 'smotr'], WILD, 22, 42);
    m.group(['smotr', 'smotr', 'smotr'], WILD, 34, 33);
    m.group(['smotr', 'smotr'], WILD, 30, 22);
    m.group(['smotr', 'smotr', 'smotr'], WILD, 46, 24);
    m.group(['smotr', 'smotr', 'smotr', 'smotr'], WILD, 53, 17);
    for (const [x, y] of [[24, 44], [38, 32], [47, 26]]) m.add('fonar', WILD, x, y);
    m.add('kletka', WILD, 56, 12);
    m.add('edgar', CALM, 56, 14.6, { tag: 'jailed', passive: true });
    m.add('joe', CALM, 30, 45, { tag: 'joe', passive: true });
    m.add('spoon', CALM, 46, 41);
    m.add('koksha', CALM, 30, 20);
    m.vars.left = [430, 360, 310][w.diff];
    m.vars.total = m.vars.left;
    m.goal('west', 'Обыщите западную пристань: Эдгар там (так в летописи)', true);
    m.goal('cage', 'Сломайте клетку Эдгара на северо-востоке');
    m.after(0.5, () => m.talk([['fantas', 'Номер простой: входим, выходим. Аплодисменты внизу.'], ['akaky', 'Здесь пахнет вареньем и виной.'], ['artem', 'До рассвета всё решится. По моим записям, Эдгар у западной пристани.']]));
  },
  triggers: [
    ['joe', (m) => m.within(30, 45, 4), (m) => {
      const j = m.w.tagged('joe')[0];
      j.owner = HUMAN;
      j.passive = false;
      j.tag = '';
      m.level(j, 4);
      m.sideDone();
      m.vars.left += 60;
      m.vars.total += 60;
      m.talk([['joe', 'Я тут созреваю. Вам помочь или вы за варёньем?'], ['joe', 'Покажусь ОНО с другой стороны. Пусть злится на меня, я желтее. Минуту выиграете.']]);
    }],
    ['cage', (m) => !m.w.list.some((e) => !e.dead && e.def.id === 'kletka'), (m) => {
      const e = m.w.tagged('jailed')[0];
      e.owner = HUMAN;
      e.passive = false;
      e.tag = '';
      m.level(e, 4);
      m.done('cage');
      m.goal('out', 'Доведите Эдгара до причала на юго-западе');
      m.w.emit({ t: 'ping', x: 10, y: 54 });
      m.talk([['edgar', 'Вы за мной? За мной не приходят. Я обычно сам убегаю.'], ['akaky', 'Мешок шевелился не потому, что свежий.'], ['edgar', 'Я понял. На этот раз побегу в другую сторону. К нему.']]);
      m.raid(['smotr', 'smotr', 'smotr'], WILD, 40, 14, 54, 16);
      m.raid(['smotr', 'smotr'], WILD, 30, 24, 44, 24);
    }],
    ['west', (m) => m.time > 14, (m) => {
      m.fail('west');
      m.talk([['akaky', 'На пристани только мы и банка варенья.'], ['artem', 'Значит, северо-восток. Я так и написал, только другими буквами.']]);
    }],
    ['late', (m) => m.vars.left < 60, (m) => m.say('diktor', 'Небо сереет. До взгляда осталась минута.')],
    ['end', (m) => m.was('cage') && m.within(10, 54, 5.5, 'edgar'), (m) => {
      m.done('out');
      m.win('Эдгар спасён. Он теперь ходит на ногах. Жалуется, что далеко до земли.');
    }],
  ],
  tick(m) {
    m.vars.left -= 0.25;
    m.meter = { name: 'До рассвета', value: m.vars.left, max: m.vars.total, low: true };
    if (m.vars.left <= 0) return m.lose('Рассвело. ОНО увидело всех сразу и очень удивилось.');
    if (m.was('cage') && !m.w.first(HUMAN, 'edgar')) return m.lose('Эдгара вернули в клетку. Теперь под замок и с подушкой.');
    if (!m.w.mine(HUMAN).some((e) => e.isUnit && e.def.attack)) return m.lose('Все остались в хлеву. Варенья хватит надолго.');
  },
};

export const m8: MissionDef = {
  id: 'm8', n: 8, title: 'Лабиринт вилок', place: 'Под Кривой горой', theme: 'cave', sides: ['witch', 'city'],
  brief: [
    'Запись восьмая, подземная. Пальчик-медаль ушёл в лабиринт. Дорогу знают вилки и ведьма Рудесса.',
    'Вилки указывают верно. Кроме тех, что я переставил, когда искал [клякса]. Переставленные блестят.',
    'Дальше по лабиринту: Многоликий Филипп. Пропускает только подводных.',
  ],
  ink: ['ложку к варенью'],
  after: 'Кристалл у нас. Внутри него половинки от всех пар, какие были. Наш пацаноид тоже там. Открыть может только тот, кто закрыл.',
  side: { goal: 'Проверьте, куда показывает блестящая вилка', gift: 'Желейный князь придёт в последнюю запись' },
  map() {
    const p = new Painter(78, 60, T.rock, 83);
    p.disc(7, 30, 4.5, T.stone).road([[7, 30], [17, 30]], 1.8, T.stone, undefined, 0.2).disc(18, 30, 3, T.stone);
    p.road([[18, 30], [20, 18], [30, 14]], 1.7, T.stone, undefined, 0.2).road([[18, 30], [20, 44], [28, 48]], 1.7, T.stone, undefined, 0.2).disc(29, 48, 4, T.mud);
    p.disc(31, 14, 3, T.stone).road([[31, 14], [42, 16]], 1.7, T.stone, undefined, 0.2).road([[31, 14], [32, 28]], 1.7, T.stone, undefined, 0.2).disc(32, 29, 3.5, T.mud);
    p.disc(47, 18, 6, T.stone).road([[47, 18], [60, 18]], 1.4, T.stone, undefined, 0).disc(66, 20, 7, T.stone);
    p.disc(46, 30, 3.4, T.water).road([[46, 30], [52, 36], [60, 35], [64, 30]], 1.6, T.water, undefined, 0.2).disc(64.5, 30, 1.8, T.water).road([[47, 24], [46, 27]], 1.2, T.stone, undefined, 0);
    return p;
  },
  setup(m) {
    const w = m.w;
    m.begin(7, 30);
    const a = m.add('akaky', HUMAN, 7, 29);
    m.level(a, 5);
    const r = m.add('rudessa', HUMAN, 8, 30);
    m.level(r, 5);
    m.group(['vedma', 'vedma', 'vedma', 'shchekun'], HUMAN, 6, 32);
    m.pairOf('patsanoid', 'patsanoid', HUMAN, 9, 31);
    m.pairOf('polenych', 'kolenych', HUMAN, 9, 28);
    m.add('sign', CALM, 18, 28, { face: 2.8, tag: 'true' });
    m.add('sign', CALM, 31, 15.4, { face: 0, tag: 'lie' });
    m.group(['bobyl', 'bobylb'], WILD, 24, 16);
    m.group(['bobylb', 'bobylb', 'bobyl', 'bobyl'], WILD, 29, 48);
    m.add('frog', CALM, 27, 49.5);
    m.add('spoon', CALM, 31, 49);
    m.group(['bobylb', 'bobylb', 'bobylb'], WILD, 32, 28);
    m.add('zhele', CALM, 33, 31, { tag: 'zhele', passive: true, safe: true, face: 1.6 });
    m.group(['bobyl', 'bobyl', 'bobylb'], WILD, 38, 15);
    m.add('filipp', WILD, 49, 18, { tag: 'fil', passive: true, safe: true });
    m.add('vorota', CALM, 55, 18, { tag: 'gate' });
    m.add('vorota', CALM, 55, 16, { tag: 'gate' });
    m.add('vorota', CALM, 55, 20, { tag: 'gate' });
    m.add('rychag', CALM, 64.5, 27.5);
    m.add('medal', FOE, 68, 20, { tag: 'boss', maxHp: 1300, hp: 1300, passive: true });
    m.group(['klerk', 'klerk', 'bankir', 'auditor'], FOE, 65, 21, { passive: true, tag: 'court' });
    m.add('bitub', FOE, 66, 17.5, { passive: true, tag: 'court' });
    m.goal('way', 'Идите по вилкам к Многоликому Филиппу');
    m.after(0.5, () => m.talk([['rudessa', 'Разувайтесь. Вилки чувствуют подошву.'], ['akaky', 'Я и так босиком.'], ['rudessa', 'Тогда слушайте: вилка показывает дорогу. Если блестит, врёт.']]));
  },
  triggers: [
    ['s1', (m) => m.within(18, 30, 3), (m) => m.say('rudessa', 'Эта тусклая. Верьте ей: на север.')],
    ['s2', (m) => m.within(31, 14, 3), (m) => m.say('akaky', 'Эта показывает на юг. И блестит, как новая.')],
    ['trap1', (m) => m.within(28, 47, 4), (m) => m.talk([['rudessa', 'Тупик. Здесь вилки заканчиваются и начинаются ложки.'], ['akaky', 'Там жаба. Я её вижу и почему-то стою. Раньше бы уже бежал.']])],
    ['puddle', (m) => m.within(32, 25, 4), (m) => m.say('rudessa', 'Там в грязи кто-то лежит и блестит. Лужи так не умеют.')],
    ['zhele', (m) => m.within(33, 31, 3.2) && !m.w.list.some((e) => !e.dead && !e.kok && e.owner === WILD && e.isUnit && hypot(e.x - 33, e.y - 30) < 6), (m) => {
      const z = m.w.tagged('zhele')[0];
      if (!z) return;
      z.owner = HUMAN;
      z.passive = false;
      z.safe = false;
      z.tag = '';
      m.level(z, 4);
      m.sideDone();
      m.w.emit({ t: 'look', x: z.x, y: z.y });
      m.talk([['zhele', 'Меня сюда привела блестящая вилка. Я поверил: блестящие обычно при должности.'], ['rudessa', 'Князь. Вас ищут все лужи Ордена.'], ['zhele', 'Пусть ищут. Я с вами, мне надо обсохнуть в бою.'], ['artem', 'Эту вилку переставил я. Выходит, иногда ошибка ведёт куда надо. Не записываю.']]);
    }],
    ['fil', (m) => m.within(45, 18, 4), (m) => {
      const f = m.w.tagged('fil')[0];
      f.safe = false;
      f.passive = false;
      m.done('way');
      m.goal('fil', 'Переспорьте Многоликого Филиппа');
      m.talk([['filipp', 'Пропускаю только подводных. Вы сухие. Вы тоже сухие. И вы, и вы, и я.']]);
      const squad = m.w.mine(HUMAN).filter((e) => e.isUnit && !e.def.hero).slice(0, 4);
      for (const s of squad) {
        const c = m.w.copy(s, WILD, 0);
        c.x = f.x + m.w.rng.range(-2, 2);
        c.y = f.y + m.w.rng.range(-2, 2);
        const q = m.w.grid.nearest(c.x, c.y);
        if (q) [c.x, c.y] = q;
        c.homeX = c.x;
        c.homeY = c.y;
        c.ink = true;
        c.maxHp = c.hp = s.maxHp * 0.7;
      }
    }],
    ['gosha', (m) => m.was('fil') && !m.w.tagged('fil').length, (m) => {
      m.done('fil');
      m.goal('lever', 'Проплывите Гошей к рычагу ворот');
      const g = m.add('gosha', HUMAN, 46, 30);
      m.w.emit({ t: 'look', x: g.x, y: g.y });
      m.w.emit({ t: 'ping', x: 64.5, y: 30 });
      m.talk([['filipp', 'Ладно. Но ворота открою только подводному. Есть у вас подводный?'], ['gosha', 'Буль. Есть.'], ['artem', 'Выделите Гошу и ведите по воде на восток, до рычага.']]);
    }],
    ['open', (m) => m.was('gosha') && m.within(64.5, 30, 2.6, 'gosha'), (m) => {
      m.done('lever');
      for (const g of m.w.tagged('gate')) m.w.take(g, null, true);
      m.goal('medal', 'Победите Пальчика-медаль');
      m.talk([['gosha', 'Нажал. Буль.'], ['medal', 'Слышу шаги. Босые. Фу.']]);
      for (const e of [...m.w.tagged('boss'), ...m.w.tagged('court')]) e.passive = false;
      const b = m.w.tagged('boss')[0];
      m.level(b, 3);
      b.hp = b.maxHp;
      b.ranks = { crystal: 2, selfclone: 1 };
      m.w.ais.push(new Ai(m.w, FOE, { peaceful: true }));
    }],
    ['kneel', (m) => m.was('open') && m.w.tagged('boss').some((e) => e.hp < e.maxHp * 0.18), (m) => {
      const b = m.w.tagged('boss')[0];
      b.safe = true;
      b.passive = true;
      m.w.halt(b);
      for (const e of m.w.mine(FOE)) if (e !== b) m.w.take(e, null);
      m.w.ais.length = 0;
      m.talk([['medal', 'Ну нажимай. Все на него нажимают, а я блестящий, на меня только смотрят.'], ['medal', 'Кристалл первым расколол меня. Было одно, стало Педаль и я.']]);
      m.after(10, () => m.ask('medal', 'rudessa', 'Он уже не дерётся. Кристалл мы заберём в любом случае. Что делать с ним самим?', ['Пощадить: он тоже чья-то половинка', 'Отправить в Сладкий хлев']));
    }],
  ],
  choose(m, _id, pick) {
    const b = m.w.tagged('boss')[0];
    m.flags.medal = pick === 0 ? 'spared' : 'taken';
    if (pick === 0) m.talk([['medal', 'И всё? Никто не нажмёт?'], ['akaky', 'Если хочешь, я могу просто постоять рядом.']]);
    else {
      b.safe = false;
      m.w.take(b, null);
      m.say('medal', 'Передайте Педали, что я блестел.');
    }
    m.done('medal');
    m.after(8, () => m.win('Тёмный кристалл взят. Осталось найти того, для кого его носили.'));
  },
  tick(m) {
    if (!m.hero()) return m.lose('Акакия забрали. В темноте этого никто не заметил.');
    if (m.was('gosha') && !m.was('open') && !m.w.first(HUMAN, 'gosha')) m.lose('Гоша больше не булькает.');
  },
};
