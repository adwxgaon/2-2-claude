// 홈과 인생 타임라인
const STAGE = {before: '입대 전', army: '복무 중', gap: '전역 후', school: '재학 중', after: '졸업 후'};
const now = () => Life.today();

function deadlines() {
  const p = life(), t = now(), r = [];
  items('event', 'todo').filter(x => x.date && !x.done).forEach(x => r.push([x.date, x.name, x.kind === 'todo' ? '#todo' : '#calendar', x.id]));
  items('job').filter(x => x.date && ['관심', '지원 준비'].includes(x.state)).forEach(x => r.push([x.date, `${x.name} 지원 마감`, '#jobs']));
  items('lab').filter(x => x.date && x.state !== '제외').forEach(x => r.push([x.date, `${x.name} 연락`, '#labs']));
  items('person').filter(x => x.date).forEach(x => r.push([x.date, `${x.name} 연락`, '#people']));
  items('cert').filter(x => x.state === '취득' && certUntil(x)).forEach(x => r.push([certUntil(x), `${x.name} 만료`, '#certs']));
  if (p.apply) r.push([p.apply.to, `교환학생 지원 마감 (작년 일정으로 예상)`, '#exchange']);
  return r.filter(x => x[0] >= t).sort((a, b) => a[0].localeCompare(b[0]));
}

function segments(p, goal) {
  const start = Life.termStart(p.terms[0]), s = [['대학', set().entered || Life.addMonths(p.none ? start : p.enlist, -24), p.none ? start : p.enlist, 'c0']].filter(x => x[1] < x[2]);
  if (!p.none) s.push(['군대', p.enlist, p.discharge, 'army']);
  p.terms.forEach(t => s.push([t === p.exchangeTerm ? '교환학생' : p.none ? '대학' : '복학', Life.termStart(t), t === p.terms.at(-1) ? p.grad : Life.termStart(Life.nextTerm(t)), t === p.exchangeTerm ? 'red' : 'c0']));
  const merged = [];
  for (const x of s) { const l = merged.at(-1); if (l && l[0] === x[0] && l[2] === x[1]) l[2] = x[2]; else merged.push([...x]); }
  if (goal !== 'bachelor') merged.push(['석사', p.work, p.workMaster, 'c1']);
  merged.push(['취업', goal === 'bachelor' ? p.work : p.workMaster, `${laneEnd(p) - 1}-12-31`, 'c2']);
  return merged;
}
const laneStart = p => Math.min(2025, +(set().entered || '2025').slice(0, 4)), laneEnd = p => Math.max(laneStart(p) + 10, +p.workMaster.slice(0, 4) + 2);
function lane(p, goal, axis = true) {
  const a = laneStart(p), b = laneEnd(p), x = d => (Life.yearPos(d) - a) / (b - a) * 100, t = Life.yearPos(now());
  return `<div class="lane" role="img" aria-label="${segments(p, goal).map(s => `${s[0]} ${s[1].slice(0, 7)}부터`).join(', ')}">${segments(p, goal).map(s => `<i class="${s[3]}" style="left:${x(s[1])}%;width:calc(${x(s[2]) - x(s[1])}% - 2px)">${Life.diff(s[1], s[2]) < 200 ? '' : `<span>${s[0]}</span>`}</i>`).join('')}${t < b ? `<b style="left:${(t - a) / (b - a) * 100}%"></b>` : ''}</div>
  ${p.exchangeTerm ? '<p class="hint">빨간 칸은 교환학생이에요.</p>' : ''}${axis ? `<div class="axis" style="grid-template-columns:repeat(${b - a},1fr)">${Array.from({length: b - a}, (_, i) => `<span>${i % 2 ? '' : a + i}</span>`).join('')}</div>` : ''}`;
}

views.home = () => {
  const s = set(), p = life(), t = now(), st = Life.stage(p, t), todos = items('todo').filter(x => !x.done).sort(by('date')), dl = deadlines().slice(0, 5);
  const [title, sub] = {
    before: [`입대까지 ${p.assumed ? '약 ' : ''}${Life.diff(t, p.enlist)}일`, p.assumed ? '정확한 입영일이 아직 없어서 3월 15일로 계산했어요.' : `${fullDay(p.enlist)} 입영`],
    army: [`전역까지 ${Life.diff(t, p.discharge)}일`, `${fullDay(p.discharge)} 전역 예정${p.assumed ? ' (입영일을 넣으면 정확해져요)' : ''}`],
    gap: [`${p.none ? '개강' : '복학'}까지 ${Life.diff(t, Life.termStart(p.terms[0]))}일`, `${termName(p.terms[0])}${p.none ? '' : ' 복학 계획'}`],
    school: [termName(p.terms.filter(x => Life.termStart(x) <= t).at(-1)), `${Life.month(p.grad)} 졸업 계획`], after: ['졸업 후', `${Life.when(p.start)} 입사 계획`]}[st];
  const ph = !p.none && PHASES.find(x => x.key === (st === 'army' ? 'r' + Math.max(0, Life.ranks(p.enlist, p.months).findIndex(r => t >= r.from && t <= r.to)) : st));
  const left = ph ? ph.tasks.filter((_, i) => !s.phase[`${ph.key}-${i}`]).length : 0;
  return `<div class="top"><div><p class="quiet">${p.none && st === 'gap' ? '학기 시작 전' : STAGE[st]}</p><h1 class="hero">${title}</h1><p>${sub}</p>
  ${p.assumed ? `<form class="inline" data-submit="enlist"><label for="enlist">입영일<input id="enlist" type="date" required></label><button class="primary">저장</button></form>` : ''}</div>
  <div>${head('할 일', '<a href="#todo">모두 보기</a>')}<ul class="rows">${todos.slice(0, 3).map(todoRow).join('') || '<li class="quiet">비어 있어요. 아래에 적으면 여기 나타나요.</li>'}</ul></div></div>
  <section><form class="quick" data-submit="quick"><label for="quick" class="sr">빠른 기록</label><input id="quick" data-keep maxlength="200" placeholder="떠오른 것을 적어두세요" autocomplete="off"><button class="primary" name="k" value="todo">할 일로</button><button type="button" data-act="quickMemo">메모로</button></form></section>
  <div class="two"><section>${head('가까운 마감', '<a href="#calendar">캘린더</a>')}<ul class="rows">${dl.map(x => `<li class="course"><div><b>${esc(x[1])}</b><p class="hint">${fullDay(x[0])}</p></div>${x[3] && S.items[x[3]] ? `<button class="small" type="button" data-act="edit" data-id="${esc(x[3])}">${dday(x[0])}</button>` : `<a href="${x[2]}">${dday(x[0])}</a>`}</li>`).join('') || '<li class="quiet">다가오는 마감이 없어요.</li>'}</ul></section>
  <section>${head('지금 챙길 것', ph ? `<a href="#army-plan">${ph.name} 계획</a>` : '')}${ph ? `<p class="quiet">${ph.note}</p>${phaseList(ph)}${left ? '' : '<p>모두 끝냈어요.</p>'}` : facts([['남은 학점', n(Calc.progress(list(), req(), true).left.total)], ['총 평점', g2(Calc.gpa(list()).general)], ['3품', `${Object.values(s.certs).filter(c => c.state === '취득').length} / 3`]])}</section></div>
  <section>${head('인생 타임라인', '<a href="#timeline">계획 바꾸기</a>')}${lane(p, s.goal)}</section>`;
};
const todoRow = x => `<li class="todo"><input type="checkbox" id="td-${esc(x.id)}" data-change="todo" data-id="${esc(x.id)}"${x.done ? ' checked' : ''}><label for="td-${esc(x.id)}">${esc(x.name)}${x.date ? `<span class="hint ${!x.done && x.date < now() ? 'warn' : ''}">${day(x.date)}, ${dday(x.date)}${x.repeat && x.repeat !== '안 함' ? ', ' + x.repeat : ''}</span>` : ''}${refName(x.ref) ? `<span class="hint">${esc(refName(x.ref))}</span>` : ''}</label>${editBtn(x)}</li>`;
const phaseList = ph => `<ul class="rows">${ph.tasks.map((k, i) => `<li class="todo"><input type="checkbox" id="ph-${ph.key}-${i}" data-change="phase" data-key="${ph.key}-${i}"${set().phase[`${ph.key}-${i}`] ? ' checked' : ''}><label for="ph-${ph.key}-${i}">${k}</label></li>`).join('')}</ul>`;
changes.phase = (d, t) => patchSettings({phase: {...set().phase, [d.key]: t.checked}});
acts.enlist = () => patchSettings({enlist: $('enlist').value});
function quickAdd(kind) { const v = $('quick').value.trim(); if (!v) return $('quick').focus(); $('quick').value = ''; saveItem(newId('i'), {kind, name: v, created: now()}); toast(kind === 'todo' ? '할 일에 넣었어요' : '메모에 넣었어요'); }
acts.quick = () => quickAdd('todo'); acts.quickMemo = () => quickAdd('memo');

views.timeline = () => {
  const s = set(), birth = s.birth, age = d => birth ? `, ${d.slice(0, 4) - birth}세` : '';
  const col = ex => { const p = life({exchange: ex}); return {p, html: `<section class="${s.exchange === ex ? 'chosen' : ''}">${head(ex ? '교환학생 감' : '교환학생 안 감', s.exchange === ex ? '<span class="tag">현재 계획</span>' : `<button type="button" data-act="set" data-key="exchange" data-value="${ex}">이 계획으로</button>`)}
    ${lane(p, s.goal)}${facts([!p.none && ['전역', fullDay(p.discharge)], [p.none ? '이번 또는 다음 학기' : '복학', termName(p.terms[0])], ex && ['교환학생', termName(p.exchangeTerm)], ex && ['교환학생 지원', `${p.apply.from.slice(0, 7).replace('-', '.')}~${p.apply.to.slice(0, 7).replace('-', '.')}${p.apply.sure ? '' : ' (확인 필요)'}`], ['졸업', Life.month(p.grad) + age(p.grad)], s.goal !== 'bachelor' && ['석사 졸업', Life.month(p.masterEnd)], ['입사', Life.when(p.start) + age(p.start)]])}${issues(p.issues)}</section>`}; };
  const a = col(false), b = col(true), d = Life.diff(a.p.start, b.p.start), pick = life(), saved = items('scenario');
  const seg = (label, key, os) => `<fieldset class="pick"><legend>${label}</legend>${os.map(([v, t]) => `<button type="button" data-act="set" data-key="${key}" data-value="${v}" aria-pressed="${String(s[key]) === String(v)}">${t}</button>`).join('')}</fieldset>`;
  return `<h1>${Life.when(pick.start)} 입사</h1><p class="quiet">${d === 0 ? '교환학생을 가도 입사 시기는 같아요.' : `교환학생을 가면 ${Math.round(d / 30.4)}개월 늦어져요.`}</p>
  <div class="two lanes">${a.html}${b.html}</div>
  <section><h2>조건 바꾸기</h2><div class="two" style="margin-top:16px"><div>${pick.none ? '' : seg('복학', 'returnTerm', backTerms(pick).map(t => [t, termName(t)]))}${seg('취업 경로', 'goal', [['master', '석사 후'], ['bachelor', '학사로']])}</div>
  <div>${seg('교환학생 학점', 'short', [['false', '계획대로 인정'], ['true', '부족해서 한 학기 추가']])}${seg('학석사연계 조기졸업', 'early', [['false', '안 함'], ['true', '한 학기 줄이기']])}</div></div>
  <div class="set">${pick.none ? `<label>이번 또는 다음 학기<select id="s-ret" data-change="setting" data-key="returnTerm">${opts([...new Set([...Life.termsFrom(nowTerm(), 6), s.returnTerm])].sort(), s.returnTerm, termName)}</select></label>` : `<label>입영일<input id="s-enlist" type="date" data-change="setting" data-key="enlist" value="${esc(s.enlist)}"></label><label>복무 개월<input id="s-months" type="number" min="1" max="36" data-change="months" value="${esc(s.months)}"></label>`}<label>태어난 해<input id="s-birth" type="number" min="1950" max="2020" data-change="setting" data-key="birth" value="${esc(s.birth || '')}"></label><label>교환학생 학기<select id="s-ex" data-change="setting" data-key="exchangeTerm">${opts([...new Set([...pick.terms, s.exchangeTerm])], s.exchangeTerm, termName)}</select></label></div>
  <p class="hint" style="margin-top:12px">가정: ${pick.none ? '' : `복무 ${n(s.months)}개월${pick.assumed ? ', 3월 15일 입영' : ''}, `}개강 3월 2일과 9월 1일, 석사 2년, 나이는 그해 연 나이.</p></section>
  <section>${head('저장한 계획', `<button type="button" data-act="keepPlan">지금 조건 저장</button>`)}${saved.length ? `<ul class="rows">${saved.map(x => { const p = life(x.values); return `<li class="course"><div><b>${esc(x.name)}</b><p class="hint">${Life.month(p.grad)} 졸업, ${Life.when(p.start)} 입사</p></div><span><button class="small" type="button" data-act="usePlan" data-id="${esc(x.id)}">불러오기</button>${editBtn(x)}</span></li>`; }).join('')}</ul>` : none('조건을 바꿔보고 마음에 드는 조합을 저장해 비교하세요.')}</section>`;
};
// 전역 뒤 첫 학기와, 전역 직전에 개강하는 학기
const backTerms = p => { let t = '2020-1'; while (Life.termStart(t) <= p.discharge) t = Life.nextTerm(t); const [y, h] = t.split('-'); return [...new Set([t, h === '1' ? `${y - 1}-2` : `${y}-1`, p.terms[0]])]; };
const planKeys = ['exchange', 'exchangeTerm', 'returnTerm', 'short', 'early', 'goal', 'enlist', 'months'];
acts.keepPlan = () => { const s = set(), values = Object.fromEntries(planKeys.map(k => [k, s[k]])); saveItem(newId('i'), {kind: 'scenario', created: now(), values, name: `${s.exchange ? '교환학생' : '교환 없이'}, ${termName(s.returnTerm)} 복학, ${s.goal === 'bachelor' ? '학사' : '석사'}`}); toast('저장됨'); };
acts.usePlan = d => { const old = Object.fromEntries(planKeys.map(k => [k, set()[k]])); patchSettings(S.items[d.id].values); toast('불러왔어요', () => patchSettings(old)); };
changes.months = (d, t) => patchSettings({months: Math.min(36, Math.max(1, Math.round(+t.value) || 18))});
