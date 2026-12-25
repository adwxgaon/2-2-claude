// 캘린더와 할 일
const pick = () => S.cal || (S.cal = {ym: now().slice(0, 7), day: now()});
const dayShort = s => `${+s.slice(5, 7)}.${+s.slice(8)}`;

// 화면에 보이는 기간의 모든 일정. 다른 화면에 넣은 날짜도 함께 모은다
function entries(from, to) {
  const p = life(), r = [], add = (a, b, name, cls, x = {}) => { if (a && a <= to && (b || a) >= from) r.push({from: a, to: b && b > a ? b : a, name, cls, ...x}); };
  const own = (x, a, b, name, cls, more) => add(a, b, name, cls, {id: x.id, ...more});
  items('event').forEach(x => own(x, x.date, x.end, x.name, x.area === '군대' ? 'army' : 'c0', {time: x.time}));
  items('todo').forEach(x => own(x, x.date, '', x.name, 'todo-e', {todo: x}));
  items('leave').forEach(x => own(x, x.date, x.date && +x.days > 1 ? Life.addDays(x.date, Math.ceil(x.days) - 1) : '', `휴가: ${x.name}`, 'army'));
  items('job').filter(x => ['관심', '지원 준비'].includes(x.state)).forEach(x => own(x, x.date, '', `${x.name} 지원 마감`, 'red'));
  items('lab').filter(x => x.state !== '제외').forEach(x => own(x, x.date, '', `${x.name} 연락`, 'c0'));
  items('person').forEach(x => own(x, x.date, '', `${x.name} 연락`, 'c0'));
  items('goal').forEach(x => own(x, x.date, '', `목표일: ${x.name}`, 'army'));
  items('cert').filter(x => x.state === '취득').forEach(x => own(x, certUntil(x), '', `${x.name} 만료`, 'red'));
  const g = p.assumed ? ' (예상)' : '';
  if (!p.none) add(p.enlist, '', '입영' + g, 'army', {tab: 'army'}); if (!p.none) add(p.discharge, '', '전역' + g, 'army', {tab: 'army'});
  p.terms.forEach((t, i) => add(Life.termStart(t), '', `${i || p.none ? '' : '복학, '}${termName(t)} 개강 (예상)`, 'c0', {tab: 'timeline'}));
  if (p.apply) add(p.apply.from, p.apply.to, '교환학생 지원 (예상)', 'red', {tab: 'exchange'});
  return r.sort((a, b) => a.from.localeCompare(b.from) || (a.time || '').localeCompare(b.time || ''));
}
const onDay = (l, d) => l.filter(e => e.from <= d && e.to >= d);

views.calendar = () => {
  const c = pick(), t = now(), first = c.ym + '-01', from = Life.weekOf(first), last = Life.addDays(Life.addMonths(first, 1), -1), to = Life.addDays(Life.weekOf(last), 6);
  const all = entries(from, to), days = Array.from({length: Life.diff(from, to) + 1}, (_, i) => Life.addDays(from, i)), sel = onDay(all, c.day);
  const cell = d => { const l = onDay(all, d); return `<button type="button" id="day-${d}" class="cell${d.slice(0, 7) === c.ym ? '' : ' out'}${d === t ? ' today' : ''}${HOLIDAYS[d] || Life.parse(d).getDay() === 0 ? ' hol' : ''}" data-act="day" data-day="${d}" aria-pressed="${d === c.day}" aria-label="${day(d)}${HOLIDAYS[d] ? ' ' + HOLIDAYS[d] : ''}, 일정 ${l.length}개"><b>${+d.slice(8)}</b>${HOLIDAYS[d] ? `<u>${HOLIDAYS[d]}</u>` : ''}${l.slice(0, 3).map(e => `<i class="${e.cls}${e.todo?.done ? ' off' : ''}">${esc(e.name)}</i>`).join('')}${l.length > 3 ? `<em>${l.length - 3}개 더</em>` : ''}</button>`; };
  const row = e => e.todo ? todoRow(e.todo) : `<li class="course"><div><b>${esc(e.name)}</b><p class="hint">${[e.to > e.from ? `${day(e.from)}부터 ${day(e.to)}까지` : '', esc(e.time)].filter(Boolean).join(', ')}</p></div>${e.id ? `<button class="small" type="button" data-act="edit" data-id="${esc(e.id)}" aria-label="${esc(e.name)} 수정">수정</button>` : `<a href="#${e.tab}">보기</a>`}</li>`;
  return `<div class="head month"><h1>${c.ym.slice(0, 4)}년 ${+c.ym.slice(5)}월</h1><div class="row"><button type="button" data-act="month" data-n="-1" id="m-prev">이전</button><button type="button" data-act="month" data-n="0" id="m-now">오늘</button><button type="button" data-act="month" data-n="1" id="m-next">다음</button></div></div>
  <div class="cal"><div class="dow" aria-hidden="true">${[...'월화수목금토일'].map(x => `<span>${x}</span>`).join('')}</div><div class="grid">${days.map(cell).join('')}</div></div>
  <section>${head(`${day(c.day)} ${'일월화수목금토'[Life.parse(c.day).getDay()]}요일${HOLIDAYS[c.day] ? `, ${HOLIDAYS[c.day]}` : ''}`, `<button class="primary" type="button" data-act="add" data-kind="event" data-preset="${esc(JSON.stringify({date: c.day}))}">일정 추가</button>`)}
  <ul class="rows">${sel.map(row).join('') || '<li class="quiet">이날은 비어 있어요.</li>'}</ul>
  <form class="quick" data-submit="dayTodo" style="margin-top:16px"><label for="day-todo" class="sr">이날 할 일</label><input id="day-todo" data-keep maxlength="200" placeholder="이날 할 일 적기" autocomplete="off"><button>할 일 추가</button></form></section>
  <section>${head('휴대폰 알림 받기', '<button type="button" data-act="ics">캘린더 파일 저장</button>')}<p>오늘부터 3년 치 일정을 파일로 저장해요. 휴대폰에서 열면 기본 캘린더에 들어가고, 하루 전 밤 9시나 시작 30분 전에 알려줘요.</p><p class="hint">나중에 바꾼 일정은 자동으로 따라가지 않으니 다시 저장해 주세요. 휴대폰 캘린더에 "나의 대학 계획"용 캘린더를 따로 만들어 넣으면 지우고 새로 넣기 쉬워요.</p></section>`;
};
acts.day = d => { S.cal = {ym: d.day.slice(0, 7), day: d.day}; render(); };
acts.month = d => { const c = pick(); if (d.n === '0') S.cal = null; else { const ym = Life.addMonths(c.ym + '-01', +d.n).slice(0, 7); S.cal = {ym, day: ym === now().slice(0, 7) ? now() : ym + '-01'}; } render(); };
acts.ics = () => {
  const l = entries(now(), Life.addMonths(now(), 36)).filter(e => !e.todo?.done).map(e => ({...e, uid: e.id || e.name, repeat: e.todo?.repeat}));
  if (!l.length) return toast('저장할 일정이 없어요');
  saveFile('나의대학계획.ics', Life.ics(l, new Date().toISOString().replace(/[-:]|\.\d+/g, '')), 'text/calendar').then(ok => toast(ok ? `일정 ${l.length}개를 저장했어요` : '저장하지 못했어요'));
};
acts.dayTodo = () => { const v = $('day-todo').value.trim(); if (!v) return; $('day-todo').value = ''; saveItem(newId('i'), {kind: 'todo', name: v, date: pick().day, created: now()}); };

views.todo = () => {
  const t = now(), end = Life.addDays(Life.weekOf(t), 6), td = items('todo'), open = td.filter(x => !x.done).sort(by('date')), done = td.filter(x => x.done).sort(by('doneAt', -1)).slice(0, 30);
  const groups = [['지난 할 일', x => x.date && x.date < t], ['오늘', x => x.date === t], ['이번 주', x => x.date > t && x.date <= end], ['나중에', x => x.date > end], ['날짜 없음', x => !x.date]].map(([k, f]) => [k, open.filter(f)]).filter(x => x[1].length);
  const due = open.filter(x => x.date && x.date <= t).length;
  return `<h1>${due ? `오늘까지 할 일 ${due}개` : '오늘 할 일이 없어요'}</h1>
  <form class="quick add-todo" data-submit="newTodo"><label for="todo-name" class="sr">할 일</label><input id="todo-name" data-keep maxlength="200" placeholder="할 일 적기" autocomplete="off"><label for="todo-date" class="sr">날짜</label><input id="todo-date" type="date" data-keep><button class="primary">추가</button></form>
  ${groups.map(([k, l]) => `<section>${head(`${k} <span class="hint">${l.length}</span>`)}<ul class="rows">${l.map(todoRow).join('')}</ul></section>`).join('') || none('위에 적으면 여기에 쌓여요. 반복이나 메모는 추가한 뒤 "수정"에서 넣을 수 있어요.')}
  ${done.length ? `<section><details><summary>끝낸 일 ${done.length}</summary><ul class="rows">${done.map(todoRow).join('')}</ul></details></section>` : ''}`;
};
acts.newTodo = () => { const v = $('todo-name').value.trim(), date = $('todo-date').value; if (!v) return $('todo-name').focus(); $('todo-name').value = ''; $('todo-date').value = ''; saveItem(newId('i'), {kind: 'todo', name: v, date, created: now()}); };
// 반복하는 할 일은 끝내면 다음 날짜로 넘어간다
changes.todo = (d, t) => {
  const x = S.items[d.id], old = {...x}; if (!x) return;
  if (t.checked && x.date && x.repeat && x.repeat !== '안 함') { const next = Life.nextRepeat(x.date, x.repeat, now()); patchItem(d.id, {date: next, count: (+x.count || 0) + 1}); return toast(`끝냈어요. 다음은 ${day(next)}`, () => saveItem(d.id, old)); }
  patchItem(d.id, {done: t.checked, doneAt: t.checked ? now() : ''}); if (t.checked) toast('끝냈어요', () => saveItem(d.id, old));
};
