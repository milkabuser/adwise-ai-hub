/* Каталог, поиск и окно инструмента. Данные лежат в catalog.js, его собирает build.py. */
(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const esc = text => String(text).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

  const ICONS = {
    resize: '<rect x="3" y="4" width="13" height="13"/><path d="M8 20h12V8M7 8h5v5H7z"/>',
    check: '<path d="m4 6 1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M12 6h8M12 12h8M12 18h8"/>',
    brief: '<rect x="5" y="3" width="14" height="18"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    client: '<circle cx="12" cy="8" r="3"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6"/>',
    xxx: '<circle cx="10" cy="8" r="3"/><path d="M3 20c0-4 3-6 7-6 1.5 0 3 .3 4 1M15 19l2 2 4-5"/>',
    research: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5M8 10h4M10 8v4"/>',
    html: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
  };

  const cards = $('#cards'), search = $('#search'), count = $('#resultCount'), modal = $('#modal');
  let active = 'all';

  // --- Поиск: слова в любом порядке, без учёта окончаний и «ё» ---
  const ENDING = /(?:ами|ями|ого|его|ому|ему|ыми|ими|ить|ать|ять|еть|ов|ев|ей|ой|ий|ый|ая|яя|ое|ее|ые|ие|ам|ям|ах|ях|ом|ем|[ыиаяуюеоьй])$/;
  const stem = word => word.length > 3 ? word.replace(ENDING, '') || word : word;
  const words = text => text.toLowerCase().replace(/ё/g, 'е').split(/[^a-zа-я0-9:]+/).filter(Boolean).map(stem);
  const index = new Map(tools.map(t =>
    [t.id, words([t.title, t.what, t.output, t.categoryLabel, t.kind, t.state, t.fmt, t.words].join(' '))]));
  const matches = (tool, query) => query.every(q =>
    index.get(tool.id).some(w => w.startsWith(q) || (w.length > 3 && q.startsWith(w))));

  // --- Каталог ---
  const card = t => `
    <article class="card">
      <div class="card-top">
        <span class="icon"><svg viewBox="0 0 24 24" fill="none" stroke-width="1.6" aria-hidden="true">${ICONS[t.id] || ICONS.brief}</svg></span>
        <span class="state ${t.stateKey}">${esc(t.state)}</span>
      </div>
      <p class="caption">${esc(t.kind)}, ${esc(t.categoryLabel.toLowerCase())}</p>
      <h3>${esc(t.title)}</h3>
      <p class="description">${esc(t.what)}</p>
      <div class="output"><span class="label">На выходе</span><p>${esc(t.output)}</p></div>
      <div class="card-actions">
        <a class="btn btn-primary open-card" href="#${t.id}" aria-label="Открыть: ${esc(t.title)}">Открыть</a>
        <a class="btn btn-outline download" href="${esc(t.file)}" download="${esc(t.name)}" aria-label="Скачать ${t.fmt}: ${esc(t.title)}">Скачать ${t.fmt} ↓</a>
      </div>
    </article>`;

  function render() {
    const query = words(search.value);
    const found = tools.filter(t => (active === 'all' || t.category === active) && matches(t, query));
    count.textContent = found.length;
    const empty = found.length ? '' : `
      <div class="empty"><strong>Ничего не нашлось.</strong> Попробуйте другое слово.
        <button type="button" class="link" data-reset>Показать все инструменты</button></div>`;
    cards.innerHTML = empty + found.map(card).join('') + `
      <aside class="ask">
        <strong>Нет нужного инструмента?</strong>
        <p>Напишите в рабочий чат, какую задачу повторяете чаще всего. Из таких задач собираем следующие.</p>
      </aside>`;
  }

  function setFilter(next) {
    active = next;
    $$('.filter').forEach(button => {
      const on = button.dataset.filter === next;
      button.classList.toggle('active', on);
      button.setAttribute('aria-pressed', on);
    });
    render();
  }

  $$('.filter').forEach(button => button.addEventListener('click', () => setFilter(button.dataset.filter)));
  $$('[data-jump-filter]').forEach(link => link.addEventListener('click', () => {
    search.value = '';
    setFilter(link.dataset.jumpFilter);
  }));
  search.addEventListener('input', render);
  cards.addEventListener('click', event => {
    if (!event.target.closest('[data-reset]')) return;
    search.value = '';
    setFilter('all');
    search.focus();
  });
  $('[data-find]').addEventListener('click', () => {
    if (matchMedia('(hover: hover)').matches) search.focus({preventScroll: true});
  });

  // --- Отметки в чек-листах живут в этом браузере ---
  const memory = {
    get(id) { try { return JSON.parse(localStorage.getItem('hub:' + id)) || {}; } catch { return {}; } },
    set(id, value) { try { localStorage.setItem('hub:' + id, JSON.stringify(value)); } catch { /* приватный режим */ } },
  };

  function checklist(tool) {
    const saved = memory.get(tool.id);
    const state = {group: saved.group || 1, marks: saved.marks || {}};
    const formats = tool.groups.slice(1);
    const shown = () => formats.length ? [tool.groups[0], tool.groups[state.group]] : tool.groups;
    const key = (group, item) => `${group.title}|${item}`;
    const all = () => shown().flatMap(group => group.items.map(item => ({item, done: !!state.marks[key(group, item)]})));

    const box = document.createElement('div');
    box.className = 'checklist';
    function draw() {
      const items = all(), done = items.filter(i => i.done).length;
      box.innerHTML = (formats.length ? `
        <fieldset class="chips"><legend>Ваш формат</legend>${formats.map((group, i) => `
          <label><input type="radio" name="format" value="${i + 1}" ${state.group === i + 1 ? 'checked' : ''}><span>${esc(group.title)}</span></label>`).join('')}
        </fieldset>` : '') + shown().map(group => `
        <fieldset class="checks"><legend>${esc(group.title)}</legend>${group.items.map(item => `
          <label><input type="checkbox" data-key="${esc(key(group, item))}" ${state.marks[key(group, item)] ? 'checked' : ''}><span>${esc(item)}</span></label>`).join('')}
        </fieldset>`).join('') + `
        <p class="progress"><span>Отмечено ${done} из ${items.length}</span>${done ? '<button type="button" class="link" data-clear>Сбросить отметки</button>' : ''}</p>`;
    }
    box.addEventListener('change', event => {
      const input = event.target;
      if (input.type === 'radio') state.group = Number(input.value);
      else state.marks[input.dataset.key] = input.checked;
      memory.set(tool.id, state);
      const focus = input.type === 'radio' ? `[value="${input.value}"]` : `[data-key="${CSS.escape(input.dataset.key)}"]`;
      draw();
      $(focus, box)?.focus({preventScroll: true});
    });
    box.addEventListener('click', event => {
      if (!event.target.closest('[data-clear]')) return;
      state.marks = {};
      memory.set(tool.id, state);
      draw();
      $('input', box).focus({preventScroll: true});
    });
    draw();
    return {box, all, format: () => formats.length ? tool.groups[state.group].title : ''};
  }

  /* Что попадёт в буфер: остаток чек-листа или запрос с отметками по брифу. */
  function textToCopy(tool, field, list) {
    if (!list) return field.value;
    const items = list.all(), left = items.filter(i => !i.done).map(i => i.item);
    if (!field) {
      return left.length ? `Осталось проверить, ${list.format().toLowerCase()}:\n${left.map(i => '- ' + i).join('\n')}`
                         : `${list.format()}: всё проверено, можно отправлять.`;
    }
    const ready = items.filter(i => i.done).map(i => i.item);
    if (!ready.length) return field.value;
    const note = `Что видно по брифу.\nЕсть: ${ready.join('; ')}.` + (left.length ? `\nНе хватает: ${left.join('; ')}.` : '');
    const place = '\nВот входящий бриф';
    return field.value.includes(place) ? field.value.replace(place, `\n${note}\n${place}`) : `${field.value}\n\n${note}`;
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* нет доступа к буферу, пробуем по-старому */ }
    const area = document.createElement('textarea');
    area.value = text;
    modal.append(area);
    area.select();
    const done = document.execCommand('copy');
    area.remove();
    return done;
  }

  // --- Окно инструмента ---
  function open(tool) {
    const isZip = tool.fmt === 'ZIP', label = tool.prompt ? 'Скопировать запрос' : 'Скопировать остаток';
    modal.innerHTML = `
      <div class="modal-head">
        <span class="state ${tool.stateKey}">${esc(tool.state)}</span>
        <span class="caption">${esc(tool.kind)}, ${esc(tool.categoryLabel.toLowerCase())}</span>
        <button type="button" class="close" aria-label="Закрыть">×</button>
      </div>
      <div class="modal-body">
        <h2 class="modal-title" id="modal-title" tabindex="-1" autofocus>${esc(tool.title)}</h2>
        <p class="modal-desc">${esc(tool.what)}</p>
        <ol class="modal-steps">${tool.steps.map(step => `<li>${esc(step)}</li>`).join('')}</ol>
        <div class="modal-list"></div>
        <div class="output"><span class="label">На выходе</span><p>${esc(tool.output)}</p></div>
        ${tool.prompt ? '<label class="prompt"><span>Запрос, можно поправить прямо здесь</span><textarea rows="8" spellcheck="false"></textarea></label>' : ''}
      </div>
      <div class="modal-actions">
        <button type="button" class="btn ${isZip ? 'btn-outline' : 'btn-primary'}" data-copy>${label}</button>
        <a class="btn ${isZip ? 'btn-primary' : 'btn-outline'} download" href="${esc(tool.file)}" download="${esc(tool.name)}">Скачать ${tool.fmt} ↓</a>
        <span class="sr-only" role="status"></span>
      </div>`;
    const field = $('textarea', modal), list = tool.groups ? checklist(tool) : null;
    if (field) field.value = tool.prompt;
    if (list) $('.modal-list', modal).append(list.box);
    const button = $('[data-copy]', modal);
    let timer;
    button.addEventListener('click', async () => {
      const done = await copy(textToCopy(tool, field, list));
      const text = done ? 'Скопировано ✓' : 'Не вышло, скачайте файл';
      button.textContent = text;
      $('[role=status]', modal).textContent = text;
      clearTimeout(timer);
      timer = setTimeout(() => { button.textContent = label; }, 2000);
    });
    $('.close', modal).addEventListener('click', shut);
    if (!modal.open) modal.showModal();
    $('.modal-body', modal).scrollTop = 0;
  }

  /* Адрес вида …/#brief открывает карточку, поэтому ссылку на неё можно отправить в чат. */
  function followHash() {
    const tool = tools.find(t => '#' + t.id === location.hash);
    if (tool) open(tool);
    else if (modal.open) modal.close();
  }
  function clearHash() {
    if (tools.some(t => '#' + t.id === location.hash)) history.replaceState(null, '', location.pathname + location.search);
  }
  function shut() { modal.close(); clearHash(); }
  modal.addEventListener('click', event => { if (event.target === modal) shut(); });
  modal.addEventListener('close', clearHash); // Esc закрывает окно без shut()
  addEventListener('hashchange', followHash);

  render();
  followHash();
})();
