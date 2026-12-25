// 분야별 채용 규모 비교. 2026년 12월에 찾은 공개 자료이고, 회사가 모집 인원을 밝히지 않아 실제 채용 실적과 전망으로 대신한다
const HIRING = {
  semi: {trend: '크게 늘어남', out: '2026년 하반기 고용 +5.1% (약 8천 명)', bars: ['SK하이닉스 신규 채용', [['2018', 5020], ['2023', 739], ['2024', 942], ['2025', 3201]], 'https://www.fnnews.com/news/202606251817420875'],
    points: ['삼성은 5년간 6만 명 채용 계획이 있어요. 반도체만의 숫자는 아니에요.', '반도체 기술인력은 11만 8,721명으로 1년 새 4.3% 늘었어요.'], care: '경기를 많이 타요. SK하이닉스는 2018년 5,020명에서 2023년 739명까지 줄었어요.',
    src: [['SK하이닉스 과거 채용', 'https://news.nate.com/view/20260730n16765'], ['삼성 채용 계획', 'https://m.seoul.co.kr/news/2026/02/20/20260220029002'], ['산업기술인력 조사', 'https://www.fnnews.com/news/202512310601151018']]},
  pack: {trend: '늘어나는 쪽', out: '반도체에 포함 (따로 집계 안 됨)', points: ['패키징만 따로 센 채용 인원은 찾지 못했어요.', 'SK하이닉스가 청주에 패키징 공장(P&T7)을 짓고 있고, 신입 공고에도 양산기술(P&T) 직무가 있어요.'], care: '삼성전자와 SK하이닉스 안의 자리와 앰코 같은 후공정 회사의 자리는 처우와 일이 달라요.',
    src: [['SK그룹 인력 계획', 'https://m.seoul.co.kr/news/2026/02/20/20260220029002'], ['SK하이닉스 공고', 'https://www.skcareers.com/Recruit/Detail/R260523']]},
  battery: {trend: '크게 줄어듦', out: '2032년까지 연 7% 증가 (2022년 조사 기준 전망)', bars: ['배터리 3사 신규 채용 (해외 포함)', [['2022', 28956], ['2024', 10378]], 'https://www.ceoscoredaily.com/page/view/2025071715594174438'],
    points: ['2026년 상반기 직원 수는 LG에너지솔루션이 293명 늘고 삼성SDI가 566명 줄었어요.', '최근 수시채용은 석·박사와 경력직에 몰려 있다는 분석이 있어요.'], care: '장기 전망은 업황이 나빠지기 전 조사라 그대로 믿기 어려워요. 입사할 때의 업황이 중요해요.',
    src: [['직원 수 변화', 'https://www.greened.kr/news/articleView.html?idxno=354801'], ['석·박사 위주 채용', 'https://www.ceoscoredaily.com/page/view/2025071715594174438'], ['2032년 전망', 'https://www.etoday.co.kr/news/view/2361381']]},
  display: {trend: '줄어듦', out: '2026년 하반기 고용 -0.1% (전자 포함)', bars: ['디스플레이 업계 전체 (2024년)', [['채용', 2372], ['퇴사', 5401]], 'https://zdnet.co.kr/view/?no=20250729160322'],
    points: ['2031년에 차세대 디스플레이 인력 5만 9,813명이 필요하다는 전망이 있어요.', '패널·모듈 생산기술과 장비 연구개발 수요가 큰 편이에요.'], care: '필요 인력 전망과 실제 채용이 반대로 가고 있어요.', src: []},
  metal: {trend: '꾸준함', out: '2026년 하반기 철강 고용 -0.3%', bars: ['포스코 신규 채용', [['2022', 1669], ['2023', 1511], ['2024', 1535], ['2025', 1692]], 'https://sustainability.posco.com/S91/S91F10/eng/cmspage.do?mmcd=2682093510005397'],
    points: ['2025년 포스코 채용 가운데 30세 미만은 964명이에요. 생산직도 들어 있어요.', '신금속소재 인력은 2032년까지 연 3.4% 늘어난다는 전망이 있어요.'], care: '포항과 광양 근무가 많아요. 포스코그룹 2026년 하반기 대졸 공채는 6개 회사를 합쳐 세 자릿수였어요.',
    src: [['포스코그룹 공채', 'https://www.mt.co.kr/industry/2026/09/03/2026090315282814470'], ['신금속 전망', 'https://www.etoday.co.kr/news/view/2361381']]},
  chem: {trend: '크게 줄어듦', out: '2026년 하반기 석유·화학 고용 -0.6%', bars: ['LG화학 신규 채용 (해외 포함)', [['2022', 2651], ['2024', 711], ['2025', 613]], 'https://www.sisajournal-e.com/news/articleView.html?idxno=422184'],
    points: ['LG화학의 2024년 국내 채용은 178명이었어요.', '석유화학은 줄지만 반도체용 접착제, 유리기판 같은 전자소재에는 투자를 늘리고 있어요.'], care: '석유화학 회사의 숫자예요. 전자소재 전문 회사의 자료는 따로 찾지 못했어요.',
    src: [['국내 채용', 'https://biz.newdaily.co.kr/site/data/html/2025/07/04/2025070400243.html']]},
  data: {trend: '따로 집계 안 됨', out: '확인된 전망 없음', points: ['기업 연구인력 가운데 AI 분야가 1,394명 부족하다는 조사가 있어요. 재료 분야만의 숫자는 아니에요.', '재료 데이터 자리는 보통 위 회사들의 공정·품질·연구 직무 안에 있어요.'], care: '이것 하나로 지원하기보다 다른 분야에 더하는 강점으로 보는 게 안전해요.',
    src: [['기업 연구인력 조사', 'https://m.etnews.com/20251229000123']]},
};
views.hiring = () => {
  const s = set(), p = life(), name = k => Data.tracks[k].name, num = v => v.toLocaleString('ko-KR');
  const card = ([k, h]) => { const max = h.bars ? Math.max(...h.bars[1].map(x => x[1])) : 0; return `<section class="${k === s.track ? 'chosen' : ''}">${head(name(k), `<span class="tag">${h.trend}</span>`)}
    ${h.bars ? `<p class="hint">${h.bars[0]}, ${link(h.bars[2], '출처')}</p><div class="bars hire">${h.bars[1].map(([a, v]) => `<div class="bar"><span>${/^\d+$/.test(a) ? a + '년' : a}</span><div class="t"><i class="c0" style="width:${v / max * 100}%"></i></div><span>${num(v)}명</span></div>`).join('')}</div>` : ''}
    <ul class="plain">${h.points.map(x => `<li>${x}</li>`).join('')}</ul><p><b>주의할 점</b> ${h.care}</p>${h.src.length ? `<p class="hint">출처: ${h.src.map(([t, u]) => link(u, t)).join(', ')}</p>` : ''}</section>`; };
  return `<h1>최근 채용이 가장 크게 늘어난 건 반도체예요</h1><p class="quiet">회사들은 분야별 모집 인원(T/O)을 거의 공개하지 않아요. 그래서 실제 신규 채용과 고용 전망으로 비교했어요.</p>
  <div class="scroll" style="margin-top:20px"><table class="cmp fit"><thead><tr><th>분야</th><th>최근 채용</th><th>전망</th><th>공개된 채용 인원</th></tr></thead><tbody>${Object.entries(HIRING).map(([k, h]) => `<tr><td><b>${name(k)}</b></td><td class="${/줄어/.test(h.trend) ? 'warn' : ''}">${h.trend}</td><td>${h.out}</td><td>${h.bars ? `${h.bars[0].replace(' 신규 채용', '')}<br>${h.bars[1].slice(-2).map(([a, v]) => `${a} ${num(v)}명`).join(', ')}` : '없음'}</td></tr>`).join('')}</tbody></table></div>
  <p class="hint" style="margin-top:12px">회사마다 해외·경력·생산직 포함 범위가 달라서 분야끼리 인원을 바로 비교하면 안 돼요. 같은 회사의 변화만 보세요. 하반기 전망은 ${link('https://eiec.kdi.re.kr/policy/materialView.do?num=285542', '한국고용정보원 2026년 8월 발표')}예요.</p>
  <section>${head('나에게는 어떤 뜻일까')}<p>지금 계획으로는 학사 ${p.work.slice(0, 4)}년, 석사 ${p.workMaster.slice(0, 4)}년 입사예요. 그때까지 채용 상황은 한 번 이상 바뀔 수 있어요.</p><ul class="plain"><li>반도체와 패키징을 중심에 두면 지원할 자리가 가장 넓어요.</li><li>통계, 분석, 공정 과목은 어느 분야로 바꿔도 쓸 수 있어요.</li><li>배터리와 디스플레이는 관심이 있으면 열어두고, 졸업이 가까워지면 채용이 살아났는지 보고 정하세요.</li></ul><p class="hint">자료를 보고 정리한 의견이에요.</p></section>
  <div class="two">${Object.entries(HIRING).map(card).join('')}</div><p class="hint" style="margin-top:24px">2026년 12월에 찾은 자료예요. 자동으로 바뀌지 않으니 졸업 전에 다시 확인하세요.</p>`;
};
