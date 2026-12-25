// 학기 계획, 주간 시간표, 교환학생
const placeholders = {'사회/역사 영역 과목': '사회/역사', '인문사회·자연과학 영역 과목': '기반'};
views.plan = () => {
  const L = list(), s = set(), ts = terms(), ex = exTerm(), p = Calc.progress(L, req(), true), planned = L.filter(c => c.status === 'plan'), re = L.filter(c => c.retake && Calc.canRetake(c));
  const names = new Set(L.map(c => c.name)), done = new Set(L.filter(c => c.status !== 'plan').map(c => c.name));
  const problems = c => { const w = c.code === 'ABROAD' ? (c.term === ex ? '' : '교환학생을 가지 않는 계획이에요') : Calc.termProblem(c.term, c.season, ex, ts); if (w && c.term) return w;
    const miss = (Data.prereq[c.name] || []).filter(q => !done.has(q) && !planned.some(x => x.name === q && x.term && termSort(x.term) < termSort(c.term))); return miss.length ? `먼저 들을 과목: ${miss.join(', ')}` : ''; };
  const pick = (id, attr, cur) => `<select id="${attr}-${esc(id)}" data-${attr}="${esc(id)}" aria-label="들을 학기"><option value="">정하기</option>${opts([...new Set([...ts, ...(cur ? [cur] : [])])], cur, termName)}</select>`;
  const row = c => { const w = problems(c); return `<li><div class="course"><div><b>${esc(c.name)}</b><p class="hint">${n(c.credits)}학점, ${esc(catName(c.cat))}</p></div>${pick(c.id, 'pt', c.term)}</div>${w ? `<p class="warn">${esc(w)}</p>` : ''}</li>`; };
  const reRow = c => { const w = Calc.termProblem(c.retakeTerm, seasonOf(c), ex, ts); return `<li><div class="course"><div><b>${esc(c.name)}</b><p class="hint">${n(c.credits)}학점, 재수강</p></div>${pick(c.id, 'rt', c.retakeTerm)}</div>${w ? `<p class="warn">${esc(w)}</p>` : ''}</li>`; };
  const at = t => ({a: planned.filter(c => c.term === t), b: re.filter(c => c.retakeTerm === t)});
  const loose = planned.filter(c => !ts.includes(c.term)), looseRe = re.filter(c => !ts.includes(c.retakeTerm)), open = p.total.leftAfterPlan;
  return `<h1>${open ? `아직 정하지 않은 ${n(open)}학점` : '남은 학점을 모두 정했어요'}</h1><p class="quiet">과목마다 들을 학기를 고르세요. 초안은 필수과목, 실험, 고른 분야의 추천 과목을 개설 학기에 맞춰 넣어요. 교환학생이나 분야를 바꿨다면 초안을 다시 만드세요.</p>
  <div class="row"><button class="primary same" type="button" data-act="draft">초안 채우기</button>${planned.length ? '<button type="button" class="same" data-act="redraft">초안 다시 만들기</button><button type="button" class="text" data-act="clearPlan">계획 비우기</button>' : ''}</div>
  <div class="terms" style="margin-top:20px">${ts.map(t => { const {a, b} = at(t), sum = [...a, ...b].reduce((x, c) => x + +c.credits, 0); return `<div class="term"><div><h3>${termName(t)}${t === ex ? ' 교환학생' : ''}</h3><span class="${sum > s.maxCredits ? 'warn' : 'hint'}">${n(sum)}학점${sum > s.maxCredits ? `, 한도 ${n(s.maxCredits)} 넘음` : ''}</span></div><ul class="rows">${a.map(row).join('')}${b.map(reRow).join('') || (a.length ? '' : '<li class="quiet">비어 있어요.</li>')}</ul></div>`; }).join('')}</div>
  ${loose.length + looseRe.length ? `<section><h2>학기를 정해야 하는 과목</h2><ul class="rows">${loose.map(row).join('')}${looseRe.map(reRow).join('')}</ul></section>` : ''}
  <section class="set"><label>학기당 최대 학점 (GLS에서 확인)<input id="s-max" type="number" min="1" max="30" data-change="setting" data-key="maxCredits" value="${esc(s.maxCredits)}"></label><label>교환학생<select id="exchange"><option value="0">안 가는 경우</option><option value="1"${s.exchange ? ' selected' : ''}>가는 경우 (${termName(s.exchangeTerm)})</option></select></label>${s.exchange ? `<label>교환학생으로 인정받을 학점<input id="s-abroad" type="number" min="0" max="24" data-change="setting" data-key="abroad" value="${esc(s.abroad)}"></label>` : ''}</section>`;
};
const snap = () => JSON.parse(JSON.stringify(S.courses));
function restore(old) { for (const id of Object.keys(S.courses)) if (!old[id]) drop('courses', id); for (const [id, c] of Object.entries(old)) if (JSON.stringify(S.courses[id]) !== JSON.stringify(c)) put('courses', id, c); render(); }
const loads = skip => { const r = {}; list().forEach(c => { if (c.retake && Calc.canRetake(c) && !skip.has('r' + c.id)) r[c.retakeTerm] = (r[c.retakeTerm] || 0) + +c.credits; if (c.status === 'plan' && !skip.has(c.id)) r[c.term] = (r[c.term] || 0) + +c.credits; }); return r; };
function place(all) {
  const ts = terms(), ex = exTerm(), abroad = c => c.code === 'ABROAD';
  const bad = (t, season) => all || Calc.termProblem(t, season, ex, ts);
  const re = list().filter(c => c.retake && Calc.canRetake(c) && Calc.termProblem(c.retakeTerm, seasonOf(c), ex, ts));
  const pl = list().filter(c => c.status === 'plan' && !abroad(c) && bad(c.term, c.season));
  const skip = new Set([...re.map(c => 'r' + c.id), ...pl.map(c => c.id)]);
  const r = Life.arrange([...re.map(c => ({id: 'r' + c.id, season: seasonOf(c), credits: c.credits})), ...pl.map(c => ({id: c.id, season: c.season, credits: c.credits, late: c.late}))], ts, ex, loads(skip));
  re.forEach(c => put('courses', c.id, {...S.courses[c.id], retakeTerm: r['r' + c.id]})); pl.forEach(c => put('courses', c.id, {...S.courses[c.id], term: r[c.id]}));
}
function syncAbroad() {
  const ex = exTerm(), cur = S.courses.pABROAD, cr = +set().abroad || 0;
  if (!ex || !cr) { if (cur) drop('courses', 'pABROAD'); }
  else if (!cur || cur.term !== ex || +cur.credits !== cr) put('courses', 'pABROAD', planCourse({name: '교환학생 이수 과목', code: 'ABROAD', credits: cr, cat: '일반선택'}, ex));
}
acts.draft = () => { const old = snap(); fillDraft(false); toast('초안을 넣었어요', () => restore(old)); };
function fillDraft(all) {
  const s = set(), tr = Data.tracks[s.track] || Data.tracks.none, go = Data.goals[s.goal] || Data.goals.none, has = nm => list().some(c => c.name === nm);
  const add = c => { if (!has(c.name)) put('courses', 'p' + (c.code || c.cat.replace(/[^가-힣]/g, 'x')), {...planCourse(c), auto: true}); };
  const left = () => Calc.progress(list(), req(), true).after;
  syncAbroad();
  Data.core.filter(c => c.must).forEach(add);
  for (const nm of [...tr.core, ...Data.core.map(c => c.name)]) if (Calc.progress(list(), req(), true).core.leftAfterPlan > 0) add(Data.core.find(c => c.name === nm));
  for (const nm of [...tr.lab, ...Data.labs.map(c => c.name)]) if (Calc.progress(list(), req(), true).lab.leftAfterPlan > 0) add(Data.labs.find(c => c.name === nm));
  for (const [name, cat] of Object.entries(placeholders)) { const p = Calc.progress(list(), req(), true); if ((cat === '기반' ? p.base : p.society).leftAfterPlan > 0) add({name, code: cat === '기반' ? 'BASE' : 'SOC', credits: 3, cat}); }
  for (const c of [...tr.first.map(k => Data.other[k]), ...go.add.map(k => Data.other[k]), ...tr.deep.map(k => Data.deep[k]), ...tr.more.map(k => Data.other[k])]) if (left().free >= c.credits) add(c);
  place(all); render();
}
// 초안이 넣은 과목만 지우고 다시 채운다. 직접 담은 과목은 남긴다
acts.redraft = () => { const old = snap(); list().filter(c => c.auto && c.status === 'plan').forEach(c => drop('courses', c.id)); fillDraft(true); toast('다시 만들었어요', () => restore(old)); };
acts.clearPlan = () => { const old = snap(); list().filter(c => c.status === 'plan').forEach(c => drop('courses', c.id)); render(); toast('계획을 비웠어요', () => restore(old)); };

// ---------- 시간표 ----------
const slotTerm = () => set().slotTerm || terms()[0];
views.timetable = () => {
  const s = set(), t = slotTerm(), all = items('slot').filter(x => x.term === t && x.plan === s.slotPlan), bad = Life.clashes(all), clash = new Set(bad.flat().map(x => x.id));
  const h0 = Math.min(9, ...all.map(x => Math.floor(Life.mins(x.start) / 60))), h1 = Math.max(18, ...all.map(x => Math.ceil(Life.mins(x.end) / 60))), H = h1 - h0, y = m => (m / 60 - h0) / H * 100;
  const planned = list().filter(c => (c.status === 'plan' && c.term === t) || (c.retake && c.retakeTerm === t)), used = new Set(all.map(x => x.name)), wait = planned.filter(c => !used.has(c.name) && c.code !== 'ABROAD');
  return `<div class="head"><h1>시간표</h1>${addBtn('slot', '수업 추가')}</div>
  <div class="row"><label class="sr" for="slot-term">학기</label><select id="slot-term" class="auto" data-change="setting" data-key="slotTerm">${opts([...new Set([...terms(), t])], t, termName)}</select>${['A안', 'B안', 'C안'].map(x => `<button type="button" data-act="set" data-key="slotPlan" data-value="${x}" aria-pressed="${x === s.slotPlan}">${x}</button>`).join('')}</div>
  ${issues(bad.map(([a, b]) => `${a.day}요일 ${a.name}와 ${b.name} 시간이 겹쳐요`))}
  <div class="week" style="--h:${H}"><div class="hours">${Array.from({length: H}, (_, i) => `<span>${h0 + i}</span>`).join('')}</div>${DAYS.map(d => `<div class="dcol"><h3>${d}</h3><div>${all.filter(x => x.day === d).map(x => `<button type="button" class="slot${clash.has(x.id) ? ' bad' : ''}" data-act="edit" data-id="${esc(x.id)}" style="top:${y(Life.mins(x.start))}%;height:${y(Life.mins(x.end)) - y(Life.mins(x.start))}%"><b>${esc(x.name)}</b><span>${esc(x.start)}${x.place ? ' ' + esc(x.place) : ''}</span></button>`).join('')}</div></div>`).join('')}</div>
  ${wait.length ? `<section><h2>아직 시간을 안 넣은 과목</h2><ul class="rows">${wait.map(c => `<li class="course"><b>${esc(c.name)}</b><button type="button" data-act="add" data-kind="slot" data-preset="${esc(JSON.stringify({name: c.name, term: t, plan: s.slotPlan, day: '월'}))}">시간 넣기</button></li>`).join('')}</ul></section>` : ''}
  <p class="hint" style="margin-top:20px">일주일에 두 번 있는 수업은 요일마다 하나씩 넣으세요. 다른 안을 만들어 비교할 수 있어요.</p>`;
};

// ---------- 교환학생 ----------
views.exchange = () => {
  const s = set(), L = list(), g = Calc.gpa(L), p = life({exchange: true}), us = items('uni'), i = p.terms.indexOf(p.exchangeTerm), need = Calc.load(L.filter(c => c.code !== 'ABROAD'), req(), p.terms, +s.military).average, abroad = +s.abroad || 0, tests = items('cert').filter(c => /토플|toefl|아이엘츠|ielts/i.test(c.name));
  const ok = tests.find(c => c.state === '취득' && (!certUntil(c) || certUntil(c) >= p.apply.to)), b = items('budget').filter(x => x.area === '교환학생'), out = b.filter(x => x.flow !== '들어오는 돈').reduce((a, x) => a + (+x.amount || 0), 0), inn = b.filter(x => x.flow === '들어오는 돈').reduce((a, x) => a + (+x.amount || 0), 0);
  const y = +p.exchangeTerm.slice(0, 4), fall = p.exchangeTerm.endsWith('2'), start = Life.termStart(p.exchangeTerm), wait = d => Life.addMonths(start, d).slice(0, 7).replace('-', '년 ') + '월';
  const missed = Data.core.filter(c => c.season === (fall ? 2 : 1) && !L.some(x => x.name === c.name && x.status !== 'plan')).map(c => c.name);
  return `<h1>${termName(p.exchangeTerm)} 교환학생</h1><p class="quiet">${s.exchange ? '지금 계획에 들어 있어요.' : '지금 계획은 "안 가는 경우"예요. 여기서 준비 상황을 미리 볼 수 있어요.'}</p>
  <div class="two"><section>${head('지원 자격')}${facts([['평점 3.0 이상', g.graduation >= 3 ? `충족 (${g2(g.graduation)})` : '부족', g.graduation >= 3 ? '' : 'warn'], ['지원할 때 마친 학기 (1~5)', `${p.finished}학기`, p.finished > 5 ? 'warn' : ''], ['돌아와서 다닐 학기', i >= 0 ? `${p.terms.length - 1 - i}학기` : '계획에 없음', i >= 0 && i < p.terms.length - 1 ? '' : 'warn'], ['어학 (TOEFL 80 또는 IELTS 6.0 권장)', ok ? `${esc(ok.name)} ${esc(ok.score)}` : '아직 없음']])}${issues(p.issues)}</section>
  <section>${head('학점')}${facts([['인정받을 학점', `${n(abroad)}학점`], ['학기마다 필요한 학점', `${need.toFixed(1)}학점`], ['차이', abroad >= need ? '부족하지 않아요' : `${(need - abroad).toFixed(1)}학점을 다른 학기에 더 들어야 해요`]])}<label>인정받을 학점<input id="s-abroad" type="number" min="0" max="24" data-change="setting" data-key="abroad" value="${esc(s.abroad)}"></label>${missed.length ? `<p class="hint" style="margin-top:12px">이 학기에 열리는 ${missed.join(', ')}은 다른 해에 들어야 해요.</p>` : ''}</section></div>
  <section>${head('준비 일정')}${facts([[wait(-12), '대학 후보 3곳, 어학 시험 접수'], [`${p.apply.from.slice(0, 7).replace('-', '년 ')}월`, `GLS 지원 (${day(p.apply.from)}~${day(p.apply.to)}${p.apply.sure ? ', 지난 일정 기준' : ', 확인 필요'})`], [fall ? `${y}년 01월` : '지원 후', '온라인 면접'], [fall ? `${y}년 02월` : '지원 후', '배정 발표'], [wait(-4), '해외 대학 입학 지원, 비자, 보험'], [wait(0), '출국과 다음 학기 등록'], ['귀국 후', '수학보고서와 학점 인정 신청']])}</section>
  <section>${head('후보 대학 비교', addBtn('uni', '대학 추가'), '목록과 조건은 학기마다 바뀌어요. 국제처 공지에서 확인해 넣으세요.')}${us.length ? `<div class="scroll"><table class="cmp"><thead><tr><th>대학</th><th>어학</th><th>평점</th><th>인정 과목</th><th>비용</th><th></th></tr></thead><tbody>${us.map(u => `<tr><td><b>${esc(u.name)}</b><br><span class="hint">${esc(u.country)} ${link(u.url)}</span></td><td>${esc(u.lang) || '-'}</td><td class="${u.gpa && g.graduation < u.gpa ? 'warn' : ''}">${esc(u.gpa) || '-'}</td><td>${esc(u.credits) || '-'}</td><td>${u.cost ? won(u.cost) : '-'}</td><td>${editBtn(u)}</td></tr>`).join('')}</tbody></table></div>` : none('마음에 드는 대학을 넣으면 조건과 비용을 나란히 볼 수 있어요.')}</section>
  <section>${head('예산', `<button type="button" data-act="add" data-kind="budget" data-preset="${esc(JSON.stringify({area: '교환학생', flow: '나가는 돈'}))}">항목 추가</button>`)}${budgetRows(b)}${facts([['필요한 돈', won(out)], ['모아둔 돈', won(inn)], [inn >= out ? '남는 돈' : '모자란 돈', won(Math.abs(inn - out)), inn >= out ? '' : 'warn']])}</section>
  <p class="hint" style="margin-top:20px">${link('https://www.skku.edu/skku/international/globalProgram/outbound_2.do', '국제처 교환학생 안내')}</p>`;
};
const budgetRows = b => b.length ? `<ul class="rows">${b.map(x => `<li class="course"><div>${esc(x.name)}${x.memo ? `<p class="hint">${esc(x.memo)}</p>` : ''}</div><span>${x.flow === '들어오는 돈' ? '+' : ''}${x.amount === '' || x.amount == null ? '금액 입력' : won(x.amount)} ${editBtn(x)}</span></li>`).join('')}</ul>` : none('항공권, 기숙사, 보험, 생활비처럼 나눠서 넣어보세요.');
