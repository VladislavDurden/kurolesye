import type { UnitDef } from '../sim/types';

export type Tag = 'invis' | 'summon' | 'heal' | 'spell' | 'buff' | 'control' | 'tank' | 'attack' | 'mobile';

export const TAGS: Record<Tag, string> = {
  invis: 'прячется',
  summon: 'приводит подмогу',
  heal: 'лечит',
  spell: 'бьёт умениями',
  buff: 'усиливает своих',
  control: 'оглушает и путает',
  tank: 'держит удар',
  attack: 'бьёт с руки',
  mobile: 'убегает',
};

const AGAINST: Record<Tag, string> = {
  invis: 'тех, кто прячется',
  summon: 'двойников и подмоги',
  heal: 'лекарей',
  spell: 'тех, кто бьёт умениями',
  buff: 'тех, кто усиливает своих',
  control: 'тех, кто оглушает и путает',
  tank: 'толстых',
  attack: 'тех, кто бьёт с руки',
  mobile: 'тех, кто убегает',
};

export interface Role {
  role: string;
  is: Tag[];
  vs: Partial<Record<Tag, string>>;
}

export const ROLES: Record<string, Role> = {
  akaky: { role: 'Лекарь', is: ['heal', 'invis'], vs: { attack: 'Грустный взгляд отнимает у него удар' } },
  pedal: { role: 'Разгон', is: ['buff', 'mobile'], vs: { mobile: 'Тормоз приклеивает беглеца к месту' } },
  sator: { role: 'Боец', is: ['control', 'buff'], vs: { summon: 'Колесо бьёт временных намного больнее' } },
  fuks: { role: 'Разведчик', is: ['spell', 'heal'], vs: { invis: 'Вид из дупла показывает невидимых', spell: 'Жёлудь выбивает дух', control: 'Свои люди снимают чужие чары' } },
  krivin: { role: 'Вожак', is: ['buff', 'heal'], vs: { buff: 'Дурной вкус снимает чужие усиления' } },
  medal: { role: 'Убийца', is: ['summon', 'spell'], vs: { heal: 'После кристалла лечение почти не идёт', tank: 'Раскол отнимает долю здоровья' } },
  yashka: { role: 'Контроль', is: ['control', 'summon'], vs: { mobile: 'Печать и протокол не дают уйти', summon: 'Закрытое дело бьёт временных намного больнее' } },
  kadry: { role: 'Запреты', is: ['spell'], vs: { spell: 'На приёме умения не работают', summon: 'Вычеркнутый двойник пропадает сразу', buff: 'Вычёркивает вместе с усилениями' } },
  fantas: { role: 'Иллюзии', is: ['summon', 'invis'], vs: { control: 'Исчезнувший теряет все чужие чары', summon: 'Кольцо бьёт временных намного больнее' } },
  edgar: { role: 'Набег', is: ['summon', 'mobile', 'heal'], vs: { control: 'Бочка смывает чужие чары', tank: 'На руках от толстого уходит, а коровы держат' } },
  joe: { role: 'Танк', is: ['tank', 'attack'], vs: { heal: 'В сырном духе почти не лечится', spell: 'Умения пролетают сквозь дырки' } },
  pompo: { role: 'Защитник', is: ['tank'], vs: { spell: 'Ложка на удачу не пускает чужие умения', control: 'С ложкой не оглушить и не запутать' } },
  rudessa: { role: 'Проклятия', is: ['spell'], vs: { invis: 'На тёплых следах видно любого', attack: 'Босой наговор ослабляет удар' } },
  zhele: { role: 'Стена', is: ['tank', 'heal'], vs: { control: 'Желейные латы снимают чужие чары', mobile: 'Всплеск и потоп вяжут ноги' } },
  skrip: { role: 'Стрелок', is: ['attack'], vs: { spell: 'После струны враг молчит', tank: 'Тремоло пилит долго и часто' } },
  liki: { role: 'Привратник', is: ['tank', 'summon'], vs: { buff: 'Чужое лицо забирает усиления себе', attack: 'При одном мнении никто не бьёт', mobile: 'Мимо него не пройти' } },
};

const hits = (a: Role, b: Role): Tag[] => b.is.filter((t) => a.vs[t]);

export const edge = (a: string, b: string): number => {
  const x = ROLES[a];
  const y = ROLES[b];
  return x && y ? hits(x, y).length - hits(y, x).length : 0;
};

export const why = (a: string, b: string): string => {
  const x = ROLES[a];
  const y = ROLES[b];
  if (!x || !y) return '';
  return hits(x, y).map((t) => x.vs[t]!).join('. ');
};

export const strong = (id: string): string => Object.keys(ROLES[id]?.vs ?? {}).map((t) => AGAINST[t as Tag]).join(', ');

export const best = (pool: readonly string[], foes: readonly string[]): string[] => {
  const sum = (id: string) => foes.reduce((n, q) => n + edge(id, q), 0);
  return [...pool].sort((a, b) => sum(b) - sum(a) || pool.indexOf(a) - pool.indexOf(b));
};

export const isHero = (d: UnitDef): boolean => !!d.hero && !!ROLES[d.id];
