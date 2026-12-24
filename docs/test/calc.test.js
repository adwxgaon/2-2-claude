const test = require('node:test'), assert = require('node:assert/strict');
const C = require('../calc.js'), D = require('../data.js');
const TERMS = ['2029-1','2029-2','2030-1','2030-2'];
const c = (credits, grade, x = {}) => ({credits, grade, cat: '전공코어', ...x});

test('F는 일반 평점에만 들어간다', () => {
  const g = C.gpa([c(3,'A+'), c(3,'B'), c(3,'F')]);
  assert.equal(g.general, 2.5); assert.equal(g.graduation, 3.75); assert.equal(g.earned, 6);
});
test('F를 B+로 재수강하면 학점을 새로 취득한다', () => {
  const g = C.gpa([c(3,'A+'), c(3,'B'), c(3,'F',{retake:true,retakeGrade:'B+'})], {retake:true});
  assert.equal(g.general, 3.67); assert.equal(g.earned, 9);
});
test('재수강은 C+ 이하만, 최고 B+', () => {
  assert.equal(C.canRetake(c(3,'B')), false); assert.equal(C.canRetake(c(3,'C+')), true); assert.equal(C.canRetake(c(1,'P')), false);
  assert.equal(C.effectiveGrade(c(3,'C+',{retake:true,retakeGrade:'A'}), true), 'B+');
  assert.ok(!C.RETAKE_GRADES.includes('A'));
});
test('재수강 결과가 F면 기존 성적', () => assert.equal(C.effectiveGrade(c(3,'C',{retake:true,retakeGrade:'F'}), true), 'C'));
test('재수강해도 취득학점은 늘지 않는다', () => {
  const l = [c(3,'C+',{retake:true})];
  assert.equal(C.gpa(l,{retake:true}).earned, 3);
});
test('P는 평점에서 빠지고 학점에는 들어간다', () => {
  const g = C.gpa([c(3,'A'), c(1,'P')]); assert.equal(g.general, 4); assert.equal(g.earned, 4);
});
test('목표 역산', () => {
  const g = {points: 30, tried: 10};
  assert.deepEqual(C.needed(3.5, g, 10), {state:'ok', value:4});
  assert.equal(C.needed(4.4, g, 10).state, 'impossible');
  assert.equal(C.needed(4.4, g, 10).best, 3.75);
  assert.equal(C.needed(1, g, 10).state, 'reached');
  assert.equal(C.needed(3, g, 0).state, 'done');
});
test('남은 학점을 전공, 교양, 자유로 나눈다', () => {
  const p = C.progress([c(24,'B'), c(16,'B',{cat:'기반'}), c(19,'B',{cat:'교양기타'}), c(8,'B',{cat:'DS'})], D.req);
  assert.deepEqual(p.left, {total:63, major:27, liberal:5, free:31});
});
test('계획 과목은 취득이 아니라 계획으로 센다', () => {
  const p = C.progress([c(3,'',{cat:'비전공',status:'plan'})], D.req);
  assert.equal(p.total.done, 0); assert.equal(p.total.planned, 3); assert.equal(p.after.free, p.left.free - 3);
});
test('재수강 학점은 학기 부담에 더해진다', () => {
  const l = C.load([c(67,'C+',{retake:false}), ], D.req, TERMS); assert.equal(l.average, 63/4);
  const m = C.load([c(64,'B'), c(3,'C+',{retake:true,retakeTerm:'2029-1'})], D.req, TERMS, 6);
  assert.equal(m.total, 60); assert.equal(m.by[0].retake, 3);
});
test('개설 학기와 교환학생 충돌', () => {
  assert.equal(C.termProblem('2029-2', 2, null), '');
  assert.match(C.termProblem('2029-2', 2, '2029-2'), /교환학생/);
  assert.match(C.termProblem('2029-1', 2, null), /2학기/);
  assert.match(C.termProblem('2028-2', 2, null, TERMS), /다니지 않는/);
});
test('추천 과목 코드가 모두 존재한다', () => {
  const names = new Set([...D.core, ...D.labs].map(x => x.name));
  for (const t of Object.values(D.tracks)) {
    for (const k of [...t.first, ...t.more]) assert.ok(D.other[k], k);
    for (const n of [...t.core, ...t.lab]) assert.ok(names.has(n), n);
    for (const n of t.deep) assert.ok(D.deep[n], n);
    assert.equal(t.core.length, 3); assert.equal(t.lab.length, 2);
  }
  for (const g of Object.values(D.goals)) for (const k of g.add) assert.ok(D.other[k], k);
});
