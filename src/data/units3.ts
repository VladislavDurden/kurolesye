import type { Barks, UnitDef } from '../sim/types';

type Rest = Partial<UnitDef> & { desc: string };
interface Kit {
  bk: (s: string) => Barks;
  unit: (id: string, name: string, side: UnitDef['side'], o: Rest) => void;
  hero: (id: string, name: string, side: UnitDef['side'], o: Rest) => void;
  bld: (id: string, name: string, side: UnitDef['side'], size: number, o: Rest) => void;
  thing: (id: string, name: string, o: Rest) => void;
}

export const draftUnits = ({ bk, unit, hero, bld, thing }: Kit): void => {
  hero('myasochka', 'Толстомясочка', 'dairy', {
    desc: 'Живёт у Бабы Жули на печке. Держит удар, фыркает и заваливается набок. Слов не понимает, поэтому обидеть её нельзя.', hp: 640, armor: 3, speed: 2.9, radius: 0.6, height: 1.4, attack: { dmg: 21, range: 0.7, cd: 1.4 },
    abilities: ['snort', 'flop', 'nap', 'bigsnore'], cost: { kuk: 160, eda: 60 }, voice: 95,
    barks: bk('Хррр.|Пых.|Фыр?;Пых-пых.|Фыр.|Топ. Топ. Топ.;Хррр.|Фррр!|Пых. (Это значит «огузок».)'),
  });
  hero('parmezanna', 'Принцесса Пармезанна', 'dairy', {
    desc: 'Сырная принцесса. Лечит ломтиками, укрывает коркой и зовёт пажей. Днём на неё косится ОНО: жёлтая.', hp: 390, armor: 1, speed: 3.2, height: 1.7, attack: { dmg: 17, range: 5, cd: 1.3, shot: 'curd' },
    abilities: ['wedge', 'rind', 'pages', 'trick'], traits: ['yellow'], cost: { kuk: 160, eda: 80 }, voice: 520,
    barks: bk('Двор слушает.|Я принцесса, это видно по короне.|Говорите, только не крошите.;Процессия двинулась.|Иду. Не тороплюсь.|Хорошо, но красиво.;Корону не трогать, она выдержанная.|Мне восемнадцать месяцев. Для сыра это возраст.|Вы щёлкаете, а у меня дырочки.'),
  });
  hero('artem', 'Летописный Артём', 'dairy', {
    desc: 'Бобыль в очках. Ставит кляксы, вычёркивает врагов и ест чернила, когда волнуется. Волнуется часто.', hp: 370, speed: 3.2, height: 1.3, sight: 10, attack: { dmg: 15, range: 5, cd: 1.3, shot: 'ink' },
    abilities: ['blot', 'cross', 'inkeat', 'clean'], cost: { kuk: 150, eda: 70 }, voice: 230,
    barks: bk('Записываю.|Я тут, на полях.|Только не в чистовик.;Иду. Потом опишу.|Пометил и пошёл.|Кажется, это та страница.;Не толкайте, клякса будет.|Это не ошибка, это вариант.|Чернила я ем от волнения. И на завтрак.'),
  });

  unit('syrok', 'Сырный паж', 'dairy', {
    desc: 'Маленький, квадратный, воспитанный. Встаёт перед принцессой.', hp: 250, armor: 1, speed: 3.2, height: 1, attack: { dmg: 14, range: 0.6, cd: 1.1 }, cost: { kuk: 80 }, time: 13, voice: 560,
    barks: bk('К услугам.|Не крошусь.;С поклоном.|Бегу, ваше высочество.;Меня нельзя кусать, я при исполнении.'),
  });
  unit('terka', 'Тёрочник', 'dairy', {
    desc: 'Кидает стружку. Стружка мелкая, но её много.', hp: 180, speed: 3, height: 1.4, attack: { dmg: 16, range: 5.2, cd: 1.3, shot: 'curd' }, cost: { kuk: 90, eda: 25 }, time: 18, voice: 410,
    barks: bk('Тру.|Мелко или крупно?;Шурх-шурх.|Натру и приду.;Осторожно, я с двух сторон.'),
  });
  unit('koleso', 'Сырное колесо', 'dairy', {
    desc: 'Катится и давит сразу нескольких. Остановить его некому, оно само.', hp: 560, armor: 3, speed: 2.8, radius: 0.55, height: 1.4, attack: { dmg: 24, range: 0.7, cd: 1.5, splash: 1.5 }, cost: { kuk: 170, eda: 90 }, food: 3, time: 30, needs: ['syrnya'], voice: 90,
    barks: bk('Качусь.|Круглый день.;Поехал.|С горки легче.;Не подпирайте меня. Я обижусь и лягу.'),
  });
  unit('podmast', 'Подмастерье', 'dairy', {
    desc: 'Собирает кукичи, дерево и еду, варит, строит и чинит.', hp: 160, speed: 3, height: 1.2, attack: { dmg: 5, range: 0.6, cd: 1.4 }, worker: true, cost: { kuk: 60 }, time: 12, sight: 7, xp: 10, builds: ['pogreb', 'syrnya', 'katalnya', 'podium', 'raklet', 'lampa'], voice: 340,
    barks: bk('Закваска готова.|Что варим?;Несу, не расплескаю.|Сделаю и прикрою марлей.;Молоко убежало, пока вы щёлкали.'),
  });
  unit('valentin', 'Валентин IV', 'dairy', {
    desc: 'Придворный кокша. Отдал шерсть, чтобы быть ближе к сыру. Рядом с ним спокойно.', hp: 420, armor: 3, speed: 3.3, height: 1.1, attack: { dmg: 19, range: 0.6, cd: 1 }, aura: { buff: 'steady', radius: 5 }, food: 2, xp: 60, voice: 180,
    barks: bk('Без паники.|Я четвёртый. Первые трое тоже были спокойны.;Непременно.|Пройдёмся.;Мрр. Простите. Это служебное.'),
  });
  unit('chenya', 'Дед Ченя', 'dairy', {
    desc: 'Копает яму. Ставит и чинит фонари, потому что копать в темноте неудобно.', hp: 260, speed: 2.9, height: 1.5, attack: { dmg: 8, range: 0.6, cd: 1.3 }, worker: true, food: 0, sight: 7, xp: 10, builds: ['lampa'], voice: 120,
    barks: bk('Копаю.|Чего ещё?;Схожу. Яма подождёт.|Ладно, ладно.;Не стойте на краю.|Глубже есть куда, было бы зачем.'),
  });
  unit('zhulya', 'Баба Жуля', 'dairy', {
    desc: 'Мопсосвин в платке. Рядом с её гычей раны проходят быстрее.', hp: 300, speed: 2.6, height: 1.3, attack: { dmg: 9, range: 0.6, cd: 1.4 }, aura: { buff: 'gycha', radius: 6 }, food: 0, voice: 160,
    barks: bk('Гыча стынет.|Кто голодный?;Иду, не гоните.|Платок поправлю и иду.;Ложкой получишь.|Не лезь под руку, обварю.'),
  });
  unit('pchelisey', 'Пчелисей', 'dairy', {
    desc: 'Честный почтальон. Летает, далеко видит, огузки доставляет целыми.', hp: 160, speed: 4.8, sight: 12, fly: true, height: 1.6, attack: { dmg: 9, range: 4, cd: 1.3, shot: 'spark' }, food: 1, voice: 640,
    barks: bk('Почта.|Распишитесь лапой.;Доставлю.|Вжж.;Чужое не ношу. И вам не советую.'),
  });
  unit('kareta', 'Сырная карета', 'dairy', {
    desc: 'Едет сама, пока рядом свои. Одной ей страшно.', hp: 900, armor: 2, speed: 1.2, radius: 0.8, height: 1.9, food: 0, sight: 7, traits: ['quiet', 'auto'], voice: 80,
  });
  unit('polip', 'Полип', 'wild', { desc: 'Поодиночке полипы молчат. Чтобы один из них заговорил, нужно десять.', hp: 120, speed: 2.7, height: 0.9, food: 0, sight: 4, traits: ['quiet'], voice: 430, barks: bk('...;...;...') });

  unit('grigoriy', 'Григорий', 'wild', { desc: 'Гусеница с человеческим лицом. Пускает только тех, кто извинился.', hp: 520, armor: 3, speed: 2.1, radius: 0.7, height: 1.6, attack: { dmg: 17, range: 0.8, cd: 1.6 }, voice: 85 });
  unit('evdokia', 'Евдокия', 'wild', { desc: 'С зелёным пером. Мимо чужого огорода проходит всегда через огород.', hp: 230, speed: 3.6, height: 1.6, attack: { dmg: 11, range: 0.6, cd: 1.2 }, voice: 380 });
  unit('zhvach', 'Жвачник', 'wild', { desc: 'Зубастый пакет. Жуёт всё, что плохо лежит, и то, что лежит хорошо.', hp: 125, speed: 3.7, height: 1, attack: { dmg: 8, range: 0.6, cd: 0.9 }, voice: 480 });
  unit('osa', 'Оса', 'wild', { desc: 'Притворяется калачом, пока не подойдёшь. Болотной грязи боится.', hp: 105, speed: 4.4, fly: true, height: 1.4, attack: { dmg: 9, range: 0.6, cd: 0.9 }, voice: 700 });
  unit('sovyan', 'Совянин', 'wild', { desc: 'Ночная голова на длинных ногах. Зовёт к себе, и ноги идут сами.', hp: 210, speed: 2.8, height: 2.1, attack: { dmg: 13, range: 5, cd: 1.7, shot: 'bolt', stun: 0.8, stunCd: 7 }, voice: 190 });
  unit('kukush', 'Кукушка', 'wild', { desc: 'Может заговорить до потери равновесия. Обрывает на самом интересном.', hp: 120, speed: 3.8, fly: true, height: 1.6, attack: { dmg: 11, range: 4.5, cd: 1.2, shot: 'paper' }, voice: 660 });
  unit('zaplut', 'Заплутавший', 'wild', { desc: 'Услышал в тумане едкое слово и поверил. Если его хорошенько встряхнуть, очнётся дома.', hp: 215, armor: 1, speed: 2.8, height: 1.5, attack: { dmg: 14, range: 0.6, cd: 1.2 }, voice: 140 });
  unit('yazva', 'Едкий голосок', 'wild', { desc: 'Клочок тумана, который повторяет за Евлампием. Повторяет точно.', hp: 150, speed: 3.1, fly: true, height: 1.5, attack: { dmg: 15, range: 5, cd: 1.5, shot: 'acid' }, voice: 300 });
  unit('tumbig', 'Туманище', 'wild', { desc: 'Туман, который загустел и пошёл пешком.', hp: 620, armor: 3, speed: 2.3, radius: 0.7, height: 2, xp: 60, attack: { dmg: 26, range: 0.8, cd: 1.7, splash: 1.2 }, voice: 50 });
  unit('mops', 'Мопсосвин', 'wild', { desc: 'Умный механик с гаечным ключом. Любит грязь, порядок и победы.', hp: 330, armor: 2, speed: 3, height: 1.2, attack: { dmg: 16, range: 0.6, cd: 1.2 }, voice: 130 });
  unit('iskra', 'Искра', 'wild', { desc: 'Выпрыгнула из лавы посмотреть танцы. Стоять спокойно не умеет.', hp: 70, speed: 4.2, height: 0.8, attack: { dmg: 8, range: 0.6, cd: 0.8 }, voice: 720 });
  unit('pechkoed', 'Любитель печени', 'wild', { desc: 'Десять полипов, которым понравилось быть вместе. От хорошего удара снова становится десятью.', hp: 1700, armor: 2, speed: 2.5, radius: 0.9, height: 2.4, xp: 160, attack: { dmg: 29, range: 0.9, cd: 1.7, splash: 1.4 }, traits: ['loyal', 'boss'], voice: 48 });
  unit('evlamp', 'Едкий Евлампий', 'wild', { desc: 'Лысый, в старом пальто, без единого зуба. Не кусается, а говорит.', hp: 3600, armor: 3, speed: 2.6, radius: 0.7, height: 2.2, xp: 400, attack: { dmg: 34, range: 5, cd: 1.6, shot: 'acid', splash: 1.4 }, traits: ['loyal', 'boss'], voice: 62 });

  unit('arhiv', 'Грибной Архивариус', 'wild', { desc: 'Помнит, где что лежит. Не помнит зачем.', hp: 400, armor: 1, speed: 2.2, height: 1.6, traits: ['quiet'], voice: 100 });
  unit('rimma', 'Костяная Римма', 'wild', { desc: 'Белая кокша из Мистического куба. Стережёт выход, потому что вход никто не стережёт.', hp: 600, armor: 4, speed: 3.4, height: 1.2, attack: { dmg: 22, range: 0.7, cd: 1 }, food: 2, voice: 350, barks: bk('Кость на кость.|Да, я белая. Это не цвет, это возраст.;Поскребу и пойду.|Выйду. Впервые.;Загадку хотите?') });
  unit('efros', 'Ефросинья Валерьевна', 'wild', { desc: 'Танцует у Лавового озера. Без партнёра, потому что партнёры быстро остывают.', hp: 500, speed: 3.6, height: 1.8, traits: ['quiet'], voice: 420 });
  unit('mishen', 'Брат Мишенев', 'wild', { desc: 'Зелёный, древний, на лбу мишень. Как зовут, забыл, но откликается.', hp: 700, armor: 2, speed: 2.4, height: 2, sight: 7, attack: { dmg: 18, range: 5, cd: 1.6, shot: 'spark' }, food: 0, voice: 70, barks: bk('Я старший. Или нет.|Мы видели мир до зеркал. Было просторно.;Помешаю и пойду.|Туда так туда.;В лоб не надо, я и так помню, что он там.') });
  unit('ona', 'ОНА', 'wild', { desc: 'Луна. Смотрит молча и всё понимает, чем и неудобна.', hp: 9999, speed: 0, height: 2, traits: ['still', 'quiet', 'loyal'], voice: 260 });
  unit('petka', 'Петька', 'wild', { desc: 'Через дорогу не ходит. Говорит, что ждёт.', hp: 300, speed: 3, height: 1.2, traits: ['quiet'], voice: 390 });

  bld('dvor', 'Сырный двор', 'dairy', 4, { desc: 'Сюда несут добычу, отсюда выходят подмастерья.', drop: true, feeds: 10, hp: 1400, cost: { kuk: 225, les: 215 }, time: 60, xp: 80, trains: ['podmast'] });
  bld('pogreb', 'Погреб', 'dairy', 2, { desc: 'Кашка тоже хранится в погребе: плюс 8 к размеру войска. Сюда же носят дерево и еду.', hp: 420, feeds: 8, takes: ['les', 'eda'], cost: { kuk: 55, les: 25 }, time: 18 });
  bld('podium', 'Помост', 'dairy', 2, { desc: 'Возвращает из Сладкого хлева тех, кого туда забрали.', hp: 520, cost: { kuk: 75, les: 35 }, time: 25, trains: ['myasochka', 'parmezanna', 'artem'] });
  bld('syrnya', 'Сыроварня', 'dairy', 3, { desc: 'Пажи и тёрочники.', hp: 700, cost: { kuk: 100, les: 40 }, time: 30, trains: ['syrok', 'terka'] });
  bld('katalnya', 'Катальня', 'dairy', 3, { desc: 'Здесь сыр становится круглым и опасным.', hp: 700, cost: { kuk: 105, les: 115 }, time: 35, needs: ['syrnya'], trains: ['koleso'] });
  bld('raklet', 'Раклетница', 'dairy', 2, { desc: 'Поливает подошедших расплавленным сыром.', hp: 480, cost: { kuk: 65, les: 75 }, time: 22, attack: { dmg: 18, range: 7.5, cd: 1.4, shot: 'curd' } });
  bld('lampa', 'Фонарь', 'dairy', 1, { desc: 'Туман вокруг него расходится.', hp: 260, height: 2, sight: 11, cost: { kuk: 30, les: 10 }, time: 10, traits: ['lamp'], xp: 10 });

  bld('gryadka', 'Грядка с морковными пятками', 'dairy', 2, { desc: 'Морковные пятки. Если пощекотать, смеются.', hp: 360, height: 0.6, sight: 5 });
  bld('izba', 'Изба Бабы Жули', 'dairy', 4, { desc: 'Печка внутри, гыча на печке.', hp: 1500, height: 3, sight: 9 });
  bld('yama', 'Яма Деда Чени', 'dairy', 3, { desc: 'Дед копал её всю жизнь и ни разу не объяснил зачем. Теперь понятно.', hp: 1500, height: 0.8, sight: 9 });
  bld('dymar', 'Дымарь', 'wild', 3, { desc: 'Печь, которая варит туман. Дров не просит, хватает обид.', hp: 900, height: 3, xp: 80 });
  bld('kuboid', 'Кубоид', 'wild', 4, { desc: 'Тяжёлый, гладкий, без дверей. Под ним кто-то сидел.', hp: 9999, height: 4.4 });
  bld('kub', 'Мистический куб', 'wild', 4, { desc: 'Войти может каждый. Про выход спрашивайте Римму.', hp: 9999, height: 4 });
  bld('rakovina', 'Раковина на горе', 'wild', 4, { desc: 'Её мешают посохами, чтобы мир не пригорел.', hp: 9999, height: 3 });
  bld('posoh', 'Посох', 'wild', 1, { desc: 'Воткнут в гору. Мешать втроём.', hp: 9999, height: 2.4 });
  bld('chan', 'Молочный чан', 'wild', 3, { desc: 'Из него однажды вылез Сырный Джо.', hp: 9999, height: 2.4 });
  bld('polka', 'Книжная полка', 'wild', 1, { desc: 'Книги стоят по росту.', hp: 9999, height: 2 });
  bld('celoe', 'Целое', 'wild', 3, { desc: 'ОНО и ОНА, пока их не было двое.', hp: 9999, height: 4 });

  thing('oguzok', 'Медовый огузок', { desc: 'Свежий, немного хрустит. Уронил Пчелисей.', traits: ['spoon'] });
  thing('krosh', 'Огузок поменьше', { desc: 'Во сне их много.', traits: ['spoon'] });
  thing('kniga', 'Книга', { desc: 'Из Грибного архива.', traits: ['quiet'], height: 0.6 });
  thing('stranica', 'Страница', { desc: 'Выпала из черновика.', traits: ['quiet'], height: 0.4 });
  thing('svet', 'Светлое место', { desc: 'Здесь остывает последним.', traits: ['quiet'], height: 0.1 });
  thing('botva', 'Ботва', { desc: 'За неё тянут в обе стороны.', traits: ['quiet'], height: 0.8 });
};
