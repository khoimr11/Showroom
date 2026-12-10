/* VHG Showroom — thanh lý hàng trưng bày */
const REPO = 'khoimr11/Showroom', BRANCH = 'main';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const CATS = [['all', 'Tất cả'], ['ghe', 'Ghế'], ['ban', 'Bàn'], ['tu', 'Tủ & kệ'], ['bo', 'Bộ sân vườn']];
const ST = { available: 'Còn hàng', reserved: 'Đã có người giữ', sold: 'Đã bán', hidden: 'Không bán (ẩn khỏi web)' };
const VIS = () => DB.items.filter(i => i.status !== 'hidden' || document.body.classList.contains('admin'));
const fixSt = () => DB.items.forEach(i => { if (i.qty === 0 && i.status === 'available') i.status = 'sold'; });
const vnd = n => (+n || 0).toLocaleString('vi-VN') + '₫';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtPhone = p => String(p).replace(/(\d{4})(\d{3})(\d+)/, '$1 $2 $3');
const img = (id, size = 'thumb') => `img/${size}/${id}.jpg`;

let DB = { settings: {}, items: [] }, AUTH = null, cat = 'all', q = '', sort = '';
let list = JSON.parse(localStorage.getItem('sr_list') || '[]');
const S = { token: sessionStorage.getItem('sr_tok'), pw: null, dirty: new Set() };

/* ---------------- boot ---------------- */
(async function boot() {
  try {
    const [d, a] = await Promise.all([
      fetch('data/store.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.json()),
      fetch('data/auth.json?t=' + Date.now()).then(r => r.json()).catch(() => null)]);
    DB = d; AUTH = a;
  } catch (e) { toast('Không tải được dữ liệu, thử tải lại trang'); }
  fixSt(); list = list.filter(id => DB.items.some(i => i.id === id && i.status === 'available'));
  if (S.token) document.body.classList.add('admin');
  heroWords(); marquee(); chips(); renderGrid(); renderInfo(); renderList(); effects(); coverflow(); chat();
  if (S.token) freshAdminData();
  const h = location.hash.match(/^#sp(\d+)/); if (h) { history.replaceState(null, '', location.pathname); openProduct(+h[1]); }
})();

/* ---------------- hero / effects ---------------- */
function heroWords() {
  const t = $('#heroTitle'); let k = 0;
  const wrap = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const f = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(w => {
          if (!w.trim()) return f.append(w);
          const s = document.createElement('span'); s.className = 'w' + (node.classList && node.classList.contains('grad') ? ' grad' : ''); s.textContent = w; s.style.animationDelay = (0.15 + k++ * 0.12) + 's'; f.append(s);
        });
        n.replaceWith(f);
      } else wrap(n);
    });
  };
  wrap(t); $$('.grad', t).forEach(g => { if (g.classList.contains('w')) return; g.classList.remove('grad'); });
  $('#sCount').textContent = DB.items.filter(i => i.status !== 'hidden').length;
  $('#sAvail').textContent = DB.items.filter(i => i.status === 'available').length;
}
function marquee() {
  const w = ['Ghế bập bênh', 'Tủ ngăn kéo', 'Bàn ăn', 'Tủ buffet', 'Bộ sân vườn', 'Ghế bar', 'Tủ đầu giường', 'Kệ TV'];
  const html = w.map(x => `<span>${x}</span>`).join('');
  $('#mq').innerHTML = html + html;
}
function effects() {
  const nav = $('#nav'), hero = $('#top'), frames = $$('[data-speed]'), story = $('.story'), steps = $$('#steps li'), vis = $$('#storyVis img');
  let last = -1;
  const onScroll = () => {
    const y = scrollY, hh = hero.offsetHeight;
    nav.classList.toggle('dark', y < hh - 90);
    if (y < hh) frames.forEach(f => { const s = +f.dataset.speed; f.style.transform = `translate3d(0,${y * s}px,0) rotate(${y * s * 0.02}deg)`; });
    if (innerWidth > 900) {
      const r = story.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
      $('#storyBar').style.width = (p * 100) + '%';
      const k = Math.min(2, Math.floor(p * 3));
      if (k !== last) { last = k; steps.forEach((s, i) => s.classList.toggle('on', i === k)); vis.forEach((s, i) => s.classList.toggle('on', i === k)); }
    }
  };
  addEventListener('scroll', () => requestAnimationFrame(onScroll), { passive: true }); onScroll();
  steps.forEach((s, i) => s.onclick = () => { const r = story.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * (i / 3 + 0.17), behavior: 'smooth' }); });
  observeReveal();
}
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
function observeReveal() { $$('.reveal:not(.in)').forEach(el => io.observe(el)); }
let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3200); }
const style = document.createElement('style'); style.textContent = '.nav.dark{background:rgba(30,42,32,.42);border-color:rgba(255,255,255,.18);color:#fff}.nav.dark .icon-btn{background:rgba(255,255,255,.14)}.nav.dark a.l:hover{background:rgba(255,255,255,.12)}'; document.head.append(style);

/* ---------------- catalog ---------------- */
function chips() {
  $('#chips').innerHTML = CATS.map(([k, v]) => `<button class="chip ${k === cat ? 'on' : ''}" data-c="${k}">${v}<small>${k === 'all' ? VIS().length : VIS().filter(i => i.cat === k).length}</small></button>`).join('');
  $$('#chips .chip').forEach(b => b.onclick = () => { cat = b.dataset.c; chips(); renderGrid(); });
}
$('#q').oninput = e => { q = e.target.value.trim().toLowerCase(); renderGrid(); };
$('#sort').onchange = e => { sort = e.target.value; renderGrid(); };
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').toLowerCase();
function priceHtml(it, cls = 'price') {
  if (it.status === 'sold') return `<span class="${cls} soldtxt">Đã bán · Hết hàng</span>`;
  if (it.status === 'hidden') return `<span class="${cls} soldtxt">Không bán</span>`;
  if (!it.price) return `<span class="${cls} ask">Liên hệ giá</span>`;
  const off = it.oldPrice > it.price ? Math.round((1 - it.price / it.oldPrice) * 100) : 0;
  return `<div>${off ? `<div><span class="old">${vnd(it.oldPrice)}</span><span class="off">-${off}%</span></div>` : ''}<div class="${cls}">${vnd(it.price)}</div></div>`;
}
function renderGrid() {
  let xs = VIS().filter(i => (cat === 'all' || i.cat === cat) && (!q || norm(i.name + ' ' + i.sub + ' #' + i.id).includes(norm(q))));
  const pr = i => i.price || 1e12, rank = { available: 0, reserved: 1, sold: 2 };
  xs.sort((a, b) => (rank[a.status] ?? 3) - (rank[b.status] ?? 3) || a.id - b.id);
  if (sort === 'asc') xs.sort((a, b) => pr(a) - pr(b));
  if (sort === 'desc') xs.sort((a, b) => (b.price || 0) - (a.price || 0));
  $('#grid').innerHTML = xs.length ? xs.map((it, k) => `
    <article class="card glass reveal ${it.status}" data-id="${it.id}" style="transition-delay:${(k % 4) * 60}ms">
      <div class="ph"><img loading="lazy" src="${img(it.photos[0])}" alt="${esc(it.name)}">
        <span class="no glass">#${String(it.id).padStart(2, '0')}</span>
        ${it.status === 'reserved' ? `<span class="st reserved">${ST.reserved}</span>` : ''}${it.status === 'sold' ? '<span class="soldmark">ĐÃ BÁN</span>' : ''}${it.status === 'hidden' ? '<span class="soldmark" style="font-size:18px;letter-spacing:.06em">ĐANG ẨN KHỎI WEB</span>' : ''}
        <span class="cnt glass">${it.photos.length} ảnh</span></div>
      <div class="info"><h3>${esc(it.name)}</h3><div class="s">${esc(it.sub)}</div>
        <div class="price-row">${priceHtml(it)}
          <button class="add ${list.includes(it.id) ? 'in' : ''}" data-add="${it.id}" ${it.status !== 'available' ? 'disabled' : ''} title="Thêm vào danh sách đăng ký">${list.includes(it.id) ? '✓' : '+'}</button></div></div>
    </article>`).join('') : '<p class="empty">Không tìm thấy sản phẩm phù hợp.</p>';
  $$('#grid .card').forEach(c => { c.addEventListener('transitionend', () => c.style.transitionDelay = '', { once: true }); c.onmousemove = e => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); }; });
  $$('#grid .card').forEach(c => c.onclick = e => { const a = e.target.closest('[data-add]'); if (a) { e.stopPropagation(); toggleList(+a.dataset.add); } else openProduct(+c.dataset.id); });
  observeReveal();
}

/* ---------------- product sheet ---------------- */
let gi = 0;
function openSheet(html) { $('#sheet').innerHTML = `<button class="icon-btn x glass" data-close>✕</button>` + html; $('#sheet').classList.add('on'); $('#scrim').classList.add('on'); document.body.style.overflow = 'hidden'; }
function hideAll() { $('#sheet').classList.remove('on'); $('#drawer').classList.remove('on'); $('#scrim').classList.remove('on'); $('#zoom').classList.remove('on'); document.body.style.overflow = ''; }
function closeAll() { if (history.state && history.state.ov) history.back(); else { hideAll(); if (location.hash.startsWith('#sp')) history.replaceState(null, '', location.pathname); } }
function pushOv(hash) { if (history.state && history.state.ov) history.replaceState({ ov: 1 }, '', hash || location.pathname); else history.pushState({ ov: 1 }, '', hash || location.pathname); }
addEventListener('popstate', () => { if ($('#zoom.on')) { $('#zoom').classList.remove('on'); history.pushState({ ov: 1 }, '', location.href); return; } hideAll(); });
$('#scrim').onclick = closeAll;
document.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeAll(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('#zoom.on')) return $('#zoom').classList.remove('on'); closeAll(); } if ($('#sheet.on .gal')) { if (e.key === 'ArrowRight') gal(1); if (e.key === 'ArrowLeft') gal(-1); } });
function openProduct(id) {
  const it = DB.items.find(i => i.id === id); if (!it) return; gi = 0;
  const s = DB.settings, inL = list.includes(id);
  openSheet(`<div class="pd">
    <div class="gal"><div class="main" id="gmain"><img src="${img(it.photos[0], 'full')}" alt="">
      ${it.photos.length > 1 ? '<button class="nav-b prev glass" onclick="gal(-1)">‹</button><button class="nav-b next glass" onclick="gal(1)">›</button>' : ''}<span class="zhint glass">Bấm ảnh để phóng to</span><span class="gcount glass" id="gcount">1/${it.photos.length}</span></div>
      <div class="thumbs">${it.photos.map((p, k) => `<img src="${img(p)}" class="${k ? '' : 'on'}" onclick="gal(0,${k})">`).join('')}</div></div>
    <div><span class="tag">#${String(it.id).padStart(2, '0')} · ${CATS.find(c => c[0] === it.cat)[1]}</span>
      <h2>${esc(it.name)}</h2><p class="muted">${esc(it.sub)}</p>
      <div class="meta"><span class="tag">${ST[it.status]}</span><span class="tag">Số lượng: ${it.qty}</span><span class="tag">Hàng trưng bày</span></div>
      ${it.note ? `<p class="hint">${esc(it.note)}</p>` : ''}
      <div style="margin-top:14px">${priceHtml(it, 'big')}</div>
      <div class="row">
        <button class="pill cta" ${it.status !== 'available' ? 'disabled style="opacity:.4"' : ''} id="pdAdd" onclick="toggleList(${id});this.textContent=list.includes(${id})?'✓ Đã thêm — bỏ khỏi danh sách':'+ Thêm vào danh sách đăng ký'">${inL ? '✓ Đã thêm — bỏ khỏi danh sách' : '+ Thêm vào danh sách đăng ký'}</button>
        ${inL || list.length ? '<button class="pill ghost glass" onclick="openDrawer()">Xem danh sách (' + list.length + ')</button>' : ''}
        <button class="pill ghost glass" onclick="share(${id})">Chia sẻ</button>
      </div>
      <div class="pickup"><b>Nhận hàng tại showroom</b><br>${esc(s.address)}<br>Thanh toán: ${esc(s.payment)}<br>Hỗ trợ đặt hàng: <a href="tel:${s.orderContact.phone}" style="font-weight:600">${esc(s.orderContact.name)} · ${fmtPhone(s.orderContact.phone)}</a></div>
    </div></div>
    ${(() => { const sim = DB.items.filter(x => x.cat === it.cat && x.id !== it.id && x.status !== 'sold' && x.status !== 'hidden').slice(0, 6); return sim.length ? `<div class="sim"><h4>Cùng nhóm ${CATS.find(c => c[0] === it.cat)[1].toLowerCase()}</h4><div class="simrow">${sim.map(x => `<button class="simc" onclick="openProduct(${x.id})"><img loading="lazy" src="${img(x.photos[0])}" alt=""><span>${esc(x.name)}</span><b>${x.price ? vnd(x.price) : 'Liên hệ giá'}</b></button>`).join('')}</div></div>` : ''; })()}`);
  $('#sheet').scrollTop = 0;
  pushOv('#sp' + id);
  const m = $('#gmain'); let x0 = null;
  m.ontouchstart = e => x0 = e.touches[0].clientX;
  m.ontouchend = e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) gal(dx < 0 ? 1 : -1); x0 = null; };
  $('#gmain img').onclick = () => { $('#zoom img').src = $('#gmain img').src; $('#zc').textContent = (gi + 1) + ' / ' + it.photos.length; $('#zoom').classList.add('on'); };
  m.dataset.id = id;
}
$('#zoom').onclick = e => { if (e.target.closest('.zp')) return gal(-1); if (e.target.closest('.zn')) return gal(1); $('#zoom').classList.remove('on'); };
{ let zx = null; const z = $('#zoom'); z.ontouchstart = e => zx = e.touches[0].clientX; z.ontouchend = e => { if (zx == null) return; const dx = e.changedTouches[0].clientX - zx; if (Math.abs(dx) > 40) { e.preventDefault(); gal(dx < 0 ? 1 : -1); } zx = null; }; }
window.gal = (d, k) => {
  const it = DB.items.find(i => i.id === +$('#gmain').dataset.id), n = it.photos.length;
  gi = k != null ? k : (gi + d + n) % n;
  const im = $('#gmain img'); im.style.opacity = 0;
  setTimeout(() => { im.src = img(it.photos[gi], 'full'); im.onload = () => im.style.transition = 'opacity .35s', im.style.opacity = 1; }, 120);
  $$('.thumbs img').forEach((t, j) => t.classList.toggle('on', j === gi));
  if ($('#gcount')) $('#gcount').textContent = (gi + 1) + '/' + n;
  if ($('#zoom.on')) { $('#zoom img').src = img(it.photos[gi], 'full'); $('#zc').textContent = (gi + 1) + ' / ' + n; }
  $$('.thumbs img')[gi]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
};
window.share = async id => {
  const it = DB.items.find(i => i.id === id), url = location.origin + location.pathname + '#sp' + id;
  try { if (navigator.share) await navigator.share({ title: it.name, text: `${it.name} — thanh lý tại Showroom VHG`, url }); else { await navigator.clipboard.writeText(url); toast('Đã sao chép liên kết sản phẩm'); } } catch (e) { }
};

/* ---------------- order list ---------------- */
window.toggleList = id => {
  const it = DB.items.find(i => i.id === id); if (!it || it.status !== 'available') return;
  list = list.includes(id) ? list.filter(x => x !== id) : [...list, id];
  localStorage.setItem('sr_list', JSON.stringify(list));
  toast(list.includes(id) ? 'Đã thêm vào danh sách đăng ký' : 'Đã bỏ khỏi danh sách');
  renderList(); renderGrid();
};
function renderList() {
  $('#cnt').textContent = $('#cnt2').textContent = list.length;
  const xs = list.map(id => DB.items.find(i => i.id === id)).filter(Boolean);
  $('#listItems').innerHTML = xs.length ? xs.map(it => `<div class="li"><img src="${img(it.photos[0])}"><div class="t">#${String(it.id).padStart(2, '0')} ${esc(it.name)}<small>${it.price ? vnd(it.price) : 'Liên hệ giá'}</small></div><button class="icon-btn" onclick="toggleList(${it.id})">✕</button></div>`).join('')
    : '<p class="muted" style="padding:20px 4px">Chưa có sản phẩm nào. Bấm “+” trên sản phẩm để thêm.</p>';
  const tot = xs.reduce((a, b) => a + (b.price || 0), 0), miss = xs.some(i => !i.price);
  $('#sum').textContent = !xs.length ? '0₫' : !tot ? 'Báo giá khi liên hệ' : vnd(tot) + (miss ? ' + món liên hệ giá' : '');
  const o = DB.settings.orderContact || {};
  $('#ordName').textContent = `${o.name} – ${fmtPhone(o.phone || '')}`;
  $('#callOrd').href = 'tel:' + o.phone;
  $('#oDate').placeholder = 'VD: sáng thứ 7';
}
const openDrawer = () => { renderList(); $('#sheet').classList.remove('on'); $('#drawer').classList.add('on'); $('#scrim').classList.add('on'); pushOv(); };
$('#btnList').onclick = $('#fab').onclick = openDrawer;
['oName', 'oPhone', 'oDate', 'oNote'].forEach(k => { const el = $('#' + k); el.value = localStorage.getItem('sr_' + k) || ''; el.oninput = () => localStorage.setItem('sr_' + k, el.value); });
function orderMsg() {
  const xs = list.map(id => DB.items.find(i => i.id === id)).filter(Boolean);
  const name = $('#oName').value.trim(), phone = $('#oPhone').value.replace(/\s/g, '');
  if (!xs.length) return toast('Danh sách đang trống'), null;
  if (!name || !/^(0|\+84)\d{9,10}$/.test(phone)) return toast('Vui lòng nhập họ tên và số điện thoại hợp lệ'), null;
  const o = DB.settings.orderContact;
  return `Chào ${o.name.split(' (')[0]}, mình muốn đăng ký mua hàng thanh lý tại Showroom VHG Living Furniture:\n` +
    xs.map((it, k) => `${k + 1}. #${String(it.id).padStart(2, '0')} ${it.name} – ${it.price ? vnd(it.price) : 'giá liên hệ'}`).join('\n') +
    `\nTạm tính: ${$('#sum').textContent}\n\nHọ tên: ${name}\nSĐT: ${phone}` + ($('#oDate').value.trim() ? `\nDự kiến đến nhận: ${$('#oDate').value.trim()}` : '') + ($('#oNote').value.trim() ? `\nGhi chú: ${$('#oNote').value.trim()}` : '') +
    `\nLink: ${location.origin + location.pathname}`;
}
function copyNow(t) { const a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } a.remove(); navigator.clipboard?.writeText(t).catch(() => { }); return ok; }
$('#sendZalo').onclick = () => {
  const m = orderMsg(); if (!m) return;
  copyNow(m); $('#msgPrev').value = m; $('#msgBox').open = true;
  toast('Đã sao chép tin nhắn — mở Zalo và dán để gửi');
  window.open('https://zalo.me/' + DB.settings.orderContact.phone, '_blank');
};
$('#sendSms').onclick = e => { const m = orderMsg(); if (!m) return e.preventDefault(); $('#sendSms').href = `sms:${DB.settings.orderContact.phone}?&body=${encodeURIComponent(m)}`; };

/* ---------------- pickup info ---------------- */
function renderInfo() {
  const s = DB.settings;
  $('#iAddr').textContent = s.address; $('#iMap').href = s.maps;
  $('#iPay').textContent = s.payment; $('#iPayC').textContent = `Liên hệ ${s.payContact.name} · ${fmtPhone(s.payContact.phone)}`; $('#iPayC').href = 'tel:' + s.payContact.phone;
  $('#iOrd').textContent = s.orderContact.name; $('#iOrdC').textContent = `Gọi / Zalo ${fmtPhone(s.orderContact.phone)}`; $('#iOrdC').href = 'tel:' + s.orderContact.phone;
  $('#iNote').innerHTML = `<b>Lưu ý:</b> ${esc(s.pickupNote)}`;
  $('#fContact').innerHTML = `<b>Showroom</b><p style="margin-top:8px;line-height:1.6">${esc(s.address)}<br><a href="${s.maps}" target="_blank" rel="noopener">Mở Google Maps →</a></p><p style="margin-top:8px;line-height:1.6">Đặt hàng: <a href="tel:${s.orderContact.phone}">${esc(s.orderContact.name)} · ${fmtPhone(s.orderContact.phone)}</a><br>Thanh toán: <a href="tel:${s.payContact.phone}">${esc(s.payContact.name)} · ${fmtPhone(s.payContact.phone)}</a></p><p style="margin-top:8px;line-height:1.6">Email: <a href="mailto:contact@vhg.vn">contact@vhg.vn</a><br><a href="https://www.vhg.vn/vi/living-furniture" target="_blank" rel="noopener">Website chính thức VHG Living Furniture →</a></p>`;
  $('#upd').textContent = DB.updated ? '· cập nhật ' + new Date(DB.updated).toLocaleString('vi-VN') : '';
}

/* ================= ADMIN ================= */
const b64 = u8 => btoa(String.fromCharCode(...new Uint8Array(u8)));
const ub64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function kdf(pass, salt, iter, forAes) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits', 'deriveKey']);
  const p = { name: 'PBKDF2', salt: ub64(salt), iterations: iter, hash: 'SHA-256' };
  return forAes ? crypto.subtle.deriveKey(p, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']) : b64(await crypto.subtle.deriveBits(p, base, 256));
}
async function seal(text, pass) {
  const salt = b64(crypto.getRandomValues(new Uint8Array(16))), iv = crypto.getRandomValues(new Uint8Array(12));
  const k = await kdf(pass, salt, AUTH.iter, true);
  return { salt, iv: b64(iv), ct: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(text))) };
}
async function unseal(v, pass) { const k = await kdf(pass, v.salt, AUTH.iter, true); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub64(v.iv) }, k, ub64(v.ct))); }
async function gh(path, opt = {}, tok = S.token) {
  const r = await fetch(`https://api.github.com/repos/${REPO}${path ? '/' + path : ''}`, { ...opt, headers: { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json', ...(opt.headers || {}) } });
  if (!r.ok) throw new Error(r.status + ' ' + (await r.text()).slice(0, 140));
  return r.json();
}
async function putFile(path, text, msg, tok) {
  let sha; try { sha = (await gh(`contents/${path}?ref=${BRANCH}`, {}, tok)).sha; } catch (e) { }
  const content = b64(new TextEncoder().encode(text));
  return gh(`contents/${path}`, { method: 'PUT', body: JSON.stringify({ message: msg, content, sha, branch: BRANCH }) }, tok);
}

$('#btnLogin').onclick = () => S.token ? toast('Bạn đang ở chế độ quản trị') : loginForm();
function loginForm() {
  openSheet(`<div class="modal-body" style="max-width:440px;margin:auto">
    <h3>Đăng nhập quản trị</h3><p class="muted">Dành cho nhân viên showroom để nhập giá, cập nhật tình trạng và xuất PDF.</p>
    <div class="f"><div><label>Email</label><input class="inp" id="lE" type="email" autocomplete="username"></div>
    <div><label>Mật khẩu</label><div style="position:relative"><input class="inp" id="lP" type="password" autocomplete="current-password" style="padding-right:70px"><button type="button" id="lEye" style="position:absolute;right:10px;top:50%;transform:translateY(-50%);font-size:13px;font-weight:600;color:var(--coral)">Hiện</button></div></div>
    <button class="btn cta" id="lGo">Đăng nhập</button><div id="lMsg" class="muted"></div></div></div>`);
  $('#lP').addEventListener('keydown', e => { if (e.key === 'Enter') $('#lGo').click(); });
  $('#lEye').onclick = () => { const p = $('#lP'); p.type = p.type === 'password' ? 'text' : 'password'; };
  $('#lGo').onclick = async () => {
    const e = $('#lE').value.trim().toLowerCase(), p = $('#lP').value.trim();
    if (!AUTH) return $('#lMsg').textContent = 'Chưa có cấu hình tài khoản.';
    $('#lMsg').textContent = 'Đang kiểm tra…';
    const h = await kdf(e + '|' + p, AUTH.salt, AUTH.iter);
    if (e !== AUTH.email || h !== AUTH.hash) return $('#lMsg').textContent = 'Sai email hoặc mật khẩu.';
    S.pw = p;
    if (!AUTH.vault) return connectForm();
    try { S.token = await unseal(AUTH.vault, p); } catch (x) { return $('#lMsg').textContent = 'Không mở được khoá kết nối.'; }
    enterAdmin();
  };
}
function connectForm() {
  openSheet(`<div class="modal-body" style="max-width:560px;margin:auto">
    <h3>Kết nối lưu dữ liệu (1 lần)</h3>
    <p class="muted">Để giá bạn nhập được lưu cho mọi người cùng xem, web cần một GitHub token chỉ có quyền ghi vào repo <b>${REPO}</b>. Token được mã hoá bằng mật khẩu admin rồi mới lưu, không ai đọc được nếu không có mật khẩu.</p>
    <ol class="muted" style="margin:12px 0 0 18px;line-height:1.7">
      <li>Mở <a style="color:var(--coral)" target="_blank" href="https://github.com/settings/personal-access-tokens/new">github.com/settings/personal-access-tokens/new</a></li>
      <li>Repository access: <b>Only select repositories → Showroom</b></li>
      <li>Permissions → bấm <b>+ Add permissions</b> → tick <b>Contents</b> → đổi Access thành <b>Read and write</b></li>
      <li>Expiration: chọn 1 năm → Generate → dán token vào đây</li></ol>
    <div class="f"><input class="inp" id="tk" placeholder="github_pat_…"><button class="btn cta" id="tkGo">Kết nối</button><div id="tkMsg" class="muted"></div></div></div>`);
  $('#tkGo').onclick = async () => {
    const t = $('#tk').value.replace(/[^\x21-\x7e]/g, ''); $('#tkMsg').textContent = 'Đang kiểm tra token…';
    try {
      const r = await gh('', {}, t); if (!r.permissions?.push) throw new Error('Token chưa có quyền ghi');
      AUTH.vault = await seal(t, S.pw);
      await putFile('data/auth.json', JSON.stringify(AUTH, null, 1), 'Admin: kết nối lưu dữ liệu', t);
      S.token = t; enterAdmin();
    } catch (e) { $('#tkMsg').textContent = /401/.test(e.message) ? 'Token không hợp lệ hoặc đã hết hạn.' : /403|404/.test(e.message) ? 'Token chưa được cấp quyền vào repo Showroom (Contents: Read and write).' : /fetch/i.test(e.message) ? 'Không kết nối được tới GitHub — kiểm tra mạng hoặc tắt chặn quảng cáo rồi thử lại.' : 'Lỗi: ' + e.message; }
  };
}
async function freshAdminData() { try { DB = await gh(`contents/data/store.json?ref=${BRANCH}`, { headers: { Accept: 'application/vnd.github.raw+json' }, cache: 'no-store' }); fixSt(); chips(); renderGrid(); renderInfo(); renderList(); } catch (e) { } }
function enterAdmin() { freshAdminData(); setTimeout(() => { chips(); renderGrid(); }, 0); sessionStorage.setItem('sr_tok', S.token); document.body.classList.add('admin'); closeAll(); toast('Đã vào chế độ quản trị'); }
$('#aOut').onclick = () => { if (S.dirty.size && !confirm('Có thay đổi chưa lưu. Vẫn đăng xuất?')) return; sessionStorage.removeItem('sr_tok'); S.token = null; document.body.classList.remove('admin'); chips(); renderGrid(); toast('Đã đăng xuất'); };

/* price table */
const digits = v => +String(v).replace(/\D/g, '') || 0;
$('#aTable').onclick = () => {
  openSheet(`<div class="modal-body"><h3>Bảng giá & tình trạng</h3><p class="muted" style="margin-bottom:12px">Nhập giá rồi bấm <b>Lưu</b>. Trang công khai cập nhật sau khoảng 1 phút.</p>
   <div class="table-wrap"><table><thead><tr><th></th><th>#</th><th>Tên sản phẩm</th><th>Giá gốc</th><th>Giá thanh lý</th><th>SL</th><th>Tình trạng</th><th>Ghi chú</th></tr></thead><tbody>
   ${DB.items.map(it => `<tr data-id="${it.id}"><td><img src="${img(it.photos[0])}"></td><td>${it.id}</td>
     <td><input class="name" data-k="name" value="${esc(it.name)}"></td>
     <td><input class="money" data-k="oldPrice" inputmode="numeric" value="${it.oldPrice ? it.oldPrice.toLocaleString('vi-VN') : ''}" placeholder="—"></td>
     <td><input class="money" data-k="price" inputmode="numeric" value="${it.price ? it.price.toLocaleString('vi-VN') : ''}" placeholder="Liên hệ"></td>
     <td><input data-k="qty" inputmode="numeric" style="width:60px" value="${it.qty}"></td>
     <td><select data-k="status">${Object.entries(ST).map(([k, v]) => `<option value="${k}" ${k === it.status ? 'selected' : ''}>${v}</option>`).join('')}</select></td>
     <td><input data-k="note" value="${esc(it.note)}" placeholder="VD: trầy nhẹ mặt trên"></td></tr>`).join('')}
   </tbody></table></div>
   <div class="row" style="display:flex;gap:10px;margin-top:14px;justify-content:flex-end"><span class="muted" id="dCount" style="margin-right:auto;align-self:center"></span><button class="btn soft" data-close>Đóng</button><button class="btn cta" id="save">Lưu thay đổi</button></div></div>`);
  $$('#sheet tbody input,#sheet tbody select').forEach(el => {
    el.oninput = el.onchange = () => {
      const tr = el.closest('tr'), it = DB.items.find(i => i.id === +tr.dataset.id), k = el.dataset.k;
      if (k === 'price' || k === 'oldPrice') { const n = digits(el.value); it[k] = n; if (el === document.activeElement && n) { el.value = n.toLocaleString('vi-VN'); } }
      else if (k === 'qty') it.qty = digits(el.value);
      else it[k] = el.value;
      S.dirty.add(it.id); tr.classList.add('dirty'); $('#dCount').textContent = S.dirty.size + ' sản phẩm đã sửa';
    };
  });
  $('#save').onclick = saveStore;
};
async function saveStore() {
  const b = $('#save'); if (b) { b.disabled = true; b.textContent = 'Đang lưu…'; }
  try {
    DB.updated = new Date().toISOString();
    await putFile('data/store.json', JSON.stringify(DB, null, 1), `Cập nhật giá/tình trạng (${S.dirty.size || 'cài đặt'})`);
    fixSt(); S.dirty.clear(); toast('Đã lưu ✓ Trang công khai cập nhật sau ~1 phút'); renderGrid(); renderInfo(); renderList(); chips(); heroWords();
    $$('#sheet tr.dirty').forEach(t => t.classList.remove('dirty')); if ($('#dCount')) $('#dCount').textContent = '';
  } catch (e) {
    if (/401|403/.test(e.message)) toast('Token hết hạn hoặc không đủ quyền — đăng nhập lại'); else toast('Lưu lỗi: ' + e.message);
  }
  if (b) { b.disabled = false; b.textContent = 'Lưu thay đổi'; }
}
addEventListener('beforeunload', e => { if (S.dirty.size) { e.preventDefault(); e.returnValue = ''; } });

/* settings */
$('#aSettings').onclick = () => {
  const s = DB.settings, F = [['address', 'Địa điểm'], ['maps', 'Link Google Maps'], ['payment', 'Hình thức thanh toán'], ['pickupNote', 'Lưu ý nhận hàng']];
  openSheet(`<div class="modal-body" style="max-width:640px;margin:auto"><h3>Thông tin nhận hàng</h3><div class="f">
    ${F.map(([k, l]) => `<div><label>${l}</label>${k === 'pickupNote' ? `<textarea class="inp" rows="3" data-s="${k}">${esc(s[k])}</textarea>` : `<input class="inp" data-s="${k}" value="${esc(s[k])}">`}</div>`).join('')}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label>Liên hệ thanh toán</label><input class="inp" data-p="payContact.name" value="${esc(s.payContact.name)}"></div><div><label>SĐT</label><input class="inp" data-p="payContact.phone" value="${esc(s.payContact.phone)}"></div>
    <div><label>Hỗ trợ đặt hàng</label><input class="inp" data-p="orderContact.name" value="${esc(s.orderContact.name)}"></div><div><label>SĐT / Zalo</label><input class="inp" data-p="orderContact.phone" value="${esc(s.orderContact.phone)}"></div></div>
    <button class="btn cta" id="save">Lưu</button></div></div>`);
  $('#save').onclick = () => {
    $$('[data-s]').forEach(el => s[el.dataset.s] = el.value.trim());
    $$('[data-p]').forEach(el => { const [a, b] = el.dataset.p.split('.'); s[a][b] = b === 'phone' ? el.value.replace(/\s/g, '') : el.value.trim(); });
    saveStore();
  };
};

/* password */
$('#aPw').onclick = () => {
  openSheet(`<div class="modal-body" style="max-width:440px;margin:auto"><h3>Đổi mật khẩu</h3><div class="f">
   <div><label>Mật khẩu hiện tại</label><input class="inp" type="password" id="p0"></div><div><label>Mật khẩu mới (≥ 10 ký tự)</label><input class="inp" type="password" id="p1"></div>
   <button class="btn cta" id="pGo">Đổi mật khẩu</button><div class="muted" id="pMsg"></div></div></div>`);
  $('#pGo').onclick = async () => {
    const p0 = $('#p0').value, p1 = $('#p1').value;
    if (p1.length < 10) return $('#pMsg').textContent = 'Mật khẩu mới cần ít nhất 10 ký tự.';
    if (await kdf(AUTH.email + '|' + p0, AUTH.salt, AUTH.iter) !== AUTH.hash) return $('#pMsg').textContent = 'Mật khẩu hiện tại không đúng.';
    const A = { ...AUTH, salt: b64(crypto.getRandomValues(new Uint8Array(16))) };
    A.hash = await kdf(A.email + '|' + p1, A.salt, A.iter);
    const save = AUTH; AUTH = A; A.vault = await seal(S.token, p1);
    try { await putFile('data/auth.json', JSON.stringify(A, null, 1), 'Admin: đổi mật khẩu'); toast('Đã đổi mật khẩu ✓'); closeAll(); }
    catch (e) { AUTH = save; $('#pMsg').textContent = 'Lỗi: ' + e.message; }
  };
};

/* CSV */
$('#aCsv').onclick = () => {
  const rows = [['STT', 'Tên sản phẩm', 'Nhóm', 'Giá gốc', 'Giá thanh lý', 'SL', 'Tình trạng', 'Ghi chú']].concat(DB.items.map(i => [i.id, i.name, CATS.find(c => c[0] === i.cat)[1], i.oldPrice || '', i.price || '', i.qty, ST[i.status], i.note]));
  dl(new Blob(['﻿' + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' }), 'Bang gia thanh ly showroom.csv');
};
function dl(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }

/* PDF catalog */
$('#aPdf').onclick = async () => {
  const s = DB.settings, items = DB.items.filter(i => i.status !== 'sold' && i.status !== 'hidden');
  const card = it => `<div class="pitem"><div class="im"><img src="${img(it.photos[0], 'full')}"></div>
    <div class="ths">${it.photos.slice(1, 5).map(p => `<img src="${img(p)}">`).join('')}</div>
    <h3>#${String(it.id).padStart(2, '0')} · ${esc(it.name)}</h3><div class="s">${esc(it.sub)}${it.note ? ' · ' + esc(it.note) : ''}</div>
    <div class="pp"><span>${ST[it.status]} · SL ${it.qty}${it.oldPrice ? ` · <s>${vnd(it.oldPrice)}</s>` : ''}</span><b>${it.price ? vnd(it.price) : 'Liên hệ'}</b></div></div>`;
  const pages = []; for (let i = 0; i < items.length; i += 4) pages.push(`<div class="ppage">${items.slice(i, i + 4).map(card).join('')}</div>`);
  $('#print').innerHTML = `<div class="pcover"><img class="lg" src="assets/logo.png"><h1>Thanh lý<br>hàng trưng bày</h1>
    <p>${items.length} sản phẩm · cập nhật ${new Date().toLocaleDateString('vi-VN')}<br>Nhận hàng tại: ${esc(s.address)}<br>Thanh toán: ${esc(s.payment)} – ${esc(s.payContact.name)} ${fmtPhone(s.payContact.phone)}<br>Hỗ trợ đặt hàng: ${esc(s.orderContact.name)} ${fmtPhone(s.orderContact.phone)}<br>${location.origin + location.pathname}</p></div>` + pages.join('');
  toast('Đang chuẩn bị PDF…');
  await Promise.all($$('#print img').map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
  setTimeout(() => window.print(), 200);
};

/* Post images (canvas, no crop) */
const CW = 1080, CH = 1350, BG = '#e6ebe1', DARK = '#1e2a20', TEAL = '#435845', TEAL2 = '#2a382c', RED = '#354734', GOLD = '#d9bf86', GREY = '#587056';
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function drawContain(c, im, x, y, w, h, r) {
  c.save(); rr(c, x, y, w, h, r); c.clip();
  const sc = Math.max(w / im.width, h / im.height); c.filter = 'blur(28px) brightness(.92)';
  c.drawImage(im, x + (w - im.width * sc) / 2, y + (h - im.height * sc) / 2, im.width * sc, im.height * sc); c.filter = 'none';
  const s2 = Math.min(w / im.width, h / im.height); c.drawImage(im, x + (w - im.width * s2) / 2, y + (h - im.height * s2) / 2, im.width * s2, im.height * s2);
  c.restore();
}
function shadowBox(c, x, y, w, h, r) { c.save(); c.shadowColor = 'rgba(0,0,0,.22)'; c.shadowBlur = 28; c.shadowOffsetY = 8; c.fillStyle = '#fff'; rr(c, x, y, w, h, r); c.fill(); c.restore(); }
function fit(c, text, font, max, start, min) { let s = start; do { c.font = font.replace('#', s); } while (c.measureText(text).width > max && --s > min); return s; }
async function postImage(it, logo) {
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const c = cv.getContext('2d'), s = DB.settings;
  c.fillStyle = BG; c.fillRect(0, 0, CW, CH); c.fillStyle = '#d6ddcd'; c.beginPath(); c.ellipse(80, 1220, 340, 340, 0, 0, 7); c.fill();
  const lh = 105, lw = logo.width * lh / logo.height; c.drawImage(logo, 40, 14, Math.min(210, lw), Math.min(210, lw) * logo.height / logo.width);
  c.font = '800 25px Montserrat'; const tag = 'THANH LÝ HÀNG TRƯNG BÀY', tw = c.measureText(tag).width;
  c.fillStyle = TEAL; rr(c, CW - 40 - tw - 56, 38, tw + 56, 56, 28); c.fill(); c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText(tag, CW - 40 - (tw + 56) / 2, 67);
  const ims = await Promise.all(it.photos.slice(0, 5).map(p => loadImg(img(p, 'full'))));
  const hx = 80, hw = 920, hy = 128, hh = 690;
  shadowBox(c, hx, hy, hw, hh, 30); drawContain(c, ims[0], hx, hy, hw, hh, 30);
  c.fillStyle = '#fff'; rr(c, hx + 20, hy + 20, 110, 44, 22); c.fill(); c.fillStyle = DARK; c.font = '700 24px Montserrat'; c.fillText('#' + String(it.id).padStart(2, '0'), hx + 75, hy + 43);
  // sticker
  c.save(); c.translate(CW - 110, hy + hh - 70); c.rotate(-10 * Math.PI / 180);
  c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowBlur = 16; c.fillStyle = GOLD; c.beginPath(); c.arc(0, 0, 88, 0, 7); c.fill(); c.shadowColor = 'transparent';
  c.strokeStyle = DARK; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 80, 0, 7); c.stroke();
  const stt = it.status === 'available' ? ['SỐ LƯỢNG', 'CÓ HẠN', 'giá hời'] : it.status === 'reserved' ? ['ĐÃ CÓ', 'NGƯỜI GIỮ', ''] : ['', 'ĐÃ BÁN', ''];
  c.fillStyle = DARK; c.font = '700 19px Montserrat'; c.fillText(stt[0], 0, -34); c.fillStyle = RED; c.font = `900 ${stt[1].length > 7 ? 24 : 33}px Montserrat`; c.fillText(stt[1], 0, 6); c.fillStyle = DARK; c.font = '700 22px Lora'; c.fillText(stt[2], 0, 42); c.restore();
  let y = hy + hh + 16; const th = ims.slice(1, 5);
  if (th.length) { const g = 12, w = (hw - 3 * g) / 4, h = w * 3 / 4; let x = hx + (hw - (th.length * w + (th.length - 1) * g)) / 2; th.forEach(im => { shadowBox(c, x, y, w, h, 16); drawContain(c, im, x, y, w, h, 16); x += w + g; }); y += h + 16; }
  c.textAlign = 'left'; c.textBaseline = 'top'; c.fillStyle = DARK; const ns = fit(c, it.name, '700 #px Lora', hw, 50, 34); c.fillText(it.name, hx, y + 4); y += ns + 16;
  c.fillStyle = GREY; fit(c, it.sub, '500 #px Montserrat', hw, 26, 18); c.fillText(it.sub, hx + 2, y);
  const py = CH - 110 - 28 - 84; c.fillStyle = '#fff'; rr(c, 80, py, 920, 84, 18); c.fill(); c.strokeStyle = '#c7cdbe'; c.lineWidth = 2; c.stroke();
  c.fillStyle = TEAL; rr(c, 80, py, 300, 84, [18, 0, 0, 18]); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 28px Montserrat'; c.fillText('GIÁ THANH LÝ', 230, py + 43);
  c.textAlign = 'left'; c.fillStyle = RED;
  if (it.price) { fit(c, vnd(it.price), '900 #px Montserrat', 360, 50, 30); c.fillText(vnd(it.price), 405, py + 44); if (it.oldPrice > it.price) { const pw = c.measureText(vnd(it.price)).width; c.fillStyle = GREY; c.font = '600 24px Montserrat'; const o = vnd(it.oldPrice), ox = 405 + pw + 22; c.fillText(o, ox, py + 46); c.fillRect(ox, py + 46, c.measureText(o).width, 2); } }
  else { c.font = '700 26px Montserrat'; c.fillText('Inbox / ghé showroom để nhận giá', 405, py + 44); }
  c.fillStyle = TEAL2; c.fillRect(0, CH - 110, CW, 110);
  c.fillStyle = GOLD; c.beginPath(); c.arc(63, CH - 75, 13, 0, 7); c.fill(); c.beginPath(); c.moveTo(53, CH - 68); c.lineTo(73, CH - 68); c.lineTo(63, CH - 50); c.fill(); c.fillStyle = TEAL2; c.beginPath(); c.arc(63, CH - 75, 5, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.textBaseline = 'top'; c.font = '700 27px Montserrat'; c.fillText('Mua trực tiếp tại Showroom VHG Living Furniture', 100, CH - 84);
  c.fillStyle = '#c7cdbe'; fit(c, s.address.replace(/^.*?–\s*/, '') + '  ·  Đặt hàng: ' + fmtPhone(s.orderContact.phone), '500 #px Montserrat', 940, 24, 16); c.fillText(s.address.replace(/^.*?–\s*/, '') + '  ·  Đặt hàng: ' + fmtPhone(s.orderContact.phone), 100, CH - 46);
  return new Promise(r => cv.toBlob(r, 'image/jpeg', .9));
}
const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, ' ');
$('#aImgs').onclick = async () => {
  if (!window.JSZip) return toast('Đang tải thư viện, thử lại sau vài giây');
  if (!$('#canvasFonts')) { const l = document.createElement('link'); l.id = 'canvasFonts'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Lora:wght@700&family=Montserrat:wght@500;600;700;800;900&display=swap&subset=vietnamese'; document.head.append(l); await new Promise(r => { l.onload = r; setTimeout(r, 4000); }); }
  await Promise.all(['800 25px Montserrat', '900 40px Montserrat', '500 20px Montserrat', '700 20px Lora'].map(f => document.fonts.load(f)));
  const logo = await loadImg('assets/logo.png'), zip = new JSZip(), items = DB.items.filter(i => i.status !== 'sold' && i.status !== 'hidden');
  for (let k = 0; k < items.length; k++) { toast(`Đang tạo ảnh ${k + 1}/${items.length}…`); zip.file(`${String(items[k].id).padStart(2, '0')} - ${slug(items[k].name)}.jpg`, await postImage(items[k], logo)); }
  dl(await zip.generateAsync({ type: 'blob' }), 'Anh dang ban thanh ly.zip'); toast('Đã tải ảnh đăng bài ✓');
};

/* ---------------- Showroom coverflow ---------------- */
function coverflow() {
  const box = $('#cf'); if (!box) return; let k = 0, timer;
  const items = () => $$('.cf-item', box);
  const dots = () => { const n = items().length; $('#cfDots').innerHTML = Array.from({ length: n }, (_, i) => `<button aria-label="Ảnh ${i + 1}" class="${i === k ? 'on' : ''}"></button>`).join(''); $$('#cfDots button').forEach((b, i) => b.onclick = () => go(i)); };
  const lay = () => {
    const xs = items(), n = xs.length; if (!n) return; k = (k + n) % n; const w = innerWidth < 760 ? 46 : 58;
    xs.forEach((el, i) => {
      let d = i - k; if (d > n / 2) d -= n; if (d < -n / 2) d += n; const a = Math.abs(d);
      el.style.transform = `translate(-50%,-50%) translateX(${d * w}%) translateZ(${-a * 160}px) rotateY(${-d * 18}deg) scale(${1 - a * 0.16})`;
      el.style.opacity = a > 2 ? 0 : 1 - a * 0.28; el.style.filter = a ? `saturate(${1 - a * .25}) brightness(${1 - a * .08})` : 'none';
      el.style.zIndex = 10 - a; el.style.pointerEvents = a > 2 ? 'none' : 'auto';
      el.onclick = () => { if (d) go(i); else { $('#zoom img').src = el.querySelector('img').src; $('#zc').textContent = 'Showroom LF'; $('#zoom').classList.add('on'); pushOv(); } };
    });
    dots();
  };
  const go = i => { k = i; lay(); restart(); };
  const restart = () => { clearInterval(timer); timer = setInterval(() => { k++; lay(); }, 3800); };
  $('#cfPrev').onclick = () => go(k - 1); $('#cfNext').onclick = () => go(k + 1);
  box.onmouseenter = () => clearInterval(timer); box.onmouseleave = restart;
  let x0 = null; box.ontouchstart = e => x0 = e.touches[0].clientX; box.ontouchend = e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(k + (dx < 0 ? 1 : -1)); x0 = null; };
  new MutationObserver(lay).observe(box, { childList: true });
  addEventListener('resize', lay); lay(); restart();
}

/* ---------------- floating chat ---------------- */
function chat() {
  const s = DB.settings, o = s.orderContact, p = s.payContact;
  $('#chatmenu').innerHTML = `
    <a href="https://zalo.me/${o.phone}" target="_blank" rel="noopener"><span class="ci">Zalo</span><span>Chat Zalo đặt hàng<small>${esc(o.name)} · ${fmtPhone(o.phone)}</small></span></a>
    <a href="tel:${o.phone}"><span class="ci"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg></span><span>Gọi hỗ trợ đặt hàng<small>${fmtPhone(o.phone)}</small></span></a>
    <a href="tel:${p.phone}"><span class="ci">₫</span><span>Hỏi về thanh toán<small>${esc(p.name)} · ${fmtPhone(p.phone)}</small></span></a>`;
  $('#mapbtn').href = s.maps;
  $('#chatbtn').onclick = e => { e.stopPropagation(); $('#chatdock').classList.toggle('on'); };
  document.addEventListener('click', e => { if (!e.target.closest('#chatdock')) $('#chatdock').classList.remove('on'); });
}
