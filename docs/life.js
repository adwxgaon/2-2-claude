// 입대, 복학, 교환학생, 진학 시기를 잇는 날짜 계산. 날짜는 모두 'YYYY-MM-DD' 문자열로 다룬다.
const Life = (() => {
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d || 1); };
  const fmt = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return fmt(d); };
  const addMonths = (s, n) => {
    const d = parse(s), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n);
    d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return fmt(d);
  };
  const diff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
  const today = () => fmt(new Date());
  const discharge = (enlist, months) => addDays(addMonths(enlist, months), -1);

  // 개강일은 3월 2일, 9월 1일로 가정한다
  const termStart = t => { const [y, s] = t.split('-'); return s === '1' ? `${y}-03-02` : `${y}-09-01`; };
  const termEnd = t => { const [y, s] = t.split('-'); return s === '1' ? `${y}-06-21` : `${y}-12-21`; };
  const nextTerm = t => { const [y, s] = t.split('-'); return s === '1' ? `${y}-2` : `${+y + 1}-1`; };
  const termsFrom = (t, n) => { const r = []; for (let i = 0; i < n; i++) { r.push(t); t = nextTerm(t); } return r; };
  const yearPos = s => { const d = parse(s), y = d.getFullYear(); return y + (d - new Date(y, 0, 1)) / (new Date(y + 1, 0, 1) - new Date(y, 0, 1)); };

  // 2학기 파견 지원은 국제처 2026-2학기 안내 일정, 1학기 파견은 7월경(확인 필요)을 따른다
  function applyWindow(term) {
    const [y, s] = term.split('-').map(Number);
    return s === 2 ? {from: `${y - 1}-12-18`, to: `${y}-01-07`, sure: true} : {from: `${y - 1}-07-01`, to: `${y - 1}-07-15`, sure: false};
  }

  function plan(st) {
    const enlist = st.enlist || '2027-03-15', months = st.months || 18, done = st.doneTerms ?? 4;
    const out = discharge(enlist, months), count = Math.max(1, 8 - done - (st.early ? 1 : 0) + (st.exchange && st.short ? 1 : 0));
    const terms = termsFrom(st.returnTerm || '2029-1', count), last = terms[terms.length - 1];
    const [ly, ls] = last.split('-').map(Number);
    const grad = ls === 1 ? `${ly}-08-25` : `${ly + 1}-02-25`;
    const work = addMonths(grad, 1).slice(0, 8) + '01', masterEnd = addMonths(grad, 24), workMaster = addMonths(work, 24);
    const issues = [], gap = diff(termStart(terms[0]), out);
    const none = st.service === 'none';
    if (!none && gap >= 0) issues.push(`전역일이 개강 ${gap === 0 ? '당일이에요' : `${gap}일 뒤예요`}. 학사팀의 복학 승인이 필요해요`);
    let dt = termStart(`${out.slice(0, 4)}-${out.slice(5, 7) >= '09' ? 2 : out.slice(5, 7) >= '03' ? 1 : 2}`);
    if (out.slice(5, 7) < '03') dt = termStart(`${+out.slice(0, 4) - 1}-2`);
    if (!none && diff(dt, termStart(terms[0])) >= 365) issues.push('전역한 학기의 개강일부터 1년이 지나 복학하면 제적될 수 있어요');
    const ex = st.exchange ? (st.exchangeTerm || '2029-2') : null;
    let apply = null, finished = null;
    if (ex) {
      apply = applyWindow(ex);
      finished = done + terms.filter(t => termEnd(t) < apply.to).length;
      const i = terms.indexOf(ex);
      if (i < 0) issues.push('교환학생 학기가 다니는 학기 안에 없어요');
      else if (i === terms.length - 1) issues.push('마지막 학기에는 교환학생을 갈 수 없어요');
      if (finished > 5) issues.push(`지원할 때 ${finished}학기를 마친 상태라 별도 서류가 필요해요`);
      if (st.gpa != null && st.gpa < 3) issues.push('교환학생은 평점 3.0 이상이어야 해요');
      if (diff(apply.to, st.today || today()) > 0) issues.push('교환학생 지원 마감이 지났어요');
    }
    if (st.early && st.gpa != null && st.gpa < 3.5) issues.push('학석사연계 조기졸업은 평점 3.5 이상이어야 해요');
    return {none, enlist, months, assumed: !none && !st.enlist, discharge: out, terms, exchangeTerm: ex, apply, finished, grad, work, masterEnd, workMaster,
      start: st.goal === 'bachelor' ? work : workMaster, issues};
  }

  const when = s => `${s.slice(0, 4)}년 ${+s.slice(5, 7) <= 4 ? '초' : '하반기'}`;
  const month = s => `${s.slice(0, 4)}년 ${+s.slice(5, 7)}월`;

  // 육군 기준 이병 2, 일병 6, 상병 6, 병장 나머지. 실제 진급일은 심사와 부대 기준에 따라 다르다
  function ranks(enlist, months) {
    const out = discharge(enlist, months), cut = [0, 2, 8, 14].filter(m => m < months);
    return cut.map((m, i) => ({name: ['이병', '일병', '상병', '병장'][i], from: addMonths(enlist, m), to: i + 1 < cut.length ? addDays(addMonths(enlist, cut[i + 1]), -1) : out}));
  }
  function stage(p, now) {
    if (!p.none && now < p.enlist) return 'before';
    if (!p.none && now <= p.discharge) return 'army';
    if (now < termStart(p.terms[0])) return 'gap';
    return now < p.grad ? 'school' : 'after';
  }
  // 매달 같은 금액을 넣는 적금. 은행 이자는 단리로 어림한다
  function savings(monthly, months, rate = 0, match = 100) {
    const own = monthly * months, bonus = own * match / 100, interest = monthly * (rate / 100 / 12) * months * (months + 1) / 2;
    return {own, bonus, interest: Math.round(interest * 10) / 10, total: Math.round((own + bonus + interest) * 10) / 10};
  }
  // 말일에 시작한 반복은 계속 말일로 간다
  function monthly(date, i) { return addDays(date, 1).slice(8) === '01' ? addDays(addMonths(date.slice(0, 8) + '01', i + 1), -1) : addMonths(date, i); }
  // 휴대폰 캘린더에서 여는 ics 파일. 시간은 한국 시간으로 본다
  function ics(list, stamp) {
    const t = s => String(s ?? '').replace(/[\\;,]/g, m => '\\' + m).replace(/\r?\n/g, '\\n'), c = s => s.replace(/-/g, '');
    const fold = l => { let r = '', n = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { r += '\r\n '; n = 1; } r += ch; n += b; } return r; };
    const utc = (d, m) => { const x = new Date(Date.UTC(...d.split('-').map((v, i) => i === 1 ? v - 1 : +v), 0, m - 540)); return x.toISOString().replace(/[-:]|\.\d+/g, ''); };
    const freq = {'매일': 'DAILY', '매주': 'WEEKLY', '매달': 'MONTHLY'};
    const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//campus//KO', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:나의 대학 계획'];
    for (const e of list) {
      const timed = e.time && e.from === e.to, end = addDays(e.from, 1).slice(8) === '01';
      out.push('BEGIN:VEVENT', `UID:${encodeURIComponent(e.uid)}@campus`, `DTSTAMP:${stamp}`, `SUMMARY:${t(e.name)}`);
      if (timed) out.push(`DTSTART:${utc(e.from, mins(e.time))}`, `DTEND:${utc(e.from, mins(e.time) + 60)}`);
      else out.push(`DTSTART;VALUE=DATE:${c(e.from)}`, `DTEND;VALUE=DATE:${c(addDays(e.to, 1))}`);
      if (freq[e.repeat]) out.push(`RRULE:FREQ=${freq[e.repeat]}${e.repeat === '매달' && end ? ';BYMONTHDAY=-1' : ''}`);
      out.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${t(e.name)}`, `TRIGGER:${timed ? '-PT30M' : e.repeat === '매일' ? 'PT9H' : '-PT3H'}`, 'END:VALARM', 'END:VEVENT');
    }
    return [...out, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
  }
  // 오늘보다 뒤에 오는 첫 반복일
  function nextRepeat(date, rule, now) {
    let d = date, i = 0;
    do { i++; d = rule === '매일' ? addDays(date, i) : rule === '매주' ? addDays(date, i * 7) : monthly(date, i); } while (d <= now);
    return d;
  }
  const weekOf = s => { const d = parse(s); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return fmt(d); };

  // 시간표 겹침
  const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  function clashes(slots) {
    const r = [];
    slots.forEach((a, i) => slots.slice(i + 1).forEach(b => { if (a.day === b.day && mins(a.start) < mins(b.end) && mins(b.start) < mins(a.end)) r.push([a, b]); }));
    return r;
  }

  // 과목을 남은 학기에 배치한다. 개설 학기와 교환학생 학기를 피하고, 부담이 적은 학기를 고른다
  function arrange(items, terms, exTerm, load = {}) {
    const sum = Object.fromEntries(terms.map(t => [t, load[t] || 0])), out = {};
    const open = terms.filter(t => t !== exTerm);
    for (const c of [...items].sort((a, b) => (b.season ? 1 : 0) - (a.season ? 1 : 0))) {
      let can = open.filter(t => !c.season || t.endsWith('-' + c.season));
      if (!can.length) { out[c.id] = ''; continue; }
      const t = c.late ? can[can.length - 1] : can.reduce((m, x) => sum[x] < sum[m] ? x : m, can[0]);
      out[c.id] = t; sum[t] += +c.credits;
    }
    return out;
  }
  return {parse, fmt, addDays, addMonths, diff, today, discharge, termStart, termEnd, nextTerm, termsFrom, yearPos, applyWindow, plan, when, month, ranks, stage, savings, nextRepeat, ics, weekOf, mins, clashes, arrange};
})();
if (typeof module !== 'undefined') module.exports = Life;
