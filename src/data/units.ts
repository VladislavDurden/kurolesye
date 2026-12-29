import type { Barks, UnitDef } from '../sim/types';
import { FORKS, GROWTH } from './forks';
import { draftUnits } from './units3';

const bk = (s: string): Barks => {
  const [sel, ok, mad] = s.split(';').map((x) => x.split('|'));
  return { sel, ok, mad };
};

type Rest = Partial<UnitDef> & { desc: string };
const all: Record<string, UnitDef> = {};

const unit = (id: string, name: string, side: UnitDef['side'], o: Rest): void => {
  all[id] = { id, name, side, kind: 'unit', hp: 200, radius: 0.42, height: 1.2, sight: 8, speed: 3, food: 1, xp: 22, voice: 200, ...o };
};
const hero = (id: string, name: string, side: UnitDef['side'], o: Rest): void =>
  unit(id, name, side, { hero: true, food: 4, sight: 9, height: 1.6, radius: 0.48, time: 25, xp: 110, mana: 150, cost: { kuk: 150, eda: 60 }, ...o });
const bld = (id: string, name: string, side: UnitDef['side'], size: number, o: Rest): void => {
  all[id] = { id, name, side, kind: 'building', hp: 600, radius: size / 2, size, height: size * 0.8, sight: 9, armor: 2, xp: 30, ...o };
};
const node = (id: string, name: string, o: Rest): void => {
  all[id] = { id, name, side: 'wild', kind: 'node', hp: 1, radius: 1, size: 2, height: 1.6, sight: 0, ...o };
};
const thing = (id: string, name: string, o: Rest): void => {
  all[id] = { id, name, side: 'wild', kind: 'thing', hp: 1, radius: 0.4, height: 0.8, sight: 0, ...o };
};

hero('akaky', 'Акакий Куролесов', 'grove', {
  desc: 'Грустный мухомор. Лечит своих пыльцой, усыпляет чужих и боится жаб.',
  hp: 380, speed: 3.3, attack: { dmg: 14, range: 5, cd: 1.4, shot: 'spore' }, abilities: ['pollen', 'dewstep', 'look', 'words'],
  traits: ['frogFear', 'dew'], cost: { kuk: 100, eda: 50 }, voice: 310,
  barks: bk('Я тут. Вроде один.|Роса сегодня хорошая.|Слушаю. Жаб не слышно?;Иду. Там точно сухо?|Хорошо. Тихонечко.|Пойду, раз надо.;Вы нажимаете мне на шляпку.|Под шляпкой тоже я.|Если долго молчать, становится грибом. Проверено.'),
});
hero('pedal', 'Мальчик-педаль', 'grove', {
  desc: 'Ускоряет союзников. Любит, когда благодарят нажатием.',
  hp: 460, armor: 2, speed: 3.8, attack: { dmg: 20, range: 0.6, cd: 1.2 }, abilities: ['press', 'brake', 'dash', 'floor'], cost: { kuk: 180, eda: 90 }, voice: 420,
  barks: bk('Нажмите, пожалуйста.|Я готов к нажатию.;Поехали.|Газ.;Ещё.|Ещё разок.|Вот теперь спасибо.'),
});
hero('sator', 'Сатор Арепыч', 'grove', {
  desc: 'Бывший офицер с расчёской. Держит удар и поёт так, что враги заслушиваются.', hp: 500, armor: 3, speed: 3.2, height: 1.7, attack: { dmg: 22, range: 0.7, cd: 1.2 }, abilities: ['backword', 'parting', 'rotas', 'mariinka'],
  traits: ['comb'], cost: { kuk: 170, eda: 80 }, voice: 130, duel: true,
  barks: bk('Сатор на месте.|Расчёска заряжена.|Слушаю. Наоборот тоже слушаю.;Выдвигаюсь.|Ропот. То есть топор.|Иду, иду.;Меня звали Георгием. Или нет.|Сатор арепо тенет. Дальше забыл.|Ария через минуту.'),
});
hero('fuks', 'Фукс', 'grove', {
  desc: 'Хозяин дупла. Знает всех, видит каждого, кто прячется, и выбивает дух жёлудем.', hp: 410, armor: 1, speed: 3.4, height: 1.5, sight: 11, attack: { dmg: 17, range: 4.8, cd: 1.3, shot: 'coin' }, abilities: ['acorn', 'hollow', 'favor', 'audit'],
  cost: { kuk: 170, eda: 80 }, voice: 350, duel: true,
  barks: bk('Дупло открыто.|Кого ищем? Я его знаю.|У меня все записаны.;Есть короткая дорога.|Загляну и туда.|Меня там ждут.;Дупло не проходной двор.|За третий вопрос беру отдельно.|Вас я тоже кому-нибудь порекомендую.'),
});
unit('gribnik', 'Грибник', 'grove', {
  desc: 'Собирает кукичи, дерево и еду, строит и чинит.', hp: 160, attack: { dmg: 5, range: 0.6, cd: 1.4 }, worker: true, cost: { kuk: 60 }, time: 12, sight: 7, xp: 10,
  builds: ['pen', 'kuhnya', 'altar', 'parnaya', 'suhostoy', 'pyhun'], traits: ['frogFear', 'dew'], voice: 260,
  barks: bk('Корзина при мне.|Что собрать?;Понесли.|Сделаю.;Я не сам грибник. Я сам гриб.|Это неловкая должность.'),
});
unit('patsanoid', 'Пацаноид', 'grove', {
  desc: 'Нанимается парой. Рядом с другом сильнее, без него слабеет.', hp: 210, armor: 1, speed: 3.4, height: 1, attack: { dmg: 13, range: 0.6, cd: 1.1 },
  pairWith: 'patsanoid', cost: { kuk: 130 }, time: 20, traits: ['dew'], voice: 360,
  barks: bk('Мы.|Нас двое.;Вместе.|Катимся.;Который из нас я?|Не разъединяй.'),
});
unit('vtoroy', 'Второй пацаноид', 'grove', {
  desc: 'Его пара пропала. Одному ему стоять трудно.', hp: 260, speed: 3.1, height: 1, attack: { dmg: 8, range: 0.6, cd: 1.3 }, food: 0, traits: ['dew', 'quiet'], voice: 350,
  barks: bk('Был ещё один.|Я половина.;Качусь.|Туда, где он?;Не надо, я и так шатаюсь.'),
});
unit('svetlyak', 'Светлячок', 'grove', {
  desc: 'Летает, далеко видит, легко гаснет.', hp: 95, speed: 5, sight: 12, fly: true, height: 1.6, attack: { dmg: 8, range: 4, cd: 1.4, shot: 'spark' }, cost: { kuk: 40, eda: 30 }, time: 14, voice: 600,
  barks: bk('Свечу.|Видно?;Лечу.|Подсвечу.;Не туши.'),
});
unit('gromik', 'Громик', 'grove', {
  desc: 'Маленькая буря. Бьёт сразу по площади.', hp: 190, speed: 2.7, fly: true, height: 1.8, attack: { dmg: 21, range: 5, cd: 2.1, shot: 'bolt', splash: 1.7 }, cost: { kuk: 100, eda: 60 }, food: 2, time: 22, voice: 120,
  barks: bk('Бушую.|Гремлю.;Надвигаюсь.|Тучно.;Я не злюсь. Это погода.'),
});
unit('polenych', 'Поленыч', 'grove', {
  desc: 'Деревянный проводник. Нанимается вместе с Коленычем.', hp: 480, armor: 3, speed: 2.6, radius: 0.5, height: 1.7, attack: { dmg: 18, range: 0.6, cd: 1.5 },
  pairWith: 'kolenych', cost: { kuk: 200, eda: 100 }, food: 3, time: 32, needs: ['parnaya'], voice: 90,
  barks: bk('Провожу.|Дверь там.;Пройдёмте.|За мной.;Если преклоню колено, не пугайтесь.'),
});
unit('kolenych', 'Коленыч', 'grove', {
  desc: 'Пара Поленыча. Если преклонит полено, отойдите.', hp: 480, armor: 3, speed: 2.6, radius: 0.5, height: 1.5, attack: { dmg: 18, range: 0.6, cd: 1.5 }, pairWith: 'polenych', food: 3, voice: 80,
  barks: bk('Колено на месте.|Слушаю стоя.;Сгибаюсь.|Иду, похрустываю.;Полено не трогайте.'),
});
unit('arepych', 'Сатор Арепыч', 'grove', {
  desc: 'Бывший офицер. Кокает бобылей вдвое больнее, и они окумекиваются почти всегда.', hp: 430, armor: 2, speed: 3.3, height: 1.7, attack: { dmg: 22, range: 0.7, cd: 1.1 },
  abilities: ['comb'], mana: 80, cost: { kuk: 180 }, food: 3, time: 1, xp: 60, traits: ['comb'], voice: 130,
  barks: bk('Чую бобыля.|Расчёска заряжена.;Выдвигаюсь.|Слушаюсь. Кого?;Меня кто-то звал Георгием. Обознались.'),
});
unit('list', 'Доктор Лист', 'grove', {
  desc: 'Варит кашку для памяти. Рядом с ним все понемногу выздоравливают.', hp: 260, speed: 2.9, attack: { dmg: 6, range: 4, cd: 1.5, shot: 'spore' }, aura: { buff: 'kashka', radius: 6 }, cost: { kuk: 140, eda: 60 }, food: 2, time: 1, voice: 180,
  barks: bk('На что жалуетесь?|Кашка остывает.;Иду на вызов.|Зашуршал.;Ложечку за равновесие.'),
});
unit('skripach', 'Болотный скрипач', 'wild', {
  desc: 'Его смычок перекрывает любую жабу.', hp: 320, speed: 3, mana: 100, food: 0, abilities: ['bow'], attack: { dmg: 9, range: 4, cd: 1.4, shot: 'paper' }, traits: ['quiet'], voice: 480,
  barks: bk('Ля-бемоль.|Струны сырые.;Иду в такт.|Аккомпанирую.;Это не фальшь. Это болото.'),
});
unit('gosha', 'Подводный Гоша', 'wild', {
  desc: 'Ходит только по воде. Филипп его пропускает.', hp: 300, speed: 3.6, food: 0, traits: ['swim', 'quiet', 'dew'], attack: { dmg: 8, range: 1, cd: 1.4 }, voice: 150,
  barks: bk('Буль.|Мокро, значит дома.;Плыву.|Погружаюсь.;На суше я Гоша неподводный. Это другое.'),
});

hero('krivin', 'Кривин', 'city', {
  desc: 'Аристократ. Чем полнее казна, тем сильнее его войско.', hp: 490, armor: 2, speed: 3.1, attack: { dmg: 20, range: 0.7, cd: 1.3 }, abilities: ['taste', 'scorn', 'luxury', 'dinner'], voice: 170,
  barks: bk('Надеюсь, это ненадолго.|Я обедаю.;Так и быть.|Подайте дорогу.;Уберите курсор, он без перчаток.'),
});
hero('medal', 'Пальчик-медаль', 'city', {
  desc: 'Клон Педали. Носит тёмный кристалл, который разбивает пары.', hp: 400, speed: 3.6, attack: { dmg: 18, range: 4.5, cd: 1.3, shot: 'bolt' }, abilities: ['crystal', 'selfclone', 'bravery', 'shatter'], cost: { kuk: 180, eda: 90 }, voice: 390,
  barks: bk('На себя нажми.|Чего тебе, половинка?;Разделю.|Сделаю пакость.;Он хороший, я блестящий. Вот и вся разница.'),
});
hero('yashka', 'Яшка Осмагр', 'city', {
  desc: 'Опечатка, которой дали имя и должность. Ведёт протоколы и разбивает пары.', hp: 380, speed: 3.1, height: 2, attack: { dmg: 16, range: 5, cd: 1.4, shot: 'bolt' }, abilities: ['protocol', 'stamp', 'witness', 'closed'],
  cost: { kuk: 160, eda: 70 }, voice: 70, duel: true,
  barks: bk('Записано.|Пары есть? Будут половинки.|Я не ошибка. Я поправка.;Внесу.|Оформлю.|Опечатаю.;Буквы у меня свои, лицо чужое.|Артём написал меня с ошибкой. Я тоже умею.|Подпишите. Нет, вот тут.'),
});
hero('kadry', 'Кудесница Алеся', 'city', {
  desc: 'Заведует отделом квадров. На её приёме умения не работают, а двойники не значатся.', hp: 400, armor: 1, speed: 3.1, height: 1.7, attack: { dmg: 16, range: 5, cd: 1.4, shot: 'paper' }, abilities: ['unlist', 'hush', 'spravka', 'rgamso'],
  cost: { kuk: 170, eda: 80 }, voice: 340, duel: true,
  barks: bk('Проходите, присаживайтесь.|Фамилия? А она у вас есть?|Я вас внимательно.;Уже иду, голубчик.|Это недолго.|Занесу лично.;Не волнуйтесь, вас уже почти нет.|Ещё раз тронете, и будет вакансия.|У нас незаменимых целый шкаф.'),
});
hero('tihon', 'Тихон Скрепкин', 'city', {
  desc: 'Батракан с девятого стола. Столов восемь. Бьёт слабо, зато скрепляет, подшивает и пропадает из ведомости.', hp: 360, speed: 3.3, height: 1.5, sight: 12, attack: { dmg: 13, range: 4.5, cd: 1.3, shot: 'paper' }, abilities: ['clip', 'folder', 'absent', 'overtime'], traits: ['dew'], voice: 250,
  barks: bk('Девятый стол слушает.|Я только спросить.|Не подскажете, к кому с этим?;Иду по коридору.|Подошью и подойду.|Уже несу.;Я не числюсь, меня нельзя щёлкать.|Сосед бы посмеялся. Кажется, он смеялся.|Запишите: отвлекали от работы.'),
});
unit('batrakan', 'Батракан', 'city', {
  desc: 'Перебирает бумажки в Конторке, носит кукичи, дерево и еду, строит. Ждёт конца месяца: дадут кукиши.', hp: 160, height: 1.4, attack: { dmg: 5, range: 0.6, cd: 1.4 }, worker: true, cost: { kuk: 60 }, time: 12, sight: 7, xp: 10, builds: ['kontorka', 'stolovaya', 'doska', 'buhg', 'otdel', 'okno'], voice: 300,
  barks: bk('Батракан на связи.|До получки далеко?|Бумажка к бумажке.;Батрачу.|Подошью и приду.|Записал. Потом перепишу.;Кукиши я пробую на зуб. Вас тоже могу.|Премию обещали. Обещание лежит в шкапчике.|Вы не в ведомости.'),
});
unit('klerk', 'Клерк', 'city', {
  desc: 'Дешёвый боец с портфелем.', hp: 255, armor: 1, speed: 3.1, height: 1.5, attack: { dmg: 14, range: 0.6, cd: 1.1 }, cost: { kuk: 75 }, time: 13, voice: 210,
  barks: bk('Окно занято.|По какому вопросу?;Принято и подшито.|Ваш приказ в очереди.;Жалобы по четвергам. Четверга нет.'),
});
unit('bankir', 'Банкир', 'city', {
  desc: 'Стреляет кукичами из казны: один выстрел, один кукич.', hp: 185, speed: 2.8, height: 1.5, attack: { dmg: 22, range: 5.5, cd: 1.6, shot: 'coin', coin: 1 }, cost: { kuk: 90, eda: 30 }, food: 2, time: 18, voice: 110,
  barks: bk('Под процент.|Ваш вклад?;Вкладываюсь.|С комиссией.;Я не толстый. Я обеспеченный.'),
});
unit('auditor', 'Аудитор', 'city', {
  desc: 'Каждым ударом списывает с врага усиления.', hp: 220, speed: 3, height: 1.7, attack: { dmg: 11, range: 4, cd: 1.3, shot: 'paper', dispel: true }, cost: { kuk: 80, eda: 70 }, food: 2, time: 22, voice: 240,
  barks: bk('Покажите основания.|Не сходится.;Проверим.|Выезжаю.;Вас в ведомости нет. Кто со мной говорит?'),
});
unit('bitub', 'Носитель битубисиса', 'city', {
  desc: 'Элита Града. Предан настолько, что его не усыпить и не оглушить.', hp: 640, armor: 4, speed: 2.6, radius: 0.55, height: 1.9, attack: { dmg: 29, range: 0.7, cd: 1.5 }, cost: { kuk: 180, eda: 110 }, food: 4, time: 32, needs: ['buhg'], traits: ['loyal'], voice: 75,
  barks: bk('Предан.|Битубисис со мной.;Исполню преданно.|Есть.;Что это, знать не положено даже мне.'),
});

hero('fantas', 'Дядюшка Фантасмагор', 'circus', {
  desc: 'Хозяин цирка. Множит войска так же охотно, как кукичи.', hp: 410, speed: 3.2, height: 1.8, attack: { dmg: 16, range: 4.5, cd: 1.3, shot: 'paper' }, abilities: ['multiply', 'vanish', 'firering', 'finale'], voice: 190,
  barks: bk('Почтеннейшая публика.|Билет брали?;Следующий номер.|Занавес.;За кулисы нельзя. Там феодал сохнет.'),
});
hero('edgar', 'Птозный Эдгар', 'circus', {
  desc: 'Беглец с коровами. На руках ходит быстрее, чем на ногах.', hp: 450, armor: 1, speed: 3.5, attack: { dmg: 19, range: 0.7, cd: 1.2 }, abilities: ['hands', 'cows', 'barrel', 'escape'], cost: { kuk: 180, eda: 90 }, voice: 140,
  barks: bk('Веки тяжёлые.|Я не сплю, я такой.;Пошёл. На чём-нибудь.|Караван, за мной.;Снизу вы выглядите честнее.'),
});
hero('joe', 'Сырный Джо', 'circus', {
  desc: 'Враг ОНО. Ночью бьёт намного сильнее.', hp: 520, armor: 2, speed: 3, attack: { dmg: 20, range: 0.7, cd: 1.3 }, abilities: ['cheese', 'smell', 'holes', 'moon'], traits: ['yellow'], cost: { kuk: 200, eda: 100 }, voice: 100,
  barks: bk('Мир будет сыром.|Созрел.;Катимся.|Ночью удобнее.;Жёлтый тут я.'),
});
hero('pompo', 'Синьор Понполомео', 'circus', {
  desc: 'Собирает ложки. С ложкой в кармане чужие умения не берут ни его, ни друзей.', hp: 540, armor: 2, speed: 3, height: 1.7, radius: 0.52, attack: { dmg: 19, range: 0.8, cd: 1.4 }, abilities: ['charm', 'ladle', 'chime', 'tenspoons'],
  cost: { kuk: 190, eda: 90 }, voice: 95, duel: true,
  barks: bk('Синьор слушает.|Ложки пересчитаны.|Вы принесли прибор?;Иду. Звенит, но иду.|Прошу к столу.|Андиамо, как говорят у нас за шатром.;Не трогайте фрак, там столовая.|Одной не хватает. Это вы?|Я сыт, спасибо.'),
});
unit('nosil', 'Носильщик из хлева', 'circus', {
  desc: 'Отбыл срок и носит грузы.', hp: 180, speed: 3, attack: { dmg: 5, range: 0.6, cd: 1.4 }, worker: true, cost: { kuk: 60 }, time: 12, sight: 7, xp: 10, builds: ['shapito', 'bufet', 'tumba', 'manezh', 'volier', 'pushka'], voice: 160,
  barks: bk('Тяжело, но не в хлеву.|Куда нести?;Несу.|Подержите.;Я сидел за улыбку не в ту сторону.'),
});
unit('jongl', 'Жонглёр', 'circus', {
  desc: 'Кидает надкушенные кегли.', hp: 155, speed: 3.2, height: 1.5, attack: { dmg: 12, range: 4.8, cd: 1.2, shot: 'coin' }, cost: { kuk: 95, eda: 25 }, time: 18, voice: 330,
  barks: bk('Не отвлекайте.|Три. Четыре.;Бросаю.|Оп.;Одну уронил. Где она?'),
});
unit('korova', 'Боевая корова', 'circus', {
  desc: 'Сбежала вместе с Эдгаром. Не сдвинуть.', hp: 440, armor: 2, speed: 2.9, radius: 0.6, height: 1.3, attack: { dmg: 15, range: 0.7, cd: 1.5 }, cost: { kuk: 150, eda: 40 }, food: 3, time: 26, voice: 85,
  barks: bk('Му.|Мууу.;Му.|Му-му.;Я всё понимаю, просто не хочу.'),
});
unit('shpreh', 'Шпрехшталмейстер', 'circus', {
  desc: 'Объявляет выход. Рядом с ним все бьют чаще.', hp: 230, speed: 3.1, height: 1.7, attack: { dmg: 9, range: 4, cd: 1.5, shot: 'paper' }, aura: { buff: 'drum', radius: 6 }, cost: { kuk: 80, eda: 60 }, food: 2, time: 20, voice: 150,
  barks: bk('Внимание.|Тишина в зале.;Смертельный номер.|Выход.;Моё имя длиннее моей жизни.'),
});
unit('feodal', 'Тонкий феодал', 'circus', {
  desc: 'Огромный урон. Рвётся с одного удара.', hp: 25, speed: 3.6, height: 1.8, attack: { dmg: 75, range: 0.7, cd: 1.9 }, cost: { kuk: 120, eda: 60 }, food: 2, time: 20, needs: ['manezh'], traits: ['thin'], voice: 520,
  barks: bk('Осторожно, сгиб.|Шуршу.;Несите против ветра.|Владею землёй. Бумажной.;Не складывать.'),
});
unit('furgon', 'Караван', 'circus', {
  desc: 'Возит воду и пыльцу. Можно ограбить.', hp: 340, armor: 1, speed: 2.4, radius: 0.6, height: 1.4, food: 0, xp: 30, traits: ['caravan', 'auto'], voice: 90,
  barks: bk('Едем.|Скрип.;Едем.;Мука. Точно мука.'),
});

hero('rudessa', 'Ведьма Рудесса', 'witch', {
  desc: 'Верховная ведьма Ордена. Вилки её слушаются.', hp: 400, speed: 3.2, height: 1.8, attack: { dmg: 17, range: 5, cd: 1.4, shot: 'bolt' }, abilities: ['forkfate', 'barefoot', 'footprints', 'bigfork'], voice: 270,
  barks: bk('Разувайтесь.|Вилка указала на вас.;Босиком и тихо.|Иду по зубцам.;Туфли я съела. Не спрашивайте.'),
});
hero('zhele', 'Желейный князь', 'witch', {
  desc: 'Выглядит как лужа. И ведёт себя так же.', hp: 520, armor: 1, speed: 3, height: 1, attack: { dmg: 18, range: 0.8, cd: 1.3 }, abilities: ['puddle', 'splash', 'bog', 'flood'], cost: { kuk: 180, eda: 90 }, voice: 130,
  barks: bk('Не наступите.|Его сиятельство растеклось.;Теку.|Просочусь.;Вы испачкали князя.'),
});
hero('skrip', 'Болотный скрипач', 'witch', {
  desc: 'Пришёл из болота к Ордену. Смычок быстрый, струны злые.', hp: 400, armor: 1, speed: 3.5, attack: { dmg: 19, range: 4.5, cd: 1.1, shot: 'paper' }, abilities: ['string', 'tremolo', 'serenade', 'overture'],
  traits: ['quiet'], cost: { kuk: 170, eda: 80 }, voice: 480, duel: true,
  barks: bk('Ля-бемоль.|Струны сырые.|Настраиваюсь.;Иду в такт.|Аккомпанирую.|Престо.;Это не фальшь. Это болото.|Жабы мне подпевают.|Ещё раз тронете смычок, сыграю реквием.'),
});
hero('liki', 'Многоликий Филипп', 'witch', {
  desc: 'Стоит у прохода и не пускает. Чужие усиления примеряет на себя.', hp: 520, armor: 2, speed: 3, height: 1.9, radius: 0.52, attack: { dmg: 19, range: 0.8, cd: 1.4 }, abilities: ['notpass', 'newface', 'crowd', 'opinion'],
  cost: { kuk: 190, eda: 90 }, voice: 220, duel: true,
  barks: bk('Кто идёт? Нет.|Слушаем вас. Все.|Пропуск есть? Не поможет.;Пройду. Себе можно.|Мы идём.|Посторонитесь, я со мной.;Лицо номер три обиделось.|Не пущу. Я уже говорил или это был я?|Мы посовещались. Нет.'),
});
unit('poslush', 'Послушница', 'witch', {
  desc: 'Носит, строит и мёрзнет.', hp: 160, speed: 3.1, attack: { dmg: 5, range: 0.6, cd: 1.4 }, worker: true, cost: { kuk: 60 }, time: 12, sight: 7, xp: 10, builds: ['logovo', 'kotel', 'porog', 'krug', 'shchek', 'vilka', 'truba'], voice: 380,
  barks: bk('Ноги холодные.|Да, сестра.;Шлёпаю.|Бегу на цыпочках.;Обувь мне снится.'),
});
unit('vedma', 'Босая ведьма', 'witch', {
  desc: 'Бьёт наговором издалека.', hp: 180, speed: 3, height: 1.6, attack: { dmg: 14, range: 5, cd: 1.3, shot: 'bolt' }, cost: { kuk: 85, eda: 35 }, time: 18, voice: 290,
  barks: bk('Пятки чешутся, к войне.|Что наворожить?;По росе.|Наговорю.;Шабаш по талонам.'),
});
unit('luzha', 'Лужа', 'witch', {
  desc: 'Невидима, пока стоит на месте.', hp: 235, speed: 3, height: 0.5, attack: { dmg: 13, range: 0.6, cd: 1.1 }, cost: { kuk: 95, eda: 15 }, time: 15, traits: ['puddle'], voice: 170,
  barks: bk('Плюх.|Меня нет.;Теку.|Под ноги.;Вы в меня смотритесь?'),
});
unit('shchekun', 'Щекотун', 'witch', {
  desc: 'Оглушает щекоткой. Днём его может забрать ОНО.', hp: 280, armor: 1, speed: 3.4, height: 1.4, attack: { dmg: 9, range: 0.6, cd: 1, stun: 1.2, stunCd: 4 }, cost: { kuk: 100, eda: 60 }, food: 2, time: 20, needs: ['krug'], traits: ['offender'], voice: 450,
  barks: bk('Где щекотно?|Клуб закрыт. Заходите.;Подкрадусь.|Пальцы готовы.;Это не преступление. Это пустяк.'),
});

const pile: Partial<UnitDef> = { drop: true, feeds: 10, hp: 1400, cost: { kuk: 225, les: 215 }, time: 60, xp: 80 };
bld('pen', 'Главный пень', 'grove', 4, { desc: 'Сердце рощи. Сюда несут добычу, здесь нанимают грибников.', ...pile, trains: ['gribnik'] });
bld('kuhnya', 'Кухня Доктора Листа', 'grove', 2, { desc: 'Варит кашку: плюс 8 к размеру войска. Сюда же носят дерево и еду.', hp: 420, feeds: 8, takes: ['les', 'eda'], cost: { kuk: 55, les: 25 }, time: 18 });
bld('altar', 'Росный алтарь', 'grove', 2, { desc: 'Призывает героев и выкупает их из Сладкого хлева.', hp: 520, cost: { kuk: 75, les: 35 }, time: 25, trains: ['akaky', 'pedal', 'sator', 'fuks'] });
bld('parnaya', 'Парная', 'grove', 3, { desc: 'Отсюда выходят парами: пацаноиды. И светлячки.', hp: 700, cost: { kuk: 100, les: 40 }, time: 30, trains: ['patsanoid', 'svetlyak'] });
bld('suhostoy', 'Сухостой', 'grove', 3, { desc: 'Здесь копится гром и стоят Поленыч с Коленычем.', hp: 700, cost: { kuk: 105, les: 115 }, time: 35, needs: ['parnaya'], trains: ['gromik', 'polenych'] });
bld('pyhun', 'Пыхун', 'grove', 2, { desc: 'Гриб-башня. Плюётся спорами.', hp: 460, cost: { kuk: 65, les: 75 }, time: 22, attack: { dmg: 17, range: 7.5, cd: 1.4, shot: 'spore' } });

bld('kontorka', 'Конторка', 'city', 4, { desc: 'Крепость Медного Града. Правый клик батраканами: сядут перебирать бумажки.', ...pile, height: 5, trains: ['batrakan'], traits: ['office'] });
bld('stolovaya', 'Столовая', 'city', 2, { desc: 'Кашка: плюс 8 к размеру войска. Сюда же носят дерево и еду. Здесь батраканы меняют кукиши на мякиши.', traits: ['canteen'], hp: 420, feeds: 8, takes: ['les', 'eda'], cost: { kuk: 55, les: 25 }, time: 18 });
bld('doska', 'Доска почёта', 'city', 2, { desc: 'Назначает героев.', hp: 520, cost: { kuk: 75, les: 35 }, time: 25, trains: ['krivin', 'medal', 'yashka', 'kadry'] });
bld('buhg', 'Бухгалтерия', 'city', 3, { desc: 'Клерки и банкиры.', hp: 700, cost: { kuk: 100, les: 40 }, time: 30, trains: ['klerk', 'bankir'] });
bld('otdel', 'Отдел преданности', 'city', 3, { desc: 'Аудиторы и носители битубисиса.', hp: 700, cost: { kuk: 105, les: 115 }, time: 35, needs: ['buhg'], trains: ['auditor', 'bitub'] });
bld('okno', 'Окно номер один', 'city', 2, { desc: 'Не принимает. Отстреливается бланками.', hp: 460, cost: { kuk: 65, les: 75 }, time: 22, attack: { dmg: 17, range: 7.5, cd: 1.4, shot: 'paper' } });

bld('shapito', 'Шапито', 'circus', 4, { desc: 'Главный шатёр. Отсюда уходят караваны.', ...pile, trains: ['nosil'], traits: ['wheels'] });
bld('bufet', 'Буфет', 'circus', 2, { desc: 'Кашка и сладкая вата: плюс 8 к размеру войска. Сюда же носят дерево и еду.', hp: 400, feeds: 8, takes: ['les', 'eda'], cost: { kuk: 55, les: 25 }, time: 18, traits: ['wheels'] });
bld('tumba', 'Афишная тумба', 'circus', 2, { desc: 'Приглашает звёзд программы.', hp: 480, cost: { kuk: 75, les: 35 }, time: 25, trains: ['fantas', 'edgar', 'joe', 'pompo'], traits: ['wheels'] });
bld('manezh', 'Манеж', 'circus', 3, { desc: 'Жонглёры и коровы.', hp: 660, cost: { kuk: 100, les: 40 }, time: 30, trains: ['jongl', 'korova'], traits: ['wheels'] });
bld('volier', 'Вольер', 'circus', 3, { desc: 'Шпрехшталмейстеры и феодалы. Феодалов не мочить.', hp: 620, cost: { kuk: 105, les: 115 }, time: 35, needs: ['manezh'], trains: ['shpreh', 'feodal'], traits: ['wheels'] });
bld('pushka', 'Цирковая пушка', 'circus', 2, { desc: 'Заряжена артистом.', hp: 420, cost: { kuk: 65, les: 75 }, time: 22, attack: { dmg: 24, range: 7.5, cd: 2.1, shot: 'coin', splash: 1.4 }, traits: ['wheels'] });

bld('logovo', 'Логово', 'witch', 4, { desc: 'Дом Ордена. Первый конец всех труб.', ...pile, trains: ['poslush'], traits: ['tube'] });
bld('kotel', 'Котёл', 'witch', 2, { desc: 'Кашка с наговором: плюс 8 к размеру войска. Сюда же носят дерево и еду.', hp: 420, feeds: 8, takes: ['les', 'eda'], cost: { kuk: 55, les: 25 }, time: 18 });
bld('porog', 'Босой порог', 'witch', 2, { desc: 'Герои Ордена разуваются здесь.', hp: 520, cost: { kuk: 75, les: 35 }, time: 25, trains: ['rudessa', 'zhele', 'skrip', 'liki'] });
bld('krug', 'Круг вилок', 'witch', 3, { desc: 'Ведьмы и лужи.', hp: 700, cost: { kuk: 100, les: 40 }, time: 30, trains: ['vedma', 'luzha'] });
bld('shchek', 'Щекоточная', 'witch', 3, { desc: 'Официально её нет.', hp: 660, cost: { kuk: 105, les: 115 }, time: 35, needs: ['krug'], trains: ['shchekun'] });
bld('vilka', 'Вилка', 'witch', 1, { desc: 'Сбивает врагов с пути.', hp: 240, height: 1.8, cost: { kuk: 40, les: 50 }, time: 14, traits: ['fork'], xp: 10 });
bld('truba', 'Труба', 'witch', 2, { desc: 'Войско входит в одну трубу и выходит из следующей.', hp: 400, cost: { kuk: 70, les: 70 }, time: 20, traits: ['tube'] });

bld('lavka', 'Лавка Бабы Жули', 'wild', 3, { desc: 'Предметы для героев. Герой должен подойти к прилавку.', hp: 9999, sells: ['kashka', 'rascheska', 'shapec', 'sapogi', 'meshok', 'svistok', 'listok', 'shlyapa', 'kolokol', 'korka', 'glaz', 'perchatka'], sight: 4 });
bld('korchma', 'Корчма у развилки', 'wild', 3, { desc: 'Здесь нанимают тех, кто ни за кого, а герою из-под прилавка продают средства от чужих фокусов.', hp: 9999, hires: ['list', 'kazimir'], sells: ['berushi', 'venik', 'muka', 'sol'], sight: 4 });
bld('duplo', 'Дупло Фукса', 'wild', 3, { desc: 'Фукс знает, кого нанять. Подойдите любым юнитом.', hp: 9999, hires: ['arepych', 'list'], sight: 4 });
bld('istukan', 'Истуканус', 'wild', 3, { desc: 'Даёт имена. Сам не двигается.', hp: 2600, armor: 3, height: 4 });
bld('kletka', 'Клетка', 'wild', 2, { desc: 'Держит того, кто ходил на руках.', hp: 420, height: 2 });
bld('rychag', 'Рычаг ворот', 'wild', 1, { desc: 'Достаёт только подводный.', hp: 9999, height: 1.4, traits: ['quiet'] });
bld('vorota', 'Ворота', 'wild', 2, { desc: 'Заперты с той стороны.', hp: 9999, height: 2.6 });
bld('zerkalo', 'Зеркало', 'wild', 2, { desc: 'Мутное. В нём кто-то есть.', hp: 9999, height: 2.8 });
bld('logbob', 'Бобыльник', 'wild', 3, { desc: 'Отсюда лезут бобыли.', hp: 800, height: 1.8 });
bld('stol', 'Стол', 'wild', 1, { desc: 'Казённый. Стоит парой с соседним.', hp: 9999, height: 1 });
bld('shkap', 'Шкапчик', 'wild', 1, { desc: 'Личный, но казённый.', hp: 9999, height: 1.8 });
bld('dver', 'Старая дверь', 'wild', 2, { desc: 'За ней раньше, чем здесь.', hp: 9999, height: 2.8 });
bld('kazna', 'Казна Медного Града', 'city', 3, { desc: 'Кукичи под замком.', hp: 900, height: 2.4 });
bld('fonar', 'Жаровня хлева', 'wild', 1, { desc: 'Освещает двор.', hp: 200, height: 1.6 });

unit('bobyl', 'Бобыль', 'wild', { desc: 'Не злой, а не окумеканный.', hp: 165, speed: 2.7, height: 1.1, attack: { dmg: 9, range: 0.6, cd: 1.3 }, traits: ['kok'], voice: 150, barks: bk('Клок.|Клок-клок.;Клок.;Окумекан. Не начинай.') });
unit('bobylb', 'Матёрый бобыль', 'wild', { desc: 'Клокочет басом.', hp: 290, armor: 1, speed: 2.7, radius: 0.5, height: 1.4, food: 2, xp: 35, attack: { dmg: 15, range: 0.6, cd: 1.3 }, traits: ['kok'], voice: 100, barks: bk('Клок.;Клок.;Клок. Клок. Клок.') });
unit('starshiy', 'Старший бобыль', 'wild', { desc: 'Сидит на болоте дольше, чем болото.', hp: 1150, armor: 2, speed: 2.4, radius: 0.9, height: 2.3, xp: 160, attack: { dmg: 27, range: 0.9, cd: 1.8, splash: 1.6 }, traits: ['kok', 'boss', 'loyal'], voice: 60 });
unit('frog', 'Жаба', 'wild', { desc: 'Квакает. Этого достаточно.', hp: 999, speed: 0, height: 0.8, sight: 0, traits: ['croak', 'still'] });
unit('koksha', 'Кокша', 'wild', { desc: 'Замечательная. Можно погладить.', hp: 999, speed: 1.6, height: 0.9, sight: 0, traits: ['koksha'], voice: 700 });
unit('evgen', 'Евген', 'wild', { desc: 'Хочет в клуб. Уши его выдают.', hp: 100, speed: 3.4, height: 1.5, traits: ['dew', 'quiet'], food: 0, sight: 8, voice: 320, barks: bk('Я просто гуляю.|Мне не интересно.;Иду мимо.|Случайно сверну.;Уши не трогать!') });
unit('kazimir', 'Казимир', 'wild', {
  desc: 'Ворует ложки у Улитолия и продаёт синьору Понполомео. Говорит, что завязал, но каждым ударом таскает у врага пару кукичей.', hp: 230, speed: 3.9, height: 1.5, sight: 9, attack: { dmg: 11, range: 0.6, cd: 0.9 }, traits: ['quiet', 'dew', 'thief'], food: 1, cost: { kuk: 90 }, time: 1, voice: 260,
  barks: bk('Я ничего не брал.|Ложки при мне только свои.|Слушаю. Руки держу на виду.;Проскочу.|Тихонько.|Уже там.;Карманы не проверять!|Это не ложка, это рука так блестит.|Улитолию ни слова.'),
});
unit('vyshib', 'Вышибала', 'wild', { desc: 'Охраняет клуб, которого нет.', hp: 900, armor: 5, speed: 2.9, height: 1.8, attack: { dmg: 20, range: 0.7, cd: 1.2 } });
unit('smotr', 'Смотритель хлева', 'wild', { desc: 'Следит, чтобы сидели ровно.', hp: 300, armor: 1, speed: 2.8, height: 1.7, attack: { dmg: 15, range: 0.7, cd: 1.3 }, voice: 120 });
unit('kukanoid', 'Куканоид', 'wild', { desc: 'Проверяющий. Ходит без предупреждения. В глаза не смотреть.', hp: 9999, armor: 9, speed: 2.1, height: 2.3, sight: 0, traits: ['gazer', 'quiet', 'loyal'], voice: 45 });
unit('alesya', 'Кудесница Алеся', 'wild', { desc: 'Заведует отделом квадров. Говорит ласково, вычёркивает быстро.', hp: 9999, speed: 2.8, height: 1.7, traits: ['quiet', 'loyal'], voice: 340 });
unit('tolik', 'Толик', 'wild', { desc: 'Живёт в подвале. Больше про него ничего не известно.', hp: 9999, speed: 0, height: 1, traits: ['still', 'quiet'], voice: 60 });
unit('debik', 'Дебик', 'wild', { desc: 'Конторский дух тоски. От его ударов клонит в сон.', hp: 170, speed: 2.4, height: 1.4, xp: 22, attack: { dmg: 10, range: 0.7, cd: 1.6, stun: 0.8, stunCd: 6 }, voice: 70 });
unit('kredik', 'Кредик', 'wild', { desc: 'Конторский дух тревоги. Суетится и кусает часто.', hp: 105, speed: 3.9, height: 1.1, xp: 22, attack: { dmg: 6, range: 0.6, cd: 0.65 }, voice: 620 });
unit('bigdebik', 'Большой Дебик', 'wild', { desc: 'Копился с основания Конторки. Падать согласен только вместе с Кредиком.', hp: 760, armor: 2, speed: 2.2, radius: 0.8, height: 2.4, xp: 120, attack: { dmg: 19, range: 0.9, cd: 1.9, splash: 1.3 }, traits: ['loyal', 'boss'], voice: 40 });
unit('bigkredik', 'Большой Кредик', 'wild', { desc: 'Срок его вышел давно, и это его беспокоит.', hp: 620, armor: 1, speed: 3.2, radius: 0.7, height: 1.9, xp: 120, attack: { dmg: 10, range: 0.8, cd: 0.7 }, traits: ['loyal', 'boss'], voice: 520 });
unit('filipp', 'Многоликий Филипп', 'wild', { desc: 'Лиц много, мнение одно: не пущу.', hp: 900, armor: 2, speed: 2.8, radius: 0.6, height: 2.1, xp: 150, attack: { dmg: 24, range: 0.8, cd: 1.4 }, traits: ['loyal', 'boss'], voice: 220 });
unit('osmagr', 'Яшка Осмагр', 'wild', { desc: 'Опечатка, которой дали имя.', hp: 3200, armor: 3, speed: 2.6, radius: 0.9, height: 2.8, xp: 400, attack: { dmg: 42, range: 1, cd: 1.5, splash: 1.5 }, traits: ['loyal', 'boss'], voice: 55 });

node('yablonya', 'Яблоневый сад', { desc: 'Здесь растут кукичи, уже надкушенные.', res: 'kuk', amount: 1600, height: 2.2 });
node('polyana', 'Пыльцовая поляна', { desc: 'Пыльца. Её едят ложкой, на рассвете она гуще.', res: 'eda', amount: 1100, height: 1 });
all.uzelok = { id: 'uzelok', name: 'Узелок с обедом', desc: 'Зверь убежал, обед остался. Рабочие отнесут его на кухню, а боец просто съест.', side: 'wild', kind: 'node', hp: 1, radius: 0.35, height: 0.5, sight: 0, res: 'eda', amount: 60 };
const beast = (id: string, name: string, o: Rest): void => unit(id, name, 'wild', { food: 0, sight: 0, xp: 0, radius: 0.36, height: 0.9, voice: 420, ...o, traits: ['beast', ...(o.traits ?? [])] });
beast('ovca', 'Пыльцовая овца', { desc: 'Пасётся кругами. Обед носит с собой и легко с ним расстаётся.', hp: 60, speed: 2.7, meat: 90, height: 1 });
beast('zayac', 'Заяц в тапках', { desc: 'Бегает быстро, тапки не теряет. Обед теряет.', hp: 32, speed: 4.6, meat: 48, radius: 0.28, height: 0.9 });
beast('kaban', 'Батонный кабан', { desc: 'Обед отдаёт не сразу. Сначала бодается.', hp: 150, speed: 3.1, meat: 210, radius: 0.55, height: 1.1, voice: 90, traits: ['butt'] });
beast('gus', 'Казённый гусь', { desc: 'Числится. Щиплет того, кто мешает числиться.', hp: 48, speed: 3.4, meat: 66, radius: 0.3, height: 1, traits: ['butt'] });
beast('koza', 'Козлоокая коза', { desc: 'Стоит там, где стоять нельзя, и смотрит в обе стороны.', hp: 70, speed: 3.6, meat: 90, height: 1.1 });
beast('varan', 'Варан с авоськой', { desc: 'Несёт авоську с базара второй год. Базар закрыли.', hp: 95, speed: 2.3, meat: 130, radius: 0.5, height: 0.6, voice: 80 });
thing('firefly', 'Светлячок', { desc: 'Возвращает смелость.', traits: ['firefly'] });
thing('spoon', 'Ложка', { desc: 'Из коллекции синьора Понполомео.', traits: ['spoon'] });
thing('litera', 'Литера', { desc: 'Свинцовая буква от чьей-то печати.', traits: ['spoon'] });
thing('sign', 'Вилка-указатель', { desc: 'Указывает. Не всегда туда.', traits: ['quiet'], height: 1.4 });
thing('koster', 'Костёр', { desc: 'Греет заговорщиков.', traits: ['quiet'] });

draftUnits({ bk, unit, hero, bld, thing });

for (const [id, g] of Object.entries(GROWTH)) if (all[id]) all[id].grow = g;
for (const [id, f] of Object.entries(FORKS)) if (all[id]) all[id].forks = f;

export const UNITS: Readonly<Record<string, UnitDef>> = all;

export const def = (id: string): UnitDef => {
  const d = all[id];
  if (!d) throw new Error(`Нет описания юнита: ${id}`);
  return d;
};
