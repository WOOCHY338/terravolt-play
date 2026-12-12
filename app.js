import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const sb = createClient('https://fwrjikarvgdkxhvgeabe.supabase.co', 'sb_publishable_BQwdJ9zmaJcphYFKXvjunw_xnPBTuHe');
const $ = s => document.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const date = t => new Date(t).toLocaleString('ko-KR', { year: '2-digit', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
const short = t => { const d = new Date(t), n = new Date(); return d.toDateString() === n.toDateString() ? d.toTimeString().slice(0, 5) : `${d.getFullYear() % 100}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`; };
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2600); };
let user = null, admin = false, nickname = null, board = '';

document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());
document.querySelectorAll('dialog').forEach(d => d.onclick = e => { if (e.target === d) d.close(); });
const film = $('#film'), video = film.querySelector('video');
$('#play').onclick = () => { film.showModal(); video.play().catch(() => {}); };
film.onclose = () => { video.pause(); video.currentTime = 0; };
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
  document.querySelectorAll('.tabs button').forEach(a => a.setAttribute('aria-pressed', a === b));
  $('#screen').src = b.dataset.img; $('#screen').alt = b.textContent;
});

// 테마
const themeBtn = $('#themeBtn');
const paintTheme = () => themeBtn.textContent = document.documentElement.dataset.theme === 'dark' ? '라이트 모드' : '다크 모드';
themeBtn.onclick = () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = localStorage.theme = t; paintTheme(); };
paintTheme();

// 최신 릴리스 (로그인해야 다운로드)
let dlUrl = 'https://github.com/WOOCHY338/terravolt-play/releases/latest';
document.querySelectorAll('.dl').forEach(l => l.onclick = e => {
  e.preventDefault();
  if (!user) { toast('로그인한 회원만 다운로드할 수 있습니다'); setMode(false); authDlg.showModal(); return; }
  location.href = dlUrl;
});
let releases = null;
const relReady = fetch('https://api.github.com/repos/WOOCHY338/terravolt-play/releases?per_page=20').then(r => r.json()).then(list => (releases = Array.isArray(list) ? list.filter(x => !x.draft) : [])).catch(() => (releases = []));
function renderReleases() {
  const ul = $('#releases'); ul.replaceChildren();
  if (!releases?.length) { ul.append(el('li', 'muted', '아직 릴리스가 없습니다.')); return; }
  releases.forEach((r, i) => {
    const li = el('li'); const top = el('div', 'meta');
    top.append(el('span', 'badge' + (i ? '' : ' s1'), i ? r.tag_name : r.tag_name + ' · 최신'), el('time', '', date(r.published_at)));
    li.append(top, el('h3', '', r.name || r.tag_name));
    const body = (r.body || '').trim(); if (body) li.append(el('p', 'body', body.replace(/^#+\s*/gm, '').replace(/\*\*/g, '')));
    ul.append(li);
  });
}
document.querySelectorAll('.toc a').forEach(a => a.onclick = e => { e.preventDefault(); document.querySelector(a.getAttribute('href')).scrollIntoView({ behavior: 'smooth', block: 'start' }); });
relReady.then(list => list.find(x => !x.prerelease) || list[0]).then(r => {
  if (!r) return;
  const a = (r.assets || []).find(x => x.name.endsWith('.exe')) || (r.assets || [])[0];
  if (!a) return;
  dlUrl = a.browser_download_url;
  $('#spec').textContent = `Windows 64비트 · ${r.tag_name} · ${(a.size / 1048576).toFixed(1)} MB · 다운로드 ${a.download_count.toLocaleString()}회`;
}).catch(() => {});

// 로그인
let signup = false;
const authDlg = $('#auth');
const setMode = s => { signup = s; $('#authTitle').textContent = $('#authGo').textContent = s ? '회원가입' : '로그인'; $('#authSwap').textContent = s ? '이미 계정이 있나요? 로그인' : '계정이 없나요? 회원가입'; $('#authErr').textContent = ''; };
$('#authSwap').onclick = () => setMode(!signup);
$('#loginBtn').onclick = async () => {
  if (user) { await sb.auth.signOut(); toast('로그아웃했습니다'); return; }
  setMode(false); authDlg.showModal();
};
$('#authForm').onsubmit = async e => {
  e.preventDefault();
  const f = new FormData(e.target), cred = { email: f.get('email').trim(), password: f.get('password') };
  const { data, error } = signup ? await sb.auth.signUp(cred) : await sb.auth.signInWithPassword(cred);
  if (error) { $('#authErr').textContent = error.message.includes('Invalid login') ? '이메일 또는 비밀번호가 맞지 않습니다.' : /signup|Signups/i.test(error.message) ? '현재 신규 가입을 받지 않습니다.' : error.message; return; }
  if (signup && !data.session) { $('#authErr').textContent = '인증 메일을 보냈습니다. 메일의 링크를 누른 뒤 로그인하세요.'; return; }
  authDlg.close(); toast('로그인했습니다');
};
const need = () => { if (user && nickname) return true; if (!user) { setMode(false); authDlg.showModal(); } else $('#nick').showModal(); return false; };
$('#nickForm').onsubmit = async e => {
  e.preventDefault();
  const n = new FormData(e.target).get('nickname').trim();
  const { error } = await sb.from('profiles').upsert({ id: user.id, nickname: n });
  if (error) { $('#nickErr').textContent = error.code === '23505' ? '이미 쓰는 닉네임입니다.' : error.message; return; }
  nickname = n; $('#nick').close(); refreshMe();
};
async function refreshMe() {
  $('#loginBtn').textContent = user ? '로그아웃' : '로그인';
  $('#who').hidden = !user; $('#who').textContent = user ? (nickname || '닉네임 미설정') + (admin ? ' · 운영자' : '') : '';
  $('#newNotice').hidden = !admin;
  $('#reportTitle').textContent = admin ? '전체 신고 (운영자)' : '내 신고 내역';
}
sb.auth.onAuthStateChange((_, s) => setTimeout(async () => {
  user = s?.user || null; admin = false; nickname = null;
  if (user) {
    const [p, a] = await Promise.all([sb.from('profiles').select('nickname').eq('id', user.id).maybeSingle(), sb.rpc('is_admin')]);
    nickname = p.data?.nickname || null; admin = !!a.data;
    if (!nickname) $('#nick').showModal();
  }
  refreshMe(); route();
}));

// 공지
async function loadNotices(target, limit) {
  const { data } = await sb.from('notices').select('*').order('pinned', { ascending: false }).order('created_at', { ascending: false }).limit(limit);
  target.replaceChildren();
  if (!data?.length) { target.append(el('li', 'muted', '아직 공지가 없습니다.')); return; }
  for (const n of data) {
    const li = el('li', 'brow' + (n.pinned ? ' pin' : ''));
    li.append(el('span', 'c-cat', n.pinned ? '필독' : n.category), el('span', 'c-title', n.title), el('time', 'c-date', short(n.created_at)));
    if (limit > 5) {
      const body = el('p', 'body full', n.body); body.hidden = true; li.append(body);
      li.onclick = e => { if (e.target.tagName !== 'BUTTON') body.hidden = !body.hidden; };
      if (admin) { const d = el('button', 'link danger', '삭제'); d.onclick = async () => { if (confirm('이 공지를 삭제할까요?')) { await sb.from('notices').delete().eq('id', n.id); loadNotices(target, limit); } }; li.append(d); }
    }
    target.append(li);
  }
}
$('#newNotice').onclick = () => $('#noticeForm').hidden = !$('#noticeForm').hidden;
$('#noticeForm').onsubmit = async e => {
  e.preventDefault(); const f = new FormData(e.target);
  const { error } = await sb.from('notices').insert({ category: f.get('category'), title: f.get('title'), body: f.get('body'), pinned: !!f.get('pinned') });
  if (error) return toast(error.message);
  e.target.reset(); e.target.hidden = true; loadNotices($('#notices'), 50);
};

// 커뮤니티
$('#boardTabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; board = b.dataset.b; $('#boardTabs').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); loadPosts(); };
$('#newPost').onclick = () => { if (need()) $('#postForm').hidden = !$('#postForm').hidden; };
async function loadPosts() {
  let q = sb.from('posts').select('id,board,title,created_at,profiles(nickname),comments(count)').order('created_at', { ascending: false }).limit(50);
  if (board) q = q.eq('board', board);
  const { data } = await q, ul = $('#posts');
  ul.replaceChildren();
  if (!data?.length) { ul.append(el('li', 'muted', '첫 글을 남겨 보세요.')); return; }
  for (const p of data) {
    const li = el('li'), a = el('a', 'brow'); a.href = '#post/' + p.id;
    const t = el('span', 'c-title', p.title); const c = p.comments?.[0]?.count; if (c) t.append(el('em', '', ` [${c}]`));
    a.append(el('span', 'c-no', p.id), el('span', 'c-cat', p.board), t, el('span', 'c-who', p.profiles?.nickname || '-'), el('time', 'c-date', short(p.created_at)));
    li.append(a); ul.append(li);
  }
}
$('#postForm').onsubmit = async e => {
  e.preventDefault(); if (!need()) return; const f = new FormData(e.target);
  const { data, error } = await sb.from('posts').insert({ board: f.get('board'), title: f.get('title'), body: f.get('body') }).select('id').single();
  if (error) return toast(error.message);
  e.target.reset(); e.target.hidden = true; location.hash = '#post/' + data.id;
};
async function loadPost(id) {
  const { data: p } = await sb.from('posts').select('*,profiles(nickname)').eq('id', id).maybeSingle();
  const art = $('#postBody'); art.replaceChildren();
  if (!p) { art.append(el('p', 'muted', '삭제되었거나 없는 글입니다.')); $('#comments').replaceChildren(); return; }
  const top = el('div', 'meta'); top.append(el('span', 'badge', p.board), el('span', '', p.profiles?.nickname || ''), el('time', '', date(p.created_at)));
  art.append(top, el('h2', '', p.title), el('p', 'body', p.body));
  const yt = p.body.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/))([\w-]{11})/);
  if (yt) { const f = el('iframe', 'yt'); f.src = 'https://www.youtube-nocookie.com/embed/' + yt[1]; f.allowFullscreen = true; art.append(f); }
  if (user && (user.id === p.author || admin)) { const d = el('button', 'link danger', '글 삭제'); d.onclick = async () => { if (confirm('삭제할까요?')) { await sb.from('posts').delete().eq('id', id); location.hash = '#board'; } }; art.append(d); }
  loadComments(id);
}
async function loadComments(id) {
  const { data } = await sb.from('comments').select('*,profiles(nickname)').eq('post_id', id).order('created_at');
  const ul = $('#comments'); ul.replaceChildren(); $('#cCount').textContent = `댓글 ${data?.length || 0}`;
  for (const c of data || []) {
    const li = el('li'); const top = el('div', 'meta'); top.append(el('b', '', c.profiles?.nickname || ''), el('time', '', date(c.created_at)));
    if (user && (user.id === c.author || admin)) { const d = el('button', 'link danger', '삭제'); d.onclick = async () => { await sb.from('comments').delete().eq('id', c.id); loadComments(id); }; top.append(d); }
    li.append(top, el('p', '', c.body)); ul.append(li);
  }
}
$('#commentForm').onsubmit = async e => {
  e.preventDefault(); if (!need()) return;
  const id = +location.hash.split('/')[1], f = new FormData(e.target);
  const { error } = await sb.from('comments').insert({ post_id: id, body: f.get('body') });
  if (error) return toast(error.message);
  e.target.reset(); loadComments(id);
};

// 신고
const STATUS = ['접수', '검토중', '처리완료', '기각'];
$('#reportForm').onsubmit = async e => {
  e.preventDefault(); if (!user) { setMode(false); authDlg.showModal(); return; }
  const f = Object.fromEntries(new FormData(e.target));
  const { error } = await sb.from('reports').insert(f);
  if (error) return toast(error.message);
  e.target.reset(); toast('신고가 접수되었습니다'); loadReports();
};
async function loadReports() {
  const ul = $('#reports'); ul.replaceChildren();
  if (!user) { ul.append(el('li', 'muted', '로그인하면 신고 내역을 볼 수 있습니다.')); return; }
  const { data } = await sb.from('reports').select('*').order('created_at', { ascending: false }).limit(100);
  if (!data?.length) { ul.append(el('li', 'muted', '신고 내역이 없습니다.')); return; }
  for (const r of data) {
    const li = el('li'); const top = el('div', 'meta');
    top.append(el('span', 'badge s' + STATUS.indexOf(r.status), r.status), el('span', 'badge', r.kind), el('time', '', date(r.created_at)));
    li.append(top, el('strong', '', '대상: ' + r.suspect + (r.played_at ? ` · ${r.played_at}` : '')), el('p', 'body', r.detail));
    if (r.evidence) { const a = el('a', 'more', '증거 보기'); a.href = /^https?:\/\//.test(r.evidence) ? r.evidence : '#report'; a.target = '_blank'; a.rel = 'noopener'; li.append(a); }
    if (r.answer) li.append(el('p', 'answer', '운영자 답변: ' + r.answer));
    if (admin) {
      const row = el('div', 'row'); const s = el('select');
      STATUS.forEach(x => { const o = el('option', '', x); o.selected = x === r.status; s.append(o); });
      const ans = el('input'); ans.placeholder = '답변'; ans.value = r.answer || '';
      const b = el('button', 'primary', '저장');
      b.onclick = async () => { const { error } = await sb.from('reports').update({ status: s.value, answer: ans.value || null }).eq('id', r.id); toast(error ? error.message : '저장했습니다'); loadReports(); };
      row.append(s, ans, b); li.append(row);
    }
    ul.append(li);
  }
}

// 라우팅
function route() {
  const [view, id] = (location.hash.slice(1) || 'home').split('/');
  const v = document.querySelector(`[data-view="${view}"]`) ? view : 'home';
  document.querySelectorAll('[data-view]').forEach(s => s.hidden = s.dataset.view !== v);
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.hash === '#' + (v === 'post' ? 'board' : v)));
  if (v === 'home') loadNotices($('#homeNotices'), 4);
  if (v === 'notice') loadNotices($('#notices'), 50);
  if (v === 'board') loadPosts();
  if (v === 'post') loadPost(+id);
  if (v === 'report') loadReports();
  if (v === 'updates') relReady.then(renderReleases);
  window.scrollTo(0, 0);
}
addEventListener('hashchange', route);
route();
