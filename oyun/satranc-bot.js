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
        const m = / score (cp|mate) (-?\d+)(?! (?:lower|upper)bound)/.exec(s);
        if (m && s.startsWith('info') && !/bound/.test(s)) { const n = +(/ multipv (\d+)/.exec(s) || [0, 1])[1], puan = m[1] === 'cp' ? +m[2] : Math.sign(+m[2] || -1) * (10000 - Math.abs(+m[2])), pv = (/ pv (.+)$/.exec(s) || [0, ''])[1].split(' ').filter(Boolean);
          bekleyen.satir[n] = { puan, pv }; if (n === 1) bekleyen.puan = puan; }
        if (s.startsWith('bestmove')) { const b = bekleyen; bekleyen = null; clearTimeout(b.z); b.ok({ hamle: s.split(' ')[1], puan: b.puan, satir: b.satir }); }
      };
      w.postMessage('uci');
    });
  }
  function ara(fen, git, skill, cok) {
    return new Promise((ok, red) => {
      bekleyen = { ok, puan: 0, satir: [], z: setTimeout(() => { bekleyen = null; motorKapat(); red(new Error('zaman')); }, 20000) };
      isci.postMessage('setoption name Skill Level value ' + skill); isci.postMessage('setoption name MultiPV value ' + (cok || 1)); isci.postMessage('position fen ' + fen); isci.postMessage('go ' + git);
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
  // 23 Aralık 2026: değerlendirme, hamlenin kazanma ihtimalini kaç puan düşürdüğüne göre (lichess'in kullandığı eğri ve eşikler).
  const ETIKET = { tek: ['Harika hamle', '#22e8ff'], iyi0: ['En iyi', '#5be39b'], cok: ['Çok iyi', '#8fe3b0'], iyi: ['İyi', '#9fd8ff'], zorunlu: ['Tek hamle', '#9fb3cc'],
    zayif: ['Zayıf hamle', '#ffd43b'], kacti: ['Fırsat kaçtı', '#ffb86b'], mat: ['Mat kaçtı', '#ff9ad5'], hata: ['Hata', '#ffa45c'], buyuk: ['Büyük hata', '#ff8a8a'] };
  const kazanma = p => Math.abs(p) > 9000 ? (p > 0 ? 100 : 0) : 100 / (1 + Math.exp(-0.00368208 * Math.max(-2000, Math.min(2000, p))));   // beyazın kazanma ihtimali
  const puanYazi = p => Math.abs(p) > 9000 ? (10000 - Math.abs(p) ? 'Mat ' + (10000 - Math.abs(p)) : 'Mat') + (p > 0 ? ' · beyaz' : ' · siyah') : (p >= 0 ? '+' : '−') + (Math.abs(p) / 100).toFixed(1).replace('.', ',');
  function degerlendir(H, fen, R) {
    const M = [];
    H.forEach((h, i) => {
      const yon = h.color === 'w' ? 1 : -1, once = R[i], sonra = R[i + 1], oynanan = h.from + h.to + (h.promotion || '');
      const enIyi = once.en === oynanan;
      const benim = p => h.color === 'w' ? kazanma(p) : 100 - kazanma(p);
      const kayip = enIyi ? 0 : Math.max(0, benim(once.p) - benim(sonra.p));
      const yasal = new A.Chess(fen[i]).moves().length;
      let e = yasal === 1 ? 'zorunlu' : enIyi ? 'iyi0' : kayip < 2 ? 'cok' : kayip < 5 ? 'iyi' : kayip < 10 ? 'zayif' : kayip < 15 ? 'hata' : 'buyuk';
      // tek iyi hamle: ikinci en iyi yol belirgin biçimde kötü (geri alma gibi apaçık alışlar sayılmaz)
      if (e === 'iyi0' && once.ikinci != null && benim(once.p) - benim(once.ikinci) >= 15 && !(h.captured && i && H[i - 1].captured && H[i - 1].to === h.to)) e = 'tek';
      if (once.p * yon > 9000 && sonra.p * yon <= 9000 && !enIyi) e = 'mat';
      else if ((e === 'zayif' || e === 'hata') && i && (M[i - 1].e === 'hata' || M[i - 1].e === 'buyuk')) e = 'kacti';
      let oneri = null, yol = [];
      try { const t = new A.Chess(fen[i]); for (const u of once.pv.slice(0, 4)) yol.push(t.move(uci(u))); } catch (err) {}
      if (!enIyi) oneri = yol[0] || null;
      M.push({ h, e, oneri, yol: enIyi ? [] : yol, dogruluk: Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * kayip) - 3.1669)) });
    });
    return M;
  }
  async function analizEt(pgn, donus) {
    oturum++; motorKapat(); dusunuyor = false; const o = oturum;
    const g = new A.Chess(); try { g.loadPgn(pgn || ''); } catch (e) {}
    const H = g.history({ verbose: true });
    an = { donus, i: 0, hazir: false };
    const yaz = m => { A.kok.innerHTML = `<div class="oy">${A.GB('angeri', 'oy-geri')}<div class="oy-kart" style="margin-top:8px" aria-live="polite">${m}</div></div>`; };
    if (H.length < 2) return yaz('Analiz için en az iki hamle gerekiyor.');
    const oyn = new A.Chess(), fen = [oyn.fen()]; H.forEach(h => { oyn.move(h.san); fen.push(oyn.fen()); });
    yaz('Analiz motoru hazırlanıyor…');
    const R = [];
    try {
      await motor(); if (o !== oturum) return;
      isci.postMessage('setoption name Hash value 32'); isci.postMessage('ucinewgame');
      for (let i = 0; i < fen.length; i++) {
        const t = new A.Chess(fen[i]), sira = t.turn() === 'w' ? 1 : -1;
        if (t.isCheckmate()) R[i] = { p: -10000 * sira, en: null, ikinci: null, pv: [] };
        else if (t.isGameOver()) R[i] = { p: 0, en: null, ikinci: null, pv: [] };
        else { const r = await ara(fen[i], 'depth 16 movetime 900', 20, 2); if (o !== oturum) return;
          R[i] = { p: r.puan * sira, en: r.hamle, ikinci: r.satir[2] ? r.satir[2].puan * sira : null, pv: (r.satir[1] || { pv: [] }).pv }; }
        yaz(`Maç inceleniyor · ${i + 1} / ${fen.length}<div class="soluk kucuk" style="margin-top:6px">Uzun maçta 1–2 dakika sürebilir.</div>`);
      }
    } catch (e) { if (o === oturum) yaz('Analiz yapılamadı; bağlantını kontrol edip yeniden dene.'); return; }
    motorKapat();
    Object.assign(an, { hazir: true, H: degerlendir(H, fen, R), fen, P: R.map(x => x.p), i: 1 }); anCiz();
  }
  function anCiz() {
    const i = an.i, m = i ? an.H[i - 1] : null, P = an.P[i];
    const oran = Math.round(kazanma(P));
    const ozet = (ad, renk) => { const L = an.H.filter(x => x.h.color === renk); if (!L.length) return '';
      const d = Math.round(L.reduce((t, x) => t + x.dogruluk, 0) / L.length);
      const say = ['tek', 'iyi0', 'zayif', 'kacti', 'mat', 'hata', 'buyuk'].map(k => [k, L.filter(x => x.e === k).length]).filter(x => x[1]);
      return `<div style="display:flex;justify-content:space-between;gap:10px;margin-top:6px"><b>${ad}</b><b>Doğruluk %${d}</b></div><div class="kucuk">${say.map(([k, n]) => `<span style="color:${ETIKET[k][1]};white-space:nowrap">${n} ${ETIKET[k][0].toLocaleLowerCase('tr')}</span>`).join(' · ')}</div>`; };
    const cipler = an.H.map((x, n) => `<button data-git="${n + 1}" style="flex:none;border:1px solid ${n + 1 === i ? '#fff' : 'var(--cizgi,#2a4468)'};background:transparent;color:${ETIKET[x.e][1]};border-radius:8px;padding:5px 8px;font:inherit;font-size:12.5px;cursor:pointer">${x.h.color === 'w' ? Math.floor(n / 2) + 1 + '. ' : ''}${tr(x.h.san)}</button>`).join('');
    A.kok.innerHTML = `<div class="oy">${A.GB('angeri', 'oy-geri')}${tahta(new A.Chess(an.fen[i]), { son: m ? [m.h.from, m.h.to] : [], sec: m && m.oneri ? [m.oneri.from, m.oneri.to] : [] })}
      <div class="oy-kart" style="margin-top:12px" aria-live="polite">${m ? `<div style="display:flex;justify-content:space-between;gap:10px"><b>${Math.ceil(i / 2)}. hamle ${m.h.color === 'w' ? 'beyaz' : 'siyah'}: ${tr(m.h.san)}</b><b style="color:${ETIKET[m.e][1]};white-space:nowrap">${ETIKET[m.e][0]}</b></div>${m.oneri ? `<div class="soluk kucuk">Daha iyisi: ${tr(m.oneri.san)} (sarı çerçeve)${m.yol.length > 1 ? ' · devamı ' + m.yol.slice(1).map(y => tr(y.san)).join(' ') : ''}</div>` : ''}` : '<b>Başlangıç</b>'}
        <div style="height:10px;border-radius:5px;background:#06102a;border:1px solid var(--cizgi,#2a4468);margin:10px 0 4px;overflow:hidden"><div style="width:${oran}%;height:10px;background:#eaf2ff"></div></div><div class="soluk kucuk" style="display:flex;justify-content:space-between;gap:8px"><span>Açık renk beyazın şansı</span><span>${puanYazi(P)}</span></div></div>
      <div style="display:flex;gap:8px;justify-content:center;margin-bottom:12px">${dug('ilk', 'Başa')}${dug('once', 'Önceki')}${dug('sonra', 'Sonraki', true)}</div>
      <div class="oy-kart">${ozet('Beyaz', 'w')}${ozet('Siyah', 'b')}</div>
      <div id="sbCip" style="display:flex;gap:6px;flex-wrap:wrap">${cipler}</div></div>`;
  }

  // ---------------------------------------------------------------- giriş
  function tik(ev) {
    const t = ev.target && ev.target.closest ? ev.target.closest('button') : null; if (!t) return; const x = t.dataset.x || t.dataset.b;
    if (t.dataset.bkare) return kare(t.dataset.bkare);
    if (t.dataset.git && an && an.hazir) { an.i = +t.dataset.git; return anCiz(); }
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
  window.UmalSatrancBot = { ac, kapat, _an: () => an };
})();
