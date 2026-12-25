// 처음 설정과 사용법
const DEPTS = {same: '성균관대 신소재공학부', skku: '성균관대 다른 학과', other: '다른 학교'};
const isNew = () => !S.settings.setup && !Object.keys(S.courses).length && !Object.keys(S.items).length;
const nowTerm = () => { const [y, m] = now().split('-').map(Number); return m < 3 ? `${y}-1` : m < 9 ? (m < 7 ? `${y}-1` : `${y}-2`) : m === 12 && +now().slice(8) > 21 ? `${y + 1}-1` : `${y}-2`; };
const deptNote = t => {
  const d = set().dept; if (d === 'same') return '';
  if (['graduation', 'courses', 'plan', 'fields'].includes(t)) return `<p class="note">${t === 'graduation' ? '기준 학점이 신소재공학부 값으로 들어 있어요. 맨 아래 "기준 학점 고치기"에서 네 학과 기준으로 바꿔주세요.' : '추천 과목과 설명은 성균관대 신소재공학부 기준이라 네 학과와 다를 수 있어요.'}</p>`;
  return d === 'other' && ['retake', 'exchange'].includes(t) ? '<p class="note">성균관대 규정으로 계산해요. 재수강 상한과 교환학생 일정은 네 학교 규정을 확인하세요.</p>' : '';
};
views.start = () => {
  const s = set(), fresh = !S.settings.setup, first = nowTerm(), y = +now().slice(0, 4), ts = Life.termsFrom(first, 10), none = S.draftService ? S.draftService === 'none' : !fresh && s.service === 'none';
  return `<h1>처음 설정</h1><p class="quiet">네 상황에 맞게 졸업과 입사 시기를 계산해요. 나중에 언제든 바꿀 수 있어요.</p>
  <form class="login" data-submit="setup"><label>학과<select id="u-dept">${Object.entries(DEPTS).map(([k, t]) => `<option value="${k}"${!fresh && s.dept === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
  <label>입학한 해<input id="u-year" type="number" min="2010" max="${y + 1}" required inputmode="numeric" value="${fresh || !s.entered ? '' : esc(s.entered.slice(0, 4))}"></label>
  <label>군 복무<select id="u-service" data-change="service"><option value="none">해당 없음, 또는 이미 마침</option><option value="plan"${none ? '' : ' selected'}>갈 예정이거나 복무 중</option></select></label>
  <div class="login" id="u-army"${none ? ' hidden' : ''} style="margin:0"><label>입영일 (모르면 예상하는 날)<input id="u-enlist" type="date"${none ? '' : ' required'} value="${fresh ? '' : esc(s.enlist)}"></label><label>복무 개월<input id="u-months" type="number" min="1" max="36" value="${fresh ? 18 : esc(s.months)}"></label></div>
  <label><span id="u-dl">${none ? '지금까지 마친 정규 학기 수' : '입대 전까지 마치는 정규 학기 수'}</span><input id="u-done" type="number" min="0" max="7" required inputmode="numeric" value="${fresh ? '' : esc(s.doneTerms)}"></label>
  <label><span id="u-tl">${none ? '지금 다니거나 다음에 다닐 학기' : '복학할 학기'}</span><select id="u-term">${opts([...new Set([...ts, ...(fresh ? [] : [s.returnTerm])])].sort(), fresh ? first : s.returnTerm, termName)}</select></label>
  <p class="warn" id="u-msg" role="status"></p><button class="primary">저장하고 성적 넣기</button></form>
  ${isNew() ? '<p style="margin-top:24px">쓰던 기록이 있으면 <button type="button" class="text" data-act="openBackup">백업 파일 불러오기</button></p>' : ''}<p><a href="#guide">사용법 먼저 보기</a></p>`;
};
changes.service = (d, t) => {
  const none = t.value === 'none'; S.draftService = t.value; $('u-army').hidden = none; $('u-enlist').required = !none;
  $('u-dl').textContent = none ? '지금까지 마친 정규 학기 수' : '입대 전까지 마치는 정규 학기 수'; $('u-tl').textContent = none ? '지금 다니거나 다음에 다닐 학기' : '복학할 학기';
};
acts.setup = () => {
  const service = $('u-service').value, enlist = service === 'none' ? '' : $('u-enlist').value, months = Math.round(+$('u-months').value) || 18, returnTerm = $('u-term').value;
  if (service === 'plan' && Life.termEnd(returnTerm) <= Life.discharge(enlist, months)) { $('u-msg').textContent = `${fullDay(Life.discharge(enlist, months))}에 전역하니 그 뒤 학기를 골라 주세요.`; return; }
  const doneTerms = Math.round(+$('u-done').value), terms = Life.termsFrom(returnTerm, 8 - doneTerms);
  S.draftService = null; toast('저장됨');
  patchSettings({setup: true, dept: $('u-dept').value, entered: $('u-year').value + '-03-02', service, enlist, months, doneTerms, returnTerm, goal: set().goal === 'none' ? 'bachelor' : set().goal, exchangeTerm: terms[Math.min(1, terms.length - 1)]});
  location.hash = 'grades';
};
acts.openBackup = () => $('menu-backup').click();
// AI에게 성적표를 백업 파일 형식으로 바꿔 달라고 하는 글. 형식은 main.js의 validBackup과 맞아야 한다
const JSON_PROMPT = `아래 성적표를 JSON으로 바꿔줘. 설명 없이 JSON만 출력해.

형식:
{
  "version": 2,
  "courses": {
    "s01": {"name": "미적분학1", "credits": 3, "grade": "A+", "cat": "기반", "term": "2025-1", "intl": false, "status": "done"},
    "s02": {"name": "영어쓰기", "credits": 2, "grade": "P", "cat": "교양기타", "term": "2025-1", "intl": true, "status": "done"}
  }
}

규칙:
- 과목마다 s01, s02, s03처럼 번호를 겹치지 않게 붙여.
- credits는 학점이고 숫자로 써.
- grade는 A+, A, B+, B, C+, C, D+, D, F, P 중 하나야. A0는 A로 써.
- term은 2025-1, 2025-2, 2025-여름, 2025-겨울처럼 써.
- intl은 국제어 수업이면 true, 아니면 false야.
- 재수강한 과목은 마지막 성적만 넣어.
- cat은 아래 중 하나만 그대로 써.
  전공코어 / 실험실습 / 전공심화
  기반 (미적분학, 일반물리학 같은 인문사회·자연과학 기반)
  사회/역사
  교양기타 (글쓰기, 영어, 성균논어 같은 그 밖의 교양)
  DS (컴퓨터, 데이터 과목)
  일반선택
  비전공 (다른 학과 전공)
- 성적표에서 확실하지 않은 값은 추측하지 말고 나에게 물어봐.

성적표:
`;
acts.copyPrompt = async () => { try { await navigator.clipboard.writeText(JSON_PROMPT); toast('복사했어요'); } catch { getSelection().selectAllChildren($('prompt')); toast('글을 선택했어요. 직접 복사해 주세요'); } };
views.guide = () => {
  const row = (a, b) => `<tr><td><b>${a}</b></td><td>${b}</td></tr>`;
  return `<h1>성적 넣는 방법</h1><p class="quiet">과목을 하나씩 넣으면 평점, 졸업요건, 재수강 결과가 자동으로 계산돼요. 넣은 기록은 다른 사람에게 보이지 않아요.</p>
  <div class="row"><a class="btn" href="#grades">성적 넣으러 가기</a><a class="btn plainb" href="#start">처음 설정${S.settings.setup ? ' 바꾸기' : ''}</a></div>
  <section><h2>1. 준비하기</h2><ol class="steps">${Cloud.local ? '<li>휴대폰이면 이 페이지를 <b>홈 화면에 추가</b>하고, 새로 생긴 아이콘으로 여세요. 기록이 이 기기에만 저장되기 때문에 쭉 쓸 곳에서 넣어야 해요.</li><li>카카오톡에서 열었다면 Safari나 Chrome으로 다시 열어주세요.</li>' : ''}<li>GLS 같은 학교 사이트에서 지금까지 받은 성적 목록을 열어두세요. 과목 이름, 학점, 성적, 학기, 영역이 필요해요.</li><li><a href="#start">처음 설정</a>에서 학과, 군 복무, 마친 학기 수를 고르세요.</li></ol></section>
  <section><h2>2. 과목 넣기</h2><ol class="steps"><li><b>학교 → 성적</b>에서 <b>과목 추가</b>를 누르세요.</li><li>아래 표를 보고 칸을 채우세요.</li><li><b>저장하고 하나 더</b>를 누르면 학기와 영역이 그대로 남아서 다음 과목을 빨리 넣을 수 있어요. 1학년 1학기부터 학기 순서로 넣으면 편해요.</li></ol><p class="hint">과목이 많으면 아래 5번처럼 파일로 한 번에 넣을 수도 있어요.</p>
  <table class="help"><tbody>${row('학점', '성적표에 나온 학점 그대로 넣어요.')}${row('성적', 'A+부터 F까지 고르고, 통과 과목은 P를 골라요. 아직 안 들은 과목은 "예정"이에요.')}${row('학기', '2026-1, 2026-2처럼 적어요. 계절학기는 2026-여름, 2026-겨울이에요.')}${row('영역', '성적표의 이수구분을 보고 아래에서 골라요.')}${row('국제어 수업', '국제어 과목으로 인정되면 체크해요. 졸업요건에 쓰여요.')}</tbody></table></section>
  <section><h2>3. 영역 고르기</h2><p class="quiet">평점은 영역과 상관없이 맞아요. 전공 평점과 졸업요건을 보려면 영역도 맞춰주세요.</p><table class="help"><tbody>${row('전공코어, 실험실습, 전공심화', '학과 전공 과목. 셋을 나누지 않는 학과면 전공코어로 넣어요.')}${row(catName('기반'), '미적분학, 일반물리학, 경제학입문 같은 과목')}${row('사회/역사', '교양 가운데 사회/역사 영역')}${row(catName('교양기타'), '성균논어, 글쓰기, 영어, 창의 과목')}${row(catName('DS'), '컴퓨터프로그래밍, 데이터분석 같은 과목')}${row('일반선택', 'FYE세미나처럼 전공도 교양도 아닌 과목')}${row('비전공', '다른 학과의 전공 과목')}</tbody></table></section>
  <section><h2>4. 맞는지 확인하기</h2><ol class="steps"><li>총 평점과 취득 학점이 학교 사이트와 같은지 보세요.</li><li>평점이 다르면 빠진 과목, 학점, P 과목을 먼저 확인하세요. 재수강한 과목은 마지막 성적 하나만 넣어요.</li><li><b>졸업요건</b>의 남은 학점도 비교하세요. 기준은 신소재공학부 2025학번이라 다르면 맨 아래 <b>기준 학점 고치기</b>에서 바꾸면 돼요.</li></ol><p class="hint">평점은 4.5 만점으로 계산해요. 4.3 만점인 학교는 숫자가 맞지 않아요.</p></section>
  <section><h2>5. 파일로 한 번에 넣기</h2><p class="quiet">꼭 해야 하는 건 아니에요. 과목이 많을 때 AI에게 성적표를 JSON 파일로 바꿔 달라고 하면 빨라요.</p>
  <ol class="steps"><li>아래 글을 복사해서 Claude나 ChatGPT에 붙여넣고, 성적표 내용이나 캡처를 함께 올리세요. <b>이름과 학번은 가려주세요.</b></li><li>받은 내용을 파일로 저장하세요. 컴퓨터는 메모장에 붙여넣고 이름은 <b>성적.json</b>, 파일 형식은 "모든 파일", 인코딩은 UTF-8로 저장해요. 휴대폰은 AI에게 "성적.json 파일로 만들어줘"라고 하면 편해요.</li><li>오른쪽 위 <b>설정 → 백업 파일 불러오기</b>에서 그 파일을 고르세요.</li><li>과목 수, 총 평점, 취득 학점이 성적표와 같은지 꼭 확인하세요. AI가 잘못 읽을 수 있어요.</li></ol>
  <div class="row"><button class="primary" type="button" data-act="copyPrompt">AI에게 보낼 글 복사</button><button type="button" data-act="openBackup">파일 불러오기</button></div>
  <details class="prompt"><summary>보낼 글 보기</summary><pre id="prompt">${esc(JSON_PROMPT)}</pre></details>
  <table class="help"><tbody>${row('"백업 파일이 아니에요"가 나올 때', 'A0처럼 목록에 없는 성적이나 영역이 있거나, JSON 앞뒤에 설명 글이 섞였는지 보세요.')}${row('같은 과목이 두 번 보일 때', '직접 넣은 과목을 파일로 또 넣은 거예요. 하나를 지우세요.')}${row('고쳐서 다시 넣을 때', 's01 같은 번호를 그대로 두면 새로 추가되지 않고 덮어써져요.')}</tbody></table></section>
  <section><h2>6. 다음에 해볼 것</h2><ul class="plain"><li><a href="#retake">재수강</a>: C+ 이하 과목을 다시 들으면 평점이 얼마나 오르는지</li><li><a href="#timeline">인생 타임라인</a>: 교환학생과 대학원에 따라 언제 입사하는지</li><li><a href="#calendar">캘린더</a>와 <a href="#todo">할 일</a></li></ul></section>
  ${Cloud.local ? '<section><h2>꼭 백업하세요</h2><p>이 기기의 브라우저에만 저장돼서, 휴대폰을 바꾸거나 브라우저 기록을 지우면 사라져요. 성적을 다 넣은 뒤 오른쪽 위 <b>설정 → 전체 저장</b>으로 파일을 보관하세요. 다른 기기에서는 그 파일을 불러오면 돼요.</p></section>' : ''}`;
};
