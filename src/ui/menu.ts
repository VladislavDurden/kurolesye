import { FACTIONS, PLAYABLE } from '../data/factions';
import { after, BACK, BONUS, book, CAKES, DRAFT, isOpen, LETTERS, MISSIONS, page, SON } from '../data/missions';
import { DRAFTS } from '../data/missions/draftscenes';
import { LAST } from '../data/missions/draft/four';
import { FRONT } from '../data/missions/front';
import { CAST } from '../data/cast';
import { ABILITIES } from '../data/abilities';
import { ROLES, TAGS, edge, strong } from '../data/counters';
import { DUEL } from '../data/forks';
import { icon } from './icons';
import { BETWEEN } from '../data/missions/between';
import { ENDINGS } from '../data/missions/c';
import { UNITS } from '../data/units';
import type { Game } from '../game';
import { wipe } from '../save';
import { BINDS, bind, customKeys, isCell, keyOf, label, loadKeys, usable } from '../keys';
import type { BindId } from '../keys';
import type { Choice, Ending, Mission, MissionDef } from '../sim/mission';
import { HUMAN } from '../sim/types';
import type { SideId } from '../sim/types';
import { ARMY_EVERY, LEVELS } from '../sim/world';
import { host, invite, isLocal, join, kindOf, pickCode, SITE, tab } from '../net/link';
import type { Link } from '../net/wire';
import type { Session } from '../net/session';
import type { World } from '../sim/world';

const blots = (s: string): string => s.replace(/\[клякса\]/g, '<span class="blot" title="Чернила съедены"></span>');
const LEVEL = ['Спокойно', 'Обычно', 'Трудно'];
const ASIDE: Record<1 | 2 | 3, string> = { 1: 'Тем временем', 2: 'С лицевой стороны', 3: 'Между страниц' };
const NEXT: Record<1 | 2 | 3, string> = { 1: 'Следующая страница', 2: 'Следующий лист', 3: 'Следующая страница' };
const clock = (t: number): string => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;

export class Menu {
  private onEsc: (() => void) | null = null;
  private screen = '';
  book: 1 | 2 | 3 = 1;
  private attempt = 0;
  private cancel: (() => void) | null = null;

  constructor(private readonly g: Game, private readonly root: HTMLElement) {}

  get open(): boolean {
    return this.root.childElementCount > 0;
  }

  close(): void {
    this.screen = '';
    this.root.innerHTML = '';
    this.root.className = '';
    this.onEsc = null;
  }

  escape(): void {
    this.onEsc?.();
  }

  private show(html: string, veil: boolean, act: Record<string, (b: HTMLElement) => void>, esc: (() => void) | null = null): void {
    this.screen = '';
    this.root.className = veil ? 'veil' : '';
    this.root.innerHTML = html;
    this.root.scrollTop = 0;
    this.onEsc = esc;
    for (const b of this.root.querySelectorAll<HTMLElement>('[data-a]'))
      b.addEventListener('click', () => {
        this.g.sound.unlock();
        this.g.sound.play('page');
        act[b.dataset.a!]?.(b);
      });
    this.root.querySelector<HTMLElement>('.first')?.focus({ preventScroll: true });
  }

  main(): void {
    const { g } = this;
    const s = g.save;
    const sides = PLAYABLE.map((id) => `<option value="${id}">${FACTIONS[id].name}</option>`).join('');
    this.show(
      `<div class="menu"><h1>Куролесье</h1><div class="sub">Бобыли и Кукичи</div><div class="small-note">Игре тесно. Разверните окно хотя бы до 1280 × 720, иначе буквы мелкие.</div><div class="cols">
      <div class="card frame">${this.books()}</div>
      <div class="stack"><div class="card frame"><h2>Бой</h2><div class="opts"><label for="sa">Вы</label><select id="sa">${sides}</select><label for="sb">Компьютер</label><select id="sb">${sides}</select></div><div class="pair"><button class="btn big" data-a="fight">Против компьютера</button><button class="btn big" data-a="net">С другом по сети</button></div><div class="acts tight"><button class="btn" data-a="heroes">Герои и контрпики</button></div></div>
      <div class="card frame"><h2>Настройки</h2>${this.options()}<div class="acts"><button class="btn" data-a="help">Управление</button><button class="btn" data-a="credits">Титры</button><button class="btn" data-a="wipe">Начать летопись заново</button></div></div>
      <div class="card frame tally"><span>Ложек: ${s.spoons.length} из 10. Поручений: ${MISSIONS.filter((m) => s.flags[`t_${m.id}`]).length} из 10. Концовок: ${s.endings.length} из 3.</span><div class="pair"><button class="btn" data-a="chron">Что записано</button><button class="btn" data-a="cast">Действующие лица</button></div></div></div></div></div>`,
      false,
      {
        m: (b) => g.startMission([MISSIONS, BACK, DRAFT][this.book - 1][Number(b.dataset.n) - 1]),
        side: (b) => {
          this.book = Number(b.dataset.n) as 1 | 2 | 3;
          this.main();
          this.root.querySelector<HTMLElement>(`[data-a="side"][data-n="${this.book}"]`)?.focus({ preventScroll: true });
        },
        club: () => g.startMission(BONUS),
        son: () => g.startMission(SON),
        fight: () => g.startSkirmish((document.getElementById('sa') as HTMLSelectElement).value as SideId, (document.getElementById('sb') as HTMLSelectElement).value as SideId),
        net: () => this.netMenu(),
        heroes: () => this.codex((document.getElementById('sa') as HTMLSelectElement).value as SideId, () => this.main()),
        help: () => this.help(() => this.main()),
        credits: () => this.credits(() => this.main()),
        chron: () => this.chronicle(() => this.main()),
        cast: () => this.cast(() => this.main()),
        wipe: () => this.confirmWipe(),
      },
    );
    (document.getElementById('sb') as HTMLSelectElement).value = 'city';
    this.bindOptions();
  }

  private books(): string {
    const s = this.g.save;
    const tab = (n: 1 | 2 | 3, name: string): string => `<button role="tab" aria-selected="${this.book === n}" data-a="side" data-n="${n}">${name}</button>`;
    const row = (m: MissionDef, lock: string): string => {
      const open = isOpen(s, m);
      const found = s.spoons.includes(m.id) ? '<i title="Ложка найдена">ложка</i>' : s.letters.includes(m.id) ? '<i title="Литера найдена">литера</i>' : s.cakes.includes(m.id) ? '<i title="Огузок найден">огузок</i>' : '';
      return `<button data-a="m" data-n="${page(m)}" ${open ? '' : 'disabled'}><b>${page(m)}</b><span>${open ? m.title : lock}</span>${found}${s.flags[`t_${m.id}`] ? '<i title="Поручение выполнено">поручение</i>' : ''}${s.rec[m.id]?.[1] === 2 ? '<i class="hard" title="Пройдено на сложности «Трудно»">трудно</i>' : ''}</button>`;
    };
    const tabs = `<div class="tabs" role="tablist">${tab(1, 'Летопись')}${tab(2, 'Оборот')}${tab(3, 'Черновик')}</div>`;
    if (this.book === 3) {
      const open = isOpen(s, SON);
      return `${tabs}<p class="lead">Артём прячет черновик под полкой. Там Толстомясочка, принцесса Пармезанна и одна ошибка, про которую он никому не сказал.</p><div class="list long">${DRAFT.map((m) => row(m, 'Страница слиплась')).join('')}<button data-a="son" ${open ? '' : 'disabled'}><b>+</b><span>${open ? SON.title : `Вкладыш: найдите ${CAKES} огузков`}</span>${s.son ? '<i>прочитан</i>' : ''}</button></div><p class="lead tail">Огузков: ${s.cakes.length} из ${DRAFT.length}. Поручений: ${DRAFT.filter((m) => s.flags[`t_${m.id}`]).length} из ${DRAFT.length}. Концовок: ${s.last.length} из 3.</p>`;
    }
    if (this.book === 1)
      return `${tabs}<div class="list">${MISSIONS.map((m) => row(m, 'Страница ещё не написана')).join('')}
      <button data-a="club" ${s.spoons.length >= 5 ? '' : 'disabled'}><b>+</b><span>${s.spoons.length >= 5 ? BONUS.title : 'Вкладыш: найдите 5 ложек'}</span></button></div>`;
    const rows = BACK.map((m) => row(m, page(m) > s.back ? 'Лист ещё не перевёрнут' : `Сначала запись ${m.front} летописи`));
    const slots = Object.entries(LETTERS).map(([id, c]) => `<b class="${s.letters.includes(id) ? 'on' : ''}">${s.letters.includes(id) ? c : '·'}</b>`).join('');
    return `${tabs}<p class="lead">Летопись написана на старых бумагах Конторки. Тихон Скрепкин ищет на обороте соседа по столу.</p><div class="list">${rows.join('')}<button disabled><b>${BACK.length + 1}</b><span>Дальше листы ещё не подшиты</span></button></div><div class="letters" aria-label="Найдено литер: ${s.letters.length} из 6"><span>Печать</span>${slots}</div>`;
  }

  private confirmWipe(): void {
    this.show(`<div class="book page"><h2>Начать заново?</h2><p>Пройденные миссии всех трёх книг, ложки, огузки и концовки сотрутся. Вернуть их не получится.</p><div class="acts"><button class="btn big" data-a="yes">Стереть летопись</button><button class="btn big alt first" data-a="no">Оставить</button></div></div>`, true, {
      yes: () => {
        this.g.save = wipe(this.g.save);
        this.g.persist();
        this.main();
      },
      no: () => this.main(),
    }, () => this.main());
  }

  private options(): string {
    const s = this.g.save;
    return `<div class="opts"><label for="od">Сложность</label><select id="od">${LEVEL.map((l, i) => `<option value="${i}" ${i === s.diff ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <label for="of">Звуки</label><input id="of" type="range" min="0" max="100" value="${Math.round(s.fx * 100)}"><label for="om">Музыка</label><input id="om" type="range" min="0" max="100" value="${Math.round(s.music * 100)}">
    <label for="or">Картинка</label><select id="or">${['Авто', 'Низкая', 'Средняя', 'Высокая', 'Старая приставка'].map((t, i) => `<option value="${i}" ${s.gfx === i ? 'selected' : ''}>${t}</option>`).join('')}</select>
    <label for="oe">Прокрутка у края</label><input id="oe" type="checkbox" ${s.edge ? 'checked' : ''} style="justify-self:start"></div>`;
  }

  private bindOptions(): void {
    const { g } = this;
    const on = (id: string, fn: (e: HTMLInputElement) => void) =>
      document.getElementById(id)?.addEventListener('input', (ev) => {
        fn(ev.target as HTMLInputElement);
        g.persist();
      });
    on('od', (e) => {
      g.save.diff = Number(e.value);
      g.low = Math.min(g.low, g.save.diff);
      if (g.world && !g.online) g.world.diff = g.save.diff;
    });
    on('of', (e) => {
      g.save.fx = g.sound.volFx = Number(e.value) / 100;
      g.sound.volumes();
    });
    on('om', (e) => {
      g.save.music = g.sound.volMusic = Number(e.value) / 100;
      g.sound.volumes();
    });
    on('or', (e) => {
      g.save.gfx = Number(e.value);
      g.view.picture(g.save.gfx);
    });
    on('oe', (e) => (g.save.edge = e.checked));
  }

  between(d: MissionDef, go: () => void): void {
    const sc = BETWEEN[d.id] ?? FRONT[d.id] ?? DRAFTS[d.id];
    const lines = sc.lines(this.g.save.flags).map(([who, text]) => {
      const f = this.g.hud.face(who);
      return `<div class="ln"><img src="${f.img}" alt=""><div><b>${f.name}</b><p>${text}</p></div></div>`;
    });
    this.show(`<div class="book page"><h2>${ASIDE[book(d)]}</h2><div class="where">${sc.where}${book(d) > 1 ? '' : `. Между записями ${d.n - 1} и ${d.n}`}</div><div class="scene">${lines.join('')}</div><div class="acts"><button class="btn big first" data-a="go">Дальше</button></div></div>`, true, { go }, go);
  }

  brief(d: MissionDef, go: () => void): void {
    let k = 0;
    const ink = (p: string): string =>
      p.replace(/\[клякса\]/g, () => {
        const n = k++;
        return d.ink?.[n] ? `<button class="blot" data-a="ink" data-n="${n}" title="${d.front ? 'Замазано' : d.draft ? 'Зачёркнуто' : 'Чернила съедены'}. Можно поскрести"></button>` : '<span class="blot" title="Чернила съедены"></span>';
      });
    const reread = (BETWEEN[d.id] ?? FRONT[d.id] ?? DRAFTS[d.id]) && this.g.save.seen.includes(d.id);
    this.show(`<div class="book page"><h2>${[BONUS.id, SON.id].includes(d.id) ? '' : `${page(d)}. `}${d.title}</h2><div class="where">${d.place}</div>${d.brief.map((p) => `<p>${ink(p)}</p>`).join('')}${d.side ? `<p class="task">Поручение по желанию: ${d.side.goal.replace(/: \d+ из \d+$/, '')}.${this.g.save.flags[`t_${d.id}`] ? ' Уже выполнено.' : ''}</p>` : ''}<div class="acts"><button class="btn big first" data-a="go">В Зазеркалье</button>${reread ? `<button class="btn big alt" data-a="scene">${ASIDE[book(d)]}</button>` : ''}<button class="btn big alt" data-a="menu">Закрыть летопись</button></div></div>`, true, {
      go,
      menu: () => this.g.toMenu(),
      scene: () => this.between(d, () => this.brief(d, go)),
      ink: (b) => {
        const q = document.createElement('span');
        q.className = 'ink';
        q.title = 'Артём слизал не всё';
        q.textContent = d.ink?.[Number(b.dataset.n)] ?? '';
        b.replaceWith(q);
      },
    }, go);
  }

  pause(back: () => void, online = false): void {
    if (online) {
      const s = this.g.net;
      const left = s ? s.pauses[s.me] : 0;
      const hold = s?.paused != null
        ? '<button class="btn big" data-a="hold">Снять паузу</button>'
        : `<button class="btn big" data-a="hold"${left > 0 ? '' : ' disabled'}>Пауза для обоих (${left})</button>`;
      const note = s?.paused != null ? 'Бой стоит на паузе у обоих.' : 'Бой по сети не останавливается, пока открыто это окно. Остановить его можно общей паузой.';
      this.show(`<div class="card frame" style="width:min(460px,calc(100vw - 48px))"><h2>Меню</h2><p class="net-note">${note}</p>${this.options()}<div class="acts"><button class="btn big first" data-a="back">Вернуться в бой</button>${hold}<button class="btn big" data-a="yield">Сдаться</button><button class="btn big" data-a="help">Управление</button><button class="btn big alt" data-a="menu">Выйти в меню</button></div></div>`, true, {
        back,
        hold: () => {
          this.g.togglePause();
          back();
        },
        yield: () => {
          this.g.yieldNet();
          back();
        },
        help: () => this.help(() => this.pause(back, true)),
        menu: () => this.g.toMenu(),
      }, back);
      this.bindOptions();
      return;
    }
    this.show(`<div class="card frame" style="width:min(460px,calc(100vw - 48px))"><h2>Пауза</h2>${this.options()}<div class="acts"><button class="btn big first" data-a="back">Продолжить</button><button class="btn big" data-a="again">Заново</button><button class="btn big" data-a="help">Управление</button><button class="btn big" data-a="menu">В меню</button></div></div>`, true, {
      back,
      again: () => this.g.restart(),
      help: () => this.help(() => this.pause(back)),
      menu: () => this.g.toMenu(),
    }, back);
    this.bindOptions();
  }

  help(back: () => void): void {
    const k = (id: BindId) => label(keyOf(id));
    const rows: [string, string][] = [
      ['Левый клик, рамка', 'Выбрать. Двойной клик: все такие же на экране. Shift: добавить'],
      ['Правый клик', 'Идти, бить, рубить лес, охотиться, собирать, чинить, нанять бобыля, погладить кокшу'],
      [[0, 1, 2, 3].map((i) => k(`c${i}`)).join(' '), 'Умения, найм, постройки (буквы на кнопках, раскладка не важна)'],
      [[4, 5, 6].map((i) => k(`c${i}`)).join(', '), 'Атаковать по дороге, стоп, держать место'],
      ['Shift и приказ', 'Поставить приказ в очередь'],
      ['Ctrl или Alt и цифра', 'Записать группу. Цифра: выбрать. Дважды: показать'],
      [`${k('up')} ${k('down')} ${k('left')} ${k('right')}, край экрана, средняя кнопка`, 'Двигать камеру. Колесо: ближе и дальше'],
      [k('hero'), 'Пропустить реплику или найти героя'],
      [k('idle'), 'Следующий рабочий без дела'],
      [k('tab'), 'Переключить вид юнитов в отряде'],
      [`Esc, ${k('pause')}`, 'Отменить, пауза'],
      [k('chat'), 'Написать сопернику в бою по сети'],
      [`${k('pause')} в бою по сети`, 'Общая пауза для обоих, у каждого по 3. Снять может любой'],
    ];
    const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    this.show(`<div class="book page"><h2>Управление</h2><table class="keys">${rows.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${b}</td></tr>`).join('')}</table><div class="acts"><button class="btn big first" data-a="back">Понятно</button><button class="btn big alt" data-a="keys">Изменить клавиши</button></div></div>`, true, { back, keys: () => this.keys(() => this.help(back)) }, back);
  }

  keys(back: () => void, note = ''): void {
    const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const key = (id: BindId) => `<button class="btn key" data-a="set" data-k="${id}">${esc(label(keyOf(id)))}</button>`;
    const rows = BINDS.filter((b) => !isCell(b.id)).map((b) => `<tr><td>${b.name}</td><td>${key(b.id)}</td></tr>`).join('');
    const grid = BINDS.filter((b) => isCell(b.id)).map((b) => key(b.id)).join('');
    this.show(
      `<div class="book page"><h2>Клавиши</h2><div class="where">Нажмите на клавишу в списке, потом новую. Если она уже занята, клавиши поменяются местами. Esc отменяет</div>
      <table class="keys rebind">${rows}</table><h3>Кнопки панели внизу экрана</h3><div class="key-grid">${grid}</div>
      <p class="net-status" id="ns">${note}</p><p class="fate">Цифры заняты группами, Esc открывает меню. Их поменять нельзя.</p>
      <div class="acts"><button class="btn big first" data-a="back">Готово</button><button class="btn big alt" data-a="reset">Как было</button></div></div>`,
      true,
      {
        back,
        reset: () => {
          loadKeys({});
          this.storeKeys();
          this.keys(back, 'Клавиши вернулись как были.');
        },
        set: (b) => this.listen(b, back),
      },
      back,
    );
  }

  private storeKeys(): void {
    this.g.save.keys = customKeys();
    this.g.persist();
  }

  private listen(b: HTMLElement, back: () => void): void {
    const id = b.dataset.k as BindId;
    for (const q of this.root.querySelectorAll('.key.wait')) q.classList.remove('wait');
    b.classList.add('wait');
    b.textContent = 'Нажмите…';
    b.blur();
    const grab = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      window.removeEventListener('keydown', grab, true);
      if (!b.isConnected) return;
      if (e.code === 'Escape') return this.keys(back);
      if (!usable(e.code)) return this.keys(back, 'Эту клавишу поменять нельзя: цифры заняты группами, Esc открывает меню.');
      bind(id, e.code);
      this.storeKeys();
      this.keys(back, `«${BINDS.find((q) => q.id === id)?.name}»: ${label(e.code)}`);
    };
    window.addEventListener('keydown', grab, true);
  }

  choose(c: Choice, pick: (i: number) => void): void {
    this.show(`<div class="book page"><div class="ask"><img src="${this.g.hud.portraits[c.who] ?? ''}" alt=""><div><b>${this.g.hud.face(c.who).name}</b><p>${c.text}</p></div></div>${c.options.map((o, i) => `<button class="btn wide" data-a="pick" data-n="${i}">${o}</button>`).join('')}</div>`, true, { pick: (b) => pick(Number(b.dataset.n)) });
  }

  result(won: boolean, text: string, m: Mission | null, w: World, rec?: { best: number; prev: number | null }): void {
    const s = w.players[w.me].stats;
    const t = Math.floor(w.tick / 20);
    const next = m ? after(m.def) : undefined;
    const last = !next || !isOpen(this.g.save, next);
    const wait = won && m?.def.front ? (next ? (last ? `Следующий лист откроется, когда в летописи будет запись ${next.front}.` : '') : 'Дальше листы ещё не подшиты. Продолжение будет.') : '';
    this.show(
      `<div class="book page"><h2>${won ? 'Записано' : 'Страница испорчена'}</h2><div class="where">${m ? m.def.title : this.g.online ? 'Бой с другом' : 'Бой'}</div><p>${text}</p>${won && m?.def.after ? `<p><i>${blots(m.def.after)}</i></p>` : ''}
      ${m ? `<table><tr><td>Время</td><td>${clock(t)}</td></tr>${rec ? `<tr><td>Лучшее время</td><td>${clock(rec.best)}${rec.prev !== null && t < rec.prev ? ` <b class="rec-new">новый рекорд, было ${clock(rec.prev)}</b>` : ''}</td></tr>` : ''}<tr><td>Ококано бобылей</td><td>${s.koked}</td></tr><tr><td>Нанято окумеканных</td><td>${s.hired}</td></tr><tr><td>Забрано в хлев</td><td>${s.lost}</td></tr>${m?.def.side ? `<tr><td>Поручение</td><td>${m.side === 'done' ? 'выполнено' : 'не выполнено'}</td></tr>` : ''}</table>` : this.duel(w)}${won && m?.def.side && m.side === 'done' ? `<p class="task">Летопись запомнит: ${m.def.side.gift}.</p>` : ''}${wait ? `<p class="task">${wait}</p>` : ''}
      <div class="acts">${this.g.online ? (this.g.net?.live ? '<button class="btn big first" data-a="lobby">Ещё бой</button>' : '') : `${won && !last ? `<button class="btn big first" data-a="next">${NEXT[m ? book(m.def) : 1]}</button>` : ''}${won ? '' : '<button class="btn big first" data-a="again">Переписать</button>'}`}<button class="btn big alt" data-a="menu">В меню</button></div></div>`,
      true,
      { next: () => this.g.nextMission(), again: () => this.g.restart(), lobby: () => this.g.toLobby(), menu: () => this.g.toMenu() },
    );
    if (!m) this.hoverChart();
  }

  private chart: { t: number[]; a: number[]; b: number[]; x: (i: number) => number; y: (v: number) => number } | null = null;

  private duel(w: World): string {
    const me = w.me;
    const op = me === 0 ? 1 : 0;
    const alive = (o: number) => w.list.filter((e) => !e.dead && e.owner === o && e.isUnit && !e.expire).reduce((n, e) => n + (e.def.food ?? 0), 0);
    const hero = (o: number) => Math.max(0, ...w.list.filter((e) => !e.dead && e.owner === o && e.def.hero && !e.expire).map((e) => e.level), ...w.players[o].fallen.map((f) => f.level));
    const st = (o: number) => w.players[o].stats;
    const team = (o: number): [string, number][] => [...w.list.filter((e) => !e.dead && e.owner === o && e.def.hero && !e.expire).map((e): [string, number] => [e.def.id, e.level]), ...w.players[o].fallen.map((f): [string, number] => [f.def, f.level])];
    const rows: [string, (o: number) => number][] = [
      ['Собрано кукичей, дерева и еды', (o) => st(o).got],
      ['Обучено и нанято', (o) => st(o).trained + st(o).hired],
      ['Построено', (o) => st(o).built],
      ['Побеждено врагов', (o) => st(o).beaten],
      ['Потеряно своих', (o) => st(o).lost],
      ['Лучший герой, уровень', hero],
    ];
    const table = `<table class="duel-stats"><tr><th>Время боя ${clock(Math.floor(w.tick / 20))}</th><th>Вы</th><th>Соперник</th></tr>${rows.map(([name, f]) => `<tr><td>${name}</td><td>${Math.round(f(me))}</td><td>${Math.round(f(op))}</td></tr>`).join('')}<tr><td>Герои</td>${[me, op].map((o) => `<td><div class="team">${team(o).map(([id, lv]) => `<span title="${UNITS[id].name}, уровень ${lv}"><img src="${this.g.hud.portraits[id] ?? ''}" alt="${UNITS[id].name}">${lv}</span>`).join('') || '—'}</div></td>`).join('')}</tr></table>`;
    const a = [...st(me).army, alive(me)];
    const b = [...st(op).army, alive(op)];
    const t = a.map((_, i) => (i < a.length - 1 ? ((i + 1) * ARMY_EVERY) / 20 : w.tick / 20));
    if (a.length < 3) {
      this.chart = null;
      return table;
    }
    t.unshift(0);
    a.unshift(0);
    b.unshift(0);
    const W = 620;
    const H = 170;
    const L = 34;
    const R = 12;
    const T = 10;
    const B = 24;
    const top = Math.max(10, Math.ceil(Math.max(...a, ...b) / 10) * 10);
    const end = t[t.length - 1];
    const x = (i: number) => L + (t[i] / end) * (W - L - R);
    const y = (v: number) => T + (1 - v / top) * (H - T - B);
    this.chart = { t, a, b, x, y };
    const line = (v: number[], cls: string) => `<polyline class="${cls}" points="${v.map((q, i) => `${x(i).toFixed(1)},${y(q).toFixed(1)}`).join(' ')}"/>`;
    const grid = [0, top / 2, top].map((v) => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('');
    const mins = end / 60;
    const step = [1, 2, 5, 10, 15, 20, 30].find((q) => mins / q <= 6) ?? 60;
    let ticks = '';
    for (let q = 0; q <= mins; q += step) ticks += `<text class="ax" x="${L + ((q * 60) / end) * (W - L - R)}" y="${H - 6}" text-anchor="middle">${q} мин</text>`;
    return `${table}<h3>Войско по ходу боя</h3><div class="legend"><span><i class="sw me"></i>Вы</span><span><i class="sw op"></i>Соперник</span><span class="hint">кашка, которую занимают живые бойцы</span></div>
      <div class="army"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Размер войска по минутам: у вас и у соперника">${grid}${ticks}${line(b, 'op')}${line(a, 'me')}<line class="cross" id="cx" y1="${T}" y2="${H - B}" hidden/><circle class="me" id="ca" r="4" hidden/><circle class="op" id="cb" r="4" hidden/><rect class="hit" x="${L}" y="0" width="${W - L - R}" height="${H}"/></svg><div class="tip" id="ct" hidden></div></div>`;
  }

  private hoverChart(): void {
    const c = this.chart;
    const svg = this.root.querySelector<SVGSVGElement>('.army svg');
    const tip = document.getElementById('ct');
    if (!c || !svg || !tip) return;
    const parts = ['cx', 'ca', 'cb'].map((id) => document.getElementById(id)!);
    const [cx, ca, cb] = parts;
    const hide = () => {
      for (const p of [...parts, tip]) p.toggleAttribute('hidden', true);
    };
    svg.addEventListener('pointerleave', hide);
    svg.addEventListener('pointermove', (e) => {
      const box = svg.getBoundingClientRect();
      const px = ((e.clientX - box.left) / box.width) * svg.viewBox.baseVal.width;
      let i = 0;
      for (let k = 1; k < c.t.length; k++) if (Math.abs(c.x(k) - px) < Math.abs(c.x(i) - px)) i = k;
      const X = c.x(i);
      cx.setAttribute('x1', String(X));
      cx.setAttribute('x2', String(X));
      ca.setAttribute('cx', String(X));
      ca.setAttribute('cy', String(c.y(c.a[i])));
      cb.setAttribute('cx', String(X));
      cb.setAttribute('cy', String(c.y(c.b[i])));
      for (const p of [...parts, tip]) p.removeAttribute('hidden');
      tip.innerHTML = `<b>${clock(Math.round(c.t[i]))}</b><span><i class="sw me"></i>Вы ${c.a[i]}</span><span><i class="sw op"></i>Соперник ${c.b[i]}</span>`;
      const left = (X / svg.viewBox.baseVal.width) * box.width;
      tip.style.left = `${Math.min(box.width - tip.offsetWidth, Math.max(0, left - tip.offsetWidth / 2))}px`;
    });
  }

  ending(e: Ending, go: () => void): void {
    this.show(`<div class="book page"><h2>${e.title}</h2><div class="where">Последняя страница</div>${e.text.map((p) => `<p>${p}</p>`).join('')}${e.fates?.length ? `<h3>Что стало с остальными</h3>${e.fates.map((p) => `<p class="fate">${p}</p>`).join('')}` : ''}<div class="acts"><button class="btn big first" data-a="go">Закрыть летопись</button></div></div>`, true, { go });
  }

  chronicle(back: () => void): void {
    const s = this.g.save;
    const f = s.flags;
    const picks: Record<number, string[]> = {
      6: [f.arepych === 'george' ? 'Арепыч съел кашку и вспомнил, что он Георгий Николаевич.' : f.arepych === 'hunter' ? 'Арепыч остался счастливым охотником.' : '', f.kazna === 'circus' ? 'Казна Града отдана цирку.' : f.kazna === 'self' ? 'Казна Града забрана себе.' : ''],
      8: [f.medal === 'spared' ? 'Пальчик-медаль пощажён.' : f.medal === 'taken' ? 'Пальчик-медаль отправлен в Сладкий хлев.' : ''],
      9: [f.answer === 'beside' ? 'Ответ Истуканусу: «Стоять рядом умею с любым».' : f.answer === 'seek' ? 'Ответ Истуканусу: «Тот, кто ещё ищет».' : f.answer === 'order' ? 'Ответ Истуканусу: «Пара не нужна, нужен порядок».' : ''],
    };
    const done = MISSIONS.filter((m) => m.n < s.unlocked || (m.n === 10 && s.endings.length));
    const rows = done
      .map((m) => {
        const notes = [...(picks[m.n] ?? []).filter(Boolean), m.side ? (f[`t_${m.id}`] ? `Поручение выполнено: ${m.side.gift}.` : 'Поручение не выполнено.') : '', s.spoons.includes(m.id) ? 'Ложка найдена.' : '', s.rec[m.id] ? `Лучшее время ${clock(s.rec[m.id][0])}, сложность «${LEVEL[s.rec[m.id][1]]}».` : ''].filter(Boolean);
        return `<div class="rec"><b>${m.n}. ${m.title}</b>${notes.map((q) => `<span>${q}</span>`).join('')}</div>`;
      })
      .join('');
    const told: Record<string, string[]> = {
      k1: [f.alesya === 'asked' ? 'Алесе задан прямой вопрос.' : f.alesya === 'quiet' ? 'Алесе сказано, что ошиблись дверью.' : ''],
      k2: [
        f.north === 'told' ? 'Роще сказано, что северная дорога пуста.' : f.north === 'silent' ? 'Роща так и сидит на северной дороге.' : '',
        f.sack === 'seen' ? 'Мешок Эдгара развязан. Оттуда посмотрели.' : f.sack === 'blind' ? 'Мешок Эдгара проштампован не глядя.' : '',
        f.pear === 'asked' ? 'Про глаз у груши спросили.' : f.pear === 'wrote' ? 'Накладная на грушу выписана.' : '',
      ],
      k3: [f.tolik === 'fed' ? 'Толик накормлен.' : f.tolik === 'lied' ? 'Толику сказано, что мякиша нет.' : '', f.clip === true ? 'Пацаноиду дана скрепка.' : ''],
    };
    const sheets = BACK.filter((m) => page(m) < s.back)
      .map((m) => `<div class="rec"><b>${page(m)}. ${m.title}</b>${[...told[m.id].filter(Boolean), m.side ? (f[`t_${m.id}`] ? `Поручение выполнено: ${m.side.gift}.` : 'Поручение не выполнено.') : '', s.letters.includes(m.id) ? 'Литера найдена.' : '', s.rec[m.id] ? `Лучшее время ${clock(s.rec[m.id][0])}, сложность «${LEVEL[s.rec[m.id][1]]}».` : ''].filter(Boolean).map((q) => `<span>${q}</span>`).join('')}</div>`)
      .join('');
    const said: Record<string, string[]> = {
      p2: [f.signed === 'read' ? 'Бумага прочитана и подписана.' : f.signed === 'ate' ? 'Бумага съедена наполовину. Подпись осталась.' : 'Бумага подписана не глядя.'],
      p3: [f.honest === 'told' ? 'Артём сознался Бабе Жуле.' : f.honest === 'late' ? 'Артём промолчал в яме, но сознался в Старом Зазеркалье.' : 'Артём никому не сказал.'],
      p4: [f.parm === 'told' ? 'Пармезанна прочитала письмо создателя.' : 'Письмо создателя от Пармезанны скрыли.'],
      p6: [f.rimma === 'free' ? 'Костяная Римма вышла из куба.' : 'Костяная Римма осталась в кубе.'],
      p9: [f.book === 'who' ? 'Спасена книга о том, кто такой Евлампий.' : 'Спасена книга о том, как запечатывать.'],
      p11: [f.chief === 'none' ? 'Главного брата нет, мешают вместе.' : `Главным братом записан номер ${f.chief}.`],
      p12: [f.trick === 'free' ? 'Пармезанна дальше сама.' : 'Пармезанна сказала: «Фокус так фокус».'],
    };
    const drafts = DRAFT.filter((m) => page(m) < s.draft)
      .map((m) => `<div class="rec"><b>${page(m)}. ${m.title}</b>${[...(said[m.id] ?? []), f[`t_${m.id}`] ? `Поручение выполнено: ${m.side?.gift}.` : 'Поручение не выполнено.', s.cakes.includes(m.id) ? 'Огузок найден.' : '', s.rec[m.id] ? `Лучшее время ${clock(s.rec[m.id][0])}, сложность «${LEVEL[s.rec[m.id][1]]}».` : ''].filter(Boolean).map((q) => `<span>${q}</span>`).join('')}</div>`)
      .join('');
    const heroes = Object.entries(f)
      .filter(([k]) => k.startsWith('xp_') && UNITS[k.slice(3)])
      .map(([k, v]) => `${UNITS[k.slice(3)].name}, уровень ${LEVELS.filter((q) => Number(v) >= q).length}`);
    const ends = s.endings.map((k) => ENDINGS[k as keyof typeof ENDINGS]?.title).concat(s.last.map((k) => LAST[k]?.title)).filter(Boolean);
    this.show(
      `<div class="book page"><h2>Что записано</h2><div class="where">Летопись Артёма, чистовик</div>${rows || '<p>Пока не записано ни одной страницы.</p>'}${sheets ? `<h3>Оборот</h3>${sheets}` : ''}${drafts ? `<h3>Черновик</h3>${drafts}` : ''}${heroes.length ? `<h3>Герои</h3><p class="fate">${heroes.join('. ')}.</p>` : ''}${ends.length ? `<h3>Концовки</h3><p class="fate">${ends.map((q) => `«${q}»`).join(', ')}.</p>` : ''}${s.club ? '<p class="fate">Вкладыш прочитан: Евген попал в клуб.</p>' : ''}${s.son ? '<p class="fate">Вкладыш прочитан: Толстомясочка доела во сне всё.</p>' : ''}<div class="acts"><button class="btn big first" data-a="back">Закрыть</button></div></div>`,
      true,
      { back },
      back,
    );
  }

  codex(side: SideId, back: () => void, pick = FACTIONS[side].heroes[0]): void {
    const all = PLAYABLE.flatMap((s) => FACTIONS[s].heroes);
    const { portraits } = this.g.hud;
    const d = UNITS[pick];
    const r = ROLES[pick];
    const face = (id: string, on = false) => `<button class="mini ${on ? 'on' : ''}" data-a="who" data-n="${id}" title="${UNITS[id].name}"><img src="${portraits[id] ?? ''}" alt="${UNITS[id].name}"></button>`;
    const row = (title: string, l: string[]) => `<div class="vs"><b>${title}</b><div>${l.length ? l.map((id) => face(id)).join('') : '<i>никого</i>'}</div></div>`;
    const skills = d.abilities!
      .map((id) => {
        const a = ABILITIES[id];
        return `<div class="ln"><img class="ic" src="${icon(a.icon)}" alt=""><div><b>${a.name}</b><p>${a.desc}${DUEL[id]?.note ? ` ${DUEL[id].note}` : ''}</p></div></div>`;
      })
      .join('');
    const top = this.root.querySelector('.codex')?.scrollTop ?? 0;
    this.show(
      `<div class="book page codex"><h2>Герои и контрпики</h2><div class="where">Только для боя. Соперник виден сразу, как позвал героя, так что второго и третьего выбирайте под него</div>
      <div class="picks">${PLAYABLE.map((s) => `<div><b>${FACTIONS[s].name}</b><div>${FACTIONS[s].heroes.map((id) => face(id, id === pick)).join('')}</div></div>`).join('')}</div>
      <div class="who"><img src="${portraits[pick] ?? ''}" alt=""><div><h3>${d.name}</h3><p>${d.desc}</p><p><b>${r.role}:</b> ${r.is.map((t) => TAGS[t]).join(', ')}. Хорош против ${strong(pick)}.</p></div></div>
      ${row('Силён против', all.filter((q) => edge(pick, q) > 0))}${row('Слаб против', all.filter((q) => edge(pick, q) < 0))}
      <ul class="why">${Object.values(r.vs).map((t) => `<li>${t}.</li>`).join('')}</ul>
      <div class="scene cast">${skills}</div>
      <div class="acts"><button class="btn big first" data-a="back">Закрыть</button></div></div>`,
      true,
      { back, who: (b) => this.codex(side, back, b.dataset.n!) },
      back,
    );
    const el = this.root.querySelector('.codex');
    if (el) el.scrollTop = top;
  }

  cast(back: () => void): void {
    const s = this.g.save;
    const met = CAST.filter((p) => p.met(s));
    const cards = met
      .map((p) => {
        const f = this.g.hud.face(p.id);
        return `<div class="ln"><img src="${f.img}" alt=""><div><b>${f.name}</b>${p.text(s).filter(Boolean).map((q) => `<p>${q}</p>`).join('')}</div></div>`;
      })
      .join('');
    const left = CAST.length - met.length;
    this.show(
      `<div class="book page"><h2>Действующие лица</h2><div class="where">Записано со слов и по памяти</div><div class="scene cast">${cards}</div>${left ? `<p class="fate">Ещё не встречены: ${left}. Страницы для них оставлены пустыми.</p>` : ''}<div class="acts"><button class="btn big first" data-a="back">Закрыть</button></div></div>`,
      true,
      { back },
      back,
    );
  }

  private stopTrying(): void {
    this.attempt++;
    this.cancel?.();
    this.cancel = null;
  }

  private picker(id: string, side: SideId): string {
    return `<select id="${id}">${PLAYABLE.map((q) => `<option value="${q}" ${q === side ? 'selected' : ''}>${FACTIONS[q].name}</option>`).join('')}</select>`;
  }

  private status(text: string, bad = false): void {
    const el = document.getElementById('ns');
    if (!el) return;
    el.textContent = text;
    el.classList.toggle('bad', bad);
  }

  private connected(n: number, link: Link, me: 0 | 1): void {
    if (n !== this.attempt) {
      link.close();
      return;
    }
    this.cancel = null;
    this.g.openSession(link, me, me === 0 ? 'grove' : 'city');
  }

  private copier(): Record<string, (b: HTMLElement) => void> {
    return {
      copy: (b) => {
        const t = document.getElementById('nc') as HTMLTextAreaElement;
        if (!t.value.includes('KRL1.')) return;
        t.select();
        navigator.clipboard?.writeText(t.value).then(
          () => (b.textContent = 'Скопировано'),
          () => document.execCommand('copy'),
        );
      },
    };
  }

  netMenu(): void {
    this.stopTrying();
    const back = () => this.main();
    this.show(
      `<div class="book page"><h2>Бой с другом</h2><p>Игра идёт напрямую между двумя браузерами, без сервера. Один создаёт игру и отправляет другу ссылку через любой мессенджер. Друг открывает её и присылает обратно короткий ответный код.</p>
      <p class="fate">В ссылке и в коде есть сетевой адрес вашего компьютера. Отправляйте их только тому, с кем собираетесь играть.</p>
      <div class="acts"><button class="btn big first" data-a="host">Создать игру</button><button class="btn big" data-a="join">Подключиться по коду</button></div>
      <div class="acts"><button class="btn" data-a="tab">Две вкладки этого браузера</button><button class="btn alt" data-a="back">Назад</button></div></div>`,
      true,
      { host: () => (isLocal(location.hostname) ? this.netLocal() : this.netHost()), join: () => this.netJoin(), tab: () => this.netTab(), back },
      back,
    );
  }

  private netLocal(): void {
    const back = () => this.netMenu();
    this.show(
      `<div class="book page"><h2>Отсюда друга не позвать</h2><p>Игра открыта с вашего компьютера, по адресу ${location.host || 'файла'}. Ссылка с таким адресом у друга не откроется.</p>
      <p>Откройте игру на сайте и создайте бой там: «С другом по сети», затем «Создать игру». Друг тоже должен играть с сайта, иначе версии не совпадут.</p>
      <div class="acts"><button class="btn big first" data-a="site">Открыть на сайте</button></div>
      <div class="acts"><button class="btn" data-a="here">Создать здесь, для проверки на этом компьютере</button><button class="btn alt" data-a="back">Назад</button></div></div>`,
      true,
      { site: () => void window.open(SITE, '_blank', 'noopener'), here: () => this.netHost(), back },
      back,
    );
  }

  private netHost(): void {
    this.stopTrying();
    const n = this.attempt;
    const back = () => this.netMenu();
    let accept: ((code: string) => Promise<void>) | null = null;
    this.show(
      `<div class="book page net"><h2>Создать игру</h2><div class="where">Шаг 1. Отправьте другу эту ссылку</div><textarea id="nc" readonly rows="4">Готовлю ссылку…</textarea><div class="acts"><button class="btn" data-a="copy">Скопировать</button></div>
      <div class="where">Шаг 2. Вставьте ответный код, который пришлёт друг</div><textarea id="na" rows="4" placeholder="KRL1…"></textarea><div class="net-status" id="ns"></div>
      <div class="acts"><button class="btn big first" data-a="ok">Подключить</button><button class="btn big alt" data-a="back">Назад</button></div></div>`,
      true,
      {
        ...this.copier(),
        ok: () => {
          const code = (document.getElementById('na') as HTMLTextAreaElement).value.trim();
          if (!accept) return this.status('Подождите, код ещё готовится', true);
          if (!code) return this.status('Сначала вставьте код друга', true);
          this.status('Соединяюсь…');
          accept(code).catch((e: Error) => n === this.attempt && this.status(e.message, true));
        },
        back,
      },
      back,
    );
    host().then(
      (h) => {
        if (n !== this.attempt) return h.cancel();
        this.cancel = h.cancel;
        accept = h.accept;
        (document.getElementById('nc') as HTMLTextAreaElement).value = invite(h.code);
        h.link.then((l) => this.connected(n, l, 0), (e: Error) => n === this.attempt && this.status(e.message, true));
      },
      () => n === this.attempt && this.status('Браузер не дал создать соединение', true),
    );
  }

  netJoin(code = ''): void {
    this.stopTrying();
    const back = () => this.netMenu();
    this.show(
      `<div class="book page net"><h2>Подключиться</h2><div class="where">Шаг 1. Вставьте ссылку или код друга</div><textarea id="no" rows="4" placeholder="KRL1…"></textarea><div class="acts"><button class="btn" data-a="answer">Получить ответный код</button></div>
      <div class="where">Шаг 2. Отправьте этот код другу</div><textarea id="nc" readonly rows="4"></textarea><div class="acts"><button class="btn" data-a="copy">Скопировать</button></div><div class="net-status" id="ns"></div>
      <div class="acts"><button class="btn big alt first" data-a="back">Назад</button></div></div>`,
      true,
      {
        ...this.copier(),
        answer: () => {
          const code = (document.getElementById('no') as HTMLTextAreaElement).value.trim();
          if (!code) return this.status('Сначала вставьте код друга', true);
          this.stopTrying();
          const k = this.attempt;
          this.status('Готовлю ответный код…');
          join(code).then(
            (j) => {
              if (k !== this.attempt) return j.cancel();
              this.cancel = j.cancel;
              (document.getElementById('nc') as HTMLTextAreaElement).value = j.code;
              this.status('Отправьте код другу и ждите: игра соединится сама, когда он его вставит.');
              j.link.then((l) => this.connected(k, l, 1), (e: Error) => k === this.attempt && this.status(e.message, true));
            },
            (e: Error) => k === this.attempt && this.status(e.message, true),
          );
        },
        back,
      },
      back,
    );
    if (code) {
      (document.getElementById('no') as HTMLTextAreaElement).value = code;
      this.root.querySelector<HTMLElement>('[data-a="answer"]')?.click();
    }
  }

  progress(title: string, text: string): void {
    if (this.screen === 'progress') {
      const p = document.getElementById('np');
      if (p) p.textContent = text;
      return;
    }
    this.show(`<div class="book page"><h2>${title}</h2><p id="np">${text}</p><div class="acts"><button class="btn big alt" data-a="menu">Выйти в меню</button></div></div>`, true, { menu: () => this.g.toMenu() });
    this.screen = 'progress';
  }

  get lost(): boolean {
    return this.screen === 'lost';
  }

  paste(code: string): void {
    const t = document.getElementById('na') as HTMLTextAreaElement | null;
    if (!t) return;
    t.value = code;
    this.root.querySelector<HTMLElement>('[data-a="ok"]')?.click();
  }

  netLost(): void {
    this.stopTrying();
    const n = this.attempt;
    const since = performance.now();
    let accept: ((code: string) => Promise<void>) | null = null;
    let quitHost: (() => void) | null = null;
    let quitJoin: (() => void) | null = null;
    this.cancel = () => {
      quitHost?.();
      quitJoin?.();
    };
    const fail = (e: Error) => n === this.attempt && this.status(e.message, true);
    const back = (l: Link, other: (() => void) | null) => {
      if (n !== this.attempt) return l.close();
      other?.();
      this.cancel = null;
      this.g.relink(l);
    };
    this.show(
      `<div class="book page net"><h2>Связь с другом пропала</h2><p>Бой остановлен и ждёт. Отправьте другу эту ссылку. Пусть откроет её, даже если у него закрылась страница: бой восстановится.</p>
      <textarea id="nc" readonly rows="3">Готовлю ссылку…</textarea><div class="acts"><button class="btn" data-a="copy">Скопировать</button></div>
      <div class="where" id="nl">Вставьте ответный код друга. Если друг прислал свою ссылку, вставьте её</div><textarea id="na" rows="3" placeholder="KRL1…"></textarea><div class="net-status" id="ns"></div>
      <div class="acts"><button class="btn big first" data-a="ok">Подключить</button><button class="btn big" data-a="win" id="nw" disabled>Засчитать победу</button><button class="btn big alt" data-a="menu">Выйти в меню</button></div></div>`,
      true,
      {
        ...this.copier(),
        ok: () => {
          const code = pickCode((document.getElementById('na') as HTMLTextAreaElement).value);
          if (!code) return this.status('Сначала вставьте код или ссылку друга', true);
          this.status('Соединяюсь…');
          kindOf(code).then((kind) => {
            if (n !== this.attempt) return;
            if (kind === 'answer') {
              if (!accept) return this.status('Подождите, ссылка ещё готовится', true);
              return accept(code).catch(fail);
            }
            quitJoin?.();
            return join(code).then((j) => {
              if (n !== this.attempt) return j.cancel();
              quitJoin = j.cancel;
              (document.getElementById('nc') as HTMLTextAreaElement).value = j.code;
              const label = document.getElementById('nl');
              if (label) label.textContent = 'Вы вставили ссылку друга. Отправьте ему код из верхнего поля: он вставит его у себя';
              this.status('Ждём, когда друг вставит ваш код…');
              j.link.then((l) => back(l, quitHost), fail);
            });
          }, fail);
        },
        win: () => this.g.claimWin(),
        menu: () => this.g.toMenu(),
      },
    );
    this.screen = 'lost';
    if (this.g.net?.error) this.status(this.g.net.error, true);
    const tick = setInterval(() => {
      const b = document.getElementById('nw') as HTMLButtonElement | null;
      if (this.screen !== 'lost' || n !== this.attempt || !b) return clearInterval(tick);
      const left = Math.ceil(60 - (performance.now() - since) / 1000);
      b.disabled = left > 0;
      b.textContent = left > 0 ? `Засчитать победу (${left} с)` : 'Засчитать победу';
    }, 250);
    host().then(
      (h) => {
        if (n !== this.attempt) return h.cancel();
        quitHost = h.cancel;
        accept = h.accept;
        (document.getElementById('nc') as HTMLTextAreaElement).value = invite(h.code);
        h.link.then((l) => back(l, quitJoin), fail);
      },
      () => n === this.attempt && this.status('Браузер не дал создать соединение', true),
    );
  }

  private netTab(): void {
    this.stopTrying();
    const n = this.attempt;
    const back = () => this.netMenu();
    this.show(
      `<div class="book page net"><h2>Две вкладки</h2><p>Откройте игру во второй вкладке этого же браузера и там тоже нажмите «Две вкладки». Так удобно проверить сетевой бой на одном компьютере.</p><div class="net-status" id="ns">Ищу вторую вкладку…</div>
      <div class="acts"><button class="btn big alt first" data-a="back">Назад</button></div></div>`,
      true,
      { back },
      back,
    );
    const guest = tab(false);
    this.cancel = guest.cancel;
    const wait = setTimeout(() => {
      if (n !== this.attempt) return;
      guest.cancel();
      const h = tab(true);
      this.cancel = h.cancel;
      this.status('Жду вторую вкладку…');
      h.link.then((l) => this.connected(n, l, 0));
    }, 900);
    guest.link.then((l) => {
      clearTimeout(wait);
      this.connected(n, l, 1);
    });
  }

  lobby(s: Session): void {
    this.stopTrying();
    const leave = () => this.g.toMenu();
    this.show(
      `<div class="book page net lobby"><h2>Бой с другом</h2><div class="where" id="lw"></div>
      <table class="duel"><tr><td>Вы</td><td>${this.picker('ls', s.sides[s.me])}</td><td id="lr0"></td></tr><tr><td>Друг</td><td id="lo"></td><td id="lr1"></td></tr></table>
      <div class="chat" id="lc"></div><input id="li" maxlength="200" placeholder="Сообщение другу, Enter — отправить">
      <div class="acts"><button class="btn big first" data-a="go" id="lg"></button><button class="btn big" data-a="heroes">Герои и контрпики</button><button class="btn big alt" data-a="leave">Выйти</button></div></div>`,
      true,
      {
        heroes: () => {
          this.screen = 'codex';
          this.codex(s.sides[s.me], () => (s === this.g.net && !s.lock ? this.lobby(s) : this.close()));
        },
        go: () => (s.me === 0 ? s.start() : s.setReady(!s.ready[1])),
        leave,
      },
    );
    this.screen = 'lobby';
    document.getElementById('ls')!.addEventListener('change', (e) => s.pick((e.target as HTMLSelectElement).value as SideId));
    const input = document.getElementById('li') as HTMLInputElement;
    input.addEventListener('keydown', (e) => {
      if (e.code !== 'Enter' && e.code !== 'NumpadEnter') return;
      s.say(input.value);
      input.value = '';
    });
    this.lobbyUpdate();
  }

  lobbyUpdate(): void {
    const s = this.g.net;
    if (this.screen === 'lost' && s?.error) this.status(s.error, true);
    if (this.screen !== 'lobby' || !s || !document.getElementById('lg')) return;
    const set = (id: string, t: string) => {
      const el = document.getElementById(id);
      if (el) el.textContent = t;
    };
    const other = s.other;
    set('lw', !s.live ? 'Друг вышел. Вернитесь в меню и создайте игру заново.' : s.error ?? `Соединено${s.ping !== null ? `, задержка ${Math.round(s.ping)} мс` : ''}`);
    document.getElementById('lw')!.classList.toggle('bad', !s.live || !!s.error);
    set('lo', FACTIONS[s.sides[other]].name);
    const role = (seat: number) => (seat === 0 ? 'создатель игры' : s.ready[1] ? 'готов' : 'не готов');
    set('lr0', role(s.me));
    set('lr1', role(other));
    const go = document.getElementById('lg') as HTMLButtonElement;
    if (s.me === 0) {
      go.textContent = s.ready[1] ? 'Начать бой' : 'Ждём готовности друга';
      go.disabled = !s.canStart();
    } else {
      go.textContent = s.ready[1] ? 'Не готов' : 'Готов';
      go.disabled = !s.live || !!s.error;
    }
    (document.getElementById('ls') as HTMLSelectElement).disabled = s.me === 1 && s.ready[1];
    const chat = document.getElementById('lc')!;
    chat.innerHTML = '';
    for (const m of s.chat.slice(-30)) {
      const p = document.createElement('p');
      const b = document.createElement('b');
      b.textContent = m.who === s.me ? 'Вы: ' : 'Друг: ';
      p.append(b, m.s);
      chat.append(p);
    }
    chat.scrollTop = chat.scrollHeight;
  }

  netEnd(title: string, text: string): void {
    const p = document.createElement('p');
    p.textContent = text;
    this.show(`<div class="book page"><h2>${title}</h2>${p.outerHTML}<div class="acts">${this.g.net?.live ? '<button class="btn big first" data-a="lobby">В лобби</button>' : ''}<button class="btn big alt" data-a="menu">В меню</button></div></div>`, true, {
      lobby: () => this.g.toLobby(),
      menu: () => this.g.toMenu(),
    });
  }

  credits(back: () => void): void {
    this.show(`<div class="book page"><h2>Титры</h2><p>Некоммерческая фанатская игра по вселенной «Зазеркалье», автор вселенной @zazer_kalye. Конторка, батраканы и кукиши пришли из сериала «Конторка» (@ooo_slop). Сюжет войны, Осмагр, приключения черновика и концовки придуманы для этой игры и каноном не являются.</p><p>Модели, музыка и звуки созданы кодом. Игра не связана с авторами «Зазеркалья» и «Конторки» и с Blizzard Entertainment.</p><p>Жабы в ролях самих себя. Ни один бобыль не был раскокан насовсем.</p><div class="acts"><button class="btn big first" data-a="back">Назад</button></div></div>`, true, { back }, back);
  }
}
