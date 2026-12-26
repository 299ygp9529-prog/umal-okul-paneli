// 25 Aralık 2026: 11-I oturma planı. 26 Aralık 2026: her sınıf — sınıf öğretmeni kendi sınıfını, idare bütün sınıfları kurar.
// Öğretmen öğrenci fotoğrafını sürükleyip sıraya bırakır (ya da önce öğrenciye, sonra sıraya dokunur). Yalnız bölüm açılınca yüklenir.
// Sıra düzeni (sütun × sıra) Kelebek salon düzeninden ayrıdır, ona dokunmaz. Numaralama tahtayla aynı: 1. sütun önden arkaya, 2. arkadan öne…
window.UmalOturma = (() => {
  const SUTUN = [2, 5], SIRA = [3, 8];
  const masalar = (c, r) => { const d = []; for (let x = 0; x < c; x++) for (let y = 0; y < r; y++) { const rr = x % 2 ? r - 1 - y : y, n = x * r * 2 + rr * 2 + 1; d.push([x, y, [n, n + 1]]); } return d; };
  const duzenAl = (d, n) => { const c = Math.min(SUTUN[1], Math.max(SUTUN[0], +(d && d.sutun) || 4)); const r = d && +d.sira ? Math.min(SIRA[1], Math.max(SIRA[0], +d.sira)) : Math.max(5, Math.ceil(Math.max(1, n) / (c * 2))); return { sutun: c, sira: r }; };
  const IK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  const EKSI = IK + '<path d="M6 12h12"/></svg>', ARTI = IK + '<path d="M6 12h12M12 6v12"/></svg>';
  async function ac(X) {
    const { sb, esc, foto, baslik, uyar, kutu } = X;
    const bas = h => `<h1>Oturma Planı</h1>${h}`;
    kutu.innerHTML = bas('<div class="soluk">Yükleniyor…</div>');
    const siniflar = await X.siniflar();
    if (!kutu.isConnected || X.bolum() !== 'oturma') return;
    if (!siniflar.length) { kutu.innerHTML = bas('<div class="kart soluk">Oturma planını sınıf öğretmeni ve idare kurar. Ders programında sınıf öğretmeni olduğunuz bir sınıf görünmüyor.</div>'); return; }
    let sinif = siniflar.includes(X.secili()) ? X.secili() : siniflar[0];
    let ogr = [], O = new Map(), Y = {}, duzen = null, bildirim = [], secili = null, degisti = false, yuklu = false, DV = new Set();   // DV: sürekli devamsız (planda görünmez)
    const ust = () => siniflar.length > 1 ? `<div class="cipler op-sinif-sec">${siniflar.map(s => `<button type="button" class="cip${s === sinif ? ' secili' : ''}" data-opsinif="${esc(s)}">${esc(s)}</button>`).join('')}</div>` : '';
    async function yukle() {
      yuklu = false; secili = null; degisti = false;
      kutu.innerHTML = bas(ust() + '<div class="soluk">Yükleniyor…</div>'); sinifSecBagla();
      const s0 = sinif;
      const [L, r] = await Promise.all([X.ogrenciler(sinif), sb.rpc('umal_oturma_oku', { p_sinif: sinif })]);
      if (!kutu.isConnected || X.bolum() !== 'oturma' || s0 !== sinif) return;
      const v = r.data;
      if (r.error || !v || !v.ok) { kutu.innerHTML = bas(ust() + `<div class="kart soluk">${esc(r.error ? 'Plan okunamadı. İnterneti kontrol edip yeniden deneyin.' : v && v.hata)}</div>`); sinifSecBagla(); return; }
      ogr = L; O = new Map(ogr.map(o => [String(o.no), o])); duzen = duzenAl(v.duzen, ogr.length); bildirim = v.bildirimler || [];
      DV = new Set((v.devamsiz || []).map(String).filter(no => O.has(no)));
      const top = duzen.sutun * duzen.sira * 2; Y = {};
      Object.entries(v.yerler || {}).forEach(([no, s]) => { if (O.has(no) && !DV.has(no) && +s >= 1 && +s <= top && !Y[+s]) Y[+s] = no; });
      yuklu = true; X.sakla(sinif); ciz();
    }
    const yerKart = (no, n) => { const o = O.get(no); return `<button type="button" class="op-ogr op-yer${secili === no ? ' sec' : ''}" data-no="${esc(no)}" data-yer="${n}" aria-label="${esc(baslik(o.ad))}, sıra ${n}">${foto(no, o.ad)}<i class="op-no">${n}</i></button>`; };
    const tepsiKart = no => { const o = O.get(no); return `<button type="button" class="op-ogr op-cip${secili === no ? ' sec' : ''}" data-no="${esc(no)}">${foto(no, o.ad)}<span>${esc(baslik(o.ad))}</span></button>`; };
    function bilgi() {
      if (!secili) return 'Öğrenciye dokunun, sonra boş sıraya dokunun. Fotoğrafı tutup sürükleyebilirsiniz.';
      const o = O.get(secili), yer = Object.keys(Y).find(k => Y[k] === secili);
      return `${baslik(o.ad)}${yer ? ' · sıra ' + yer : ''} · şimdi gideceği sıraya dokunun`;
    }
    function ciz() {
      const top = duzen.sutun * duzen.sira * 2;
      const yerli = new Set(Object.values(Y)), bos = ogr.filter(o => !yerli.has(String(o.no)) && !DV.has(String(o.no)));
      const dvL = ogr.filter(o => DV.has(String(o.no))), dvSec = ogr.filter(o => !DV.has(String(o.no)));
      const mh = masalar(duzen.sutun, duzen.sira).map(([x, y, ns]) => `<div class="op-masa" style="grid-column:${x + 1};grid-row:${y + 1}">${ns.map(n => Y[n] ? yerKart(Y[n], n) : `<button type="button" class="op-bos" data-yer="${n}" aria-label="Boş sıra ${n}">${n}</button>`).join('')}</div>`).join('');
      const eksik = Math.max(0, ogr.length - DV.size - top);
      kutu.innerHTML = bas(`${ust()}
        <div class="soluk kucuk op-ozet">${esc(sinif)} · ${ogr.length} öğrenci · ${top} yer · ${yerli.size} öğrenci yerinde${DV.size ? ` · ${DV.size} sürekli devamsız` : ''}${eksik ? ` · ${eksik} öğrenci için sıra yetmiyor` : ''}</div>
        <div class="kart op-kart op-ayar">
          <div class="op-ayar-s"><span>Sütun</span><div class="op-adim"><button type="button" class="op-ab" data-opd="c-" aria-label="Sütun azalt">${EKSI}</button><b>${duzen.sutun}</b><button type="button" class="op-ab" data-opd="c+" aria-label="Sütun artır">${ARTI}</button></div></div>
          <div class="op-ayar-s"><span>Sıra (önden arkaya)</span><div class="op-adim"><button type="button" class="op-ab" data-opd="r-" aria-label="Sıra azalt">${EKSI}</button><b>${duzen.sira}</b><button type="button" class="op-ab" data-opd="r+" aria-label="Sıra artır">${ARTI}</button></div></div>
        </div>
        <div class="kart op-kart"><div class="op-on"><span class="op-on-m">Öğretmen masası</span><span class="op-on-t">Tahta</span><span class="op-on-k">Kapı</span></div>
          <div class="op-govde"><span class="op-yan">Cam</span><div class="op-sinif" style="grid-template-columns:repeat(${duzen.sutun},minmax(0,1fr))">${mh}</div><span class="op-yan op-yan-s">Duvar</span></div>
          <div class="op-bilgi" aria-live="polite">${esc(bilgi())}</div></div>
        <div class="kart op-kart op-tepsi" data-tepsi="1"><b>Yerleşmeyen öğrenciler · ${bos.length}</b><div>${bos.map(o => tepsiKart(String(o.no))).join('') || '<span class="soluk">Herkes yerleşti.</span>'}</div></div>
        <div class="kart op-kart op-dv"><b>Sürekli devamsız · ${DV.size}</b>
          <div class="soluk kucuk">İşaretli öğrenci tahtadaki planda görünmez, her derste kendiliğinden yok yazılır. Gelirse o ders yoklamada geldi yapılır.</div>
          <div class="op-dv-l">${dvL.map(o => `<span class="op-dv-c">${foto(String(o.no), o.ad)}<span>${esc(baslik(o.ad))}</span><button type="button" class="op-dv-x" data-dvsil="${esc(String(o.no))}" aria-label="${esc(baslik(o.ad))} işaretini kaldır"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button></span>`).join('')}</div>
          <div class="op-dv-ekle"><select id="opDvSec" aria-label="Sürekli devamsız yapılacak öğrenci"><option value="">Öğrenci seçin</option>${dvSec.map(o => `<option value="${esc(String(o.no))}">${esc(baslik(o.ad))} · ${esc(String(o.no))}</option>`).join('')}</select><button type="button" class="ikincil" id="opDvEkle">İşaretle</button></div></div>
        <button type="button" class="op-kaydet"${degisti ? '' : ' disabled'}>${degisti ? 'Planı kaydet' : 'Plan kayıtlı'}</button>
        <div class="soluk kucuk op-not">Kayıtlı plan sınıf tahtasında ders yoklamasında görünür; plan yoksa yoklama eskisi gibi listedir.</div>
        ${bildirim.length ? `<div class="kart op-kart"><b>Bugün tahtadan gelen bildirimler</b>${bildirim.map(b => { const o = O.get(String(b.no)) || { ad: String(b.no) }; return `<div class="op-bil">${foto(String(b.no), o.ad)}<div><div>${esc(baslik(o.ad))} kendi yerinde oturmuyor</div><div class="soluk kucuk">${esc([b.saat, b.zaman].filter(Boolean).join(' · '))}</div></div></div>`; }).join('')}</div>` : ''}`);
      bagla(); sinifSecBagla(); X.fotoDoldur(ogr.map(o => String(o.no)), sinif);
    }
    function sinifSecBagla() {
      kutu.querySelectorAll('[data-opsinif]').forEach(b => b.onclick = () => {
        if (b.dataset.opsinif === sinif) return;
        if (degisti && !confirm('Kaydedilmemiş değişiklik var. Sınıf değiştirilsin mi?')) return;
        sinif = b.dataset.opsinif; yukle();
      });
    }
    function tasi(no, hedef) {   // hedef: sıra numarası ya da null (tepsiye)
      const eski = Object.keys(Y).find(k => Y[k] === no);
      if (hedef && String(hedef) === eski) return;
      const oradaki = hedef ? Y[hedef] : null;
      if (eski) delete Y[eski];
      if (hedef) { Y[hedef] = no; if (oradaki && eski) Y[eski] = oradaki; }   // dolu sıraya bırakılınca yer değiştirirler
      degisti = true;
    }
    function duzenDegis(d) {
      const c = Math.min(SUTUN[1], Math.max(SUTUN[0], duzen.sutun + (d === 'c+' ? 1 : d === 'c-' ? -1 : 0)));
      const r = Math.min(SIRA[1], Math.max(SIRA[0], duzen.sira + (d === 'r+' ? 1 : d === 'r-' ? -1 : 0)));
      if (c === duzen.sutun && r === duzen.sira) return;
      const top = c * r * 2; Object.keys(Y).forEach(k => { if (+k > top) delete Y[k]; });   // yeni düzende olmayan sıradakiler yerleşmeyenlere döner
      duzen = { sutun: c, sira: r }; degisti = true; secili = null; ciz();
    }
    function bagla() {
      kutu.querySelectorAll('[data-opd]').forEach(b => b.onclick = () => duzenDegis(b.dataset.opd));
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
      const dvYaz = async (no, ekle) => {   // sürekli devamsız hemen kaydedilir (plan kaydından ayrı)
        const { data, error } = await sb.rpc('umal_devamsiz_yaz', { p_sinif: sinif, p_no: no, p_ekle: ekle });
        if (error || !data || !data.ok) { uyar('Kaydedilemedi: ' + (error ? 'internet bağlantısı' : data && data.hata)); return; }
        DV = new Set((data.liste || []).map(String).filter(n => O.has(n)));
        if (ekle) { const s_ = Object.keys(Y).find(k_ => Y[k_] === no); if (s_) { delete Y[s_]; degisti = true; } }   // sırası boşalır; planı kaydedin
        secili = null; ciz();
      };
      kutu.querySelectorAll('[data-dvsil]').forEach(b => b.onclick = e => { e.stopPropagation(); dvYaz(b.dataset.dvsil, false); });
      const dvB = kutu.querySelector('#opDvEkle'); if (dvB) dvB.onclick = () => { const v_ = kutu.querySelector('#opDvSec').value; if (v_) dvYaz(v_, true); else uyar('Önce öğrenci seçin.'); };
      const k = kutu.querySelector('.op-kaydet');
      k.onclick = async () => {
        if (!yuklu) return;
        k.disabled = true; k.textContent = 'Kaydediliyor…';
        const yerler = Object.fromEntries(Object.entries(Y).map(([s, no]) => [no, +s]));
        const { data, error } = await sb.rpc('umal_oturma_yaz', { p_sinif: sinif, p_yerler: yerler, p_duzen: duzen });
        if (error || !data || !data.ok) { uyar('Kaydedilemedi: ' + (error ? 'internet bağlantısı' : data && data.hata)); k.disabled = false; k.textContent = 'Planı kaydet'; return; }
        degisti = false; ciz();
      };
    }
    yukle();
  }
  return { ac };
})();
