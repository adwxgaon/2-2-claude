// 기록 종류마다 입력할 항목. [키, 이름, 형식, 선택지 또는 최댓값]
const SAFE = '부대 이름, 위치, 훈련 일정, 인원처럼 보안에 걸리는 내용은 적지 마세요.';
const DAYS = ['월', '화', '수', '목', '금'];
const plusYears = (s, y) => s ? Life.addMonths(s, y * 12) : '';
const KINDS = {
  todo: {title: '할 일', fields: [['name', '할 일', 'text'], ['date', '날짜', 'date'], ['repeat', '반복', 'select', ['안 함', '매일', '매주', '매달']], ['ref', '연결', 'ref'], ['memo', '메모', 'area']],
    check: d => d.repeat !== '안 함' && !d.date ? '반복하려면 날짜가 필요해요.' : ''},
  memo: {title: '메모', fields: [['name', '제목', 'text'], ['memo', '내용', 'area'], ['url', '링크', 'url'], ['ref', '연결', 'ref']]},
  event: {title: '일정', fields: [['name', '이름', 'text'], ['date', '날짜', 'date'], ['end', '끝나는 날 (하루면 비워두세요)', 'date'], ['time', '시간', 'time'], ['area', '분류', 'select', ['학교', '군대', '취업', '장학금', '교환학생', '생활']], ['url', '링크', 'url'], ['memo', '메모', 'area']],
    check: d => !d.date ? '날짜를 넣어 주세요.' : d.end && d.end < d.date ? '끝나는 날이 시작보다 빨라요.' : ''},
  slot: {title: '수업', preset: () => ({term: slotTerm(), plan: set().slotPlan}),
    fields: [['name', '과목', 'text'], ['term', '학기 (예: 2029-1)', 'text'], ['plan', '시간표', 'select', ['A안', 'B안', 'C안']], ['day', '요일', 'select', DAYS], ['start', '시작', 'time'], ['end', '끝', 'time'], ['place', '강의실', 'text']],
    check: d => !/^20\d\d-[12]$/.test(d.term) ? '학기는 2029-1처럼 적어 주세요.' : !d.start || !d.end || Life.mins(d.start) >= Life.mins(d.end) ? '끝나는 시간이 시작보다 늦어야 해요.' : ''},
  uni: {title: '교환 대학', fields: [['name', '대학', 'text'], ['country', '나라', 'text'], ['lang', '어학 조건', 'text'], ['gpa', '평점 조건 (4.5 기준)', 'number', 4.5], ['credits', '인정받을 전공 과목', 'text'], ['cost', '예상 비용 (만 원)', 'number'], ['url', '링크', 'url'], ['memo', '메모', 'area']]},
  leave: {title: '휴가', hint: SAFE, fields: [['name', '이름', 'text'], ['days', '일수', 'number', 60], ['date', '시작일', 'date'], ['used', '다녀왔어요', 'check'], ['memo', '메모', 'area']]},
  goal: {title: '복무 중 목표', hint: SAFE, fields: [['name', '목표', 'text'], ['date', '목표일', 'date'], ['active', '지금 집중하는 목표', 'check'], ['memo', '방법', 'area']]},
  interest: {title: '흥미 기록', fields: [['name', '과목이나 활동', 'text'], ['track', '분야', 'track'], ['like', '재미 (1~5)', 'number', 5], ['good', '잘함 (1~5)', 'number', 5], ['again', '더 하고 싶어요', 'check'], ['date', '날짜', 'date'], ['memo', '느낀 점', 'area']]},
  job: {title: '채용공고', preset: () => ({checked: Life.today()}), fields: [['name', '회사', 'text'], ['role', '직무', 'text'], ['track', '분야', 'track'], ['state', '상태', 'select', ['관심', '지원 준비', '지원함', '면접', '합격', '불합격', '참고용']], ['date', '마감일', 'date'], ['start', '입사 시작일', 'date'], ['degree', '최소 학위', 'select', ['명시 없음', '학사', '석사']], ['gpa', '최소 평점', 'number', 4.5], ['army', '병역필 또는 면제', 'check'], ['lang', '어학 조건', 'text'], ['plus', '우대사항', 'area'], ['url', '원문 링크', 'url'], ['checked', '확인한 날', 'date']]},
  lab: {title: '연구실', fields: [['name', '연구실 또는 교수', 'text'], ['school', '학교와 학과', 'text'], ['track', '분야', 'track'], ['state', '상태', 'select', ['관심', '논문 읽음', '메일 보냄', '면담', '지원', '합격', '제외']], ['paper', '최근 논문', 'area'], ['after', '졸업생 진로', 'text'], ['support', '등록금과 인건비 지원', 'text'], ['date', '다음에 연락할 날', 'date'], ['url', '링크', 'url'], ['memo', '메모', 'area']]},
  exp: {title: '경험', fields: [['name', '제목', 'text'], ['when', '기간', 'text'], ['situation', '상황', 'area'], ['did', '내가 한 일', 'area'], ['result', '결과 (숫자가 있으면 숫자로)', 'area'], ['learned', '배운 점', 'area'], ['tags', '보여줄 수 있는 역량', 'text']]},
  cert: {title: '어학·자격증', preset: () => ({type: '어학 (2년)'}), fields: [['name', '이름', 'text'], ['type', '종류', 'select', ['어학 (2년)', '만료 없음', '직접 입력']], ['state', '상태', 'select', ['준비 중', '취득']], ['score', '점수나 등급', 'text'], ['date', '취득일', 'date'], ['until', '만료일', 'date'], ['memo', '메모', 'area']]},
  budget: {title: '예산', fields: [['name', '항목', 'text'], ['area', '쓰는 곳', 'select', ['매달', '교환학생', '전역 후', '대학원']], ['flow', '종류', 'select', ['나가는 돈', '들어오는 돈']], ['amount', '금액 (만 원)', 'number'], ['memo', '메모', 'text']]},
  person: {title: '사람', fields: [['name', '이름', 'text'], ['role', '관계', 'text'], ['last', '마지막 연락일', 'date'], ['date', '다음 연락일', 'date'], ['memo', '나눈 이야기', 'area']]},
  health: {title: '이번 주 건강', preset: () => ({name: Life.weekOf(Life.today()) + ' 주'}), fields: [['name', '주', 'text'], ['sleep', '하루 평균 수면 (시간)', 'number', 24], ['move', '운동 횟수', 'number', 50], ['memo', '몸 상태', 'text']]},
  review: {title: '점검', preset: () => ({name: `${Life.today().slice(0, 7)} 점검`, date: Life.today()}), fields: [['name', '제목', 'text'], ['date', '날짜', 'date'], ['type', '종류', 'select', ['반기 점검', '월간 회고']], ['fit', '계획이 아직 나에게 맞나요?', 'select', ['맞아요', '조금 바꿀래요', '크게 바꿀래요']], ['good', '잘된 것', 'area'], ['change', '바꾼 것과 이유', 'area'], ['next', '다음에 할 것', 'area']]},
  scenario: {title: '저장한 계획', fields: [['name', '이름', 'text']]},
};
const certUntil = c => c.type === '만료 없음' ? '' : c.until || (c.type === '어학 (2년)' ? plusYears(c.date, 2) : '');

// 기간별 계획의 기본 할 일
const PHASES = [
  {key: 'before', name: '입대 전', note: '새로 벌이기보다 정리하는 기간이에요.', tasks: ['최종 합격과 입영일 확인', 'GLS에서 입대휴학 신청 (입영일 전까지)', '2학기 성적 확인과 정정', '전공 노트와 파일 백업', '구독, 통신, 카드 정리']},
  {key: 'r0', name: '훈련소와 이병', note: '적응, 체력, 안전운전만 챙겨요. 공부 목표는 넣지 않아요.', tasks: ['장병내일준비적금 가입', '운전 교육 안전하게 마치기', '생활 리듬 만들기']},
  {key: 'r1', name: '일병', note: '하루 30분에서 1시간짜리 습관 하나면 충분해요.', tasks: ['군 e러닝 첫 과목 (사회/역사 영역이 열리는지 먼저 확인)', '영어 단어나 듣기 매일 하기', '분야별 직무 소개 읽어보기']},
  {key: 'r2', name: '상병', note: '결과가 남는 일을 하기 좋은 때예요.', tasks: ['어학 모의고사로 목표 점수 정하기', 'Python 데이터 분석이나 자격증 중 하나', '관심 산업 3개 조사하고 비교', '군 e러닝 두 번째 과목']},
  {key: 'r3', name: '병장', note: '복학 준비로 넘어가요.', tasks: ['재료열역학1, 신소재공학개론 복습', '관심 연구실 5곳 정리', '복학 시점 결정하고 학사팀에 문의', '복학 신청과 시간표 짜기', '적금 만기와 사용 계획 정하기']},
  {key: 'gap', name: '전역 후 복학 전', note: '시간을 길게 쓸 수 있는 구간이에요.', tasks: ['어학 시험 보기', '교환학생 지원 (가는 경우)', '짧은 인턴이나 아르바이트', '전공 선이수 과목 복습']},
];

// 분야별 직무 정보. 회사는 대표적인 예이고 순서에 의미는 없다
const FIELDS = {
  semi: {jobs: ['공정기술', '소자', '제품기술', '양산기술', '품질'], need: ['에너지밴드와 pn접합 설명하기', '증착·식각·노광 원리', '실험 데이터 통계 처리'], degree: '양산과 품질은 학사도 많이 지원하고, 연구개발 쪽은 석사 지원자가 많아요.', firms: ['삼성전자', 'SK하이닉스', '세메스', '원익IPS']},
  pack: {jobs: ['패키지 개발', '접합 공정', '신뢰성', '열·기계 해석'], need: ['열응력과 휨 이해', '접합부 분석', '신뢰성 시험과 수명 데이터'], degree: '공정과 품질은 학사, 구조 해석과 신규 접합 개발은 석사 전공이 도움이 돼요.', firms: ['삼성전자', 'SK하이닉스', '앰코테크놀로지코리아', '하나마이크론']},
  battery: {jobs: ['셀 개발', '소재 개발', '전극 공정', '분석·평가'], need: ['전기화학 기초', '전극 구조와 계면', '충방전 데이터 해석'], degree: '소재와 셀 개발은 석사 비중이 높은 편이고, 생산기술은 학사도 많이 지원해요.', firms: ['LG에너지솔루션', '삼성SDI', 'SK온', '포스코퓨처엠']},
  display: {jobs: ['패널 공정', '소자', '유기소재', '광학 설계'], need: ['박막과 TFT', '유기 발광 소재', '광학 측정'], degree: '소재와 소자는 석사, 공정과 품질은 학사도 지원해요.', firms: ['삼성디스플레이', 'LG디스플레이', '덕산네오룩스']},
  metal: {jobs: ['금속 개발', '열처리·압연 공정', '품질', '차체·부품 소재'], need: ['상태도와 미세조직', '강도와 파괴', '품질 관리'], degree: '생산기술과 품질은 학사 비중이 크고, 신강종 개발은 석사가 유리해요.', firms: ['포스코', '현대제철', '현대자동차', '고려아연']},
  chem: {jobs: ['전자소재 개발', '합성', '분석', '기술영업'], need: ['유기화학과 고분자', '분석 장비 다루기', '고객 요구를 물성으로 바꾸기'], degree: '합성과 개발은 석사, 분석·품질·기술영업은 학사도 지원해요.', firms: ['LG화학', '솔브레인', '동진쎄미켐', 'SKC']},
  data: {jobs: ['공정 데이터 분석', '재료 설계', '스마트팩토리'], need: ['통계와 실험계획', 'Python으로 모델 만들기', '공정 지식과 연결해 설명하기'], degree: '데이터 직무는 프로젝트 경험을 많이 보고, 재료 설계 연구는 석사 이상이 일반적이에요.', firms: ['삼성전자', 'SK하이닉스', 'LG에너지솔루션', '포스코']},
};
const FIRM_LINKS = {'삼성전자': 'https://www.samsungcareers.com', '삼성디스플레이': 'https://www.samsungcareers.com', '삼성SDI': 'https://www.samsungcareers.com', '세메스': 'https://www.samsungcareers.com', 'SK하이닉스': 'https://www.skcareers.com', 'SK온': 'https://www.skcareers.com', 'SKC': 'https://www.skcareers.com', 'LG에너지솔루션': 'https://careers.lg.com', 'LG디스플레이': 'https://careers.lg.com', 'LG화학': 'https://careers.lg.com', '포스코': 'https://recruit.posco.com', '포스코퓨처엠': 'https://recruit.posco.com', '현대자동차': 'https://talent.hyundai.com', '앰코테크놀로지코리아': 'https://www.amkor.com/kr'};
