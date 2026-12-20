/* Türkiye Turu (telefon/panel, 19 Aralık 2026): Plakadan Bul · Plakayı Bil · Bilgi Avı · Bölgeye Yerleştir · Çalışma Modu.
   Tahtadaki Türkiye Turu'nun aynısı; veri oyun/turkiye.json (81 il, 7 bölge, il kartları, sorular; harita © OpenStreetMap katkıcıları).
   Dünya Turu ile aynı görünüm. Puan kaydı yalnız bu cihazda (localStorage). Kullanım: UmalTurkiye.ac({ kok, geri }) ; UmalTurkiye.kapat() */
(function () {
  const BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^/]*$/, '') : 'oyun/';
  const BOLGE = ['Tümü', 'Marmara', 'Ege', 'Akdeniz', 'İç Anadolu', 'Karadeniz', 'Doğu Anadolu', 'Güneydoğu Anadolu'];
  const RENK = { 'Marmara': '#5b8fd1', 'Ege': '#3fb5a8', 'Akdeniz': '#d97aa6', 'İç Anadolu': '#b89c6a', 'Karadeniz': '#4fae6f', 'Doğu Anadolu': '#9a7fd6', 'Güneydoğu Anadolu': '#d9785b' };
  const KX = 0.78;   // boylam daralması (cos 39°), tahtadaki gibi
  const ZORLUK = ['Kolay', 'Orta', 'Zor'];
  const MODLAR = { bul: ['Plakadan Bul', 'Plaka söylenir, haritada ilini bulursun.', '#22d3d3'], plaka: ['Plakayı Bil', 'Haritada işaretli ilin plakasını 4 seçenekten bul.', '#d96bff'], avi: ['Bilgi Avı', 'Ürün, maden, iklim sorusu: cevabı haritada göster.', '#ffcc33'], yerlestir: ['Bölgeye Yerleştir', 'Ürünü ya da özelliği doğru bölgeye yerleştir.', '#4ade80'], calis: ['Çalışma Modu', 'İllere dokun, il kartı açılır.', '#7ff6ff'] };
  let V = null, yukleniyor = null, K = {}, S = null, cv = null, cx = null, raf = 0;
  const kayit = { oku() { try { return JSON.parse(localStorage.getItem('umalTurkiye') || '{}'); } catch (e) { return {}; } }, yaz(o) { try { localStorage.setItem('umalTurkiye', JSON.stringify(o)); } catch (e) {} } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function yukle() {
    if (V) return Promise.resolve(V);
    return yukleniyor || (yukleniyor = fetch(BASE + 'turkiye.json?v=20261214').then(r => r.json()).then(d => {
      const U = [];
      for (const u of d.u) {
        u.polys = u.p.map(r => { const a = []; for (let i = 0; i < r.length - 1; i += 2) a.push([r[i] / 100 * KX, r[i + 1] / 100]); return a; });
        u.path = new Path2D(); u.bb = [];
        for (const a of u.polys) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; a.forEach((q, i) => { i ? u.path.lineTo(q[0], q[1]) : u.path.moveTo(q[0], q[1]); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }); u.path.closePath(); u.bb.push([x0, y0, x1, y1]); }
        u.mx = u.m[0] / 100 * KX; u.my = u.m[1] / 100; U.push(u);
      }
      const G = {}; for (const b of BOLGE) { const L = U.filter(u => b === 'Tümü' || u.b === b); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; L.forEach(u => u.bb.forEach(q => { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[2]); y1 = Math.max(y1, q[3]); })); const p = (x1 - x0) * 0.04; G[b] = [x0 - p, y0 - p, x1 + p, y1 + p]; }
      V = { U, G, by: Object.fromEntries(U.map(u => [u.k, u])), bolge: d.bolge || {}, surukle: d.surukle || [], sorular: d.sorular || [], kaynak: d.harita_kaynak || '' }; return V;
    }));
  }
  const PUSULA = `<svg viewBox="0 0 100 100" class="dt-pus"><circle cx="50" cy="50" r="46" fill="rgba(255,204,51,.12)" stroke="#ffcc33" stroke-width="4"/><circle cx="50" cy="50" r="38" fill="none" stroke="#ffcc33" stroke-width="1.5"/><path d="M50 18 58 50H42Z" fill="#ff5a4d"/><path d="M50 82 58 50H42Z" fill="#e8eefc"/><path d="M82 50 50 57V43Z M18 50 50 57V43Z" fill="rgba(255,204,51,.6)"/><circle cx="50" cy="50" r="4" fill="#0d1726" stroke="#ffcc33" stroke-width="2"/></svg>`;
  const IKON = { bul: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#0d1726" stroke-width="4.5" stroke-linecap="round"><circle cx="21" cy="21" r="10"/><path d="m29 29 10 10"/></g></svg>', plaka: '<svg viewBox="0 0 48 48"><rect x="6" y="15" width="36" height="18" rx="4" fill="none" stroke="#0d1726" stroke-width="4"/><path d="M13 20v8" stroke="#0d1726" stroke-width="4" stroke-linecap="round"/></svg>', avi: '<svg viewBox="0 0 48 48"><text x="24" y="35" text-anchor="middle" font-size="32" font-weight="800" fill="#0d1726">?</text></svg>', yerlestir: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#0d1726" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M10 12h28v24H10z"/><path d="m18 24 5 5 8-10"/></g></svg>', calis: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#0d1726" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M10 14h12v22H10zM26 14h12v22H26z"/></g></svg>' };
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
  const bolgede = (u, b) => b === 'Tümü' || u.b === b;
  const bolgeIller = () => V.U.filter(u => bolgede(u, BOLGE[S.bolge]));
  function karistir(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function havuz() {
    const b = BOLGE[S.bolge];
    if (S.mod === 'avi') return V.sorular.filter(q => q.t === 'il' ? q.c.some(k => V.by[k] && bolgede(V.by[k], b)) : (b === 'Tümü' || q.c.includes(b)));
    if (S.mod === 'yerlestir') return V.surukle.filter(x => b === 'Tümü' || x.b.includes(b));
    const L = bolgeIller().sort((a, c) => c.a - a.a); const n = Math.max(Math.min(L.length, S.adet), Math.floor(L.length * [.4, .72, 1][S.zorluk])); return L.slice(0, n);
  }
  function basla(mod) {
    S.mod = mod; S.ek = 'oyun'; S.sonuc = null; S.sec = null; S.zm = 1; S.zc = null; S.mesaj = '';
    if (mod === 'calis') { S.sorular = []; S.mesaj = 'Bir ile dokun: il kartı açılır.'; } else { S.sorular = karistir(havuz()).slice(0, S.adet); S.i = 0; S.puan = 0; S.can = 3; S.dogru = 0; if (!S.sorular.length) { S.ek = 'menu'; ciz(); return; } soruKur(); }
    ciz();
  }
  function soruKur() { S.sonuc = null; S.sec = null; S.mesaj = ''; if (S.mod === 'plaka') { const h = hedef(); S.secenek = karistir(karistir(V.U.filter(u => u !== h)).slice(0, 3).concat([h])); } }
  const hedef = () => S.sorular[S.i] || null;
  const dogruMu = (q, x) => S.mod === 'avi' ? (q.t === 'il' ? q.c.includes(x.k) : q.c.includes(x.b)) : S.mod === 'yerlestir' ? q.b.includes(x) : x === q;
  function cevapla(x) {
    if (S.sonuc) return; const h = hedef(), ok = dogruMu(h, x);
    if (ok) { S.puan += 10; S.dogru++; } else S.can--; bip(ok);
    S.sonuc = { ok, secilen: x }; S.sec = x; ciz();
  }
  function sonraki() { S.i++; if (S.i >= S.sorular.length || S.can <= 0) { bitir(); } else { soruKur(); ciz(); } }
  function bitir() {
    S.ek = 'bitti'; const k = kayit.oku(); k.en = k.en || {}; const a = S.mod + '|' + BOLGE[S.bolge] + '|' + S.adet; const eski = k.en[a] || 0; S.yeniRekor = S.puan > eski;
    if (S.yeniRekor) k.en[a] = S.puan; k.tur = (k.tur || 0) + 1; kayit.yaz(k); S.eski = eski; if (S.dogru * 2 >= S.sorular.length) bip(true); ciz();
  }
  /* ---- harita ---- */
  function gorus() {
    const [lo0, la0, lo1, la1] = V.G[BOLGE[S.bolge]], w = cv.clientWidth, h = cv.clientHeight, s0 = Math.min(w / (lo1 - lo0), h / (la1 - la0)), s = s0 * S.zm;
    const [cl, ca] = S.zc || [(lo0 + lo1) / 2, (la0 + la1) / 2]; return { s, ox: w / 2 - cl * s, oy: h / 2 + ca * s, w, h, cl, ca };
  }
  function haritaCiz() {
    raf = 0; if (!cv || S.ek !== 'oyun') return; const d = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    const g = gorus(); cx.setTransform(d, 0, 0, d, 0, 0); { const gr = cx.createRadialGradient(W / 2, H * .45, 10, W / 2, H * .45, Math.max(W, H) * .75); gr.addColorStop(0, '#16456e'); gr.addColorStop(.6, '#0c2d4f'); gr.addColorStop(1, '#06182d'); cx.fillStyle = gr; cx.fillRect(0, 0, W, H); }
    cx.save(); cx.translate(g.ox, g.oy); cx.scale(g.s, -g.s); cx.lineWidth = 1 / g.s; cx.lineJoin = 'round';
    const b = BOLGE[S.bolge], boya = (u, r) => { cx.fillStyle = r; cx.fill(u.path); cx.stroke(u.path); };
    cx.save(); cx.translate(0, -4 / g.s); cx.fillStyle = 'rgba(0,0,0,.22)'; for (const u of V.U) if (bolgede(u, b)) cx.fill(u.path); cx.restore();
    cx.strokeStyle = 'rgba(220,235,250,.7)'; const renkli = S.mod === 'calis' || S.mod === 'yerlestir' || (S.zorluk === 0 && S.mod !== 'plaka');
    for (const u of V.U) { if (!bolgede(u, b)) continue; cx.fillStyle = renkli ? RENK[u.b] : '#4f84b2'; cx.fill(u.path); cx.stroke(u.path); }
    const h = hedef(), r = S.sonuc;
    if (S.mod === 'plaka' && h) boya(h, '#ffcc33');
    if (S.mod === 'bul' && r) { if (!r.ok) boya(h, '#ffcc33'); boya(r.secilen, r.ok ? '#2ecc71' : '#ff6b5b'); }
    if (S.mod === 'avi' && r) { if (h.t === 'il') h.c.forEach(k => V.by[k] && boya(V.by[k], '#ffcc33')); else V.U.filter(u => h.c.includes(u.b) && bolgede(u, b)).forEach(u => boya(u, '#ffcc33')); if (!r.ok) boya(r.secilen, '#ff6b5b'); else boya(r.secilen, '#2ecc71'); }
    if (S.mod === 'calis' && S.sec) boya(S.sec, '#ffcc33');
    cx.restore();
    const odak = S.mod === 'plaka' ? h : (S.mod === 'bul' && r ? h : (S.mod === 'calis' ? S.sec : null));
    if (odak && odak.a < 2500) { cx.strokeStyle = '#ffcc33'; cx.lineWidth = 3; cx.beginPath(); cx.arc(g.ox + odak.mx * g.s, g.oy - odak.my * g.s, 18, 0, 7); cx.stroke(); }
  }
  const harita = () => { if (!raf) raf = requestAnimationFrame(haritaCiz); };
  function vur(px, py) {
    const g = gorus(), lon = (px - g.ox) / g.s, lat = (g.oy - py) / g.s, b = BOLGE[S.bolge], L = V.U.filter(u => bolgede(u, b)).sort((a, c) => a.a - c.a);
    for (const u of L) for (let i = 0; i < u.polys.length; i++) { const q = u.bb[i]; if (lon < q[0] || lon > q[2] || lat < q[1] || lat > q[3]) continue; if (icinde(u.polys[i], lon, lat)) return u; }
    let en = null, ed = 18; for (const u of L) { const d = Math.hypot(u.mx - lon, u.my - lat) * g.s; if (d < ed) { ed = d; en = u; } } return en;
  }
  function icinde(poly, x, y) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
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
      if (bas && P.size === 1) { const dx = e.offsetX - bas.x, dy = e.offsetY - bas.y; if (!hareket && Math.abs(dx) + Math.abs(dy) < 10) return; hareket = true; if (S.zm > 1.001) { const s = gorus().s, [lo0, la0, lo1, la1] = V.G[BOLGE[S.bolge]]; S.zc = [Math.max(lo0, Math.min(lo1, bas.cl - dx / s)), Math.max(la0, Math.min(la1, bas.ca + dy / s))]; harita(); } }
    });
    const bit = e => { const n = P.size; P.delete(e.pointerId); if (n === 1 && !hareket && e.type === 'pointerup') dokun(e.offsetX, e.offsetY); if (!P.size) { bas = null; } };
    cv.addEventListener('pointerup', bit); cv.addEventListener('pointercancel', bit);
    cv.addEventListener('wheel', e => { e.preventDefault(); yakin(e.deltaY < 0 ? 1.4 : 1 / 1.4, e.offsetX, e.offsetY); }, { passive: false });
  }
  function dokun(x, y) {
    if (S.mod === 'calis') { S.sec = vur(x, y); kart(); harita(); return; }
    if ((S.mod === 'bul' || S.mod === 'avi') && !S.sonuc) { const u = vur(x, y); if (!u) { const m = K.kok.querySelector('#dtMsj'); if (m) m.textContent = 'Bir ile dokun'; return; } cevapla(u); }
  }
  /* ---- ekranlar ---- */
  const plaka = n => `<span class="tk-plk"><i>TR</i>${String(n).padStart(2, '0')}</span>`;
  const liste = (a, L) => L && L.length ? `<div class="tk-sat"><small>${a}</small>${L.map(esc).join(' · ')}</div>` : '';
  function ilKarti(u) {
    return `<div class="dt-ulke">${plaka(u.k)}<div><b>${esc(u.ad)}</b><span style="color:${RENK[u.b]}">${esc(u.b)} Bölgesi</span></div></div>`
      + liste('Meşhur', u.meshur) + (u.iklim ? `<div class="tk-sat"><small>İklim</small>${esc(u.iklim)}</div>` : '') + (u.bitki ? `<div class="tk-sat"><small>Bitki örtüsü</small>${esc(u.bitki)}</div>` : '')
      + liste('Doğal kaynaklar', u.kaynak) + liste('Tarım', u.tarim) + liste('Sanayi', u.sanayi);
  }
  function sonucKarti() {
    const r = S.sonuc, h = hedef(), son = S.i + 1 >= S.sorular.length || S.can <= 0; let ic = '';
    if (S.mod === 'bul') ic = r.ok ? ilKarti(h) : `<div class="dt-alt">Dokunduğun: ${esc(r.secilen.ad)}</div><div class="dt-aranan"><small>Aradığın il</small>${plaka(h.k)}<b>${esc(h.ad)}</b></div>`;
    else if (S.mod === 'plaka') ic = r.ok ? ilKarti(h) : `<div class="dt-alt">Seçtiğin: ${plaka(r.secilen.k)}</div><div class="dt-aranan"><small>Doğru cevap</small>${plaka(h.k)}<b>${esc(h.ad)}</b></div>`;
    else if (S.mod === 'avi') ic = `<div class="dt-aranan"><small>Doğru cevap</small><b>${h.t === 'il' ? h.c.map(k => V.by[k] ? esc(V.by[k].ad) : '').filter(Boolean).join(', ') : esc(h.c.join(', ') + ' Bölgesi')}</b></div>`;
    else ic = `<div class="dt-aranan"><small>${esc(h.ad)}</small><b>${esc(h.b.join(', '))} Bölgesi</b></div>`;
    return `<h3 class="${r.ok ? 'ok' : 'yanlis'}">${r.ok ? 'Doğru!' : 'Yanlış'}</h3>${ic}` + (r.ok ? '<div class="dt-puan">+10 puan</div>' : '') + `<button class="dt-b yesil" data-a="sonraki">${son ? 'Sonucu gör' : 'Sonraki'}</button>`;
  }
  function kart() {
    const e = K.kok.querySelector('#dtKart'); if (!e) return; const h = hedef();
    if (S.sonuc) { e.innerHTML = sonucKarti(); const sb_ = e.querySelector('.dt-b.yesil'); (sb_ || e).scrollIntoView && (sb_ || e).scrollIntoView({ block: sb_ ? 'end' : 'nearest', behavior: 'smooth' }); return; }
    if (S.mod === 'bul') e.innerHTML = `<div class="dt-soru">${plaka(h.k)}</div>${S.zorluk === 0 ? `<div class="dt-alt">${esc(h.ad)}</div>` : ''}<div class="dt-alt" id="dtMsj">Haritada bu plakanın ilini bul ve dokun</div>`;
    else if (S.mod === 'plaka') e.innerHTML = `<div class="dt-soru" style="font-size:22px">Sarı ilin plakası hangisi?</div><div class="tk-ik">` + S.secenek.map((c, i) => `<button class="dt-b" data-a="sec" data-i="${i}">${plaka(c.k)}</button>`).join('') + '</div>';
    else if (S.mod === 'avi') e.innerHTML = `<div class="dt-soru" style="font-size:19px;line-height:1.35">${esc(h.s)}</div><div class="dt-alt" id="dtMsj">Cevabı haritada göster: ${h.t === 'il' ? 'ile' : 'bölgedeki bir ile'} dokun</div>`;
    else if (S.mod === 'yerlestir') e.innerHTML = `<div class="dt-soru" style="font-size:22px">${esc(h.ad)}</div><div class="dt-alt">Hangi bölgeye ait?</div><div class="tk-ik">` + BOLGE.slice(1).map(b => `<button class="dt-b" data-a="bolgesec" data-b="${esc(b)}" style="border-color:${RENK[b]}">${esc(b)}</button>`).join('') + '</div>';
    else e.innerHTML = S.sec ? ilKarti(S.sec) : `<div class="dt-alt">${esc(S.mesaj)}</div>`;
  }
  function ciz() {
    if (!K.kok) return; const k = kayit.oku();
    if (S.ek === 'menu') {
      const en = k.en || {}; const enler = Object.entries(en).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([a, p]) => { const [m, b, n] = a.split('|'); return MODLAR[m] ? `<div><span>${esc(MODLAR[m][0])} · ${esc(b)} · ${n} soru</span><b>${p}</b></div>` : ''; }).join('');
      K.kok.innerHTML = `<div class="dt"><div class="dt-bas">${PUSULA}<h2>Türkiye Turu</h2><p>81 il, 7 bölge: plakaları, ürünleri ve il kartlarını öğren</p></div>`
        + Object.entries(MODLAR).map(([m, [ad, ac, r]]) => `<button class="dt-mod" style="--r:${r}" data-a="basla" data-m="${m}"><i>${IKON[m]}</i><span><b>${ad}</b><small>${ac}</small></span><u><ok-r></ok-r></u></button>`).join('')
        + `<div class="dt-ayar">${[['Bölge', BOLGE[S.bolge], 'bolge'], ['Soru', S.adet, 'adet'], ['Zorluk', ZORLUK[S.zorluk], 'zorluk'], ['Ses', S.ses ? 'Açık' : 'Kapalı', 'ses']].map(([a, v, t]) => `<button data-a="ayar" data-t="${t}"><small>${a}</small><b>${v} <ok-r class=t></ok-r></b></button>`).join('')}</div>`
        + `<div class="dt-en"><h4>En iyi puanlarım</h4>${enler || '<small>Henüz tur oynanmadı.</small>'}<small>Puanlar yalnız bu telefonda saklanır. Bir tur: 3 hak, her doğru 10 puan. Harita: ${esc(V.kaynak)}</small></div></div>`;
    } else if (S.ek === 'bitti') {
      const n = S.sorular.length || 1, yorum = S.dogru >= n * .8 ? 'Harika bir tur!' : (S.dogru >= n * .5 ? 'İyi gidiyorsun, bir tur daha?' : 'Çalışma Modu ile illere göz atıp tekrar dene.');
      K.kok.innerHTML = `<div class="dt dt-son">${K.dis ? GZ('menu') : ''}${PUSULA}<h2>Tur bitti</h2><div class="dt-buyuk">${S.dogru} / ${n} doğru</div><div class="dt-puan">Puan ${S.puan}</div>${S.yeniRekor ? '<div class="dt-rekor">Yeni en iyi puan</div>' : `<div class="dt-alt">En iyi puanın: ${S.eski}</div>`}<p>${yorum}</p><button class="dt-b yesil" data-a="basla" data-m="${S.mod}">Tekrar oyna</button><button class="dt-b" data-a="menu">Menü</button></div>`;
    } else {
      const ust = S.mod === 'calis' ? '' : `<span>Soru ${Math.min(S.i + 1, S.sorular.length)}/${S.sorular.length}</span><span class="dt-can">${[0, 1, 2].map(i => KALP(i < S.can)).join('')}</span><span class="dt-pt">Puan ${S.puan}</span>`;
      K.kok.innerHTML = `<div class="dt dt-oyun">${K.dis ? GZ('menu') + (ust ? `<div class="dt-ust">${ust}</div>` : '') : `<div class="dt-ust"><button class="dt-b kucuk" data-a="menu" data-ustgeri><ok-s class=t></ok-s> Geri</button>${ust}</div>`}<div class="dt-hrt"><canvas id="dtCv"></canvas><div class="dt-zoom"><button data-a="z" data-k="1.6">+</button><button data-a="z" data-k="0.625">−</button><button data-a="z" data-k="0">Tümü</button></div></div><div id="dtKart" class="dt-kart"></div></div>`;
      cv = K.kok.querySelector('#dtCv'); cx = cv.getContext('2d'); { const [lo0, la0, lo1, la1] = V.G[BOLGE[S.bolge]], w = cv.parentNode.clientWidth || 360; cv.style.height = Math.round(Math.max(200, Math.min(420, w * (la1 - la0) / (lo1 - lo0) + 16))) + 'px';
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
@media(min-width:1101px){.dt.dt-oyun{max-width:none;display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:0 16px;align-items:stretch}.dt-oyun .dt-ust{grid-column:1/-1}.dt-oyun .dt-hrt{grid-column:1}.dt-oyun .dt-kart{grid-column:2;margin-top:0;display:flex;flex-direction:column}.dt-oyun .dt-kart .dt-b.yesil{margin-top:auto}.dt-oyun .dt-kart .dt-aranan{margin-bottom:12px}}`;
  const GZ = a => `<button data-a="${a}" data-geri data-dis style="display:none" aria-hidden="true" tabindex="-1"></button>`;   // 20 Aralık 2026: tek Geri — sayfanın üstündeki Geri bu gizli düğmeye basar (bir üst ekran)
  function stil() { if (document.getElementById('tkStil')) return; const s = document.createElement('style'); s.id = 'tkStil'; s.textContent = CSS; document.head.appendChild(s); }
  function tik(e) {
    const b = e.target.closest('[data-a]'); if (!b || !K.kok.contains(b)) return; const a = b.dataset.a;
    if (a === 'basla') basla(b.dataset.m); else if (a === 'menu') { S.ek = 'menu'; ciz(); }
    else if (a === 'ayar') { const t = b.dataset.t; if (t === 'bolge') S.bolge = (S.bolge + 1) % BOLGE.length; else if (t === 'adet') S.adet = { 5: 10, 10: 15, 15: 20, 20: 5 }[S.adet]; else if (t === 'zorluk') S.zorluk = (S.zorluk + 1) % 3; else S.ses = !S.ses; ayarKaydet(); ciz(); }
    else if (a === 'sec') cevapla(S.secenek[+b.dataset.i]); else if (a === 'bolgesec') cevapla(b.dataset.b); else if (a === 'sonraki') sonraki();
    else if (a === 'z') { const k = +b.dataset.k; if (!k) { S.zm = 1; S.zc = null; harita(); } else { const g = gorus(); yakin(k, g.w / 2, g.h / 2); } }
  }
  window.UmalTurkiye = {
    async ac(o) {
      K.kok = o.kok; K.geri = o.geri || null; K.dis = !!o.dis; stil(); K.kok.innerHTML = '<div class="dt"><div class="dt-alt">Yükleniyor…</div></div>';
      try { await yukle(); } catch (e) { K.kok.innerHTML = '<div class="kart">Türkiye Turu yüklenemedi; bağlantınızı kontrol edin.</div>'; return; }
      S = yeniDurum(); K.kok.onclick = tik; ciz();
    },
    kapat() { if (K.kok) { K.kok.onclick = null; K.kok.innerHTML = ''; } cv = cx = null; },
    _test: { yukle: () => yukle(), V: () => V }
  };
})();
