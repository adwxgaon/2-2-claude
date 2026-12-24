// 할 일과 메모, 검색, 어학, 돈, 사람, 건강, 점검
const TAB_OF = {todo: 'notes', memo: 'notes', event: 'home', slot: 'timetable', uni: 'exchange', leave: 'army', goal: 'army-plan', interest: 'fields', job: 'jobs', lab: 'labs', exp: 'experience', cert: 'certs', budget: 'money', person: 'people', health: 'health', review: 'review', scenario: 'timeline'};
function search(q) {
  const k = q.trim().toLowerCase(); if (!k) return [];
  const text = (x, keys) => keys.map(f => x[f]).filter(v => typeof v === 'string').join(' ').toLowerCase();
  return [...items().filter(x => text(x, KINDS[x.kind].fields.map(f => f[0])).includes(k)).map(x => ({id: x.id, name: x.name, where: KINDS[x.kind].title, tab: TAB_OF[x.kind]})),
    ...list().filter(c => text(c, ['name', 'term', 'grade', 'memo']).includes(k)).map(c => ({course: c.id, name: c.name, where: termName(c.term)}))].slice(0, 30);
}
const results = q => { const r = search(q); return q.trim() ? `<ul class="rows">${r.map(x => `<li class="course"><div><b>${esc(x.name)}</b><p class="hint">${esc(x.where)}</p></div>${x.course ? `<button class="small" type="button" data-edit="${esc(x.course)}">열기</button>` : `<button class="small" type="button" data-act="edit" data-id="${esc(x.id)}">열기</button>`}</li>`).join('') || '<li class="quiet">찾은 기록이 없어요.</li>'}</ul>` : ''; };
views.notes = () => {
  const td = items('todo'), open = td.filter(x => !x.done).sort(by('date')), done = td.filter(x => x.done).sort(by('doneAt', -1)).slice(0, 20), ms = items('memo').sort(by('created', -1));
  return `<h1>할 일과 메모</h1><form class="quick" data-submit="quick" style="margin-top:16px"><label for="quick" class="sr">빠른 기록</label><input id="quick" data-keep maxlength="200" placeholder="떠오른 것을 적어두세요" autocomplete="off"><button class="primary">할 일로</button><button type="button" data-act="quickMemo">메모로</button></form>
  <form class="quick" data-submit="find"><label for="find" class="sr">검색</label><input id="find" type="search" data-keep placeholder="모든 기록에서 찾기" value="${esc(S.find || '')}"><button>찾기</button></form><div id="found">${results(S.find || '')}</div>
  <div class="two"><section>${head('할 일', addBtn('todo', '자세히 추가', ''))}<ul class="rows">${open.map(todoRow).join('') || '<li class="quiet">남은 할 일이 없어요.</li>'}</ul>${done.length ? `<details><summary>끝낸 일 ${done.length}</summary><ul class="rows">${done.map(todoRow).join('')}</ul></details>` : ''}</section>
  <section>${head('메모', addBtn('memo', '자세히 추가', ''))}<ul class="rows">${ms.map(m => `<li><div class="course"><div><b>${esc(m.name)}</b><p class="hint">${[day(m.created), esc(refName(m.ref)), link(m.url)].filter(Boolean).join(', ')}</p></div><span><button class="small" type="button" data-act="toTodo" data-id="${esc(m.id)}">할 일로</button>${editBtn(m)}</span></div>${m.memo ? `<p class="pre">${esc(m.memo)}</p>` : ''}</li>`).join('') || '<li class="quiet">아직 메모가 없어요.</li>'}</ul></section></div>`;
};
acts.find = () => { S.find = $('find').value; $('found').innerHTML = results(S.find); };
acts.toTodo = d => { const old = S.items[d.id]; patchItem(d.id, {kind: 'todo'}); toast('할 일로 옮겼어요', () => saveItem(d.id, old)); };

views.certs = () => {
  const cs = items('cert').sort(by('date', -1)), p = life(), marks = [p.exchangeTerm || set().exchange ? ['교환학생 지원', (p.apply || Life.applyWindow(set().exchangeTerm)).to] : null, ['학사 지원', Life.addMonths(p.work, -6)], ['석사 지원', Life.addMonths(p.workMaster, -6)]].filter(Boolean);
  return `<div class="head"><h1>어학과 자격증</h1>${addBtn('cert', '추가')}</div><p class="quiet">어학 성적은 보통 2년이 지나면 못 써요. 필요한 때에 살아 있는지 확인해요.</p>
  <ul class="rows">${cs.map(c => { const u = certUntil(c); return `<li><div class="course"><div><h3>${esc(c.name)}${c.score ? ' ' + esc(c.score) : ''}</h3><p class="hint">${esc(c.state)}${c.date ? ', ' + fullDay(c.date) : ''}${u ? `, ${fullDay(u)}까지` : ''}</p></div>${editBtn(c)}</div>${c.state === '취득' && u ? facts(marks.map(([t, d]) => [`${t} (${Life.month(d)})`, u >= d ? '쓸 수 있어요' : '만료돼요', u >= d ? '' : 'warn'])) : ''}</li>`; }).join('') || '<li class="quiet">준비 중인 시험도 넣어두세요.</li>'}</ul>
  <section>${head('언제 보면 좋을까')}${facts(marks.map(([t, d]) => [t, `${Life.month(Life.addMonths(d, -23))} 이후 성적`]))}<p style="margin-top:12px">${link('https://www.toeic.co.kr', 'TOEIC')}, ${link('https://www.opic.or.kr', 'OPIc')}</p></section>`;
};
views.money = () => {
  const b = items('budget'), sum = (l, f) => l.filter(x => (x.flow === '들어오는 돈') === f).reduce((a, x) => a + (+x.amount || 0), 0);
  return `<div class="head"><h1>돈</h1>${addBtn('budget', '항목 추가')}</div><div class="two">${['매달', '교환학생', '전역 후', '대학원'].map(a => { const l = b.filter(x => x.area === a), i = sum(l, true) + (a === '전역 후' ? Life.savings(+set().monthly || 0, +set().payMonths || 0).total : 0), o = sum(l, false); return `<section>${head(a, '', a === '전역 후' ? '적금 화면의 금액이 들어 있어요.' : '')}${l.length ? budgetRows(l) : ''}${facts([['들어오는 돈', won(i)], ['나가는 돈', won(o)], ['차이', won(i - o), i < o ? 'warn' : '']])}</section>`; }).join('')}</div>
  <section>${head('장학금 마감', `<button type="button" data-act="add" data-kind="event" data-preset="${esc(JSON.stringify({area: '장학금'}))}">추가</button>`)}<ul class="rows">${items('event').filter(x => x.area === '장학금').sort(by('date')).map(x => `<li class="course"><div><b>${esc(x.name)}</b><p class="hint">${fullDay(x.date)} ${link(x.url)}</p></div>${editBtn(x)}</li>`).join('') || `<li class="quiet">${link('https://www.kosaf.go.kr', '한국장학재단')}과 학교 공지에서 찾아 넣으세요.</li>`}</ul></section>`;
};
views.people = () => `<div class="head"><h1>사람</h1>${addBtn('person', '사람 추가')}</div><p class="quiet">교수님, 선배, 연구실과 나눈 이야기를 적어두세요. 전화번호 같은 개인정보는 넣지 않는 게 좋아요.</p><ul class="rows">${items('person').sort(by('date')).map(x => `<li><div class="course"><div><h3>${esc(x.name)}</h3><p class="hint">${[esc(x.role), x.last && `${fullDay(x.last)}에 연락`, x.date && `다음 ${day(x.date)}`].filter(Boolean).join(', ')}</p></div><span><button class="small" type="button" data-act="met" data-id="${esc(x.id)}">오늘 연락함</button>${editBtn(x)}</span></div>${x.memo ? `<p class="pre">${esc(x.memo)}</p>` : ''}</li>`).join('') || '<li class="quiet">진로를 물어볼 수 있는 선배 한 명부터 넣어보세요.</li>'}</ul>`;
acts.met = d => { const old = S.items[d.id]; patchItem(d.id, {last: now(), date: ''}); toast('기록했어요', () => saveItem(d.id, old)); };
views.health = () => {
  const h = items('health').sort(by('name', -1)).slice(0, 12), wk = Life.weekOf(now()) + ' 주', cur = h.find(x => x.name === wk);
  return `<div class="head"><h1>건강</h1>${cur ? `<button class="primary" type="button" data-act="edit" data-id="${esc(cur.id)}">이번 주 고치기</button>` : addBtn('health', '이번 주 적기')}</div><p class="quiet">일주일에 한 번이면 충분해요.</p><div class="bars">${[...h].map(x => `<div class="bar"><span>${esc(x.name)}</span><div class="t"><i class="c0" style="width:${Math.min(100, (+x.sleep || 0) / 9 * 100)}%"></i></div><span>${esc(x.sleep || '-')}시간 <span class="hint">운동 ${esc(x.move || 0)}회</span></span></div>`).join('') || none('막대는 하루 평균 수면 시간이에요.')}</div>`;
};
views.review = () => {
  const r = items('review').sort(by('date', -1)), last = r.find(x => x.type === '반기 점검'), next = last?.date ? Life.addMonths(last.date, 6) : null;
  return `<div class="head"><h1>계획이 아직 나에게 맞나요?</h1>${addBtn('review', '점검하기')}</div><p class="quiet">${next ? `다음 반기 점검은 ${fullDay(next)}이에요.` : '반년에 한 번, 바뀐 이유까지 남겨두세요.'}</p><ul class="rows">${r.map(x => `<li><div class="course"><div><h3>${esc(x.name)}</h3><p class="hint">${esc(x.type)}, ${esc(x.fit)}</p></div>${editBtn(x)}</div>${facts([x.good && ['잘된 것', esc(x.good)], x.change && ['바꾼 것과 이유', esc(x.change)], x.next && ['다음에 할 것', esc(x.next)]])}</li>`).join('')}</ul>`;
};
