// 26 Aralık 2026: Sınıf Düzenleri — yalnız idare ve kurucu. Sınıf açma, kapatma, sıra düzeni ve Kelebek kapasitesi tek yerden (umal_sinif_duzen).
// Kelebek, sınıf oturma planı ve öğrenci bileti buradaki düzeni okur. İlk kayıtlar bugünkü sabit düzenlerin birebir aynısıdır.
// Kaydetmeden önce sınıfın salon olduğu Kelebek planları sayılır ve sonucu söylenir; zarflanmış planı olan sınıfta değişiklik yapılmaz (veritabanı da reddeder).
window.UmalSinifDuzen = (() => {
  const SUTUN = [2, 5], SIRA = [3, 8], KAP = [1, 60];
  const TURLER = [['sutun', 'Standart (ikili masalar)'], ['ozel', '12-D tipi özel salon'], ['11h', '11-H tipi özel salon']];
  const IK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  const EKSI = IK + '<path d="M6 12h12"/></svg>', ARTI = IK + '<path d="M6 12h12M12 6v12"/></svg>';
  const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const tarihYaz = t => { const m = String(t || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? `${+m[3]} ${AYLAR[+m[2] - 1]}` : String(t || ''); };
  const dersYaz = d => /^\d+$/.test(String(d)) ? `${d}. ders` : String(d || '');
  async function ac(X) {
    const { sb, esc, uyar, onayla, kutu } = X;
    kutu.innerHTML = '<h1>Sınıf Düzenleri</h1><div class="soluk">Yükleniyor…</div>';
    let SD = null, say = {};
    try { [SD, say] = await Promise.all([X.yukle(), X.ogrSay()]); } catch (e) {}
    if (X.bolum() !== 'sinifduzen') return;
    if (!SD) { kutu.innerHTML = '<h1>Sınıf Düzenleri</h1><div class="kart soluk">Sınıf düzenleri okunamadı. Kelebek ve oturma planı bugünkü düzenlerle çalışmaya devam ediyor. İnterneti kontrol edip yeniden deneyin.</div>'; return; }
    let secili = Object.keys(SD).sort(X.sinifSira)[0] || '', taslak = null, yeniAcik = false;
    const tumu = () => [...new Set(Object.keys(SD).concat(X.programSiniflar()))].sort(X.sinifSira);
    const kayit = s => SD[s] || { sinif: s, acik: true, tur: 'sutun', sutun: 4, sira: 5, kapasite: 40 };
    const yerSay = d => d.tur === 'sutun' ? d.sutun * 2 * d.sira : krokiAl(secili, d).seats.size;
    function krokiAl(s, d) {   // kaydedilmemiş taslağın krokisi: paneldeki salonDuzeni ile aynı çizim
      const eski = SD[s]; SD[s] = Object.assign({}, kayit(s), d);
      try { return X.salonDuzeni(s, []); } finally { if (eski) SD[s] = eski; else delete SD[s]; }
    }
    function kroki(s, d) {
      const L = krokiAl(s, d), en = L.W, sutunAdim = 0.2;
      const mh = L.desks.map(([x, y, w, ns]) => `<div class="szd-masa" style="grid-column:${Math.round(x / sutunAdim) + 1} / span ${Math.round(w / sutunAdim)};grid-row:${y + 1}">${ns.map(n => `<span>${n}</span>`).join('')}</div>`).join('');
      const on = ['sol', 'orta', 'sagic', 'sag'].flatMap(p => L.on.filter(o => o[1] === p)).map(([a]) => `<span>${esc(a)}</span>`).join('');
      return `<div class="szd-on">${on}</div><div class="szd-govde"><span class="szd-yan">${esc(L.sol || '')}</span>
        <div class="szd-sinif" style="grid-template-columns:repeat(${Math.round(en / sutunAdim)},minmax(0,1fr))">${mh}</div><span class="szd-yan">${esc(L.sag || '')}</span></div>
        ${L.arka ? `<div class="szd-arka">${esc(L.arka)}</div>` : ''}`;
    }
    const adim = (ad, k, v, min, max) => `<div class="szd-satir"><span>${ad}</span><div class="szd-adim"><button class="szd-ad" data-k="${k}" data-y="-1" aria-label="${ad} azalt"${v <= min ? ' disabled' : ''}>${EKSI}</button><b>${v}</b><button class="szd-ad" data-k="${k}" data-y="1" aria-label="${ad} artır"${v >= max ? ' disabled' : ''}>${ARTI}</button></div></div>`;
    function ciz() {
      if (X.bolum() !== 'sinifduzen') return;
      const L = tumu(), acikSay = L.filter(s => kayit(s).acik).length, ozelSay = L.filter(s => kayit(s).acik && kayit(s).tur !== 'sutun').length;
      const sv = {}; L.forEach(s => { const k = String(s).split('-')[0]; (sv[k] = sv[k] || []).push(s); });
      const r = kayit(secili), d = taslak || r, yer = yerSay(d), kap = Math.min(d.kapasite, yer), n = say[secili] || 0;
      const degisti = !!taslak && ['tur', 'sutun', 'sira', 'kapasite'].some(k => taslak[k] !== r[k]);
      kutu.innerHTML = `<h1>Sınıf Düzenleri</h1>
        <div class="soluk kucuk">${acikSay} sınıf açık · ${ozelSay} özel düzen · Kelebek, oturma planı ve bilet buradan okur</div>
        <div class="kart szd-kart">${Object.keys(sv).sort((a, b) => a - b).map(k => `<div class="soluk kucuk">${esc(k)}. sınıflar</div><div class="cipler">${sv[k].map(s => { const x = kayit(s);
          return `<button class="cip${s === secili ? ' secili' : ''}${x.acik ? '' : ' szd-kapali'}${x.tur !== 'sutun' && s !== secili ? ' szd-ozel' : ''}" data-s="${esc(s)}">${esc(s)}${x.acik ? (x.tur !== 'sutun' ? ' · özel' : '') : ' · kapalı'}</button>`; }).join('')}</div>`).join('')}</div>
        ${secili ? `<div class="kart szd-kart">
          <div class="szd-satir"><b class="szd-baslik">${esc(secili)}</b><span class="soluk">${n} öğrenci · ${r.acik ? 'Açık' : '<span class="kirmizi">Kapalı</span>'}</span></div>
          ${r.acik ? `<div class="szd-satir"><span>Düzen</span><select id="szdTur">${TURLER.map(([k, a]) => `<option value="${k}"${d.tur === k ? ' selected' : ''}>${a}</option>`).join('')}</select></div>
          ${d.tur === 'sutun' ? adim('Sütun (ikili masa)', 'sutun', d.sutun, SUTUN[0], SUTUN[1]) + adim('Sıra (önden arkaya)', 'sira', d.sira, SIRA[0], SIRA[1]) : ''}
          ${adim('Kelebek kapasitesi', 'kapasite', kap, KAP[0], Math.min(KAP[1], yer))}
          <div class="szd-kroki">${kroki(secili, d)}</div>
          <div class="soluk kucuk szd-orta">${yer} yer${n > yer ? ` · <span class="turuncu">${n} öğrenci var, ${n - yer} öğrencinin sınıf planında yeri kalmaz</span>` : ''}</div>
          <button class="birincil szd-genis" id="szdKaydet"${degisti ? '' : ' disabled'}>Kaydet</button>` : `<div class="soluk kucuk">Kapalı sınıf Kelebek'te salon olarak kullanılmaz. Öğrencileri silinmez.</div>
          <button class="ikincil szd-genis" id="szdYenidenAc">Sınıfı yeniden aç</button>`}
        </div>` : ''}
        <div class="kart szd-kart">${yeniAcik ? `<div class="szd-satir"><span>Yeni sınıf adı</span><input id="szdYeniAd" placeholder="ör. 12-J" maxlength="5" autocomplete="off"></div>
          <div class="szd-satir"><span>Düzen</span><select id="szdYeniTur">${TURLER.map(([k, a]) => `<option value="${k}">${a}</option>`).join('')}</select></div>
          <div class="soluk kucuk">Yeni sınıf Kelebek'te salon olarak seçilebilir. Öğrenciler sınıfa e-Okul aktarımıyla gelir.</div>
          <div class="szd-iki"><button class="ikincil" id="szdYeniVazgec">Vazgeç</button><button class="birincil" id="szdYeniAc">Sınıfı aç</button></div>`
          : `<div class="szd-iki"><button class="ikincil" id="szdYeni">Yeni sınıf aç</button>${secili && r.acik ? '<button class="tehlike" id="szdKapat">Sınıfı kapat</button>' : ''}</div>`}</div>`;
      kutu.querySelectorAll('[data-s]').forEach(b => b.onclick = async () => { if (taslak && !await onayla('Kaydedilmemiş değişiklik silinsin mi?')) return; secili = b.dataset.s; taslak = null; ciz(); });
      kutu.querySelectorAll('.szd-ad').forEach(b => b.onclick = () => { const t = Object.assign({}, taslak || r), k = b.dataset.k, sinir = { sutun: SUTUN, sira: SIRA, kapasite: KAP }[k];
        t[k] = Math.max(sinir[0], Math.min(sinir[1], (k === 'kapasite' ? Math.min(t.kapasite, yerSay(t)) : t[k]) + (+b.dataset.y)));
        if (k !== 'kapasite' && t.kapasite > yerSay(t)) t.kapasite = yerSay(t);
        taslak = t; ciz(); });
      const tr_ = kutu.querySelector('#szdTur'); if (tr_) tr_.onchange = () => { const t = Object.assign({}, taslak || r, { tur: tr_.value }); t.kapasite = Math.min(t.kapasite, yerSay(t)); taslak = t; ciz(); };
      const kb = kutu.querySelector('#szdKaydet'); if (kb) kb.onclick = () => kaydet(secili, Object.assign({}, taslak, { acik: true }), 'duzen');
      const ya = kutu.querySelector('#szdYenidenAc'); if (ya) ya.onclick = () => kaydet(secili, Object.assign({}, r, { acik: true }), 'ac');
      const kp = kutu.querySelector('#szdKapat'); if (kp) kp.onclick = () => kaydet(secili, Object.assign({}, r, { acik: false }), 'kapat');
      const yn = kutu.querySelector('#szdYeni'); if (yn) yn.onclick = () => { yeniAcik = true; ciz(); setTimeout(() => { const i = kutu.querySelector('#szdYeniAd'); if (i) i.focus(); }, 30); };
      const yv = kutu.querySelector('#szdYeniVazgec'); if (yv) yv.onclick = () => { yeniAcik = false; ciz(); };
      const yc = kutu.querySelector('#szdYeniAc'); if (yc) yc.onclick = async () => {
        const s = String(kutu.querySelector('#szdYeniAd').value || '').trim().toLocaleUpperCase('tr').replace(/\s+/g, '').replace(/^(\d+)([A-ZÇĞİÖŞÜ])$/, '$1-$2');
        if (!/^\d{1,2}-[A-ZÇĞİÖŞÜ]$/.test(s)) { uyar('Sınıf adı 9-A biçiminde olmalı.'); return; }
        if (SD[s] && SD[s].acik) { uyar(`${s} zaten açık.`); return; }
        const tur = kutu.querySelector('#szdYeniTur').value, t = { tur, sutun: 4, sira: 5, kapasite: 40 }; t.kapasite = Math.min(40, tur === 'sutun' ? 40 : krokiAl(s, t).seats.size);
        await kaydet(s, Object.assign(t, { acik: true }), 'yeni');
      };
    }
    async function kaydet(s, d, tur) {
      let P = [];
      try { const { data, error } = await sb.rpc('umal_sinif_duzen_etki', { p_sinif: s }); if (error || !data || !data.ok) throw error || new Error((data && data.hata) || ''); P = data.planlar || []; }
      catch (e) { uyar('Kelebek planları okunamadı, değişiklik yapılmadı. İnterneti kontrol edip yeniden deneyin.'); return; }
      const zarf = P.filter(p => p.zarf);
      if (zarf.length) { uyar(`${s} zarflanmış ${zarf.length} Kelebek planında salon (${zarf.slice(0, 3).map(p => tarihYaz(p.tarih) + ' ' + dersYaz(p.ders)).join(', ')}). Kâğıtlar zarflandıktan sonra düzen değiştirilmez. Önce Kelebek ekranından zarf kilidini açın.`); return; }
      const yerYeni = d.tur === 'sutun' ? d.sutun * 2 * d.sira : krokiAl(s, d).seats.size, n = say[s] || 0;
      const satir = P.slice(0, 4).map(p => `${tarihYaz(p.tarih)} ${dersYaz(p.ders)} (${p.ogrenci} öğrenci${p.yayin ? ', yayında' : ''})`).join(', ') + (P.length > 4 ? ` ve ${P.length - 4} sınav daha` : '');
      const yayin = P.filter(p => p.yayin).length, tasan = P.filter(p => p.ogrenci > Math.min(yerYeni, d.kapasite));
      let m = '';
      if (tur === 'kapat') m = `${s} kapatılsın mı? Kelebek'te salon olarak kullanılmaz, ${n} öğrencisi silinmez.` + (P.length ? ` ${s} ${P.length} Kelebek planında salon: ${satir}. Bu planlar Kelebek'te yeniden dağıtılmalı${yayin ? `; ${yayin} tanesi yayında, öğrencilerin biletleri de değişir` : ''}.` : '');
      else if (tur === 'yeni') m = `${s} açılsın mı? ${yerYeni} yerli salon olarak Kelebek'te seçilebilir. Mevcut planlar değişmez.`;
      else if (tur === 'ac') m = `${s} yeniden açılsın mı? Kelebek'te salon olarak seçilebilir. Mevcut planlar değişmez.`;
      else m = `${s} için yeni düzen: ${d.tur === 'sutun' ? `${d.sutun} sütun, ${d.sira} sıra` : 'özel salon'}, ${yerYeni} yer, Kelebek kapasitesi ${Math.min(yerYeni, d.kapasite)}.`
        + (P.length ? ` ${s} ${P.length} Kelebek planında salon: ${satir}. Kaydederseniz bu planlar yeni düzene göre Kelebek'te yeniden dağıtılmalı${tasan.length ? `; ${tasan.length} planda salondaki öğrenci sayısı yeni kapasiteyi aşıyor` : ''}${yayin ? `; ${yayin} tanesi yayında, öğrencilerin biletleri ve salon krokileri de değişir` : ''}.` : ' Bu sınıf hiçbir Kelebek planında salon değil.')
        + (n > yerYeni ? ` Sınıfta ${n} öğrenci var; oturma planında ${n - yerYeni} öğrencinin yeri kalmaz.` : '') + ' Kaydedilsin mi?';
      if (!await onayla(m)) return;
      let r = null, error = null;
      try { ({ data: r, error } = await sb.rpc('umal_sinif_duzen_yaz', { p_sinif: s, p_acik: d.acik, p_tur: d.tur, p_sutun: d.sutun, p_sira: d.sira, p_kapasite: Math.min(yerYeni, d.kapasite) })); } catch (e) { error = e; }
      if (error || !r || !r.ok) { uyar('Kaydedilemedi: ' + ((r && r.hata) || (error && error.message) || 'bilinmeyen hata')); return; }
      try { SD = await X.yukle(); } catch (e) {}
      secili = s; taslak = null; yeniAcik = false; ciz();
    }
    ciz();
  }
  return { ac };
})();
