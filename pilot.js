const ROUTES={ '1A':[['I','G'],['II','T']], '1B':[['II','G'],['I','T']], '2A':[['I','T'],['II','G']], '2B':[['II','T'],['I','G']] };
const STEPS=[['0–3',3,'Wspomnienie rekrutacji','baseline'],['3–5',2,'Wybór zadania','choose',0],['5–11',6,'Przygotowanie','prep',0],['11–13',2,'Rozmowa · osoba 1','talk',0,1],['13–15',2,'Rozmowa · osoba 2','talk',0,2],['15–16',1,'Ocena próby 1','rate',0],['16–18',2,'Wybór zadania','choose',1],['18–24',6,'Przygotowanie','prep',1],['24–26',2,'Rozmowa · osoba 1','talk',1,1],['26–28',2,'Rozmowa · osoba 2','talk',1,2],['28–31',3,'Ocena próby 2 i porównanie','final',1],['31–35',4,'Dyskusja','discussion']];
const CATEGORIES = { A: 'Interpretator', B: 'Badacz', C: 'Projektant' };
const COLORS = { A: '#705397', B: '#23775e', C: '#346da4' };
const params = new URLSearchParams(window.PILOT_QUERY || location.search);
const screen = params.get('view');
const teacher = screen === 'teacher';
const projector = screen === 'projector';
const assignedRoute = Object.hasOwn(ROUTES, params.get('route')) ? params.get('route') : '';
const assignedMode = ['analog', 'digital'].includes(params.get('mode')) ? params.get('mode') : '';
const projectionKey = 'recruLogos:pilot:projector:v1';
const studentKey = `recruLogos:pilot:student:v1:${assignedRoute}:${assignedMode}`;
const main = document.getElementById('main');

const describe = (route, round) => {
  const [set, format] = ROUTES[route][round];
  return `Zestaw ${set} · ${format === 'G' ? 'z ilustracjami' : 'bez ilustracji'}`;
};
const formatTime = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
const duration = step => STEPS[step][1] * 60;
const escape = value => String(value ?? '').replace(/[&<>"']/g, character => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]
));
const option = (value, label, active) => `<option value="${escape(value)}" ${value === String(active) ? 'selected' : ''}>${escape(label)}</option>`;

function readState(storage, key) {
  try { return JSON.parse(window[storage].getItem(key)); } catch { return null; }
}

function writeState(storage, key, value) {
  try { window[storage].setItem(key, JSON.stringify(value)); } catch { /* Continue without browser storage. */ }
}

function initialState() {
  const start = { route: assignedRoute, mode: assignedMode || 'digital', role: params.get('role') === '2' ? 2 : 1, step: -1,
    tab: 'A', chosen: ['', ''], notes: ['', ''], seconds: 0, deadline: 0, done: false };
  if (teacher || projector) {
    return { ...start, step: 0, seconds: duration(0), ...readState('localStorage', projectionKey) };
  }
  const saved = readState('sessionStorage', studentKey);
  if (!saved || !Object.hasOwn(ROUTES, saved.route) || (assignedRoute && saved.route !== assignedRoute)
      || (assignedMode && saved.mode !== assignedMode)) return start;
  return { ...start, ...saved };
}

let state = initialState();

function save() {
  if (teacher) {
    const { step, seconds, deadline, done } = state;
    writeState('localStorage', projectionKey, { step, seconds, deadline, done });
  } else {
    writeState('sessionStorage', studentKey, state);
  }
}

function goTo(step, deadline = 0) {
  state.step = step;
  state.tab = state.chosen[STEPS[step][4]] || 'A';
  state.seconds = duration(step);
  state.deadline = deadline;
  state.done = false;
  save();
  render();
  main.focus();
  window.scrollTo(0, 0);
}

function studentHome() {
  const { route, mode, role } = state;
  const routes = `<option value="">Wybierz…</option>${Object.keys(ROUTES).map(value => option(value, `Grupa ${value}`, route)).join('')}`;
  const modes = option('digital', 'Elektroniczny', mode) + option('analog', 'Analogowy (zadania drukowane)', mode);
  const schoolLink = route && mode === 'digital' ? digitalMaterials() : '';
  return `<section class="panel"><h1>Próba nowego modelu rozmowy</h1>
    <p>35 minut · dwa zadania wybrane z dwóch zestawów · rozmowa w parach · krótka ankieta</p>
    <div class="grid">
      <label class="field">Podgrupa<select id="route" ${assignedRoute ? 'disabled' : ''}>${routes}</select></label>
      <label class="field">Tryb<select id="mode" ${assignedMode ? 'disabled' : ''}>${modes}</select></label>
      <label class="field">Numer osoby w parze<select id="role">${option('1', 'Osoba 1', role)}${option('2', 'Osoba 2', role)}</select></label>
    </div>
    ${route ? `<p class="note">Próba I · ${describe(route, 0)}<br>Próba II · ${describe(route, 1)}</p>` : ''}
    ${schoolLink || `<button class="primary" id="start" ${route ? '' : 'disabled'}>Rozpocznij po sygnale prowadzącego</button>`}</section>`;
}

function digitalMaterials() {
  const link = typeof SCHOOL_MATERIALS_URL === 'string' ? SCHOOL_MATERIALS_URL : '';
  if (Object.keys(TASKS).length || !/^https:\/\/script\.google\.com\/(?:a\/macros\/slo5\.edu\.pl|macros)\/s\/[A-Za-z0-9_-]+\/exec$/.test(link)) return '';
  const query = new URLSearchParams({ route: state.route, mode: 'digital', role: state.role });
  return `<p><a id="school-start" class="survey-link" href="${escape(`${link}?${query}`)}" target="_blank" rel="noopener noreferrer">Rozpocznij w domenie szkolnej (nowa karta)</a></p>`;
}

function survey(stage) {
  const link = SURVEY_LINKS[`${state.route}/${state.mode}/${stage}`];
  if (!link || !/^https:\/\/docs\.google\.com\/forms\/d\/e\/[A-Za-z0-9_-]+\/viewform$/.test(link)) {
    return '<p class="note error-note" role="status">Formularz szkolny jest niedostępny pod tym adresem. Poproś prowadzącego o link do ankiety bieżącego etapu.</p>';
  }
  return `<div class="note"><p>Zaloguj się kontem <strong>slo5.edu.pl</strong> i wyślij odpowiedzi po wypełnieniu tego etapu. Ankieta jest imienna, służy doskonaleniu rekrutacji i nie wpływa na oceny szkolne.</p>
    <a class="survey-link" href="${escape(link)}" target="_blank" rel="noopener noreferrer">Otwórz ankietę etapu <span class="subtle">(nowa karta)</span></a></div>`;
}

function taskUI(round, choosing) {
  const [set, variant] = ROUTES[state.route][round];
  const { chosen, mode, tab, notes } = state;
  const title = `<h2>Próba ${round + 1} · ${describe(state.route, round)}</h2>`;
  const category = choosing ? tab : chosen[round];
  if (mode === 'analog') {
    const buttons = Object.entries(CATEGORIES).map(([id, label]) => `<button data-choose="${id}" aria-pressed="${chosen[round] === id}">${id}. ${label}</button>`).join(' ');
    return `${title}<p>${choosing ? 'Wybierz jedno zadanie na wydruku i zaznacz jego kategorię.' : 'Przygotuj odpowiedź na kartce, korzystając z wydruku.'}</p>${choosing ? `<div class="row">${buttons}</div>` : ''}`;
  }
  const task = TASKS[`${set}-${variant}-${category}`];
  if (!task) {
    const buttons = Object.entries(CATEGORIES).map(([id, label]) => `<button data-choose="${id}" aria-pressed="${chosen[round] === id}">${id}. ${label}</button>`).join(' ');
    return `${title}<p class="note error-note">Otwórz materiały zadaniowe przekazane przez prowadzącego.</p>${digitalMaterials()}${choosing ? `<div class="row">${buttons}</div>` : noteField(notes[round])}`;
  }
  const tabs = `<div class="tasktabs" aria-label="Zadania">${Object.entries(CATEGORIES).map(([id, label]) => (
    `<button data-tab="${id}" aria-pressed="${tab === id}" style="--cat:${COLORS[id]}"><small>${id}. ${label}</small><strong>${escape(NAMES[`${set}-${id}`])}</strong></button>`
  )).join('')}</div>`;
  return `${title}${choosing ? `<p>Przejrzyj trzy zadania i wybierz jedno.</p>${tabs}` : ''}
    <article class="taskbody">${task}</article>
    ${choosing ? `<button class="primary" data-choose="${category}" aria-pressed="${chosen[round] === category}">${chosen[round] === category ? 'Wybrane' : 'Wybieram'} · ${category}. ${escape(NAMES[`${set}-${category}`])}</button>
    ${chosen[round] ? `<p class="subtle">Aktualny wybór · ${chosen[round]}</p>` : ''}` : noteField(notes[round])}`;
}

function noteField(text) {
  return `<label class="field">Notatki robocze (tylko w tej karcie do końca ćwiczenia)<textarea rows="5" maxlength="6000" id="notes">${escape(text)}</textarea></label>`;
}

function talk(round, speaker) {
  if (state.role !== speaker) {
    return '<h2>Teraz prowadzisz rozmowę</h2><p>Najpierw wysłuchaj odpowiedzi partnera. Następnie poproś prowadzącego o kartę dla wybranego przez partnera zadania i odczytaj nową informację oraz pytanie. Nie podpowiadaj rozwiązania.</p>';
  }
  const [set, variant] = ROUTES[state.route][round];
  const category = state.chosen[round];
  const task = TASKS[`${set}-${variant}-${category}`];
  const reference = state.mode === 'digital' ? `<details><summary>Moje zadanie i notatki</summary>${task ? `<article class="taskbody">${task}</article>` : ''}<p>${escape(state.notes[round])}</p></details>` : '<p>Możesz korzystać ze swoich notatek.</p>';
  return `<h2>Teraz odpowiadasz</h2><p>Przedstaw partnerowi wybrane zadanie (${category}) i sposób rozumowania. Następnie odnieś się do nowej informacji, którą odczyta partner.</p>${reference}`;
}

function renderStudent() {
  if (state.step < 0) { main.innerHTML = studentHome(); return; }
  if (state.done) {
    main.innerHTML = '<section class="panel"><h1>Ćwiczenie zakończone</h1><p>Sprawdź, czy wysłano odpowiedzi w trzech etapach ankiety szkolnej.</p><div class="row"><button id="studentprev">Wróć do dyskusji</button><button id="restart">Ekran startowy</button></div></section>';
    return;
  }
  const [span, , name, kind, round, speaker] = STEPS[state.step];
  const content = {
    baseline: () => `<p>Przypomnij sobie rozmowę przed przyjęciem do SLO nr 5.</p>${survey('old')}`,
    choose: () => taskUI(round, true), prep: () => taskUI(round, false), talk: () => talk(round, speaker),
    rate: () => survey('r1'), final: () => survey('r2'),
    discussion: () => '<ol><li>Który model pozwala nauczycielom lepiej poznać kandydata i dlaczego?</li><li>Jaki wartościowy kandydat mógłby wypaść źle w nowym modelu?</li><li>Co zdecydowało o wyborze zadania?</li></ol>'
  }[kind]();
  main.innerHTML = `<section class="panel"><div class="status"><div>
    <small>Grupa ${state.route} · osoba ${state.role} · ${state.mode === 'analog' ? 'analogowy' : 'elektroniczny'}</small>
    <h1>${name}</h1><small>Minuty ${span} · etap ${state.step + 1}/${STEPS.length}</small></div>
    <div class="timer"><span id="clock">${formatTime(state.seconds)}</span><small>czas etapu</small></div></div>
    <div class="timeline" aria-hidden="true">${STEPS.map((_, index) => `<i class="${index < state.step ? 'done' : index === state.step ? 'now' : ''}"></i>`).join('')}</div>
    <div class="row" style="margin-top:12px">${timerButton()}</div></section>
    <section class="panel">${content}</section><div class="nav"><small>Przejdź dalej na sygnał prowadzącego.</small>
    <div class="row">${state.step > 0 ? '<button id="studentprev">Poprzedni etap</button>' : ''}
    <button class="primary" id="next" ${kind === 'choose' && !state.chosen[round] ? 'disabled' : ''}>${state.step === STEPS.length - 1 ? 'Zakończ' : 'Następny etap'}</button></div></div>`;
}

function timerButton() {
  const label = state.deadline ? 'Zatrzymaj' : state.seconds ? 'Uruchom zegar' : 'Czas minął';
  return `<button id="timer" ${state.seconds ? '' : 'disabled'}>${label}</button>`;
}

function renderTeacher() {
  const links = Object.keys(ROUTES).map(route => `<div class="note"><b>${route}</b><p>${describe(route, 0)} → ${describe(route, 1)}</p>
    <a href="?route=${route}&mode=digital" target="_blank" rel="noopener">Elektroniczny</a> · <a href="?route=${route}&mode=analog" target="_blank" rel="noopener">Analogowy</a></div>`).join('');
  const schedule = STEPS.map(([span, , name], index) => `<tr ${index === state.step ? 'class="active" aria-current="step"' : ''}><td>${span}</td><td>${name}</td></tr>`).join('');
  main.innerHTML = `<section class="panel"><h1>Panel prowadzącego</h1>
    <div class="status"><h2>${state.done ? 'Koniec ćwiczenia' : STEPS[state.step][2]}</h2>
    <div class="timer" id="clock">${formatTime(state.seconds)}</div></div>
    <div class="row">${timerButton()}
    <button id="teacherprev" ${state.step === 0 ? 'disabled' : ''}>Poprzedni</button>
    <button id="teachernext" ${state.step === STEPS.length - 1 ? 'disabled' : ''}>Następny</button>
    <button id="restart">Od początku</button>
    <a href="?view=projector" target="_blank" rel="noopener">Otwórz widok projektora</a></div>
    <p class="subtle">Zegar prowadzącego zmienia etapy automatycznie. Uczniowie przechodzą dalej na sygnał. Projektor korzysta z tej samej przeglądarki.</p>
    <table class="teacher-table"><thead><tr><th>Minuty</th><th>Etap</th></tr></thead><tbody>${schedule}</tbody></table></section>
    <section class="panel"><h2>Linki dla podgrup</h2><p>Przydziel po 10 osób do podgrupy. W każdej parze przydziel numery 1 i 2.</p><div class="grid">${links}</div></section>`;
}

function renderProjector() {
  main.innerHTML = `<section class="panel projection"><p>Minuty ${STEPS[state.step][0]}</p>
    <h1 aria-live="polite">${state.done ? 'Koniec ćwiczenia' : STEPS[state.step][2]}</h1>
    <p id="clock">${formatTime(state.seconds)}</p><button id="fullscreen">Pełny ekran</button></section>`;
}

function render() {
  if (teacher) renderTeacher();
  else if (projector) renderProjector();
  else renderStudent();
}

function tick() {
  if (!state.deadline) return;
  const now = Date.now();
  state.seconds = Math.max(0, Math.ceil((state.deadline - now) / 1000));
  if (!state.seconds && teacher) {
    let { step, deadline } = state;
    while (deadline <= now && step < STEPS.length - 1) deadline += duration(++step) * 1000;
    if (deadline > now) {
      state.step = step;
      state.deadline = deadline;
      state.seconds = Math.ceil((deadline - now) / 1000);
    } else {
      state.step = step;
      state.deadline = 0;
      state.done = true;
    }
    save();
    render();
  } else {
    const clock = document.getElementById('clock');
    if (clock) clock.textContent = formatTime(state.seconds);
    if (!state.seconds && !projector) {
      state.deadline = 0;
      save();
      const timer = document.getElementById('timer');
      if (timer) { timer.disabled = true; timer.textContent = 'Czas minął'; }
    }
  }
}

main.addEventListener('change', ({ target }) => {
  if (target.id === 'route' && !assignedRoute) { state.route = target.value; save(); render(); document.getElementById('route').focus(); }
  if (target.id === 'mode' && !assignedMode) { state.mode = target.value; save(); render(); document.getElementById('mode').focus(); }
  if (target.id === 'role') { state.role = Number(target.value); save(); if (document.getElementById('school-start')) { render(); document.getElementById('role').focus(); } }
});

main.addEventListener('input', ({ target }) => {
  if (target.id !== 'notes') return;
  state.notes[STEPS[state.step][4]] = target.value;
  save();
});

main.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  switch (button.id) {
    case 'fullscreen':
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else document.documentElement.requestFullscreen?.().catch(() => {});
      return;
    case 'start': goTo(0); return;
    case 'restart':
      if (teacher) { goTo(0); return; }
      Object.assign(state, { step: -1, done: false, deadline: 0, chosen: ['', ''], notes: ['', ''] });
      break;
    case 'teacherprev': goTo(state.step - 1); return;
    case 'teachernext': goTo(state.step + 1); return;
    case 'studentprev':
      if (state.step > 0) goTo(state.done ? state.step : state.step - 1);
      return;
    case 'timer':
      if (state.deadline) {
        state.seconds = Math.max(0, Math.ceil((state.deadline - Date.now()) / 1000));
        state.deadline = 0;
      } else {
        state.deadline = Date.now() + state.seconds * 1000;
      }
      break;
    case 'next':
      if (state.step < STEPS.length - 1) { goTo(state.step + 1); return; }
      Object.assign(state, { done: true, deadline: 0, notes: ['', ''] });
      break;
  }
  if (button.dataset.tab) state.tab = button.dataset.tab;
  if (button.dataset.choose) state.chosen[STEPS[state.step][4]] = button.dataset.choose;
  save();
  render();
  const focus = button.dataset.tab ? `[data-tab="${button.dataset.tab}"]`
    : button.dataset.choose ? `[data-choose="${button.dataset.choose}"]` : button.id ? `#${button.id}` : null;
  (focus && main.querySelector(focus) || main).focus();
});

if (projector) window.addEventListener('storage', ({ key }) => {
  if (key !== projectionKey) return;
  state = initialState();
  renderProjector();
  tick();
});
render();
tick();
setInterval(tick, 200);
