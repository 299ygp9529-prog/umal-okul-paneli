/* Atlas'la Ben (telefon/panel, 19 Aralık 2026): Atlas'ın başı labirentte bilgi noktalarını toplar, Hata robotlarından kaçar.
   Tahtadaki Atlas'la Ben'in aynısı (aynı iki harita, hız ve robot davranışı). Altta dört ok düğmesi; parmakla kaydırmak ve klavye okları da yön verir.
   Puan kaydı yalnız bu cihazda (localStorage). Kullanım: UmalLabirent.ac({ kok, geri }) ; UmalLabirent.kapat() */
(function () {
  const BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^/]*$/, '') : 'oyun/';
  const HARITA = [['#########################', '#o....#...........#....o#', '#.##.##.####.####.##.##.#', '#.......................#', '#.##.#.#####.#####.#.##.#', '#....#.....   .....#....#', '####.#.##.#####.##.#.####', '####.#.#         #.#.####', '####.#.#.###.###.#.#.####', '#.......................#', '#.##.##.####.####.##.##.#', '#o...#.............#...o#', '#########################'],
    ['#########################', '#o.....#.........#.....o#', '#.####.#.###.###.#.####.#', '#.......................#', '#.##.####.##.##.####.##.#', '#....#.....   .....#....#', '####.#.#.#######.#.#.####', '####.#.#         #.#.####', '####.#.#.#######.#.#.####', '#.......................#', '#.####.#.###.###.#.####.#', '#o.....#.........#.....o#', '#########################']];
  const DEN = [[11, 5], [12, 5], [13, 5]], BASLA = [12, 9], YON = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const GOZ = [[248, 260], [384, 260]], GRX = 30, GRY = 40;   // tahtadaki göz yerleri (585 × 460 görsel)
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const K = { kok: null, geri: null, d: null, af: 0, son: 0, birik: 0, rekor: 0, kafa: null, t0: 0 };
  try { K.rekor = +localStorage.getItem('umalLabirentRekor') || 0; } catch (e) {}
  function dunya(h = 0, puan = 0, can = 3, hiz = 1) {
    const z = HARITA[h % HARITA.length].map(r => r.split('')), d = { harita: h % HARITA.length, no: h, hiz, puan, can, z, w: z[0].length, h: z.length, bitti: false, kaybet: false, bekle: 1, korku: 0, sure: 0 };
    d.nokta = z.reduce((a, r) => a + r.filter(c => c === '.' || c === 'o').length, 0); dok(d); return d;
  }
  function dok(d) { d.oy = { tx: BASLA[0], ty: BASLA[1], dx: 0, dy: 0, prog: 0, ist: [0, 0] }; d.rk = DEN.map(([x, y], i) => ({ tx: x, ty: y, dx: 0, dy: 0, prog: 0, korku: false, ev: [x, y], no: i })); }
  const acik = (d, x, y) => x >= 0 && x < d.w && y >= 0 && y < d.h && d.z[y][x] !== '#';
  const konum = e => [e.tx + e.dx * e.prog, e.ty + e.dy * e.prog];
  function ilerle(d, e, v, karar) {
    let kalan = v;
    while (kalan > 1e-9) {
      if (e.prog <= 1e-9) { e.prog = 0; karar(d, e); if ((!e.dx && !e.dy) || !acik(d, e.tx + e.dx, e.ty + e.dy)) { e.dx = e.dy = 0; return; } }
      const s = Math.min(kalan, 1 - e.prog); e.prog += s; kalan -= s;
      if (e.prog >= 1 - 1e-9) { e.tx += e.dx; e.ty += e.dy; e.prog = 0; vardi(d, e); }
    }
  }
  function vardi(d, e) {
    if (e !== d.oy) return; const c = d.z[e.ty][e.tx];
    if (c === '.') { d.z[e.ty][e.tx] = ' '; d.puan += 10; d.nokta--; }
    else if (c === 'o') { d.z[e.ty][e.tx] = ' '; d.puan += 50; d.nokta--; d.korku = 6;
      d.rk.forEach(r => { if (r.prog > 0) { r.tx += r.dx; r.ty += r.dy; r.dx = -r.dx; r.dy = -r.dy; r.prog = 0; } r.korku = true; }); }
    if (d.nokta <= 0) d.bitti = true;
  }
  function oyuncuKarar(d, e) { const [ix, iy] = e.ist; if ((ix || iy) && acik(d, e.tx + ix, e.ty + iy)) { e.dx = ix; e.dy = iy; } else if (!acik(d, e.tx + e.dx, e.ty + e.dy)) e.dx = e.dy = 0; }
  function rakipKarar(d, e) {
    let sec = YON.filter(([a, b]) => acik(d, e.tx + a, e.ty + b) && !(a === -e.dx && b === -e.dy)); if (!sec.length) sec = YON.filter(([a, b]) => acik(d, e.tx + a, e.ty + b));
    let px = d.oy.tx, py = d.oy.ty; if (e.no === 1) { px += 3 * d.oy.dx; py += 3 * d.oy.dy; } if (e.no === 2 && Math.random() < 0.45) { px = Math.floor(Math.random() * d.w); py = Math.floor(Math.random() * d.h); }
    const uz = ([a, b]) => (e.tx + a - px) ** 2 + (e.ty + b - py) ** 2; sec.sort((p, q) => e.korku ? uz(q) - uz(p) : uz(p) - uz(q));
    const s = sec.length === 1 || Math.random() > 0.08 ? sec[0] : sec[Math.floor(Math.random() * sec.length)]; e.dx = s[0]; e.dy = s[1];
  }
  function adim(d, dt) {
    if (d.bitti || d.kaybet) return; if (d.bekle > 0) { d.bekle -= dt; return; }
    d.sure += dt; d.korku = Math.max(0, d.korku - dt); if (d.korku <= 0) d.rk.forEach(r => { r.korku = false; });
    const o = d.oy, [ix, iy] = o.ist;
    if (o.prog > 0 && ix === -o.dx && iy === -o.dy && (ix || iy)) { o.tx += o.dx; o.ty += o.dy; o.dx = ix; o.dy = iy; o.prog = 1 - o.prog; }
    ilerle(d, o, 5.2 * d.hiz * dt, oyuncuKarar);
    d.rk.forEach(r => { if (d.sure < 1.5 * r.no) return; ilerle(d, r, (r.korku ? 3 : 4.3 + 0.15 * r.no) * d.hiz * dt, rakipKarar); });
    const [ox, oy] = konum(o);
    for (const r of d.rk) { const [rx, ry] = konum(r); if ((rx - ox) ** 2 + (ry - oy) ** 2 < 0.45) {
      if (r.korku) { [r.tx, r.ty] = r.ev; r.dx = r.dy = 0; r.prog = 0; r.korku = false; d.puan += 200; }
      else { d.can--; if (d.can <= 0) d.kaybet = true; else { dok(d); d.bekle = 1.3; } return; } } }
  }
  const OK = { sol: 'M14.5 5.5 8 12l6.5 6.5', sag: 'M9.5 5.5 16 12l-6.5 6.5', yukari: 'M5.5 14.5 12 8l6.5 6.5', asagi: 'M5.5 9.5 12 16l6.5-6.5' }, YONLER = { sol: [-1, 0], sag: [1, 0], yukari: [0, -1], asagi: [0, 1] };
  const okBtn = ad => `<button data-lb="${ad}" aria-label="${ad}"><svg viewBox="0 0 24 24"><path d="${OK[ad]}"/></svg></button>`;
  function ciz() {
    const d = K.d;
    K.kok.innerHTML = `<div class="lb"><div class="lb-ust"><span id="lbBil"></span></div><div class="lb-alan"><canvas id="lbCv"></canvas><div class="lb-son" id="lbSon" hidden></div></div>
      <div class="lb-tus"><span></span>${okBtn('yukari')}<span></span>${okBtn('sol')}${okBtn('asagi')}${okBtn('sag')}</div>
      <div class="lb-not">Bütün bilgi noktalarını topla. Sarı odak noktası robotları bir süre korkutur; o sırada yakalarsan 200 puan.</div>
      <div class="lb-alt"><button class="lb-b" data-lb="bastan">Baştan başla</button></div></div>`;
    jest(); bilgi(); K.son = performance.now(); K.birik = 0; cancelAnimationFrame(K.af); K.af = requestAnimationFrame(kare);
  }
  function bilgi() { const d = K.d, b = K.kok && K.kok.querySelector('#lbBil'); if (b) b.textContent = `Puan ${d.puan} · Can ${d.can} · Bölüm ${d.no + 1} · En yüksek ${Math.max(K.rekor, d.puan)}`; }
  function kare(t) {
    if (!K.d || !K.kok) return; const d = K.d; K.birik = Math.min(0.25, K.birik + (t - K.son) / 1000); K.son = t;
    const once = [d.puan, d.can]; while (K.birik >= 1 / 60) { adim(d, 1 / 60); K.birik -= 1 / 60; }
    if (once[0] !== d.puan || once[1] !== d.can) bilgi(); boya(t);
    if (d.bitti || d.kaybet) return bitis();
    K.af = requestAnimationFrame(kare);
  }
  function bitis() {
    const d = K.d; if (d.puan > K.rekor) { K.rekor = d.puan; try { localStorage.setItem('umalLabirentRekor', String(d.puan)); } catch (e) {} } bilgi();
    const s = K.kok.querySelector('#lbSon'); if (!s) return; s.hidden = false;
    s.innerHTML = d.bitti ? `<b>Bölüm tamam</b><span>Puan ${d.puan}</span><button class="lb-b ana" data-lb="sonraki">Sonraki bölüm</button>` : `<b>Oyun bitti</b><span>Puan ${d.puan} · En yüksek ${K.rekor}</span><button class="lb-b ana" data-lb="bastan">Yeniden oyna</button>`;
  }
  function boya(t) {
    const cv = K.kok.querySelector('#lbCv'), d = K.d; if (!cv) return; const c = cv.getContext && cv.getContext('2d'); if (!c) return;
    const W = cv.clientWidth || 340, k = W / d.w, H = Math.round(k * d.h), dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.height = H + 'px'; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#0d1726'; c.fillRect(0, 0, W, H); const sn = t / 1000;
    const yk = (x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); c.fill(); };
    for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) { const z = d.z[y][x], X = x * k, Y = y * k;
      if (z === '#') { c.fillStyle = '#233a5e'; yk(X + k * .06, Y + k * .06, k * .88, k * .88, k * .18); c.fillStyle = '#2f4e7e'; yk(X + k * .12, Y + k * .12, k * .76, k * .16, k * .08); }
      else if (z === '.') { c.fillStyle = '#7ff0ff'; c.beginPath(); c.arc(X + k / 2, Y + k / 2, k * .09, 0, 7); c.fill(); }
      else if (z === 'o') { const u = .26 + .05 * Math.sin(sn * 6); c.fillStyle = 'rgba(255,204,51,.28)'; c.beginPath(); c.arc(X + k / 2, Y + k / 2, k * (u + .1), 0, 7); c.fill(); c.fillStyle = '#ffcc33'; c.beginPath(); c.arc(X + k / 2, Y + k / 2, k * u, 0, 7); c.fill(); } }
    d.rk.forEach(r => { const [x, y] = konum(r), cx = (x + .5) * k, cy = (y + .5) * k, a = k * .4, son = r.korku && d.korku < 1.8 && Math.floor(sn * 8) % 2 === 0;
      c.fillStyle = son ? '#f5f7ff' : r.korku ? '#3b6bd6' : ['#f472b6', '#fb923c', '#a3e635'][r.no % 3]; c.strokeStyle = '#0a1220'; c.lineWidth = Math.max(1.5, k * .05);
      c.beginPath(); c.roundRect ? c.roundRect(cx - a, cy - a * .85, 2 * a, 1.8 * a, a * .45) : c.rect(cx - a, cy - a * .85, 2 * a, 1.8 * a); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(cx, cy - a * .85); c.lineTo(cx, cy - a * 1.25); c.stroke(); c.beginPath(); c.arc(cx, cy - a * 1.3, a * .14, 0, 7); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(cx, cy - a * .1, a * .55, a * .45, 0, 0, 7); c.fill();
      const px = (r.korku ? -r.dx : r.dx) * a * .14, py = (r.korku ? -r.dy : r.dy) * a * .12; c.fillStyle = '#0a1220'; c.beginPath(); c.arc(cx + px, cy - a * .1 + py, a * .22, 0, 7); c.fill();
      if (!r.korku) c.fillRect(cx - a * .45, cy + a * .55, a * .9, a * .12); });
    const o = d.oy, [x, y] = konum(o), boy = k * .98, en = boy * 585 / 460, kx = (x + .5) * k - en / 2, ky = (y + .5) * k - boy / 2, s = en / 585;
    if (!(d.bekle > 0 && Math.floor(sn * 6) % 2 === 0) && K.kafa && K.kafa.complete) { c.drawImage(K.kafa, kx, ky, en, boy);
      const [ex, ey] = (o.dx || o.dy) ? [o.dx, o.dy] : o.ist;
      GOZ.forEach(([gx, gy]) => [[10, .18], [5, .3], [0, 1]].forEach(([kal, op]) => { c.fillStyle = `rgba(127,240,255,${op})`; c.beginPath(); c.ellipse(kx + (gx + ex * 16) * s, ky + (gy + ey * 16) * s, (GRX + kal) * s, (GRY + kal) * s, 0, 0, 7); c.fill(); })); }
  }
  function yon(ad) { if (K.d && YONLER[ad]) K.d.oy.ist = YONLER[ad].slice(); }
  function jest() {
    const cv = K.kok.querySelector('#lbCv'); let b = null;
    cv.addEventListener('pointerdown', e => { b = [e.clientX, e.clientY]; });
    cv.addEventListener('pointerup', e => { if (!b) return; const dx = e.clientX - b[0], dy = e.clientY - b[1]; b = null; if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return; yon(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'sag' : 'sol') : (dy > 0 ? 'asagi' : 'yukari')); });
  }
  function tus(e) { const m = { ArrowLeft: 'sol', ArrowRight: 'sag', ArrowUp: 'yukari', ArrowDown: 'asagi' }[e.key]; if (m && K.kok && K.kok.querySelector('#lbCv')) { e.preventDefault(); yon(m); } }
  function tik(e) {
    const b = e.target.closest('[data-lb]'); if (!b || !K.kok.contains(b)) return; const a = b.dataset.lb;
    if (YONLER[a]) return yon(a);
    if (a === 'bastan') { K.d = dunya(0); ciz(); } else if (a === 'sonraki') { const d = K.d; K.d = dunya(d.no + 1, d.puan, d.can, d.hiz * 1.07); ciz(); }
  }
  const CSS = `.lb{max-width:640px;margin:0 auto;color:#fff}.lb-ust{text-align:center;font-weight:800;font-size:14px;color:#f2f7ff;margin:2px 0 10px;font-variant-numeric:tabular-nums}
.lb-alan{position:relative;border-radius:14px;overflow:hidden;border:1px solid #24395a;touch-action:none;user-select:none;-webkit-user-select:none}.lb-alan canvas{display:block;width:100%}
.lb-son{position:absolute;inset:0;background:rgba(5,9,18,.82);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px}.lb-son b{font-size:24px;color:#7ff6ff}.lb-son span{color:#f2f7ff}
.lb-tus{display:grid;grid-template-columns:repeat(3,64px);gap:10px;justify-content:center;margin:14px 0 4px;touch-action:manipulation;user-select:none;-webkit-user-select:none}
.lb-tus button{width:64px;height:64px;border-radius:16px;background:#13233a;border:1px solid #2a4468;display:grid;place-items:center;cursor:pointer;padding:0}.lb-tus button:active{background:#1d3356}
.lb-tus svg{width:28px;height:28px;fill:none;stroke:#e9fdff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.lb-not{text-align:center;color:#9fb3cc;font-size:12.5px;margin:10px 4px}.lb-alt{display:flex;justify-content:center}
.lb-b{background:#1d3150;border:1px solid #2a4468;border-radius:12px;padding:10px 16px;color:#fff;font:inherit;font-weight:700;font-size:14px;cursor:pointer}.lb-b.ana{background:#1f8f55;border-color:#2ecc71}`;
  window.UmalLabirent = {
    ac(o) {
      K.kok = o.kok; K.geri = o.geri || null; if (!document.getElementById('lbStil')) { const s = document.createElement('style'); s.id = 'lbStil'; s.textContent = CSS; document.head.appendChild(s); }
      if (!K.kafa) { K.kafa = new Image(); K.kafa.src = BASE + 'lab-kafa.png'; }
      K.d = dunya(0); K.kok.onclick = tik; document.addEventListener('keydown', tus); ciz();
    },
    kapat() { cancelAnimationFrame(K.af); K.af = 0; document.removeEventListener('keydown', tus); if (K.kok) { K.kok.onclick = null; K.kok.innerHTML = ''; } K.d = null; },
    _test: { dunya, adim }
  };
})();
