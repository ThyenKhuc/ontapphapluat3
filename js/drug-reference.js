(function(){
const host = document.getElementById('drughost');
const SR = host.attachShadow({mode:'open'});
SR.appendChild(document.getElementById('drugtpl').content.cloneNode(true));
const syncTheme = () => { const t = document.documentElement.getAttribute('data-theme'); if (t) host.setAttribute('data-theme', t); else host.removeAttribute('data-theme'); };
syncTheme(); new MutationObserver(syncTheme).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});

(async function(){
"use strict";
const drugPack = await fetch("data/drugs.json").then(r => { if (!r.ok) throw new Error("Không tải được data/drugs.json"); return r.json(); });
const { IV, SRC, IVR, IVG, DR, DDI, SC, Q } = drugPack;
const $ = (s, r=SR) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- IV data ---------- */

const ivName = id => (IV.find(d => d.id === id) || {}).n || id;
const has = (id, key) => { const d = IV.find(x => x.id === id); return id === key || (d && d.g && d.g.includes(key)); };

// rules: [a, b, status, title, what, rule, src]

// generic rules for some drugs with anything

function ivLookup(a, b){
  if (!a || !b) return null;
  if (a === b) return {s:'none', t:'Hãy chọn hai thuốc khác nhau', w:'', r:'', src:''};
  for (const [x,y,s,t,w,r,src] of IVR){
    if ((has(a,x) && has(b,y)) || (has(b,x) && has(a,y))) return {s,t,w,r,src:SRC[src]};
  }
  for (const k of ['mau','panto','pip','imi']){
    if (a === k || b === k){ const [s,t,w,r,src] = IVG[k]; return {s, t:t.replace('thuốc khác', ivName(a===k?b:a)), w, r, src:SRC[src]}; }
  }
  return {s:'none', t:'Không có dữ liệu đã kiểm chứng trong trang này', w:'Trang chỉ chứa một số cặp có nguồn rõ ràng. Thiếu dữ liệu không có nghĩa là tương hợp: chỉ khoảng một nửa số cặp thuốc truyền thường dùng ở hồi sức có dữ liệu (Kanji 2010).', r:'Không phối hợp khi chưa có dữ liệu. Dùng đường hoặc lòng ống riêng, tra Stabilis, Dược thư, bảng tương kỵ của bệnh viện, hoặc hỏi dược sĩ lâm sàng.', src:''};
}
const STATUS = {bad:'Tương kỵ – không phối hợp', warn:'Thận trọng – hay tương kỵ', ok:'Phù hợp theo hướng dẫn', none:'Không có dữ liệu – không phối hợp', time:'Tách giờ dùng'};
function labelHTML(o, extraTitle){
  return `<article class="label s-${o.s}"><div class="band"><span class="dot"></span>${esc(STATUS[o.s]||'')}</div><div class="body">
    <h3>${esc(extraTitle || o.t)}</h3>
    <dl class="kv">${o.w?`<dt>Hiện tượng</dt><dd>${esc(o.w)}</dd>`:''}${o.r?`<dt>Việc cần làm</dt><dd>${esc(o.r)}</dd>`:''}</dl>
    ${o.src?`<div class="src">Nguồn: ${esc(o.src)}</div>`:''}</div></article>`;
}
function fillSel(sel, def){
  sel.innerHTML = IV.map(d => `<option value="${d.id}">${esc(d.n)}</option>`).join('');
  sel.value = def;
}
const A = $('#iv-a'), Bsel = $('#iv-b');
fillSel(A, 'ceftriaxon'); fillSel(Bsel, 'ringer');
function renderIV(){ const o = ivLookup(A.value, Bsel.value); $('#iv-out').innerHTML = o ? labelHTML(o) : ''; }
A.addEventListener('change', renderIV); Bsel.addEventListener('change', renderIV);
$('#iv-swap').addEventListener('click', () => { const t = A.value; A.value = Bsel.value; Bsel.value = t; renderIV(); });
// list of documented pairs
const ivPairs = [['ceftriaxon','ca-gluconat'],['ceftriaxon','ringer'],['phenytoin','g5'],['phenytoin','nacl'],['bicar','ca-gluconat'],['bicar','norad'],['bicar','dobu'],['panto','furo'],['pip','vanco'],['mau','g5'],['mau','ringer'],['mau','nacl']];
$('#iv-list').innerHTML = ivPairs.map(([a,b]) => { const o = ivLookup(a,b); return `<button class="mini" type="button" data-a="${a}" data-b="${b}"><span class="tag s-${o.s}">${o.s==='bad'?'Tương kỵ':o.s==='warn'?'Thận trọng':'Phù hợp'}</span><span><b>${esc(ivName(a))} + ${esc(ivName(b))}</b><span class="sm">${esc(o.r)}</span></span></button>`; }).join('');
$('#iv-list').addEventListener('click', e => { const b = e.target.closest('.mini'); if (!b) return; A.value = b.dataset.a; Bsel.value = b.dataset.b; renderIV(); $('#iv-out').scrollIntoView({block:'nearest'}); });
renderIV();

/* ---------- Interactions ---------- */

const DRmap = Object.fromEntries(DR.map(d => [d[0], {n:d[1], g:d[2]}]));
// rules on groups: [g1, g2, status, title, risk, watch, src, sameDrugOk]

const RANK = {bad:0, warn:1, time:2};
const picked = new Set(['warfarin','ibuprofen','ciprofloxacin','calci-carbonat']);
function renderChips(){
  const q = $('#dd-q').value.trim().toLowerCase();
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').toLowerCase();
  const nq = norm(q);
  $('#dd-chips').innerHTML = DR.filter(d => !nq || norm(d[1]).includes(nq) || picked.has(d[0])).map(d => `<button class="chip" type="button" data-id="${d[0]}" aria-pressed="${picked.has(d[0])}">${esc(d[1])}</button>`).join('') || '<span class="meta">Không có thuốc này trong danh sách của trang.</span>';
}
function renderDDI(){
  const ids = [...picked];
  const found = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++){
    const a = DRmap[ids[i]], b = DRmap[ids[j]];
    for (const [g1,g2,s,t,r,w,src] of DDI){
      if ((a.g.includes(g1) && b.g.includes(g2)) || (a.g.includes(g2) && b.g.includes(g1))){ found.push({s,t,r,w,src,pair:`${a.n} + ${b.n}`}); break; }
    }
  }
  found.sort((x,y) => RANK[x.s] - RANK[y.s]);
  const out = $('#dd-out');
  if (ids.length < 2){ out.innerHTML = labelHTML({s:'none', t:'Chọn ít nhất hai thuốc', w:'', r:'Trang sẽ liệt kê các tương tác đã ghi nhận giữa các thuốc đã chọn.', src:''}); return; }
  if (!found.length){ out.innerHTML = labelHTML({s:'none', t:'Không thấy tương tác trong dữ liệu của trang', w:'Trang chỉ có một số tương tác hay gặp, có nguồn rõ ràng.', r:'Vẫn tra Dược thư, tờ hướng dẫn sử dụng hoặc hỏi dược sĩ. Các cơ sở dữ liệu tương tác thường không thống nhất (Tukukino 2023).', src:''}); return; }
  const ST = {bad:'Tránh hoặc theo dõi chặt', warn:'Theo dõi', time:'Tách giờ dùng'};
  out.innerHTML = `<div class="list" style="margin-top:0">` + found.map(o => `<article class="label s-${o.s}"><div class="band"><span class="dot"></span>${ST[o.s]} · ${esc(o.pair)}</div><div class="body"><h3>${esc(o.t)}</h3><dl class="kv"><dt>Nguy cơ</dt><dd>${esc(o.r)}</dd><dt>Theo dõi</dt><dd>${esc(o.w)}</dd></dl><div class="src">Nguồn: ${esc(o.src)}</div></div></article>`).join('') + `</div>`;
}
$('#dd-q').addEventListener('input', renderChips);
$('#dd-chips').addEventListener('click', e => { const c = e.target.closest('.chip'); if (!c) return; const id = c.dataset.id; picked.has(id) ? picked.delete(id) : picked.add(id); renderChips(); renderDDI(); });
$('#dd-clear').addEventListener('click', () => { picked.clear(); renderChips(); renderDDI(); });
renderChips(); renderDDI();

/* ---------- Scenarios ---------- */

$('#scen').innerHTML = SC.map((c,i) => `<details${i===0?' open':''}><summary>${esc(c.t)}<small>${esc(c.s)}</small></summary><ol>${c.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol></details>`).join('');

/* ---------- Quiz ---------- */

let qi = 0, score = 0, answered = false;
const order = Q.map((_,i) => i);
function shuffleOpts(item){
  const idx = item.o.map((_,i) => i);
  for (let i = idx.length - 1; i > 0; i--){ const j = Math.floor(Math.random()*(i+1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx;
}
let curIdx = null;
function renderQ(){
  const box = $('#quiz');
  if (qi >= Q.length){
    box.innerHTML = `<div class="qhead"><span>Kết quả</span></div><p class="score">${score}/${Q.length}</p><p>${score >= 16 ? 'Rất tốt. Bạn nắm vững nội dung chính của bài.' : score >= 12 ? 'Khá. Xem lại các câu sai và phần tương ứng trong bài giảng.' : 'Cần ôn thêm. Xem lại phần 2, 4 và 6 của bài giảng rồi làm lại.'}</p><div class="btnrow"><button class="btn" id="q-restart" type="button">Làm lại</button></div>`;
    $('#q-restart').addEventListener('click', () => { qi = 0; score = 0; renderQ(); });
    return;
  }
  const item = Q[order[qi]]; curIdx = shuffleOpts(item); answered = false;
  box.innerHTML = `<div class="qhead"><span>Câu ${qi+1}/${Q.length}</span><span>Đúng: ${score}</span></div>
    <div class="progress"><i style="width:${qi/Q.length*100}%"></i></div>
    <p class="qtext">${esc(item.q)}</p>
    <div class="opts">${curIdx.map((k,i) => `<button class="opt" type="button" data-k="${k}">${String.fromCharCode(65+i)}. ${esc(item.o[k])}</button>`).join('')}</div>
    <div id="q-ex"></div>`;
  box.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => choose(+b.dataset.k)));
}
function choose(k){
  if (answered) return; answered = true;
  const item = Q[order[qi]], ok = k === item.a;
  if (ok) score++;
  $('#quiz').querySelectorAll('.opt').forEach(b => { const kk = +b.dataset.k; b.disabled = true; if (kk === item.a) b.classList.add('right'); else if (kk === k) b.classList.add('wrong'); });
  $('#q-ex').innerHTML = `<div class="explain"><b>${ok ? 'Đúng.' : 'Chưa đúng.'}</b> ${esc(item.e)}</div><div class="btnrow" style="margin-top:12px"><button class="btn" id="q-next" type="button">${qi === Q.length - 1 ? 'Xem kết quả' : 'Câu tiếp'}</button></div>`;
  $('#q-next').addEventListener('click', () => { qi++; renderQ(); });
  $('#q-next').focus();
}
renderQ();

/* ---------- Routing ---------- */
const VIEWS = ['iv','tuong-tac','tinh-huong','on-tap'];
function route(){
  const h = location.hash.slice(1);
  if (!VIEWS.includes(h)) return;
  const v = h; if (window.__showDrug) window.__showDrug();
  VIEWS.forEach(x => { $('#v-' + x).hidden = x !== v; });
  SR.querySelectorAll('nav.tabs a').forEach(a => a.toggleAttribute('aria-current', a.dataset.view === v) || (a.dataset.view === v && a.setAttribute('aria-current','page')));
  SR.querySelectorAll('nav.tabs a').forEach(a => { if (a.dataset.view === v) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current'); });
}
window.addEventListener('hashchange', route); route();
SR.querySelectorAll('nav.tabs a')[0].setAttribute('aria-current','page');
})();

})();
