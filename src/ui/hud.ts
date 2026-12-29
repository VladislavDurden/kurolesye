import { keyOf, short } from '../keys';
import { panelTop } from './scale';
import { ABILITIES, BUFFS, ITEMS } from '../data/abilities';
import { FACTIONS } from '../data/factions';
import { ROLES, edge, strong, why } from '../data/counters';
import { UNITS, def } from '../data/units';
import type { Entity } from '../sim/entity';
import { T } from '../sim/grid';
import { HUMAN, val } from '../sim/types';
import type { AbilityDef, Cost, Num } from '../sim/types';
import { FEAST, LEVELS, OF_RES, SEATS } from '../sim/world';
import type { World } from '../sim/world';
import type { Game } from '../game';
import { ITEM_ICONS, icon } from './icons';
import { VOICES } from '../data/voices';

export interface Cell {
  img: string;
  pic?: boolean;
  title: string;
  desc?: string;
  price?: string;
  cost?: string;
  err?: string | null;
  cool?: number;
  badge?: string;
  plus?: () => void;
  sel?: boolean;
  run: () => void;
}


const el = (cls: string, parent: HTMLElement): HTMLDivElement => {
  const d = document.createElement('div');
  d.className = cls;
  parent.append(d);
  return d;
};

const num = (x: number): string => String(Math.round(x * 10) / 10).replace('.', ',');

const steps = (a: AbilityDef, r: number): string => {
  const out: string[] = [];
  const row = (label: string, n: Num | undefined) => {
    if (!Array.isArray(n)) return;
    out.push(`${label}: ${n.map((x, i) => (i + 1 === r ? `<b>${num(x)}</b>` : num(x))).join(' / ')}`);
  };
  for (const f of a.effects) {
    if (f.do === 'damage' && !f.pct) row('урон', f.n);
    if (f.do === 'heal') row('лечение', f.n);
    if (f.do === 'zone') row('лечение в секунду', f.heal);
    if (f.do === 'buff' && (f.on !== 'self' || BUFFS[f.buff].good)) row(`${BUFFS[f.buff].name.toLowerCase()}, с`, f.dur);
    if (f.do === 'summon') {
      row('сколько', f.n);
      row('живут, с', f.dur);
    }
    if (f.do === 'clone') row('двойник живёт, с', f.dur);
  }
  if (Array.isArray(a.aura?.k)) row('прибавка, %', a.aura.k.map((x) => x * 100));
  return out.length ? `<small class="steps">${out.join('<br>')}</small>` : '';
};

const costText = (c: Cost | undefined, food?: number): string => {
  const p: string[] = [];
  if (c?.kuk) p.push(`${c.kuk} кукичей`);
  if (c?.les) p.push(`${c.les} дерева`);
  if (c?.eda) p.push(`${c.eda} еды`);
  if (food) p.push(`${food} кашки`);
  return p.join(', ');
};

export const rivals = (w: World): string[] => {
  const ids = w.list.filter((e) => !e.dead && e.def.hero && !e.expire && e.owner !== 2 && w.hostile(w.me, e.owner)).map((e) => e.def.id);
  for (const p of w.players) if (p.id < 2 && w.hostile(w.me, p.id)) ids.push(...p.fallen.map((f) => f.def));
  return [...new Set(ids)];
};

const counterText = (id: string, foes: string[]): string => {
  const r = ROLES[id];
  if (!r) return '';
  const names = (l: string[]) => l.map((q) => def(q).name).join(', ');
  const good = foes.filter((q) => edge(id, q) > 0);
  const bad = foes.filter((q) => edge(id, q) < 0);
  return `<small class="steps"><b>${r.role}.</b> Хорош против ${strong(id)}.${good.length ? `<br><i class="good">Сейчас силён против: ${names(good)}. ${why(id, good[0])}.</i>` : ''}${bad.length ? `<br><i class="bad">Сейчас слаб против: ${names(bad)}. ${why(bad[0], id)}.</i>` : ''}</small>`;
};

const MINI = ['#4c7352', '#97784f', '#2d6276', '#24463a', '#57525e', '#5aa08d', '#5f5838', '#8a8076'];

export class Hud {
  portraits: Record<string, string> = {};
  cells: (Cell | null)[] = [];
  bark: { id: number; text: string; till: number } | null = null;
  private readonly top: HTMLDivElement;
  private readonly meter: HTMLDivElement;
  private readonly goals: HTMLDivElement;
  private readonly heroes: HTMLDivElement;
  private readonly talkBox: HTMLDivElement;
  private readonly toast: HTMLDivElement;
  private readonly mini: HTMLCanvasElement;
  private readonly info: HTMLDivElement;
  private readonly cmd: HTMLDivElement;
  private readonly tip = document.getElementById('tip')!;
  private queue: { who: string; text: string }[] = [];
  private line: { who: string; text: string; t: number; hold: number } | null = null;
  private html = new Map<HTMLElement, string>();
  private miniBase: ImageData | null = null;
  private tipOf = -1;

  constructor(private readonly g: Game, readonly root: HTMLElement) {
    this.top = el('top frame', root);
    this.meter = el('meter frame', root);
    this.goals = el('goals frame', root);
    this.heroes = el('heroes', root);
    this.talkBox = el('talk page', root);
    this.toast = el('toast', root);
    const bar = el('bar frame', root);
    const m = el('mini', bar);
    this.mini = document.createElement('canvas');
    m.append(this.mini);
    this.info = el('info', bar);
    this.cmd = el('cmd', bar);
    this.tip.className = 'frame';
    this.wire(m);
  }

  private wire(m: HTMLElement): void {
    const at = (e: PointerEvent): [number, number] => {
      const r = this.mini.getBoundingClientRect();
      const w = this.g.world!;
      return [((e.clientX - r.left) / r.width) * w.grid.w, ((e.clientY - r.top) / r.height) * w.grid.h];
    };
    m.addEventListener('pointerdown', (e) => {
      const [x, y] = at(e);
      if (e.button === 2) this.g.rightAt(x, y, 0, e.shiftKey);
      else if (this.g.mode) this.g.applyMode(x, y, null, e.shiftKey);
      else {
        this.g.lookAt(x, y);
        m.setPointerCapture(e.pointerId);
      }
    });
    m.addEventListener('pointermove', (e) => {
      if (e.buttons & 1 && m.hasPointerCapture(e.pointerId)) this.g.lookAt(...at(e));
    });
    this.cmd.addEventListener('pointerdown', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('.cell');
      if (!b) return;
      const c = this.cells[Number(b.dataset.i)];
      if (!c) return;
      if ((e.target as HTMLElement).classList.contains('plus')) c.plus?.();
      else this.press(Number(b.dataset.i));
    });
    this.cmd.addEventListener('pointerover', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('.cell');
      this.tipOf = b ? Number(b.dataset.i) : -1;
      this.drawTip();
    });
    this.cmd.addEventListener('pointerleave', () => {
      this.tipOf = -1;
      this.drawTip();
    });
    this.talkBox.addEventListener('pointerdown', () => this.skip());
    this.heroes.addEventListener('pointerdown', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-id]');
      if (b) {
        const x = this.g.world!.get(Number(b.dataset.id));
        if (!x) return;
        if (this.g.sel.has(x.id) && this.g.sel.size === 1) this.g.lookAt(x.x, x.y);
        this.g.select([x.id]);
      }
      if ((e.target as HTMLElement).closest('.idle')) this.g.nextIdle();
    });
    this.info.addEventListener('pointerdown', (e) => {
      const t = e.target as HTMLElement;
      const mate = t.closest<HTMLElement>('[data-mate]');
      if (mate) {
        const id = Number(mate.dataset.mate);
        if (e.shiftKey) this.g.select([...this.g.sel].filter((q) => q !== id));
        else this.g.select([id]);
        return;
      }
      const q = t.closest<HTMLElement>('[data-q]');
      const main = this.g.primary();
      if (q && main) this.g.act({ t: 'cancel', id: main.id, n: Number(q.dataset.q) });
      const fk = t.closest<HTMLElement>('[data-fork]');
      if (fk && main) this.g.tell(this.g.act({ t: 'fork', id: main.id, def: fk.dataset.fork }));
      const it = t.closest<HTMLElement>('[data-item]');
      if (it && main) this.g.tell(this.g.act({ t: 'item', id: main.id, n: Number(it.dataset.item) }));
    });
    this.top.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('button')) this.g.pauseMenu();
    });
  }

  private set(node: HTMLElement, html: string): void {
    if (this.html.get(node) === html) return;
    this.html.set(node, html);
    node.innerHTML = html;
  }

  reset(): void {
    this.queue = [];
    this.line = null;
    this.bark = null;
    this.toast.innerHTML = '';
    const { grid } = this.g.world!;
    this.mini.width = grid.w;
    this.mini.height = grid.h;
    const im = new ImageData(grid.w, grid.h);
    for (let i = 0; i < grid.terrain.length; i++) {
      const c = MINI[grid.terrain[i]] ?? MINI[T.grass];
      im.data.set([parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16), 255], i * 4);
    }
    this.miniBase = im;
  }

  say(who: string, text: string): void {
    this.queue.push({ who, text });
  }

  skip(): void {
    if (!this.line) return;
    if (this.line.t * 45 < this.line.text.length) this.line.t = 999;
    else this.line = null;
  }

  get talking(): boolean {
    return !!this.line || this.queue.length > 0;
  }

  note(text: string, bad: boolean): void {
    const last = this.toast.lastElementChild;
    if (last?.textContent === text) return;
    const d = document.createElement('div');
    d.textContent = text;
    if (bad) d.className = 'bad';
    this.toast.append(d);
    while (this.toast.children.length > 4) this.toast.firstElementChild!.remove();
    setTimeout(() => d.remove(), 4200);
  }

  press(i: number): void {
    this.cells = this.compose();
    const c = this.cells[i];
    if (!c) return;
    if (c.err) {
      this.g.tell(c.err);
      return;
    }
    this.g.sound.play('ui');
    c.run();
  }

  private nameOf(who: string): string {
    return VOICES[who]?.name ?? UNITS[who]?.name ?? who;
  }

  face(who: string): { name: string; img: string } {
    return { name: this.nameOf(who), img: this.portraits[VOICES[who]?.pic ?? who] ?? '' };
  }

  tickTalk(dt: number): void {
    if (!this.line && this.queue.length) {
      const q = this.queue.shift()!;
      this.line = { ...q, t: 0, hold: Math.max(1.8, q.text.length / 24 + 1) * (this.queue.length > 2 ? 0.65 : 1) };
      this.g.sound.babble(UNITS[q.who]?.voice ?? VOICES[q.who]?.voice ?? 110, q.text.length);
    }
    const l = this.line;
    if (!l) {
      this.talkBox.hidden = true;
      return;
    }
    l.t += dt;
    if (l.t < 900 && l.t > l.text.length / 45 + l.hold) {
      this.line = null;
      return;
    }
    if (l.t >= 999 && l.t > 999 + l.hold) {
      this.line = null;
      return;
    }
    this.talkBox.hidden = false;
    const shown = l.text.slice(0, Math.floor(l.t * 45));
    const f = this.face(l.who);
    this.set(this.talkBox, `<img src="${f.img}" alt=""><div><b>${f.name}</b><p>${shown}</p></div><small>клик или пробел</small>`);
  }

  private drawTip(): void {
    const c = this.tipOf >= 0 ? this.cells[this.tipOf] : null;
    if (!c) {
      this.tip.hidden = true;
      return;
    }
    this.tip.hidden = false;
    this.set(this.tip, `<b>${c.title}</b>${c.cost ? `<p class="c">${c.cost}</p>` : ''}${c.desc ? `<p>${c.desc}</p>` : ''}${c.price ? `<p class="p">${c.price}</p>` : ''}${c.err ? `<p class="e">${c.err}</p>` : ''}`);
  }

  update(): void {
    const { g } = this;
    const w = g.world!;
    const p = w.players[w.me];
    const r = p.report;
    const day = w.rules.cycle ? (w.night ? 'Ночь' : w.dawn ? 'Рассвет' : 'День') : '';
    const clock = Math.floor(w.tick / 20);
    const eco = w.mine(w.me).some((e) => e.def.drop);
    this.set(
      this.top,
      (eco
        ? `<span title="Кукичи"><img src="${icon('coin:#ff6a5a')}" alt="Кукичи"><b>${Math.floor(p.kuk)}</b></span><span title="Дерево: рабочие рубят лес"><img src="${icon('log:#c98a4e')}" alt="Дерево"><b>${Math.floor(p.les)}</b></span><span title="Еда: звери и пыльцовые поляны"><img src="${icon('ham:#f0b078')}" alt="Еда"><b>${Math.floor(p.eda)}</b></span><span class="${p.food >= p.cap ? 'full' : ''}" title="Кашка: размер войска"><img src="${icon('bowl:#f2e6b8')}" alt="Кашка"><b>${p.food}/${p.cap}</b></span>`
        : '') +
        (r && eco ? `<span title="Мякиши: батраканы получают их за кукиши в конце месяца"><img src="${icon('loaf:#e0b070')}" alt="Мякиши"><b>${p.myak}</b></span><span class="${r.got < r.need && r.at - w.tick < 600 ? 'full' : ''}" title="Бумажки за месяц: сколько перебрано и сколько нужно"><img src="${icon('sheet:#f2ead6')}" alt="Бумажки"><b>${r.got}/${r.need}</b> получка через ${Math.max(0, Math.ceil((r.at - w.tick) / 20))} с</span>` : '') +
        `<span>${day ? `${day}, ` : ''}<b>${Math.floor(clock / 60)}:${String(clock % 60).padStart(2, '0')}</b></span><button>Меню</button>`,
    );

    const ms = g.mission;
    const mt = ms?.meter;
    this.meter.hidden = !mt;
    if (mt) {
      const k = Math.max(0, Math.min(1, mt.value / mt.max));
      this.meter.className = `meter frame${mt.low ? (k < 0.3 ? ' crit' : ' low') : ''}`;
      this.set(this.meter, `${mt.name}<i><u style="width:${Math.round(k * 100)}%"></u></i>`);
    }
    this.goals.hidden = !ms || !ms.goals.length;
    if (ms) this.set(this.goals, `<h4>${ms.def.title}</h4>${[...ms.goals].sort((a, b) => Number(a.id === 'side') - Number(b.id === 'side')).map((q) => (q.id === 'side' ? `<p class="${q.state} side">Поручение: ${q.text}</p>` : `<p class="${q.state}">${q.text}${q.optional ? ' (по желанию)' : ''}</p>`)).join('')}`);

    const hs = w.mine(w.me).filter((e) => e.def.hero && !e.expire);
    const idle = w.mine(w.me).filter((e) => e.def.worker && !e.orders.length).length;
    this.set(
      this.heroes,
      hs.map((e) => `<button class="hero ${g.sel.has(e.id) ? 'on' : ''}" data-id="${e.id}" title="${e.def.name}"><img src="${this.portraits[e.def.id] ?? ''}" alt=""><em class="${e.points || w.forkDue(e) ? 'up' : ''}">${e.level}${e.points || w.forkDue(e) ? '+' : ''}</em><i><u style="width:${Math.round((e.hp / e.maxHp) * 100)}%"></u></i><i><u style="width:${Math.round((e.mana / Math.max(1, e.maxMana)) * 100)}%"></u></i></button>`).join('') +
        (w.rules.skirmish ? rivals(w).map((id) => `<div class="foe" title="Герой соперника: ${def(id).name}. Хорош против ${strong(id)}. Против него: ${FACTIONS[p.side].heroes.filter((q) => edge(q, id) > 0).map((q) => def(q).name).join(', ') || 'беруши и веник из корчмы'}"><img src="${this.portraits[id] ?? ''}" alt="${def(id).name}"></div>`).join('') : '') +
        (idle ? `<button class="btn idle" title="Следующий свободный рабочий (точка)">Без дела: ${idle}</button>` : ''),
    );
    this.drawInfo();
    this.drawCells();
    this.drawTip();
    this.drawMini();
  }

  private drawInfo(): void {
    const { g } = this;
    const w = g.world!;
    const list = [...g.sel].map((id) => w.get(id)).filter((e): e is Entity => !!e);
    const e = g.primary();
    if (!e) {
      this.set(this.info, '');
      return;
    }
    if (list.length > 1) {
      this.set(this.info, `<div class="row">${list.slice(0, 36).map((q) => `<button class="mate ${q.def.id === e.def.id ? 'on' : ''}" data-mate="${q.id}" title="${q.def.name}"><img src="${this.portraits[q.def.id] ?? ''}" alt=""><i><u style="width:${Math.round((q.hp / q.maxHp) * 100)}%"></u></i></button>`).join('')}</div>`);
      return;
    }
    const d = e.def;
    const own = e.owner === w.me;
    let face = `<img src="${this.portraits[d.id] ?? ''}" alt="">`;
    if (d.kind === 'unit' || d.kind === 'building') {
      if (d.hp < 9000) face += `<div>${Math.ceil(e.hp)} / ${e.maxHp}</div>`;
      if (e.maxMana) face += `<div class="mp">${Math.floor(e.mana)} / ${e.maxMana}</div>`;
    }
    let body = `<h3>${d.name}${d.hero ? `, уровень ${e.level}` : ''}</h3>`;
    const bark = this.bark && this.bark.id === e.id && this.bark.till > performance.now() ? this.bark.text : '';
    body += bark ? `<p class="bark">«${bark}»</p>` : `<p class="d">${d.desc}</p>`;
    const st: string[] = [];
    if (d.res) st.push(`Осталось: ${e.amount}`);
    if (d.attack) st.push(`Урон: ${Math.round(w.power(e))}`);
    if (d.kind === 'unit' && d.sight) st.push(`Броня: ${num(w.armor(e))}`);
    if (d.hero && own) st.push(e.level < LEVELS.length ? `Опыт: ${Math.floor(e.xp)} из ${LEVELS[e.level]}` : 'Высший уровень');
    if (own && e.points) st.push(`Очков умений: ${e.points}`);
    const ps = w.pairState(e);
    if (d.pairWith && own) st.push(ps > 0 ? 'В паре: +20% урона' : ps < 0 ? 'Без пары: −25% урона' : 'Пара далеко');
    if (e.kok === 1) st.push(`Лежит, встанет через ${Math.max(0, Math.ceil((e.kokUntil - w.tick) / 20))} с`);
    if (e.kok === 2 && !e.has('boss')) st.push('Окумекался. Правый клик вашим юнитом: нанять за 40 кукичей');
    if (e.carry) st.push(`Несёт: ${e.carry.n} ${OF_RES[e.carry.res]}`);
    if (own && e.def.worker && w.players[w.me].report) {
      if (e.sheets) st.push(`Бумажек за месяц: ${e.sheets}`);
      if (e.kukish) st.push(`Кукишей в кармане: ${e.kukish}`);
    }
    if (own && e.has('office') && e.built >= 1) st.push(`За бумажками: ${w.staff(e).length} из ${SEATS}`);
    if (st.length) body += `<p class="s">${st.map((s) => `<span>${s}</span>`).join('')}</p>`;
    if (e.built < 1) body += `<p class="d">Строится</p><div class="prog"><u style="width:${Math.round(e.built * 100)}%"></u></div>`;
    if (own && e.queue.length) {
      const j = e.queue[0];
      body += `<div class="prog"><u style="width:${Math.round((j.t / j.total) * 100)}%"></u></div><div class="row">${e.queue.map((q, i) => `<button class="mate" data-q="${i}" title="Отменить: ${def(q.def).name}"><img src="${this.portraits[q.def] ?? ''}" alt=""></button>`).join('')}</div>`;
    }
    if (own && d.forks && !e.expire)
      for (const at of [4, 8]) {
        const pair = d.forks.filter((f) => f.at === at);
        const got = pair.find((f) => e.forks.includes(f.id));
        if (got) body += `<p class="fork-got" title="${got.desc}">${at} ур.: ${got.name}</p>`;
        else if (e.level >= at) body += `<div class="forks"><b>${at} ур.:</b>${pair.map((f) => `<button data-fork="${f.id}" title="${f.desc}">${f.name}</button>`).join('<em>или</em>')}</div>`;
      }
    if (own && e.items.length) body += `<div class="row">${e.items.map((it, i) => `<button class="mate" data-item="${i}" title="${ITEMS[it].name}: ${ITEMS[it].desc}"><img src="${icon(ITEM_ICONS[it])}" alt=""></button>`).join('')}</div>`;
    const bs = e.buffs.filter((b) => b.until - w.tick < 1e6 || b.id === 'smile');
    if (bs.length) body += `<div class="chips">${bs.map((b) => `<span class="${BUFFS[b.id].good ? '' : 'x'}">${BUFFS[b.id].name}</span>`).join('')}</div>`;
    this.set(this.info, `<div class="face">${face}</div><div class="body">${body}</div>`);
  }

  private compose(): (Cell | null)[] {
    const out: (Cell | null)[] = Array(12).fill(null);
    const { g } = this;
    const w = g.world!;
    const e = g.primary();
    if (!e) return out;
    const p = w.players[w.me];
    if (e.owner !== w.me) {
      e.def.sells?.forEach((id, i) => {
        const it = ITEMS[id];
        out[i] = { img: icon(ITEM_ICONS[id]), title: it.name, desc: it.desc, cost: costText(it.cost), err: w.canPay(w.me, it.cost), run: () => g.tell(g.act({ t: 'buy', id: e.id, def: id })) };
      });
      e.def.hires?.forEach((id, i) => {
        const d = def(id);
        out[(e.def.sells?.length ?? 0) + i] = { img: this.portraits[id], pic: true, title: d.name, desc: d.desc, cost: costText(d.cost, d.food), err: w.canPay(w.me, d.cost), run: () => g.tell(g.act({ t: 'recruit', id: e.id, def: id })) };
      });
      return out;
    }
    if (e.isBuilding) {
      if (e.built < 1) {
        out[11] = { img: icon('cross:#ff8b78'), title: 'Разобрать', desc: 'Вернёт три четверти цены.', run: () => g.act({ t: 'scrap', id: e.id }) };
        return out;
      }
      const foes = w.rules.skirmish ? rivals(w) : [];
      e.def.trains?.forEach((id, i) => {
        const d = def(id);
        if (d.hero && w.heroState(w.me, id) === 'alive') return;
        if (d.duel && !w.rules.skirmish) return;
        const c = w.trainCost(w.me, id);
        const miss = w.lacks(w.me, d.needs);
        const fallen = d.hero && w.heroState(w.me, id) === 'fallen';
        const food = (d.food ?? 0) + (d.pairWith ? def(d.pairWith).food ?? 0 : 0);
        out[i] = { img: this.portraits[id], pic: true, title: fallen ? `Выкупить: ${d.name}` : d.pairWith ? (d.pairWith === id ? `${d.name}, пара` : `${d.name} и ${def(d.pairWith).name}`) : d.name, desc: d.desc + (d.hero && w.rules.skirmish ? counterText(id, foes) : ''), cost: costText(c, food), err: miss ? `Сначала нужно здание: ${miss}` : w.heroGate(w.me, id) ?? w.canPay(w.me, c), run: () => g.tell(g.act({ t: 'train', id: e.id, def: id })) };
      });
      if (e.has('office')) out[4] = { img: icon('sheet:#f2ead6'), title: 'Позвать за бумажки', desc: 'Ближайший батракан сядет за стол. Все бумажки за месяц идут в отчёт.', run: () => g.tell(g.act({ t: 'call', id: e.id })) };
      if (e.has('canteen')) out[0] = { img: icon('loaf:#e0b070'), title: 'Раздать мякиши', desc: 'Всё войско жуёт 20 секунд и лечится. Мякиши батраканы выменивают на кукиши в конце месяца.', cost: `${FEAST} мякишей`, err: p.myak < FEAST ? 'Не хватает мякишей' : null, run: () => g.tell(g.act({ t: 'feast' })) };
      if (e.has('wheels')) out[8] = { img: icon('wheel:#ffd166'), title: 'Перекатить', desc: 'Здание на колёсах переезжает. Пока едет, не работает.', sel: g.mode?.t === 'roll', run: () => g.setMode({ t: 'roll' }) };
      return out;
    }
    if (!e.isUnit) return out;
    if (e.def.worker)
      e.def.builds!.forEach((id, i) => {
        const d = def(id);
        const miss = w.lacks(w.me, d.needs);
        out[[0, 1, 2, 3, 8, 9, 10, 11][i]] = { img: this.portraits[id], pic: true, title: d.name, desc: d.desc, cost: costText(d.cost), err: miss ? `Сначала нужно здание: ${miss}` : w.canPay(w.me, d.cost), sel: g.mode?.t === 'build' && g.mode.def === id, run: () => g.setMode({ t: 'build', def: id }) };
      });
    else if (!e.expire)
      e.def.abilities?.forEach((id, i) => {
        const a = w.tuned(e, ABILITIES[id]);
        const r = e.ranks[id] ?? 0;
        const can = e.points > 0 && r < a.ranks && (a.level ? e.level >= a.level : e.level >= r * 2 + 1);
        const cd = e.cds[id] ?? 0;
        const why = r <= 0 ? (a.level ? `Откроется на уровне ${a.level}` : 'Не изучено: нажмите плюс') : a.target === 'passive' ? null : cd > 0 ? `Готово через ${Math.ceil(cd)} с` : e.mana < val(a.mana, r) ? 'Не хватает духа' : w.canPay(w.me, a.cost);
        out[i] = {
          img: icon(a.icon),
          title: `${a.name}${a.ranks > 1 ? ` (${r} из ${a.ranks})` : ''}`,
          desc: a.desc + steps(a, r),
          price: a.effects.length < ABILITIES[id].effects.length || (ABILITIES[id].cost && !a.cost) ? 'Цена снята развилкой.' : a.aura?.rich !== ABILITIES[id].aura?.rich ? `Работает, пока в казне не меньше ${Math.round(a.aura!.rich!)} кукичей.` : a.price,
          cost: a.target === 'passive' ? 'Действует всегда' : `Дух: ${val(a.mana, Math.max(1, r))}, перезарядка ${val(a.cd, Math.max(1, r))} с`,
          err: why,
          cool: r > 0 && cd > 0 ? Math.min(1, cd / val(a.cd, r)) : 0,
          badge: a.ranks > 1 && r ? String(r) : '',
          plus: can ? () => g.tell(g.act({ t: 'learn', id: e.id, def: id })) : undefined,
          sel: g.mode?.t === 'cast' && g.mode.ab === id,
          run: () => g.startCast(e, id),
        };
      });
    if (e.def.attack) out[4] = { img: icon('sword:#ff9a7a'), title: 'Атаковать', desc: 'Идти и бить всех по дороге.', sel: g.mode?.t === 'amove', run: () => g.setMode({ t: 'amove' }) };
    out[5] = { img: icon('hand:#e8dcc0'), title: 'Стоп', desc: 'Бросить все дела.', run: () => g.stop() };
    if (e.def.worker && p.report)
      out[6] = {
        img: icon('sheet:#f2ead6'), title: 'Перебирать бумажки', desc: 'Сесть за стол у Конторки. За бумажки в конце месяца дают кукичи казне и кукиши батраканам.', sel: e.orders[0]?.t === 'paper',
        run: () => g.tell(g.act({ t: 'sit', ids: [...g.sel] })),
      };
    if (e.def.attack && !e.def.worker) out[6] = { img: icon('hold:#9fc0bf'), title: 'Держать место', desc: 'Стоять и бить только тех, кто рядом.', run: () => g.hold() };
    void p;
    return out;
  }

  private drawCells(): void {
    this.cells = this.compose();
    this.set(
      this.cmd,
      this.cells
        .map((c, i) =>
          c
            ? `<button class="cell${c.pic ? ' pic' : ''}${c.err ? ' off' : ''}${c.sel ? ' sel' : ''}" data-i="${i}" tabindex="-1" aria-label="${c.title}"><img src="${c.img}" alt="">${c.cool ? `<s style="height:${Math.round(c.cool * 100)}%"></s>` : ''}<kbd>${short(keyOf(`c${i}`))}</kbd>${c.badge ? `<q>${c.badge}</q>` : ''}${c.plus ? '<span class="plus">+</span>' : ''}</button>`
            : `<button class="cell none" tabindex="-1" data-i="${i}"></button>`,
        )
        .join(''),
    );
  }

  private drawMini(): void {
    const { g } = this;
    const w = g.world!;
    const ctx = this.mini.getContext('2d')!;
    const base = this.miniBase!;
    const im = new ImageData(new Uint8ClampedArray(base.data), w.grid.w, w.grid.h);
    if (w.useFog)
      for (let i = 0; i < w.fog.state.length; i++) {
        const s = w.fog.state[i];
        const k = s === 2 ? 1 : s === 1 ? 0.5 : 0.06;
        im.data[i * 4] *= k;
        im.data[i * 4 + 1] *= k;
        im.data[i * 4 + 2] *= k;
      }
    ctx.putImageData(im, 0, 0);
    for (const e of w.list) {
      if (e.dead) continue;
      const still = e.def.kind === 'node';
      if (e.def.kind === 'thing') continue;
      if (still ? w.useFog && w.fog.get(e.x, e.y) === 0 : !w.sees(w.me, e)) continue;
      ctx.fillStyle = e.def.res === 'kuk' ? '#ff7a6a' : e.def.res === 'eda' || e.has('beast') ? '#f2ec7a' : e.owner === w.me ? '#6bff7f' : e.owner === 4 ? '#6bd0ff' : w.hostile(w.me, e.owner) ? '#ff4b3a' : '#d9d0b0';
      const s = e.def.size ? Math.max(2, e.def.size) : e.def.hero ? 2 : 1.4;
      ctx.fillRect(e.x - s / 2, e.y - s / 2, s, s);
    }
    for (const q of g.pings) {
      ctx.strokeStyle = '#ffe27a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(q.x, q.y, 2 + (q.t % 1) * 7, 0, 6.3);
      ctx.stroke();
    }
    if (w.ono) {
      ctx.strokeStyle = '#ffe27a';
      ctx.beginPath();
      ctx.arc(w.ono.x, w.ono.y, 3.4, 0, 6.3);
      ctx.stroke();
    }
    const pts = [[0, 0], [window.innerWidth, 0], [window.innerWidth, panelTop()], [0, panelTop()]].map(([x, y]) => g.view.ground(x, y));
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    pts.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.closePath();
    ctx.stroke();
  }
}
