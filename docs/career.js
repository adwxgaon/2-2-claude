// 학사와 석사 비교, 분야, 채용공고, 대학원, 경험
views.compare = () => {
  const s = set(), m = s.money || {}, b = life({goal: 'bachelor'}), v = k => m[k] === '' || m[k] == null ? null : +m[k], age = d => s.birth ? `, ${d.slice(0, 4) - s.birth}세` : '';
  const inp = (k, label) => `<label>${label}<input id="m-${k}" type="number" min="0" step="any" inputmode="decimal" data-change="money" data-key="${k}" value="${esc(m[k] ?? '')}" placeholder="입력 필요"></label>`;
  const cost = v('tuition') == null || v('living') == null || v('stipend') == null ? null : (v('tuition') + v('living') * 12 - v('stipend') * 12) * 2;
  const miss = v('payB') == null ? null : v('payB') * 2, gap = v('payB') == null || v('payM') == null ? null : v('payM') - v('payB'), back = cost != null && miss != null && gap > 0 ? (cost + miss) / gap : null;
  const w = x => x == null ? '<span class="quiet">입력 필요</span>' : won(x);
  const tr = Data.tracks[s.track] || Data.tracks.none, fi = FIELDS[s.track];
  return `<h1>학사 ${b.work.slice(0, 4)}년, 석사 ${b.workMaster.slice(0, 4)}년</h1><p class="quiet">지금 계획대로 졸업했을 때 입사하는 해예요.</p>
  <div class="two"><section>${head('학사로 취업')}${facts([['졸업', Life.month(b.grad)], ['입사', Life.when(b.work) + age(b.work)], ['준비할 것', '인턴, 현장실습, 자격증, 양산·품질 이해']])}<p>2년 먼저 경력과 소득이 시작돼요. 연구개발 직무는 지원할 수 있는 폭이 좁을 수 있어요.</p></section>
  <section>${head('석사 후 취업')}${facts([['석사 졸업', Life.month(b.masterEnd)], ['입사', Life.when(b.workMaster) + age(b.workMaster)], ['준비할 것', '학부연구생, 평점, 연구실 연락']])}<p>전공을 깊게 살려 연구개발에 지원하기 좋아요. 연구실과 주제에 따라 갈 수 있는 회사가 달라져요.</p></section></div>
  <section>${head('돈으로 비교', '', '모두 만 원 단위예요. 공고와 연구실에서 확인한 값을 넣으세요.')}<div class="set">${inp('payB', '학사 첫 연봉')}${inp('payM', '석사 첫 연봉')}${inp('tuition', '대학원 1년 등록금')}${inp('living', '한 달 생활비')}${inp('stipend', '한 달 인건비·장학금')}</div>
  ${facts([['석사 2년 동안 드는 돈', w(cost)], ['그동안 받지 못하는 학사 연봉', w(miss)], ['연봉 차이 (1년)', w(gap)], ['차이로 메우는 데 걸리는 시간', back == null ? (gap != null && gap <= 0 ? '연봉만으로는 메워지지 않아요' : '<span class="quiet">입력 필요</span>') : `약 ${back.toFixed(1)}년`]])}<p class="hint" style="margin-top:12px">세금, 성과급, 승진, 석사 경력 인정은 빠져 있어요. 결정에 참고만 하세요.</p></section>
  <section>${head(fi ? `${tr.name}에서는` : '분야에 따라 달라요', '<a href="#fields">분야 찾기</a>')}<p>${fi ? fi.degree : '반도체·배터리 소재 개발은 석사 지원자가 많고, 양산기술과 품질은 학사도 많이 지원해요. 분야를 고르면 자세히 보여드려요.'}</p><p class="hint">일반적인 경향이에요. 실제 자격은 공고에서 확인하세요.</p></section>`;
};
changes.money = (d, t) => patchSettings({money: {...set().money, [d.key]: t.value === '' ? '' : Math.max(0, +t.value)}});

views.fields = () => {
  const s = set(), L = list(), logs = items('interest').sort(by('date', -1)), has = nm => L.find(c => c.name === nm), key = FIELDS[s.track] ? s.track : 'semi', f = FIELDS[key], tr = Data.tracks[key];
  const score = Object.keys(FIELDS).map(k => { const x = logs.filter(l => l.track === k); return {k, c: x.length, v: x.length ? x.reduce((a, l) => a + (+l.like || 0) + (+l.good || 0) + (l.again ? 2 : 0), 0) / x.length : 0}; }).filter(x => x.c).sort((a, b) => b.v - a.v);
  const chip = nm => { const c = has(nm); return `<li class="course"><span>${nm}</span><span class="hint">${c ? (c.status === 'plan' ? '계획에 있음' : `들음${c.grade ? ', ' + esc(c.grade) : ''}`) : '아직'}</span></li>`; };
  const p = life(), y1 = p.terms[0], y2 = p.terms[1];
  return `<h1>${s.track === 'none' ? '어느 분야가 맞을까' : tr.name}</h1><fieldset class="pick" style="margin-top:16px"><legend class="sr">분야</legend>${Object.keys(FIELDS).map(k => `<button type="button" data-track="${k}" aria-pressed="${k === s.track}">${Data.tracks[k].name}</button>`).join('')}</fieldset>
  ${s.track === 'none' ? '<p class="quiet">아직 고르지 않아서 반도체를 예로 보여드려요. 누르면 추천 과목에도 반영돼요.</p>' : ''}
  <div class="two"><section>${head('하는 일')}${facts([['직무', f.jobs.join(', ')], ['필요한 역량', f.need.join('<br>')], ['대표 기업', f.firms.map(x => FIRM_LINKS[x] ? link(FIRM_LINKS[x], x) : x).join(', ')]])}<p style="margin-top:12px">${f.degree}</p></section>
  <section>${head('연결되는 과목', '<a href="#courses">담으러 가기</a>')}<ul class="rows tight">${[...tr.core, ...tr.deep, ...tr.first.map(k => Data.other[k].name)].map(chip).join('')}</ul></section></div>
  <section>${head('내 기록으로 본 순위', addBtn('interest', '흥미 기록'), '과목이나 활동이 끝날 때마다 재미와 잘함을 적으면 방향이 보여요.')}${score.length ? `<div class="bars">${score.map(x => `<div class="bar"><span>${Data.tracks[x.k].name}</span><div class="t"><i class="c0" style="width:${x.v / 12 * 100}%"></i></div><span>${x.v.toFixed(1)}점 <span class="hint">${x.c}건</span></span></div>`).join('')}</div>` : ''}${logs.length ? `<ul class="rows" style="margin-top:20px">${logs.map(x => `<li class="course"><div><b>${esc(x.name)}</b><p class="hint">${Data.tracks[x.track]?.name || ''}, 재미 ${esc(x.like || '-')}, 잘함 ${esc(x.good || '-')}${x.again ? ', 더 하고 싶음' : ''}</p>${x.memo ? `<p>${esc(x.memo)}</p>` : ''}</div>${editBtn(x)}</li>`).join('')}</ul>` : ''}</section>
  <section>${head('정하는 시점')}${facts([[`${termName(y1)} 끝`, '후보를 2개로 줄이기'], [`${termName(y2)} 끝`, '하나로 정하고 학사·석사 결정하기']])}</section>`;
};

function jobGaps(j) {
  const r = [], g = Calc.gpa(list()).general, p = life(), at = j.start || '';
  if (j.gpa) r.push(g >= j.gpa ? [`평점 ${g2(+j.gpa)} 이상`, `충족 (${g2(g)})`] : [`평점 ${g2(+j.gpa)} 이상`, `${g2(j.gpa - g)} 부족`, 1]);
  if (at) {
    const deg = j.degree === '석사' ? p.masterEnd : p.grad;
    if (j.degree !== '명시 없음') r.push([`${j.degree} 학위`, deg <= at ? '입사 전에 취득' : `${Life.month(deg)} 취득 예정`, deg > at]);
    if (j.army) r.push(p.none ? ['병역', '해당 없음 또는 마침'] : ['병역', p.discharge < at ? '입사 전에 전역' : `${fullDay(p.discharge)} 전역`, p.discharge >= at]);
  } else if (j.army) r.push(['병역', '입사일을 넣으면 확인해요']);
  if (j.lang) { const c = items('cert').filter(x => x.type === '어학 (2년)' && x.state === '취득' && (!certUntil(x) || certUntil(x) >= (j.date || now()))); r.push([`어학: ${esc(j.lang)}`, c.length ? c.map(x => `${esc(x.name)} ${esc(x.score)}`).join(', ') : '유효한 점수 없음', !c.length]); }
  return r;
}
views.jobs = () => {
  const js = items('job').sort((a, b) => (a.state === '참고용') - (b.state === '참고용') || by('date')(a, b)), t = now(), p = life();
  return `<div class="head"><h1>채용공고</h1>${addBtn('job', '공고 추가')}</div><p class="quiet">내 졸업 시기, 평점, 어학과 비교해서 부족한 것을 보여줘요.</p>
  <ul class="rows">${js.map(j => { const g = jobGaps(j), late = j.date && j.date < t; return `<li><div class="course"><div><h3>${esc(j.name)}${j.role ? ', ' + esc(j.role) : ''}</h3><p class="hint">${esc(j.state)}${j.date ? `. ${fullDay(j.date)} ${late ? '마감됨' : '마감, ' + dday(j.date)}` : ''}${j.checked ? `. ${day(j.checked)} 확인` : ''} ${link(j.url, '원문')}</p></div>${editBtn(j)}</div>${g.length ? facts(g.map(x => [x[0], x[1], x[2] ? 'warn' : ''])) : ''}${j.plus ? `<p style="margin-top:8px">${esc(j.plus)}</p>` : ''}</li>`; }).join('') || `<li class="quiet">관심 있는 공고를 넣어보세요. 지금 지원하지 않아도 어떤 조건을 보는지 알 수 있어요.</li>`}</ul>
  <section>${head('내가 지원할 때')}${facts([['학사로 지원', `${+p.grad.slice(0, 4) - (p.grad.slice(5, 7) === '02' ? 1 : 0)}년 하반기 공고부터`], ['석사로 지원', `${+p.masterEnd.slice(0, 4) - (p.masterEnd.slice(5, 7) === '02' ? 1 : 0)}년 하반기 공고부터`]])}<p class="hint" style="margin-top:12px">SK하이닉스의 2026년 하반기 일정(8월 접수, 다음 해 1월 입사)을 기준으로 한 어림이에요. 회사마다 달라요.</p><p>${['삼성전자', 'SK하이닉스', 'LG에너지솔루션', '포스코', '현대자동차'].map(x => link(FIRM_LINKS[x], x)).join(', ')}</p></section>`;
};
views.labs = () => {
  const ls = items('lab').sort((a, b) => (a.state === '제외') - (b.state === '제외') || by('date')(a, b)), p = life(), g = Calc.gpa(list()), last = p.terms.at(-1);
  return `<div class="head"><h1>대학원 준비</h1>${addBtn('lab', '연구실 추가')}</div><p class="quiet">${Life.month(p.work)} 입학을 기준으로 봐요.</p>
  <ul class="rows">${ls.map(l => `<li><div class="course"><div><h3>${esc(l.name)}</h3><p class="hint">${esc(l.state)}${l.school ? ', ' + esc(l.school) : ''}${l.date ? `, ${day(l.date)} 연락` : ''} ${link(l.url)}</p></div>${editBtn(l)}</div>${facts([l.paper && ['최근 논문', esc(l.paper)], l.after && ['졸업생 진로', esc(l.after)], l.support && ['지원', esc(l.support)]])}${l.memo ? `<p>${esc(l.memo)}</p>` : ''}</li>`).join('') || '<li class="quiet">관심 있는 연구실을 넣고, 논문을 읽은 뒤 연락하세요.</li>'}</ul>
  <div class="two"><section>${head('준비 순서')}${facts([[termName(p.terms[0]), '연구실 5곳 살펴보고 논문 읽기'], [termName(p.terms[1]), '학부연구생이나 공학연구프로젝트'], ['입학 1년 전', '교수 면담과 진학 상담'], [termName(last), '대학원 원서와 추천서']])}</section>
  <section>${head('학석사연계과정')}${facts([['조기졸업 기준', '평점 3.5 이상'], ['지금 평점', g2(g.general), g.general < 3.5 ? 'warn' : ''], ['줄어드는 기간', '한 학기']])}<p class="hint" style="margin-top:12px">2027년 1학기 신청 기간은 11월 30일~12월 11일이었어요(정보통신대학 공지). 학과 기준은 따로 확인하세요.</p></section></div>
  <section>${head('면담 때 물어볼 것')}<ul class="plain"><li>졸업생이 주로 가는 회사와 직무</li><li>등록금 지원과 한 달 인건비</li><li>석사 2년 안에 졸업하는 비율</li><li>기업 과제 비중과 내가 맡을 주제</li><li>출퇴근 시간과 학회 참가</li></ul></section>`;
};
views.experience = () => {
  const es = items('exp').sort(by('when', -1));
  return `<div class="head"><h1>경험 정리</h1>${addBtn('exp', '경험 추가')}</div><p class="quiet">팀 과제, 실험, 군 생활을 한 번만 정리해두면 자소서와 면접에 다시 쓸 수 있어요.</p><ul class="rows">${es.map(x => { const miss = [['situation', '상황'], ['did', '내가 한 일'], ['result', '결과'], ['learned', '배운 점']].filter(([k]) => !x[k]).map(a => a[1]); return `<li><div class="course"><div><h3>${esc(x.name)}</h3><p class="hint">${esc(x.when)}${x.tags ? ', ' + esc(x.tags) : ''}</p></div><span><button class="small" type="button" data-act="copyExp" data-id="${esc(x.id)}">복사</button>${editBtn(x)}</span></div>${facts([x.situation && ['상황', esc(x.situation)], x.did && ['한 일', esc(x.did)], x.result && ['결과', esc(x.result)], x.learned && ['배운 점', esc(x.learned)]])}${miss.length ? `<p class="hint">더 적을 것: ${miss.join(', ')}</p>` : ''}</li>`; }).join('') || '<li class="quiet">최근에 끝낸 팀 프로젝트부터 적어보세요. 기억이 남아 있을 때가 가장 쉬워요.</li>'}</ul>`;
};
acts.copyExp = async d => { const x = S.items[d.id]; try { await navigator.clipboard.writeText([x.name, x.when, `상황: ${x.situation || ''}`, `한 일: ${x.did || ''}`, `결과: ${x.result || ''}`, `배운 점: ${x.learned || ''}`].join('\n')); toast('복사했어요'); } catch { toast('복사하지 못했어요'); } };
