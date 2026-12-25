// 저장, 입력 창, 화면 전환. 다른 파일이 views와 acts에 화면과 동작을 등록한다.
const $ = id => document.getElementById(id), main = $('main');
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const n = v => Number.isInteger(+v) ? String(+v) : (+v).toFixed(1);
const won = v => (Math.round(+v * 10) / 10).toLocaleString('ko-KR') + '만 원';
const g2 = v => v == null ? '-' : v.toFixed(2);
const termName = t => { const [y, s] = String(t || '').split('-'); return !s ? '학기 미정' : s === '군' ? `${y}년 군 e러닝` : `${y}년 ${s}학기`; };
const termSort = t => { const [y, s] = String(t || '9999-9').split('-'); return +y * 10 + ({'1':1,'여름':2,'2':3,'겨울':4,'군':5}[s] ?? 9); };
const catName = k => Data.catName[k] || k;
const opts = (list, sel, name = x => x) => list.map(x => `<option value="${esc(x)}"${x === sel ? ' selected' : ''}>${esc(name(x))}</option>`).join('');
const day = s => /^\d{4}-\d\d-\d\d$/.test(s || '') ? `${+s.slice(5, 7)}월 ${+s.slice(8)}일` : '';
const fullDay = s => day(s) ? `${s.slice(0, 4)}년 ${day(s)}` : '날짜 미정';
const dday = s => { const d = Life.diff(Life.today(), s); return d === 0 ? '오늘' : d > 0 ? `${d}일 남음` : `${-d}일 지남`; };
const link = (u, t = '열기') => /^https:\/\//.test(u || '') ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : '';
const facts = rows => `<dl class="facts">${rows.filter(Boolean).map(([a, b, c]) => `<div><dt>${a}</dt><dd${c ? ` class="${c}"` : ''}>${b}</dd></div>`).join('')}</dl>`;
const issues = l => l.length ? `<ul class="issues">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';

const S = {courses: {}, items: {}, settings: {}, ready: false, open: {}};
const defaults = {service: 'plan', dept: 'same', track: 'none', goal: 'none', exchange: false, exchangeTerm: '2029-2', returnTerm: '2029-1', short: false, early: false, enlist: '', months: 18, doneTerms: 4,
  military: 0, target: 3.8, maxCredits: 18, req: {}, certs: {}, thesis: '미제출', phase: {}, monthly: 55, payMonths: 18, rate: 0, abroad: 15, money: {}, slotTerm: '', slotPlan: 'A안'};
const set = () => ({...defaults, ...S.settings});
const req = () => ({...Data.req, ...(S.settings.req || {})});
const list = () => Object.entries(S.courses).map(([id, c]) => ({...c, id}));
const items = (...kinds) => Object.entries(S.items).map(([id, x]) => ({...x, id})).filter(x => !kinds.length || kinds.includes(x.kind));
const by = (k, dir = 1) => (a, b) => String(a[k] || '9999').localeCompare(String(b[k] || '9999')) * dir;
const life = (over = {}) => Life.plan({...set(), gpa: Calc.gpa(list()).general, ...over});
const terms = () => life().terms;
const exTerm = () => set().exchange ? set().exchangeTerm : null;
let db = null, toastTimer;

// ---------- 저장 ----------
let queue = Promise.resolve();
function write(job) {
  if (!db) return;
  queue = queue.then(job).catch(e => { console.error(e); notice('저장하지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.'); });
}
function put(col, id, data) { S[col][id] = data; write(() => db.doc(`${col}/${id}`).set(data)); }
function drop(col, id) { delete S[col][id]; write(() => db.doc(`${col}/${id}`).delete()); }
function saveCourse(id, data) { put('courses', id, data); render(); }
function patchCourse(id, p) { saveCourse(id, {...S.courses[id], ...p}); }
function saveItem(id, data) { put('items', id, data); render(); }
function patchItem(id, p) { if (S.items[id]) saveItem(id, {...S.items[id], ...p}); }
function remove(col, id) {
  const old = S[col][id]; if (!old) return;
  drop(col, id); render(); toast(`${old.name} 삭제됨`, () => { put(col, id, old); render(); });
}
function patchSettings(p) {
  S.settings = {...S.settings, ...p}; const all = S.settings;
  write(() => db.doc('settings/main').set(all)); render();
}
const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function notice(t) { $('notice').textContent = t; $('notice').hidden = !t; }
function toast(t, undo) {
  const el = $('toast'), b = el.querySelector('button');
  el.querySelector('span').textContent = t; b.hidden = !undo; el.hidden = false;
  b.onclick = () => { el.hidden = true; undo(); };
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.hidden = true, 6000);
}

// ---------- 화면 전환 ----------
const views = {}, acts = {}, changes = {};
const MENU = {
  '홈': [['home', '오늘'], ['calendar', '캘린더'], ['todo', '할 일'], ['timeline', '인생 타임라인'], ['guide', '사용법']],
  '학교': [['grades', '성적'], ['retake', '재수강'], ['graduation', '졸업요건'], ['courses', '추천 과목'], ['plan', '학기 계획'], ['timetable', '시간표'], ['exchange', '교환학생']],
  '군대': [['army', '복무'], ['army-plan', '기간별 계획'], ['savings', '적금']],
  '진로': [['compare', '학사와 석사'], ['fields', '분야 찾기'], ['hiring', '채용 규모'], ['jobs', '채용공고'], ['labs', '대학원'], ['experience', '경험 정리']],
  '기록': [['notes', '메모'], ['certs', '어학과 자격증'], ['money', '돈'], ['people', '사람'], ['health', '건강'], ['review', '점검']],
};
const tab = () => views[location.hash.slice(1)] ? location.hash.slice(1) : 'home';
const menuOf = t => Object.keys(MENU).find(k => MENU[k].some(x => x[0] === t));
let shownTab = '';
function render() {
  let t = tab(); if (S.ready && t === 'home' && isNew()) t = 'start';
  const m = menuOf(t) || '홈', key = t + set().service;
  document.body.dataset.dept = set().dept;
  if (shownTab !== key) {
    shownTab = key;
    $('nav').innerHTML = Object.entries(MENU).filter(([k]) => k !== '군대' || set().service !== 'none').map(([k, v]) => `<a href="#${v[0][0]}"${k === m ? ' aria-current="true"' : ''}>${k}</a>`).join('');
    $('subnav').innerHTML = MENU[m].map(([k, v]) => `<a href="#${k}"${k === t ? ' aria-current="page"' : ''}>${v}</a>`).join('');
    const a = $('subnav').querySelector('[aria-current]'); if (a) $('subnav').scrollLeft = a.offsetLeft - $('subnav').clientWidth / 2 + a.offsetWidth / 2;
  }
  if (!S.ready) return;
  const f = document.activeElement, fid = main.contains(f) ? f.id : '', keep = [...main.querySelectorAll('[data-keep]')].map(e => [e.id, e.value]);
  main.innerHTML = deptNote(t) + views[t]();
  for (const [id, v] of keep) if ($(id)) $(id).value = v;
  if (fid && $(fid)) $(fid).focus({preventScroll: true});
}

// ---------- 과목 입력 창 ----------
let editing = null;
function openEditor(id, draft) {
  const c = id ? S.courses[id] : null; editing = id || null;
  const ts = list().filter(x => x.status !== 'plan').map(x => x.term).filter(Boolean).sort((a, b) => termSort(a) - termSort(b));
  const v = draft || {name: c?.name || '', credits: c?.credits ?? 3, grade: c ? (c.status === 'plan' ? '예정' : c.grade) : 'A+', term: c ? c.term : ts.at(-1) || '', cat: c?.cat || '비전공', intl: !!c?.intl};
  $('editor-title').textContent = c ? '과목 수정' : '과목 추가';
  $('f-grade').innerHTML = opts([...Calc.GRADES, '예정'], v.grade); $('f-cat').innerHTML = opts(Data.cats, v.cat, catName);
  $('f-name').value = v.name; $('f-credits').value = v.credits; $('f-term').value = v.term; $('f-intl').checked = v.intl;
  $('f-delete').hidden = !c; $('f-more').hidden = !!c; if (!$('editor').open) $('editor').showModal(); if (!c) $('f-name').focus();
}
const courseDraft = () => ({name: $('f-name').value.trim(), credits: +$('f-credits').value, grade: $('f-grade').value, term: $('f-term').value.trim(), cat: $('f-cat').value, intl: $('f-intl').checked});
$('editor-form').addEventListener('submit', e => {
  e.preventDefault(); const d = courseDraft(); if (!d.name) return $('f-name').focus();
  const old = editing ? S.courses[editing] : {order: 50}, plan = d.grade === '예정';
  const data = {...old, ...d, grade: plan ? '' : d.grade, status: plan ? 'plan' : 'done'};
  if (!Calc.canRetake(data)) data.retake = false;
  const more = e.submitter?.id === 'f-more'; if (!more) $('editor').close();
  saveCourse(editing || newId('c'), data); toast(`${d.name} 저장됨`);
  if (more) openEditor(null, {...d, name: '', intl: false});
});
$('f-cancel').onclick = () => $('editor').close();
$('f-delete').onclick = () => { $('editor').close(); remove('courses', editing); };

// ---------- 그 밖의 기록 입력 창: KINDS의 항목대로 만든다 ----------
let itemEdit = null;
const refs = () => [['', '연결 안 함'], ...list().map(c => ['courses/' + c.id, '과목: ' + c.name]), ...items('job', 'lab', 'goal', 'exp', 'uni').map(x => ['items/' + x.id, KINDS[x.kind].title + ': ' + x.name])];
const refName = r => { const [c, id] = String(r || '').split('/'); return S[c]?.[id]?.name || ''; };
function fieldHtml([k, label, type, extra], v) {
  const id = 'i-' + k, val = esc(v ?? ''), r = k === 'name' ? ' required' : '';
  if (type === 'check') return `<label class="check"><input id="${id}" type="checkbox"${v ? ' checked' : ''}> ${label}</label>`;
  const c = type === 'area' ? `<textarea id="${id}" rows="3" maxlength="4000">${val}</textarea>`
    : type === 'select' ? `<select id="${id}">${opts(extra, v ?? extra[0])}</select>`
    : type === 'track' ? `<select id="${id}">${opts(Object.keys(Data.tracks), v ?? set().track, x => Data.tracks[x].name)}</select>`
    : type === 'ref' ? `<select id="${id}">${refs().map(([a, b]) => `<option value="${esc(a)}"${a === (v || '') ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`
    : type === 'number' ? `<input id="${id}" type="number" step="any" min="0" max="${extra || 999999}" inputmode="decimal" value="${val}">`
    : `<input id="${id}" type="${type}"${type === 'url' ? ' placeholder="https://" pattern="https://.*"' : type === 'text' ? ' maxlength="200" autocomplete="off"' : ''}${r} value="${val}">`;
  return `<label>${label}${c}</label>`;
}
function openItem(kind, id = null, values = null) {
  const K = KINDS[kind], v = values || (id ? S.items[id] : {...(K.preset ? K.preset() : {})});
  itemEdit = {kind, id, base: id ? S.items[id] : null};
  $('item-title').textContent = `${K.title} ${id ? '수정' : '추가'}`;
  $('item-hint').textContent = K.hint || ''; $('item-hint').hidden = !K.hint;
  $('item-fields').innerHTML = K.fields.map(f => fieldHtml(f, v[f[0]])).join('');
  $('i-delete').hidden = !id; $('item').showModal();
}
const itemDraft = () => Object.fromEntries(KINDS[itemEdit.kind].fields.map(([k, , type]) => { const e = $('i-' + k); return [k, type === 'check' ? e.checked : type === 'number' ? (e.value === '' ? '' : +e.value) : e.value.trim()]; }));
$('item-form').addEventListener('submit', e => {
  e.preventDefault(); const d = itemDraft(), {kind, id, base} = itemEdit;
  const bad = KINDS[kind].check?.(d); if (bad) { $('item-hint').textContent = bad; $('item-hint').hidden = false; return; }
  $('item').close(); saveItem(id || newId('i'), {...(id ? S.items[id] : {created: Life.today()}), ...base, ...d, kind}); toast('저장됨');
});
$('i-cancel').onclick = () => $('item').close();
$('i-delete').onclick = () => { $('item').close(); remove('items', itemEdit.id); };
const addBtn = (kind, label = '추가', cls = 'primary') => `<button class="${cls}" type="button" data-act="add" data-kind="${kind}">${label}</button>`;
const editBtn = x => `<button class="small" type="button" data-act="edit" data-id="${esc(x.id)}" aria-label="${esc(x.name)} 수정">수정</button>`;
const head = (title, btn = '', note = '') => `<div class="head"><div><h2>${title}</h2>${note ? `<p class="quiet">${note}</p>` : ''}</div>${btn}</div>`;
const none = t => `<p class="quiet">${t}</p>`;
acts.add = d => openItem(d.kind, null, d.preset ? JSON.parse(d.preset) : null);
acts.edit = d => openItem(S.items[d.id].kind, d.id);
acts.set = d => patchSettings({[d.key]: d.value === 'true' ? true : d.value === 'false' ? false : d.value});
changes.setting = (d, t) => { const v = t.type === 'checkbox' ? t.checked : t.type === 'number' ? (t.value === '' ? '' : Math.max(0, +t.value)) : t.value; patchSettings({[d.key]: v}); };

// ---------- 이벤트 ----------
main.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.act) acts[d.act](d, b);
  else if ('add' in d) openEditor();
  else if (d.edit) openEditor(d.edit);
  else if (d.del) remove('courses', d.del);
  else if (d.track) patchSettings({track: d.track});
  else if (d.goal) patchSettings({goal: d.goal});
  else if (d.plan) {
    const c = Data.other[d.plan] || [...Data.core, ...Data.labs].find(x => x.code === d.plan), id = 'p' + c.code;
    saveCourse(id, planCourse(c)); toast(`${c.name} 담음`, () => { drop('courses', id); render(); });
  }
});
const planCourse = (c, term = '') => ({name: c.name, code: c.code || '', credits: c.credits, cat: c.cat, season: c.season || null, late: !!c.late, grade: '', term, intl: false, status: 'plan', retake: false, order: 60});
main.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.change) changes[d.change](d, t);
  else if (d.re) patchCourse(d.re, {retake: t.checked, retakeGrade: S.courses[d.re].retakeGrade || 'B+'});
  else if (d.rg) patchCourse(d.rg, {retakeGrade: t.value});
  else if (d.rt) patchCourse(d.rt, {retakeTerm: t.value});
  else if (d.pt) patchCourse(d.pt, {term: t.value});
  else if (t.id === 'target') patchSettings({target: Math.min(4.5, Math.max(0, +t.value || 0))});
  else if (t.id === 'military') patchSettings({military: +t.value});
  else if (t.id === 'exchange') patchSettings({exchange: t.value === '1'});
  else if (t.id === 'thesis') patchSettings({thesis: t.value});
  else if (d.cert || d.certm) { const k = d.cert || d.certm, all = set().certs; patchSettings({certs: {...all, [k]: {...all[k], ...(d.cert ? {state: t.value} : {memo: t.value})}}}); }
  else if (d.req) { const v = +t.value; if (v > 0) patchSettings({req: {...S.settings.req, [d.req]: v}}); else render(); }
});
main.addEventListener('submit', e => { e.preventDefault(); const f = e.target.dataset.submit; if (f) acts[f](e.target.dataset, e.target); });
main.addEventListener('toggle', e => { if (e.target.id === 'reqs') S.reqOpen = e.target.open; }, true);
addEventListener('hashchange', () => { render(); scrollTo(0, 0); });
