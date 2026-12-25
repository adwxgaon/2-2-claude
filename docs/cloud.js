// 독립 사이트용 로그인과 저장(Firebase). Claude 안에서 열면 쓰지 않는다.
const Cloud = (() => {
  const KEY = 'campus', guest = (() => { try { return !!localStorage.getItem('campus-guest'); } catch { return false; } })();
  const on = !window.claude && !!window.FIREBASE && !guest, local = !window.claude && !on; let auth, fs, uid;
  const saved = () => JSON.parse(localStorage.getItem(KEY) || '{}');
  // Firebase를 연결하기 전에는 이 기기의 브라우저에 저장한다
  function device() {
    const ls = [], fire = () => ls.forEach(f => f());
    try { saved(); localStorage.setItem(KEY + '-t', '1'); } catch (e) { console.error(e); return null; }
    navigator.storage?.persist?.().catch(() => {});
    addEventListener('storage', e => { if (e.key === KEY) fire(); });
    const change = f => { const all = saved(); f(all); localStorage.setItem(KEY, JSON.stringify(all)); };
    const watch = f => { ls.push(f); setTimeout(f); };
    return {
      doc: p => ({set: async d => change(a => { a[p] = d; }), delete: async () => change(a => { delete a[p]; }), onSnapshot: cb => watch(() => { const d = saved()[p]; cb({exists: !!d, data: () => d}); })}),
      collection: c => ({onSnapshot: cb => watch(() => cb({docs: Object.entries(saved()).filter(([k]) => k.startsWith(c + '/')).map(([k, d]) => ({id: k.split('/')[1], data: () => d}))}))}),
    };
  }
  // 기기에 적어둔 기록은 계정이 비어 있을 때 한 번 올린다
  async function moveUp(root) {
    const all = Object.entries(saved()); if (!all.length || !navigator.onLine) return;
    const [c, i] = await Promise.all(['courses', 'items'].map(k => root.collection(k).limit(1).get({source: 'server'}))); if (!c.empty || !i.empty) return;
    for (let n = 0; n < all.length; n += 400) { const b = fs.batch(); all.slice(n, n + 400).forEach(([p, d]) => { const [k, id] = p.split('/'); b.set(root.collection(k).doc(id), d); }); await b.commit(); }
    localStorage.setItem(KEY + '-old', localStorage.getItem(KEY)); localStorage.removeItem(KEY);
  }
  const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  const MSG = {'auth/invalid-email': '이메일을 다시 확인해 주세요.', 'auth/too-many-requests': '시도가 너무 많았어요. 잠시 뒤에 다시 해 주세요.', 'auth/network-request-failed': '인터넷에 연결되어 있지 않아요.'};
  const say = t => { if ($('login-msg')) $('login-msg').textContent = t; };
  function login() {
    document.body.classList.add('locked');
    main.innerHTML = `<h1>나의 대학 계획</h1><form class="login" data-submit="login"><label>이메일<input id="l-mail" type="email" autocomplete="username" required></label><label>비밀번호<input id="l-pw" type="password" autocomplete="current-password" required></label><p id="login-msg" class="warn" role="status"></p><button class="primary">로그인</button><button type="button" class="text" data-act="resetPw">비밀번호 재설정 메일 받기</button></form><p style="margin-top:32px">계정이 없으면 <button type="button" class="text" data-act="guest">로그인 없이 이 기기에만 저장하기</button></p>`;
  }
  async function connect() {
    try {
      await load('vendor/firebase-app-compat.js'); await load('vendor/firebase-auth-compat.js'); await load('vendor/firebase-firestore-compat.js');
      firebase.initializeApp(window.FIREBASE); auth = firebase.auth(); fs = firebase.firestore();
      fs.settings({ignoreUndefinedProperties: true, merge: true});
      if (location.hostname === 'localhost') { auth.useEmulator('http://localhost:9099', {disableWarnings: true}); fs.useEmulator('localhost', 8080); }
      await fs.enablePersistence({synchronizeTabs: true}).catch(() => notice('이 브라우저에서는 인터넷 없이 볼 수 없어요.'));
    } catch (e) { console.error(e); return null; }
    uid = await new Promise(ok => auth.onAuthStateChanged(u => { if (u) ok(u.uid); else if (uid) location.reload(); else login(); }));
    document.body.classList.remove('locked'); $('b-logout').hidden = false;
    if (main.querySelector('.login')) main.innerHTML = '<p class="quiet">저장된 내용을 불러오는 중이에요.</p>';
    const root = fs.collection('users').doc(uid);
    await moveUp(root).catch(e => { console.error(e); notice('이 기기에 있던 기록을 아직 올리지 못했어요. 새로고침하면 다시 시도해요.'); });
    const off = '인터넷이 끊겼어요. 적은 내용은 이 기기에 두었다가 연결되면 올려요.';
    const fail = e => { console.error(e); notice('저장하지 못했어요. 새로고침한 뒤 다시 해 주세요.'); };
    addEventListener('offline', () => notice(off)); addEventListener('online', () => notice('')); if (!navigator.onLine) setTimeout(notice, 1500, off);
    // 인터넷이 없으면 서버 응답이 오지 않으므로 저장 결과를 기다리지 않는다
    const wrap = r => ({set: async d => { r.set(d).catch(fail); }, delete: async () => { r.delete().catch(fail); }, onSnapshot: (cb, err) => r.onSnapshot({includeMetadataChanges: true}, cb, err)});
    return {doc: p => { const [c, id] = p.split('/'); return wrap(root.collection(c).doc(id)); }, collection: c => wrap(root.collection(c))};
  }
  acts.login = async () => { say(''); try { await auth.signInWithEmailAndPassword($('l-mail').value.trim(), $('l-pw').value); } catch (e) { say(MSG[e.code] || '이메일이나 비밀번호가 맞지 않아요.'); } };
  acts.resetPw = async () => { const m = $('l-mail').value.trim(); if (!m) return say('이메일을 먼저 적어 주세요.'); try { await auth.sendPasswordResetEmail(m); say('메일을 보냈어요. 스팸함도 확인해 주세요.'); } catch (e) { say(MSG[e.code] || '메일을 보내지 못했어요.'); } };
  acts.guest = () => { localStorage.setItem('campus-guest', '1'); location.reload(); };
  if (guest && window.FIREBASE && !window.claude) { $('b-login').hidden = false; $('b-login').onclick = () => { localStorage.removeItem('campus-guest'); location.reload(); }; }
  $('b-logout').onclick = async () => {
    const sent = await Promise.race([fs.waitForPendingWrites().then(() => true), new Promise(r => setTimeout(r, 4000, false))]);
    if (!sent) { $('b-msg').textContent = '아직 올리지 못한 내용이 있어요. 인터넷에 연결한 뒤 로그아웃해 주세요.'; return; }
    await fs.terminate(); await fs.clearPersistence().catch(() => {}); await auth.signOut(); location.reload();
  };
  if (!window.claude && 'serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(console.error);
  return {on, local, connect: () => local ? device() : connect()};
})();
