(async function(){
const flashPack = await fetch('data/flashcards.json').then(r => { if (!r.ok) throw new Error('Không tải được data/flashcards.json'); return r.json(); });
const { QB } = flashPack;

const LABEL = {all:'Tất cả', 1:'Bài 1', 2:'Bài 2', 4:'Bài 4', 5:'Bài 5'};
const KEY = 'hlpldd-flash-v1';
let known = {}; try { known = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { known = {}; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(known)); } catch (e) {} };
let filt = 'all', onlyWeak = false, order = [], pos = 0, flipped = false;
const $ = id => document.getElementById(id);
const esc = t => String(t).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const BC = {1:'a', 2:'b', 4:'c', 5:'d'};
const RX = [
  ['hr', /(?:Điều \d+(?:[–-]\d+)?(?:,\s?\d+)*(?: khoản \d+)?(?: điểm [a-zđ])?|(?:Thông tư|Nghị định|Quyết định|Chỉ thị|Nghị quyết|Luật)(?: số)? \d[0-9A-Za-zĐđ\/\-–]*|BL(?:DS|HS|TTDS|TTHS) 2015|Luật KBCB 2023|Luật PCTN 2018|Phụ lục [IVXL]+|Chương [IVXL]+)/g],
  ['hn', /(?:\d{1,2}\/\d{1,2}\/\d{4}|\d+(?:[–-]\d+)?\s?(?:năm|tháng|giờ tín chỉ|giờ|ngày làm việc|ngày|tuổi|người|chương|điều|trường hợp|%)(?![a-zà-ỹ]))/g],
  ['hx', /(?:nghiêm cấm|bị cấm|không được|bắt buộc|không bao giờ|không phải|Không\.|Chưa thực hiện|Dừng lại)/g],
  ['hm', /\(\d\)/g]
];
function hl(t, keys, mode){
  const R = [];
  if (mode === 'a' && keys.includes('*')) return `<mark class="hk">${esc(t)}</mark>`;
  keys.filter(k => k !== '*').forEach(k => { let i = t.indexOf(k); while (i >= 0) { R.push([i, i + k.length, mode === 'a' ? 'hk' : 'hk2', 0]); i = t.indexOf(k, i + k.length); } });
  RX.forEach(([c, re], pr) => { re.lastIndex = 0; let m; while ((m = re.exec(t))) R.push([m.index, m.index + m[0].length, c, pr + 1]); });
  R.sort((x, y) => x[0] - y[0] || x[3] - y[3] || (y[1] - y[0]) - (x[1] - x[0]));
  let out = '', p = 0;
  R.forEach(([a, b, c]) => { if (a < p) return; out += esc(t.slice(p, a)) + `<mark class="${c}">${esc(t.slice(a, b))}</mark>`; p = b; });
  return out + esc(t.slice(p));
}
function build(shuffle){
  order = QB.filter(q => (filt === 'all' || q.b == filt) && (!onlyWeak || !known[q.n])).map(q => q.n);
  if (shuffle) for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  pos = 0; flipped = false; render();
}
function render(){
  const pool = QB.filter(q => filt === 'all' || q.b == filt), nk = pool.filter(q => known[q.n]).length;
  $('fc-known').textContent = `Đã thuộc ${nk}/${pool.length}`;
  $('fc-fill').style.width = (pool.length ? nk / pool.length * 100 : 0) + '%';
  const st = $('fc-stage');
  if (!order.length) { $('fc-pos').textContent = '0/0'; st.innerHTML = `<div class="fc-empty">${onlyWeak ? 'Bạn đã thuộc hết các câu trong phần này. Bỏ chọn "Chỉ câu chưa thuộc" để ôn lại toàn bộ.' : 'Không có câu hỏi.'}</div>`; return; }
  const q = QB.find(x => x.n === order[pos]);
  $('fc-pos').textContent = `Thẻ ${pos + 1}/${order.length}`;
  const mark = known[q.n] ? '<span class="fc-mark" style="color:var(--b-f)">✓ Đã thuộc</span>' : '';
  const cv = BC[q.b];
  st.innerHTML = `<button type="button" class="fc-card${flipped ? ' back' : ''}" style="--c:var(--b-${cv});--cb:var(--b-${cv}-bg)" id="fc-card" aria-label="${flipped ? 'Đáp án. Bấm để xem lại câu hỏi' : 'Câu hỏi. Bấm để xem đáp án'}">
   <div class="fc-meta"><span class="fc-pill" data-b="${q.b}">${LABEL[q.b]} · Câu ${q.n}</span>${mark}</div>
   ${flipped ? `<div class="fc-qmini">${esc(q.q)}</div>
     <div class="fc-abox"><div class="fc-side">Đáp án</div><p class="fc-a">${hl(q.a, q.k, 'a')}</p></div>
     <div class="fc-ebox"><div class="fc-side">Giải thích</div><p class="fc-e">${hl(q.e, q.k, 'e')}</p></div>
     <div class="fc-c"><span class="fc-side">Căn cứ</span>${q.c.split(/;\s*/).map(x => `<span class="chip-c">${esc(x)}</span>`).join('')}</div>
     <div class="fc-legend"><span><mark class="hk">từ khóa</mark></span><span><mark class="hr">căn cứ pháp lý</mark></span><span><mark class="hn">con số, thời hạn</mark></span><span><mark class="hx">cấm, bắt buộc</mark></span></div>`
             : `<div class="fc-side">Câu hỏi</div><p class="fc-q">${esc(q.q)}</p>`}
</button>
   <div class="fc-nav"><div class="grp"><button class="btn" id="fc-prev" type="button">← Trước</button><button class="btn" id="fc-next" type="button">Sau →</button></div>
   <div class="grp"><button class="btn flipb" id="fc-flip" type="button">${flipped ? 'Xem lại câu hỏi' : 'Xem đáp án'}</button><button class="btn again" id="fc-again" type="button">Ôn lại</button><button class="btn ok" id="fc-ok" type="button">Đã thuộc</button></div></div>`;
  $('fc-card').onclick = flip; $('fc-flip').onclick = flip; $('fc-prev').onclick = () => go(-1); $('fc-next').onclick = () => go(1);
  $('fc-ok').onclick = () => markQ(true); $('fc-again').onclick = () => markQ(false);
}
function flip(){ flipped = !flipped; render(); const c = $('fc-card'); if (c) c.focus(); }
function go(d){ if (!order.length) return; pos = (pos + d + order.length) % order.length; flipped = false; render(); const c = $('fc-card'); if (c) c.focus(); }
function markQ(k){ if (!order.length) return; const n = order[pos]; if (k) known[n] = 1; else delete known[n]; save();
  if (onlyWeak && k) { order.splice(pos, 1); if (pos >= order.length) pos = 0; flipped = false; render(); const c = $('fc-card'); if (c) c.focus(); } else go(1); }
const seg = $('fc-filter');
seg.innerHTML = ['all',1,2,4,5].map(k => `<button type="button" data-f="${k}" aria-pressed="${k === 'all'}">${LABEL[k]} <small>(${k === 'all' ? QB.length : QB.filter(q => q.b == k).length})</small></button>`).join('');
seg.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; filt = b.dataset.f; seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); build(false); });
$('fc-shuffle').onclick = () => build(true);
$('fc-onlyweak').onchange = e => { onlyWeak = e.target.checked; build(false); };
$('fc-reset').onclick = () => { known = {}; save(); build(false); };
document.addEventListener('keydown', e => {
  if ($('flashview').hidden || e.target.matches('input,textarea')) return;
  if (e.key === 'ArrowRight') { go(1); e.preventDefault(); } else if (e.key === 'ArrowLeft') { go(-1); e.preventDefault(); }
  else if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest('button:not(#fc-card)')) { flip(); e.preventDefault(); }
  else if (e.key === '1') markQ(true); else if (e.key === '2') markQ(false);
});
window.__fcFocus = () => {};
build(false);
})();
