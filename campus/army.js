// 복무, 기간별 계획, 적금
views.army = () => {
  const s = set(), p = life(), t = now(), total = Life.diff(p.enlist, p.discharge) + 1, gone = Math.min(total, Math.max(0, Life.diff(p.enlist, t))), pct = Math.floor(gone / total * 1000) / 10, rk = Life.ranks(p.enlist, p.months);
  const lv = items('leave').sort(by('date')), used = lv.filter(x => x.used).reduce((a, x) => a + (+x.days || 0), 0), all = lv.reduce((a, x) => a + (+x.days || 0), 0);
  const before = t < p.enlist;
  return `<div class="top"><div><h1>${before ? '입대까지' : gone >= total ? '전역했어요' : '전역까지'}</h1><p class="big">${before ? Life.diff(t, p.enlist) : Math.max(0, total - gone)}<small>일</small></p></div>
  ${facts([['입영', p.assumed ? '3월 중 (15일로 계산)' : fullDay(p.enlist)], ['전역', fullDay(p.discharge)], ['지나온 날', `${gone} / ${total}일`], ['진행', `${pct}%`]])}</div>
  <div class="strip ranks" role="img" aria-label="복무 ${pct}% 진행">${rk.map((r, i) => `<i style="flex:${Life.diff(r.from, r.to) + 1}"><u class="c0" style="width:${Math.min(100, Math.max(0, Life.diff(r.from, t) / (Life.diff(r.from, r.to) + 1) * 100))}%"></u></i>`).join('')}</div>
  <ul class="k four">${rk.map(r => `<li><span>${r.name}</span><span class="hint">${r.from.slice(2, 7).replace('-', '.')}부터</span></li>`).join('')}</ul><p class="hint" style="margin-top:12px">계급은 이병 2, 일병 6, 상병 6개월로 계산했어요. 실제 진급일은 달라질 수 있어요.</p>
  ${p.assumed ? `<section><form class="inline" data-submit="enlist"><label for="enlist">입영일이 나오면 넣어주세요<input id="enlist" type="date" required></label><button class="primary">저장</button></form></section>` : ''}
  <section>${head('휴가', addBtn('leave', '휴가 추가'), `모은 ${n(all)}일 중 ${n(used)}일을 썼고 ${n(all - used)}일 남았어요.`)}${lv.length ? `<ul class="rows">${lv.map(x => `<li class="course"><div><b>${esc(x.name)}</b><p class="hint">${n(x.days || 0)}일${x.date ? ', ' + fullDay(x.date) : ''}${x.used ? ', 다녀옴' : ''}</p></div>${editBtn(x)}</li>`).join('')}</ul>` : ''}</section>
  <p class="hint" style="margin-top:24px">${SAFE}</p>`;
};
views['army-plan'] = () => {
  const p = life(), t = now(), st = Life.stage(p, t), rk = Life.ranks(p.enlist, p.months), ri = rk.findIndex(r => t >= r.from && t <= r.to), cur = st === 'army' ? 'r' + ri : st;
  const gs = items('goal'), act = gs.filter(g => g.active), wk = Life.weekOf(t);
  const range = ph => ph.key === 'before' ? `${p.enlist.slice(0, 7).replace('-', '.')}까지` : ph.key === 'gap' ? `${p.discharge.slice(0, 7).replace('-', '.')}부터 ${Life.termStart(p.terms[0]).slice(0, 7).replace('-', '.')}까지` : (r => r ? `${r.from.slice(0, 7).replace('-', '.')}부터 ${r.to.slice(0, 7).replace('-', '.')}까지` : '')(rk[+ph.key[1]]);
  const goal = g => { const log = g.log || {}, weeks = Object.values(log), v = log[wk]; return `<li><div class="course"><div><b>${esc(g.name)}</b>${g.active ? ' <span class="tag">집중</span>' : ''}<p class="hint">${g.date ? fullDay(g.date) + '까지. ' : ''}${weeks.filter(x => x === 'done').length}주 했고 ${weeks.filter(x => x === 'rest').length}주 쉬었어요</p>${g.memo ? `<p>${esc(g.memo)}</p>` : ''}</div>${editBtn(g)}</div>${g.active ? `<div class="row"><button type="button" data-act="week" data-id="${esc(g.id)}" data-v="done" aria-pressed="${v === 'done'}">이번 주 했음</button><button type="button" data-act="week" data-id="${esc(g.id)}" data-v="rest" aria-pressed="${v === 'rest'}">훈련·근무로 쉼</button></div>` : ''}</li>`; };
  return `<h1>기간별 계획</h1><p class="quiet">쉬어간 주는 실패가 아니에요. 목표일이 일주일 뒤로 밀릴 뿐이에요.</p>
  <section>${head('복무 중 목표', addBtn('goal', '목표 추가'), '한 번에 집중하는 목표는 2개까지가 좋아요.')}${act.length > 2 ? issues([`집중하는 목표가 ${act.length}개예요. 2개로 줄여보세요`]) : ''}${gs.length ? `<ul class="rows">${gs.sort((a, b) => !!b.active - !!a.active || by('date')(a, b)).map(goal).join('')}</ul>` : none('예: 전역 전까지 TOEFL 80, Python으로 공정 데이터 분석 하나')}</section>
  <div class="two">${PHASES.map(ph => `<section class="${ph.key === cur ? 'chosen' : ''}">${head(ph.name, ph.key === cur ? '<span class="tag">지금</span>' : '', range(ph))}<p>${ph.note}</p>${phaseList(ph)}</section>`).join('')}</div>`;
};
acts.week = d => {
  const g = S.items[d.id], wk = Life.weekOf(now()), log = {...g.log}, was = log[wk]; if (was === d.v) delete log[wk]; else log[wk] = d.v;
  const shift = (log[wk] === 'rest' ? 7 : 0) - (was === 'rest' ? 7 : 0);
  patchItem(d.id, {log, date: g.date && shift ? Life.addDays(g.date, shift) : g.date || ''});
};
views.savings = () => {
  const s = set(), r = Life.savings(+s.monthly || 0, +s.payMonths || 0, +s.rate || 0), use = items('budget').filter(x => x.area === '전역 후' && x.flow !== '들어오는 돈'), sum = use.reduce((a, x) => a + (+x.amount || 0), 0), left = r.total - sum;
  const f = (id, label, max, step = 1) => `<label>${label}<input id="s-${id}" type="number" min="0" max="${max}" step="${step}" data-change="setting" data-key="${id}" value="${esc(s[id])}"></label>`;
  return `<div class="top"><div><h1>전역할 때 받을 돈</h1><p class="big">${Math.round(r.total).toLocaleString('ko-KR')}<small>만 원</small></p></div>${facts([['내가 넣은 돈', won(r.own)], ['정부 매칭 (100%)', won(r.bonus)], ['은행 이자 어림', s.rate ? won(r.interest) : '금리를 넣으면 계산해요']])}</div>
  <section class="set">${f('monthly', '한 달에 넣을 돈 (만 원)', 55)}${f('payMonths', '넣을 개월 수', 36)}${f('rate', '은행 금리 (%)', 20, 0.1)}</section>${s.monthly > 55 ? issues(['한 달 한도는 55만 원으로 알려져 있어요']) : ''}
  <p class="hint" style="margin-top:12px">2026년 12월에 확인한 한도 55만 원과 매칭 100% 기준이에요. 가입할 때 ${link('https://www.mnd.go.kr/mnd/288/subview.do', '국방부 안내')}를 다시 확인하세요. 중간에 해지하면 매칭을 받을 수 없어요.</p>
  <section>${head('어디에 쓸까', `<button type="button" data-act="add" data-kind="budget" data-preset="${esc(JSON.stringify({area: '전역 후', flow: '나가는 돈'}))}">항목 추가</button>`)}${use.length ? budgetRows(use) : none('교환학생, 등록금, 비상금으로 나눠보세요.')}${facts([[left >= 0 ? '아직 정하지 않은 돈' : '넘친 돈', won(Math.abs(left)), left < 0 ? 'warn' : '']])}</section>`;
};
