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
import type { World } from '../sim/world';

const blots = (s: string): string => s.replace(/\[клякса\]/g, '<span class="blot" title="Чернила съедены"></span>');
const LEVEL = ['Спокойно', 'Обычно', 'Трудно'];
const clock = (t: number): string => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;

export class Menu {
  private onEsc: (() => void) | null = null;

  constructor(private readonly g: Game, private readonly root: HTMLElement) {}

  get open(): boolean {
    return this.root.childElementCount > 0;
  }

  close(): void {
    this.root.innerHTML = '';
    this.root.className = '';
    this.onEsc = null;
  }

  escape(): void {
    this.onEsc?.();
  }

  private show(html: string, veil: boolean, act: Record<string, (b: HTMLElement) => void>, esc: (() => void) | null = null): void {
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
      <div class="stack"><div class="card frame"><h2>Бой против компьютера</h2><div class="opts"><label for="sa">Вы</label><select id="sa">${sides}</select><label for="sb">Противник</label><select id="sb">${sides}</select></div><button class="btn big" data-a="fight">В бой</button></div>
      <div class="card frame"><h2>Настройки</h2>${this.options()}<div class="acts"><button class="btn" data-a="help">Управление</button><button class="btn" data-a="credits">Титры</button><button class="btn" data-a="wipe">Начать летопись заново</button></div></div>
      <div class="card frame tally"><span>Ложек: ${s.spoons.length} из 10. Поручений: ${MISSIONS.filter((m) => s.flags[`t_${m.id}`]).length} из 10. Концовок: ${s.endings.length} из 3.</span><div class="pair"><button class="btn" data-a="chron">Что записано</button><button class="btn" data-a="cast">Действующие лица</button></div></div></div></div></div>`,
      false,
      {
        m: (b) => g.startMission(MISSIONS[Number(b.dataset.n) - 1]),
        club: () => g.startMission(BONUS),
        fight: () => g.startSkirmish((document.getElementById('sa') as HTMLSelectElement).value as SideId, (document.getElementById('sb') as HTMLSelectElement).value as SideId),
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
      if (g.world) g.world.diff = g.save.diff;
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

  pause(back: () => void): void {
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
    ];
    this.show(`<div class="book page"><h2>Управление</h2><table class="keys">${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table><div class="acts"><button class="btn big first" data-a="back">Понятно</button></div></div>`, true, { back }, back);
  }

  choose(c: Choice, pick: (i: number) => void): void {
    this.show(`<div class="book page"><div class="ask"><img src="${this.g.hud.portraits[c.who] ?? ''}" alt=""><p>${c.text}</p></div>${c.options.map((o, i) => `<button class="btn wide" data-a="pick" data-n="${i}">${o}</button>`).join('')}</div>`, true, { pick: (b) => pick(Number(b.dataset.n)) });
  }

  result(won: boolean, text: string, m: Mission | null, w: World, rec?: { best: number; prev: number | null }): void {
    const s = w.players[HUMAN].stats;
    const t = Math.floor(w.tick / 20);
    const last = !m || m.def.n >= 10;
    this.show(
      `<div class="book page"><h2>${won ? 'Записано' : 'Страница испорчена'}</h2><div class="where">${m ? m.def.title : 'Бой'}</div><p>${text}</p>${won && m?.def.after ? `<p><i>${blots(m.def.after)}</i></p>` : ''}
      <table><tr><td>Время</td><td>${clock(t)}</td></tr>${rec ? `<tr><td>Лучшее время</td><td>${clock(rec.best)}${rec.prev !== null && t < rec.prev ? ` <b class="rec-new">новый рекорд, было ${clock(rec.prev)}</b>` : ''}</td></tr>` : ''}<tr><td>Ококано бобылей</td><td>${s.koked}</td></tr><tr><td>Нанято окумеканных</td><td>${s.hired}</td></tr><tr><td>Забрано в хлев</td><td>${s.lost}</td></tr>${m?.def.side ? `<tr><td>Поручение</td><td>${m.side === 'done' ? 'выполнено' : 'не выполнено'}</td></tr>` : ''}</table>${won && m?.def.side && m.side === 'done' ? `<p class="task">Летопись запомнит: ${m.def.side.gift}.</p>` : ''}
      <div class="acts">${won && !last ? '<button class="btn big first" data-a="next">Следующая страница</button>' : ''}${won ? '' : '<button class="btn big first" data-a="again">Переписать</button>'}<button class="btn big alt" data-a="menu">В меню</button></div></div>`,
      true,
      { next: () => this.g.nextMission(), again: () => this.g.restart(), menu: () => this.g.toMenu() },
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

  credits(back: () => void): void {
    this.show(`<div class="book page"><h2>Титры</h2><p>Некоммерческая фанатская игра по вселенной «Зазеркалье», автор вселенной @zazer_kalye. Конторка, батраканы и кукиши пришли из сериала «Конторка» (@ooo_slop). Сюжет войны, Осмагр и концовки придуманы для этой игры и каноном не являются.</p><p>Модели, музыка и звуки созданы кодом. Игра не связана с авторами «Зазеркалья» и «Конторки» и с Blizzard Entertainment.</p><p>Жабы в ролях самих себя. Ни один бобыль не был раскокан насовсем.</p><div class="acts"><button class="btn big first" data-a="back">Назад</button></div></div>`, true, { back }, back);
  }
}
