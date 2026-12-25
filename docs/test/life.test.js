const test = require('node:test'), assert = require('node:assert/strict');
const L = require('../life.js');
const base = {enlist: '2027-03-15', returnTerm: '2029-1', gpa: 3.58, today: '2026-12-24'};
test('전역일', () => {
  assert.equal(L.discharge('2027-03-15', 18), '2028-09-14');
  assert.equal(L.discharge('2027-03-01', 18), '2028-08-31');
  assert.equal(L.addMonths('2027-08-31', 6), '2028-02-29');
});
test('2029-1 복학이면 교환학생과 상관없이 2031년 2월 졸업', () => {
  for (const exchange of [false, true]) {
    const p = L.plan({...base, exchange});
    assert.equal(p.grad.slice(0, 7), '2031-02'); assert.equal(L.when(p.work), '2031년 초'); assert.equal(L.when(p.workMaster), '2033년 초'); assert.deepEqual(p.issues, []);
  }
});
test('학점이 부족하면 한 학기 늦어진다', () => {
  const p = L.plan({...base, exchange: true, short: true});
  assert.equal(p.grad.slice(0, 7), '2031-08'); assert.equal(L.when(p.work), '2031년 하반기'); assert.equal(L.when(p.workMaster), '2033년 하반기');
});
test('2028-2 복학은 반년 빠르고 승인이 필요하다', () => {
  const p = L.plan({...base, returnTerm: '2028-2', exchange: true});
  assert.equal(p.grad.slice(0, 7), '2030-08'); assert.equal(p.issues.length, 1); assert.match(p.issues[0], /13일 뒤.*승인/);
  assert.deepEqual(p.terms, ['2028-2', '2029-1', '2029-2', '2030-1']);
});
test('3월 1일 입대면 2028-2 개강 전에 전역한다', () => assert.deepEqual(L.plan({...base, enlist: '2027-03-01', returnTerm: '2028-2'}).issues, []));
test('복학이 너무 늦으면 제적 경고', () => {
  assert.match(L.plan({...base, returnTerm: '2029-2'}).issues.join(), /제적/);
});
test('교환학생 자격 경고', () => {
  assert.match(L.plan({...base, exchange: true, exchangeTerm: '2030-2'}).issues.join(), /마지막 학기/);
  assert.match(L.plan({...base, exchange: true, gpa: 2.9}).issues.join(), /3.0/);
  assert.match(L.plan({...base, exchange: true, today: '2029-02-01'}).issues.join(), /마감/);
  assert.match(L.plan({...base, early: true, gpa: 3.4}).issues.join(), /3.5/);
});
test('계급 구간은 빈틈없이 전역일까지', () => {
  const r = L.ranks('2027-03-15', 18);
  assert.equal(r.length, 4); assert.equal(r.at(-1).to, '2028-09-14');
  for (let i = 1; i < 4; i++) assert.equal(L.addDays(r[i - 1].to, 1), r[i].from);
});
test('단계', () => {
  const p = L.plan(base);
  assert.deepEqual(['2026-12-24', '2027-03-15', '2028-09-15', '2029-03-02', '2031-03-01'].map(d => L.stage(p, d)), ['before', 'army', 'gap', 'school', 'after']);
});
test('적금', () => { const s = L.savings(55, 18); assert.equal(s.own, 990); assert.equal(s.total, 1980); });
test('시간표 겹침: 맞닿은 시간은 겹치지 않는다', () => {
  const a = {day: '월', start: '09:00', end: '10:15'};
  assert.equal(L.clashes([a, {day: '월', start: '10:15', end: '11:00'}]).length, 0);
  assert.equal(L.clashes([a, {day: '월', start: '10:00', end: '11:00'}]).length, 1);
  assert.equal(L.clashes([a, {day: '화', start: '09:00', end: '11:00'}]).length, 0);
});
test('배치는 개설 학기와 교환학생 학기를 지킨다', () => {
  const r = L.arrange([{id: 'a', season: 2, credits: 3}, {id: 'b', season: 1, credits: 3}, {id: 'c', season: 1, credits: 3, late: true}, {id: 'd', credits: 3}], ['2029-1', '2029-2', '2030-1', '2030-2'], '2029-2');
  assert.equal(r.a, '2030-2'); assert.equal(r.c, '2030-1'); assert.match(r.b, /-1$/); assert.notEqual(r.d, '2029-2');
});
test('반복은 오늘 뒤의 첫 날짜로 간다', () => {
  assert.equal(L.nextRepeat('2027-01-01', '매일', '2027-01-05'), '2027-01-06');
  assert.equal(L.nextRepeat('2027-01-01', '매주', '2027-01-05'), '2027-01-08');
  assert.equal(L.nextRepeat('2027-01-10', '매주', '2027-01-05'), '2027-01-17');
  assert.equal(L.nextRepeat('2027-01-31', '매달', '2027-01-31'), '2027-02-28');
  assert.equal(L.nextRepeat('2027-02-28', '매달', '2027-02-28'), '2027-03-31');
  assert.equal(L.nextRepeat('2027-01-30', '매달', '2027-01-30'), '2027-02-28');
});
test('ics: 종일, 시간, 반복, 특수문자, 줄 길이', () => {
  const f = L.ics([{uid: 'a', from: '2027-01-02', to: '2027-01-04', name: '여행, 가족;끝'}, {uid: 'b', from: '2027-01-02', to: '2027-01-02', time: '08:30', name: '가'.repeat(60)}, {uid: 'c', from: '2027-01-31', to: '2027-01-31', repeat: '매달', name: 'x'}], '20261224T000000Z');
  assert.match(f, /DTSTART;VALUE=DATE:20270102\r\nDTEND;VALUE=DATE:20270105/);
  assert.match(f, /여행\\, 가족\\;끝/);
  assert.match(f, /DTSTART:20270101T233000Z\r\nDTEND:20270102T003000Z/);
  assert.match(f, /RRULE:FREQ=MONTHLY;BYMONTHDAY=-1/);
  assert.ok(f.split('\r\n').every(l => Buffer.byteLength(l) <= 75));
});
test('군 복무가 없으면 전역 경고와 입대 단계가 없다', () => {
  const p = L.plan({service: 'none', doneTerms: 3, returnTerm: '2027-1', today: '2026-12-25'});
  assert.deepEqual(p.issues, []); assert.equal(p.terms.length, 5); assert.equal(p.grad.slice(0, 7), '2029-08');
  assert.equal(L.stage(p, '2026-12-25'), 'gap'); assert.equal(L.stage(p, '2027-04-01'), 'school');
});
