/* Rota Yarışı (telefon/panel, 24 Aralık 2026): Rota Kur · Çalışma Modu. Tahtadaki Rota Yarışı'nın aynısı.
   Harita oyun/turkiye.json (Türkiye Turu ile aynı; © OpenStreetMap katkıcıları), il komşulukları oyun/rota.json (197 komşuluk, plaka kodlarıyla).
   Puan: en kısa yol 100, bir il fazlası 70, iki il fazlası 40, daha uzunu 20. Puan kaydı yalnız bu cihazda (localStorage). Kullanım: UmalRota.ac({ kok, geri, dis }) ; UmalRota.kapat() */
(function () {
  const BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^/]*$/, '') : 'oyun/';
  const BOLGE = ['Marmara', 'Ege', 'Akdeniz', 'İç Anadolu', 'Karadeniz', 'Doğu Anadolu', 'Güneydoğu Anadolu'];
  const RENK = { 'Marmara': '#5b8fd1', 'Ege': '#3fb5a8', 'Akdeniz': '#d97aa6', 'İç Anadolu': '#b89c6a', 'Karadeniz': '#4fae6f', 'Doğu Anadolu': '#9a7fd6', 'Güneydoğu Anadolu': '#d9785b' };
  const SOL = Object.fromEntries(Object.entries(RENK).map(([b, h]) => { const n = parseInt(h.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, l = n & 255; return [b, `rgb(${Math.round((r + 88) / 3)},${Math.round((g + 138) / 3)},${Math.round((l + 204) / 3)})`]; }));   // Rota Kur'da soluk bölge rengi (tahtadaki gibi)
  const KX = 0.78;
  const ZORLUK = ['Kolay', 'Orta', 'Zor'], ARALIK = [[3, 4], [5, 7], [8, 13]];   // başlangıçla hedef arası adım sayısı
  const MODLAR = { rota: ['Rota Kur', 'İki il verilir, komşu illere dokunarak en kısa yolu kurarsın.', '#22d3d3'], calis: ['Çalışma Modu', 'Bir ile dokun, komşu illeri yanar.', '#ffcc33'] };
  let V = null, yukleniyor = null, K = {}, S = null, cv = null, cx = null, raf = 0;
  const kayit = { oku() { try { return JSON.parse(localStorage.getItem('umalRota') || '{}'); } catch (e) { return {}; } }, yaz(o) { try { localStorage.setItem('umalRota', JSON.stringify(o)); } catch (e) {} } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function yukle() {
    if (V) return Promise.resolve(V);
    return yukleniyor || (yukleniyor = Promise.all([fetch(BASE + 'turkiye.json?v=20261214').then(r => r.json()), fetch(BASE + 'rota.json?v=20261224').then(r => r.json())]).then(([d, ro]) => {
      const U = [], IL = {};
      for (const u of d.u) {
        u.polys = u.p.map(r => { const a = []; for (let i = 0; i < r.length - 1; i += 2) a.push([r[i] / 100 * KX, r[i + 1] / 100]); return a; });
        u.path = new Path2D(); u.bb = [];
        for (const a of u.polys) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; a.forEach((q, i) => { i ? u.path.lineTo(q[0], q[1]) : u.path.moveTo(q[0], q[1]); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }); u.path.closePath(); u.bb.push([x0, y0, x1, y1]); }
        u.mx = u.m[0] / 100 * KX; u.my = u.m[1] / 100; U.push(u); IL[u.k] = u;
      }
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; U.forEach(u => u.bb.forEach(q => { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[2]); y1 = Math.max(y1, q[3]); })); const p = (x1 - x0) * 0.04;
      const KM = {}; for (const [a, L] of Object.entries(ro.k || {})) KM[+a] = L.map(Number);
      V = { U, IL, KM, G: [x0 - p, y0 - p, x1 + p, y1 + p], kaynak: d.harita_kaynak || '' }; return V;
    }));
  }
  function enKisa(a, b) {
    const geldi = { [a]: null }, q = [a];
    for (let i = 0; i < q.length; i++) { const x = q[i]; if (x === b) break; for (const y of (V.KM[x] || [])) if (!(y in geldi)) { geldi[y] = x; q.push(y); } }
    if (!(b in geldi)) return []; const yol = [b]; while (yol[yol.length - 1] !== a) yol.push(geldi[yol[yol.length - 1]]); return yol.reverse();
  }
  const SIMGE = (renk, n1, n2, cls) => `<svg viewBox="0 0 48 48" class="${cls || ''}"><path d="M10 34L22 22L29 30L38 14" fill="none" stroke="${renk}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="34" r="5" fill="${n1}" stroke="${renk}" stroke-width="2"/><circle cx="38" cy="14" r="5" fill="${n2}" stroke="${renk}" stroke-width="2"/></svg>`;
  const IKON = { rota: SIMGE('#0d1726', '#ffffff', '#ffffff'), calis: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#0d1726" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M10 14h12v22H10zM26 14h12v22H26z"/></g></svg>' };
  /* ---- ses ---- */
  let ac = null;
  function bip(tur) {
    if (!S || !S.ses) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const t0 = ac.currentTime; (tur ? [523, 659, 784] : [220, 165]).forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; o.connect(g); g.connect(ac.destination); const a = t0 + i * (tur ? .12 : .2); g.gain.setValueAtTime(.18, a); g.gain.exponentialRampToValueAtTime(.001, a + (tur ? .2 : .3)); o.start(a); o.stop(a + .32); }); } catch (e) {}
  }
  /* ---- durum ---- */
  function yeniDurum() { const k = kayit.oku(); return Object.assign({ ek: 'menu', mod: null, zorluk: 1, adet: 5, ses: true, zm: 1, zc: null, sorular: [], i: 0, puan: 0, dogru: 0, sonuc: null, sec: null, yol: [], mesaj: '' }, k.ayar || {}, { ek: 'menu', zm: 1, zc: null }); }
  function ayarKaydet() { const k = kayit.oku(); k.ayar = { zorluk: S.zorluk, adet: S.adet, ses: S.ses }; kayit.yaz(k); }
  function sorular() {
    const U = V.U.map(u => u.k).filter(k => V.KM[k]), [lo, hi] = ARALIK[S.zorluk], L = []; let deneme = 0;
    while (L.length < S.adet && deneme < 4000) { deneme++; const a = U[Math.floor(Math.random() * U.length)], b = U[Math.floor(Math.random() * U.length)]; if (a === b) continue; const y = enKisa(a, b); if (y.length && lo <= y.length - 1 && y.length - 1 <= hi && !L.some(s => s.a === a && s.b === b)) L.push({ a, b, en: y }); }
    return L;
  }
  function basla(mod) {
    S.mod = mod; S.ek = 'oyun'; S.sonuc = null; S.sec = null; S.zm = 1; S.zc = null; S.mesaj = '';
    if (mod === 'calis') S.sorular = []; else { S.sorular = sorular(); S.i = 0; S.puan = 0; S.dogru = 0; if (!S.sorular.length) { S.ek = 'menu'; ciz(); return; } S.yol = [S.sorular[0].a]; }
    ciz();
  }
  const hedef = () => S.sorular[S.i] || null;
  function sonraki() { S.i++; if (S.i >= S.sorular.length) bitir(); else { S.sonuc = null; S.mesaj = ''; S.yol = [hedef().a]; ciz(); } }
  function bitir() {
    S.ek = 'bitti'; const k = kayit.oku(); k.en = k.en || {}; const a = ZORLUK[S.zorluk] + '|' + S.adet; const eski = k.en[a] || 0; S.yeniRekor = S.puan > eski;
    if (S.yeniRekor) k.en[a] = S.puan; k.tur = (k.tur || 0) + 1; kayit.yaz(k); S.eski = eski; if (S.puan >= 70 * S.sorular.length) bip(true); ciz();
  }
  function rotaBitir() {
    const h = hedef(), ara = S.yol.length - 2, en = h.en.length - 2, fark = ara - en, pt = fark <= 0 ? 100 : (fark === 1 ? 70 : (fark === 2 ? 40 : 20));
    S.puan += pt; if (fark <= 0) S.dogru++; bip(fark <= 1); S.sonuc = { ok: fark <= 0, pes: false, puan: pt, ara, en }; ciz();
  }
  function pes() { if (!S.sonuc) { S.sonuc = { ok: false, pes: true, puan: 0 }; bip(false); ciz(); } }
  function geriAl() { if (!S.sonuc && S.yol.length > 1) { S.yol.pop(); S.mesaj = ''; kart(); harita(); } }
  /* ---- harita ---- */
  function gorus() {
    const [lo0, la0, lo1, la1] = V.G, w = cv.clientWidth, h = cv.clientHeight, s0 = Math.min(w / (lo1 - lo0), h / (la1 - la0)), s = s0 * S.zm;
    const [cl, ca] = S.zc || [(lo0 + lo1) / 2, (la0 + la1) / 2]; return { s, ox: w / 2 - cl * s, oy: h / 2 + ca * s, w, h, cl, ca };
  }
  const mrk = (g, k) => { const u = V.IL[k]; return [g.ox + u.mx * g.s, g.oy - u.my * g.s]; };
  function cizgi(g, L, renk, kesik, kal) { if (L.length < 2) return; cx.setLineDash(kesik ? [9, 7] : []); cx.strokeStyle = renk; cx.lineWidth = kal; cx.lineCap = 'round'; cx.lineJoin = 'round'; cx.beginPath(); L.forEach((k, i) => { const [x, y] = mrk(g, k); i ? cx.lineTo(x, y) : cx.moveTo(x, y); }); cx.stroke(); cx.setLineDash([]); }
  function haritaCiz() {
    raf = 0; if (!cv || S.ek !== 'oyun') return; const d = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    const g = gorus(); cx.setTransform(d, 0, 0, d, 0, 0); { const gr = cx.createRadialGradient(W / 2, H * .45, 10, W / 2, H * .45, Math.max(W, H) * .75); gr.addColorStop(0, '#16456e'); gr.addColorStop(.6, '#0c2d4f'); gr.addColorStop(1, '#06182d'); cx.fillStyle = gr; cx.fillRect(0, 0, W, H); }
    cx.save(); cx.translate(g.ox, g.oy); cx.scale(g.s, -g.s); cx.lineWidth = 1 / g.s; cx.lineJoin = 'round';
    cx.save(); cx.translate(0, -4 / g.s); cx.fillStyle = 'rgba(0,0,0,.22)'; for (const u of V.U) cx.fill(u.path); cx.restore();
    const R = S.mod === 'rota' ? SOL : RENK; cx.strokeStyle = 'rgba(220,235,250,.7)'; for (const u of V.U) { cx.fillStyle = R[u.b]; cx.fill(u.path); cx.stroke(u.path); }
    const boya = (k, renk) => { const u = V.IL[k]; if (!u) return; cx.fillStyle = renk; cx.fill(u.path); cx.strokeStyle = '#ffffff'; cx.lineWidth = 2 / g.s; cx.stroke(u.path); };
    const h = hedef(), r = S.sonuc;
    if (S.mod === 'calis') { if (S.sec) { for (const k of (V.KM[S.sec.k] || [])) boya(k, '#22d3d3'); boya(S.sec.k, '#ffcc33'); } cx.restore(); return; }
    if (r && h) for (const k of h.en.slice(1, -1)) if (!S.yol.includes(k)) boya(k, 'rgba(255,204,51,.45)');
    for (const k of S.yol.slice(1)) boya(k, '#22d3d3');
    if (h) { boya(h.a, '#2ecc71'); boya(h.b, '#ffcc33'); }
    cx.restore(); if (!h) return;
    cizgi(g, S.yol, '#ffffff', false, 3);
    if (r && (r.pes || !r.ok)) cizgi(g, h.en, '#ffcc33', true, 2.5);
    for (const [k, renk] of [[h.a, '#2ecc71'], [h.b, '#ffcc33']]) { const [x, y] = mrk(g, k); cx.beginPath(); cx.arc(x, y, 6, 0, 7); cx.fillStyle = renk; cx.strokeStyle = '#0d1726'; cx.lineWidth = 2; cx.fill(); cx.stroke(); }
  }
  const harita = () => { if (!raf) raf = requestAnimationFrame(haritaCiz); };
  function icinde(poly, x, y) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function vur(px, py) {
    const g = gorus(), lon = (px - g.ox) / g.s, lat = (g.oy - py) / g.s, L = V.U.slice().sort((a, c) => a.a - c.a);
    for (const u of L) for (let i = 0; i < u.polys.length; i++) { const q = u.bb[i]; if (lon < q[0] || lon > q[2] || lat < q[1] || lat > q[3]) continue; if (icinde(u.polys[i], lon, lat)) return u; }
    let en = null, ed = 18; for (const u of L) { const d = Math.hypot(u.mx - lon, u.my - lat) * g.s; if (d < ed) { ed = d; en = u; } } return en;
  }
  function yakin(k, mx, my) {
    const g = gorus(), ln = (mx - g.ox) / g.s, la = (g.oy - my) / g.s; S.zm = Math.max(1, Math.min(8, S.zm * k));
    if (S.zm <= 1.001) { S.zm = 1; S.zc = null; } else { const s2 = gorus().s; S.zc = [ln - (mx - g.w / 2) / s2, la + (my - g.h / 2) / s2]; } harita();
  }
  function jest() {
    const P = new Map(); let bas = null, hareket = false, d0 = 0;
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.offsetX, e.offsetY]); hareket = false; if (P.size === 1) { const g = gorus(); bas = { x: e.offsetX, y: e.offsetY, cl: g.cl, ca: g.ca }; } if (P.size === 2) { const [a, b] = [...P.values()]; d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
    cv.addEventListener('pointermove', e => {
      if (!P.has(e.pointerId)) return; P.set(e.pointerId, [e.offsetX, e.offsetY]);
      if (P.size === 2) { const [a, b] = [...P.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d0 > 20) { yakin(d / d0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } d0 = d; hareket = true; return; }
      if (bas && P.size === 1) { const dx = e.offsetX - bas.x, dy = e.offsetY - bas.y; if (!hareket && Math.abs(dx) + Math.abs(dy) < 10) return; hareket = true; if (S.zm > 1.001) { const s = gorus().s, [lo0, la0, lo1, la1] = V.G; S.zc = [Math.max(lo0, Math.min(lo1, bas.cl - dx / s)), Math.max(la0, Math.min(la1, bas.ca + dy / s))]; harita(); } }
    });
    const bit = e => { const n = P.size; P.delete(e.pointerId); if (n === 1 && !hareket && e.type === 'pointerup') dokun(e.offsetX, e.offsetY); if (!P.size) { bas = null; } };
    cv.addEventListener('pointerup', bit); cv.addEventListener('pointercancel', bit);
    cv.addEventListener('wheel', e => { e.preventDefault(); yakin(e.deltaY < 0 ? 1.4 : 1 / 1.4, e.offsetX, e.offsetY); }, { passive: false });
  }
  function dokun(x, y) {
    const u = vur(x, y); if (!u) return;
    if (S.mod === 'calis') { S.sec = u; kart(); harita(); return; }
    const h = hedef(); if (!h || S.sonuc) return; const son = S.yol[S.yol.length - 1];
    if (u.k === son) return;
    if (S.yol.includes(u.k)) { S.mesaj = u.ad + ' zaten yolunda'; kart(); return; }
    if (!(V.KM[son] || []).includes(u.k)) { S.mesaj = u.ad + ', ' + V.IL[son].ad + ' ile komşu değil'; bip(false); kart(); return; }
    S.yol.push(u.k); S.mesaj = ''; if (u.k === h.b) { rotaBitir(); return; } kart(); harita();
  }
  /* ---- ekranlar ---- */
  const adlar = L => L.map(k => esc(V.IL[k].ad)).join(' · ');
  function kart() {
    const e = K.kok.querySelector('#dtKart'); if (!e) return;
    if (S.mod === 'calis') { const u = S.sec; if (!u) { e.innerHTML = '<div class="dt-alt">Haritada bir ile dokun: komşu illeri yanar.</div>'; return; } const L = (V.KM[u.k] || []).slice().sort((a, b) => V.IL[a].ad.localeCompare(V.IL[b].ad, 'tr')); e.innerHTML = `<div class="dt-soru" style="font-size:24px">${esc(u.ad)}</div><div class="ro-alt">${esc(u.b)}</div><div class="ro-et">Komşu iller (${L.length})</div><div class="ro-yol">${adlar(L)}</div>`; return; }
    const h = hedef(), r = S.sonuc; if (!h) return;
    const ust = `<div class="ro-il"><i style="background:#2ecc71"></i><small>Başlangıç</small><b style="color:#2ecc71">${esc(V.IL[h.a].ad)}</b></div><div class="ro-il"><i style="background:#ffcc33"></i><small>Hedef</small><b style="color:#ffcc33">${esc(V.IL[h.b].ad)}</b></div>`;
    if (!r) { e.innerHTML = ust + `<div class="ro-et">Yolun</div><div class="ro-yol">${S.yol.length > 1 ? adlar(S.yol) : 'Başlangıçtaki ile komşu bir ile dokun'}</div>${S.mesaj ? `<div class="ro-msg">${esc(S.mesaj)}</div>` : ''}<div class="ro-dg"><button class="dt-b" data-a="geri">Geri al</button><button class="dt-b ro-pes" data-a="pes">Pes et</button></div>`; return; }
    const son = S.i + 1 >= S.sorular.length, [bas, renk] = r.pes ? ['En kısa yol haritada sarı çizgiyle', '#ffcc33'] : (r.ok ? ['En kısa yolu buldun!', '#2ecc71'] : ['Hedefe ulaştın', '#ffcc33']);
    e.innerHTML = ust + (r.pes ? '' : `<div class="ro-et">Yolun</div><div class="ro-yol">${adlar(S.yol)}</div>`) + `<div class="dt-soru" style="color:${renk};font-size:22px;margin-top:10px">${bas}</div>`
      + (r.pes ? '' : `<div class="ro-et">Senin yolun</div><div class="ro-yol">${r.ara} il geçtin</div>`) + (r.ok ? '' : `<div class="ro-et">En kısa yol (${h.en.length - 2} il geçerek)</div><div class="ro-yol">${adlar(h.en)}</div>`)
      + `<div class="dt-puan" style="color:${r.puan ? '#2ecc71' : '#ff6b5b'}">+${r.puan} puan</div><button class="dt-b yesil" data-a="sonraki">${son ? 'Sonucu gör' : 'Sonraki'}</button>`;
    const sb_ = e.querySelector('.dt-b.yesil'); sb_ && sb_.scrollIntoView && sb_.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }
  function ciz() {
    if (!K.kok) return; const k = kayit.oku();
    if (S.ek === 'menu') {
      const en = k.en || {}; const enler = Object.entries(en).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([a, p]) => { const [z, n] = a.split('|'); return `<div><span>${esc(z)} · ${n} rota</span><b>${p}</b></div>`; }).join('');
      K.kok.innerHTML = `<div class="dt"><div class="dt-bas">${SIMGE('#ffcc33', '#2ecc71', '#ffcc33', 'ro-bas')}<h2>Rota Yarışı</h2><p>Komşu illerden geçerek iki il arasındaki en kısa yolu bul</p></div>`
        + Object.entries(MODLAR).map(([m, [ad, ac, r]]) => `<button class="dt-mod" style="--r:${r}" data-a="basla" data-m="${m}"><i>${IKON[m]}</i><span><b>${ad}</b><small>${ac}</small></span><u><ok-r></ok-r></u></button>`).join('')
        + `<div class="dt-ayar ro-ayar">${[['Zorluk', ZORLUK[S.zorluk], 'zorluk'], ['Soru', S.adet, 'adet'], ['Ses', S.ses ? 'Açık' : 'Kapalı', 'ses']].map(([a, v, t]) => `<button data-a="ayar" data-t="${t}"><small>${a}</small><b>${v} <ok-r class=t></ok-r></b></button>`).join('')}</div>`
        + `<div class="dt-en"><h4>En iyi puanlarım</h4>${enler || '<small>Henüz tur oynanmadı.</small>'}<small>Puanlar yalnız bu telefonda saklanır. En kısa yol 100 puan; bir il fazlası 70, iki il fazlası 40, daha uzunu 20. Harita: ${esc(V.kaynak)}</small></div></div>`;
    } else if (S.ek === 'bitti') {
      const n = S.sorular.length || 1, yorum = S.puan >= 80 * n ? 'Harika bir tur!' : (S.puan >= 50 * n ? 'İyi gidiyorsun, bir tur daha?' : 'Çalışma Modu ile komşu illere göz atıp tekrar dene.');
      K.kok.innerHTML = `<div class="dt dt-son">${K.dis ? GZ('menu') : ''}${SIMGE('#ffcc33', '#2ecc71', '#ffcc33', 'ro-bas')}<h2>Tur bitti</h2><div class="dt-buyuk">${S.puan} / ${100 * n} puan</div><div class="ro-dogru">${S.dogru} rotada en kısa yolu buldun</div>${S.yeniRekor ? '<div class="dt-rekor">Yeni en iyi puan</div>' : `<div class="dt-alt">En iyi puanın: ${S.eski}</div>`}<p>${yorum}</p><button class="dt-b yesil" data-a="basla" data-m="${S.mod}">Tekrar oyna</button><button class="dt-b" data-a="menu">Menü</button></div>`;
    } else {
      const ust = S.mod === 'calis' ? '' : `<span>Soru ${Math.min(S.i + 1, S.sorular.length)}/${S.sorular.length}</span><span class="dt-pt">Puan ${S.puan}</span>`;
      K.kok.innerHTML = `<div class="dt dt-oyun">${K.dis ? GZ('menu') + (ust ? `<div class="dt-ust">${ust}</div>` : '') : `<div class="dt-ust"><button class="dt-b kucuk" data-a="menu" data-ustgeri><ok-s class=t></ok-s> Geri</button>${ust}</div>`}<div class="dt-hrt"><canvas id="dtCv"></canvas><div class="dt-zoom"><button data-a="z" data-k="1.6">+</button><button data-a="z" data-k="0.625">−</button><button data-a="z" data-k="0">Tümü</button></div></div><div id="dtKart" class="dt-kart"></div></div>`;
      cv = K.kok.querySelector('#dtCv'); cx = cv.getContext('2d'); { const [lo0, la0, lo1, la1] = V.G, w = cv.parentNode.clientWidth || 360; cv.style.height = Math.round(Math.max(200, Math.min(420, w * (la1 - la0) / (lo1 - lo0) + 16))) + 'px';
        if (matchMedia('(min-width: 1101px)').matches) cv.style.height = Math.round(Math.max(380, Math.min(w * (la1 - la0) / (lo1 - lo0) + 16, innerHeight - cv.getBoundingClientRect().top - 24))) + 'px'; } jest(); kart(); harita();
    }
  }
  const CSS = `.dt{max-width:640px;margin:0 auto;color:#fff;font-family:inherit}.dt-bas{text-align:center;padding:6px 0 14px}.dt-pus{width:76px;height:76px}.dt h2{color:#ffcc33;font-size:30px;margin:6px 0 2px}.dt-bas p{color:#9fb3cc;margin:0;font-size:14px}
.dt-mod{display:flex;align-items:center;gap:14px;width:100%;text-align:left;background:#13233a;border:2px solid var(--r);border-radius:18px;padding:14px;margin:0 0 10px;color:#fff;cursor:pointer}.dt-mod i{width:46px;height:46px;border-radius:50%;background:var(--r);flex:none;display:flex;align-items:center;justify-content:center}.dt-mod i svg{width:28px;height:28px}.dt-mod span{flex:1;display:flex;flex-direction:column;gap:3px}.dt-mod b{font-size:19px;color:var(--r)}.dt-mod small{color:#c9d6ea;font-size:13px}.dt-mod u{text-decoration:none;font-size:26px;color:var(--r)}
.dt-ayar{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:14px 0}.dt-ayar button{background:#13233a;border:1px solid #2a4468;border-radius:14px;padding:10px 12px;color:#fff;text-align:left;cursor:pointer;display:flex;justify-content:space-between;align-items:center}.dt-ayar small{color:#9fb3cc}.dt-ayar b{font-size:15px}
.dt-en{background:#13233a;border:1px solid #2a4468;border-radius:14px;padding:12px 14px}.dt-en h4{margin:0 0 8px;color:#ffcc33}.dt-en div{display:flex;justify-content:space-between;padding:4px 0}.dt-en span,.dt-en small{color:#9fb3cc;font-size:13px}.dt-en b{color:#2ecc71}.dt-en>small{display:block;margin-top:6px}
.dt-ust{display:flex;align-items:center;gap:10px;margin-bottom:8px;font-size:14px;color:#9fb3cc}.dt-ust .dt-pt{margin-left:auto;color:#ffcc33;font-weight:700}.dt-can{display:flex;gap:2px}
.dt-hrt{position:relative;border:1px solid #2a4468;border-radius:14px;overflow:hidden;background:#0a2540}.dt-hrt canvas{display:block;width:100%;touch-action:none}.dt-zoom{position:absolute;right:8px;bottom:8px;display:flex;gap:6px}.dt-zoom button{min-width:42px;height:38px;border-radius:10px;border:1px solid #ffcc33;background:rgba(13,23,38,.88);color:#fff;font-size:20px;font-weight:700;cursor:pointer}.dt-zoom button:last-child{font-size:13px}
.dt-kart{background:#13233a;border:1px solid #2a4468;border-radius:16px;padding:14px;margin-top:10px}.dt-soru{font-size:28px;font-weight:800;color:#ffcc33;text-align:center}.dt-alt{color:#9fb3cc;text-align:center;font-size:14px;margin:6px 0}.dt-kart h3{text-align:center;margin:0 0 8px;font-size:24px}.ok{color:#2ecc71}.yanlis{color:#ff6b5b}
.dt-b{display:block;width:100%;background:#1d3150;border:1px solid #2a4468;border-radius:14px;padding:14px;margin-top:8px;color:#fff;font-size:17px;font-weight:700;cursor:pointer}.dt-b.yesil{background:#1f8f55;border-color:#2ecc71;font-size:19px}.dt-b.kucuk{width:auto;margin:0;padding:8px 12px;font-size:14px}
.dt-ulke{display:flex;gap:12px;align-items:center}.dt-bay{width:96px;border:1px solid #fff;border-radius:3px;flex:none}.dt-bay.k{width:64px}.dt-ulke b{display:block;font-size:22px;color:#ffcc33}.dt-ulke span{display:block;color:#c9d6ea;font-size:14px}
.dt-simk{margin:12px auto 0;text-align:center}.dt-sim{width:120px;height:120px;background:#0d1726;border:1px solid #2a4468;border-radius:14px;padding:8px}.dt-foto{width:100%;max-width:260px;aspect-ratio:1;object-fit:cover;border:1px solid #2a4468;border-radius:14px;display:block;margin:0 auto}.dt-simk em{display:block;font-style:normal;font-weight:700;margin-top:6px}.dt-b.yesil{scroll-margin-bottom:calc(112px + env(safe-area-inset-bottom,0px))}.dt-puan{text-align:center;color:#2ecc71;font-size:20px;font-weight:800;margin-top:10px}
.dt-aranan{display:flex;align-items:center;gap:10px;border:2px solid #ffcc33;border-radius:12px;padding:8px 10px;margin-top:12px;background:#0d1726;flex-wrap:wrap}.dt-aranan small{width:100%;color:#9fb3cc}.dt-aranan b{color:#ffcc33;font-size:20px}.dt-ipucu{text-align:center;margin-top:8px}
.dt-son{text-align:center;padding-top:20px}.dt-buyuk{font-size:40px;font-weight:800}.dt-rekor{color:#ffcc33;font-weight:800;margin:6px 0}.dt-son p{color:#c9d6ea}
.tk-plk{display:inline-flex;align-items:stretch;border:2px solid #0d1726;border-radius:7px;background:#f4f6fb;color:#0d1726;font-weight:900;font-size:22px;line-height:1;padding:3px 10px 3px 3px;gap:8px;vertical-align:middle}.tk-plk i{font-style:normal;background:#1f4fbf;color:#fff;font-size:10px;font-weight:800;border-radius:4px;padding:14px 4px 2px;display:flex;align-items:flex-end}.dt-soru .tk-plk{font-size:34px}
.tk-ik{display:grid;grid-template-columns:1fr 1fr;gap:0 8px}.tk-ik .dt-b{display:flex;justify-content:center;align-items:center;font-size:15px}.tk-sat{font-size:13.5px;color:#e3ecf7;margin-top:10px;line-height:1.45}.tk-sat small{display:block;color:#9fb3cc;font-size:12px;font-weight:700}
@media(min-width:1101px){.dt.dt-oyun{max-width:none;display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:0 16px;align-items:stretch}.dt-oyun .dt-ust{grid-column:1/-1}.dt-oyun .dt-hrt{grid-column:1}.dt-oyun .dt-kart{grid-column:2;margin-top:0;display:flex;flex-direction:column}.dt-oyun .dt-kart .dt-b.yesil{margin-top:auto}.dt-oyun .dt-kart .dt-aranan{margin-bottom:12px}}
.ro-bas{width:72px;height:72px;display:block;margin:0 auto}.ro-ayar{grid-template-columns:1fr 1fr 1fr}.ro-ayar button{flex-direction:column;align-items:flex-start;gap:4px}
.ro-il{display:flex;align-items:center;gap:10px;margin:2px 0 8px}.ro-il i{width:14px;height:14px;border-radius:50%;flex:none}.ro-il small{color:#9fb3cc;font-size:14px;width:76px}.ro-il b{font-size:22px}
.ro-alt{text-align:center;color:#9fb3cc;font-size:14px;margin:4px 0 6px}.ro-et{color:#9fb3cc;font-size:13px;font-weight:700;margin-top:10px}.ro-yol{color:#fff;font-size:16px;line-height:1.45;margin-top:3px}
.ro-msg{color:#ff8a7a;font-weight:700;margin-top:10px}.ro-dg{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}.ro-dg .dt-b{margin:0;width:100%}.ro-pes{border-color:#ff6b5b !important}.ro-dogru{color:#2ecc71;font-weight:700;margin:6px 0}`;
  const GZ = a => `<button data-a="${a}" data-geri data-dis style="display:none" aria-hidden="true" tabindex="-1"></button>`;   // tek Geri — sayfanın üstündeki Geri bu gizli düğmeye basar (bir üst ekran)
  function stil() { if (document.getElementById('roStil')) return; const s = document.createElement('style'); s.id = 'roStil'; s.textContent = CSS; document.head.appendChild(s); }
  function tik(e) {
    const b = e.target.closest('[data-a]'); if (!b || !K.kok.contains(b)) return; const a = b.dataset.a;
    if (a === 'basla') basla(b.dataset.m); else if (a === 'menu') { S.ek = 'menu'; ciz(); }
    else if (a === 'ayar') { const t = b.dataset.t; if (t === 'zorluk') S.zorluk = (S.zorluk + 1) % 3; else if (t === 'adet') S.adet = { 5: 10, 10: 15, 15: 5 }[S.adet] || 5; else S.ses = !S.ses; ayarKaydet(); ciz(); }
    else if (a === 'sonraki') sonraki(); else if (a === 'geri') geriAl(); else if (a === 'pes') pes();
    else if (a === 'z') { const k = +b.dataset.k; if (!k) { S.zm = 1; S.zc = null; harita(); } else { const g = gorus(); yakin(k, g.w / 2, g.h / 2); } }
  }
  window.UmalRota = {
    async ac(o) {
      K.kok = o.kok; K.geri = o.geri || null; K.dis = !!o.dis; stil(); K.kok.innerHTML = '<div class="dt"><div class="dt-alt">Yükleniyor…</div></div>';
      try { await yukle(); } catch (e) { K.kok.innerHTML = '<div class="kart">Rota Yarışı yüklenemedi; bağlantınızı kontrol edin.</div>'; return; }
      S = yeniDurum(); K.kok.onclick = tik; ciz();
    },
    kapat() { if (K.kok) { K.kok.onclick = null; K.kok.innerHTML = ''; } cv = cx = null; },
    _test: { yukle: () => yukle(), V: () => V, dokun: (x, y) => dokun(x, y), S: () => S, enKisa: (a, b) => enKisa(a, b), merkez: k => mrk(gorus(), k) }
  };
})();
