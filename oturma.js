// 25 Aralık 2026: 11-I oturma planı. Sınıf öğretmeni öğrenci fotoğrafını sürükleyip sıraya bırakır (ya da önce öğrenciye, sonra sıraya dokunur).
// Yalnız bölüm açılınca yüklenir. Sıra numaraları panelin ve tahtanın mevcut sınıf düzeniyle aynıdır.
window.UmalOturma = (() => {
  const SINIF = '11-I';
  async function ac(X) {
    const { sb, esc, foto, baslik, uyar, kutu } = X;
    kutu.innerHTML = `<h1>${SINIF} Oturma Planı</h1><div class="soluk">Yükleniyor…</div>`;
    const [ogr, r] = await Promise.all([X.ogrenciler(SINIF), sb.rpc('umal_oturma_oku', { p_sinif: SINIF })]);
    if (!kutu.isConnected || X.bolum() !== 'oturma') return;
    const v = r.data;
    if (r.error || !v || !v.ok) { kutu.innerHTML = `<h1>${SINIF} Oturma Planı</h1><div class="kart soluk">${esc(r.error ? 'Plan okunamadı. İnterneti kontrol edip yeniden deneyin.' : v && v.hata)}</div>`; return; }
    const O = new Map(ogr.map(o => [String(o.no), o]));
    const lay = X.duzen(SINIF, ogr.map((_, i) => ({ sira: i + 1 })));
    const Y = {};   // sıra no -> okul no
    Object.entries(v.yerler || {}).forEach(([no, s]) => { if (O.has(no) && lay.seats.has(+s)) Y[+s] = no; });
    let secili = null, degisti = false;
    const xs = [...new Set(lay.desks.map(d => d[0]))].sort((a, b) => a - b);
    const kisi = (no, yer) => { const o = O.get(no); return `<button type="button" class="op-ogr${secili === no ? ' sec' : ''}" data-no="${esc(no)}"${yer ? ` data-yer="${yer}"` : ''}>${foto(no, o.ad)}<b>${esc(baslik(String(o.ad).trim().split(/\s+/)[0]))}</b></button>`; };
    function ciz() {
      const yerli = new Set(Object.values(Y)), bos = ogr.filter(o => !yerli.has(String(o.no)));
      const masalar = lay.desks.map(([x, y, w, ns]) => `<div class="op-masa" style="grid-column:${xs.indexOf(x) + 1};grid-row:${y + 1}">${ns.map(n => Y[n] ? kisi(Y[n], n) : `<button type="button" class="op-bos" data-yer="${n}">${n}</button>`).join('')}</div>`).join('');
      kutu.innerHTML = `<h1>${SINIF} Oturma Planı</h1>
        <div class="soluk kucuk">Fotoğrafı tutup sıraya sürükleyin ya da önce öğrenciye, sonra sıraya dokunun. Kaydettiğiniz plan sınıf tahtasında görünür.</div>
        <div class="kart op-kart"><div class="op-on">${lay.on.map(a => `<span>${esc(a[0])}</span>`).join('')}</div>
          <div class="op-sinif" style="grid-template-columns:repeat(${xs.length},minmax(0,1fr))">${masalar}</div></div>
        <div class="kart op-kart op-tepsi" data-tepsi="1"><b>Yerleşmeyen öğrenciler · ${bos.length}</b><div>${bos.map(o => kisi(String(o.no))).join('') || '<span class="soluk">Herkes yerleşti.</span>'}</div></div>
        <button type="button" class="op-kaydet"${degisti ? '' : ' disabled'}>${degisti ? 'Planı kaydet' : 'Plan kayıtlı'}</button>
        ${v.bildirimler.length ? `<div class="kart op-kart"><b>Bugün yanlış yerde oturanlar</b>${v.bildirimler.map(b => `<div>${esc(b.zaman)} · ${esc(baslik((O.get(String(b.no)) || { ad: b.no }).ad))}</div>`).join('')}</div>` : ''}`;
      bagla(); X.fotoDoldur(ogr.map(o => String(o.no)));
    }
    function tasi(no, hedef) {   // hedef: sıra numarası ya da null (tepsiye)
      const eski = Object.keys(Y).find(k => Y[k] === no);
      if (hedef && String(hedef) === eski) return;
      const oradaki = hedef ? Y[hedef] : null;
      if (eski) delete Y[eski];
      if (hedef) { Y[hedef] = no; if (oradaki && eski) Y[eski] = oradaki; }   // dolu sıraya bırakılınca yer değiştirirler
      degisti = true;
    }
    function bagla() {
      kutu.querySelectorAll('.op-ogr, .op-bos').forEach(el => el.addEventListener('pointerdown', e => {
        const no = el.dataset.no; if (!no) return;
        const bx = e.clientX, by = e.clientY; let hayalet = null;
        const oyna = ev => {
          if (!hayalet && Math.hypot(ev.clientX - bx, ev.clientY - by) < 8) return;
          if (!hayalet) { hayalet = el.cloneNode(true); hayalet.className = 'op-ogr op-hayalet'; document.body.appendChild(hayalet); }
          hayalet.style.left = ev.clientX + 'px'; hayalet.style.top = ev.clientY + 'px';
          if (ev.clientY > innerHeight - 90) scrollBy(0, 12); else if (ev.clientY < 90) scrollBy(0, -12);
        };
        const bitir = ev => {
          removeEventListener('pointermove', oyna); removeEventListener('pointerup', bitir); removeEventListener('pointercancel', bitir);
          if (!hayalet) return;
          hayalet.remove(); el.dataset.suruklendi = '1';
          if (ev.type === 'pointercancel') return;
          const u = document.elementFromPoint(ev.clientX, ev.clientY), yer = u && u.closest('[data-yer]'), tepsi = u && u.closest('[data-tepsi]');
          if (yer) tasi(no, +yer.dataset.yer); else if (tepsi) tasi(no, null); else return;
          secili = null; ciz();
        };
        addEventListener('pointermove', oyna); addEventListener('pointerup', bitir); addEventListener('pointercancel', bitir);
      }));
      kutu.querySelectorAll('.op-ogr, .op-bos').forEach(el => el.onclick = () => {
        if (el.dataset.suruklendi) return;
        const no = el.dataset.no, yer = el.dataset.yer ? +el.dataset.yer : null;
        if (secili && secili !== no && yer) { tasi(secili, yer); secili = null; }
        else secili = no && secili !== no ? no : null;
        ciz();
      });
      const t = kutu.querySelector('[data-tepsi]');
      t.onclick = e => { if (secili && !e.target.closest('.op-ogr')) { tasi(secili, null); secili = null; ciz(); } };
      const k = kutu.querySelector('.op-kaydet');
      k.onclick = async () => {
        k.disabled = true; k.textContent = 'Kaydediliyor…';
        const yerler = Object.fromEntries(Object.entries(Y).map(([s, no]) => [no, +s]));
        const { data, error } = await sb.rpc('umal_oturma_yaz', { p_sinif: SINIF, p_yerler: yerler });
        if (error || !data || !data.ok) { uyar('Kaydedilemedi: ' + (error ? 'internet bağlantısı' : data && data.hata)); k.disabled = false; k.textContent = 'Planı kaydet'; return; }
        degisti = false; ciz();
      };
    }
    ciz();
  }
  return { ac };
})();
