// 백업과 시작
const dump = () => JSON.stringify({version: 2, courses: S.courses, items: S.items, settings: S.settings}, null, 1);
$('menu-backup').onclick = () => { $('b-msg').textContent = ''; $('backup').showModal(); };
$('mode').value = document.documentElement.dataset.mode || 'light';
$('mode').onchange = e => { document.documentElement.dataset.mode = e.target.value; try { localStorage.setItem('campus-mode', e.target.value); } catch {} };
$('b-close').onclick = () => $('backup').close();
$('b-copy').onclick = async () => { try { await navigator.clipboard.writeText(dump()); $('b-msg').textContent = '복사했어요.'; } catch { $('b-msg').textContent = '복사하지 못했어요. 파일로 저장을 써 주세요.'; } };
async function saveFile(filename, data, type = 'application/octet-stream') {
  let ok = true;
  try {
    if (window.claude?.use) { const dl = await window.claude.use('downloads'); if (!dl) throw 0; await dl.save({filename, data}); }
    else { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([data], {type})); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
  } catch { ok = false; }
  $('b-msg').textContent = ok ? '파일로 저장했어요.' : '저장하지 못했어요. 내용 복사를 써 주세요.'; return ok;
}
const cell = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s) && !(s in Calc.POINT)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const csv = () => '\ufeff' + [['학기', '과목', '학점', '성적', '영역', '국제어'], ...list().sort((a, b) => termSort(a.term) - termSort(b.term)).map(c => [c.term, c.name, c.credits, c.status === 'plan' ? '예정' : c.grade, catName(c.cat), c.intl ? '예' : ''])].map(r => r.map(cell).join(',')).join('\r\n');
$('b-save').onclick = () => saveFile(`나의대학계획-${Life.today()}.json`, dump());
$('b-csv').onclick = () => saveFile(`성적-${Life.today()}.csv`, csv());
function validBackup(j) {
  const id = k => /^[\w-]{1,60}$/.test(k), obj = x => x && typeof x === 'object' && !Array.isArray(x), cs = Object.entries(j.courses || {}), is = Object.entries(j.items || {});
  return cs.length + is.length > 0 && cs.every(([k, c]) => id(k) && obj(c) && typeof c.name === 'string' && Number.isFinite(+c.credits) && Data.cats.includes(c.cat) && (c.status === 'plan' || Calc.GRADES.includes(c.grade)))
    && is.every(([k, x]) => id(k) && obj(x) && Object.hasOwn(KINDS, x.kind) && typeof x.name === 'string');
}
$('b-file').onchange = async e => {
  try {
    const j = JSON.parse(await e.target.files[0].text()); if (!validBackup(j)) throw 0;
    for (const [k, c] of Object.entries(j.courses || {})) put('courses', k, c);
    for (const [k, x] of Object.entries(j.items || {})) put('items', k, x);
    if (j.settings && typeof j.settings === 'object') patchSettings(j.settings); else render();
    $('b-msg').textContent = `과목 ${Object.keys(j.courses || {}).length}개, 기록 ${Object.keys(j.items || {}).length}개를 불러왔어요.`;
  } catch { $('b-msg').textContent = '이 앱의 백업 파일이 아니에요.'; }
  e.target.value = '';
};

async function start(hot) {
  render();
  db = Cloud.on || Cloud.local ? await Cloud.connect() : window.claude?.use ? await window.claude.use('db').catch(() => null) : null;
  const slow = setTimeout(() => { if (!S.ready) notice('불러오는 데 시간이 걸리고 있어요. 계속 안 되면 새로고침해 주세요.'); }, 10000);
  if (!db) { clearTimeout(slow); S.ready = true; notice('저장소에 연결되지 않아서 지금 입력한 내용은 저장되지 않아요.'); render(); return; }
  const got = new Set();
  const typing = () => S.ready && main.contains(document.activeElement) && document.activeElement.matches('input:not([type=checkbox]),textarea');
  const go = k => {
    got.add(k); if (got.size < 3 || typing()) return;
    clearTimeout(slow); const first = !S.ready; S.ready = true; notice(Cloud.local ? '지금은 이 기기에만 저장돼요. 가끔 "설정"에서 전체 저장을 해 주세요.' : ''); render();
    if (first && hot?.course) openEditor(hot.course.id, hot.course.draft);
    if (first && hot?.item) openItem(hot.item.kind, hot.item.id, hot.item.draft);
    if (first && hot?.quick && $('quick')) $('quick').value = hot.quick;
  };
  const fail = e => { console.error(e); clearTimeout(slow); notice('저장된 내용을 불러오지 못했어요. 새로고침해 주세요.'); };
  for (const col of ['courses', 'items']) db.collection(col).onSnapshot(s => { if (s.metadata?.fromCache && !s.docs.length && !Cloud.on) return; const was = JSON.stringify(S[col]); S[col] = Object.fromEntries(s.docs.map(d => [d.id, {...d.data()}]).filter(([, x]) => col === 'courses' || Object.hasOwn(KINDS, x.kind))); if (got.has(col) && S.ready && was === JSON.stringify(S[col])) return; go(col); }, fail);
  db.doc('settings/main').onSnapshot(s => { if (s.metadata?.fromCache && !s.exists) { if (Cloud.on) notice('처음 한 번은 인터넷에 연결되어 있어야 해요.'); return; } const was = JSON.stringify(S.settings); S.settings = s.exists ? {...s.data()} : {}; if (got.has('settings') && S.ready && was === JSON.stringify(S.settings)) return; go('settings'); }, fail);
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({course: $('editor').open ? {id: editing, draft: courseDraft()} : null, item: $('item').open ? {kind: itemEdit.kind, id: itemEdit.id, draft: itemDraft()} : null, quick: $('quick')?.value || ''}));
hot?.ready ? hot.ready(start) : start(hot?.data);
