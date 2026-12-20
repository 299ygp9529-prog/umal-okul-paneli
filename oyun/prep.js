/* Kitap tekrar oyunları — PREPOSITIONS (6 Aralık 2026).
   Kitaptaki QR kod öğrenciyi /ogrenci/#git=pp&u=<ünite> adresine getirir; öğrenci girişinden sonra o ünitenin oyun menüsü açılır (u=0: karma).
   Dört oyun: boşluk doldurma yarışı, eşleştirme, kart çevirme (hafıza), düşen kelime. Sorular ve ifadeler kitaptan üretilir
   (oyun/prep-veri.js ← atlas-kaynak/kitap/preposition/oyun_veri.py). En iyi puan ve yıldız sunucuda saklanır (umal_kitap_oyun_* fonksiyonları);
   fonksiyonlar kurulu değilse oyunlar yine oynanır, yalnız puan saklanmaz. Öğrenci verisi bu dosyada tutulmaz.
   6 Aralık 2026: sınıf modu (ctx.sinif) — Atlas tahtada /oyun/prep-tahta.html açılır: giriş yok, puan saklanmaz, büyük ekran, tek oyuncu ya da iki takım (sırayla). */
(function () {
  'use strict';
  const KITAP = 'PREPOSITIONS';
  const OYUN = {
    bosluk: { ad: 'Gap race', alt: '60 seconds · choose the preposition', renk: '#22e8ff', yazi: '#06202a', h: 'A' },
    esle: { ad: 'Match', alt: 'Expression ↔ preposition', renk: '#ffd166', yazi: '#3a2a00', h: 'B' },
    kart: { ad: 'Memory cards', alt: 'Find the pairs', renk: '#f08ab4', yazi: '#3a0a20', h: 'C' },
    dusen: { ad: 'Falling words', alt: 'Drop each word into the right box', renk: '#7be3a4', yazi: '#08301a', h: 'D' }
  };
  let C = null, kok = null, V = null, U = null, durum = null, zaman = [], raf = 0, oyunAcik = null;
  const T = { aktif: false, sira: 0, p: [0, 0] };   // sınıf modu iki takım
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const karistir = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const yildizYaz = y => '★'.repeat(y) + '☆'.repeat(3 - y);
  function temizle() { zaman.forEach(z => { clearInterval(z); clearTimeout(z); }); zaman = []; cancelAnimationFrame(raf); raf = 0; document.removeEventListener('keydown', tus); }

  async function rpc(ad, p) {
    if (C && C.sinif) return { ok: false, sinif: true };
    try { const { data, error } = await C.sb.rpc(ad, Object.assign({ p_no: C.no(), p_kod: C.kod(), p_kitap: KITAP }, p || {}));
      if (error) return { ok: false, kurulu: !/does not exist|schema cache|Could not find/i.test(error.message || '') };
      return data || { ok: false }; } catch (e) { return { ok: false }; }
  }

  // ---------------------------------------------------------------- stil
  function stil() {
    if (document.getElementById('ppStil')) return;
    const s = document.createElement('style'); s.id = 'ppStil';
    s.textContent = `
.pp{max-width:560px;margin:0 auto;padding-bottom:24px;color:#fff}.pp .soluk{color:var(--soluk,#9fb3cc)}
.pp-bas{display:flex;align-items:center;gap:8px;margin:2px 0 4px}.pp-et{font:800 11px Inter,system-ui;color:#fff;background:#c8323a;border-radius:7px;padding:4px 8px;letter-spacing:.04em;flex:none}
.pp-bas b{font-size:16.5px}.pp-alt{color:var(--soluk,#9fb3cc);font-size:13px;margin:0 0 14px}
.pp-btn{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:13px 14px;border-radius:16px;border:1px solid var(--cizgi,#2a4468);background:var(--kart,#13233a);color:#fff;margin-bottom:10px;cursor:pointer;font:inherit}
.pp-btn i{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;font-style:normal;font-weight:900;font-size:18px;flex:none}
.pp-btn b{display:block;font-size:15px}.pp-btn small{color:var(--soluk,#9fb3cc);font-size:12.5px}.pp-btn .yz{margin-left:auto;color:#ffd166;letter-spacing:1px;font-size:13px;white-space:nowrap}
.pp-un{display:grid;grid-template-columns:1fr 1fr;gap:8px}.pp-un .pp-btn{margin:0;padding:11px;gap:10px}.pp-un .pp-btn i{width:34px;height:34px;font-size:15px;border-radius:10px;background:#c8323a;color:#fff}
.pp-un .pp-btn b{font-size:13px;line-height:1.25}.pp-un .pp-btn small{font-size:11.5px;color:#ffd166}
.pp-kart{background:var(--kart,#13233a);border:1px solid var(--cizgi,#2a4468);border-radius:18px;padding:14px;margin-bottom:12px}
.pp-tablo{width:100%;border-collapse:collapse;margin-top:6px}.pp-tablo td{padding:7px 4px;border-top:1px solid var(--cizgi,#2a4468);font-size:13.5px}.pp-tablo td:last-child{text-align:right;font-weight:800}.pp-tablo tr.ben td{color:var(--neon,#22e8ff)}
.pp-ser{display:flex;justify-content:space-between;font-size:13px;color:var(--soluk,#9fb3cc);margin:4px 0 8px}.pp-ser b{color:#fff}
.pp-bar{height:6px;border-radius:9px;background:#1d3150;overflow:hidden;margin-bottom:14px}.pp-bar b{display:block;height:100%;background:var(--neon,#22e8ff);transition:width .3s}
.pp-cumle{background:var(--kart,#13233a);border:1px solid var(--cizgi,#2a4468);border-radius:18px;padding:18px 15px;font-size:16.5px;line-height:1.6;min-height:96px}
.pp-bos{display:inline-block;min-width:54px;border-bottom:2.5px solid var(--neon,#22e8ff);text-align:center;color:var(--neon,#22e8ff);font-weight:800;padding:0 4px}
.pp-sik{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:14px}
.pp-sik button{padding:15px 8px;border-radius:14px;background:var(--kart,#13233a);border:1px solid var(--cizgi,#2a4468);color:#fff;font:700 16px Inter,system-ui;cursor:pointer}
.pp-sik button.d,.pp-es button.d{background:#1f7a4d;border-color:#2fbf71}.pp-sik button.y,.pp-es button.y{background:#5a1f2a;border-color:#c8323a}
.pp-es{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:6px}
.pp-es button{padding:13px 8px;border-radius:12px;background:var(--kart,#13233a);border:1px solid var(--cizgi,#2a4468);color:#fff;font:600 14px Inter,system-ui;cursor:pointer;min-height:50px}
.pp-es button.s{border-color:var(--neon,#22e8ff);box-shadow:0 0 0 2px rgba(34,232,255,.35)}.pp-es button.ok{opacity:.3;text-decoration:line-through;pointer-events:none}
.pp-hk{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:8px}
.pp-hk button{aspect-ratio:3/4;border-radius:12px;border:0;background:linear-gradient(150deg,#c8323a,#7f1d22);color:#fff;font:800 12.5px Inter,system-ui;padding:4px;cursor:pointer;display:grid;place-items:center;line-height:1.25;word-break:break-word}
.pp-hk button.a{background:#f4f6fb;color:#14213d}.pp-hk button.ok{background:#1f7a4d;color:#fff;pointer-events:none}
.pp-dus{position:relative;height:360px;border-radius:18px;background:linear-gradient(#0f2036,#13233a);border:1px solid var(--cizgi,#2a4468);overflow:hidden;touch-action:none}
.pp-kel{position:absolute;left:50%;transform:translateX(-50%);background:#f4f6fb;color:#14213d;font-weight:800;padding:9px 15px;border-radius:12px;font-size:15px;white-space:nowrap;max-width:92%;overflow:hidden;text-overflow:ellipsis}
.pp-kel.d{background:#2fbf71;color:#fff}.pp-kel.y{background:#c8323a;color:#fff}
.pp-kut{position:absolute;bottom:10px;left:8px;right:8px;display:grid;grid-template-columns:repeat(3,1fr);gap:7px}
.pp-kut button{padding:18px 0;border-radius:12px;background:#1d3150;border:2px solid var(--cizgi,#2a4468);color:#fff;font:800 16px Inter,system-ui;cursor:pointer}
.pp-kut button:active{border-color:var(--neon,#22e8ff);color:var(--neon,#22e8ff)}
.pp-son{text-align:center;padding:22px 14px}.pp-son .yz{font-size:38px;color:#ffd166;letter-spacing:4px}.pp-son h3{font-size:30px;margin:8px 0 2px}
.pp-ana{display:block;width:100%;border:0;border-radius:14px;padding:14px;font:800 16px Inter,system-ui;background:var(--neon,#22e8ff);color:#06202a;cursor:pointer;margin-top:10px}
.pp-ana.ik{background:transparent;color:#fff;border:1px solid var(--cizgi,#2a4468)}
.pp-geri{background:none;border:1px solid var(--cizgi,#2a4468);color:var(--soluk,#9fb3cc);border-radius:99px;padding:6px 12px;font:600 12.5px Inter,system-ui;cursor:pointer;margin-bottom:12px}
.pp-not{font-size:12.5px;color:var(--soluk,#9fb3cc);text-align:center;margin-top:12px}
.pp-mod{display:flex;gap:8px;margin-left:auto}.pp-mod button{border:1px solid var(--cizgi,#2a4468);background:transparent;color:var(--soluk,#9fb3cc);border-radius:99px;padding:7px 14px;font:600 13px Inter,system-ui;cursor:pointer}
.pp-mod button.s{background:var(--neon,#22e8ff);color:#06202a;border-color:var(--neon,#22e8ff);font-weight:800}
.pp-tak{display:flex;gap:10px;margin:0 0 10px}.pp-tak div{flex:1;border-radius:14px;padding:8px 14px;display:flex;justify-content:space-between;align-items:center;font-weight:800;border:2px solid transparent;background:#3a1d2a}
.pp-tak div:first-child{background:#123a4a}.pp-tak div.s{border-color:var(--neon,#22e8ff)}.pp-tak span{font-size:1.4em}
.pp-alt2{display:flex;justify-content:space-between;color:var(--soluk,#9fb3cc);font-size:13px;margin-top:14px}
.pp-tahta .pp{max-width:1500px;font-size:20px}.pp-tahta .pp-bas b{font-size:30px}.pp-tahta .pp-et{font-size:15px;padding:6px 11px}.pp-tahta .pp-alt{font-size:16px}
.pp-tahta .pp-ogr{display:grid;grid-template-columns:1fr 1fr;gap:16px}.pp-tahta .pp-ogr .pp-btn{margin:0;padding:30px 26px;border-radius:22px}.pp-tahta .pp-btn i{width:76px;height:76px;font-size:30px;border-radius:18px}.pp-tahta .pp-btn b{font-size:28px}.pp-tahta .pp-btn small{font-size:17px}.pp-tahta .pp-mod button{font-size:17px;padding:10px 20px}
.pp-tahta .pp-un{grid-template-columns:repeat(4,1fr);gap:12px}.pp-tahta .pp-un .pp-btn b{font-size:17px}
.pp-tahta .pp-ser{font-size:18px}.pp-tahta .pp-cumle{font-size:32px;padding:26px;min-height:150px}.pp-tahta .pp-bos{min-width:110px;border-bottom-width:4px}
.pp-tahta .pp-sik{grid-template-columns:repeat(4,1fr);gap:14px}.pp-tahta .pp-sik button{font-size:30px;padding:26px 8px;border-radius:18px}
.pp-tahta .pp-es{grid-template-columns:1fr 1fr;gap:12px}.pp-tahta .pp-es button{font-size:24px;min-height:70px}
.pp-tahta .pp-hk{grid-template-columns:repeat(6,1fr);gap:12px}.pp-tahta .pp-hk button{font-size:20px;aspect-ratio:4/3}
.pp-tahta .pp-dus{height:62vh}.pp-tahta .pp-kel{font-size:28px;padding:12px 22px}.pp-tahta .pp-kut button{font-size:30px;padding:26px 0}
.pp-tahta .pp-tak div{font-size:22px;padding:10px 18px}.pp-tahta .pp-son h3{font-size:56px}.pp-tahta .pp-ana{font-size:20px;padding:18px;max-width:520px;margin:12px auto 0}.pp-tahta .pp-geri{font-size:15px;padding:8px 16px}`;
    document.head.appendChild(s);
  }

  // ---------------------------------------------------------------- veri
  async function veri() {
    if (window.UMAL_PREP) return window.UMAL_PREP;
    await new Promise((ok, red) => { const sc = document.createElement('script'); sc.src = '../oyun/prep-veri.js?v=202612070100'; sc.onload = ok; sc.onerror = red; document.head.appendChild(sc); });
    return window.UMAL_PREP;
  }
  const benimY = (u, o) => { const x = ((durum && durum.ben) || []).find(z => z.u === u && z.o === o); return x ? x.y : 0; };
  const benimP = (u, o) => { const x = ((durum && durum.ben) || []).find(z => z.u === u && z.o === o); return x ? x.p : 0; };
  const uniteY = u => Object.keys(OYUN).reduce((t, o) => t + benimY(u, o), 0);

  // 20 Aralık 2026: tek Geri — öğrencide sayfanın üstündeki Geri bu gizli düğmeye basar (bir üst ekran); tahtada (C.dis yok) düğmeler eskisi gibi
  const GP = (x, ad) => C && C.dis ? `<button data-x="${x}" data-geri data-dis style="display:none" aria-hidden="true" tabindex="-1"></button>` : `<button class="pp-geri" data-x="${x}">${ad}</button>`;
  async function ac(ctx, unite) {
    C = ctx; kok = ctx.kok; stil(); temizle(); oyunAcik = null; kok.classList.toggle('pp-tahta', !!ctx.sinif);
    kok.innerHTML = '<div class="pp"><div class="soluk" style="padding:20px 4px">Yükleniyor…</div></div>';
    kok.onclick = tik;
    try { V = await veri(); } catch (e) { kok.innerHTML = '<div class="pp"><div class="pp-kart">Oyunlar yüklenemedi; bağlantını kontrol et.</div></div>'; return; }
    const n = parseInt(unite, 10);
    U = V.u.find(x => x.no === n) || null;
    await durumYukle(); U ? menu() : liste();
  }
  function kapat() { temizle(); oyunAcik = null; }
  async function durumYukle() { if (C.sinif) { durum = { ben: [], sira: [] }; return; } const r = await rpc('umal_kitap_oyun_durum', { p_unite: U ? U.no : 0 }); durum = r && r.ok ? r : (durum || { ben: [], sira: [], yok: true }); }

  // ---------------------------------------------------------------- ekranlar
  function liste() {
    temizle(); oyunAcik = null; U = null;
    const bt = u => `<button class="pp-btn" data-u="${u.no}"><i>${u.no || 'R'}</i><div><b>${esc(u.ad)}</b>${C.sinif ? '' : `<small>★ ${uniteY(u.no)} / 12</small>`}</div></button>`;
    kok.innerHTML = `<div class="pp"><div class="pp-bas"><span class="pp-et">${KITAP}</span><b>Review games</b></div>
      <div class="pp-alt">${C.sinif ? 'Choose a unit. Class mode: scores are not saved.' : 'Choose a unit. Every unit page in the book has a QR code that opens its games.'}</div>
      <div class="pp-un">${V.u.filter(u => u.no).map(bt).join('')}${bt(V.u.find(u => u.no === 0))}</div></div>`;
    window.scrollTo(0, 0);
  }
  const takimBar = () => T.aktif ? `<div class="pp-tak" id="ppTak"><div class="${T.sira === 0 ? 's' : ''}">Team A${T.sira === 0 ? ' · your turn' : ''} <span>${T.p[0]}</span></div><div class="${T.sira === 1 ? 's' : ''}">Team B${T.sira === 1 ? ' · your turn' : ''} <span>${T.p[1]}</span></div></div>` : '';
  const takimCiz = () => { const e = kok.querySelector('#ppTak'); if (e) e.outerHTML = takimBar(); };
  const takimPuan = n => { if (T.aktif) { T.p[T.sira] += n; takimCiz(); } };
  const takimSira = () => { if (T.aktif) { T.sira = 1 - T.sira; takimCiz(); } };
  function sinifMenu() {
    temizle(); oyunAcik = null;
    kok.innerHTML = `<div class="pp"><div class="pp-bas"><span class="pp-et">${U.no ? 'UNIT ' + U.no : 'MIXED'}</span><b>${esc(U.ad)}</b>
        <div class="pp-mod"><button class="${T.aktif ? '' : 's'}" data-mod="0">Tek oyuncu</button><button class="${T.aktif ? 's' : ''}" data-mod="1">İki takım</button></div></div>
      <div class="pp-alt">${U.c.length} expressions · ${U.s.length} questions</div>
      <div class="pp-ogr">${Object.keys(OYUN).map(k => { const o = OYUN[k]; return `<button class="pp-btn" data-o="${k}"><i style="background:${o.renk};color:${o.yazi}">${o.h}</i><div><b>${o.ad}</b><small>${o.alt}</small></div></button>`; }).join('')}</div>
      <div class="pp-alt2"><span>${KITAP} · Sınıf modu: puanlar kaydedilmez</span><button class="pp-geri" style="margin:0" data-x="liste">Diğer üniteler <ok-r class=t></ok-r></button></div></div>`;
    window.scrollTo(0, 0);
  }
  function menu() {
    if (C.sinif) return sinifMenu();
    temizle(); oyunAcik = null;
    const S = (durum && durum.sira) || [];
    kok.innerHTML = `<div class="pp">${GP('liste', 'All units')}
      <div class="pp-bas"><span class="pp-et">${U.no ? 'UNIT ' + U.no : 'MIXED'}</span><b>${esc(U.ad)}</b></div>
      <div class="pp-alt">${U.c.length} expressions · ${U.s.length} questions · 4 games</div>
      ${Object.keys(OYUN).map(k => { const o = OYUN[k]; return `<button class="pp-btn" data-o="${k}"><i style="background:${o.renk};color:${o.yazi}">${o.h}</i><div><b>${o.ad}</b><small>${o.alt}${benimP(U.no, k) ? ' · best ' + benimP(U.no, k) : ''}</small></div><span class="yz">${yildizYaz(benimY(U.no, k))}</span></button>`; }).join('')}
      <div class="pp-kart"><b style="color:var(--neon,#22e8ff)">Class ranking${durum && durum.sinif ? ' · ' + esc(durum.sinif) : ''}</b>
        ${S.length ? `<table class="pp-tablo">${S.map((x, i) => `<tr class="${x.ben ? 'ben' : ''}"><td style="width:26px">${i + 1}.</td><td>${esc(x.ad)}${x.ben ? ' (you)' : ''}</td><td>${x.p}</td></tr>`).join('')}
          ${durum.benimSira > 10 ? `<tr class="ben"><td>${durum.benimSira}.</td><td>You</td><td>${Object.keys(OYUN).reduce((t, o) => t + benimP(U.no, o), 0)}</td></tr>` : ''}</table>`
          : `<div class="soluk" style="font-size:13px;margin-top:6px">${durum && durum.yok ? 'Scores will appear here soon.' : 'No scores yet in your class. Be the first!'}</div>`}</div></div>`;
    window.scrollTo(0, 0);
  }
  async function bitir(oyun, puan, yildiz, satir) {
    temizle(); oyunAcik = null;
    if (C.sinif) {
      const sonuc = T.aktif ? (T.p[0] === T.p[1] ? 'Draw!' : (T.p[0] > T.p[1] ? 'Team A wins!' : 'Team B wins!')) : '';
      kok.innerHTML = `<div class="pp"><div class="pp-kart pp-son"><div class="soluk">${OYUN[oyun].ad}</div>
        ${T.aktif ? `<h3>${sonuc}</h3><div style="font-size:1.3em;margin-top:8px">Team A <b>${T.p[0]}</b> · Team B <b>${T.p[1]}</b></div>` : `<div class="yz">${yildizYaz(yildiz)}</div><h3>${puan}</h3><div style="margin-top:10px">${satir || ''}</div>`}</div>
        <button class="pp-ana" data-o="${oyun}">Play again</button><button class="pp-ana ik" data-x="menu">Other games</button></div>`;
      window.scrollTo(0, 0); return;
    }
    const eski = benimP(U.no, oyun), rekor = puan > eski;
    kok.innerHTML = `<div class="pp">${C.dis ? GP('menu') : ''}<div class="pp-kart pp-son"><div class="soluk">${OYUN[oyun].ad}</div><div class="yz">${yildizYaz(yildiz)}</div>
      <h3>${puan}</h3><div class="soluk">${rekor && eski ? 'New best score!' : eski ? 'Your best: ' + eski : 'points'}</div>
      <div style="margin-top:10px;font-size:14px">${satir || ''}</div></div>
      <button class="pp-ana" data-o="${oyun}">Play again</button><button class="pp-ana ik" data-x="menu">Other games</button>
      <div class="pp-not" id="ppKayit"></div></div>`;
    window.scrollTo(0, 0);
    const r = await rpc('umal_kitap_oyun_kaydet', { p_unite: U.no, p_oyun: oyun, p_puan: puan, p_yildiz: yildiz });
    const k = kok.querySelector('#ppKayit'); if (k && !(r && r.ok)) k.textContent = r && r.kurulu === false ? 'Scores are not being saved yet.' : 'Your score could not be saved; check your connection.';
    await durumYukle();
  }

  async function tik(ev) {
    const b = ev.target && ev.target.closest ? ev.target.closest('button') : null; if (!b || b.disabled) return; const d = b.dataset;
    if (d.u != null) { U = V.u.find(x => x.no === +d.u); await durumYukle(); return menu(); }
    if (d.x === 'liste') { await durumYukle(); return liste(); }
    if (d.x === 'menu') return menu();
    if (d.mod != null) { T.aktif = d.mod === '1'; return menu(); }
    if (d.o) { T.sira = 0; T.p = [0, 0]; return ({ bosluk, esle, kart, dusen })[d.o](); }
    if (oyunAcik && oyunAcik.tik) oyunAcik.tik(b, d);
  }
  function tus(ev) { if (oyunAcik && oyunAcik.tus) oyunAcik.tus(ev); }

  // ---------------------------------------------------------------- A) boşluk doldurma yarışı
  function bosluk() {
    temizle();
    const N = 15, SURE = 60, L = karistir(U.s).slice(0, N);
    let i = 0, dogru = 0, puan = 0, kalan = SURE, kilit = false, t0 = Date.now();
    const ciz = () => {
      const q = L[i], ops = karistir([q.o[0]].concat(karistir(q.o.slice(1)).slice(0, 3)));
      const parca = esc(q.s).split('----');
      kok.innerHTML = `<div class="pp">${GP('menu', 'Stop')}
        <div class="pp-ser"><span>Question <b>${i + 1}</b> / ${L.length}</span><span id="ppSure">⏱ ${kalan}s</span><span>${T.aktif ? '' : `Score <b>${puan}</b>`}</span></div>
        ${takimBar()}<div class="pp-bar"><b style="width:${i / L.length * 100}%"></b></div>
        <div class="pp-cumle">${parca[0]}<span class="pp-bos" id="ppBos">&nbsp;</span>${parca.slice(1).join('----')}</div>
        <div class="pp-sik">${ops.map(o => `<button data-c="${esc(o)}">${esc(o)}</button>`).join('')}</div>
        <div class="pp-not">Fast answers get bonus points.</div></div>`;
      t0 = Date.now(); kilit = false; if (T.aktif) { kalan = 20; const s = kok.querySelector('#ppSure'); if (s) s.textContent = '⏱ 20s'; }
    };
    oyunAcik = { tik(b, d) {
      if (kilit || d.c == null) return; kilit = true;
      const q = L[i], ok = d.c === q.o[0];
      kok.querySelectorAll('.pp-sik button').forEach(x => { if (x.dataset.c === q.o[0]) x.classList.add('d'); });
      if (!ok) b.classList.add('y');
      const bos = kok.querySelector('#ppBos'); if (bos) bos.textContent = q.o[0];
      if (ok) { const k = 50 + Math.max(0, 30 - Math.round((Date.now() - t0) / 200)); dogru++; puan += k; takimPuan(k); }
      zaman.push(setTimeout(() => { i++; takimSira(); if (i >= L.length) son(); else ciz(); }, ok ? 650 : 1400));
    } };
    let bitti = false;
    const son = () => { if (bitti) return; bitti = true; const y = dogru >= 14 ? 3 : dogru >= 11 ? 2 : dogru >= 8 ? 1 : 0; bitir('bosluk', puan, y, `${dogru} / ${L.length} correct`); };
    zaman.push(setInterval(() => { if (kilit) return; kalan--; const s = kok.querySelector('#ppSure'); if (s) s.textContent = '⏱ ' + Math.max(0, kalan) + 's';
      if (kalan <= 0) { if (!T.aktif) return son(); kilit = true; const q = L[i]; kok.querySelectorAll('.pp-sik button').forEach(x => { if (x.dataset.c === q.o[0]) x.classList.add('d'); });
        const bos = kok.querySelector('#ppBos'); if (bos) bos.textContent = q.o[0]; zaman.push(setTimeout(() => { i++; takimSira(); if (i >= L.length) son(); else ciz(); }, 1400)); } }, 1000));
    ciz();
  }

  // eşleştirme ve kart için: ipucu da cevap da tek olan çiftler (aynı ipucunun iki cevabı karışıklık yaratmasın)
  function tekCiftler(n) {
    const out = [], ip = new Set(), cv = new Set();
    for (const c of karistir(U.c)) { if (ip.has(c.i) || cv.has(c.c)) continue; ip.add(c.i); cv.add(c.c); out.push(c); if (out.length === n) break; }
    return out;
  }

  // ---------------------------------------------------------------- B) eşleştirme
  function esle() {
    temizle();
    const TUR = 3, ADET = 5; let tur = 0, hata = 0, tamam = 0, sol = null, sag = null, P = [], basla = Date.now();
    const ciz = () => {
      P = tekCiftler(ADET); tamam = 0; sol = sag = null;
      const S = karistir(P.map((c, k) => ({ k, t: c.i }))), R = karistir(P.map((c, k) => ({ k, t: c.c })));
      kok.innerHTML = `<div class="pp">${GP('menu', 'Stop')}
        <div class="pp-ser"><span>Round <b>${tur + 1}</b> / ${TUR}</span><span id="ppSure">⏱ 0s</span><span>Mistakes <b id="ppHata">${hata}</b></span></div>
        ${takimBar()}<div class="pp-es">${S.map((s, j) => `<button data-yan="s" data-k="${s.k}">${esc(s.t)}</button><button data-yan="r" data-k="${R[j].k}">${esc(R[j].t)}</button>`).join('')}</div>
        <div class="pp-not">Tap an expression, then its preposition.</div></div>`;
    };
    oyunAcik = { tik(b, d) {
      if (!d.yan) return;
      if (d.yan === 's') { kok.querySelectorAll('[data-yan="s"]').forEach(x => x.classList.remove('s')); sol = b; } else { kok.querySelectorAll('[data-yan="r"]').forEach(x => x.classList.remove('s')); sag = b; }
      b.classList.add('s');
      if (!sol || !sag) return;
      const a = sol, c = sag; sol = sag = null;
      const dogru = a.dataset.k === c.dataset.k || P[+a.dataset.k].c === P[+c.dataset.k].c; if (dogru) takimPuan(40); takimSira();
      if (dogru) { [a, c].forEach(x => { x.classList.remove('s'); x.classList.add('ok'); }); tamam++;
        if (tamam === P.length) { tur++; if (tur >= TUR) son(); else zaman.push(setTimeout(ciz, 350)); } }
      else { hata++; const h = kok.querySelector('#ppHata'); if (h) h.textContent = hata; [a, c].forEach(x => { x.classList.remove('s'); x.classList.add('y'); }); zaman.push(setTimeout(() => [a, c].forEach(x => x.classList.remove('y')), 450)); }
    } };
    const son = () => { const sn = Math.round((Date.now() - basla) / 1000); const puan = Math.max(0, TUR * ADET * 40 - hata * 15 + Math.max(0, 120 - sn) * 3);
      bitir('esle', puan, hata <= 2 ? 3 : hata <= 5 ? 2 : 1, `${hata} mistake${hata === 1 ? '' : 's'} · ${sn} s`); };
    zaman.push(setInterval(() => { const s = kok.querySelector('#ppSure'); if (s) s.textContent = '⏱ ' + Math.round((Date.now() - basla) / 1000) + 's'; }, 1000));
    ciz();
  }

  // ---------------------------------------------------------------- C) kart çevirme
  function kart() {
    temizle();
    const P = tekCiftler(6), K = karistir(P.flatMap((c, k) => [{ k, t: c.i }, { k, t: c.c }]));
    let acik = [], hamle = 0, bulunan = 0, kilit = false, basla = Date.now();
    kok.innerHTML = `<div class="pp">${GP('menu', 'Stop')}
      <div class="pp-ser"><span>Pairs <b id="ppBul">0</b> / ${P.length}</span><span id="ppSure">⏱ 0s</span><span>Moves <b id="ppHam">0</b></span></div>
      ${takimBar()}<div class="pp-hk">${K.map((x, j) => `<button data-j="${j}"></button>`).join('')}</div>
      <div class="pp-not">Each expression goes with its preposition.</div></div>`;
    oyunAcik = { tik(b, d) {
      if (d.j == null || kilit || b.classList.contains('a') || b.classList.contains('ok')) return;
      b.classList.add('a'); b.textContent = K[+d.j].t; acik.push(b);
      if (acik.length < 2) return;
      hamle++; kok.querySelector('#ppHam').textContent = hamle;
      const [x, y] = acik; acik = [];
      if (K[+x.dataset.j].k === K[+y.dataset.j].k) { takimPuan(100); [x, y].forEach(z => { z.classList.remove('a'); z.classList.add('ok'); }); bulunan++; kok.querySelector('#ppBul').textContent = bulunan; if (bulunan === P.length) zaman.push(setTimeout(son, 500)); }
      else { kilit = true; zaman.push(setTimeout(() => { [x, y].forEach(z => { z.classList.remove('a'); z.textContent = ''; }); kilit = false; takimSira(); }, 900)); }
    } };
    const son = () => { const sn = Math.round((Date.now() - basla) / 1000); const puan = Math.max(100, 1200 - (hamle - P.length) * 60 - sn * 2);
      bitir('kart', puan, hamle <= 10 ? 3 : hamle <= 14 ? 2 : 1, `${hamle} moves · ${sn} s`); };
    zaman.push(setInterval(() => { const s = kok.querySelector('#ppSure'); if (s) s.textContent = '⏱ ' + Math.round((Date.now() - basla) / 1000) + 's'; }, 1000));
  }

  // ---------------------------------------------------------------- D) düşen kelime
  function dusen() {
    temizle();
    // ünitede en çok geçen üç edat kutu olur; bir ipucunun ünitede birden çok doğru edatı varsa hepsi kabul edilir
    const say = {}; U.c.forEach(c => { say[c.c] = (say[c.c] || 0) + 1; });
    const KUT = Object.keys(say).sort((a, b) => say[b] - say[a]).slice(0, 3);
    const gecer = {}; U.c.forEach(c => { (gecer[c.i] = gecer[c.i] || new Set()).add(c.c); });
    const W = karistir(U.c.filter(c => KUT.includes(c.c))).filter((c, j, a) => a.findIndex(z => z.i === c.i) === j).slice(0, 20);
    let i = 0, can = 3, dogru = 0, puan = 0, y = 0, hiz = 0, son_t = 0, bekle = false;
    kok.innerHTML = `<div class="pp">${GP('menu', 'Stop')}
      <div class="pp-ser"><span>${T.aktif ? '' : 'Lives <b id="ppCan">♥♥♥</b>'}</span><span><b id="ppSira">1</b> / ${W.length}</span><span${T.aktif ? ' style="visibility:hidden"' : ''}>Score <b id="ppPuan">0</b></span></div>
      ${takimBar()}<div class="pp-dus" id="ppDus"><div class="pp-kel" id="ppKel"></div><div class="pp-kut">${KUT.map(k => `<button data-b="${esc(k)}">${esc(k)}</button>`).join('')}</div></div>
      <div class="pp-not">Tap the right box before the word lands. Keyboard: ← ↓ →</div></div>`;
    const alan = kok.querySelector('#ppDus'), kel = kok.querySelector('#ppKel');
    const yeni = () => { if (i >= W.length || (can <= 0 && !T.aktif)) return son(); kel.className = 'pp-kel'; kel.textContent = W[i].i; y = 8; hiz = 55 + i * 3; bekle = false; kok.querySelector('#ppSira').textContent = i + 1; son_t = performance.now(); raf = requestAnimationFrame(adim); };
    const adim = t => {
      if (bekle) return; const dt = Math.min(64, t - son_t) / 1000; son_t = t; y += hiz * dt;
      const dip = alan.clientHeight - 86; kel.style.top = y + 'px';
      if (y >= dip) return sonuc(null);
      raf = requestAnimationFrame(adim);
    };
    const sonuc = kutu => {
      if (bekle) return; bekle = true; cancelAnimationFrame(raf);
      const w = W[i], ok = kutu != null && gecer[w.i].has(kutu);
      if (ok) { const k = 50 + Math.max(0, Math.round((alan.clientHeight - 86 - y) / 6)); dogru++; puan += k; takimPuan(k); } else if (!T.aktif) can--;
      takimSira();
      kel.className = 'pp-kel ' + (ok ? 'd' : 'y'); kel.textContent = w.i.replace('…', w.c);
      kok.querySelector('#ppPuan').textContent = puan; if (kok.querySelector('#ppCan')) kok.querySelector('#ppCan').textContent = '♥'.repeat(Math.max(0, can)) + '♡'.repeat(3 - Math.max(0, can));
      i++; zaman.push(setTimeout(yeni, ok ? 550 : 1300));
    };
    oyunAcik = { tik(b, d) { if (d.b != null) sonuc(d.b); }, tus(ev) { const k = { ArrowLeft: 0, ArrowDown: 1, ArrowRight: 2 }[ev.key]; if (k != null && KUT[k] != null) { ev.preventDefault(); sonuc(KUT[k]); } } };
    document.addEventListener('keydown', tus);
    let bitti = false;
    const son = () => { if (bitti) return; bitti = true; const yz = dogru >= 19 ? 3 : dogru >= 16 ? 2 : dogru >= 12 ? 1 : 0; bitir('dusen', puan, yz, `${dogru} / ${W.length} correct`); };
    yeni();
  }

  window.UmalPrep = { ac, kapat };
})();
