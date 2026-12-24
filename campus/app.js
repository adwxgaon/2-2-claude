{
const $ = id => document.getElementById(id), main = $('main');
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const n = v => Number.isInteger(+v) ? String(+v) : (+v).toFixed(1);
const g2 = v => v == null ? '-' : v.toFixed(2);
const termName = t => { const [y, s] = String(t || '').split('-'); return !s ? '학기 미정' : s === '군' ? `${y}년 군 e러닝` : `${y}년 ${/^\d$/.test(s) ? s + '학기' : s + '학기'}`; };
const termSort = t => { const [y, s] = String(t || '9999-9').split('-'); return +y * 10 + ({'1':1,'여름':2,'2':3,'겨울':4,'군':5}[s] ?? 9); };
const catName = k => Data.catName[k] || k;
const opts = (list, sel, name = x => x) => list.map(x => `<option value="${esc(x)}"${x === sel ? ' selected' : ''}>${esc(name(x))}</option>`).join('');

const S = {courses: {}, settings: {}, ready: false};
const defaults = {track: 'none', goal: 'none', exchange: false, military: 0, target: 3.8, req: {}, certs: {}, thesis: '미제출'};
const set = () => ({...defaults, ...S.settings});
const req = () => ({...Data.req, ...(S.settings.req || {})});
const list = () => Object.entries(S.courses).map(([id, c]) => ({...c, id}));
const exTerm = () => set().exchange ? Data.exchangeTerm : null;
let db = null, editing = null, toastTimer;

// ---------- 저장 ----------
let queue = Promise.resolve();
function write(job) {
  if (!db) return;
  queue = queue.then(job).catch(e => { console.error(e); notice('저장하지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.'); });
}
function saveCourse(id, data) {
  S.courses[id] = data; render();
  write(() => db.doc('courses/' + id).set(data));
}
function patchCourse(id, p) { const {id: _, ...c} = {...S.courses[id], ...p}; saveCourse(id, c); }
function removeCourse(id) {
  const old = S.courses[id]; if (!old) return;
  delete S.courses[id]; render();
  write(() => db.doc('courses/' + id).delete());
  toast(`${old.name} 삭제됨`, () => saveCourse(id, old));
}
function patchSettings(p) {
  S.settings = {...S.settings, ...p}; render();
  const all = S.settings; write(() => db.doc('settings/main').set(all));
}
const newId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function notice(t) { $('notice').textContent = t; $('notice').hidden = !t; }
function toast(t, undo) {
  const el = $('toast'), b = el.querySelector('button');
  el.querySelector('span').textContent = t; b.hidden = !undo; el.hidden = false;
  b.onclick = () => { el.hidden = true; undo(); };
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.hidden = true, 6000);
}

// ---------- 화면 ----------
function strip(p) {
  const seg = [['취득', p.total.done, 'c0'], ['담은 계획', p.total.planned, 'c1'], ['남은 전공', p.after.major, 'c2'], ['남은 교양', p.after.liberal, 'c3'], ['자유롭게 채울 학점', p.after.free, 'c4']].filter(x => x[1] > 0);
  return `<div class="strip" role="img" aria-label="${seg.map(s => `${s[0]} ${n(s[1])}학점`).join(', ')}">${seg.map(s => `<i class="${s[2]}" style="flex:${s[1]}"></i>`).join('')}</div>
  <ul class="k">${seg.map(s => `<li><i class="${s[2]}"></i><span>${s[0]}</span><b>${n(s[1])}</b></li>`).join('')}</ul>`;
}

function viewGrades() {
  const L = list(), s = set(), now = Calc.gpa(L), re = Calc.gpa(L, {retake: true}), mj = Calc.gpa(L, {major: true}), p = Calc.progress(L, req(), true);
  const hasRe = L.some(c => c.retake && Calc.canRetake(c)), t = +s.target, need = Calc.needed(t, re, p.total.left);
  const msg = {
    ok: `남은 ${n(p.total.left)}학점에서 평균 <strong>${g2(need.value)}</strong> 필요`,
    impossible: `<strong>${g2(t)}까지는 어려워요.</strong> 남은 학점을 모두 A+로 받으면 ${g2(need.best)}이에요`,
    reached: '<strong>이미 넉넉해요.</strong> 남은 과목을 통과만 해도 유지돼요', done: '<strong>남은 학점이 없어요</strong>'}[need.state];
  const terms = [...new Set(L.map(c => c.term))].sort((a, b) => termSort(a) - termSort(b));
  return `<div class="top"><div><h1>총 평점</h1><p class="big">${g2(now.general)}<small>/ 4.5</small></p></div>
  <dl class="facts">
    ${hasRe ? `<div><dt>재수강 후 예상</dt><dd>${g2(re.general)}</dd></div>` : ''}
    <div><dt>전공 평점</dt><dd>${g2(mj.general)}</dd></div>
    <div><dt>졸업 평점 (F 제외)</dt><dd>${g2(now.graduation)}</dd></div>
    <div><dt>취득 학점</dt><dd>${n(now.earned)} / ${n(req().total)}</dd></div>
  </dl></div>
  <section><h2>목표 평점</h2><div class="goal"><label for="target">목표<input id="target" type="number" min="0" max="4.5" step="0.05" inputmode="decimal" value="${esc(t)}"></label>
  <div><p>${msg}</p><p class="hint">${hasRe ? '재수강 계획이 성공한다고 보고, ' : ''}남은 학점을 모두 성적이 나오는 과목으로 듣는 경우예요.</p></div></div></section>
  <section><div class="head"><h2>학기별 성적</h2><button class="primary" type="button" data-add>과목 추가</button></div>
  <div class="terms">${terms.map(tm => { const cs = L.filter(c => c.term === tm).sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.name.localeCompare(b.name)), g = Calc.gpa(cs);
    return `<div class="term"><div><h3>${esc(termName(tm))}</h3><span class="hint">${g.general == null ? '예정' : '평점 ' + g2(g.general)}, ${n(cs.reduce((a, c) => a + +c.credits, 0))}학점</span></div>
    <table><thead hidden><tr><th>과목</th><th>학점</th><th>성적</th><th>수정</th></tr></thead><tbody>${cs.map(c => `<tr><td>${esc(c.name)}${c.retake && Calc.canRetake(c) ? ' <span class="hint">재수강 예정</span>' : ''}</td><td class="n">${n(c.credits)}</td><td class="n"><b>${esc(c.status === 'plan' ? '예정' : c.grade)}</b></td><td class="a"><button type="button" data-edit="${esc(c.id)}" aria-label="${esc(c.name)} 수정">수정</button></td></tr>`).join('')}</tbody></table></div>`; }).join('')}</div></section>`;
}

const seasonOf = c => c.season || Data.seasons[c.name] || null;
function viewRetake() {
  const L = list(), s = set(), cand = L.filter(Calc.canRetake).sort((a, b) => (a.rank ?? 9) - (b.rank ?? 9) || Calc.POINT[a.grade] - Calc.POINT[b.grade] || (a.order ?? 99) - (b.order ?? 99));
  const a = Calc.gpa(L), b = Calc.gpa(L, {retake: true}), am = Calc.gpa(L, {major: true}), bm = Calc.gpa(L, {major: true, retake: true});
  const l = Calc.load(L, req(), Data.terms, +s.military), max = Math.max(24, ...l.by.map(x => x.retake + x.plan));
  return `<div class="top"><div><h1>재수강 후 평점</h1><p class="big">${g2(b.general)}<small>지금 ${g2(a.general)}</small></p></div>
  <dl class="facts"><div><dt>전공 평점</dt><dd>${g2(am.general)} → ${g2(bm.general)}</dd></div><div><dt>더 들어야 하는 학점</dt><dd>${n(l.extra)}</dd></div><div><dt>복학 후 학기 평균</dt><dd${l.average > 18 ? ' class="warn"' : ''}>${l.average.toFixed(1)}학점</dd></div></dl></div>
  <section><h2>재수강할 과목</h2><p class="quiet">C+ 이하만 가능하고 B+까지 받을 수 있어요. 신청이 확정되면 예전 성적은 취소돼요.</p>
  ${cand.length ? `<ul class="rows">${cand.map(c => { const w = c.retake ? Calc.termProblem(c.retakeTerm, seasonOf(c), exTerm()) : '', id = esc(c.id);
    return `<li><div class="re"><div><label class="check"><input type="checkbox" id="re-${id}" data-re="${id}"${c.retake ? ' checked' : ''}><b>${esc(c.name)}</b></label><p class="hint">${n(c.credits)}학점, 지금 ${esc(c.grade)}${c.memo ? '. ' + esc(c.memo) : ''}</p></div>
    <label>예상 성적<select id="rg-${id}" data-rg="${id}"${c.retake ? '' : ' disabled'}>${opts(Calc.RETAKE_GRADES, c.retakeGrade || 'B+')}</select></label>
    <label>들을 학기<select id="rt-${id}" data-rt="${id}"${c.retake ? '' : ' disabled'}><option value="">정하기</option>${opts(Data.terms, c.retakeTerm, termName)}</select></label></div>${w ? `<p class="warn">${esc(w)}</p>` : ''}</li>`; }).join('')}</ul>` : '<p>C+ 이하 과목이 없어요.</p>'}</section>
  <section><h2>복학 후 학기 부담</h2><p class="quiet">남은 ${n(l.left)}학점${+s.military ? ` − 군 e러닝 ${n(s.military)}` : ''} + 재수강 ${n(l.extra)} = ${n(l.total)}학점을 ${Data.terms.length}학기에 나눠 들어요.</p>
  <div class="set" style="margin-bottom:24px"><label>군 e러닝으로 딸 학점<select id="military">${opts(['0','3','6','9'], String(s.military), x => x + '학점')}</select></label>
  <label>교환학생<select id="exchange"><option value="0">안 가는 경우</option><option value="1"${s.exchange ? ' selected' : ''}>가는 경우 (${termName(Data.exchangeTerm)})</option></select></label></div>
  <div class="bars">${l.by.map(x => `<div class="bar"><span>${termName(x.term)}${x.term === exTerm() ? ' <span class="hint">교환</span>' : ''}</span><div class="t"><i class="c0" style="width:${x.retake / max * 100}%"></i><i class="c1" style="width:${x.plan / max * 100}%"></i></div><span>${n(x.retake + x.plan)}학점 정함</span></div>`).join('')}</div>
  <p class="hint" style="margin-top:16px">진한 색은 재수강, 연한 색은 추천 과목에서 담은 과목이에요. 학기당 최대 신청 학점과 재수강 과목 수 제한은 GLS에서 확인하세요.</p></section>`;
}

function viewGraduation() {
  const L = list(), s = set(), r = req(), p = Calc.progress(L, r, true), g = Calc.gpa(L), names = new Set(L.filter(c => c.status !== 'plan').map(c => c.name)), planned = new Set(L.filter(c => c.status === 'plan').map(c => c.name));
  const row = (t, x) => `<div class="bar"><span>${t}</span><div class="t"><i class="c0" style="width:${Math.min(100, x.done / x.need * 100)}%"></i><i class="c1" style="width:${Math.min(100, x.planned / x.need * 100)}%"></i></div><span>${x.left ? `<b>${n(x.left)}</b> 남음` : '채움'} <span class="hint">${n(x.done)}/${n(x.need)}</span></span></div>`;
  return `<h1>졸업까지 ${n(p.left.total)}학점</h1><p class="quiet">영역이 정해진 학점 ${n(p.left.major + p.left.liberal)}, 자유롭게 채울 학점 ${n(p.left.free)}</p>${strip(p)}
  <section><h2>영역별 학점</h2><div class="bars" style="margin-top:16px">${row('전공코어', p.core)}${row('실험실습', p.lab)}${row('인문사회·자연과학', p.base)}${row('사회/역사', p.society)}${row('교양 전체', p.liberal)}${row('국제어 전공', p.intlMajor)}${row('국제어 전체', p.intl)}</div></section>
  <div class="two"><section><h2>남은 전공코어</h2><p class="quiet">아래 과목 중 ${n(Math.ceil(p.core.left / 3))}개가 필요해요.</p><ul class="rows">${Data.core.filter(c => !names.has(c.name)).map(c => `<li class="course"><div><b>${c.name}</b><p class="hint">${c.season}학기${c.must ? ', 필수' : ''}</p></div>${planned.has(c.name) ? '<span>담음</span>' : `<button type="button" data-plan="${c.code}">담기</button>`}</li>`).join('')}</ul></section>
  <section><h2>실험실습</h2><p class="quiet">${n(Math.ceil(p.lab.left / 3))}과목이 필요해요.</p><ul class="rows">${Data.labs.filter(c => !names.has(c.name)).map(c => `<li class="course"><div><b>${c.name}</b><p class="hint">${c.season}학기</p></div>${planned.has(c.name) ? '<span>담음</span>' : `<button type="button" data-plan="${c.code}">담기</button>`}</li>`).join('')}</ul>
  <h2 style="margin-top:36px">그 밖의 조건</h2><dl class="facts" style="margin-top:12px"><div><dt>총 평점 ${g2(r.gpa)} 이상</dt><dd>${g.graduation == null ? '입력 필요' : g.graduation >= r.gpa ? `충족 (${g2(g.graduation)})` : `${g2(r.gpa - g.graduation)} 부족`}</dd></div><div><dt>졸업평가</dt><dd><select id="thesis" aria-label="졸업평가 상태">${opts(['미제출','진행 중','합격'], s.thesis)}</select></dd></div></dl></section></div>
  <section><h2>3품 인증</h2><p class="quiet">인성은 필수, 나머지 중 2개가 더 필요해요. 준비를 시작하면 여기에 적어두세요.</p><ul class="rows">${Data.certs.map((c, i) => { const v = s.certs[c] || {}; return `<li class="cert"><b>${c}</b><select id="cert-${i}" data-cert="${c}" aria-label="${c}품 상태">${opts(['미취득','준비 중','취득'], v.state || '미취득')}</select><input id="certm-${i}" data-certm="${c}" aria-label="${c}품 메모" placeholder="메모" maxlength="200" value="${esc(v.memo)}"></li>`; }).join('')}</ul></section>
  <section><details id="reqs"${S.reqOpen ? ' open' : ''}><summary>기준 학점 고치기</summary><p class="hint">GLS 잔여학점과 학부 졸업요건으로 맞춘 값이에요 (${Data.checked} 확인). 기준이 바뀌면 여기서 고치세요.</p><div class="set">${[['total','총 학점'],['core','전공코어'],['lab','실험실습'],['base','인문사회·자연과학'],['society','사회/역사'],['liberal','교양 전체'],['intlMajor','국제어 전공'],['intl','국제어 전체'],['gpa','졸업 평점']].map(([k, t]) => `<label>${t}<input id="req-${k}" data-req="${k}" type="number" min="0" max="200" step="${k === 'gpa' ? .1 : 1}" value="${esc(r[k])}"></label>`).join('')}</div></details></section>`;
}

function viewCourses() {
  const L = list(), s = set(), tr = Data.tracks[s.track] || Data.tracks.none, go = Data.goals[s.goal] || Data.goals.none, p = Calc.progress(L, req());
  const has = new Map(L.map(c => [c.name, c]));
  const add = go.add.filter(k => !tr.first.includes(k)), more = tr.more.filter(k => !add.includes(k));
  const item = k => { const c = Data.other[k]; return `<li class="course"><div><b>${c.name}</b> <span class="hint">${n(c.credits)}학점</span><p>${c.why}</p><p class="hint">${c.dept}, ${c.code}${c.open ? `, ${c.lang}` : ', 개설 여부 확인 필요'}</p></div>${has.has(c.name) ? '<span>담음</span>' : `<button type="button" data-plan="${k}" aria-label="${c.name} 담기">담기</button>`}</li>`; };
  const plan = L.filter(c => c.status === 'plan').sort((a, b) => termSort(a.term) - termSort(b.term));
  const mine = nm => { const c = has.get(nm); return `${nm}${c ? (c.status === 'plan' ? ' (담음)' : ' (들음)') : ''}`; };
  return `<h1>자유롭게 채울 학점 ${n(p.after.free)}</h1><p class="quiet">전공과 교양 필수를 빼고 남는 학점이에요. 진로를 고르면 다른 학과에서 들을 과목을 추천해요.</p>
  <section style="margin-top:32px"><fieldset class="pick"><legend>관심 분야</legend>${Object.entries(Data.tracks).map(([k, t]) => `<button type="button" data-track="${k}" aria-pressed="${k === s.track}">${t.name}</button>`).join('')}</fieldset>
  <fieldset class="pick"><legend>취업 경로</legend>${Object.entries(Data.goals).map(([k, t]) => `<button type="button" data-goal="${k}" aria-pressed="${k === s.goal}">${t.name}</button>`).join('')}</fieldset></section>
  <div class="two"><section><h2>먼저 들을 비전공</h2><p class="quiet">${tr.note}</p><ul class="rows">${tr.first.map(item).join('')}</ul></section>
  <section><h2>여유가 있으면</h2><p class="quiet">${go.note || '학점과 시간표가 맞을 때 골라 들으세요.'}</p><ul class="rows">${[...add, ...more].map(item).join('')}</ul></section></div>
  <section><h2>전공에서 같이 들으면 좋은 과목</h2><dl class="facts" style="margin-top:12px"><div><dt>선택 코어</dt><dd>${tr.core.map(mine).join(', ')}</dd></div><div><dt>실험</dt><dd>${tr.lab.map(mine).join(', ')}</dd></div><div><dt>전공심화</dt><dd>${tr.deep.map(mine).join(', ')}</dd></div></dl></section>
  <section><h2>담은 과목</h2>${plan.length ? `<ul class="rows">${plan.map(c => { const w = Calc.termProblem(c.term, c.season, exTerm()), id = esc(c.id); return `<li><div class="re"><div><b>${esc(c.name)}</b><p class="hint">${n(c.credits)}학점, ${esc(catName(c.cat))}</p></div><button type="button" data-del="${id}" aria-label="${esc(c.name)} 빼기">빼기</button><label>들을 학기<select id="pt-${id}" data-pt="${id}"><option value="">정하기</option>${opts([...new Set([...Data.terms, ...(c.term ? [c.term] : [])])], c.term, termName)}</select></label></div>${w ? `<p class="${c.term ? 'warn' : 'hint'}">${esc(w)}</p>` : ''}</li>`; }).join('')}</ul>` : '<p class="quiet">아직 담은 과목이 없어요. 위에서 담으면 졸업요건과 학기 부담에 바로 반영돼요.</p>'}</section>
  <section><details><summary>자료 출처와 주의할 점</summary><p>과목은 ${Data.checked}에 학과 홈페이지에서 확인했어요. 추천 조합은 과목 내용을 보고 정한 의견이에요. 다른 학과 학생의 수강 제한, 선이수 조건, 개설 학기는 매 학기 다르니 수강신청 전에 GLS에서 확인하세요.</p><p>${Data.sources.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`).join(', ')}</p></details></section>`;
}

const views = {grades: viewGrades, retake: viewRetake, graduation: viewGraduation, courses: viewCourses};
const tab = () => views[location.hash.slice(1)] ? location.hash.slice(1) : 'grades';
function render() {
  document.querySelectorAll('#nav a').forEach(a => a.hash.slice(1) === tab() ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (!S.ready) return;
  const f = document.activeElement, fid = main.contains(f) ? f.id : '';
  const empty = !Object.keys(S.courses).length;
  main.innerHTML = empty && tab() !== 'courses' ? `<h1>첫 과목을 넣어 주세요</h1><p class="quiet">과목을 넣으면 평점과 남은 학점을 계산해요. 백업 파일이 있다면 오른쪽 위 백업에서 불러오세요.</p><button class="primary" type="button" data-add>과목 추가</button>` : views[tab()]();
  if (fid && $(fid)) $(fid).focus({preventScroll: true});
}

// ---------- 입력 ----------
function openEditor(id, draft) {
  const c = id ? S.courses[id] : null; editing = id || null;
  const terms = list().map(x => x.term).filter(Boolean).sort((a, b) => termSort(a) - termSort(b));
  const v = draft || {name: c?.name || '', credits: c?.credits ?? 3, grade: c ? (c.status === 'plan' ? '예정' : c.grade) : 'A+', term: c?.term || (c ? '' : terms.at(-1) || ''), cat: c?.cat || '비전공', intl: !!c?.intl};
  $('editor-title').textContent = c ? '과목 수정' : '과목 추가';
  $('f-grade').innerHTML = opts([...Calc.GRADES, '예정'], v.grade); $('f-cat').innerHTML = opts(Data.cats, v.cat, catName);
  $('f-name').value = v.name; $('f-credits').value = v.credits; $('f-term').value = v.term; $('f-intl').checked = v.intl;
  $('f-delete').hidden = !c; $('editor').showModal();
}
const draft = () => ({name: $('f-name').value.trim(), credits: +$('f-credits').value, grade: $('f-grade').value, term: $('f-term').value.trim(), cat: $('f-cat').value, intl: $('f-intl').checked});
$('editor-form').addEventListener('submit', e => {
  e.preventDefault(); const d = draft(); if (!d.name) return $('f-name').focus();
  const old = editing ? S.courses[editing] : {order: 50}, plan = d.grade === '예정';
  const data = {...old, ...d, grade: plan ? '' : d.grade, status: plan ? 'plan' : 'done'};
  if (!Calc.canRetake(data)) data.retake = false;
  $('editor').close(); saveCourse(editing || newId(), data); toast('저장됨');
});
$('f-cancel').onclick = () => $('editor').close();
$('f-delete').onclick = () => { $('editor').close(); removeCourse(editing); };

main.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if ('add' in d) openEditor();
  else if (d.edit) openEditor(d.edit);
  else if (d.del) removeCourse(d.del);
  else if (d.track) patchSettings({track: d.track});
  else if (d.goal) patchSettings({goal: d.goal});
  else if (d.plan) {
    const c = Data.other[d.plan] || [...Data.core, ...Data.labs].find(x => x.code === d.plan), id = 'p' + c.code;
    saveCourse(id, {name: c.name, code: c.code, credits: c.credits, cat: c.cat, season: c.season || null, grade: '', term: '', intl: false, status: 'plan', order: 60});
    toast(`${c.name} 담음`, () => { delete S.courses[id]; render(); write(() => db.doc('courses/' + id).delete()); });
  }
});
main.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.re) patchCourse(d.re, {retake: t.checked, retakeGrade: S.courses[d.re].retakeGrade || 'B+'});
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
main.addEventListener('toggle', e => { if (e.target.id === 'reqs') S.reqOpen = e.target.open; }, true);
addEventListener('hashchange', () => { render(); scrollTo(0, 0); });

// ---------- 백업 ----------
const dump = () => JSON.stringify({version: 1, courses: S.courses, settings: S.settings}, null, 1);
$('menu-backup').onclick = () => { $('b-msg').textContent = ''; $('backup').showModal(); };
$('b-close').onclick = () => $('backup').close();
$('b-copy').onclick = async () => { try { await navigator.clipboard.writeText(dump()); $('b-msg').textContent = '복사했어요.'; } catch { $('b-msg').textContent = '복사하지 못했어요. 파일로 저장을 써 주세요.'; } };
$('b-save').onclick = async () => {
  try { const dl = await window.claude?.use('downloads'); if (!dl) throw 0; await dl.save({filename: '나의대학계획-백업.json', data: dump()}); $('b-msg').textContent = '파일로 저장했어요.'; }
  catch { $('b-msg').textContent = '저장하지 못했어요. 내용 복사를 써 주세요.'; }
};
$('b-file').onchange = async e => {
  try {
    const j = JSON.parse(await e.target.files[0].text()), es = Object.entries(j.courses || {});
    if (!es.length || !es.every(([k, c]) => /^[\w-]{1,60}$/.test(k) && typeof c.name === 'string' && Number.isFinite(+c.credits) && Data.cats.includes(c.cat) && (c.status === 'plan' || Calc.GRADES.includes(c.grade)))) throw 0;
    for (const [k, c] of es) { S.courses[k] = c; write(() => db.doc('courses/' + k).set(c)); }
    if (j.settings && typeof j.settings === 'object') patchSettings(j.settings); else render();
    $('b-msg').textContent = `${es.length}과목을 불러왔어요.`;
  } catch { $('b-msg').textContent = '이 앱의 백업 파일이 아니에요.'; }
  e.target.value = '';
};

// ---------- 시작 ----------
async function start(hot) {
  render();
  const slow = setTimeout(() => { if (!S.ready) notice('불러오는 데 시간이 걸리고 있어요. 계속 안 되면 새로고침해 주세요.'); }, 10000);
  db = window.claude?.use ? await window.claude.use('db').catch(() => null) : null;
  if (!db) { clearTimeout(slow); S.ready = true; notice('저장소에 연결되지 않아서 지금 입력한 내용은 저장되지 않아요.'); render(); return; }
  let c1 = false, c2 = false;
  const go = () => { if (c1 && c2) { clearTimeout(slow); const first = !S.ready; S.ready = true; notice(''); render(); if (first && hot?.draft) openEditor(hot.editing, hot.draft); } };
  const fail = e => { console.error(e); clearTimeout(slow); notice('저장된 내용을 불러오지 못했어요. 새로고침해 주세요.'); };
  const typing = () => S.ready && main.contains(document.activeElement) && document.activeElement.matches('input:not([type=checkbox])');
  db.collection('courses').onSnapshot(s => { if (s.metadata?.fromCache && s.docs.length === 0) return; S.courses = Object.fromEntries(s.docs.map(d => [d.id, {...d.data()}])); c1 = true; if (!typing()) go(); }, fail);
  db.doc('settings/main').onSnapshot(s => { if (s.metadata?.fromCache && !s.exists) return; S.settings = s.exists ? {...s.data()} : {}; c2 = true; if (!typing()) go(); }, fail);
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => $('editor').open ? {editing, draft: draft()} : {});
hot?.ready ? hot.ready(start) : start(hot?.data);
}
