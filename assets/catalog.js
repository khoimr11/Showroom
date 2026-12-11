/* Catalog PDF — thiết kế dạng catalogue bán hàng, tải về trực tiếp (không qua hộp thoại in) */
(function () {
  const PW = 1240, PH = 1754; // A4 @150dpi
  const C = { s1: '#e6ebe1', s2: '#c7cdbe', s3: '#a8b69a', s4: '#8da282', s5: '#6f8a6b', s6: '#587056', s7: '#435845', s8: '#354734', s9: '#2a382c', s10: '#1e2a20', gold: '#d9bf86', white: '#fbfcf9' };
  const H = 'Montserrat', B = 'Inter';
  const URL_SITE = /github\.io$/.test(location.hostname) ? location.origin + location.pathname : 'https://khoimr11.github.io/Showroom/';
  const CATN = { ghe: 'Ghế', ban: 'Bàn', tu: 'Tủ & kệ', bo: 'Bộ sân vườn' };
  const CATD = { ghe: 'Ghế ăn, ghế bar, ghế bập bênh, ghế bành', ban: 'Bàn ăn, bàn console, bàn trà, bàn cạnh', tu: 'Tủ ngăn kéo, tủ đầu giường, tủ buffet, kệ', bo: 'Bộ bàn ghế ban công & sân vườn' };
  const pad = n => String(n).padStart(2, '0');
  const money = n => (+n || 0).toLocaleString('vi-VN') + '₫';
  const phone = p => String(p).replace(/(\d{4})(\d{3})(\d+)/, '$1 $2 $3');
  const loadScript = src => new Promise((r, j) => { if ([...document.scripts].some(s => s.src === src)) return r(); const s = document.createElement('script'); s.src = src; s.onload = r; s.onerror = j; document.head.append(s); });
  const loadImg = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

  function page(bg) { const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; const c = cv.getContext('2d'); c.fillStyle = bg; c.fillRect(0, 0, PW, PH); c.textBaseline = 'alphabetic'; return [cv, c]; }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  function font(c, w, s, f = H) { c.font = `${w} ${s}px ${f}`; }
  function text(c, t, x, y, w, s, col, f = H, al = 'left') { font(c, w, s, f); c.fillStyle = col; c.textAlign = al; c.fillText(t, x, y); }
  function wrap(c, t, maxW, maxLines = 99) {
    const words = String(t).split(/\s+/), out = []; let cur = '';
    for (const w of words) { const n = cur ? cur + ' ' + w : w; if (c.measureText(n).width <= maxW) cur = n; else { out.push(cur); cur = w; } }
    out.push(cur);
    if (out.length > maxLines) { out.length = maxLines; let l = out[maxLines - 1]; while (c.measureText(l + '…').width > maxW && l.length) l = l.slice(0, -1); out[maxLines - 1] = l.trim() + '…'; }
    return out;
  }
  function para(c, t, x, y, maxW, lh, w, s, col, f = B, maxLines) { font(c, w, s, f); c.fillStyle = col; c.textAlign = 'left'; const ls = wrap(c, t, maxW, maxLines); ls.forEach((l, i) => c.fillText(l, x, y + i * lh)); return y + ls.length * lh; }
  function fluted(c, x, y, w, h, a = .06) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); for (let i = x; i < x + w; i += 34) { c.fillStyle = `rgba(255,255,255,${a})`; c.fillRect(i, y, 2, h); c.fillStyle = `rgba(0,0,0,${a * 2.6})`; c.fillRect(i + 26, y, 4, h); } c.restore(); }
  function glow(c, x, y, r, col, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col.replace(')', `,${a})`).replace('rgb', 'rgba')); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  function shadow(c, x, y, w, h, r, blur = 30, a = .22) { c.save(); c.shadowColor = `rgba(20,30,22,${a})`; c.shadowBlur = blur; c.shadowOffsetY = blur / 3; c.fillStyle = '#fff'; rr(c, x, y, w, h, r); c.fill(); c.restore(); }
  function photo(c, im, x, y, w, h, r, mode = 'contain') {
    c.save(); rr(c, x, y, w, h, r); c.clip();
    c.fillStyle = '#e3e8dd'; c.fillRect(x, y, w, h);
    if (im) {
      const sc = Math.max(w / im.width, h / im.height);
      if (mode === 'contain') { c.filter = 'blur(26px) brightness(.95)'; c.drawImage(im, x + (w - im.width * sc) / 2, y + (h - im.height * sc) / 2, im.width * sc, im.height * sc); c.filter = 'none'; const s2 = Math.min(w / im.width, h / im.height); c.drawImage(im, x + (w - im.width * s2) / 2, y + (h - im.height * s2) / 2, im.width * s2, im.height * s2); }
      else c.drawImage(im, x + (w - im.width * sc) / 2, y + (h - im.height * sc) / 2, im.width * sc, im.height * sc);
    }
    c.restore();
  }
  function pill(c, t, x, y, bg, col, s = 18, w = 700, al = 'left') { font(c, w, s); const tw = c.measureText(t).width, ph = s * 1.9, pw = tw + s * 1.6; const x0 = al === 'right' ? x - pw : x; c.fillStyle = bg; rr(c, x0, y, pw, ph, ph / 2); c.fill(); c.fillStyle = col; c.textAlign = 'left'; c.fillText(t, x0 + s * .8, y + ph * .66); return pw; }
  function gradText(c, t, x, y, s, w, cols) { font(c, w, s); const tw = c.measureText(t).width; const g = c.createLinearGradient(x, 0, x + tw, 0); cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k)); c.fillStyle = g; c.textAlign = 'left'; c.fillText(t, x, y); return tw; }

  /* ---------- pages ---------- */
  function cover(st, items, ims, logo) {
    const [cv, c] = page(C.s10);
    const g = c.createLinearGradient(0, 0, 0, PH); g.addColorStop(0, C.s10); g.addColorStop(.55, C.s9); g.addColorStop(1, C.s8); c.fillStyle = g; c.fillRect(0, 0, PW, PH);
    fluted(c, 0, 0, PW, PH, .045); glow(c, 1050, 260, 620, 'rgb(141,162,130)', .38); glow(c, 120, 1500, 520, 'rgb(88,112,86)', .45);
    c.fillStyle = 'rgba(251,252,249,.92)'; rr(c, 80, 80, 300, 116, 58); c.fill(); if (logo) { const h = 86, w = logo.width * h / logo.height; c.drawImage(logo, 80 + (300 - w) / 2, 95, w, h); }
    text(c, 'CATALOG · THÁNG ' + (new Date().getMonth() + 1) + '/' + new Date().getFullYear(), PW - 80, 152, 700, 22, C.s3, H, 'right');
    text(c, 'Thanh lý', 80, 420, 900, 168, C.s1);
    gradText(c, 'hàng trưng bày.', 84, 540, 104, 800, [C.s1, C.s3, C.s4, C.s2]);
    para(c, `${items.length} mẫu bàn · ghế · tủ · kệ · bộ sân vườn đang trưng bày tại Showroom VHG Living Furniture — giá thanh lý để giải phóng mặt bằng.`, 86, 620, 760, 44, 500, 30, 'rgba(230,235,225,.78)', B);
    // collage
    shadow(c, 340, 790, 820, 615, 34, 60, .5); photo(c, ims[0], 340, 790, 820, 615, 34, 'cover');
    shadow(c, 80, 1170, 430, 323, 26, 50, .55); c.fillStyle = C.s1; rr(c, 70, 1160, 450, 343, 30); c.fill(); photo(c, ims[1], 80, 1170, 430, 323, 24, 'cover');
    shadow(c, 860, 1300, 320, 240, 24, 40, .5); c.fillStyle = C.s1; rr(c, 850, 1290, 340, 260, 28); c.fill(); photo(c, ims[2], 860, 1300, 320, 240, 22, 'cover');
    // price badge
    const pr = items.filter(i => i.price).map(i => i.price);
    if (pr.length) {
      c.save(); c.translate(1060, 760); c.rotate(-.12); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 30; c.fillStyle = C.gold; c.beginPath(); c.arc(0, 0, 118, 0, 7); c.fill(); c.shadowColor = 'transparent';
      c.strokeStyle = C.s10; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 106, 0, 7); c.stroke();
      text(c, 'GIÁ CHỈ TỪ', 0, -30, 700, 20, C.s10, H, 'center'); const m = money(Math.min(...pr)); font(c, 900, 40); let s = 40; while (c.measureText(m).width > 190 && s > 24) font(c, 900, --s); c.fillStyle = C.s8; c.textAlign = 'center'; c.fillText(m, 0, 18); text(c, 'số lượng có hạn', 0, 54, 600, 18, C.s10, B, 'center'); c.restore();
    }
    c.fillStyle = 'rgba(230,235,225,.08)'; c.fillRect(0, PH - 150, PW, 150); c.fillStyle = 'rgba(230,235,225,.2)'; c.fillRect(0, PH - 150, PW, 1);
    text(c, 'Showroom VHG Living Furniture', 80, PH - 90, 700, 28, C.s1); text(c, st.address.replace(/^.*?–\s*/, ''), 80, PH - 52, 500, 22, C.s3, B);
    text(c, 'Đặt hàng: ' + phone(st.orderContact.phone), PW - 80, PH - 90, 700, 28, C.s1, H, 'right'); text(c, st.orderContact.name + ' · Zalo / Gọi', PW - 80, PH - 52, 500, 22, C.s3, B, 'right');
    return cv;
  }

  function intro(st, groups, logo, toc) {
    const [cv, c] = page(C.s1);
    const g = c.createLinearGradient(0, 0, PW, PH); g.addColorStop(0, '#eef1ea'); g.addColorStop(1, '#d9e0cf'); c.fillStyle = g; c.fillRect(0, 0, PW, PH);
    // wainscot lower wall
    c.fillStyle = 'rgba(168,182,154,.22)'; c.fillRect(0, 1120, PW, PH - 1120); for (let x = 0; x < PW; x += 124) { c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x, 1120, 2, PH); c.fillStyle = 'rgba(30,42,32,.07)'; c.fillRect(x + 2, 1120, 4, PH); } c.fillStyle = 'rgba(30,42,32,.12)'; c.fillRect(0, 1118, PW, 4);
    header(c, logo, 'Giới thiệu');
    text(c, 'VỀ VHG LIVING FURNITURE', 80, 250, 700, 20, C.s6);
    text(c, 'Thành viên Tập đoàn VHG.', 80, 320, 800, 52, C.s10); gradText(c, 'Đối tác của các nhà bán lẻ Mỹ.', 80, 384, 52, 800, [C.s6, C.s4]);
    para(c, 'VHG Living Furniture thành lập năm 2020, cung cấp dịch vụ quản lý chuỗi cung ứng cho thị trường thương mại quốc tế, dựa trên kinh nghiệm phân phối của Tập đoàn Việt Hồng (VHG). Công ty đã hợp tác với nhiều nhà bán lẻ lớn tại Mỹ, ở các nhóm nội thất trong nhà & ngoài trời, chiếu sáng, cải tạo nhà cửa và giải pháp lưu trữ.', 80, 446, 1080, 38, 400, 25, C.s7);
    const stats = [['2020', 'Năm thành lập'], ['VN · US', 'Kho & văn phòng'], ['R&D → B2B', 'Trọn chuỗi giá trị'], ['4', 'Nhóm sản phẩm']];
    stats.forEach(([a, b], i) => { const x = 80 + i * 275, y = 600; c.fillStyle = 'rgba(251,252,249,.7)'; rr(c, x, y, 255, 140, 26); c.fill(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.stroke(); gradText(c, a, x + 24, y + 66, 38, 800, [C.s8, C.s5]); text(c, b, x + 24, y + 106, 500, 19, C.s6, B); });
    // how to buy
    text(c, 'CÁCH MUA', 80, 820, 700, 20, C.s6);
    const steps = [['Chọn món ưng ý', 'Xem catalog hoặc web, ghi lại mã số #.'], ['Đăng ký giữ hàng', `Nhắn Zalo / gọi ${st.orderContact.name}.`], ['Đến showroom nhận', 'Tự kiểm tra, đóng gói, vận chuyển. Trả tiền mặt.']];
    steps.forEach(([a, b], i) => { const x = 80 + i * 365, y = 850; c.fillStyle = C.white; rr(c, x, y, 345, 210, 28); c.fill(); const gg = c.createLinearGradient(x + 24, y + 24, x + 84, y + 84); gg.addColorStop(0, C.s5); gg.addColorStop(1, C.s9); c.fillStyle = gg; c.beginPath(); c.arc(x + 54, y + 58, 30, 0, 7); c.fill(); text(c, String(i + 1), x + 54, y + 70, 800, 30, C.s1, H, 'center'); text(c, a, x + 24, y + 130, 700, 25, C.s10); para(c, b, x + 24, y + 166, 300, 28, 400, 19, C.s6, B, 2); });
    // TOC
    text(c, 'MỤC LỤC', 80, 1210, 700, 20, C.s8);
    toc.forEach((t, i) => { const y = 1250 + i * 92; c.fillStyle = 'rgba(251,252,249,.82)'; rr(c, 80, y, 620, 76, 22); c.fill(); text(c, CATN[t.cat], 110, y + 49, 800, 28, C.s10); text(c, `${t.n} mẫu`, 330, y + 48, 500, 20, C.s6, B); text(c, 'Trang ' + t.page, 670, y + 48, 700, 22, C.s7, H, 'right'); });
    // pickup box
    const bx = 740, by = 1250, bw = 420, bh = 92 * toc.length - 16 > 300 ? 92 * toc.length - 16 : 300;
    const gb = c.createLinearGradient(bx, by, bx + bw, by + bh); gb.addColorStop(0, C.s7); gb.addColorStop(1, C.s10); c.fillStyle = gb; rr(c, bx, by, bw, bh, 28); c.fill(); fluted(c, bx, by, bw, bh, .04);
    text(c, 'NHẬN HÀNG TẠI SHOWROOM', bx + 30, by + 50, 700, 18, C.s3);
    let yy = para(c, st.address.replace(/^.*?–\s*/, ''), bx + 30, by + 92, bw - 60, 32, 600, 23, C.s1, B, 3);
    yy = para(c, 'Thanh toán: ' + st.payment, bx + 30, yy + 14, bw - 60, 30, 400, 20, C.s2, B, 2);
    para(c, `${st.payContact.name} · ${phone(st.payContact.phone)}`, bx + 30, yy + 6, bw - 60, 30, 600, 20, C.s3, B, 1);
    footer(c, st, 2);
    return cv;
  }

  function header(c, logo, title, sub) {
    if (logo) { c.fillStyle = 'rgba(251,252,249,.9)'; rr(c, 80, 60, 210, 80, 40); c.fill(); const h = 60, w = logo.width * h / logo.height; c.drawImage(logo, 80 + (210 - w) / 2, 70, w, h); }
    text(c, 'CATALOG THANH LÝ HÀNG TRƯNG BÀY', PW - 80, 96, 700, 18, C.s6, H, 'right'); text(c, title + (sub ? ' · ' + sub : ''), PW - 80, 126, 500, 18, C.s5, B, 'right');
    c.fillStyle = 'rgba(30,42,32,.12)'; c.fillRect(80, 170, PW - 160, 2);
  }
  function footer(c, st, n) {
    const y = PH - 96; const g = c.createLinearGradient(0, y, PW, y); g.addColorStop(0, C.s10); g.addColorStop(1, C.s8); c.fillStyle = g; c.fillRect(0, y, PW, 96); fluted(c, 0, y, PW, 96, .035);
    text(c, `Đặt hàng: ${st.orderContact.name} · ${phone(st.orderContact.phone)} (Zalo)`, 80, y + 44, 700, 21, C.s1);
    text(c, URL_SITE.replace(/^https?:\/\//, '') + ' · giá & tình trạng cập nhật trực tiếp', 80, y + 74, 400, 17, C.s3, B);
    c.fillStyle = 'rgba(230,235,225,.14)'; c.beginPath(); c.arc(PW - 112, y + 48, 30, 0, 7); c.fill(); text(c, pad(n), PW - 112, y + 57, 800, 24, C.s1, H, 'center');
  }

  function productPage(st, cat, list, logo, ims, n, part, parts) {
    const [cv, c] = page(C.s1);
    const g = c.createLinearGradient(0, 0, 0, PH); g.addColorStop(0, '#eef1ea'); g.addColorStop(1, '#dfe5d8'); c.fillStyle = g; c.fillRect(0, 0, PW, PH);
    glow(c, 1100, 120, 420, 'rgb(168,182,154)', .35);
    header(c, logo, CATN[cat], parts > 1 ? `${part}/${parts}` : '');
    text(c, CATN[cat], 80, 248, 900, 60, C.s10); font(c, 900, 60); const tw = c.measureText(CATN[cat]).width;
    pill(c, `${list.total} mẫu`, 80 + tw + 22, 204, C.s7, C.s1, 20);
    text(c, CATD[cat], PW - 80, 246, 400, 21, C.s6, B, 'right');
    const cw = 530, ch = 655, gx = 40, gy = 30, x0 = 80, y0 = 290;
    list.items.forEach((it, i) => {
      const x = x0 + (i % 2) * (cw + gx), y = y0 + Math.floor(i / 2) * (ch + gy), im = ims[it.id] || [];
      shadow(c, x, y, cw, ch, 30, 34, .16); c.fillStyle = C.white; rr(c, x, y, cw, ch, 30); c.fill();
      const pw = cw - 28, ph = pw * 3 / 4;
      photo(c, im[0], x + 14, y + 14, pw, ph, 22);
      pill(c, '#' + pad(it.id), x + 30, y + 30, 'rgba(251,252,249,.92)', C.s10, 20, 800);
      if (it.status === 'reserved') pill(c, 'Đã có người giữ', x + cw - 30, y + 30, '#c9a86a', '#fff', 17, 700, 'right');
      if (it.oldPrice > it.price && it.price) { const off = Math.round((1 - it.price / it.oldPrice) * 100); c.save(); c.translate(x + cw - 66, y + 14 + ph - 52); c.fillStyle = C.s8; c.beginPath(); c.arc(0, 0, 42, 0, 7); c.fill(); text(c, '-' + off + '%', 0, 9, 900, 25, C.s1, H, 'center'); c.restore(); }
      const ty = y + 14 + ph + 10, tws = (pw - 3 * 10) / 4, ths = tws * 3 / 4;
      im.slice(1, 5).forEach((m, j) => m && photo(c, m, x + 14 + j * (tws + 10), ty, tws, ths, 12));
      let yy = ty + ths + 36;
      font(c, 700, 24); const nl = wrap(c, it.name, cw - 56, 2); c.fillStyle = C.s10; c.textAlign = 'left'; nl.forEach((l, k) => c.fillText(l, x + 28, yy + k * 29));
      yy += (nl.length - 1) * 29 + 30;
      para(c, it.sub, x + 28, yy, cw - 56, 24, 400, 17, C.s6, B, 1);
      const py = y + ch - 24;
      c.fillStyle = 'rgba(30,42,32,.08)'; c.fillRect(x + 28, py - 52, cw - 56, 1);
      if (it.price) {
        const w = gradText(c, money(it.price), x + 28, py, 38, 900, [C.s9, C.s6]);
        if (it.oldPrice > it.price) { font(c, 500, 20, B); c.fillStyle = C.s4; const o = money(it.oldPrice); c.fillText(o, x + 40 + w, py - 4); c.fillRect(x + 40 + w, py - 11, c.measureText(o).width, 2); }
      } else text(c, 'Liên hệ để nhận giá', x + 28, py - 4, 700, 24, C.s6);
      text(c, 'SL ' + it.qty, x + cw - 28, py - 4, 600, 18, C.s5, B, 'right');
    });
    footer(c, st, n);
    return cv;
  }

  function back(st, logo, qr) {
    const [cv, c] = page(C.s10);
    const g = c.createLinearGradient(0, 0, PW, PH); g.addColorStop(0, C.s7); g.addColorStop(.5, C.s9); g.addColorStop(1, C.s10); c.fillStyle = g; c.fillRect(0, 0, PW, PH);
    fluted(c, 0, 0, PW, PH, .045); glow(c, 200, 300, 600, 'rgb(141,162,130)', .3);
    c.fillStyle = 'rgba(251,252,249,.92)'; rr(c, 80, 80, 300, 116, 58); c.fill(); if (logo) { const h = 86, w = logo.width * h / logo.height; c.drawImage(logo, 80 + (300 - w) / 2, 95, w, h); }
    text(c, 'Hẹn gặp bạn', 80, 420, 900, 120, C.s1); gradText(c, 'tại Showroom.', 84, 540, 100, 800, [C.s1, C.s3, C.s4]);
    para(c, st.pickupNote, 86, 640, 1060, 42, 400, 27, 'rgba(230,235,225,.8)', B, 4);
    const rows = [['ĐỊA ĐIỂM', st.address.replace(/^.*?–\s*/, '')], ['THANH TOÁN', `${st.payment} · ${st.payContact.name} ${phone(st.payContact.phone)}`], ['HỖ TRỢ ĐẶT HÀNG', `${st.orderContact.name} · ${phone(st.orderContact.phone)} (Zalo / Gọi)`], ['EMAIL', 'contact@vhg.vn']];
    rows.forEach(([a, b], i) => { const y = 860 + i * 120; c.fillStyle = 'rgba(230,235,225,.16)'; c.fillRect(80, y - 40, 640, 1); text(c, a, 80, y, 700, 18, C.s3); para(c, b, 80, y + 40, 640, 34, 600, 25, C.s1, B, 2); });
    // QR card
    const qx = 800, qy = 820, qs = 360; c.fillStyle = C.white; rr(c, qx, qy, qs, qs + 110, 34); c.fill(); if (qr) c.drawImage(qr, qx + 30, qy + 30, qs - 60, qs - 60);
    text(c, 'Quét để xem giá &', qx + qs / 2, qy + qs + 26, 700, 22, C.s10, H, 'center'); text(c, 'tình trạng mới nhất', qx + qs / 2, qy + qs + 58, 700, 22, C.s10, H, 'center');
    c.fillStyle = 'rgba(230,235,225,.08)'; c.fillRect(0, PH - 150, PW, 150); c.fillStyle = 'rgba(230,235,225,.2)'; c.fillRect(0, PH - 150, PW, 1);
    text(c, 'VHG Living Furniture · Thành viên Tập đoàn VHG', 80, PH - 88, 700, 26, C.s1); text(c, 'www.vhg.vn/vi/living-furniture', 80, PH - 50, 500, 22, C.s3, B);
    text(c, 'Giá & số lượng có thể thay đổi — vui lòng xác nhận trước khi đến.', PW - 80, PH - 50, 400, 19, C.s3, B, 'right');
    return cv;
  }

  /* ---------- build ---------- */
  window.buildCatalog = async function (DB, notify) {
    notify('Đang tải thư viện…');
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/qrious/4.0.2/qrious.min.js').catch(() => { });
    if (!document.getElementById('canvasFonts')) { const l = document.createElement('link'); l.id = 'canvasFonts'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Lora:wght@700&family=Montserrat:wght@500;600;700;800;900&display=swap&subset=vietnamese'; document.head.append(l); await new Promise(r => { l.onload = r; setTimeout(r, 4000); }); }
    await Promise.all(['900 40px Montserrat', '800 40px Montserrat', '700 20px Montserrat', '500 20px Montserrat', '400 20px Inter', '600 20px Inter', '500 20px Inter'].map(f => document.fonts.load(f).catch(() => { })));
    const st = DB.settings, rank = { available: 0, reserved: 1 };
    const items = DB.items.filter(i => i.status === 'available' || i.status === 'reserved').sort((a, b) => rank[a.status] - rank[b.status] || a.id - b.id);
    const order = ['ghe', 'ban', 'tu', 'bo'];
    const groups = order.map(cat => ({ cat, items: items.filter(i => i.cat === cat) })).filter(g => g.items.length);
    // plan pages
    let pn = 3; const plan = [], toc = [];
    groups.forEach(g => { const parts = Math.ceil(g.items.length / 4); toc.push({ cat: g.cat, n: g.items.length, page: pn }); for (let p = 0; p < parts; p++) plan.push({ cat: g.cat, items: g.items.slice(p * 4, p * 4 + 4), total: g.items.length, n: pn++, part: p + 1, parts }); });
    notify('Đang tải ảnh sản phẩm…');
    const logo = await loadImg('assets/logo.png');
    const ims = {}; let done = 0;
    await Promise.all(items.map(async it => { ims[it.id] = await Promise.all(it.photos.slice(0, 5).map((p, k) => loadImg(`img/${k ? 'thumb' : 'full'}/${p}.jpg`))); notify(`Đang tải ảnh ${++done}/${items.length}…`); }));
    const pick = id => (ims[id] || [])[0];
    const heroIds = [44, 11, 47, 13, 42, 29].filter(id => items.some(i => i.id === id));
    const cvIms = await Promise.all((heroIds.length >= 3 ? heroIds : items.map(i => i.id)).slice(0, 3).map(id => loadImg(`img/full/${DB.items.find(i => i.id === id).photos[0]}.jpg`)));
    let qr = null; if (window.QRious) { const q = new QRious({ value: URL_SITE, size: 600, level: 'M', foreground: C.s10, background: C.white, padding: 0 }); qr = q.canvas || q.image; }
    const { jsPDF } = window.jspdf; const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
    const add = (cv, first) => { if (!first) doc.addPage(); doc.addImage(cv.toDataURL('image/jpeg', .86), 'JPEG', 0, 0, 210, 297, undefined, 'FAST'); };
    const total = plan.length + 3; let k = 0;
    notify(`Đang dựng trang ${++k}/${total}…`); add(cover(st, items, cvIms, logo), true);
    doc.link(0, 0, 210, 297, { url: URL_SITE });
    notify(`Đang dựng trang ${++k}/${total}…`); add(intro(st, groups, logo, toc));
    for (const p of plan) { notify(`Đang dựng trang ${++k}/${total}…`); add(productPage(st, p.cat, p, logo, ims, p.n, p.part, p.parts)); await new Promise(r => setTimeout(r, 0)); }
    notify(`Đang dựng trang ${++k}/${total}…`); add(back(st, logo, qr));
    doc.link(800 / PW * 210, 820 / PH * 297, 360 / PW * 210, 470 / PH * 297, { url: URL_SITE });
    doc.setProperties({ title: 'Catalog thanh lý hàng trưng bày · VHG Living Furniture', author: 'VHG Living Furniture', subject: 'Catalog thanh lý' });
    doc.save(`Catalog thanh ly VHG Showroom ${new Date().toLocaleDateString('vi-VN').replace(/\//g, '-')}.pdf`);
    notify('Đã tải catalog PDF ✓');
  };
})();
