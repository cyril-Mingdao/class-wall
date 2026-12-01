/*! 課堂互動牆 — © 2026 詹宗龍（臺中明道中學）保留一切權利。 */
/**
 * wall.js — 投影舞台的畫面：便利貼牆、文字雲、提問（按讚排序）、放大顯示。
 * 教師模式（owner）每則貼文多一排管理鈕：data-act＝pin 置頂｜focus 放大｜done 已回答｜hide 隱藏｜del 刪除｜ok 通過審核。
 */
import { esc, playerLabel, visiblePosts, pendingPosts, sortPosts, KINDS, KIND_ICON, hhmm } from './core.js?v=3';
import { FEELINGS, FEEL_INDEX } from './feel.js?v=3';

const nameOf = (s, p) => (s.meta.anon ? '' : playerLabel(s.players[p.uid]) || '（已離開）');

/** 一則貼文的管理鈕（教師模式）。 */
function actsHTML(s, p, { qa = false, pending = false } = {}) {
  if (pending) {
    return `<span class="p-acts always">
      <button class="btn sm btn-yellow" data-act="ok" data-pid="${p.pid}">✓ 顯示</button>
      <button class="btn sm danger" data-act="hide" data-pid="${p.pid}">✕ 不顯示</button></span>`;
  }
  return `<span class="p-acts">
    <button class="btn sm${p.pin ? ' on' : ''}" data-act="pin" data-pid="${p.pid}" title="置頂">📌</button>
    <button class="btn sm" data-act="focus" data-pid="${p.pid}" title="放大顯示">🔍</button>
    ${qa ? `<button class="btn sm${p.done ? ' on' : ''}" data-act="done" data-pid="${p.pid}" title="標記已回答">✔</button>` : ''}
    <button class="btn sm" data-act="hide" data-pid="${p.pid}" title="從投影隱藏">🙈</button>
    <button class="btn sm danger" data-act="del" data-pid="${p.pid}" title="刪除">🗑</button></span>`;
}

/** 便利貼牆：置頂在前，其餘新的在前。 */
function wallHTML(s, owner) {
  const list = sortPosts(visiblePosts(s), 'wall');
  if (!list.length) return emptyHTML(s);
  return `<div class="stks">${list.map((p, i) => `
    <article class="stk n${hashColor(p.pid)}${p.pin ? ' pin' : ''}" data-pid="${p.pid}">
      ${p.pin ? '<span class="pin-tag">📌</span>' : ''}
      <div class="n-text">${esc(p.text)}</div>
      <div class="n-foot"><span class="n-name">${esc(nameOf(s, p))}</span>${owner ? actsHTML(s, p) : ''}</div>
    </article>`).join('')}</div>`;
}

/** 提問：讚數多的在上，已回答的變暗排最後；置頂＝「正在回答」。 */
function qaHTML(s, owner) {
  const list = sortPosts(visiblePosts(s), 'qa');
  if (!list.length) return emptyHTML(s);
  return `<ol class="qa">${list.map((p) => `
    <li class="${p.pin ? 'pin' : ''}${p.done ? ' done' : ''}" data-pid="${p.pid}">
      <span class="qa-likes"><b>${p.likes}</b><small>👍</small></span>
      <div class="qa-body">
        ${p.pin ? '<span class="qa-now">正在回答</span>' : ''}
        <div class="qa-text">${esc(p.text)}</div>
        <div class="qa-foot"><span>${esc(nameOf(s, p))}</span><span class="muted">${hhmm(p.at)}</span>${p.done ? '<span class="qa-done">✔ 已回答</span>' : ''}</div>
      </div>
      ${owner ? actsHTML(s, p, { qa: true }) : ''}
    </li>`).join('')}</ol>`;
}

/** 文字雲用的詞：去頭尾空白與句尾標點、英文不分大小寫，一樣的字合併計數。 */
export const cloudKey = (t) => String(t).trim().replace(/\s+/g, ' ').replace(/[。，、！？!?.,~～…]+$/u, '').toLowerCase();
function cloudTerms(list) {
  const m = new Map();
  for (const p of list) {
    const k = cloudKey(p.text);
    if (!k) continue;
    const e = m.get(k) || { text: p.text.trim().replace(/\s+/g, ' ').replace(/[。，、！？!?.,~～…]+$/u, ''), n: 0, pids: [] };
    e.n += 1; e.pids.push(p.pid);
    m.set(k, e);
  }
  return [...m.values()].sort((a, b) => b.n - a.n || a.text.localeCompare(b.text, 'zh-Hant')).slice(0, 120);
}
function cloudHTML(s, owner) {
  const terms = cloudTerms(visiblePosts(s));
  if (!terms.length) return emptyHTML(s);
  const max = terms[0].n;
  return `<div class="cloud" data-cloud>${terms.map((t, i) => `
    <span class="cw c${i % 5}" data-w="${(t.n / max).toFixed(3)}" data-n="${t.n}" title="${t.n} 人">${esc(t.text)}${t.n > 1 ? `<sup>${t.n}</sup>` : ''}</span>`).join('')}</div>`;
}

/** 情緒：左正面、右負面，各自一朵文字雲（字下方小字臺羅），標題列顯示人次與比例。 */
function feelHTML(s) {
  const list = visiblePosts(s);
  if (!list.length) return emptyHTML(s);
  const side = { pos: [], neg: [] };
  for (const p of list) { const f = FEEL_INDEX.get(p.text.trim()); (f ? side[f.side] : side.pos).push(p); }
  const total = list.length;
  const col = (k) => {
    const terms = cloudTerms(side[k]);
    const max = terms.length ? terms[0].n : 1;
    const pct = Math.round((side[k].length / total) * 100);
    return `<section class="feel-col ${k}">
      <h2 class="feel-head"><span>${FEELINGS[k].icon} ${FEELINGS[k].label}</span><b>${side[k].length}</b><small>人次・${pct}%</small></h2>
      ${terms.length ? `<div class="cloud" data-cloud>${terms.map((t, i) => {
        const f = FEEL_INDEX.get(t.text);
        return `<span class="cw ${k}${i % 3}" data-w="${(t.n / max).toFixed(3)}" title="${t.n} 人">${esc(t.text)}${t.n > 1 ? `<sup>${t.n}</sup>` : ''}${f ? `<small class="cw-tl">${esc(f.tl)}</small>` : ''}</span>`;
      }).join('')}</div>` : '<div class="bigmsg sm">還沒有人選</div>'}
    </section>`;
  };
  return `<div class="feel-wall">
    <div class="feel-bar" title="正面 ${side.pos.length}・負面 ${side.neg.length}"><i style="flex:${side.pos.length || 0.0001}"></i><i class="n" style="flex:${side.neg.length || 0.0001}"></i></div>
    <div class="feel-cols">${col('pos')}${col('neg')}</div></div>`;
}

function emptyHTML(s) {
  if (s.meta.state !== 'open') return '<div class="bigmsg">目前暫停輸入</div>';
  return `<div class="bigmsg">等待大家輸入…<small>${esc(KIND_ICON[s.meta.kind] || '')} ${esc(KINDS[s.meta.kind] || '')}</small></div>`;
}

/** 依 pid 固定給一個便利貼顏色（0～3）。 */
function hashColor(pid) {
  let h = 0;
  for (const c of String(pid)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 4;
}

/** 舞台主體。veil＝老師暫時不公開：投影只顯示則數；教師模式照常看得到（上方有提示）。 */
export function stageHTML(s, { owner = false } = {}) {
  if (s.meta.veil && !owner) {
    const n = s.posts.filter((p) => !p.hide).length;
    return `<div class="bigmsg veil">🙈 已收到 <b>${n}</b> 則<small>老師公開後才會顯示</small></div>`;
  }
  const k = s.meta.kind;
  const body = k === 'cloud' ? cloudHTML(s, owner) : k === 'qa' ? qaHTML(s, owner) : k === 'feel' ? feelHTML(s) : wallHTML(s, owner);
  return `${owner && s.meta.veil ? '<div class="veil-bar">🙈 目前投影「不公開」，學生畫面與監看分頁只看到則數</div>' : ''}${body}`;
}

/** 待審核清單（教師模式控制區）。 */
export function pendingHTML(s) {
  const list = pendingPosts(s).sort((a, b) => a.at - b.at);
  if (!s.meta.moderate) return '';
  return `<div class="pend">
    <div class="row between"><h3>待審核（${list.length}）</h3>
      ${list.length ? '<button class="btn sm btn-yellow" data-act="okAll">全部顯示</button>' : ''}</div>
    ${list.length ? `<ul class="pend-list">${list.map((p) => `<li data-pid="${p.pid}">
      <div class="pl-text">${esc(p.text)}<small>${esc(playerLabel(s.players[p.uid]) || '')}</small></div>
      ${actsHTML(s, p, { pending: true })}</li>`).join('')}</ul>` : '<p class="muted">沒有待審核的貼文</p>'}
  </div>`;
}

/** 放大顯示（meta.focus）：投影、監看分頁、學生手機都看得到。 */
export function focusHTML(s, { owner = false } = {}) {
  const p = s.meta.focus && s.posts.find((x) => x.pid === s.meta.focus);
  if (!p || p.hide || (s.meta.veil && !owner)) return '';
  const name = nameOf(s, p);
  return `<div class="focus-layer" data-focus-layer>
    <div class="focus-card">
      <div class="f-text">${esc(p.text)}</div>
      <div class="f-foot">${name ? `<span>${esc(name)}</span>` : ''}${s.meta.kind === 'qa' ? `<span>👍 ${p.likes}</span>` : ''}</div>
      ${owner ? '<button class="btn btn-yellow" data-act="unfocus">✕ 關閉放大</button>' : ''}
    </div></div>`;
}

/**
 * 文字雲排版：阿基米德螺線由中心往外找空位（矩形不重疊）；放不下就整體縮小字級重排。
 * 只用 opacity 淡入，不用 transform 動畫（量尺寸時 transform 會讓量到的大小不準）。
 */
export function layoutCloud(root) {
  root.querySelectorAll('[data-cloud]').forEach(layoutOne);
}
function layoutOne(box) {
  const W = box.clientWidth, H = box.clientHeight;
  if (W < 40 || H < 40) return;
  const words = [...box.querySelectorAll('.cw')];
  const base = Math.min(W / (box.closest('.feel-col') ? 5 : 7), H / 4.2, 140);
  for (let scale = 1, tries = 0; tries < 10; tries++, scale *= 0.86) {
    const placed = [];
    let ok = true;
    for (const [i, el] of words.entries()) {
      const w = Number(el.dataset.w) || 0;
      el.style.fontSize = `${Math.max(12, base * scale * (0.22 + 0.78 * Math.sqrt(w)))}px`;
      el.style.left = '0px'; el.style.top = '0px';
      const ew = el.offsetWidth + 6, eh = el.offsetHeight + 2;
      let hit = null;
      for (let t = 0; t < 900; t++) {
        const a = t * 0.35, r = 4 * a;
        const x = W / 2 + r * Math.cos(a) * 1.5 - ew / 2;
        const y = H / 2 + r * Math.sin(a) - eh / 2;
        if (x < 0 || y < 0 || x + ew > W || y + eh > H) continue;
        if (placed.every((q) => x + ew <= q.x || q.x + q.w <= x || y + eh <= q.y || q.y + q.h <= y)) { hit = { x, y, w: ew, h: eh }; break; }
      }
      if (!hit) { if (i < 40) { ok = false; break; } el.style.visibility = 'hidden'; continue; }
      el.style.visibility = '';
      el.style.left = `${hit.x + 3}px`; el.style.top = `${hit.y + 1}px`;
      placed.push(hit);
    }
    if (ok) { box.classList.add('ready'); return; }
  }
  box.classList.add('ready');
}
