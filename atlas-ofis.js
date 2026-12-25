/* 25 Aralık 2026 (Ahmet: "Atlası Ziyaret et şeklinde atlas ofisi öğrenciler telefonlarından da izleyebilseler" / "Evet, ekle"): öğrenci ana sayfasında
   "Atlas'ı ziyaret et" kutusu. Dokununca ofis.html (Atlas Ofisi, öğrenci sürümü) tam ekran açılır; ofis yalnız açılınca yüklenir ve telefonda çizilir.
   Kutu kalıcıdır (izleyince kalkmaz). Ana sayfaya yalnız SVG; Supabase'e istek yok. Görünüm atlas-tanit.js kartıyla aynı. */
(function () {
  if (window.UmalOfis) return;
  const BAS = "Atlas'ı ziyaret et", ALT = "Atlas'ı hazırlayan ekibin ofisi · son yenilikler";
  let adres = 'ofis.html';
  try { const s = document.currentScript && document.currentScript.src; if (s) adres = new URL('ofis.html', s).href; } catch (e) {}
  const IK = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M9.5 21v-3.5h5V21M8.5 7.5h2M13.5 7.5h2M8.5 11.5h2M13.5 11.5h2"/></svg>';
  const OK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
  const css = `
.aof-kart { display: flex !important; align-items: center; gap: 12px; width: 100%; text-align: left; color: #fff; font: inherit; cursor: pointer; padding: 12px !important; border-radius: 18px; box-sizing: border-box; }
.aof-kart:not(.kart) { background: rgba(127,178,255,.09); border: 1px solid rgba(127,178,255,.24); margin: 0 0 10px; }
.aof-kart .aof-ik { width: 44px; height: 44px; border-radius: 12px; background: rgba(34,232,255,.12); color: #22e8ff; display: flex; align-items: center; justify-content: center; flex: none; }
.aof-kart .aof-m { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.aof-kart .aof-m b { font-size: 15px; line-height: 1.3; } .aof-kart .aof-m small { font-size: 12px; line-height: 1.35; color: #cfdcec; }
.aof-kart .aof-ok { width: 34px; height: 34px; border-radius: 10px; background: rgba(127,178,255,.12); color: #eaf6ff; display: flex; align-items: center; justify-content: center; flex: none; }
.aof-kart:active { transform: scale(.98); }`;
  const stil = () => { if (document.getElementById('aofStil')) return; const s = document.createElement('style'); s.id = 'aofStil'; s.textContent = css; document.head.appendChild(s); };
  function kart(kartSinif) { stil();
    return `<button type="button" class="${kartSinif ? kartSinif + ' ' : ''}aof-kart" data-aof aria-label="${BAS}"><span class="aof-ik">${IK}</span><span class="aof-m"><b>${BAS}</b><small>${ALT}</small></span><span class="aof-ok">${OK}</span></button>`; }
  function ac() { location.href = adres; }
  document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-aof]'); if (!b) return; ev.preventDefault(); ev.stopPropagation(); ac(); }, true);
  window.UmalOfis = { kart, ac };
})();
