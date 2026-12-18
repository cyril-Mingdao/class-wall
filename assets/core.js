/*! 課堂互動牆 — © 2026 詹宗龍（臺中明道中學）保留一切權利。 */
/**
 * core.js — 投影頁（index.html）與學生頁（join.html）共用：Firebase、登入、教室碼、資料訂閱、小工具。
 *
 * 身分模型（沿用 taigi-buzzer）：
 *   - 教師：Google 登入，信箱必須在 TEACHERS；真正擋得住的是 database.rules.json 的同一份白名單。
 *   - 學生：匿名登入；學生頁用獨立的 Firebase app 名稱，不會跟同一台電腦的教師登入互相覆蓋。
 *   - 監看分頁：index.html?view=public，老師已登入也強制顯示不含控制的公開投影。
 *
 * 資料（Realtime Database，與電子白板／搶答器共用 cyril-mingdao 專案）：
 *   wallRooms/{rid}/meta                 教室設定與目前題目
 *   wallRooms/{rid}/qs/{round}           每一題的題目文字與類型（可切回舊題）
 *   wallRooms/{rid}/players/{uid}        學生 { name:"5號 王小明", cls, joinedAt }
 *   wallRooms/{rid}/posts/{round}/{pid}  學生輸入 { uid, text, at, ok?, hide?, pin?, done? }
 *   wallRooms/{rid}/likes/{round}/{pid}/{uid}  提問按讚
 *   wallRooms/{rid}/presence|kicked/{uid}
 *   wallOwners/{uid}/{rid}、wallLive/{rid}     老師的教室清單、公開教室清單摘要
 */

const SDK = 'https://www.gstatic.com/firebasejs/10.12.5';
/** 網站版本：改版時連同各頁 import／CSS 的 ?v= 一起調高，手機才不會讀到快取舊檔 */
export const APP_VERSION = '4';

export const TEACHERS = [
  'cyril@ms.mingdao.edu.tw',
  'peichi.liu@ms.mingdao.edu.tw',
  'suyu.chang@ms.mingdao.edu.tw',
  'mike.hsu@ms.mingdao.edu.tw',
];
export const isTeacherEmail = (email) => TEACHERS.includes(String(email || '').toLowerCase());
export const isTeacherUser = (u) => !!u && !u.isAnonymous && isTeacherEmail(u.email);
export const teacherName = (u) => String((u && (u.displayName || u.email)) || '老師').slice(0, 40);

/* ── 教室碼：6 碼，去掉 0/O/1/I/L（抄在黑板上不會認錯） ── */
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const newRoomId = () => Array.from({ length: 6 }, () => ALPHABET[(Math.random() * ALPHABET.length) | 0]).join('');
export const normalizeRoom = (s) => String(s || '').toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 6);

/* ── 班級清單（與搶答器相同） ── */
const range = (prefix, n) => Array.from({ length: n }, (_, i) => prefix + (i + 1));
export const DEPARTMENTS = [
  { name: '高中部', classes: range('高一', 12) },
  { name: '技高部', classes: [...range('商二', 4), ...range('餐二', 3), ...range('廣二', 3), ...range('美二', 2),
    ...range('英二', 2), ...range('訊二', 2), ...range('子二', 2), ...range('觀二', 1)] },
  { name: '國中部', classes: [...range('國一', 20), ...range('國二', 20)] },
  { name: '國際部', classes: ['701', '702', '1001', '1002'] },
];
export const OTHER_CLASS = '其他';

/* ── 題型與預設值 ── */
export const KINDS = { wall: '便利貼', cloud: '文字雲', qa: '提問', feel: '情緒' };
export const KIND_ICON = { wall: '🗒', cloud: '☁', qa: '🙋', feel: '💗' };
export const KIND_HINT = {
  wall: '每則輸入一張便利貼，投影在牆上',
  cloud: '輸入短短的詞，越多人寫一樣的字越大',
  qa: '提出問題，同學可以按 👍 讓好問題往上排',
  feel: '點選符合你感受的情緒詞（正面／負面）',
};
export const TEXT_MAX = 140;
export const PROMPT_MAX = 200;
export const DEFAULT_META = {
  round: '1',          // 目前題號（字串，規則要跟路徑 $round 比對）
  prompt: '',          // 題目文字
  kind: 'wall',        // wall 便利貼｜cloud 文字雲｜qa 提問｜feel 情緒（v03，學生點選情緒詞）
  state: 'open',       // open 開放輸入｜closed 暫停輸入
  veil: false,         // true：投影先不顯示學生的字（老師按「公開」再顯示）
  moderate: false,     // true：老師審核通過才出現在投影
  anon: false,         // true：投影不顯示姓名
  maxPer: 3,           // 每人每題最多幾則（1～20）
  focus: '',           // 放大顯示的那一則 pid（空字串＝沒有）
  feelView: 'cloud',   // v05 情緒題投影：cloud 文字雲｜split 二分法｜quad 象限分布（老師切換）
};

/* ── Firebase ── */
let fb = null;
export async function loadFirebase({ appName } = {}) {
  // 本機測試：?mock=1 改用 tests/mock-firebase.js（tests/ 不部署，正式站上這段不會生效）
  try {
    const q = new URL(location.href).searchParams.get('mock');
    if (q === '1') localStorage.setItem('wall.mock', '1');
    if (q === '0') localStorage.removeItem('wall.mock');
    if (localStorage.getItem('wall.mock') === '1') {
      const { createMock } = await import('../tests/mock-firebase.js');
      fb = createMock(appName || 'default');
      return fb;
    }
  } catch {}
  let cfg;
  try {
    cfg = await import('../config/firebase-config.js?v=6');
  } catch {
    throw Object.assign(new Error('NO_CONFIG'), { code: 'NO_CONFIG' });
  }
  const [appMod, authMod, dbMod] = await Promise.all([
    import(`${SDK}/firebase-app.js`),
    import(`${SDK}/firebase-auth.js`),
    import(`${SDK}/firebase-database.js`),
  ]);
  const app = appMod.initializeApp(cfg.firebaseConfig, appName || '[DEFAULT]');
  const auth = authMod.getAuth(app);
  const db = dbMod.getDatabase(app);
  fb = { app, auth, db, ...authMod, ...dbMod };
  fb.onValue(fb.ref(db, '.info/serverTimeOffset'), (s) => { serverOffset = s.val() || 0; });
  return fb;
}
let serverOffset = 0;
export const serverNow = () => Date.now() + serverOffset;

export function currentUser() {
  return new Promise((resolve) => {
    const off = fb.onAuthStateChanged(fb.auth, (u) => { off(); resolve(u); });
  });
}

export async function googleSignIn() {
  const provider = new fb.GoogleAuthProvider();
  provider.setCustomParameters({ hd: 'ms.mingdao.edu.tw', prompt: 'select_account' });
  // 只用彈出視窗：轉址登入在 github.io ≠ firebaseapp.com 時會被瀏覽器的第三方儲存限制吃掉登入結果
  return (await fb.signInWithPopup(fb.auth, provider)).user;
}

export function authErrorText(e) {
  const c = e && e.code;
  if (c === 'auth/popup-closed-by-user') return '登入視窗被關掉了，再按一次試試。';
  if (c === 'auth/popup-blocked') return '瀏覽器擋住了登入視窗，請允許此網站的彈出式視窗後再按一次。';
  if (c === 'auth/unauthorized-domain') return `這個網址還沒加進 Firebase「已授權網域」：${location.hostname}`;
  if (c === 'auth/admin-restricted-operation') return 'Firebase Console 還沒啟用「匿名」登入。';
  if (c === 'PERMISSION_DENIED' || /permission/i.test(e && e.message)) return '資料庫拒絕這個動作（權限不足）。';
  return `發生錯誤：${(e && (e.code || e.message)) || e}`;
}

/** 啟動 Firebase；沒有設定檔時顯示說明並回傳 null。 */
export async function bootFirebase(root, opts) {
  try {
    const f = await loadFirebase(opts);
    return { fb: f, user: await currentUser() };
  } catch (e) {
    if (e.code === 'NO_CONFIG') {
      root.innerHTML = `<div class="card center narrow"><h2>尚未設定 Firebase</h2>
        <p>請把 <code>config/firebase-config.example.js</code> 複製成 <code>config/firebase-config.js</code> 並填入專案設定，詳見 README.md。</p></div>`;
      return null;
    }
    throw e;
  }
}

/* ── 教室訂閱：整理成畫面好用的狀態 ── */
export function watchRoom(f, rid, onChange) {
  return f.onValue(f.ref(f.db, `wallRooms/${rid}`), (snap) => {
    const v = snap.val();
    if (!v || !v.meta) return onChange(null);
    const meta = { ...DEFAULT_META, ...v.meta };
    const round = meta.round;
    const likes = (v.likes || {})[round] || {};
    const posts = Object.entries((v.posts || {})[round] || {})
      .filter(([, p]) => p && p.text)
      .map(([pid, p]) => ({ pid, ...p, likes: Object.keys(likes[pid] || {}).length, likedBy: likes[pid] || {} }));
    onChange({
      rid, meta, round, posts,
      players: v.players || {},
      presence: v.presence || {},
      kicked: v.kicked || {},
      qs: v.qs || {},
      allPosts: v.posts || {},
      allLikes: v.likes || {},
    });
  });
}

/** 投影上看得到的貼文：隱藏的不顯示；審核模式只顯示已通過的。 */
export const visiblePosts = (s) => s.posts.filter((p) => !p.hide && (!s.meta.moderate || p.ok));
/** 待審核（審核模式下尚未通過、也沒被隱藏）。 */
export const pendingPosts = (s) => (s.meta.moderate ? s.posts.filter((p) => !p.ok && !p.hide) : []);

/** 貼文排序：置頂優先；提問依讚數，已回答排最後；其他依時間（新的在前）。 */
export function sortPosts(list, kind) {
  return [...list].sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0)
    || (kind === 'qa' ? ((a.done ? 1 : 0) - (b.done ? 1 : 0) || b.likes - a.likes) : 0)
    || b.at - a.at);
}

/** 貼文 id：時間＋uid 前段＋亂數，依字典序大致等於時間順序（不用 push，假資料庫也能用）。 */
export const newPostId = (uid) => `${Date.now().toString(36)}${String(uid).replace(/[^A-Za-z0-9]/g, '').slice(0, 5)}${Math.random().toString(36).slice(2, 6)}`;

/* ── 小工具 ── */
export const $ = (sel, root = document) => root.querySelector(sel);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const cleanClassName = (v) => String(v || '').replace(/[\\/:*?"<>|\r\n]/g, '').trim().slice(0, 20);
export const cleanText = (v, max = TEXT_MAX) => String(v || '').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
export const playerLabel = (p) => [p && p.cls && p.cls !== OTHER_CLASS ? p.cls : '', p && p.name].filter(Boolean).join(' ');
export const seatOf = (p) => { const mt = /^(\d{1,2})號 /.exec(String(p?.name || '')); return mt ? Number(mt[1]) : Infinity; };
export const rocDate = (d = new Date()) => `${d.getFullYear() - 1911}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
export const hhmm = (t) => new Date(t).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false });
/** 全形數字轉半形、只留數字。 */
export const digits = (v, n = 2) => String(v || '').replace(/[０-９]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0xFEE0)).replace(/\D/g, '').slice(0, n);

/** 只在 HTML 字串有變時才替換（避免打字、下拉選單被重繪打斷）；有替換回傳 true。 */
export function patch(el, html) {
  if (!el || el._html === html) return false;
  const a = document.activeElement;
  const key = a && el.contains(a) ? a.getAttribute('data-keep-focus') : null;
  const keepVal = key ? a.value : null;
  const sel = key ? [a.selectionStart, a.selectionEnd] : null;
  el._html = html; el.innerHTML = html;
  if (key) {
    const n = el.querySelector(`[data-keep-focus="${key}"]`);
    if (n) { n.value = keepVal; n.focus(); try { n.setSelectionRange(sel[0], sel[1]); } catch {} }
  }
  return true;
}

export function toast(msg, ms = 2600) {
  let box = $('#toast');
  if (!box) { box = document.createElement('div'); box.id = 'toast'; document.body.appendChild(box); }
  box.textContent = msg;
  box.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => box.classList.remove('show'), ms);
}

/** 頁內對話框，取代 confirm()／prompt()（瀏覽器的「網站顯示」視窗可能被封鎖）。 */
export function ask({ title = '', message = '', ok = '確定', cancel = '取消', danger = false, input = null, maxlength = 20, alt = '', altDanger = false } = {}) {
  return new Promise((resolve) => {
    const m = document.createElement('div');
    m.className = 'modal';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.innerHTML = `
      <div class="card dialog">
        ${title ? `<h3>${esc(title)}</h3>` : ''}
        ${message ? `<p>${esc(message)}</p>` : ''}
        ${input != null ? `<input class="dlg-input" maxlength="${maxlength}" value="${esc(input)}" autocomplete="off">` : ''}
        <div class="dlg-actions">
          <button class="btn" data-r="0">${esc(cancel)}</button>
          ${alt ? `<button class="btn ${altDanger ? 'btn-danger' : ''}" data-r="2">${esc(alt)}</button>` : ''}
          <button class="btn ${danger ? 'btn-danger' : 'btn-yellow'}" data-r="1">${esc(ok)}</button>
        </div>
      </div>`;
    const inp = m.querySelector('.dlg-input');
    const done = (v) => { document.removeEventListener('keydown', onKey, true); m.remove(); resolve(v); };
    const yes = () => done(inp ? inp.value : true);
    const no = () => done(inp ? null : false);
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); no(); }
      if (e.key === 'Enter') { e.preventDefault(); yes(); }
    };
    m.addEventListener('click', (e) => {
      if (e.target === m) return no();
      const b = e.target.closest('[data-r]');
      if (b && b.dataset.r === '2') return done('alt');
      if (b) (b.dataset.r === '1' ? yes : no)();
    });
    document.addEventListener('keydown', onKey, true);
    document.body.appendChild(m);
    if (inp) { inp.focus(); inp.select(); } else m.querySelector('[data-r="1"]').focus();
  });
}

/** 帳號選單（切換帳號／登出）。 */
export function mountAccountMenu(f, user) {
  const who = $('#who');
  if (!who) return;
  who.innerHTML = `
    <button class="btn sm acct-btn" id="acctBtn" aria-haspopup="menu" aria-expanded="false">
      <span class="acct-mail">${esc(user.email)}</span> ▾</button>
    <div class="acct-menu" id="acctMenu" role="menu" hidden>
      <button role="menuitem" data-acct="switch">⇄ 切換帳號</button>
      <button role="menuitem" data-acct="out">⏻ 登出</button>
    </div>`;
  const btn = $('#acctBtn', who);
  const menu = $('#acctMenu', who);
  const toggle = (open) => { menu.hidden = !open; btn.setAttribute('aria-expanded', String(open)); };
  btn.onclick = (e) => { e.stopPropagation(); toggle(menu.hidden); };
  document.addEventListener('click', (e) => { if (!who.contains(e.target)) toggle(false); });
  menu.onclick = async (e) => {
    const a = e.target.closest('[data-acct]');
    if (!a) return;
    toggle(false);
    try {
      if (a.dataset.acct === 'switch') await googleSignIn();
      else await f.signOut(f.auth);
      location.reload();
    } catch (err) { if (err.code !== 'auth/popup-closed-by-user') toast(authErrorText(err)); }
  };
}

/* ── QR code（qrcodejs 由頁面載入） ── */
const qrCache = new Map();
export function qrImg(text) {
  if (!qrCache.has(text)) {
    const box = document.createElement('div');
    new QRCode(box, { text, width: 512, height: 512, correctLevel: QRCode.CorrectLevel.M });
    const c = box.querySelector('canvas');
    qrCache.set(text, c ? c.toDataURL() : (box.querySelector('img') || {}).src);
  }
  return `<img alt="QR code" src="${qrCache.get(text)}">`;
}
