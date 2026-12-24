# 나의 대학 계획

학교, 군대, 진로 계획을 한곳에서 관리하는 개인용 웹앱. 빌드 과정 없이 정적 파일로 동작한다.

- `calc.js`: 평점, 재수강, 졸업요건 계산 (화면과 분리)
- `data.js`: 학교 공개 자료와 분야별 추천 과목
- `life.js`: 전역, 졸업, 입사 시기와 과목 배치 계산
- `core.js`: 저장, 입력 창, 메뉴 / `kinds.js`: 기록 종류와 기본 자료
- `home.js`, `calendar.js`, `school.js`, `plan.js`, `army.js`, `career.js`, `notes.js`: 화면
- `main.js`: 백업과 시작
- 저장은 Claude 아티팩트의 `db`를 쓴다. 연결이 없으면 저장되지 않는다고 화면에 표시한다.

개인 성적은 이 저장소에 넣지 않는다.

테스트: `cd campus && node --test`
