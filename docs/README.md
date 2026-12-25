# 나의 대학 계획

학교, 군대, 진로 계획을 한곳에서 관리하는 개인용 웹앱. 빌드 과정 없이 정적 파일로 동작한다.

- `calc.js`: 평점, 재수강, 졸업요건 계산 (화면과 분리)
- `data.js`: 학교 공개 자료와 분야별 추천 과목
- `life.js`: 전역, 졸업, 입사 시기와 과목 배치 계산
- `core.js`: 저장, 입력 창, 메뉴 / `kinds.js`: 기록 종류와 기본 자료
- `home.js`, `calendar.js`, `school.js`, `plan.js`, `army.js`, `career.js`, `hiring.js`, `guide.js`, `notes.js`: 화면
- `main.js`: 백업과 시작
- `cloud.js`, `config.js`, `firestore.rules`, `sw.js`: 독립 사이트의 로그인, 저장, 오프라인. Claude 안에서 열면 아티팩트의 `db`를 쓴다.

개인 성적은 이 저장소에 넣지 않는다.

테스트: `cd docs && node --test`

## 독립 사이트로 열기

1. Firebase 프로젝트를 만들고 Authentication에서 이메일/비밀번호 로그인을 켠다. 사용자를 직접 추가하고 새 가입은 막는다.
2. Firestore를 만들고 `firestore.rules` 내용을 규칙에 붙여 넣는다.
3. 웹 앱 설정을 `config.js`에 넣는다. 이 값은 비밀이 아니다. 비밀번호나 서비스 계정 키는 넣지 않는다.
4. GitHub Pages를 켜면 `main` 대신 이 브랜치의 `/docs` 폴더를 고르면 열린다.
