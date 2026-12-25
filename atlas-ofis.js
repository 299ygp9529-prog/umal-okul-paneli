/* 25 Aralık 2026 (Ahmet): Atlas Ofisi — Atlas'ın yapay zekâ ekibinin 3B ofisi (ofis.html).
   Öğrenci ana sayfasında bir kez kart olarak görünür, açılınca kalkar; Ayarlar'da satır kalır.
   Yük: ana sayfaya yalnız kart; 3B sayfa (three.js) yalnız dokununca iner, Geri'de kaldırılır. Supabase'e istek yok.
   Görünüm atlas-tanit.js'ten gelir (aynı kart, aynı Geri). */
(function () {
  if (window.UmalOfis || !window.UmalTanit) return;
  const AN = 'umalOfisGezdi', BAS = 'Atlas Ofisi';
  let adres = 'ofis.html?v=1';
  try { const s = document.currentScript && document.currentScript.src; if (s) adres = new URL('ofis.html' + new URL(s).search, s).href; } catch (e) {}
  const gezdi = () => { try { return localStorage.getItem(AN) === '1'; } catch (e) { return false; } };
  const IK = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v15M16 9h3a1 1 0 0 1 1 1v10M3 20h18M8 7h4M8 11h4M8 15h4"/></svg>';
  const OK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
  const GERI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>';
  const css = `.ofs-ekran { overflow: hidden; display: flex; flex-direction: column; }
.ofs-ekran .atn-ust { position: relative; flex: none; margin: 0; padding: calc(12px + env(safe-area-inset-top, 0px)) 16px 12px; }
.ofs-ekran iframe { position: relative; flex: 1; width: 100%; min-height: 0; border: 0; background: #070d18; margin-bottom: env(safe-area-inset-bottom, 0px); }`;
  const stil = () => { UmalTanit.stil(); if (document.getElementById('ofsStil')) return; const s = document.createElement('style'); s.id = 'ofsStil'; s.textContent = css; document.head.appendChild(s); };
  const ic = alt => `<span class="atn-ik">${IK}</span><span class="atn-m"><b>${BAS}</b><small>${alt}</small></span><span class="atn-ok">${OK}</span>`;
  function kart(kartSinif) { if (gezdi()) return ''; stil();
    return `<button type="button" class="${kartSinif ? kartSinif + ' ' : ''}atn-kart ofs-kart" data-ofis aria-label="${BAS}">${ic('Atlas’ın yapay zekâ ekibini gez')}</button>`; }
  function satir(satirSinif) { stil();
    return `<button type="button" class="${satirSinif ? satirSinif + ' ' : ''}atn-kart atn-sat" data-ofis>${ic('Atlas’ın yapay zekâ ekibini gez')}</button>`; }
  function kapat() { const e = document.querySelector('.ofs-ekran'); if (!e) return; e.remove(); document.documentElement.classList.remove('atn-acik'); document.removeEventListener('keydown', tus, true); }
  function tus(ev) { if (ev.key === 'Escape') { ev.preventDefault(); kapat(); } }
  function ac() { stil(); kapat();
    try { localStorage.setItem(AN, '1'); } catch (e) {}
    document.querySelectorAll('.ofs-kart').forEach(k => { const p = k.parentElement; k.remove(); if (p && p.classList.contains('atn-yer') && !p.children.length) p.innerHTML = ''; });
    const e = document.createElement('div'); e.className = 'atn-ekran ofs-ekran'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', BAS);
    e.innerHTML = `<div class="atn-ust"><button type="button" class="atn-geri" data-ofis-geri>${GERI}Geri</button><h1>${BAS}</h1><span></span></div><iframe src="${adres}" title="${BAS}"></iframe>`;
    e.addEventListener('click', ev => { if (ev.target.closest('[data-ofis-geri]')) { ev.preventDefault(); ev.stopPropagation(); kapat(); } });
    document.body.appendChild(e); document.documentElement.classList.add('atn-acik'); document.addEventListener('keydown', tus, true);
  }
  document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-ofis]'); if (!b) return; ev.preventDefault(); ev.stopPropagation(); ac(); }, true);
  window.addEventListener('popstate', kapat);
  window.UmalOfis = { kart, satir, ac, kapat, gezdi };
})();
