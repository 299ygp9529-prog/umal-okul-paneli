/* Konum Avı (telefon/panel, 24 Aralık 2026): Yer Avı · Çalışma Modu. Tahtadaki Konum Avı'nın aynısı.
   Harita oyun/turkiye.json (Türkiye Turu ile aynı; © OpenStreetMap katkıcıları), yerler oyun/konum.json (30 yer, Atlas çizgi dilinde çizim).
   Puan: 10 km içi 100, 300 km ve ötesi 0. Puan kaydı yalnız bu cihazda (localStorage). Kullanım: UmalKonum.ac({ kok, geri, dis }) ; UmalKonum.kapat() */
(function () {
  const BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^/]*$/, '') : 'oyun/';
  const BOLGE = ['Tümü', 'Marmara', 'Ege', 'Akdeniz', 'İç Anadolu', 'Karadeniz', 'Doğu Anadolu', 'Güneydoğu Anadolu'];
  const RENK = { 'Marmara': '#5b8fd1', 'Ege': '#3fb5a8', 'Akdeniz': '#d97aa6', 'İç Anadolu': '#b89c6a', 'Karadeniz': '#4fae6f', 'Doğu Anadolu': '#9a7fd6', 'Güneydoğu Anadolu': '#d9785b' };
  const KX = 0.78;   // boylam daralması (cos 39°), tahtadaki gibi
  const MODLAR = { av: ['Yer Avı', 'Yerin çizimi gösterilir, haritada yerine dokunursun.', '#22d3d3'], calis: ['Çalışma Modu', 'Haritadaki işaretlere dokun, yerin çizimi ve ili açılır.', '#ffcc33'] };
  let V = null, yukleniyor = null, K = {}, S = null, cv = null, cx = null, raf = 0;
  const kayit = { oku() { try { return JSON.parse(localStorage.getItem('umalKonum') || '{}'); } catch (e) { return {}; } }, yaz(o) { try { localStorage.setItem('umalKonum', JSON.stringify(o)); } catch (e) {} } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function yukle() {
    if (V) return Promise.resolve(V);
    return yukleniyor || (yukleniyor = Promise.all([fetch(BASE + 'turkiye.json?v=20261214').then(r => r.json()), fetch(BASE + 'konum.json?v=20261224').then(r => r.json())]).then(([d, k]) => {
      const U = [];
      for (const u of d.u) {
        u.polys = u.p.map(r => { const a = []; for (let i = 0; i < r.length - 1; i += 2) a.push([r[i] / 100 * KX, r[i + 1] / 100]); return a; });
        u.path = new Path2D(); u.bb = [];
        for (const a of u.polys) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; a.forEach((q, i) => { i ? u.path.lineTo(q[0], q[1]) : u.path.moveTo(q[0], q[1]); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }); u.path.closePath(); u.bb.push([x0, y0, x1, y1]); }
        U.push(u);
      }
      const G = {}; for (const b of BOLGE) { const L = U.filter(u => b === 'Tümü' || u.b === b); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; L.forEach(u => u.bb.forEach(q => { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[2]); y1 = Math.max(y1, q[3]); })); const p = (x1 - x0) * 0.04; G[b] = [x0 - p, y0 - p, x1 + p, y1 + p]; }
      const ilB = Object.fromEntries(U.map(u => [u.ad, u.b])); const Y = (k.y || []).map(y => Object.assign({}, y, { b: ilB[y.il] || '' }));
      V = { U, G, Y, kaynak: d.harita_kaynak || '' }; return V;
    }));
  }
  /* ---- çizimler (tahtadaki yol dili: M L H V C Z O, '*' dolgulu) ---- */
  function simgeSvg(yollar) {
    const el = [];
    for (let s of yollar) {
      const dolu = s[0] === '*'; s = s.replace(/^\*/, ''); const f = dolu ? 'fill="#ffffff" fill-opacity=".22"' : 'fill="none"';
      const dairel = s.match(/O\s*-?[\d.]+\s+-?[\d.]+\s+-?[\d.]+/g) || []; const rest = s.replace(/O\s*-?[\d.]+\s+-?[\d.]+\s+-?[\d.]+/g, '').trim();
      if (rest) el.push(`<path d="${rest}" ${f}/>`);
      dairel.forEach(o => { const [x, y, r] = o.slice(1).trim().split(/\s+/); el.push(`<circle cx="${x}" cy="${y}" r="${r}" ${f}/>`); });
    }
    return `<svg viewBox="0 0 100 100" class="ka-sim"><g stroke="#ffe9a8" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${el.join('')}</g></svg>`;
  }
  const IGNE = (renk, delik, cls) => `<svg viewBox="0 0 48 64" class="${cls || ''}"><path d="M24 62C14 50 6 40 6 26A18 18 0 0 1 42 26C42 40 34 50 24 62Z" fill="${renk}" stroke="#0d1726" stroke-width="2"/><circle cx="24" cy="25" r="7" fill="${delik}"/></svg>`;
  const IKON = { av: IGNE('#0d1726', '#22d3d3'), calis: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#0d1726" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M10 14h12v22H10zM26 14h12v22H26z"/></g></svg>' };
  /* ---- ses ---- */
  let ac = null;
  function bip(tur) {
    if (!S || !S.ses) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const t0 = ac.currentTime; (tur ? [523, 659, 784] : [220, 165]).forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; o.connect(g); g.connect(ac.destination); const a = t0 + i * (tur ? .12 : .2); g.gain.setValueAtTime(.18, a); g.gain.exponentialRampToValueAtTime(.001, a + (tur ? .2 : .3)); o.start(a); o.stop(a + .32); }); } catch (e) {}
  }
  /* ---- durum ---- */
  function yeniDurum() { const k = kayit.oku(); return Object.assign({ ek: 'menu', mod: null, bolge: 0, adet: 10, ses: true, zm: 1, zc: null, sorular: [], i: 0, puan: 0, sonuc: null, sec: null }, k.ayar || {}, { ek: 'menu', zm: 1, zc: null }); }
  function ayarKaydet() { const k = kayit.oku(); k.ayar = { bolge: S.bolge, adet: S.adet, ses: S.ses }; kayit.yaz(k); }
  const yerler = () => V.Y.filter(y => S.bolge === 0 || y.b === BOLGE[S.bolge]);
  function karistir(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function km(la1, lo1, la2, lo2) { const r = Math.PI / 180, f1 = la1 * r, f2 = la2 * r, df = f2 - f1, dl = (lo2 - lo1) * r; const h = Math.sin(df / 2) ** 2 + Math.cos(f1) * Math.cos(f2) * Math.sin(dl / 2) ** 2; return 2 * 6371 * Math.asin(Math.sqrt(h)); }
  const puanla = d => d <= 10 ? 100 : Math.max(0, Math.round(100 * (1 - (d - 10) / 290)));
  function basla(mod) {
    S.mod = mod; S.ek = 'oyun'; S.sonuc = null; S.sec = null; S.zm = 1; S.zc = null;
    if (mod === 'calis') S.sorular = []; else { S.sorular = karistir(yerler().slice()).slice(0, S.adet); S.i = 0; S.puan = 0; if (!S.sorular.length) { S.ek = 'menu'; ciz(); return; } }
    ciz();
  }
  const hedef = () => S.sorular[S.i] || null;
  function sonraki() { S.i++; if (S.i >= S.sorular.length) bitir(); else { S.sonuc = null; ciz(); } }
  function bitir() {
    S.ek = 'bitti'; const k = kayit.oku(); k.en = k.en || {}; const a = BOLGE[S.bolge] + '|' + S.adet; const eski = k.en[a] || 0; S.yeniRekor = S.puan > eski;
    if (S.yeniRekor) k.en[a] = S.puan; k.tur = (k.tur || 0) + 1; kayit.yaz(k); S.eski = eski; if (S.puan >= 50 * S.sorular.length) bip(true); ciz();
  }
  /* ---- harita ---- */
  function gorus() {
    const [lo0, la0, lo1, la1] = V.G[BOLGE[S.bolge]], w = cv.clientWidth, h = cv.clientHeight, s0 = Math.min(w / (lo1 - lo0), h / (la1 - la0)), s = s0 * S.zm;
    const [cl, ca] = S.zc || [(lo0 + lo1) / 2, (la0 + la1) / 2]; return { s, ox: w / 2 - cl * s, oy: h / 2 + ca * s, w, h, cl, ca };
  }
  const ekran = (g, y) => [g.ox + y.lon * KX * g.s, g.oy - y.lat * g.s];
  function igne(x, y, renk, r) {
    cx.beginPath(); cx.moveTo(x, y); cx.bezierCurveTo(x - r * 1.1, y - r * 1.3, x - r, y - r * 2.6, x, y - r * 2.6); cx.bezierCurveTo(x + r, y - r * 2.6, x + r * 1.1, y - r * 1.3, x, y);
    cx.fillStyle = renk; cx.strokeStyle = '#0d1726'; cx.lineWidth = 2; cx.fill(); cx.stroke(); cx.beginPath(); cx.fillStyle = '#0d1726'; cx.arc(x, y - r * 1.75, r * .38, 0, 7); cx.fill();
  }
  function haritaCiz() {
    raf = 0; if (!cv || S.ek !== 'oyun') return; const d = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    const g = gorus(); cx.setTransform(d, 0, 0, d, 0, 0); { const gr = cx.createRadialGradient(W / 2, H * .45, 10, W / 2, H * .45, Math.max(W, H) * .75); gr.addColorStop(0, '#16456e'); gr.addColorStop(.6, '#0c2d4f'); gr.addColorStop(1, '#06182d'); cx.fillStyle = gr; cx.fillRect(0, 0, W, H); }
    cx.save(); cx.translate(g.ox, g.oy); cx.scale(g.s, -g.s); cx.lineWidth = 1 / g.s; cx.lineJoin = 'round';
    const b = BOLGE[S.bolge], bolgede = u => b === 'Tümü' || u.b === b;
    cx.save(); cx.translate(0, -4 / g.s); cx.fillStyle = 'rgba(0,0,0,.22)'; for (const u of V.U) if (bolgede(u)) cx.fill(u.path); cx.restore();
    cx.strokeStyle = 'rgba(220,235,250,.7)'; for (const u of V.U) { if (!bolgede(u)) continue; cx.fillStyle = RENK[u.b]; cx.fill(u.path); cx.stroke(u.path); }
    cx.restore();
    const h = hedef(), r = S.sonuc;
    if (S.mod === 'calis') { for (const y of yerler()) if (y !== S.sec) { const [x, yy] = ekran(g, y); igne(x, yy, '#22d3d3', 8); } if (S.sec) { const [x, yy] = ekran(g, S.sec); igne(x, yy, '#ffcc33', 13); } }
    else if (r && h) {
      const [ax, ay] = ekran(g, { lon: r.lon, lat: r.lat }), [bx, by] = ekran(g, h);
      cx.setLineDash([8, 7]); cx.strokeStyle = '#ffffff'; cx.lineWidth = 2.5; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(ax, ay); cx.lineTo(bx, by); cx.stroke(); cx.setLineDash([]);
      cx.beginPath(); cx.arc(ax, ay, 8, 0, 7); cx.fillStyle = '#ff6b5b'; cx.strokeStyle = '#0d1726'; cx.lineWidth = 2; cx.fill(); cx.stroke(); igne(bx, by, '#ffcc33', 13);
    }
  }
  const harita = () => { if (!raf) raf = requestAnimationFrame(haritaCiz); };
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
    const g = gorus();
    if (S.mod === 'calis') { let en = null, ed = 30; for (const q of yerler()) { const [px, py] = ekran(g, q); const d = Math.hypot(px - x, py - 10 - y); if (d < ed) { ed = d; en = q; } } S.sec = en; kart(); harita(); return; }
    const h = hedef(); if (!h || S.sonuc) return;
    const lon = (x - g.ox) / g.s / KX, lat = (g.oy - y) / g.s, d = km(lat, lon, h.lat, h.lon), pt = puanla(d);
    S.puan += pt; bip(pt >= 50); S.sonuc = { lon, lat, d, puan: pt }; ciz();
  }
  /* ---- ekranlar ---- */
  const cizim = y => `<div class="ka-ck">${simgeSvg(y.p)}</div>`;
  function kart() {
    const e = K.kok.querySelector('#dtKart'); if (!e) return;
    if (S.mod === 'calis') { const y = S.sec; e.innerHTML = y ? `<div class="dt-soru" style="font-size:24px">${esc(y.ad)}</div>${cizim(y)}<div class="ka-il">${esc(y.il)} · ${esc(y.ilce)}</div>` : '<div class="dt-alt">Haritadaki işaretlerden birine dokun: yerin çizimi ve ili açılır.</div>'; return; }
    const h = hedef(), r = S.sonuc; if (!h) return;
    if (!r) { e.innerHTML = `<div class="dt-soru" style="color:#22d3d3;font-size:24px">Bu yer nerede?</div>${cizim(h)}<div class="ka-ad">${esc(h.ad)}</div><div class="dt-alt">Haritada yerine dokun</div>`; return; }
    const son = S.i + 1 >= S.sorular.length, renk = r.puan >= 70 ? '#2ecc71' : (r.puan > 0 ? '#ffcc33' : '#ff6b5b');
    e.innerHTML = `<div class="dt-soru" style="color:${renk};font-size:24px">Uzaklık: ${Math.round(r.d)} km</div>${cizim(h)}<div class="ka-ad">${esc(h.ad)}</div><div class="ka-il">${esc(h.il)} · ${esc(h.ilce)}</div><div class="dt-puan" style="color:${r.puan ? '#2ecc71' : '#ff6b5b'}">+${r.puan} puan</div><button class="dt-b yesil" data-a="sonraki">${son ? 'Sonucu gör' : 'Sonraki'}</button>`;
    const sb_ = e.querySelector('.dt-b.yesil'); sb_ && sb_.scrollIntoView && sb_.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }
  function ciz() {
    if (!K.kok) return; const k = kayit.oku();
    if (S.ek === 'menu') {
      const en = k.en || {}; const enler = Object.entries(en).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([a, p]) => { const [b, n] = a.split('|'); return `<div><span>${esc(b)} · ${n} yer</span><b>${p}</b></div>`; }).join('');
      K.kok.innerHTML = `<div class="dt"><div class="dt-bas">${IGNE('#ffcc33', '#0d1726', 'ka-bas')}<h2>Konum Avı</h2><p>Çizimi gösterilen yeri Türkiye haritasında bul</p></div>`
        + Object.entries(MODLAR).map(([m, [ad, ac, r]]) => `<button class="dt-mod" style="--r:${r}" data-a="basla" data-m="${m}"><i>${IKON[m]}</i><span><b>${ad}</b><small>${ac}</small></span><u><ok-r></ok-r></u></button>`).join('')
        + `<div class="dt-ayar ka-ayar">${[['Bölge', BOLGE[S.bolge], 'bolge'], ['Soru', S.adet, 'adet'], ['Ses', S.ses ? 'Açık' : 'Kapalı', 'ses']].map(([a, v, t]) => `<button data-a="ayar" data-t="${t}"><small>${a}</small><b>${v} <ok-r class=t></ok-r></b></button>`).join('')}</div>`
        + `<div class="dt-en"><h4>En iyi puanlarım</h4>${enler || '<small>Henüz tur oynanmadı.</small>'}<small>Puanlar yalnız bu telefonda saklanır. Ne kadar yakına dokunursan o kadar puan: 10 km içi 100, 300 km ve ötesi 0. Harita: ${esc(V.kaynak)}</small></div></div>`;
    } else if (S.ek === 'bitti') {
      const n = S.sorular.length || 1, yorum = S.puan >= 80 * n ? 'Harika bir tur!' : (S.puan >= 50 * n ? 'İyi gidiyorsun, bir tur daha?' : 'Çalışma Modu ile yerlere göz atıp tekrar dene.');
      K.kok.innerHTML = `<div class="dt dt-son">${K.dis ? GZ('menu') : ''}${IGNE('#ffcc33', '#0d1726', 'ka-bas')}<h2>Tur bitti</h2><div class="dt-buyuk">${S.puan} / ${100 * n} puan</div>${S.yeniRekor ? '<div class="dt-rekor">Yeni en iyi puan</div>' : `<div class="dt-alt">En iyi puanın: ${S.eski}</div>`}<p>${yorum}</p><button class="dt-b yesil" data-a="basla" data-m="${S.mod}">Tekrar oyna</button><button class="dt-b" data-a="menu">Menü</button></div>`;
    } else {
      const ust = S.mod === 'calis' ? '' : `<span>Soru ${Math.min(S.i + 1, S.sorular.length)}/${S.sorular.length}</span><span class="dt-pt">Puan ${S.puan}</span>`;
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
@media(min-width:1101px){.dt.dt-oyun{max-width:none;display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:0 16px;align-items:stretch}.dt-oyun .dt-ust{grid-column:1/-1}.dt-oyun .dt-hrt{grid-column:1}.dt-oyun .dt-kart{grid-column:2;margin-top:0;display:flex;flex-direction:column}.dt-oyun .dt-kart .dt-b.yesil{margin-top:auto}.dt-oyun .dt-kart .dt-aranan{margin-bottom:12px}}
.ka-bas{width:60px;height:80px}.ka-ck{width:180px;height:180px;margin:12px auto 0;background:#0d1726;border:1px solid #2a4468;border-radius:16px;padding:18px;box-sizing:border-box}.ka-sim{width:100%;height:100%}.ka-ad{text-align:center;font-size:22px;font-weight:800;margin-top:10px}.ka-il{text-align:center;color:#ffcc33;font-weight:700;margin-top:6px}.ka-ayar{grid-template-columns:1fr 1fr 1fr}.ka-ayar button{flex-direction:column;align-items:flex-start;gap:4px}`;
  const GZ = a => `<button data-a="${a}" data-geri data-dis style="display:none" aria-hidden="true" tabindex="-1"></button>`;   // tek Geri — sayfanın üstündeki Geri bu gizli düğmeye basar (bir üst ekran)
  function stil() { if (document.getElementById('kaStil')) return; const s = document.createElement('style'); s.id = 'kaStil'; s.textContent = CSS; document.head.appendChild(s); }
  function tik(e) {
    const b = e.target.closest('[data-a]'); if (!b || !K.kok.contains(b)) return; const a = b.dataset.a;
    if (a === 'basla') basla(b.dataset.m); else if (a === 'menu') { S.ek = 'menu'; ciz(); }
    else if (a === 'ayar') { const t = b.dataset.t; if (t === 'bolge') S.bolge = (S.bolge + 1) % BOLGE.length; else if (t === 'adet') S.adet = { 5: 10, 10: 15, 15: 20, 20: 5 }[S.adet]; else S.ses = !S.ses; ayarKaydet(); ciz(); }
    else if (a === 'sonraki') sonraki();
    else if (a === 'z') { const k = +b.dataset.k; if (!k) { S.zm = 1; S.zc = null; harita(); } else { const g = gorus(); yakin(k, g.w / 2, g.h / 2); } }
  }
  window.UmalKonum = {
    async ac(o) {
      K.kok = o.kok; K.geri = o.geri || null; K.dis = !!o.dis; stil(); K.kok.innerHTML = '<div class="dt"><div class="dt-alt">Yükleniyor…</div></div>';
      try { await yukle(); } catch (e) { K.kok.innerHTML = '<div class="kart">Konum Avı yüklenemedi; bağlantınızı kontrol edin.</div>'; return; }
      S = yeniDurum(); K.kok.onclick = tik; ciz();
    },
    kapat() { if (K.kok) { K.kok.onclick = null; K.kok.innerHTML = ''; } cv = cx = null; },
    _test: { yukle: () => yukle(), V: () => V, dokun: (x, y) => dokun(x, y), S: () => S }
  };
})();
