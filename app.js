(() => {
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $('#app');
let C = null;

/* ---------- state (this device only) ---------- */
const KEY = 'cnDictation3.v1';
let store = null, mem = null;
try { store = window.localStorage; store.setItem('__t', '1'); store.removeItem('__t'); } catch (e) { store = null; }
const fresh = () => ({ act: {}, wrong: {}, mocks: [] });
function load() { try { const v = store && JSON.parse(store.getItem(KEY)); if (v && v.act) return { ...fresh(), ...v }; } catch (e) {} return mem || fresh(); }
function save() { mem = S; try { if (store) store.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
let S = load();

/* ---------- helpers ---------- */
const HOST = { susu: 'Susu', neko: 'Neko', bobo: 'Bobo' };
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const svg = (id, cls = '') => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
const backBtn = '<button class="back" id="back" aria-label="返回" data-testid="button-back"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>';
const starStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const chars = t => Array.from(t);
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 1900); }
function confetti() {
  const box = document.createElement('div'); box.className = 'confetti'; const ids = ['heart', 'star', 'paw', 'heart'];
  for (let i = 0; i < 36; i++) { const c = document.createElement('i'); c.innerHTML = `<svg><use href="#${ids[i % 4]}"/></svg>`; c.style.left = Math.random() * 100 + 'vw'; c.style.animationDelay = Math.random() * .6 + 's'; box.appendChild(c); }
  document.body.appendChild(box); setTimeout(() => box.remove(), 3300);
}
function confirmBox(title, msg, yes, yesLabel = '確定') {
  const m = $('#modal'); m.hidden = false;
  m.innerHTML = `<div class="box"><h3>${title}</h3><p style="margin-top:8px">${msg}</p><div class="actions"><button class="btn btn-soft" id="mn">取消</button><button class="btn btn-main" id="my">${yesLabel}</button></div></div>`;
  $('#mn').onclick = () => { m.hidden = true; }; $('#my').onclick = () => { m.hidden = true; yes(); };
}
const tipHtml = t => esc(t).replace(/&lt;r&gt;/g, '<span class="r">').replace(/&lt;\/r&gt;/g, '</span>');

/* ---------- audio ---------- */
let cur = null, seq = 0;
function play(name, btn) {
  return new Promise(res => {
    try {
      if (cur) { cur.pause(); cur = null; }
      $$('.sb.playing').forEach(b => b.classList.remove('playing'));
      const a = new Audio('audio/' + name + '.mp3'); cur = a;
      if (btn) btn.classList.add('playing');
      const end = () => { if (btn) btn.classList.remove('playing'); res(); };
      a.onended = end; a.onerror = end;
      a.play().catch(end);
    } catch (e) { res(); }
  });
}
const wait = ms => new Promise(r => setTimeout(r, ms));
async function playTwice(name, btn, gap = 2200) { const my = ++seq; await play(name, btn); await wait(gap); if (my === seq) await play(name, btn); }
function stopAudio() { seq++; if (cur) { cur.pause(); cur = null; } $$('.playing').forEach(b => b.classList.remove('playing')); }
document.addEventListener('click', e => { const p = e.target.closest('[data-play]'); if (p) { seq++; play(p.dataset.play, p); } });
const sb = (name, label, icon = 'spk', cls = '') => `<button class="sb ${cls}" data-play="${name}">${svg(icon)}${label}</button>`;
const good = () => play(Math.random() < .5 ? 'ok1' : 'ok2');

/* ---------- content ---------- */
let ITEMS = {}, CLAUSES = [], WORDS = [], SENTS = [];
function index() {
  ITEMS = {}; WORDS = C.words.map(w => { const it = { ...w, key: 'w:' + w.id, kind: 'w', text: w.w, audio: 'w_' + w.id }; ITEMS[it.key] = it; return it; });
  const t = { key: 'c:title', kind: 'c', text: C.passage.title, audio: 'd_title', para: -1, label: '題目' }; ITEMS[t.key] = t;
  CLAUSES = [];
  C.passage.paras.forEach((p, pi) => p.forEach(c => { const it = { key: 'c:' + c.id, kind: 'c', text: c.t, audio: 'd_' + c.id, read: 'r_' + c.id, para: pi }; ITEMS[it.key] = it; CLAUSES.push(it); }));
  // sentences = clauses grouped until 。！
  SENTS = []; let curS = [];
  CLAUSES.forEach(c => { curS.push(c); if (/[。！]$/.test(c.text)) { SENTS.push(curS); curS = []; } });
  if (curS.length) SENTS.push(curS);
}
const UNITS = [
  { id: 'words', host: 'susu', name: '第十九課　詞語', sub: '默書溫習紙（一）詞語 · 12 個', img: 'u_words', color: 'pink',
    acts: [['learn', '詞語卡', '看一看、聽一聽，記住紅色的難寫部分'], ['listen', '聽聽選選', '聽詞語，選出正確的寫法'], ['fill', '詞語填充', '把詞語放進句子裏'], ['write', '聽寫詞語', '聽詞語，在格子裏寫出來']] },
  { id: 'sent', host: 'neko', name: '第十八課　守株待兔', sub: '默書溫習紙（二）句子 · 全課', img: 'u_sent', color: 'lilac',
    acts: [['read', '課文朗讀', '聽課文，試試藏起難字來讀'], ['fill', '選字填充', '小心同音字和樣子相似的字'], ['order', '句子排排隊', '把句子排回正確次序'], ['punct', '標點小偵探', '選出正確的標點符號'], ['write', '逐句聽寫', '一句一句聽，連標點一起寫']] }
];
const unit = id => UNITS.find(u => u.id === id);
const uDone = u => u.acts.filter(([k]) => S.act[u.id] && S.act[u.id][k]).length;
function markAct(uid, k) { S.act[uid] = S.act[uid] || {}; S.act[uid][k] = true; save(); }
function addWrong(key) { const w = S.wrong[key] || { n: 0 }; w.n++; w.t = Date.now(); S.wrong[key] = w; save(); }

/* ---------- countdown ---------- */
function daysLeft() { const [y, m, d] = C.test.split('-').map(Number); const t = new Date(y, m - 1, d); const n = new Date(); n.setHours(0, 0, 0, 0); return Math.round((t - n) / 864e5); }
function countText() { const d = daysLeft(); return d > 1 ? `距離默書還有 <b>${d}</b> 天` : d === 1 ? '<b>明天</b>就默書了，加油' : d === 0 ? '<b>今天</b>默書，你一定做得到' : '默書已經完成了'; }

/* ---------- navigation ---------- */
let tab = 'home';
function setTab(t) { stopAudio(); tab = t; document.body.classList.remove('in-act'); $$('.tab').forEach(b => b.classList.toggle('is-on', b.dataset.tab === t)); ({ home: viewHome, mock: viewMock, wrong: viewWrong })[t](); window.scrollTo(0, 0); }
$$('.tab').forEach(b => b.onclick = () => setTab(b.dataset.tab));
function shell(title, sub, body) {
  document.body.classList.add('in-act'); window.scrollTo(0, 0);
  app.innerHTML = `<div class="lhead">${backBtn}<div class="ltitle"><div class="k">${title}</div><div class="s">${sub}</div></div></div>${body}`;
  $('#back').onclick = () => { stopAudio(); go(); };
}
let go = () => setTab('home');

/* ---------- home ---------- */
function viewHome() {
  go = () => setTab('home');
  const total = UNITS.reduce((a, u) => a + u.acts.length, 0), done = UNITS.reduce((a, u) => a + uDone(u), 0);
  app.innerHTML = `
  <section class="hero"><img src="img/cover.webp" alt="Susu、Bobo 和 Neko 在小兔和小羊旁邊溫習默書"></section>
  <div class="herocard">
    <div><span class="eyebrow">二年級 · ${esc(C.label)}</span><h1>${esc(C.title)}</h1><p>默書日期：2027年1月13日（星期三）</p></div>
    <div class="hosts"><img src="img/f_susu.webp" alt="Susu"><img src="img/f_bobo.webp" alt="Bobo"><img src="img/f_neko.webp" alt="Neko"></div>
  </div>
  <div class="count"><span>${countText()}</span><div class="bar"><i style="width:${Math.round(done / total * 100)}%"></i></div><span class="mut">完成 ${done}/${total}</span></div>
  <h2 class="sec">${svg('heart')}溫習內容 <small>點一下開始</small></h2>
  <div class="units">
    ${UNITS.map(u => `<button class="unit ${uDone(u) === u.acts.length ? 'done' : ''}" data-unit="${u.id}" data-testid="unit-${u.id}">
      <img src="img/${u.img}.webp" alt="">
      <div><span class="host"><img src="img/f_${u.host}.webp" alt="">${HOST[u.host]} 陪你溫習</span>
      <div class="un">${u.name}</div><div class="us">${u.sub}</div>
      <div class="uw">${u.id === 'words' ? WORDS.map(w => w.text).join('　') : '從前，有個農夫在田裏辛勤地耕作……'}</div>
      <div class="ufoot"><div class="bar"><i style="width:${uDone(u) / u.acts.length * 100}%"></i></div><b>${uDone(u)}/${u.acts.length}</b></div></div>
    </button>`).join('')}
    <button class="unit" id="gomock" data-testid="unit-mock"><img src="img/u_mock.webp" alt="">
      <div><span class="host"><img src="img/f_bobo.webp" alt="">Bobo 老師讀默書</span><div class="un">模擬默書</div><div class="us">詞語 + 句子，像真的默書一樣</div>
      <div class="uw">${S.mocks.length ? '上次：' + S.mocks[S.mocks.length - 1].score + '/' + S.mocks[S.mocks.length - 1].total : '溫習完，來一次模擬默書吧'}</div></div></button>
  </div>
  <div class="parent">家長：進度只儲存在這部裝置。<button id="reset" data-testid="button-reset">重新開始</button></div>`;
  $$('[data-unit]').forEach(b => b.onclick = () => viewUnit(b.dataset.unit));
  $('#gomock').onclick = () => setTab('mock');
  $('#reset').onclick = () => confirmBox('重新開始？', '所有進度、錯字簿和默書紀錄都會清除。', () => { S = fresh(); save(); viewHome(); }, '清除');
}

function viewUnit(uid) {
  const u = unit(uid); go = () => viewUnit(uid);
  shell(u.name, u.sub, `<div class="card">
    <div class="qhost"><img src="img/f_${u.host}.webp" alt="">${HOST[u.host]}：${uid === 'words' ? '我們先看詞語卡，再玩遊戲，最後聽寫。' : '先聽課文，熟讀之後再練習。'}</div>
    <div class="acts">${u.acts.map(([k, t, d], i) => `<button class="act ${S.act[uid] && S.act[uid][k] ? 'done' : ''}" data-act="${k}" data-testid="act-${uid}-${k}"><span class="n">${i + 1}</span><span><b>${t}</b><small>${d}</small></span>${S.act[uid] && S.act[uid][k] ? '<span class="ok">完成</span>' : ''}</button>`).join('')}</div>
    <div class="wordlist">${uid === 'words' ? WORDS.map(w => `<span>${w.text}</span>`).join('') : C.ex18.map(w => `<span>${w}</span>`).join('')}</div>
  </div>`);
  $('#back').onclick = () => { stopAudio(); setTab('home'); };
  $$('[data-act]').forEach(b => b.onclick = () => ACT[uid][b.dataset.act]());
}
const backToUnit = uid => { $('#back').onclick = () => { stopAudio(); viewUnit(uid); }; };

function result(uid, k, title, right, total, again) {
  markAct(uid, k); const stars = right >= total ? 3 : right >= total * .7 ? 2 : 1;
  if (stars === 3) confetti();
  shell(title, '完成了', `<div class="result"><svg class="bow"><use href="#bow"/></svg>
    <div class="host3"><img src="img/f_susu.webp" alt=""><img src="img/f_bobo.webp" alt=""><img src="img/f_neko.webp" alt=""></div>
    <div class="big">${right}/${total}</div><div class="stars">${starStr(stars)}</div>
    <p class="msg">${stars === 3 ? '全部做對，真厲害' : stars === 2 ? '做得很好，再溫一次就更穩陣' : '不要緊，錯了的已放進錯字簿'}</p>
    <div class="actions" style="justify-content:center"><button class="btn btn-soft" id="ra">再玩一次</button><button class="btn btn-main" id="rb">下一個練習</button></div></div>`);
  backToUnit(uid);
  $('#ra').onclick = again;
  $('#rb').onclick = () => { const u = unit(uid); const i = u.acts.findIndex(a => a[0] === k); const nx = u.acts[i + 1]; nx ? ACT[uid][nx[0]]() : viewUnit(uid); };
}

/* ---------- writing pad ---------- */
function padHTML(n, cols, id = 'pad') {
  const rows = Math.ceil(n / cols);
  return `<div class="padwrap" id="${id}" data-cols="${cols}" data-rows="${rows}"><div class="padgrid" style="grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${rows},1fr)">${'<i></i>'.repeat(rows * cols)}</div><canvas></canvas></div>
  <div class="padtools"><button class="btn btn-soft" data-pad="undo">復原</button><button class="btn btn-soft" data-pad="clear">清除</button></div>`;
}
function initPad(id = 'pad') {
  const wrap = $('#' + id); if (!wrap) return null;
  const cols = +wrap.dataset.cols, rows = +wrap.dataset.rows;
  const maxW = Math.min(app.clientWidth - 70, 760); const cell = Math.max(34, Math.min(110, Math.floor(maxW / cols)));
  wrap.style.width = cell * cols + 'px'; wrap.style.height = cell * rows + 'px';
  const cv = $('canvas', wrap), dpr = window.devicePixelRatio || 1;
  cv.width = cell * cols * dpr; cv.height = cell * rows * dpr;
  const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#3d2a33'; ctx.lineWidth = Math.max(3, cell * .065);
  const strokes = []; let curS = null;
  const pt = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const redraw = () => { ctx.clearRect(0, 0, cv.width, cv.height); strokes.forEach(s => { ctx.beginPath(); s.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); if (s.length === 1) ctx.lineTo(s[0][0] + .1, s[0][1]); ctx.stroke(); }); };
  cv.onpointerdown = e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); curS = [pt(e)]; strokes.push(curS); redraw(); };
  cv.onpointermove = e => { if (!curS) return; curS.push(pt(e)); const n = curS.length; ctx.beginPath(); ctx.moveTo(...curS[n - 2]); ctx.lineTo(...curS[n - 1]); ctx.stroke(); };
  cv.onpointerup = cv.onpointercancel = () => { curS = null; };
  const tools = wrap.nextElementSibling;
  $$('[data-pad]', tools).forEach(b => b.onclick = () => { if (b.dataset.pad === 'undo') strokes.pop(); else strokes.length = 0; redraw(); });
  return { cell, cols, empty: () => !strokes.length, image: () => { try { return cv.toDataURL('image/png'); } catch (e) { return ''; } }, lock: () => { cv.style.pointerEvents = 'none'; tools.hidden = true; } };
}
function ansCells(text, cols, cell) {
  const cs = chars(text), rows = Math.ceil(cs.length / cols);
  return `<div class="anscells" style="grid-template-columns:repeat(${cols},${cell}px);grid-auto-rows:${cell}px;width:${cols * cell}px">${cs.map(c => `<i style="font-size:${cell * .68}px">${esc(c)}</i>`).join('')}</div>`;
}

/* ---------- shared write runner (words / clauses / wrong book) ---------- */
function writeRun({ title, sub, items, uid, k, onDone, back }) {
  let i = 0, right = 0;
  const step = () => {
    if (i >= items.length) return onDone(right, items.length);
    const it = items[i]; const n = chars(it.text).length; const cols = it.kind === 'w' ? Math.max(n, 2) : Math.min(n, 8);
    shell(title, sub, `<div class="qcount">第 ${i + 1} / ${items.length} 題</div><div class="bar pbar"><i style="width:${i / items.length * 100}%"></i></div>
      <div class="card"><div class="playrow">${sb(it.audio, '再聽一次', 'spk', 'big')}${it.kind === 'w' ? sb(it.audio + '_slow', '慢慢聽', 'snail') : ''}</div>
      <p class="mut center">${it.kind === 'w' ? `一共 ${n} 個字` : `連標點符號一共 ${n} 格，標點也要寫在格子裏`}</p>
      ${padHTML(n, cols)}<div id="ans"></div>
      <div class="actions" id="acts"><button class="btn btn-main" id="check" data-testid="button-check">對答案</button></div></div>`);
    if (back) back();
    const pad = initPad();
    playTwice(it.audio, $('.sb.big'));
    $('#check').onclick = () => {
      stopAudio(); pad.lock();
      $('#ans').innerHTML = `<p class="lab center">正確答案</p>${ansCells(it.text, cols, pad.cell)}${it.tip ? `<div class="tipbox">${tipHtml(it.tip)}</div>` : ''}`;
      $('#acts').innerHTML = `<button class="btn btn-soft" id="bad" data-testid="button-wrong">我寫錯了</button><button class="btn btn-mint" id="ok" data-testid="button-right">我寫對了</button>`;
      $('#ok').onclick = () => { right++; good(); if (it.onRight) it.onRight(); i++; setTimeout(step, 500); };
      $('#bad').onclick = () => { addWrong(it.key); play('no'); i++; setTimeout(step, 500); };
    };
  };
  step();
}

/* ---------- activities: words ---------- */
const ACT = { words: {}, sent: {} };
ACT.words.learn = () => {
  let i = 0;
  const draw = () => {
    const w = WORDS[i]; const ex = esc(w.ex).replace(esc(w.text), `<mark>${esc(w.text)}</mark>`);
    shell('詞語卡', `第 ${i + 1} / ${WORDS.length} 個`, `<div class="card center">
      <div class="bigzh ${chars(w.text).length > 2 ? 'long' : ''}">${esc(w.text)}</div>
      <div class="playrow">${sb('w_' + w.id, '聽詞語', 'spk', 'big')}${sb('w_' + w.id + '_slow', '慢慢聽', 'snail')}</div>
      <div class="tipbox" style="text-align:left"><b>記字小貼士：</b>${tipHtml(w.tip)}</div>
      <div class="exs" style="text-align:left">${sb('w_' + w.id + '_ex', '例句')}<span>${ex}</span></div>
      <div class="cardnav"><button class="btn btn-soft" id="pv" ${i ? '' : 'disabled'}>上一個</button><div class="dots">${WORDS.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div><button class="btn btn-main" id="nx" data-testid="button-next">${i < WORDS.length - 1 ? '下一個' : '完成'}</button></div></div>`);
    backToUnit('words'); play('w_' + w.id, $('.sb.big'));
    $('#pv').onclick = () => { i--; draw(); };
    $('#nx').onclick = () => { if (i < WORDS.length - 1) { i++; draw(); } else { markAct('words', 'learn'); toast('詞語卡完成了'); viewUnit('words'); } };
  };
  draw();
};
function choiceRun({ uid, k, title, qs }) {
  let i = 0, right = 0, miss = false;
  const step = () => {
    if (i >= qs.length) return result(uid, k, title, right, qs.length, () => ACT[uid][k]());
    const q = qs[i]; miss = false;
    shell(title, q.sub || '', `<div class="qcount">第 ${i + 1} / ${qs.length} 題</div><div class="bar pbar"><i style="width:${i / qs.length * 100}%"></i></div>
      <div class="card">${q.head}<div class="zchoices ${q.opts.length === 3 ? 'c3' : ''}">${q.opts.map(o => `<button class="zchoice ${chars(o).length > 2 ? 'long' : ''}" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div></div>`);
    backToUnit(uid); if (q.audio) setTimeout(() => play(q.audio, $('.sb.big')), 250);
    $$('.zchoice').forEach(b => b.onclick = () => {
      if (b.dataset.o === q.a) { b.classList.add('right'); if (!miss) right++; good(); $$('.zchoice').forEach(x => x.disabled = true); if (q.after) q.after(); i++; setTimeout(step, q.afterWait || 900); }
      else { b.classList.add('wrong'); b.disabled = true; if (!miss) { miss = true; addWrong(q.key); } play('no'); }
    });
  };
  step();
}
ACT.words.listen = () => choiceRun({ uid: 'words', k: 'listen', title: '聽聽選選', qs: shuffle(WORDS).map(w => ({ key: w.key, a: w.text, opts: shuffle([w.text, ...w.dis]), audio: w.audio, sub: '聽詞語，選出正確的寫法',
  head: `<div class="playrow">${sb(w.audio, '聽詞語', 'spk', 'big')}${sb(w.audio + '_slow', '慢慢聽', 'snail')}</div>` })) });
ACT.words.fill = () => choiceRun({ uid: 'words', k: 'fill', title: '詞語填充', qs: shuffle(WORDS).map(w => ({ key: w.key, a: w.text, opts: shuffle([w.text, ...shuffle(WORDS.filter(x => x !== w)).slice(0, 3).map(x => x.text)]), sub: '選出最適合的詞語',
  head: `<div class="qsent">${esc(w.ex).replace(esc(w.text), '<span class="gap">　？　</span>')}</div>`, after: () => play(w.audio + '_ex'), afterWait: 2600 })) });
ACT.words.write = () => writeRun({ title: '聽寫詞語', sub: '聽兩次，然後寫出來', items: shuffle(WORDS), back: () => backToUnit('words'),
  onDone: (r, t) => result('words', 'write', '聽寫詞語', r, t, ACT.words.write) });

/* ---------- activities: sentences ---------- */
ACT.sent.read = () => {
  let hide = false;
  const hard = (C.ex18 || []).slice().sort((a, b) => b.length - a.length);
  const mark = t => { if (!hide) return esc(t); let out = ''; let j = 0; const s = chars(t);
    while (j < s.length) { const w = hard.find(h => s.slice(j, j + chars(h).length).join('') === h);
      if (w) { out += chars(w).map(c => `<span class="hide" data-c="${esc(c)}"></span>`).join(''); j += chars(w).length; } else { out += esc(s[j]); j++; } }
    return out; };
  const draw = () => {
    shell('課文朗讀', '點一下句子可以重聽', `<div class="card">
      <div class="ptools">${sb('all', '全課朗讀', 'spk', 'big')}<button class="chip ${hide ? 'on' : ''}" id="hd" data-testid="button-hide">${hide ? '顯示全部字' : '藏起難字'}</button></div>
      <p class="mut">${hide ? '試試讀出藏起來的字，點方格可以看答案。' : '「藏起難字」會把課文生字藏起來，讓你試試記不記得。'}</p>
      <div class="passage"><h3><span class="cl" data-r="title">${esc(C.passage.title)}</span></h3>
      ${C.passage.paras.map((p, pi) => `<p data-p="${pi}">${p.map(c => `<span class="cl" data-r="r_${c.id}">${mark(c.t)}</span>`).join('')} <button class="sb" data-pp="${pi}" style="min-height:40px;padding:0 10px;vertical-align:middle;text-indent:0">${svg('spk')}</button></p>`).join('')}</div>
      <div class="actions"><button class="btn btn-main" id="dn" data-testid="button-done">讀完了</button></div></div>`);
    backToUnit('sent');
    $('#hd').onclick = () => { hide = !hide; draw(); };
    $$('.cl').forEach(el => el.onclick = e => { if (e.target.classList.contains('hide')) { e.target.outerHTML = `<span class="shown">${e.target.dataset.c}</span>`; return; } stopAudio(); $$('.cl.playing').forEach(x => x.classList.remove('playing')); el.classList.add('playing'); play(el.dataset.r).then(() => el.classList.remove('playing')); });
    $$('[data-pp]').forEach(b => b.onclick = e => { e.stopPropagation(); const p = $(`[data-p="${b.dataset.pp}"]`); stopAudio(); $$('p.playing').forEach(x => x.classList.remove('playing')); p.classList.add('playing'); play('p' + b.dataset.pp, b).then(() => p.classList.remove('playing')); });
    $('#dn').onclick = () => { stopAudio(); markAct('sent', 'read'); toast('課文朗讀完成了'); viewUnit('sent'); };
  };
  draw();
};
ACT.sent.fill = () => choiceRun({ uid: 'sent', k: 'fill', title: '選字填充', qs: shuffle(C.fill).map((f, n) => ({ key: 'f:' + f.s, a: f.a, opts: shuffle([f.a, ...f.o]), sub: '小心同音字和相似字',
  head: `<div class="qsent">${esc(f.s).replace('＿', '<span class="gap">？</span>')}</div>` })) });
ACT.sent.order = () => {
  const qs = shuffle(SENTS.filter(s => s.length >= 2)); let i = 0, right = 0;
  const step = () => {
    if (i >= qs.length) return result('sent', 'order', '句子排排隊', right, qs.length, ACT.sent.order);
    const s = qs[i]; let pos = 0, miss = false; const tiles = shuffle(s.map((c, j) => ({ c, j })));
    shell('句子排排隊', '按次序點選句子', `<div class="qcount">第 ${i + 1} / ${qs.length} 題</div><div class="bar pbar"><i style="width:${i / qs.length * 100}%"></i></div>
      <div class="card"><div class="playrow">${sb(s[0].read, '聽第一部分', 'spk')}</div><div class="order-slots" id="os"></div>
      <div class="tiles">${tiles.map(t => `<button class="wtile" data-j="${t.j}">${esc(t.c.text)}</button>`).join('')}</div></div>`);
    backToUnit('sent');
    $$('.wtile').forEach(b => b.onclick = () => {
      if (+b.dataset.j === pos) { b.classList.add('in'); $('#os').appendChild(b); b.onclick = null; pos++;
        if (pos === s.length) { if (!miss) right++; good(); i++; setTimeout(step, 1100); } }
      else { b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 400); miss = true; play('no'); }
    });
  };
  step();
};
const PUN = [['，', '逗號'], ['。', '句號'], ['：', '冒號'], ['！', '感嘆號'], ['……', '省略號']];
ACT.sent.punct = () => {
  const qs = CLAUSES.map((c, idx) => ({ c, idx })); let i = 0, right = 0;
  const step = () => {
    if (i >= qs.length) return result('sent', 'punct', '標點小偵探', right, qs.length, ACT.sent.punct);
    const { c, idx } = qs[i]; const m = c.text.match(/(……|[，。：！])$/); const p = m ? m[1] : '。'; const body = c.text.slice(0, c.text.length - p.length);
    const prev = idx > 0 ? CLAUSES[idx - 1].text : ''; let miss = false;
    shell('標點小偵探', '這裏應該用甚麼標點？', `<div class="qcount">第 ${i + 1} / ${qs.length} 題</div><div class="bar pbar"><i style="width:${i / qs.length * 100}%"></i></div>
      <div class="card">${prev ? `<div class="qctx">……${esc(prev)}</div>` : ''}<div class="qsent">${esc(body)}<span class="gap">？</span></div>
      <div class="pbtns">${PUN.map(([s, n]) => `<button class="pbtn" data-p="${s}">${s}<small>${n}</small></button>`).join('')}</div></div>`);
    backToUnit('sent');
    $$('.pbtn').forEach(b => b.onclick = () => {
      if (b.dataset.p === p) { b.classList.add('right'); if (!miss) right++; $('.gap').textContent = p; $$('.pbtn').forEach(x => x.disabled = true); i++; setTimeout(step, 700); }
      else { b.classList.add('wrong'); b.disabled = true; if (!miss) { miss = true; addWrong(c.key); } play('no'); }
    });
  };
  step();
};
ACT.sent.write = () => {
  shell('逐句聽寫', '先選要溫習的段落', `<div class="card center"><p>每一句會讀兩次，連標點符號一起讀。<br>標點符號也要寫在格子裏。</p>
    <div class="opts" style="justify-content:center;margin-top:14px">${C.passage.paras.map((_, i) => `<button class="chip" data-para="${i}">第 ${i + 1} 段</button>`).join('')}<button class="chip on" data-para="all">全課</button></div>
    <div class="actions" style="justify-content:center"><button class="btn btn-main" id="go" data-testid="button-start">開始</button></div></div>`);
  backToUnit('sent'); let sel = 'all';
  $$('[data-para]').forEach(b => b.onclick = () => { sel = b.dataset.para; $$('[data-para]').forEach(x => x.classList.toggle('on', x === b)); });
  $('#go').onclick = () => {
    const items = sel === 'all' ? [ITEMS['c:title'], ...CLAUSES] : CLAUSES.filter(c => c.para === +sel);
    writeRun({ title: '逐句聽寫', sub: sel === 'all' ? '全課' : `第 ${+sel + 1} 段`, items, back: () => backToUnit('sent'), onDone: (r, t) => result('sent', 'write', '逐句聽寫', r, t, ACT.sent.write) });
  };
};

/* ---------- mock dictation ---------- */
let mockCfg = { scope: 'all', mode: 'paper' };
function viewMock() {
  go = () => setTab('mock');
  app.innerHTML = `<div class="lhead"><div class="ltitle"><div class="k">模擬默書</div><div class="s">Bobo 老師讀，你來寫</div></div></div>
  <div class="card"><div class="qhost"><img src="img/f_bobo.webp" alt="">Bobo：每題讀兩次。寫好了就按「下一題」，最後一起對答案。</div>
    <p class="lab">默書範圍</p><div class="opts">${[['all', '詞語 + 句子'], ['words', '只默詞語'], ['sent', '只默句子']].map(([k, t]) => `<button class="chip ${mockCfg.scope === k ? 'on' : ''}" data-scope="${k}">${t}</button>`).join('')}</div>
    <p class="lab">寫在哪裏</p><div class="opts">${[['paper', '寫在紙上'], ['screen', '寫在屏幕上']].map(([k, t]) => `<button class="chip ${mockCfg.mode === k ? 'on' : ''}" data-mode="${k}">${t}</button>`).join('')}</div>
    <p class="mut" style="margin-top:8px">寫在紙上最像真的默書：準備一張原稿紙和鉛筆。</p>
    <div class="actions"><button class="btn btn-main" id="start" data-testid="button-start-mock">開始默書</button></div></div>
  <h2 class="sec">${svg('star')}默書紀錄</h2>
  ${S.mocks.length ? `<div class="hist">${S.mocks.slice().reverse().slice(0, 8).map(m => `<div><span>${m.date} · ${m.scope}</span><b>${m.score}/${m.total}</b></div>`).join('')}</div>` : '<div class="empty">還沒有默書紀錄。</div>'}`;
  $$('[data-scope]').forEach(b => b.onclick = () => { mockCfg.scope = b.dataset.scope; viewMock(); });
  $$('[data-mode]').forEach(b => b.onclick = () => { mockCfg.mode = b.dataset.mode; viewMock(); });
  $('#start').onclick = runMock;
}
function runMock() {
  const items = [...(mockCfg.scope !== 'sent' ? shuffle(WORDS) : []), ...(mockCfg.scope !== 'words' ? [ITEMS['c:title'], ...CLAUSES] : [])];
  const ink = {}; let i = 0, pad = null;
  go = () => setTab('mock');
  const step = async () => {
    if (pad && mockCfg.mode === 'screen' && i > 0 && !pad.empty()) ink[items[i - 1].key] = pad.image();
    if (i >= items.length) return markMock(items, ink);
    const it = items[i]; const n = chars(it.text).length; const cols = it.kind === 'w' ? Math.max(n, 2) : Math.min(n, 8);
    const part = it.kind === 'w' ? '（一）詞語' : it.key === 'c:title' ? '（二）句子 · 題目' : '（二）句子';
    shell('模擬默書', part, `<div class="qcount">第 ${i + 1} / ${items.length} 題</div><div class="bar pbar"><i style="width:${i / items.length * 100}%"></i></div>
      <div class="card"><div class="playrow">${sb(it.audio, '再聽一次', 'spk', 'big')}</div>
      ${mockCfg.mode === 'screen' ? padHTML(n, cols) : `<div class="paperhint">${it.kind === 'w' ? `請在紙上寫第 ${i + 1} 個詞語` : '請在紙上寫這一句，記得寫標點符號'}</div>`}
      <div class="actions"><button class="btn btn-main" id="nx" data-testid="button-next">${i < items.length - 1 ? '下一題' : '寫完了，對答案'}</button></div></div>`);
    $('#back').onclick = () => confirmBox('離開默書？', '這次默書不會記錄。', () => { stopAudio(); setTab('mock'); }, '離開');
    pad = mockCfg.mode === 'screen' ? initPad() : null;
    $('#nx').onclick = () => { stopAudio(); i++; step(); };
    if (i === 0) { const my = ++seq; await play('start'); await wait(600); if (my !== seq) return; }
    playTwice(it.audio, $('.sb.big'), it.kind === 'w' ? 2500 : 4000);
  };
  step();
}
function markMock(items, ink) {
  const ok = {};
  shell('對答案', '逐題看看，對的按「對」，錯的按「錯」', `<div class="card"><p class="mut">先用紅筆對答案，再在這裏記下來。錯了的會放進錯字簿。</p>
    <div class="mark">${items.map((it, i) => `<div class="mrow"><span class="no">${i + 1}</span>${ink[it.key] ? `<img class="ink" src="${ink[it.key]}" alt="我寫的">` : ''}<span class="txt ${it.kind === 'w' ? 'w' : ''}">${esc(it.text)}</span>
      <button class="tk yes" data-k="${it.key}" data-v="1">對</button><button class="tk no" data-k="${it.key}" data-v="0">錯</button></div>`).join('')}</div>
    <div class="actions"><button class="btn btn-soft" id="allok">全部都對</button><button class="btn btn-main" id="fin" data-testid="button-finish-mock">完成</button></div></div>`);
  $('#back').onclick = () => setTab('mock');
  const upd = () => $$('.tk').forEach(b => b.classList.toggle('on', ok[b.dataset.k] === b.dataset.v));
  $$('.tk').forEach(b => b.onclick = () => { ok[b.dataset.k] = b.dataset.v; upd(); });
  $('#allok').onclick = () => { items.forEach(it => { if (!(it.key in ok)) ok[it.key] = '1'; }); upd(); };
  $('#fin').onclick = () => {
    const left = items.filter(it => !(it.key in ok)).length;
    const finish = () => {
      let score = 0; items.forEach(it => { if (ok[it.key] === '0') addWrong(it.key); else score++; });
      const d = new Date(); S.mocks.push({ date: `${d.getMonth() + 1}月${d.getDate()}日`, scope: { all: '詞語 + 句子', words: '詞語', sent: '句子' }[mockCfg.scope], score, total: items.length }); save();
      const stars = score === items.length ? 3 : score >= items.length * .8 ? 2 : 1; if (stars === 3) confetti();
      shell('模擬默書', '完成了', `<div class="result"><svg class="bow"><use href="#bow"/></svg><div class="host3"><img src="img/f_susu.webp" alt=""><img src="img/f_bobo.webp" alt=""><img src="img/f_neko.webp" alt=""></div>
        <div class="big">${score}/${items.length}</div><div class="stars">${starStr(stars)}</div><p class="msg">${stars === 3 ? '全部正確，準備好默書了' : '錯了的已放進錯字簿，溫多一次就記得'}</p>
        <div class="actions" style="justify-content:center"><button class="btn btn-soft" id="wb">去錯字簿</button><button class="btn btn-main" id="hm">返回</button></div></div>`);
      $('#back').onclick = () => setTab('mock'); $('#wb').onclick = () => setTab('wrong'); $('#hm').onclick = () => setTab('mock');
    };
    left ? confirmBox('還有題目未記錄', `還有 ${left} 題未按「對」或「錯」，未按的當作正確。`, finish, '完成') : finish();
  };
}

/* ---------- wrong book ---------- */
function viewWrong() {
  go = () => setTab('wrong');
  const keys = Object.keys(S.wrong).filter(k => ITEMS[k]).sort((a, b) => S.wrong[b].n - S.wrong[a].n);
  app.innerHTML = `<div class="lhead"><div class="ltitle"><div class="k">錯字簿</div><div class="s">練習寫對了，就會從錯字簿拿走</div></div></div>
  ${keys.length ? `<div class="card"><div class="actions" style="justify-content:flex-start;margin-top:0"><button class="btn btn-main" id="prac" data-testid="button-practice-wrong">練習全部（${keys.length}）</button></div>
    <div class="wlist" style="margin-top:16px">${keys.map(k => `<div class="witem"><button class="sb" data-play="${ITEMS[k].audio}" aria-label="聽">${svg('spk')}</button><span class="t">${esc(ITEMS[k].text)}<small>錯了 ${S.wrong[k].n} 次</small></span><button class="chip small" data-rm="${k}">移除</button></div>`).join('')}</div></div>`
  : `<div class="empty"><img src="img/f_neko.webp" alt="" style="width:80px;height:80px;border-radius:50%;margin:0 auto 10px">錯字簿是空的。做練習或模擬默書時寫錯的字詞，會放在這裏。</div>`}
  ${(() => { const f = Object.keys(S.wrong).filter(k => k.startsWith('f:')); return f.length ? `<h2 class="sec">${svg('heart')}小心這些字</h2><div class="wordlist">${f.map(k => { const q = C.fill.find(x => 'f:' + x.s === k); return q ? `<span>${esc(q.s.replace('＿', q.a))}</span>` : ''; }).join('')}</div>` : ''; })()}`;
  $$('[data-rm]').forEach(b => b.onclick = () => { delete S.wrong[b.dataset.rm]; save(); viewWrong(); });
  const p = $('#prac'); if (p) p.onclick = () => {
    const items = keys.map(k => ({ ...ITEMS[k], onRight: () => { delete S.wrong[k]; save(); } }));
    writeRun({ title: '錯字簿練習', sub: '寫對了就拿走', items, back: () => { $('#back').onclick = () => { stopAudio(); setTab('wrong'); }; },
      onDone: (r, t) => { if (r === t) confetti(); toast(`寫對了 ${r}/${t}`); setTab('wrong'); } });
  };
}

/* ---------- boot ---------- */
fetch('content.json').then(r => r.json()).then(j => { C = j; index(); setTab('home'); })
  .catch(() => { app.innerHTML = '<div class="empty">載入失敗，請重新整理頁面。</div>'; });
})();
