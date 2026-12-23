// 23 Aralık 2026: ödeve yüklenen PDF tarayıcıda değil Atlas'ın içinde açılır (adres görünmez). Panel, öğrenci ve veli ortak kullanır.
// Sayfalar yalnız görünür olunca çizilir (uzun PDF'de telefon donmasın).
(() => {
  if (window.atlasPdfAc) return;
  const KOK = new URL('.', document.currentScript.src);
  let pj = null;
  window.atlasPdfAc = async (url, baslik) => {
    const eski = document.getElementById('atlasPdf'); if (eski) eski.remove();
    const el = document.createElement('div'); el.id = 'atlasPdf'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#0d1726;display:flex;flex-direction:column';
    el.innerHTML = '<div style="display:flex;align-items:center;gap:12px;padding:calc(env(safe-area-inset-top) + 10px) 14px 10px;border-bottom:1px solid #2a4468;background:#13233a;color:#e9f2ff">'
      + '<button type="button" aria-label="Kapat" style="flex:none;width:42px;height:42px;border-radius:12px;border:1px solid #2a4468;background:#0f1b2f;color:#e9f2ff;display:flex;align-items:center;justify-content:center;cursor:pointer"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'
      + '<b style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:16px"></b></div>'
      + '<div data-ic style="flex:1;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:10px 10px calc(env(safe-area-inset-bottom) + 20px)"><div data-durum style="color:#9fb3cc;text-align:center;padding:30px">Açılıyor…</div></div>';
    el.querySelector('b').textContent = baslik || 'PDF';
    document.body.appendChild(el);
    let goz = null; const kapat = () => { if (goz) goz.disconnect(); el.remove(); };
    el.querySelector('button').onclick = kapat;
    const ic = el.querySelector('[data-ic]');
    try {
      if (!pj) { pj = await import(new URL('soru/pdf.min.mjs', KOK).href); pj.GlobalWorkerOptions.workerSrc = new URL('soru/pdf.worker.min.mjs', KOK).href; }
      const doc = await pj.getDocument({ url }).promise;
      if (!el.isConnected) return;
      ic.innerHTML = '';
      const gen = Math.min(900, ic.clientWidth - 20), dpr = Math.min(2, window.devicePixelRatio || 1), ilk = (await doc.getPage(1)).getViewport({ scale: 1 });
      const ciz = async kap => { const p = await doc.getPage(+kap.dataset.s), v0 = p.getViewport({ scale: 1 }), v = p.getViewport({ scale: gen / v0.width * dpr }), cv = document.createElement('canvas');
        cv.width = v.width; cv.height = v.height; cv.style.cssText = 'display:block;width:100%'; kap.style.aspectRatio = v0.width + ' / ' + v0.height;
        await p.render({ canvasContext: cv.getContext('2d'), viewport: v }).promise; kap.appendChild(cv); };
      goz = new IntersectionObserver(L => L.forEach(x => { if (x.isIntersecting) { goz.unobserve(x.target); ciz(x.target).catch(() => {}); } }), { root: ic, rootMargin: '600px' });
      for (let i = 1; i <= doc.numPages; i++) { const kap = document.createElement('div'); kap.dataset.s = i; kap.style.cssText = `width:100%;max-width:${gen}px;margin:0 auto 10px;background:#fff;aspect-ratio:${ilk.width} / ${ilk.height}`; ic.appendChild(kap); goz.observe(kap); }
    } catch (e) { if (el.isConnected) ic.innerHTML = '<div style="color:#ff8a95;text-align:center;padding:30px">PDF açılamadı. İnternet bağlantısını kontrol edip yeniden deneyin.</div>'; }
  };
  // "PDF'i aç" düğmeleri (a.od-pdfac)
  document.addEventListener('click', ev => { const a = ev.target.closest && ev.target.closest('a.od-pdfac'); if (!a) return; ev.preventDefault(); ev.stopPropagation(); window.atlasPdfAc(a.href, a.dataset.ad || 'PDF'); }, true);
})();
