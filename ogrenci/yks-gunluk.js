/* Günlük YKS testi (1 Ocak 2027, Özgür Can): 11 ve 12. sınıf öğrencisi her gün 5 soru çözer; yanlış yaptığı soru 2 gün sonra yeniden gelir.
   Sorular ogrenci/yks/tyt-matematik.json (özgün, "TYT tarzı"); cevaplar umal_yks_cevap (umal_yks_al / umal_yks_yaz, öğrenci no + kod ile).
   Günün 5 sorusu yalnız dünden önceki cevaplara göre seçilir: gün içinde sayfa yenilense de aynı 5 soru gelir. */
(function () {
  'use strict';
  const GUN = 5, TEKRAR_GUN = 2, TEKRAR_EN = 3, DOSYA = 'yks/tyt-matematik.json?v=202701011200',
    DIGER = ['yks/tyt-turkce.json?v=202701022200', 'yks/tyt-sosyal.json?v=202701022200', 'yks/tyt-fen.json?v=202701022200'];   // 1 Ocak 2027 (Ahmet): Türkçe, Sosyal, Fen
  const Y = { soru: null, kay: null, bugun: '', set: [], i: 0, sec: null, yaziyor: false, hata: '' };
  const tr = 'tr-TR', HARF = 'ABCDE';
  let C = null;   // { sb, S, esc, el }
  const gunEkle = (t, n) => { const d = new Date(t + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const gunYaz = t => new Date(t + 'T12:00:00').toLocaleDateString(tr, { day: 'numeric', month: 'long', weekday: 'long' });
  const kesir = s => C.esc(s).replace(/(^|[^\w/])(\d+)\/(\d+)(?![\w/])/g, '$1<span class="yks-kes"><span>$2</span><span>$3</span></span>');

  async function yukle(zorla) {
    if (!Y.soru) { try { Y.soru = (await (await fetch(DOSYA)).json()).sorular || []; } catch (e) { Y.soru = null; throw new Error('Sorular yüklenemedi.'); }
      // öteki dersler: biri inmezse matematik yine çalışır; yeni sorular derslere sırayla dağılır (matematik, Türkçe, sosyal, fen, matematik…)
      const ek = await Promise.all(DIGER.map(u => fetch(u).then(r => r.ok ? r.json() : null).then(d => (d && d.sorular) || [], () => [])));
      const akis = [Y.soru].concat(ek.filter(L => L.length)), karisik = []; for (let i = 0; akis.some(L => i < L.length); i++) akis.forEach(L => { if (i < L.length) karisik.push(L[i]); });
      Y.soru = karisik; }
    if (!Y.kay || zorla) {
      const { data, error } = await C.sb.rpc('umal_yks_al', { p_no: C.S.no, p_kod: C.S.kod });
      if (error || !data || !data.ok) throw new Error((data && data.hata) || 'Kayıtlar yüklenemedi. İnternet bağlantını kontrol et.');
      Y.kay = data.kayitlar || []; Y.bugun = String(data.bugun || '').slice(0, 10) || new Date().toISOString().slice(0, 10);
    }
    secim();
  }
  function secim() {   // günün 5 sorusu: önce 2 gün önce ya da daha önce yanlış yapılanlar (en çok 3), sonra yeni sorular, sorular bitince en eski çözülenler
    const onceki = Y.kay.filter(k => k.t < Y.bugun), son = new Map();
    onceki.forEach(k => son.set(k.s, k));
    const esik = gunEkle(Y.bugun, -TEKRAR_GUN), byId = new Map(Y.soru.map(q => [q.id, q]));
    const tekrar = [...son.values()].filter(k => !k.d && k.t <= esik && byId.has(k.s)).sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : a.s - b.s).map(k => k.s);
    const yeni = Y.soru.filter(q => !son.has(q.id)).map(q => q.id);
    let L = tekrar.slice(0, TEKRAR_EN); for (const id of yeni) { if (L.length >= GUN) break; L.push(id); }
    for (const id of tekrar.slice(TEKRAR_EN)) { if (L.length >= GUN) break; L.push(id); }
    if (L.length < GUN) [...son.values()].filter(k => k.d && !L.includes(k.s) && byId.has(k.s)).sort((a, b) => a.t < b.t ? -1 : 1).forEach(k => { if (L.length < GUN) L.push(k.s); });
    Y.set = L.map(id => ({ q: byId.get(id), tekrar: son.has(id) ? son.get(id) : null }));
    const bu = new Map(Y.kay.filter(k => k.t === Y.bugun).map(k => [k.s, k]));
    Y.set.forEach(x => { x.cev = bu.get(x.q.id) || null; });
    Y.i = Y.set.findIndex(x => !x.cev); Y.sec = null;
  }
  const bitti = () => Y.set.length && Y.set.every(x => x.cev);
  function ozet() {
    if (!Y.kay || !Y.soru) return 'TYT · günde 5 karışık soru';
    if (bitti()) return `Bugün tamamlandı · ${Y.set.filter(x => x.cev.d).length} / ${Y.set.length} doğru`;
    const t = Y.set.filter(x => x.tekrar && !x.tekrar.d).length, n = Y.set.length - t, c = Y.set.filter(x => x.cev).length;
    return c ? `${c} / ${Y.set.length} soru çözüldü · devam et` : [n ? n + ' yeni' : '', t ? t + ' tekrar' : ''].filter(Boolean).join(' · ') + ' soru seni bekliyor';
  }

  function ciz() {
    const E = C.el; if (!E) return;
    if (Y.hata) { E.innerHTML = `<div class="kart soluk">${C.esc(Y.hata)}</div><button class="birincil" data-yks-yenile>Yeniden dene</button>`; return; }
    if (!Y.set.length) { E.innerHTML = '<div class="kart soluk">Şimdilik yeni soru yok. Yakında yeni sorular eklenecek.</div>'; return; }
    if (bitti()) return sonucCiz();
    const x = Y.set[Y.i], q = x.q, n = Y.set.length;
    const serit = Y.set.map((y, j) => `<i class="${y.cev ? (y.cev.d ? 'd' : 'y') : j === Y.i ? 's' : ''}"></i>`).join('');
    E.innerHTML = `<p class="yks-et">GÜNLÜK YKS TESTİ · ${Y.i + 1} / ${n}</p><div class="yks-serit">${serit}</div>
      <div class="yks-roz"><span class="yks-r1">${C.esc(q.dr || 'TYT Matematik')}</span><span class="yks-r2">${C.esc(q.k)}</span><span class="yks-r3">TYT tarzı</span>${x.tekrar && !x.tekrar.d ? '<span class="yks-r4">Tekrar</span>' : ''}</div>
      <div class="yks-soru">${kesir(q.s)}</div>
      <div class="yks-siklar">${q.c.map((c, j) => `<button type="button" class="yks-sik ${Y.sec === j ? 'sec' : ''}" data-yks-sik="${j}"><em>${HARF[j]}</em><span>${kesir(c)}</span></button>`).join('')}</div>
      ${Y.hata_ ? `<div class="yks-hata">${C.esc(Y.hata_)}</div>` : ''}
      <button class="birincil" data-yks-onay ${Y.sec == null || Y.yaziyor ? 'disabled' : ''}>${Y.yaziyor ? 'Kaydediliyor…' : 'Cevabı onayla'}</button>
      <div class="not">Yanlış yaptığın soru 2 gün sonra yeniden karşına çıkar. Sorular Atlas'ın kendi sorularıdır; ÖSYM sorusu değildir.</div>`;
  }
  // 2 Ocak 2027 (Ahmet): yanlış yapılan sorunun altında kısa açıklama. Soru dosyasında a: konu özeti ve kural, y: { şık no: o şık neden değil } (isteğe bağlı)
  const koyu = s => kesir(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  function neden(q, c) {
    const y = q.y && c.c >= 0 && q.y[c.c];
    if (!q.a && !y) return '';
    return `<div class="yks-neden">${y ? `<p><b class="yks-nb">Senin cevabın (${HARF[c.c]})</b> ${koyu(y)}</p>` : ''}${q.a ? `<p><b class="yks-nb2">Hatırla</b> ${koyu(q.a)}</p>` : ''}</div>`;
  }
  function sonucCiz() {
    const d = Y.set.filter(x => x.cev.d).length, yan = Y.set.filter(x => !x.cev.d), gelecek = gunEkle(Y.bugun, TEKRAR_GUN);
    const sat = (x, j) => { const q = x.q, c = x.cev, alt = !c.d ? `doğru cevap: ${HARF[q.d]}) ${kesir(q.c[q.d])} · sen ${c.c >= 0 ? HARF[c.c] + ') ' + kesir(q.c[c.c]) : 'boş'} dedin`
        : x.tekrar ? (x.tekrar.d ? 'tekrar' : `tekrar · ${new Date(x.tekrar.t + 'T12:00:00').toLocaleDateString(tr, { day: 'numeric', month: 'long' })}'ta yanlıştı`) : 'yeni';
      return `<div class="yks-sat"><span>${j + 1}. ${C.esc(q.k)}<small>${alt}</small></span><b class="${c.d ? 'd' : 'y'}">${c.d ? 'Doğru' : 'Yanlış'}</b></div>${!c.d ? neden(q, c) : ''}`; };
    C.el.innerHTML = `<p class="yks-et">GÜNLÜK YKS TESTİ · BİTTİ</p><h2 class="yks-h">Bugünün sonucu</h2>
      <div class="yks-buyuk">${d} <small>/ ${Y.set.length} doğru</small></div>
      <div class="yks-serit">${Y.set.map(x => `<i class="${x.cev.d ? 'd' : 'y'}"></i>`).join('')}</div>
      ${Y.set.map(sat).join('')}
      <div class="not">${yan.length ? `${yan.length > 1 ? 'Yanlış yaptığın sorular' : C.esc(yan[0].q.k) + ' sorusu'} <b>${C.esc(gunYaz(gelecek))}</b> günü yeniden karşına çıkacak. ` : 'Hepsi doğru, tebrikler. '}Yarın yeni ${GUN} soru seni bekliyor.</div>`;
  }
  async function onayla() {
    const x = Y.set[Y.i]; if (!x || Y.sec == null || Y.yaziyor) return;
    const secim_ = Y.sec, dogru = secim_ === x.q.d; Y.yaziyor = true; Y.hata_ = ''; ciz();
    let ok = false, msj = '';
    try { const { data, error } = await C.sb.rpc('umal_yks_yaz', { p_no: C.S.no, p_kod: C.S.kod, p_soru: x.q.id, p_secim: secim_, p_dogru: dogru }); ok = !error && data && data.ok; msj = data && data.hata; } catch (e) {}
    Y.yaziyor = false;
    if (!ok) { Y.hata_ = msj || 'Cevap kaydedilemedi. İnternet bağlantını kontrol edip yeniden dene.'; ciz(); return; }
    const k = { s: x.q.id, t: Y.bugun, c: secim_, d: dogru }; Y.kay.push(k); x.cev = k; Y.sec = null;
    Y.i = Y.set.findIndex(y => !y.cev); ciz(); window.scrollTo(0, 0);
  }
  function bagla() {
    C.el.onclick = e => {
      const b = e.target.closest('button'); if (!b || !C.el.contains(b)) return;
      if (b.dataset.yksSik != null) { Y.sec = +b.dataset.yksSik; Y.hata_ = ''; ciz(); return; }
      if (b.hasAttribute('data-yks-onay')) { onayla(); return; }
      if (b.hasAttribute('data-yks-yenile')) { Y.hata = ''; ac(C); }
    };
  }
  async function ac(ctx) {
    C = ctx; bagla();
    if (!Y.kay) C.el.innerHTML = '<div class="kart soluk">Yükleniyor…</div>';
    try { Y.hata = ''; await yukle(true); } catch (e) { Y.hata = e.message || 'Yüklenemedi.'; }
    ciz();
  }
  async function on(ctx) { C = Object.assign({}, C || {}, ctx); try { await yukle(false); return ozet(); } catch (e) { return ''; } }   // ana sayfa kartı için sessiz yükleme
  window.UmalYks = { ac, on, ozet, aktif: S => /^(9|1[0-2])-/.test((S && S.sinif) || '') };   // 3 Ocak 2027 (Özgür Can): bütün öğrencilere (9–12) açıldı; önce 11–12
})();
