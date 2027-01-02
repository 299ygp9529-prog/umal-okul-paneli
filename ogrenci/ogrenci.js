// K-498: Öğrenci girişi. Okul no + giriş kodu; hesap / oturum yok. Kod yalnız bu sekmenin belleğinde durur (sayfa kapanınca biter).
// Sunucu her istekte kodu yeniden doğrular; öğrenci yalnız kendi formunu gönderir, kimsenin cevabını okuyamaz.
(function () {
  'use strict';
  // K-596: tarayıcının beyaz onay / soru / uyarı pencereleri yerine temaya uygun pencere (lacivert + camgöbeği)
  function sorKutu({ m, girdi, v, tek }) {
    return new Promise(son => {
      const k = document.createElement('div'); k.className = 'sor-kutu'; const tehlike = !girdi && !tek && /silin|kaldırıl|iptal|kapan|geçersiz|kilitlen|dönülecek/i.test(m);
      k.innerHTML = `<div class="sor-ic${tehlike ? ' sor-tehlike' : ''}" role="dialog" aria-modal="true"><div class="sor-ik">${tek ? '!' : girdi ? '✎' : '?'}</div><p></p>${girdi ? '<textarea rows="3" maxlength="1000"></textarea><small>Enter: tamam · Shift+Enter: yeni satır</small>' : ''}<div class="sor-dug">${tek ? '' : '<button class="ikincil" data-s="0">Vazgeç</button>'}<button class="birincil" data-s="1">${tek ? 'Tamam' : tehlike ? 'Evet' : 'Tamam'}</button></div></div>`;
      k.querySelector('p').textContent = String(m == null ? '' : m);
      const ta = k.querySelector('textarea'); if (ta) ta.value = v || '';
      const bit = r => { k.classList.add('kapan'); document.removeEventListener('keydown', tus, true); setTimeout(() => k.remove(), 140); son(r); };
      const evet = () => bit(girdi ? ta.value : true), hayir = () => bit(girdi ? null : false);
      const tus = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hayir(); } else if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); evet(); } };
      k.onclick = e => { const b = e.target.closest('[data-s]'); if (b) (b.dataset.s === '1' ? evet : hayir)(); else if (e.target === k && !tek) hayir(); };
      document.body.appendChild(k); document.addEventListener('keydown', tus, true);
      setTimeout(() => { const f = ta || k.querySelector('[data-s="1"]'); f.focus(); if (ta) ta.setSelectionRange(ta.value.length, ta.value.length); }, 30);
    });
  }
  const onayla = m => sorKutu({ m }), girdiAl = (m, v) => sorKutu({ m, girdi: true, v }), uyar = m => sorKutu({ m, tek: true });
  window.UmalSor = { onayla, girdiAl, uyar };
  const sb = window.supabase.createClient('https://ceqdghykweubeaokwadt.supabase.co', 'sb_publishable_YCctPAToPYgrvfeieRumPw_4SNsfaEZ',
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  // 20 Aralık 2026 (sunucu yükü ve hız): bölüm imzaları. umal_ogrenci_nabiz2 tek istekte her bölümün md5 imzasını verir;
  // imzası telefonda saklananla aynı olan bölüm sunucuya sorulmaz, saklanan gösterilir. İmza alınamazsa (SQL yoksa, ağ yoksa) eskisi gibi her şey indirilir.
  // Yalnız okuyan işlevler; acil durum, duyuru ve randevu 20 sn'lik nabızla canlı kalır. Telefonda bölüm başına en çok 120 KB.
  const OB = { im: {}, bekle: null, ad: 'umalOb:' };
  const OB_FN = { umal_ogrenci_acil: 'acil', umal_ogrenci_obil: 'obil', umal_ogrenci_randevu: 'randevu', umal_ogrenci_duyurular: 'duyurular', umal_ogrenci_odevler: 'odevler', umal_ogrenci_gezi: 'gezi', umal_ogrenci_mektuplarim: 'mektuplarim', umal_ogrenci_ozet: 'ozet', umal_ogrenci_notlar: 'notlar', umal_ogrenci_dd: 'dd', umal_ogrenci_rehber: 'rehber', umal_ogrenci_plan_al: 'plan_al', umal_ogrenci_sinavlar: 'sinavlar', umal_ogr_sohbetler: 'sohbetler', umal_ogrenci_gb: 'gb', umal_ogrenci_kod_gecici: 'kod_gecici', umal_sinav_takvimi_al: 'takvim' };
  const obDepo = () => (S.hatirla ? localStorage : sessionStorage);
  function obImzaKoy(d, anahtarlar) { if (!d || !d.ok) return; const t = Date.now(); for (const k of anahtarlar || Object.keys(d)) if (k !== 'ok' && typeof d[k] === 'string') OB.im[k] = { h: d[k], t }; }
  function obNabiz2(no = S.no, kod = S.kod, acilis = false) {   // açılışta (bütün bölümler) ve iki dakikada bir (o turda indirilenler); aynı anda tek istek
    if (!no || !kod) return Promise.resolve(null); if (OB.bekle) return OB.bekle;
    OB.bekle = (async () => { try { const { data } = await sbRpc('umal_ogrenci_nabiz2', { p_no: no, p_kod: kod, p_acilis: acilis }); if (data && data.ok) { obImzaKoy(data); return data; } } catch (e) {} return null; })();
    OB.bekle.finally(() => { OB.bekle = null; }); return OB.bekle;
  }
  function obArgUygun(f, a) { if (f === 'umal_sinav_takvimi_al') return !a || !Object.keys(a).length; if (!a || a.p_no !== S.no || a.p_kod !== S.kod) return false;
    const n = Object.keys(a).length; if (f === 'umal_ogrenci_rehber' || f === 'umal_ogrenci_randevu') return n === 3 && a.p_gordu === false; return n === 2; }
  async function obAl(k, getir) {   // imza tazeyse (45 sn) ve saklanan aynı imzaya aitse saklananı ver; değilse indir ve imzasıyla sakla
    if (OB.bekle) await Promise.race([OB.bekle, new Promise(z => setTimeout(z, 1500))]);
    const im = OB.im[k], taze = im && Date.now() - im.t < 45000, ad = OB.ad + S.no + ':' + k;
    if (taze) { try { const v = JSON.parse(obDepo().getItem(ad) || 'null'); if (v && v.i === im.h) return { data: v.d, error: null }; } catch (e) {} }
    const r = await getir();
    if (taze && r && !r.error && r.data != null && !(r.data && r.data.ok === false)) { try { const s = JSON.stringify({ i: im.h, d: r.data }); if (s.length < 120000) obDepo().setItem(ad, s); else obDepo().removeItem(ad); } catch (e) {} }
    return r;
  }
  function obSil() { for (const st of [localStorage, sessionStorage]) { try { for (let i = st.length - 1; i >= 0; i--) { const k = st.key(i); if (k && k.startsWith(OB.ad)) st.removeItem(k); } } catch (e) {} } OB.im = {}; }
  const sbRpc = sb.rpc.bind(sb);
  sb.rpc = (f, a, o) => (OB_FN[f] && !o && obArgUygun(f, a) ? obAl(OB_FN[f], () => sbRpc(f, a)) : sbRpc(f, a));
  const $ = s => document.querySelector(s);
  const YKS_ANA = () => !!(window.UmalYks && UmalYks.aktif(S));   // 1 Ocak 2027: 11–12. sınıf (Günlük YKS testi ana sayfada)
  let ANA_YKS = 0;   // 1 Ocak 2027: ana sayfadaki Günlük YKS kartı bir kez sessizce yüklenir (teste girince yeniden)
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tr = 'tr-TR';
  const baslik = s => String(s || '').toLocaleLowerCase(tr).replace(/(^|[\s-])(\S)/g, (m, a, b) => a + b.toLocaleUpperCase(tr));
  try { const nc = navigator.hardwareConcurrency || 8, dm = navigator.deviceMemory || 8; if (nc <= 4 || dm <= 3 || matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.classList.add('hafif'); } catch (e) {}   // 28 Kasım 2026 (hız): zayıf telefonda ağır görsel efektler hafifler
  // 28 Kasım 2026: alt sekme çubuğunun kapladığı yer açılışta bir kez ölçülür; içerik çubuğun 10 px üstünde biter (kaydırırken yeniden ölçülmez)
  function altBosOlc() { const n = document.getElementById('ogrAlt'); if (!n || !document.body.classList.contains('ogr-alt')) return false; const r = n.getBoundingClientRect(); if (!r.height) return false;
    document.documentElement.style.setProperty('--alt-bos', Math.round(r.height + Math.max(0, window.innerHeight - r.bottom) + 10) + 'px'); return true; }
  { let d = 0; const t = setInterval(() => { if (altBosOlc() || ++d > 40) clearInterval(t); }, 250); addEventListener('orientationchange', () => setTimeout(altBosOlc, 400)); }
  document.addEventListener('umal-ek-yuklendi', () => { try { if (!$('#s-sinav').classList.contains('gizli')) { sinavCiz(); haritaCiz(true); } if (!$('#s-gezi').classList.contains('gizli')) gzCiz(); } catch (e) {} });   // 28 Kasım 2026 (hız): sonradan yüklenen senaryo / bilet ekranı açıksa yeniden çizilir
  const S = { no: '', kod: '', ad: '', sinif: '', formlar: [], form: null, c: [], hatirla: true };   // K-797: öğrenci kolayca çıkmasın (girişte varsayılan açık)
  // K-716cy: Geri daima bir önceki ekrana — ekran yığını
  const EKRANLAR = ['s-yksh', 's-gbl', 'giris', 'liste', 'form', 'bitti', 's-sinav', 's-program', 's-anket', 's-reh', 's-duy', 's-plan', 's-odev', 's-soru', 's-notlar', 's-gezi', 's-dd', 's-bsk', 's-gbil', 's-ilan', 's-bld', 's-msj', 's-bild', 's-ayar', 's-telsiz', 's-oyun', 's-eglence', 's-arena', 's-atlasdas', 's-gist', 's-pp', 's-yorum', 's-grup', 's-yks'], YIGIN = []; let geriDonus = false;
  const aktifEkran = () => EKRANLAR.find(x => { const e = $('#' + x); return e && !e.classList.contains('gizli'); });
  const goster = id => { const o = aktifEkran();
    if (id === 'liste' || id === 'giris') YIGIN.length = 0;
    else if (!geriDonus && o && o !== id && o !== 'giris') { const k = YIGIN.indexOf(id); if (k >= 0) YIGIN.length = k; else if (YIGIN[YIGIN.length - 1] !== o) YIGIN.push(o); }
    EKRANLAR.forEach(x => $('#' + x).classList.toggle('gizli', x !== id)); if ($('#sekme')) $('#sekme').classList.toggle('gizli', id !== 'giris'); const u = document.querySelector('main > .ust'); if (u) u.classList.toggle('gizli', (id.startsWith('s-') && !(id === 's-plan' && S.sinif === 'ÖZEL')) || id === 'form'); document.dispatchEvent(new Event('umal-ekran')); };   // K-598: özel ders öğrencisinde plan ekranında üst başlık (adı) görünür

  // ---- giriş
  $('#kod').addEventListener('input', () => {
    let v = $('#kod').value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20);   // K-609: kendi şifresi 6–20 olabilir
    if (v.length > 4 && v.length <= 8) v = v.slice(0, 4) + '-' + v.slice(4);
    $('#kod').value = v;
  });
  $('#no').addEventListener('input', () => { $('#no').value = $('#no').value.replace(/\D/g, '').slice(0, 8); });
  [$('#no'), $('#kod')].forEach(e => e.addEventListener('keydown', ev => { if (ev.key === 'Enter') $('#girisBtn').click(); }));
  let girisAnahtar = null;   // K-904: kayıtlı oturum anahtarı (şifre değil); giriş kutusuna yazılmaz
  const anahtarMi = k => /^T[0-9A-F]{40}$/.test(String(k || ''));
  $('#girisBtn').onclick = async () => {
    const no = $('#no').value.trim(); let kod = $('#kod').value.replace(/[^A-Z0-9]/gi, '');
    if (girisAnahtar && !kod) kod = girisAnahtar; girisAnahtar = null;
    if (no === '1907' && !kod) kod = '6D97Q6JC';   // K-550: demo hesap (Fahri Fenerli) numarayla girer
    const bilgi = $('#girisBilgi'); bilgi.classList.remove('hata');
    if (!no || ((kod.length < 6 || kod.length > 20) && !anahtarMi(kod))) document.documentElement.classList.remove('oturumlu');
    if (!no) { bilgi.textContent = 'Okul numaranı yaz.'; bilgi.classList.add('hata'); return; }
    if ((kod.length < 6 || kod.length > 20) && !anahtarMi(kod)) { bilgi.textContent = '6 haneli şifreni ya da sana verilen kodu yaz.'; bilgi.classList.add('hata'); return; }
    $('#girisBtn').disabled = true; bilgi.textContent = 'Kontrol ediliyor…';
    if (anahtarMi(kod)) obNabiz2(no, kod, true);   // 20 Aralık 2026: kayıtlı oturumda bölüm imzaları girişle aynı anda sorulur
    const { data, error } = await sb.rpc('umal_ogrenci_giris', { p_no: no, p_kod: kod });
    $('#girisBtn').disabled = false;
    const otoAcik = document.documentElement.classList.contains('oturumlu');
    if (otoAcik && !error && data && data.ok && document.documentElement.classList.contains('ogr-yenile')) { document.documentElement.classList.remove('oturumlu', 'ogr-yenile'); setTimeout(() => atlasOnay('Yenilendi', 'Atlas güncel'), 450); }   // K-788
    else if (otoAcik && !error && data && data.ok) {   // K-582: oturum doğrulandı → tik, sonra ana sayfa
      const ac_ = $('#acilis'); ac_.classList.add('tikli');
      document.documentElement.classList.remove('oturumlu'); setTimeout(() => { ac_.classList.add('kalk'); setTimeout(() => ac_.classList.remove('tikli', 'kalk'), 320); }, 1250);   // K-594: Atlas başparmak + tik
    } else document.documentElement.classList.remove('oturumlu');   // K-581: yenilemede giriş ekranı görünmesin; sonuç gelince kalkar
    if (error || !data) { bilgi.textContent = 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip yeniden dene.'; bilgi.classList.add('hata'); return; }
    if (!data.ok && S.onbCiz) { Object.assign(S, { kod: null, onbCiz: false }); ustBilgi(); goster('giris'); }   // önbellekten açılmıştı ama oturum geçersiz: girişe dön
    if (!data.ok) { const h_ = S.hatirla; oturumSil(); S.hatirla = h_; bilgi.textContent = anahtarMi(kod) ? 'Oturumun sona erdi. Numaran ve şifrenle yeniden gir.' : (data.hata || 'Giriş yapılamadı.'); bilgi.classList.add('hata'); return; }
    if (data.oturum) kod = data.oturum;   // K-904: bundan sonra şifre değil oturum anahtarı
    Object.assign(S, { no, kod, ad: data.ad, sinif: data.sinif, formlar: data.formlar || [] });
    oturumYaz(no, kod);   // K-576: sayfa yenilenince çıkış olmasın
    obNabiz2(S.no, S.kod, true);   // 20 Aralık 2026: imzası değişmeyen bölümler telefondan gelir (zaten soruluyorsa aynı istek beklenir)
    onbYaz(); const onbCizildi = S.onbCiz; S.onbCiz = false; clearTimeout(onbYaz.z); onbYaz.z = setTimeout(onbAnaYaz, 8000);
    $('#kod').value = ''; bilgi.textContent = '';
    sifreDenetle();
    setTimeout(() => { if (window.UmalBilgi && S.sinif && S.sinif !== 'ÖZEL') UmalBilgi.denetle({ sb, kim: () => (S.no && S.kod && S.sinif !== 'ÖZEL' ? { no: S.no, kod: S.kod } : null) }); }, 2500);   // K-1044 Bilgi Yarışması: günün soruları geldiyse kendiliğinden açılır
    if (onbCizildi && aktifEkran() !== 'liste' && aktifEkran() !== 'giris') anaCiz(true); else anaCiz(); tuYukle(); bldCiz(); obYukle(); karsilaBaslat(); odYukle().then(L => { if (L && aktifEkran() === 'liste') anaCiz(true); if (L && aktifEkran() === 's-program') programCiz(); }); tzoKontrol(true); blYukle().then(() => { if (!hashGit()) anaCiz(true); }); setTimeout(dyYukle, 1500);   /* 28 Kasım 2026: okunmamış duyuru açılışta tam ekran · önbellekten çizildiyse öğrencinin açtığı ekran bozulmaz · 29 Kasım: satır sonu yorumu buradan sonrasını (rehberlik planı, mesajlar, bildirim, notlar…) iptal ediyordu, blok yoruma çevrildi */ if (window.UmalBildirim && S.kod && S.no !== '1907' && S.sinif !== 'ÖZEL') UmalBildirim.karsila({ sb, kim: 'ogrenci', no: S.no, kod: S.kod, deneme: true, zorunlu: false /* 24 Aralık 2026: bildirim açamayan öğrenci girebilsin */, tamam: () => { BLD.d = 'acik'; BLD.taze = true; bldCiz(); } }); msYukle().then(d => { if (d && !$('#liste').classList.contains('gizli')) anaCiz(true); }); if (S.sinif === 'ÖZEL') rhYukle().then(() => { if (!$('#s-plan').classList.contains('gizli')) anaCiz(); }); /* K-923 */ bdYukle().then(d => { if (d && !$('#liste').classList.contains('gizli')) anaCiz(true); }); gzYukle().then(d => { if (d && !$('#liste').classList.contains('gizli')) anaCiz(true); }); mektuplarYukle(); ozetYukle(); acilYukle(); ogVidYukle(); noYukle().then(d => { if (d && !$('#liste').classList.contains('gizli')) anaCiz(true); }); ddYukle().then(d => { if (d && !$('#liste').classList.contains('gizli')) anaCiz(true); }); rhYukle(false).then(ok => { if (ok && !$('#liste').classList.contains('gizli')) anaCiz(true); }); rvYukle(false); dyYukle(); if (soAktif()) soYukle().then(() => { if (!$('#liste').classList.contains('gizli')) anaCiz(true); }); plYukle().then(() => { if (!$('#liste').classList.contains('gizli')) anaCiz(true); }); selamla();
  };
  // K-716bz: şifre rakamdan oluşur → rakam klavyesi; ilk girişte okulun verdiği harfli kod için klavye değişir
  // 28 Kasım 2026: giriş isteği — kodu olmayan öğrenci istek gönderir; onaylanınca kod bu cihaza gelir ve giriş kendiliğinden yapılır
  const GI = { z: null };
  const giOku = () => { try { return JSON.parse(localStorage.getItem('umalGirisIstek') || 'null'); } catch (e) { return null; } };
  const giYaz = v => { try { v ? localStorage.setItem('umalGirisIstek', JSON.stringify(v)) : localStorage.removeItem('umalGirisIstek'); } catch (e) {} };
  const giAdBas = a => String(a || '').toLocaleLowerCase('tr').replace(/(^|\s)\S/g, x => x.toLocaleUpperCase('tr'));
  function giBekle(v) {
    goster('s-gist'); $('#gistForm').classList.add('gizli'); $('#gistBek').classList.remove('gizli', 'red'); $('#gistBaslik').textContent = 'İsteğin iletildi';
    $('#gistKim').textContent = giAdBas(v.ad) + (v.sinif ? ' · ' + v.sinif : ''); $('#gistDurum').textContent = ''; $('#gistIptal').textContent = 'İsteği geri al';
    clearTimeout(GI.z); giSor();
  }
  async function giSor() {
    const v = giOku(); if (!v || $('#s-gist').classList.contains('gizli')) return;
    let d = null; try { const r = await sb.rpc('umal_giris_istek_durum', { p_id: v.id, p_jeton: v.jeton }); d = r.data; } catch (e) {}
    if (d && d.durum === 'alindi' && d.kod) {
      giYaz(null); $('#gistBaslik').textContent = 'Onaylandı'; $('#gistDurum').textContent = 'Giriş yapılıyor…';
      goster('giris'); $('#no').value = d.no; $('#kod').value = d.kod; $('#girisBtn').click(); return;
    }
    if (d && ['red', 'iptal', 'suresi', 'yok', 'alindi'].includes(d.durum)) {
      giYaz(null); $('#gistBek').classList.add('red');
      $('#gistBaslik').textContent = d.durum === 'red' ? 'İsteğin onaylanmadı' : 'İsteğin kapandı';
      $('#gistDurum').textContent = d.durum === 'red' ? 'Sınıf öğretmenine ya da rehberliğe başvur.' : (d.durum === 'suresi' ? 'Bir hafta içinde onaylanmadı. Yeniden istek gönderebilirsin.' : 'Yeniden istek gönderebilirsin.');
      $('#gistIptal').textContent = 'Girişe dön'; return;
    }
    GI.z = setTimeout(giSor, document.hidden ? 30000 : 4000);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('#s-gist').classList.contains('gizli') && giOku()) { clearTimeout(GI.z); giSor(); } });
  if ($('#gistAc')) {
    $('#gistAc').onclick = () => { const v = giOku(); if (v) return giBekle(v); goster('s-gist'); $('#gistForm').classList.remove('gizli'); $('#gistBek').classList.add('gizli'); $('#gistBilgi').textContent = ''; $('#gistNo').value = $('#no').value.trim(); ($('#gistNo').value ? $('#gistAd') : $('#gistNo')).focus(); };
    $('#gistGeri').onclick = () => goster('giris');
    $('#gistDon').onclick = () => { clearTimeout(GI.z); goster('giris'); };   // istek bekler; düğmeye yeniden basınca bekleme ekranı açılır
    $('#gistIptal').onclick = async () => { const v = giOku(); clearTimeout(GI.z); if (v) { try { await sb.rpc('umal_giris_istek_iptal', { p_id: v.id, p_jeton: v.jeton }); } catch (e) {} giYaz(null); } goster('giris'); };
    $('#gistGonder').onclick = async () => {
      const no = $('#gistNo').value.replace(/\D/g, ''), ad = $('#gistAd').value.trim(), b = $('#gistBilgi'); b.classList.remove('hata');
      if (!no) { b.textContent = 'Okul numaranı yaz.'; b.classList.add('hata'); return; }
      if (ad.split(/\s+/).length < 2) { b.textContent = 'Adını ve soyadını yaz.'; b.classList.add('hata'); return; }
      const jeton = Array.from(crypto.getRandomValues(new Uint8Array(24)), x => x.toString(16).padStart(2, '0')).join('');
      $('#gistGonder').disabled = true; b.textContent = 'Gönderiliyor…';
      let d = null; try { const r = await sb.rpc('umal_giris_istek_gonder', { p_no: no, p_ad: ad, p_jeton: jeton }); d = r.error ? null : r.data; } catch (e) {}
      $('#gistGonder').disabled = false;
      if (!d) { b.textContent = 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip yeniden dene.'; b.classList.add('hata'); return; }
      if (!d.ok) { b.textContent = d.hata || 'İstek gönderilemedi.'; b.classList.add('hata'); return; }
      b.textContent = ''; const v = { id: d.id, jeton, no, ad: d.ad, sinif: d.sinif }; giYaz(v); giBekle(v);
    };
    [$('#gistNo'), $('#gistAd')].forEach(e => e.addEventListener('keydown', ev => { if (ev.key === 'Enter') $('#gistGonder').click(); }));
  }
  // K-1359 (Ahmet, 1 Ocak 2027): girişte şifreyi göster; iPhone'da alan yeniden çizilsin diye değer yeniden yazılır
  if ($('#kodGoz')) $('#kodGoz').onclick = () => { const k = $('#kod'), v = k.value; k.classList.toggle('pin-gizli'); k.value = ''; k.value = v; $('#kodGoz').classList.toggle('acik', !k.classList.contains('pin-gizli')); k.focus(); };
  if ($('#kodGec')) $('#kodGec').onclick = () => { const k = $('#kod'), harf = k.getAttribute('inputmode') === 'numeric';
    if (harf) { k.setAttribute('inputmode', 'text'); k.removeAttribute('pattern'); k.type = 'text'; k.classList.remove('pin-gizli'); k.setAttribute('autocapitalize', 'characters'); k.placeholder = 'XXXX-XXXX'; $('#kodGec').textContent = 'Rakam şifremle gireceğim'; }
    else { k.setAttribute('inputmode', 'numeric'); k.setAttribute('pattern', '[0-9]*'); k.type = 'text'; k.classList.add('pin-gizli'); k.setAttribute('autocapitalize', 'off'); k.placeholder = '6 haneli şifren'; $('#kodGec').textContent = 'Eski harfli kodum var'; }
    k.value = ''; k.blur(); setTimeout(() => k.focus(), 60); };
  // K-609: okulun verdiği kod geçicidir; ilk girişte öğrenci kendi şifresini belirler (unutana yeni kod verilir)
  async function sifreDenetle(zorla) {
    if (!S.kod || S.no === '1907' || document.getElementById('sifreEkran')) return;
    if (!zorla) { let data = null; try { ({ data } = await sb.rpc('umal_ogrenci_kod_gecici', { p_no: S.no, p_kod: S.kod })); } catch (e) {}
      if (!data || !data.ok || !data.gecici || !S.kod) return; }
    const el = document.createElement('div'); el.id = 'sifreEkran'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = `<div class="sf-ic"><div class="sf-ik"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.3"/></svg></div>
      <h1>${zorla ? 'Şifreni değiştir' : 'Kendi şifreni belirle'}</h1><p>${zorla ? 'Yeni şifren 6 haneli olsun. Bundan sonra numaran ve yeni şifrenle gireceksin.' : 'Sana verilen kod yalnız ilk giriş içindi. Bundan sonra numaran ve burada belirlediğin şifreyle gireceksin.'}</p>
      <label for="sfY">Yeni şifren</label><input id="sfY" type="text" class="pin-gizli" inputmode="numeric" pattern="[0-9]*" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-1p-ignore data-lpignore="true" data-form-type="other" maxlength="6">
      <label for="sfT">Yeni şifren (tekrar)</label><input id="sfT" type="text" class="pin-gizli" inputmode="numeric" pattern="[0-9]*" autocomplete="off" autocorrect="off" autocapitalize="off" data-1p-ignore data-lpignore="true" data-form-type="other" maxlength="6" spellcheck="false">
      <button type="button" class="mk-kutu" id="sfGor"><i></i><span>Şifreyi göster</span></button>
      <div class="sf-not">6 haneli bir sayı. Doğum tarihin ya da 123456 gibi kolay şifre seçme. Unutursan yeni bir kod verilir.</div>
      <div class="bilgi" id="sfBilgi"></div>
      <button class="birincil" id="sfKaydet">Şifremi kaydet</button><button class="ikincil" id="sfCik">${zorla ? 'Vazgeç' : 'Çıkış'}</button></div>`;
    document.body.appendChild(el);
    const y = el.querySelector('#sfY'), t = el.querySelector('#sfT'), b = el.querySelector('#sfBilgi'), temiz = v => v.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const hata = m => { b.textContent = m; b.classList.add('hata'); };
    el.querySelector('#sfGor').onclick = ev => { const d = ev.currentTarget.classList.toggle('secili'); y.classList.toggle('pin-gizli', !d); t.classList.toggle('pin-gizli', !d); };   // 24 Aralık 2026: alanlar noktayı pin-gizli ile gizliyor; tür değiştirmek göstermiyordu
    el.querySelector('#sfCik').onclick = () => { el.remove(); if (!zorla) cikis(); };
    const kaydet = async () => {
      const yeni = temiz(y.value); b.classList.remove('hata');
      if (/\D/.test(y.value)) return hata('Şifren yalnız rakamlardan oluşsun.');   // K-716bz: rakam şifre
      if (yeni.length !== 6) return hata('Şifren 6 haneli olmalı.');
      if (/^(\d)\1+$/.test(yeni) || '0123456789012345'.includes(yeni) || '9876543210987654'.includes(yeni)) return hata('Bu şifre çok kolay tahmin edilir; başka rakamlar seç.');
      if (yeni !== temiz(t.value)) return hata('İki şifre birbirini tutmuyor.');
      const dug = el.querySelector('#sfKaydet'); dug.disabled = true; b.textContent = 'Kaydediliyor…';
      let r = null; try { ({ data: r } = await sb.rpc('umal_ogrenci_kod_degistir', { p_no: S.no, p_kod: S.kod, p_yeni: yeni })); } catch (e) {}
      dug.disabled = false;
      if (!r) return hata('Sunucuya ulaşılamadı. Yeniden dene.');
      if (!r.ok) return hata(r.hata || 'Şifre kaydedilemedi.');
      S.kod = yeni; try { const { data: g2 } = await sb.rpc('umal_ogrenci_giris', { p_no: S.no, p_kod: yeni }); if (g2 && g2.oturum) S.kod = g2.oturum; } catch (e) {}   // K-904: eski oturumlar kapandı, yenisini al
      oturumYaz(S.no, S.kod); el.remove(); uyar('Şifren kaydedildi. Bundan sonra numaran ve bu şifreyle gireceksin.');
    };
    el.querySelector('#sfKaydet').onclick = kaydet;
    [y, t].forEach(g => g.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); g === y ? t.focus() : kaydet(); } }));
    setTimeout(() => y.focus(), 50);
  }
  // K-617: sayfa açıkken yeni mesaj / duyuru / randevu / acil mesaj gelince kısa uyarı sesi + titreşim. Zil düğmesiyle kapatılır. Tarayıcı sesi ilk dokunuştan sonra açar.
  const SES = { ctx: null, kapali: false, bilinen: null };
  const BLD = { d: null, taze: false };   // K-722 bildirim durumu
  try { SES.kapali = localStorage.getItem('umalSes') === '0'; } catch (e) {}
  const sesHazir = () => { try { if (!SES.ctx) { const A = window.AudioContext || window.webkitAudioContext; if (A) SES.ctx = new A(); } if (SES.ctx && SES.ctx.state === 'suspended') SES.ctx.resume(); } catch (e) {} };
  ['pointerdown', 'keydown', 'touchstart'].forEach(t => document.addEventListener(t, sesHazir, { passive: true }));
  function sesCal(tur) {   // 'acil': üç güçlü vuruş; 'yeni': iki yumuşak çan
    if (SES.kapali) return;
    try { navigator.vibrate && navigator.vibrate(tur === 'acil' ? [300, 120, 300, 120, 300] : [120, 60, 120]); } catch (e) {}
    try { sesHazir(); const c = SES.ctx; if (!c || c.state !== 'running') return;
      const N = tur === 'acil' ? [[880, 0, .22], [880, .3, .22], [880, .6, .34]] : [[784, 0, .16], [1047, .17, .28]], t0 = c.currentTime + .02;
      N.forEach(([f, t, d]) => { const o = c.createOscillator(), g = c.createGain(); o.type = tur === 'acil' ? 'square' : 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t0 + t); g.gain.linearRampToValueAtTime(tur === 'acil' ? .16 : .22, t0 + t + .015); g.gain.exponentialRampToValueAtTime(.0001, t0 + t + d);
        o.connect(g); g.connect(c.destination); o.start(t0 + t); o.stop(t0 + t + d + .03); });
    } catch (e) {}
  }
  // yeni gelenleri bul: ilk yüklemede yalnız öğrenilir (ses yok), sonraki yoklamalarda listede olmayan okunmamış kayıt varsa bir kez çalar
  function sesDenetle() {
    if (!S.kod) return;
    const simdi_ = new Set([...RH.mesajlar.filter(m => !m.okundu).map(m => 'm' + m.id), ...DY.L.filter(d => !d.okundu).map(d => 'd' + d.id), ...RV.L.filter(x => x.yeni && x.durum !== 'talep').map(x => 'r' + x.id + x.durum), ...noYeni().map(n => 'n' + noAnahtar(n)), ...(GZ.I || []).filter(ilGorulmedi).map(d => 'i' + d.anahtar), ...(GZ.I || []).filter(d => ilUyari(d)).map(d => 'u' + d.anahtar + ilUyari(d))]);
    if (SES.bilinen && [...simdi_].some(k => !SES.bilinen.has(k))) sesCal('yeni');
    SES.bilinen = SES.bilinen ? new Set([...SES.bilinen, ...simdi_]) : simdi_;
  }
  function sesDugme() { const b = $('#sesUst'); if (!b) return; b.classList.toggle('gizli', !S.kod); b.classList.toggle('kapali', SES.kapali); b.title = SES.kapali ? 'Uyarı sesi kapalı (açmak için dokun)' : 'Uyarı sesi açık (kapatmak için dokun)'; b.setAttribute('aria-label', b.title); }
  const cikis = () => { if (S.no && anahtarMi(S.kod)) sb.rpc('umal_ogrenci_oturum_kapat', { p_no: S.no, p_kod: S.kod }).then(() => {}, () => {}); if (S.no && window.UmalBildirim) UmalBildirim.kapat({ sb, kim: 'ogrenci', no: S.no }); BLD.d = null; BLD.taze = false; SES.bilinen = null; const sfE = document.getElementById('sifreEkran'); if (sfE) sfE.remove(); oturumSil(); mkSifirla(); Object.assign(S, { no: '', kod: '', ad: '', sinif: '', formlar: [], form: null, c: [], program: null, yerler: [], takvim: null }); Object.assign(RV, { L: [], M: [], sec: null, tercih: new Set() }); DY.L = []; NO.L = []; Object.assign(RH, { plan: null, mesajlar: [], yuklendi: false, yeniGor: null }); Object.assign(PL, { veri: null, hafta: null, form: null }); Object.assign(SO, { L: null, ref: null, form: null }); $('#no').value = ''; $('#sorular').innerHTML = ''; S.selamlandi = false; $('#selam').classList.add('gizli'); goster('giris'); ustBilgi(); };
  $('#cikisUst').onclick = async () => { if (await onayla('Çıkış yapılsın mı?')) cikis(); };   // 19 Aralık 2026: Ayarlar > Çıkış yap ile aynı, önce sorar
  if ($('#yenileUst')) $('#yenileUst').onclick = async () => { const b = $('#yenileUst'); b.classList.add('donuyor');   // K-754: elle yenile (yeni sürüm ve güncel veriler)
    try { sessionStorage.setItem('ogrYenile', '1'); } catch (e) {}
    try { const r = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (r) await r.update(); } catch (e) {} const u = new URL(location.href); u.searchParams.set('s', Date.now()); location.replace(u.toString()); };
  $('#sesUst').onclick = () => { SES.kapali = !SES.kapali; try { localStorage.setItem('umalSes', SES.kapali ? '0' : '1'); } catch (e) {} sesDugme(); if (!SES.kapali) sesCal('yeni'); };
  let bosta = null;   // 15 dk hareketsiz kalınca çıkış (ortak bilgisayar)
  ['click', 'keydown', 'touchstart'].forEach(t => document.addEventListener(t, () => { clearTimeout(bosta); if (S.kod && !S.hatirla) bosta = setTimeout(cikis, 15 * 60000); }, { passive: true }));
  // K-576: oturum — aynı sekmede yenilemede kalır (sessionStorage); "açık kalsın" işaretliyse bu cihazda 30 gün (localStorage)
  // 28 Kasım 2026 (hız): girişte gelen bilgiler (ad, sınıf, formlar) telefonda tutulur; bir sonraki açılışta ana sayfa sunucuyu beklemeden çizilir
  const ONB_AN = 'umalOnbellek';
  function onbYaz() { try { const v = JSON.stringify({ no: S.no, ad: S.ad, sinif: S.sinif, formlar: S.formlar || [], t: Date.now() }); (S.hatirla ? localStorage : sessionStorage).setItem(ONB_AN, v); } catch (e) {} }
  function onbOku(no) { for (const st of [sessionStorage, localStorage]) { try { const v = JSON.parse(st.getItem(ONB_AN) || 'null'); if (v && v.no === no && v.ad && Date.now() - (v.t || 0) < 14 * 864e5) return v; } catch (e) {} } return null; }
  function onbSil() { for (const st of [sessionStorage, localStorage]) { try { st.removeItem(ONB_AN); st.removeItem(ONB_AN + 'Ana'); } catch (e) {} } }
  // Ana sayfa kutularının son hâli (sayılar, etiketler) de tutulur; açılışta önce bu gösterilir, veriler gelince kutular yeniden çizilir
  function onbAnaYaz() { try { const k = document.getElementById('kutular'); if (!S.kod || !k || !k.children.length) return; (S.hatirla ? localStorage : sessionStorage).setItem(ONB_AN + 'Ana', JSON.stringify({ no: S.no, h: ((o => (o && !k.contains(o) ? o.outerHTML : ''))(document.getElementById('odAna'))) + k.innerHTML, t: Date.now() })); } catch (e) {} }
  function onbAnaOku(no) { for (const st of [sessionStorage, localStorage]) { try { const v = JSON.parse(st.getItem(ONB_AN + 'Ana') || 'null'); if (v && v.no === no && v.h && Date.now() - (v.t || 0) < 3 * 864e5) return v.h; } catch (e) {} } return ''; }
  document.addEventListener('visibilitychange', () => { if (document.hidden) onbAnaYaz(); });
  function oturumYaz(no, kod) {
    const v = JSON.stringify({ no, kod, t: Date.now() });
    try { sessionStorage.setItem('umalOturum', v); } catch (e) {}
    try { if (S.hatirla) localStorage.setItem('umalOturum', v); else localStorage.removeItem('umalOturum'); } catch (e) {}
  }
  function oturumSil() { onbSil(); obSil(); try { sessionStorage.removeItem('umalOturum'); sessionStorage.removeItem('umalSelam'); } catch (e) {} try { localStorage.removeItem('umalOturum'); } catch (e) {} S.hatirla = true; const h_ = document.getElementById('hatirla'); if (h_) h_.classList.add('secili'); }
  $('#hatirla').onclick = () => { S.hatirla = !S.hatirla; $('#hatirla').classList.toggle('secili', S.hatirla); };

  // ---- form listesi
  function listeCiz() {
    ustBilgi();
    $('#formlar').innerHTML = S.formlar.length ? S.formlar.map((f, i) => `<button class="form-satir ${f.doldu ? 'doldu' : ''}" data-i="${i}"><div><b>${esc(f.ad)}</b><small><span class="etiket ${f.mahrem !== false ? 'mahrem' : 'anket'}">${f.mahrem !== false ? 'Özel' : 'Genel'}</span>${f.anonim && f.doldu ? 'Adsız · gönderildi' : (f.sorular || []).length + ' soru'}${f.bitis && f.bitis < '9999' ? ' · son gün ' + esc(new Date(f.bitis + 'T12:00:00').toLocaleDateString(tr, { day: 'numeric', month: 'long' })) : ''}</small></div>${f.doldu ? '<span class="sag tamam" title="' + (f.anonim ? 'Doldurdun' : 'Doldurdun · dokunup düzeltebilirsin') + '"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#04210f" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 12.5l4.3 4.3L18.5 8"/></svg></span>' : '<span class="sag">Doldur <ok-r class=t></ok-r></span>'}</button>`).join('')
      : '<div class="soluk">Şu an sana açık bir anket ya da form yok. Açılınca burada görünür.</div>';
    $('#formlar').onclick = ev => { const b = ev.target.closest('[data-i]'); if (b) formAc(S.formlar[+b.dataset.i]); };
    goster('s-anket'); window.scrollTo(0, 0);
  }

  // ---- form doldurma (tahtadaki anketle aynı soru türleri ve cevap biçimi)
  const DIGER = 'Diğer';
  const secenekler = q => q.tur === 'puan' ? ['1', '2', '3', '4', '5'] : q.tur === 'begeni' ? ['Beğendim', 'Beğenmedim'] : [...(q.bilinen ? bildikleri(q) : q.secenekler || []), ...(q.diger && !(q.secenekler || []).includes(DIGER) ? [DIGER] : [])];
  const bildikleri = q => (q.secenekler || []).filter((o, j) => j === q.secenekler.length - 1 || ![null, undefined, q.bilinen.haberYok].includes(S.c[q.bilinen.ilk - 1 + j]));   // son seçenek 'Hiçbiri'
  const dizi = v => v == null ? [] : Array.isArray(v) ? v : [v];
  const zorunlu = q => 'zorunlu' in q ? !!q.zorunlu : q.tur !== 'yazi';
  function gorunur(i) {
    const q_ = S.form.sorular[i] || {}, k = q_.kosul; if (q_.bilinen && bildikleri(q_).length < 2) return false; if (!k || !(k.soru >= 1)) return true;
    const v = S.c[k.soru - 1]; return dizi(v).some(x => String(x) === String(k.deger) || String(x).startsWith(String(k.deger) + ':'));
  }
  function bos(q, v) {
    if (v == null || v === '' || (Array.isArray(v) && !v.length)) return true;
    if (dizi(v).some(x => typeof x === 'string' && x.trim().replace(/:$/, '').trim() === DIGER)) return true;   // Diğer seçildi ama yazılmadı
    if (q.tur === 'sira') { const n = Math.min(+q.ilk || (q.secenekler || []).length, (q.secenekler || []).length); return dizi(v).length < n; }
    return typeof v === 'string' && !v.trim();
  }
  function formAc(f) {
    if (f.anonim && f.doldu) return uyar('Bu anketi doldurdun. Adsız olduğu için cevapların yeniden açılamaz.');
    S.form = f; S.c = (f.sorular || []).map(() => null);
    $('#formAd').textContent = f.ad || 'Form'; $('#formAciklama').innerHTML = (f.veli ? '<span class="veli-not">Veli formu · velinle birlikte doldur</span> ' : '') + esc(f.aciklama || (f.doldu ? 'Bu formu daha önce doldurdun. Yeniden gönderirsen yeni cevapların geçerli olur.' : ''));
    $('#formBilgi').textContent = ''; ciz(); goster('form'); window.scrollTo(0, 0);
  }
  const soruNo = i => S.form.anonim ? S.form.sorular.slice(0, i + 1).filter((q, j) => gorunur(j)).length : i + 1;
  function ciz() {
    const f = S.form;
    $('#sorular').innerHTML = (f.sorular || []).map((q, i) => {
      if (!gorunur(i)) return '';
      const v = S.c[i], n = `<div class="metin"><i>${soruNo(i)}.</i>${esc(q.metin)}${zorunlu(q) ? '' : ' <span class="soluk kucuk">(isteğe bağlı)</span>'}</div>`, bb = q.bolum ? `<h3 class="soru-bolum">${esc(q.bolum)}</h3>` : '';   // K-555: MEB formu bölüm başlığı
      if (q.tur === 'yazi') return bb + `<div class="soru ${q.kompakt ? 'kompakt' : ''}" data-s="${i}">${n}<textarea rows="3" maxlength="${+q.uzunluk || 300}" data-yaz="${i}">${esc(v || '')}</textarea></div>`;
      if (q.tur === 'sayi') return bb + `<div class="soru ${q.kompakt ? 'kompakt' : ''}" data-s="${i}">${n}<input type="number" inputmode="decimal" data-sayi="${i}" ${q.enaz != null ? `min="${+q.enaz}"` : ''} ${q.encok != null ? `max="${+q.encok}"` : ''} value="${esc(v ?? '')}">${q.birim ? `<div class="soluk kucuk" style="margin-top:6px">${esc(q.birim)}</div>` : ''}</div>`;
      if (q.tur === 'sira') {
        const L = dizi(v), n_ = Math.min(+q.ilk || (q.secenekler || []).length, (q.secenekler || []).length);
        return bb + `<div class="soru ${q.kompakt ? 'kompakt' : ''}" data-s="${i}">${n}<div class="soluk kucuk">Sırayla dokun${n_ < (q.secenekler || []).length ? ` (ilk ${n_})` : ''}; yeniden dokununca çıkar.</div>${(q.secenekler || []).map(o => { const r = L.indexOf(o); return `<button class="secenek ${r >= 0 ? 'secili' : ''}" data-sira="${i}" data-o="${esc(o)}"><span class="t">${r >= 0 ? r + 1 : ''}</span>${esc(o)}</button>`; }).join('')}</div>`;
      }
      const coklu = q.tur === 'secim' && q.coklu, sec = dizi(v).map(String);
      const ss = secenekler(q).map(o => {
        const secili = o === DIGER ? sec.some(x => x === DIGER || x.startsWith(DIGER + ':')) : sec.includes(o);
        return `<button class="secenek ${coklu ? 'kare' : ''} ${secili ? 'secili' : ''}" data-sec="${i}" data-o="${esc(o)}"><span class="t">${secili ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 12.5l4.3 4.3L18.5 8"/></svg>' : ''}</span>${q.numarali ? `<em class="no">${(q.secenekler || []).indexOf(o) + 1}</em>` : ''}${esc(o)}</button>`;
      }).join('');
      const digerYazi = sec.find(x => x === DIGER || x.startsWith(DIGER + ':'));
      return bb + `<div class="soru ${q.kompakt ? 'kompakt' : ''} ${q.grup ? 'grup' : ''}" data-s="${i}">${n}${q.tur === 'puan' ? `<div class="puanlar">${ss}</div><div class="soluk kucuk" style="display:flex;justify-content:space-between;margin-top:4px"><span>1 · hiç</span><span>5 · çok</span></div>` : ss}${digerYazi != null ? `<input type="text" style="margin-top:8px" maxlength="200" placeholder="Yaz…" data-diger="${i}" value="${esc(digerYazi.slice(DIGER.length + 1).trim())}">` : ''}</div>`;
    }).join('');
  }
  $('#sorular').addEventListener('click', ev => {
    const b = ev.target.closest('[data-sec],[data-sira]'); if (!b) return;
    const q = S.form.sorular, o = b.dataset.o;
    if (b.dataset.sira != null) {
      const i = +b.dataset.sira, L = dizi(S.c[i]).slice(), n = Math.min(+q[i].ilk || (q[i].secenekler || []).length, (q[i].secenekler || []).length), r = L.indexOf(o);
      if (r >= 0) L.splice(r, 1); else if (L.length < n) L.push(o);
      S.c[i] = L.length ? L : null;
    } else {
      const i = +b.dataset.sec, s = q[i], coklu = s.tur === 'secim' && s.coklu, sec = dizi(S.c[i]).map(String);
      const var_ = o === DIGER ? sec.findIndex(x => x === DIGER || x.startsWith(DIGER + ':')) : sec.indexOf(o);
      if (coklu) { if (var_ >= 0) sec.splice(var_, 1); else sec.push(o === DIGER ? DIGER + ':' : o); S.c[i] = sec.length ? sec : null; }
      else S.c[i] = var_ >= 0 ? null : (o === DIGER ? DIGER + ':' : o);
    }
    $('#formBilgi').textContent = ''; $('#formBilgi').classList.remove('hata');
    const y = window.scrollY; ciz(); window.scrollTo(0, y);
    const d = $(`[data-diger="${b.dataset.sec}"]`); if (d && o === DIGER) d.focus();
  });
  $('#sorular').addEventListener('input', ev => {
    const t = ev.target;
    if (t.dataset.yaz != null) S.c[+t.dataset.yaz] = t.value;
    if (t.dataset.sayi != null) S.c[+t.dataset.sayi] = t.value.trim() === '' ? null : t.value.trim();
    if (t.dataset.diger != null) {
      const i = +t.dataset.diger, val = DIGER + ': ' + t.value.trim();
      if (Array.isArray(S.c[i])) S.c[i] = S.c[i].map(x => String(x).startsWith(DIGER) ? val : x); else S.c[i] = val;
    }
    t.closest('.soru') && t.closest('.soru').classList.remove('eksik');
  });
  $('#geri').onclick = () => { if (YIGIN[YIGIN.length - 1] === 'liste') geriGit(); else listeCiz(); };   // 29 Aralık 2026 (Ahmet: "Geri tuşunu tara"): ana sayfadaki karttan açılan formda Geri ana sayfaya döner (önce Anketler'e gidiyor, oradan forma geri dönüp duruyordu)
  $('#bittiGeri').onclick = () => { anaCiz(); };
  $('#gonder').onclick = async () => {
    const f = S.form, eksik = [];
    (f.sorular || []).forEach((q, i) => {
      if (!gorunur(i)) { S.c[i] = null; return; }
      let v = S.c[i];
      if (q.tur === 'sayi' && v != null && (isNaN(+v) || (q.enaz != null && +v < +q.enaz) || (q.encok != null && +v > +q.encok))) { eksik.push(i); return; }
      if (zorunlu(q) && bos(q, v)) eksik.push(i);
    });
    document.querySelectorAll('.soru').forEach(e => e.classList.toggle('eksik', eksik.includes(+e.dataset.s)));
    if (eksik.length) { $('#formBilgi').textContent = 'Eksik ya da hatalı: ' + eksik.map(soruNo).join(', ') + '. soru'; $('#formBilgi').classList.add('hata'); const e = document.querySelector('.soru.eksik'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    $('#gonder').disabled = true; $('#formBilgi').classList.remove('hata'); $('#formBilgi').textContent = 'Gönderiliyor…';
    const { data, error } = await sb.rpc('umal_ogrenci_form_gonder', { p_no: S.no, p_kod: S.kod, p_anket: f.id, p_cevap: S.c });
    $('#gonder').disabled = false;
    if (error || !data) { $('#formBilgi').textContent = 'Gönderilemedi, internet bağlantını kontrol edip yeniden dene. Cevapların bu sayfada duruyor.'; $('#formBilgi').classList.add('hata'); return; }
    if (!data.ok) { $('#formBilgi').textContent = data.hata || 'Gönderilemedi.'; $('#formBilgi').classList.add('hata'); return; }
    S.formlar = data.formlar || S.formlar; onbYaz(); S.form = null; S.c = []; $('#sorular').innerHTML = '';
    $('#bittiYazi').textContent = f.anonim ? 'Cevapların adın olmadan kaydedildi.' : f.mahrem !== false ? 'Formun rehberlik servisine ulaştı.' : 'Cevabın kaydedildi.';
    goster('bitti'); window.scrollTo(0, 0);
  };
  // ---- K-548: ana sayfa (kutucuklar), Sınavlarım, Ders programım
  const IK = {
    odev: '<path d="M4 5.5A2 2 0 0 1 6 4h5v15H6a2 2 0 0 0-2 1.5z"/><path d="M20 5.5A2 2 0 0 0 18 4h-5v15h5a2 2 0 0 1 2 1.5z"/><path d="m14.6 11.9 1.5 1.5 2.9-3.1"/>',
    telefon: '<path d="M5 4h3.5l1.8 4.5-2.3 1.4a11 11 0 0 0 6.1 6.1l1.4-2.3L20 15.5V19a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
    otobus: '<rect x="4" y="3.5" width="16" height="15" rx="3"/><path d="M4 11h16M8 3.5v7.5M16 3.5v7.5"/><circle cx="8" cy="15" r="1"/><circle cx="16" cy="15" r="1"/><path d="M6.5 18.5V21M17.5 18.5V21"/>',
    sinav: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><path d="m9 14.5 2 2 4-4"/>',
    ders: '<rect x="3.5" y="4" width="17" height="16.5" rx="3"/><path d="M3.5 9h17M3.5 14h17M9.5 9v11.5M15 9v11.5"/>',
    duy: '<path d="M4 10v4a1 1 0 0 0 1 1h2.5l6.5 4V5L7.5 9H5a1 1 0 0 0-1 1Z"/><path d="M17.5 9.2a4 4 0 0 1 0 5.6M19.8 7a7 7 0 0 1 0 10"/>',
    saat: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    reh: '<path d="M20 11.5a7.5 7.5 0 0 1-11 6.6L4 19.5l1.4-4.5A7.5 7.5 0 1 1 20 11.5Z"/><path d="M12.4 14.6s-3-1.8-3-3.7a1.6 1.6 0 0 1 3-.8 1.6 1.6 0 0 1 3 .8c0 1.9-3 3.7-3 3.7Z"/>',
    anket: '<rect x="5" y="4.5" width="14" height="16" rx="2.5"/><path d="M9 4.5V3.5h6v1"/><path d="m8.5 10 1.5 1.5 3-3M8.5 15.5l1.5 1.5 3-3"/><path d="M15 10.5h1.5M15 16h1.5"/>',
    oyun: '<path d="M8 20.5h8M9 17.5h6l-.6-3.2c1.8-.9 2.9-2.6 2.9-4.6V8.2l-3.3-3.6-3.9 1.6L8 5l1.2 3.3L7.4 12.8 9 14.3z"/><circle cx="12.5" cy="8.2" r=".7"/>',
    ilgi: '<circle cx="9" cy="8.5" r="3"/><circle cx="17" cy="9.5" r="2.4"/><path d="M3.5 19c.4-3.2 2.6-5 5.5-5s5.1 1.8 5.5 5"/><path d="M15.5 14.3c2.6-.4 4.6 1 5 4"/>',   // 17 Aralık 2026
    meslek: '<rect x="3.5" y="8" width="17" height="11.5" rx="2.5"/><path d="M9 8V6.5A1.5 1.5 0 0 1 10.5 5h3A1.5 1.5 0 0 1 15 6.5V8"/><path d="M3.5 13h17"/>',   // 17 Aralık 2026
    arena: '<path d="M12 2.8 20 7.4v9.2l-8 4.6-8-4.6V7.4z"/><path d="m8.6 16 3.4-8 3.4 8M9.8 13.3h4.4"/>',   // K-1098
    atlasdas: '<path d="M4 5.5c2.6-1 5.3-.8 8 1 2.7-1.8 5.4-2 8-1V19c-2.6-1-5.3-.8-8 1-2.7-1.8-5.4-2-8-1z"/><path d="M12 6.5V20"/>',
    plan: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2"/><path d="m15.5 8.5 4-4M17 4.5h2.5V7"/>',
    yer: '<path d="M12 21s-6.5-5.4-6.5-11a6.5 6.5 0 0 1 13 0c0 5.6-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>',
    soru: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    not: '<path d="M13.5 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9l-5.5-5.5Z"/><path d="M13.5 3.5V9H19M8.5 13.5h7M8.5 17h4.5"/>',
    dosya: '<path d="M3.5 7a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z"/><path d="M12 10.5v5M9.5 13l2.5-2.5 2.5 2.5"/>',
    zarf: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m3.5 7 8.5 6.5L20.5 7"/>' };
  const svg = (k, renk = 'currentColor', w = 1.8) => `<svg class="ik-svg" viewBox="0 0 24 24" fill="none" stroke="${renk}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${IK[k]}</svg>`;
  const ZARF = `<span class="zarf" title="Okunmamış">${svg('zarf', '#1a0d00', 2)}</span>`;
  // zil çizelgesi (Atlas'taki ile aynı; Cuma 6–8 farklı)
  const ZIL = { n: [['08:00', '08:40'], ['08:50', '09:30'], ['09:40', '10:20'], ['10:30', '11:10'], ['11:20', '12:00'], ['12:30', '13:10'], ['13:20', '14:00'], ['14:10', '14:50']],
                c: [['08:00', '08:40'], ['08:50', '09:30'], ['09:40', '10:20'], ['10:30', '11:10'], ['11:20', '12:00'], ['12:10', '12:50'], ['13:30', '14:10'], ['14:20', '15:00']] };
  const zil = (gun, n) => (gun === 4 ? ZIL.c : ZIL.n)[n - 1] || ['', ''];   // gun: 0 = Pazartesi
  const GUN = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'], AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const AYK = ['OCA', 'ŞUB', 'MAR', 'NİS', 'MAY', 'HAZ', 'TEM', 'AĞU', 'EYL', 'EKİ', 'KAS', 'ARA'];
  const hoca = s => /@/.test(String(s || '')) ? 'Rehberlik öğretmeni' : String(s || '').split(/\s+/).map(w => w.length > 1 && w === w.toLocaleUpperCase(tr) && /\p{L}/u.test(w) ? w[0] + w.slice(1).toLocaleLowerCase(tr) : w).join(' ');
  const RENK = [['Matematik', '#22e8ff'], ['Fizik', '#5aa8ff'], ['Kimya', '#3ef08a'], ['Biyoloji', '#7bd88f'], ['İngilizce', '#ff9a3a'], ['Yabancı', '#ff9a3a'], ['Edebiyat', '#ff6b8a'], ['Türk Dili', '#ff6b8a'], ['Müzik', '#d68cff'], ['Görsel', '#d68cff'], ['Din', '#ffd166'], ['Kur', '#ffd166'], ['Peygamber', '#ffd166'], ['Ahlak', '#ffd166'], ['Tarih', '#ffb26b'], ['İnkılap', '#ffb26b'], ['Coğrafya', '#f4a261'], ['Felsefe', '#c3a6ff'], ['Rehberlik', '#b06bff'], ['Beden', '#3ef08a'], ['Spor', '#3ef08a']];
  const dersRenk = d => (RENK.find(([k]) => String(d).includes(k)) || [0, '#7ff6ff'])[1];
  const simdi = () => new Date();
  const dk = hm => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };
  const gunIdx = d => (d.getDay() + 6) % 7;   // 0 = Pazartesi
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  async function ozetYukle() {
    const [oz, tk, ul] = await Promise.all([
      (async () => { for (let i = 0; i < 3; i++) { try { const r = (await sb.rpc('umal_ogrenci_ozet', { p_no: S.no, p_kod: S.kod })).data; if (r && r.ok) return r; } catch (e) {} await new Promise(z => setTimeout(z, 1500 * (i + 1))); } return null; })(),   // K-578: ilk denemede kilit/ağ yüzünden boş dönerse yeniden dene
      (async () => { try { const { data, error } = await sb.rpc('umal_sinav_takvimi_al'); if (!error && data && Array.isArray(data.sinavlar)) return data; } catch (e) {} try { const r = await fetch('../sinav-takvimi.json?t=' + Math.floor(Date.now() / 600000), { cache: 'no-store' }); return r.ok ? await r.json() : null; } catch (e) { return null; } })(),   // K-624: panelde düzenlenen takvim
      (async () => { if (!S.sinif) return null; try { const { data, error } = await sb.from('umal_senaryo').select('anahtar,u:veri->ulke').like('anahtar', 'T|%|' + S.sinif.split('-')[0] + '|%'); if (error) return null;   // 25 Aralık 2026: idarenin "ülke geneli ortak sınav" işaretlediği dersler (yalnız anahtar + işaret, küçük)
        return new Set((data || []).filter(x => x.u === true).map(x => x.anahtar.split('|').slice(1).join('|'))); } catch (e) { return null; } })()]);
    if (ul) S.ulke = ul;
    if (oz && oz.ok) { S.program = oz.program || {}; S.yerler = oz.yerler || []; }
    if ((S.yerler || []).length) await krYukle();   // 26 Aralık 2026: bilet krokisi Sınıf Düzenleri'nden (yalnız sınav yeri varken, 3 saat cihazda)
    await konuYukle();   // K-574
    S.takvim = tk; if (!$('#liste').classList.contains('gizli')) anaCiz(true);
  }
  // K-613: sınav konuları girişte, Sınavlarım açılınca ve dakikada bir yeniden okunur (öğretmen sonradan yazınca da görünsün). Değiştiyse true.
  // K-679: sınav konusu — önce takvime bağlı eski anahtar, yoksa dönem/sınav anahtarı (D|yıl|dönem|no|seviye|ders)
  const knDA = a => String(a || '').normalize('NFC').replace(/\u0307/g, '').toLocaleLowerCase('tr').replace(/\u0307/g, '').replace(/[’'`]/g, "'").replace(/\s+/g, ' ').trim();
  function konuBul(x) { const K = S.konular || new Map(), sv = S.sinif.split('-')[0], e = K.get([x.tarih, x.ders, sv, x.ad].join('|')); if (e) return e;
    const a = String(x.tkAd || (S.takvim && S.takvim.ad) || '').toLocaleLowerCase('tr'), dm = a.match(/(\d)\.\s*dönem/), nm = a.match(/dönem\s*(\d)\./), t = new Date(x.tarih + 'T12:00'), ay = t.getMonth();
    const d = dm ? dm[1] : (ay >= 7 || ay === 0 ? '1' : '2'), n = nm ? nm[1] : '1', yil = ay >= 7 ? t.getFullYear() : t.getFullYear() - 1;
    for (const p of String(x.ad || '').split(/\s*\/\s*/)) { const t_ = knDA(p).replace(/^(seçmeli |s\. )/, ''); const v = K.get(['D', yil, d, n, sv, t_ === 'din kültürü ve ahlak bilgisi' ? 'din kültürü' : t_].join('|')) || K.get(['D', yil, d, n, sv, knDA(p)].join('|')); if (v) return v; } return null; }   // 28 Aralık 2026: "Seçmeli X" tabloda "x"
  async function konuYukle() {
    if (!S.sinif) return false;
    try { const { data, error } = await obAl('konu', () => sb.from('umal_sinav_konu').select('anahtar,konular').eq('seviye', S.sinif.split('-')[0])); if (error || !data) { S.konular = S.konular || new Map(); return false; }
      const y = new Map(data.filter(k => k.konular).map(k => [k.anahtar, k.konular])), e = JSON.stringify([...(S.konular || new Map())].sort()), d = JSON.stringify([...y].sort()); S.konular = y; return e !== d;
    } catch (e) { S.konular = S.konular || new Map(); return false; }
  }
  // 30 Aralık 2026 (Özgür Can): panelde Kelebek'e girmeyen tek sınav (uygulama.js KB_SINIFTA ile aynı): 4 Ocak 2027 4. ders 9. sınıf Seçmeli Proje ve Tasarım Uygulamaları kendi sınıfında
  const KB_SINIFTA = [['2027-01-04', 4, '9', /proje/]];
  function sinavlarim(tk = S.takvim) {   // bu sınıfın kelebek sınavları: [{tarih, ders(n. Ders), ad, bas, bit, yer}]
    if (!tk || !S.sinif) return [];
    const sv = S.sinif.split('-')[0], L = [];
    for (const x of tk.sinavlar || []) {
      const sb_ = (tk.subeler || []).find(y => y.tarih === x.tarih && y.ders === x.ders);
      const ad = (sb_ && sb_.subeler && sb_.subeler[S.sinif]) || (x.siniflar || {})[sv]; if (!ad) continue;
      const d = new Date(x.tarih + 'T12:00:00'), n = parseInt(x.ders, 10), [bas, bit] = zil(gunIdx(d), n);
      let yer = (S.yerler || []).find(y => y.tarih === x.tarih && y.ders === x.ders);
      if (yer && (d - new Date(iso(simdi()) + 'T12:00:00')) / 864e5 > 3) yer = { ...yer, gozcu: '' };   // 24 Aralık 2026: gözcü adı sınavdan 3 gün önce görünür
      const SEN = window.UmalSenaryo, h_ = SEN && S.ulke && S.ulke.size ? SEN.hedef(d) : null;
      const ulke = !!(h_ && String(ad).split(' / ').some(a => S.ulke.has([h_.yil, h_.donem, h_.no, sv, SEN.dersAnahtar(a.replace(/^(s\.|seçmeli)\s+/i, '').trim())].join('|'))));   // 25 Aralık 2026: ülke geneli ortak sınav kendi sınıfında
      const kbSinifta = KB_SINIFTA.some(([t, n_, v, re]) => t === x.tarih && n_ === n && v === sv && re.test(String(ad).toLocaleLowerCase('tr-TR')));   // 30 Aralık 2026: panelle aynı istisna
      const sinifta = ((x.yer || {})[sv]) === 'sinif' || ulke || kbSinifta;   // K-624: sınıfta yapılan sınav (kelebek yok)
      L.push({ tarih: x.tarih, d, n, ders: x.ders, ad, bas, bit, yer: sinifta ? null : yer, sinifta, ulke, senaryo: (x.senaryo || {})[sv] || '', tkAd: tk.ad || '' });
    }
    return L.sort((a, b) => (a.tarih + a.bas).localeCompare(b.tarih + b.bas));
  }
  const bitti = x => { const s = simdi(), b = iso(s); return x.tarih < b || (x.tarih === b && s.getHours() * 60 + s.getMinutes() >= dk(x.bit)); };
  // K-1149: sınav yeri uçak bileti (paneldeki Atlas sınav kartının öğrenci sürümü)
  const GK = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  // K-1151: bilette mini salon krokisi (paneldeki salonDuzeni ile aynı düzen) ve gözcü öğretmen
  const KR_DUZEN = { '11-H': '11h', '12-D': 'ozel' };
  // 26 Aralık 2026: düzen idarenin Sınıf Düzenleri bölümünden (umal_sinif_duzen); okunamazsa yukarıdaki sabit düzen (aynı değerler)
  let KR_SD = null;
  async function krYukle() {
    try { const c = JSON.parse(localStorage.getItem('atlasSinifDuzen') || 'null'); if (c && c.v && Date.now() - c.t < 3 * 36e5) { KR_SD = c.v; return; } } catch (e) {}
    try { const { data, error } = await sb.from('umal_sinif_duzen').select('sinif,acik,tur,sutun,sira');
      if (!error && Array.isArray(data) && data.length) { KR_SD = Object.fromEntries(data.map(r => [r.sinif, r])); try { localStorage.setItem('atlasSinifDuzen', JSON.stringify({ t: Date.now(), v: KR_SD })); } catch (e) {} } } catch (e) {}
  }
  function krDuzen(salon, n) {
    const sd = KR_SD && KR_SD[salon];
    const t = sd ? (sd.tur === 'sutun' ? +sd.sutun || 4 : sd.tur) : (KR_DUZEN[salon] || 4); let d, L;
    if (t === 'ozel') {
      d = []; for (let r = 0; r < 5; r++) d.push([0, r, 2, [r * 2 + 1, r * 2 + 2]]);
      for (let r = 0; r < 5; r++) d.push([2.4, r, 2, [11 + (4 - r) * 2, 12 + (4 - r) * 2]]);
      for (let r = 0; r < 5; r++) d.push([4.8, r, 2, [21 + r * 2, 22 + r * 2]]);
      d.push([2.4, 5, 1, [31]], [2.4, 6, 1, [32]], [0, 5, 2, [33, 34]], [0, 6, 2, [35, 36]]);
      const W = Math.max(...d.map(z => z[0] + z[2])); d = d.map(([z, y, w, ns]) => [Math.round((W - z - w) * 100) / 100, y, w, ns.slice().reverse()]);
      L = { sol: '', sag: 'DUVAR', on: ['DOLAP · KAPI', 'BEYAZ TAHTA', 'AKILLI TAHTA', 'ÖĞRETMEN'] };
    } else if (t === '11h') {
      d = []; for (let r = 0; r < 5; r++) d.push([4.4, r, 2, [r * 2 + 1, r * 2 + 2]]); for (let r = 0; r < 5; r++) d.push([0, r, 2, [11 + (4 - r) * 2, 12 + (4 - r) * 2]]);
      L = { sol: 'DUVAR', sag: 'DUVAR', arka: 'CAM', on: ['KAPI', 'TAHTA', 'ÖĞRETMEN'] };
    } else {
      if (!(n > 0)) return null;
      const rows = Math.max(sd && sd.tur === 'sutun' ? +sd.sira || 5 : 5, Math.ceil(n / (t * 2))); d = [];
      for (let c = 0; c < t; c++) for (let r = 0; r < rows; r++) { const rr = c % 2 === 0 ? r : rows - 1 - r, n0 = c * rows * 2 + rr * 2 + 1; d.push([c * 2.4, r, 2, [n0, n0 + 1]]); }
      L = { sol: 'CAM', sag: 'DUVAR', on: ['ÖĞRETMEN', 'TAHTA', 'KAPI'] };
    }
    L.d = d; L.W = Math.max(...d.map(z => z[0] + z[2])); L.H = Math.max(...d.map(z => z[1])) + 1; return L;
  }
  function krCiz(y) {
    const L = krDuzen(y.salon, +y.enfazla), ben = +y.sira; if (!L || !L.d.some(z => z[3].includes(ben))) return '';
    const yan = t => `<div class="ob-kr-yan${t ? '' : ' bos'}">${t ? `<span>${t}</span>` : ''}</div>`;
    const ms = L.d.map(([z, r, w, ns]) => `<div class="ob-kr-m" style="left:${z / L.W * 100}%;width:${w / L.W * 100}%;top:${r / L.H * 100}%;height:${100 / L.H}%"><div>${ns.map(n => `<i${n === ben ? ' class="ben"' : ''}></i>`).join('')}</div></div>`).join('');
    return `<div class="ob-kr"><div class="ob-kr-on">${L.on.map(t => `<span${/TAHTA/.test(t) ? ' class="th"' : ''}>${t}</span>`).join('')}</div>
        <div class="ob-kr-ic">${yan(L.sol)}<div class="ob-kr-ms" style="aspect-ratio:${L.W * 1.25} / ${L.H}">${ms}</div>${yan(L.sag)}</div>${L.arka ? `<div class="ob-kr-arka">${L.arka}</div>` : ''}
        <div class="ob-kr-lj"><span><i class="ben"></i>Senin yerin</span><span><i></i>Diğer sıralar</span></div></div>`;
  }
  function sinavBileti(x) {
    const e = t => `<div class="ob-e">${t}</div>`, sa = t => String(t || '').replace(':', '.');
    const salon = x.yer ? x.yer.salon : x.sinifta ? S.sinif : '—', sira = x.yer ? x.yer.sira : '';
    const not = x.yer ? '' : x.sinifta ? (x.ulke ? 'Ülke geneli ortak sınavdır, MEB hazırlar. Senaryo yoktur. Kendi sınıfında yapılır.' : 'Bu sınav kendi sınıfında yapılır.') : 'Salon ve sıran kelebek planı yayınlanınca burada görünür.';
    return `<div class="ob${bitti(x) ? ' bitti' : ''}"><div class="ob-ana"><img class="ob-fil" src="../okul-logo.png" alt="">
        <div class="ob-ust"><span class="ob-marka">ATLAS · SINAV KARTI</span><span class="ob-tur">${esc(x.ulke ? 'Ülke geneli ortak sınav' : (x.tkAd || 'Ortak yazılı'))}</span></div>
        <div class="ob-kisi"><div class="ob-sinav">${e('Sınav')}<b class="ob-sari">${esc(x.ad)}</b></div></div>
        <div class="ob-rota"><div><small>KENDİ SINIFI</small><b>${esc(S.sinif)}</b></div><div class="ob-cizgi"><span>✈</span></div><div class="sag"><small>SINAV SALONU</small><b>${esc(salon)}</b></div></div>
        <div class="ob-alt"><div>${e('Tarih')}<b>${x.d.getDate()} ${AYK[x.d.getMonth()].charAt(0) + AYK[x.d.getMonth()].slice(1).toLocaleLowerCase('tr')} ${GK[gunIdx(x.d)]}</b></div><div>${e('Ders')}<b>${esc(x.ders)}</b></div><div>${e('Saat')}<b>${sa(x.bas)}–${sa(x.bit)}</b></div></div></div>
      <div class="ob-kocan"><div>${e('Salon')}<div class="ob-salon">${esc(salon)}</div>${e('Sınav başlıyor')}<b>${sa(x.bas)}</b></div>
        <div>${sira !== '' ? `${e('Sıra')}<div class="ob-sira">${esc(sira)}</div>` : `${e('Sıra')}<div class="ob-sira bos">—</div>`}${x.yer && x.yer.gozcu ? `<div class="ob-gozcu">${e('Gözcü öğretmen')}<b>${esc(baslik(x.yer.gozcu))}</b></div>` : ''}</div>
        ${not ? `<div class="ob-not">${not}</div>` : ''}${x.yer ? krCiz(x.yer) : ''}<div class="ob-barkod"></div></div></div>`;
  }
  function bugunDersleri() {
    const s = simdi(), g = gunIdx(s); if (g > 4 || !S.program) return [];
    const t = s.getHours() * 60 + s.getMinutes(), L = []; let sira = false;
    for (let n = 1; n <= 8; n++) {
      const c = S.program[g + '-' + n]; if (!c || !c.ders) continue;
      const [a, b] = zil(g, n); let d = t >= dk(b) ? 'bit' : t >= dk(a) ? 'simdi' : '';
      if (!d && !sira && !L.some(x => x.d === 'simdi')) { d = 'sira'; sira = true; }
      L.push({ n, ders: c.ders, a, d });
    }
    return L;
  }
  function bkTelHtml(nx, G, s, bugun_, fark) {   // 24 Aralık 2026: telefon ana sayfası sınav kutusu / küçük bilet
    const sa = t => String(t || '').replace(':', '.'), pz = new Date(nx.d); pz.setHours(0, 0, 0, 0); pz.setDate(pz.getDate() - gunIdx(pz));
    const esik = new Date(pz); esik.setDate(esik.getDate() - 2);   // sınavın haftasından önceki cumartesi 00.00
    const gk = Math.round((new Date(nx.tarih + 'T12:00') - new Date(iso(s) + 'T12:00')) / 864e5), kac = gk <= 0 ? 'bugün' : gk === 1 ? 'yarın' : gk + ' gün sonra';
    const ok = '<button type="button" class="bk-ok" data-svgit aria-label="Sınavlarım"><ok-r></ok-r></button>';
    const konu = konuBul(nx) ? '<div class="bk-konu">Bu sınavın konuları yazıldı · Sınavlarım\'da gör</div>' : '';
    const ac = S.bkAcik === nx.tarih + '|' + nx.ders, bil = `<button type="button" class="bk-goster" data-bkgoster>${ac ? 'Biletimi gizle' : 'Biletimi göster'}</button><div class="bk-buyuk"${ac ? '' : ' hidden'}>${sinavBileti(nx)}</div>`;   // Ahmet: "Biletimi göstere basarsa büyük biletini göster"

    if (s < esik) return `<div class="bk-satir" data-svgit><div class="bk-t"><b>${nx.d.getDate()}</b><small>${AY[nx.d.getMonth()]}</small></div>
        <div class="bk-m"><small>Sıradaki sınavın · ${kac}</small><b>${esc(nx.ad)}</b><span>${GUN[gunIdx(nx.d)]}${G.length > 1 ? '' : ' · ' + esc(nx.ders)} · ${sa(nx.bas)}${G.length > 1 ? ` · o gün ${G.length} sınav` : ''}</span></div>${ok}</div>${bil}${konu}`;
    const yer = nx.yer ? `<div class="bk-ik"><div><small>Salon</small><b>${esc(nx.yer.salon)}</b></div><div><small>Sıra</small><b>${esc(nx.yer.sira)}</b></div></div>`
      : nx.sinifta ? `<small>Sınav yeri</small><span>Kendi sınıfın</span>` : `<small>Salon ve sıra</small><span>Kelebek planı yayınlanınca</span>`;
    const D = G.filter(x => x !== nx && !bitti(x)), dg = D.length ? `<div class="bk-dg"><div class="bk-dgy" data-svgit>${bugun_ ? 'Bugün' : 'O gün'} ${D.length} sınav daha · ${D.map(x => esc(x.ders)).join(', ')}</div>${ok}</div>` : '';
    return `<div class="bk-bil" data-bkgoster><img class="bk-fil" src="../okul-logo.png" alt=""><div class="bk-sol"><small>Atlas · Sınav kartı${fark > 0 ? '' : ' · şimdi sürüyor'}</small><b>${esc(nx.ad)}</b>
        <span>${bugun_ ? 'Bugün' : GUN[gunIdx(nx.d)] + ' ' + nx.d.getDate() + ' ' + AY[nx.d.getMonth()]}</span><span>${esc(nx.ders)} · ${sa(nx.bas)} – ${sa(nx.bit)}</span></div>
        <div class="bk-kocan">${yer}</div></div>${dg}${bil}${konu}`;
  }
  document.addEventListener('click', ev => { const b = ev.target.closest('#bugunKart [data-bkgoster]'); if (!b) return; const k = $('#bugunKart'), bb = k.querySelector('.bk-buyuk'), t = k.querySelector('.bk-goster'); if (!bb) return;   // büyük bileti aç/kapat
    bb.hidden = !bb.hidden; if (t) t.textContent = bb.hidden ? 'Biletimi göster' : 'Biletimi gizle';
    const nx = sinavlarim().filter(x => !bitti(x))[0]; S.bkAcik = !bb.hidden && nx ? nx.tarih + '|' + nx.ders : ''; });
  document.addEventListener('click', ev => { const b = ev.target.closest('#bugunKart [data-svgit]'); if (!b) return;   // 24 Aralık 2026: telefon sınav kutusu → Sınavlarım
    const g = document.createElement('button'); g.dataset.git = 's-sinav'; $('#kutular').appendChild(g); try { g.click(); } finally { g.remove(); } });
  // 29 Aralık 2026 (Ahmet: "Atlas anketi ... öğrenci ekranında en üste al"): ust işaretli, doldurulmamış anketin kartı. Veri girişte gelen form listesinden; ek istek yok.
  const notKapandi = () => { try { return !!S.notSade || localStorage.getItem('umalNotSade') === '1'; } catch (e) { return !!S.notSade; } };
  const ilkSinavGun = () => { const g = ((S.takvim && S.takvim.sinavlar) || []).map(x => x.tarih).filter(t => t > '2026-12-30' && t < '2027-02-01').sort()[0]; return g || '2027-01-04'; };   // Ocak sınavlarının ilk günü takvimden; takvim inmediyse 4 Ocak
  function anketUstCiz() {
    const k = $('#anketUst'); if (!k) return;
    const L = ozel() ? [] : S.formlar.filter(f => f.ust && !f.doldu && (f.sorular || []).length);
    // 30 Aralık 2026 (Ahmet: "Hepsini kabul ediyorum"): teşekkür notu (kapatınca bir daha gelmez) ve yorum satırı anketle aynı kutuda; ikisi de ilk sınav günü kendiliğinden kalkar
    const once = !ozel() && !!S.kod && iso(simdi()) < ilkSinavGun(), nt = once && !notKapandi(), yo = once && yrAcik(), n = L.length + (yo ? 1 : 0);
    const r = L.map(f => `<button type="button" class="uk-s" data-au="${esc(f.id)}"><span class="au-ik">${svg('anket')}</span><span class="au-m"><b>${esc(f.ad)}</b><small>${f.anonim ? 'Adsız · ' : ''}${f.sorular.length} soru${f.bitis && f.bitis < '9999' ? ' · <span class="au-t">son gün ' + esc(new Date(f.bitis + 'T12:00:00').toLocaleDateString(tr, { day: 'numeric', month: 'long' })) + '</span>' : ''}</small></span><span class="au-ok"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></span></button>`).join('')
      + (yo ? `<button type="button" class="uk-s" data-auyorum><span class="au-ik ye">${aSvg(AIK.yorum)}</span><span class="au-m"><b>Atlas'a yorum yaz</b><small>Onaylanınca tahtada çıkar</small></span><span class="au-ok"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></span></button>` : '');
    const h = n || nt ? `<div class="kart uk${n % 2 ? ' tek' : ''}">${nt ? `<div class="uk-s uk-n1"><span class="au-ik al">${aSvg('<path d="M5 12.5l4.2 4.2L19 7"/>')}</span><span class="uk-n">Yorumlarınızı okuduk, ana sayfayı bu yüzden sadeleştirdik. Yazmaya devam edin.</span><button type="button" class="au-ok uk-kapat" data-aukapat aria-label="Notu kapat">${aSvg('<path d="M7 7l10 10M17 7L7 17"/>')}</button></div>` : ''}${r}</div>` : '';
    if (k.dataset.h !== h) { k.dataset.h = h; k.innerHTML = h; }
    k.onclick = ev => { if (ev.target.closest('[data-aukapat]')) { try { localStorage.setItem('umalNotSade', '1'); } catch (e) {} S.notSade = 1; anketUstCiz(); return; }
      if (ev.target.closest('[data-auyorum]')) { yeniGorduYaz('yorum'); yrAc(); return; }
      const b = ev.target.closest('[data-au]'), f = b && S.formlar.find(x => x.id === b.dataset.au); if (f) formAc(f); };
  }
  function anaCiz(sessiz) {
    ustBilgi();
    const s = simdi(), SV = sinavlarim(), kalan = SV.filter(x => !bitti(x)), nx = kalan[0];
    const bk = $('#bugunKart');
    if (nx) {
      const bas = new Date(nx.tarih + 'T' + nx.bas + ':00'), fark = Math.max(0, bas - s), g = Math.floor(fark / 864e5), h = Math.floor(fark % 864e5 / 36e5), m = Math.floor(fark % 36e5 / 6e4);
      // K-1147: sıradaki sınav gününün bütün sınavları   // K-1153: bugünün tarihi, geri sayım ve biletteki öğrenci adı/no/sınıf kaldırıldı
      const G = SV.filter(x => x.tarih === nx.tarih), bugun_ = nx.tarih === iso(s);
      const yerS = x => x.yer ? `<span class="sg-yer">Salon ${esc(x.yer.salon)} · Sıra ${esc(x.yer.sira)}</span>` : x.sinifta ? '<span class="sg-yer">Kendi sınıfın</span>' : '<span class="soluk">Yerin plan yayınlanınca görünür</span>';
      // 24 Aralık 2026 (Ahmet: telefonda büyük boş bilet yer kaplamasın): telefonda sınavın haftasından önceki cumartesiye kadar tek satırlık takvim kutusu, o cumartesiden itibaren küçük bilet; tam bilet Sınavlarım'da. Bilgisayar görünümü aynen.
      if (TEL() || $('#anaBugun')) { bk.innerHTML = bkTelHtml(nx, G, s, bugun_, fark); bk.classList.add('bk-sade'); bk.classList.remove('gizli'); }
      else { bk.classList.remove('bk-sade');
      bk.innerHTML = `<h2 style="margin:0">${bugun_ ? 'Bugünkü sınavların' : `Sıradaki sınav günün: ${GUN[gunIdx(nx.d)]} ${nx.d.getDate()} ${AY[nx.d.getMonth()]}`}</h2>
        <div class="soluk kucuk">${G.length} sınav · sıradaki ${esc(nx.ad)} · ${esc(nx.ders)} · ${nx.bas.replace(':', '.')}</div>
        ${fark > 0 ? '' : '<div class="say"><div><b>Şimdi</b><span>sınav sürüyor</span></div></div>'}
        ${(() => { const k = x => x.tarih + '|' + x.ders, sc = G.findIndex(x => k(x) === S.bilSec && !bitti(x)), si = sc >= 0 ? sc : Math.max(0, G.indexOf(nx));   // K-1149
          return `<div class="ob-tek">${G.map((x, i) => `<div data-bk="${i}" data-bkey="${esc(k(x))}"${i === si ? '' : ' hidden'}>${sinavBileti(x)}</div>`).join('')}</div>`
            + (G.length > 1 ? `<div class="ob-baslik">O GÜNÜN DİĞER SINAVLARI</div><div class="ob-miniler">${G.map((x, i) => `<button type="button" class="ob-mini${bitti(x) ? ' bitti' : ''}" data-bsec="${i}"${i === si ? ' hidden' : ''}><b>${esc(x.ders)} · ${x.bas.replace(':', '.')}–${x.bit.replace(':', '.')}</b><span>${esc(x.ad)} → ${bitti(x) ? 'Bitti' : x.yer ? `Salon ${esc(x.yer.salon)} · Sıra ${esc(x.yer.sira)}` : x.sinifta ? 'Kendi sınıfın' : 'plan yayınlanınca'}</span></button>`).join('')}</div>` : ''); })()}
        ${konuBul(nx) ? '<div class="soluk kucuk" style="margin-top:8px">Bu sınavın konuları yazıldı · Sınavlarım\'da gör</div>' : ''}`;
      bk.classList.remove('gizli'); }
    } else bk.classList.add('gizli');
    anketUstCiz();
    const BD = bugunDersleri();
    $('#bugunDersler').innerHTML = BD.map(x => `<div class="${x.d === 'bit' ? 'bit' : x.d ? 'sr' : ''}">${x.n}. Ders${x.d === 'simdi' ? ' · şimdi' : x.d === 'sira' ? ' · sıradaki' : ''}<b>${esc(x.ders)}</b></div>`).join('');
    $('#dersKart').classList.add('gizli');   // K-716ay: ana ekranda bugünkü ders şeridi gösterilmiyor
    const acikForm = S.formlar.filter(f => !f.doldu).length;
    const acikYeni = S.formlar.filter(f => !f.doldu && !f.ust).length;   // en üstte kartı olan anket kutuda ayrıca rozetlenmez
    const kutu = (id, ik, renk, ad, alt, ok = true, zarf = false, etiket = '') => `<button data-git="${id}" ${ok ? '' : 'disabled'}>${zarf ? ZARF : ''}${etiket && !(etiket === 'YENİ' && !yeniGoster(id)) ? `<span class="zarf etiket" data-yenietk>${esc(etiket)}</span>` : ''}<i class="ik" style="--c:${renk}">${svg(ik)}</i><b>${ad}</b><small>${alt}</small></button>`;
    const soK = soAktif() ? (() => { const [a, b] = soAralik('hafta', simdi()), st = SO.L ? soIstat(a, b) : null; return `<button data-git="soru"><i class="ik" style="--c:#22e8ff">${svg('soru')}</i><b>Soru takibi</b><small>${st ? (st.n ? `Bu hafta ${st.n.toLocaleString(tr)} soru · net ${sayi1(st.net)}` : 'Bugün çözdüğün soruları gir') : 'YKS soru ve net takibi'}</small></button>`; })() : '';
    if (ozel()) { if (sessiz === true) { if (!$('#s-plan').classList.contains('gizli') && PL.veri) plCiz(); return; } plAc(); return; }   // K-598: özel ders öğrencisi doğrudan çalışma planına
    const noK = NO.L.length ? (() => { const y = noYeni(), n = y[0] || NO.L[0];
      if (TEL()) return kutu('notlar', 'not', '#3ef08a', 'Notlarım', y.length ? (y.length > 1 ? y.length + ' yeni not' : 'Yeni not: ' + esc(n.ders)) : esc(n.ders) + ' · ' + esc(noYaz(n.not)), true, !!y.length);   // K-750: telefonda küçük kutu
      return `<button data-git="notlar" class="genis no-ana ${y.length ? 'yeni' : ''}">${y.length ? ZARF : ''}<i class="ik" style="--c:#3ef08a">${svg('not')}</i><span><b>Notlarım</b><small>${y.length ? (y.length > 1 ? y.length + ' yeni not' : 'Yeni not: ' + esc(n.ders)) : esc(n.ders) + ' · ' + esc(n.sinav)}</small></span><span class="so-mini"><b style="color:${noRenk(n.not)}">${esc(noYaz(n.not))}</b><small>${esc(n.ders)}</small></span></button>`; })()
      : TEL() ? kutu('notlar', 'not', '#3ef08a', 'Notlarım', 'Notlar ve ders performansım')   // notu olmayan da DersMap kayıtlarına ulaşsın
        : `<button data-git="notlar" class="genis no-ana"><i class="ik" style="--c:#3ef08a">${svg('not')}</i><span><b>Notlarım</b><small>Notlar ve ders performansım</small></span></button>`;
    const odA = odAnaHtml(), kHtml = odA + gzKutu() + noK + ddKutu() + soK + kutu('s-sinav', 'sinav', '#22e8ff', 'Sınavlarım', SV.length ? (kalan.length ? kalan.length + ' sınav kaldı' : 'Sınavlar bitti') : 'Takvim yok')
      + kutu('duy', 'duy', '#ff9a3a', 'Duyurular', DY.L.length ? (DY.L[0].baslik.length > 26 ? DY.L[0].baslik.slice(0, 25) + '…' : DY.L[0].baslik) : 'Duyuru yok', true, dyYeni())
      + kutu('s-program', 'ders', '#3ef08a', 'Ders programım', S.program && Object.keys(S.program).length ? 'Haftalık' : 'Henüz yok', !!(S.program && Object.keys(S.program).length))
      + ((RH.mesajlar || []).length ? kutu('s-reh', 'reh', '#b06bff', 'Rehberlik', rhMesajYeni() ? 'Yeni mesajın var' : 'Rehber öğretmenle mesajlar', true, rhMesajYeni()) : '')   // K-792: yalnız rehber öğretmenden mesaj varsa
      + kutu('mektup', 'zarf', '#b06bff', 'Rehberliğe mektup', 'Yalnız rehber öğretmenler okur')   // K-791: mektup ve randevu ana sayfada ayrı kutu
      + kutu('randevu', 'saat', '#22e8ff', 'Rehberlik randevusu', rvYakin() ? (rvYakin().durum === 'davet' ? 'Davet: ' : 'Randevun: ') + rvKisa(rvYakin().zaman) : RV.M.length ? 'Boş saat seç ya da iste' : 'Randevu iste', true, rvYeni())
      + kutu('arena', 'arena', '#22e8ff', 'Atlas Arena', 'Canlı bilgi yarışması', true, false, 'YENİ')   // K-1098: Atlas Arena (oyun/arena.js)
      + kutu('eglence', 'oyun', '#ffd43b', 'Eğlence', 'Oyunlar · Bilgi yarışması · Dünya Turu', true, false, 'YENİ')   // 19 Aralık 2026: Eğlence (tahtadaki 6 kategori); Oyunlar buradan açılır
      + kutu('atlasdas', 'atlasdas', '#f5c542', 'Atlasdaş', 'Kitabını paylaş · arkadaşının kitabını oku', true, false, 'YENİ')   // 27 Kasım 2026: okulun ortak kitaplığı (atlasdas/atlasdas.js)
      + kutu('ilgi', 'ilgi', '#3ef08a', 'İlgi alanlarım', 'Aynı ilgiyi paylaşan arkadaşlarınla grup', true, false, 'YENİ')   // 17 Aralık 2026: ilgi alanı grupları (ilgi.js)
      + kutu('meslek', 'meslek', '#ffb454', 'Meslek Yolum', yeniGordu('meslek2') ? 'Sana uyan meslekleri ve bölümleri keşfet' : '<span class="etiket gel" data-gel>Geliştirildi</span>Meslekleri keşfet')   // 17 Aralık 2026: meslek ve bölüm rehberi (meslek.js); 25 Aralık 2026: anket geliştirildi, "Geliştirildi" etiketi alt yazının başında (köşedeki etiket uzun yazıda başlığın üstüne binerdi), öğrenci bir kez açana kadar durur (bu cihazda)
      + kutu('s-anket', 'anket', '#ffd166', 'Anketler', acikForm ? acikForm + ' doldurulacak form' : (S.formlar.length ? 'Hepsini doldurdun' : 'Açık form yok'), true, false, acikYeni ? (acikYeni > 1 ? acikYeni + ' yeni anket' : 'Yeni anket') : '')
      + (odA || yrAcik() ? '' : kutu('odev', 'odev', '#22e8ff', 'Ödevlerim', odOzet()))   // 19 Aralık 2026: ödev sistemi
      + kutu('plan', 'plan', '#ff6b8a', 'Çalışma planım', rpYeni() ? 'Rehberlikten yeni plan' : (b => b && b.n ? `Bugün ${b.ok}/${b.n} görev` : 'Haftanı planla')(plBugun()), true, rpYeni());
    { const tk = $('#tzAnaKart'), th = tzKutu(); if (tk && tk.dataset.h !== th) { tk.dataset.h = th; tk.innerHTML = th; } }   // K-808: gezi günü en üstte
    const kUst = blKutu() + msKutu(), kAnah = kHtml + kUst, ayni = sessiz === true && ANA.son === kAnah && $('#kutular').children.length; ANA.son = kAnah;   // K-803: veri değişmediyse kutular yeniden çizilmez (pırpır olmasın)
    if (!ayni) { { const o = $('#bgOdev'); if (o) o.innerHTML = ''; } $('#kutular').innerHTML = kHtml;
    $('#kutular').insertAdjacentHTML('afterbegin', kUst);   // K-794: Öneri bildir Ayarlar'da   // K-716cx: en üst sıra — Mesajlar solda, Öneri bildir sağda
    if (TEL()) { const k = $('#kutular'); [...k.querySelectorAll(':scope > .gz-ana, :scope > .il-ana, :scope > .gb-uyari')].reverse().forEach(e => k.prepend(e)); }   // K-750: telefonda gezi en üstte tam satır, diğerleri ikişer kutu
    { const oa = $('#odAna'); if (oa) $('#kutular').prepend(oa); }   // 19 Aralık 2026: ödev kartı her zaman en üstte
    if (!$('#anaBugun')) kutuSirala();   // K-716da: son açılan kutu en üste · 29 Aralık 2026: sade ana sayfada kutuların yeri sabit
    yeniIzle($('#kutular'));   // 24 Aralık 2026: ekranda görülen YENİ etiketi sonraki açılışta çıkmaz
    sozCiz();
    { const OK = '<svg class="k-ok" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';   // K-800: renk, ok, tamamlandı işareti, açılış
      $('#kutular').querySelectorAll(':scope > button').forEach((b, i) => { const ik = b.querySelector('.ik'), c = ik && ik.style.getPropertyValue('--c'); if (c) b.style.setProperty('--c', c); b.style.setProperty('--i', i); if (!b.classList.contains('genis') && !b.querySelector('.k-ok')) b.insertAdjacentHTML('beforeend', OK); });
      const an = $('#kutular [data-git="s-anket"]'); if (an && !acikForm && S.formlar.length && !an.querySelector('.k-tik')) an.insertAdjacentHTML('beforeend', '<span class="k-tik" aria-label="Tamamlandı"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>');
      if (sessiz !== true && !ANA.anim) { ANA.anim = true; const k_ = $('#kutular'); k_.classList.remove('giris-an'); void k_.offsetWidth; k_.classList.add('giris-an'); setTimeout(() => k_.classList.remove('giris-an'), 1200); }   // açılış süzülmesi yalnız uygulama ilk açılınca
      } }
    zilCiz(); seriCiz(); bsCiz(); sadeDuzen(); anaDuzen();   // K-1026: Bugün şeridi + uzun ekranda yerleşim
    rvAnaCiz(); dyAnaCiz(); tuAnaCiz(); yrAnaCiz();   // 13 Aralık 2026: Atlas'a yorum yaz kartı
    try { const k = $('#tanitAnaKart'), h = window.UmalTanit && S.sinif !== 'ÖZEL' ? UmalTanit.kart('kart') : ''; if (k && k.dataset.h !== h) { k.dataset.h = h; k.innerHTML = h; } } catch (e) {}   // 24 Aralık 2026: Atlas'ı tanı (atlas-tanit.js)
    try { const k = $('#ofisAnaKart'), h = window.UmalOfis && S.sinif !== 'ÖZEL' ? `<div class="ofis-sira">${UmalOfis.kart('kart')}<button type="button" class="kart el-k" data-elestir><i class="el-ik" aria-hidden="true">${EL_IK}</i><b>Uygulamayı eleştir</b><small>Ne eklensin, ne çıksın</small></button></div>` : ''; if (k && k.dataset.h !== h) { k.dataset.h = h; k.innerHTML = h; } } catch (e) {}   // 25 Aralık 2026: Atlas'ı ziyaret et (atlas-ofis.js)
    if (sessiz === true) return;
    goster('liste'); window.scrollTo(0, 0);
  }
  // K-716da: küçük kutular son kullanıma göre sıralanır (geniş uyarı/not kutuları yerinde kalır)
  const kSonAn = () => 'ogrKutuSon:' + (S.no || '');
  const kSon = () => { try { return JSON.parse(localStorage.getItem(kSonAn()) || '{}') || {}; } catch (e) { return {}; } };
  const kAnahtar = e => e.dataset.git || e.getAttribute('href') || '';
  function yeniGordu(id) { try { return localStorage.getItem('umalYeniGor:' + id) === '1'; } catch (e) { return false; } }
  function yeniGorduYaz(id) { try { localStorage.setItem('umalYeniGor:' + id, '1'); } catch (e) {} }
  // 24 Aralık 2026: "YENİ" etiketi kutu ekranda bir kez görülünce kalkar (açılmasa da). Görüldüğü açılış boyunca durur, sonraki açılışta çıkmaz. Yalnız bu cihazın hafızası; sunucuya istek yok.
  function yeniBu() { return yeniBu.S || (yeniBu.S = new Set()); }   // bu açılışta görülen etiketler (açılış boyunca durur)
  function yeniGoster(id) { return !yeniGordu(id) || yeniBu().has(id); }
  function yeniGorulDu(e) { const b = e.closest('[data-git],[data-ozgit]'), id = e.dataset.yenietk || (b && (b.dataset.git || b.dataset.ozgit)); if (!id) return; yeniBu().add(id); yeniGorduYaz(id); }   // 28 Aralık 2026: data-yenietk="anahtar" olan etiket kendi anahtarıyla (ör. yorum kartı)
  function yeniIzle(kok) { if (!kok) return; if (yeniIzle.io === undefined) yeniIzle.io = 'IntersectionObserver' in window ? new IntersectionObserver(L => L.forEach(g => { if (g.isIntersecting) { yeniIzle.io.unobserve(g.target); yeniGorulDu(g.target); } }), { threshold: 0.6 }) : null;
    kok.querySelectorAll('[data-yenietk]').forEach(e => { if (e.textContent !== 'YENİ') return; if (yeniIzle.io) yeniIzle.io.observe(e); else yeniGorulDu(e); }); }
  function kutuSirala() { const k = $('#kutular'); if (!k) return; const t = kSon(), sl = [...k.children].filter(e => !e.classList.contains('genis') && kAnahtar(e));
    const sr = sl.map((e, i) => [e, i]).sort((a, b) => (t[kAnahtar(b[0])] || 0) - (t[kAnahtar(a[0])] || 0) || a[1] - b[1]).map(x => x[0]);
    const ph = sl.map(e => { const c = document.createComment(''); e.before(c); return c; }); ph.forEach((c, i) => c.replaceWith(sr[i])); }
  $('#kutular').addEventListener('click', ev => { const e = ev.target.closest('#kutular > *'); if (!e || e.disabled || e.classList.contains('genis')) return; const a = kAnahtar(e); if (!a) return; try { const t = kSon(); t[a] = Date.now(); localStorage.setItem(kSonAn(), JSON.stringify(t)); } catch (x) {} }, true);
  $('#kutular').onclick = ev => { const b = ev.target.closest('[data-git]'); if (!b || b.disabled) return; const id = b.dataset.git;
    yeniGorduYaz(id); yeniBu().delete(id); const ye = b.querySelector('[data-yenietk]'); if (ye && ye.textContent === 'YENİ') ye.remove();   // 5 Aralık 2026: "YENİ" etiketi öğrenci kutuyu bir kez açınca kalkar (bu cihazda)
    if (id === 'bild') return blAc(); if (id === 'telsiz') return tzoAc(); if (id === 'oyun') return oyunAc(); if (id === 'eglence') return egAc(); if (id === 'arena') return arenaAc(); if (id === 'atlasdas') return kdAc(); if (id === 'ilgi') return ilgiAc(); if (id === 'meslek') return meslekAc(); blUrlOku(id);
    if (id === 's-anket') return listeCiz(); if (id === 's-sinav') { sinavCiz(); haritaCiz(true); sinavlarYukle().then(() => { if (!$('#s-sinav').classList.contains('gizli')) sinavCiz(); }); konuYukle().then(d => { if (d && !$('#s-sinav').classList.contains('gizli')) sinavCiz(); }); } if (id === 's-program') programCiz(); if (id === 's-reh') return rehAc(); if (id === 'mektup') { RV.dis = true; return mkAc(); } if (id === 'randevu') { RV.dis = true; return rvAc(); } if (id === 'duy') return dyAc(); if (id === 'plan') return plAc(); if (id === 'odev') return odAc(); if (id === 'bld') return bdAc(); if (id === 'msj') return msAc(); if (id === 'soru') return soAc(); if (id === 'yksh' && window.UmalYksH) { goster('s-yksh'); window.scrollTo(0, 0); ykshGeriBagla(); return UmalYksH.ac({ S, esc, el: $('#ykshIc'), baslik: $('#ykshBaslik') }); } if (id === 'yks' && window.UmalYks) { goster('s-yks'); window.scrollTo(0, 0); ANA_YKS = 0; return UmalYks.ac({ sb, S, esc, el: $('#yksIc') }); } if (id === 'notlar') return noAc(); if (id === 'gezi') return gzAc(+b.dataset.gz || 0); if (id === 'ilan') return ilAc(+b.dataset.il || 0); if (id === 'bsk') return bskAc(+b.dataset.bsk || 0); if (id === 'gbil') return gbAc(+b.dataset.gb || 0); if (id === 'dd') return ddAc(); goster(id); window.scrollTo(0, 0); };
  const GERI_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>';
  function atlasOnay(b_, a_) { const kay = document.querySelector('#acilis .atl'); let t = document.getElementById('atlOnay');   // K-788: Atlas başparmakla kısa onay kartı
    if (!t) { t = document.createElement('div'); t.id = 'atlOnay'; t.className = 'atl-onay'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.innerHTML = `<div class="ao-robot">${kay ? kay.outerHTML.replace(/(id="|url\(#)(elG|tkG|parla)/g, '$1ao$2') : ''}</div><div class="ao-yazi"><b>${esc(b_)}</b><span>${esc(a_ || '')}</span></div>`;
    const mn = document.querySelector('main'), serit = !!(mn && mn.offsetParent !== null && !document.querySelector('#acilis.tikli'));   // K-1159: panel gibi üst şerit; ekranın en üstünde, içeriği örtmez
    t.classList.toggle('ao-serit', serit);
    if (serit) { if (t.parentNode !== mn || mn.firstElementChild !== t) mn.prepend(t); } else if (t.parentNode !== document.body) document.body.appendChild(t);
    t.classList.remove('tikli', 'gor'); void t.offsetWidth; t.classList.add('gor', 'tikli'); clearTimeout(atlasOnay.z); atlasOnay.z = setTimeout(() => t.classList.remove('gor'), 2400); }
  const ANA = { son: '', anim: false };
  // 19 Aralık 2026: Eğlence — tahtadaki Eğlence ekranının 6 kategorisi; telefonda olan oyunlar açılır, olmayanlar "yeni" etiketiyle durur
  const EG = { ici: false };
  const EG_KAT = [
    ['Strateji Laboratuvarı', '#a78bfa', '#1b1838', [['Satranç', 'satranc', 1], ['Mangala', 'mangala', 1], ['Dama', 'dama', 1], ['Tavla', 'tavla', 1], ['XOX', 'xox', 1]]],
    ['Dünya Laboratuvarı', '#4ade80', '#0f2619', [['Dünya Turu', 'dunya', 0], ['Türkiye Turu', 'turkiye', 0], ['Konum Avı', 'konum', 0], ['Rota Yarışı', 'rota', 0]]],
    ['Macera', '#c084fc', '#20163a', [["Atlas'la Ben", 'labirent', 0], ['İkili Macera', 'ikili', 1]]],
    ['Liderlik Laboratuvarı', '#fbbf24', '#2a1f0c', [['Karar Anı', 'karar', 0], ['Mentor', 'mentor', 0]]],
    ['Yaratıcılık Laboratuvarı', '#f472b6', '#2a1222', [['Hikâye Zinciri', 'hikaye', 1]]],
    ['Dijital Öğrenme', '#2dd4bf', '#0d2624', [['Kitap oyunları', 'kitap', 0]]]];
  const EG_KILIC = '<svg class="eg-kl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="Arkadaşınla düello"><path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2"/></svg>';
  // 20 Aralık 2026: tek Geri — oyunun içindeki gizli geri düğmesi varsa üstteki Geri ona basar (bir üst ekran), yoksa bölümden çıkar
  function ykshGeri(ev) { if (window.UmalYksH && UmalYksH.geri()) { ev.preventDefault(); ev.stopImmediatePropagation(); } }
  function ykshGeriBagla() { const g = $('#s-yksh [data-ana]'); if (g && !g.dataset.yh) { g.dataset.yh = '1'; g.addEventListener('click', ykshGeri, true); } }   // YKS Hazırlık: Geri önce alanın içinde bir adım geri
  function icGeri(ev, kok) { const ic = document.querySelector(kok + ' [data-geri][data-dis]'); if (!ic) return false; ev.preventDefault(); ev.stopImmediatePropagation(); ic.click(); window.scrollTo(0, 0); return true; }
  function egDon(ev) { if (!EG.ici) return; EG.ici = false; if (ev) { ev.preventDefault(); ev.stopImmediatePropagation(); } egAc(); }
  function egCiz() {
    const k = $('#egKok'), h1 = $('#s-eglence .ust2 h1'); if (h1) h1.textContent = 'Oyunlar';   // 29 Aralık 2026: "Eğlence" artık bunun üstündeki başlık
    k.innerHTML = EG_KAT.map(([ad, c, bg, G]) => `<div class="eg-kat" style="--c:${c};--bg:${bg};--cb:${c}8c;--cv:${c}cc"><b class="eg-ad">${esc(ad)}</b><div class="eg-iki">${G.map(([g, id, du]) => `<button class="eg-oy ${id ? 'var' : ''}" data-egoy="${id}" data-egad="${esc(g)}"><span>${esc(g)}</span>${id ? '' : '<small>yeni</small>'}${du ? EG_KILIC : ''}</button>`).join('')}</div></div>`).join('')
      + `<div class="eg-not">Renkli çerçeveli oyunlar telefonda oynanır, "yeni" yazanlar eklenecek. ${EG_KILIC} işaretli oyunlarda arkadaşınla düello yapabilirsin.</div>`;
  }
  async function egAc() {
    EG.tek = false; goster('s-eglence'); window.scrollTo(0, 0); egCiz();
    const g = $('#s-eglence [data-ana]'), k = $('#egKok');
    if (g && !g.dataset.eg) { g.dataset.eg = '1';
      g.addEventListener('click', ev => { if (k.querySelector('.eg-kat')) return; const ic = k.querySelector('[data-geri][data-dis]'); ev.preventDefault(); ev.stopImmediatePropagation();
        if (ic) { ic.click(); window.scrollTo(0, 0); return; } if (window.UmalDunya) window.UmalDunya.kapat(); if (window.UmalTurkiye) window.UmalTurkiye.kapat(); if (window.UmalKonum) window.UmalKonum.kapat(); if (window.UmalRota) window.UmalRota.kapat(); if (window.UmalLabirent) window.UmalLabirent.kapat(); if (window.UmalLiderlik) window.UmalLiderlik.kapat(); egBas(); window.scrollTo(0, 0); }, true);
      k.addEventListener('click', ev => { const b = ev.target.closest('[data-egoy]'); if (!b) return; egOyna(b.dataset.egoy, b.dataset.egad); }); }
  }
  const egYukle = src => new Promise((ok, red) => { const sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = red; document.head.appendChild(sc); });
  const egBas = () => { if (EG.tek) { EG.tek = false; $('#egKok').innerHTML = ''; geriGit(); } else egCiz(); };
  function bilgiAc() { egAc(); EG.tek = true; egOyna('bilgi', 'Bilgi Yarışması'); }   // 29 Aralık 2026: ana sayfadaki Bilgi yarışması kutusu
  async function egOyna(id, ad) {
    const k = $('#egKok'), h1 = $('#s-eglence .ust2 h1');
    if (!id) return uyar(`${ad} yakında telefona da geliyor. Şimdilik tahtada oynanıyor.`);
    if (['satranc', 'mangala', 'xox', 'dama', 'tavla', 'ikili', 'hikaye'].includes(id)) { EG.ici = true; return oyunAc(id); }
    if (id === 'kitap') { EG.ici = true; return ppAc(); }
    if (id === 'bilgi') {
      if (!window.UmalBilgiOyun) { try { await egYukle('../oyun/bilgi.js?v=202612300720'); } catch (e) { return uyar('Bilgi yarışması yüklenemedi; bağlantını kontrol et.'); } }
      window.scrollTo(0, 0);
      return window.UmalBilgiOyun.ac({ sb, kok: k, no: () => S.no, kod: () => S.kod, uyar, onayla, disUst: a => { if (h1) h1.textContent = a || 'Bilgi Yarışması'; }, prep: () => { window.UmalBilgiOyun.kapat(); EG.ici = true; ppAc(); }, geri: () => { window.UmalBilgiOyun.kapat(); egBas(); } });
    }
    if (id === 'karar' || id === 'mentor') {   // 19 Aralık 2026: Karar Anı ve Mentor (oyun/liderlik.js, veri ilk açılışta bir kez iner)
      if (!window.UmalLiderlik) { try { await egYukle('../oyun/liderlik.js?v=202612292200'); } catch (e) { return uyar(`${ad} yüklenemedi; bağlantını kontrol et.`); } }
      if (h1) h1.textContent = ad; window.scrollTo(0, 0);
      return window.UmalLiderlik.ac({ kok: k, oyun: id, dis: true });
    }
    if (id === 'labirent') {   // 19 Aralık 2026: Atlas'la Ben (oyun/labirent.js)
      if (!window.UmalLabirent) { try { await egYukle('../oyun/labirent.js?v=202612191700'); } catch (e) { return uyar("Atlas'la Ben yüklenemedi; bağlantını kontrol et."); } }
      if (h1) h1.textContent = "Atlas'la Ben"; window.scrollTo(0, 0);
      return window.UmalLabirent.ac({ kok: k });
    }
    if (id === 'turkiye') {   // 19 Aralık 2026: Türkiye Turu (oyun/turkiye.js, veri ilk açılışta bir kez iner)
      if (!window.UmalTurkiye) { try { await egYukle('../oyun/turkiye.js?v=202612201200'); } catch (e) { return uyar('Türkiye Turu yüklenemedi; bağlantını kontrol et.'); } }
      if (h1) h1.textContent = 'Türkiye Turu'; window.scrollTo(0, 0);
      return window.UmalTurkiye.ac({ kok: k, dis: true, geri: () => { window.UmalTurkiye.kapat(); egCiz(); } });
    }
    if (id === 'konum') {   // 24 Aralık 2026: Konum Avı (oyun/konum.js; harita turkiye.json, yerler konum.json ilk açılışta bir kez iner)
      if (!window.UmalKonum) { try { await egYukle('../oyun/konum.js?v=202612241330'); } catch (e) { return uyar('Konum Avı yüklenemedi; bağlantını kontrol et.'); } }
      if (h1) h1.textContent = 'Konum Avı'; window.scrollTo(0, 0);
      return window.UmalKonum.ac({ kok: k, dis: true, geri: () => { window.UmalKonum.kapat(); egCiz(); } });
    }
    if (id === 'rota') {   // 24 Aralık 2026: Rota Yarışı (oyun/rota.js; harita turkiye.json, komşuluklar rota.json ilk açılışta bir kez iner)
      if (!window.UmalRota) { try { await egYukle('../oyun/rota.js?v=202612241800'); } catch (e) { return uyar('Rota Yarışı yüklenemedi; bağlantını kontrol et.'); } }
      if (h1) h1.textContent = 'Rota Yarışı'; window.scrollTo(0, 0);
      return window.UmalRota.ac({ kok: k, dis: true, geri: () => { window.UmalRota.kapat(); egCiz(); } });
    }
    if (id === 'dunya') {
      if (!window.UmalDunya) { try { await egYukle('../oyun/dunya.js?v=202612241240'); } catch (e) { return uyar('Dünya Turu yüklenemedi; bağlantını kontrol et.'); } }
      if (h1) h1.textContent = 'Dünya Turu'; window.scrollTo(0, 0);
      return window.UmalDunya.ac({ kok: k, dis: true, geri: () => { window.UmalDunya.kapat(); egCiz(); } });
    }
  }
  // 27 Kasım 2026: Oyunlar (satranç, mangala) — kod yalnız ilk açılışta yüklenir
  // 6 Aralık 2026: kitap tekrar oyunları (PREPOSITIONS) — kitaptaki QR: /ogrenci/#git=pp&u=<ünite>
  async function ppAc(u) {
    if (!window.UmalPrep) { try { await new Promise((ok, red) => { const sc = document.createElement('script'); sc.src = '../oyun/prep.js?v=202612201200'; sc.onload = ok; sc.onerror = red; document.head.appendChild(sc); }); } catch (e) { uyar('Oyunlar yüklenemedi; bağlantını kontrol et.'); return; } }
    if (window.UmalOyun) window.UmalOyun.kapat();
    goster('s-pp'); window.scrollTo(0, 0);
    const g = $('#s-pp [data-ana]'); if (g && !g.dataset.pp) { g.dataset.pp = '1'; g.addEventListener('click', ev => { if (icGeri(ev, '#ppKok')) return; window.UmalPrep && window.UmalPrep.kapat(); egDon(ev); }, true); }
    window.UmalPrep.ac({ sb, kok: $('#ppKok'), no: () => S.no, kod: () => S.kod, uyar, dis: true }, u);
  }
  async function oyunAc(tur) {
    if (!window.UmalOyun) { try { await new Promise((ok, red) => { const sc = document.createElement('script'); sc.src = '../oyun/oyun.js?v=202612292200'; sc.onload = ok; sc.onerror = red; document.head.appendChild(sc); }); } catch (e) { uyar('Oyunlar yüklenemedi; bağlantını kontrol et.'); return; } }
    goster('s-oyun'); window.scrollTo(0, 0);
    const g = $('#s-oyun [data-ana]'); if (g && !g.dataset.oy) { g.dataset.oy = '1'; g.addEventListener('click', ev => { if (icGeri(ev, '#oyunKok')) return; window.UmalOyun && window.UmalOyun.kapat(); egDon(ev); }, true); }
    window.UmalOyun.ac({ sb, kok: $('#oyunKok'), no: () => S.no, kod: () => S.kod, uyar, onayla, dis: true, tur: typeof tur === 'string' ? tur : null });
  }
  // K-1098: Atlas Arena — canlı bilgi yarışması (kod ve müzik yalnız ilk açılışta yüklenir)
  async function arenaAc() {
    const yukle = src => new Promise((ok, red) => { const sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = red; document.head.appendChild(sc); });
    if (!window.UmalArena) { try { await Promise.all([window.ArenaSes ? 0 : yukle('../oyun/arena-ses.js?v=202612022130'), yukle('../oyun/arena.js?v=202612300720')]); } catch (e) { uyar('Atlas Arena yüklenemedi; bağlantını kontrol et.'); return; } }
    goster('s-arena'); window.scrollTo(0, 0);
    // 19 Aralık 2026: Bilgi Yarışması tam ekran — başlık ve tek Geri bu üst satırda; Geri önce yarışmanın kendi geri adımını yapar, Arena ana ekranında ana sayfaya döner
    const h1 = $('#s-arena .ust2 h1'), kk = $('#arenaKok');
    const g = $('#s-arena [data-ana]'); if (g && !g.dataset.ar) { g.dataset.ar = '1';
      g.addEventListener('click', ev => { const ic = kk.querySelector('[data-geri][data-dis]'); if (ic) { ev.preventDefault(); ev.stopImmediatePropagation(); ic.click(); window.scrollTo(0, 0); return; } window.UmalArena && window.UmalArena.kapat(); }, true);
      try { new MutationObserver(() => { if (!kk.querySelector('.bq') && h1) h1.textContent = 'Atlas Arena'; }).observe(kk, { childList: true }); } catch (e) {} }
    window.UmalArena.ac({ sb, kok: kk, no: () => S.no, kod: () => S.kod, uyar, onayla, disUst: ad => { if (h1) h1.textContent = ad || 'Atlas Arena'; }, prep: () => { window.UmalArena.kapat(); ppAc(); }, bilgiYok: !ozel() });   // Bilgi yarışması ana sayfadaki kutuda; ana sayfası olmayan özel ders öğrencisinde burada kalır
  }
  // 27 Kasım 2026: Atlasdaş — öğrencilerin kendi kitaplarından oluşan ortak kitaplık (kod ilk açılışta yüklenir)
  async function kdAc() {
    if (!window.UmalAtlasdas) { try { await new Promise((ok, red) => { const sc = document.createElement('script'); sc.src = '../atlasdas/atlasdas.js?v=202611281107'; sc.onload = ok; sc.onerror = red; document.head.appendChild(sc); }); } catch (e) { uyar('Atlasdaş yüklenemedi; bağlantını kontrol et.'); return; } }
    goster('s-atlasdas'); window.scrollTo(0, 0);
    const g = $('#s-atlasdas [data-ana]'); if (g && !g.dataset.kd) { g.dataset.kd = '1'; g.addEventListener('click', () => window.UmalAtlasdas && window.UmalAtlasdas.kapat(), true); }
    window.UmalAtlasdas.ac({ sb, kok: $('#kdKok'), no: () => S.no, kod: () => S.kod, uyar, onayla });
  }
  // 17 Aralık 2026: İlgi alanı grupları — tam ekran katman, kod ilk açılışta yüklenir
  async function meslekAc() {   // 17 Aralık 2026: Meslek Yolum (meslek.js)
    yeniGorduYaz('meslek2'); const ge = document.querySelector('[data-git="meslek"] [data-gel]'); if (ge) ge.parentNode.textContent = 'Sana uyan meslekleri ve bölümleri keşfet';   // 25 Aralık 2026
    if (!window.UmalMeslek) { try { await new Promise((ok, red) => { const sc = document.createElement('script'); sc.src = 'meslek.js?v=202612292200'; sc.onload = ok; sc.onerror = red; document.head.appendChild(sc); }); } catch (e) { uyar('Meslek Yolum yüklenemedi; bağlantını kontrol et.'); return; } }
    window.UmalMeslek.ac({ sb, no: () => S.no, kod: () => S.kod, uyar, onayla });
  }
  async function ilgiAc() {
    if (!window.UmalIlgi) { try { await new Promise((ok, red) => { const sc = document.createElement('script'); sc.src = 'ilgi.js?v=202612292200'; sc.onload = ok; sc.onerror = red; document.head.appendChild(sc); }); } catch (e) { uyar('İlgi alanları yüklenemedi; bağlantını kontrol et.'); return; } }
    window.UmalIlgi.ac({ sb, no: () => S.no, kod: () => S.kod, uyar, onayla });
  }
  function geriGit() { const p = YIGIN.pop(); if (!p || p === 'liste' || !$('#' + p)) { YIGIN.length = 0; anaCiz(); return; }
    geriDonus = true; try { goster(p); } finally { geriDonus = false; } window.scrollTo(0, 0); if (p === 's-msj') msAc(); if (p === 's-grup') grCiz(); }
  document.querySelectorAll('[data-ana]').forEach(b => b.onclick = geriGit);
  // 29 Aralık 2026 (Ahmet: "Bu yorumları dikkate al ve bana olabilecek en iyi çözümü ver", "Kodla, öğretmeni de"): sade ana sayfa.
  // Bugün kartı (ödev, ders, sınav) + yeri değişmeyen dört kutu + üç başlık (30 Aralık 2026, Ahmet: "Kodla"). Eski kutular #kutular içinde aynen çizilir (gezi ve uyarı kartları görünür,
  // öbürleri gizli); yeni düğmeler onların açılış yolunu kullanır, yani hiçbir bölümün açılışı değişmedi. Sunucuya ek istek yok.
  const AIK = { kep: '<path d="M12 5 2.8 9.4 12 13.8l9.2-4.4z"/><path d="M6.8 11.5v4.3c1.4 1.4 3.2 2.1 5.2 2.1s3.8-.7 5.2-2.1v-4.3M21.2 9.4v4.8"/>', bilgi: '<path d="M9.2 17.5h5.6M10 20.5h4"/><path d="M12 3.5a6.3 6.3 0 0 0-3.6 11.4c.5.4.8 1 .8 1.6v1h5.6v-1c0-.6.3-1.2.8-1.6A6.3 6.3 0 0 0 12 3.5Z"/>', yorum: '<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="m14.5 6.5 3 3"/>' };
  const aSvg = p => `<svg class="ik-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const A_OK = '<svg class="k-ok" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
  const aIk = (modul, sinif) => { try { return (modul.match(new RegExp('<span class="' + sinif + '">([\\s\\S]*?)</span>')) || [])[1] || ''; } catch (e) { return ''; } };   // Atlas Ofisi ve tanıtım videosu kendi simgesiyle
  const aYeni = id => (yeniGoster(id) ? `<span class="zarf etiket" data-yenietk="${id}">YENİ</span>` : '');
  // kutu: [kimlik, simge, renk, ad, alt yazı, köşe işareti]
  const aKutu = ([id, ik, renk, ad, alt, ek]) => `<button type="button" data-ag="${id}" style="--c:${renk}">${ek === true ? ZARF : ek || ''}<i class="ik" style="--c:${renk}">${ik}</i><b>${ad}</b><small>${alt}</small>${A_OK}</button>`;
  function aGrup(g) {
    if (g === 'ders') { const od = OD.L ? odBugunKart() : [], y = noYeni(), dy = ddYeni().length;
      const L = [['odev', svg('odev'), '#22e8ff', 'Ödevlerim', od.length ? `Bugün ${od.filter(x => x.ok).length} / ${od.length}` : 'Bugün ödev yok'],
                ['notlar', svg('not'), '#3ef08a', 'Notlarım', y.length ? 'Yeni: ' + esc(y[0].ders) : 'Yazılı notların', !!y.length]];   // 30 Aralık 2026 (Ahmet): Notlarım burada, Çalışma planım ana sayfada; ana sayfada ya da alt çubukta olan içeride tekrar etmez
      if (soAktif()) L.push(['soru', svg('soru'), '#22e8ff', 'Soru takibi', 'Soru ve net']);
      if (window.UmalYksH && UmalYksH.aktif(S)) L.push(['yksh', aSvg(AIK.kep), '#ffb454', 'YKS Hazırlık', 'Konu anlatımı ve soru']);   // 2 Ocak 2027 (Ahmet): Sayısal, Eşit Ağırlık, Yabancı Dil (yks-hazirlik.js)
      if (false && window.UmalYks && UmalYks.aktif(S)) { L.push(['yks', svg('soru'), '#ffd166', 'Günlük YKS testi', esc(UmalYks.ozet())]);   // 1 Ocak 2027 (Ahmet): Günlük YKS testi ana sayfada Atlasdaş'ın yerinde; burada tekrar etmez   // 1 Ocak 2027: Günlük YKS testi (yks-gunluk.js); özeti bir kez sessizce yüklenir
        if (!ANA_YKS) { ANA_YKS = 1; UmalYks.on({ sb, S, esc }).then(t => { if (t && !$('#s-grup').classList.contains('gizli')) grCiz(); }); } }
      if (!TEL()) L.push(['dd', svg('dosya'), '#7fb2ff', 'Atlas Sınıf', dy ? dy + ' yeni paylaşım' : 'Ders dosyaları', !!dy], ['s-program', svg('ders'), '#3ef08a', 'Ders programım', 'Haftalık']);   // 30 Aralık 2026 (Ahmet: "zaten Atlas Sınıfa özel aşağıda sekme var"): telefonda ikisi de alt çubukta; bilgisayarda alt çubuk yok
      return L; }
    if (g === 'reh') { const ac = S.formlar.filter(f => !f.doldu && !f.ust).length, yk = rvYakin();   // en üstte duran anket burada sayılmaz
      return [['mektup', svg('zarf'), '#b06bff', 'Rehberliğe mektup', 'Rehber okur'],
        ['randevu', svg('saat'), '#22e8ff', 'Rehberlik randevusu', yk ? rvKisa(yk.zaman) : 'Randevu iste', rvYeni()],
        ['s-reh', svg('reh'), '#b06bff', 'Rehberlik mesajları', rhMesajYeni() ? 'Yeni mesajın var' : 'Yazışmaların', rhMesajYeni()],
        ['s-anket', svg('anket'), '#ffd166', 'Anketler', ac ? ac + ' anket açık' : S.formlar.some(f => !f.doldu) ? 'Anket listesi' : S.formlar.length ? 'Hepsi doldu' : 'Açık anket yok', !!ac],
        ['meslek', svg('meslek'), '#ffb454', 'Meslek Yolum', yeniGordu('meslek2') ? 'Bölüm rehberi' : '<span class="etiket gel" data-gel>Geliştirildi</span>'], ['ilgi', svg('ilgi'), '#3ef08a', 'İlgi alanlarım', 'İlgi grupları', aYeni('ilgi')]]; }
    return [['arena', svg('arena'), '#22e8ff', 'Atlas Arena', 'Öğretmeninin açtığı canlı yarışma, herkes aynı anda', aYeni('arena')],
      ['eglence', svg('oyun'), '#a78bfa', 'Oyunlar', 'Satranç, Mangala, Dünya Turu ve ötekiler', aYeni('eglence')]]; }
  const A_GRUP = { ders: 'Derslerim', reh: 'Rehberlik', eg: 'Arena ve Oyunlar' };
  let grAcik = 'ders';
  function grCiz() { const k = $('#grIc'); if (!k) return; $('#grBaslik').textContent = A_GRUP[grAcik]; const L = aGrup(grAcik), h = L.map(aKutu).join(''); k.classList.toggle('tek', L.length < 4 || L.length % 2 === 1); if (k.dataset.h !== h) { k.dataset.h = h; k.innerHTML = h; yeniIzle(k); } }
  function grAc(g) { grAcik = g; grCiz(); goster('s-grup'); window.scrollTo(0, 0); }
  function aGit(id) {   // eski kutunun açılış yolu
    if (A_GRUP[id]) return grAc(id);
    if (id === 'a-bilgi') return bilgiAc();
    if (id === 'a-yorum') { const b = $('#yorumAnaKart [data-yr]'); if (b) b.click(); return; }
    if (id === 'a-ofis') return window.UmalOfis && UmalOfis.ac();
    const b = document.createElement('button'); b.dataset.git = id; $('#kutular').appendChild(b); try { b.click(); } finally { b.remove(); } }
  function sadeDuzen() { try { sadeDuzen_(); } catch (e) {} try { klipCiz(); yilCiz(); } catch (e) {} }   // betik tam yüklenmeden çağrılırsa ana sayfa bozulmasın
  function sadeDuzen_() {
    const B = $('#anaBugun'); if (!B || ozel()) return;
    const s = simdi(), K = $('#kutular'), od = $('#bgOdev'), sv = $('#bgSinav'), dr = $('#bgDers'), oa = $('#odAna');
    if (oa && !od.contains(oa)) od.replaceChildren(oa);
    if (oa) { const b = oa.querySelector('.od-a-bas b'); if (b && b.textContent !== 'Yapman gerekenler') b.textContent = 'Yapman gerekenler'; }
    const nx = sinavlarim().filter(x => !bitti(x))[0], sinavGunu = !!nx && nx.tarih === iso(s), var_ = [[od, !!oa], [sv, !$('#bugunKart').classList.contains('gizli')], [dr, !$('#bugunSerit').classList.contains('gizli')]];
    const sira = sinavGunu ? [sv, od, dr] : [od, dr, sv], ic = $('#bgIc'); if (sira.some((e, i) => ic.children[i] !== e)) sira.forEach(e => ic.appendChild(e));   // sınav günü bilet en üstte
    let ilk = true; sira.forEach(e => { const v = var_.find(x => x[0] === e)[1]; e.classList.toggle('gizli', !v); e.classList.toggle('ilk', v && ilk); if (v) ilk = false; });
    { const g = sira.filter(e => !e.classList.contains('gizli')); sira.forEach(e => e.classList.toggle('son', e === g[g.length - 1])); B.classList.toggle('iki', g.length > 1 && g.includes(sv)); B.classList.toggle('uc', g.length === 3); }   // bilgisayarda sınav bileti sağ sütunda
    B.classList.toggle('gizli', ilk); const tg = `${s.getDate()} ${AY[s.getMonth()]} ${GUN[gunIdx(s)]}`; if ($('#bgTarih').textContent !== tg) $('#bgTarih').textContent = tg;
    K.classList.toggle('bos', !K.querySelector(':scope > .gz-ana, :scope > .il-ana, :scope > .gb-uyari'));   // yalnız gezi ve uyarı kartları burada görünür
    const kalan = sinavlarim().filter(x => !bitti(x)).length, svVar = sinavlarim().length, pb = plBugun();
    const h4 = [['s-sinav', svg('sinav'), '#22e8ff', 'Sınavlarım', svVar ? (kalan ? kalan + ' sınav kaldı' : 'Sınavlar bitti') : 'Takvim yok'],
      ['plan', svg('plan'), '#ff6b8a', 'Çalışma planım', rpYeni() ? 'Yeni plan geldi' : pb && pb.n ? `Bugün ${pb.ok} / ${pb.n}` : 'Haftanı planla', rpYeni()],
      ['a-bilgi', aSvg(AIK.bilgi), '#ffd43b', 'Bilgi yarışması', '10 soru'],   // 30 Aralık 2026 (Ahmet): yalnız burada; Arena, Oyunlar ve başlıklardan kalktı
      YKS_ANA() ? ['yks', svg('soru'), '#ffd166', 'Günlük YKS testi', esc(UmalYks.ozet())] : ['atlasdas', svg('atlasdas'), '#f5a742', 'Atlasdaş', 'Kitap paylaş', aYeni('atlasdas')]].map(aKutu).join('');   // 1 Ocak 2027 (Ahmet): 11–12'de dördüncü kutu Günlük YKS testi, Atlasdaş en alt satırda
    if (YKS_ANA() && !ANA_YKS) { ANA_YKS = 1; UmalYks.on({ sb, S, esc }).then(t => { if (t) sadeDuzen(); }); }   // özet bir kez sessizce yüklenir
    const d4 = $('#anaDort'); if (d4.dataset.h !== h4) { d4.dataset.h = h4; d4.innerHTML = h4; }
    const n1 = noYeni().length + (TEL() ? 0 : ddYeni().length), n2 = (rhMesajYeni() ? 1 : 0) + (rvYeni() ? 1 : 0) + S.formlar.filter(f => !f.doldu && !f.ust).length;
    const sat = (g, ik, renk, alt, n, ad) => `<button type="button" class="ab-s" data-ag="${g}"><i class="ik" style="--c:${renk}">${ik}</i><span><b>${ad || A_GRUP[g]}</b><small>${alt}</small></span>${n ? `<em>${n} yeni</em>` : ''}${A_OK}</button>`;
    const hb = `<div class="ab-g">${sat('ders', aSvg(AIK.kep), '#3ef08a', TEL() ? (soAktif() ? 'Ödev, not, soru takibi' : 'Ödev, not') : 'Ödev, not, Atlas Sınıf', n1)}</div>
      <div class="ab-g">${sat('reh', svg('reh'), '#b06bff', TEL() ? 'Mektup, randevu, anket, meslek' : 'Mektup, randevu, anket', n2)}</div>
      <div class="ab-g">${sat('eg', svg('oyun'), '#ffd43b', TEL() ? 'Arena, satranç, Dünya Turu' : 'Canlı yarışma, satranç')}</div>`
      + (TEL() ? '' : `<div class="ab-g">${MS.L.length ? sat('msj', MS_IK, '#22e8ff', 'Sınıf grubun', msYeni(), 'Mesajlar') : sat('s-program', svg('ders'), '#22e8ff', 'Haftalık', 0, 'Ders programım')}</div>`)
      + (YKS_ANA() ? `<div class="ab-g">${sat('atlasdas', svg('atlasdas'), '#f5a742', TEL() ? 'Kitabını paylaş, arkadaşının kitabını oku' : 'Kitap paylaş', 0, 'Atlasdaş')}</div>` : '');   // en alt satır   // bilgisayarda alt çubuk yok
    const kb = $('#anaBas'); if (kb.dataset.h !== hb) { kb.dataset.h = hb; kb.innerHTML = hb; }
    if (!$('#s-grup').classList.contains('gizli')) grCiz();
  }
  // 30 Aralık 2026 (Ahmet: "atlas kliplerimiz ... uygulamanın bu yeni sayfa düzenine mi alsak"): her gün başka klip, tek satır. Video yalnız dokununca iner (okulun sitesinden, küçültülmüş kopya); sunucuya istek yok.
  const KLIP = [['Atlas Gel!', '3 dk 50 sn', 'atlas-gel'], ['Okulun Hafızası', '2 dk 1 sn', 'atlas-klip'], ['Atlas Cebinde', '1 dk 20 sn', 'atlas-cebinde']], KL_OY = '<i><svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg></i>';
  // 2 Ocak 2027 (Özgür Can): kurucunun eklediği YouTube videoları (öğrenci kitlesi) KLIP'in sonuna eklenir: [ad, süre, '', yt, içerik]. Video yalnız dokununca YouTube'dan açılır.
  const klKucuk = x => x[3] ? `https://i.ytimg.com/vi/${encodeURIComponent(x[3])}/mqdefault.jpg` : `../okul/haber/kucuk-${x[2]}.jpg`;
  async function ogVidYukle() { if (!S.kod || ozel()) return; let L = null, k = 'umalVid:' + S.no;
    try { const c = JSON.parse(localStorage.getItem(k) || 'null'); if (c && Date.now() - c.z < 3 * 3600e3) L = c.L; } catch (e) {}   // 3 saat cihazda, istek yok
    if (!L) { try { const { data } = await sb.rpc('umal_ogrenci_videolar', { p_no: S.no, p_kod: S.kod }); if (data && data.ok) { L = data.videolar || []; try { localStorage.setItem(k, JSON.stringify({ z: Date.now(), L })); } catch (e) {} } } catch (e) {} }
    if (!L) return; KLIP.splice(3); L.forEach(v => KLIP.push([esc(v.baslik), esc(v.sure || ''), '', v.yt, v.icerik || ''])); klipCiz(); }
  const klSat = (i, ust) => { const [ad, sure] = KLIP[i]; return `<button type="button" class="kart kl" data-kl="${i}"><span class="kl-r"><img src="${klKucuk(KLIP[i])}" width="96" height="54" alt="" loading="lazy" decoding="async">${KL_OY}</span><span class="au-m"><b>${ust || ad}</b><small>${ust ? ad + ' · ' : ''}${sure}</small></span>${A_OK}</button>`; };
  function klipCiz() { const k = $('#klipKart'); if (!k) return; const s = simdi(), i = Math.round(Date.UTC(s.getFullYear(), s.getMonth(), s.getDate()) / 864e5) % KLIP.length, h = ozel() || !S.kod ? '' : klSat(i, 'Atlas klipleri'); if (k.dataset.h !== h) { k.dataset.h = h; k.innerHTML = h; } }
  function klipKapat() { const e = document.querySelector('.kl-ekran'); if (!e) return; const v = e.querySelector('video'); if (v) { v.pause(); v.removeAttribute('src'); v.load(); } e.remove(); document.documentElement.classList.remove('kl-acik'); }
  function klipAc(i) { klipKapat(); const [ad, sure, f, yt, ic] = KLIP[i], e = document.createElement('div'); e.className = 'atn-ekran kl-ekran'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Atlas klipleri');
    e.innerHTML = `<div class="kl-ic"><div class="ust2"><button type="button" class="ikincil geri geri-hap" data-atn-geri>${$('#s-sinav .geri-hap').innerHTML}</button><h1>Atlas klipleri</h1></div>${yt ? `<iframe class="kl-yt" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(yt)}?autoplay=1&rel=0&playsinline=1" title="Video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>` : `<video controls autoplay playsinline preload="auto" poster="../okul/haber/kucuk-${f}.jpg" src="../okul/haber/${f}-480.mp4?v=1"></video>`}<div class="kl-ad"><b>${ad}</b><small>${sure}</small>${ic ? `<p>${esc(ic)}</p>` : ''}</div>${KLIP.map((x, j) => (j === i ? '' : klSat(j))).join('')}</div>`;
    e.addEventListener('click', ev => { if (ev.target.closest('[data-atn-geri]')) return klipKapat(); const b = ev.target.closest('[data-kl]'); if (b) klipAc(+b.dataset.kl); });
    document.body.appendChild(e); document.documentElement.classList.add('kl-acik'); }
  { const e = $('#klipKart'); if (e) e.addEventListener('click', ev => { const b = ev.target.closest('[data-kl]'); if (b) klipAc(+b.dataset.kl); }); }
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape') klipKapat(); });
  // Yeni yıl (Ahmet: "çok minik dokunuşla"): dağın üstünde birkaç kar tanesi, 1 Ocak'ta altın tarih; 3 Ocak 20.00'de kendiliğinden kalkar. Yalnız konum ve saydamlık oynar, üç turda durur; zayıf telefonda ve hareket azaltmada durağan.
  function yilCiz() { const u = $('.ust'), s = simdi(), var_ = !ozel() && !!S.kod && s < new Date('2027-01-03T20:00:00+03:00'); let y = u && u.querySelector('.yy');
    if ($('#bgTarih')) $('#bgTarih').classList.toggle('altin', iso(s) === '2027-01-01');
    if (!var_) { if (y) y.remove(); return; } if (y || !u) return;
    y = document.createElement('span'); y.className = 'yy'; y.setAttribute('aria-hidden', 'true');   // [soldan, durağan yükseklik, boy, saydamlık, süre, gecikme]
    y.innerHTML = [[34, 22, 3, .7, 17, -3], [54, 8, 2, .5, 21, -12], [76, 30, 3.5, .75, 15, -7], [98, 12, 2.5, .6, 19, -15], [120, 24, 3, .75, 18, -2], [142, 5, 2, .5, 23, -9], [162, 18, 3, .65, 16, -11]].map(([x, d, b, o, t, g]) => `<i style="left:${x}px;width:${b}px;height:${b}px;--d:${d}px;--o:${o};animation-duration:${t}s;animation-delay:${g}s"></i>`).join('');
    u.appendChild(y); }
  ['anaDort', 'anaBas', 'grIc'].forEach(i => { const e = document.getElementById(i); if (e) e.addEventListener('click', ev => { const b = ev.target.closest('[data-ag]'); if (b) { yeniGorduYaz(b.dataset.ag === 'a-yorum' ? 'yorum' : b.dataset.ag); aGit(b.dataset.ag); } }); });
  { const e = $('#anaBugun'); if (e) e.addEventListener('click', ev => { const b = ev.target.closest('.od-a-git[data-git]'); if (b) aGit(b.dataset.git); }); }   // "Ödevlerime git"
  $('#s-msj [data-ana]').onclick = async () => { if (!MS.acik) { geriGit(); return; } MS.acik = null; await msYukle(); msListeCiz(); anaCiz(true); goster('s-msj'); window.scrollTo(0, 0); };   // sohbetteyken Geri → sohbet listesi

  // 29 Aralık 2026 (Ahmet: "Geri tuşunu tara"): telefonun kendi geri hareketi (Android geri tuşu, iPhone'da kenardan kaydırma) uygulamadan çıkarmaz ya da
  // giriş sayfasına atmaz; ekrandaki Geri düğmesinin yaptığını yapar. Ana sayfadan uzaklaştıkça tarayıcı geçmişine boş adım eklenir, dönünce silinir.
  // Adres değişmez, sunucuya istek yok. Ana sayfada geri basılırsa telefon eskisi gibi uygulamadan çıkar.
  const GH = { n: (history.state && history.state.gh) || 0, yut: 0 };
  // üstte duran pencereler (üstteki önce): [seçici, kapatan düğme]; düğme yoksa geri bir şey yapmaz (okunması gereken duyuru, süreli soru, ilk şifre)
  const GH_KAT = [['.sor-kutu:not(.kapan)', k => k.querySelector('[data-s="0"]') || k.querySelector('[data-s="1"]')], ['.as-ort', k => k.querySelector('.as-kapat')], ['.ub-ort', k => k.querySelector('[data-ub="sonra"]')],
    ['#gzMsjEkran', null], ['#acilEkran', null], ['#sifreEkran', k => (b => b && b.textContent === 'Vazgeç' ? b : null)(k.querySelector('#sfCik'))], ['#duyEkran', null], ['#karsila:not(.kapan)', k => k.querySelector('.ksl-git')], ['#tkOrt:not(.kalk)', k => k.querySelector('.tk-btn')],
    ['#atlasPdf', k => k.querySelector('button')], ['#soRapor', k => k.querySelector('[data-srk]')], ['.atn-ekran', k => k.querySelector('[data-atn-geri]')], ['#kdOrt', k => k.querySelector('[data-kapat]')],
    ['.bly', k => [...k.querySelectorAll('.bly-bt')].find(b => b.textContent === 'Kapat')], ['.mly', k => k.querySelector('[data-g]')], ['.ilg', k => k.querySelector('[data-g]')]];
  const ghKatman = () => { for (const [q, f] of GH_KAT) { const k = document.querySelector(q); if (k) return [k, f]; } return null; };
  const ghEv = a => !a || a === 'giris' || a === 'liste' || (a === 's-plan' && ozel());
  const ghIc = a => { const k = document.getElementById(a); return k && k.querySelector('[data-geri][data-dis]') ? 1 : 0; };
  function ghDerin() {   // ana sayfadan kaç adım içeride
    const a = aktifEkran(), k = ghKatman(); let d = ghEv(a) ? 0 : Math.max(1, YIGIN.length) + ghIc(a) + (a === 's-msj' && MS.acik ? 1 : 0) + (a === 's-msj' && MS.acik && MS.sik ? 1 : 0) + (a === 's-dd' && DD.sec && !DD.dis ? 1 : 0) + (a === 's-reh' && RV.gorunum && !RV.dis ? 1 : 0);
    if (k) { const e = k[0].classList; d += Math.max(1, (e.contains('mly') && window.UmalMeslek && UmalMeslek.derinlik ? UmalMeslek.derinlik() : 0) || (e.contains('ilg') && window.UmalIlgi && UmalIlgi.derinlik ? UmalIlgi.derinlik() : 0)); }
    return Math.min(d, 12); }
  function ghEsle() { if (GH.yut) return; const d = ghDerin(), h = d ? d + 1 : 0;   // bir yedek adım: art arda basınca da uygulamadan çıkmasın
    try { if (h > GH.n) while (GH.n < h) history.pushState({ gh: ++GH.n }, ''); else if (h < GH.n) { GH.yut = Date.now(); clearTimeout(GH.z); GH.z = setTimeout(() => { GH.yut = 0; }, 1500); history.go(h - GH.n); } } catch (e) {} }
  function telefonGeri() {
    const k = ghKatman(); if (k) { const b = k[1] && k[1](k[0]); if (b) b.click(); return; }
    const a = aktifEkran(); if (ghEv(a)) return;
    if (a === 's-msj' && MS.acik && MS.sik) { MS.sik = null; msCiz(); return; }
    if (a === 's-gist') { ($('#gistBek').classList.contains('gizli') ? $('#gistGeri') : $('#gistDon')).click(); return; }
    const b = a === 'bitti' ? $('#bittiGeri') : a === 'form' ? $('#geri') : document.querySelector('#' + a + ' > .ust2 .geri-hap'); if (b) b.click(); else geriGit(); }
  try { history.scrollRestoration = 'manual'; } catch (e) {}
  window.addEventListener('popstate', ev => {
    if (/(^|[#&])(git|bt)=/.test(location.hash)) { GH.n++; history.replaceState({ gh: GH.n }, ''); return; }   // bildirime dokunuldu: hashGit bölümü açar
    const n = (ev.state && ev.state.gh) || 0, ileri = n > GH.n, bizim = GH.yut; GH.n = n; GH.yut = 0; clearTimeout(GH.z);
    if (!bizim && !ileri) telefonGeri(); setTimeout(ghEsle, 60); setTimeout(ghEsle, 700); });
  document.addEventListener('umal-ekran', () => setTimeout(ghEsle, 0));
  document.addEventListener('click', () => { setTimeout(ghEsle, 60); setTimeout(ghEsle, 700); }, true);

  // K-808: Gezi Telsizi — Kurucu açınca geziye katılan öğrenci uygulamayı açtığında telsize girer (oturum başına bir kez); ana sayfada üstte canlı kart.
  // Şifre bir kez doğrulanır, sonra bilet ile okunur/yazılır (her 4 sn'de şifre denetimi yok). Ekran ../telsiz.js'te (öğretmen paneliyle ortak).
  const TZO = { b: '', g: null, ins: null, z: null };
  const TZ_IK = '<svg class="ik-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="7.5" width="10" height="13.5" rx="2.2" fill="currentColor" fill-opacity=".2"/><path d="M9.5 7.5V3M10 11.5h4M10 14.5h4M4.2 5.5a5 5 0 0 0 0 6M19.8 5.5a5 5 0 0 1 0 6"/></svg>';
  async function tzoKontrol(ilk) { if (S.sinif === 'ÖZEL') return; /* K-923 */
    clearTimeout(TZO.z); TZO.z = setTimeout(() => tzoKontrol(), 5 * 60000);
    if (!S.kod || document.hidden || !$('#s-telsiz').classList.contains('gizli')) return;
    let d = null; try { ({ data: d } = await sb.rpc('umal_ogrenci_telsiz', { p_no: S.no, p_kod: S.kod })); } catch (e) {} if (!d || !d.ok) return;
    const once = TZO.g ? TZO.g.anahtar : ''; TZO.g = d.telsiz || null; TZO.b = d.bilet || '';
    if ((TZO.g ? TZO.g.anahtar : '') !== once && !$('#liste').classList.contains('gizli')) anaCiz(true);
    if (!TZO.g) return; telsizYukle().catch(() => {}); let ac = false; const k = 'tzAcildi:' + S.no + ':' + TZO.g.anahtar + ':' + (TZO.g.acilis || '');
    try { if (!sessionStorage.getItem(k)) { sessionStorage.setItem(k, '1'); ac = true; } } catch (e) { ac = !!ilk; }
    if (ac && !$('#liste').classList.contains('gizli')) tzoAc();   // gezi modu: uygulama açılınca telsiz
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.kod) tzoKontrol(); });
  function tzKutu() { const g = TZO.g; if (!g) return '';
    return `<button type="button" class="kart tz-ana" onclick="window.__tzoAc && window.__tzoAc()"><i class="tz-aik">${TZ_IK}</i><span class="tz-am"><b>Gezi Telsizi</b><small>${g.toplanma && g.toplanma.saat && g.toplanma.tarih === new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' }) ? 'Toplanma ' + esc(g.toplanma.saat) + (g.toplanma.not ? ' · ' + esc(g.toplanma.not) : '') : esc(g.ad || 'Gezi') + (g.otobus ? ' · Otobüs ' + esc(g.otobus) + (g.koltuk ? ' · Sıra ' + esc(g.koltuk) : '') : '')}</small></span><span class="tz-acanli"><i></i>CANLI</span></button>`; }
  window.__tzoAc = () => tzoAc();
  // K-905: Gezi Telsizi (96 KB) yalnız gezi günü, gerektiğinde yüklenir — diğer günlerde açılışı yavaşlatmaz
  let tzBetik = null;
  const telsizYukle = () => window.UmalTelsiz ? Promise.resolve() : (tzBetik = tzBetik || new Promise((ok, red) => { const e = document.createElement('script'); e.src = '../telsiz.js?v=202611240400'; e.onload = ok; e.onerror = () => { tzBetik = null; red(new Error('telsiz')); }; document.head.appendChild(e); }));
  async function tzoAc() {
    if (!TZO.g) return; if (!window.UmalTelsiz) { try { await telsizYukle(); } catch (e) { uyar('Telsiz yüklenemedi. İnternet bağlantını kontrol edip yeniden dene.'); return; } }
    if (!window.UmalTelsiz) return; goster('s-telsiz'); window.scrollTo(0, 0);
    if (TZO.ins) { TZO.ins.kapat(); TZO.ins = null; }
    if (TZO.vr) { TZO.vr.kapat(); TZO.vr = null; }
    if (window.UmalTelsizVarlik) TZO.vr = window.UmalTelsizVarlik(sb, TZO.g.anahtar, { t: 'ogr', no: String(S.no) });   // K-867: panelde telsizi açık görünür
    const r_ = async (f, a) => { try { const { data, error } = await sb.rpc(f, a); if (error) return { ok: false, hata: error.message }; return data; } catch (e) { return { ok: false, hata: 'bağlantı yok' }; } };
    const yt = await r_('umal_ogrenci_sayim_yetki', { p_bilet: TZO.b });   // K-822: gezi başkanı kendi otobüsünün yoklamasını yapar
    if (!TZO.g || TZO.ins) return;
    const baskan = yt && yt.ok && yt.baskan ? { baslat: () => r_('umal_ogrenci_sayim_baslat', { p_bilet: TZO.b }), durum: () => r_('umal_ogrenci_sayim_durum', { p_bilet: TZO.b }),
      isaret: (id, no, v) => r_('umal_ogrenci_sayim_isaret', { p_bilet: TZO.b, p_sayim: id, p_no: no, p_var: v }), ara: (id, no) => r_('umal_ogrenci_sayim_ara', { p_bilet: TZO.b, p_sayim: id, p_no: no }), otobus: yt.otobus } : null;
    TZO.ins = window.UmalTelsiz({ kap: $('#tzoIc'), personel: false, gezi: TZO.g, cubuk: '#ogrAlt', uyar, onayla,
      etkin: () => !$('#s-telsiz').classList.contains('gizli'),
      oku: (s, v) => r_('umal_ogrenci_telsiz_oku', { p_bilet: TZO.b, p_sonra: s, p_surum: v }),
      yaz: m => r_('umal_ogrenci_telsiz_yaz', { p_bilet: TZO.b, p_metin: m }),
      foto: fk => r_('umal_ogrenci_telsiz_fotolar', { p_bilet: TZO.b, p_fk: fk }),
      sayimVar: id => r_('umal_ogrenci_sayim_var', { p_bilet: TZO.b, p_sayim: id }),
      sayim: baskan,
      mola: baskan ? dk => r_('umal_ogrenci_telsiz_mola', { p_bilet: TZO.b, p_dk: dk }) : null,
      bsk: baskan ? { oku: sn => r_('umal_ogrenci_bsk_oku', { p_bilet: TZO.b, p_sonra: sn }), yaz: m => r_('umal_ogrenci_bsk_yaz', { p_bilet: TZO.b, p_metin: m }) } : null,   // K-941: Başkanlar grubu
      yerler: baskan ? async () => { await gzYukle(); const i = (GZ.B || []).findIndex(x => x.anahtar === (TZO.g || {}).anahtar); bskAc(i < 0 ? 0 : i); } : null,   // K-932: gezi başkanı telsizden koltukları düzenler   // K-908: gezi başkanı mola başlatır
      konum: (la, lo, ac) => r_('umal_ogrenci_telsiz_konum', { p_bilet: TZO.b, p_lat: la, p_lng: lo, p_acc: ac }),
      kapandi: () => { TZO.g = null; TZO.b = ''; if (TZO.vr) { TZO.vr.kapat(); TZO.vr = null; } anaCiz(true); } });
  }

  // K-708: Gezi koltuğum — idare panelde "Öğrencilere yayınla" deyince öğrenci kendi otobüsünü ve koltuğunu görür
  const GZ = { L: [], i: 0, j: '' };
  Object.defineProperty(GZ, 'd', { get() { return this.L[this.i] || null; } });
  async function gzYukle() { if (S.sinif === 'ÖZEL') return false; /* K-923 */
    try { const { data, error } = await sb.rpc('umal_ogrenci_gezi', { p_no: S.no, p_kod: S.kod }); if (error || !data || !data.ok) return false;
      let B = []; try { const r = await sb.rpc('umal_gezi_baskan_veri', { p_no: S.no, p_kod: S.kod }); if (r.data && r.data.ok) B = r.data.geziler || []; } catch (e) {}   // K-716bp: gezi başkanı
      let E = []; try { const r = await sb.rpc('umal_gezi_bilgi_durum', { p_no: S.no, p_kod: S.kod }); if (r.data && r.data.ok) E = (r.data.geziler || []).filter(x => (x.eksik || []).length); } catch (e) {}   // K-716bx: eksik gezi bilgisi
      GZ.E = E;
      let IL = []; try { const r = await sb.rpc('umal_ogrenci_gezi_ilanlar', { p_no: S.no, p_kod: S.kod }); if (r.data && r.data.ok) IL = r.data.ilanlar || []; } catch (e) {}   // K-716bt: gezi ilanı
      GZ.I = IL;
      const L = Array.isArray(data.geziler) ? data.geziler : data.gezi ? [data.gezi] : [], j = JSON.stringify([L, B, E, IL]); if (j === GZ.j) return false; GZ.j = j; GZ.L = L; GZ.B = B; if (GZ.i >= L.length) GZ.i = 0; return true; } catch (e) { return false; }
  }
  function gzPlan(N) {   // panelle aynı 2+2 düzen
    N = Math.max(1, Math.min(80, +N || 46)); let R = null, gap = 0, son = 4;
    for (const [g, l] of [[2, 5], [2, 4], [0, 5], [0, 4]]) { if (N < 30 && g) continue; const x = N + g - l; if (x >= 0 && x % 4 === 0) { R = x / 4; gap = g; son = l; break; } }
    const sira = []; let n = 0; const k = yer => ({ n: ++n, yer });
    if (R == null) { const tam = Math.floor(N / 4), kal = N % 4; for (let i = 0; i < tam; i++) sira.push([k('cam'), k('koridor'), null, k('koridor'), k('cam')]); if (kal) sira.push([k('cam'), kal > 1 ? k('koridor') : null, null, kal > 2 ? k('koridor') : null, kal > 3 ? k('cam') : null]); return sira; }
    const kapi = gap ? Math.floor(R / 2) : -1;
    for (let i = 0; i < R; i++) sira.push(i === kapi ? [k('cam'), k('koridor'), null, { kapi: 1 }, { kapi: 1 }] : [k('cam'), k('koridor'), null, k('koridor'), k('cam')]);
    sira.push(son === 5 ? [k('cam'), k('koridor'), k('orta'), k('koridor'), k('cam')] : [k('cam'), k('koridor'), null, k('koridor'), k('cam')]);
    return sira;
  }
  // K-716be: karizmatik otobüs krokisi — ön cam, direksiyon, kapı, yan camlar, tekerler, koridor; sütun başlıkları cam/koridor
  const GZ_DIREKSIYON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.2"/><path d="M3.8 10.5h6M14.2 10.5h6M12 14.2v6.2"/></svg>';
  const GZ_KAPI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="6" y="3" width="12" height="18" rx="1.5"/><path d="M12 3v18M10 12h.01M14 12h.01"/></svg>';
  function gzOtobus(P, hucre, ek, ob) {   // K-866: ob = otobüs (şoför adı ve telefonu varsa krokide gösterilir, dokununca aranır)
    const sfAd = ob && ob.sofor ? String(ob.sofor).trim().split(/\s+/)[0] : 'Şoför', sfTel = ob && ob.tel ? String(ob.tel).replace(/[^\d+]/g, '') : '';
    const sira = r => `<div class="gz-h-sira">${r.map((s, j) => !s ? (j === 2 ? '<i class="kor"></i>' : '<i></i>') : s.kapi ? `<i class="kapi">${j === 3 ? '<span>KAPI</span>' : ''}</i>` : hucre(s, j)).join('')}</div>`;
    return `<div class="gz-harita ${ek || ''}"><b class="tk t1"></b><b class="tk t2"></b><b class="tk t3"></b><b class="tk t4"></b>
      <div class="gz-h-on">${sfTel ? `<a class="gz-h-sf ara" href="tel:${esc(sfTel)}" title="Şoförü ara">${GZ_DIREKSIYON}${esc(sfAd)}<em>Ara</em></a>` : `<span class="gz-h-sf">${GZ_DIREKSIYON}${esc(sfAd)}</span>`}<span class="gz-h-ok">ÖN</span><span class="gz-h-kp">${GZ_KAPI}Ön kapı</span></div>
      <div class="gz-h-bas"><span>Cam</span><span>Koridor</span><span></span><span>Koridor</span><span>Cam</span></div>
      ${P.map(sira).join('')}<div class="gz-h-arka">ARKA</div></div>
      <div class="gz-lej"><span><i class="l-cam"></i>Cam kenarı</span><span><i class="l-kor"></i>Koridor</span><span><i class="l-kapi"></i>Orta kapı</span></div>`;
  }
  const gzYerAd = y => ({ cam: 'Cam kenarı', koridor: 'Koridor', orta: 'Orta koltuk' })[y] || '';
  const gzKonum = (kap, k) => { const P = gzPlan(kap); for (let i = 0; i < P.length; i++) { const j = P[i].findIndex(x => x && x.n === k); if (j < 0) continue; const x = P[i][j];   // K-716bw: numarasız düzende "4. sıra, sağ cam kenarı"
      return { sira: i + 1, taraf: j < 2 ? 'sol' : j > 2 ? 'sağ' : 'orta', yazi: `${i + 1}. sıra, ${j === 2 ? 'arka orta koltuk' : (j < 2 ? 'sol' : 'sağ') + ' ' + gzYerAd(x.yer).toLocaleLowerCase(tr)}` }; } return { sira: 0, taraf: '', yazi: '' }; };
  const gzYer = d => d && d.otobus && d.koltuk ? (gzPlan(d.otobus.kapasite).flat().find(s => s && s.n === d.koltuk) || {}).yer : '';
  const gzAnah = d => 'gezi_gordu:' + S.no + ':' + (d.anahtar || '');
  const gzYeni = d => { if (!d || !d.koltuk) return false; try { return localStorage.getItem(gzAnah(d)) !== d.otobus.no + ':' + d.koltuk; } catch (e) { return false; } };
  const gzTarih = t => t ? t.split('-').reverse().join('.') : '';
  const GB_AD = { tc: 'T.C. kimlik numarası', dogum: 'doğum tarihi', tel: 'telefon' };
  const GB_KISA = { tc: 'T.C.', dogum: 'doğum tarihi', tel: 'veli telefonu', ogrtel: 'kendi telefonun', vtel: 'veli telefonu' };
  const UYARI_IK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8.5v4.5M12 16.6h.01"/><path d="M10.3 3.9 2.6 17.2A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg>';


  // K-716cw: Mesajlar — sınıf grubu ve öğretmenle birebir. Şikâyet: grup → okulun kurucusu, birebir → rehberlik.
  const MS = { L: [], O: [], ben: '', acik: null, M: [], yazabilir: true, foto: {}, info: null, mesaj: '', zam: null, sk: null };
  try { MS.sk = window.UmalSohbetKlavye ? window.UmalSohbetKlavye({ ekran: '.ms-ekran', akis: '#msAkis', gonder: '#msGonder', cubuk: '#ogrAlt', etkin: () => !!MS.acik && !document.getElementById('s-msj').classList.contains('gizli') }) : null; } catch (e) {}   // K-749: klavye ve boy ortak modülde
  const MS_IK = '<svg class="ik-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5h12v8.5H8.5L4 17.5z" fill="currentColor" fill-opacity=".2"/><path d="M18.5 9H20v10.5l-3.5-3h-6"/></svg>';
  async function msYukle() { try { const { data } = await sb.rpc('umal_ogr_sohbetler', { p_no: S.no, p_kod: S.kod }); if (data && data.ok) { MS.L = data.liste || []; MS.O = data.ogretmenler || []; MS.ben = data.ben; return true; } } catch (e) {} return false; }
  const msYeni = () => MS.L.reduce((a, x) => a + (+x.yeni || 0), 0);
  function msKutu() { if (!MS.L.length) return ''; const n = msYeni(), son = MS.L.filter(x => x.son).sort((a, b) => new Date(b.son.zaman) - new Date(a.son.zaman))[0];
    return `<button data-git="msj" class="ms-ana ${n ? 'yeni' : ''}">${n ? ZARF : ''}<i class="ik" style="--c:#22e8ff">${MS_IK}</i><b>Mesajlar</b><small class="ms-son">${n ? n + ' yeni mesaj' : son ? esc(String(son.son.metin).slice(0, 40)) : 'Sınıf grubun'}</small></button>`; }
  const msAv = (kim, ad) => { const no = kim.startsWith('o:') ? kim.slice(2) : ''; return `<span class="ms-av ${no ? '' : 'o'}">${no && MS.foto[no] ? `<img alt="" src="data:image/jpeg;base64,${MS.foto[no]}">` : esc(String(ad || '?').split(/\s+/).map(z => z[0]).slice(0, 3).join('').toLocaleUpperCase(tr))}</span>`; };
  async function msAc() { MS.acik = null; goster('s-msj'); window.scrollTo(0, 0); await msYukle(); msListeCiz(); clearInterval(MS.zam); MS.zam = setInterval(async () => { if ($('#s-msj').classList.contains('gizli')) { clearInterval(MS.zam); return; } if (document.hidden) return; if (MS.acik) await msOku(true); else { await msYukle(); msListeCiz(); } }, 8000); }
  function msListeCiz() { const el = $('#msIc'); if (!el) return; $('#msBaslik').textContent = 'Mesajlar';
    const sat = x => `<button class="ms-sat" data-msac="${esc(x.id)}">${x.tur === 'grup' ? `${((d, r) => `<span class="ms-av g sr" style="--c:${r ? r[0] : '#7fb2ff'};--z:${r ? r[1] : '#13213a'}" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" style="margin-left:4px" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8.5" r="3.2" fill="currentColor" fill-opacity=".22"/><circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19c.6-3 2.8-4.8 5.5-4.8s4.9 1.8 5.5 4.8" fill="currentColor" fill-opacity=".22"/><path d="M3.5 19c.6-3 2.8-4.8 5.5-4.8s4.9 1.8 5.5 4.8"/><path d="M15.5 5.6a3 3 0 0 1 0 5.8M17.2 14.6c1.8.6 3 2.2 3.3 4.4"/></svg></span>`)(String(x.sinif || '').split('-')[0], ({ '9': ['#22e8ff', '#0b2a36'], '10': ['#3ef08a', '#0c2a1c'], '11': ['#b06bff', '#221637'], '12': ['#ff9a3a', '#2e1c0b'] })[String(x.sinif || '').split('-')[0]])}` : `<span class="ms-av o">${esc(String(x.ogretmen || '?').split(/\s+/).map(z => z[0]).slice(0, 3).join('').toLocaleUpperCase(tr))}</span>`}<span class="m"><b>${x.tur === 'grup' ? esc(x.ogretmen ? baslik(x.ogretmen) + ' · ' + x.sinif : x.sinif + ' sınıf grubu') : esc(baslik(x.ogretmen || 'Öğretmen'))}</b><small>${x.son ? (x.son.kim === MS.ben ? 'Sen: ' : '') + esc(x.son.metin) : 'Henüz mesaj yok'}</small></span><span class="s">${x.son ? esc(new Date(x.son.zaman).toLocaleTimeString(tr, { hour: '2-digit', minute: '2-digit' })) : ''}${x.yeni ? `<i>${x.yeni}</i>` : ''}</span></button>`;
    el.innerHTML = `<div class="kart ms-liste">${MS.L.filter(x => x.tur === 'grup').map(sat).join('')}${MS.L.filter(x => x.tur === 'birebir' && (x.son || +x.yeni)).length ? '<div class="ms-bas">ÖĞRETMENLERİM</div>' + MS.L.filter(x => x.tur === 'birebir' && (x.son || +x.yeni)).map(sat).join('') : ''}
      ${MS.O.length ? `<div class="ms-bas">ÖĞRETMENİNE YAZ</div>${MS.O.map(o => `<button class="ms-sat" data-msbas="${esc(o.eposta_k)}"><span class="ms-av o">${esc(String(o.ad).split(/\s+/).map(z => z[0]).slice(0, 3).join('').toLocaleUpperCase(tr))}</span><span class="m"><b>${esc(baslik(o.ad))}</b><small>Birebir mesaj başlat</small></span></button>`).join('')}` : ''}</div>
      ${MS.mesaj ? `<div class="bk-mesaj">${esc(MS.mesaj)}</div>` : ''}`;
    el.querySelectorAll('[data-msac]').forEach(b => b.onclick = () => msSohbet(b.dataset.msac));
    el.querySelectorAll('[data-msbas]').forEach(b => b.onclick = async () => { const { data } = await sb.rpc('umal_ogr_sohbet_baslat', { p_no: S.no, p_kod: S.kod, p_ogretmen_k: b.dataset.msbas }); if (data && data.ok) { await msYukle(); msSohbet(data.id); } else { MS.mesaj = (data && data.hata) || 'Olmadı.'; msListeCiz(); } });
  }
  async function msSohbet(id) { MS.acik = id; MS.M = []; MS.mesaj = ''; msCiz(); await msOku(); }
  async function msOku(sessiz) { let d = null; try { ({ data: d } = await sb.rpc('umal_ogr_sohbet_oku', { p_no: S.no, p_kod: S.kod, p_sohbet: MS.acik, p_sonra: 0 })); } catch (e) {} if (!d || !d.ok) return;
    const eski = JSON.stringify(MS.M); MS.M = d.mesajlar || []; MS.info = d; MS.yazabilir = d.yazabilir; const x = MS.L.find(z => z.id === MS.acik); if (x) x.yeni = 0;
    const eksik = [...new Set(MS.M.filter(m => m.kim.startsWith('o:')).map(m => m.kim.slice(2)))].filter(n => !(n in MS.foto));
    if (eksik.length) { eksik.forEach(n => { MS.foto[n] = MS.foto[n] || ''; }); try { const { data: f } = await sb.rpc('umal_sohbet_fotolar', { p_no: S.no, p_kod: S.kod, p_sohbet: MS.acik, p_nolar: eksik }); if (f && f.ok) Object.assign(MS.foto, f.foto || {}); } catch (e) {} }
    if (!sessiz || eski !== JSON.stringify(MS.M) || eksik.length) msCiz(); }
  function msCiz() { const el = $('#msIc'), x = MS.L.find(z => z.id === MS.acik); if (!el || !x) return; const grup = x.tur === 'grup', SK = MS.sk;
    $('#msBaslik').textContent = grup ? (x.ogretmen ? baslik(x.ogretmen) + ' · ' + x.sinif + ' grubu' : x.sinif + ' sınıf grubu') : baslik(x.ogretmen || 'Öğretmen');   // K-746: aynı sınıfta birden çok öğretmenin grubu ayırt edilir
    const mesajHtml = m => { const ben = m.kim === MS.ben;
      return `<div class="ms-m ${ben ? 'ben' : ''}">${!ben ? msAv(m.kim, m.ad) : ''}<div class="b">${!ben && grup ? `<small class="${m.kim.startsWith('t:') ? 'ogt' : ''}">${esc(baslik(m.ad || ''))}${m.kim.startsWith('t:') ? ' · öğretmen' : ''}</small>` : ''}<span class="t">${esc(m.metin || '')}</span><em>${esc(new Date(m.zaman).toLocaleTimeString(tr, { hour: '2-digit', minute: '2-digit' }))}${m.bekliyor ? ' · 08.00\'de iletilecek' : ''}</em>${!ben && grup ? `<button class="ms-sk" data-mssk="${m.id}" aria-label="Şikâyet et">Şikâyet et</button>` : ''}</div></div>`; };
    const parcalar = () => { let gun = ''; const P = [];   // K-749: her mesaj kendi anahtarıyla; yalnız değişen satır yeniden yazılır (yazı kutusu ve klavye yerinde kalır)
      MS.M.forEach(m => { const g = new Date(m.zaman).toLocaleDateString(tr, { day: 'numeric', month: 'long', weekday: 'long' }); if (g !== gun) { gun = g; P.push({ k: 'g:' + g, h: `<div class="ms-gun">${esc(g)}</div>` }); } P.push({ k: 'm:' + m.id, h: mesajHtml(m) }); });
      if (!P.length) P.push({ k: 'bos', h: '<div class="soluk kucuk ms-bos" style="text-align:center;margin-top:24px">Henüz mesaj yok.</div>' }); return P; };
    const akisCiz = ak => { if (SK) { SK.akisYaz(ak, parcalar()); return; } ak.innerHTML = parcalar().map(p => p.h).join(''); ak.scrollTop = ak.scrollHeight; };
    const durumCiz = () => { const dm = $('#msDurum'); if (dm) { dm.textContent = MS.mesaj || ''; dm.hidden = !MS.mesaj; } };
    const sik = (mesaj, hedefYazi) => { MS.sik = { mesaj, hedefYazi }; msCiz(); };
    const sikCiz = () => { const e = el.querySelector('.ms-ekran'), var_ = e && e.querySelector('.ms-skk'); if (!MS.sik) { if (var_) var_.remove(); return; } if (var_ || !e) return;
      const k = document.createElement('div'); k.className = 'ms-skk'; k.innerHTML = `<b>Şikâyet et</b><div class="soluk kucuk">${esc(MS.sik.hedefYazi)}</div><textarea id="msSkA" rows="3" maxlength="500" placeholder="Neden? (isteğe bağlı)"></textarea><div class="ms-skd"><button class="ikincil" id="msSkV">Vazgeç</button><button class="birincil" id="msSkG">Gönder</button></div>`; e.appendChild(k);
      $('#msSkV').onclick = () => { MS.sik = null; msCiz(); };
      $('#msSkG').onclick = async () => { const a = $('#msSkA').value; let d = null; try { ({ data: d } = await sb.rpc('umal_ogr_sohbet_sikayet', { p_no: S.no, p_kod: S.kod, p_sohbet: MS.acik, p_mesaj: MS.sik.mesaj, p_aciklama: a })); } catch (e) {}
        MS.sik = null; MS.mesaj = d && d.ok ? (d.hedef === 'rehberlik' ? 'Şikâyetin rehberlik servisine iletildi.' : 'Şikâyetin okul yönetimine iletildi.') : 'Şikâyet gönderilemedi.'; msCiz(); }; };
    const var_ = el.querySelector('.ms-ekran'); if (var_ && var_.dataset.id === String(x.id) && var_.dataset.yz === String(!!MS.yazabilir)) { akisCiz($('#msAkis')); durumCiz(); sikCiz(); return; }   // açık sohbette yalnız liste yenilenir
    const taslak = $('#msYaz') ? $('#msYaz').value : '';
    el.innerHTML = `<div class="ms-ekran" data-id="${esc(String(x.id))}" data-yz="${!!MS.yazabilir}">${grup ? '' : '<div class="ms-ust"><button class="ms-skb" id="msSkBir">Şikâyet et</button></div>'}
      ${grup ? '' : '<div class="ms-kural">Bu konuşma okulun mesajlaşma kurallarına tabidir. Mesajlar silinmez; bir sorun olursa “Şikâyet et”e dokun, konuşma rehberlik servisine gider. Mesajlar 08.00–20.00 arası iletilir.</div>'}
      <div class="ms-akis" id="msAkis"></div>
      <div class="bk-mesaj" id="msDurum" hidden></div>
      ${MS.yazabilir ? `<div class="ms-alt"><textarea id="msYaz" rows="1" maxlength="1000" placeholder="Mesaj yaz…">${esc(taslak)}</textarea><button class="birincil" id="msGonder" data-klavye-kalsin aria-label="Gönder"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M13 6l6 6-6 6"/></svg></button></div>` : '<div class="ms-kapali">Bu grupta şu an yalnız öğretmen yazabiliyor.</div>'}</div>`;
    const ak = $('#msAkis'); akisCiz(ak); ak.scrollTop = ak.scrollHeight; durumCiz();
    if (SK) SK.olc();   // boy ilk çizimde doğru gelir
    ak.onclick = ev => { const b = ev.target.closest('[data-mssk]'); if (b) sik(+b.dataset.mssk, 'Bu mesaj okulun yönetimine iletilecek.'); };   // tek dinleyici: satırlar yeniden yazılsa da çalışır
    const y = $('#msYaz'); if (y) { y.oninput = () => { if (SK) SK.buyut(y, 130); else { y.style.height = 'auto'; y.style.height = Math.min(130, y.scrollHeight) + 'px'; } };
      $('#msGonder').onclick = async () => { const t = y.value.trim(); if (!t) return; const b = $('#msGonder'), odakta = document.activeElement === y; b.disabled = true; let d = null;
        const gec = document.createElement('div'); gec.className = 'ms-m ben ms-gec'; gec.innerHTML = `<div class="b"><span class="t">${esc(t)}</span><em>gönderiliyor…</em></div>`;
        const bos = ak.querySelector('.ms-bos'); if (bos) bos.remove(); ak.appendChild(gec); y.value = ''; y.style.height = ''; ak.scrollTop = ak.scrollHeight;   // mesaj hemen görünür
        if (odakta && document.activeElement !== y && SK) SK.odakla(y);
        try { ({ data: d } = await sb.rpc('umal_ogr_sohbet_yaz', { p_no: S.no, p_kod: S.kod, p_sohbet: MS.acik, p_metin: t })); } catch (e) {}
        b.disabled = false;
        if (d && d.ok) { MS.mesaj = d.bekliyor ? 'Mesajın yarın 08.00\'de öğretmenine iletilecek.' : ''; await msOku();
          if (gec.isConnected) { gec.classList.remove('ms-gec'); const em = gec.querySelector('em'); if (em) em.textContent = new Date().toLocaleTimeString(tr, { hour: '2-digit', minute: '2-digit' }); } }
        else { gec.remove(); if (!y.value) y.value = t; MS.mesaj = (d && d.hata) || 'Gönderilemedi; internetini kontrol et.'; msCiz(); } }; }
    sikCiz();
    if ($('#msSkBir')) $('#msSkBir').onclick = () => sik(null, 'Bu konuşma rehberlik servisine iletilecek. Rehberlik yalnız bu konuşmayı görür.');
  }
  // K-716cv: Öneri ve sorun bildir — hata, öneri, yanlış bilgi; yanıtlar ve isimsiz öneri panosu (yalnız Kurucu okur)
  const BD = { L: [], P: [], sekme: 'yeni', tur: '', bolum: '', metin: '', foto: null, cihaz: true, mesaj: '', mtur: '', gonderiyor: false };
  const BD_TUR = { hata: ['Hata', '#ff8a8a'], oneri: ['Öneri', '#c99bff'], yanlis: ['Yanlış bilgi', '#ffb547'] };
  const BD_DUR = { alindi: ['Alındı', 'al'], inceleniyor: ['İnceleniyor', 'in'], planlandi: ['Planlandı', 'pl'], cozuldu: ['Çözüldü', 'ok'], yapilmayacak: ['Yapılmayacak', 'yk'] };
  const BD_BOLUM = ['Genel', 'Ana sayfa', 'Sınavlarım', 'Ders programım', 'Duyurular', 'Atlas Sınıf (ders dosyaları)', 'Notlarım', 'Gezi', 'Anketler', 'Rehberlik', 'Çalışma planım', 'Soru takibi', 'Giriş / şifre'];
  const BD_IK = '<svg class="ik-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9.5L4 20z" fill="currentColor" fill-opacity=".2"/><path d="M12 8.2v3.6M12 14.4v.1"/></svg>';
  async function bdYukle(okudu) { try { const { data } = await sb.rpc('umal_ogr_bildirimlerim', { p_no: S.no, p_kod: S.kod, p_okudu: !!okudu }); if (data && data.ok) { BD.L = data.liste || []; BD.P = data.pano || []; return true; } } catch (e) {} return false; }
  const bdYeni = () => BD.L.filter(b => !b.okudu).length;
  function bdKutu() { const n = bdYeni();
    return `<button data-git="bld" class="bd-ana ${n ? 'yeni' : ''}">${n ? ZARF : ''}<i class="ik" style="--c:#c99bff">${BD_IK}</i><b>Öneri bildir</b><small>${n ? (n > 1 ? n + ' yanıt geldi' : 'Yanıt geldi') : 'Hata, istek, öneri'}</small></button>`; }
  function bdCihaz() { const u = navigator.userAgent; const tel = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? ((u.match(/Android [\d.]+; ([^;)]+)/) || [])[1] || 'Android') : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'Diğer';
    const os = (u.match(/OS (\d+)_/) || u.match(/Android (\d+)/) || [])[1] || ''; const tr_ = /CriOS|Chrome/.test(u) && !/Edg/.test(u) ? 'Chrome' : /Edg/.test(u) ? 'Edge' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /Safari/.test(u) ? 'Safari' : 'Tarayıcı';
    const sr = ((document.querySelector('script[src*="ogrenci.js"]') || {}).src || '').split('v=')[1] || ''; const uy = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    return { cihaz: tel + (os ? ' · ' + (/iPhone|iPad/.test(tel) ? 'iOS ' : 'Android ') + os : ''), tarayici: tr_, surum: sr, ekran: innerWidth + '×' + innerHeight, uygulama: uy ? 'ana ekrandan' : 'tarayıcıdan' }; }
  const bdFotoKucult = f => new Promise((ok, red) => { const img = new Image(), url = URL.createObjectURL(f); img.onload = () => { const k = Math.min(1, 1080 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); let q = .72, d = c.toDataURL('image/jpeg', q); while (d.length > 520000 && q > .3) { q -= .12; d = c.toDataURL('image/jpeg', q); } ok(d); }; img.onerror = () => red(new Error('Fotoğraf okunamadı')); img.src = url; });
  async function bdAc(sekme) { BD.sekme = sekme || (bdYeni() ? 'benim' : 'yeni'); BD.mesaj = ''; bdCiz(); goster('s-bld'); window.scrollTo(0, 0); await bdYukle(BD.sekme === 'benim'); bdCiz(); }
  function bdCiz() { const el = $('#bdIc'); if (!el) return; const n = bdYeni();
    const sek = `<div class="bd-sek">${[['yeni', 'Yeni'], ['benim', 'Bildirimlerim' + (BD.L.length ? ' · ' + BD.L.length : '')], ['pano', 'Öneri panosu']].map(([k, a]) => `<button class="${BD.sekme === k ? 'secili' : ''}" data-bds="${k}">${a}${k === 'benim' && n ? ' <i class="bd-rz">' + n + '</i>' : ''}</button>`).join('')}</div>${BD.mesaj ? `<div class="bk-mesaj ${BD.mtur}">${esc(BD.mesaj)}</div>` : ''}`;
    const dur = d => `<span class="bd-ch ${(BD_DUR[d] || BD_DUR.alindi)[1]}">${(BD_DUR[d] || BD_DUR.alindi)[0]}</span>`, tarih = t => new Date(t).toLocaleDateString(tr, { day: 'numeric', month: 'long' });
    let govde = '';
    if (BD.sekme === 'yeni') { const c = BD.cihaz ? bdCihaz() : null;
      govde = `<div class="kart bd-form"><div class="bd-tur">${Object.entries(BD_TUR).map(([k, [a, rk]]) => `<button class="${BD.tur === k ? 'secili' : ''}" style="--c:${rk}" data-bdt="${k}"><i>${k === 'hata' ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity=".18"/><path d="M12 7.5v5.2M12 15.6v.1"/></svg>' : k === 'oneri' ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17h6M10 20h4M12 3.5a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V17h5.2v-.7c0-.8.4-1.5 1-2A6 6 0 0 0 12 3.5z" fill="currentColor" fill-opacity=".18"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h10l4 4v12H5z" fill="currentColor" fill-opacity=".18"/><path d="m9 12 6 6M15 12l-6 6"/></svg>'}</i>${a}</button>`).join('')}</div>
        <div class="bd-lb">Hangi bölüm?</div><div class="bd-bolum">${BD_BOLUM.map(b => `<button type="button" class="${(BD.bolum || 'Genel') === b ? 'secili' : ''}" data-bdb="${esc(b)}">${esc(b.replace(' (ders dosyaları)', ''))}</button>`).join('')}</div>
        <label class="bd-lb" for="bdMetin">${BD.tur === 'oneri' ? 'Ne olsun istiyorsun?' : BD.tur === 'yanlis' ? 'Ne yanlış, doğrusu ne?' : 'Ne oldu?'}</label><div class="bd-yaz"><textarea id="bdMetin" maxlength="500" rows="5" placeholder="${BD.tur === 'oneri' ? 'Ör. Sınav sonuçlarım grafikle gösterilsin.' : BD.tur === 'yanlis' ? 'Ör. Perşembe 5. ders Kimya yazıyor, aslında Fizik.' : 'Ör. Sınav yerimi göster deyince boş sayfa açılıyor.'}">${esc(BD.metin)}</textarea><em id="bdSay">${BD.metin.length} / 500</em></div>
        <div class="bd-foto">${BD.foto ? `<img src="${BD.foto}" alt="Ekran görüntüsü"><button class="bag" id="bdFotoSil">Kaldır</button>` : `<label class="ikincil kucuk"><input type="file" accept="image/*" id="bdFoto" hidden>+ Ekran görüntüsü ekle</label>`}</div>
        <label class="bd-cihaz"><input type="checkbox" id="bdCihaz" ${BD.cihaz ? 'checked' : ''}><span>Telefon bilgisi eklensin${c ? `<small>${esc(c.cihaz)} · ${esc(c.tarayici)}${c.surum ? ' · sürüm ' + esc(c.surum.slice(-4)) : ''}</small>` : ''}</span></label>
        <div class="bd-uy">Başkasının adını, telefonunu ya da T.C. numarasını yazma; yazarsan gizlenir. Günde en çok 3 bildirim. Bildirimini yalnız Atlas'ın kurucusu okur.</div>
        <button class="birincil bd-gonder" id="bdGonder" ${!BD.tur || BD.metin.trim().length < 5 || BD.gonderiyor ? 'disabled' : ''}>${BD.gonderiyor ? 'Gönderiliyor…' : !BD.tur ? 'Önce türünü seç' : 'Gönder'}</button></div>`;
    } else if (BD.sekme === 'benim') {
      govde = BD.L.length ? BD.L.map(b => `<div class="kart bd-k ${b.okudu ? '' : 'yeni'}"><div class="bd-ust"><span>${esc((BD_TUR[b.tur] || ['Bildirim'])[0])} · ${esc(b.bolum || 'Genel')} · ${esc(tarih(b.olustu))}</span>${dur(b.durum)}</div><p>${esc(b.metin)}</p>${b.foto ? '<small class="soluk">Ekran görüntüsü eklendi</small>' : ''}${b.yanit ? `<div class="bd-yanit"><b>YANIT</b>${esc(b.yanit)}</div>` : ''}</div>`).join('') : '<div class="kart soluk">Henüz bildirim göndermedin.</div>';
    } else {
      govde = `<div class="soluk kucuk" style="margin:0 2px 10px">Kurucunun panoya koyduğu öneriler. Sen de istiyorsan +1 de; en çok istenenler önce yapılır. İsimler görünmez.</div>` + (BD.P.length ? BD.P.map(p => `<div class="kart bd-oy"><button class="bd-oyb ${p.benim ? 'v' : ''}" data-bdoy="${esc(p.id)}">+1<small>${p.oy}</small></button><div><b>${esc(p.baslik)}</b><small>${esc(p.bolum || 'Genel')} · ${dur(p.durum)}</small></div></div>`).join('') : '<div class="kart soluk">Panoda henüz öneri yok.</div>');
    }
    el.innerHTML = sek + govde;
    el.querySelectorAll('[data-bds]').forEach(b => b.onclick = async () => { BD.sekme = b.dataset.bds; BD.mesaj = ''; bdCiz(); if (BD.sekme === 'benim' && bdYeni()) { await bdYukle(true); BD.L.forEach(x => { x.okudu = true; }); bdCiz(); } });
    el.querySelectorAll('[data-bdt]').forEach(b => b.onclick = () => { BD.tur = b.dataset.bdt; bdCiz(); });
    el.querySelectorAll('[data-bdb]').forEach(b => b.onclick = () => { BD.bolum = b.dataset.bdb; el.querySelectorAll('[data-bdb]').forEach(x => x.classList.toggle('secili', x === b)); });   // K-716cx: gri iOS seçim penceresi yerine düğmeler
    if ($('#bdMetin')) $('#bdMetin').oninput = e => { BD.metin = e.target.value; $('#bdSay').textContent = BD.metin.length + ' / 500'; const g = $('#bdGonder'); if (g && BD.tur) { g.disabled = BD.metin.trim().length < 5; } };
    if ($('#bdCihaz')) $('#bdCihaz').onchange = e => { BD.cihaz = e.target.checked; bdCiz(); };
    if ($('#bdFoto')) $('#bdFoto').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { BD.foto = await bdFotoKucult(f); } catch (x) { BD.mesaj = 'Fotoğraf eklenemedi.'; BD.mtur = 'kotu'; } bdCiz(); };
    if ($('#bdFotoSil')) $('#bdFotoSil').onclick = () => { BD.foto = null; bdCiz(); };
    if ($('#bdGonder')) $('#bdGonder').onclick = async () => { if (!BD.tur || BD.metin.trim().length < 5) return; BD.gonderiyor = true; bdCiz(); let r = null;
      try { ({ data: r } = await sb.rpc('umal_ogr_bildirim_gonder', { p_no: S.no, p_kod: S.kod, p_tur: BD.tur, p_bolum: BD.bolum || 'Genel', p_metin: BD.metin.trim(), p_foto: BD.foto, p_cihaz: BD.cihaz ? bdCihaz() : null })); } catch (e) {}
      BD.gonderiyor = false;
      if (r && r.ok) { BD.mesaj = 'Teşekkürler! Bildirimin ulaştı. Yanıt gelince ana sayfada görürsün.'; BD.mtur = 'iyi'; BD.tur = ''; BD.metin = ''; BD.foto = null; BD.sekme = 'benim'; await bdYukle(); anaCiz(true); }
      else { BD.mesaj = (r && r.hata) || 'Gönderilemedi; internet bağlantını kontrol edip yeniden dene.'; BD.mtur = 'kotu'; }
      bdCiz(); goster('s-bld'); };
    el.querySelectorAll('[data-bdoy]').forEach(b => b.onclick = async () => { b.disabled = true; try { await sb.rpc('umal_ogr_bildirim_oy', { p_no: S.no, p_kod: S.kod, p_id: b.dataset.bdoy }); } catch (e) {} await bdYukle(); bdCiz(); });
  }
  // K-716bt: Gezi ilanı — "Katılmak istiyorum", başvuru durumu (başvuru → ödeme → izin belgesi → bilet)
  const IL_DUR = { yok: 'Katılmak için dokun', basvurdu: 'Başvurun alındı · ödeme bekleniyor', odedi: 'Kaydın kesin', yedek: 'Yedek listedesin', vazgecti: 'Vazgeçtin' };
  const IL_IK = '<svg class="ik-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5h16" /><path d="M5.5 19.5V9.8L12 5l6.5 4.8v9.7" fill="currentColor" fill-opacity=".2"/><path d="M9.5 19.5v-5h5v5"/><path d="M12 2.5v2.5"/></svg>';
  const ilGoster = d => d.durum !== 'odedi' || !(GZ.L || []).some(x => x.anahtar === d.anahtar && x.koltuk);
  const ilGun = iso => { if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return null; const t = new Date(); t.setHours(12, 0, 0, 0); return Math.round((new Date(iso + 'T12:00:00') - t) / 864e5); };
  const ilAnah = d => 'ilan:' + d.anahtar + ':' + S.no;
  const ilGorulmedi = d => { try { return d.durum === 'yok' && localStorage.getItem(ilAnah(d)) !== '1'; } catch (e) { return false; } };
  const ilUyari = d => { if (d.durum !== 'basvurdu' || !d.ucret) return ''; const k = ilGun(d.ekSure || d.sonOdeme); return k == null || k > 2 ? '' : k < 0 ? 'Ödeme süren doldu; öğretmenle konuş' : k === 0 ? 'Bugün son ödeme günü!' : `Son ödemeye ${k} gün kaldı`; };
  function ilKutu() { return (GZ.I || []).map((d, i) => { if (!ilGoster(d) || (d.durum === 'vazgecti' && !d.kayitAcik) || (d.durum === 'yok' && !d.kayitAcik)) return ''; const u = ilUyari(d), yeni = ilGorulmedi(d);   // K-716cc: yeni ilan zarfı, ödeme günü yaklaşınca uyarı
    return `<button data-git="ilan" data-il="${i}" class="genis no-ana il-ana ${yeni ? 'yeni' : ''} ${u ? 'il-acil' : ''}">${yeni ? ZARF : ''}<i class="ik" style="--c:${u ? '#ff9a3a' : '#e8c66b'}">${IL_IK}</i><span><b>${esc(d.ad || 'Gezi')}</b><small>${d.tarih ? esc(gzTarih(d.tarih)) + ' · ' : ''}${esc(u || (d.durum === 'basvurdu' && d.ekSure ? 'Ödeme için ek süren: ' + gzTarih(d.ekSure) : (!d.ucret && d.durum === 'basvurdu' ? 'Kaydın alındı' : IL_DUR[d.durum]) || ''))}</small></span>${d.durum === 'yok' ? '<em class="il-yeni">Yeni gezi</em>' : ''}</button>`; }).join(''); }
  let IL = { i: 0, mesaj: '', tur: '' };
  function ilAc(i) { IL = { i: i || 0, mesaj: '', tur: '' }; const d = (GZ.I || [])[IL.i]; if (d) { try { localStorage.setItem(ilAnah(d), '1'); } catch (e) {} } ilCiz(); goster('s-ilan'); window.scrollTo(0, 0); }
  function ilCiz() {
    const d = (GZ.I || [])[IL.i], el = $('#ilIc'); if (!el) return;
    if (!d) { el.innerHTML = '<div class="kart soluk">Bu gezinin ilanı kapandı.</div>'; return; }
    $('#ilBaslik').textContent = d.ad || 'Gezi';
    const tl = v => (+v || 0).toLocaleString(tr) + ' ₺', ad = (d.ad || 'Gezi').replace(/\s*gezisi$/i, '');
    const asama = { yok: 0, vazgecti: 0, yedek: 1, basvurdu: 1, odedi: d.izin ? 3 : 2 }[d.durum] || 0;
    const sonOd = d.ekSure || d.sonOdeme, ucr = !!d.ucret, kesin = d.durum === 'odedi' || (!ucr && d.durum === 'basvurdu');   // K-716cl: ücretsiz gezide ödeme adımı yok
    el.innerHTML = `${IL.mesaj ? `<div class="bk-mesaj ${IL.tur}">${esc(IL.mesaj)}</div>` : ''}
      <div class="il-kart"><div class="il-ust" ${d.afis ? `style="background-image:linear-gradient(180deg,transparent 40%,rgba(0,0,0,.55)),url('${esc(d.afis)}')"` : ''}><small>${d.durum === 'yok' ? 'YENİ GEZİ' : 'GEZİ'}</small><b>${esc(ad)}</b></div>
        <div class="il-bilgi"><div><span>TARİH</span><b>${d.tarih ? esc(gzTarih(d.tarih)) : '—'}</b></div><div><span>ÜCRET</span><b>${d.ucret ? tl(d.ucret) : 'Ücretsiz'}</b></div>
          <div><span>SON KAYIT</span><b>${d.sonKayit ? esc(gzTarih(d.sonKayit)) : '—'}</b></div>${ucr ? `<div><span>${d.ekSure ? 'EK SÜREN' : 'SON ÖDEME'}</span><b>${sonOd ? esc(gzTarih(sonOd)) : '—'}</b></div>` : `<div><span>DÖNÜŞ</span><b>${d.donus ? esc(d.donus) : '—'}</b></div>`}</div>
        ${d.saat || d.kalkis || d.guzergah ? `<div class="il-satir">${[d.saat ? 'Hareket ' + esc(d.saat) : '', d.donus ? 'dönüş ' + esc(d.donus) : '', d.kalkis ? esc(d.kalkis) : '', d.guzergah ? esc(d.guzergah) : ''].filter(Boolean).join(' · ')}</div>` : ''}
        ${(d.program || []).filter(x => x.t).length ? `<div class="il-prog">${d.program.filter(x => x.t).map(x => `<div><i>${esc(x.s || '')}</i>${esc(x.t)}</div>`).join('')}</div>` : ''}
        ${d.aciklama ? `<div class="il-not">${esc(d.aciklama)}</div>` : ''}
        ${d.durum === 'yok' || d.durum === 'vazgecti' ? (d.kayitAcik ? `<button class="birincil il-katil" id="ilKatil">Katılmak istiyorum</button>${d.kontenjan && d.dolu >= d.kontenjan ? '<div class="il-k">Kontenjan doldu; başvurursan yedek listeye alınırsın.</div>' : ''}` : '<div class="il-k">Son kayıt günü geçti.</div>') : ''}</div>
      ${d.durum !== 'yok' && d.durum !== 'vazgecti' ? `<div class="kart il-durum"><b>${d.durum === 'yedek' ? 'Yedek listedesin' : kesin ? (ucr ? 'Kaydın kesinleşti' : 'Kaydın alındı') : 'Başvurun alındı'}</b>
        <div class="soluk kucuk">${d.durum === 'yedek' ? 'Yer açılınca gezi sorumlusu öğretmen seni kayda alır.' : kesin ? (d.izin ? 'Veli izin belgen de teslim alındı. Koltuğun belli olunca biletin burada görünür.' : 'Veli izin belgesini doldurtup imzalatarak gezi sorumlusu öğretmene ver.') : d.ucret ? `Ücreti ${sonOd ? esc(gzTarih(sonOd)) + ' tarihine kadar ' : ''}gezi sorumlusu öğretmene ver; ödeyince kaydın kesinleşir.` : 'Kaydın alındı.'}</div>
        ${ucr ? `<div class="il-yol">${[0, 1, 2, 3].map(k => `<span class="${k < asama ? 'a' : k === asama ? 'b' : ''}"></span>`).join('')}</div><div class="il-yolad"><span>Başvuru</span><span>Ödeme</span><span>İzin belgesi</span><span>Bilet</span></div>` : (() => { const a2 = d.durum === 'yedek' ? 0 : d.izin ? 2 : 1; return `<div class="il-yol">${[0, 1, 2].map(k => `<span class="${k < a2 ? 'a' : k === a2 ? 'b' : ''}"></span>`).join('')}</div><div class="il-yolad"><span>Kayıt</span><span>İzin belgesi</span><span>Bilet</span></div>`; })()}
        ${d.durum !== 'odedi' ? '<button class="ikincil kucuk il-vaz" id="ilVaz">Gezi için başvurumu geri çek</button>' : ''}</div>` : ''}`;
    const gonder = async istek => { const b = $(istek ? '#ilKatil' : '#ilVaz'); if (b) b.disabled = true; let r = null;
      try { ({ data: r } = await sb.rpc('umal_ogrenci_gezi_basvur', { p_no: S.no, p_kod: S.kod, p_anahtar: d.anahtar, p_istek: istek })); } catch (e) {}
      if (r && r.ok) { IL.mesaj = istek ? (r.durum === 'yedek' ? 'Kontenjan dolu olduğu için yedek listeye alındın.' : (d.ucret ? 'Başvurun alındı! Ücreti zamanında öğretmene vermeyi unutma.' : 'Kaydın alındı! Veli izin belgesini öğretmene vermeyi unutma.')) : 'Başvurunu geri çektin.'; IL.tur = 'iyi'; }
      else { IL.mesaj = (r && r.hata) || 'Olmadı, internet bağlantını kontrol edip yeniden dene.'; IL.tur = 'kotu'; }
      await gzYukle(); ilCiz(); anaCiz(true); goster('s-ilan'); };
    if ($('#ilKatil')) $('#ilKatil').onclick = () => gonder(true);
    if ($('#ilVaz')) $('#ilVaz').onclick = async () => { if (!await onayla('Gezi başvurunu geri çekmek istiyor musun?')) return; gonder(false); };
  }
  function gzKutu() { return (GZ.B || []).map((d, i) => `<button data-git="bsk" data-bsk="${i}" class="genis no-ana gz-ana bsk-ana"><i class="ik" style="--c:#ffd166">${BSK_IK}</i><span><b>Gezi Başkanı · ${esc(d.ad || 'Gezi')}</b><small>Otobüslerdeki yerleri düzenle</small></span></button>`).join('') + (GZ.L || []).map((d, i) => gzKutu1(d, i)).join('') + ilKutu() + (GZ.E || []).map((d, i) => `<button data-git="gbil" data-gb="${i}" class="genis no-ana gb-uyari"><i class="gb-u-ik">${UYARI_IK}</i><span><b>Gezi için eksik bilgilerini tamamla</b><small>${esc(d.ad || 'Gezi')} · eksik: ${esc(d.eksik.map(k => GB_KISA[k] || k).join(', '))}</small></span><em>Tamamla</em></button>`).join(''); }   // K-716bj: kırmızı uyarı
  // K-716bx: gezi katılımcısı eksik bilgilerini (T.C., doğum tarihi, telefon) kendisi girer; idare panelinde hemen görünür
  let GB = { i: 0, mesaj: '', tur: '' };
  function gbAc(i) { GB = { i: i || 0, mesaj: '', tur: '' }; gbCiz(); goster('s-gbil'); window.scrollTo(0, 0); }
  function gbCiz() {
    const d = (GZ.E || [])[GB.i], el = $('#gbIc'); if (!el) return;
    if (!d) { el.innerHTML = `${GB.mesaj ? `<div class="bk-mesaj ${GB.tur}">${esc(GB.mesaj)}</div>` : ''}<div class="kart">Gezi bilgilerin tamam. Teşekkürler!</div>`; return; }
    const E = new Set(d.eksik);
    const alan = (k, et, ic) => `<div class="gb-alan ${E.has(k) ? 'eks' : 'ok'}"><div class="gb-et">${et}<b>${E.has(k) ? 'EKSİK' : 'TAMAM'}</b></div>${E.has(k) ? ic : '<div class="gb-dolu">Kayıtlı</div>'}</div>`;
    el.innerHTML = `<div class="gb-bas2"><div class="soluk">${esc(d.ad || 'Gezi')}${d.tarih ? ' · ' + esc(gzTarih(d.tarih)) : ''}</div></div>${GB.mesaj ? `<div class="bk-mesaj ${GB.tur}">${esc(GB.mesaj)}</div>` : ''}
      <div class="kart gb-form"><p>Belediye ve ulaşım listesi için bu bilgiler gerekiyor. Kırmızı olanları doldurman yeterli.</p>
        ${alan('tc', 'T.C. kimlik no', '<input id="gbTc" inputmode="numeric" maxlength="11" autocomplete="off" placeholder="11 hane">')}
        ${alan('dogum', 'Doğum tarihi', '<input id="gbDg" inputmode="numeric" maxlength="10" placeholder="gg.aa.yyyy">')}
        ${alan('tel', 'Velinin telefonu', '<input id="gbTl" inputmode="tel" value="05">')}
        ${alan('ogrtel', 'Kendi telefonun (gezide sana ulaşmak için)', '<input id="gbOt" inputmode="tel" value="05"><label class="gb-yok"><input type="checkbox" id="gbOtYok"> Telefonum yok</label>')}
        ${E.has('cins') ? alan('cins', 'Cinsiyet (otobüste oturma düzeni için)', '<div class="gb-cins" id="gbCn"><button type="button" data-cn="K">Kız</button><button type="button" data-cn="E">Erkek</button></div>') : ''}
        <button class="birincil" id="gbGonder">Kaydet</button>
        <div class="gb-kvkk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><span>Bu bilgileri yalnız okul idaresi ve gezi sorumlusu öğretmenler görür; yalnız gezi listeleri için kullanılır.</span></div></div>`;
    let gbCins = '';   // K-716co
    if ($('#gbCn')) $('#gbCn').onclick = ev => { const b = ev.target.closest('[data-cn]'); if (!b) return; gbCins = b.dataset.cn; $('#gbCn').querySelectorAll('[data-cn]').forEach(x => x.classList.toggle('secili', x === b)); };
    if ($('#gbOtYok')) $('#gbOtYok').onchange = ev => { const i = $('#gbOt'); if (i) { i.disabled = ev.target.checked; i.style.opacity = ev.target.checked ? .45 : ''; } };   // K-879
    if ($('#gbTc')) $('#gbTc').oninput = ev => { ev.target.value = ev.target.value.replace(/\D/g, '').slice(0, 11); };
    if ($('#gbDg')) $('#gbDg').oninput = ev => { const x = ev.target.value.replace(/\D/g, '').slice(0, 8); ev.target.value = [x.slice(0, 2), x.slice(2, 4), x.slice(4)].filter(Boolean).join('.'); };
    if ($('#gbTl')) $('#gbTl').oninput = ev => { let x = ev.target.value.replace(/\D/g, ''); if (!x.startsWith('0')) x = '0' + x; x = x.slice(0, 11); ev.target.value = [x.slice(0, 4), x.slice(4, 7), x.slice(7, 9), x.slice(9, 11)].filter(Boolean).join(' '); };
    if ($('#gbOt')) $('#gbOt').oninput = ev => { let x = ev.target.value.replace(/\D/g, ''); if (!x.startsWith('0')) x = '0' + x; x = x.slice(0, 11); ev.target.value = [x.slice(0, 4), x.slice(4, 7), x.slice(7, 9), x.slice(9, 11)].filter(Boolean).join(' '); };
    const tcOk = t => { if (!/^[1-9]\d{10}$/.test(t)) return false; const x = [...t].map(Number); return ((x[0] + x[2] + x[4] + x[6] + x[8]) * 7 - (x[1] + x[3] + x[5] + x[7])) % 10 === x[9] && x.slice(0, 10).reduce((a, c) => a + c, 0) % 10 === x[10]; };
    const isaret = (id, hata) => { const a = $(id) && $(id).closest('.gb-alan'); if (!a) return; a.classList.toggle('hatali', !!hata); a.querySelector('.gb-et b').textContent = hata || 'EKSİK'; };
    $('#gbGonder').onclick = async () => {
      let h = false;
      if ($('#gbTc')) { const t = $('#gbTc').value; const e = !t ? '' : t.length !== 11 ? 'HATALI · 11 hane olmalı' : !tcOk(t) ? 'HATALI · numarayı kontrol et' : ''; isaret('#gbTc', e); h = h || !!e; }
      if ($('#gbDg')) { const m = $('#gbDg').value.match(/^(\d{2})\.(\d{2})\.(\d{4})$/), e = !$('#gbDg').value ? '' : !m || +m[1] < 1 || +m[1] > 31 || +m[2] < 1 || +m[2] > 12 ? 'HATALI · gg.aa.yyyy' : ''; isaret('#gbDg', e); h = h || !!e; }
      if ($('#gbTl')) { const n = $('#gbTl').value.replace(/\D/g, '').length, e = n > 2 && n !== 11 ? 'HATALI · 11 hane olmalı' : ''; isaret('#gbTl', e); h = h || !!e; }
      if ($('#gbOt') && !($('#gbOtYok') && $('#gbOtYok').checked)) { const n = $('#gbOt').value.replace(/\D/g, '').length, e = n > 2 && n !== 11 ? 'HATALI · 11 hane olmalı' : ''; isaret('#gbOt', e); h = h || !!e; }
      if (h) return;
      const b = $('#gbGonder'); b.disabled = true; let r = null;
      try { ({ data: r } = await sb.rpc('umal_gezi_bilgi_yaz', { p_no: S.no, p_kod: S.kod, p_anahtar: d.anahtar, p_tc: $('#gbTc') ? $('#gbTc').value : '', p_dogum: $('#gbDg') ? $('#gbDg').value : '', p_tel: $('#gbTl') && $('#gbTl').value.replace(/\D/g, '').length > 2 ? $('#gbTl').value : '', p_cins: gbCins || '', p_ogr_tel: $('#gbOtYok') && $('#gbOtYok').checked ? 'yok' : $('#gbOt') && $('#gbOt').value.replace(/\D/g, '').length > 2 ? $('#gbOt').value : '' })); } catch (e) {}   // K-879: öğrencinin kendi telefonu
      b.disabled = false;
      if (r && r.ok) { GB.mesaj = 'Bilgilerin kaydedildi, idareye ulaştı.'; GB.tur = 'iyi'; await gzYukle(); GB.i = 0; anaCiz(true); }
      else { GB.mesaj = (r && r.hata) || 'Olmadı, internet bağlantını kontrol edip yeniden dene.'; GB.tur = 'kotu'; }
      gbCiz(); };
  }
  // K-716bp: Gezi başkanı — öğretmenin seçtiği öğrenci tüm otobüslerde öğrencilerin yerini değiştirir (görevli, öndeki ve kapalı koltuklar hariç)
  const BSK_IK = '<svg class="ik-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.2 7.6 12 12 5l4.4 7 4.1-3.8-1.6 10.3H5.1z" fill="currentColor" fill-opacity=".22"/><path d="M5.6 20.6h12.8"/><circle cx="12" cy="14.4" r="1.3"/></svg>';
  const BK = { i: 0, o: null, sel: null, ara: '', mesaj: '', mesajTur: '' };
  function bskAc(i) { if (i != null) { BK.i = i; BK.o = null; BK.sel = null; BK.ara = ''; BK.mesaj = ''; } bskCiz(); goster('s-bsk'); window.scrollTo(0, 0); }
  function bskCiz() {
    const d = (GZ.B || [])[BK.i], el = $('#bskIc'); if (!el) return;
    $('#bskBaslik').textContent = 'Gezi Başkanı';
    if (!d) { el.innerHTML = '<div class="kart soluk">Gezi başkanlığın şu an kapalı. Öğretmenin açınca buradan düzenleyebilirsin.</div>'; return; }
    const O = d.otobusler || []; if (!BK.o || !O.some(o => o.id === BK.o)) BK.o = (O[0] || {}).id;
    const o = O.find(x => x.id === BK.o) || {}, Y = d.yolcular || [], kim = k => Y.find(y => y.o === o.id && y.k === k), kapali = new Set(((d.kapali || {})[o.id]) || []), ayr = +d.ayrilan || 2;
    const sec = BK.sel && Y.find(y => y.an === BK.sel), kisa = ad => { const p = baslik(ad || '').split(' ').filter(Boolean); return p.length > 1 ? p[0] + ' ' + p[p.length - 1][0] + '.' : (p[0] || ''); };
    const q = BK.ara.toLocaleLowerCase(tr), bul = q ? Y.filter(y => !y.gorevli && (y.ad + ' ' + y.sinif + ' ' + y.no).toLocaleLowerCase(tr).includes(q)).slice(0, 6) : [];
    const koltuk = (s, j) => { if (!s) return '<i></i>'; if (s.kapi) return '<i class="kapi"></i>'; const y = kim(s.n), kilit = s.n <= ayr || kapali.has(s.n) || (y && y.gorevli);
      return `<button class="bk-k y-${s.yer} ${j < 2 ? 'sol' : 'sag'} ${y ? 'dolu' : ''} ${kilit ? 'kilit' : ''} ${y && y.an === BK.sel ? 'sec' : ''}" data-bk="${s.n}" ${kilit && !(y && !y.gorevli) ? 'disabled' : ''}><em>${s.n}</em>${y ? `<b>${esc(kisa(y.ad))}</b><small>${esc(y.gorevli ? 'Görevli' : y.sinif)}</small>` : kapali.has(s.n) ? '<small>Kapalı</small>' : s.n <= ayr ? '<small>Görevli</small>' : ''}</button>`; };
    el.innerHTML = `<div class="bk-gezi">${esc(d.ad || 'Gezi')}</div>${BK.mesaj ? `<div class="bk-mesaj ${BK.mesajTur}">${esc(BK.mesaj)}</div>` : ''}
      <div class="kart bk-yardim">${sec ? `<b>${esc(baslik(sec.ad))}</b> seçildi (${esc((O.find(x => x.id === sec.o) || {}).no)}. otobüs, ${sec.k} numara). Şimdi gideceği koltuğa dokun; dolu koltuksa ikisi yer değiştirir. <button class="ikincil kucuk" id="bkVaz">Vazgeç</button>` : 'Yerini değiştireceğin öğrenciye dokun ya da adını ara, sonra gideceği koltuğa dokun. Başka otobüse almak için üstten otobüsü seç.'}</div>
      <input id="bkAra" class="bk-ara" placeholder="Öğrenci ara: ad, sınıf, no" value="${esc(BK.ara)}" autocomplete="off">
      ${bul.length ? `<div class="bk-bul">${bul.map(y => `<button data-bksec="${esc(y.an)}"><b>${esc(baslik(y.ad))}</b><small>${esc(y.sinif)} · ${esc((O.find(x => x.id === y.o) || {}).no)}. otobüs ${y.k}</small></button>`).join('')}</div>` : ''}
      <div class="bk-oto">${O.map(x => `<button class="${x.id === o.id ? 'secili' : ''}" data-bko="${esc(x.id)}">${esc(x.no)}. Otobüs</button>`).join('')}</div>
      ${gzOtobus(gzPlan(o.kapasite), (x, j) => koltuk(x, j), 'bk-harita')}`;
    $('#bkAra').oninput = ev => { BK.ara = ev.target.value; const p = ev.target.selectionStart; bskCiz(); const g = $('#bkAra'); g.focus(); g.setSelectionRange(p, p); };
    el.querySelectorAll('[data-bksec]').forEach(b => b.onclick = () => { const y = Y.find(z => z.an === b.dataset.bksec); BK.sel = y.an; BK.o = y.o; BK.ara = ''; BK.mesaj = ''; bskCiz(); });
    el.querySelectorAll('[data-bko]').forEach(b => b.onclick = () => { BK.o = b.dataset.bko; bskCiz(); });
    if ($('#bkVaz')) $('#bkVaz').onclick = () => { BK.sel = null; bskCiz(); };
    el.querySelectorAll('[data-bk]').forEach(b => b.onclick = async () => { const k = +b.dataset.bk, y = kim(k);
      if (!BK.sel) { if (y && !y.gorevli) { BK.sel = y.an; BK.mesaj = ''; bskCiz(); } return; }
      if (y && y.an === BK.sel) { BK.sel = null; bskCiz(); return; }
      b.disabled = true; let r = null; try { ({ data: r } = await sb.rpc('umal_gezi_baskan_degistir', { p_no: S.no, p_kod: S.kod, p_anahtar: d.anahtar, p_an: BK.sel, p_o: o.id, p_k: k })); } catch (e) {}
      const ad = baslik((Y.find(z => z.an === BK.sel) || {}).ad || '');
      if (r && r.ok) { BK.mesaj = `${ad} ${o.no}. otobüs ${k} numaraya alındı${y ? ', ' + baslik(y.ad) + ' onun eski yerine geçti' : ''}.`; BK.mesajTur = 'iyi'; BK.sel = null; }
      else { BK.mesaj = (r && r.hata) || 'Olmadı, internet bağlantını kontrol edip yeniden dene.'; BK.mesajTur = 'kotu'; }
      await gzYukle(); bskCiz(); });
  }
  function gzKutu1(d, i) {
    const alt = d.koltuk ? (d.gun && d.otobus.tel ? `Bugün gezi günü · şoför telefonu burada` : (d.numarasiz ? `${d.otobus.no}. Otobüs · ${gzKonum(d.otobus.kapasite, d.koltuk).yazi}` : `${d.otobus.no}. Otobüs · ${d.koltuk} numara · ${gzYerAd(gzYer(d))}`)) : 'Koltuğun yakında belli olacak';
    return `<button data-git="gezi" data-gz="${i}" class="genis no-ana gz-ana ${/çanakkale/i.test(d.ad || '') ? 'gz-cnk' : ''} ${gzYeni(d) ? 'yeni' : ''} ${(GZ.E || []).some(x => x.anahtar === d.anahtar) ? 'gb-eksik' : ''}">${gzYeni(d) ? ZARF : ''}${(GZ.E || []).some(x => x.anahtar === d.anahtar) ? '<span class="gb-rozet">Bilgi eksik</span>' : ''}<i class="ik" style="--c:#e8c66b">${svg('otobus')}</i><span><b>${esc(d.ad || 'Gezi')}</b><small>${esc(alt)}</small></span>${d.koltuk ? `<span class="so-mini"><b style="color:#e8c66b">${d.numarasiz ? gzKonum(d.otobus.kapasite, d.koltuk).sira + '.' : d.koltuk}</b><small>${d.numarasiz ? 'sıra' : d.otobus.no + '. otobüs'}</small></span>` : ''}</button>`;
  }
  function gzAc(i) { if (i != null) GZ.i = i; gzCiz(); goster('s-gezi'); window.scrollTo(0, 0); const d = GZ.d; if (d && d.koltuk) { try { localStorage.setItem(gzAnah(d), d.otobus.no + ':' + d.koltuk); } catch (e) {} } }
  function gzCiz() {
    const d = GZ.d, el = $('#gzIc'); if (!el) return;
    $('#gzBaslik').textContent = (d && d.ad) || 'Gezi';
    if (!d) { el.innerHTML = '<div class="kart soluk">Gezi bilgisi henüz yayınlanmadı.</div>'; return; }
    const tarih = d.tarih ? gzTarih(d.tarih) + ' ' + new Date(d.tarih + 'T12:00').toLocaleDateString(tr, { weekday: 'long' }) : '';
    if (!d.koltuk) { el.innerHTML = `<div class="kart"><b>Koltuğun henüz belirlenmedi.</b><p class="soluk">İdare yerleşimi tamamlayınca otobüsün ve koltuğun burada görünecek.</p>${tarih ? `<p>📅 ${esc(tarih)}${d.saat ? ' · ' + esc(d.saat) : ''}</p>` : ''}</div>`; return; }
    const P = gzPlan(d.otobus.kapasite), yer = gzYer(d);
    const B = window.UmalBilet || { desen: '', ay: '' }, canak = d.tema === 'canakkale', yil = (d.tarih || '').slice(0, 4);
    const gzr = d.guzergah != null ? d.guzergah : (canak ? 'İstanbul → Çanakkale' : ''), adB = String(S.ad || '').toLocaleLowerCase(tr).replace(/(^|\s)(\S)/g, (m, a, c) => a + c.toLocaleUpperCase(tr));
    const gAd = esc(d.ad || 'Gezi').replace(/^(\S+)\s+(.+)$/, '$1 <em>$2</em>');
    el.innerHTML = `<div class="gzt ${canak ? 'canak' : ''}"><div class="gzt-bayrak">${B.ay}<b>${canak ? 'ÇANAKKALE GEÇİLMEZ' : esc((d.ad || 'Gezi').toLocaleUpperCase(tr))}</b><span>${canak ? '1915' : esc(yil)}</span></div>
      <div class="gzt-ana">${canak ? '<img class="gzt-goz" src="../gezi-goz-bilet.png" alt="">' : ''}${B.desen}
        <div class="gzt-ust"><img src="../okul-logo.webp" alt=""><div><div class="gzt-okul">ÜMRANİYE MERKEZ ANADOLU LİSESİ</div><h2>${gAd}</h2></div></div>
        ${canak ? '<div class="gzt-soz">“Ben size taarruzu emretmiyorum, ölmeyi emrediyorum.”<small>MUSTAFA KEMAL · CONKBAYIRI 1915</small></div>' : ''}
        <div class="gzt-yolcu"><small>YOLCU</small><b>${esc(adB)}</b><span>${esc(S.sinif || '')}${S.no ? ' · No ' + esc(S.no) : ''}</span></div>
        <div class="gzt-bilgi">${tarih ? `<div><small>TARİH</small><b>${esc(tarih)}</b></div>` : ''}${d.saat || d.kalkis ? `<div><small>KALKIŞ</small><b>${esc([d.saat, d.kalkis].filter(Boolean).join(' · '))}</b></div>` : ''}${gzr ? `<div><small>GÜZERGÂH</small><b>${esc(gzr)}</b></div>` : ''}${d.otobus.plaka ? `<div><small>PLAKA</small><b>${esc(d.otobus.plaka)}</b></div>` : ''}${d.otobus.sofor || d.otobus.tel ? `<div><small>ŞOFÖR</small><b>${esc(d.otobus.sofor || '')}${d.otobus.tel ? `${d.otobus.sofor ? ' · ' : ''}<a href="tel:${esc(String(d.otobus.tel).replace(/[^\d+]/g, ''))}">${esc(d.otobus.tel)}</a>` : ''}</b></div>` : ''}</div></div>
      <div class="gzt-koc">${canak ? '<img class="gzt-abide" src="../gezi-abide-bilet.png" alt="">' : ''}<div><small>OTOBÜS</small><b>${d.otobus.no}</b></div>${d.numarasiz ? `<div class="gzt-kol"><small>YERİN</small><i class="gzt-isaret"></i><em>Krokide kırmızı</em></div>` : `<div class="gzt-kol"><small>KOLTUK</small><b>${d.koltuk}</b></div>`}<div class="gzt-yer"><span>${d.numarasiz ? '' : esc(gzYerAd(yer).toLocaleUpperCase(tr))}</span><span>${esc(d.otobus.plaka || '')}</span></div></div></div>
      ${d.gun && d.otobus.tel ? `<a class="gz-ara" href="tel:${esc(String(d.otobus.tel).replace(/[^\d+]/g, ''))}"><i>${svg('telefon')}</i><span><small>Kaybolursan ya da otobüsü bulamazsan</small><b>Şoförü ara${d.otobus.sofor ? ' · ' + esc(d.otobus.sofor) : ''}</b><em>${esc(d.otobus.tel)}</em></span></a>` : ''}
      ${gzOtobus(P, (x, j) => `<i class="k ${x.n === d.koltuk ? 'ben' : ''} y-${x.yer} ${j < 2 ? 'sol' : 'sag'}">${x.n === d.koltuk ? 'SEN' : d.numarasiz ? '' : x.n}</i>`, d.numarasiz ? 'kirmizi' : '', d.otobus)}
      <p class="soluk kucuk" style="text-align:center">Otobüse binerken ${d.numarasiz ? `${d.otobus.no}. otobüste krokide kırmızı SEN yazan koltuğa otur.` : `${d.otobus.no}. otobüse, ${d.koltuk} numaralı koltuğa (${esc(gzYerAd(yer).toLocaleLowerCase(tr))}) otur.`} Değişiklik olursa burada hemen görünür.</p>${gzYolcuKutu(d)}${gzProgram(d)}`;
    gzYolcuBagla(d);
  }
  // K-938: otobüsteki yolcular — öğrenci kendi otobüsünde kimin nerede oturduğunu görür (yalnız ad, sınıf; görevlide görev)
  const GZY = { a: '', acik: false, L: null, hata: '' };
  const GZY_TUR = { ogt: 'Öğretmen', idr: 'İdareci', bel: 'Belediye', reh: 'Rehber', diger: 'Görevli' };
  function gzYolcuKutu(d) {
    if (GZY.a !== d.anahtar + ':' + d.otobus.no) { GZY.a = d.anahtar + ':' + d.otobus.no; GZY.acik = false; GZY.L = null; GZY.hata = ''; }
    if (!GZY.acik) return `<button type="button" class="kart gzy-ac" id="gzyAc"><i class="ik" style="--c:#e8c66b">${svg('otobus')}</i><span><b>Otobüste kimler var?</b><small>${d.otobus.no}. otobüste kimin nerede oturduğunu gör</small></span></button>`;
    if (GZY.hata) return `<div class="kart gzy"><b>Otobüsteki yolcular</b><p class="soluk kucuk">${esc(GZY.hata)}</p><button class="ikincil kucuk" id="gzyYen">Yeniden dene</button></div>`;
    if (!GZY.L) return '<div class="kart gzy"><b>Otobüsteki yolcular</b><p class="soluk kucuk">Yükleniyor…</p></div>';
    const Y = {}; GZY.L.forEach(y => { Y[y.k] = y; });
    const parca = ad => baslik(ad || '').split(' ').filter(Boolean), ilk = ad => parca(ad)[0] || '', son = ad => { const p = parca(ad); return p.length > 1 ? p[p.length - 1][0] + '.' : ''; };
    const hucre = s => { if (!s || s.kapi) return '<div class="gzy-b"></div>'; const y = Y[s.n];
      return `<div class="gzy-k ${y ? (y.ben ? 'ben' : y.gorev ? 'gor' : '') : 'bos'}">${d.numarasiz ? '' : `<i>${s.n}</i>`}${y ? `<b>${y.ben ? 'SEN' : esc(ilk(y.ad))}</b><small>${esc([y.ben || y.gorev ? '' : son(y.ad), y.gorev ? (GZY_TUR[y.gorev] || 'Görevli') : (y.sinif || '')].filter(Boolean).join(' · '))}</small>` : '<b class="soluk">boş</b>'}</div>`; };
    const satir = (r, i) => { const orta = r[2] && !r[2].kapi; return `<div class="gzy-s ${orta ? 'bes' : ''}"><span class="gzy-n">${i + 1}</span>${hucre(r[0])}${hucre(r[1])}${orta ? hucre(r[2]) : '<span class="gzy-kor"></span>'}${hucre(r[3])}${hucre(r[4])}</div>`; };
    const ogr = GZY.L.filter(y => !y.gorev).length;
    return `<div class="kart gzy"><div class="gzy-ust"><span><b>Otobüs ${d.otobus.no} yolcuları</b><small>${ogr} öğrenci${GZY.L.length > ogr ? ' · ' + (GZY.L.length - ogr) + ' görevli' : ''}</small></span><button class="ikincil kucuk" id="gzyKap">Gizle</button></div>
      <div class="gzy-bas"><span></span><span>Sol</span><span></span><span>Sağ</span></div>${gzPlan(d.otobus.kapasite).map(satir).join('')}<p class="soluk kucuk" style="margin:8px 0 0">1. sıra en öndeki sıradır. Yerler değişirse Gizle'ye basıp yeniden açın.</p></div>`;
  }
  async function gzYolcuYukle(d) {
    GZY.hata = ''; GZY.L = null; gzCiz();
    let r = null; try { r = await sb.rpc('umal_ogrenci_gezi_yolcular', { p_no: S.no, p_kod: S.kod, p_anahtar: d.anahtar }); } catch (e) { r = { error: e }; }
    const x = r && r.data; if (!x || !x.ok) GZY.hata = (x && x.hata) || (r && r.error && /could not find|does not exist|404/i.test(r.error.message || '') ? 'Bu özellik henüz açılmadı.' : 'Liste alınamadı; internetini kontrol edip yeniden dene.');
    else GZY.L = x.yolcular || [];
    if (GZ.d === d || (GZ.d && GZ.d.anahtar === d.anahtar)) gzCiz();
  }
  function gzYolcuBagla(d) {
    const a = $('#gzyAc'); if (a) a.onclick = () => { GZY.acik = true; gzYolcuYukle(d); };
    const k = $('#gzyKap'); if (k) k.onclick = () => { GZY.acik = false; gzCiz(); };
    const y = $('#gzyYen'); if (y) y.onclick = () => gzYolcuYukle(d);
  }
  function gzProgram(d) {   // ilandaki gezi programı biletle birlikte de görünür
    const I0 = (GZ.I || []).find(x => x.anahtar === d.anahtar) || {}, I = { program: (d.program && d.program.length ? d.program : I0.program) || [], aciklama: d.aciklama || I0.aciklama || '' }, L = I.program.filter(x => x && x.t);
    return `${L.length ? `<div class="kart gz-prog"><h3>Gezi programı</h3><div class="il-prog">${L.map(x => `<div><i>${esc(x.s || '')}</i>${esc(x.t)}</div>`).join('')}</div></div>` : ''}${I.aciklama ? `<div class="kart gz-prog"><h3>Notlar</h3><div class="il-not">${esc(I.aciklama)}</div></div>` : ''}`;
  }
  // K-680: Çalışma Haritası — zümrenin seçtiği senaryodan yaklaşan yazılının tema/konu/soru dağılımı
  // K-680 · K-1146: Senaryolar sekmesi — sıradaki sınavın senaryosu en üstte açık, diğer dersler sınav tarihine göre (dokununca açılır)
  async function haritaCiz(yenile) {
    const SEN = window.UmalSenaryo, el = $('#snHarita'); if (!SEN || !el) return;
    const h = SEN.hedef(), sv = S.sinif.split('-')[0];
    if (yenile || !S.sen) { try { S.sen = await SEN.veri(sb, h); } catch (e) { if (!S.sen) return; } }
    if (S.snSek !== 's') return;
    const benim = new Set(Object.values(S.program || {}).filter(c => c && c.ders).flatMap(c => String(c.ders).split(/\s*\/\s*/)).map(SEN.dersAnahtar));
    const L = [...S.sen.tablo.entries()].filter(([k]) => k.split('|')[0] === sv).map(([k, t]) => ({ k: k.split('|')[1], t })).filter(x => !benim.size || [...benim].some(b => b === x.k || b.startsWith(x.k))).filter(x => Array.isArray(x.t.top) && x.t.top.length);   // K-691
    if (!L.length) { el.innerHTML = '<div class="kart soluk">Bu yazılı için senaryo henüz açıklanmadı. Zümreler seçince konu ve soru dağılımı burada görünür.</div>'; return; }
    const sec = x => +((S.sen.secim.get(sv + '|' + x.k) || {}).s || 0) || null;
    const tk = (S.tkler || new Map()).get([h.yil, h.donem, h.no].join('|')), SV = tk ? sinavlarim(tk) : [];
    const uy = (ad, k) => { const a = SEN.dersAnahtar(String(ad || '').replace(/\s*\([^)]*\)\s*$/, '')); return !!a && (a === k || a.startsWith(k)); };
    for (const x of L) { const E = SV.filter(e => uy(e.ad, x.k)); x.e = E.find(e => !bitti(e)) || null; x.son = !x.e && E.length ? E[E.length - 1] : null; }
    L.sort((a, b) => (a.e ? 0 : a.son ? 2 : 1) - (b.e ? 0 : b.son ? 2 : 1) || (a.e && b.e ? (a.e.tarih + a.e.bas).localeCompare(b.e.tarih + b.e.bas) : 0) || (sec(b) ? 1 : 0) - (sec(a) ? 1 : 0));
    const ad = x => SEN.DERS_AD[x.k] || x.k, soru = x => sec(x) ? (+((x.t.top || [])[sec(x) - 1]) || 0) : 0;
    const zaman = e => `${e.d.getDate()} ${AY[e.d.getMonth()]} ${GUN[gunIdx(e.d)]} · ${esc(e.ders)}`;
    const durum = x => x.t.ulke ? 'ülke geneli ortak yazılı' : sec(x) ? `${sec(x)}. senaryo${soru(x) ? ` · ${soru(x)} soru` : ''}` : 'senaryo henüz seçilmedi';
    const B = S.snBak || (S.snBak = {});   // K-1148: senaryo seçilmemişse öğrencinin baktığı senaryo (0 = ortalama)
    const kart = x => { const o = { ad: ad(x), anahtar: [h.yil, h.donem, h.no, sv, x.k].join('|'), renk: dersRenk(ad(x)) };
      if (x.t.ulke || sec(x)) return SEN.harita(x.t, sec(x), o);
      const n = +x.t.n || (x.t.top || []).length, b = Math.min(+B[x.k] || 0, n);
      o.etiket = b ? `${b}. senaryoya bakıyorsun · senaryo henüz seçilmedi` : 'Senaryo henüz seçilmedi'; o.etiketSinif = 'sn-uy-et';
      o.ek = `<div class="sn-uy"><b>Bu ne demek?</b>MEB bu sınav için ${n} senaryo hazırladı. Hangisinin sorulacağını zümre öğretmenlerin seçecek. Seçim yapılınca burası kendiliğinden güncellenir. Şimdilik ${b ? `${b}. senaryoyu` : 'bütün senaryoların ortalamasını'} görüyorsun; aşağıdan her birine ayrı ayrı bakabilirsin.</div>`
        + `<div class="sn-bak">${Array.from({ length: n + 1 }, (_, j) => `<button type="button" data-snbak="${esc(x.k)}:${j}" class="${j === b ? 'sec' : ''}">${j ? j + '. senaryo' : 'Ortalama'}</button>`).join('')}</div>`;
      return SEN.harita(x.t, b || null, o); };
    const ilk = L[0].e ? L[0] : null, dig = ilk ? L.slice(1) : L, A = S.hrAcik || (S.hrAcik = new Set());
    const kat = x => `<details class="sn-kat" data-hk="${esc(x.k)}"${A.has(x.k) ? ' open' : ''}><summary><div><b>${esc(ad(x))}</b><small>${x.e ? zaman(x.e) : x.son ? 'sınavı bitti' : 'takvimde tarihi yok'} · ${durum(x)}</small></div><i aria-hidden="true"><ok-r></ok-r></i></summary>${kart(x)}</details>`;
    el.innerHTML = (ilk ? `<div class="hafta">SIRADAKİ SINAV · ${zaman(ilk.e)}</div>${kart(ilk)}` : '')
      + (dig.length ? `<div class="hafta">${ilk ? 'DİĞER SINAVLAR' : 'DERSLER'}</div>${dig.map(kat).join('')}` : '')
      + '<div class="soluk kucuk" style="margin:4px 2px 14px">Öğretmenlerin seçtiği senaryoya göre hangi konudan kaç soru çıkacağı burada. Çalıştığın konuyu işaretle; ilerlemen bu cihazda saklanır.</div>';
    el.querySelectorAll('.sn-kat').forEach(d => d.ontoggle = () => { d.open ? A.add(d.dataset.hk) : A.delete(d.dataset.hk); });
    if (!el.dataset.bagli) { SEN.haritaBagla(el); el.dataset.bagli = '1';
      el.addEventListener('click', ev => { const b = ev.target.closest('[data-snbak]'); if (!b) return; ev.preventDefault();   // K-1148
        const [k, j] = b.dataset.snbak.split(':'); (S.snBak || (S.snBak = {}))[k] = +j; haritaCiz(); }); }
  }
  // K-682: Sınavlarım üç sekme: bu dönemin 1. sınavları · 2. sınavları · mazeret sınavları
  const egYil = (d = simdi()) => d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1;
  const buDonem = (d = simdi()) => d.getMonth() >= 7 || d.getMonth() === 0 ? '1' : '2';
  function tkSinif(tk) { const a = String((tk && tk.ad) || '').toLocaleLowerCase('tr'), d = a.match(/(\d)\.\s*dönem/), n = a.match(/dönem\s*(\d)\./), t0 = ((tk && tk.sinavlar) || []).map(x => x.tarih).sort()[0];
    if (!t0) return null; const dt = new Date(t0 + 'T12:00'), m = dt.getMonth();
    return [egYil(dt), d ? d[1] : (m >= 7 || m === 0 ? '1' : '2'), n ? n[1] : ((m >= 10 && dt.getDate() > 20) || m === 11 || m === 0 || (m >= 4 && m <= 5) ? '2' : '1')].join('|'); }
  document.addEventListener('click', ev => { const b = ev.target.closest('[data-snsek]'); if (!b) return; S.snSek = b.dataset.snsek; S.snElle = true; sinavCiz(); });
  document.addEventListener('click', ev => {   // K-1149: sınav bileti
    const m = ev.target.closest('[data-bsec]');
    if (m) { const kk = m.closest('#bugunKart'); if (!kk) return; const i = m.dataset.bsec;
      kk.querySelectorAll('[data-bk]').forEach(t => { t.hidden = t.dataset.bk !== i; if (!t.hidden) S.bilSec = t.dataset.bkey; });
      kk.querySelectorAll('[data-bsec]').forEach(t => { t.hidden = t.dataset.bsec === i; }); return; }
    const ac = ev.target.closest('.ob-sv');   // K-1150: açık bilete dokununca kapanır
    if (ac) { ac.hidden = true; const r0 = ac.previousElementSibling; if (r0) r0.classList.remove('bil-acik'); return; }
    const r = ev.target.closest('[data-svbil]'); if (!r || ev.target.closest('details, summary, a, button')) return;
    const t = r.nextElementSibling; if (!t || !t.classList.contains('ob-sv')) return;
    const acilacak = t.hidden;
    (r.parentElement || document).querySelectorAll('.ob-sv').forEach(o => { if (o !== t && !o.hidden) { o.hidden = true; const r1 = o.previousElementSibling; if (r1) r1.classList.remove('bil-acik'); } });   // K-1150: bir bilet açılınca diğeri kapanır
    t.hidden = !acilacak; r.classList.toggle('bil-acik', acilacak);
  });
  async function sinavlarYukle() {
    const T = new Map(); let d = null;
    try { const r = await sb.rpc('umal_ogrenci_sinavlar', { p_no: S.no, p_kod: S.kod }); if (!r.error && r.data && r.data.ok) d = r.data; } catch (e) {}
    if (d) { for (const [k, v] of Object.entries(d.takvimler || {})) { if (!v || !Array.isArray(v.sinavlar) || k === 'sinav_takvimi') continue; const p = k.split(':'); if (p.length === 4) T.set(p.slice(1).join('|'), v); }
      const c = (d.takvimler || {}).sinav_takvimi; if (c && Array.isArray(c.sinavlar)) { const k = tkSinif(c); if (k) T.set(k, c); }
      S.mz = { gelmedi: d.gelmedi || [], mazeret: d.mazeret || [], telafi: d.telafi || [] }; }
    else { S.mz = S.mz || null; }
    if (!S.snElle) S.snSek = null;   // kullanıcı sekme seçmediyse yeni bilgiye göre en uygun sekme
    if (S.takvim && Array.isArray(S.takvim.sinavlar)) { const k = tkSinif(S.takvim); if (k && !T.has(k)) T.set(k, S.takvim); }
    S.tkler = T;
  }
  function mazeretlerim() {   // [{tur:'mazeret'|'telafi', tarih, saat, yer, ad, asil}]
    const M = S.mz; if (!M) return []; const sv = S.sinif.split('-')[0], out = [];
    const gk = new Set(M.gelmedi.map(g => g.tarih + '|' + parseInt(g.ders, 10)));
    const asilAd = (t, n) => { const g0 = M.gelmedi.find(z => z.tarih === t && parseInt(z.ders, 10) === n); if (g0 && g0.ad) return g0.ad; for (const tk of (S.tkler || new Map()).values()) for (const x of tk.sinavlar || []) if (x.tarih === t && parseInt(x.ders, 10) === n) { const sb_ = (tk.subeler || []).find(y => y.tarih === x.tarih && y.ders === x.ders); return (sb_ && sb_.subeler && sb_.subeler[S.sinif]) || (x.siniflar || {})[sv] || ''; }
      return ''; };
    for (const m of M.mazeret) { if (!(m.ben || gk.has(m.asil))) continue; const [t, n] = String(m.asil || '').split('|');
      out.push({ tur: 'mazeret', tarih: m.tarih, saat: m.saat || '', yer: m.yer || '', ad: m.ders || asilAd(t, +n) || 'Mazeret sınavı', asil: t, not: m.not || '', ben: !!m.ben }); }
    // telafi programı: girmediğin dersin, şubenin satırı
    const kac = new Set(M.gelmedi.map(g => knDA(g.ad || asilAd(g.tarih, parseInt(g.ders, 10)))).filter(Boolean));
    if (kac.size) for (const P of M.telafi) for (const g of (P && P.gunler) || []) for (const sl of g.slot || []) for (const l of String(sl['s' + sv] || '').split('\n').filter(Boolean)) {
      const dad = l.replace(/\s*\([^)]*\)\s*$/, '').trim(), sb_ = (l.match(/\(([^)]*)\)\s*$/) || [])[1];
      if (sb_ && !sb_.split(/\s*,\s*/).some(z => z === S.sinif || z === S.sinif.split('-')[1])) continue;
      const k = knDA(dad); if (![...kac].some(x => x === k || x.includes(k) || k.includes(x))) continue;
      if (g.tarih && out.some(o => o.tarih === g.tarih && knDA(o.ad) === k)) continue;
      const [bs, bt] = (g.tarih ? zil(gunIdx(new Date(g.tarih + 'T12:00')), +sl.ders || +sl.no || 1) : null) || ['', ''];
      out.push({ tur: 'telafi', tarih: g.tarih, saat: bs ? `${+sl.ders || sl.no}. ders · ${bs.replace(':', '.')}–${bt.replace(':', '.')}` : '', yer: sl.yer || '', ad: dad, not: P.bilgi || '' }); }
    return out.filter(x => x.tarih).sort((a, b) => (a.tarih + a.saat).localeCompare(b.tarih + b.saat));
  }
  function telafiSubem() {   // K-690: okulun telafi programında öğrencinin şubesine düşen bütün sınavlar (herkese yayın)
    const M = S.mz; if (!M) return []; const sv = S.sinif.split('-')[0], out = [];
    const bugun_ = new Date(Date.now() - 21 * 864e5).toISOString().slice(0, 10);   // K-691: yalnız güncel program (son 3 haftadan sonrası)
    for (const P of (M.telafi || []).filter(P => ((P && P.gunler) || []).some(g => g.tarih && g.tarih >= bugun_))) for (const g of (P && P.gunler) || []) for (const sl of g.slot || []) for (const l of String(sl['s' + sv] || '').split('\n').filter(Boolean)) {
      const dad = l.replace(/\s*\([^)]*\)\s*$/, '').trim(), sb_ = (l.match(/\(([^)]*)\)\s*$/) || [])[1];
      if (sb_ && !sb_.split(/\s*,\s*/).some(z => z === S.sinif || z === S.sinif.split('-')[1])) continue;
      if (!g.tarih || !dad) continue;
      const [bs, bt] = zil(gunIdx(new Date(g.tarih + 'T12:00')), +sl.ders || +sl.no || 1) || [];
      out.push({ tarih: g.tarih, saat: bs ? `${+sl.ders || sl.no}. ders · ${bs.replace(':', '.')}–${bt.replace(':', '.')}` : `${+sl.ders || sl.no}. ders`, yer: sl.yer || '', ad: dad, sinav: sl.sinav || sl.ad || '' }); }
    const gor = new Set(); return out.filter(x => { const k = x.tarih + x.saat + x.ad; if (gor.has(k)) return false; gor.add(k); return true; }).sort((a, b) => (a.tarih + a.saat).localeCompare(b.tarih + b.saat));
  }
  function sinavCiz() {
    setTimeout(ddSinavCiz, 0);   // K-716
    const yil = egYil(), dn = buDonem(), T = S.tkler || (S.takvim && tkSinif(S.takvim) ? new Map([[tkSinif(S.takvim), S.takvim]]) : new Map()), tk1 = T.get(`${yil}|${dn}|1`), tk2 = T.get(`${yil}|${dn}|2`), MZ = mazeretlerim();
    if (!S.snSek) { const k1 = tk1 ? sinavlarim(tk1) : [], k2 = tk2 ? sinavlarim(tk2) : []; S.snSek = MZ.some(x => x.tarih >= iso(simdi())) ? 'm' : k1.some(x => !bitti(x)) ? '1' : k2.length ? '2' : (window.UmalSenaryo && window.UmalSenaryo.hedef().no === '2' ? '2' : '1'); }
    const sek = S.snSek, sekB = `<div class="sn-sekme">${[['1', `1. Sınavlar`], ['2', `2. Sınavlar`], ['m', 'Mazeret'], ['s', 'Senaryolar']].map(([k, a]) => `<button class="${sek === k ? 'secili' : ''}" data-snsek="${k}">${a}${k === 'm' && MZ.filter(x => x.tarih >= iso(simdi())).length ? ` <i>${MZ.filter(x => x.tarih >= iso(simdi())).length}</i>` : ''}</button>`).join('')}</div>`;
    $('#snHarita').classList.toggle('gizli', sek !== 's');   // K-1146: senaryolar yalnız kendi sekmesinde
    if (sek === 's') { $('#sinavAlt').textContent = S.sinif + ' · ortak yazılı senaryoları · konu ve soru dağılımı'; $('#snSekme').innerHTML = sekB; $('#sinavListe').innerHTML = ''; haritaCiz(); return; }
    if (sek === 'm') {
      $('#sinavAlt').textContent = S.sinif + ' · girmediğin sınavlar ve mazeret / telafi sınavların';
      const bugun = iso(simdi()), gel = (S.mz && S.mz.gelmedi) || [];
      $('#snSekme').innerHTML = sekB; $('#sinavListe').innerHTML = (S.mz === undefined ? '<div class="kart soluk">Yükleniyor…</div>' : S.mz === null ? '<div class="kart soluk">Mazeret bilgisi şu an okunamadı. Biraz sonra yeniden dene.</div>'
        : (MZ.length ? MZ.map(x => { const d = new Date(x.tarih + 'T12:00'), bt = x.tarih < bugun, gk = Math.round((d - new Date(bugun + 'T12:00')) / 864e5);
          return `<div class="sv ${bt ? 'bitti' : ''}"><div class="t"><b>${d.getDate()}</b><span>${AYK[d.getMonth()]}</span></div><div><h3>${esc(x.ad)}</h3><div class="s">${GUN[gunIdx(d)]}${x.saat ? ' · ' + esc(x.saat) : ''}</div>
            <div class="n" style="color:#ffb867">${x.tur === 'telafi' ? 'Telafi sınavı' : 'Mazeret sınavı'}${x.ben ? ' · idare senin için tanımladı' : x.asil ? ' · asıl sınava girmedin (' + esc(new Date(x.asil + 'T12:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })) + ')' : ''}</div>
            ${x.yer ? `<div class="y">${svg('yer', '#ffb867')} Yer: ${esc(x.yer)}</div>` : ''}${x.not ? `<div class="n">${esc(x.not)}</div>` : ''}</div><span class="rozet">${bt ? 'bitti' : gk === 0 ? 'bugün' : gk === 1 ? 'yarın' : gk + ' gün kaldı'}</span></div>`; }).join('')
          : `<div class="kart"><b>Mazeret sınavın yok.</b><div class="soluk kucuk" style="margin-top:4px">${gel.length ? 'Girmediğin sınav için mazeret takvimi henüz hazırlanmadı; idare açıklayınca burada görünür.' : 'Bütün sınavlara girmiş görünüyorsun. Bir sınava giremezsen mazeret sınavın burada görünür.'}</div></div>`)
        + (() => { const TP = telafiSubem(); if (!TP.length) return ''; const ben = new Set(MZ.filter(x => x.tur === 'telafi').map(x => x.tarih + '|' + knDA(x.ad)));
            return `<div class="hafta">ŞUBENİN TELAFİ SINAV PROGRAMI</div><div class="soluk kucuk" style="margin:-2px 0 8px">Telafi sınavına yalnız girmediğin sınavların dersinden girersin.</div>` + TP.map(x => { const d = new Date(x.tarih + 'T12:00'), bt = x.tarih < bugun, sen = ben.has(x.tarih + '|' + knDA(x.ad));
              return `<div class="sv ${bt ? 'bitti' : ''}" style="${sen ? '' : 'opacity:.82'}"><div class="t"><b>${d.getDate()}</b><span>${AYK[d.getMonth()]}</span></div><div><h3>${esc(x.ad)}</h3><div class="s">${GUN[gunIdx(d)]}${x.saat ? ' · ' + esc(x.saat) : ''}</div>${x.yer ? `<div class="y">${svg('yer', '#ffb867')} Yer: ${esc(x.yer)}</div>` : ''}${sen ? '<div class="n" style="color:#ffb867">Bu sınava girmen gerekiyor</div>' : ''}</div>${sen ? '<span class="rozet">senin</span>' : ''}</div>`; }).join(''); })()
        + (gel.length ? `<div class="hafta">GİRMEDİĞİN SINAVLAR</div>${gel.slice().sort((a, b) => String(a.tarih).localeCompare(String(b.tarih))).map(g => `<div class="sn-gel"><b>${esc(new Date(g.tarih + 'T12:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }))}</b><span>${esc(g.ad || '')}</span><small>${esc(/ders/i.test(String(g.ders)) ? g.ders : parseInt(g.ders, 10) + '. ders')}</small></div>`).join('')}<div class="soluk kucuk" style="margin-top:6px">Raporun ya da mazeretin varsa okul idaresine bildir.</div>` : ''));
      return;
    }
    const tkS = sek === '1' ? tk1 : tk2;
    if (!tkS) { $('#sinavAlt').textContent = S.sinif + ` · ${dn}. dönem ${sek}. ortak yazılı sınavları`; $('#snSekme').innerHTML = sekB + `<div class="kart" style="margin-bottom:12px"><b>Sınav takvimi henüz hazırlanmadı.</b><div class="soluk kucuk" style="margin-top:4px">${dn}. dönem ${sek}. yazılıların takvimi açıklanınca tarih, saat ve sınav yerin burada görünür.</div></div>`; $('#sinavListe').innerHTML = ''; return; }
    const SV = sinavlarim(tkS), b = iso(simdi()), d0 = simdi(); d0.setHours(0, 0, 0, 0);
    const hs = new Date(d0); hs.setDate(hs.getDate() - gunIdx(hs));   // bu haftanın pazartesisi
    const hafta = x => { const f = Math.floor((x.d - hs) / (7 * 864e5)); return f < 0 ? 'GEÇEN HAFTALAR' : f === 0 ? 'BU HAFTA' : f === 1 ? 'GELECEK HAFTA' : 'İLERİDE'; };
    $('#sinavAlt').textContent = S.sinif + ' · ' + (tkS.ad || 'Ortak yazılı sınavlar') + ' · saatler okulun zil çizelgesinden';
    let son = '', ilkYakin = true;
    $('#snSekme').innerHTML = sekB;
    $('#sinavListe').innerHTML = (SV.length ? SV.map(x => {
      const bt = bitti(x), h = hafta(x), gk = Math.round((new Date(x.tarih + 'T12:00:00') - new Date(b + 'T12:00:00')) / 864e5);
      const yakin = !bt && ilkYakin; if (yakin) ilkYakin = false;
      const roz = bt ? 'bitti' : gk === 0 ? 'bugün' : gk === 1 ? 'yarın' : gk + ' gün kaldı';
      const bas_ = h !== son ? `<div class="hafta">${h}</div>` : ''; son = h;
      return `${bas_}<div class="sv ${bt ? 'bitti' : ''} ${yakin ? 'yakin' : ''}" data-svbil="1"><div class="t"><b>${x.d.getDate()}</b><span>${AYK[x.d.getMonth()]}</span></div><div><h3>${esc(x.ad)}</h3><div class="s">${GUN[gunIdx(x.d)]} · ${esc(x.ders)} · ${x.bas.replace(':', '.')} – ${x.bit.replace(':', '.')}</div>${x.senaryo ? `<div class="n" style="color:var(--neonacik)">${esc(x.senaryo)}</div>` : ''}
        ${x.yer ? `<div class="y">${svg('yer', '#ffb867')} Sınav yerin: Salon ${esc(x.yer.salon)} · Sıra ${esc(x.yer.sira)}</div>` : (!bt ? (x.sinifta ? '<div class="n">Bu sınav kendi sınıfında yapılır.</div>' : '<div class="n">Sınav yerin kelebek planı yayınlanınca burada görünür.</div>') : '')}${(k_ => k_ ? `<details class="sv-konu" ${yakin ? 'open' : ''}><summary>Sınav konuları</summary><ul>${k_.split(/\n+/).map(l => l.trim()).filter(Boolean).map(l => `<li>${esc(l.replace(/^[-•*]\s*/, ''))}</li>`).join('')}</ul></details>` : '')(konuBul(x))}<div class="ob-ip">Biletini görmek için dokun <ok-r class=t></ok-r></div></div><span class="rozet">${roz}</span></div><div class="ob-sv" hidden>${sinavBileti(x)}</div>`;
    }).join('') : '<div class="kart soluk">Bu takvimde sınıfının sınavı yok.</div>');
  }
  let PGUN = null;
  // K-842: ders olmayan gün / tatil için sıcak kart (animasyon yok)
  let OTATIL = null; (async () => { try { const { data } = await sb.rpc('umal_okul_tatil_durum'); if (data && data.ok) { OTATIL = data; if (!$('#programListe') || !$('#programListe').querySelector('.gb-kart')) return; programCiz(); } } catch (e) {} })();
  function ogrBosKart() {
    const t = OTATIL && OTATIL.tatil && PGUN === gunIdx(simdi()) ? OTATIL.tatil : null, tohum = new Date().getDate();
    const L = t ? ['Tatil! Kitap da olur, uyku da olur, ikisi birden de olur.', 'Okul seni özledi ama dinlenmen daha önemli. İyi tatiller!', 'Tahtalar uyuyor, Atlas nöbette. Keyfine bak.']
      : ['Bugün ders yok. Biraz dinlen, biraz oku, çokça gül.', 'Ders yok ama hayaller açık. Güzel bir gün geçir.', 'Bugün tebeşir tozu yok. Kendine iyi bak.'];
    return `<div class="kart gb-kart"><img class="gb-atlas" src="../atlas-mutlu.jpg" alt="" width="54" height="54" loading="lazy"><div class="gb-m"><b>${esc(t ? t.ad : 'Bugün ders yok')}</b><p>${esc(L[tohum % L.length])}</p></div></div>`;
  }
  function programCiz() {
    const s = simdi(), bg = gunIdx(s); if (PGUN == null) PGUN = bg > 4 ? 0 : bg;
    $('#gunSec').innerHTML = GUN.slice(0, 5).map((g, i) => `<button class="${i === PGUN ? 'secili' : ''} ${i === bg ? 'bugun_' : ''}" data-g="${i}">${['Pzt', 'Sal', 'Çar', 'Per', 'Cum'][i]}${i === bg ? ' •' : ''}</button>`).join('');
    $('#gunSec').onclick = ev => { const b = ev.target.closest('[data-g]'); if (b) { PGUN = +b.dataset.g; programCiz(); } };
    const t = s.getHours() * 60 + s.getMinutes(), bu = PGUN === bg; let sira = false;
    const TS = prOdevTeslim(s, bg);   // 19 Aralık 2026: o gün teslimi olan ödevler, dersin o günkü ilk saatinde
    const ust_ = TS.yok.length ? `<div class="pr-odev-ust">${TS.yok.map(prOdevEt).join('')}</div>` : '';
    $('#programListe').innerHTML = ust_ + [1, 2, 3, 4, 5, 6, 7, 8].map(n => {
      const c = (S.program || {})[PGUN + '-' + n]; if (!c || !c.ders) return '';
      const [a, b] = zil(PGUN, n); let d = bu ? (t >= dk(b) ? 'bit' : t >= dk(a) ? 'sr' : '') : '';
      if (bu && !d && !sira && t < dk(a)) { d = 'sr'; sira = true; } else if (d === 'sr') sira = true;
      return `<div class="ps ${d}" style="--r:${dersRenk(c.ders)}"><div class="no">${n}. Ders<small>${a.replace(':', '.')} – ${b.replace(':', '.')}</small></div><div><b>${esc(c.ders)}</b><span>${esc((c.ogretmen || []).map(hoca).join(', '))}</span>${(TS.saat[n] || []).map(prOdevEt).join('')}</div></div>`;
    }).join('') || (ust_ || ogrBosKart());
  }
  // 19 Aralık 2026: ders programında ödev teslimi — ödevler girişte zaten yüklenir (OD.L), ek istek yok.
  // Seçili günün tarihi (hafta sonunda gelecek hafta) = teslim günü olan ödev, ders adı eşleşen ilk saatin kartında; o gün o ders yoksa listenin üstünde.
  const prDa = a => String(a || '').normalize('NFC').toLocaleLowerCase('tr').replace(/\u0307/g, '').replace(/^seçmeli\s+/, 's. ').replace(/^s\s*\.\s*/, 's. ').replace(/\s+/g, ' ').trim();
  const prDaKisa = a => prDa(a).replace(/^s\. /, '');
  function prOdevTeslim(s, bg) {
    const R = { saat: {}, yok: [] }; if (!OD.L || !OD.L.length) return R;
    const g = new Date(s.getFullYear(), s.getMonth(), s.getDate() - bg + (bg > 4 ? 7 : 0) + PGUN), tar = iso(g);
    const T = OD.L.filter(o => o.teslim === tar); if (!T.length) return R;
    const D = [1, 2, 3, 4, 5, 6, 7, 8].map(n => [n, (S.program || {})[PGUN + '-' + n]]).filter(([, c]) => c && c.ders).map(([n, c]) => [n, String(c.ders).split(/\s*\/\s*/), c]);
    const hk = a => prDa(String(a || '').replace(/\s+\d+$/, ''));   // 19 Aralık 2026: dersi boş ödev, veren öğretmenin o günkü ilk dersine
    T.forEach(o => { const k = prDa(o.ders), kk = prDaKisa(o.ders);
      const h = k ? (D.find(([, L]) => L.some(x => prDa(x) === k)) || D.find(([, L]) => L.some(x => prDaKisa(x) === kk))) : (o.ogretmen && D.find(([, , c]) => (c.ogretmen || []).some(x => hk(x) === hk(o.ogretmen))));
      if (h) (R.saat[h[0]] = R.saat[h[0]] || []).push(o); else R.yok.push(o); });
    return R;
  }
  function prOdevEt(o) {
    const n = (o.gunler || []).length, bitti = n > 0 && (o.gunler || []).every(g => (o.yapilan || []).includes(g.t));
    const kay = odKayAd(o), ne = o.miktar ? `${o.miktar} ${o.birim || ''}`.trim() : String(o.metin || '').slice(0, 40);
    const yaz = bitti ? 'Ödev teslimi · bitti' : ['Ödev teslimi', kay, ne].filter(Boolean).join(' · ');
    return `<em class="pr-odev${bitti ? ' bitti' : ''}" title="${esc(o.metin || '')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2 2 0 0 1 6 4h5v15H6a2 2 0 0 0-2 1.5z"/><path d="M20 5.5A2 2 0 0 0 18 4h-5v15h5a2 2 0 0 1 2 1.5z"/></svg><span>${esc(yaz)}</span></em>`;
  }

  // 19 Aralık 2026: tarih kutularında panelle aynı aylık takvim (bicim.js dokununca bunu açar)
  function ayTakvimi(el, deger, sec, isaret) {
    document.querySelectorAll('.ay-tk').forEach(z => z.remove());
    const kok = document.createElement('div'); kok.className = 'ay-tk'; document.body.appendChild(kok);
    const g = deger ? new Date(deger + 'T12:00:00') : new Date(); let ay = new Date(g.getFullYear(), g.getMonth(), 1, 12);
    const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, bug = iso(new Date());
    const yerles = () => { const r = el.getBoundingClientRect(), w = kok.offsetWidth, h = kok.offsetHeight; let x = r.left + scrollX, y = r.bottom + scrollY + 6;
      if (x + w > scrollX + innerWidth - 8) x = scrollX + innerWidth - w - 8; if (r.bottom + h + 6 > innerHeight && r.top - h - 6 > 0) y = r.top + scrollY - h - 6; kok.style.left = Math.max(8, x) + 'px'; kok.style.top = y + 'px'; };
    const ciz = () => { const ilk = (ay.getDay() + 6) % 7, gs = new Date(ay.getFullYear(), ay.getMonth() + 1, 0).getDate(), H = [];
      for (let i = 0; i < ilk; i++) H.push('<span></span>');
      for (let n = 1; n <= gs; n++) { const d = new Date(ay.getFullYear(), ay.getMonth(), n, 12), t = iso(d), hs = d.getDay() === 0 || d.getDay() === 6, m = isaret && isaret.get(t);
        H.push(`<button data-ayg="${t}" class="${t === deger ? 'secili' : ''}${t === bug ? ' bugun' : ''}${hs ? ' hs' : ''}${m ? ' var' : ''}" title="${esc(d.toLocaleDateString(tr, { day: 'numeric', month: 'long', weekday: 'long' }))}${m ? ' · ' + esc(m) : ''}">${n}</button>`); }
      kok.innerHTML = `<div class="ay-bas"><button data-ayk="-1" aria-label="Önceki ay"><ok-s></ok-s></button><b>${esc(ay.toLocaleDateString(tr, { month: 'long', year: 'numeric' }))}</b><button data-ayk="1" aria-label="Sonraki ay"><ok-r></ok-r></button></div>
        <div class="ay-gunler">${['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map(z => `<span>${z}</span>`).join('')}</div><div class="ay-izgara">${H.join('')}</div>
        <div class="ay-alt">${isaret && isaret.size ? '<span><i></i>Sınav olan gün</span>' : '<span></span>'}<button data-ayg="${bug}" class="bag">Bugün</button></div>`; yerles(); };
    const dis = ev => { if (!kok.contains(ev.target) && ev.target !== el && !el.contains(ev.target)) kapat(); }, tus = ev => { if (ev.key === 'Escape') kapat(); };
    const kapat = () => { kok.remove(); document.removeEventListener('mousedown', dis, true); document.removeEventListener('keydown', tus, true); };
    kok.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; ev.stopPropagation();
      if (b.dataset.ayk) { ay = new Date(ay.getFullYear(), ay.getMonth() + +b.dataset.ayk, 1, 12); ciz(); return; }
      if (b.dataset.ayg) { kapat(); sec(b.dataset.ayg); } };
    setTimeout(() => { document.addEventListener('mousedown', dis, true); document.addEventListener('keydown', tus, true); }, 0);
    ciz();
  }
  if (!window.UmalAyTakvimi) window.UmalAyTakvimi = ayTakvimi;

  // ---- K-543: rehberlik servisine mektup
  const KONULAR = ['Yalnız hissediyorum', 'Üzgünüm', 'Arkadaşlık', 'Aile', 'Dersler', 'Başka bir şey'];
  const MK = { konu: new Set(), gorusme: false };
  const mkCiz = () => {
    $('#mkKonu').innerHTML = KONULAR.map(k => `<button type="button" class="${MK.konu.has(k) ? 'secili' : ''}" data-k="${esc(k)}">${esc(k)}</button>`).join('');
    $('#mkGorusme').classList.toggle('secili', MK.gorusme);
  };
  const mkSifirla = () => { MK.konu.clear(); MK.gorusme = false; $('#mkMetin').value = ''; $('#mkBilgi').textContent = ''; $('#mkGecmis').innerHTML = ''; $('#mkGecmisKart').classList.add('gizli'); mkCiz(); };
  const gecmisCiz = L => {
    $('#mkGecmisKart').classList.toggle('gizli', !(L && L.length));
    $('#mkGecmis').innerHTML = (L || []).map(m => `<div><span>${esc(new Date(m.zaman).toLocaleDateString(tr, { day: 'numeric', month: 'long' }))}${(m.konular || []).length ? ' · ' + esc(m.konular.join(', ')) : ''}</span><span class="${m.okundu ? 'ok' : 'bk'}">${m.okundu ? '✓ Okundu' : 'Gönderildi'}</span></div>`).join('');
  };
  async function mektuplarYukle() {
    let data = null; try { ({ data } = await sb.rpc('umal_ogrenci_mektuplarim', { p_no: S.no, p_kod: S.kod })); } catch (e) {}
    if (data && data.ok) gecmisCiz(data.mektuplar);
  }
  $('#mkKonu').onclick = ev => { const b = ev.target.closest('[data-k]'); if (!b) return; MK.konu.has(b.dataset.k) ? MK.konu.delete(b.dataset.k) : MK.konu.add(b.dataset.k); mkCiz(); };
  $('#mkGorusme').onclick = () => { MK.gorusme = !MK.gorusme; mkCiz(); };
  $('#mkGonder').onclick = async () => {
    const metin = $('#mkMetin').value.trim(), bilgi = $('#mkBilgi'); bilgi.classList.remove('hata');
    if (metin.length < 2) { bilgi.textContent = 'Mektubunu yaz.'; bilgi.classList.add('hata'); return; }
    $('#mkGonder').disabled = true; bilgi.textContent = 'Gönderiliyor…';
    const { data, error } = await sb.rpc('umal_ogrenci_mektup_gonder', { p_no: S.no, p_kod: S.kod, p_metin: metin, p_konular: [...MK.konu], p_gorusme: MK.gorusme });
    $('#mkGonder').disabled = false;
    if (error || !data) { bilgi.textContent = 'Gönderilemedi, internet bağlantını kontrol edip yeniden dene. Mektubun bu sayfada duruyor.'; bilgi.classList.add('hata'); return; }
    if (!data.ok) { bilgi.textContent = data.hata || 'Gönderilemedi.'; bilgi.classList.add('hata'); return; }
    MK.konu.clear(); MK.gorusme = false; $('#mkMetin').value = ''; mkCiz(); gecmisCiz(data.mektuplar);
    bilgi.textContent = '✓ Mektubun rehberlik servisine ulaştı. Okununca burada "Okundu" yazar.';
  };
  mkCiz();

  // ---- 13 Aralık 2026: Atlas'a yorum yaz. Öğrenci okul hakkında yorum yazar (en çok 240 karakter); adının nasıl görüneceğini ve kitaplarda
  // yer alıp alamayacağını seçer. Yorum, Okul Paneli > Öğrenci Yorumları'nda onaylanınca teneffüste sınıf tahtalarında görünür.
  // Ana sayfa kartı yorumların toplandığı hafta boyunca (18 Aralık Cuma gününün sonuna kadar) en üstte durur.
  const YR = { bicim: 'bas_harf', kitap: false, L: null, bitis: new Date('2099-01-01T00:00:00+03:00') };
  const yrAcik = () => !!S.kod && S.sinif !== 'ÖZEL' && simdi() < YR.bitis;
  const yrBaslik = t => String(t || '').trim().split(/\s+/).filter(Boolean).map(w => w.charAt(0).toLocaleUpperCase('tr') + w.slice(1).toLocaleLowerCase('tr')).join(' ');
  const yrAdlar = () => { const p = String(S.ad || '').trim().split(/\s+/).filter(Boolean), tam = yrBaslik(S.ad);
    const bas = p.length > 1 ? yrBaslik(p.slice(0, -1).join(' ')) + ' ' + p[p.length - 1].charAt(0).toLocaleUpperCase('tr') + '.' : tam;
    return [['bas_harf', bas || 'Adın', 'Ad ve soyadın baş harfi'], ['tam', tam || 'Adın', 'Tam ad'], ['isimsiz', 'İsimsiz', 'Yalnız sınıfın görünür']]; };
  function yrAnaCiz() { try { yrAnaCiz_(); } catch (e) {} }   // anaCiz bu bölüm yüklenmeden çağrılırsa ana sayfa bozulmasın
  function yrAnaCiz_() {
    const k = $('#yorumAnaKart'); if (!k) return;
    const h = yrAcik() ? `<div class="yr-sira"><button type="button" class="kart yr-ana yr-k" data-yr>${yeniGoster('yorum') ? '<span class="yr-yeni" data-yenietk="yorum">YENİ</span>' : '<span class="yr-yeni" style="visibility:hidden" aria-hidden="true">YENİ</span>'}<b>Atlas'a yorum yaz</b><small>Tahtalarda görünür</small></button><button type="button" class="kart yr-k yr-od" data-yrodev><i class="ik" style="--c:#22e8ff">${svg('odev')}</i><b>Ödevlerim</b><small>${esc(odOzet())}</small></button></div>` : '';
    if (k.dataset.h !== h) { k.dataset.h = h; k.innerHTML = h; yeniIzle(k); }   // 28 Aralık 2026: YENİ etiketi görülünce sonraki açılışta çıkmaz (ana sayfa kutularıyla aynı yol)
  }
  // 28 Aralık 2026 (Ahmet): Uygulamayı eleştir — var olan Öneri bildir ekranı, tür 'Öneri' seçili açılır (yalnız kurucu okur)
  const EL_IK = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9.5L4 20z"/><path d="M8.5 9.5h7M8.5 12.5h4"/></svg>';
  $('#ofisAnaKart').addEventListener('click', ev => { if (ev.target.closest('[data-elestir]')) { BD.tur = 'oneri'; BD.bolum = 'Genel'; bdAc('yeni'); } });
  $('#yorumAnaKart').onclick = ev => { if (ev.target.closest('[data-yr]')) { yeniGorduYaz('yorum'); yeniBu().delete('yorum'); const ye = ev.currentTarget.querySelector('[data-yenietk="yorum"]'); if (ye) { ye.style.visibility = 'hidden'; ye.removeAttribute('data-yenietk'); } yrAc(); } else if (ev.target.closest('[data-yrodev]')) odAc(); };
  const yrCiz = () => {
    $('#yrAd').innerHTML = yrAdlar().map(([b, ad, alt]) => `<button type="button" class="yr-sec${YR.bicim === b ? ' secili' : ''}" data-b="${b}"><i></i><b>${esc(ad)}</b><span>${esc(alt)}</span></button>`).join('');
    $('#yrKitap').classList.toggle('secili', YR.kitap);
    $('#yrSay').textContent = $('#yrMetin').value.length + ' / 240';
  };
  const yrGecmisCiz = L => {
    YR.L = L || []; $('#yrGecmisKart').classList.toggle('gizli', !YR.L.length);
    const D = { yayinda: ['Yayında', 'ok'], bekliyor: ['Onay bekliyor', 'bk'], gizli: ['Yayınlanmadı', 'gz'] };
    $('#yrGecmis').innerHTML = YR.L.map(y => { const d = D[y.durum] || D.bekliyor;
      return `<div class="yr-g"><div class="yr-g-ust"><span>${esc(new Date(y.zaman).toLocaleDateString(tr, { day: 'numeric', month: 'long' }))} · ${esc(y.gorunen || '')}</span><b class="${d[1]}">${d[0]}</b></div><p>${esc(y.metin)}</p>${y.cevap ? `<div class="yr-cvp"><b>Atlas Yönetimi</b>${esc(y.cevap)}</div>` : ''}</div>`; }).join('');
  };
  async function yrYukle() {
    let data = null; try { ({ data } = await sb.rpc('umal_ogrenci_yorumlarim', { p_no: S.no, p_kod: S.kod })); } catch (e) {}
    if (data && data.ok) yrGecmisCiz(data.yorumlar);
  }
  function yrAc() { $('#yrBilgi').textContent = ''; $('#yrBilgi').classList.remove('hata'); yrCiz(); goster('s-yorum'); window.scrollTo(0, 0); yrYukle(); }
  $('#yrMetin').addEventListener('input', () => { $('#yrSay').textContent = $('#yrMetin').value.length + ' / 240'; });
  $('#yrAd').onclick = ev => { const b = ev.target.closest('[data-b]'); if (!b) return; YR.bicim = b.dataset.b; yrCiz(); };
  $('#yrKitap').onclick = () => { YR.kitap = !YR.kitap; yrCiz(); };
  $('#yrGonder').onclick = async () => {
    const metin = $('#yrMetin').value.trim(), bilgi = $('#yrBilgi'); bilgi.classList.remove('hata');
    if (metin.length < 2) { bilgi.textContent = 'Yorumunu yaz.'; bilgi.classList.add('hata'); return; }
    $('#yrGonder').disabled = true; bilgi.textContent = 'Gönderiliyor…';
    let data = null, error = null; try { ({ data, error } = await sb.rpc('umal_ogrenci_yorum_gonder', { p_no: S.no, p_kod: S.kod, p_metin: metin, p_ad_bicim: YR.bicim, p_kitap: YR.kitap })); } catch (e) { error = e; }
    $('#yrGonder').disabled = false;
    if (error || !data) { bilgi.textContent = 'Gönderilemedi, internet bağlantını kontrol edip yeniden dene. Yorumun bu sayfada duruyor.'; bilgi.classList.add('hata'); return; }
    if (!data.ok) { bilgi.textContent = data.hata || 'Gönderilemedi.'; bilgi.classList.add('hata'); return; }
    $('#yrMetin').value = ''; YR.kitap = false; yrCiz(); yrGecmisCiz(data.yorumlar);
    bilgi.textContent = '✓ Yorumun gönderildi. Öğretmen onaylayınca burada "Yayında" yazar.';
  };
  yrAnaCiz();

  // ---- K-550: açılış karşılaması (saate + Ümraniye havasına göre), sonra kendiliğinden kapanır
  const ozel = () => S.sinif === 'ÖZEL';   // K-591: okul dışı özel ders öğrencisi
  const RHAD = () => ozel() ? 'Öğretmen' : 'Rehberlik';
  function ustBilgi() {
    const g = !!S.kod; $('#cikisUst').classList.toggle('gizli', !g); if ($('#yenileUst')) $('#yenileUst').classList.toggle('gizli', !g); if ($('#ayarUst')) $('#ayarUst').classList.toggle('gizli', !g); sesDugme();
    document.body.classList.toggle('ozel', g && ozel()); if (!ustBilgi.t) ustBilgi.t = document.title; document.title = g && ozel() ? baslik(S.ad) + ' · Çalışma planı' : ustBilgi.t;   // K-598: özel ders öğrencisi — okul adı/logosu yok, yalnız adı
    const ob = $('.ust b'); if (g && ozel()) { ob.classList.remove('aa-ad'); ob.removeAttribute('data-aa-hedef'); ob.textContent = baslik(S.ad); } else if (!ob.classList.contains('aa-ad')) { ob.classList.add('aa-ad'); ob.setAttribute('data-aa-hedef', ''); ob.innerHTML = '<span class="k1">A</span><span class="k2">t</span><span class="k3">l</span><span class="k4">a</span><span class="k5">s</span>'; }   // K-622 · K-1300: okul adı yerine altın Atlas
    $('#ustAlt').textContent = g ? (ozel() ? 'Haftalık çalışma planın' : baslik(S.ad) + ' · ' + S.sinif) : 'Öğrenci';
  }
  const HI = {
    gunes: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/>',
    ay: '<path d="M19.5 14.2A7.8 7.8 0 1 1 9.8 4.5a6.2 6.2 0 0 0 9.7 9.7Z"/><path d="M17 3.5v2.6M15.7 4.8h2.6"/>',
    bulut: '<path d="M7 18.5h10.2a4 4 0 0 0 .6-7.95A5.6 5.6 0 0 0 7 9.6a4.45 4.45 0 0 0 0 8.9Z"/>',
    parcali: '<circle cx="8.5" cy="8" r="3"/><path d="M8.5 2.5v1.3M3 8h1.3M4.6 4.1l.9.9M12.4 4.1l-.9.9"/><path d="M9 19.5h8.5a3.4 3.4 0 0 0 .5-6.75 4.7 4.7 0 0 0-9 .8 3 3 0 0 0 0 5.95Z"/>',
    yagmur: '<path d="M7 14.5h10.2a4 4 0 0 0 .6-7.95A5.6 5.6 0 0 0 7 5.6a4.45 4.45 0 0 0 0 8.9Z"/><path d="M8 17.5l-1 2.5M12 17.5l-1 2.5M16 17.5l-1 2.5"/>',
    kar: '<path d="M7 13.5h10.2a4 4 0 0 0 .6-7.95A5.6 5.6 0 0 0 7 4.6a4.45 4.45 0 0 0 0 8.9Z"/><path d="M8 17v4M6.3 18l3.4 2M6.3 20l3.4-2M16 17v4M14.3 18l3.4 2M14.3 20l3.4-2"/>',
    sis: '<path d="M7 11.5h10.2a4 4 0 0 0 .6-7.6A5.6 5.6 0 0 0 7 3.9"/><path d="M3.5 15h17M5.5 18.5h13M8 22h8"/>',
    simsek: '<path d="M7 14.5h10.2a4 4 0 0 0 .6-7.95A5.6 5.6 0 0 0 7 5.6a4.45 4.45 0 0 0 0 8.9Z"/><path d="m12.5 13-2.5 4.5h3.5L11 22"/>' };
  const SOZ = {
    gunes: ['Hava güneşli {ad}. Bugün tek bulutlu şey, sıradaki sınavın konuları olabilir.', 'Güneş açtı! D vitamini bedava, bilgi de öyle: derse gir, topla.', 'Hava o kadar güzel ki teneffüs zili bile daha neşeli çalacak.', 'Güneş gözlüğü serbest, ama tahtaya bakarken çıkarman rica olunur.', 'Bugün hava açık, kafan da öyle olsun {ad}.'],
    ay: ['Gökyüzü açık, yıldızlar çıkmış. Çalışma masan da senin küçük uzay üssün.', 'Bu saatte ay bile ders çalışıyor, sen biraz da uyu {ad}.', 'Hava açık, gece sakin. Yarın için çantanı şimdiden hazırla.'],
    parcali: ['Parçalı bulutlu: biraz güneş, biraz gölge. Tıpkı Pazartesi sabahı gibi.', 'Bulutlar geldi gitti, sen yerinde kal {ad}.', 'Hava kararsız; sen kararlı ol.'],
    bulut: ['Hava kapalı {ad}. Ama sınıfın ışıkları açık, sorun yok.', 'Gökyüzü gri; defterini renkli kalemlerle süsleme günü.', 'Güneş bugün izinli. Senin izin yok ama :)'],
    yagmur: ['Yağmur yağıyor {ad}. Şemsiyeni unuttuysan bugün saçların doğal dalgalı olacak.', 'Su birikintilerine atlama yarışması teneffüste değil, eve dönerken.', 'Yağmurlu hava ders çalışmak için birebirdir. Söylemesi bizden.', 'Islak ayakkabıyla girme, sınıf paspası sana minnettar kalacak.'],
    kar: ['Kar yağıyor {ad}! Kartopu savaşı teneffüse kadar bekleyebilir.', 'Okul tatil mi? Hayır. Ama kardan adam yapma hakkın saklı.', 'Kar tanelerinin hepsi farklıymış; senin cevapların da özgün olsun.', 'Sıkı giyin, kaygan zemine dikkat. Düşersen de kalkıp derse yetiş.'],
    sis: ['Sis var {ad}. Okulu bulamazsan sesimizi takip et, zil sesini.', 'Görüş mesafesi kısa, hedeflerin uzak olsun.', 'Sisli hava, Sherlock havası. Bugün bir problemi çöz.'],
    simsek: ['Gök gürültülü fırtına var. Elektrik sende, enerji dolu bir gün olsun.', 'Şimşek çakıyor; fikirlerin de öyle çaksın {ad}.'],
    ayaz: ['Hava {derece}°C {ad}. Atkını tak, matematik zaten yeterince soğuk.', 'Ayaz var! Sıcak bir çay ve sıcak bir sınıf seni bekliyor.', 'Burnun kızardıysa sebebi soğuk, heyecan değil.'],
    sicak: ['Hava {derece}°C. Su şişeni doldur, beynin de susuz kalmasın.', 'Sıcak bir gün {ad}. Gölgede ders, güneşte teneffüs.'] };
  const havaTur = (k, gun) => k === 0 ? (gun ? 'gunes' : 'ay') : k <= 2 ? (gun ? 'parcali' : 'ay') : k === 3 ? 'bulut' : k === 45 || k === 48 ? 'sis'
    : (k >= 71 && k <= 77) || k === 85 || k === 86 ? 'kar' : k >= 95 ? 'simsek' : (k >= 51 && k <= 67) || (k >= 80 && k <= 82) ? 'yagmur' : 'bulut';
  const HAD = { gunes: 'Güneşli', ay: 'Açık', parcali: 'Parçalı bulutlu', bulut: 'Kapalı', yagmur: 'Yağmurlu', kar: 'Karlı', sis: 'Sisli', simsek: 'Fırtınalı' };
  const RENKS = { gunes: ['#1d3c66', 'rgba(255,209,102,.45)', '#ffd166'], ay: ['#1a2a55', 'rgba(176,107,255,.45)', '#d4b0ff'], parcali: ['#1b375f', 'rgba(127,246,255,.4)', '#7ff6ff'],
    bulut: ['#1d2c45', 'rgba(160,180,210,.4)', '#b8c7dd'], yagmur: ['#14304f', 'rgba(90,168,255,.5)', '#5aa8ff'], kar: ['#1f3a5c', 'rgba(220,240,255,.6)', '#e8f6ff'],
    sis: ['#22304a', 'rgba(170,185,205,.4)', '#c3cfdf'], simsek: ['#2a2350', 'rgba(255,209,102,.5)', '#ffd166'] };
  async function hava() {
    try { const c = JSON.parse(sessionStorage.getItem('umalHava') || 'null'); if (c && Date.now() - c.t < 30 * 6e4) return c.v; } catch (e) {}
    try {
      const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=41.03&longitude=29.12&current=temperature_2m,weather_code,is_day&timezone=Europe%2FIstanbul');
      const j = await r.json(), v = { d: Math.round(j.current.temperature_2m), k: j.current.weather_code, gun: !!j.current.is_day };
      try { sessionStorage.setItem('umalHava', JSON.stringify({ t: Date.now(), v })); } catch (e) {}
      return v;
    } catch (e) { return null; }
  }
  async function selamla() {
    if (S.selamlandi) return; S.selamlandi = true; try { sessionStorage.setItem('umalSelam', '1'); } catch (e) {}
    const ad = baslik(S.ad).split(' ')[0], s = simdi(), h = s.getHours(), g = gunIdx(s);
    const sel = h >= 5 && h < 11 ? 'Günaydın' : h < 17 && h >= 11 ? 'İyi günler' : h >= 17 && h < 22 ? 'İyi akşamlar' : 'İyi geceler';
    const el = $('#selam'), hv = await Promise.race([hava(), new Promise(r => setTimeout(() => r(null), 2500))]);
    if (!S.kod) return;
    let tur = hv ? havaTur(hv.k, hv.gun) : (h >= 7 && h < 18 ? 'parcali' : 'ay'), anahtar = tur;
    if (hv && hv.d <= 3 && tur !== 'kar') anahtar = 'ayaz'; else if (hv && hv.d >= 30) anahtar = 'sicak';
    const L = SOZ[anahtar]; let soz = L[Math.floor(Math.random() * L.length)].replace(/\{ad\}/g, ad).replace(/\{derece\}/g, hv ? hv.d : '');
    const bugunSv = sinavlarim().find(x => x.tarih === iso(s) && !bitti(x));
    if (bugunSv) soz = `Bugün <b>${esc(bugunSv.ad)}</b> sınavın var, ${bugunSv.bas.replace(':', '.')}${bugunSv.yer ? ` · Salon ${esc(bugunSv.yer.salon)} · Sıra ${esc(bugunSv.yer.sira)}` : ''}. Başarılar ${esc(ad)}!`;
    else { soz = esc(soz); if (g === 0 && h < 12) soz += ' Haftaya güzel bir başlangıç!'; else if (g === 4 && h >= 12) soz += ' Hafta sonu kapıda.'; }
    if (h >= 0 && h < 5) soz = esc(`Bu saatte uyanık mısın ${ad}? Uyku da dersin bir parçası, yarın görüşürüz.`);
    const [r1, r2, r3] = RENKS[tur];
    el.style.cssText = `--s1:${r1};--s2:${r2};--s3:${r3}`;
    el.innerHTML = `<b class="halka"></b><div><h2>${sel}, ${esc(ad)}</h2><div class="hv">${hv ? `Ümraniye · ${hv.d}°C · ${HAD[tur]}` : `${GUN[g]} · ${s.getDate()} ${AY[s.getMonth()]}`}</div></div><i class="hi">${`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${HI[tur]}</svg>`}</i><div class="sz">${soz}</div>`;
    el.classList.remove('gizli', 'kapan');
    const kapat = () => { el.classList.add('kapan'); setTimeout(() => el.classList.add('gizli'), 600); };
    el.onclick = kapat; clearTimeout(S.selamT); S.selamT = setTimeout(kapat, bugunSv ? 15000 : 9000);
  }

  // ---- K-549: Rehberlik sayfası iki kutu (mektup / randevu) + randevu
  const RV = { L: [], M: [], sec: null, tercih: new Set(), gorunum: '' };
  const RV_NEDEN = ['Kendimi iyi hissetmiyorum', 'Çalışma planı', 'Dersler', 'Meslek / üniversite', 'Arkadaşlık', 'Aile', 'Başka bir konu'];
  const TERCIH = ['Teneffüste', 'Öğle arasında', 'Ders saatinde olabilir', 'Okul çıkışında'];
  const RV_D = { talep: ['İsteğin iletildi', 'tur'], davet: ['Davet edildin', 'tur'], onay: ['Kesinleşti', 'yes'], gelemem: ['Gelemeyeceğini bildirdin', 'kir'], iptal: ['İptal edildi', 'kir'], gorusuldu: ['Görüşüldü', 'yes'], gelmedi: ['Gelmedin', 'kir'] };
  const rvT = z => new Date(z);
  const rvSaat = z => rvT(z).toLocaleTimeString(tr, { hour: '2-digit', minute: '2-digit' }).replace(':', '.');
  const rvGunAd = z => { const d = rvT(z), b = new Date(); b.setHours(0, 0, 0, 0); const f = Math.round((new Date(d).setHours(0, 0, 0, 0) - b) / 864e5);
    return (f === 0 ? 'Bugün' : f === 1 ? 'Yarın' : GUN[gunIdx(d)]) + ' ' + d.getDate() + ' ' + AY[d.getMonth()]; };
  const rvKisa = z => rvGunAd(z).replace(/ \d+ \S+$/, m => /Bugün|Yarın/.test(rvGunAd(z)) ? '' : m) + ' ' + rvSaat(z);
  const rvEtkin = x => ['davet', 'onay'].includes(x.durum) && x.zaman && rvT(x.zaman).getTime() + (x.sure_dk || 20) * 6e4 > Date.now();
  const rvYakin = () => RV.L.filter(rvEtkin).sort((a, b) => String(a.zaman).localeCompare(String(b.zaman)))[0] || null;
  const rvYeni = () => RV.L.some(x => x.yeni && x.durum !== 'talep');
  async function rvYukle(gordu) {
    let data = null; try { ({ data } = await sb.rpc('umal_ogrenci_randevu', { p_no: S.no, p_kod: S.kod, p_gordu: !!gordu })); } catch (e) {}
    if (!data || !data.ok) return false;
    const iz = JSON.stringify([data.randevular || [], data.musait || []]); if (iz === RV.iz) return false; RV.iz = iz;   // K-905: değişmediyse ekrana dokunma
    RV.L = data.randevular || []; RV.M = data.musait || [];
    if (!$('#liste').classList.contains('gizli')) anaCiz(true);
    return true;
  }
  function rvAnaCiz() {   // ana sayfada yaklaşan randevu / cevap bekleyen davet
    const x = rvYakin(), k = $('#rvAnaKart');
    if (!x) { k.classList.add('gizli'); return; }
    k.innerHTML = `<i class="ik">${svg('saat')}</i><div><b>${x.durum === 'davet' ? 'Rehberlik servisi seni davet etti' : 'Rehberlik randevun'}</b><span>${esc(rvGunAd(x.zaman))} · ${rvSaat(x.zaman)} · ${esc(x.yer || 'Rehberlik servisi')}${x.durum === 'davet' ? ' · cevabını bekliyor' : ''}</span></div>`;
    k.classList.remove('gizli');
  }
  $('#rvAnaKart').onclick = () => { RV.dis = true; rvAc(); };
  function rehAc() {
    RV.gorunum = '';
    RV.dis = false; $('#rhKutular').innerHTML = '';   // K-791: mektup ve randevu ana sayfada; meslek rehberliği kaldırıldı
    ['rhMektup', 'rhRandevu'].forEach(i => $('#' + i).classList.add('gizli')); $('#rhKutular').classList.remove('gizli');
    $('#rhBaslik').textContent = ozel() ? 'Mesajlar' : 'Rehberlik'; $('#rhGeri').innerHTML = GERI_SVG + 'Geri'; $('#rhKutular').classList.add('gizli');
    const yeniM = new Set(RH.mesajlar.filter(m => !m.okundu && !m.ben).map(m => m.id)); RH.yeniGor = new Set([...(RH.yeniGor || []), ...yeniM]); rhMesajCiz(RH.yeniGor); $('#rhMesajlar').classList.remove('gizli');
    if (yeniM.size) rhYukle(true).then(() => rhMesajCiz(RH.yeniGor));   // okundu (zarf gider; bu ekranda YENİ etiketi kalır)
    goster('s-reh'); window.scrollTo(0, 0);
  }
  $('#rhKutular').onclick = ev => { const b = ev.target.closest('[data-rh]'); if (!b) return; b.dataset.rh === 'mektup' ? mkAc() : rvAc(); };
  $('#rhGeri').onclick = () => { if (RV.gorunum && !RV.dis) return rehAc(); RV.gorunum = ''; RV.dis = false; geriGit(); };
  const altAc = (g, baslik_) => { RV.gorunum = g; $('#rhKutular').classList.add('gizli'); $('#rhMesajlar').classList.add('gizli'); $('#rhMektup').classList.toggle('gizli', g !== 'mektup'); $('#rhRandevu').classList.toggle('gizli', g !== 'randevu');
    $('#rhBaslik').textContent = baslik_; $('#rhGeri').innerHTML = GERI_SVG + 'Geri'; goster('s-reh'); window.scrollTo(0, 0); };
  function mkAc() { altAc('mektup', 'Mektup'); }
  function rvAc() {
    blUrlOku('rv'); altAc('randevu', 'Randevu'); rvCiz();
    if (rvYeni()) rvYukle(true).then(() => { RV.L.forEach(x => { x.yeni = false; }); });   // görüldü: mektup işareti gider (bu ekranda "yeni" çerçevesi kalır)
  }
  function rvCiz() {
    const benim = RV.L.filter(x => x.durum === 'talep' || rvEtkin(x) || (x.yeni && ['iptal', 'gelemem'].includes(x.durum))),
      gecmis = RV.L.filter(x => !benim.includes(x)).slice(0, 5);
    const kart = (x, gc) => { const [da, ds] = RV_D[x.durum] || [x.durum, ''];
      return `<div class="rv ${gc ? 'gecmis' : x.durum}"><h3>${x.zaman ? esc(rvGunAd(x.zaman)) + ' · ' + rvSaat(x.zaman) : 'Randevu isteği'}<span class="d ${ds}">${da}</span></h3>
        <div class="s">${x.zaman ? `${esc(x.yer || 'Rehberlik servisi')}${x.ogretmen ? ' · ' + esc(hoca(x.ogretmen)) : ''} · ${x.sure_dk || 20} dk` : 'Rehber öğretmenin sana bir saat verince burada görünür.' + (x.tercih ? ' Tercihin: ' + esc(x.tercih) : '')}</div>
        ${x.mesaj ? `<div class="m">${svg('reh', '#d4b0ff')} ${esc(x.mesaj)}</div>` : ''}
        ${!gc && x.durum === 'davet' ? `<div class="dg"><button class="birincil" data-rc="geliyorum" data-id="${x.id}">Geliyorum</button><button class="ikincil" data-rc="gelemem" data-id="${x.id}">Gelemem</button></div>` : ''}
        ${!gc && x.durum === 'onay' ? `<div class="dg"><button class="ikincil" data-rc="${x.kaynak === 'saat' ? 'iptal' : 'gelemem'}" data-id="${x.id}">${x.kaynak === 'saat' ? 'Randevuyu iptal et' : 'Gelemeyeceğim'}</button></div>` : ''}
        ${!gc && x.durum === 'talep' ? `<div class="dg"><button class="ikincil" data-rc="iptal" data-id="${x.id}">İsteği geri al</button></div>` : ''}</div>`; };
    $('#rvBenim').innerHTML = (benim.length ? `<div class="rvgun">Randevuların</div>${benim.map(x => kart(x)).join('')}${RV.L.filter(x => x.durum === 'talep' || rvEtkin(x)).length >= 2 ? '<div class="soluk kucuk">Yeni randevu için önce birini iptal et.</div>' : ''}` : '');
    const eskiAcik = !!$('#rvEski details[open]');
    $('#rvEski').innerHTML = gecmis.length ? `<details class="sn-kat"${eskiAcik ? ' open' : ''}><summary><b>Önceki randevuların</b><i aria-hidden="true"><ok-r></ok-r></i></summary>${gecmis.map(x => kart(x, true)).join('')}</details>` : '';
    const talepVar = RV.L.some(x => x.durum === 'talep'), dolu = RV.L.filter(x => x.durum === 'talep' || rvEtkin(x)).length >= 2;
    // 29 Aralık 2026 (Ahmet: "Çok karmaşık"): tek kart — neden, varsa saat, istenirse not; tek düğme
    $('#rvForm').classList.toggle('gizli', dolu || (talepVar && !RV.M.length));
    if (RV.sec && !RV.M.some(m => m.id === RV.sec)) RV.sec = null;
    const gunler = []; RV.M.forEach(m => { const g = rvGunAd(m.zaman), s = gunler[gunler.length - 1]; s && s.g === g ? s.L.push(m) : gunler.push({ g, L: [m] }); });
    const ilk = RV.hepsi ? gunler : gunler.slice(0, 2);
    $('#rvMusait').innerHTML = RV.M.length ? `<label>Saat seç</label>${talepVar ? '' : '<div class="soluk kucuk rv-ip">Uyan saat yoksa seçmeden iste.</div>'}${ilk.map(x => `<div class="rvgun">${esc(x.g)}</div><div class="rvsaat">${x.L.map(m =>
        `<button type="button" data-al="${m.id}" class="${RV.sec === m.id ? 'secili' : ''}"><span>${rvSaat(m.zaman)}<em>${m.sure_dk} dk</em></span><small>${esc(m.ogretmen ? hoca(m.ogretmen) : m.yer)}</small></button>`).join('')}</div>`).join('')}`
        + (gunler.length > ilk.length ? '<button type="button" class="rv-dahasi" data-rvhepsi>Diğer günler<ok-r class="t"></ok-r></button>' : '') : '';
    RV.neden = RV.neden || new Set();   // K-599: tek dokunuşla görüşme nedeni
    $('#rvNeden').innerHTML = RV_NEDEN.map(k => `<button type="button" class="${RV.neden.has(k) ? 'secili' : ''} ${k === 'Kendimi iyi hissetmiyorum' ? 'iyi' : ''}" data-rn="${esc(k)}">${esc(k)}</button>`).join('');
    $('#rvTercih').innerHTML = TERCIH.map(k => `<button type="button" class="${RV.tercih.has(k) ? 'secili' : ''}" data-t="${esc(k)}">${esc(k)}</button>`).join('');
    $('#rvTercihKutu').classList.toggle('gizli', !!RV.sec || talepVar);
    $('#rvEkAd').textContent = RV.sec || talepVar ? 'Not ekle' : 'Zaman ya da not ekle';
    const sm = RV.sec && RV.M.find(m => m.id === RV.sec);
    $('#rvTalepBtn').disabled = talepVar && !sm;
    $('#rvTalepBtn').textContent = sm ? `${rvKisa(sm.zaman).replace(/^\S+ (?=\d+ \S+ )/, '')} randevusunu al` : talepVar ? 'Bir saat seç' : 'Randevu iste';
  }
  const rvSonuc = (data, bil, ok) => { bil.classList.remove('hata');
    if (!data) { bil.textContent = 'Sunucuya ulaşılamadı, internet bağlantını kontrol edip yeniden dene.'; bil.classList.add('hata'); return false; }
    if (data.randevular) { RV.L = data.randevular; RV.M = data.musait || []; }
    if (!data.ok) { bil.textContent = data.hata || 'Yapılamadı.'; bil.classList.add('hata'); rvCiz(); return false; }
    RV.sec = null; rvCiz(); bil.textContent = ok; return true; };
  const rpc = async (ad, arg) => { try { const { data } = await sb.rpc(ad, Object.assign({ p_no: S.no, p_kod: S.kod }, arg)); return data; } catch (e) { return null; } };
  $('#rhRandevu').onclick = async ev => {
    const t = ev.target, bil = $('#rvBilgi');
    const al = t.closest('[data-al]'); if (al) { RV.sec = RV.sec === al.dataset.al ? null : al.dataset.al; rvCiz(); return; }
    if (t.closest('[data-rvhepsi]')) { RV.hepsi = true; rvCiz(); return; }
    const rn = t.closest('[data-rn]'); if (rn) { RV.neden.has(rn.dataset.rn) ? RV.neden.delete(rn.dataset.rn) : RV.neden.add(rn.dataset.rn); rvCiz(); return; }
    const tc = t.closest('[data-t]'); if (tc) { RV.tercih.has(tc.dataset.t) ? RV.tercih.delete(tc.dataset.t) : RV.tercih.add(tc.dataset.t); rvCiz(); return; }
    if (t.id === 'rvTalepBtn') { t.disabled = true; bil.textContent = '';
      const p_not = [RV.neden && RV.neden.size ? 'Konu: ' + [...RV.neden].join(', ') : '', $('#rvNot').value.trim()].filter(Boolean).join(' — ');
      const d = RV.sec ? await rpc('umal_ogrenci_randevu_al', { p_id: RV.sec, p_not }) : await rpc('umal_ogrenci_randevu_talep', { p_tercih: [...RV.tercih].join(', '), p_not });
      if (rvSonuc(d, bil, '')) { RV.tercih.clear(); RV.neden && RV.neden.clear(); RV.hepsi = false; $('#rvNot').value = ''; $('#rvEk').open = false; rvCiz(); window.scrollTo({ top: 0, behavior: 'smooth' }); } else rvCiz(); return; }
    const rc = t.closest('[data-rc]'); if (rc) {
      const c = rc.dataset.rc; let not = '';
      if (c === 'gelemem') { const m = await girdiAl('Neden gelemeyeceğini kısaca yazabilirsin (isteğe bağlı). Rehber öğretmenin sana yeni bir saat verebilir.', ''); if (m === null) return; not = m; }
      if (c === 'iptal' && !await onayla(RV.L.find(x => x.id === rc.dataset.id)?.durum === 'talep' ? 'Randevu isteğin geri alınsın mı?' : 'Randevun iptal edilsin mi?')) return;
      rc.disabled = true; const d = await rpc('umal_ogrenci_randevu_cevap', { p_id: rc.dataset.id, p_cevap: c, p_not: not });
      rvSonuc(d, bil, c === 'geliyorum' ? '' : ''); }
  };
  // ---- K-569: Duyurular (okunmamış → kutucukta yanıp sönen mektup; önemli olan ana sayfada)
  const DY = { L: [] };
  const linkle = t => esc(t).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  const dyTarih = z => { const d = new Date(z), b = new Date(); const f = Math.round((new Date(b).setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5);
    return f === 0 ? 'Bugün ' + d.toLocaleTimeString(tr, { hour: '2-digit', minute: '2-digit' }) : f === 1 ? 'Dün' : d.getDate() + ' ' + AY[d.getMonth()]; };
  async function dyYukle(okunan) {
    let data = null; try { ({ data } = await sb.rpc('umal_ogrenci_duyurular', okunan ? { p_no: S.no, p_kod: S.kod, p_okundu: okunan } : { p_no: S.no, p_kod: S.kod })); } catch (e) {}
    if (!data || !data.ok) return false;
    const eski = JSON.stringify(DY.L); DY.L = data.duyurular || []; try { zilCiz(); } catch (e) {}
    if (eski !== JSON.stringify(DY.L) && !$('#liste').classList.contains('gizli')) anaCiz(true);
    dyTam(); return true;
  }
  // 28 Kasım 2026: okunmamış duyuru tam ekran görünür; "Okudum" deyince okundu işaretlenir, sıradaki varsa o gelir (önce önemliler, sonra yeniler)
  function dyTam() {
    let el = document.getElementById('duyEkran'); const m = S.kod && S.sinif !== 'ÖZEL' ? DY.L.find(x => !x.okundu) : null;
    if (!m) { if (el) el.remove(); return; }
    if (document.getElementById('acilEkran') || document.getElementById('sifreEkran')) { clearTimeout(dyTam.z); dyTam.z = setTimeout(dyTam, 3000); return; }   // acil duyuru ve ilk şifre önce
    if (el && el.dataset.id === m.id) return; if (el) el.remove();
    el = document.createElement('div'); el.id = 'duyEkran'; el.dataset.id = m.id; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = `<div class="duy-ic"><div class="duy-ust">${svg('duy')}<span>${m.onemli ? 'ÖNEMLİ DUYURU' : 'DUYURU'}</span></div><h1></h1><div class="duy-alt"></div><div class="duy-metin"></div><button class="birincil" id="duyOk">Okudum</button><small>Ümraniye Merkez Anadolu Lisesi</small></div>`;
    el.querySelector('h1').textContent = m.baslik || ''; el.querySelector('.duy-alt').textContent = (m.yazan || 'Okul idaresi') + ' · ' + dyTarih(m.tarih); el.querySelector('.duy-metin').innerHTML = linkle(m.metin || '');   // K-1031: tam ekran duyuruda bağlantıya dokunulabilir (metin önce kaçışlanır)
    document.body.appendChild(el); try { sesCal('yeni'); } catch (e) {}
    el.querySelector('#duyOk').onclick = async () => { const b = el.querySelector('#duyOk'); b.disabled = true; b.textContent = 'Kaydediliyor…'; m.okundu = true;
      await dyYukle([m.id]); el.remove(); dyTam(); };
  }
  const dyYeni = () => DY.L.some(d => !d.okundu);
  function dyAnaCiz() {
    const d = DY.L.find(x => x.onemli && !x.okundu), k = $('#duyAnaKart');
    if (!d) { k.classList.add('gizli'); return; }
    k.innerHTML = `<i class="ik">${svg('duy')}</i><div><b>Önemli duyuru: ${esc(d.baslik)}</b><span>${esc(d.yazan)} · ${esc(dyTarih(d.tarih))} · okumak için dokun</span></div>`;
    k.classList.remove('gizli');
  }
  $('#duyAnaKart').onclick = () => dyAc();
  // ---- K-720: öğretmenden tebrik ve uyarılar (veliye de gider)
  const TU = { L: [] }, tuAn = () => 'gbGor:' + S.no;
  // K-722: acil duyuru telefona anlık bildirim olarak gelsin (kart yalnız bildirim kapalıysa görünür)
  async function bldCiz() { const k = $('#bldKart'); if (k && S.sinif === 'ÖZEL') { k.innerHTML = ''; return; } if (!k || !window.UmalBildirim || !S.kod) return;   // K-923: özel öğrenciye okul bildirimleri yok
    if (BLD.d === null) BLD.d = await UmalBildirim.durum();
    if (BLD.d === 'acik' && !BLD.taze) { BLD.taze = true; UmalBildirim.tazele({ sb, kim: 'ogrenci', no: S.no, kod: S.kod }); }
    let ert = 0; try { ert = +localStorage.getItem('umalBldErt') || 0; } catch (e) {}
    if (BLD.d === 'acik' || BLD.d === 'yok' || ert > Date.now()) { k.innerHTML = ''; return; }
    const M = { kapali: ['Acil duyurular telefonuna gelsin', 'Okul acil bir duyuru yaptığında sayfa kapalıyken bile bildirim alırsın.'],
      'ios-ekle': ['iPhone\'da acil bildirim için', 'Safari\'de Paylaş › "Ana Ekrana Ekle"ye dokun; ana ekrandaki simgeden açıp bildirimleri aç.'],
      red: ['Bildirimler engellenmiş', 'Telefonun ayarlarından bu site için bildirimlere izin verirsen acil duyurular gelir.'] }[BLD.d];
    k.innerHTML = `<div class="kart bld"><div class="bld-ust"><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></svg></i><div><b>${M[0]}</b><span>${M[1]}</span></div></div>
      <div class="bilgi" id="bldBilgi"></div><div class="bld-alt">${BLD.d === 'kapali' ? '<button class="birincil" id="bldAc">Bildirimleri aç</button>' : ''}<button class="ikincil" id="bldErt">${BLD.d === 'kapali' ? 'Şimdi değil' : 'Tamam'}</button></div></div>`;
    const a = $('#bldAc'); if (a) a.onclick = async () => { a.disabled = true; $('#bldBilgi').textContent = 'Açılıyor…'; const r = await UmalBildirim.ac({ sb, kim: 'ogrenci', no: S.no, kod: S.kod });
      if (r.ok) { BLD.d = 'acik'; BLD.taze = true; k.innerHTML = ''; } else { a.disabled = false; $('#bldBilgi').textContent = r.hata; $('#bldBilgi').classList.add('hata'); BLD.d = await UmalBildirim.durum(); } };
    $('#bldErt').onclick = () => { try { localStorage.setItem('umalBldErt', String(Date.now() + 7 * 864e5)); } catch (e) {} k.innerHTML = ''; };
  }
  // K-723: idareden öğrenciye bildirim (okunmamışlar ana sayfada kart)
  async function obYukle() { const k = $('#obilKart'); if (k && S.sinif === 'ÖZEL') { k.innerHTML = ''; k.classList.add('gizli'); return; } if (!k || !S.kod) return; let data = null; try { ({ data } = await sb.rpc('umal_ogrenci_obil', { p_no: S.no, p_kod: S.kod })); } catch (e) {}
    if (!data || !data.ok) return; let g = 0; try { g = +localStorage.getItem('umalObil:' + S.no) || 0; } catch (e) {}
    // K-1035: gezi çağrısı anlıktır — yalnız son 3 saatte gönderildiyse ekranı kaplar; 12 saatten eskisi hiç gösterilmez.
    // (Okundu bilgisi bu telefonda tutulur; başka telefonda ya da yeniden girişte eski çağrı "şimdi gelmiş" gibi geri geliyordu.)
    const yas = x => { const t = Date.parse(x.olusma || x.zaman || x.olusturma || ''); return isNaN(t) ? Infinity : Date.now() - t; }, gzMi = x => /^GEZİ ·/.test(x.baslik || '');
    gzMsjGoster((data.liste || []).filter(x => x.id > g && x.onemli && gzMi(x) && yas(x) < 3 * 36e5));   // K-868: gezide öğretmenin özel mesajı ekranı kaplar
    const L = (data.liste || []).filter(x => x.id > g && !(gzMi(x) && yas(x) >= 12 * 36e5)).slice(0, 3);
    { const iz = JSON.stringify(L.map(x => [x.id, x.onemli, x.baslik, x.metin])); if (k.dataset.iz === iz) return; k.dataset.iz = iz; }   // K-905
    k.innerHTML = L.map(x => `<div class="kart obk ${x.onemli ? 'onemli' : ''}"><small>${x.onemli ? 'ÖNEMLİ · ' : ''}İDAREDEN</small><b></b><p></p><button class="ikincil" data-obok="${x.id}">Okudum</button></div>`).join('');
    k.querySelectorAll('.obk').forEach((el, i) => { el.querySelector('b').textContent = L[i].baslik; el.querySelector('p').textContent = L[i].metin; });
    k.querySelectorAll('[data-obok]').forEach(b => b.onclick = () => { sb.rpc('umal_obil_okudum_kod', { p_kim: 'ogrenci', p_no: S.no, p_kod: S.kod, p_idler: [+b.dataset.obok] }).then(() => {}, () => {}); const m = Math.max(g, ...L.map(x => x.id).filter(id => id <= +b.dataset.obok)); try { localStorage.setItem('umalObil:' + S.no, String(Math.max(+b.dataset.obok, m))); } catch (e) {} obYukle(); });
  }
  // K-868: gezide öğretmenden özel mesaj (ör. "Nerede kaldın? Otobüs kalkıyor") — ekranı kaplar, güçlü titreşim ve ses; "Gördüm" okundu yapar
  function gzMsjGoster(L) {
    const x = L[L.length - 1]; let el = document.getElementById('gzMsjEkran');
    if (!x) { if (el) el.remove(); return; } if (el && el.dataset.id === String(x.id)) return; if (el) el.remove();
    el = document.createElement('div'); el.id = 'gzMsjEkran'; el.dataset.id = String(x.id); el.setAttribute('role', 'alertdialog');
    el.innerHTML = `<div class="acil-ic"><div class="acil-ust"><span class="acil-isik"></span>ÖĞRETMENİNDEN · GEZİ</div><h1></h1><p></p><button class="birincil" id="gzMsjOk">Gördüm</button><small></small></div>`;
    el.querySelector('h1').textContent = String(x.baslik || '').replace(/^GEZİ ·\s*/, ''); el.querySelector('p').textContent = x.metin || '';
    try { el.querySelector('small').textContent = new Date(x.olusma || x.zaman || x.olusturma || Date.now()).toLocaleTimeString(tr, { hour: '2-digit', minute: '2-digit' }); } catch (e) {}
    document.body.appendChild(el);
    try { navigator.vibrate && navigator.vibrate([500, 150, 500, 150, 500, 150, 800]); } catch (e) {}
    const k = SES.kapali; SES.kapali = false; try { sesCal('acil'); setTimeout(() => { if (document.getElementById('gzMsjEkran')) sesCal('acil'); }, 1300); } catch (e) {} SES.kapali = k;
    el.querySelector('#gzMsjOk').onclick = () => { const id = +x.id; sb.rpc('umal_obil_okudum_kod', { p_kim: 'ogrenci', p_no: S.no, p_kod: S.kod, p_idler: [id] }).then(() => {}, () => {});
      try { const g = +localStorage.getItem('umalObil:' + S.no) || 0; localStorage.setItem('umalObil:' + S.no, String(Math.max(g, id))); } catch (e) {} el.remove(); obYukle(); };
  }
  // K-905: idare mesajı (obYukle) ve acil durum (acilYukle) artık tek canlı turda (aşağıda) yoklanıyor   // K-868: idare/öğretmen mesajı sayfa açıkken 20 sn içinde düşer
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.kod) obYukle(); });
  // 2 Ocak 2027: salon ve sıra yalnız girişte okunuyordu; uygulama açık kalınca sonradan yayınlanan plan görünmüyordu.
  // Yeri henüz gelmemiş yaklaşan kelebek sınavı varken, öne gelince ve 3 dakikada bir yeniden okunur (yer gelince durur).
  const yerBekliyor = () => { try { const b = iso(simdi()); return sinavlarim().some(x => !x.sinifta && !x.yer && x.tarih >= b); } catch (e) { return false; } };
  const yerTazele = () => { if (!S.kod || document.hidden || !yerBekliyor() || Date.now() - (yerTazele.t || 0) < 60000) return; yerTazele.t = Date.now(); ozetYukle(); };
  document.addEventListener('visibilitychange', yerTazele); setInterval(yerTazele, 180000);
  async function tuYukle() { if (S.sinif === 'ÖZEL') return; /* K-923 */ let data = null; try { ({ data } = await sb.rpc('umal_ogrenci_gb', { p_no: S.no, p_kod: S.kod })); } catch (e) {} if (!data || !data.ok) return; TU.L = data.liste || []; tuAnaCiz(); setTimeout(kutlamaDenetle, 900); }
  // K-1232: uygulama açıkken tebrik gelirse konfeti beklemeden patlasın (sw.js 'anlik' iletisi gelince tebrik listesi bir kez yenilenir; kutlamaDenetle aynen)
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', ev => { const m = ev.data || {}; if (m.tur === 'anlik' && /^ogr\|gb\|/.test(String(m.tag || '')) && S.kod) tuYukle(); });
  // K-795: tebrik gelince öğrenci uygulamayı açtığında konfeti + alkış ekranı (her tebrikte bir kez; son 3 gün)
  const tkAn = () => 'gbKutla:' + S.no;
  const tkGor = () => { try { return new Set(JSON.parse(localStorage.getItem(tkAn()) || '[]')); } catch (e) { return new Set(); } };
  function kutlamaDenetle() {
    if (!S.kod || document.getElementById('tkOrt') || document.getElementById('sifreEkran') || document.documentElement.classList.contains('oturumlu')) return;
    const g = tkGor(), L = TU.L.filter(x => x.tur === 'tebrik' && x.id && !g.has(x.id) && x.zaman && Date.now() - new Date(x.zaman).getTime() < 3 * 864e5).reverse();
    if (L.length) kutlamaGoster(L[0], L.length - 1);
  }
  function kutlamaGoster(x, kalan) {
    const ad = baslik(String(S.ad || '').split(/\s+/)[0] || ''), z = new Date(x.zaman), bugun = z.toDateString() === new Date().toDateString();
    const zaman = (bugun ? 'bugün ' : z.toLocaleDateString(tr, { day: 'numeric', month: 'long' }) + ' ') + z.toLocaleTimeString(tr, { hour: '2-digit', minute: '2-digit' });
    const el = document.createElement('div'); el.id = 'tkOrt'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = `<canvas class="tk-kon" aria-hidden="true"></canvas><div class="tk-kart"><div class="tk-alkis"><svg viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g stroke="#7a4a00" stroke-width="2.4"><path d="M22 50c-6-4-10-11-10-18l1-11c.3-2.4 3.8-2.6 4.3-.2l1.4 7" fill="#fff6dc"/><path d="M18.7 27.8 15 14.5c-.6-2.4 2.8-3.5 3.8-1.2l5 12" fill="#fff6dc"/><path d="M23.8 25.3 21 10.8c-.4-2.5 3.1-3.2 3.8-.8l4.4 14.4" fill="#fff6dc"/><path d="M29.2 24.4 28 13.5c-.2-2.4 3.300-2.800 3.700-.4l2.6 15" fill="#fff6dc"/><path d="M34.3 28.1 35 21c.3-2.4 3.7-2.3 3.8.1L38 34c-.6 8-4.6 13.6-11 16" fill="#fff6dc"/><path d="M44 50c5-4.5 8-11 8-17l-.5-10c-.2-2.4-3.6-2.5-4.1-.1l-1.2 7" fill="#ffe8b0"/><path d="M46.2 29.8 49.3 16c.5-2.4-2.8-3.4-3.8-1.1l-4.6 12.5" fill="#ffe8b0"/><path d="M40.9 27.4 43 13c.3-2.5-3.2-3-3.8-.6L35.4 27" fill="#ffe8b0"/></g><g stroke="#fff" stroke-width="2.6"><path d="M8 10l3 4M5 20l4 1M14 4l1 4"/><path d="M56 10l-3 4M59 20l-4 1M50 4l-1 4"/></g></svg></div>
      <div class="tk-ust">TEBRİK</div><h2 class="tk-bas">Tebrikler${ad ? ' ' + esc(ad) : ''}!</h2><div class="tk-neden">${esc(x.neden || '')}</div>${x.aciklama ? `<div class="tk-not">“${esc(x.aciklama)}”</div>` : ''}
      <div class="tk-kim">${x.ogretmen ? `<b>${esc(baslik(x.ogretmen))}</b> · ` : ''}${esc(zaman)}</div><button class="tk-btn" type="button">${kalan ? 'Teşekkürler · sıradaki' : 'Teşekkürler'}</button></div>`;
    document.body.appendChild(el);
    const c = el.querySelector('canvas'), cx = c.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1); let W = 0, H = 0, bitti = false;
    const boy = () => { W = c.width = innerWidth * dpr; H = c.height = innerHeight * dpr; }; boy();
    const az = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, R = ['#ffd166', '#22e8ff', '#ff6b8a', '#3ef08a', '#c99bff', '#ffffff', '#ff9a3a'], P = [];
    const patla = () => { for (let i = 0; i < (az ? 0 : 150); i++) { const sol = i % 2 === 0; P.push({ x: sol ? 0 : W, y: H * .62, vx: (sol ? 1 : -1) * (6 + Math.random() * 16) * dpr / 2, vy: -(20 + Math.random() * 22) * dpr / 2, w: (8 + Math.random() * 12) * dpr / 2, h: (5 + Math.random() * 7) * dpr / 2, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: R[i % R.length], d: Math.random() < .25 }); } };
    patla(); setTimeout(patla, 900); let t = 0;
    const ciz = () => { if (bitti) return; cx.clearRect(0, 0, W, H); let canli = 0; for (const p of P) { p.vy += .55 * dpr / 2; p.vx *= .985; p.vy *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; if (p.y < H + 40) canli++; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c; if (p.d) { cx.beginPath(); cx.arc(0, 0, p.w / 2.4, 0, 7); cx.fill(); } else cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(t / 8 + p.r))); cx.restore(); } t++; if (canli || t < 70) requestAnimationFrame(ciz); };
    requestAnimationFrame(ciz); if (!SES.kapali) try { sesCal('yeni'); } catch (e) {}
    el.querySelector('.tk-btn').onclick = () => { bitti = true; const g = tkGor(); g.add(x.id); try { localStorage.setItem(tkAn(), JSON.stringify([...g].slice(-60))); } catch (e) {} el.classList.add('kalk'); tuAnaCiz(); setTimeout(() => { el.remove(); kutlamaDenetle(); }, 260); };
  }
  function tuAnaCiz() { const k = $('#gbAnaKart'); if (!k) return; if (!TU.L.length) { k.classList.add('gizli'); return; }
    let gor = 0; try { gor = +localStorage.getItem(tuAn()) || 0; } catch (e) {} const yeni = Math.max(0, TU.L.length - gor), d = TU.L[0], t = TU.L.filter(x => x.tur === 'tebrik').length;
    // K-1233: en son tebrik/uyarı görüldüyse (listesi açıldı ya da konfeti ekranında Teşekkürler'e basıldı) kart ana ekrandan kalkar; yenisi gelince yeniden çıkar
    let gorId = null; try { gorId = localStorage.getItem('gbGorId:' + S.no); } catch (e) {}
    if ((gorId !== null ? gorId === String(d.id) : !yeni) || (d.tur === 'tebrik' && tkGor().has(d.id))) { k.classList.add('gizli'); return; }
    k.className = 'kart gbana ' + (d.tur === 'tebrik' ? 'tebrik' : 'uyari');
    k.innerHTML = `<i class="ik">${d.tur === 'tebrik' ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3.5l2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.5l-5.1 2.7 1-5.7-4.1-4 5.7-.8z" fill="currentColor" fill-opacity=".25"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 4l9 16H3z" fill="currentColor" fill-opacity=".2"/><path d="M12 10v4M12 17h.01"/></svg>'}</i><div><b>${yeni ? `${yeni} yeni · ` : ''}${d.tur === 'tebrik' ? 'Tebrik' : 'Uyarı'}: ${esc(d.neden)}</b><span>${esc(d.ogretmen || '')} · ${t} tebrik, ${TU.L.length - t} uyarı · hepsi için dokun</span></div>`; }
  function tuAc() { blUrlOku('gb'); try { localStorage.setItem(tuAn(), String(TU.L.length)); if (TU.L[0]) localStorage.setItem('gbGorId:' + S.no, String(TU.L[0].id)); } catch (e) {}
    $('#gblListe').innerHTML = TU.L.map(x => `<div class="kart gbs ${x.tur}"><span class="etk">${x.tur === 'tebrik' ? 'TEBRİK' : 'UYARI'}</span><b>${esc(x.neden)}</b>${x.aciklama ? `<div class="soluk">${esc(x.aciklama)}</div>` : ''}<small class="soluk">${esc(x.ogretmen || '')} · ${esc(new Date(x.tarih + 'T12:00:00').toLocaleDateString(tr, { day: 'numeric', month: 'long' }))}</small></div>`).join('')
      + '<div class="not">Tebrik ve uyarıları öğretmenlerin gönderir; velin de görür.</div>'; goster('s-gbl'); window.scrollTo(0, 0); tuAnaCiz(); }
  $('#gbAnaKart').onclick = () => tuAc();
  function dyCiz(yeniler) {
    $('#duyListe').innerHTML = DY.L.length ? DY.L.map(d => `<div class="duy ${d.onemli ? 'onemli' : ''} ${yeniler.has(d.id) ? 'yeni' : ''}"><div class="ust">${d.onemli ? '<span class="etk">ÖNEMLİ</span>' : ''}${yeniler.has(d.id) ? '<span class="etk yeni">YENİ</span>' : ''}<span>${esc(dyTarih(d.tarih))} · ${esc(d.yazan)}</span></div><h3>${esc(d.baslik)}</h3>${d.metin ? `<div class="m">${linkle(d.metin)}</div>` : ''}</div>`).join('')
      : '<div class="kart soluk" style="text-align:center">Şu an sana gönderilmiş bir duyuru yok.</div>';
  }
  async function dyAc() {
    const yeniler = new Set(DY.L.filter(d => !d.okundu).map(d => d.id));
    dyCiz(yeniler); goster('s-duy'); window.scrollTo(0, 0);
    if (yeniler.size) { await dyYukle([...yeniler]); dyCiz(yeniler); }   // okundu (mektup gider; bu ekranda YENİ etiketi kalır)
  }

  // ---- K-569 + K-588: Çalışma planım — kendi görevlerin ve rehberlik planı tek listede
  const PL = { veri: null, hafta: null, form: null, kayitZ: null, durum: '', acik: null, deg: null };
  const pzt = d => { const x = new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - gunIdx(x)); return x; };
  const sure = dk => dk >= 60 ? `${Math.floor(dk / 60)} sa${dk % 60 ? ' ' + (dk % 60) + ' dk' : ''}` : `${dk} dk`;
  const PL_EK = ['Soru çözümü', 'Konu tekrarı', 'Deneme sınavı', 'Kitap okuma', 'Ödev'];
  const plDersler = () => { const s_ = new Set(); Object.values(S.program || {}).forEach(c => c && c.ders && s_.add(c.ders)); return [...s_].sort((a, b) => a.localeCompare(b, tr)).concat(PL_EK); };
  // öğrenci önerisi (Egemen Karaca, 29 Kasım): ders ve çalışma türü ayrı seçilir; tür birden fazla olabilir. Eski kayıtlar (ders = tür adı) aynen görünür.
  const plYalnizDers = f => { const s_ = new Set(); Object.values(S.program || {}).forEach(c => c && c.ders && s_.add(c.ders)); plKendiDers().forEach(d => s_.add(d)); if (f && f.ders && !PL_EK.includes(f.ders)) s_.add(f.ders); return [...s_].sort((a, b) => a.localeCompare(b, tr)); };
  // K-1076: öğrencinin kendi eklediği ders adları (ör. özel ders öğrencisi ya da programında olmayan bir ders); planında saklanır
  const plKendiDers = () => (PL.veri && Array.isArray(PL.veri.dersler) ? PL.veri.dersler : []).filter(d => typeof d === 'string' && d.trim());
  const plDersAd = t => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 30).split(' ').map(w => w ? w.charAt(0).toLocaleUpperCase(tr) + w.slice(1) : w).join(' ');
  const plTurEt = x => (Array.isArray(x.tur) ? x.tur : []).filter(t => t && t !== x.ders).map(t => `<em class="et-tur">${esc(t)}</em>`).join('');
  const plFormAc = x => { const f = Object.assign({}, x), T = new Set(Array.isArray(x.tur) ? x.tur : []); if (PL_EK.includes(f.ders)) { T.add(f.ders); f.ders = ''; } f.tur = PL_EK.filter(t => T.has(t)); return f; };
  const plHafta = () => { const k = iso(PL.hafta); const v = PL.veri; v.haftalar = v.haftalar || {}; return (v.haftalar[k] = v.haftalar[k] || []); };
  async function plYukle() {
    if (PL.veri) return true;
    let data = null; try { ({ data } = await sb.rpc('umal_ogrenci_plan_al', { p_no: S.no, p_kod: S.kod })); } catch (e) {}
    if (!data || !data.ok) return false;
    PL.veri = data.plan && typeof data.plan === 'object' ? data.plan : {}; return true;
  }
  function plKaydet() {
    PL.sonYaz = Date.now();
    PL.durum = 'Kaydediliyor…'; $('#plKayit').textContent = PL.durum; clearTimeout(PL.kayitZ);
    PL.kayitZ = setTimeout(async () => {
      const v = PL.veri, lim = iso(new Date(Date.now() - 70 * 864e5));   // 10 haftadan eskiler silinir
      Object.keys(v.haftalar || {}).forEach(k => { if (k < lim || !v.haftalar[k].length) delete v.haftalar[k]; });
      let data = null; try { ({ data } = await sb.rpc('umal_ogrenci_plan_kaydet', { p_no: S.no, p_kod: S.kod, p_plan: v })); } catch (e) {}
      $('#plKayit').textContent = data && data.ok ? '✓ Kaydedildi.' : (data && data.hata) || 'Kaydedilemedi; internet bağlantını kontrol et. Değişiklikler bu sayfada duruyor, tekrar denenecek.';
      if (!(data && data.ok)) setTimeout(plKaydet, 15000);
    }, 700);
  }
  const DURUM = { tam: ['Yaptım', 1], kisa: ['Kısa hâlini yaptım', .5], yarim: ['Yarısını yaptım', .5], yok: ['Yapamadım', 0] };
  const NEDEN = ['Zaman yetmedi', 'Konuyu anlamadım', 'Sınav / ödev yoğunluğu', 'Hastaydım', 'Odaklanamadım', 'Diğer'];
  const kisalt = dk => Math.max(10, Math.round(dk / 2 / 5) * 5);
  // K-1076: yoğun haftada sayfalar da yarıya iner: "s. 12–20" → "s. 12–16", "10 sayfa" → "5 sayfa" (tek sayfa aynı kalır)
  const yariSayfa = k => String(k || '').replace(/\bs\.\s*(\d+)\s*[–-]\s*(\d+)/g, (m, a, b) => { a = +a; b = +b; if (b <= a) return m; const n = Math.ceil((b - a + 1) / 2); return n <= 1 ? `s. ${a}` : `s. ${a}–${a + n - 1}`; })
    .replace(/(\d+)\s*(sayfa|sf\.?)(?=\s|$|·|,)/gi, (m, n, e) => Math.max(1, Math.ceil(+n / 2)) + ' ' + e);
  const rhW = hk => { const P = RH.plan; P.ogr = P.ogr && typeof P.ogr === 'object' && !Array.isArray(P.ogr) ? P.ogr : {}; P.ogr.haftalar = P.ogr.haftalar || {}; return (P.ogr.haftalar[hk] = P.ogr.haftalar[hk] || {}); };
  const rhWoku = hk => (((RH.plan || {}).ogr || {}).haftalar || {})[hk] || {};
  function rhGorevler(hk) {   // rehberlik planının bu haftaya uyarlanmış hâli
    const P = RH.plan; if (!P || !P.veri) return [];
    const W = rhWoku(hk), dg = W.degis || {}, du = W.durum || {}, ok = P.ok || {};
    return (P.veri.gorevler || []).map(x => { const c = dg[x.id] || {}, dk0 = c.dk != null ? +c.dk : (+x.dk || 0), st = du[x.id] || (ok[hk + '|' + x.id] ? { d: 'tam' } : {});
      return Object.assign({}, x, { rh: true, konu: W.yogun ? yariSayfa(x.konu) : x.konu, g: c.g != null ? +c.g : +x.g, dk: W.yogun ? kisalt(dk0) : dk0, dkAyar: dk0, sil: !!c.sil, degisti: (c.g != null && +c.g !== +x.g) || (c.dk != null && +c.dk !== +x.dk), telafi: !!c.telafi, d: st.d || '', n: st.n || '' }); });
  }
  const ownGorevler = hk => ((PL.veri && PL.veri.haftalar) || {})[hk] || [];
  const durumOf = x => x.rh ? x.d : (x.d || (x.ok ? 'tam' : ''));
  const puan = x => (DURUM[durumOf(x)] || [0, 0])[1];
  const gunGorevleri = (hk, gi) => [...rhGorevler(hk).filter(x => !x.sil && x.g === gi), ...ownGorevler(hk).filter(x => +x.g === gi)];
  function rhKaydet(hk) {
    RH.yerelZ = Date.now(); $('#plKayit').textContent = 'Kaydediliyor…'; clearTimeout(RH.kz);
    RH.kz = setTimeout(async () => { let data = null; try { ({ data } = await sb.rpc('umal_ogrenci_rplan_hafta', { p_no: S.no, p_kod: S.kod, p_hafta: hk, p_veri: rhW(hk) })); } catch (e) {}
      $('#plKayit').textContent = data && data.ok ? (ozel() ? '✓ Kaydedildi. İşaretlerini öğretmenin görür.' : '✓ Kaydedildi. Rehberlik planındaki işaretlerini rehber öğretmenin görür.') : 'Kaydedilemedi; internet bağlantını kontrol et, tekrar denenecek.'; if (!(data && data.ok)) setTimeout(() => rhKaydet(hk), 15000); }, 500);
  }
  function seri() {   // plana uyduğu ardışık günler (görev olmayan gün zinciri bozmaz)
    let n = 0; const b = simdi();
    for (let i = 0; i < 60; i++) { const d = new Date(b); d.setDate(d.getDate() - i); const L = gunGorevleri(iso(pzt(d)), gunIdx(d)); if (!L.length) continue; if (L.some(x => puan(x) > 0)) n++; else if (i > 0) break; }
    return n;
  }
  function degerHafta() {   // pazar 15.00'ten sonra bu hafta, pazartesi–salı geçen hafta değerlendirmesi
    if (!RH.plan || !RH.plan.yayin) return null; const s = simdi(), g = gunIdx(s), bu = iso(pzt(s));
    if (g === 6 && s.getHours() >= 15 && !rhWoku(bu).deger) return bu;
    const once = new Date(pzt(s)); once.setDate(once.getDate() - 7); const ok_ = iso(once), bitis = new Date(pzt(s));
    if (g <= 1 && !rhWoku(ok_).deger && new Date(RH.plan.yayin) < bitis) return ok_;
    return null;
  }
  const ALEV = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#ffb867" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.2 1-3.6 2.2-4.8.3 1.6 1.2 2.6 2.3 2.8C11 8.5 11.2 5.6 12 3z"/></svg>';
  function rpUstCiz(hk) {
    const k = $('#rplan'); if (!k) return; const P = RH.plan;
    if (!P || !P.veri) { k.innerHTML = ''; return; }
    const W = rhWoku(hk), dh = iso(PL.hafta) === iso(pzt(simdi())) ? degerHafta() : null, D_ = PL.deg || {};
    const zorL = [...new Set((P.veri.gorevler || []).map(x => x.ders))];
    k.innerHTML = `<div class="rp-kart"><div class="rp-bas"><div><h2>${ozel() ? 'Öğretmeninle hazırladığın plan' : 'Rehberlik servisiyle hazırladığın plan'}</h2><div class="alt"><b>${RHAD()}</b> etiketli görevler. Dokun: işaretle, taşı, kısalt.</div></div>
        <button class="rp-yogun ${W.yogun ? 'acik' : ''}" data-pyogun="1"><i></i><span>Yoğun hafta<small>${W.yogun ? 'süreler ve sayfalar yarıya indi' : 'sınav / ödev haftası'}</small></span></button></div>
      ${P.veri.not ? `<div class="rp-not">${esc(P.veri.not)}</div>` : ''}</div>
      ${dh ? `<div class="rp-deger"><h2>${dh === iso(pzt(simdi())) ? 'Bu hafta' : 'Geçen hafta'} nasıl geçti?</h2>
        <div class="rp-his">${[[1, 'Zor geçti'], [2, 'İdare eder'], [3, 'İyi geçti']].map(([v, t]) => `<button class="${D_.his === v ? 'secili' : ''}" data-phis="${v}">${t}</button>`).join('')}</div>
        <label>En çok neyde zorlandın? (isteğe bağlı)</label><div class="pl-cip">${zorL.concat(['Zaman', 'Odaklanma']).map(z => `<button class="${(D_.zor || []).includes(z) ? 'secili' : ''}" data-pzor="${esc(z)}">${esc(z)}</button>`).join('')}</div>
        <textarea id="plDegNot" maxlength="300" rows="2" placeholder="${ozel() ? 'Öğretmenine' : 'Rehber öğretmenine'} iletmek istediğin bir şey var mı? (isteğe bağlı)">${esc(D_.not || '')}</textarea>
        <div class="dg"><button class="birincil gonder-dug" data-pdeg="${dh}" ${D_.his ? '' : 'disabled'}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>Gönder</button></div></div>` : ''}`;
  }
  function gorevHtml(x, hk, gi) {
    const key = (x.rh ? 'r:' : 'o:') + x.id, d = durumOf(x), ac = PL.acik === key;
    const ik = { tam: '✓', kisa: '½', yarim: '½', yok: '✕' }[d] || '';
    const bugun = iso(PL.hafta) === iso(pzt(simdi())) ? gunIdx(simdi()) : -1;
    const bos = d !== 'tam' ? [...Array(7).keys()].filter(g => g !== gi && !gunGorevleri(hk, g).length) : [];   // K-592: haftanın bütün boş günleri
    return `<div class="pl-gorev d-${d || 'bos'} ${x.rh ? 'rh' : ''} ${ac ? 'acik' : ''}" style="--r:${dersRenk(x.ders)}" data-pac="${key}"><span class="pl-tik d-${d || 'bos'}">${ik}</span><i class="nokta"></i>
      <div class="ic"><b>${esc(x.ders)}${x.rh ? '' : plTurEt(x)}${x.rh ? `<em class="et-rh">${RHAD()}</em>` : ''}${x.degisti ? `<em class="et-dg">${x.telafi ? 'taşındı' : 'değiştirdin'}</em>` : ''}</b><small>${gAlt(x)}</small>${x.kisa ? `<small class="kisa">Kötü günde: ${esc(x.kisa)}</small>` : ''}${d === 'yok' && x.n ? `<small class="neden">${esc(x.n)}</small>` : ''}</div><span class="ok-ac"><ok-r></ok-r></span></div>
      ${ac ? `<div class="pl-sheet"><div class="pl-dur">${Object.entries(DURUM).filter(([k_]) => k_ !== 'yok' && (k_ !== 'kisa' || x.kisa)).map(([k_, [ad]]) => `<button data-pd="${k_}" class="d-${k_} ${d === k_ ? 'secili' : ''}">${ad}</button>`).join('')}</div>
        ${d === 'yok' ? `<div class="pl-neden"><small>Neden yapamadın?</small><div class="pl-cip">${NEDEN.map(n => `<button data-pn="${esc(n)}" class="${x.n === n ? 'secili' : ''}">${esc(n)}</button>`).join('')}</div></div>` : ''}
        ${PL.bosAc === key ? `<div class="pl-serbest"><small>Hangi boş gününe taşınsın?</small>${bos.length ? `<div class="pl-cip">${bos.map(g => `<button data-ptel="${g}">${GUN[g]}</button>`).join('')}</div>` : '<div class="soluk kucuk">Bu hafta boş gün yok.</div>'}</div>` : ''}<div class="pl-alt">${d !== 'tam' ? `<button data-pbos="1" class="${PL.bosAc === key ? 'secili' : ''}">Boş günüme taşı</button>` : ''}<button data-pdz="1">${x.rh ? 'Taşı / kısalt' : 'Düzenle'}</button>${d ? '<button data-pgeri="1">İşareti kaldır</button>' : ''}<button data-psil2="1" class="sil">${x.rh ? 'Bu hafta çıkar' : 'Sil'}</button></div></div>` : ''}`;
  }
  function ozOyunCiz() {   // 14 Aralık 2026: özel ders öğrencisi ana ekranı görmez; Atlas Arena ve Oyunlar kutuları plan ekranının üstünde
    const k = $('#ozOyun'); if (!k) return; if (!ozel()) { k.innerHTML = ''; k.classList.add('gizli'); return; }
    const kt = (id, ik, renk, ad, alt) => `<button data-ozgit="${id}">${yeniGoster(id) ? '<span class="zarf etiket" data-yenietk>YENİ</span>' : ''}<i class="ik" style="--c:${renk}">${svg(ik)}</i><b>${ad}</b><small>${alt}</small></button>`;
    const h = kt('arena', 'arena', '#22e8ff', 'Atlas Arena', 'Canlı bilgi yarışması') + kt('oyun', 'oyun', '#ffd43b', 'Oyunlar', 'Satranç · Mangala');
    if (k.dataset.h !== h) { k.dataset.h = h; k.innerHTML = h; yeniIzle(k); } k.classList.remove('gizli');
    k.onclick = ev => { const b = ev.target.closest('[data-ozgit]'); if (!b) return; const id = b.dataset.ozgit; yeniGorduYaz(id); yeniBu().delete(id); k.dataset.h = ''; if (id === 'arena') return arenaAc(); if (id === 'oyun') return oyunAc(); };
  }
  function ozMesajCiz() {   // K-598 / K-753: özel ders öğrencisine öğretmen mesajları plan ekranının üstünde; öğrenci yanıt yazar
    const k = $('#ozMesaj'); if (!k) return; if (!ozel() || (!RH.mesajlar.length && !(RH.plan && RH.plan.yayin))) { k.innerHTML = ''; return; }
    const yeni = new Set(RH.mesajlar.filter(m => !m.okundu && !m.ben).map(m => m.id)); RH.yeniGor = new Set([...(RH.yeniGor || []), ...yeni]);
    k.innerHTML = rhSohbetHtml('Öğretmeninle mesajlar', 6, RH.yeniGor);
    if (yeni.size) rhYukle(true);
  }
  // 19 Aralık 2026: Ödevlerim — öğretmenin verdiği ödevlerin günlük görevleri; öğrenci çek listeden işaretler (yapılmayan gün sonraki günlerde "gecikti" olarak kalır).
  const OD = { L: null, bugun: '', yuk: null, acik: new Set(), gunAc: new Set(), tut: new Map(), bek: new Set() };   // acik: Sonraki günlerde açılmış günler
  const OD_KAY = { umal: 'UMAL Kitabı', meb: 'MEB Kitabı', kitap: 'Kitap', pdf: 'Atlas PDF', etkinlik: 'Etkinlik', link: 'Video' }, odKayAd = o => o.kaynak === 'link' ? 'Video' : (o.kaynak_ad || OD_KAY[o.kaynak] || ''), odVid = o => o.kaynak === 'link' && /^https:\/\/[^\s<>"]+$/i.test(o.kaynak_ad || ''), OD_GA = ['Paz', 'Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cmt'];
  // 23 Aralık 2026: öğretmenin ödeve yüklediği PDF (gunler[].dosya)
  const odPdf = o => { const y = ((o.gunler || []).find(g => g && /^odev\/[\w-]+\.pdf$/.test(g.dosya || '')) || {}).dosya; return y ? sb.storage.from('umal-testler').getPublicUrl(y).data.publicUrl : ''; };
  const odPdfBag = o => { const u = odPdf(o); return u ? `<a class="od-vid od-pdfac" data-ad="${esc(o.kaynak_ad || 'PDF')}" href="${esc(u)}" target="_blank" rel="noopener noreferrer">PDF'i aç</a>` : ''; };
  const OD_RENK = ['#22e8ff', '#b06bff', '#ffb867', '#3ef08a', '#ff8a95', '#ffd166', '#7fb2ff'];
  const odGun = s => { const [y, m, g] = String(s).split('-').map(Number), d = new Date(y, m - 1, g); return OD_GA[d.getDay()] + ' ' + g; };
  const odRenk = ders => OD_RENK[[...String(ders || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % OD_RENK.length];
  async function odYukle() { if (!S.no || !S.kod) return null; if (OD.yuk) return OD.yuk;
    OD.yuk = (async () => { try { const { data } = await sb.rpc('umal_ogrenci_odevler', { p_no: S.no, p_kod: S.kod }); if (data && data.ok) { OD.L = data.odevler || []; OD.bugun = data.bugun; } } catch (e) {} OD.yuk = null; return OD.L; })(); return OD.yuk; }
  // 19 Aralık 2026: Sonraki günlerde dokunulan günün görevleri (bugünün kartlarıyla aynı görünüm; öğrenci önceden de işaretleyebilir)
  const odGunGorev = t => { const G = []; (OD.L || []).forEach(o => (o.gunler || []).forEach(g => { if (g.t === t) G.push({ o, g, ok: (o.yapilan || []).includes(g.t), gec: false, ileri: true }); })); return G.sort((a, c) => c.o.id - a.o.id); };
  const odOzet = () => { if (!OD.L) return 'Öğretmenlerinin verdiği ödevler'; const G = odBugunKart(); return G.length ? `Bugün ${G.filter(x => x.ok).length}/${G.length} ödev` : (OD.L.length ? 'Bugün görevin yok' : 'Şu an ödevin yok'); };
  const odEk = o => `${odVid(o) ? `<a class="od-vid" href="${esc(o.kaynak_ad)}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M8 6l10 6-10 6z" fill="currentColor"/></svg>Videoyu aç</a>` : ''}${odPdfBag(o)}`;
  const odSat = x => `<button type="button" class="od-g ${x.ok ? 'ok' : ''}${x.ileri ? ' ileri' : ''}" data-odi="${x.o.id}" data-odt="${esc(x.g.t)}"><span class="od-tik" aria-hidden="true">${x.ok ? '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : ''}</span>
      <span class="od-gi"><small><i style="background:${odRenk(x.o.ders)}"></i>${esc(x.o.ders ? baslik(x.o.ders) : 'Ödev')}${x.gec ? ` · <em>${esc(odGun(x.g.t))} günün görevi</em>` : ''}</small><b>${esc(odKayAd(x.o))}${odKayAd(x.o) ? ' · ' : ''}${esc(x.g.m)}</b><span>${esc(x.o.metin)}${odVid(x.o) ? (x.ok ? ' · İzledim' : ' · İzleyince dokun, İzledim olsun') : ''}</span>${!x.ok && x.o.hatirlat && Date.now() - new Date(x.o.hatirlat) < 3 * 864e5 ? '<em class="od-hat">Öğretmenin hatırlattı</em>' : ''}</span><span class="od-tes">Teslim ${esc(odGun(x.o.teslim))}</span></button>${odEk(x.o)}`;   // 20 Aralık 2026: Link ödevinde video ayrı sekmede açılır; satıra dokunmak İzledim işaretidir   // 19 Aralık 2026: Ödevlerim ve ana sayfadaki Bugün yapman gerekenler kartı aynı satırı kullanır
  // 24 Aralık 2026: ödevler derslere göre; veriliş ve teslim tarihiyle
  // 26 Aralık 2026: ödev kartında kaynak adı ödevin adıyla aynıysa ikinci kez yazılmaz; öğretmen adı okul simgeli, yeşil, tek satır (uzunsa üç nokta)
  const odSade = t => String(t || '').toLocaleLowerCase('tr').replace(/\.pdf$/i, '').replace(/[\s_]+/g, ' ').trim();
  const odKayFarkli = o => { const k = odKayAd(o); return !!k && odSade(k) !== odSade(o.metin); };
  const odOgrSatir = ad => ad ? `<div class="od-ogr" title="${esc(ad)}"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 21h19"/><path d="M5 21V10.5l7-4.3 7 4.3V21" fill="currentColor" fill-opacity=".2"/><path d="M12 6.2V2.5l3.6 1.3L12 5.1"/><path d="M10 21v-4.5a2 2 0 0 1 4 0V21"/><circle cx="12" cy="11.3" r="1.6"/><path d="M7.3 14h1.6M15.1 14h1.6M7.3 17.2h1.6M15.1 17.2h1.6"/></svg><b class="od-ogr-ad">${esc(ad)}</b></div>` : '';
  const odUzun = t => { const d = new Date(String(t).slice(0, 10) + 'T12:00'); return d.getDate() + ' ' + AY[d.getMonth()]; };
  function odDersHtml(ustte = new Set()) {   // ustte: yukarıda kartı olan ödevler; düğmeleri orada
    const G = {}; [...OD.L].sort((a, c) => c.id - a.id).forEach(o => { const k = o.ders ? baslik(o.ders) : 'Ödev'; (G[k] || (G[k] = [])).push(o); });
    return Object.keys(G).sort((a, b) => a.localeCompare(b, tr)).map(k => `<div class="od-ders"><i style="background:${odRenk(G[k][0].ders)}"></i>${esc(k)}</div>${G[k].map(o => { const n = (o.gunler || []).length, y = (o.yapilan || []).length; const alt = ustte.has(o.id) || (odHep(o) && !Array.isArray(odGeriOku()[o.id])) ? '' : odDug(o, n === 1); return `<div class="kart ok-l${alt ? ' dg' : ''}"><div class="od-o"><div><b>${esc(o.metin)}</b>${odKayFarkli(o) ? `<span>${esc(odKayAd(o))}</span>` : ''}${odOgrSatir(o.ogretmen)}<span>${o.verilis ? 'Verildi ' + esc(odUzun(o.verilis)) + ' · ' : ''}Teslim ${esc(odUzun(o.teslim))}</span></div><em class="${y >= n ? 'tam' : ''}">${Math.min(y, n)}/${n}</em></div>${alt}</div>${odPdfBag(o)}`; }).join('')}`).join('');
  }
  // 29 Aralık 2026 (Ahmet: "İkisini de kodla"): ödev başına tek kart, "Hepsini bitirdim" (bütün günler tek istekte) ve "Geri al" (basmadan önceki işaretler)
  const OD_TIK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const odGunler = o => (o.gunler || []).filter(g => g && g.t), odKalan = o => odGunler(o).filter(g => !(o.yapilan || []).includes(g.t)), odHep = o => odGunler(o).length > 0 && !odKalan(o).length;
  const odGeriOku = () => { try { return JSON.parse(localStorage.getItem('umalOdGeri:' + S.no) || '{}') || {}; } catch (e) { return {}; } };
  const odGeriYaz = (id, L) => { const G = odGeriOku(), V = new Set((OD.L || []).map(o => String(o.id))); Object.keys(G).forEach(k => { if (!V.has(k)) delete G[k]; }); if (L) G[id] = L; else delete G[id]; try { localStorage.setItem('umalOdGeri:' + S.no, JSON.stringify(G)); } catch (e) {} };
  // Kart yerinde dursun: işaretlenen ödev, ekran yeniden açılana kadar listede ve aynı sırada kalır (tut: id → basılmadan önce günü kalmış mıydı)
  const odTut = o => { if (!OD.tut.has(o.id)) { const b = OD.bugun || iso(simdi()); OD.tut.set(o.id, odKalan(o).some(g => g.t < b)); } };
  function odBugunKart() { const b = OD.bugun || iso(simdi()), K = [];
    (OD.L || []).forEach(o => { if (o.teslim < b) return; const g = odGunler(o).find(x => x.t === b) || null, gec = odKalan(o).filter(x => x.t < b); if (!g && !gec.length && !OD.tut.get(o.id)) return;
      K.push({ o, g, gec, ok: !gec.length && (!g || (o.yapilan || []).includes(g.t)), once: OD.tut.has(o.id) ? OD.tut.get(o.id) : gec.length > 0 }); });
    return K.sort((a, c) => (c.once - a.once) || (c.o.id - a.o.id)); }
  const odDug = (o, gunsuz) => { const hep = odHep(o), geri = hep && Array.isArray(odGeriOku()[o.id]), ac = OD.gunAc.has(o.id), bek = OD.bek.has(o.id) ? ' disabled' : '';
    const D = [hep ? (geri ? `<button type="button" class="ok-b" data-odgeri="${o.id}"${bek}>Geri al</button>` : '') : `<button type="button" class="ok-b ana" data-odhep="${o.id}"${bek}>Hepsini bitirdim</button>`, gunsuz ? '' : `<button type="button" class="ok-b" data-odgs="${o.id}" aria-expanded="${ac}">${ac ? 'Günleri gizle' : 'Günleri göster'}</button>`].filter(Boolean);
    return (ac && !gunsuz ? `<div class="ok-gs">${odGunler(o).map(g => { const y = (o.yapilan || []).includes(g.t); return `<button type="button" class="ok-g${y ? ' ok' : ''}" data-odi="${o.id}" data-odt="${esc(g.t)}" aria-pressed="${y}"><span class="od-tik" aria-hidden="true">${y ? OD_TIK : ''}</span><b>${esc(odGun(g.t))}</b><span>${esc(g.m || '')}</span></button>`; }).join('')}</div>` : '') + (D.length ? `<div class="ok-d">${D.join('')}</div>` : ''); };
  // x: { o, g: bugünün görevi (yoksa null), gec: işaretlenmemiş geçmiş günler, kisa: takvim yaprağındaki dar kart }
  const odKart = x => { const o = x.o, n = odGunler(o).length, hep = odHep(o), ok = x.g ? (o.yapilan || []).includes(x.g.t) : hep, bas = x.g ? `button type="button" data-odi="${o.id}" data-odt="${esc(x.g.t)}" aria-pressed="${ok}"` : 'div', kay = odKayFarkli(o) ? odKayAd(o) : '', tek = n === 1 && x.g;
    const alt = hep && n > 1 ? `<span class="ye">Hepsi işaretlendi · ${n} / ${n}</span>` : x.gec.length ? `<span class="sa">${x.g ? (x.gec.length === 1 ? 'Önceki gün işaretlenmedi' : `Önceki ${x.gec.length} gün işaretlenmedi`) : x.gec.length + ' gün işaretlenmedi'}</span>` : hep ? '<span class="ye">İşaretlendi</span>' : '';
    return `<div class="ok-k${hep ? ' bit' : ''}"><${bas} class="ok-u">${x.g || hep ? `<span class="od-tik${ok ? ' dolu' : ''}" aria-hidden="true">${ok ? OD_TIK : ''}</span>` : ''}<span class="ok-y"><span class="ok-bs"><small><i style="background:${odRenk(o.ders)}"></i>${esc(o.ders ? baslik(o.ders) : 'Ödev')}</small><span class="od-tes">Teslim ${esc(odGun(o.teslim))}</span></span><b>${esc(o.metin)}</b>${kay ? `<span>${esc(kay)}</span>` : ''}${x.g ? `<span>Bugün: ${esc(x.g.m || '')}${odVid(o) ? (ok ? ' · İzledim' : ' · İzleyince dokun, İzledim olsun') : ''}</span>` : ''}${tek && !x.gec.length ? '' : alt}${!ok && o.hatirlat && Date.now() - new Date(o.hatirlat) < 3 * 864e5 ? '<em class="od-hat">Öğretmenin hatırlattı</em>' : ''}</span></${x.g ? 'button' : 'div'}>${odEk(o)}${tek ? '' : odDug(o, n === 1 || (x.kisa && !x.gec.length && !OD.tut.get(o.id)))}</div>`; };
  function odCiz() {
    const E = $('#odIc'); if (!E) return;
    if (!OD.L) { E.innerHTML = '<div class="kart soluk">Yükleniyor…</div>'; return; }
    const b = OD.bugun, G = odBugunKart(), ok = G.filter(x => x.ok).length, ustte = new Set(G.map(x => x.o.id));
    const sat = odSat;
    const ileri = []; for (let i = 1; i <= 3; i++) { const d = new Date(b); d.setDate(d.getDate() + i); const t = d.toISOString().slice(0, 10), n = (OD.L || []).reduce((a, o) => a + (o.gunler || []).filter(g => g.t === t).length, 0); if (n) ileri.push([t, n]); }
    E.innerHTML = `<div class="kart od-ust"><b>Bugün · ${esc(odGun(b))}</b><div class="od-bar"><i style="width:${G.length ? Math.round(ok / G.length * 100) : 0}%"></i></div><small>${G.length ? `${ok} / ${G.length} ödev` : 'Bugün için görev yok'}</small></div>
      ${G.map(odKart).join('')}
      ${ileri.length ? `<div class="od-bas">Sonraki günler</div>${ileri.map(([t, n]) => { const ac = OD.acik.has(t); return `<button type="button" class="kart od-ileri${ac ? ' acik' : ''}" data-odgun="${esc(t)}" aria-expanded="${ac}"><b>${esc(odGun(t))}</b><span>${n} görev<ok-r class="t"></ok-r></span></button>${ac ? odGunGorev(t).map(sat).join('') : ''}`; }).join('')}` : ''}
      ${(OD.L || []).length ? `<div class="od-bas">Derslere göre ödevlerim</div>${odDersHtml(ustte)}` : '<div class="kart soluk">Şu an ödevin yok.</div>'}`;
  }
  // 19 Aralık 2026: ana sayfada en üstte "Bugün yapman gerekenler" (bugünkü ve önceki günlerden kalan görevler; dokununca işaretlenir)
  function odAnaHtml() { if (!OD.L || !OD.L.length) return ''; const G = odBugunKart(); if (!G.length) return '';
    const ok = G.filter(x => x.ok).length;
    return `<div class="od-ana${ok === G.length ? ' tamam' : ''}${odAnaKucuk() ? ' kucuk' : ''}" id="odAna"><div class="od-a-bas" role="button" tabindex="0" aria-expanded="${!odAnaKucuk()}"><i class="ik" style="--c:#ff9a3a">${svg('odev')}</i><span><b>Bugün yapman gerekenler</b><small>${ok === G.length ? 'Bugünkü görevlerin bitti' : G.length + ' ödev'}</small></span><em>${ok} / ${G.length}</em></div>${G.slice(0, 3).map(odKart).join('')}${G.length > 3 ? `<div class="od-a-fazla">+${G.length - 3} ödev daha</div>` : ''}<button type="button" class="od-a-git" data-git="odev">Ödevlerime git<ok-r class="t"></ok-r></button></div>`; }
  // 19 Aralık 2026: başlık satırına dokununca kart küçülür / açılır; o gün için bu cihazda hatırlanır, ertesi gün açık başlar
  const odAnaGun = () => OD.bugun || iso(simdi());
  const odAnaKucuk = () => { try { return localStorage.getItem('umalOdAnaKucuk') === odAnaGun(); } catch (e) { return false; } };
  document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('#odAna .od-a-bas'); if (!b) return; const k = !odAnaKucuk();
    try { k ? localStorage.setItem('umalOdAnaKucuk', odAnaGun()) : localStorage.removeItem('umalOdAnaKucuk'); } catch (e) {}
    const e = $('#odAna'); if (e) { e.classList.toggle('kucuk', k); b.setAttribute('aria-expanded', String(!k)); } });
  function odAnaYenile() { const e = $('#odAna'); if (!e) return; const h = odAnaHtml(); if (h) e.outerHTML = h; else e.remove(); sadeDuzen(); }
  async function odAc() { OD.tut.clear(); goster('s-odev'); window.scrollTo(0, 0); odCiz(); OD.yuk = null; await odYukle(); odCiz(); }
  document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('#odIc [data-odgun]'); if (!b) return; const t = b.dataset.odgun; OD.acik.has(t) ? OD.acik.delete(t) : OD.acik.add(t); odCiz(); });
  document.addEventListener('click', async ev => { const b = ev.target.closest && ev.target.closest('#odIc [data-odi], #odAna [data-odi], #plGunler [data-odi], #ddIc [data-odi]'); if (!b || b.disabled) return;
    const o = (OD.L || []).find(x => x.id === +b.dataset.odi), t = b.dataset.odt; if (!o) return; const yap = !(o.yapilan || []).includes(t); odTut(o); odGeriYaz(o.id, null);
    o.yapilan = yap ? [...(o.yapilan || []), t] : (o.yapilan || []).filter(x => x !== t); odCiz(); odAnaYenile(); rpCiz(); tkYenile();   // hemen görünsün; sunucu reddederse geri alınır
    try { const { data } = await sb.rpc('umal_ogrenci_odev_isaretle', { p_no: S.no, p_kod: S.kod, p_id: o.id, p_tarih: t, p_yapildi: yap }); if (!data || !data.ok) throw new Error((data && data.hata) || '');
      o.yapilan = data.yapilan || o.yapilan; odAnaYenile(); } catch (e) { o.yapilan = yap ? o.yapilan.filter(x => x !== t) : [...o.yapilan, t]; odCiz(); odAnaYenile(); rpCiz(); tkYenile(); uyar(e.message || 'İşaret kaydedilemedi. İnterneti kontrol edip tekrar dene.'); }
    odCiz(); });
  document.addEventListener('click', async ev => { const b = ev.target.closest && ev.target.closest('[data-odhep], [data-odgeri], [data-odgs]'); if (!b || b.disabled) return;
    const id = +(b.dataset.odhep || b.dataset.odgeri || b.dataset.odgs), o = (OD.L || []).find(x => x.id === id), ciz = () => { odCiz(); odAnaYenile(); rpCiz(); tkYenile(); }; if (!o) return;
    if (b.dataset.odgs) { OD.gunAc.has(id) ? OD.gunAc.delete(id) : OD.gunAc.add(id); ciz(); return; }
    if (OD.bek.has(id)) return; const geri = !!b.dataset.odgeri, once = [...(o.yapilan || [])], hedef = geri ? odGeriOku()[id] || [] : null;
    odTut(o); OD.bek.add(id); o.yapilan = geri ? [...hedef] : odGunler(o).map(g => g.t); odGeriYaz(id, geri ? null : once); ciz();   // hemen görünsün; sunucu reddederse geri alınır
    const al = () => (OD.L || []).find(x => x.id === id) || o;
    try { const { data } = await sb.rpc('umal_ogrenci_odev_toplu', { p_no: S.no, p_kod: S.kod, p_id: id, p_gunler: hedef }); if (!data || !data.ok) throw new Error((data && data.hata) || ''); al().yapilan = data.yapilan || []; }
    catch (e) { al().yapilan = once; odGeriYaz(id, geri ? hedef : null); uyar(e.message || 'İşaret kaydedilemedi. İnterneti kontrol edip tekrar dene.'); }
    OD.bek.delete(id); ciz(); });
  async function plAc() {
    goster('s-plan'); window.scrollTo(0, 0);
    ddPlanCiz();   // K-716
    ozOyunCiz();   // 14 Aralık 2026: özel ders öğrencisine Atlas Arena ve Oyunlar
    if (RH.plan && RH.plan.yayin) { try { localStorage.setItem(rpGorKey(), RH.plan.yayin); } catch (e) {} }
    if (!PL.hafta) PL.hafta = pzt(simdi());
    if (!PL.veri) { $('#plGunler').innerHTML = '<div class="kart soluk">Yükleniyor…</div>'; if (!(await plYukle())) { $('#plGunler').innerHTML = '<div class="kart soluk">Plan yüklenemedi. İnternet bağlantını kontrol edip yeniden dene.</div>'; return; } }
    plCiz();
  }
  // 19 Aralık 2026: verilen ödevlerin günlük görevleri çalışma planında, ödev verisinden çizilir (plana kopyalanmaz; işaretleme Ödevlerim ile aynı kayıt, silinemez)
  const OD_DK = { soru: 2, sayfa: 5, etkinlik: 15 };
  const odPlDk = (o, g) => g.n > 0 && OD_DK[o.birim] ? g.n * OD_DK[o.birim] : 20;
  const odPlGun = t => { const G = []; (OD.L || []).forEach(o => (o.gunler || []).forEach(g => { if (g.t === t) G.push({ o, g, ok: (o.yapilan || []).includes(g.t), dk: odPlDk(o, g) }); })); return G; };
  const odPlHtml = x => `<div class="pl-gorev od-pl d-${x.ok ? 'tam' : 'bos'}" style="--r:${dersRenk(x.o.ders ? baslik(x.o.ders) : '')}" data-odi="${x.o.id}" data-odt="${esc(x.g.t)}" role="button" tabindex="0"><span class="pl-tik d-${x.ok ? 'tam' : 'bos'}">${x.ok ? '✓' : ''}</span><i class="nokta"></i><div class="ic"><b>${esc(x.o.ders ? baslik(x.o.ders) : 'Ödev')}<em class="et-od">ÖDEV</em></b><small>${esc([odKayAd(x.o), x.g.m].filter(Boolean).join(' · '))}</small></div><span class="od-pl-dk">~${x.dk} dk</span></div>`;
  function plCiz() {
    ozMesajCiz();
    const hk = iso(PL.hafta), L = plHafta(), R = rhGorevler(hk), son = new Date(PL.hafta); son.setDate(son.getDate() + 6);
    rpUstCiz(hk);
    const OW = [...Array(7).keys()].map(i => { const d = new Date(PL.hafta); d.setDate(d.getDate() + i); return odPlGun(iso(d)); });
    const T = [...R.filter(x => !x.sil), ...L], top = T.reduce((t, x) => t + (+x.dk || 0), 0) + OW.flat().reduce((t, x) => t + x.dk, 0), ok = Math.round(T.reduce((t, x) => t + (+x.dk || 0) * puan(x), 0)) + OW.flat().filter(x => x.ok).reduce((t, x) => t + x.dk, 0), hedef = +PL.veri.hedef || (RH.plan && RH.plan.veri && +RH.plan.veri.hedef) || 0;
    const buHafta = hk === iso(pzt(simdi())), sr = buHafta ? seri() : 0;
    $('#plBaslik').textContent = `${PL.hafta.getDate()} ${PL.hafta.getMonth() !== son.getMonth() ? AY[PL.hafta.getMonth()] + ' ' : ''}– ${son.getDate()} ${AY[son.getMonth()]}`;
    $('#plAlt').textContent = buHafta ? 'Bu hafta' : (PL.hafta < pzt(simdi()) ? 'Geçmiş hafta' : 'Gelecek hafta');
    const pay = hedef ? Math.min(100, Math.round(ok * 100 / hedef)) : (top ? Math.round(ok * 100 / top) : 0);
    $('#plBar').style.width = pay + '%';
    $('#plSayi').innerHTML = `<b>${sure(ok)}</b> tamamlandı / ${hedef ? 'hedef ' + sure(hedef) : sure(top) + ' planlı'} · <b>%${pay}</b>${sr >= 2 ? `<span class="pl-seri">${ALEV} ${sr} gün üst üste</span>` : ''}`;
    $('#plHedef').innerHTML = 'Haftalık hedef:' + [0, 300, 600, 900, 1200, 1800].map(d => `<button class="${(+PL.veri.hedef || 0) === d ? 'secili' : ''}" data-ph="${d}">${d ? d / 60 + ' saat' : 'yok'}</button>`).join('');
    const SV = sinavlarim().filter(x => !bitti(x)).filter(x => (x.d - simdi()) / 864e5 < 15).slice(0, 6);
    $('#plSinav').innerHTML = SV.length ? `<div class="hafta">YAKLAŞAN SINAVLAR · plana eklemek için dokun</div><div class="pl-sinav">${SV.map((x, k) => { const g = Math.max(0, Math.ceil((new Date(x.tarih + 'T00:00') - new Date(iso(simdi()) + 'T00:00')) / 864e5)); return `<button data-psv="${k}">${esc(x.ad)}<small>${g === 0 ? 'bugün' : g === 1 ? 'yarın' : g + ' gün sonra'} · ${GUN[gunIdx(x.d)]}</small></button>`; }).join('')}</div>` : '';
    PL.sv = SV;
    const bugunIso = iso(simdi());
    $('#plGunler').innerHTML = (ozel() && window.UmalHaftaOdev ? UmalHaftaOdev.html(T.map(x => Object.assign({}, x, { d: durumOf(x) })), { hafta: PL.hafta }) : '')   // 6 Aralık 2026: özel ders — bu haftanın ödevleri (../odev-kart.js)
      + (T.length || OW.flat().length ? '' : `<div class="kart soluk" style="text-align:center">Bu hafta için plan yok. Günlerin yanındaki Ekle düğmesiyle görev ekle.${Object.keys(PL.veri.haftalar || {}).some(k => k < hk && PL.veri.haftalar[k].length) ? '<br><button class="ikincil" data-pkopya="1" style="margin-top:10px">Önceki haftanın planını kopyala</button>' : ''}</div>`)
      + GUN.map((g, gi) => {
        const d = new Date(PL.hafta); d.setDate(d.getDate() + gi); const di = iso(d), G = gunGorevleri(hk, gi), C = R.filter(x => x.sil && x.g === gi), OG = OW[gi], odk = OG.reduce((t, x) => t + x.dk, 0);
        const fd = PL.form && PL.form.g === gi;
        return `<div class="pl-gun ${di === bugunIso ? 'bugun' : ''} ${di < bugunIso ? 'gecti' : ''}"><div class="pl-gun-ust"><b>${g}</b><small>${d.getDate()} ${AY[d.getMonth()]}${G.length || OG.length ? ' · ' + (OG.length ? '~' : '') + sure(G.reduce((t, x) => t + (+x.dk || 0), 0) + odk) : ''}</small>${fd ? '' : `<button class="ekle" data-pekle="${gi}"><i><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></i>Ekle</button>`}</div>
          ${OG.map(odPlHtml).join('')}${G.filter(x => !(PL.form && PL.form.id === x.id)).map(x => gorevHtml(x, hk, gi)).join('') || (fd || OG.length ? '' : '<div class="pl-bos">Boş gün</div>')}
          ${C.map(x => `<div class="pl-cikan"><span>${esc(x.ders)} · bu hafta çıkardın</span><button data-pgerial="${esc(x.id)}">Geri al</button></div>`).join('')}
          ${fd ? plFormHtml() : ''}</div>`;
      }).join('');
  }
  function plFormHtml() {
    const f = PL.form;
    if (f.rh) return `<div class="pl-form"><b style="font-size:15px">${esc(f.ders)}</b><span class="et-rh" style="margin-left:6px">${RHAD()}</span>
      <label>Gün</label><div class="pl-cip">${GUN.map((g, i) => `<button type="button" class="${f.g === i ? 'secili' : ''}" data-pfg="${i}">${g.slice(0, 3)}</button>`).join('')}</div>
      <label>Süre</label><div class="pl-cip">${[10, 15, 20, 30, 45, 60, 90, 120].map(d => `<button type="button" class="${f.dk === d ? 'secili' : ''}" data-pfs="${d}">${sure(d)}</button>`).join('')}<span class="pl-dk"><input type="number" id="plDk" min="5" max="600" step="5" inputmode="numeric" value="${[10, 15, 20, 30, 45, 60, 90, 120].includes(f.dk) ? '' : (f.dk || '')}" placeholder="başka" aria-label="Süre, dakika">dk</span></div>
      <div class="dg"><button type="button" class="ikincil" data-pfvaz="1">Vazgeç</button><button type="button" class="birincil" data-pfekle="1">Kaydet</button></div></div>`;
    const FT = f.tur || [], DL = plYalnizDers(f);
    const KD = plKendiDers();
    // K-1076: "Ders adı" — öğrenci yazar; yazdığı dersler hatırlanır ve bir dahaki sefere burada seçilebilir (yazmadığı ders eklenmez)
    return `<div class="pl-form"><label for="plDersAd">Ders adı</label>${DL.length ? `<div class="pl-cip">${DL.map(d => `<button type="button" class="${f.ders === d && !f.dersYaz ? 'secili' : ''} ${KD.includes(d) ? 'kendi' : ''}" data-pfd="${esc(d)}">${esc(d)}${KD.includes(d) ? `<span class="pl-dsil" data-pdsil="${esc(d)}" role="button" aria-label="${esc(d)} dersini listeden çıkar">✕</span>` : ''}</button>`).join('')}</div>` : ''}
        <input type="text" id="plDersAd" maxlength="30" value="${esc(f.dersYaz || '')}" placeholder="${DL.length ? 'ya da yeni ders adı yaz' : 'ör. Matematik'}" style="margin-top:${DL.length ? 8 : 0}px">
      <label>Çalışma türü <span class="pl-ipucu">birden fazla seçebilirsin</span></label><div class="pl-cip coklu">${PL_EK.map(d => `<button type="button" class="${FT.includes(d) ? 'secili' : ''}" data-pft="${esc(d)}">${esc(d)}</button>`).join('')}</div>
      <label for="plKonu">Konu (isteğe bağlı)</label><input type="text" id="plKonu" maxlength="80" value="${esc(f.konu || '')}" placeholder="ör. Türev">
      <div class="pl-iki"><div><label for="plSoru">Soru adedi</label><input type="number" id="plSoru" min="0" max="999" inputmode="numeric" value="${f.soru || ''}" placeholder="ör. 40"></div><div><label for="plKaynak">Kaynak</label><input type="text" id="plKaynak" maxlength="40" value="${esc(f.kaynak || '')}" placeholder="kitap / yayın"></div></div>
      <label>Süre</label><div class="pl-cip">${[15, 30, 45, 60, 90, 120].map(d => `<button type="button" class="${f.dk === d ? 'secili' : ''}" data-pfs="${d}">${sure(d)}</button>`).join('')}<span class="pl-dk"><input type="number" id="plDk" min="5" max="600" step="5" inputmode="numeric" value="${[15, 30, 45, 60, 90, 120].includes(f.dk) ? '' : (f.dk || '')}" placeholder="başka" aria-label="Süre, dakika">dk</span></div>
      <div class="dg"><button type="button" class="ikincil" data-pfvaz="1">Vazgeç</button><button type="button" class="birincil" data-pfekle="1" ${f.ders || FT.length ? '' : 'disabled'}>${f.id ? 'Kaydet' : 'Ekle'}</button></div></div>`;
  }
  $('#s-plan').addEventListener('input', ev => {
    if (ev.target.id === 'plDegNot') { PL.deg = PL.deg || {}; PL.deg.not = ev.target.value; return; }
    if (!PL.form) return; if (ev.target.id === 'plDersAd') { const f_ = PL.form; f_.dersYaz = ev.target.value; f_.ders = plDersAd(ev.target.value);
      document.querySelectorAll('#s-plan [data-pfd]').forEach(x => x.classList.remove('secili')); const e_ = document.querySelector('#s-plan [data-pfekle]'); if (e_ && !f_.rh) e_.disabled = !(f_.ders || (f_.tur || []).length); return; }
    if (ev.target.id === 'plKonu') PL.form.konu = ev.target.value; else if (ev.target.id === 'plSoru') PL.form.soru = Math.max(0, Math.min(999, parseInt(ev.target.value, 10) || 0)); else if (ev.target.id === 'plKaynak') PL.form.kaynak = ev.target.value;
    else if (ev.target.id === 'plDk') { const v = parseInt(ev.target.value, 10); if (v >= 1) { PL.form.dk = Math.max(5, Math.min(600, v)); ev.target.closest('.pl-cip').querySelectorAll('[data-pfs]').forEach(x => x.classList.toggle('secili', +x.dataset.pfs === v)); } } });   // öğrenci önerisi: kendi dakikası
  $('#s-plan').addEventListener('click', ev => {
    const t = ev.target, b = t.closest('button'), hk = PL.hafta && iso(PL.hafta), y = () => { const sy = window.scrollY; plCiz(); window.scrollTo(0, sy); };
    if (!b) { const r = t.closest('[data-pac]'); if (r && PL.veri) { PL.acik = PL.acik === r.dataset.pac ? null : r.dataset.pac; PL.form = null; y(); } return; }
    if (b.id === 'plOnce' || b.id === 'plSonra') { PL.hafta.setDate(PL.hafta.getDate() + (b.id === 'plOnce' ? -7 : 7)); PL.form = null; PL.acik = null; plCiz(); return; }
    if (!PL.veri) return;
    const L = plHafta();
    // rehberlik üst kartı
    if (b.dataset.pyogun && RH.plan) { const W = rhW(hk); W.yogun = !W.yogun; rhKaydet(hk); y(); return; }
    if (b.dataset.phis) { PL.deg = Object.assign(PL.deg || {}, { his: +b.dataset.phis }); y(); return; }
    if (b.dataset.pzor) { PL.deg = PL.deg || {}; const z = new Set(PL.deg.zor || []); z.has(b.dataset.pzor) ? z.delete(b.dataset.pzor) : z.add(b.dataset.pzor); PL.deg.zor = [...z]; y(); return; }
    if (b.dataset.pdeg && RH.plan) { const W = rhW(b.dataset.pdeg); W.deger = Object.assign({ zor: [], not: '' }, PL.deg, { z: Date.now() }); PL.deg = null; rhKaydet(b.dataset.pdeg); y(); return; }
    if (b.dataset.pgerial && RH.plan) { const W = rhW(hk); if (W.degis && W.degis[b.dataset.pgerial]) delete W.degis[b.dataset.pgerial].sil; rhKaydet(hk); y(); return; }
    // görev işlemleri (açık görev)
    const ak = PL.acik, rh = ak && ak.startsWith('r:'), id = ak && ak.slice(2);
    const own = !rh && id ? L.find(z => z.id === id) : null, rx = rh ? rhGorevler(hk).find(z => z.id === id) : null;
    const rDur = v => { const W = rhW(hk); W.durum = W.durum || {}; if (v) W.durum[id] = v; else delete W.durum[id]; rhKaydet(hk); };
    const rDeg = v => { const W = rhW(hk); W.degis = W.degis || {}; W.degis[id] = Object.assign(W.degis[id] || {}, v); rhKaydet(hk); };
    if (b.dataset.pd && (own || rx)) { let k_ = b.dataset.pd; if (k_ === 'tam' && durumOf(rx || own) === 'tam') k_ = 'yok'; /* K-1077: "Yaptım"a tekrar basmak = Yapamadım */ if (rx) rDur({ d: k_, n: k_ === 'yok' ? (rx.n || '') : '' }); else { own.d = k_; own.ok = k_ !== 'yok'; if (k_ !== 'yok') own.n = ''; plKaydet(); } if (k_ !== 'yok') PL.acik = null; y(); return; }
    if (b.dataset.pn && (own || rx)) { if (rx) rDur({ d: 'yok', n: b.dataset.pn }); else { own.n = b.dataset.pn; plKaydet(); } PL.acik = null; y(); return; }
    if (b.dataset.pgeri && (own || rx)) { if (rx) rDur(null); else { own.d = ''; own.ok = false; own.n = ''; plKaydet(); } PL.acik = null; y(); return; }
    if (b.dataset.pbos) { PL.bosAc = PL.bosAc === ak ? null : ak; y(); return; }
    if (b.dataset.ptel != null && (own || rx)) { PL.bosAc = null; const g = +b.dataset.ptel; if (rx) { rDeg({ g, telafi: true }); rDur(null); } else { own.g = g; own.d = ''; own.ok = false; own.n = ''; plKaydet(); } PL.acik = null; y(); return; }
    if (b.dataset.psil2 && (own || rx)) { if (rx) rDeg({ sil: true }); else { L.splice(L.indexOf(own), 1); plKaydet(); } PL.acik = null; y(); return; }
    if (b.dataset.pdz && (own || rx)) { PL.form = rx ? { rh: true, id, g: rx.g, dk: rx.dkAyar, ders: rx.ders } : plFormAc(own); PL.acik = null; y(); return; }
    // form
    if (b.dataset.ph != null) { PL.veri.hedef = +b.dataset.ph; plKaydet(); y(); return; }
    if (b.dataset.pekle != null) { PL.form = { g: +b.dataset.pekle, dk: 45 }; PL.acik = null; y(); return; }
    if (t.closest('[data-pdsil]') && PL.form) { const d_ = t.closest('[data-pdsil]').dataset.pdsil; PL.veri.dersler = plKendiDers().filter(x => x !== d_); if (PL.form.ders === d_) PL.form.ders = ''; plKaydet(); y(); return; }   // K-1076
    if (b.dataset.pfd != null) { PL.form.ders = PL.form.ders === b.dataset.pfd && !PL.form.dersYaz ? '' : b.dataset.pfd; PL.form.dersYaz = ''; y(); return; }
    if (b.dataset.pft != null) { const T = new Set(PL.form.tur || []); T.has(b.dataset.pft) ? T.delete(b.dataset.pft) : T.add(b.dataset.pft); PL.form.tur = PL_EK.filter(t => T.has(t)); y(); return; }
    if (b.dataset.pfg != null) { PL.form.g = +b.dataset.pfg; y(); return; }
    if (b.dataset.pfs != null) { PL.form.dk = +b.dataset.pfs; y(); return; }
    if (b.dataset.pfvaz) { PL.form = null; y(); return; }
    if (b.dataset.pfekle && PL.form && PL.form.rh) { const f = PL.form, ori = (RH.plan.veri.gorevler || []).find(z => z.id === f.id) || {}, W = rhW(hk); W.degis = W.degis || {}; const c = Object.assign({}, W.degis[f.id] || {});
      if (f.g !== +ori.g) c.g = f.g; else delete c.g; if (f.dk !== +ori.dk) c.dk = f.dk; else delete c.dk; delete c.telafi; if (Object.keys(c).length) W.degis[f.id] = c; else delete W.degis[f.id]; PL.form = null; rhKaydet(hk); y(); return; }
    if (b.dataset.pfekle && PL.form && !PL.form.rh && PL.form.ders) {   // K-1076: yazılan yeni ders adı hatırlanır (aynısı varsa onun yazımı kullanılır)
      const ad_ = plDersAd(PL.form.ders), var_ = plYalnizDers().find(x => x.toLocaleLowerCase(tr) === ad_.toLocaleLowerCase(tr));
      PL.form.ders = var_ || ad_; if (!var_ && ad_) PL.veri.dersler = [...plKendiDers(), ad_].slice(-30); PL.form.dersYaz = ''; }
    if (b.dataset.pfekle && PL.form && (PL.form.ders || (PL.form.tur || []).length)) { const f = PL.form, FT = f.tur || [], g_ = { id: f.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 5), g: f.g, ders: f.ders || FT[0], tur: f.ders ? FT.slice() : FT.slice(1), konu: (f.konu || '').trim(), soru: f.soru || 0, kaynak: (f.kaynak || '').trim(), dk: f.dk || 45, ok: !!f.ok, d: f.d || '', n: f.n || '' };
      const k_ = L.findIndex(z => z.id === g_.id); if (k_ >= 0) L[k_] = g_; else L.push(g_); PL.form = null; plKaydet(); y(); return; }   // K-586: düzeltme
    if (b.dataset.pkopya) { const once = Object.keys(PL.veri.haftalar).filter(k => k < hk && PL.veri.haftalar[k].length).sort().pop(); if (once) { PL.veri.haftalar[once].forEach(x => L.push(Object.assign({}, x, { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ok: false, d: '', n: '' }))); plKaydet(); y(); } return; }
    if (b.dataset.psv != null) { const x = PL.sv[+b.dataset.psv]; if (!x) return; const gun = new Date(x.d); gun.setDate(gun.getDate() - 1);
      if (gun < new Date(iso(simdi()) + 'T00:00')) gun.setTime(new Date(iso(simdi()) + 'T12:00').getTime());
      PL.hafta = pzt(gun); const LL = plHafta(); LL.push({ id: Date.now().toString(36), g: gunIdx(gun), ders: x.ad, konu: 'Sınava hazırlık', dk: 60, ok: false }); plKaydet(); plCiz(); return; }
  });

  // ---- K-579: rehberlik servisinden mesajlar ve rehberlikle birlikte hazırlanan çalışma planı
  const RH = { plan: null, mesajlar: [], yuklendi: false };
  async function rhYukle(gordu) {
    let data = null; try { ({ data } = await sb.rpc('umal_ogrenci_rehber', { p_no: S.no, p_kod: S.kod, p_gordu: !!gordu })); } catch (e) {}
    if (!data || !data.ok) return false;
    const yerel = RH.plan && RH.yerelZ && Date.now() - RH.yerelZ < 30000 ? RH.plan.ogr : null;   // kaydedilmekte olan işaretler ezilmesin
    RH.plan = data.plan || null; if (RH.plan && yerel) RH.plan.ogr = yerel; RH.mesajlar = data.mesajlar || []; RH.yuklendi = true; return true;
  }
  const rhMesajYeni = () => RH.mesajlar.some(m => !m.okundu && !m.ben);
  const rpGorKey = () => 'umalRplan_' + S.no;
  const rpYeni = () => { if (!RH.plan || !RH.plan.yayin) return false; let g = ''; try { g = localStorage.getItem(rpGorKey()) || ''; } catch (e) {} return g !== RH.plan.yayin; };
  function rhMesajCiz(yeniler) {
    const k = $('#rhMesajlar'); if (!k) return;
    const ozAcik = ozel() && RH.plan && RH.plan.yayin;   // K-922: özel öğrenci öğretmenine ilk mesajı da yazabilir (plan yayındaysa)
    k.innerHTML = RH.mesajlar.length || ozAcik ? rhSohbetHtml(ozel() ? 'Öğretmeninle mesajlar' : 'Rehberlik servisiyle mesajlar', 10, yeniler)
      : ozel() ? '<div class="rh-mesaj rh-sohbet"><h2>Öğretmeninle mesajlar</h2><p class="soluk">Öğretmenin plan ya da mesaj gönderince buradan yazışabilirsin.</p></div>' : '';
  }
  // K-753: öğretmen / rehberlik mesajları sohbet gibi (eskiden yeniye); öğrenci yanıt yazar. Öğrencinin mesajı silinmez.
  function rhSohbetHtml(baslik_, n, yeniler) {
    const L = RH.mesajlar.slice(0, n).reverse(), z = t => esc(new Date(t).toLocaleString(tr, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }));
    return `<div class="rh-mesaj rh-sohbet"><h2>${baslik_}</h2>${L.length ? '' : '<p class="soluk kucuk">Henüz mesaj yok. Öğretmenine buradan yazabilirsin.</p>'}${L.map(m => `<div class="${m.ben ? 'ben' : ''}"><p>${esc(m.metin)}</p><small>${m.ben ? 'Sen · ' : ''}${z(m.zaman)}${m.ben ? (m.okundu ? ' · okundu' : '') : (yeniler && yeniler.has(m.id) ? '<span class="yeni_">YENİ</span>' : '')}</small></div>`).join('')}
      <div class="rh-yaz"><textarea data-rhyaz rows="1" maxlength="1000" placeholder="${ozel() ? 'Öğretmenine yaz…' : 'Rehberlik servisine yaz…'}"></textarea><button class="birincil gonder-dug" data-rhgonder aria-label="Gönder"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M13 6l6 6-6 6"/></svg>Gönder</button></div><div class="rh-yaz-b" data-rhb></div></div>`;
  }
  document.addEventListener('click', async ev => { const b = ev.target.closest && ev.target.closest('[data-rhgonder]'); if (!b) return; const kutu = b.closest('.rh-sohbet'), y = kutu && kutu.querySelector('[data-rhyaz]'), bl = kutu && kutu.querySelector('[data-rhb]'); if (!y) return;
    const t = y.value.trim(); if (!t) { y.focus(); return; } b.disabled = true; if (bl) bl.textContent = 'Gönderiliyor…'; let d = null;
    try { ({ data: d } = await sb.rpc('umal_ogrenci_rehber_yaz', { p_no: S.no, p_kod: S.kod, p_metin: t })); } catch (e) {}
    b.disabled = false; if (!d || !d.ok) { if (bl) bl.textContent = (d && d.hata) || 'Gönderilemedi; internetini kontrol et.'; return; }
    y.value = ''; await rhYukle(); ozMesajCiz(); rhMesajCiz(); const k2 = document.querySelectorAll('.rh-sohbet [data-rhb]'); k2.forEach(e => { e.textContent = '✓ Gönderildi'; }); });
  const rpCiz = () => { if (PL.veri && !$('#s-plan').classList.contains('gizli')) plCiz(); };
  const gAlt = x => [window.UmalHaftaOdev ? UmalHaftaOdev.sayfaDuzelt(x.konu) : x.konu, x.soru ? x.soru + ' soru' : '', x.kaynak, sure(+x.dk || 0)].filter(Boolean).map(esc).join(' · ');   // K-584
  const rpBugun = () => { const hk = iso(pzt(simdi())), G = rhGorevler(hk).filter(x => !x.sil && x.g === gunIdx(simdi())); return G.length ? { n: G.length, ok: G.filter(x => puan(x) > 0).length } : null; };

  // ---- K-597: acil mesaj (panelden "Öğrenci web paneli" seçilirse ekranı kaplar; "Okudum" bu cihazda kapatır)
  const ACIL = { L: [] };
  const acilOkunan = () => { try { return new Set(JSON.parse(localStorage.getItem('umalAcilOk') || '[]')); } catch (e) { return new Set(); } };
  async function acilYukle() { if (S.sinif === 'ÖZEL') return; /* K-923 */
    if (!S.kod) return; let data = null; try { ({ data } = await sb.rpc('umal_ogrenci_acil', { p_no: S.no, p_kod: S.kod })); } catch (e) {}
    if (!data || !data.ok) return; ACIL.L = data.mesajlar || []; acilGoster();
  }
  function acilGoster() {
    const ok = acilOkunan(), m = ACIL.L.find(x => !ok.has(x.id)); let el = document.getElementById('acilEkran');
    if (!m) { if (el) el.remove(); return; }
    if (el && el.dataset.id === m.id) return; if (el) el.remove();
    el = document.createElement('div'); el.id = 'acilEkran'; el.dataset.id = m.id; el.setAttribute('role', 'alertdialog');
    el.innerHTML = `<div class="acil-ic"><div class="acil-ust"><span class="acil-isik"></span>ACİL DUYURU</div>${m.baslik ? '<h1></h1>' : ''}<p></p><button class="birincil" id="acilOk">Okudum</button><small>Ümraniye Merkez Anadolu Lisesi</small></div>`;
    if (m.baslik) el.querySelector('h1').textContent = m.baslik; el.querySelector('p').textContent = m.metin || '';
    document.body.appendChild(el); sesCal('acil');
    el.querySelector('#acilOk').onclick = () => { const o = acilOkunan(); o.add(m.id); try { localStorage.setItem('umalAcilOk', JSON.stringify([...o].slice(-50))); } catch (e) {} el.remove(); acilGoster(); };
  }

  // ---- K-580: Günün sözü (her gün farklı)
  function sozCiz() {
    const L = window.SOZLER || [], k = $('#gununSozu'); if (!k || !L.length) return;
    const gun = Math.floor((Date.now() + 3 * 36e5) / 864e5), ist = new Date(Date.now() + 3 * 36e5), ad_ = String(ist.getUTCMonth() + 1).padStart(2, '0') + '-' + String(ist.getUTCDate()).padStart(2, '0');
    const AT = L.filter(x => x[1] === 'Mustafa Kemal Atatürk'), ozelGun = ['11-10', '10-29', '04-23', '05-19', '08-30'].includes(ad_) && AT.length;   // K-607: millî günlerde Atatürk'ten
    if (k.dataset.gun === String(gun) && k.innerHTML) return; k.dataset.gun = String(gun);   // K-803
    const s_ = ozelGun ? AT[(ist.getUTCFullYear() * 7 + ist.getUTCMonth()) % AT.length] : L[(gun * 97) % L.length];
    k.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="#22e8ff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 11H6.5a.5.5 0 0 1-.5-.5V7.5a.5.5 0 0 1 .5-.5h3a.5.5 0 0 1 .5.5V13c0 2-1.2 3.6-3.2 4.2"/><path d="M18 11h-3.5a.5.5 0 0 1-.5-.5V7.5a.5.5 0 0 1 .5-.5h3a.5.5 0 0 1 .5.5V13c0 2-1.2 3.6-3.2 4.2"/></svg><small>GÜNÜN SÖZÜ</small><p>${esc(s_[0])}</p><span>— ${esc(s_[1])}</span>`;
    k.insertAdjacentHTML('beforeend', TIRMAN);
  }
  const TIRMAN = '<svg class="tirman" viewBox="0 0 170 110" aria-hidden="true"><defs><linearGradient id="trG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b4f86" stop-opacity=".0"/><stop offset="1" stop-color="#2b4f86" stop-opacity=".75"/></linearGradient></defs><path d="M0 110 L60 92 L95 70 L120 52 L150 30 L170 22 L170 110Z" fill="url(#trG)"/><g fill="#0b1426"><circle cx="128" cy="22" r="4.2"/><path d="M124 27h7l3 14 6 8-2 2-7-7-1 12 4 14h-4l-5-13-4 13h-4l4-17 0-14-3 3-4 9-3-1 5-11z"/><rect x="118" y="27" width="8" height="12" rx="2.5"/><path d="M140 40l7 28" stroke="#0b1426" stroke-width="1.6"/></g></svg>';   // K-800: günün sözünde tırmanan silüet
  // K-800: çalışma serisi ve haftalık hedef (öğrencinin kendi verisinden)
  // K-1026: ana sayfada "Bugün" şeridi — şu anki / sıradaki ders, ders yoksa sonraki okul gününün ilk dersi; yakın sınav (büyük sınav kartı yoksa)
  function bsCiz() {
    const k = $('#bugunSerit'); if (!k) return;
    const P = S.program || {}, s = simdi(), g = gunIdx(s), t = s.getHours() * 60 + s.getMinutes(), saat = x => x.replace(':', '.');
    const hc = c => esc((c.ogretmen || []).map(hoca).join(', '));
    let et = '', ders = '', alt = '', zb = '', zk = '', renk = '#7ff6ff';
    const tatil = OTATIL && OTATIL.tatil && g <= 4 ? OTATIL.tatil : null;
    if (ozel() || !Object.keys(P).length) { k.classList.add('gizli'); k.innerHTML = ''; k.dataset.h = ''; return; }
    const BD = g <= 4 && !tatil ? bugunDersleri() : [], su = BD.find(x => x.d === 'simdi'), sr = BD.find(x => x.d === 'sira');
    if (su) { const c = P[g + '-' + su.n], [, b] = zil(g, su.n), sn = BD.find(x => x.n > su.n);
      et = 'Şu an · ' + su.n + '. ders'; ders = esc(su.ders); alt = sn ? 'Sonra ' + esc(sn.ders) : 'Bugünün son dersi'; zb = saat(b); zk = 'biter'; renk = dersRenk(su.ders); }
    else if (sr) { const c = P[g + '-' + sr.n], kal = dk(sr.a) - t;
      et = 'Sıradaki ders · ' + sr.n + '. ders'; ders = esc(sr.ders); alt = hc(c) || (sr.n + '. ders'); zb = kal <= 60 ? kal + ' dk' : saat(sr.a); zk = kal <= 60 ? 'sonra' : 'başlar'; renk = dersRenk(sr.ders); }
    else { k.classList.add('gizli'); k.innerHTML = ''; k.dataset.h = ''; return; }   // 19 Aralık 2026: "Yarın / Pazartesi ilk ders" kartı kaldırıldı; okul günü Şu an / Sıradaki ders kalır
    if (!ders) { k.classList.add('gizli'); k.innerHTML = ''; k.dataset.h = ''; return; }
    let sv = '';
    if ($('#bugunKart').classList.contains('gizli')) { const nx = sinavlarim().filter(x => !bitti(x))[0];
      if (nx) { const gun = Math.round((new Date(nx.tarih + 'T12:00') - new Date(iso(s) + 'T12:00')) / 864e5); if (gun <= 14) sv = `<span class="bs-sv"><i></i>Sıradaki sınav · <b>${esc(nx.ad)}</b> · ${gun <= 0 ? 'bugün ' + saat(nx.bas) : gun === 1 ? 'yarın' : gun + ' gün sonra'}</span>`; } }
    const h = `<button type="button" class="bs-ic" style="--r:${renk}"><span class="bs-z"><b>${zb}</b><small>${zk}</small></span><span class="bs-m"><small>${et}</small><b>${ders}</b><span>${alt}</span></span><svg class="bs-ok" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9.5 6 6 6-6 6"/></svg></button>${sv}`;
    if (k.dataset.h !== h) { k.dataset.h = h; k.innerHTML = h; k.querySelector('.bs-ic').onclick = () => { const b = document.createElement('button'); b.dataset.git = 's-program'; $('#kutular').appendChild(b); try { b.click(); } finally { b.remove(); } }; }
    k.classList.remove('gizli');
  }
  // K-1026: uzun ekranda kutuların altında boşluk kalmasın — satır aralığı açılır (en çok 20 px), Bugün şeridi ve Günün sözü alt çubuğun hemen üstüne yaslanır.
  // Kısa ekranda hiçbir şey değişmez. Yükseklik 100svh'den ölçülür (Safari araç çubuğu açılıp kapanınca oynamaz).
  const AD = { p: null, w: 0 };
  // K-1027: kutu sayısı tek olunca son sırada yalnız kalan kutu tam satır olur (yanında boş yer kalmaz). Yalnız telefonda (iki sütunlu düzen).
  function tekKutu(K) {
    K.querySelectorAll(':scope > .k-tam').forEach(e => e.classList.remove('k-tam'));
    if (!document.body.classList.contains('ogr-alt') || getComputedStyle(K).gridTemplateColumns.split(' ').length !== 2) return;
    const S_ = new Map(); [...K.children].forEach(e => { if (!e.offsetParent) return; const t = e.offsetTop; S_.set(t, (S_.get(t) || []).concat(e)); });
    // 19 Aralık 2026: tek kalan kutu tam satıra yayılmaz (normal kutu kalır)
  }
  function anaDuzen() {
    const L = $('#liste'), K = $('#kutular'); if (!L || !K) return;
    if (!L.classList.contains('gizli')) tekKutu(K);
    const kapat = () => { L.classList.remove('uzun'); L.style.removeProperty('--liste-min'); K.style.removeProperty('--k-ek'); };
    if (!document.body.classList.contains('ogr-alt') || L.classList.contains('gizli') || ozel()) { kapat(); return; }
    if (!AD.p) { AD.p = document.createElement('div'); AD.p.style.cssText = 'position:fixed;left:0;top:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none'; document.body.appendChild(AD.p); }
    kapat(); const H = AD.p.offsetHeight || innerHeight, ab = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--alt-bos')) || 132;
    const r = L.getBoundingClientRect(), ust = r.top + scrollY, bos = H - ab - (r.bottom + scrollY);
    if (bos < 24) return;
    const sat = new Set([...K.children].filter(e => e.offsetParent).map(e => e.offsetTop)).size;
    if (sat > 1) K.style.setProperty('--k-ek', Math.min(20, Math.floor(bos * .6 / (sat - 1))) + 'px');
    L.style.setProperty('--liste-min', Math.floor(H - ab - ust) + 'px'); L.classList.add('uzun');
  }
  try { const ro = new ResizeObserver(() => { cancelAnimationFrame(AD.r); AD.r = requestAnimationFrame(anaDuzen); });   // ana sayfada bir kart açılıp kapanınca (bildirim, duyuru, gezi) yerleşim yeniden hesaplanır
    ['#kutular', '#anaBugun', '#anaDort', '#anaBas', '#anketUst', '#tzAnaKart', '#bugunKart', '#rvAnaKart', '#duyAnaKart', '#bldKart', '#obilKart', '#gbAnaKart', '#selam', '#klipKart', '#gununSozu', '#bugunSerit'].forEach(q => { const e = $(q); if (e) ro.observe(e); }); } catch (e) {}
  addEventListener('resize', () => { if (innerWidth === AD.w) return; AD.w = innerWidth; clearTimeout(AD.t); AD.t = setTimeout(anaDuzen, 250); });
  addEventListener('orientationchange', () => setTimeout(anaDuzen, 500));
  function seriCiz() { const k = $('#seriKart'); if (!k || ozel() && !PL.veri) { if (k) k.classList.add('gizli'); return; }
    const gunler = new Set((SO.L || []).map(x => x.t)), bugun = simdi(); let plVar = false;
    const plGun = d => { try { const G = gunGorevleri(iso(pzt(d)), gunIdx(d)); if (G.length) plVar = true; return G.some(x => puan(x) > 0); } catch (e) { return false; } };
    const aktif = d => gunler.has(iso(d)) || plGun(d);
    let n = 0; const d = new Date(bugun); d.setHours(12, 0, 0, 0); if (!aktif(d)) d.setDate(d.getDate() - 1);
    for (let i = 0; i < 60 && aktif(d); i++) { n++; d.setDate(d.getDate() - 1); }
    let top = 0, ok = 0; try { const hk = iso(pzt(bugun)); for (let g = 0; g < 7; g++) { const G = gunGorevleri(hk, g); top += G.length; ok += G.filter(x => puan(x) > 0).length; } } catch (e) {}
    if (top) plVar = true; const yuz = top ? Math.round(ok * 100 / top) : 0;
    const ATES = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.5 2.5c.6 3.2-1.6 4.9-3 6.6-1.6 1.9-2.7 3.6-2.7 6a5.2 5.2 0 0 0 10.4 0c0-2.2-1-3.7-1.9-4.9-.3 1.4-1.1 2.5-2.2 2.9.6-3.2-.3-7.1-.6-10.6z" opacity=".95"/><path d="M12 21a2.8 2.8 0 0 1-2.8-2.8c0-1.6 1.3-2.6 2.1-3.7.3 1 .9 1.5 1.6 1.7.7-.6 1-1.4 1-2.3 1 1.1 1.7 2.2 1.7 3.6A2.8 2.8 0 0 1 12 21z" fill="#fff4c2"/></svg>';
    const HEDEF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="13" r="8"/><circle cx="11" cy="13" r="4.5"/><circle cx="11" cy="13" r="1.2" fill="currentColor"/><path d="M11 13 19 5M16 4.5V8h3.5"/></svg>';
    const h_ = `<button type="button" data-seri="seri" style="--c:#ffb340"><span class="ri">${ATES}</span><span><small>Çalışma serin</small><b class="${n ? '' : 'az'}" style="color:#ffd166">${n ? n + ' gün' : 'Bugün başla'}</b></span></button><span class="ay"></span>
      <button type="button" data-seri="hedef" style="--c:#7fb2ff"><span class="ri">${HEDEF}</span><span style="flex:1;min-width:0"><small>Haftalık hedef</small>${plVar ? `<b style="color:#7fe9ff">%${yuz}</b><span class="cubuk"><i style="width:${yuz}%"></i></span>` : '<b class="az" style="color:#7fe9ff">Haftanı planla</b>'}</span></button>`;
    k.classList.remove('gizli'); if (k.dataset.h === h_) return; k.dataset.h = h_; k.innerHTML = h_;   // K-803: değişmediyse yeniden çizilmez
    k.querySelector('[data-seri="seri"]').onclick = () => { if (soAktif()) { const b = document.createElement('button'); b.dataset.git = 'soru'; $('#kutular').appendChild(b); try { b.click(); } finally { b.remove(); } } else plAc(); };
    k.querySelector('[data-seri="hedef"]').onclick = () => plAc(); }
  // K-89x: masaüstünde 3 sütunlu ana sayfada son satırdaki tek/çift kutu satırı doldurur (yarım boşluk kalmaz)
  function izgDoldur(el) { if (!el) return; const L = [...el.children].filter(c => !c.classList.contains('genis') && c.offsetParent !== null);
    el.querySelectorAll(':scope > .iz-2, :scope > .iz-3').forEach(c => c.classList.remove('iz-2', 'iz-3')); const r = L.length % 3, son = L[L.length - 1];
    if (son && r === 1) son.classList.add('iz-3'); else if (son && r === 2) son.classList.add('iz-2'); }
  ['kutular', 'rhKutular'].forEach(id => { const el = document.getElementById(id); if (!el) return; let z = 0; const f = () => { cancelAnimationFrame(z); z = requestAnimationFrame(() => izgDoldur(el)); };
    try { new MutationObserver(m => { if (m.some(x => x.type === 'childList')) f(); }).observe(el, { childList: true }); } catch (e) {} f(); });
  // 30 Aralık 2026 (Ahmet: "Bildirimler de en üstte sağa alınabilir"): okunmamış bildirim ve duyuru sayısı yalnız zilde; ana sayfadaki kırmızı şerit kalktı.
  // Duyurunun bildirimi de kutudaysa iki kez sayılmaz. Zil ekranında iki sekme: Bildirimler ve Duyurular.
  const duyKalan = () => Math.max(0, DY.L.filter(d => !d.okundu).length - BL.L.filter(x => !x.okundu && String(x.url || '').startsWith('/ogrenci/#git=duy')).length);
  const zilSay = () => S.kod && S.sinif !== 'ÖZEL' ? ((BL && BL.n) || 0) + duyKalan() : 0;
  function blSekCiz() { const a = $('#s-duy').classList.contains('gizli') ? 'bild' : 'duy', nb = BL.n || 0, nd = DY.L.filter(d => !d.okundu).length, no = n => n ? ` <b>${n > 99 ? '99+' : n}</b>` : '';
    const h = `<button type="button" data-blsek="bild" aria-pressed="${a === 'bild'}" class="${a === 'bild' ? 'secili' : ''}">Bildirimler${no(nb)}</button><button type="button" data-blsek="duy" aria-pressed="${a === 'duy'}" class="${a === 'duy' ? 'secili' : ''}">Duyurular${no(nd)}</button>`;
    document.querySelectorAll('.bl-sek').forEach(k => { if (k.dataset.h !== h) { k.dataset.h = h; k.innerHTML = h; } }); }
  // sekme değişimi ekran yığınına yazılmaz: Geri, zile basılan ekrana döner
  document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('.bl-sek [data-blsek]'); if (!b || b.classList.contains('secili')) return;
    if (YIGIN[YIGIN.length - 1] === (b.dataset.blsek === 'duy' ? 's-duy' : 's-bild')) YIGIN.pop();
    geriDonus = true; try { if (b.dataset.blsek === 'duy') { blUrlOku('duy'); dyAc(); } else blAc(); } finally { geriDonus = false; } blSekCiz(); });
  document.addEventListener('umal-ekran', () => { try { blSekCiz(); } catch (e) {} });
  function zilCiz() { const z = $('#zilUst'); if (!z) return; z.classList.toggle('gizli', !S.kod || S.sinif === 'ÖZEL'); const n = zilSay(); blSekCiz(); const d = z.querySelector('.zil-nokta'); if (d) { d.classList.toggle('gizli', !n); d.classList.add('sayili'); d.textContent = n > 99 ? '99+' : n ? String(n) : ''; } }
  if ($('#zilUst')) $('#zilUst').onclick = () => blAc();
  if ($('#ayarUst')) $('#ayarUst').onclick = () => ayAc();   // 30 Aralık 2026: bilgisayarda alt çubuk yok; Ayarlar üst şeritten açılır (Uyarı sesi de orada)
  const plBugun = () => { if (!PL.veri && !RH.plan) return null; const G = gunGorevleri(iso(pzt(simdi())), gunIdx(simdi())); return { n: G.length, ok: G.filter(x => puan(x) > 0).length }; };

  // ---- K-572: Soru takibi (11 ve 12. sınıflar; YKS dersleri + Paragraf ve Problemler ayrı)
  const SO_TYT = ['Paragraf', 'Problemler', 'Türkçe', 'Matematik', 'Geometri', 'Fizik', 'Kimya', 'Biyoloji', 'Tarih', 'Coğrafya', 'Felsefe', 'Din Kültürü'];
  const SO_AYT = ['AYT Matematik', 'AYT Geometri', 'AYT Fizik', 'AYT Kimya', 'AYT Biyoloji', 'Edebiyat', 'AYT Tarih', 'AYT Coğrafya', 'Felsefe Grubu', 'İngilizce (YDT)'];
  const SO_RENK = { 'Paragraf': '#ff9a3a', 'Problemler': '#ffd166', 'Türkçe': '#ff6b8a', 'Matematik': '#22e8ff', 'Geometri': '#5aa8ff', 'Fizik': '#7c8cff', 'Kimya': '#3ef08a', 'Biyoloji': '#7bd88f', 'Tarih': '#ffb26b', 'Coğrafya': '#f4a261', 'Felsefe': '#c3a6ff', 'Din Kültürü': '#e9c46a',
    'AYT Matematik': '#00b8d9', 'AYT Geometri': '#3d8bfd', 'AYT Fizik': '#9b6bff', 'AYT Kimya': '#2bd17e', 'AYT Biyoloji': '#5cc96b', 'Edebiyat': '#ff4f7b', 'AYT Tarih': '#ff9f57', 'AYT Coğrafya': '#e98a4d', 'Felsefe Grubu': '#b28dff', 'İngilizce (YDT)': '#ff7ab6' };
  const soRenk = d => SO_RENK[d] || '#7ff6ff';
  const soAktif = () => /^1[12]-/.test(S.sinif || '') || ozel();
  const SO = { L: null, per: 'hafta', ref: null, form: null };
  const soNet = x => (x.do || 0) - (x.y || 0) / 4;
  const sayi1 = v => (Math.round(v * 10) / 10).toLocaleString(tr);
  function soAralik(per, ref) {
    const r = new Date(ref); r.setHours(12, 0, 0, 0);
    if (per === 'gun') return [iso(r), iso(r)];
    if (per === 'hafta') { const a = pzt(r), b = new Date(a); b.setDate(b.getDate() + 6); return [iso(a), iso(b)]; }
    const a = new Date(r.getFullYear(), r.getMonth(), 1, 12), b = new Date(r.getFullYear(), r.getMonth() + 1, 0, 12); return [iso(a), iso(b)];
  }
  function soOnceki(per, r0, a, b) {   // süren dönem: önceki dönemin aynı gün sayısıyla karşılaştır (ör. Pzt–Sal ile geçen Pzt–Sal)
    const [oa, ob] = soAralik(per, r0), bugun = iso(simdi()); if (b < bugun || per === 'gun') return [oa, ob];
    const n = Math.round((new Date(bugun + 'T12:00') - new Date(a + 'T12:00')) / 864e5), e = new Date(oa + 'T12:00'); e.setDate(e.getDate() + n); const k = iso(e); return [oa, k < ob ? k : ob];
  }
  function soIstat(a, b) {
    const K = (SO.L || []).filter(x => x.t >= a && x.t <= b), s = { n: 0, d: 0, y: 0, b: 0, net: 0, dk: 0, dkn: 0, gun: new Set(), ders: {}, gunluk: {} };
    K.forEach(x => { const n = (x.do || 0) + (x.y || 0) + (x.b || 0); s.n += n; s.d += x.do || 0; s.y += x.y || 0; s.b += x.b || 0; s.net += soNet(x); if (x.dk) { s.dk += x.dk; s.dkn += n; } s.gun.add(x.t);
      const D_ = s.ders[x.d] = s.ders[x.d] || { n: 0, d: 0, y: 0, b: 0, net: 0 }; D_.n += n; D_.d += x.do || 0; D_.y += x.y || 0; D_.b += x.b || 0; D_.net += soNet(x);
      const G = s.gunluk[x.t] = s.gunluk[x.t] || { n: 0, net: 0 }; G.n += n; G.net += soNet(x); });
    s.acc = s.n ? Math.round(s.d * 100 / s.n) : 0; s.K = K; return s;
  }
  async function soYukle() {
    if (SO.L) return true;
    let data = null; try { ({ data } = await sb.rpc('umal_ogrenci_soru_al', { p_no: S.no, p_kod: S.kod, p_gun: 400 })); } catch (e) {}
    if (!data || !data.ok) return false; SO.L = data.kayitlar || []; return true;
  }
  // ---- K-619: Notlarım — öğretmenin yayınladığı sınav notları (yalnız kendi notun)
  const NO = { L: [] };
  const noGorKey = () => 'umalNotGor_' + S.no;
  const noGorulen = () => { try { return new Set(JSON.parse(localStorage.getItem(noGorKey()) || '[]')); } catch (e) { return new Set(); } };
  const noAnahtar = n => n.id + '|' + n.not;   // not değişirse yeniden "yeni" sayılır
  const noYeni = () => { const g = noGorulen(); return NO.L.filter(n => !g.has(noAnahtar(n))); };
  async function noYukle() {
    if (!S.kod || ozel()) return false; let data = null; try { ({ data } = await sb.rpc('umal_ogrenci_notlar', { p_no: S.no, p_kod: S.kod })); } catch (e) {}
    if (!data || !data.ok) return false; const e = JSON.stringify(NO.L); NO.L = data.notlar || []; return e !== JSON.stringify(NO.L);
  }
  const noRenk = v => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? '#9fb3cf' : n >= 85 ? '#3ef08a' : n >= 70 ? '#22e8ff' : n >= 50 ? '#ffd166' : '#ff9a3a'; };
  const noYaz = v => ({ G: 'Girmedi', GM: 'Girmedi', M: 'Muaf', MZ: 'Mazeretli', K: 'Kopya' }[String(v).toUpperCase()] || v);
  // Ders performansım: öğretmenin DersMap kayıtları (quiz, artı-eksi, ceza, puan, konu); yalnız bu ekran açılınca okunur
  const PF = { no: null, v: null };
  async function pfYukle() {
    if (!S.kod || ozel()) return; let data = null; try { ({ data } = await sb.rpc('umal_ogrenci_performans', { p_no: S.no, p_kod: S.kod })); } catch (e) {}
    if (data && data.ok) { PF.no = S.no; PF.v = data; }
  }
  function pfHtml() {
    const v = PF.no === S.no && PF.v; if (!v) return '';
    const gun = t => t ? new Date(t).toLocaleDateString(tr, { day: 'numeric', month: 'long' }) : '';
    const sat = (ad, alt, puan, renk) => `<div class="no-sat"><div><b>${esc(ad)}</b><small>${esc(alt)}</small></div><span class="no-not ${/^[%+−\-\d\s]+$/.test(puan) ? '' : 'yazi'}" style="--c:${renk}">${esc(puan)}</span></div>`;
    const kart = (ad, L) => L.length ? `<div class="kart no-ders"><h2>${ad}</h2>${L.join('')}</div>` : '';
    const h = kart('Quiz sonuçlarım', (v.quiz || []).map(q => q.girmedi ? sat(q.ad, gun(q.tarih), 'Girmedi', '#9fb3cf')
        : sat(q.ad, `${gun(q.tarih)} · ${q.d} doğru, ${q.y} yanlış${q.b ? `, ${q.b} boş` : ''}`, String(q.puan ?? ''), noRenk(q.puan))))
      + kart('Artı ve eksilerim', (v.arti || []).map(a => sat(a.ad, `${a.arti} artı, ${a.eksi} eksi`, a.arti >= a.eksi ? '+' + (a.arti - a.eksi) : '−' + (a.eksi - a.arti), a.arti >= a.eksi ? '#3ef08a' : '#ff9a3a')))
      + kart('Ceza kayıtlarım', (v.ceza || []).map(c => sat(c.ad, `${gun(c.tarih)}${c.puan != null ? ` · ${String(c.puan).replace('-', '−')} puan` : ''}`, String(c.adet), '#ff9a3a')))
      + kart('Diğer puanlarım', (v.puanlar || []).map(p => sat(p.ad, gun(p.tarih), String(p.puan), noRenk(p.puan))))
      + kart('Çalışmam gereken konular', (v.konular || []).map(k => sat(k.ad, `${k.soru} sorunun ${k.dogru} tanesi doğru`, '%' + Math.round(k.dogru * 100 / k.soru), '#ff9a3a')));
    return h ? '<h2 style="margin:18px 4px 10px">Ders performansım</h2>' + h : '';
  }
  function noCiz(yeniler) {
    const D_ = new Map(); NO.L.forEach(n => { (D_.get(n.ders) || D_.set(n.ders, []).get(n.ders)).push(n); });
    $('#notListe').innerHTML = NO.L.length ? [...D_.entries()].sort((a, b) => a[0].localeCompare(b[0], tr)).map(([ders, L]) => `<div class="kart no-ders"><h2>${esc(ders)}</h2>${L.slice().sort((a, b) => a.sinav.localeCompare(b.sinav, tr, { numeric: true })).map(n => { const sayi = !isNaN(parseFloat(String(n.not).replace(',', '.')));
      return `<div class="no-sat ${yeniler.has(noAnahtar(n)) ? 'yeni' : ''}"><div><b>${esc(n.sinav)}</b><small>${esc(new Date(n.tarih).toLocaleDateString(tr, { day: 'numeric', month: 'long' }))}${yeniler.has(noAnahtar(n)) ? '<span class="yeni_">YENİ</span>' : ''}</small></div><span class="no-not ${sayi ? '' : 'yazi'}" style="--c:${noRenk(n.not)}">${esc(noYaz(n.not))}</span></div>`; }).join('')}</div>`).join('')
      : pfHtml() ? '' : '<div class="kart soluk" style="text-align:center">Henüz yayınlanmış notun yok. Öğretmenin notları yükleyince burada görünür.</div>';
    $('#notListe').insertAdjacentHTML('beforeend', pfHtml());
  }
  async function noAc() {
    await noYukle(); const y = new Set(noYeni().map(noAnahtar));
    noCiz(y); goster('s-notlar'); window.scrollTo(0, 0);
    pfYukle().then(() => noCiz(y));
    try { localStorage.setItem(noGorKey(), JSON.stringify([...noGorulen(), ...y].slice(-300))); } catch (e) {}
  }
  async function soAc() {
    goster('s-soru'); window.scrollTo(0, 0); if (!SO.ref) SO.ref = simdi(); $('#soIzin').classList.toggle('gizli', ozel());
    if (!SO.L) { $('#soKartlar').innerHTML = '<div class="kart soluk" style="grid-column:1/-1">Yükleniyor…</div>'; if (!(await soYukle())) { $('#soKartlar').innerHTML = '<div class="kart soluk" style="grid-column:1/-1">Kayıtlar yüklenemedi. İnternet bağlantını kontrol edip yeniden dene.</div>'; return; } }
    soCiz();
    if (!SO.form) { const g = $('#soGirBtn'); if (g) g.click(); }   // K-801: ekran doğrudan bugünün soru girişiyle açılır
  }
  function soOneriler(s, o, per, a, b) {
    const R = [], bugun = iso(simdi()), son = b < bugun ? b : bugun, gecen = Math.max(1, Math.round((new Date(son + 'T12:00') - new Date(a + 'T12:00')) / 864e5) + 1), gunAd = per === 'gun' ? 'bugün' : per === 'hafta' ? 'bu hafta' : 'bu ay';
    if (!s.n) { R.push(['bilgi', `${gunAd[0].toUpperCase() + gunAd.slice(1)} için kayıt yok. Çözdüğün soruları her gün girersen sana daha isabetli öneriler sunarım.`]); return R; }
    const hedef = (d, gunluk) => { const n = (s.ders[d] || {}).n || 0, h = gunluk * gecen; if (n < h * 0.8) R.push(['uyari', `${d}: ${gunAd} ${n} soru çözdün. Günde en az ${gunluk} ${d.toLocaleLowerCase(tr)} sorusu hedefle (${gunAd} hedefin ${h}).`]); else R.push(['iyi', `${d} hedefini tutturuyorsun: ${gunAd} ${n} soru (hedef ${h}). Böyle devam!`]); };
    hedef('Paragraf', 20); hedef('Problemler', 15);
    Object.entries(s.ders).filter(([, x]) => x.n >= 20).forEach(([d, x]) => { const p = Math.round(x.d * 100 / x.n); if (p < 60) R.push(['uyari', `${d} dersinde doğruluk %${p}. Yanlışlarını tek tek incele, ilgili konuyu tekrar edip benzer sorular çöz.`]); else if (p >= 85 && x.n >= 30) R.push(['iyi', `${d}'de doğruluk %${p}, çok iyi. Daha zor kaynaklara ve deneme sorularına geçebilirsin.`]); });
    if (per !== 'gun') {
      const ever = new Set((SO.L || []).filter(x => x.t >= iso(new Date(Date.now() - 60 * 864e5))).map(x => x.d)); ['Türkçe', 'Matematik'].forEach(d => ever.add(d));
      const eksik = [...ever].filter(d => !s.ders[d] && d !== 'Paragraf' && d !== 'Problemler');
      if (eksik.length) R.push(['uyari', `${gunAd[0].toUpperCase() + gunAd.slice(1)} hiç çözmediğin dersler: ${eksik.join(', ')}. Her derse haftada en az iki gün ayır.`]);
    }
    const sir = Object.entries(s.ders).sort((x, y) => y[1].n - x[1].n);
    if (sir.length > 1 && s.n >= 60 && sir[0][1].n / s.n > 0.45) R.push(['bilgi', `Soruların %${Math.round(sir[0][1].n * 100 / s.n)}'i ${sir[0][0]} dersinden. Diğer derslere de zaman ayırarak dengeyi koru.`]);
    if (s.b / s.n > 0.2) R.push(['uyari', `Boş oranın %${Math.round(s.b * 100 / s.n)}. Boş bıraktığın soruların çözümlerine mutlaka bak; bilmediğin konuları not al.`]);
    if (per === 'hafta' && gecen >= 4 && s.gun.size < Math.min(5, gecen)) R.push(['uyari', `Bu hafta ${s.gun.size} gün soru çözdün. Az da olsa her gün çözmek, haftada bir gün çok çözmekten daha etkilidir.`]);
    if (per === 'ay' && s.gun.size >= 20) R.push(['iyi', `Bu ay ${s.gun.size} gün soru çözdün. Düzenin harika!`]);
    if (s.dkn && s.dk) { const h = s.dk * 60 / s.dkn; R.push(['bilgi', `Soru başına ortalama ${Math.round(h)} saniye harcadın.${h > 90 ? ' YKS\'de soru başına yaklaşık 75 saniye düşer; süre tutarak deneme çöz.' : ''}`]); }
    if (o && o.n) { const f = Math.round((s.n - o.n) * 100 / o.n); if (per !== 'gun' && b < bugun || per === 'gun') R.push([f >= 0 ? 'iyi' : 'uyari', `${per === 'gun' ? 'Dünle' : per === 'hafta' ? 'Geçen haftayla' : 'Geçen ayla'} karşılaştırınca %${Math.abs(f)} ${f >= 0 ? 'daha fazla' : 'daha az'} soru çözdün (net ${sayi1(s.net)} / ${sayi1(o.net)}).`]); }
    return R;
  }
  function soGrafik(s, per, a, b) {
    if (per === 'gun') { const L = Object.entries(s.ders).sort((x, y) => y[1].n - x[1].n); if (!L.length) return '<div class="soluk kucuk">Bu gün kayıt yok.</div>'; const mx = Math.max(...L.map(x => x[1].n)); return L.map(([d, x]) => `<div class="so-ders"><b>${esc(d)}</b><div class="bar"><i style="width:${x.n * 100 / mx}%;background:${soRenk(d)}"></i></div><div class="sag"><b>${x.n}</b></div></div>`).join(''); }
    const G = []; for (let d = new Date(a + 'T12:00'); iso(d) <= b; d.setDate(d.getDate() + 1)) G.push(iso(d));
    const mx = Math.max(10, ...G.map(g => (s.gunluk[g] || {}).n || 0)), W = 340, H = 150, pad = 22, bw = (W - pad) / G.length, bugun = iso(simdi());
    const bars = G.map((g, i) => { const v = s.gunluk[g] || { n: 0, net: 0 }, h = v.n * (H - 30) / mx, hn = Math.max(0, v.net) * (H - 30) / mx, x = pad + i * bw + bw * 0.15, w = bw * 0.7, d = new Date(g + 'T12:00');
      return `<rect x="${x}" y="${H - 18 - h}" width="${w}" height="${h}" rx="2" fill="${g > bugun ? '#1c2c44' : 'rgba(34,232,255,.35)'}"/><rect x="${x}" y="${H - 18 - hn}" width="${w}" height="${hn}" rx="2" fill="#22e8ff"/>${per === 'hafta' ? `<text x="${x + w / 2}" y="${H - 18 - h - 3}" text-anchor="middle" style="fill:#fff;font-size:10px">${v.n || ''}</text>` : ''}<text x="${x + w / 2}" y="${H - 5}" text-anchor="middle" ${g === bugun ? 'style="fill:#7ff6ff;font-weight:700"' : ''}>${per === 'hafta' ? ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'][gunIdx(d)] : (d.getDate() % 5 === 0 || d.getDate() === 1 ? d.getDate() : '')}</text>`; }).join('');
    const ys = [0, Math.round(mx / 2), mx].map(v => `<text x="0" y="${H - 18 - v * (H - 30) / mx + 3}">${v}</text><line x1="${pad - 2}" x2="${W}" y1="${H - 18 - v * (H - 30) / mx}" y2="${H - 18 - v * (H - 30) / mx}" stroke="rgba(255,255,255,.06)"/>`).join('');
    return `<div class="so-graf"><svg viewBox="0 0 ${W} ${H}">${ys}${bars}</svg></div><div class="so-leg"><span><i style="background:rgba(34,232,255,.35)"></i>Toplam soru</span><span><i style="background:#22e8ff"></i>Net</span></div>`;
  }
  function soCiz() {
    const [a, b] = soAralik(SO.per, SO.ref), s = soIstat(a, b), r0 = new Date(SO.ref);
    if (SO.per === 'gun') r0.setDate(r0.getDate() - 1); else if (SO.per === 'hafta') r0.setDate(r0.getDate() - 7); else r0.setMonth(r0.getMonth() - 1);
    const bugun = iso(simdi()), [oa, ob] = soOnceki(SO.per, r0, a, b), o = soIstat(oa, ob);
    const da = new Date(a + 'T12:00'), db = new Date(b + 'T12:00');
    const baslik_ = SO.per === 'gun' ? (a === bugun ? 'Bugün · ' : '') + `${da.getDate()} ${AY[da.getMonth()]} ${GUN[gunIdx(da)]}` : SO.per === 'hafta' ? `${da.getDate()} ${da.getMonth() !== db.getMonth() ? AY[da.getMonth()] + ' ' : ''}– ${db.getDate()} ${AY[db.getMonth()]}` : `${AY[da.getMonth()]} ${da.getFullYear()}`;
    $('#soDonem').innerHTML = `<div class="so-sek">${[['gun', 'Günlük'], ['hafta', 'Haftalık'], ['ay', 'Aylık']].map(([k, t]) => `<button class="${SO.per === k ? 'secili' : ''}" data-sper="${k}">${t}</button>`).join('')}</div>
      <div class="so-nav"><button class="ikincil" data-snav="-1" aria-label="Önceki"><ok-s></ok-s></button><b>${baslik_}</b><button class="ikincil" data-snav="1" aria-label="Sonraki" ${b >= bugun ? 'disabled' : ''}><ok-r></ok-r></button></div>`;
    const fark = (v, w, f) => w ? (v >= w ? `<small class="art">▲ ${f(v - w)} ${SO.per === 'gun' ? 'düne' : SO.per === 'hafta' ? 'geçen haftaya' : 'geçen aya'} göre</small>` : `<small class="aza">▼ ${f(w - v)} ${SO.per === 'gun' ? 'düne' : SO.per === 'hafta' ? 'geçen haftaya' : 'geçen aya'} göre</small>`) : '';
    $('#soKartlar').innerHTML = `<div class="so-k"><b>${s.n.toLocaleString(tr)}</b><span>çözülen soru</span>${fark(s.n, o.n, v => v.toLocaleString(tr))}</div><div class="so-k"><b>${sayi1(s.net)}</b><span>net</span>${fark(s.net, o.net, sayi1)}</div>
      <div class="so-k"><b>%${s.acc}</b><span>doğruluk · ${s.d} D · ${s.y} Y · ${s.b} B</span></div><div class="so-k"><b>${s.gun.size}</b><span>${SO.per === 'gun' ? 'ders' : 'gün çalıştın'}${SO.per !== 'gun' ? ` · günlük ort. ${s.gun.size ? Math.round(s.n / s.gun.size) : 0}` : ''}</span></div>`;
    if (SO.per === 'gun') $('#soKartlar .so-k:last-child').innerHTML = `<b>${Object.keys(s.ders).length}</b><span>farklı ders</span>`;
    $('#soGrafikBaslik').textContent = SO.per === 'gun' ? 'Bugünkü dersler' : 'Günlere göre';
    $('#soGrafik').innerHTML = soGrafik(s, SO.per, a, b);
    const L = Object.entries(s.ders).sort((x, y) => y[1].n - x[1].n);
    $('#soDersKart').classList.toggle('gizli', SO.per === 'gun' && !L.length);
    $('#soDersler').innerHTML = L.length ? L.map(([d, x]) => `<div class="so-ders"><b>${esc(d)}</b><div class="bar"><i style="width:${x.d * 100 / x.n}%;background:${soRenk(d)}"></i><i style="width:${x.y * 100 / x.n}%;background:rgba(255,84,112,.75)"></i><i style="width:${x.b * 100 / x.n}%;background:rgba(255,255,255,.18)"></i></div><div class="sag"><b>${x.n}</b> soru · net ${sayi1(x.net)}</div><small>%${Math.round(x.d * 100 / x.n)} doğru · ${x.d} D · ${x.y} Y · ${x.b} B · soruların %${Math.round(x.n * 100 / s.n)}'i</small></div>`).join('')
      : '<div class="soluk kucuk">Bu dönemde kayıt yok.</div>';
    $('#soOneri').innerHTML = soOneriler(s, o, SO.per, a, b).map(([t, m]) => `<div class="so-oneri ${t}"><i>${t === 'iyi' ? '✓' : t === 'uyari' ? '!' : 'i'}</i><div>${esc(m)}</div></div>`).join('');
    $('#soKayit').innerHTML = s.K.length ? s.K.slice(0, 60).map(x => { const d = new Date(x.t + 'T12:00'), n = (x.do || 0) + (x.y || 0) + (x.b || 0); return `<div class="so-kay"><i class="n" style="background:${soRenk(x.d)}"></i><div><b>${esc(x.d)}</b> · ${n} soru · net ${sayi1(soNet(x))}<small>${d.getDate()} ${AY[d.getMonth()]} · ${x.do || 0} D · ${x.y || 0} Y · ${x.b || 0} B${x.dk ? ' · ' + x.dk + ' dk' : ''}${x.k ? ' · ' + esc(x.k) : ''}</small></div><button data-ssil="${x.id}" aria-label="Sil">×</button></div>`; }).join('') : '<div class="soluk kucuk">Bu dönemde kayıt yok.</div>';
    soFormCiz(); soIzinCiz();
  }
  function soFormCiz() {
    const F = SO.form, el = $('#soForm');
    $('#soGirBtn').classList.toggle('gizli', !!F); el.classList.toggle('gizli', !F); if (!F) return;
    const bugun = iso(simdi()), gun = k => { const d = simdi(); d.setDate(d.getDate() - k); return iso(d); }, net = (+F.d || 0) - (+F.y || 0) / 4;
    const cip = (L, ozel) => L.map(d => `<button type="button" class="${F.ders === d ? 'secili' : ''} ${ozel && ozel.includes(d) ? 'ozel' : ''}" data-sfd="${esc(d)}">${esc(d)}</button>`).join('');
    el.innerHTML = `<h2 style="margin:0">Soru gir</h2>
      <label>Tarih</label><div class="so-cip">${[[0, 'Bugün'], [1, 'Dün'], [2, '2 gün önce']].map(([k, t]) => `<button type="button" class="${F.tarih === gun(k) ? 'secili' : ''}" data-sft="${gun(k)}">${t}</button>`).join('')}<input type="date" id="soTarih" value="${F.tarih}" max="${bugun}" min="${gun(31)}" style="width:auto;padding:6px 10px"></div>
      <label>Ders</label><div class="so-grup">TYT</div><div class="so-cip">${cip(SO_TYT, ['Paragraf', 'Problemler'])}</div><div class="so-grup">AYT</div><div class="so-cip">${cip(SO_AYT)}</div>
      <label>Sonuç</label><div class="so-sayi">${[['d', 'Doğru'], ['y', 'Yanlış'], ['b', 'Boş']].map(([k, t]) => `<div class="so-s ${k}"><span>${t}</span><div class="ar"><button type="button" data-sfa="${k}" data-v="-1">−</button><input type="number" inputmode="numeric" min="0" max="1000" id="so_${k}" value="${F[k] || ''}" placeholder="0"><button type="button" data-sfa="${k}" data-v="1">+</button></div></div>`).join('')}</div>
      <div class="so-net" id="soNetY">Toplam <b>${(+F.d || 0) + (+F.y || 0) + (+F.b || 0)}</b> soru · net <b>${sayi1(net)}</b></div>
      <label>Süre (isteğe bağlı)</label><div class="so-cip">${[15, 30, 45, 60, 90, 120].map(d => `<button type="button" class="${F.dk === d ? 'secili' : ''}" data-sfs="${d}">${d} dk</button>`).join('')}</div>
      <label for="soKaynak">Kaynak / kitap (isteğe bağlı)</label><input type="text" id="soKaynak" maxlength="60" value="${esc(F.k || '')}" placeholder="ör. 3D TYT Paragraf, deneme">
      <div class="so-dg"><button type="button" class="ikincil" data-sfvaz="1">Vazgeç</button><button type="button" class="birincil" data-sfkay="1">Kaydet</button></div><div class="bilgi" id="soBilgi"></div>`;
  }
  const soNetGuncel = () => { const F = SO.form; if (!F) return; const e = $('#soNetY'); if (e) e.innerHTML = `Toplam <b>${(+F.d || 0) + (+F.y || 0) + (+F.b || 0)}</b> soru · net <b>${sayi1((+F.d || 0) - (+F.y || 0) / 4)}</b>`; };
  $('#s-soru').addEventListener('input', ev => { const t = ev.target, F = SO.form; if (!F) return; if (/^so_[dyb]$/.test(t.id)) { F[t.id.slice(3)] = Math.max(0, Math.min(1000, parseInt(t.value, 10) || 0)); soNetGuncel(); } if (t.id === 'soKaynak') F.k = t.value; if (t.id === 'soTarih' && t.value) { F.tarih = t.value; } });
  $('#s-soru').addEventListener('click', async ev => {
    const b = ev.target.closest('button'); if (!b) return; const F = SO.form;
    if (b.dataset.sper) { SO.per = b.dataset.sper; soCiz(); return; }
    if (b.dataset.snav) { const k = +b.dataset.snav, r = new Date(SO.ref); if (SO.per === 'gun') r.setDate(r.getDate() + k); else if (SO.per === 'hafta') r.setDate(r.getDate() + 7 * k); else r.setMonth(r.getMonth() + k); if (iso(r) > iso(simdi())) r.setTime(simdi().getTime()); SO.ref = r; soCiz(); return; }
    if (b.id === 'soGirBtn') { const son = (SO.L || [])[0]; SO.form = { tarih: iso(simdi()), ders: son ? son.d : 'Paragraf', d: 0, y: 0, b: 0 }; soFormCiz(); $('#soForm').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (b.id === 'soPdf') return soPdf();
    if (b.dataset.ssil) { if (!await onayla('Bu kayıt silinsin mi?')) return; let data = null; try { ({ data } = await sb.rpc('umal_ogrenci_soru_sil', { p_no: S.no, p_kod: S.kod, p_id: b.dataset.ssil })); } catch (e) {} if (data && data.ok) { SO.L = data.kayitlar; soCiz(); } return; }
    if (!F) return;
    if (b.dataset.sft) { F.tarih = b.dataset.sft; soFormCiz(); return; }
    if (b.dataset.sfd) { F.ders = b.dataset.sfd; soFormCiz(); return; }
    if (b.dataset.sfs) { F.dk = F.dk === +b.dataset.sfs ? 0 : +b.dataset.sfs; soFormCiz(); return; }
    if (b.dataset.sfa) { const k = b.dataset.sfa; F[k] = Math.max(0, Math.min(1000, (+F[k] || 0) + +b.dataset.v)); const i = $('#so_' + k); if (i) i.value = F[k] || ''; soNetGuncel(); return; }
    if (b.dataset.sfvaz) { SO.form = null; soFormCiz(); return; }
    if (b.dataset.sfkay) { const bil = $('#soBilgi'); bil.classList.remove('hata');
      if (!F.ders) { bil.textContent = 'Ders seç.'; bil.classList.add('hata'); return; }
      if (!((+F.d || 0) + (+F.y || 0) + (+F.b || 0))) { bil.textContent = 'Doğru, yanlış ya da boş sayısını gir.'; bil.classList.add('hata'); return; }
      b.disabled = true; bil.textContent = 'Kaydediliyor…'; let data = null;
      try { ({ data } = await sb.rpc('umal_ogrenci_soru_ekle', { p_no: S.no, p_kod: S.kod, p_tarih: F.tarih, p_ders: F.ders, p_dogru: +F.d || 0, p_yanlis: +F.y || 0, p_bos: +F.b || 0, p_dk: F.dk || 0, p_kaynak: F.k || '' })); } catch (e) {}
      b.disabled = false;
      if (!data) { bil.textContent = 'Kaydedilemedi; internet bağlantını kontrol et.'; bil.classList.add('hata'); return; }
      if (!data.ok) { bil.textContent = data.hata || 'Kaydedilemedi.'; bil.classList.add('hata'); return; }
      const n_ = sayi1((+F.d || 0) - (+F.y || 0) / 4), dd = F.ders, tt = F.tarih; SO.L = data.kayitlar || SO.L; SO.form = { tarih: tt, ders: dd, d: 0, y: 0, b: 0 };
      if (tt < soAralik(SO.per, SO.ref)[0] || tt > soAralik(SO.per, SO.ref)[1]) SO.ref = new Date(tt + 'T12:00');
      soCiz(); const bi = $('#soBilgi'); if (bi) bi.textContent = `✓ ${dd}: net ${n_} kaydedildi. Başka ders girebilirsin.`; }
  });
  async function soIzinCiz() { const b = $('#soIzin'); if (!b) return; if (!PL.veri) await plYukle(); b.classList.toggle('secili', !PL.veri || PL.veri.soruPaylas !== false); }   // K-593: varsayılan açık
  $('#soIzin').onclick = async () => { if (!PL.veri && !(await plYukle())) return; PL.veri.soruPaylas = PL.veri.soruPaylas === false; soIzinCiz(); plKaydet(); };   // K-575: rehberlikle paylaşım izni
  function soPdf() {
    const [a, b] = soAralik(SO.per, SO.ref), s = soIstat(a, b), r0 = new Date(SO.ref);
    if (SO.per === 'gun') r0.setDate(r0.getDate() - 1); else if (SO.per === 'hafta') r0.setDate(r0.getDate() - 7); else r0.setMonth(r0.getMonth() - 1);
    const [oa, ob] = soOnceki(SO.per, r0, a, b), o = soIstat(oa, ob), O = soOneriler(s, o, SO.per, a, b), da = new Date(a + 'T12:00'), db = new Date(b + 'T12:00');
    const donem = SO.per === 'gun' ? `${da.getDate()} ${AY[da.getMonth()]} ${da.getFullYear()} (günlük)` : SO.per === 'hafta' ? `${da.getDate()} ${AY[da.getMonth()]} – ${db.getDate()} ${AY[db.getMonth()]} ${db.getFullYear()} (haftalık)` : `${AY[da.getMonth()]} ${da.getFullYear()} (aylık)`;
    const L = Object.entries(s.ders).sort((x, y) => y[1].n - x[1].n), G = []; for (let d = new Date(a + 'T12:00'); iso(d) <= b; d.setDate(d.getDate() + 1)) G.push(iso(d));
    const mx = Math.max(1, ...G.map(g => (s.gunluk[g] || {}).n || 0));
    const html = `<!doctype html><html lang="tr"><meta charset="utf-8"><title>Soru Takibi · ${esc(baslik(S.ad))} · ${esc(donem)}</title><style>@page{size:A4;margin:12mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}body{font-family:Arial,sans-serif;font-size:10pt;color:#111;margin:0;padding:6mm}h1{font-size:15pt;margin:0}h2{font-size:11.5pt;color:#0d3c57;border-bottom:1.5px solid #1aa6c4;padding-bottom:1mm;margin:6mm 0 2mm}.ust{display:flex;align-items:center;gap:5mm;border-bottom:2px solid #0d3c57;padding-bottom:3mm}.ust img{height:18mm}.ust small{display:block;color:#555}.kut{display:flex;gap:3mm;margin-top:4mm}.kut div{flex:1;border:1px solid #c9d6e2;border-radius:3mm;padding:3mm;text-align:center}.kut b{display:block;font-size:17pt;color:#0b7c99}.kut span{font-size:8.5pt;color:#555}table{width:100%;border-collapse:collapse}td,th{border:1px solid #c0ccd8;padding:2px 5px;text-align:left}th{background:#e8eef4;font-size:9pt}.bar{height:3mm;background:#e3e8ef;border-radius:2mm;overflow:hidden;display:flex}.bar i{display:block;height:100%}li{margin:1.5mm 0}.g{display:flex;align-items:flex-end;gap:1mm;height:32mm;border-bottom:1px solid #999;margin-top:2mm}.g div{flex:1;text-align:center;font-size:7pt;color:#333}.g span{display:block;background:#1aa6c4;border-radius:1mm 1mm 0 0;margin:0 auto;width:80%}.alt{margin-top:7mm;font-size:8pt;color:#777;text-align:center}</style>
      <div class="ust"><img src="${new URL('../okul-logo.png', location.href).href}"><div><h1>Soru Takibi Raporu</h1><small>${esc(baslik(S.ad))} · ${esc(S.sinif)} · No ${esc(S.no)}</small><small>${esc(donem)}</small></div></div>
      <div class="kut"><div><b>${s.n}</b><span>çözülen soru${o.n ? ` (önceki: ${o.n})` : ''}</span></div><div><b>${sayi1(s.net)}</b><span>net${o.n ? ` (önceki: ${sayi1(o.net)})` : ''}</span></div><div><b>%${s.acc}</b><span>doğruluk · ${s.d} D / ${s.y} Y / ${s.b} B</span></div><div><b>${s.gun.size}</b><span>${SO.per === 'gun' ? 'gün' : 'çalışılan gün'}</span></div></div>
      ${SO.per !== 'gun' ? `<h2>Günlere göre soru sayısı</h2><div class="g">${G.map(g => { const v = (s.gunluk[g] || {}).n || 0, d = new Date(g + 'T12:00'); return `<div><small>${v || ''}</small><span style="height:${v * 26 / mx}mm"></span>${SO.per === 'hafta' ? ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'][gunIdx(d)] : d.getDate()}</div>`; }).join('')}</div>` : ''}
      <h2>Derslere göre</h2>${L.length ? `<table><tr><th>Ders</th><th>Soru</th><th>D</th><th>Y</th><th>B</th><th>Net</th><th>Doğruluk</th><th style="width:28%">Dağılım (doğru / yanlış / boş)</th></tr>${L.map(([d, x]) => `<tr><td><b>${esc(d)}</b></td><td>${x.n}</td><td>${x.d}</td><td>${x.y}</td><td>${x.b}</td><td><b>${sayi1(x.net)}</b></td><td>%${Math.round(x.d * 100 / x.n)}</td><td><div class="bar"><i style="width:${x.d * 100 / x.n}%;background:#2bb673"></i><i style="width:${x.y * 100 / x.n}%;background:#e5484d"></i><i style="width:${x.b * 100 / x.n}%;background:#b8c2cc"></i></div></td></tr>`).join('')}</table>` : '<p>Bu dönemde kayıt yok.</p>'}
      <h2>Öneriler</h2><ul>${O.map(([t, m]) => `<li><b style="color:${t === 'iyi' ? '#1f8f55' : t === 'uyari' ? '#c66a00' : '#0b7c99'}">${t === 'iyi' ? '✓' : t === 'uyari' ? '!' : 'i'}</b> ${esc(m)}</li>`).join('')}</ul>
      <div class="alt">Ümraniye Merkez Anadolu Lisesi · Öğrenci paneli · ${new Date().toLocaleDateString(tr, { day: 'numeric', month: 'long', year: 'numeric' })} · Net = doğru − yanlış ÷ 4</div>`;
    // K-802: rapor uygulamanın içinde açılır (ayrı pencere yok; telefonda geri dönüş kalmıyordu) · Kapat + Yazdır / PDF
    let el = document.getElementById('soRapor'); if (el) el.remove(); el = document.createElement('div'); el.id = 'soRapor'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = `<div class="sr-bar"><button type="button" class="ikincil geri geri-hap" data-srk>${GERI_SVG}Kapat</button><b>Soru takibi raporu</b><button type="button" class="birincil" data-srp>Yazdır / PDF</button></div><iframe title="Soru takibi raporu"></iframe>`;
    document.body.appendChild(el); const f = el.querySelector('iframe'); f.srcdoc = html;
    el.querySelector('[data-srk]').onclick = () => el.remove();
    el.querySelector('[data-srp]').onclick = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { uyar('Yazdırma açılamadı.'); } };
  }

  // ---- K-716: Ders Dosyaları — öğretmenin gönderdiği dosya / link / test; dosyalar Atlas Drive köprüsünden okunur, açılan bu cihazda saklanır
  const DD = { L: [], url: '', sec: null, suz: '', gun: '', test: {} };
  const ddGorKey = () => 'ddGordu:' + S.no;
  const ddGorulen = () => { try { return new Set(JSON.parse(localStorage.getItem(ddGorKey()) || '[]')); } catch (e) { return new Set(); } };
  const ddGordum = id => { try { const g = ddGorulen(); g.add(id); localStorage.setItem(ddGorKey(), JSON.stringify([...g].slice(-400))); } catch (e) {} };
  const ddYeni = () => { const g = ddGorulen(); return DD.L.filter(d => !g.has(d.id)); };
  const ddHatir = () => DD.L.filter(d => d.ben && d.ben.hatirlat && !d.ben.acti);
  async function ddYukle() {
    if (!S.kod || ozel()) return false; let data = null; try { ({ data } = await sb.rpc('umal_ogrenci_dd', { p_no: S.no, p_kod: S.kod })); } catch (e) {}
    if (!data || !data.ok) return false; const e = JSON.stringify(DD.L); DD.L = data.dosyalar || []; DD.url = data.url || ''; return e !== JSON.stringify(DD.L);
  }
  function ddYaklasan() {   // önümüzdeki 3 günün sınavları ve o derse bağlı dosyalar
    const s = simdi(), L = [];
    for (const x of sinavlarim()) { if (bitti(x)) continue; const g = (new Date(x.tarih + 'T12:00') - s) / 864e5; if (g > 3.5) continue;
      const adlar = String(x.ad || '').split(/\s*\/\s*/).map(knDA), D_ = DD.L.filter(d => d.sinav && adlar.some(a => a && (knDA(d.ders) === a || a.startsWith(knDA(d.ders)) || knDA(d.ders).startsWith(a))));
      if (D_.length) L.push({ x, D: D_, acilmamis: D_.filter(d => !(d.ben && d.ben.acti)).length }); }
    return L;
  }
  function ddKutu() {
    if (!DD.L.length && !(OD.L || []).length && !sinavlarim().length) return ''; const y = ddYeni(), h = ddHatir(), yk = ddYaklasan(), zarf = y.length || h.length;
    const alt = h.length ? 'Öğretmenin hatırlattı: ' + h[0].baslik : y.length ? (y.length > 1 ? y.length + ' yeni paylaşım' : (y[0].tur === 'duyuru' ? 'Yeni duyuru: ' : 'Yeni: ') + y[0].baslik) : yk.length ? `Sınava ${Math.max(0, Math.ceil((new Date(yk[0].x.tarih + 'T12:00') - simdi()) / 864e5))} gün: ${yk[0].D.length} dosya` : DD.L.length ? DD.L[0].ders + ' · ' + DD.L[0].baslik : 'Ödev ve sınav takvimin';
    return `<button data-git="dd" class="dd-kutu">${!y.length && h.length ? ZARF : ''}${y.length ? `<span class="zarf etiket">${y.length} yeni</span>` : ''}<i class="ik" style="--c:#7fb2ff">${svg('dosya')}</i><b>Atlas Sınıf</b><small class="dd-alt">${esc(alt)}</small></button>`;
  }
  // önbellek (IndexedDB): bir kez açılan dosya yeniden indirilmez, internetsiz de açılır
  const ddDb = () => new Promise((ok, red) => { try { const r = indexedDB.open('atlas-dd', 1); r.onupgradeneeded = () => r.result.createObjectStore('d'); r.onsuccess = () => ok(r.result); r.onerror = () => red(r.error); } catch (e) { red(e); } });
  async function ddOnbellek(k, blob) { try { const db = await ddDb(); return await new Promise(ok => { const t = db.transaction('d', blob ? 'readwrite' : 'readonly'), st = t.objectStore('d'), q = blob ? st.put(blob, k) : st.get(k); q.onsuccess = () => ok(blob || q.result || null); q.onerror = () => ok(null); }); } catch (e) { return null; } }
  async function ddBlob(f) {
    const k = f.id || f.url; const o = await ddOnbellek(k); if (o) return o;
    let blob;
    if (f.url) blob = await (await fetch(f.url)).blob();
    else { if (!DD.url) throw new Error('Drive bağlantısı yok'); const j = await (await fetch(DD.url + '?id=' + encodeURIComponent(f.id))).json(); if (!j.ok) throw new Error(j.hata || 'Açılamadı');
      const h = atob(j.veri), u = new Uint8Array(h.length); for (let i = 0; i < h.length; i++) u[i] = h.charCodeAt(i); blob = new Blob([u], { type: j.mime || f.mime || 'application/octet-stream' }); }
    if (blob.size < 30 * 1048576) await ddOnbellek(k, blob); return blob;
  }
  let ddPdf = null;
  async function ddGoster(el, f) {
    el.innerHTML = '<div class="dd-yuk">Açılıyor…</div>';
    try {
      const blob = await ddBlob(f), mime = blob.type || f.mime || '', u = URL.createObjectURL(blob);
      if (/pdf/.test(mime) || /\.pdf$/i.test(f.ad || '')) {
        if (!ddPdf) { ddPdf = await import(new URL('../soru/pdf.min.mjs', location.href).href); ddPdf.GlobalWorkerOptions.workerSrc = new URL('../soru/pdf.worker.min.mjs', location.href).href; }
        const doc = await ddPdf.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise; el.innerHTML = `<div class="dd-sayfalar"></div><a class="dd-indir" href="${u}" download="${esc(f.ad || 'dosya.pdf')}">PDF'i indir · ${doc.numPages} sayfa</a>`;
        const kap = el.querySelector('.dd-sayfalar'), gen = Math.max(300, kap.clientWidth || 340), dpr = Math.min(2, window.devicePixelRatio || 1);
        for (let i = 1; i <= Math.min(doc.numPages, 60); i++) { const p = await doc.getPage(i), v0 = p.getViewport({ scale: 1 }), v = p.getViewport({ scale: gen / v0.width * dpr });
          const cv = document.createElement('canvas'); cv.width = v.width; cv.height = v.height; cv.style.width = '100%'; kap.appendChild(cv); await p.render({ canvasContext: cv.getContext('2d'), viewport: v }).promise; }
      } else if (/^image\//.test(mime)) el.innerHTML = `<img class="dd-resim" src="${u}" alt="${esc(f.ad || '')}">`;
      else if (/^video\//.test(mime)) el.innerHTML = `<video class="dd-video" controls playsinline preload="metadata" src="${u}"></video>`;
      else if (/^audio\//.test(mime)) el.innerHTML = `<audio controls src="${u}" style="width:100%"></audio>`;
      else el.innerHTML = `<a class="dd-indir buyuk" href="${u}" download="${esc(f.ad || 'dosya')}">${esc(f.ad || 'Dosya')} · indir ve aç</a>`;
    } catch (e) { el.innerHTML = `<div class="dd-yuk hata">Açılamadı: ${esc(e.message || e)}. İnternet bağlantını kontrol edip yeniden dene.</div>`; }
  }
  async function ddIsle(id, islem, deger) {
    try { const { data } = await sb.rpc('umal_ogrenci_dd_isle', { p_no: S.no, p_kod: S.kod, p_id: id, p_islem: islem, p_deger: deger == null ? '' : String(deger) }); return data || { ok: false, hata: 'Bağlantı yok' }; } catch (e) { return { ok: false, hata: 'Bağlantı yok' }; }
  }
  function ddEtiket(d) {
    const b = d.ben || {}, g = ddGorulen();
    if (!g.has(d.id)) return ['YENİ', 'yeni'];
    if (b.hatirlat && !b.acti) return ['Hatırlatıldı', 'tur'];
    if (b.test_puan) return [`Test ${b.test_puan.d}/${b.test_puan.n}`, 'ok'];
    if (b.calistim) return ['Çalıştım', 'ok'];
    if (d.cevap && !d.cevap.acik) return ['Kilitli ek', 'tur'];
    return b.acti ? ['Açtın', ''] : ['', ''];
  }
  const ddYt = u => (String(u || '').match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/) || [])[1] || '';
  const ddLinkler = d => (d.linkler && d.linkler.length ? d.linkler : d.link ? [d.link] : []);
  const ddTur = d => d.tur === 'duyuru' ? ['DUYURU', '#e07b2a'] : (d.dosyalar || []).some(f => /^video\//.test(f.mime || '')) || ddLinkler(d).some(ddYt) && !(d.dosyalar || []).length ? ['VİDEO', '#c2185b'] : d.tur === 'link' ? ['LİNK', '#2f8f6a'] : d.tur === 'test' ? ['TEST', '#8a5cd6'] : /pdf/.test(((d.dosyalar || [])[0] || {}).mime || '') ? ['PDF', '#d9473d'] : /^image/.test(((d.dosyalar || [])[0] || {}).mime || '') ? ['RESİM', '#2f7fc4'] : ['DOSYA', '#3b6fb0'];
  function ddKart(d) { const [e, c] = ddEtiket(d), [t, r] = ddTur(d), z = new Date(d.zaman);
    return `<button class="dd-k ${c === 'yeni' ? 'yeni' : ''}" data-ddac="${d.id}"><span class="dd-t" style="background:${r}">${t}</span><span class="dd-m"><b>${esc(d.baslik)}</b><small>${esc(d.ders)} · ${z.getDate()} ${AY[z.getMonth()]}${d.ses ? ' · sesli' : ''}${d.sinav && d.sinav.konu ? ' · sınav konusu' : ''}</small></span>${e ? `<span class="dd-e ${c}">${esc(e)}</span>` : ''}</button>`; }
  // 19 Aralık 2026: yayınlanmasının üstünden 7 gün geçen paylaşım soluk ve listenin altında; teslimi geçmemiş Atlas PDF ödevi olan kart üstte kalır
  const ddAdK = t => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  function ddEski(d) { const z = new Date(d.zaman).getTime(); if (!(Date.now() - z >= 7 * 864e5)) return false;
    const b = iso(simdi()), A = ddAdK(d.baslik); return !(OD.L || []).some(o => o.kaynak === 'pdf' && o.teslim >= b && ddAdK(o.kaynak_ad) === A); }
  const ddEskiL = L => { const Y = L.filter(d => !ddEski(d)), E = L.filter(ddEski);
    return Y.map(ddKart).join('') + (E.length ? '<div class="dd-eski-ayr"><span>1 haftadan eski</span></div>' + E.map(d => ddKart(d).replace('class="dd-k ', 'class="dd-k dd-eskik ')).join('') : ''); };
  function ddListeCiz() {
    DD.suz = '';
    $('#ddBaslik').textContent = 'Atlas Sınıf'; $('#ddGeri').innerHTML = GERI_SVG + 'Geri';
    $('#ddIc').innerHTML = `<label class="dd-gun"><span>Okula gelemediğin bir gün mü var? O gün gönderilenler:</span><input type="date" id="ddGun" value="${esc(DD.gun)}" max="${iso(simdi())}">${DD.gun ? '<button class="bag" id="ddGunSil">Tümünü göster</button>' : ''}</label>
      <div class="tk">${tkHtml()}</div>
      <div class="not">Açtığın dosyalar bu telefonda saklanır; internet olmasa da yeniden açılır.</div>`;
  }
  function ddDetayCiz() {
    const d = DD.L.find(x => x.id === DD.sec); if (!d) { DD.sec = null; return ddListeCiz(); }
    const b = d.ben || {}, A = d.ayar || {}, z = new Date(d.zaman), T = DD.test[d.id] || (DD.test[d.id] = []);
    $('#ddBaslik').textContent = d.ders; $('#ddGeri').innerHTML = GERI_SVG + 'Geri';
    const sorular = (d.sorular || []), benim = sorular.filter(s => s.benim), acik = sorular.filter(s => !s.benim);
    const test = d.test ? (b.test_cevap ? (() => { const a = b.test_anahtar || '', c = b.test_cevap || '';
        return `<div class="kart dd-testk"><h2>Test sonucun</h2><div class="dd-puan"><div><b>${b.test_puan.d}</b><small>doğru</small></div><div><b>${b.test_puan.y}</b><small>yanlış</small></div><div><b>${b.test_puan.b}</b><small>boş</small></div></div>
          <div class="dd-tablo">${[...a].map((x, i) => `<span class="${c[i] === x ? 'd' : (!c[i] || c[i] === '-' || c[i] === ' ') ? 'b' : 'y'}"><small>${i + 1}</small>${esc(c[i] && c[i] !== '-' ? c[i] : '–')}${c[i] !== x ? `<em>${x}</em>` : ''}</span>`).join('')}</div></div>`; })()
      : `<div class="kart dd-testk"><h2>Cevaplarını işaretle · ${d.test.n} soru</h2><div class="dd-sik">${Array.from({ length: d.test.n }, (_, i) => `<div><small>${i + 1}</small>${'ABCDE'.split('').map(h => `<button class="${T[i] === h ? 'secili' : ''}" data-sik="${i}|${h}">${h}</button>`).join('')}</div>`).join('')}</div><button class="birincil" id="ddTestGonder" style="width:100%;margin-top:10px">Gönder · ${T.filter(Boolean).length}/${d.test.n} işaretli</button><div class="not">Bir kez gönderilir; sonucu ve doğru cevapları hemen görürsün.</div></div>`) : '';
    $('#ddIc').innerHTML = `<div class="kart dd-bas"><div class="soluk kucuk">${esc(d.ogretmen || 'Öğretmenin')} · ${z.getDate()} ${AY[z.getMonth()]} ${String(z.getHours()).padStart(2, '0')}.${String(z.getMinutes()).padStart(2, '0')}</div><h2>${esc(d.baslik)}</h2>${d.aciklama ? `<p>${esc(d.aciklama)}</p>` : ''}${d.sinav && d.sinav.konu ? `<div class="dd-konu">Sınavda çıkacak: ${esc(d.sinav.konu)}</div>` : ''}</div>
      ${d.ses ? `<div class="kart dd-ses"><b>Öğretmeninin sesli açıklaması${d.ses.sure ? ' · ' + d.ses.sure + ' sn' : ''}</b><div data-ddses></div></div>` : ''}
      ${ddLinkler(d).map(l => ddYt(l) ? `<div class="dd-yt"><iframe src="https://www.youtube-nocookie.com/embed/${ddYt(l)}" title="Video" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>` : `<a class="birincil dd-link" href="${esc(l)}" target="_blank" rel="noopener">${esc((l.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]) || 'Link')} · aç</a>`).join('')}
      ${(d.dosyalar || []).map((f, i) => `<div class="dd-dosya" data-dddosya="${i}"></div>`).join('')}
      ${test}
      ${d.cevap ? (d.cevap.acik ? `<div class="kart"><b>${esc(d.cevap.ad || 'Ek')}</b><div class="dd-dosya" data-ddcevap></div></div>` : `<div class="kart dd-kilit">🔒 Kilitli ek · ${(t => `${t.getDate()} ${AY[t.getMonth()]} ${String(t.getHours()).padStart(2, '0')}.${String(t.getMinutes()).padStart(2, '0')}`)(new Date(d.cevap.acilis))} sonra açılacak</div>`) : ''}
      ${A.tepki === false || d.tur === 'duyuru' ? '' : `<div class="dd-tepki"><button class="${b.tepki === 'anladim' ? 'secili' : ''}" data-tepki="anladim">Anladım</button><button class="tek ${b.tepki === 'tekrar' ? 'secili' : ''}" data-tepki="tekrar">Tekrar anlatılsın</button></div>`}
      ${A.calistim === false || d.tur === 'duyuru' ? '' : `<label class="dd-cal"><input type="checkbox" id="ddCal" ${b.calistim ? 'checked' : ''}> Çalıştım${d.sinav ? ' — çalışma haritamda işaretli' : ''}</label>`}
      ${A.soru === false ? '' : `<div class="kart dd-sor"><h2>Öğretmenine sor <small class="soluk">· sınıf görmez</small></h2><div class="dd-sor-g"><input id="ddSoruNo" maxlength="20" placeholder="Soru no" inputmode="numeric"><textarea id="ddSoruMetin" rows="2" maxlength="600" placeholder="Nerede takıldın?"></textarea></div><button class="ikincil" id="ddSoruGonder">Gönder</button><div class="kucuk" id="ddSoruBilgi"></div>
        ${benim.map(s => `<div class="dd-s"><small>${s.soru_no ? 'Soru ' + esc(s.soru_no) + ' · ' : ''}sen</small><div>${esc(s.metin)}</div>${s.cevap ? `<div class="dd-cv">${esc(s.cevap)}</div>` : '<small class="soluk">Cevap bekleniyor</small>'}</div>`).join('')}
        ${acik.length ? `<h2 style="margin-top:12px">Sınıfa açılan cevaplar</h2>${acik.map(s => `<div class="dd-s"><small>${s.soru_no ? 'Soru ' + esc(s.soru_no) : 'Soru'}</small><div>${esc(s.metin)}</div><div class="dd-cv">${esc(s.cevap)}</div></div>`).join('')}` : ''}</div>`}`;
    (d.dosyalar || []).forEach((f, i) => ddGoster(document.querySelector(`[data-dddosya="${i}"]`), f));
    if (d.cevap && d.cevap.acik) ddGoster(document.querySelector('[data-ddcevap]'), d.cevap);
    if (d.ses) ddGoster(document.querySelector('[data-ddses]'), Object.assign({ ad: 'ses' }, d.ses));
  }
  // ---- 24 Aralık 2026: Atlas Sınıf takvim yaprakları (eldeki veriden çizilir; ek sunucu isteği yok)
  const TK = { sinir: 12, yeni: new Set(), basildi: new Set() };
  const tkGun = (t, n) => { const d = new Date(t + 'T12:00'); d.setDate(d.getDate() + n); return iso(d); };
  const tkFark = (t, b) => Math.round((new Date(t + 'T12:00') - new Date(b + 'T12:00')) / 864e5);
  function tkYeniOku() {   // son 3 günde verilen ve bu telefonda henüz görülmemiş ödevler
    let g = []; try { g = JSON.parse(localStorage.getItem('umalOdGorulen:' + S.no) || '[]'); } catch (e) {}
    const b = iso(simdi()); TK.yeni = new Set((OD.L || []).filter(o => !g.includes(o.id) && String(o.verilis || '') >= tkGun(b, -3)).map(o => o.id));
    try { localStorage.setItem('umalOdGorulen:' + S.no, JSON.stringify((OD.L || []).map(o => o.id))); } catch (e) {}
  }
  const tkSatir = (renk, ik, ust, baslikm, alt, nit = '') => `<${nit ? 'button type="button" ' + nit : 'div'} class="tk-s" style="--c:${renk}"><i>${svg(ik)}</i><span><small>${ust}</small><b>${esc(baslikm)}</b>${alt ? `<span>${alt}</span>` : ''}</span></${nit ? 'button' : 'div'}>`;
  const tkGorev = (x, ciz = odSat) => (TK.yeni.has(x.o.id) && !TK.basildi.has(x.o.id) && TK.basildi.add(x.o.id) ? '<em class="tk-yeni">Yeni ödev</em>' : '') + ciz(x);
  const tkOdev = (o, ust) => tkSatir(odRenk(o.ders), 'odev', (TK.yeni.has(o.id) ? '<em class="tk-yeni">Yeni</em> ' : '') + ust + (o.ders ? ' · ' + esc(baslik(o.ders)) : ''), o.metin, `${esc(odKayAd(o))}${odKayAd(o) ? ' · ' : ''}teslim ${esc(odGun(o.teslim))}`, 'data-tkgit="s-odev"');
  function tkSinavSatir(x, b) {
    const n = tkFark(x.tarih, b), adlar = String(x.ad || '').split(/\s*\/\s*/).map(knDA);
    const D = DD.L.filter(d => d.sinav && adlar.some(a => a && (knDA(d.ders) === a || a.startsWith(knDA(d.ders)) || knDA(d.ders).startsWith(a))));
    const yer = x.yer ? `Salon ${esc(x.yer.salon)} · Sıra ${esc(x.yer.sira)}` : x.sinifta ? 'Kendi sınıfın' : '';
    return tkSatir('#ffb867', 'sinav', 'Ortak sınav · ' + (n === 0 ? 'bugün' : n === 1 ? 'yarın' : n + ' gün kaldı'), x.ad, [x.bas.replace(':', '.'), yer, D.length ? D.length + ' çalışma dosyası' : ''].filter(Boolean).join(' · '), 'data-tkgit="s-sinav"');
  }
  function tkYaprak(t, satirlar, b) {
    const d = new Date(t + 'T12:00'), bug = t === b;
    return `<div class="tk-g${bug ? ' tk-bug' : ''}"><div class="tk-y"><em>${bug ? 'Bugün' : esc(AY[d.getMonth()])}</em><b>${d.getDate()}</b><span>${esc(GUN[gunIdx(d)])}</span></div><div class="tk-k">${satirlar.join('') || '<div class="tk-bos">Bugün için yeni bir şey yok.</div>'}</div></div>`;
  }
  function tkHtml() {
    TK.basildi = new Set();
    const b = OD.bugun || iso(simdi()), ileri = {}, gecmis = {}, ek = (H, t, h) => { if (t) (H[t] || (H[t] = [])).push(h); };
    const gunu = z => iso(new Date(z));
    for (const x of sinavlarim()) if (!bitti(x) && x.tarih >= b) ek(ileri, x.tarih, tkSinavSatir(x, b));
    const bugunG = odBugunKart();
    bugunG.forEach(x => ek(ileri, b, tkGorev(Object.assign({ kisa: true }, x), odKart)));
    const gec = []; let gecN = 0;
    for (const o of OD.L || []) {
      const G = (o.gunler || []).filter(g => g && g.t), yap = o.yapilan || [];
      if (o.teslim < b) { const K = G.filter(g => !yap.includes(g.t)); if (K.length) gecN++; if (K.length || OD.tut.has(o.id)) gec.push(odKart({ o, g: null, gec: K })); }
      else {
        G.filter(g => g.t > b && g.t <= tkGun(b, 21)).forEach(g => ek(ileri, g.t, tkGorev({ o, g, ok: yap.includes(g.t), gec: false, ileri: true })));
        if (!G.some(g => g.t === o.teslim) && !(o.teslim === b && bugunG.some(x => x.o.id === o.id))) ek(ileri, o.teslim, tkOdev(o, 'Teslim günü'));
      }
      const v = String(o.verilis || '').slice(0, 10);
      if (v && v < b) ek(gecmis, v, tkOdev(o, 'Ödev verildi'));
      else if (v === b && !bugunG.some(x => x.o.id === o.id)) ek(ileri, b, tkOdev(o, 'Bugün verildi'));
    }
    for (const d of DD.L) { const t = gunu(d.zaman); ek(t >= b ? ileri : gecmis, t >= b ? b : t, ddKart(d)); }
    for (const d of DY.L) { if (!d.zaman) continue; const t = gunu(d.zaman); ek(t >= b ? ileri : gecmis, t >= b ? b : t, tkSatir(d.onemli ? '#ff6b8a' : '#ff9a3a', 'duy', d.onemli ? 'Önemli duyuru' : 'Duyuru', d.baslik, '', 'data-tkgit="duy"')); }
    if (DD.gun) { const S_ = (gecmis[DD.gun] || []).concat(DD.gun >= b ? ileri[DD.gun] || [] : []); return S_.length ? tkYaprak(DD.gun, S_, b) : '<div class="kart soluk" style="text-align:center">O gün için kayıt yok.</div>'; }
    const P = Object.keys(gecmis).sort().reverse();
    return (gec.length ? `<div class="ok-gec${gecN ? '' : ' bit'}"><b>${gecN ? `İşaretlemediklerin · ${gecN} ödev` : 'Hepsi işaretlendi'}</b>${gec.join('')}</div>` : '')
      + tkYaprak(b, ileri[b] || [], b)
      + Object.keys(ileri).filter(t => t > b).sort().map(t => tkYaprak(t, ileri[t], b)).join('')
      + (P.length ? `<div class="tk-ayr"><span>Daha önce verilenler</span></div>${P.slice(0, TK.sinir).map(t => tkYaprak(t, gecmis[t], b)).join('')}${P.length > TK.sinir ? '<button type="button" class="ikincil tk-daha" data-tkdaha>Daha eski günleri göster</button>' : ''}` : '');
  }
  const tkYenile = () => { if (!$('#s-dd').classList.contains('gizli') && !DD.sec) ddListeCiz(); };

  // ---- 24 Aralık 2026: günde bir kez 4 saniyelik karşılama (dokununca geçer)
  const KR_BILGI = ['Bal arıları bir çiçeğin yerini arkadaşlarına dans ederek anlatır.', 'Venüs gezegeninde bir gün, bir Venüs yılından uzundur.', 'Sıfırı da sayı olarak kullanan hesap kurallarını Hint matematikçi Brahmagupta yazdı.', 'Işık, Güneş\'ten Dünya\'ya yaklaşık 8 dakikada ulaşır.', '“Algoritma” sözcüğü, matematikçi Harezmî\'nin adından gelir.', 'İstanbul, iki kıtaya yayılan bir şehirdir: Asya ve Avrupa.'];
  const KR_SAKA = ['Matematik kitabı neden üzgündü? Çünkü çok problemi vardı.', 'Sıfır, sekize ne demiş? “Kemerin çok yakışmış.”', 'Geometri öğretmeni neden güneşlenmez? Zaten yeterince açısı var.', 'Öğretmen: “Saat kaç?” Öğrenci: “Teneffüse 12 dakika kala.”'];
  const KR_AILE = ['Bu okul seninle daha güzel.', 'Atlas ailesinin bir parçasısın, iyi ki varsın.', 'Bugün bir soru sormaktan çekinme; buradayız.', 'Küçük adımlar da ilerlemedir. İyi ki bizimlesin.'];
  const krSec = L => L[Math.floor(Math.random() * L.length)];
  // 28 Aralık 2026: bilgiler ayrı dosyada (bilgiler.js, 16 branş); yalnız karşılama açılınca yüklenir. Dosya 2,5 sn'de gelmezse yukarıdaki kısa liste kullanılır
  const krBilgi = () => new Promise(r => {
    let tamam = false; const ver = () => { if (tamam) return; tamam = true; let t = ''; try { t = window.AtlasBilgi.sec(S.no); } catch (e) {} r(t || krSec(KR_BILGI)); };
    if (window.AtlasBilgi) return ver();
    const s = document.createElement('script'); s.src = 'bilgiler.js?v=202612290530'; s.onload = s.onerror = ver; document.head.appendChild(s); setTimeout(ver, 2500);
  });
  // 24 Aralık 2026: ayrıntılı karşılama — her yeni açılışta ve 3 saatten uzun aradan sonra; 12 sn, yalnız "Atlas'a geç" ile erken kapanır
  const KR_SURE = 12000, KR_ARA = 3 * 36e5;
  const krSon = () => { try { const v = JSON.parse(sessionStorage.getItem('umalKarsilaT') || 'null'); return v && v.no === S.no ? v.t : 0; } catch (e) { return 0; } };
  const krIz = () => { try { if (S.no) sessionStorage.setItem('umalKarsilaT', JSON.stringify({ no: S.no, t: Date.now() })); } catch (e) {} };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (krSon()) krIz(); return; }
    if (S.kod && krSon() && Date.now() - krSon() > KR_ARA && aktifEkran() === 'liste') karsilaBaslat();
  });
  const krEngel = () => $('#duyEkran') || $('#acilEkran') || $('#sifreEkran');
  async function karsilaBaslat() {
    if (!S.kod || ozel() || location.hash.slice(1) || $('#karsila') || krEngel()) return;
    const son = krSon(); if (son && Date.now() - son < KR_ARA) return;
    krIz();
    const s = simdi(), h = s.getHours();
    const sel = h >= 5 && h < 11 ? 'Günaydın' : h >= 11 && h < 17 ? 'İyi günler' : h >= 17 && h < 22 ? 'İyi akşamlar' : 'İyi geceler';
    const bilgiSozu = Math.random() < .9;   // 28 Aralık 2026: şaka yalnız 4 tane, daha seyrek çıkar
    let alt = bilgiSozu ? '' : krSec(KR_SAKA), hv = null;
    const el = document.createElement('div'); el.id = 'karsila'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = `<div class="ksl-ic"><div class="ksl-ust"><h1>${sel}, ${esc(baslik(S.ad).split(' ')[0])}</h1><p>${esc(s.toLocaleDateString(tr, { day: 'numeric', month: 'long', weekday: 'long' }))}<br>${esc(krSec(KR_AILE))}</p></div>
      <div class="ksl-govde"><div class="ksl-liste"><div class="ksl-bos">Günün hazırlanıyor…</div></div><b class="ksl-b">${bilgiSozu ? 'BİLİYOR MUYDUN?' : 'GÜLÜMSE'}</b><div class="ksl-alt"><span class="ksl-soz">${esc(alt) || '&nbsp;'}</span><span class="ksl-hava"></span></div></div>
      <button type="button" class="ksl-git">Atlas'a geç</button><div class="ksl-sure"><i></i></div></div>`;
    document.body.appendChild(el);
    if (bilgiSozu) krBilgi().then(t => { el.querySelector('.ksl-soz').textContent = t; });
    let bitti_ = false, bekci = 0;
    const kapat = () => { if (bitti_) return; bitti_ = true; clearInterval(bekci); krIz(); el.classList.add('kapan'); setTimeout(() => el.remove(), 350); };
    el.querySelector('.ksl-git').onclick = kapat;
    bekci = setInterval(() => { if (!S.kod || krEngel()) kapat(); }, 400);   // acil duyuru / şifre ekranı karşılamanın altında kalmasın
    const satir = ([c, ik, m, a]) => `<div class="ksl-s" style="--c:${c}"><i>${svg(ik)}</i><span>${esc(m)}${a ? `<em>${esc(a)}</em>` : ''}</span></div>`;
    const ciz = hazir => {
      if (bitti_) return;
      const b = OD.bugun || iso(s), yarin = tkGun(b, 1), B = [], Y = [];
      const ders = L => [...new Set(L.map(o => o.ders ? baslik(o.ders) : 'Ödev'))].slice(0, 3).join(', ');
      const D = OTATIL && OTATIL.tatil ? [] : bugunDersleri();
      if (D.length) B.push(['#22e8ff', 'ders', `Bugün ${D.length} dersin var`, `İlk ders ${baslik(D[0].ders)} · ${D[0].a.replace(':', '.')}`]);
      const G = odBugunKart().filter(x => !x.ok); if (G.length) B.push(['#22e8ff', 'odev', `${G.length} ödevin var`, ders(G.map(x => x.o))]);
      const gec = []; for (const o of OD.L || []) if (o.teslim < b && odKalan(o).length) gec.push(o);
      if (gec.length) B.push(['#ffb867', 'saat', `İşaretlemediğin ${gec.length} ödev var`, ders(gec)]);
      const pl = plBugun(); if (pl && pl.n > pl.ok) B.push(['#3ef08a', 'ders', `Çalışma planında ${pl.n - pl.ok} görev`]);
      const T = (OD.L || []).filter(o => o.teslim === yarin && (o.gunler || []).length !== (o.yapilan || []).length); if (T.length) Y.push(['#22e8ff', 'saat', 'Yarın teslim', `${ders(T)} ödevi`]);
      const son7 = tkGun(b, 7);
      for (const x of sinavlarim().filter(x => !bitti(x) && x.tarih >= b && x.tarih <= son7).sort((p, q) => (p.tarih + p.bas).localeCompare(q.tarih + q.bas)).slice(0, 3)) {
        const gn = x.tarih === b ? 'Bugün' : x.tarih === yarin ? 'Yarın' : new Date(x.tarih + 'T12:00').toLocaleDateString(tr, { day: 'numeric', month: 'long', weekday: 'long' });
        Y.push(['#ffb867', 'sinav', `${x.ad} sınavı`, `${gn} · ${x.bas.replace(':', '.')}`]);
      }
      if (BL.yuklendi && BL.n) Y.push(['#3ef08a', 'duy', `${BL.n} okunmamış bildirim`]);
      el.querySelector('.ksl-liste').innerHTML = (B.length ? '<b class="ksl-b">BUGÜN</b>' + B.map(satir).join('') : '') + (Y.length ? '<b class="ksl-b">YAKLAŞAN</b>' + Y.map(satir).join('') : '')
        || `<div class="ksl-bos">${hazir ? 'Bekleyen bir işin görünmüyor. İyi dersler.' : 'Günün hazırlanıyor…'}</div>`;
    };
    const sure = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
    sure(hava(), 3000).then(v => { hv = v; if (hv && !bitti_) el.querySelector('.ksl-hava').textContent = `Ümraniye · ${hv.d}°C · ${HAD[havaTur(hv.k, hv.gun)]}`; }).catch(() => {});
    sure(Promise.all([odYukle(), (async () => { for (let i = 0; i < 30 && !S.takvim; i++) await new Promise(r => setTimeout(r, 100)); })()]), 3200).then(() => ciz(!!OD.L), () => ciz(false));
    for (const ms of [1200, 4500, 7500]) setTimeout(() => ciz(ms > 4000 && !!OD.L), ms);
    for (let i = 0; i < 70 && document.documentElement.classList.contains('aa-oyna'); i++) await new Promise(r => setTimeout(r, 100));   // altın ATLAS açılışı bitsin, süre sonra başlasın
    while (!bitti_ && $('.ub-ort')) await new Promise(r => setTimeout(r, 400));   // bildirim izni sorusu üstteyken süre başlamasın
    if (bitti_) return;
    el.classList.add('ksl-akiyor'); setTimeout(kapat, KR_SURE);
  }

  // ---- Bildirimler kutusu: gelen her bildirim burada; dokununca ilgili bölüm açılır; tiklenip silinebilir. Uygulama simgesindeki sayı = okunmamış bildirim
  const BL = { L: [], n: 0, sec: new Set(), yuklendi: false };
  const BL_IK = '<svg class="ik-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z" fill="currentColor" fill-opacity=".2"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/><path d="M12 3v2"/></svg>';
  const blSwTag = t => /^(acil|ozel)\|/.test(t) ? t : 'ogr|' + t;
  function blRozet(okunanTaglar) { try { zilCiz(); } catch (e) {}
    try { if (navigator.setAppBadge) (BL.n > 0 ? navigator.setAppBadge(BL.n) : navigator.clearAppBadge()).catch(() => {}); } catch (e) {}
    try { const m = { tur: 'bildirim-durum', sayi: BL.n, hepsi: BL.n === 0, taglar: (okunanTaglar || BL.L.filter(x => x.okundu).map(x => x.tag)).map(blSwTag) };
      if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage(m);
      else if (navigator.serviceWorker) navigator.serviceWorker.ready.then(r => r.active && r.active.postMessage(m)).catch(() => {}); } catch (e) {}
  }
  async function blYukle() { let d = null; try { ({ data: d } = await sb.rpc('umal_ogr_bildirim_kutusu', { p_no: S.no, p_kod: S.kod })); } catch (e) {}
    if (!d || !d.ok) return false; BL.L = d.liste || []; BL.n = +d.okunmamis || 0; BL.yuklendi = true; BL.sec = new Set([...BL.sec].filter(i => BL.L.some(x => x.id === i)));
    blRozet(); const k = $('#kutular [data-git="bild"]'); if (k) k.outerHTML = blKutu(); if (!$('#s-bild').classList.contains('gizli')) blCiz(); return true; }
  async function blIsle(islem, idler, tag) { let d = null; try { ({ data: d } = await sb.rpc('umal_ogr_bildirim_kutu_isle', { p_no: S.no, p_kod: S.kod, p_islem: islem, p_idler: idler || null, p_tag: tag || null })); } catch (e) {}
    if (d && d.ok) { BL.n = +d.okunmamis || 0; } return d; }
  // bir bölüm açıldı: o bölüme ait okunmamış bildirimler okundu sayılır
  function blUrlOku(git) { if (!S.kod || !git) return; const on = '/ogrenci/#git=' + git, L = BL.L.filter(x => !x.okundu && String(x.url || '').startsWith(on)); if (!L.length) return;
    L.forEach(x => { x.okundu = true; }); BL.n = Math.max(0, BL.n - L.length); blRozet(L.map(x => x.tag)); blIsle('url_oku', null, on).then(() => blRozet()); }
  function TEL() { return window.matchMedia('(max-width: 760px)').matches; }
  function blKutu() { if (!BL.yuklendi) return ''; const n = BL.n;
    if (TEL()) return `<button data-git="bild" class="bl-kk">${n ? `<span class="zarf etiket">${n > 99 ? '99+' : n} yeni</span>` : ''}<i class="ik" style="--c:#ffd166">${BL_IK}</i><b>Bildirimler</b><small>${n ? n + ' okunmamış' : BL.L.length ? 'Hepsini okudun' : 'Henüz yok'}</small></button>`;   // K-750: telefonda küçük kutu
    return `<button data-git="bild" class="genis bl-ana ${n ? 'yeni' : ''}"><i class="ik" style="--c:#ffd166">${BL_IK}</i><span><b>Bildirimler</b><small>${n ? n + ' okunmamış bildirim' : BL.L.length ? 'Hepsini okudun' : 'Henüz bildirim yok'}</small></span>${n ? `<em class="bl-sayi">${n > 99 ? '99+' : n}</em>` : ''}</button>`; }
  function blZaman(z) { const d = new Date(z), f = (Date.now() - d) / 6e4; if (f < 1) return 'şimdi'; if (f < 60) return Math.floor(f) + ' dk önce'; if (f < 1440 && d.getDate() === new Date().getDate()) return 'bugün ' + d.toLocaleTimeString(tr, { hour: '2-digit', minute: '2-digit' });
    return d.toLocaleDateString(tr, { day: 'numeric', month: 'long' }) + ' ' + d.toLocaleTimeString(tr, { hour: '2-digit', minute: '2-digit' }); }
  function blCiz() { const el = $('#blIc'); if (!el) return; const s_ = BL.sec.size;
    el.innerHTML = `<div class="bl-arac">${BL.n ? '<button class="ikincil" id="blHepOku">Tümünü okundu say</button>' : ''}${s_ ? `<button class="ikincil bl-sil" id="blSecSil">Seçilenleri sil (${s_})</button>` : ''}${BL.L.length ? `<button class="ikincil" id="blHepSec">${s_ === BL.L.length ? 'Seçimi kaldır' : 'Tümünü seç'}</button>` : ''}</div>`
      + (BL.gordun ? '<div class="bl-gordun">Bildirimlerini gördün; telefondaki kırmızı sayı silindi.</div>' : '') + (BL.L.length ? BL.L.map(x => `<div class="bl-sat ${x.okundu && !(BL.goster && BL.goster.has(x.id)) ? '' : 'yeni'} ${BL.sec.has(x.id) ? 'sec' : ''}"><button class="bl-tik" data-bltik="${x.id}" aria-label="Seç">${BL.sec.has(x.id) ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : ''}</button><button class="bl-ic" data-blac="${x.id}"><b>${esc(x.baslik || 'Bildirim')}</b>${x.metin ? `<span>${esc(x.metin)}</span>` : ''}<small>${blZaman(x.zaman)}</small></button></div>`).join('')
        : '<div class="kart soluk">Henüz bildirim yok. Mesaj, ödev, duyuru, gezi, anket… sana gelen her yeni şey burada görünür.</div>');
    const h = $('#blHepOku'); if (h) h.onclick = async () => { BL.L.forEach(x => { x.okundu = true; }); BL.n = 0; blCiz(); blRozet(); await blIsle('hepsini_oku'); blRozet(); };
    const hs = $('#blHepSec'); if (hs) hs.onclick = () => { BL.sec = BL.sec.size === BL.L.length ? new Set() : new Set(BL.L.map(x => x.id)); blCiz(); };
    const ss = $('#blSecSil'); if (ss) ss.onclick = async () => { const I = [...BL.sec]; BL.L = BL.L.filter(x => !BL.sec.has(x.id)); BL.sec = new Set(); blCiz(); await blIsle('sil', I); await blYukle(); };
    el.querySelectorAll('[data-bltik]').forEach(b => b.onclick = () => { const i = +b.dataset.bltik; BL.sec.has(i) ? BL.sec.delete(i) : BL.sec.add(i); blCiz(); });
    el.querySelectorAll('[data-blac]').forEach(b => b.onclick = async () => { const x = BL.L.find(z => z.id === +b.dataset.blac); if (!x) return;
      if (!x.okundu) { x.okundu = true; BL.n = Math.max(0, BL.n - 1); blRozet([x.tag]); blIsle('oku', [x.id]).then(() => blRozet()); }
      if (!blGit(x.url)) blCiz(); });
  }
  // K-793: Ayarlar — profil, bildirimler, ses, oturum, şifre, ana sayfa düzeni, öneri, sürüm, çıkış
  const AY_IK = { zil: '<path d="M6 9.5a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4s2-1.5 2-6.5z"/><path d="M10 19.5a2.2 2.2 0 0 0 4 0"/>', ses: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
    kilit: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>', anahtar: '<circle cx="8" cy="15" r="3.5"/><path d="M10.5 12.5 19 4M16 7l2.5 2.5M14 9l2 2"/>',
    izgara: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    oneri: '<path d="M12 3.5a6 6 0 0 0-3.5 10.9V17h7v-2.6A6 6 0 0 0 12 3.5z"/><path d="M9.5 20h5"/>', yenile: '<path d="M20 11.5A8 8 0 1 1 17.3 5.6"/><path d="M20 4v5h-5"/>', cikis: '<path d="M14 4.5h3.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14"/><path d="M10 16.5 5.5 12 10 7.5M5.5 12H15"/>',
    video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10.2 9.3v5.4l4.6-2.7z"/>' };   // 24 Aralık 2026: Atlas'ı tanı
  const ayIk = (k, c) => `<i class="ik" style="--c:${c}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${AY_IK[k]}</svg></i>`;
  async function ayCiz() {
    const E = $('#ayIc'); if (!E) return; const B = window.UmalBildirim; let bd = 'yok'; const oz = S.sinif === 'ÖZEL'; try { if (B && !oz) bd = await Promise.race([B.durum(), new Promise(r => setTimeout(() => r('yok'), 2000))]); } catch (e) {}
    const BD = { acik: ['Açık', 'y', 'Acil duyurular ve mesajlar telefonuna gelir'], kapali: ['Kapalı', 's', 'Açmak için dokun'], red: ['Engellendi', 'k', 'Telefonun ayarlarından bu site için izin ver'], 'ios-ekle': ['Ana ekrana ekle', 's', 'Paylaş › Ana Ekrana Ekle, sonra oradan aç'], yok: ['Desteklenmiyor', 'k', 'Bu tarayıcı bildirim göndermiyor'] }[bd] || ['?', 's', ''];
    const ad = S.ad || '', bas = ad.split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('');
    let v = ''; try { const m = ((document.querySelector('script[src*="ogrenci.js"]') || {}).src || '').match(/v=(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)/); if (m) v = `${m[3]}.${m[2]} · ${m[4]}.${m[5]}`; } catch (e) {}
    E.innerHTML = `<div class="ay-prof"><span class="av">${esc(bas)}</span><span><b>${esc(baslik(ad))}</b><small>${esc(S.sinif || '')}${S.no ? ' · ' + esc(S.no) : ''}</small></span></div>
      <div class="ay-grup">${oz ? 'Ses' : 'Bildirim ve ses'}</div><div class="ay-liste">
        ${oz ? '' : `<button class="ay-sat" data-ay="bildirim">${ayIk('zil', '#22e8ff')}<span class="m"><b>Telefon bildirimleri</b><small>${esc(BD[2])}</small></span><span class="ay-rozet ${BD[1]}">${esc(BD[0])}</span></button>`}
        <button class="ay-sat" data-ay="ses">${ayIk('ses', '#ffd166')}<span class="m"><b>Uyarı sesi</b><small>${oz ? 'Öğretmeninden yeni mesaj gelince kısa ses' : 'Yeni mesaj ve duyuruda kısa ses'}</small></span><span class="ay-sw ${SES.kapali ? '' : 'acik'}"></span></button></div>
      ${S.no !== '1907' ? `<div class="ay-grup">Hesap</div><div class="ay-liste">
        ${S.no !== '1907' ? `<button class="ay-sat" data-ay="sifre">${ayIk('anahtar', '#c99bff')}<span class="m"><b>Şifremi değiştir</b><small>6 haneli yeni şifre</small></span><span class="ok"><ok-r></ok-r></span></button>` : ''}</div>` : ''}
      <div class="ay-grup">${oz ? 'Uygulama' : 'Atlas'}</div><div class="ay-liste">
        ${window.UmalTanit && !oz ? `<button class="ay-sat" data-atn>${ayIk('video', '#22e8ff')}<span class="m"><b>Atlas'ı tanı</b><small>Atlas ne yapar, ne yapmaz · 2 dk 53 sn</small></span><span class="ok"><ok-r></ok-r></span></button>` : ''}
        ${window.UmalOfis && !oz ? `<button class="ay-sat" data-ay="ofis"><i class="ik" style="--c:#7fb2ff">${aIk(UmalOfis.kart(''), 'aof-ik')}</i><span class="m"><b>Atlas'ı ziyaret et</b><small>Atlas ofisini gez</small></span><span class="ok"><ok-r></ok-r></span></button>` : ''}
        ${!yrAcik() ? '' : `<button class="ay-sat" data-ay="yorum"><i class="ik" style="--c:#3ef08a">${aSvg(AIK.yorum)}</i><span class="m"><b>Atlas'a yorum yaz</b><small>Onaylanınca tahtada çıkar</small></span><span class="ok"><ok-r></ok-r></span></button>`}
        <button class="ay-sat" data-ay="oneri">${ayIk('oneri', '#c99bff')}<span class="m"><b>Öneri ya da hata bildir</b><small>${bdYeni() ? (bdYeni() > 1 ? bdYeni() + ' yanıt geldi' : 'Yanıt geldi') : 'Hata, istek, öneri · Atlas ekibine yaz'}</small></span>${bdYeni() ? `<span class="ay-rozet y">${bdYeni()} yeni</span>` : '<span class="ok"><ok-r></ok-r></span>'}</button></div>
      <div class="ay-liste" style="margin-top:16px"><button class="ay-sat kirmizi" data-ay="cikis">${ayIk('cikis', '#ff6b72')}<span class="m"><b>Çıkış yap</b><small>Bu cihazdaki oturumu kapatır</small></span></button></div>
      ${v ? `<div class="ay-surum">Atlas · sürüm ${esc(v)}</div>` : ''}`;
  }
  // K-796: her ekranın sağ üstünde Yenile (ana sayfadaki düğmeyle aynı iş)
  // 28 Kasım 2026: Yenile simgesi (beyaz cam düğme, iki mavi ok); her düğmede renk geçişi kimlikleri ayrı
  function YENI_IK(k) { return '<svg class="yen-ik" viewBox="0 0 24 24" fill="none" stroke-linecap="round" aria-hidden="true"><defs><linearGradient id="ygKKa" gradientUnits="userSpaceOnUse" x1="5" y1="12" x2="21" y2="5"><stop offset="0" stop-color="#5cc8ff"/><stop offset=".55" stop-color="#1f7fe6"/><stop offset="1" stop-color="#0a3a9e"/></linearGradient><linearGradient id="ygKKb" gradientUnits="userSpaceOnUse" x1="19" y1="12" x2="3" y2="19"><stop offset="0" stop-color="#5cc8ff"/><stop offset=".55" stop-color="#1f7fe6"/><stop offset="1" stop-color="#0a3a9e"/></linearGradient></defs><path d="M5 12A7 7 0 0 1 16.95 7.05" stroke="url(#ygKKa)" stroke-width="3"/><path d="M14.26 9.45L19.35 9.45L19.35 4.36Z" fill="url(#ygKKa)" stroke="url(#ygKKa)" stroke-width=".6" stroke-linejoin="round"/><path d="M19 12A7 7 0 0 1 7.05 16.95" stroke="url(#ygKKb)" stroke-width="3"/><path d="M9.74 14.55L4.65 14.55L4.65 19.64Z" fill="url(#ygKKb)" stroke="url(#ygKKb)" stroke-width=".6" stroke-linejoin="round"/></svg>'.replace(/KK/g, k); } YENI_IK.n = 0;
  document.querySelectorAll('section > .ust2').forEach(u => { if (u.querySelector('.ust2-yen')) return; const sag = document.createElement('span'); sag.className = 'ust2-sag';
    const ek = [...u.children].slice(2); ek.forEach(e => sag.appendChild(e));
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ust2-yen'; b.title = 'Yenile'; b.setAttribute('aria-label', 'Yenile');
    b.innerHTML = YENI_IK('B' + (++YENI_IK.n));
    b.onclick = () => { b.classList.add('donuyor'); const y = $('#yenileUst'); if (y) y.click(); }; sag.appendChild(b); u.appendChild(sag); });
  function ayAc() { ayCiz(); goster('s-ayar'); window.scrollTo(0, 0); }
  $('#ayIc') && ($('#ayIc').onclick = async ev => { const b = ev.target.closest('[data-ay]'); if (!b) return; const k = b.dataset.ay;
    if (k === 'bildirim') { const B = window.UmalBildirim; if (!B) return; const d = await B.durum(); if (d === 'acik') return; const r = await B.ac({ sb, kim: 'ogrenci', no: S.no, kod: S.kod }); if (!r.ok && r.hata) uyar(r.hata); ayCiz(); return; }
    if (k === 'ses') { SES.kapali = !SES.kapali; try { localStorage.setItem('umalSes', SES.kapali ? '0' : '1'); } catch (e) {} sesDugme(); if (!SES.kapali) sesCal('yeni'); ayCiz(); return; }
    if (k === 'sifre') return sifreDenetle(true);
    if (k === 'ofis') return aGit('a-ofis'); if (k === 'yorum') return aGit('a-yorum');   // 30 Aralık 2026 (Ahmet: "Atlası ziyaret eti ana ekrandan al Ayarlara Atlası tanıya al")
    if (k === 'oneri') return bdAc();
    if (k === 'cikis') { if (await onayla('Çıkış yapılsın mı?')) cikis(); } });
  // 1 Aralık 2026: Bildirimler açılınca hepsi okundu sayılır, telefondaki kırmızı sayı silinir; yeni gelenler bu açılışta sarı çerçeveli kalır
  function blAc() { BL.sec = new Set(); BL.gordun = false; BL.goster = null; blCiz(); goster('s-bild'); window.scrollTo(0, 0);
    blYukle().then(async ok => { if (!ok || !BL.n || $('#s-bild').classList.contains('gizli')) return;
      BL.goster = new Set(BL.L.filter(x => !x.okundu).map(x => x.id)); BL.gordun = true;
      BL.L.forEach(x => { x.okundu = true; }); BL.n = 0; blCiz(); blRozet(); await blIsle('hepsini_oku'); blRozet(); }); }
  // bildirim adresi (/ogrenci/#git=msj&s=… ) → uygulamadaki bölüm açılır
  function blGit(url) { const i = String(url || '').indexOf('#'); if (i < 0) return false; return hedefAc(new URLSearchParams(String(url).slice(i + 1))); }
  function hedefAc(p) { const git = p.get('git') || '', bt = p.get('bt');
    if (bt) { const x = BL.L.find(z => z.tag === bt); if (x && !x.okundu) { x.okundu = true; BL.n = Math.max(0, BL.n - 1); } blRozet([bt]); blIsle('tag_oku', null, bt).then(() => blRozet()); }
    if (!git) return false;
    blUrlOku(git);
    if (git === 'msj') { msAc().then(() => { const s_ = p.get('s'); if (s_ && MS.L.some(z => z.id === s_)) msSohbet(s_); }); return true; }
    if (git === 'dd') { const id = p.get('id'); if (id && !DD.L.some(x => x.id === id)) { ddYukle().then(() => ddAc(DD.L.some(x => x.id === id) ? id : undefined)); return true; } ddAc(id || undefined); return true; }
    if (git === 'rv') { RV.dis = true; rvAc(); return true; }
    if (git === 'gb') { tuAc(); return true; }
    if (git === 'bld') { bdAc('benim'); return true; }
    if (git === 'bild') { blAc(); return true; }
    if (git === 'pp') { ppAc(p.get('u')); return true; }
    const b = document.createElement('button'); b.dataset.git = git; if (git === 'ilan') b.dataset.il = '0'; if (git === 'gezi') b.dataset.gz = '0';
    try { $('#kutular').onclick({ target: b }); return true; } catch (e) { return false; }
  }
  // bildirime dokunulunca telefon bu adresi açar (#git=…): giriş yapılmışsa ilgili bölüme geçilir, adres temizlenir
  function hashGit() { if (!S.kod) return false; const h = location.hash.slice(1); if (!/(^|&)(git|bt)=/.test(h)) return false;
    history.replaceState(GH.n ? { gh: GH.n } : null, '', location.pathname + location.search); return hedefAc(new URLSearchParams(h)); }
  window.addEventListener('hashchange', () => { hashGit(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.kod) blYukle(); });
  async function ddAc(id) {
    DD.dis = !!id && aktifEkran() !== 's-dd';   // 29 Aralık 2026 (Ahmet: "Geri tuşunu tara"): dosya başka ekrandan (Sınavlarım, Çalışma planım, bildirim) açıldıysa Geri o ekrana döner
    if (id) { DD.sec = id; const d = DD.L.find(x => x.id === id); ddGordum(id); if (d && !(d.ben && d.ben.acti)) { d.ben = Object.assign({}, d.ben, { acti: new Date().toISOString() }); ddIsle(id, 'acti'); } ddDetayCiz(); }
    else { DD.sec = null; TK.sinir = 12; OD.tut.clear(); tkYeniOku(); ddListeCiz(); odYukle().then(() => { tkYenile(); }); ddYukle().then(c => { if (c && !$('#s-dd').classList.contains('gizli') && !DD.sec) ddListeCiz(); }); }
    goster('s-dd'); window.scrollTo(0, 0);
  }
  $('#ddGeri').onclick = () => { if (DD.sec && DD.dis) { DD.sec = null; DD.dis = false; geriGit(); } else if (DD.sec) { DD.sec = null; ddListeCiz(); window.scrollTo(0, 0); } else geriGit(); };
  $('#s-dd').addEventListener('change', async ev => { const t = ev.target;
    if (t.id === 'ddGun') { DD.gun = t.value; ddListeCiz(); return; }
    if (t.id === 'ddCal') { const d = DD.L.find(x => x.id === DD.sec); const r = await ddIsle(d.id, 'calistim', t.checked ? 1 : 0); if (r.ok) d.ben = Object.assign({}, d.ben, { calistim: t.checked ? new Date().toISOString() : null }); else t.checked = !t.checked; } });
  $('#s-dd').addEventListener('click', async ev => { const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.ddac) return ddAc(b.dataset.ddac);
    if (b.dataset.tkdaha != null) { TK.sinir += 12; ddListeCiz(); return; }
    if (b.dataset.tkgit) { const k = document.createElement('button'); k.dataset.git = b.dataset.tkgit === 's-odev' ? 'odev' : b.dataset.tkgit; $('#kutular').appendChild(k); try { k.click(); } finally { k.remove(); } return; }
    if (b.dataset.ddsuz != null) { DD.suz = b.dataset.ddsuz; ddListeCiz(); return; }
    if (b.id === 'ddGunSil') { DD.gun = ''; ddListeCiz(); return; }
    const d = DD.L.find(x => x.id === DD.sec); if (!d) return;
    if (b.dataset.tepki) { const yeni = (d.ben && d.ben.tepki) === b.dataset.tepki ? '' : b.dataset.tepki; const r = await ddIsle(d.id, 'tepki', yeni); if (r.ok) { d.ben = Object.assign({}, d.ben, { tepki: yeni || null }); b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('secili', x.dataset.tepki === yeni)); } return; }
    if (b.dataset.sik) { const [i, h] = b.dataset.sik.split('|'), T = DD.test[d.id]; T[+i] = T[+i] === h ? '' : h; b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('secili', x.dataset.sik === i + '|' + T[+i])); const g = $('#ddTestGonder'); if (g) g.textContent = `Gönder · ${T.filter(Boolean).length}/${d.test.n} işaretli`; return; }
    if (b.id === 'ddTestGonder') { const T = DD.test[d.id], n = d.test.n; if (T.filter(Boolean).length < n && !await sorKutu({ m: `${n - T.filter(Boolean).length} soruyu boş bıraktın. Yine de gönderilsin mi?` })) return;
      b.disabled = true; const c = Array.from({ length: n }, (_, i) => T[i] || '-').join(''), r = await ddIsle(d.id, 'test', c);
      if (!r.ok) { b.disabled = false; sorKutu({ m: r.hata || 'Gönderilemedi', tek: true }); return; }
      d.ben = Object.assign({}, d.ben, { test_cevap: c, test_puan: r.puan, test_anahtar: r.anahtar, acti: (d.ben && d.ben.acti) || new Date().toISOString() }); ddDetayCiz(); return; }
    if (b.id === 'ddSoruGonder') { const m = $('#ddSoruMetin').value.trim(), bil = $('#ddSoruBilgi'); if (!m) { bil.textContent = 'Sorunu yaz.'; return; }
      b.disabled = true; const r = await ddIsle(d.id, 'soru', JSON.stringify({ soru_no: $('#ddSoruNo').value.trim(), metin: m })); b.disabled = false;
      if (!r.ok) { bil.textContent = r.hata || 'Gönderilemedi'; return; }
      await ddYukle(); ddDetayCiz(); }
  });
  function ddSinavCiz() {   // Sınavlarım: seçili sınav sekmesine bağlı dosyalar
    const el = $('#snDd'); if (!el) return; const sek = S.snSek, dn = buDonem();
    const L = sek === 'm' ? [] : DD.L.filter(d => d.sinav && String(d.sinav.donem) === dn && String(d.sinav.no) === sek);
    el.innerHTML = L.length ? `<div class="kart dd-snk"><h2>Atlas Sınıf · bu sınavlara bağlı paylaşımlar</h2><div class="dd-l">${L.map(ddKart).join('')}</div></div>` : '';
  }
  $('#snDd') && $('#snDd').addEventListener('click', ev => { const b = ev.target.closest('[data-ddac]'); if (b) ddAc(b.dataset.ddac); });
  function ddPlanCiz() {   // Çalışma planım: rehberlikten gelen dosyalar
    const el = $('#plDd'); if (!el) return; const L = DD.L.filter(d => knDA(d.ders) === 'rehberlik');
    el.innerHTML = L.length ? `<div class="kart dd-snk"><h2>Rehberlikten dosyalar</h2><div class="dd-l">${L.slice(0, 6).map(ddKart).join('')}</div></div>` : '';
  }
  $('#plDd') && $('#plDd').addEventListener('click', ev => { const b = ev.target.closest('[data-ddac]'); if (b) ddAc(b.dataset.ddac); });
  // ---- K-553: canlı yenileme (öğrenci yazmıyorken) + yeni sürümde kendiliğinden yenilenme
  const yaziyor = () => document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
  let canliSay = 0;
  setInterval(async () => {
    if (!S.kod || document.hidden) return;
    // 28 Kasım 2026 (hız ve trafik): önce tek istekte küçük imzalar sorulur; yalnız değişen indirilir. İmza alınamazsa (SQL yoksa) eskisi gibi hepsi.
    let nb = null; try { const { data } = await sb.rpc('umal_ogrenci_nabiz', { p_no: S.no, p_kod: S.kod }); if (data && data.ok) nb = data; } catch (e) {}
    if (nb) obImzaKoy({ ok: true, acil: nb.acil, obil: nb.obil, randevu: nb.randevu, duyurular: nb.duyuru });   // 20 Aralık 2026: değişmeyen bölüm telefondan
    const NB = S.nabiz || (S.nabiz = {}), degisti = k => { if (!nb) return true; if (NB[k] === nb[k]) return false; NB[k] = nb[k]; return true; };
    if (degisti('acil')) acilYukle(); if (degisti('obil')) obYukle(); if (nb && nb.duyuru !== undefined && degisti('duyuru') && NB.duyuruIlk) dyYukle(); if (nb) NB.duyuruIlk = true;   // yeni duyuru 20 sn içinde tam ekran   // K-905: acil durum ve idare mesajı yazarken de gelsin
    if (yaziyor()) return;
    canliSay++;
    const rvDegisti = degisti('randevu') ? await rvYukle(false) : false;
    if (RH.yuklendi) sesDenetle();   // K-617: ilk tur yalnız öğrenir, sonrakilerde yeni gelen için çalar
    if (RV.gorunum === 'randevu' && !$('#s-reh').classList.contains('gizli')) { if (rvYeni()) rvYukle(true); rvCiz(); }
    else if (RV.gorunum === '' && !$('#s-reh').classList.contains('gizli') && rvDegisti) rehAc();
    if (canliSay % 6 === 0) {   // K-905: iki dakikada bir (önceden dakikada bir): formlar, duyurular ve mektup okundu bilgisi
      await obNabiz2();   // 20 Aralık 2026: aşağıdakilerden imzası değişmeyenler sunucuya sorulmaz
      mektuplarYukle(); await rhYukle(false);
      if (PL.veri && !PL.form && !PL.acik && Date.now() - (PL.sonYaz || 0) > 30000) { const e = JSON.stringify(PL.veri); PL.veri = null; if (!(await plYukle())) PL.veri = JSON.parse(e); }   // K-601: öğretmenin düzenlemesi kendi planına da yansısın
      if (!$('#liste').classList.contains('gizli')) anaCiz(true); rpCiz(); tuYukle(); await dyYukle(); if (!$('#s-duy').classList.contains('gizli')) dyCiz(new Set());
      if (await konuYukle() && !$('#s-sinav').classList.contains('gizli')) sinavCiz();   // K-613: öğretmenin yeni yazdığı sınav konuları
      { const once = JSON.stringify([S.mz, S.tkler ? [...S.tkler.entries()] : null]); await sinavlarYukle();   // K-691: idarenin yeni/düzeltilen takvimi, mazeret ve telafi programı sayfa yenilemeden düşsün
        if (JSON.stringify([S.mz, S.tkler ? [...S.tkler.entries()] : null]) !== once && !$('#s-sinav').classList.contains('gizli')) sinavCiz(); }
      if (await noYukle() && !$('#liste').classList.contains('gizli')) anaCiz(true);   // K-619
      if (await ddYukle()) { if (!$('#liste').classList.contains('gizli')) anaCiz(true); if (!$('#s-dd').classList.contains('gizli') && !DD.sec) ddListeCiz(); }   // K-716
      if (await gzYukle()) { if (!$('#liste').classList.contains('gizli')) anaCiz(true); if (!$('#s-gezi').classList.contains('gizli')) gzCiz(); if (!$('#s-bsk').classList.contains('gizli') && !BK.sel && document.activeElement !== $('#bkAra')) bskCiz(); }   // K-708: idare koltuğu değiştirirse anında
      if (RH.yuklendi) sesDenetle();   // K-617
      try { const { data } = await sb.rpc('umal_ogrenci_giris', { p_no: S.no, p_kod: S.kod }); if (data && data.ok === false && /Oturumun sona erdi/.test(data.hata || '')) { cikis(); $('#girisBilgi').textContent = data.hata; return; } if (data && data.ok && data.formlar) { S.formlar = data.formlar; if (!$('#liste').classList.contains('gizli')) anaCiz(true); if (!$('#s-anket').classList.contains('gizli')) listeCiz(); } } catch (e) {}
    }
  }, 20000);
  (function surumDenetle() {
    let bu = null, son = Date.now();   // K-905: sayfayı her dakika indirmek yerine yalnız başlığını (ETag) sor — veri tasarrufu
    const imza = async () => { const r = await fetch('./', { method: 'HEAD', cache: 'no-store' }); return r.ok ? (r.headers.get('etag') || r.headers.get('last-modified') || '') : ''; };
    imza().then(v => { bu = v; }, () => {});
    ['click', 'keydown', 'touchstart'].forEach(t => document.addEventListener(t, () => { son = Date.now(); }, { passive: true }));
    setInterval(async () => {
      if (document.hidden || !bu) return;
      let yeni = ''; try { yeni = await imza(); } catch (e) { return; }
      if (!yeni || yeni === bu || yaziyor() || Date.now() - son < 20000) return;
      if (S.kod) { try { sessionStorage.setItem('umalYeniden', JSON.stringify({ no: S.no, kod: S.kod })); } catch (e) {} }   // girişli kalsın
      bekleyen = true; if (document.hidden) location.reload();   // K-803: yeni sürüm, öğrenci ekrana bakarken değil, uygulamadan çıkınca yüklenir
    }, 60000);
    let bekleyen = false; document.addEventListener('visibilitychange', () => { if (bekleyen && document.hidden) location.reload(); });
    let otoGiris = false;
    try { let g = JSON.parse(sessionStorage.getItem('umalYeniden') || 'null'); sessionStorage.removeItem('umalYeniden');
      if (!g) { try { g = JSON.parse(sessionStorage.getItem('umalOturum') || 'null'); } catch (e) {} }
      if (!g) { try { const l = JSON.parse(localStorage.getItem('umalOturum') || 'null'); if (l && Date.now() - (l.t || 0) < 30 * 864e5) { g = l; S.hatirla = true; } } catch (e) {} }
      if (g && g.no && g.kod) { otoGiris = true; try { if (sessionStorage.getItem('umalSelam')) S.selamlandi = true; } catch (e) {} $('#no').value = g.no; if (anahtarMi(g.kod)) girisAnahtar = g.kod; else $('#kod').value = g.kod.length > 4 ? g.kod.slice(0, 4) + '-' + g.kod.slice(4) : g.kod; $('#hatirla').classList.toggle('secili', !!S.hatirla); setTimeout(() => $('#girisBtn').click(), 0);
        const onb = anahtarMi(g.kod) && !location.hash.slice(1) ? onbOku(g.no) : null;   // 28 Kasım 2026 (hız)
        if (onb) setTimeout(() => { if (S.kod) return; Object.assign(S, { no: g.no, kod: g.kod, ad: onb.ad, sinif: onb.sinif, formlar: onb.formlar || [], onbCiz: true }); document.documentElement.classList.remove('oturumlu'); karsilaBaslat(); try { anaCiz(); const h = onbAnaOku(g.no), k = $('#kutular'); if (h && k) { { const o = $('#bgOdev'); if (o) o.innerHTML = ''; } k.innerHTML = h; ANA.son = ''; sadeDuzen(); } } catch (e) { S.onbCiz = false; } }, 0); } } catch (e) {}
    if (!otoGiris) document.documentElement.classList.remove('oturumlu');
  })();
  goster('giris');
  try { const v_ = giOku(); if (v_ && !document.documentElement.classList.contains('oturumlu')) giBekle(v_); } catch (e) {}   // 28 Kasım 2026: bekleyen giriş isteği varsa bekleme ekranı
  // K-508: karttaki QR okutulunca (#n=…&k=…) numara ve kod kendiliğinden yazılır, giriş yapılır; adres çubuğundan hemen silinir
  try {
    const h = new URLSearchParams(location.hash.slice(1)), n = (h.get('n') || '').replace(/\D/g, ''), k = (h.get('k') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (n || k) {
      history.replaceState(null, '', location.pathname + location.search);
      if (n) $('#no').value = n.slice(0, 8);
      if (k) $('#kod').value = k.length > 4 ? k.slice(0, 4) + '-' + k.slice(4, 8) : k;
      if (n && k.length === 8) $('#girisBtn').click();
    }
  } catch (e) {}
  // K-748: telefonda alt sekmeler (Ana sayfa · Program · Sınavlarım · Mesajlar) — hafif: bulanıklık ve animasyon yok
  (function ogrAlt() {
    // K-1025: her simge iki katman — .oa-c çizgi (pasif: ince kontur + yumuşak dolgu), .oa-d dolu (aktif: dolu siluet, ayrıntılar kesik). 24×24 ızgara, tek kalınlık.
    const ik = (c, d) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="oa-c">' + c + '</g><g class="oa-d" style="opacity:0">' + d + '</g></svg>';
    const T = [
      ['liste', 'Ana sayfa', ik('<path d="M4.79 10.54L10.7 5.47A2 2 0 0 1 13.3 5.47L19.21 10.54A1.7 1.7 0 0 1 19.8 11.83L19.8 17.2A2.8 2.8 0 0 1 17 20L7 20A2.8 2.8 0 0 1 4.2 17.2L4.2 11.83A1.7 1.7 0 0 1 4.79 10.54Z" fill="currentColor" fill-opacity=".14" stroke="none"/><path d="M4.79 10.54L10.7 5.47A2 2 0 0 1 13.3 5.47L19.21 10.54A1.7 1.7 0 0 1 19.8 11.83L19.8 17.2A2.8 2.8 0 0 1 17 20L7 20A2.8 2.8 0 0 1 4.2 17.2L4.2 11.83A1.7 1.7 0 0 1 4.79 10.54Z"/><path d="M9.55 20V15.75a2.45 2.45 0 0 1 4.9 0V20"/>',
        '<mask id="oam-liste" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff" stroke="none"/><path d="M10.15 21.2V15.8a1.85 1.85 0 0 1 3.7 0V21.2Z" fill="#000" stroke="none"/></mask><path d="M4.79 10.54L10.7 5.47A2 2 0 0 1 13.3 5.47L19.21 10.54A1.7 1.7 0 0 1 19.8 11.83L19.8 17.2A2.8 2.8 0 0 1 17 20L7 20A2.8 2.8 0 0 1 4.2 17.2L4.2 11.83A1.7 1.7 0 0 1 4.79 10.54Z" fill="currentColor" mask="url(#oam-liste)"/>')],
      ['s-program', 'Program', ik('<path d="M7.5 5.5L16.5 5.5A3.6 3.6 0 0 1 20.1 9.1L20.1 16.5A3.6 3.6 0 0 1 16.5 20.1L7.5 20.1A3.6 3.6 0 0 1 3.9 16.5L3.9 9.1A3.6 3.6 0 0 1 7.5 5.5Z" fill="currentColor" fill-opacity=".14" stroke="none"/><path d="M7.5 5.5L16.5 5.5A3.6 3.6 0 0 1 20.1 9.1L20.1 16.5A3.6 3.6 0 0 1 16.5 20.1L7.5 20.1A3.6 3.6 0 0 1 3.9 16.5L3.9 9.1A3.6 3.6 0 0 1 7.5 5.5Z"/><path d="M8.15 3.6V7M15.85 3.6V7"/><path d="M4.1 10H19.9"/><circle cx="8.15" cy="13.5" r=".86" fill="currentColor" stroke="none"/><circle cx="12" cy="13.5" r=".86" fill="currentColor" stroke="none"/><circle cx="15.85" cy="13.5" r=".86" fill="currentColor" stroke="none"/><circle cx="8.15" cy="16.75" r=".86" fill="currentColor" stroke="none"/><circle cx="12" cy="16.75" r=".86" fill="currentColor" stroke="none"/><circle cx="15.85" cy="16.75" r=".86" fill="currentColor" stroke="none"/>',
        '<mask id="oam-program" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff" stroke="none"/><path d="M3 10H21" fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8.15" cy="13.5" r="0.95" fill="#000" stroke="none"/><circle cx="12" cy="13.5" r="0.95" fill="#000" stroke="none"/><circle cx="15.85" cy="13.5" r="0.95" fill="#000" stroke="none"/><circle cx="8.15" cy="16.75" r="0.95" fill="#000" stroke="none"/><circle cx="12" cy="16.75" r="0.95" fill="#000" stroke="none"/><circle cx="15.85" cy="16.75" r="0.95" fill="#000" stroke="none"/></mask><path d="M7.5 5.5L16.5 5.5A3.6 3.6 0 0 1 20.1 9.1L20.1 16.5A3.6 3.6 0 0 1 16.5 20.1L7.5 20.1A3.6 3.6 0 0 1 3.9 16.5L3.9 9.1A3.6 3.6 0 0 1 7.5 5.5Z" fill="currentColor" mask="url(#oam-program)"/><path d="M8.15 3.6V6.4M15.85 3.6V6.4" fill="none"/>')],
      ['s-dd', 'Atlas Sınıf', ik('<path d="M3.5 7a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z" fill="currentColor" fill-opacity=".14" stroke="none"/><path d="M3.5 7a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z"/><path d="M12 10.5v5M9.5 13l2.5-2.5 2.5 2.5"/>',
        '<mask id="oam-dd" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff" stroke="none"/><path d="M12 10.5v5M9.5 13l2.5-2.5 2.5 2.5" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></mask><path d="M3.5 7a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z" fill="currentColor" mask="url(#oam-dd)"/>')],   // 19 Aralık 2026: Sınavlarım ana sayfaya kutu oldu; yerine Atlas Sınıf (simge ana sayfa kutusuyla aynı)
      ['s-msj', 'Mesajlar', ik('<path d="M7.7 4.5L16.3 4.5A3.9 3.9 0 0 1 20.2 8.4L20.2 12.8A3.9 3.9 0 0 1 16.3 16.7L12.88 16.7A0.5 0.5 0 0 0 12.56 16.81L9.61 19.26A0.95 0.95 0 0 1 8.05 18.53L8.05 16.95A0.25 0.25 0 0 0 7.8 16.7L7.5 16.7A3.7 3.7 0 0 1 3.8 13L3.8 8.4A3.9 3.9 0 0 1 7.7 4.5Z" fill="currentColor" fill-opacity=".14" stroke="none"/><path d="M7.7 4.5L16.3 4.5A3.9 3.9 0 0 1 20.2 8.4L20.2 12.8A3.9 3.9 0 0 1 16.3 16.7L12.88 16.7A0.5 0.5 0 0 0 12.56 16.81L9.61 19.26A0.95 0.95 0 0 1 8.05 18.53L8.05 16.95A0.25 0.25 0 0 0 7.8 16.7L7.5 16.7A3.7 3.7 0 0 1 3.8 13L3.8 8.4A3.9 3.9 0 0 1 7.7 4.5Z"/><path d="M8.2 8.95H15.8M8.2 12.3H13"/>',
        '<mask id="oam-msj" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff" stroke="none"/><path d="M8.2 8.95H15.8M8.2 12.3H13" fill="none" stroke="#000" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></mask><path d="M7.7 4.5L16.3 4.5A3.9 3.9 0 0 1 20.2 8.4L20.2 12.8A3.9 3.9 0 0 1 16.3 16.7L12.88 16.7A0.5 0.5 0 0 0 12.56 16.81L9.61 19.26A0.95 0.95 0 0 1 8.05 18.53L8.05 16.95A0.25 0.25 0 0 0 7.8 16.7L7.5 16.7A3.7 3.7 0 0 1 3.8 13L3.8 8.4A3.9 3.9 0 0 1 7.7 4.5Z" fill="currentColor" mask="url(#oam-msj)"/>')],
      ['s-ayar', 'Ayarlar', ik('<path d="M10.48 5.26L10.6 4.41A1 1 0 0 1 11.59 3.55L12.41 3.55A1 1 0 0 1 13.4 4.41L13.52 5.26A0.85 0.85 0 0 0 14.03 5.93L14.85 6.27A0.85 0.85 0 0 0 15.69 6.17L16.38 5.64A1 1 0 0 1 17.69 5.73L18.27 6.31A1 1 0 0 1 18.36 7.62L17.83 8.31A0.85 0.85 0 0 0 17.73 9.15L18.07 9.97A0.85 0.85 0 0 0 18.74 10.48L19.59 10.6A1 1 0 0 1 20.45 11.59L20.45 12.41A1 1 0 0 1 19.59 13.4L18.74 13.52A0.85 0.85 0 0 0 18.07 14.03L17.73 14.85A0.85 0.85 0 0 0 17.83 15.69L18.36 16.38A1 1 0 0 1 18.27 17.69L17.69 18.27A1 1 0 0 1 16.38 18.36L15.69 17.83A0.85 0.85 0 0 0 14.85 17.73L14.03 18.07A0.85 0.85 0 0 0 13.52 18.74L13.4 19.59A1 1 0 0 1 12.41 20.45L11.59 20.45A1 1 0 0 1 10.6 19.59L10.48 18.74A0.85 0.85 0 0 0 9.97 18.07L9.15 17.73A0.85 0.85 0 0 0 8.31 17.83L7.62 18.36A1 1 0 0 1 6.31 18.27L5.73 17.69A1 1 0 0 1 5.64 16.38L6.17 15.69A0.85 0.85 0 0 0 6.27 14.85L5.93 14.03A0.85 0.85 0 0 0 5.26 13.52L4.41 13.4A1 1 0 0 1 3.55 12.41L3.55 11.59A1 1 0 0 1 4.41 10.6L5.26 10.48A0.85 0.85 0 0 0 5.93 9.97L6.27 9.15A0.85 0.85 0 0 0 6.17 8.31L5.64 7.62A1 1 0 0 1 5.73 6.31L6.31 5.73A1 1 0 0 1 7.62 5.64L8.31 6.17A0.85 0.85 0 0 0 9.15 6.27L9.97 5.93A0.85 0.85 0 0 0 10.48 5.26Z" fill="currentColor" fill-opacity=".14" stroke="none"/><path d="M10.48 5.26L10.6 4.41A1 1 0 0 1 11.59 3.55L12.41 3.55A1 1 0 0 1 13.4 4.41L13.52 5.26A0.85 0.85 0 0 0 14.03 5.93L14.85 6.27A0.85 0.85 0 0 0 15.69 6.17L16.38 5.64A1 1 0 0 1 17.69 5.73L18.27 6.31A1 1 0 0 1 18.36 7.62L17.83 8.31A0.85 0.85 0 0 0 17.73 9.15L18.07 9.97A0.85 0.85 0 0 0 18.74 10.48L19.59 10.6A1 1 0 0 1 20.45 11.59L20.45 12.41A1 1 0 0 1 19.59 13.4L18.74 13.52A0.85 0.85 0 0 0 18.07 14.03L17.73 14.85A0.85 0.85 0 0 0 17.83 15.69L18.36 16.38A1 1 0 0 1 18.27 17.69L17.69 18.27A1 1 0 0 1 16.38 18.36L15.69 17.83A0.85 0.85 0 0 0 14.85 17.73L14.03 18.07A0.85 0.85 0 0 0 13.52 18.74L13.4 19.59A1 1 0 0 1 12.41 20.45L11.59 20.45A1 1 0 0 1 10.6 19.59L10.48 18.74A0.85 0.85 0 0 0 9.97 18.07L9.15 17.73A0.85 0.85 0 0 0 8.31 17.83L7.62 18.36A1 1 0 0 1 6.31 18.27L5.73 17.69A1 1 0 0 1 5.64 16.38L6.17 15.69A0.85 0.85 0 0 0 6.27 14.85L5.93 14.03A0.85 0.85 0 0 0 5.26 13.52L4.41 13.4A1 1 0 0 1 3.55 12.41L3.55 11.59A1 1 0 0 1 4.41 10.6L5.26 10.48A0.85 0.85 0 0 0 5.93 9.97L6.27 9.15A0.85 0.85 0 0 0 6.17 8.31L5.64 7.62A1 1 0 0 1 5.73 6.31L6.31 5.73A1 1 0 0 1 7.62 5.64L8.31 6.17A0.85 0.85 0 0 0 9.15 6.27L9.97 5.93A0.85 0.85 0 0 0 10.48 5.26Z"/><path d="M12 9.05a2.95 2.95 0 1 0 0 5.9 2.95 2.95 0 0 0 0-5.9Z"/>',
        '<mask id="oam-ayar" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff" stroke="none"/><circle cx="12" cy="12" r="3.15" fill="#000" stroke="none"/></mask><path d="M10.48 5.26L10.6 4.41A1 1 0 0 1 11.59 3.55L12.41 3.55A1 1 0 0 1 13.4 4.41L13.52 5.26A0.85 0.85 0 0 0 14.03 5.93L14.85 6.27A0.85 0.85 0 0 0 15.69 6.17L16.38 5.64A1 1 0 0 1 17.69 5.73L18.27 6.31A1 1 0 0 1 18.36 7.62L17.83 8.31A0.85 0.85 0 0 0 17.73 9.15L18.07 9.97A0.85 0.85 0 0 0 18.74 10.48L19.59 10.6A1 1 0 0 1 20.45 11.59L20.45 12.41A1 1 0 0 1 19.59 13.4L18.74 13.52A0.85 0.85 0 0 0 18.07 14.03L17.73 14.85A0.85 0.85 0 0 0 17.83 15.69L18.36 16.38A1 1 0 0 1 18.27 17.69L17.69 18.27A1 1 0 0 1 16.38 18.36L15.69 17.83A0.85 0.85 0 0 0 14.85 17.73L14.03 18.07A0.85 0.85 0 0 0 13.52 18.74L13.4 19.59A1 1 0 0 1 12.41 20.45L11.59 20.45A1 1 0 0 1 10.6 19.59L10.48 18.74A0.85 0.85 0 0 0 9.97 18.07L9.15 17.73A0.85 0.85 0 0 0 8.31 17.83L7.62 18.36A1 1 0 0 1 6.31 18.27L5.73 17.69A1 1 0 0 1 5.64 16.38L6.17 15.69A0.85 0.85 0 0 0 6.27 14.85L5.93 14.03A0.85 0.85 0 0 0 5.26 13.52L4.41 13.4A1 1 0 0 1 3.55 12.41L3.55 11.59A1 1 0 0 1 4.41 10.6L5.26 10.48A0.85 0.85 0 0 0 5.93 9.97L6.27 9.15A0.85 0.85 0 0 0 6.17 8.31L5.64 7.62A1 1 0 0 1 5.73 6.31L6.31 5.73A1 1 0 0 1 7.62 5.64L8.31 6.17A0.85 0.85 0 0 0 9.15 6.27L9.97 5.93A0.85 0.85 0 0 0 10.48 5.26Z" fill="currentColor" mask="url(#oam-ayar)"/>')]];
    const n = document.createElement('nav'); n.id = 'ogrAlt'; n.setAttribute('aria-label', 'Öğrenci menüsü');
    n.innerHTML = T.map(([id, ad, sv]) => `<button data-oa="${id}">${sv}<span>${ad}</span>${id === 's-msj' ? '<i class="oa-sayi gizli"></i>' : id === 's-dd' ? '<i class="oa-sayi oa-dd gizli"></i>' : id === 's-ayar' ? '<i class="oa-sayi oa-ay gizli"></i>' : ''}</button>`).join(''); document.body.appendChild(n);
    // K-1025: yeni görünüm. Stil #ogrAlt.oa2'ye bağlıdır (stil ya da betik önbellekte eski kalırsa eski görünüm bozulmadan sürer).
    // Aktif sekmenin buz mavisi yüzeyi tek öğedir (.oa-yuzey); seçili sekmenin yerine yaylı geçişle kayar, sekmelerin boyutuna dokunmaz.
    n.classList.add('oa2');
    const yz = document.createElement('i'); yz.className = 'oa-yuzey'; yz.setAttribute('aria-hidden', 'true'); yz.style.cssText = 'position:absolute;pointer-events:none'; n.prepend(yz); let yzS = '';
    const yuzey = () => { const b = n.querySelector('button.secili:not([hidden])'); if (!b || !n.offsetWidth) { if (b || yzS === '-') return; yz.style.opacity = '0'; yzS = '-'; return; }
      const k = b.offsetLeft + ',' + b.offsetWidth; if (k === yzS) return; const ilk = yzS === '' || yzS === '-'; if (ilk) yz.classList.add('ilk');
      yz.style.width = b.offsetWidth + 'px'; yz.style.transform = 'translate3d(' + b.offsetLeft + 'px,0,0)'; yz.style.opacity = '1'; yzS = k;
      if (ilk) requestAnimationFrame(() => requestAnimationFrame(() => yz.classList.remove('ilk'))); };
    addEventListener('resize', () => { if (yzS && yzS !== '-') { yz.classList.add('ilk'); yzS = 'x'; yuzey(); requestAnimationFrame(() => requestAnimationFrame(() => yz.classList.remove('ilk'))); } });
    const git = id => { if (id === 'liste') { YIGIN.length = 0; anaCiz(); return; } if (id === 's-msj') { if (ozel()) { rehAc(); return; } msAc(); return; } /* K-922: özel öğrencide Mesajlar öğretmeniyle yazışma */ if (id === 's-ayar') { ayAc(); return; } if (id === 's-dd') { ddAc(); return; }
      const b = document.createElement('button'); b.dataset.git = id; $('#kutular').appendChild(b); try { b.click(); } finally { b.remove(); } };
    n.onclick = ev => { const b = ev.target.closest('[data-oa]'); if (!b) return; if ((b.dataset.oa === aktifEkran() || (ozel() && b.dataset.oa === 's-msj' && aktifEkran() === 's-reh')) && b.dataset.oa !== 's-msj' && !(b.dataset.oa === 's-dd' && DD.sec)) { window.scrollTo(0, 0); return; }
      n.querySelectorAll('[data-oa]').forEach(x => x.classList.toggle('secili', x === b)); yuzey();   // K-1025: dokunuşta yüzey hemen kayar (guncelle 50 ms sonra gerçek ekrana göre doğrular)
      git(b.dataset.oa); setTimeout(guncelle, 50); };
    const guncelle = () => { if (document.hidden) return; const a = aktifEkran(), acik = !!S.kod && a && a !== 'giris'; document.body.classList.toggle('ogr-alt', acik);   // 28 Kasım 2026 (hız): arka plandayken çalışmaz
      { const oz = S.sinif === 'ÖZEL'; n.querySelectorAll('[data-oa="s-program"], [data-oa="s-dd"]').forEach(b => { b.hidden = oz; }); const an = n.querySelector('[data-oa="liste"] span'); if (an) an.textContent = oz ? 'Planım' : 'Ana sayfa'; }   // K-923: özel öğrencide okul sekmeleri yok
      n.querySelectorAll('[data-oa]').forEach(b => b.classList.toggle('secili', b.dataset.oa === a || (a === 's-reh' && ozel() && b.dataset.oa === 's-msj'))); yuzey(); const k = ozel() ? RH.mesajlar.filter(m => !m.okundu && !m.ben).length : msYeni(), e = n.querySelector('.oa-sayi'), kY = k > 99 ? '99+' : String(k); if (e.textContent !== kY) e.textContent = kY; e.classList.toggle('gizli', !k);
      { const d_ = n.querySelector('.oa-dd'), y = DD.L.length ? ddYeni().length : 0, yS = y > 99 ? '99+' : String(y); if (d_) { if (d_.textContent !== yS) d_.textContent = yS; d_.classList.toggle('gizli', !y); } }   // 19 Aralık 2026: yeni paylaşım sayısı
      const a_ = n.querySelector('.oa-ay'), y_ = bdYeni(); if (a_) { if (a_.textContent !== String(y_)) a_.textContent = String(y_); a_.classList.toggle('gizli', !y_); } };
    setInterval(guncelle, 1000); guncelle();
    const yaziMi = el => el && (el.tagName === 'TEXTAREA' || el.isContentEditable || (el.tagName === 'INPUT' && !/^(button|submit|checkbox|radio|range|file|color)$/i.test(el.type || '')));
    document.addEventListener('focusin', ev => { if (yaziMi(ev.target)) document.body.classList.add('klavye-acik'); });
    document.addEventListener('focusout', () => setTimeout(() => { if (!yaziMi(document.activeElement)) document.body.classList.remove('klavye-acik'); }, 120));
  })();
})();
