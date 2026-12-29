import { ABILITIES } from './data/abilities';
import { BUFFS } from './data/abilities';
import { edge, isHero } from './data/counters';
import { FACTIONS, PLAYABLE } from './data/factions';
import { after, book, isOpen, page, skirmish } from './data/missions';
import { FRONT } from './data/missions/front';
import { DRAFTS } from './data/missions/draftscenes';
import { BETWEEN } from './data/missions/between';
import { lateBarks, OGUZKI } from './data/banter';
import { UNITS, def } from './data/units';
import { Sound } from './audio/sound';
import { View } from './render/view';
import type { Placement } from './render/view';
import { loadSave, record, store } from './save';
import type { Save } from './save';
import type { Entity } from './sim/entity';
import { Mission } from './sim/mission';
import type { MissionDef } from './sim/mission';
import { CALM, HUMAN } from './sim/types';
import { fit, panelTop } from './ui/scale';
import type { Cmd, SideId } from './sim/types';
import { DT } from './sim/world';
import type { World } from './sim/world';
import { Hud } from './ui/hud';
import { actionOf, cellOf, keyOf, loadKeys } from './keys';
import { Menu } from './ui/menu';
import type { Lockstep } from './net/lockstep';
import { BUILD, PAUSES, SEEDS, Session } from './net/session';
import type { Link, NetCmd, Resume } from './net/wire';
import { pickCode } from './net/link';
import { every } from './net/clock';

export type Mode = { t: 'amove' } | { t: 'cast'; ab: string; id: number } | { t: 'build'; def: string } | { t: 'roll' };

const SPOONS = [
  'Моя ложка. Казимир продал мне её честно, а она ушла гулять. Одна из десяти.',
  'Вторая. Ложки уходят по одной, как гости.',
  'Третья. Улитолий говорит, что они его. Улитолий много говорит.',
  'Четвёртая. Уже можно есть суп, если по очереди.',
  'Пятая. Между страниц летописи что-то выпало. Кажется, вкладыш.',
  'Шестая. Ложки тянутся друг к другу, как пацаноиды.',
  'Седьмая. Ещё одна, и я дам ужин, на который придут даже те, кого нет.',
  'Восьмая. Ужин будет. Приглашаю всех, кто остался цел. Особенно тех, кого пощадили.',
  'Девятая. Это уже не ужин, это банкет.',
  'Десятая. Все ложки дома. Казимир, можете больше не воровать.',
];

const PAIRS: [string, string][] = [
  ['Противник остался без построек и без планов.', 'База потеряна. ОНО делает вид, что не смотрит.'],
  ['Соперник сдался.', 'Вы сдались.'],
];

const netText = (text: string, won: boolean): string => {
  const p = PAIRS.find((q) => q.includes(text));
  return p ? p[won ? 0 : 1] : text;
};

const STATES = ['stun', 'sleep', 'mute', 'lost', 'panic', 'shame', 'stuck', 'dry', 'bare', 'lucky', 'sieve'];

export class Game {
  readonly view: View;
  readonly sound = new Sound();
  readonly hud: Hud;
  readonly menu: Menu;
  save: Save = loadSave();
  world: World | null = null;
  mission: Mission | null = null;
  low = 1;
  sel = new Set<number>();
  mode: Mode | null = null;
  pings: { x: number; y: number; t: number }[] = [];
  paused = false;
  speed = 1;
  private demo = true;
  private last = 0;
  private acc = 0;
  private hudAt = 0;
  private groups = new Map<number, number[]>();
  private tab = 0;
  private mouse = { x: -1, y: -1, in: false };
  private drag: { x: number; y: number; on: boolean } | null = null;
  private pan: { x: number; y: number } | null = null;
  private keys = new Set<string>();
  private lastClick = { t: 0, id: 0, n: 0 };
  private lastGroup = { t: 0, n: -1 };
  private hover = 0;
  private spoons = 0;
  private letter = false;
  private cake = false;
  met = new Set<string>();
  private orderMark: { x: number; y: number; t: number; bad: boolean }[] = [];
  private readonly over: HTMLCanvasElement;
  private readonly root: HTMLElement;
  net: Session | null = null;
  private lock: Lockstep | null = null;
  private pumpStop: () => void = () => {};
  private pumpAt = 0;
  private stallAt = 0;
  private readonly waitEl: HTMLElement;
  private readonly linkEl: HTMLElement;
  private readonly chatEl: HTMLInputElement;
  private started = { kind: 'demo' as 'demo' | 'mission' | 'skirmish' | 'net', def: null as MissionDef | null, sides: ['grove', 'city'] as [SideId, SideId] };

  constructor() {
    this.view = new View(document.getElementById('view') as HTMLCanvasElement);
    this.over = document.getElementById('over') as HTMLCanvasElement;
    this.root = document.getElementById('hud')!;
    this.waitEl = document.createElement('div');
    this.waitEl.className = 'net-wait';
    this.waitEl.hidden = true;
    this.chatEl = document.createElement('input');
    this.chatEl.className = 'chat-in';
    this.chatEl.maxLength = 200;
    this.chatEl.placeholder = 'Сообщение сопернику, Enter — отправить';
    this.chatEl.hidden = true;
    this.linkEl = document.createElement('div');
    this.linkEl.className = 'net-link';
    this.linkEl.hidden = true;
    document.body.append(this.waitEl, this.linkEl, this.chatEl);
    this.chatEl.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.code === 'Enter') this.net?.say(this.chatEl.value);
      if (e.code === 'Enter' || e.code === 'Escape') this.hideChat();
    });
    loadKeys(this.save.keys);
    this.hud = new Hud(this, this.root);
    this.menu = new Menu(this, document.getElementById('screen')!);
    this.view.gfx = this.save.gfx;
    this.sound.volFx = this.save.fx;
    this.sound.volMusic = this.save.music;
    const faces = [...Object.keys(UNITS), 'artem', 'diktor', 'zapis'];
    const made: Record<string, string> = {};
    this.hud.portraits = new Proxy(made, {
      get: (c, id) => {
        if (typeof id !== 'string' || !faces.includes(id)) return undefined;
        c[id] ??= this.view.portraits([id])[id];
        return c[id];
      },
    });
    const fill = () => {
      const next = faces.filter((id) => !(id in made)).slice(0, 4);
      for (const id of next) void this.hud.portraits[id];
      if (next.length) setTimeout(fill, 60);
    };
    setTimeout(fill, 1500);
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.wire();
    this.toMenu();
    this.fromLink();
    window.addEventListener('hashchange', () => this.fromLink());
    requestAnimationFrame((t) => this.frame(t));
  }

  private fromLink(): void {
    const code = location.hash.startsWith('#join=') ? pickCode(location.hash) : null;
    if (!code) return;
    history.replaceState(null, '', location.pathname + location.search);
    if (this.menu.lost) {
      this.menu.paste(code);
      return;
    }
    if (!this.demo) this.toMenu();
    this.menu.netJoin(code);
  }

  resize(): void {
    this.view.resize();
    const k = Math.min(2, window.devicePixelRatio || 1);
    fit();
    this.over.width = Math.round(window.innerWidth * k);
    this.over.height = Math.round(window.innerHeight * k);
  }

  get me(): number {
    return this.world?.me ?? HUMAN;
  }

  get online(): boolean {
    return this.started.kind === 'net';
  }

  get held(): boolean {
    return this.online && !!this.lock && this.net?.paused != null && !this.world?.over;
  }

  persist(): void {
    store(this.save);
  }

  private enter(w: World, x: number, y: number): void {
    this.world = w;
    this.sel.clear();
    this.groups.clear();
    this.mode = null;
    this.pings = [];
    this.orderMark = [];
    this.acc = 0;
    this.paused = false;
    this.spoons = 0;
    this.letter = false;
    this.cake = false;
    this.keys.clear();
    this.view.x = x;
    this.view.y = y + 2;
    this.view.dist = 21;
    this.hud.reset();
  }

  toMenu(): void {
    this.net?.leave();
    this.net = null;
    this.backdrop();
    this.menu.main();
  }

  toLobby(): void {
    const s = this.net;
    if (!s?.live) {
      this.toMenu();
      return;
    }
    s.end();
    this.backdrop();
    this.menu.lobby(s);
  }

  private backdrop(): void {
    this.stopNet();
    this.demo = true;
    this.mission = null;
    this.started = { ...this.started, kind: 'demo', def: null };
    const i = Math.floor(Math.random() * PLAYABLE.length);
    const { w } = skirmish(PLAYABLE[i], PLAYABLE[(i + 1) % PLAYABLE.length], 1, 5, true);
    for (let k = 0; k < 20 * 150; k++) {
      w.step();
      w.events.length = 0;
    }
    this.view.load(w, 'forest');
    this.enter(w, 18, 18);
    this.root.hidden = true;
    this.sound.setTheme('menu');
  }

  startMission(d: MissionDef): void {
    const found = d.draft ? this.save.cakes : this.save.spoons;
    const m = new Mission(d, { ...this.save.flags, spoons: this.save.spoons.length }, found.filter((q) => q !== d.id).length, this.save.diff);
    if (found.includes(d.id) || this.save.letters.includes(d.id)) m.hideSpoon();
    m.w.list = m.w.list.filter((e) => !e.dead);
    this.demo = false;
    this.menu.book = book(d);
    this.mission = m;
    this.started = { ...this.started, kind: 'mission', def: d };
    this.view.load(m.w, d.theme);
    m.w.step();
    this.enter(m.w, m.start.x, m.start.y);
    this.sound.setTheme(d.theme);
    this.root.hidden = false;
    const h = m.w.mine(this.me).find((e) => e.def.hero || e.def.id === 'evgen');
    if (h) this.select([h.id]);
    this.paused = true;
    this.low = this.save.diff;
    this.hud.update();
    const go = (): void => {
      this.paused = false;
      this.menu.close();
    };
    const scene = BETWEEN[d.id] ?? FRONT[d.id] ?? DRAFTS[d.id];
    if (scene && !this.save.seen.includes(d.id)) {
      this.save.seen = [...this.save.seen, d.id];
      this.persist();
      this.menu.between(d, () => this.menu.brief(d, go));
    } else this.menu.brief(d, go);
  }

  startSkirmish(a: SideId, b: SideId): void {
    this.demo = false;
    this.mission = null;
    this.met.clear();
    const { w, start } = skirmish(a, b, this.save.diff, 1 + Math.floor(Math.random() * SEEDS));
    this.started = { kind: 'skirmish', def: null, sides: [a, b] };
    this.view.load(w, 'forest');
    this.enter(w, start.x, start.y);
    this.sound.setTheme('forest');
    this.root.hidden = false;
    this.menu.close();
  }

  openSession(link: Link, me: 0 | 1, side: SideId): void {
    const s = new Session(link, me, side);
    this.net = s;
    s.onStart = (seed, delay, sides) => this.startNet(seed, delay, sides);
    s.onChat = (who, t) => {
      if (this.online && !this.demo) this.hud.note(`${who === s.me ? 'Вы' : 'Соперник'}: ${t}`, false);
    };
    s.onGone = (why, final) => this.netGone(why, final);
    s.onResume = (r) => void this.resume(r);
    s.onBack = () => {
      if (this.online && !this.demo) this.hud.note('Друг снова в бою', false);
    };
    s.onPause = (who, on) => {
      if (!this.online || this.demo) return;
      if (who !== s.me) this.hud.note(on ? 'Соперник поставил паузу' : 'Соперник снял паузу', false);
      this.sound.play('pick');
      this.pumpAt = performance.now();
      this.stallAt = 0;
    };
    s.onChange = () => this.menu.lobbyUpdate();
    this.menu.lobby(s);
  }

  private startNet(seed: number, delay: number, sides: [SideId, SideId]): void {
    const s = this.net;
    if (!s) return;
    this.met.clear();
    const { w } = skirmish(sides[0], sides[1], 1, seed, false, true);
    w.me = s.me;
    this.launch(s, w, delay, sides);
  }

  private async resume(r: Resume): Promise<void> {
    const s = this.net;
    if (!s) return;
    const { w } = skirmish(r.sides[0], r.sides[1], 1, r.seed, false, true);
    w.me = r.seat;
    this.menu.progress('Возвращаюсь в бой', 'Пересчитываю всё, что было без вас…');
    let i = 0;
    while (w.tick < r.tick && !w.over) {
      const stop = Math.min(r.tick, w.tick + 300);
      while (w.tick < stop) {
        while (i < r.log.length && r.log[i].k <= w.tick) w.exec(r.log[i++]);
        w.step();
      }
      w.events.length = 0;
      this.menu.progress('Возвращаюсь в бой', `Пересчитываю всё, что было без вас… ${Math.floor((w.tick / Math.max(1, r.tick)) * 100)}%`);
      await new Promise((done) => setTimeout(done, 0));
      if (this.net !== s || !s.live) return;
    }
    this.launch(s, w, r.delay, r.sides);
    s.pauses = r.pauses;
    this.lock?.restore(r.got, r.sent);
    this.hud.note('Вы снова в бою', false);
  }

  private launch(s: Session, w: World, delay: number, sides: [SideId, SideId]): void {
    this.demo = false;
    this.mission = null;
    this.started = { kind: 'net', def: null, sides };
    this.view.load(w, 'forest');
    const at = w.me === 0 ? 16 : 68;
    this.enter(w, at, at);
    this.lock = s.begin(w, delay, (c, r) => this.report(c, r));
    this.sound.setTheme('forest');
    this.root.hidden = false;
    this.menu.close();
    this.pumpAt = performance.now();
    this.stallAt = 0;
    this.pumpStop();
    this.pumpStop = every(15, () => this.pump());
  }

  private showLink(): void {
    const s = this.net;
    const on = !!s && this.online && !this.demo && !!this.lock && s.ping !== null;
    this.linkEl.hidden = !on || this.menu.open;
    if (!on) return;
    const ms = Math.round(s.ping!);
    const how = s.route === 'local' ? ' · в одной сети' : s.route === 'direct' ? ' · напрямую' : s.route === 'relay' ? ' · через сервер' : '';
    const text = `Связь ${ms} мс${how}`;
    const level = ms < 150 && s.jitter < 40 ? 'good' : ms < 300 ? 'fair' : 'poor';
    if (this.linkEl.textContent !== text) this.linkEl.textContent = text;
    if (this.linkEl.dataset.q !== level) this.linkEl.dataset.q = level;
  }

  private stopNet(): void {
    this.pumpStop();
    this.pumpStop = () => {};
    this.lock = null;
    this.stallAt = 0;
    this.waitEl.hidden = true;
    this.hideChat();
  }

  private pump(): void {
    const lock = this.lock;
    const w = this.world;
    if (!lock || !w || lock.w !== w) return;
    const now = performance.now();
    if (this.held) {
      this.pumpAt = now;
      this.stallAt = 0;
      return;
    }
    this.acc += Math.min(1, (now - this.pumpAt) / 1000);
    this.pumpAt = now;
    let n = 0;
    while (this.acc >= DT && n < 40 && !w.over) {
      if (!lock.step()) {
        if (!this.stallAt) this.stallAt = now;
        this.acc = Math.min(this.acc, DT);
        break;
      }
      this.stallAt = 0;
      this.acc -= DT;
      n++;
    }
    if (w.over) {
      this.acc = 0;
      this.stallAt = 0;
    }
    if (lock.desync !== null) this.desynced(lock.desync);
  }

  private desynced(t: number): void {
    const w = this.world!;
    this.stopNet();
    try {
      localStorage.setItem('kurolesye.desync', JSON.stringify({ build: BUILD, tick: t, me: w.me, sides: this.started.sides, log: w.log }));
    } catch {
      this.hud.note('Запись боя не поместилась в браузер', true);
    }
    this.sound.play('lose');
    this.menu.netEnd('Партии разошлись', `У вас и у соперника миры перестали совпадать на ${Math.floor(t / 20)}-й секунде. Это ошибка игры, а не чья-то вина. Запись боя сохранена в браузере.`);
  }

  private netGone(why: string, final: boolean): void {
    const w = this.world;
    if (this.online && w && !this.demo && !w.over && this.lock) {
      if (final) {
        this.stopNet();
        w.finish(w.me === HUMAN, `${why} Бой окончен.`);
      } else {
        this.hideChat();
        this.menu.netLost();
      }
    } else this.menu.lobbyUpdate();
  }

  relink(link: Link): void {
    const s = this.net;
    if (!s) return link.close();
    s.relink(link);
    this.menu.close();
    this.pumpAt = performance.now();
    this.stallAt = 0;
    this.hud.note('Связь восстановлена', false);
  }

  claimWin(): void {
    const w = this.world;
    if (!w || w.over || !this.online) return;
    this.stopNet();
    w.finish(w.me === HUMAN, 'Соперник не вернулся. Бой окончен.');
  }

  private report(c: NetCmd, r: string | null): void {
    if (c.t === 'thank') {
      if (r) {
        this.hud.note('Педаль поблагодарили', false);
        this.sound.play('pick');
      }
    } else this.tell(r);
  }

  openChat(): void {
    if (!this.net?.live) return;
    this.chatEl.value = '';
    this.chatEl.hidden = false;
    this.chatEl.focus();
  }

  private hideChat(): void {
    this.chatEl.hidden = true;
    this.chatEl.blur();
  }

  yieldNet(): void {
    if (this.held) this.net?.setPause(false);
    this.act({ t: 'yield' });
  }

  togglePause(): void {
    const s = this.net;
    if (!s || !this.lock || this.world?.over) return;
    if (s.paused !== null) s.setPause(false);
    else if (!s.setPause(true)) this.hud.note('Паузы кончились', true);
  }

  restart(): void {
    if (this.online) {
      this.toLobby();
      return;
    }
    if (this.started.kind === 'mission' && this.started.def) this.startMission(this.started.def);
    else this.startSkirmish(...this.started.sides);
  }

  pauseMenu(): void {
    if (this.demo || this.world?.over) return;
    if (this.online) {
      this.menu.pause(() => this.menu.close(), true);
      return;
    }
    this.paused = true;
    this.menu.pause(() => {
      this.paused = false;
      this.menu.close();
    });
  }

  act(c: Omit<Cmd, 'o'>): string | null {
    if (this.online) {
      if (this.held && c.t !== 'yield') return 'Пауза';
      if (this.lock && !this.world?.over) this.lock.queue(c);
      return null;
    }
    return this.world ? this.world.exec({ ...c, o: this.me }) : null;
  }

  tell(err: string | null): void {
    if (!err) return;
    this.hud.note(err, true);
    this.sound.play('no');
  }

  lookAt(x: number, y: number): void {
    this.view.x = x;
    this.view.y = y + 1;
  }

  select(ids: number[]): void {
    this.sel = new Set(ids);
    this.tab = 0;
    this.mode = null;
    const e = this.primary();
    if (e) this.voice(e, 'sel');
  }

  private voice(e: Entity, kind: 'sel' | 'ok' | 'mad'): void {
    if (e.owner !== this.me || !e.def.barks) return;
    const late = this.mission ? lateBarks(e.def.id, this.mission.flags, this.mission.def.n, kind) : [];
    const l = late.length && Math.random() < 0.5 ? late : e.def.barks[kind];
    const text = l[Math.floor(Math.random() * l.length)];
    this.hud.bark = { id: e.id, text, till: performance.now() + 2600 };
    this.sound.babble(e.def.voice ?? 200, text.length);
  }

  private chosen(): Entity[] {
    const w = this.world!;
    return [...this.sel].map((i) => w.get(i)).filter((e): e is Entity => !!e);
  }

  private types(): string[] {
    const t = [...new Set(this.chosen().map((e) => e.def.id))];
    const rank = (id: string) => {
      const d = def(id);
      return d.hero ? 0 : d.abilities ? 1 : d.worker ? 3 : 2;
    };
    return t.sort((a, b) => rank(a) - rank(b));
  }

  primary(): Entity | null {
    const l = this.chosen();
    if (!l.length) return null;
    const t = this.types();
    const id = t[this.tab % t.length];
    return l.find((e) => e.def.id === id) ?? l[0];
  }

  setMode(m: Mode | null): void {
    this.mode = m;
  }

  stop(): void {
    this.act({ t: 'halt', ids: this.chosen().map((e) => e.id) });
  }

  hold(): void {
    this.act({ t: 'hold', ids: this.chosen().map((e) => e.id) });
  }

  startCast(e: Entity, id: string): void {
    const a = ABILITIES[id];
    if (a.target === 'passive') return;
    if (a.target === 'self') this.tell(this.act({ t: 'cast', id: e.id, def: id, x: e.x, y: e.y }));
    else this.mode = { t: 'cast', ab: id, id: e.id };
  }

  nextIdle(): void {
    const l = this.world!.mine(this.me).filter((e) => e.def.worker && !e.orders.length);
    if (!l.length) return;
    const cur = this.primary();
    const i = cur ? l.indexOf(cur) : -1;
    const e = l[(i + 1) % l.length];
    this.select([e.id]);
    this.lookAt(e.x, e.y);
  }

  rightAt(x: number, y: number, tid: number, shift: boolean): void {
    const w = this.world!;
    if (this.mode) {
      this.mode = null;
      return;
    }
    const mine = this.chosen().filter((e) => e.owner === this.me);
    if (!mine.length) return;
    const r = this.act({ t: 'smart', ids: mine.map((e) => e.id), x, y, tid, q: shift });
    this.orderMark.push({ x, y, t: 0.5, bad: r === 'attack' });
    const e = this.primary();
    if (e && r !== 'rally') this.voice(e, 'ok');
  }

  applyMode(x: number, y: number, t: Entity | null, shift: boolean): void {
    const w = this.world!;
    const m = this.mode;
    if (!m) return;
    const keep = shift;
    if (m.t === 'amove') {
      const ids = this.chosen().filter((e) => e.owner === this.me && e.isUnit).map((e) => e.id);
      if (t && w.hostile(this.me, t.owner) && !t.kok) this.act({ t: 'smart', ids, x, y, tid: t.id, q: shift });
      else this.act({ t: 'amove', ids, x, y, q: shift });
      this.orderMark.push({ x, y, t: 0.5, bad: true });
      const e = this.primary();
      if (e) this.voice(e, 'ok');
    } else if (m.t === 'cast') {
      const e = w.get(m.id);
      if (e) this.tell(this.act({ t: 'cast', id: e.id, def: m.ab, x, y, tid: t?.id ?? 0, q: shift }));
    } else if (m.t === 'roll') {
      this.act({ t: 'move', ids: this.chosen().filter((e) => e.has('wheels') && e.owner === this.me && e.built >= 1 && !e.queue.length).map((e) => e.id), x, y });
    } else {
      const us = this.chosen().filter((e) => e.def.worker && e.owner === this.me);
      const best = us.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
      if (best) {
        const err = this.act({ t: 'build', id: best.id, def: m.def, x, y, q: shift });
        this.tell(err);
        if (err) return;
      }
    }
    if (!keep) this.mode = null;
  }

  private click(mx: number, my: number, shift: boolean): void {
    const w = this.world!;
    const t = this.view.pick(mx, my);
    const [gx, gy] = this.view.ground(mx, my);
    if (this.mode) {
      this.applyMode(gx, gy, t, shift);
      return;
    }
    if (!t) {
      if (!shift) this.sel.clear();
      return;
    }
    if (t.owner === this.me && this.act({ t: 'thank', id: t.id })) {
      this.hud.note('Педаль поблагодарили', false);
      this.sound.play('pick');
    }
    const now = performance.now();
    const again = this.lastClick.id === t.id && now - this.lastClick.t < 420;
    this.lastClick = { t: now, id: t.id, n: this.lastClick.id === t.id && now - this.lastClick.t < 1500 ? this.lastClick.n + 1 : 1 };
    if (again && t.owner === this.me && this.lastClick.n === 2) {
      const ids = w.mine(this.me, t.def.id).filter((e) => {
        const [sx, sy] = this.view.project(e.x, this.view.height(e.x, e.y) + 0.5, e.y);
        return sx > 0 && sy > 0 && sx < window.innerWidth && sy < panelTop();
      });
      this.select(ids.map((e) => e.id));
      return;
    }
    if (shift && t.owner === this.me && t.isUnit) {
      const s = new Set([...this.sel].filter((i) => w.get(i)?.owner === this.me && w.get(i)?.isUnit));
      if (s.has(t.id)) s.delete(t.id);
      else s.add(t.id);
      this.select([...s]);
      return;
    }
    this.select([t.id]);
    if (this.lastClick.n > 3 && t.owner === this.me) this.voice(t, 'mad');
  }

  private box(x0: number, y0: number, x1: number, y1: number, shift: boolean): void {
    const w = this.world!;
    const [ax, bx] = [Math.min(x0, x1), Math.max(x0, x1)];
    const [ay, by] = [Math.min(y0, y1), Math.max(y0, y1)];
    const inBox = (e: Entity) => {
      const [sx, sy] = this.view.project(e.x, this.view.height(e.x, e.y) + e.def.height * 0.4, e.y);
      return sx >= ax && sx <= bx && sy >= ay && sy <= by;
    };
    let l = w.mine(this.me).filter((e) => e.isUnit && !e.auto && inBox(e));
    const army = l.filter((e) => !e.def.worker);
    if (army.length * 2 >= l.length && !shift) l = army;
    if (!l.length) l = w.mine(this.me).filter((e) => e.isBuilding && inBox(e)).slice(0, 1);
    if (!l.length) {
      if (!shift) this.sel.clear();
      return;
    }
    const ids = l.map((e) => e.id);
    this.select(shift ? [...this.sel, ...ids] : ids);
  }

  private wire(): void {
    const el = this.view.canvas;
    const unlock = () => this.sound.unlock();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    window.addEventListener('contextmenu', (e) => e.preventDefault());
    const live = () => !this.demo && !this.menu.open && !!this.world;
    el.addEventListener('pointerdown', (e) => {
      if (!live()) return;
      el.setPointerCapture(e.pointerId);
      if (e.button === 0) this.drag = { x: e.clientX, y: e.clientY, on: false };
      else if (e.button === 1) {
        this.pan = { x: e.clientX, y: e.clientY };
        e.preventDefault();
      } else if (e.button === 2) {
        const t = this.view.pick(e.clientX, e.clientY);
        const [x, y] = this.view.ground(e.clientX, e.clientY);
        this.rightAt(x, y, t?.id ?? 0, e.shiftKey);
      }
    });
    window.addEventListener('pointermove', (e) => {
      this.mouse = { x: e.clientX, y: e.clientY, in: true };
      if (this.drag && Math.hypot(e.clientX - this.drag.x, e.clientY - this.drag.y) > 6) this.drag.on = !this.mode;
      if (this.pan) {
        const k = this.view.dist / window.innerHeight;
        this.view.x -= (e.clientX - this.pan.x) * k;
        this.view.y -= (e.clientY - this.pan.y) * k * 1.2;
        this.pan = { x: e.clientX, y: e.clientY };
      }
    });
    window.addEventListener('pointerup', (e) => {
      if (e.button === 1) this.pan = null;
      if (e.button !== 0 || !this.drag) return;
      const d = this.drag;
      this.drag = null;
      if (!live()) return;
      if (d.on) this.box(d.x, d.y, e.clientX, e.clientY, e.shiftKey);
      else this.click(e.clientX, e.clientY, e.shiftKey);
    });
    document.addEventListener('mouseleave', () => (this.mouse.in = false));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouse.in = false;
    });
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (live()) this.view.dist *= e.deltaY > 0 ? 1.08 : 0.93;
    }, { passive: false });
    window.addEventListener('keydown', (e) => {
      const cam = actionOf(e.code);
      if (cam === 'up' || cam === 'down' || cam === 'left' || cam === 'right') this.keys.add(e.code);
      if (this.menu.open) {
        if (e.code === 'Escape') this.menu.escape();
        return;
      }
      if (!live()) return;
      this.key(e);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
  }

  private key(e: KeyboardEvent): void {
    const w = this.world!;
    const digit = /^Digit(\d)$/.exec(e.code);
    if (digit) {
      const n = Number(digit[1]);
      if (e.ctrlKey || e.altKey || e.metaKey) {
        this.groups.set(n, this.chosen().filter((q) => q.owner === this.me).map((q) => q.id));
        this.hud.note(`Группа ${n} записана`, false);
        e.preventDefault();
      } else {
        const ids = (this.groups.get(n) ?? []).filter((i) => w.get(i));
        if (!ids.length) return;
        this.select(e.shiftKey ? [...this.sel, ...ids] : ids);
        const now = performance.now();
        const f = w.get(ids[0]);
        if (f && this.lastGroup.n === n && now - this.lastGroup.t < 400) this.lookAt(f.x, f.y);
        this.lastGroup = { t: now, n };
      }
      return;
    }
    if (e.ctrlKey || e.metaKey) return;
    if (e.code === 'Escape') {
      if (this.mode) this.mode = null;
      else if (this.sel.size) this.sel.clear();
      else this.pauseMenu();
      return;
    }
    switch (actionOf(e.code)) {
      case 'pause':
        e.preventDefault();
        if (this.online) this.togglePause();
        else this.pauseMenu();
        return;
      case 'hero': {
        e.preventDefault();
        if (this.hud.talking) this.hud.skip();
        else {
          const h = w.mine(this.me).find((q) => q.def.hero) ?? w.mine(this.me)[0];
          if (h) this.lookAt(h.x, h.y);
        }
        return;
      }
      case 'tab':
        e.preventDefault();
        this.tab++;
        return;
      case 'chat':
        if (this.online) {
          e.preventDefault();
          this.openChat();
        }
        return;
      case 'idle':
        this.nextIdle();
        return;
    }
    const i = cellOf(e.code);
    if (i < 0) return;
    if (e.shiftKey && this.hud.cells[i]?.plus) this.hud.cells[i]!.plus!();
    else this.hud.press(i);
  }

  private events(): void {
    const w = this.world!;
    let ev = w.events.splice(0);
    if (ev.length > 400) ev = [...ev.slice(0, -200).filter((e) => e.t === 'over' || e.t === 'level'), ...ev.slice(-200)];
    for (const e of ev) {
      this.view.on(e);
      const seen = (x: number, y: number) => !this.demo && (!w.useFog || w.fog.get(x, y) === 2) && Math.hypot(x - this.view.x, y - this.view.y) < this.view.dist * 1.2;
      if (this.demo) continue;
      switch (e.t) {
        case 'say':
          this.hud.say(e.who, e.text);
          break;
        case 'msg':
          if (e.owner === this.me) this.hud.note(e.text, !!e.bad);
          break;
        case 'goal':
          this.sound.play('goal');
          break;
        case 'hit':
          if (seen(e.x, e.y)) this.sound.play('hit');
          break;
        case 'shoot': {
          const u = w.get(e.id);
          if (u && seen(u.x, u.y)) this.sound.play('shoot');
          break;
        }
        case 'kok':
        case 'calm':
        case 'croak':
        case 'cast':
        case 'taken':
        case 'fall':
          if (seen(e.x, e.y)) this.sound.play(e.t === 'cast' && e.ab === 'bow' ? 'bow' : e.t);
          break;
        case 'place':
          if (e.owner === this.me) this.sound.play('place');
          break;
        case 'built':
          if (e.owner === this.me) {
            this.sound.play('built');
            this.hud.note(`Готово: ${w.get(e.id)?.def.name ?? ''}`, false);
          }
          break;
        case 'trained':
          if (e.owner === this.me) {
            this.sound.play('pick');
          } else if (w.rules.skirmish && w.hostile(this.me, e.owner)) {
            const h = w.get(e.id);
            if (h && isHero(h.def) && !this.met.has(h.def.id)) {
              this.met.add(h.def.id);
              const pool = FACTIONS[w.players[this.me].side].heroes;
              const foil = pool.filter((id) => edge(id, h.def.id) > 0);
              this.hud.note(`Соперник позвал героя: ${h.def.name}.${foil.length ? ` Против него хорош: ${foil.map((id) => def(id).name).join(', ')}` : ''}`, true);
            }
          }
          break;
        case 'chop':
        case 'felled':
        case 'spill':
          if (seen(e.x, e.y)) this.sound.play(e.t);
          break;
        case 'myak':
        case 'drop':
          if (e.owner === this.me && seen(e.x, e.y)) this.sound.play('drop');
          break;
        case 'level':
          if (e.owner === this.me) {
            this.sound.play('level');
            const h = w.get(e.id);
            if (h && w.tick > 20) this.hud.note(`${h.def.name}: уровень ${h.level}. Нажмите плюс на умении`, false);
          }
          break;
        case 'alarm':
          if (e.owner !== this.me) break;
          this.sound.play('alarm');
          this.pings.push({ x: e.x, y: e.y, t: 3 });
          if (Math.hypot(e.x - this.view.x, e.y - this.view.y) > 14) this.hud.note('На нас напали', true);
          break;
        case 'ping':
          this.pings.push({ x: e.x, y: e.y, t: 6 });
          break;
        case 'look':
          this.lookAt(e.x, e.y);
          break;
        case 'pick':
          this.sound.play('pick');
          if (e.what === 'litera') {
            this.letter = true;
            this.hud.note('Найдена свинцовая литера', false);
            this.hud.say('tihon', 'Буква от печати. Свинец холодный, а пахнет чернилами. Подошью к делу.');
          }
          if (e.what === 'oguzok' && this.started.def) {
            const id = this.started.def.id;
            this.cake = true;
            this.hud.note('Найден медовый огузок', false);
            this.hud.say('pchelisey', OGUZKI[Math.min(OGUZKI.length - 1, this.save.cakes.filter((q) => q !== id).length)]);
          }
          if (e.what === 'spoon' && this.started.def) {
            const id = this.started.def.id;
            this.spoons = 1;
            if (this.mission) this.mission.vars.spoon = 1;
            this.hud.note('Найдена ложка синьора Понполомео', false);
            this.hud.say('ponpo', SPOONS[Math.min(9, this.save.spoons.filter((q) => q !== id).length)]);
          }
          break;
        case 'pet':
          this.sound.play('calm');
          break;
        case 'dawn':
          this.hud.note(e.day ? 'Рассвело. ОНО смотрит' : 'Стемнело. ОНО отвернулось', false);
          break;
        case 'choice': {
          const m = this.mission;
          const c = m?.choice;
          if (m && c) this.menu.choose(c, (i) => {
            m.pick(i);
            this.menu.close();
          });
          break;
        }
        case 'over':
          if (this.online) {
            const won = e.won === (w.me === HUMAN);
            this.finish(won, netText(e.text, won));
          } else this.finish(e.won, e.text);
      }
    }
  }

  private finish(won: boolean, text: string): void {
    const m = this.mission;
    const w = this.world!;
    let rec: { best: number; prev: number | null } | undefined;
    this.sound.play(won ? 'win' : 'lose');
    if (m && won) {
      const d = m.def;
      if (this.spoons && !this.save.spoons.includes(d.id)) this.save.spoons.push(d.id);
      if (this.letter && !this.save.letters.includes(d.id)) this.save.letters.push(d.id);
      if (this.cake && !this.save.cakes.includes(d.id)) this.save.cakes.push(d.id);
      if (d.id === 'club') this.save.club = true;
      else if (d.id === 'son') this.save.son = true;
      else {
        if (d.front) this.save.back = Math.max(this.save.back, page(d) + 1);
        else if (d.draft) this.save.draft = Math.max(this.save.draft, page(d) + 1);
        else this.save.unlocked = Math.max(this.save.unlocked, d.n + 1);
        this.save.flags = { ...this.save.flags, ...m.flags };
      }
      const end = m.flags.ending as string | undefined;
      if (d.n === 10 && end && !this.save.endings.includes(end)) this.save.endings.push(end);
      const last = m.flags.last as string | undefined;
      if (d.id === 'p14' && last && !this.save.last.includes(last)) this.save.last.push(last);
      rec = record(this.save, d.id, Math.floor(w.tick / 20), Math.min(this.low, w.diff));
      this.persist();
    }
    setTimeout(() => {
      if (this.world !== w) return;
      if (m?.ending && won) this.menu.ending(m.ending, () => this.menu.credits(() => this.toMenu()));
      else this.menu.result(won, text, m, w, rec);
    }, 900);
  }

  nextMission(): void {
    const d = this.started.def;
    const n = d && after(d);
    if (n && isOpen(this.save, n)) this.startMission(n);
    else this.toMenu();
  }

  private frame(t: number): void {
    requestAnimationFrame((q) => this.frame(q));
    const dt = Math.min(0.1, (t - this.last) / 1000 || 0.016);
    this.last = t;
    const w = this.world;
    if (!w) return;
    const held = this.held;
    const halted = held || (!this.online && (this.paused || (!this.demo && this.menu.open) || !!this.mission?.choice));
    if (!halted && !this.online) {
      this.acc += dt * this.speed;
      let n = 0;
      while (this.acc >= DT && n++ < 12) {
        w.step();
        this.acc -= DT;
      }
      if (n >= 12) this.acc = 0;
    }
    this.events();
    const wait = this.stallAt ? (performance.now() - this.stallAt) / 1000 : 0;
    const s = this.net;
    this.waitEl.hidden = this.menu.open || (!held && wait < 0.5);
    if (held && s) this.waitEl.textContent = `Пауза: ${s.paused === s.me ? 'поставили вы' : 'поставил соперник'}. P — продолжить. У вас осталось пауз: ${s.pauses[s.me]} из ${PAUSES}`;
    else if (wait >= 0.5) this.waitEl.textContent = `Соперник думает… ${Math.floor(wait)} с`;
    this.showLink();
    if (this.demo) {
      this.view.x = 22 + Math.sin(t / 14000) * 8;
      this.view.y = 22 + Math.cos(t / 17000) * 6;
      if (w.over) this.backdrop();
    } else if (!this.menu.open) this.scroll(dt);
    for (const id of this.sel) {
      const e = w.get(id);
      if (!e || (!w.sees(this.me, e) && e.owner !== this.me && !(e.owner === CALM && !e.isUnit && w.fog.get(e.x, e.y) > 0))) this.sel.delete(id);
    }
    const inWorld = !this.demo && this.mouse.in && !this.menu.open && this.mouse.y < panelTop();
    const h = inWorld ? this.view.pick(this.mouse.x, this.mouse.y) : null;
    this.hover = h?.id ?? 0;
    this.view.canvas.style.cursor = this.mode ? 'crosshair' : h ? 'pointer' : 'default';
    let place: Placement | null = null;
    if (this.mode?.t === 'build' && inWorld) {
      const [x, y] = this.view.ground(this.mouse.x, this.mouse.y);
      place = { id: this.mode.def, x, y, ok: w.canPlace(this.mode.def, x, y) };
    }
    this.view.render(dt, halted ? 1 : Math.min(1, this.acc / DT), this.sel, place, this.hover);
    this.pings = this.pings.filter((q) => (q.t -= dt) > 0);
    this.paint(dt);
    if (!this.demo) {
      if (!halted) this.hud.tickTalk(dt);
      if (t - this.hudAt > 110) {
        this.hudAt = t;
        this.hud.update();
      }
    }
  }

  private scroll(dt: number): void {
    let dx = 0;
    let dy = 0;
    if (this.keys.has(keyOf('left'))) dx--;
    if (this.keys.has(keyOf('right'))) dx++;
    if (this.keys.has(keyOf('up'))) dy--;
    if (this.keys.has(keyOf('down'))) dy++;
    if (this.save.edge && this.mouse.in && document.hasFocus() && !this.drag?.on) {
      const { x, y } = this.mouse;
      if (x <= 4) dx--;
      if (x >= window.innerWidth - 5) dx++;
      if (y <= 4) dy--;
      if (y >= window.innerHeight - 5) dy++;
    }
    const s = this.view.dist * 1.05 * dt;
    this.view.x += dx * s;
    this.view.y += dy * s;
  }

  private paint(dt: number): void {
    const c = this.over.getContext('2d')!;
    const k = this.over.width / window.innerWidth;
    c.setTransform(k, 0, 0, k, 0, 0);
    c.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (this.demo) return;
    const w = this.world!;
    for (const id of this.sel) {
      const e = w.get(id);
      const mate = e && e.def.pairWith ? w.get(e.pair) : undefined;
      if (e && mate && e.id < mate.id + (this.sel.has(mate.id) ? 0 : 1e9)) {
        const a = this.view.project(e.x, this.view.height(e.x, e.y) + 0.4, e.y);
        const b = this.view.project(mate.x, this.view.height(mate.x, mate.y) + 0.4, mate.y);
        c.strokeStyle = w.pairState(e) > 0 ? '#8fe08a99' : '#ff8b7899';
        c.setLineDash([5, 5]);
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(a[0], a[1]);
        c.lineTo(b[0], b[1]);
        c.stroke();
        c.setLineDash([]);
      }
      if (e?.rally && e.owner === this.me) {
        const b = this.view.project(e.rally.x, this.view.height(e.rally.x, e.rally.y) + 0.1, e.rally.y);
        c.fillStyle = '#8fe08a';
        c.beginPath();
        c.moveTo(b[0], b[1]);
        c.lineTo(b[0], b[1] - 24);
        c.lineTo(b[0] + 15, b[1] - 18);
        c.lineTo(b[0] + 2, b[1] - 12);
        c.fill();
      }
    }
    for (const e of w.list) {
      if (e.dead || e.def.kind === 'node' || e.def.kind === 'thing' || e.def.hp > 900 * 10) continue;
      const focus = this.sel.has(e.id) || this.hover === e.id;
      const state = e.def.hero && e.buffs.length ? STATES.find((id) => e.buff(id)) : undefined;
      if (!focus && !state && (e.hp >= e.maxHp || e.owner === 3) && !e.thanks && e.kok !== 2) continue;
      if (!w.sees(this.me, e)) continue;
      if (e.has('croak') || e.has('koksha')) continue;
      const top = this.view.height(e.x, e.y) + e.def.height * (e.def.hero ? 1.15 : 1) + (e.def.fly ? 0.9 : 0.25);
      const [x, y, ok] = this.view.project(e.x, top, e.y);
      if (!ok) continue;
      const len = e.def.size ? 26 + e.def.size * 13 : e.has('boss') ? 64 : e.def.hero ? 46 : 34;
      if (e.kok === 2) {
        c.fillStyle = '#8fe08a';
        c.font = '700 13px Tahoma, sans-serif';
        c.textAlign = 'center';
        if (!e.has('boss')) c.fillText('40 кукичей', x, y);
        continue;
      }
      const q = Math.max(0, e.hp / e.maxHp);
      c.fillStyle = '#0b1014cc';
      c.fillRect(x - len / 2 - 1, y - 1, len + 2, 7);
      c.fillStyle = e.kok ? '#ffe27a' : w.hostile(this.me, e.owner) ? '#ff5b4a' : q > 0.5 ? '#57d65f' : q > 0.25 ? '#f0c14a' : '#ff8b4a';
      c.fillRect(x - len / 2, y, len * (e.kok ? Math.max(0, (e.kokUntil - w.tick) / 600) : q), 5);
      if (e.maxMana && e.owner === this.me) {
        c.fillStyle = '#5aa9e8';
        c.fillRect(x - len / 2, y + 5, (len * e.mana) / e.maxMana, 2);
      }
      if (state && !e.thanks) {
        c.fillStyle = BUFFS[state].good ? '#a8f0c0' : '#ffc0a0';
        c.strokeStyle = '#0b1014cc';
        c.lineWidth = 3;
        c.font = '700 12px Tahoma, sans-serif';
        c.textAlign = 'center';
        const say = BUFFS[state].name.split(':')[0];
        c.strokeText(say, x, y - 5);
        c.fillText(say, x, y - 5);
      }
      if (e.thanks) {
        c.fillStyle = '#ffd166';
        c.font = '700 15px Tahoma, sans-serif';
        c.textAlign = 'center';
        c.fillText('Нажми на меня', x, y - 8);
      }
    }
    for (const o of this.orderMark) {
      o.t -= dt;
      const [x, y] = this.view.project(o.x, this.view.height(o.x, o.y) + 0.1, o.y);
      const r = 5 + o.t * 26;
      c.strokeStyle = o.bad ? '#ff7a6a' : '#8fe08a';
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(x, y, r, r * 0.7, 0, 0, 6.3);
      c.stroke();
    }
    this.orderMark = this.orderMark.filter((o) => o.t > 0);
    if (this.mode?.t === 'cast') {
      const a = ABILITIES[this.mode.ab];
      if (a.radius && a.target === 'point') {
        const [gx, gy] = this.view.ground(this.mouse.x, this.mouse.y);
        c.strokeStyle = '#c9a0ff';
        c.lineWidth = 2;
        c.beginPath();
        for (let i = 0; i <= 28; i++) {
          const px = gx + Math.cos(i * 0.2244) * a.radius;
          const py = gy + Math.sin(i * 0.2244) * a.radius;
          const p = this.view.project(px, this.view.height(px, py) + 0.1, py);
          c.lineTo(p[0], p[1]);
        }
        c.stroke();
      }
    }
    if (this.drag?.on) {
      c.strokeStyle = '#8fe08a';
      c.fillStyle = '#8fe08a22';
      c.lineWidth = 1.5;
      const { x, y } = this.drag;
      c.fillRect(x, y, this.mouse.x - x, this.mouse.y - y);
      c.strokeRect(x, y, this.mouse.x - x, this.mouse.y - y);
    }
  }
}
