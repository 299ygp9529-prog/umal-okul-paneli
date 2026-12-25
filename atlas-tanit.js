/* 24 Aralık 2026 (Ahmet): "Atlas'ı tanı" — Atlas tanıtım videosu ("Atlas ne yapar, ne yapmaz", 2 dk 53 sn, YouTube liste dışı).
   Ana sayfada kart; dokununca video Atlas'ın içinde (tam ekran katman, tek Geri) oynar. Kart izlenince o cihazda kalkar ("İzleyince kalksın").
   Yük: ana sayfaya yalnız SVG; oynatıcı (youtube-nocookie) yalnız dokununca kurulur, Geri'de kaldırılır. Supabase'e istek yok.
   Öğrenci, öğretmen/idare/kurucu/rehberlik ve veli sayfaları bu tek dosyayı kullanır (aynı görünüm). */
(function () {
  if (window.UmalTanit) return;
  const VID = 'k2hT1Lfk-dk', AN = 'umalTanitIzledi', BAS = "Atlas'ı tanı", ALT = 'Atlas ne yapar, ne yapmaz · 2 dk 53 sn';
  let logo = 'okul-logo.webp';
  try { const s = document.currentScript && document.currentScript.src; if (s) logo = new URL('okul-logo.webp', s).href; } catch (e) {}
  const izledi = () => { try { return localStorage.getItem(AN) === '1'; } catch (e) { return false; } };
  const IK = (w = 24) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10.2 9.3v5.4l4.6-2.7z"/></svg>`;
  const OK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
  const GERI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>';
  const css = `
.atn-kart { display: flex !important; align-items: center; gap: 12px; width: 100%; text-align: left; color: #fff; font: inherit; cursor: pointer; padding: 12px !important; border-radius: 18px; box-sizing: border-box; }
.atn-kart:not(.kart) { background: rgba(127,178,255,.09); border: 1px solid rgba(127,178,255,.24); margin: 0 0 10px; }
.atn-kart .atn-ik { width: 44px; height: 44px; border-radius: 12px; background: rgba(34,232,255,.12); color: #22e8ff; display: flex; align-items: center; justify-content: center; flex: none; }
.atn-kart .atn-m { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.atn-kart .atn-m b { font-size: 15px; line-height: 1.3; } .atn-kart .atn-m small { font-size: 12px; line-height: 1.35; color: #cfdcec; }
.atn-kart .atn-ok { width: 34px; height: 34px; border-radius: 10px; background: rgba(127,178,255,.12); color: #eaf6ff; display: flex; align-items: center; justify-content: center; flex: none; }
.atn-kart:active { transform: scale(.98); }
.tumu-menu > .atn-kart { flex: none; }
.atn-sat .atn-ik { width: 36px; height: 36px; border-radius: 10px; } .atn-sat .atn-ik svg { width: 20px; height: 20px; }
.atn-ekran { position: fixed; inset: 0; z-index: 2147483000; background: #0d1726; color: #fff; overflow-y: auto; -webkit-overflow-scrolling: touch; font: 16px/1.45 -apple-system, "Segoe UI", system-ui, sans-serif; }
.atn-ekran::before { content: ''; position: fixed; inset: 0; pointer-events: none; background: url("${logo}") center 50% / min(86vw, 420px) no-repeat; opacity: .07; }
.atn-ic { position: relative; max-width: 1100px; margin: 0 auto; padding: calc(16px + env(safe-area-inset-top, 0px)) 16px calc(24px + env(safe-area-inset-bottom, 0px)); }
.atn-ust { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 10px; margin-bottom: 14px; }
.atn-ust h1 { margin: 0; font-size: 22px; font-weight: 700; text-align: center; white-space: nowrap; }
.atn-geri { justify-self: start; display: inline-flex; align-items: center; gap: 4px; height: 36px; padding: 0 15px 0 9px; border-radius: 999px; background: linear-gradient(180deg, #1a2c48, #13213a); border: 1px solid rgba(127,178,255,.38); color: #d6e6ff; font: inherit; font-size: 15px; cursor: pointer; }
.atn-geri svg { width: 19px; height: 19px; color: #7fb2ff; flex: none; } .atn-geri:active { transform: scale(.96); }
.atn-vid { position: relative; width: min(100%, calc((100vh - 220px) * 16 / 9)); min-width: min(100%, 320px); margin: 0 auto 12px; padding-top: 0; aspect-ratio: 16 / 9; border-radius: 12px; overflow: hidden; background: #000; }
@supports not (aspect-ratio: 16 / 9) { .atn-vid { height: 0; padding-top: 56.25%; width: 100%; } }
.atn-vid iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
.atn-bilgi { width: min(100%, calc((100vh - 220px) * 16 / 9)); min-width: min(100%, 320px); margin: 0 auto; box-sizing: border-box; background: rgba(127,178,255,.09); border: 1px solid rgba(127,178,255,.24); border-radius: 18px; padding: 12px 14px; }
.atn-bilgi b { display: block; font-size: 15px; } .atn-bilgi small { display: block; font-size: 12px; color: #cfdcec; margin-top: 2px; }
html.atn-acik, html.atn-acik body { overflow: hidden !important; }`;
  const stil = () => { if (document.getElementById('atnStil')) return; const s = document.createElement('style'); s.id = 'atnStil'; s.textContent = css; document.head.appendChild(s); };
  // Kart: izlendiyse boş döner. kartSinif: sayfanın kendi kutu sınıfı (ör. 'kart' — saydam kutu kuralı o sayfadan gelir)
  function kart(kartSinif) { if (izledi()) return ''; stil();
    return `<button type="button" class="${kartSinif ? kartSinif + ' ' : ''}atn-kart" data-atn aria-label="${BAS}"><span class="atn-ik">${IK()}</span><span class="atn-m"><b>${BAS}</b><small>${ALT}</small></span><span class="atn-ok">${OK}</span></button>`; }
  // Ayarlar satırı (izlense de kalır): sayfanın satır sınıfıyla
  function satir(satirSinif) { stil();
    return `<button type="button" class="${satirSinif ? satirSinif + ' ' : ''}atn-kart atn-sat" data-atn><span class="atn-ik">${IK()}</span><span class="atn-m"><b>${BAS}</b><small>Atlas ne yapar, ne yapmaz · videoyu yeniden izle</small></span><span class="atn-ok">${OK}</span></button>`; }
  function kapat() { const e = document.querySelector('.atn-ekran'); if (e) e.remove(); document.documentElement.classList.remove('atn-acik'); document.removeEventListener('keydown', tus, true); }
  function tus(ev) { if (ev.key === 'Escape') { ev.preventDefault(); kapat(); } }
  function ac() { stil(); kapat();
    try { localStorage.setItem(AN, '1'); } catch (e) {}
    document.querySelectorAll('.atn-kart[data-atn]:not(.atn-sat)').forEach(k => { const p = k.parentElement; k.remove(); if (p && p.classList.contains('atn-yer') && !p.children.length) p.innerHTML = ''; });   // izleyince kalksın
    const e = document.createElement('div'); e.className = 'atn-ekran'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', BAS);
    e.innerHTML = `<div class="atn-ic"><div class="atn-ust"><button type="button" class="atn-geri" data-atn-geri>${GERI}Geri</button><h1>${BAS}</h1><span></span></div>
      <div class="atn-vid"><iframe src="https://www.youtube-nocookie.com/embed/${VID}?autoplay=1&playsinline=1&rel=0&modestbranding=1" title="${BAS}" allow="autoplay; accelerometer; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>
      <div class="atn-bilgi"><b>Atlas ne yapar, ne yapmaz</b><small>2 dk 53 sn · tam ekran için videodaki düğme</small></div></div>`;
    e.addEventListener('click', ev => { if (ev.target.closest('[data-atn-geri]')) { ev.preventDefault(); ev.stopPropagation(); kapat(); } });
    document.body.appendChild(e); document.documentElement.classList.add('atn-acik'); document.addEventListener('keydown', tus, true);
    try { e.querySelector('[data-atn-geri]').focus({ preventScroll: true }); } catch (x) {}
  }
  // Kart ya da satıra dokunuş: sayfanın kendi tıklama dinleyicilerinden önce (yakalama aşaması)
  document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-atn]'); if (!b) return; ev.preventDefault(); ev.stopPropagation(); ac(); }, true);
  window.UmalTanit = { kart, satir, ac, kapat, izledi, stil };
})();
