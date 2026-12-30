/* Tarih Haritası (telefon/panel, 30 Aralık 2026): Olay Yeri · Zaman Yolculuğu · Çalışma Modu. Tahtadaki Tarih Haritası'nın (5-mega76) aynısı.
   Harita oyun/turkiye.json (© OpenStreetMap katkıcıları), olaylar oyun/tarih.json (tahtadaki tarih.json ile aynı), komşu iller oyun/rota.json.
   Puan: Olay Yeri doğru il 100, komşu il 50; Zaman Yolculuğu ilk denemede doğru sıra 100 (40 + 30 + 30). Puan kaydı yalnız bu cihazda (localStorage). Kullanım: UmalTarih.ac({ kok, geri, dis }) ; UmalTarih.kapat() */
(function () {
  const BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^/]*$/, '') : 'oyun/';
  const RENK = { 'Marmara': '#5b8fd1', 'Ege': '#3fb5a8', 'Akdeniz': '#d97aa6', 'İç Anadolu': '#b89c6a', 'Karadeniz': '#4fae6f', 'Doğu Anadolu': '#9a7fd6', 'Güneydoğu Anadolu': '#d9785b' };
  const SOL = Object.fromEntries(Object.entries(RENK).map(([b, h]) => { const n = parseInt(h.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, l = n & 255; return [b, `rgb(${Math.floor((r + 88) / 3)},${Math.floor((g + 138) / 3)},${Math.floor((l + 204) / 3)})`]; }));   // soluk bölge rengi (tahtadaki gibi)
  const KX = 0.78;
  const DONEM = ['Tümü', 'Millî Mücadele', 'Daha önce', 'Cumhuriyet'], DK = [null, 'mm', 'once', 'cum'];
  const ZINCIR = [["Millî Mücadele başlıyor", ["İzmir'in işgali", "Mustafa Kemal'in Samsun'a çıkışı", "Havza Genelgesi", "Amasya Genelgesi", "Erzurum Kongresi", "Sivas Kongresi"]], ["Meclise giden yol", ["Amasya Görüşmeleri", "Mustafa Kemal'in Ankara'ya gelişi", "Misakımillî'nin kabulü", "İstanbul'un resmen işgali", "TBMM'nin açılışı"]], ["Zafere giden yol", ["I. İnönü Zaferi", "II. İnönü Zaferi", "Sakarya Meydan Muharebesi", "Büyük Taarruz", "Başkomutanlık Meydan Muharebesi", "İzmir'in kurtuluşu", "Mudanya Ateşkesi"]], ["Yeni devlet kuruluyor", ["Saltanatın kaldırılışı", "İzmir İktisat Kongresi", "Ankara'nın başkent oluşu", "Cumhuriyetin ilanı", "Halifeliğin kaldırılışı"]], ["Selçukluların Anadolu yılları", ["Pasinler Savaşı", "Malazgirt Meydan Muharebesi", "İznik'in Selçuklu başkenti oluşu", "Haçlıların İznik'i alışı", "Kösedağ Savaşı"]], ["Osmanlı büyüyor", ["Bursa'nın fethi", "İznik'in Osmanlılarca alınışı", "Çimpe Kalesi'nin alınışı", "İstanbul'un fethi", "Trabzon'un fethi", "Çaldıran Savaşı"]], ["Doğu Cephesi", ["Erzurum'un Rus işgaline uğrayışı", "Trabzon'un Rus işgaline uğrayışı", "Muş'un geri alınışı", "Erzincan'ın kurtuluşu", "Erzurum'un kurtuluşu"]], ["Sanayileşen Cumhuriyet", ["Alpullu Şeker Fabrikası'nın açılışı", "Kayseri Bez Fabrikası'nın açılışı", "İzmit Kâğıt Fabrikası'nın açılışı", "Karabük Demir Çelik'in temeli", "Nazilli Basma Fabrikası'nın açılışı"]]];
  const MODLAR = { olay: ['Olay Yeri', 'Tarihî olay verilir, haritada ilini bulursun.', '#22d3d3'], zaman: ['Zaman Yolculuğu', 'Dört olayı eskiden yeniye sırala, yolu haritada izle.', '#d9785b'], calis: ['Çalışma Modu', 'İşaretli ile dokun, o ildeki olaylar açılır.', '#ffcc33'] };
  let V = null, yukleniyor = null, K = {}, S = null, cv = null, cx = null, raf = 0;
  const kayit = { oku() { try { return JSON.parse(localStorage.getItem('umalTarih') || '{}'); } catch (e) { return {}; } }, yaz(o) { try { localStorage.setItem('umalTarih', JSON.stringify(o)); } catch (e) {} } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function yukle() {
    if (V) return Promise.resolve(V);
    return yukleniyor || (yukleniyor = Promise.all([fetch(BASE + 'turkiye.json?v=20261214').then(r => r.json()), fetch(BASE + 'tarih.json?v=20261230').then(r => r.json()), fetch(BASE + 'rota.json?v=20261224').then(r => r.json())]).then(([d, t, ro]) => {
      const U = [], IL = {};
      for (const u of d.u) {
        u.polys = u.p.map(r => { const a = []; for (let i = 0; i < r.length - 1; i += 2) a.push([r[i] / 100 * KX, r[i + 1] / 100]); return a; });
        u.path = new Path2D(); u.bb = [];
        for (const a of u.polys) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; a.forEach((q, i) => { i ? u.path.lineTo(q[0], q[1]) : u.path.moveTo(q[0], q[1]); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }); u.path.closePath(); u.bb.push([x0, y0, x1, y1]); }
        u.mx = u.m[0] / 100 * KX; u.my = u.m[1] / 100; U.push(u); IL[u.k] = u;
      }
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; U.forEach(u => u.bb.forEach(q => { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[2]); y1 = Math.max(y1, q[3]); })); const p = (x1 - x0) * 0.04;
      const KM = {}; for (const [a, L] of Object.entries(ro.k || {})) KM[+a] = L.map(Number);
      V = { U, IL, KM, O: (t.olaylar || []).filter(o => IL[o.il]), G: [x0 - p, y0 - p, x1 + p, y1 + p], kaynak: d.harita_kaynak || '' }; return V;
    }));
  }
  const olaylar = () => V.O.filter(o => !DK[S.donem] || o.d === DK[S.donem]);
  function karistir(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const ayrilir = (a, b) => a.s !== b.s && (Math.floor(a.s / 10000) !== Math.floor(b.s / 10000) || (a.tarih.includes(' ') && b.tarih.includes(' ')));   // iki olayın sırası kesin mi
  function turlar(L, adet) {   // her tur 4 olay: sırayla bir zincirden (neden-sonuç) ve karışık; bir oyunda olay, mecbur kalmadıkça tekrar etmez
    const ad = Object.fromEntries(L.map(o => [o.ad, o])); let zincir = karistir(ZINCIR.map(([k, v]) => [k, v.filter(a => ad[a]).map(a => ad[a])]).filter(z => z[1].length >= 4)); let kullan = new Set(); const T = [];
    const topla = aday => { const S_ = []; for (const o of karistir(aday.slice())) if (S_.length < 4 && S_.every(x => ayrilir(o, x))) S_.push(o); return S_; };
    for (let n = 0; n < adet; n++) {
      let konu = 'Karışık dönemler', S_ = [];
      if (n % 2 === 0) for (const z of zincir) { S_ = topla(z[1].filter(o => !kullan.has(o.ad))); if (S_.length === 4) { konu = z[0]; zincir = zincir.filter(x => x !== z); break; } }
      if (S_.length < 4) S_ = topla(L.filter(o => !kullan.has(o.ad)));
      if (S_.length < 4) { kullan = new Set(); S_ = topla(L); }
      if (S_.length < 4) break;
      S_.forEach(o => kullan.add(o.ad)); T.push({ konu, liste: S_, sira: [0, 1, 2, 3].sort((a, b) => S_[a].s - S_[b].s) });
    }
    return T;
  }
  const SIMGE = (renk, ic, cls) => `<svg viewBox="0 0 48 48" class="${cls || ''}"><g fill="none" stroke="${renk}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="11" width="30" height="25" rx="4"/><path d="M9 19h30M17 7v6M31 7v6"/></g><path d="M24 40C21 36.5 18.6 33.8 18.6 30.2A5.4 5.4 0 0 1 29.4 30.2C29.4 33.8 27 36.5 24 40Z" fill="${ic}" stroke="${renk}" stroke-width="2"/></svg>`;
  const IKON = { olay: SIMGE('#0d1726', '#ffffff'), zaman: '<svg viewBox="0 0 48 48"><g stroke="#0d1726" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M5 24h37M36 18l6 6-6 6"/></g><g fill="#ffffff" stroke="#0d1726" stroke-width="2.4"><circle cx="10" cy="24" r="4.5"/><circle cx="20" cy="24" r="4.5"/><circle cx="30" cy="24" r="4.5"/></g></svg>', calis: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#0d1726" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M10 14h12v22H10zM26 14h12v22H26z"/></g></svg>' };
  /* ---- ses ---- */
  let ac = null;
  function bip(tur) {
    if (!S || !S.ses) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const t0 = ac.currentTime; (tur ? [523, 659, 784] : [220, 165]).forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; o.connect(g); g.connect(ac.destination); const a = t0 + i * (tur ? .12 : .2); g.gain.setValueAtTime(.18, a); g.gain.exponentialRampToValueAtTime(.001, a + (tur ? .2 : .3)); o.start(a); o.stop(a + .32); }); } catch (e) {}
  }
  /* ---- durum ---- */
  function yeniDurum() { const k = kayit.oku(); return Object.assign({ ek: 'menu', mod: null, donem: 0, adet: 10, ses: true, zm: 1, zc: null, sorular: [], i: 0, puan: 0, dogru: 0, sonuc: null, sec: null }, k.ayar || {}, { ek: 'menu', zm: 1, zc: null }); }
  function ayarKaydet() { const k = kayit.oku(); k.ayar = { donem: S.donem, adet: S.adet, ses: S.ses }; kayit.yaz(k); }
  function soruKur() { S.sonuc = null; S.sec = null; S.mesaj = ''; S.secilen = []; S.hata = false; S.yanlis = null; S.turPuan = 0; }
  function basla(mod) {
    S.mod = mod; S.ek = 'oyun'; S.zm = 1; S.zc = null; soruKur();
    if (mod === 'calis') S.sorular = [];
    else { const L = karistir(olaylar().slice()); S.i = 0; S.puan = 0; S.dogru = 0; S.sorular = mod === 'olay' ? L.slice(0, S.adet).map(o => ({ o })) : turlar(L, S.adet); if (!S.sorular.length) { S.ek = 'menu'; ciz(); return; } }
    ciz();
  }
  const hedef = () => S.sorular[S.i] || null;
  function sonraki() { S.i++; if (S.i >= S.sorular.length) bitir(); else { soruKur(); ciz(); } }
  function bitir() {
    S.ek = 'bitti'; const k = kayit.oku(); k.en = k.en || {}; const a = MODLAR[S.mod][0] + '|' + DONEM[S.donem] + '|' + S.sorular.length; const eski = k.en[a] || 0; S.yeniRekor = S.puan > eski;
    if (S.yeniRekor) k.en[a] = S.puan; k.tur = (k.tur || 0) + 1; kayit.yaz(k); S.eski = eski; if (S.puan >= 70 * S.sorular.length) bip(true); ciz();
  }
  function zamanSec(i) {
    const h = hedef(); if (!h || S.sonuc || S.secilen.includes(i)) return; const n = S.secilen.length;
    if (i !== h.sira[n]) { S.hata = true; S.yanlis = i; S.mesaj = 'Daha eski bir olay var'; bip(false); kart(); return; }
    if (!S.hata) S.turPuan += [40, 30, 30][n];
    S.secilen.push(i); S.hata = false; S.yanlis = null; S.mesaj = ''; bip(true);
    if (S.secilen.length === 3) { S.secilen.push(h.sira[3]); const pt = S.turPuan; S.puan += pt; if (pt === 100) S.dogru++; S.sonuc = { ok: pt === 100, puan: pt }; ciz(); return; }
    kart(); harita();
  }
  /* ---- harita ---- */
  function gorus() {
    const [lo0, la0, lo1, la1] = V.G, w = cv.clientWidth, h = cv.clientHeight, s0 = Math.min(w / (lo1 - lo0), h / (la1 - la0)), s = s0 * S.zm;
    const [cl, ca] = S.zc || [(lo0 + lo1) / 2, (la0 + la1) / 2]; return { s, ox: w / 2 - cl * s, oy: h / 2 + ca * s, w, h, cl, ca };
  }
  const mrk = (g, k) => { const u = V.IL[k]; return [g.ox + u.mx * g.s, g.oy - u.my * g.s]; };
  function haritaCiz() {
    raf = 0; if (!cv || S.ek !== 'oyun') return; const d = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    const g = gorus(); cx.setTransform(d, 0, 0, d, 0, 0); { const gr = cx.createRadialGradient(W / 2, H * .45, 10, W / 2, H * .45, Math.max(W, H) * .75); gr.addColorStop(0, '#16456e'); gr.addColorStop(.6, '#0c2d4f'); gr.addColorStop(1, '#06182d'); cx.fillStyle = gr; cx.fillRect(0, 0, W, H); }
    cx.save(); cx.translate(g.ox, g.oy); cx.scale(g.s, -g.s); cx.lineWidth = 1 / g.s; cx.lineJoin = 'round';
    cx.save(); cx.translate(0, -4 / g.s); cx.fillStyle = 'rgba(0,0,0,.22)'; for (const u of V.U) cx.fill(u.path); cx.restore();
    cx.strokeStyle = 'rgba(220,235,250,.7)'; for (const u of V.U) { cx.fillStyle = SOL[u.b]; cx.fill(u.path); cx.stroke(u.path); }
    const boya = (k, renk) => { const u = V.IL[k]; if (!u) return; cx.fillStyle = renk; cx.fill(u.path); cx.strokeStyle = '#ffffff'; cx.lineWidth = 2 / g.s; cx.stroke(u.path); };
    const h = hedef(), r = S.sonuc;
    if (S.mod === 'calis') { for (const k of new Set(olaylar().map(o => o.il))) { const u = V.IL[k]; cx.fillStyle = 'rgba(255,204,51,.59)'; cx.fill(u.path); cx.strokeStyle = 'rgba(220,235,250,.7)'; cx.lineWidth = 1 / g.s; cx.stroke(u.path); } if (S.sec) boya(S.sec.k, '#ffcc33'); }
    else if (h && S.mod === 'olay' && r) { if (!r.ok) boya(r.sec, r.durum === 'komsu' ? '#ffcc33' : '#ff6b5b'); boya(h.o.il, '#2ecc71'); }
    else if (h && S.mod === 'zaman') for (const i of S.secilen) boya(h.liste[i].il, '#d9785b');
    cx.restore();
    if (S.mod === 'zaman' && h && S.secilen.length) {
      const say = {}, N = S.secilen.map(i => { const k = h.liste[i].il, [x, y] = mrk(g, k), n = say[k] || 0; say[k] = n + 1; return [x + n * 24, y]; });
      cx.setLineDash([10, 8]); cx.strokeStyle = '#ffcc33'; cx.lineWidth = 3; cx.lineCap = 'round'; cx.beginPath(); N.forEach(([x, y], j) => j ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.stroke(); cx.setLineDash([]);
      N.forEach(([x, y], j) => { cx.beginPath(); cx.arc(x, y, 10, 0, 7); cx.fillStyle = '#ffcc33'; cx.strokeStyle = '#0d1726'; cx.lineWidth = 2; cx.fill(); cx.stroke(); cx.fillStyle = '#0d1726'; cx.font = 'bold 12px system-ui,sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(String(j + 1), x, y + .5); });
    }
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
    const h = hedef(); if (!h || S.sonuc || S.mod !== 'olay') return; const dk = h.o.il;
    const [pt, durum] = u.k === dk ? [100, 'dogru'] : ((V.KM[dk] || []).includes(u.k) ? [50, 'komsu'] : [0, 'yanlis']);
    S.puan += pt; if (pt === 100) S.dogru++; bip(pt === 100); S.sonuc = { ok: pt === 100, puan: pt, durum, sec: u.k }; ciz();
  }
  /* ---- ekranlar ---- */
  const ilAd = k => V.IL[k].ad;
  const satir = (et, d) => `<div class="tr-et">${esc(et)}</div><div class="tr-d">${esc(d)}</div>`;
  function kart() {
    const e = K.kok.querySelector('#dtKart'); if (!e) return;
    if (S.mod === 'calis') {
      const u = S.sec; if (!u) { e.innerHTML = '<div class="dt-alt">Sarı işaretli bir ile dokun: o ildeki olaylar açılır.</div>'; return; }
      const L = olaylar().filter(o => o.il === u.k).sort((a, b) => a.s - b.s);
      e.innerHTML = `<div class="dt-soru" style="font-size:24px">${esc(u.ad)}</div><div class="tr-alt">${esc(u.b)}</div>` + (L.length ? L.map(o => `<div class="tr-ol"><div class="tr-et">${esc(o.tarih + ' · ' + o.yer)}</div><b>${esc(o.ad)}</b>${o.b ? `<p>${esc(o.b)}</p>` : ''}</div>`).join('') : '<div class="dt-alt">Bu ilde listede olay yok.</div>'); return;
    }
    const h = hedef(), r = S.sonuc; if (!h) return; const son = S.i + 1 >= S.sorular.length, alt = r ? `<div class="dt-puan" style="color:${r.puan >= 100 ? '#2ecc71' : (r.puan ? '#ffcc33' : '#ff6b5b')}">+${r.puan} puan</div><button class="dt-b yesil" data-a="sonraki">${son ? 'Sonucu gör' : 'Sonraki'}</button>` : '';
    if (S.mod === 'olay') {
      const o = h.o; let t = `<div class="tr-sor">Bu olay hangi ilde oldu?</div><div class="tr-ad">${esc(o.ad)}</div><div class="tr-tar">${esc(o.tarih)}</div>`;
      if (!r) { e.innerHTML = t + '<div class="dt-alt" style="text-align:left">Haritada iline dokun</div>'; return; }
      const dil = ilAd(o.il), [bas, renk] = { dogru: ['Doğru: ' + dil, '#2ecc71'], komsu: ['Komşu ile dokundun', '#ffcc33'], yanlis: ['Doğrusu ' + dil, '#ff6b5b'] }[r.durum];
      t += `<div class="tr-son" style="color:${renk}">${esc(bas)}</div>` + satir('Yer', o.yer === dil ? o.yer : o.yer + ', ' + dil) + (o.b ? satir('Kısaca', o.b) : '') + (r.ok ? '' : satir('Senin seçimin', ilAd(r.sec)));
      e.innerHTML = t + alt;
    } else {
      const sirali = r ? h.sira : [0, 1, 2, 3];
      e.innerHTML = `<div class="tr-sor" style="color:#d9785b">${r ? 'Zaman yolu' : 'Eskiden yeniye sırayla dokunun'}</div><div class="tr-alt" style="text-align:left">${esc(h.konu)}</div>` + sirali.map(i => {
        const o = h.liste[i], gorun = S.secilen.includes(i), cls = gorun ? 'tr-z ok' : (i === S.yanlis ? 'tr-z hata' : 'tr-z');
        return `<button class="${cls}" ${!r && !gorun ? `data-a="zaman" data-i="${i}"` : 'disabled'}><i>${gorun ? S.secilen.indexOf(i) + 1 : ''}</i><span><b>${esc(o.ad)}</b><small class="${gorun ? 'gor' : ''}">${esc(gorun ? o.tarih + ' · ' + ilAd(o.il) : ilAd(o.il))}</small>${r && o.b ? `<em>${esc(o.b)}</em>` : ''}</span></button>`;
      }).join('') + (!r && S.mesaj ? `<div class="tr-msg">${esc(S.mesaj)}</div>` : '') + alt;
    }
    const sb_ = e.querySelector('.dt-b.yesil'); sb_ && sb_.scrollIntoView && sb_.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }
  function ciz() {
    if (!K.kok) return; const k = kayit.oku();
    if (S.ek === 'menu') {
      const en = k.en || {}; const enler = Object.entries(en).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([a, p]) => { const [m, d, n] = a.split('|'); return `<div><span>${esc(m)} · ${esc(d)} · ${n} soru</span><b>${p}</b></div>`; }).join('');
      K.kok.innerHTML = `<div class="dt"><div class="dt-bas">${SIMGE('#ffcc33', '#ffcc33', 'tr-bas')}<h2>Tarih Haritası</h2><p>Tarihî olayların gerçekleştiği illeri haritada bul</p></div>`
        + Object.entries(MODLAR).map(([m, [ad, ac, r]]) => `<button class="dt-mod" style="--r:${r}" data-a="basla" data-m="${m}"><i>${IKON[m]}</i><span><b>${ad}</b><small>${ac}</small></span><u><ok-r></ok-r></u></button>`).join('')
        + `<div class="dt-ayar tr-ayar">${[['Dönem', DONEM[S.donem], 'donem'], ['Soru', S.adet, 'adet'], ['Ses', S.ses ? 'Açık' : 'Kapalı', 'ses']].map(([a, v, t]) => `<button data-a="ayar" data-t="${t}"><small>${a}</small><b>${v} <ok-r class=t></ok-r></b></button>`).join('')}</div>`
        + `<div class="dt-en"><h4>En iyi puanlarım</h4>${enler || '<small>Henüz tur oynanmadı.</small>'}<small>Puanlar yalnız bu telefonda saklanır. Olay Yeri: doğru il 100, komşu il 50 puan. Zaman Yolculuğu: ilk denemede doğru sıra 100 puan. ${V.O.length} olay. Harita: ${esc(V.kaynak)}</small></div></div>`;
    } else if (S.ek === 'bitti') {
      const n = S.sorular.length || 1, yorum = S.puan >= 80 * n ? 'Harika bir tur!' : (S.puan >= 50 * n ? 'İyi gidiyorsun, bir tur daha?' : 'Çalışma Modu ile olaylara göz atıp tekrar dene.');
      K.kok.innerHTML = `<div class="dt dt-son">${K.dis ? GZ('menu') : ''}${SIMGE('#ffcc33', '#ffcc33', 'tr-bas')}<h2>Tur bitti</h2><div class="dt-buyuk">${S.puan} / ${100 * n} puan</div><div class="tr-dogru">${S.dogru} / ${n} soruda tam puan</div>${S.yeniRekor ? '<div class="dt-rekor">Yeni en iyi puan</div>' : `<div class="dt-alt">En iyi puanın: ${S.eski}</div>`}<p>${yorum}</p><button class="dt-b yesil" data-a="basla" data-m="${S.mod}">Tekrar oyna</button><button class="dt-b" data-a="menu">Menü</button></div>`;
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
.tr-bas{width:72px;height:72px;display:block;margin:0 auto}.tr-ayar{grid-template-columns:1fr 1fr 1fr}.tr-ayar button{flex-direction:column;align-items:flex-start;gap:4px}
.tr-sor{color:#22d3d3;font-weight:800;font-size:18px}.tr-ad{color:#fff;font-weight:800;font-size:22px;margin-top:8px;line-height:1.25}.tr-tar{color:#ffcc33;font-weight:800;font-size:17px;margin-top:6px}
.tr-son{font-weight:800;font-size:20px;margin-top:12px}.tr-et{color:#9fb3cc;font-size:13px;font-weight:700;margin-top:10px}.tr-d{color:#fff;font-size:15px;line-height:1.45;margin-top:2px}.tr-alt{text-align:center;color:#9fb3cc;font-size:14px;margin:4px 0 6px}
.tr-ol{border-top:1px solid #2a4468;padding:8px 0 2px;margin-top:8px}.tr-ol b{display:block;color:#fff;font-size:16px;margin-top:2px}.tr-ol p{margin:4px 0 0;color:#c9d6ea;font-size:14px;line-height:1.4}
.tr-z{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:#0d1726;border:1.5px solid #2a4468;border-radius:14px;padding:10px 12px;margin-top:8px;color:#fff;cursor:pointer;font:inherit}.tr-z.ok{border:2.5px solid #2ecc71;cursor:default}.tr-z.hata{border:2.5px solid #ff6b5b}.tr-z:disabled{opacity:1}
.tr-z i{flex:none;width:28px;height:28px;border-radius:50%;border:2px solid #d9785b;display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:800;color:#0d1726;box-sizing:border-box}.tr-z.ok i{background:#ffcc33}
.tr-z span{flex:1;display:flex;flex-direction:column;gap:2px}.tr-z b{font-size:15px}.tr-z small{color:#9fb3cc;font-size:13px}.tr-z small.gor{color:#ffcc33;font-weight:700}.tr-z em{font-style:normal;color:#c9d6ea;font-size:13px;line-height:1.35}
.tr-msg{color:#ff6b5b;font-weight:800;margin-top:10px}.tr-dogru{color:#2ecc71;font-weight:700;margin:6px 0}`;
  const GZ = a => `<button data-a="${a}" data-geri data-dis style="display:none" aria-hidden="true" tabindex="-1"></button>`;   // tek Geri — sayfanın üstündeki Geri bu gizli düğmeye basar (bir üst ekran)
  function stil() { if (document.getElementById('trStil')) return; const s = document.createElement('style'); s.id = 'trStil'; s.textContent = CSS; document.head.appendChild(s); }
  function tik(e) {
    const b = e.target.closest('[data-a]'); if (!b || !K.kok.contains(b)) return; const a = b.dataset.a;
    if (a === 'basla') basla(b.dataset.m); else if (a === 'menu') { S.ek = 'menu'; ciz(); }
    else if (a === 'ayar') { const t = b.dataset.t; if (t === 'donem') S.donem = (S.donem + 1) % 4; else if (t === 'adet') S.adet = { 5: 10, 10: 15, 15: 5 }[S.adet] || 10; else S.ses = !S.ses; ayarKaydet(); ciz(); }
    else if (a === 'sonraki') sonraki(); else if (a === 'zaman') zamanSec(+b.dataset.i);
    else if (a === 'z') { const k = +b.dataset.k; if (!k) { S.zm = 1; S.zc = null; harita(); } else { const g = gorus(); yakin(k, g.w / 2, g.h / 2); } }
  }
  window.UmalTarih = {
    async ac(o) {
      K.kok = o.kok; K.geri = o.geri || null; K.dis = !!o.dis; stil(); K.kok.innerHTML = '<div class="dt"><div class="dt-alt">Yükleniyor…</div></div>';
      try { await yukle(); } catch (e) { K.kok.innerHTML = '<div class="kart">Tarih Haritası yüklenemedi; bağlantınızı kontrol edin.</div>'; return; }
      S = yeniDurum(); K.kok.onclick = tik; ciz();
    },
    kapat() { if (K.kok) { K.kok.onclick = null; K.kok.innerHTML = ''; } cv = cx = null; },
    _test: { yukle: () => yukle(), V: () => V, dokun: (x, y) => dokun(x, y), S: () => S, merkez: k => mrk(gorus(), k), turlar: (n) => turlar(olaylar(), n) }
  };
})();
