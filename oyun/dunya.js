/* Dünya Turu (telefon/panel): Ülke Bul · Ülke Tahmin Et · Başkentten Bul · Bayraktan Bul · Kıtaya Yerleştir · Çalışma Modu (24 Aralık 2026: üç yeni mod). Tahtadaki oyunun aynısı; veri oyun/dunya.json, bayraklar oyun/bayraklar.
   Puan kaydı yalnız bu cihazda (localStorage). Kullanım: UmalDunya.ac({ kok: element }) ; UmalDunya.kapat() */
(function () {
  const BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^/]*$/, '') : 'oyun/';
  const BOLGE = ['Tümü', 'Avrupa', 'Asya', 'Afrika', 'Kuzey Amerika', 'Güney Amerika', 'Okyanusya'];
  const GORUS = { 'Tümü': [-170, -57, 190, 82], 'Avrupa': [-25, 34, 60, 72], 'Asya': [24, -11, 150, 78], 'Afrika': [-20, -37, 55, 38], 'Kuzey Amerika': [-170, 6, -50, 75], 'Güney Amerika': [-84, -57, -32, 14], 'Okyanusya': [108, -48, 180, 2] };
  const ZORLUK = ['Kolay', 'Orta', 'Zor'];
  const MODLAR = { bul: ['Ülke Bul', 'Ülke adı söylenir, haritada dokunup bulursun.', '#22d3d3'], tahmin: ['Ülke Tahmin Et', 'Sarı ülkenin adını 4 seçenekten bul.', '#d96bff'], baskent: ['Başkentten Bul', 'Başkent söylenir, ülkesini haritada bulursun.', '#4ade80'], bayrak: ['Bayraktan Bul', 'Bayrak gösterilir, ülkesini haritada bulursun.', '#7ff6ff'], kita: ['Kıtaya Yerleştir', 'Ülke verilir, kıtasına dokunursun.', '#d9785b'], calis: ['Çalışma Modu', 'Ülkelere dokun: bayrak, başkent ve simge açılır.', '#ffcc33'] };
  const HARITADA = ['bul', 'baskent', 'bayrak'];   /* haritada ülkeye dokunularak cevaplanan modlar */
  const KITA_IKI = { tr: ['Asya', 'Avrupa'], ru: ['Avrupa', 'Asya'], kz: ['Asya', 'Avrupa'], az: ['Asya', 'Avrupa'], ge: ['Asya', 'Avrupa'], eg: ['Afrika', 'Asya'] };
  const kitalari = u => KITA_IKI[u.k] || [u.kt];
  const kitaOrtak = (a, b) => kitalari(a).some(k => kitalari(b).includes(k));
  let V = null, yukleniyor = null, K = {}, S = null, cv = null, cx = null, raf = 0;
  const bayCache = {};
  const kayit = { oku() { try { return JSON.parse(localStorage.getItem('umalDunya') || '{}'); } catch (e) { return {}; } }, yaz(o) { try { localStorage.setItem('umalDunya', JSON.stringify(o)); } catch (e) {} } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function yukle() {
    if (V) return Promise.resolve(V);
    return yukleniyor || (yukleniyor = fetch(BASE + 'dunya.json').then(r => r.json()).then(d => {
      const U = [];
      for (const u of d.u) {
        if (!u.b) continue;
        u.polys = u.p.map(r => { const a = []; let mn = 1e9, mx = -1e9; for (let i = 0; i < r.length - 1; i += 2) { a.push([r[i] / 100, r[i + 1] / 100]); } if (Math.max(...a.map(q => q[0])) - Math.min(...a.map(q => q[0])) > 180) a.forEach(q => { if (q[0] < 0) q[0] += 360; }); return a; });
        u.path = new Path2D(); u.bb = [];
        for (const a of u.polys) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; a.forEach((q, i) => { i ? u.path.lineTo(q[0], q[1]) : u.path.moveTo(q[0], q[1]); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }); u.path.closePath(); u.bb.push([x0, y0, x1, y1]); }
        u.mx = u.m[0] / 100; u.my = u.m[1] / 100; U.push(u);
      }
      V = { U, sim: d.sim, by: Object.fromEntries(U.map(u => [u.k, u])) }; return V;
    }));
  }
  /* ---- simge çizimi (tahtadaki yol dili: M L H V C Z O, '*' dolgulu) ---- */
  var FOTO = {fr: 1, af: 1}; // gerçek fotoğrafı olan ülkeler (oyun/foto/KOD.jpg); yenisi eklenince buraya yazılır
  var BASE_FOTO = BASE + 'foto/';
  function simgeSvg(yollar) {
    const el = [];
    for (let s of yollar) {
      const dolu = s[0] === '*'; s = s.replace(/^\*/, ''); const f = dolu ? 'fill="#ffffff" fill-opacity=".22"' : 'fill="none"';
      const dairel = s.match(/O\s*-?[\d.]+\s+-?[\d.]+\s+-?[\d.]+/g) || []; const rest = s.replace(/O\s*-?[\d.]+\s+-?[\d.]+\s+-?[\d.]+/g, '').trim();
      if (rest) el.push(`<path d="${rest}" ${f}/>`);
      dairel.forEach(o => { const [x, y, r] = o.slice(1).trim().split(/\s+/); el.push(`<circle cx="${x}" cy="${y}" r="${r}" ${f}/>`); });
    }
    return `<svg viewBox="0 0 100 100" class="dt-sim"><g stroke="#ffe9a8" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${el.join('')}</g></svg>`;
  }
  const PUSULA = `<svg viewBox="0 0 100 100" class="dt-pus"><circle cx="50" cy="50" r="46" fill="rgba(255,204,51,.12)" stroke="#ffcc33" stroke-width="4"/><circle cx="50" cy="50" r="38" fill="none" stroke="#ffcc33" stroke-width="1.5"/><path d="M50 18 58 50H42Z" fill="#ff5a4d"/><path d="M50 82 58 50H42Z" fill="#e8eefc"/><path d="M82 50 50 57V43Z M18 50 50 57V43Z" fill="rgba(255,204,51,.6)"/><circle cx="50" cy="50" r="4" fill="#0d1726" stroke="#ffcc33" stroke-width="2"/></svg>`;
  const IKON = { bul: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#0d1726" stroke-width="4.5" stroke-linecap="round"><circle cx="21" cy="21" r="10"/><path d="m29 29 10 10"/></g></svg>', tahmin: '<svg viewBox="0 0 48 48"><text x="24" y="35" text-anchor="middle" font-size="32" font-weight="800" fill="#0d1726">?</text></svg>', calis: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#0d1726" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M10 14h12v22H10zM26 14h12v22H26z"/></g></svg>',
    baskent: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="14" fill="none" stroke="#0d1726" stroke-width="4"/><path d="M24 15.5l2.5 5.6 6 .5-4.6 4 1.4 6-5.3-3.2-5.3 3.2 1.4-6-4.6-4 6-.5z" fill="#0d1726"/></svg>',
    bayrak: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#0d1726" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M13 9v30M13 10c8-4 14 4 22-1v14c-8 5-14-3-22 1"/></g></svg>',
    kita: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#0d1726" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><rect x="8" y="10" width="17" height="11" rx="3"/><path d="M21 23l13 13M34 36v-8M34 36h-8"/></g></svg>' };
  const KALP = d => `<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 21C4 14 2 10 2 7.500A5 5 0 0 1 12 6a5 5 0 0 1 10 1.500C22 10 20 14 12 21Z" fill="${d ? '#ff6b5b' : 'none'}" stroke="#ff6b5b" stroke-width="2"/></svg>`;
  /* ---- ses ---- */
  let ac = null;
  function bip(tur) {
    if (!S || !S.ses) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const t0 = ac.currentTime; (tur ? [523, 659, 784] : [220, 165]).forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; o.connect(g); g.connect(ac.destination); const a = t0 + i * (tur ? .12 : .2); g.gain.setValueAtTime(.18, a); g.gain.exponentialRampToValueAtTime(.001, a + (tur ? .2 : .3)); o.start(a); o.stop(a + .32); }); } catch (e) {}
  }
  /* ---- durum ---- */
  function yeniDurum() { const k = kayit.oku(); return Object.assign({ ek: 'menu', mod: null, bolge: 0, adet: 10, zorluk: 1, ses: true, zm: 1, zc: null, sorular: [], i: 0, puan: 0, can: 3, dogru: 0, sonuc: null, secenek: [], sec: null, mesaj: '' }, k.ayar || {}, { ek: 'menu', zm: 1, zc: null }); }
  function ayarKaydet() { const k = kayit.oku(); k.ayar = { bolge: S.bolge, adet: S.adet, zorluk: S.zorluk, ses: S.ses }; kayit.yaz(k); }
  const bolgede = (u, b) => b === 'Tümü' || u.kt === b || (b === 'Avrupa' && u.k === 'tr'); /* Türkiye Avrupa'da da */
  const bolgeUlkeleri = () => V.U.filter(u => bolgede(u, BOLGE[S.bolge]));
  function havuz() { const L = bolgeUlkeleri().sort((a, b) => b.a - a.a); const n = Math.max(Math.min(L.length, S.adet), Math.floor(L.length * [.4, .72, 1][S.zorluk])); return L.slice(0, n); }
  function karistir(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function basla(mod) {
    if (mod === 'kita' && S.bolge !== 0) { S.bolgeOnce = S.bolge; S.bolge = 0; }   /* Kıtaya Yerleştir hep bütün dünya; ayar menüye dönünce geri gelir */
    S.mod = mod; S.ek = 'oyun'; S.sonuc = null; S.sec = null; S.zm = 1; S.zc = null; S.mesaj = '';
    if (mod === 'calis') { S.sorular = []; S.mesaj = 'Bir ülkeye dokun: bayrağı, başkenti ve simgesi açılır.'; } else { S.sorular = karistir(havuz()).slice(0, S.adet); S.i = 0; S.puan = 0; S.can = 3; S.dogru = 0; soruKur(); }
    ciz();
  }
  function soruKur() { S.sonuc = null; S.sec = null; S.mesaj = ''; if (S.mod === 'tahmin') { const h = hedef(); S.secenek = karistir(karistir(bolgeUlkeleri().filter(u => u !== h)).slice(0, 3).concat([h])); } }
  const hedef = () => S.sorular[S.i] || null;
  function cevapla(u) {
    if (S.sonuc) return; const h = hedef(), ok = S.mod === 'kita' ? kitaOrtak(u, h) : u === h;
    if (ok) { S.puan += 10; S.dogru++; } else S.can--; bip(ok);
    S.sonuc = HARITADA.includes(S.mod) ? { ok, goster: u, hedef: ok ? null : h } : { ok, goster: h, secilen: ok ? null : u, hedef: null }; S.sec = u; ciz();
  }
  function sonraki() { S.i++; if (S.i >= S.sorular.length || S.can <= 0) { bitir(); } else { soruKur(); ciz(); } }
  function bitir() {
    S.ek = 'bitti'; const k = kayit.oku(); k.en = k.en || {}; const a = S.mod + '|' + BOLGE[S.bolge] + '|' + S.adet; const eski = k.en[a] || 0; S.yeniRekor = S.puan > eski;
    if (S.yeniRekor) k.en[a] = S.puan; k.tur = (k.tur || 0) + 1; kayit.yaz(k); S.eski = eski; if (S.dogru * 2 >= S.sorular.length) bip(true); ciz();
  }
  /* ---- harita ---- */
  function gorus() {
    const [lo0, la0, lo1, la1] = GORUS[BOLGE[S.bolge]], w = cv.clientWidth, h = cv.clientHeight, s0 = Math.min(w / (lo1 - lo0), h / (la1 - la0)), s = s0 * S.zm;
    const [cl, ca] = S.zc || [(lo0 + lo1) / 2, (la0 + la1) / 2]; return { s, ox: w / 2 - cl * s, oy: h / 2 + ca * s, w, h, cl, ca };
  }
  function haritaCiz() {
    raf = 0; if (!cv || S.ek !== 'oyun') return; const d = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    const g = gorus(); cx.setTransform(d, 0, 0, d, 0, 0); { const gr = cx.createRadialGradient(W / 2, H * .45, 10, W / 2, H * .45, Math.max(W, H) * .75); gr.addColorStop(0, '#16456e'); gr.addColorStop(.6, '#0c2d4f'); gr.addColorStop(1, '#06182d'); cx.fillStyle = gr; cx.fillRect(0, 0, W, H);
      cx.strokeStyle = 'rgba(120,170,220,.07)'; cx.lineWidth = 1; cx.beginPath(); for (let x = 0; x < W; x += 36) { cx.moveTo(x, 0); cx.lineTo(x, H); } for (let y = 0; y < H; y += 36) { cx.moveTo(0, y); cx.lineTo(W, y); } cx.stroke(); }
    cx.save(); cx.translate(g.ox, g.oy); cx.scale(g.s, -g.s); cx.lineWidth = 1 / g.s; cx.strokeStyle = '#0a2540'; cx.lineJoin = 'round';
    const b = BOLGE[S.bolge], boya = (u, r) => { cx.fillStyle = r; cx.fill(u.path); cx.stroke(u.path); };
    if (b !== 'Tümü') { const [a0, a1, a2, a3] = GORUS[b]; cx.beginPath(); cx.rect(a0, a1, a2 - a0, a3 - a1); cx.clip(); }
    for (const [oy, al] of [[5, .16], [3, .22]]) { cx.save(); cx.translate(0, -oy / g.s); cx.fillStyle = 'rgba(0,0,0,' + al + ')'; for (const u of V.U) { if (!bolgede(u, b)) continue; cx.fill(u.path); } cx.restore(); } /* 8 Aralık 2026: gölge (bulanıklık yok, telefonda hızlı) */
    cx.strokeStyle = 'rgba(205,228,250,.55)'; cx.fillStyle = '#4f84b2'; for (const u of V.U) { if (!bolgede(u, b)) continue; cx.fill(u.path); cx.stroke(u.path); } /* bölge seçilince yalnız o bölge çizilir */
    const h = hedef(), r = S.sonuc;
    if (S.mod === 'tahmin' && h) boya(h, '#ffcc33');
    if (HARITADA.includes(S.mod) && r) { if (r.hedef) boya(r.hedef, '#ffcc33'); boya(r.goster, r.ok ? '#2ecc71' : '#ff6b5b'); }
    if (S.mod === 'kita' && r && h) { for (const u of V.U) if (u !== h && kitaOrtak(u, h)) boya(u, 'rgba(46,204,113,.47)'); if (r.secilen) boya(r.secilen, '#ff6b5b'); boya(h, '#ffcc33'); }   /* doğru kıta yeşil, ülke sarı */
    if (S.mod === 'calis' && S.sec) boya(S.sec, '#ffcc33');
    cx.restore();
    const odak = (S.mod === 'tahmin' || (S.mod === 'kita' && r)) ? h : (HARITADA.includes(S.mod) && r ? (r.hedef || r.goster) : (S.mod === 'calis' ? S.sec : null));
    if (odak && odak.a < 3000) { cx.strokeStyle = '#ffcc33'; cx.lineWidth = 3; cx.beginPath(); cx.arc(g.ox + odak.mx * g.s, g.oy - odak.my * g.s, 20, 0, 7); cx.stroke(); }
  }
  const harita = () => { if (!raf) raf = requestAnimationFrame(haritaCiz); };
  function vur(px, py) {
    const g = gorus(), lon = (px - g.ox) / g.s, lat = (g.oy - py) / g.s, b = BOLGE[S.bolge], L = V.U.filter(u => bolgede(u, b)).sort((a, c) => a.a - c.a);
    for (const u of L) for (let i = 0; i < u.polys.length; i++) { const q = u.bb[i]; if (lon < q[0] || lon > q[2] || lat < q[1] || lat > q[3]) continue; if (icinde(u.polys[i], lon, lat)) return u; }
    let en = null, ed = 30; for (const u of L) { const d = Math.hypot(u.mx - lon, u.my - lat) * g.s; if (d < ed) { ed = d; en = u; } } return en;
  }
  function icinde(poly, x, y) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function yakin(k, mx, my) {
    const g = gorus(), ln = (mx - g.ox) / g.s, la = (g.oy - my) / g.s; S.zm = Math.max(1, Math.min(12, S.zm * k));
    if (S.zm <= 1.001) { S.zm = 1; S.zc = null; } else { const s2 = gorus().s; S.zc = [ln - (mx - g.w / 2) / s2, la + (my - g.h / 2) / s2]; } harita();
  }
  function jest() {
    const P = new Map(); let bas = null, hareket = false, d0 = 0;
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.offsetX, e.offsetY]); hareket = false; if (P.size === 1) { const g = gorus(); bas = { x: e.offsetX, y: e.offsetY, cl: g.cl, ca: g.ca }; } if (P.size === 2) { const [a, b] = [...P.values()]; d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
    cv.addEventListener('pointermove', e => {
      if (!P.has(e.pointerId)) return; P.set(e.pointerId, [e.offsetX, e.offsetY]);
      if (P.size === 2) { const [a, b] = [...P.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d0 > 20) { yakin(d / d0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } d0 = d; hareket = true; return; }
      if (bas && P.size === 1) { const dx = e.offsetX - bas.x, dy = e.offsetY - bas.y; if (!hareket && Math.abs(dx) + Math.abs(dy) < 10) return; hareket = true; if (S.zm > 1.001) { const s = gorus().s, [lo0, la0, lo1, la1] = GORUS[BOLGE[S.bolge]]; S.zc = [Math.max(lo0, Math.min(lo1, bas.cl - dx / s)), Math.max(la0, Math.min(la1, bas.ca + dy / s))]; harita(); } }
    });
    const bit = e => { const n = P.size; P.delete(e.pointerId); if (n === 1 && !hareket && e.type === 'pointerup') dokun(e.offsetX, e.offsetY); if (!P.size) { bas = null; } };
    cv.addEventListener('pointerup', bit); cv.addEventListener('pointercancel', bit);
    cv.addEventListener('wheel', e => { e.preventDefault(); yakin(e.deltaY < 0 ? 1.4 : 1 / 1.4, e.offsetX, e.offsetY); }, { passive: false });
  }
  function dokun(x, y) {
    if (S.mod === 'calis') { S.sec = vur(x, y); kart(); harita(); return; }
    if ((HARITADA.includes(S.mod) || S.mod === 'kita') && !S.sonuc) { const u = vur(x, y); if (!u) { const m = K.kok.querySelector('#dtMsj'); if (m) m.textContent = 'Denize dokundun'; return; } cevapla(u); }
  }
  /* ---- ekranlar ---- */
  function bayrakImg(k, cls) { return `<img class="${cls || 'dt-bay'}" src="${BASE}bayraklar/${k}.png" alt="" loading="lazy">`; }
  function ulkeKarti(u) {
    const sm = V.sim[u.k];
    return `<div class="dt-ulke">${bayrakImg(u.k)}<div><b>${esc(u.ad)}</b><span>Başkent: ${esc(u.bk)}</span><span>${esc(u.kt)}</span></div></div>` + (sm ? `<div class="dt-simk">${FOTO[u.k] ? `<img class="dt-foto" src="${BASE_FOTO}${u.k}.jpg" alt="">` : simgeSvg(sm.p)}<em>${esc(sm.ad)}</em></div>` : '');
  }
  function sonucKarti() {
    const r = S.sonuc, u = r.goster, son = S.i + 1 >= S.sorular.length || S.can <= 0; let bas;
    if (r.ok) bas = '<h3 class="ok">Doğru!</h3>'; else if (HARITADA.includes(S.mod)) bas = `<h3 class="yanlis">Burası ${esc(u.ad)}</h3>`; else bas = `<h3 class="yanlis">Yanlış</h3><div class="dt-alt">Seçtiğin: ${esc(r.secilen.ad)}</div>`;
    if (S.mod === 'kita') bas += `<div class="dt-alt">${esc(u.ad)}: ${esc(kitalari(u).join(' ve '))}</div>`;
    return `${bas}${ulkeKarti(u)}` + (r.ok ? '<div class="dt-puan">+10 puan</div>' : (r.hedef ? `<div class="dt-aranan"><small>Aradığın ülke</small>${bayrakImg(r.hedef.k, 'dt-bay k')}<b>${esc(r.hedef.ad)}</b></div>` : '')) + `<button class="dt-b yesil" data-a="sonraki">${son ? 'Sonucu gör' : 'Sonraki ›'}</button>`;
  }
  function kart() {
    const e = K.kok.querySelector('#dtKart'); if (!e) return;
    if (S.sonuc) { e.innerHTML = sonucKarti(); const sb_ = e.querySelector('.dt-b.yesil'); (sb_ || e).scrollIntoView && (sb_ || e).scrollIntoView({ block: sb_ ? 'end' : 'nearest', behavior: 'smooth' }); return; } /* 8 Aralık 2026: Sonraki düğmesi alt menünün üstünde görünsün (scroll-margin) */
    if (S.mod === 'bul') { const h = hedef(); e.innerHTML = `<div class="dt-soru">${esc(h.ad)}</div><div class="dt-alt" id="dtMsj">Haritada bu ülkeyi bul ve dokun</div>` + (S.zorluk === 0 ? `<div class="dt-ipucu">${bayrakImg(h.k, 'dt-bay k')}</div>` : ''); }
    else if (S.mod === 'baskent') { const h = hedef(); e.innerHTML = `<div class="dt-alt">Başkenti</div><div class="dt-soru" style="color:#4ade80">${esc(h.bk)}</div><div class="dt-alt" id="dtMsj">Bu şehir hangi ülkenin başkenti? Haritada ülkeyi bul ve dokun</div>` + (S.zorluk === 0 ? `<div class="dt-ipucu dt-alt">İpucu: ${esc(h.kt)}</div>` : ''); }
    else if (S.mod === 'bayrak') { const h = hedef(); e.innerHTML = `<div class="dt-soru" style="color:#7ff6ff;font-size:22px">Bu bayrak hangi ülkenin?</div>${bayrakImg(h.k, 'dt-bay b')}<div class="dt-alt" id="dtMsj">Haritada ülkeyi bul ve dokun</div>`; }
    else if (S.mod === 'kita') { const h = hedef(); e.innerHTML = `${bayrakImg(h.k, 'dt-bay b k2')}<div class="dt-soru" style="color:#d9785b">${esc(h.ad)}</div><div class="dt-alt" id="dtMsj">Bu ülke hangi kıtada? Haritada o kıtaya dokun</div>`; }
    else if (S.mod === 'tahmin') e.innerHTML = `<div class="dt-soru">Sarı ülke hangisi?</div>` + S.secenek.map((c, i) => `<button class="dt-b" data-a="sec" data-i="${i}">${esc(c.ad)}</button>`).join('');
    else e.innerHTML = S.sec ? ulkeKarti(S.sec) : `<div class="dt-alt">${esc(S.mesaj)}</div>`;
  }
  function ciz() {
    if (!K.kok) return; const k = kayit.oku();
    if (S.ek === 'menu') {
      const en = k.en || {}; const enler = Object.entries(en).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([a, p]) => { const [m, b, n] = a.split('|'); return `<div><span>${esc(MODLAR[m][0])} · ${esc(b)} · ${n} soru</span><b>${p}</b></div>`; }).join('');
      K.kok.innerHTML = `<div class="dt">${K.geri ? (K.dis ? GZ('geri') : '<button class="dt-b kucuk" data-a="geri" data-ustgeri style="margin-bottom:6px"><ok-s class=t></ok-s> Geri</button>') : ''}<div class="dt-bas">${PUSULA}<h2>Dünya Turu</h2><p>Haritada ülkeleri bul, bayrağını ve simgesini öğren</p></div>`
        + Object.entries(MODLAR).map(([m, [ad, ac, r]]) => `<button class="dt-mod" style="--r:${r}" data-a="basla" data-m="${m}"><i>${IKON[m]}</i><span><b>${ad}</b><small>${ac}</small></span><u><ok-r></ok-r></u></button>`).join('')
        + `<div class="dt-ayar">${[['Bölge', BOLGE[S.bolge], 'bolge'], ['Soru', S.adet, 'adet'], ['Zorluk', ZORLUK[S.zorluk], 'zorluk'], ['Ses', S.ses ? 'Açık' : 'Kapalı', 'ses']].map(([a, v, t]) => `<button data-a="ayar" data-t="${t}"><small>${a}</small><b>${v} <ok-r class=t></ok-r></b></button>`).join('')}</div>`
        + `<div class="dt-en"><h4>En iyi puanlarım</h4>${enler || '<small>Henüz tur oynanmadı.</small>'}<small>Puanlar yalnız bu telefonda saklanır. Bir tur: 3 hak, her doğru 10 puan.</small></div></div>`;
    } else if (S.ek === 'bitti') {
      const n = S.sorular.length || 1, yorum = S.dogru >= n * .8 ? 'Harika bir tur!' : (S.dogru >= n * .5 ? 'İyi gidiyorsun, bir tur daha?' : 'Çalışma Modu ile ülkelere göz atıp tekrar dene.');
      K.kok.innerHTML = `<div class="dt dt-son">${K.dis ? GZ('menu') : ''}${PUSULA}<h2>Tur bitti</h2><div class="dt-buyuk">${S.dogru} / ${n} doğru</div><div class="dt-puan">Puan ${S.puan}</div>${S.yeniRekor ? '<div class="dt-rekor">Yeni en iyi puan</div>' : `<div class="dt-alt">En iyi puanın: ${S.eski}</div>`}<p>${yorum}</p><button class="dt-b yesil" data-a="basla" data-m="${S.mod}">Tekrar oyna</button><button class="dt-b" data-a="menu">Menü</button></div>`;
    } else {
      const ust = S.mod === 'calis' ? '' : `<span>Soru ${Math.min(S.i + 1, S.sorular.length)}/${S.sorular.length}</span><span class="dt-can">${[0, 1, 2].map(i => KALP(i < S.can)).join('')}</span><span class="dt-pt">Puan ${S.puan}</span>`;
      K.kok.innerHTML = `<div class="dt dt-oyun">${K.dis ? GZ('menu') + (ust ? `<div class="dt-ust">${ust}</div>` : '') : `<div class="dt-ust"><button class="dt-b kucuk" data-a="menu" data-ustgeri><ok-s class=t></ok-s> Geri</button>${ust}</div>`}<div class="dt-hrt"><canvas id="dtCv"></canvas><div class="dt-zoom"><button data-a="z" data-k="1.6">+</button><button data-a="z" data-k="0.625">−</button><button data-a="z" data-k="0">Tümü</button></div></div><div id="dtKart" class="dt-kart"></div></div>`;
      cv = K.kok.querySelector('#dtCv'); cx = cv.getContext('2d'); { const [lo0, la0, lo1, la1] = GORUS[BOLGE[S.bolge]], w = cv.parentNode.clientWidth || 360; cv.style.height = Math.round(Math.max(230, Math.min(400, w * (la1 - la0) / (lo1 - lo0) + 24))) + 'px';
        /* 15 Aralık 2026: bilgisayarda harita ekranı kaplar, kart sağda */ if (matchMedia('(min-width: 1101px)').matches) cv.style.height = Math.round(Math.max(400, Math.min(w * (la1 - la0) / (lo1 - lo0) + 24, innerHeight - cv.getBoundingClientRect().top - 24))) + 'px'; } jest(); kart(); harita();
    }
  }
  const CSS = `.dt{max-width:640px;margin:0 auto;color:#fff;font-family:inherit}.dt-bas{text-align:center;padding:6px 0 14px}.dt-pus{width:76px;height:76px}.dt h2{color:#ffcc33;font-size:30px;margin:6px 0 2px}.dt-bas p{color:#9fb3cc;margin:0;font-size:14px}
.dt-mod{display:flex;align-items:center;gap:14px;width:100%;min-height:94px;text-align:left;background:#13233a;border:2px solid var(--r);border-radius:18px;padding:14px;margin:0 0 10px;color:#fff;cursor:pointer}.dt-mod i{width:46px;height:46px;border-radius:50%;background:var(--r);flex:none;display:flex;align-items:center;justify-content:center}.dt-mod i svg{width:28px;height:28px}.dt-mod span{flex:1;display:flex;flex-direction:column;gap:3px}.dt-mod b{font-size:19px;color:var(--r)}.dt-mod small{color:#c9d6ea;font-size:13px}.dt-mod u{text-decoration:none;font-size:26px;color:var(--r)}
.dt-ayar{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:14px 0}.dt-ayar button{background:#13233a;border:1px solid #2a4468;border-radius:14px;padding:10px 12px;color:#fff;text-align:left;cursor:pointer;display:flex;justify-content:space-between;align-items:center}.dt-ayar small{color:#9fb3cc}.dt-ayar b{font-size:15px}
.dt-en{background:#13233a;border:1px solid #2a4468;border-radius:14px;padding:12px 14px}.dt-en h4{margin:0 0 8px;color:#ffcc33}.dt-en div{display:flex;justify-content:space-between;padding:4px 0}.dt-en span,.dt-en small{color:#9fb3cc;font-size:13px}.dt-en b{color:#2ecc71}.dt-en>small{display:block;margin-top:6px}
.dt-ust{display:flex;align-items:center;gap:10px;margin-bottom:8px;font-size:14px;color:#9fb3cc}.dt-ust .dt-pt{margin-left:auto;color:#ffcc33;font-weight:700}.dt-can{display:flex;gap:2px}
.dt-hrt{position:relative;border:1px solid #2a4468;border-radius:14px;overflow:hidden;background:#0a2540}.dt-hrt canvas{display:block;width:100%;touch-action:none}.dt-zoom{position:absolute;right:8px;bottom:8px;display:flex;gap:6px}.dt-zoom button{min-width:42px;height:38px;border-radius:10px;border:1px solid #ffcc33;background:rgba(13,23,38,.88);color:#fff;font-size:20px;font-weight:700;cursor:pointer}.dt-zoom button:last-child{font-size:13px}
.dt-kart{background:#13233a;border:1px solid #2a4468;border-radius:16px;padding:14px;margin-top:10px}.dt-soru{font-size:28px;font-weight:800;color:#ffcc33;text-align:center}.dt-alt{color:#9fb3cc;text-align:center;font-size:14px;margin:6px 0}.dt-kart h3{text-align:center;margin:0 0 8px;font-size:24px}.ok{color:#2ecc71}.yanlis{color:#ff6b5b}
.dt-b{display:block;width:100%;background:#1d3150;border:1px solid #2a4468;border-radius:14px;padding:14px;margin-top:8px;color:#fff;font-size:17px;font-weight:700;cursor:pointer}.dt-b.yesil{background:#1f8f55;border-color:#2ecc71;font-size:19px}.dt-b.kucuk{width:auto;margin:0;padding:8px 12px;font-size:14px}
.dt-ulke{display:flex;gap:12px;align-items:center}.dt-bay{width:96px;border:1px solid #fff;border-radius:3px;flex:none}.dt-bay.k{width:64px}.dt-ulke b{display:block;font-size:22px;color:#ffcc33}.dt-ulke span{display:block;color:#c9d6ea;font-size:14px}
.dt-simk{margin:12px auto 0;text-align:center}.dt-sim{width:120px;height:120px;background:#0d1726;border:1px solid #2a4468;border-radius:14px;padding:8px}.dt-foto{width:100%;max-width:260px;aspect-ratio:1;object-fit:cover;border:1px solid #2a4468;border-radius:14px;display:block;margin:0 auto}.dt-simk em{display:block;font-style:normal;font-weight:700;margin-top:6px}.dt-b.yesil{scroll-margin-bottom:calc(112px + env(safe-area-inset-bottom,0px))}.dt-puan{text-align:center;color:#2ecc71;font-size:20px;font-weight:800;margin-top:10px}
.dt-bay.b{width:min(220px,70%);display:block;margin:8px auto}.dt-bay.b.k2{width:min(150px,50%)}
.dt-aranan{display:flex;align-items:center;gap:10px;border:2px solid #ffcc33;border-radius:12px;padding:8px 10px;margin-top:12px;background:#0d1726;flex-wrap:wrap}.dt-aranan small{width:100%;color:#9fb3cc}.dt-aranan b{color:#ffcc33;font-size:20px}.dt-ipucu{text-align:center;margin-top:8px}
.dt-son{text-align:center;padding-top:20px}.dt-buyuk{font-size:40px;font-weight:800}.dt-rekor{color:#ffcc33;font-weight:800;margin:6px 0}.dt-son p{color:#c9d6ea}
@media(min-width:1101px){.dt.dt-oyun{max-width:none;display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:0 16px;align-items:stretch}.dt-oyun .dt-ust{grid-column:1/-1}.dt-oyun .dt-hrt{grid-column:1}.dt-oyun .dt-kart{grid-column:2;margin-top:0;display:flex;flex-direction:column}.dt-oyun .dt-kart .dt-b.yesil{margin-top:auto}.dt-oyun .dt-kart .dt-aranan{margin-bottom:12px}}`;
  const GZ = a => `<button data-a="${a}" data-geri data-dis style="display:none" aria-hidden="true" tabindex="-1"></button>`;   // 20 Aralık 2026: tek Geri — sayfanın üstündeki Geri bu gizli düğmeye basar (bir üst ekran)
  function stil() { if (document.getElementById('dtStil')) return; const s = document.createElement('style'); s.id = 'dtStil'; s.textContent = CSS; document.head.appendChild(s); }
  function tik(e) {
    const b = e.target.closest('[data-a]'); if (!b || !K.kok.contains(b)) return; const a = b.dataset.a;
    if (a === 'geri') { const g = K.geri; window.UmalDunya.kapat(); g && g(); return; } if (a === 'basla') basla(b.dataset.m); else if (a === 'menu') { if (S.bolgeOnce != null) { S.bolge = S.bolgeOnce; S.bolgeOnce = null; } S.ek = 'menu'; ciz(); }
    else if (a === 'ayar') { const t = b.dataset.t; if (t === 'bolge') S.bolge = (S.bolge + 1) % BOLGE.length; else if (t === 'adet') S.adet = { 5: 10, 10: 15, 15: 20, 20: 5 }[S.adet]; else if (t === 'zorluk') S.zorluk = (S.zorluk + 1) % 3; else S.ses = !S.ses; ayarKaydet(); ciz(); }
    else if (a === 'sec') cevapla(S.secenek[+b.dataset.i]); else if (a === 'sonraki') sonraki();
    else if (a === 'z') { const k = +b.dataset.k; if (!k) { S.zm = 1; S.zc = null; harita(); } else { const g = gorus(); yakin(k, g.w / 2, g.h / 2); } }
  }
  window.UmalDunya = {
    async ac(o) {
      K.kok = o.kok; K.geri = o.geri || null; K.dis = !!o.dis; stil(); K.kok.innerHTML = '<div class="dt"><div class="dt-alt">Yükleniyor…</div></div>';
      try { await yukle(); } catch (e) { K.kok.innerHTML = '<div class="kart">Dünya Turu yüklenemedi; bağlantınızı kontrol edin.</div>'; return; }
      S = yeniDurum(); K.kok.onclick = tik; ciz();
    },
    kapat() { if (K.kok) { K.kok.onclick = null; if (!K.sakla) K.kok.innerHTML = ''; } cv = cx = null; }
  };
})();
