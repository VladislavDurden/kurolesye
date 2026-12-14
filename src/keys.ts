export type BindId = 'up' | 'down' | 'left' | 'right' | 'hero' | 'idle' | 'tab' | 'pause' | 'chat' | `c${number}`;

const CELLS = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyZ', 'KeyX', 'KeyC', 'KeyV'];

export const BINDS: { id: BindId; name: string; def: string }[] = [
  { id: 'up', name: 'Камера вверх', def: 'ArrowUp' },
  { id: 'down', name: 'Камера вниз', def: 'ArrowDown' },
  { id: 'left', name: 'Камера влево', def: 'ArrowLeft' },
  { id: 'right', name: 'Камера вправо', def: 'ArrowRight' },
  { id: 'hero', name: 'Найти героя, пропустить реплику', def: 'Space' },
  { id: 'idle', name: 'Следующий рабочий без дела', def: 'Period' },
  { id: 'tab', name: 'Вид юнитов в отряде', def: 'Tab' },
  { id: 'pause', name: 'Пауза', def: 'KeyP' },
  { id: 'chat', name: 'Чат в бою по сети', def: 'Enter' },
  ...CELLS.map((def, i) => ({ id: `c${i}` as BindId, name: `Панель: ряд ${Math.floor(i / 4) + 1}, кнопка ${(i % 4) + 1}`, def })),
];

const DEFAULTS = Object.fromEntries(BINDS.map((b) => [b.id, b.def])) as Record<BindId, string>;
let map: Record<BindId, string> = { ...DEFAULTS };

export const loadKeys = (custom: Record<string, string>): void => {
  map = { ...DEFAULTS };
  for (const b of BINDS) if (typeof custom[b.id] === 'string' && usable(custom[b.id])) map[b.id] = custom[b.id];
};

export const customKeys = (): Record<string, string> => Object.fromEntries(BINDS.filter((b) => map[b.id] !== b.def).map((b) => [b.id, map[b.id]]));

export const keyOf = (id: BindId): string => map[id];

export const actionOf = (code: string): BindId | null => BINDS.find((b) => map[b.id] === code)?.id ?? null;

export const isCell = (id: string): boolean => /^c\d+$/.test(id);

export const cellOf = (code: string): number => {
  const a = actionOf(code);
  return a && isCell(a) ? Number(a.slice(1)) : -1;
};

export const usable = (code: string): boolean => !/^(Escape|Digit\d|Shift|Control|Alt|Meta|OS|CapsLock|Fn)/.test(code) && code !== '';

export const bind = (id: BindId, code: string): void => {
  const other = actionOf(code);
  if (other && other !== id) map[other] = map[id];
  map[id] = code;
};

const NAMES: Record<string, string> = {
  Space: 'Пробел',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  Period: '.',
  Comma: ',',
  Slash: '/',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  BracketLeft: '[',
  BracketRight: ']',
  Minus: '-',
  Equal: '=',
  Backquote: '`',
  Backspace: 'Backspace',
  NumpadEnter: 'Enter',
};

export const label = (code: string): string => {
  if (NAMES[code]) return NAMES[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Numpad')) return `Num ${code.slice(6)}`;
  return code;
};

export const short = (code: string): string => {
  const s = label(code);
  return s.length > 3 ? s.slice(0, 3) : s;
};
