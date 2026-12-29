import type { AbilityDef, BuffDef, ItemDef } from '../sim/types';

const list: Record<string, AbilityDef> = {};
type Rest = Omit<AbilityDef, 'id' | 'name' | 'icon' | 'ranks'> & { ranks?: number };
const ab = (id: string, name: string, icon: string, o: Rest): void => {
  list[id] = { id, name, icon, ranks: 3, ...o };
};
const ult = (id: string, name: string, icon: string, o: Rest): void => ab(id, name, icon, { ranks: 1, level: 6, ...o });

ab('pollen', 'Облако пыльцы', 'cloud:#d9e06a', {
  desc: 'Лечит своих и усыпляет чужих на площади.', price: 'Акакий чихает и секунду стоит.', target: 'point', range: 7, radius: 3.2, cd: 15, mana: 55, ai: 'heal',
  effects: [{ do: 'zone', fx: 'pollen', radius: 3.2, dur: 6, heal: [14, 22, 32] }, { do: 'buff', buff: 'sleep', dur: [3, 4, 5], on: 'area', radius: 3.2, side: 'enemy' }, { do: 'buff', buff: 'sneeze', dur: 0.9, on: 'self' }],
});
ab('dewstep', 'Шаг по росе', 'foot:#8fd8d0', {
  desc: 'Невидимость и быстрый шаг. Удар её снимает.', price: 'Мокрые ножки: жабы пугают сильнее обычного.', target: 'self', cd: 20, mana: 45, ai: 'flee', effects: [{ do: 'buff', buff: 'dewstep', dur: [8, 12, 16], on: 'self' }],
});
ab('look', 'Грустный взгляд', 'eye:#c9b6ff', {
  desc: 'Врагу становится стыдно, и он не может бить.', price: 'Акакию тоже становится грустно, он замедляется.', target: 'enemy', range: 6, cd: 12, mana: 40, ai: 'nuke',
  effects: [{ do: 'buff', buff: 'shame', dur: [4, 6, 8], on: 'target' }, { do: 'buff', buff: 'sad', dur: 4, on: 'self' }],
});
ult('words', 'Два слова', 'star:#ffe08a', {
  desc: 'Открывает всю карту и ускоряет войско на 20 секунд.', target: 'self', cd: 90, mana: 100, ai: 'fight', effects: [{ do: 'reveal', dur: 20 }, { do: 'buff', buff: 'haste', dur: 20, on: 'area', radius: 99, side: 'ally' }],
});

ab('press', 'Нажатие', 'arrow:#ffd166', {
  desc: 'Союзник быстрее бегает и бьёт.', price: 'Кликните по Педали за 5 секунд, иначе обидится: перезарядка вдвое дольше.', target: 'ally', range: 7, cd: 12, mana: 35, ai: 'buff',
  effects: [{ do: 'buff', buff: 'pressed', dur: [8, 11, 14], on: 'target' }, { do: 'thanks', window: 5 }],
});
ab('brake', 'Тормоз', 'stop:#ff7a6b', { desc: 'Замедляет врагов на площади.', price: 'Сам тоже тормозит.', target: 'point', range: 7, radius: 3.5, cd: 14, mana: 45, ai: 'area', effects: [{ do: 'buff', buff: 'slow', dur: [4, 6, 8], on: 'area', radius: 3.5, side: 'enemy' }, { do: 'buff', buff: 'slow', dur: 2.5, on: 'self' }] });
ab('dash', 'Полный газ', 'bolt:#ffb347', { desc: 'Рывок в точку: урон и оглушение.', price: 'Теряет десятую часть здоровья.', target: 'point', range: 9, radius: 2.2, cd: 14, mana: 50, ai: 'area', effects: [{ do: 'dash' }, { do: 'damage', n: [45, 75, 110], on: 'area', radius: 2.2 }, { do: 'buff', buff: 'stun', dur: 1.5, on: 'area', radius: 2.2, side: 'enemy' }, { do: 'hurt', pct: 0.1 }] });
ult('floor', 'До упора', 'star:#ff7a6b', { desc: 'Всё войско рядом ускоряется на 15 секунд.', price: 'Потом 5 секунд отдыхает.', target: 'self', cd: 90, mana: 100, ai: 'fight', effects: [{ do: 'buff', buff: 'overdrive', dur: 15, on: 'area', radius: 9, side: 'ally' }] });

ab('taste', 'Дегустация', 'drop:#c94f6d', { desc: 'Кривин закусывает кукичами и лечится.', price: 'Стоит 30 кукичей.', target: 'self', cd: 14, mana: 25, cost: { kuk: 30 }, ai: 'hurt', effects: [{ do: 'heal', n: [150, 240, 340], on: 'self' }] });
ab('scorn', 'Дурной вкус', 'mask:#d9b48f', { desc: 'Критикует врагов: они хуже бьют и хуже держат удар.', price: 'Фразу надо договорить, это больше секунды.', target: 'point', range: 6, radius: 3.5, cd: 15, mana: 45, ai: 'area', effects: [{ do: 'buff', buff: 'ashamed', dur: [7, 10, 13], on: 'area', radius: 3.5, side: 'enemy' }, { do: 'buff', buff: 'stun', dur: 1.2, on: 'self' }] });
ab('luxury', 'Аура роскоши', 'coin:#f0c14a', { desc: 'Свои рядом бьют сильнее: +10/15/20%.', price: 'Работает, только пока в казне больше 200 кукичей.', target: 'passive', cd: 0, mana: 0, effects: [], aura: { buff: 'luxury', radius: 8, k: [0.1, 0.15, 0.2], rich: 200 } });
ult('dinner', 'Званый ужин', 'star:#f0c14a', { desc: 'Полностью лечит войско рядом.', price: 'Три секунды все едят и не воюют.', target: 'self', cd: 100, mana: 100, ai: 'hurt', effects: [{ do: 'heal', n: 9999, on: 'area', radius: 8 }, { do: 'buff', buff: 'eating', dur: 3, on: 'area', radius: 8, side: 'ally' }] });

ab('crystal', 'Тёмный кристалл', 'gem:#a05bff', { desc: 'Урон. Разбивает пару цели на 20 секунд.', target: 'enemy', range: 7, cd: 11, mana: 50, ai: 'nuke', effects: [{ do: 'damage', n: [70, 120, 175], on: 'target' }, { do: 'buff', buff: 'split', dur: 20, on: 'target' }] });
ab('selfclone', 'Ещё один клон', 'mask:#a05bff', { desc: 'Слабая копия себя.', price: 'Отдаёт десятую часть здоровья.', target: 'self', cd: 26, mana: 60, ai: 'fight', effects: [{ do: 'clone', dur: [18, 24, 30], on: 'self' }, { do: 'hurt', pct: 0.1 }] });
ab('bravery', 'Медаль за отвагу', 'medal:#f0c14a', { desc: 'Союзник бьёт в полтора раза сильнее.', price: 'Потом три секунды требует премию.', target: 'ally', range: 7, cd: 14, mana: 35, ai: 'buff', effects: [{ do: 'buff', buff: 'brave', dur: [8, 10, 12], on: 'target' }] });
ult('shatter', 'Расколоть надвое', 'gem:#ff5bd0', { desc: 'Враги рядом теряют 40% здоровья, их пары распадаются.', target: 'point', range: 7, radius: 5, cd: 100, mana: 100, ai: 'area', effects: [{ do: 'damage', n: 0.4, pct: true, on: 'area', radius: 5 }, { do: 'buff', buff: 'split', dur: 20, on: 'area', radius: 5, side: 'enemy' }] });

ab('multiply', 'Умножение', 'mask:#ff8fc7', { desc: 'Временный двойник бойца.', price: 'Стоит 20 кукичей.', target: 'ally', range: 7, cd: 16, mana: 50, cost: { kuk: 20 }, ai: 'buff', effects: [{ do: 'clone', dur: [20, 26, 32], on: 'target' }] });
ab('vanish', 'Фокус с исчезновением', 'eye:#ff8fc7', { desc: 'Союзник становится невидимым.', price: 'Иногда не сразу понимает, где он: секунду стоит.', target: 'ally', range: 7, cd: 14, mana: 35, ai: 'flee', effects: [{ do: 'buff', buff: 'vanish', dur: [6, 9, 12], on: 'target' }] });
ab('firering', 'Огненное кольцо', 'ring:#ff8a3d', { desc: 'Обжигает врагов на площади.', target: 'point', range: 7, radius: 3, cd: 12, mana: 50, ai: 'area', effects: [{ do: 'damage', n: [60, 95, 135], on: 'area', radius: 3 }, { do: 'buff', buff: 'slow', dur: 2, on: 'area', radius: 3, side: 'enemy' }] });
ult('finale', 'Гвоздь программы', 'star:#ff8fc7', { desc: 'Двойники у пяти бойцов рядом.', target: 'self', cd: 100, mana: 100, ai: 'fight', effects: [{ do: 'clone', dur: 20, on: 'area', n: 5 }] });

ab('hands', 'Ходьба на руках', 'foot:#ffb86b', { desc: 'Эдгар сильно ускоряется и бьёт больнее.', price: 'Это проступок: днём взгляд ОНО ползёт к нему.', target: 'self', cd: 16, mana: 30, ai: 'fight', effects: [{ do: 'buff', buff: 'hands', dur: [7, 10, 13], on: 'self' }, { do: 'gaze' }] });
ab('cows', 'Угон коров', 'cow:#f3ead6', { desc: 'Прибегают коровы.', price: 'Хозяин коров об этом узнает.', target: 'self', cd: 35, mana: 70, ai: 'fight', effects: [{ do: 'summon', unit: 'korova', n: [1, 2, 3], dur: 25 }] });
ab('barrel', 'Бочка воды', 'drop:#6bb8ff', { desc: 'Лечит своих на площади.', price: 'Тонких феодалов рядом лучше убрать.', target: 'point', range: 6, radius: 3, cd: 13, mana: 45, ai: 'heal', effects: [{ do: 'zone', fx: 'water', radius: 3, dur: 5, heal: [12, 20, 28] }] });
ult('escape', 'Побег', 'star:#6bb8ff', { desc: 'Все рядом становятся быстрыми и невидимыми.', target: 'self', cd: 90, mana: 90, ai: 'flee', effects: [{ do: 'buff', buff: 'dewstep', dur: 7, on: 'area', radius: 7, side: 'ally' }] });

ab('cheese', 'Головка сыра', 'ring:#ffd23f', { desc: 'Катит сыр: урон и оглушение.', target: 'enemy', range: 7, cd: 11, mana: 45, ai: 'nuke', effects: [{ do: 'damage', n: [70, 115, 165], on: 'target' }, { do: 'buff', buff: 'stun', dur: [1, 1.5, 2], on: 'target' }] });
ab('smell', 'Сырный дух', 'cloud:#ffd23f', { desc: 'Враги рядом задыхаются и слабеют.', price: 'Свои тоже морщатся, но молча.', target: 'self', radius: 4, cd: 16, mana: 45, ai: 'fight', effects: [{ do: 'buff', buff: 'ashamed', dur: [6, 8, 10], on: 'area', radius: 4, side: 'enemy' }, { do: 'buff', buff: 'slow', dur: 3, on: 'area', radius: 4, side: 'enemy' }] });
ab('holes', 'Дырки', 'shield:#ffd23f', { desc: 'Удары проходят сквозь дырки: броня растёт.', target: 'self', cd: 18, mana: 35, ai: 'hurt', effects: [{ do: 'buff', buff: 'holes', dur: [6, 9, 12], on: 'self' }] });
ult('moon', 'Сырная луна', 'moon:#ffd23f', { desc: 'Среди дня наступает ночь на 40 секунд.', target: 'self', cd: 100, mana: 100, ai: 'fight', effects: [{ do: 'night', dur: 40 }, { do: 'buff', buff: 'haste', dur: 15, on: 'area', radius: 8, side: 'ally' }] });

ab('forkfate', 'Вилка судьбы', 'fork:#d6c7ff', { desc: 'Ставит вилку: враги рядом сбиваются с пути.', target: 'point', range: 7, radius: 4, cd: 18, mana: 45, ai: 'area', effects: [{ do: 'summon', unit: 'vilka', n: 1, dur: [12, 18, 24] }] });
ab('barefoot', 'Босой наговор', 'bolt:#c77dff', { desc: 'Проклинает врага: урон и слабость.', target: 'enemy', range: 7, cd: 10, mana: 45, ai: 'nuke', effects: [{ do: 'damage', n: [60, 100, 150], on: 'target' }, { do: 'buff', buff: 'ashamed', dur: 8, on: 'target' }] });
ab('footprints', 'Тёплые следы', 'foot:#ff9ad5', { desc: 'Своих на площади согревает и лечит.', price: 'Рудесса замерзает и замедляется.', target: 'point', range: 7, radius: 3, cd: 14, mana: 50, ai: 'heal', effects: [{ do: 'zone', fx: 'water', radius: 3, dur: 6, heal: [12, 20, 28] }, { do: 'buff', buff: 'sad', dur: 4, on: 'self' }] });
ult('bigfork', 'Большая вилка', 'fork:#ff5bd0', { desc: 'Вонзается в землю: урон и полная путаница.', target: 'point', range: 8, radius: 4.5, cd: 100, mana: 100, ai: 'area', effects: [{ do: 'damage', n: 150, on: 'area', radius: 4.5 }, { do: 'buff', buff: 'lost', dur: 4, on: 'area', radius: 4.5, side: 'enemy' }] });

ab('puddle', 'Его лужайшество', 'drop:#9be36b', { desc: 'Растекается: невидим и лечится.', price: 'В это время не дерётся.', target: 'self', cd: 18, mana: 35, ai: 'hurt', effects: [{ do: 'buff', buff: 'melted', dur: [5, 7, 9], on: 'self' }] });
ab('splash', 'Всплеск', 'cloud:#9be36b', { desc: 'Урон и замедление вокруг.', target: 'self', radius: 3.2, cd: 12, mana: 45, ai: 'fight', effects: [{ do: 'damage', n: [50, 85, 125], on: 'area', radius: 3.2 }, { do: 'buff', buff: 'slow', dur: 4, on: 'area', radius: 3.2, side: 'enemy' }] });
ab('bog', 'Желейные латы', 'shield:#9be36b', { desc: 'Союзник покрывается желе: броня.', price: 'И немного липнет.', target: 'ally', range: 7, cd: 13, mana: 35, ai: 'buff', effects: [{ do: 'buff', buff: 'jelly', dur: [8, 12, 16], on: 'target' }] });
ult('flood', 'Потоп', 'star:#9be36b', { desc: 'Лечит своих и вяжет врагов на большой площади.', target: 'point', range: 7, radius: 6, cd: 100, mana: 100, ai: 'area', effects: [{ do: 'zone', fx: 'water', radius: 6, dur: 8, heal: 30 }, { do: 'buff', buff: 'slow', dur: 8, on: 'area', radius: 6, side: 'enemy' }] });

ab('backword', 'Обратный шёпот', 'mask:#c9b6ff', { desc: 'Сатор говорит задом наперёд: враги рядом путаются, куда идти.', price: 'Сам на секунду забывает, кто он.', target: 'self', radius: 3, cd: 16, mana: 50, ai: 'fight', effects: [{ do: 'buff', buff: 'lost', dur: [2, 3, 4], on: 'area', radius: 3, side: 'enemy' }, { do: 'buff', buff: 'stun', dur: 1, on: 'self' }] });
ab('parting', 'Боевой пробор', 'comb:#e8d9b0', { desc: 'Удар расчёской наотмашь: урон и замедление.', target: 'enemy', range: 1.6, cd: 10, mana: 40, ai: 'nuke', effects: [{ do: 'damage', n: [80, 130, 185], on: 'target' }, { do: 'buff', buff: 'slow', dur: 2, on: 'target' }] });
ab('rotas', 'Колесо сатора', 'ring:#e8d9b0', { desc: 'Крутится на месте: бьёт всех вокруг.', target: 'self', radius: 2.5, cd: 12, mana: 45, ai: 'fight', effects: [{ do: 'damage', n: [50, 85, 120], on: 'area', radius: 2.5 }] });
ult('mariinka', 'Мариинка', 'note:#ffe08a', { desc: 'Ария: свои рядом бьют сильнее и крепче стоят, враги заслушиваются.', target: 'self', radius: 8, cd: 100, mana: 100, ai: 'fight', effects: [{ do: 'buff', buff: 'aria', dur: 15, on: 'area', radius: 8, side: 'ally' }, { do: 'buff', buff: 'slow', dur: 3, on: 'area', radius: 8, side: 'enemy' }] });

ab('protocol', 'Протокол с ошибкой', 'sheet:#f2ead6', { desc: 'Урон, и враг путается, куда шёл.', target: 'enemy', range: 7, cd: 11, mana: 50, ai: 'nuke', effects: [{ do: 'damage', n: [60, 100, 145], on: 'target' }, { do: 'buff', buff: 'lost', dur: [1, 1.5, 2], on: 'target' }] });
ab('stamp', 'Печать', 'stop:#d9803f', { desc: 'Оглушает и бьёт врагов на площади.', price: 'Печать липкая: Яшка секунду её отклеивает.', target: 'point', range: 7, radius: 2.5, cd: 16, mana: 60, ai: 'area', effects: [{ do: 'damage', n: [30, 50, 70], on: 'area', radius: 2.5 }, { do: 'buff', buff: 'stun', dur: [1, 1.5, 2], on: 'area', radius: 2.5, side: 'enemy' }, { do: 'buff', buff: 'stun', dur: 0.8, on: 'self' }] });
ab('witness', 'Понятые', 'mask:#d9b48f', { desc: 'Приходят клерки и подтверждают всё, что скажут.', target: 'self', cd: 35, mana: 70, ai: 'fight', effects: [{ do: 'summon', unit: 'klerk', n: [1, 2, 3], dur: 25 }] });
ult('closed', 'Дело закрыто', 'star:#a05bff', { desc: 'Урон по площади, пары распадаются, улыбки пропадают.', target: 'point', range: 7, radius: 4.5, cd: 100, mana: 100, ai: 'area', effects: [{ do: 'damage', n: 140, on: 'area', radius: 4.5 }, { do: 'buff', buff: 'split', dur: 20, on: 'area', radius: 4.5, side: 'enemy' }, { do: 'buff', buff: 'grim', dur: 10, on: 'area', radius: 4.5, side: 'enemy' }] });

ab('string', 'Струна', 'note:#8fd8d0', { desc: 'Лопнувшая струна хлещет врага: урон и замедление.', target: 'enemy', range: 6, cd: 10, mana: 45, ai: 'nuke', effects: [{ do: 'damage', n: [65, 105, 150], on: 'target' }, { do: 'buff', buff: 'slow', dur: 3, on: 'target' }] });
ab('tremolo', 'Тремоло', 'bolt:#8fd8d0', { desc: 'Играет быстро и бьёт так же.', price: 'Музыка не умолкает: шаг становится медленнее.', target: 'self', cd: 16, mana: 35, ai: 'fight', effects: [{ do: 'buff', buff: 'tremolo', dur: [6, 8, 10], on: 'self' }, { do: 'buff', buff: 'music', dur: [6, 8, 10], on: 'self' }] });
ab('serenade', 'Болотная серенада', 'drop:#8fd8d0', { desc: 'Свои на площади слушают и лечатся.', target: 'point', range: 7, radius: 3, cd: 14, mana: 45, ai: 'heal', effects: [{ do: 'zone', fx: 'water', radius: 3, dur: 6, heal: [10, 16, 24] }] });
ult('overture', 'Болотная увертюра', 'star:#8fd8d0', { desc: 'Враги вокруг засыпают и получают урон, свои спешат.', target: 'self', radius: 6, cd: 100, mana: 100, ai: 'fight', effects: [{ do: 'damage', n: 100, on: 'area', radius: 6 }, { do: 'buff', buff: 'sleep', dur: 3, on: 'area', radius: 6, side: 'enemy' }, { do: 'buff', buff: 'haste', dur: 10, on: 'area', radius: 6, side: 'ally' }] });

ab('clip', 'Скрепка', 'clip:#c8d2e0', { desc: 'Скрепляет врага с местом: урон, и секунды он не двигается.', target: 'enemy', range: 7, cd: 11, mana: 40, ai: 'nuke', effects: [{ do: 'damage', n: [55, 95, 140], on: 'target' }, { do: 'buff', buff: 'stun', dur: [1.5, 2, 2.5], on: 'target' }] });
ab('folder', 'В папку', 'sheet:#e0b25c', { desc: 'Своих рядом укрывает папка: броня.', price: 'В папке тесно, ходится чуть медленнее.', target: 'self', radius: 4, cd: 16, mana: 45, ai: 'fight', effects: [{ do: 'buff', buff: 'foldered', dur: [7, 9, 12], on: 'area', radius: 4, side: 'ally' }] });
ab('absent', 'Не числюсь', 'eye:#c8d2e0', { desc: 'Тихона нет в ведомости, и никто его не видит.', price: 'Удар снимает.', target: 'self', cd: 18, mana: 35, ai: 'flee', effects: [{ do: 'buff', buff: 'absent', dur: [5, 8, 11], on: 'self' }] });
ult('overtime', 'Сверхурочные', 'star:#e0b25c', { desc: 'Клерки выходят из-за столов, а свои рядом спешат домой.', target: 'self', cd: 100, mana: 100, ai: 'fight', effects: [{ do: 'summon', unit: 'klerk', n: 4, dur: 25 }, { do: 'buff', buff: 'haste', dur: 15, on: 'area', radius: 8, side: 'ally' }] });

ab('comb', 'Начёс', 'comb:#e8d9b0', { desc: 'Коронный удар расчёской: большой урон.', target: 'enemy', range: 1.6, cd: 12, mana: 25, ranks: 1, ai: 'nuke', effects: [{ do: 'damage', n: 90, on: 'target' }] });
ab('bow', 'Смычок', 'note:#8fd8d0', { desc: 'Двенадцать секунд рядом не слышно жаб.', target: 'self', radius: 8, cd: 20, mana: 25, ranks: 1, effects: [{ do: 'buff', buff: 'music', dur: 12, on: 'self' }] });

ab('snort', 'Фыркнуть', 'cloud:#e8cfa0', { desc: 'Громко фыркает: враги рядом пугаются и убегают.', price: 'Матёрых и начальство фырканьем не проймёшь.', target: 'self', radius: 4.2, cd: 13, mana: 40, ai: 'fight', effects: [{ do: 'damage', n: [20, 35, 50], on: 'area', radius: 4.2 }, { do: 'buff', buff: 'panic', dur: [2, 2.8, 3.6], on: 'area', radius: 4.2, side: 'enemy' }] });
ab('flop', 'Кулебякнуться', 'stop:#e8cfa0', { desc: 'Заваливается набок: урон и оглушение вокруг.', price: 'Потом секунду лежит и думает.', target: 'self', radius: 2.8, cd: 12, mana: 45, ai: 'fight', effects: [{ do: 'damage', n: [60, 100, 145], on: 'area', radius: 2.8 }, { do: 'buff', buff: 'stun', dur: [1.2, 1.6, 2], on: 'area', radius: 2.8, side: 'enemy' }, { do: 'buff', buff: 'flopped', dur: 1, on: 'self' }] });
ab('nap', 'Вздремнуть', 'moon:#e8cfa0', { desc: 'Засыпает на месте и быстро поправляется. Спящую бить почти бесполезно.', price: 'Пока спит, не дерётся.', target: 'self', cd: 22, mana: 40, ai: 'hurt', effects: [{ do: 'buff', buff: 'napping', dur: [4, 5, 6], on: 'self' }] });
ult('bigsnore', 'Большой храп', 'star:#e8cfa0', { desc: 'Враги вокруг засыпают, свои отдыхают и лечатся.', target: 'self', radius: 6, cd: 95, mana: 100, ai: 'fight', effects: [{ do: 'buff', buff: 'sleep', dur: 4.5, on: 'area', radius: 6, side: 'enemy' }, { do: 'zone', fx: 'pollen', radius: 6, dur: 7, heal: 26 }] });

ab('wedge', 'Ломтик', 'loaf:#ffd23f', { desc: 'Отламывает своим по ломтику: лечит на площади.', price: 'Отламывает от себя: теряет чуть здоровья.', target: 'point', range: 7, radius: 2.6, cd: 11, mana: 45, ai: 'heal', effects: [{ do: 'heal', n: [75, 125, 185], on: 'area', radius: 2.6 }, { do: 'hurt', pct: 0.05 }] });
ab('rind', 'Корка', 'shield:#ffd23f', { desc: 'Союзник покрывается коркой: броня.', target: 'ally', range: 7, cd: 12, mana: 35, ai: 'buff', effects: [{ do: 'buff', buff: 'rind', dur: [8, 11, 14], on: 'target' }] });
ab('pages', 'Пажи, ко мне', 'hat:#ffd23f', { desc: 'Прибегают сырные пажи.', price: 'Через полминуты у них обед.', target: 'self', cd: 32, mana: 65, ai: 'fight', effects: [{ do: 'summon', unit: 'syrok', n: [1, 2, 3], dur: 28 }] });
ult('trick', 'Трюк', 'star:#ffd23f', { desc: 'Двойники у пяти бойцов рядом, а свои на миг исчезают.', target: 'self', radius: 7, cd: 100, mana: 100, ai: 'fight', effects: [{ do: 'clone', dur: 20, on: 'area', n: 5 }, { do: 'heal', n: 160, on: 'area', radius: 7 }, { do: 'buff', buff: 'vanish', dur: 3, on: 'area', radius: 7, side: 'ally' }] });

ab('blot', 'Клякса', 'drop:#7a6bd0', { desc: 'Чернила под ноги: враги вязнут и хуже бьют.', target: 'point', range: 7, radius: 3, cd: 13, mana: 45, ai: 'area', effects: [{ do: 'damage', n: [30, 50, 75], on: 'area', radius: 3 }, { do: 'buff', buff: 'slow', dur: [4, 6, 8], on: 'area', radius: 3, side: 'enemy' }, { do: 'buff', buff: 'ashamed', dur: [4, 6, 8], on: 'area', radius: 3, side: 'enemy' }] });
ab('cross', 'Вычеркнуть', 'cross:#7a6bd0', { desc: 'Зачёркивает врага: урон, и тот на миг забывает, что он тут есть.', target: 'enemy', range: 7, cd: 10, mana: 45, ai: 'nuke', effects: [{ do: 'damage', n: [70, 115, 165], on: 'target' }, { do: 'buff', buff: 'stun', dur: [0.8, 1.1, 1.4], on: 'target' }] });
ab('inkeat', 'Съесть чернила', 'bowl:#7a6bd0', { desc: 'Лечится и получает 60 духа.', price: 'Секунду облизывается.', target: 'self', cd: 24, mana: 0, ai: 'hurt', effects: [{ do: 'heal', n: [70, 120, 180], on: 'self' }, { do: 'mana', n: 60 }, { do: 'buff', buff: 'stun', dur: 0.9, on: 'self' }] });
ult('clean', 'Набело', 'star:#7a6bd0', { desc: 'Переписывает последние минуты: свои целы и спешат, враги не помнят, куда шли.', target: 'self', radius: 8, cd: 100, mana: 100, ai: 'fight', effects: [{ do: 'heal', n: 260, on: 'area', radius: 8 }, { do: 'buff', buff: 'haste', dur: 12, on: 'area', radius: 8, side: 'ally' }, { do: 'buff', buff: 'lost', dur: 3, on: 'area', radius: 8, side: 'enemy' }] });

ab('acorn', 'Жёлудь в лоб', 'acorn:#d9a05b', { desc: 'Выбивает из врага дух и бьёт на столько же. Простому бойцу просто больно.', target: 'enemy', range: 7, cd: 10, mana: 40, ai: 'nuke', effects: [{ do: 'damage', n: [35, 60, 90], on: 'target' }, { do: 'burn', n: [40, 65, 90], on: 'target' }] });
ab('hollow', 'Вид из дупла', 'eye:#ffcf6b', { desc: 'Враги на площади у всех на виду: прятаться бесполезно. Немного жжёт глаза.', target: 'point', range: 9, radius: 4.5, cd: 14, mana: 45, ai: 'area', effects: [{ do: 'damage', n: [25, 45, 70], on: 'area', radius: 4.5 }, { do: 'buff', buff: 'bare', dur: [8, 11, 14], on: 'area', radius: 4.5, side: 'enemy' }] });
ab('favor', 'Свои люди', 'hand:#ffcf6b', { desc: 'Замолвит слово: со своих на площади слетают чужие чары, и всем легче.', price: 'Слово стоит 15 кукичей.', target: 'point', range: 7, radius: 3.2, cd: 14, mana: 45, cost: { kuk: 15 }, ai: 'heal', effects: [{ do: 'purge', on: 'area', radius: 3.2, side: 'ally' }, { do: 'heal', n: [40, 65, 95], on: 'area', radius: 3.2 }] });
ult('audit', 'Учёт в дупле', 'star:#ffcf6b', { desc: 'Врагов на площади пересчитывают: дух уходит, умения не работают.', target: 'point', range: 8, radius: 5, cd: 100, mana: 100, ai: 'area', effects: [{ do: 'damage', n: 80, on: 'area', radius: 5 }, { do: 'burn', n: 120, on: 'area', radius: 5 }, { do: 'buff', buff: 'mute', dur: 4, on: 'area', radius: 5, side: 'enemy' }] });

ab('unlist', 'Вычеркнуть из штата', 'cross:#c9a0ff', { desc: 'Урон, и все усиления врага не считаются. Двойника или временного вычёркивает совсем.', target: 'enemy', range: 7, cd: 10, mana: 45, ai: 'nuke', effects: [{ do: 'purge', on: 'target', side: 'enemy' }, { do: 'dismiss', on: 'target' }, { do: 'damage', n: [80, 130, 185], on: 'target' }] });
ab('hush', 'Тише, идёт приём', 'stop:#c9a0ff', { desc: 'Враги на площади получают по выговору и молчат: умения не работают.', price: 'Говорит шёпотом и сама идёт медленнее.', target: 'point', range: 7, radius: 3, cd: 17, mana: 55, ai: 'area', effects: [{ do: 'damage', n: [45, 75, 105], on: 'area', radius: 3 }, { do: 'buff', buff: 'mute', dur: [2, 3, 4], on: 'area', radius: 3, side: 'enemy' }, { do: 'buff', buff: 'sad', dur: 2, on: 'self' }] });
ab('spravka', 'Справка с печатью', 'sheet:#e8d9ff', { desc: 'Снимает с союзника чужие чары, лечит и даёт броню.', target: 'ally', range: 7, cd: 13, mana: 35, ai: 'buff', effects: [{ do: 'purge', on: 'target', side: 'ally' }, { do: 'heal', n: [70, 115, 165], on: 'target' }, { do: 'buff', buff: 'foldered', dur: [6, 8, 10], on: 'target' }] });
ult('rgamso', 'РГАМСО', 'star:#c9a0ff', { desc: 'Список на площади: временные вычеркнуты, остальные не могут сойти с места и теряют усиления.', target: 'point', range: 8, radius: 4.5, cd: 100, mana: 100, ai: 'area', effects: [{ do: 'dismiss', on: 'area', radius: 4.5 }, { do: 'purge', on: 'area', radius: 4.5, side: 'enemy' }, { do: 'damage', n: 150, on: 'area', radius: 4.5 }, { do: 'buff', buff: 'stuck', dur: 3.5, on: 'area', radius: 4.5, side: 'enemy' }] });

ab('charm', 'Ложка на удачу', 'spoon:#e0e4ea', { desc: 'Союзник с ложкой в кармане: чужие чары слетают, новые не берут.', price: 'Ложку потом надо вернуть.', target: 'ally', range: 7, cd: 18, mana: 45, ai: 'buff', effects: [{ do: 'purge', on: 'target', side: 'ally' }, { do: 'buff', buff: 'lucky', dur: [3, 4, 5], on: 'target' }] });
ab('ladle', 'Черпак', 'bowl:#e0e4ea', { desc: 'Прихлопывает врага черпаком: урон, и тот прилипает к месту.', target: 'enemy', range: 3, cd: 11, mana: 45, ai: 'nuke', effects: [{ do: 'damage', n: [65, 105, 150], on: 'target' }, { do: 'buff', buff: 'stuck', dur: [1.5, 2, 2.5], on: 'target' }] });
ab('chime', 'Перезвон', 'ring:#e0e4ea', { desc: 'Звенит всеми ложками сразу: урон вокруг, враги бьют слабее.', target: 'self', radius: 3, cd: 13, mana: 45, ai: 'fight', effects: [{ do: 'damage', n: [40, 65, 95], on: 'area', radius: 3 }, { do: 'buff', buff: 'grim', dur: [4, 5, 6], on: 'area', radius: 3, side: 'enemy' }] });
ult('tenspoons', 'Полный прибор', 'star:#e0e4ea', { desc: 'Всем рядом по ложке: пять секунд чужие умения их не берут, бьют чаще.', target: 'self', radius: 7, cd: 100, mana: 100, ai: 'fight', effects: [{ do: 'purge', on: 'area', radius: 7, side: 'ally' }, { do: 'buff', buff: 'lucky', dur: 5, on: 'area', radius: 7, side: 'ally' }, { do: 'buff', buff: 'drum', dur: 10, on: 'area', radius: 7, side: 'ally' }] });

ab('notpass', 'Не пущу', 'hand:#b7a6d9', { desc: 'Враги вокруг прилипают к месту.', price: 'Филипп тоже никуда не торопится.', target: 'self', radius: 3.2, cd: 14, mana: 50, ai: 'fight', effects: [{ do: 'damage', n: [30, 50, 75], on: 'area', radius: 3.2 }, { do: 'buff', buff: 'stuck', dur: [1.5, 2, 2.5], on: 'area', radius: 3.2, side: 'enemy' }, { do: 'buff', buff: 'sad', dur: 1.5, on: 'self' }] });
ab('newface', 'Чужое лицо', 'mask:#b7a6d9', { desc: 'Примеряет лицо врага: урон, а все его усиления переходят Филиппу.', target: 'enemy', range: 5, cd: 12, mana: 45, ai: 'nuke', effects: [{ do: 'steal' }, { do: 'damage', n: [55, 90, 130], on: 'target' }] });
ab('crowd', 'Лиц много', 'eye:#b7a6d9', { desc: 'Одно лицо отходит в сторону и дерётся само.', price: 'Отдаёт десятую часть здоровья.', target: 'self', cd: 26, mana: 60, ai: 'fight', effects: [{ do: 'clone', dur: [16, 22, 28], on: 'self' }, { do: 'hurt', pct: 0.1 }] });
ult('opinion', 'Мнение одно', 'star:#b7a6d9', { desc: 'Все враги вокруг смотрят на Филиппа и не могут бить. Сам он крепчает.', target: 'self', radius: 5.5, cd: 100, mana: 100, ai: 'fight', effects: [{ do: 'buff', buff: 'shame', dur: 4, on: 'area', radius: 5.5, side: 'enemy' }, { do: 'buff', buff: 'jelly', dur: 8, on: 'self' }] });

export const ABILITIES: Readonly<Record<string, AbilityDef>> = list;

export const BUFFS: Readonly<Record<string, BuffDef>> = {
  sleep: { name: 'Спит', good: false, stun: true, wakes: true },
  sneeze: { name: 'Чихает', good: false, stun: true },
  stun: { name: 'Оглушён', good: false, stun: true },
  eating: { name: 'Ест', good: false, stun: true },
  shame: { name: 'Стыдно', good: false, disarm: true },
  sad: { name: 'Грустит', good: false, speed: 0.6 },
  slow: { name: 'Медленный', good: false, speed: 0.5, atk: 0.75 },
  ashamed: { name: 'Раскритикован', good: false, dmg: 0.75, armor: -4 },
  split: { name: 'Пара разбита', good: false, split: true },
  panic: { name: 'Боится', good: false, panic: true },
  lost: { name: 'Сбился с пути', good: false, panic: true, lost: true },
  grim: { name: 'Без улыбки', good: false, dmg: 0.8, speed: 0.9 },
  dewstep: { name: 'Идёт по росе', good: true, invis: true, speed: 1.3 },
  vanish: { name: 'Исчез', good: true, invis: true, speed: 1.1 },
  absent: { name: 'Не числится', good: true, invis: true, speed: 1.15 },
  foldered: { name: 'В папке', good: true, armor: 7, speed: 0.95 },
  melted: { name: 'Лужа', good: true, invis: true, disarm: true, hps: 22, speed: 0.8 },
  flopped: { name: 'Кулебякнулась', good: true, stun: true, armor: 6 },
  napping: { name: 'Дремлет', good: true, stun: true, hps: 45, armor: 12 },
  rind: { name: 'В корке', good: true, armor: 10 },
  steady: { name: 'Спокоен', good: true, armor: 2, hps: 1.5 },
  gycha: { name: 'Поел гычи', good: true, hps: 5 },
  acrid: { name: 'Задело за живое', good: false, speed: 0.75, dmg: 0.7 },
  proud: { name: 'Не обиделся', good: true, dmg: 1.2, armor: 3 },
  sweet: { name: 'Наелась огузков', good: true, speed: 1.15, dmg: 1.15, hps: 4 },
  haste: { name: 'Спешит', good: true, speed: 1.3 },
  pressed: { name: 'Нажат', good: true, speed: 1.4, atk: 1.5 },
  overdrive: { name: 'До упора', good: true, speed: 1.4, atk: 1.5, then: { buff: 'slow', dur: 5 } },
  brave: { name: 'Отважен', good: true, dmg: 1.5, then: { buff: 'stun', dur: 3 } },
  hands: { name: 'На руках', good: true, speed: 1.6, dmg: 1.25 },
  holes: { name: 'Дырявый', good: true, armor: 12 },
  jelly: { name: 'В желе', good: true, armor: 8, speed: 0.92 },
  luxury: { name: 'Роскошь', good: true, scaled: true },
  drum: { name: 'Барабанная дробь', good: true, atk: 1.25 },
  kashka: { name: 'Кашка', good: true, hps: 2.5 },
  smile: { name: 'Улыбается', good: true, dmg: 1.12 },
  petted: { name: 'Погладил кокшу', good: true, speed: 1.1, hps: 3 },
  music: { name: 'Играет', good: true, speed: 0.85 },
  aria: { name: 'Слушает арию', good: true, dmg: 1.3, armor: 4 },
  tremolo: { name: 'Тремоло', good: true, atk: 1.6 },
  rest: { name: 'Сапоги', good: true, speed: 1.25 },
  fed: { name: 'Наелся мякиша', good: true, speed: 1.2 },
  myakish: { name: 'Жуёт мякиш', good: true, hps: 5 },
  mute: { name: 'Молчит', good: false, mute: true },
  stuck: { name: 'Прилип', good: false, root: true },
  bare: { name: 'На виду', good: false, bare: true },
  dry: { name: 'Не лечится', good: false, dry: true },
  lucky: { name: 'С ложкой: умения не берут', good: true, ward: true },
  sieve: { name: 'Дырявый: умения мимо', good: true, ward: true, armor: 7 },
};

export const ITEMS: Readonly<Record<string, ItemDef>> = {
  kashka: { id: 'kashka', name: 'Кашка на вынос', desc: 'Лечит героя на 250.', cost: { kuk: 60 }, effects: [{ do: 'heal', n: 250, on: 'self' }] },
  rascheska: { id: 'rascheska', name: 'Запасная расчёска', desc: 'Герой бьёт на 8 сильнее, а бобылей кокает вдвое больнее.', cost: { kuk: 140 }, dmg: 8, kok: 2 },
  shapec: { id: 'shapec', name: 'Шапец', desc: 'Надевается, и становится спокойнее. Броня +4.', cost: { kuk: 120 }, armor: 4 },
  sapogi: { id: 'sapogi', name: 'Чужие сапоги', desc: 'Одноразовый разбег на 12 секунд.', cost: { kuk: 50 }, effects: [{ do: 'buff', buff: 'rest', dur: 12, on: 'self' }] },
  meshok: { id: 'meshok', name: 'Пыльцевой мешок', desc: 'Вдохнуть: +150 духа.', cost: { kuk: 40, eda: 30 }, effects: [{ do: 'mana', n: 150 }] },
  svistok: { id: 'svistok', name: 'Свисток', desc: 'Свистнуть, и герой через секунду дома, у главного здания.', cost: { kuk: 70 }, effects: [{ do: 'recall' }] },
  listok: { id: 'listok', name: 'Чистый лист', desc: 'Герой забывает все умения и учится заново. Развилки остаются.', cost: { kuk: 80 }, effects: [{ do: 'respec' }] },
  shlyapa: { id: 'shlyapa', name: 'Чужая шляпа', desc: 'Здоровье +150. Шляпа велика, но держит удар.', cost: { kuk: 150 }, hp: 150 },
  kolokol: { id: 'kolokol', name: 'Колокольчик', desc: 'Ходит на 12% быстрее: под звон шагается легче.', cost: { kuk: 130 }, speed: 0.12 },
  korka: { id: 'korka', name: 'Сырная корка', desc: 'Бьёт на 15% чаще. Корку грызут между ударами.', cost: { kuk: 140, eda: 40 }, atk: 0.15 },
  glaz: { id: 'glaz', name: 'Глаз ОНО', desc: 'На 10 секунд видна вся карта. ОНО смотрит, но не за вас.', cost: { kuk: 60, eda: 60 }, effects: [{ do: 'reveal', dur: 10 }] },
  perchatka: { id: 'perchatka', name: 'Перчатка Кривина', desc: 'Урон +14. Без перчаток Кривин курсор не трогает.', cost: { kuk: 240, eda: 80 }, dmg: 14 },
  berushi: { id: 'berushi', name: 'Беруши', desc: 'Одноразовые. Четыре секунды чужие умения не берут. Против тех, кто бьёт умениями.', cost: { kuk: 90, eda: 20 }, effects: [{ do: 'purge', on: 'self', side: 'ally' }, { do: 'buff', buff: 'lucky', dur: 4, on: 'self' }] },
  venik: { id: 'venik', name: 'Веник', desc: 'Одноразовый. Сметает с героя чужие чары, даже если он оглушён. Против тех, кто путает.', cost: { kuk: 55 }, effects: [{ do: 'purge', on: 'self', side: 'ally' }] },
  muka: { id: 'muka', name: 'Горсть муки', desc: 'Одноразовая. Враги вокруг десять секунд на виду. Против тех, кто прячется.', cost: { kuk: 45, eda: 10 }, effects: [{ do: 'buff', buff: 'bare', dur: 10, on: 'area', radius: 8, side: 'enemy' }] },
  sol: { id: 'sol', name: 'Солонка', desc: 'Урон +5. Кого герой ударил, тот три секунды почти не лечится. Против лекарей.', cost: { kuk: 150, eda: 30 }, dmg: 5, dry: 3 },
};
