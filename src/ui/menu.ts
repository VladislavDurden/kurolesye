import { FACTIONS, PLAYABLE } from '../data/factions';
import { BONUS, MISSIONS } from '../data/missions';
import { CAST } from '../data/cast';
import { BETWEEN } from '../data/missions/between';
import { ENDINGS } from '../data/missions/c';
import { UNITS } from '../data/units';
import type { Game } from '../game';
import { wipe } from '../save';
import type { Choice, Ending, Mission, MissionDef } from '../sim/mission';
import { HUMAN } from '../sim/types';
import type { SideId } from '../sim/types';
import { LEVELS } from '../sim/world';
import { host, join, tab } from '../net/link';
import type { Link } from '../net/wire';
import type { Session } from '../net/session';
import type { World } from '../sim/world';

const blots = (s: string): string => s.replace(/\[клякса\]/g, '<span class="blot" title="Чернила съедены"></span>');
const LEVEL = ['Спокойно', 'Обычно', 'Трудно'];
const clock = (t: number): string => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;

export class Menu {
  private onEsc: (() => void) | null = null;
  private screen = '';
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
      <div class="card frame"><h2>Летопись</h2><div class="list">${MISSIONS.map((m) => `<button data-a="m" data-n="${m.n}" ${m.n > s.unlocked ? 'disabled' : ''}><b>${m.n}</b><span>${m.n > s.unlocked ? 'Страница ещё не написана' : m.title}</span>${s.spoons.includes(m.id) ? '<i title="Ложка найдена">ложка</i>' : ''}${s.flags[`t_${m.id}`] ? '<i title="Поручение выполнено">поручение</i>' : ''}${s.rec[m.id]?.[1] === 2 ? '<i class="hard" title="Пройдено на сложности «Трудно»">трудно</i>' : ''}</button>`).join('')}
      <button data-a="club" ${s.spoons.length >= 5 ? '' : 'disabled'}><b>+</b><span>${s.spoons.length >= 5 ? BONUS.title : 'Вкладыш: найдите 5 ложек'}</span></button></div></div>
      <div class="stack"><div class="card frame"><h2>Бой</h2><div class="opts"><label for="sa">Вы</label><select id="sa">${sides}</select><label for="sb">Компьютер</label><select id="sb">${sides}</select></div><div class="pair"><button class="btn big" data-a="fight">Против компьютера</button><button class="btn big" data-a="net">С другом по сети</button></div></div>
      <div class="card frame"><h2>Настройки</h2>${this.options()}<div class="acts"><button class="btn" data-a="help">Управление</button><button class="btn" data-a="credits">Титры</button><button class="btn" data-a="wipe">Начать летопись заново</button></div></div>
      <div class="card frame tally"><span>Ложек: ${s.spoons.length} из 10. Поручений: ${MISSIONS.filter((m) => s.flags[`t_${m.id}`]).length} из 10. Концовок: ${s.endings.length} из 3.</span><div class="pair"><button class="btn" data-a="chron">Что записано</button><button class="btn" data-a="cast">Действующие лица</button></div></div></div></div></div>`,
      false,
      {
        m: (b) => g.startMission(MISSIONS[Number(b.dataset.n) - 1]),
        club: () => g.startMission(BONUS),
        fight: () => g.startSkirmish((document.getElementById('sa') as HTMLSelectElement).value as SideId, (document.getElementById('sb') as HTMLSelectElement).value as SideId),
        net: () => this.netMenu(),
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

  private confirmWipe(): void {
    this.show(`<div class="book page"><h2>Начать заново?</h2><p>Пройденные миссии, ложки и концовки сотрутся. Вернуть их не получится.</p><div class="acts"><button class="btn big" data-a="yes">Стереть летопись</button><button class="btn big alt first" data-a="no">Оставить</button></div></div>`, true, {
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
    <label for="or">Картинка</label><select id="or"><option value="3" ${s.res === 3 ? 'selected' : ''}>Старая приставка</option><option value="2" ${s.res === 2 ? 'selected' : ''}>Обычная</option><option value="1" ${s.res === 1 ? 'selected' : ''}>Чёткая</option></select>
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
      g.save.res = g.view.res = Number(e.value);
      g.resize();
    });
    on('oe', (e) => (g.save.edge = e.checked));
  }

  between(d: MissionDef, go: () => void): void {
    const sc = BETWEEN[d.id];
    const lines = sc.lines(this.g.save.flags).map(([who, text]) => {
      const f = this.g.hud.face(who);
      return `<div class="ln"><img src="${f.img}" alt=""><div><b>${f.name}</b><p>${text}</p></div></div>`;
    });
    this.show(`<div class="book page"><h2>Тем временем</h2><div class="where">${sc.where}. Между записями ${d.n - 1} и ${d.n}</div><div class="scene">${lines.join('')}</div><div class="acts"><button class="btn big first" data-a="go">Дальше</button></div></div>`, true, { go }, go);
  }

  brief(d: MissionDef, go: () => void): void {
    let k = 0;
    const ink = (p: string): string =>
      p.replace(/\[клякса\]/g, () => {
        const n = k++;
        return d.ink?.[n] ? `<button class="blot" data-a="ink" data-n="${n}" title="Чернила съедены. Можно поскрести"></button>` : '<span class="blot" title="Чернила съедены"></span>';
      });
    const reread = BETWEEN[d.id] && this.g.save.seen.includes(d.id);
    this.show(`<div class="book page"><h2>${d.n <= 10 ? `${d.n}. ` : ''}${d.title}</h2><div class="where">${d.place}</div>${d.brief.map((p) => `<p>${ink(p)}</p>`).join('')}${d.side ? `<p class="task">Поручение по желанию: ${d.side.goal.replace(/: \d+ из \d+$/, '')}.${this.g.save.flags[`t_${d.id}`] ? ' Уже выполнено.' : ''}</p>` : ''}<div class="acts"><button class="btn big first" data-a="go">В Зазеркалье</button>${reread ? '<button class="btn big alt" data-a="scene">Тем временем</button>' : ''}<button class="btn big alt" data-a="menu">Закрыть летопись</button></div></div>`, true, {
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
    const rows: [string, string][] = [
      ['Левый клик, рамка', 'Выбрать. Двойной клик: все такие же на экране. Shift: добавить'],
      ['Правый клик', 'Идти, бить, собирать, чинить, нанять бобыля, погладить кокшу'],
      ['Q W E R', 'Умения, найм, постройки (буквы на кнопках, раскладка не важна)'],
      ['A, S, D', 'Атаковать по дороге, стоп, держать место'],
      ['Shift и приказ', 'Поставить приказ в очередь'],
      ['Ctrl или Alt и цифра', 'Записать группу. Цифра: выбрать. Дважды: показать'],
      ['Стрелки, край экрана, средняя кнопка', 'Двигать камеру. Колесо: ближе и дальше'],
      ['Пробел', 'Пропустить реплику или найти героя'],
      ['Точка', 'Следующий рабочий без дела'],
      ['Tab', 'Переключить вид юнитов в отряде'],
      ['Esc, P', 'Отменить, пауза'],
      ['Enter', 'Написать сопернику в бою по сети'],
      ['P в бою по сети', 'Общая пауза для обоих, у каждого по 3. Снять может любой'],
    ];
    this.show(`<div class="book page"><h2>Управление</h2><table class="keys">${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table><div class="acts"><button class="btn big first" data-a="back">Понятно</button></div></div>`, true, { back }, back);
  }

  choose(c: Choice, pick: (i: number) => void): void {
    this.show(`<div class="book page"><div class="ask"><img src="${this.g.hud.portraits[c.who] ?? ''}" alt=""><p>${c.text}</p></div>${c.options.map((o, i) => `<button class="btn wide" data-a="pick" data-n="${i}">${o}</button>`).join('')}</div>`, true, { pick: (b) => pick(Number(b.dataset.n)) });
  }

  result(won: boolean, text: string, m: Mission | null, w: World, rec?: { best: number; prev: number | null }): void {
    const s = w.players[w.me].stats;
    const t = Math.floor(w.tick / 20);
    const last = !m || m.def.n >= 10;
    this.show(
      `<div class="book page"><h2>${won ? 'Записано' : 'Страница испорчена'}</h2><div class="where">${m ? m.def.title : this.g.online ? 'Бой с другом' : 'Бой'}</div><p>${text}</p>${won && m?.def.after ? `<p><i>${blots(m.def.after)}</i></p>` : ''}
      <table><tr><td>Время</td><td>${clock(t)}</td></tr>${rec ? `<tr><td>Лучшее время</td><td>${clock(rec.best)}${rec.prev !== null && t < rec.prev ? ` <b class="rec-new">новый рекорд, было ${clock(rec.prev)}</b>` : ''}</td></tr>` : ''}<tr><td>Ококано бобылей</td><td>${s.koked}</td></tr><tr><td>Нанято окумеканных</td><td>${s.hired}</td></tr><tr><td>Забрано в хлев</td><td>${s.lost}</td></tr>${m?.def.side ? `<tr><td>Поручение</td><td>${m.side === 'done' ? 'выполнено' : 'не выполнено'}</td></tr>` : ''}</table>${won && m?.def.side && m.side === 'done' ? `<p class="task">Летопись запомнит: ${m.def.side.gift}.</p>` : ''}
      <div class="acts">${this.g.online ? (this.g.net?.live ? '<button class="btn big first" data-a="lobby">Ещё бой</button>' : '') : `${won && !last ? '<button class="btn big first" data-a="next">Следующая страница</button>' : ''}${won ? '' : '<button class="btn big first" data-a="again">Переписать</button>'}`}<button class="btn big alt" data-a="menu">В меню</button></div></div>`,
      true,
      { next: () => this.g.nextMission(), again: () => this.g.restart(), lobby: () => this.g.toLobby(), menu: () => this.g.toMenu() },
    );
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
    const heroes = Object.entries(f)
      .filter(([k]) => k.startsWith('xp_') && UNITS[k.slice(3)])
      .map(([k, v]) => `${UNITS[k.slice(3)].name}, уровень ${LEVELS.filter((q) => Number(v) >= q).length}`);
    const ends = s.endings.map((k) => ENDINGS[k as keyof typeof ENDINGS]?.title).filter(Boolean);
    this.show(
      `<div class="book page"><h2>Что записано</h2><div class="where">Летопись Артёма, чистовик</div>${rows || '<p>Пока не записано ни одной страницы.</p>'}${heroes.length ? `<h3>Герои</h3><p class="fate">${heroes.join('. ')}.</p>` : ''}${ends.length ? `<h3>Концовки</h3><p class="fate">${ends.map((q) => `«${q}»`).join(', ')}.</p>` : ''}${s.club ? '<p class="fate">Вкладыш прочитан: Евген попал в клуб.</p>' : ''}<div class="acts"><button class="btn big first" data-a="back">Закрыть</button></div></div>`,
      true,
      { back },
      back,
    );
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
        if (!t.value.startsWith('KRL1.')) return;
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
      `<div class="book page"><h2>Бой с другом</h2><p>Игра идёт напрямую между двумя браузерами, без сервера. Один создаёт игру и отправляет другу код через любой мессенджер. Друг вставляет его и присылает обратно свой код.</p>
      <p class="fate">В коде есть сетевой адрес вашего компьютера. Отправляйте его только тому, с кем собираетесь играть.</p>
      <div class="acts"><button class="btn big first" data-a="host">Создать игру</button><button class="btn big" data-a="join">Подключиться по коду</button></div>
      <div class="acts"><button class="btn" data-a="tab">Две вкладки этого браузера</button><button class="btn alt" data-a="back">Назад</button></div></div>`,
      true,
      { host: () => this.netHost(), join: () => this.netJoin(), tab: () => this.netTab(), back },
      back,
    );
  }

  private netHost(): void {
    this.stopTrying();
    const n = this.attempt;
    const back = () => this.netMenu();
    let accept: ((code: string) => Promise<void>) | null = null;
    this.show(
      `<div class="book page net"><h2>Создать игру</h2><div class="where">Шаг 1. Отправьте этот код другу</div><textarea id="nc" readonly rows="4">Готовлю код…</textarea><div class="acts"><button class="btn" data-a="copy">Скопировать</button></div>
      <div class="where">Шаг 2. Вставьте код, который пришлёт друг</div><textarea id="na" rows="4" placeholder="KRL1…"></textarea><div class="net-status" id="ns"></div>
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
        (document.getElementById('nc') as HTMLTextAreaElement).value = h.code;
        h.link.then((l) => this.connected(n, l, 0), (e: Error) => n === this.attempt && this.status(e.message, true));
      },
      () => n === this.attempt && this.status('Браузер не дал создать соединение', true),
    );
  }

  private netJoin(): void {
    this.stopTrying();
    const back = () => this.netMenu();
    this.show(
      `<div class="book page net"><h2>Подключиться</h2><div class="where">Шаг 1. Вставьте код друга</div><textarea id="no" rows="4" placeholder="KRL1…"></textarea><div class="acts"><button class="btn" data-a="answer">Получить ответный код</button></div>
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
      <div class="acts"><button class="btn big first" data-a="go" id="lg"></button><button class="btn big alt" data-a="leave">Выйти</button></div></div>`,
      true,
      {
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
    this.show(`<div class="book page"><h2>Титры</h2><p>Некоммерческая фанатская игра по вселенной «Зазеркалье», автор вселенной @zazer_kalye. Конторка, батраканы и кукиши пришли из сериала «Конторка» (@ooo_slop). Сюжет войны, Осмагр и концовки придуманы для этой игры и каноном не являются.</p><p>Модели, музыка и звуки созданы кодом. Игра не связана с авторами «Зазеркалья» и «Конторки» и с Blizzard Entertainment.</p><p>Жабы в ролях самих себя. Ни один бобыль не был раскокан насовсем.</p><div class="acts"><button class="btn big first" data-a="back">Назад</button></div></div>`, true, { back }, back);
  }
}
