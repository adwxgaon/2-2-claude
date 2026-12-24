// 화면과 분리된 계산 함수. 규칙 근거: 성균관대 학칙시행세칙 제26조(재수강), 제49조(평점평균)
const Calc = (() => {
  const POINT = {'A+':4.5,'A':4,'B+':3.5,'B':3,'C+':2.5,'C':2,'D+':1.5,'D':1,'F':0};
  const GRADES = [...Object.keys(POINT),'P'];
  const CAP = 'B+';
  const RETAKE_GRADES = ['B+','B','C+','C','D+','D','F'];
  const LIBERAL = ['기반','사회/역사','교양기타'];
  const MAJOR = ['전공코어','실험실습','전공심화'];
  const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
  const round2 = n => Math.round((n + 1e-9) * 100) / 100;

  const isDone = c => c.status !== 'plan';
  const canRetake = c => isDone(c) && c.grade in POINT && POINT[c.grade] <= POINT['C+'];

  // 재수강 성적은 B+까지. 재수강 결과가 F면 기존 성적을 인정한다.
  function effectiveGrade(c, withRetake) {
    if (!withRetake || !c.retake || !canRetake(c)) return c.grade;
    const g = c.retakeGrade || CAP;
    if (g === 'F' || !(g in POINT)) return c.grade;
    return POINT[g] > POINT[CAP] ? CAP : g;
  }

  // tried: 신청학점(F 포함), earned: 취득학점(F 제외, P 포함)
  function gpa(courses, {retake = false, major = false} = {}) {
    const list = courses.filter(c => isDone(c) && (!major || MAJOR.includes(c.cat)));
    const rows = list.map(c => ({cr: +c.credits, g: effectiveGrade(c, retake)}));
    const graded = rows.filter(r => r.g in POINT);
    const points = sum(graded, r => r.cr * POINT[r.g]);
    const tried = sum(graded, r => r.cr);
    const passed = sum(graded.filter(r => r.g !== 'F'), r => r.cr);
    const earned = sum(rows.filter(r => r.g === 'P' || (r.g in POINT && r.g !== 'F')), r => r.cr);
    return {points, tried, passed, earned,
      general: tried ? round2(points / tried) : null,
      graduation: passed ? round2(points / passed) : null};
  }

  // 남은 학점에서 평균 몇 점을 받아야 목표에 도달하는가
  function needed(target, g, remaining) {
    if (remaining <= 0) return {state: 'done', value: null};
    const v = (target * (g.tried + remaining) - g.points) / remaining;
    if (v > 4.5 + 1e-9) return {state: 'impossible', value: v, best: round2((g.points + 4.5 * remaining) / (g.tried + remaining))};
    if (v <= 0) return {state: 'reached', value: 0};
    return {state: 'ok', value: Math.ceil(v * 100 - 1e-6) / 100};
  }

  function progress(courses, req, withRetake = false) {
    const ok = c => isDone(c) && c.grade && effectiveGrade(c, withRetake) !== 'F';
    const plan = c => c.status === 'plan';
    const line = (need, test) => {
      const done = sum(courses.filter(c => ok(c) && test(c)), c => +c.credits);
      const planned = sum(courses.filter(c => plan(c) && test(c)), c => +c.credits);
      return {need, done, planned, left: Math.max(0, need - done), leftAfterPlan: Math.max(0, need - done - planned)};
    };
    const cat = (...k) => c => k.includes(c.cat);
    const p = {
      total: line(req.total, () => true),
      core: line(req.core, cat('전공코어')),
      lab: line(req.lab, cat('실험실습')),
      base: line(req.base, cat('기반')),
      society: line(req.society, cat('사회/역사')),
      liberal: line(req.liberal, cat(...LIBERAL)),
      intl: line(req.intl, c => !!c.intl),
      intlMajor: line(req.intlMajor, c => !!c.intl && MAJOR.includes(c.cat)),
    };
    const fixed = k => {
      const major = p.core[k] + p.lab[k];
      const liberal = Math.max(p.liberal[k], p.base[k] + p.society[k]);
      return {major, liberal};
    };
    const now = fixed('left'), after = fixed('leftAfterPlan');
    p.left = {total: p.total.left, ...now, free: Math.max(0, p.total.left - now.major - now.liberal)};
    p.after = {total: p.total.leftAfterPlan, ...after, free: Math.max(0, p.total.leftAfterPlan - after.major - after.liberal)};
    return p;
  }

  // 재수강은 취득학점을 늘리지 않으므로 남은 학점에 더해야 한다. F 과목은 이미 남은 학점에 들어 있다.
  function load(courses, req, terms, military = 0) {
    const left = progress(courses, req).total.left;
    const re = courses.filter(c => c.retake && canRetake(c));
    const extra = sum(re.filter(c => c.grade !== 'F'), c => +c.credits);
    const total = Math.max(0, left - military) + extra;
    const by = terms.map(t => ({term: t,
      retake: sum(re.filter(c => c.retakeTerm === t), c => +c.credits),
      plan: sum(courses.filter(c => c.status === 'plan' && c.term === t), c => +c.credits)}));
    return {left, extra, total, average: terms.length ? total / terms.length : 0, by};
  }

  // 로드맵상 개설 학기, 교환학생 파견 학기와 맞지 않으면 이유를 돌려준다
  function termProblem(term, season, exchangeTerm, terms) {
    if (!term) return '들을 학기를 정해 주세요';
    if (terms && !terms.includes(term) && /-[12]$/.test(term)) return '지금 계획에서 다니지 않는 학기예요';
    if (exchangeTerm && term === exchangeTerm) return '교환학생으로 나가 있는 학기예요';
    if (season && term.split('-')[1] !== String(season)) return `로드맵상 ${season}학기 과목이에요`;
    return '';
  }

  return {POINT, GRADES, RETAKE_GRADES, CAP, LIBERAL, MAJOR, round2, canRetake, effectiveGrade, gpa, needed, progress, load, termProblem};
})();
if (typeof module !== 'undefined') module.exports = Calc;
