/* 23 Aralık 2026: Satrançta bilgisayara karşı oyun ve maç analizi (öğrenci isteği).
   Motor: Stockfish.js 19 lite (GPL-3.0, oyun/motor/Copying.txt), telefonda ayrı iş parçacığında çalışır; sunucuya istek gitmez.
   oyun.js yalnız istenince yükler. Puan tablosunu etkilemez. */
(function () {
  'use strict';
  const SEV = { kolay: { ad: 'Kolay', skill: 0, git: 'depth 1', rast: 0.45 }, orta: { ad: 'Orta', skill: 3, git: 'depth 4', rast: 0.15 }, zor: { ad: 'Zor', skill: 20, git: 'movetime 900', rast: 0 } };
  const KAYIT = 'atlas-satranc-bot';
  let A = null, isci = null, bekleyen = null, oturum = 0, c = null, secili = null, son = null, dusunuyor = false, an = null, teslim = false;

  // ---------------------------------------------------------------- motor
  function motor() {
    if (isci) return Promise.resolve();
    return new Promise((ok, red) => {
      let w; try { w = new Worker(new URL('/oyun/motor/stockfish-19-lite-single.js', location.href).href); } catch (e) { return red(e); }
      const z = setTimeout(() => { w.terminate(); red(new Error('zaman')); }, 30000);
      w.onerror = () => { clearTimeout(z); w.terminate(); isci = null; red(new Error('motor')); };
      w.onmessage = ev => {
        const s = String(ev.data);
        if (s === 'uciok') { w.postMessage('isready'); return; }
        if (s === 'readyok' && !isci) { clearTimeout(z); isci = w; ok(); return; }
        if (!bekleyen) return;
        const m = / score (cp|mate) (-?\d+)/.exec(s); if (m) bekleyen.puan = m[1] === 'cp' ? +m[2] : (+m[2] > 0 ? 10000 : -10000);
        if (s.startsWith('bestmove')) { const b = bekleyen; bekleyen = null; clearTimeout(b.z); b.ok({ hamle: s.split(' ')[1], puan: b.puan }); }
      };
      w.postMessage('uci');
    });
  }
  function ara(fen, git, skill) {
    return new Promise((ok, red) => {
      bekleyen = { ok, puan: 0, z: setTimeout(() => { bekleyen = null; motorKapat(); red(new Error('zaman')); }, 20000) };
      isci.postMessage('setoption name Skill Level value ' + skill); isci.postMessage('position fen ' + fen); isci.postMessage('go ' + git);
    });
  }
  function motorKapat() { if (bekleyen) { clearTimeout(bekleyen.z); bekleyen = null; } if (isci) { isci.terminate(); isci = null; } }
  function kapat() { oturum++; motorKapat(); dusunuyor = false; an = null; }

  // ---------------------------------------------------------------- ortak
  const tr = san => san.replace(/[KQRBN]/g, h => ({ K: 'Ş', Q: 'V', R: 'K', B: 'F', N: 'A' }[h]));
  const uci = s => ({ from: s.slice(0, 2), to: s.slice(2, 4), promotion: s[4] || 'q' });
  const sakla = () => { try { localStorage.setItem(KAYIT, JSON.stringify({ seviye: A.seviye, renk: A.renk, pgn: c.pgn(), teslim })); } catch (e) {} };
  const oku = () => { try { return JSON.parse(localStorage.getItem(KAYIT) || 'null'); } catch (e) { return null; } };
  function tahta(oyn, o) {
    const dosya = 'abcdefgh', satir = A.renk === 'w' ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8], sut = A.renk === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
    let sah = ''; if (oyn.inCheck()) oyn.board().forEach((r, i) => r.forEach((p, j) => { if (p && p.type === 'k' && p.color === oyn.turn()) sah = dosya[j] + (8 - i); }));
    let h = '<div class="oy-tahta" role="grid" aria-label="Satranç tahtası" style="grid-template-rows:repeat(8,minmax(0,1fr))">';
    satir.forEach(rk => sut.forEach(fi => { const kare = dosya[fi] + rk, p = oyn.get(kare), koyu = (fi + rk) % 2 === 0;
      const cls = [koyu ? 'k' : 'a', p ? (p.color === 'w' ? 'w' : 'bl') : '', (o.sec || []).includes(kare) ? 'sec' : '', o.hedef && o.hedef.has(kare) ? 'hed' + (o.hedef.get(kare) ? ' ye' : '') : '', (o.son || []).includes(kare) ? 'son' : '', kare === sah ? 'sah' : ''].filter(Boolean).join(' ');
      h += `<button class="${cls}" data-bkare="${kare}" aria-label="${kare}${p ? ' ' + p.type : ''}">${p ? A.TAS[p.type] + '\uFE0E' : ''}</button>`; }));
    return h + '</div>';
  }
  const dug = (x, ad, ana) => `<button class="oy-kucuk-btn ${ana ? 'oy-evet' : 'oy-hayir'}" data-b="${x}" style="${ana ? '' : 'border:1px solid var(--cizgi,#2a4468);color:#fff'}">${ad}</button>`;

  // ---------------------------------------------------------------- bilgisayara karşı
  const bitti = () => teslim || c.isGameOver();
  function sonucYazi() {
    if (teslim) return 'Teslim oldun';
    if (c.isCheckmate()) return c.turn() === A.renk ? 'Şah mat. Bilgisayar kazandı' : 'Şah mat! Kazandın';
    return 'Berabere bitti' + (c.isStalemate() ? ' (pat)' : '');
  }
  function ciz() {
    const benim = !bitti() && c.turn() === A.renk, hedef = new Map(); if (secili && benim) c.moves({ square: secili, verbose: true }).forEach(m => hedef.set(m.to, !!m.captured));
    const yazi = bitti() ? sonucYazi() : benim ? (c.inCheck() ? 'Şah! Sıra sende' : 'Sıra sende · oynatacağın taşa dokun') : 'Bilgisayar düşünüyor…';
    A.kok.innerHTML = `<div class="oy">${A.GB('cik', 'oy-geri')}<div class="oy-alt" style="margin-top:4px">Bilgisayara karşı · ${SEV[A.seviye].ad} · puan tablosunu etkilemez</div>${tahta(c, { sec: secili ? [secili] : [], hedef, son: son ? [son.from, son.to] : [] })}
      <div class="oy-durum ${bitti() ? 'son' : benim ? 'sen' : ''}" aria-live="polite">${yazi}</div>
      <div class="oy-alt-dug" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">${c.history().length > 1 && bitti() ? dug('analiz', 'Analiz et', true) : ''}${!bitti() && c.history().length ? dug('teslim', 'Teslim ol') : ''}${dug('yeniw', 'Yeni oyun · beyaz')}${dug('yenib', 'Yeni oyun · siyah')}</div></div>`;
  }
  async function bilgisayar() {
    if (bitti() || c.turn() === A.renk || dusunuyor) return;
    dusunuyor = true; const o = oturum, o2 = c, S = SEV[A.seviye]; ciz();
    try {
      const t = Date.now(); await motor(); if (o !== oturum) return;
      let m = null;
      if (Math.random() < S.rast) { const L = o2.moves({ verbose: true }); const x = L[Math.floor(Math.random() * L.length)]; m = { from: x.from, to: x.to, promotion: x.promotion }; }
      else m = uci((await ara(o2.fen(), S.git, S.skill)).hamle);
      await new Promise(r => setTimeout(r, Math.max(0, 450 - (Date.now() - t))));
      if (o !== oturum || o2 !== c || teslim) return;
      son = c.move(m); sakla();
    } catch (e) { if (o === oturum) A.uyar('Bilgisayar rakibi yüklenemedi; bağlantını kontrol edip yeniden dene.'); return; }
    finally { dusunuyor = false; }
    ciz();
  }
  function yeniOyun(renk) { oturum++; motorKapat(); dusunuyor = false; A.renk = renk; c = new A.Chess(); secili = null; son = null; teslim = false; sakla(); ciz(); bilgisayar(); }
  function kare(k) {
    if (an || bitti() || dusunuyor || c.turn() !== A.renk) return;
    const p = c.get(k);
    if (secili && secili !== k && c.moves({ square: secili, verbose: true }).some(x => x.to === k)) { son = c.move({ from: secili, to: k, promotion: 'q' }); secili = null; sakla(); ciz(); bilgisayar(); return; }
    secili = p && p.color === A.renk && secili !== k ? k : null; ciz();
  }

  // ---------------------------------------------------------------- analiz
  const ETIKET = { iyi0: ['En iyi', '#5be39b'], iyi: ['İyi', '#9fd8ff'], zayif: ['Zayıf hamle', '#ffd43b'], hata: ['Hata', '#ffa45c'], buyuk: ['Büyük hata', '#ff8a8a'] };
  async function analizEt(pgn, donus) {
    oturum++; motorKapat(); dusunuyor = false; const o = oturum;
    const g = new A.Chess(); try { g.loadPgn(pgn || ''); } catch (e) {}
    const H = g.history({ verbose: true });
    an = { donus, i: 0, hazir: false };
    const yaz = m => { A.kok.innerHTML = `<div class="oy">${A.GB('angeri', 'oy-geri')}<div class="oy-kart" style="margin-top:8px" aria-live="polite">${m}</div></div>`; };
    if (H.length < 2) return yaz('Analiz için en az iki hamle gerekiyor.');
    const oyn = new A.Chess(), fen = [oyn.fen()]; H.forEach(h => { oyn.move(h.san); fen.push(oyn.fen()); });
    yaz('Analiz motoru hazırlanıyor…');
    const P = [], en = [];
    try {
      await motor(); if (o !== oturum) return;
      for (let i = 0; i < fen.length; i++) {
        const t = new A.Chess(fen[i]), sira = t.turn() === 'w' ? 1 : -1;
        if (t.isCheckmate()) { P[i] = -10000 * sira; en[i] = null; }
        else if (t.isGameOver()) { P[i] = 0; en[i] = null; }
        else { const r = await ara(fen[i], 'depth 12 movetime 350', 20); if (o !== oturum) return; P[i] = r.puan * sira; en[i] = r.hamle; }
        yaz(`Maç inceleniyor · ${i + 1} / ${fen.length}`);
      }
    } catch (e) { if (o === oturum) yaz('Analiz yapılamadı; bağlantını kontrol edip yeniden dene.'); return; }
    motorKapat();
    const sinir = x => Math.max(-1500, Math.min(1500, x));
    const M = H.map((h, i) => { const yon = h.color === 'w' ? 1 : -1, kayip = (sinir(P[i]) - sinir(P[i + 1])) * yon;
      const enIyi = en[i] && en[i] === h.from + h.to + (h.promotion || '');
      const e = enIyi ? 'iyi0' : kayip < 60 ? 'iyi' : kayip < 150 ? 'zayif' : kayip < 300 ? 'hata' : 'buyuk';
      let oneri = null; if (!enIyi && en[i]) { try { const x = new A.Chess(fen[i]).move(uci(en[i])); oneri = x; } catch (err) {} }
      return { h, e, oneri }; });
    Object.assign(an, { hazir: true, H: M, fen, P, i: 1 }); anCiz();
  }
  function anCiz() {
    const i = an.i, m = i ? an.H[i - 1] : null, P = an.P[i];
    const oran = Math.round(100 / (1 + Math.exp(-Math.max(-1500, Math.min(1500, P)) / 300)));
    const say = renk => ['hata', 'buyuk', 'zayif'].map(k => an.H.filter(x => x.h.color === renk && x.e === k).length);
    const ozet = (ad, r) => { const [h, b, z] = say(r); return `<div class="soluk kucuk">${ad}: ${b} büyük hata · ${h} hata · ${z} zayıf hamle</div>`; };
    A.kok.innerHTML = `<div class="oy">${A.GB('angeri', 'oy-geri')}${tahta(new A.Chess(an.fen[i]), { son: m ? [m.h.from, m.h.to] : [], sec: m && m.oneri ? [m.oneri.from, m.oneri.to] : [] })}
      <div class="oy-kart" style="margin-top:12px" aria-live="polite">${m ? `<div style="display:flex;justify-content:space-between;gap:10px"><b>${Math.ceil(i / 2)}. hamle ${m.h.color === 'w' ? 'beyaz' : 'siyah'}: ${tr(m.h.san)}</b><b style="color:${ETIKET[m.e][1]}">${ETIKET[m.e][0]}</b></div>${m.oneri ? `<div class="soluk kucuk">Motorun önerisi: ${tr(m.oneri.san)} (sarı çerçeve)</div>` : ''}` : '<b>Başlangıç</b>'}
        <div style="height:10px;border-radius:5px;background:#06102a;border:1px solid var(--cizgi,#2a4468);margin:10px 0 4px;overflow:hidden"><div style="width:${oran}%;height:10px;background:#eaf2ff"></div></div><div class="soluk kucuk">Üstünlük çubuğu · açık renk beyaz</div></div>
      <div style="display:flex;gap:8px;justify-content:center;margin-bottom:12px">${dug('ilk', 'Başa')}${dug('once', 'Önceki')}${dug('sonra', 'Sonraki', true)}</div>
      <div class="oy-kart">${ozet('Beyaz', 'w')}${ozet('Siyah', 'b')}</div></div>`;
  }

  // ---------------------------------------------------------------- giriş
  function tik(ev) {
    const t = ev.target && ev.target.closest ? ev.target.closest('button') : null; if (!t) return; const x = t.dataset.x || t.dataset.b;
    if (t.dataset.bkare) return kare(t.dataset.bkare);
    if (x === 'cik') { kapat(); return A.cik(); }
    if (x === 'angeri') { const d = an && an.donus; kapat(); if (d === 'bot') return ciz(); return A.cik(); }
    if (x === 'analiz') return analizEt(c.pgn(), 'bot');
    if (x === 'teslim') { const o = oturum; Promise.resolve(A.onayla ? A.onayla('Teslim olmak istediğine emin misin?') : confirm('Teslim olunsun mu?')).then(e => { if (e && o === oturum) { oturum++; motorKapat(); dusunuyor = false; teslim = true; secili = null; sakla(); ciz(); } }); return; }
    if (x === 'yeniw') return yeniOyun('w');
    if (x === 'yenib') return yeniOyun('b');
    if (an && an.hazir) { if (x === 'ilk') an.i = 0; else if (x === 'once') an.i = Math.max(0, an.i - 1); else if (x === 'sonra') an.i = Math.min(an.H.length, an.i + 1); else return; anCiz(); }
  }
  function ac(ctx) {
    kapat(); A = ctx; A.kok.onclick = tik; window.scrollTo(0, 0);
    if (!A.seviye) return analizEt(A.pgn, 'lobi');
    const k = oku(); c = new A.Chess(); secili = null; son = null; teslim = false;
    // yarım kalan ya da yeni biten aynı seviyedeki oyun geri açılır
    if (k && k.seviye === A.seviye && k.pgn) { try { c.loadPgn(k.pgn); A.renk = k.renk; teslim = !!k.teslim; const h = c.history({ verbose: true }); son = h[h.length - 1] || null; } catch (e) { c = new A.Chess(); } }
    ciz(); bilgisayar();
  }
  window.UmalSatrancBot = { ac, kapat };
})();
