/* Atlas Arena — öğretmen ekranı (K-1098): yarışma planla, listele, erken başlat, iptal, canlı izle ve sonuç raporu.
   Panelden açılır (uygulama.js › Atlas Arena). Sunucu: umal_arena_planla, umal_arena_ogretmen, umal_arena_yonet, umal_arena_izle. */
(function () {
  'use strict';
  let C = null, kok = null, izZ = 0, F = null;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tr = 'tr-TR', GUN = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  const KONU = ['Karışık', 'Genel Kültür', 'Tarih', 'Coğrafya', 'Edebiyat', 'Felsefe', 'Sosyal Bilimler', 'Matematik', 'Fizik', 'Kimya', 'Biyoloji', 'İngilizce'];
  const tarihYaz = iso => { const d = new Date(iso); return d.toLocaleDateString(tr, { day: 'numeric', month: 'long', timeZone: 'Europe/Istanbul' }) + ' ' + GUN[d.getDay()] + ' ' + d.toLocaleTimeString(tr, { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' }).replace(':', '.'); };
  const isoTR = (g, s) => g && s ? g + 'T' + s + ':00+03:00' : '';
  const bugun = (ek = 0) => { const d = new Date(Date.now() + ek * 864e5); return d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' }); };
  const uyar = m => (C.uyar || alert)(m);
  // 15 Aralık 2026: bilgisayardaki panelde Arena ekranları tek düzen (konum satırı, bölüm adları, oyunlar yan yana kutucuk). Telefon görünümü değişmez.
  const pn = () => window.matchMedia('(min-width: 761px)').matches;
  const OK_SAG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#cfe0f5" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>';
  async function rpc(ad, p) {
    try { const { data, error } = await C.sb.rpc(ad, p || {});
      if (error) return { ok: false, hata: /does not exist|schema cache|Could not find/i.test(error.message || '') ? "Atlas Arena için Supabase'de 20261202210000_umal_arena.sql ve 20261202210100_umal_arena_sorular.sql çalıştırılmalı." : 'Bağlantı kurulamadı.' };
      return data || { ok: false, hata: 'Bağlantı kurulamadı.' }; } catch (e) { return { ok: false, hata: 'Bağlantı kurulamadı.' }; }
  }
  const AMB = '<svg class="ao-amb" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="aoG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22e8ff"/><stop offset=".5" stop-color="#5aa8ff"/><stop offset="1" stop-color="#a35cff"/></linearGradient></defs><path d="M16 2 28 9v14L16 30 4 23V9z" fill="url(#aoG)"/><path d="M10 22 16 9l6 13M12.4 17.5h7.2" fill="none" stroke="#071020" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function stil() {
    if (document.getElementById('aoStil')) return;
    const s = document.createElement('style'); s.id = 'aoStil';
    s.textContent = `
.ao{max-width:760px}.ao-ust{display:flex;align-items:center;gap:12px;margin-bottom:14px;flex-wrap:wrap}.ao-ust h1{margin:0;font-size:22px;display:flex;align-items:center;gap:10px}.ao-amb{width:30px;height:30px}
.ao-ust .birincil{margin-left:auto}
.ao-pn .ao-yol{color:#7ff6ff;font-size:12.5px;font-weight:700;margin:0 0 6px}.ao-pn .ao-ust{margin-bottom:0}
.ao-sb{color:#9fb3cc;font-size:12.5px;font-weight:700;letter-spacing:.04em;margin:16px 0 8px}
.ao-oyun{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.ao-kut{display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:2px;padding:14px;border-radius:16px;border:1px solid #2a4468;background:#13233a;color:#fff;font:inherit;cursor:pointer;min-width:0}
.ao-kut:hover{background:#172a46}.ao-kut i{width:42px;height:42px;border-radius:13px;display:grid;place-items:center;margin-bottom:10px;box-shadow:inset 0 2px 0 #ffffff55}
.ao-kut b{font-size:16px;font-weight:800}.ao-kut small{color:#9fb3cc;font-size:13px;font-weight:600}
.ao-kut-alt{align-self:stretch;display:flex;justify-content:space-between;align-items:center;margin-top:12px;padding-top:10px;border-top:1px solid #1d3150;color:#cfe0f5;font-size:13px;font-weight:700}.ao-kut-alt span{display:inline-flex;align-items:center;gap:4px}
.ao-pn .ao-bos{border:1px dashed #2a4468;border-radius:16px;padding:18px}
.ao.ao-pn{max-width:none}.ao-pn .ao-oyun{gap:16px}
.ao-pn .ao-kut{flex-direction:row;align-items:center;gap:16px;padding:18px}
.ao-pn .ao-kut i{width:64px;height:64px;flex:none;border-radius:18px;margin:0}.ao-pn .ao-kut i svg{width:32px;height:32px}
.ao-kut-ic{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}.ao-pn .ao-kut b{font-size:17px}
.ao-kut-cip{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.ao-kut-cip span{border:1px solid #2a4468;background:#0f1c2e;border-radius:999px;padding:3px 10px;color:#cfe0f5;font-size:12.5px;font-weight:700;white-space:nowrap}
.ao-kut-cip span.rk{color:#ffd77a;border-color:#6b5520}.ao-kut-ok{flex:none;color:#9fb3cc;display:grid;place-items:center}
.ao-pan{border-radius:22px;padding:20px;background:radial-gradient(90% 50% at 0% 0%,#1d3a7a55,transparent 60%),linear-gradient(160deg,#0f1b36,#0a1328);border:1px solid #24345a;margin-bottom:14px}
.ao-alan{margin-top:16px}.ao-alan>label{display:block;color:#8ea3c0;font-size:11.5px;font-weight:800;margin-bottom:8px;letter-spacing:.12em;text-transform:uppercase}
.ao-tur{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ao-tur button{text-align:left;border-radius:16px;padding:14px;border:1px solid #2a3d5e;background:#ffffff06;color:#fff}
.ao-tur button.on{border-color:#22e8ff;background:linear-gradient(160deg,#22e8ff1f,#a35cff14);box-shadow:0 0 18px #22e8ff33}.ao-tur b{display:block;font-size:15.5px}.ao-tur small{color:#9fb3cc;font-size:12.5px;line-height:1.4;display:block;margin-top:3px}
.ao-cip{display:flex;flex-wrap:wrap;gap:7px}.ao-cip button{padding:8px 12px;border-radius:999px;border:1px solid #2a3d5e;font-weight:700;font-size:13px;color:#b8c6da;background:#ffffff06}
.ao-cip button.on{border-color:transparent;color:#071020;background:linear-gradient(90deg,#22e8ff,#a35cff)}.ao-cip button.sv{color:#7ff6ff;border-style:dashed}
.ao-iki{display:grid;grid-template-columns:1fr 1fr;gap:12px}.ao-iki input{width:100%}
.ao-not{margin-top:14px;font-size:13px;color:#9fb3cc;background:#ffffff08;border-radius:12px;padding:10px 12px;border:1px solid #ffffff12;line-height:1.45}
.ao-alt{display:flex;gap:10px;margin-top:18px;justify-content:flex-end;flex-wrap:wrap}
.ao-k{display:flex;gap:12px;align-items:center;padding:14px;border-radius:16px;background:var(--kart,#13233a);border:1px solid var(--cizgi,#2a4468);margin-bottom:10px;flex-wrap:wrap}
.ao-k .m{flex:1;min-width:200px}.ao-k b{font-size:15px}.ao-k small{display:block;color:#9fb3cc;font-size:12.5px;margin-top:2px}
.ao-rz{display:inline-block;font-size:10.5px;font-weight:800;letter-spacing:.1em;padding:3px 8px;border-radius:99px;margin-right:6px;vertical-align:2px}
.ao-rz.c{background:linear-gradient(90deg,#ff3d6e,#ff8a3d);color:#fff}.ao-rz.s{background:linear-gradient(90deg,#5aa8ff,#a35cff);color:#fff}.ao-rz.b{background:#ffffff1a;color:#cfe0f5}.ao-rz.i{background:#ff3b4e33;color:#ff9aa5}
.ao-k .d{display:flex;gap:8px;flex-wrap:wrap}
.ao-bos{color:#9fb3cc;padding:24px;text-align:center}
.ao-iz{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:12px}.ao-iz div{background:#ffffff08;border:1px solid #ffffff12;border-radius:14px;padding:12px;text-align:center}
.ao-iz b{display:block;font-size:26px;font-weight:800;font-variant-numeric:tabular-nums}.ao-iz small{color:#9fb3cc;font-size:12px}
.ao-tablo{width:100%;border-collapse:collapse;margin-top:10px;font-size:13.5px}.ao-tablo td,.ao-tablo th{padding:8px 6px;border-bottom:1px solid #ffffff12;text-align:left}.ao-tablo th{color:#8ea3c0;font-size:11.5px;letter-spacing:.06em}
.ao-tablo .s{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.ao-cub{height:7px;border-radius:4px;background:#ffffff14;overflow:hidden;min-width:60px}.ao-cub i{display:block;height:100%;background:linear-gradient(90deg,#2be89c,#22e8ff)}
.ao-h2{font-size:15px;margin:18px 0 4px}
@media (max-width:620px){.ao-iki,.ao-tur{grid-template-columns:1fr}.ao-iz{grid-template-columns:1fr 1fr 1fr}.ao-iz b{font-size:21px}}
`;
    document.head.appendChild(s);
  }

  // ---------------------------------------------------------------- liste
  async function liste() {
    clearInterval(izZ); izZ = 0;
    kok.innerHTML = pn() ? `<div class="ao ao-pn"><div class="ao-yol"><b>Atlas Arena</b></div><div class="ao-ust"><h1>${AMB}Atlas Arena</h1><button class="birincil" data-yeni>Yeni yarışma</button></div><div class="ao-bos">Yükleniyor…</div></div>`
      : `<div class="ao"><div class="ao-ust"><h1>${AMB}Atlas Arena</h1><button class="birincil" data-yeni>Yeni yarışma</button></div><div class="ao-bos">Yükleniyor…</div></div>`;
    kok.querySelector('[data-yeni]').onclick = () => form();
    bilgiKart();
    const r = await rpc('umal_arena_ogretmen'); const yer = kok.querySelector('.ao-bos'); if (!yer) return;
    if (!r.ok) { yer.textContent = r.hata; return; }
    const t = new Date(r.simdi).getTime(), L = (r.liste || []).filter(a => a.durum !== 'iptal');   // 7 Aralık 2026: iptal edilenler listede gösterilmez
    if (!L.length) { yer.innerHTML = 'Henüz yarışma planlamadınız.<br>"Yeni yarışma" ile sınıflarınız için canlı ya da süreli bir bilgi yarışması açın.'; return; }
    yer.outerHTML = L.map(a => kart(a, t)).join('');
    kok.querySelectorAll('[data-iz]').forEach(b => b.onclick = () => izle(b.dataset.iz));
    kok.querySelectorAll('[data-bas]').forEach(b => b.onclick = async () => { if (!(await C.onayla('Yarışma 5 saniye sonra başlasın mı? Bekleme salonundaki öğrencilere ilk soru gelir.'))) return; const q = await rpc('umal_arena_yonet', { p_id: b.dataset.bas, p_islem: 'baslat' }); if (!q.ok) uyar(q.hata); else izle(b.dataset.bas); });
    kok.querySelectorAll('[data-sil]').forEach(b => b.onclick = async () => { if (!(await C.onayla('Bu yarışma, sonuçları ve öğrenci cevaplarıyla birlikte kalıcı olarak silinsin mi?'))) return; const q = await rpc('umal_arena_yonet', { p_id: b.dataset.sil, p_islem: 'sil' }); if (!q.ok) uyar(q.hata); liste(); });   // 14 Aralık 2026: BİTTİ'ye dokununca yarışma silinir
    kok.querySelectorAll('[data-iptal]').forEach(b => b.onclick = async () => { if (!(await C.onayla('Bu yarışma iptal edilsin mi? Öğrenciler artık katılamaz.'))) return; const q = await rpc('umal_arena_yonet', { p_id: b.dataset.iptal, p_islem: 'iptal' }); if (!q.ok) uyar(q.hata); liste(); });
  }
  // 5 Aralık 2026: öğretmenler arası bilgi yarışması (tek başına ya da düello) Arena'nın içinden açılır (oyun/bilgi.js, açılınca yüklenir)
  function bilgiKart() {
    const ust = kok.querySelector('.ao-ust'); if (!ust) return;
    if (pn()) {
      let ks = '', rk = ''; try { ks = localStorage.getItem('umal_bq_konu_sayi') || ''; rk = localStorage.getItem('umal_bq_rekor') || ''; } catch (e) {}
      const BIK = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 3 5 14h6l-1 7 8-11h-6z"/></svg>';
      const DIK = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z" fill="#fff" fill-opacity=".35"/></svg>';
      // 15 Aralık 2026: tam genişlik; büyük yatay kart, solda simge, altta bilgi çipleri, sağda ok
      const kut = (a, ik, renk, sinir, ad, alt, cip) => `<button ${a} class="ao-kut" style="border-color:${sinir}"><i style="background:${renk}">${ik}</i><span class="ao-kut-ic"><b>${ad}</b><small>${alt}</small><span class="ao-kut-cip">${cip}</span></span><span class="ao-kut-ok">${OK_SAG}</span></button>`;
      ust.insertAdjacentHTML('afterend', `<div class="ao-sb">Oyunlar</div><div class="ao-oyun">${kut('data-bilgioyun', BIK, 'linear-gradient(150deg,#ff5f6d,#a35cff)', '#5b3fa0', 'Bilgi yarışması', 'Tek başına ya da bir öğretmen arkadaşınla', `<span>${ks ? ks + ' konu' : 'Tek başına · Meydan oku'}</span>${rk && +rk > 0 ? `<span class="rk">Rekor ${+rk}</span>` : ''}`)}${kut('data-dunyaoyun', DIK, 'linear-gradient(150deg,#ffcc33,#e8710a)', '#7a5a12', 'Dünya Turu', 'Haritada ülkeleri bul, bayrağını öğren', '<span>3 mod</span>')}</div><div class="ao-sb">Yarışmalarım</div>`);
      kok.querySelector('[data-bilgioyun]').onclick = bilgiAc;
      kok.querySelector('[data-dunyaoyun]').onclick = dunyaAc;
      return;
    }
    ust.insertAdjacentHTML('afterend', `<button data-bilgioyun style="display:flex;align-items:center;gap:14px;width:100%;text-align:left;margin:0 0 14px;padding:14px 16px;border-radius:20px;cursor:pointer;color:#fff;font:inherit;border:1px solid #a35cff88;background:linear-gradient(120deg,#22e8ff1f,#a35cff26),linear-gradient(160deg,#0f1b36,#0a1328)">
      <i style="width:46px;height:46px;flex:none;display:grid;place-items:center;filter:drop-shadow(0 6px 10px #0006)"><svg viewBox="0 0 52 52" width="46" height="46"><defs><linearGradient id="bkB1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5f6d"/><stop offset="1" stop-color="#a35cff"/></linearGradient><linearGradient id="bkB2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe680"/><stop offset="1" stop-color="#ffb020"/></linearGradient></defs><rect x="3" y="3" width="46" height="46" rx="15" fill="url(#bkB1)"/><rect x="3" y="3" width="46" height="23" rx="15" fill="#fff" opacity=".14"/><path d="M29 7 17 28h8l-3 17 13-22h-8z" fill="url(#bkB2)" stroke="#7a3d00" stroke-width="1"/><text x="12" y="20" font-weight="900" font-size="10" fill="#fff">V</text><text x="35" y="42" font-weight="900" font-size="10" fill="#fff">S</text></svg></i>
      <span style="flex:1;min-width:0"><b style="font-size:16px;font-weight:800;display:block">Bilgi yarışması</b><small style="color:#cfe0f5;font-size:13px;font-weight:600">Tek başınıza oynayın ya da bir öğretmen arkadaşınıza meydan okuyun</small></span>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#cfe0f5" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg></button>`);
    kok.querySelector('[data-bilgioyun]').onclick = bilgiAc;
    // 8 Aralık 2026: Dünya Turu (oyun/dunya.js)
    kok.querySelector('[data-bilgioyun]').insertAdjacentHTML('afterend', `<button data-dunyaoyun style="display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:20px;cursor:pointer;color:#fff;font:inherit;text-align:left;width:100%;margin:0 0 14px;border:1px solid #ffcc3388;background:linear-gradient(120deg,#ffcc3322,#22e8ff1a)"><i style="width:46px;height:46px;border-radius:15px;flex:none;display:grid;place-items:center;background:linear-gradient(150deg,#ffcc33,#e8710a);box-shadow:inset 0 2px 0 #ffffff55,0 6px 16px #0006"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z" fill="#fff" fill-opacity=".35"/></svg></i><span style="flex:1;min-width:0"><b style="font-size:16px;font-weight:800;display:block">Dünya Turu</b><small style="color:#cfe0f5;font-size:13px;font-weight:600">Haritada ülkeleri bul, bayrağını ve simgesini öğren</small></span><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#cfe0f5" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg></button>`);
    kok.querySelector('[data-dunyaoyun]').onclick = dunyaAc;
  }
  async function dunyaAc() {
    clearInterval(izZ); izZ = 0;
    if (!window.UmalDunya) { try { await new Promise((ok, red) => { const sc = document.createElement('script'); sc.src = 'oyun/dunya.js?v=202612201200'; sc.onload = ok; sc.onerror = red; document.head.appendChild(sc); }); } catch (e) { (C.uyar || alert)('Dünya Turu yüklenemedi; bağlantınızı kontrol edin.'); return; } }
    if (!kok.isConnected) return;
    window.UmalDunya.ac({ kok, geri: () => liste() });
  }
  async function bilgiAc() {
    clearInterval(izZ); izZ = 0;
    if (!window.UmalBilgiOyun) { try { await new Promise((ok, red) => { const sc = document.createElement('script'); sc.src = 'oyun/bilgi.js?v=202612201200'; sc.onload = ok; sc.onerror = red; document.head.appendChild(sc); }); } catch (e) { (C.uyar || alert)('Bilgi yarışması yüklenemedi; bağlantınızı kontrol edin.'); return; } }
    if (!kok.isConnected) return;
    window.UmalBilgiOyun.ac({ sb: C.sb, kok, no: () => '', kod: () => '', uyar: C.uyar, onayla: C.onayla, ogretmen: true, panel: true, kokYol: 'oyun/', geri: () => liste() });
  }
  const bitisOf = a => a.mod === 'sureli' ? new Date(a.bitis).getTime() : new Date(a.basladi || a.plan).getTime() + (3 + a.n * (a.sure + a.ara)) * 1000;
  function kart(a, t) {
    const bas = new Date(a.basladi || a.plan).getTime(), bitti = t > bitisOf(a), iptal = a.durum === 'iptal', suruyor = !bitti && !iptal && t >= bas;
    const rz = iptal ? '<span class="ao-rz i">İPTAL</span>' : bitti ? (a.benim !== false ? `<button type="button" class="ao-rz b" data-sil="${a.id}" title="Yarışmayı sil" style="border:0;cursor:pointer;font:inherit">BİTTİ</button>` : '<span class="ao-rz b">BİTTİ</span>') : a.mod === 'canli' ? `<span class="ao-rz c">${suruyor ? 'ŞİMDİ CANLI' : 'CANLI'}</span>` : `<span class="ao-rz s">${suruyor ? 'AÇIK' : 'SÜRELİ'}</span>`;
    const zaman = a.mod === 'canli' ? tarihYaz(a.basladi || a.plan) : tarihYaz(a.plan) + ' – ' + tarihYaz(a.bitis);
    const d = [];
    if (!iptal && (suruyor || bitti || a.sayi)) d.push(`<button class="ikincil" data-iz="${a.id}">${bitti ? 'Sonuçlar' : 'İzle'}</button>`);
    if (!iptal && !bitti && a.benim !== false) {
      if (a.mod === 'canli' && !suruyor && bas - t <= 30 * 60000) d.push(`<button class="birincil" data-bas="${a.id}">Şimdi başlat</button>`);
      if (!suruyor) d.push(`<button class="tehlike" data-iptal="${a.id}">İptal</button>`);
    }
    return `<div class="ao-k"><div class="m">${rz}<b>${esc(a.ad)}</b><small>${esc(a.siniflar.join(', '))} · ${a.n} soru · ${a.sure} sn · ${zaman}</small><small>${a.sayi} katılımcı${a.mod === 'canli' ? ' · kontenjan ' + a.kontenjan : ''}${a.benim === false ? ' · ' + esc(a.ogretmen) : ''}</small></div><div class="d">${d.join('')}</div></div>`;
  }

  // ---------------------------------------------------------------- planlama formu
  function form() {
    clearInterval(izZ); izZ = 0;
    const sin = (C.siniflar && C.siniflar()) || [];
    F = F || { mod: 'canli', siniflar: [], brans: 'Karışık', n: 15, sure: 20, gun: bugun(1), saat: '20:30', bgun: bugun(3), bsaat: '22:00', ad: '' };
    const sev = [...new Set(sin.map(s => (s.match(/^\d+/) || [''])[0]).filter(Boolean))];
    const cip = (L, sec, ad, ek) => L.map(x => `<button data-${ad}="${esc(x)}" class="${sec(x) ? 'on' : ''} ${ek ? ek(x) : ''}">${esc(String(x))}</button>`).join('');
    kok.innerHTML = `<div class="ao"><div class="ao-ust"><h1>${AMB}Yeni yarışma</h1></div><div class="ao-pan">
      <div class="ao-alan" style="margin-top:0"><label>Tür</label><div class="ao-tur">
        <button data-artur="canli" class="${F.mod === 'canli' ? 'on' : ''}"><b>Canlı</b><small>Herkes aynı saatte, aynı soruyu çözer. İlk katılan 150 kişi yarışır.</small></button>
        <button data-artur="sureli" class="${F.mod === 'sureli' ? 'on' : ''}"><b>Süreli</b><small>Belirlediğiniz aralıkta herkes istediği an girip çözer. Kişi sınırı yok.</small></button></div></div>
      <div class="ao-alan"><label>Sınıflar</label><div class="ao-cip">${cip(sev, v => sin.filter(s => s.startsWith(v + '-')).every(s => F.siniflar.includes(s)), 'sev', () => 'sv').replace(/(data-sev="(\d+)"[^>]*>)\d+/g, '$1Tüm $2. sınıflar')}</div>
        <div class="ao-cip" style="margin-top:8px">${cip(sin, v => F.siniflar.includes(v), 'sin')}</div></div>
      <div class="ao-alan"><label>Konu</label><div class="ao-cip">${cip(KONU, v => F.brans === v, 'konu')}</div></div>
      <div class="ao-iki"><div class="ao-alan"><label>Soru sayısı</label><div class="ao-cip">${cip([10, 15, 20, 25, 30], v => F.n === v, 'n')}</div></div>
        <div class="ao-alan"><label>Her soru için süre</label><div class="ao-cip">${cip([15, 20, 30], v => F.sure === v, 'sure').replace(/>(\d+)</g, '>$1 sn<')}</div></div></div>
      <div class="ao-iki"><div class="ao-alan"><label>${F.mod === 'canli' ? 'Gün' : 'Açılış günü'}</label><input type="date" data-f="gun" value="${F.gun}" min="${bugun()}"></div>
        <div class="ao-alan"><label>${F.mod === 'canli' ? 'Saat' : 'Açılış saati'}</label><input type="time" data-f="saat" value="${F.saat}" min="07:00" max="22:00"></div></div>
      ${F.mod === 'sureli' ? `<div class="ao-iki"><div class="ao-alan"><label>Kapanış günü</label><input type="date" data-f="bgun" value="${F.bgun}" min="${bugun()}"></div><div class="ao-alan"><label>Kapanış saati</label><input type="time" data-f="bsaat" value="${F.bsaat}"></div></div>` : ''}
      <div class="ao-alan"><label>Yarışmanın adı (isteğe bağlı)</label><input data-f="ad" value="${esc(F.ad)}" maxlength="60" placeholder="${esc(F.brans === 'Karışık' ? 'Bilgi Arenası' : F.brans + ' Arenası')}" style="width:100%"></div>
      <div class="ao-not">${F.mod === 'canli' ? 'Öğrenciler katılımı başlangıçtan 30 dakika önce açılan bekleme salonundan yapar. İsterseniz başlangıçtan önce "Şimdi başlat" ile erken başlatabilirsiniz. Yarışma 07.00 ile 22.00 arasında olmalı; iki canlı yarışma arasında en az 45 dakika bulunur.' : 'Öğrenci "Başla"ya basınca sorular art arda gelir. Sıralama, kapanış saatinden sonra herkese açıklanır.'} Sorular tahtadaki bilgi yarışması havuzundan rastgele seçilir; şıkların sırası her öğrencide farklıdır.</div>
      <div class="ao-alt"><button class="ikincil" data-vazgec>Vazgeç</button><button class="birincil" data-planla>Yarışmayı planla</button></div></div></div>`;
    const yeniden = () => { oku(); form(); };
    kok.querySelectorAll('[data-artur]').forEach(b => b.onclick = () => { oku(); F.mod = b.dataset.artur; form(); });
    kok.querySelectorAll('[data-sev]').forEach(b => b.onclick = () => { const L = sin.filter(s => s.startsWith(b.dataset.sev + '-')), hep = L.every(s => F.siniflar.includes(s));
      F.siniflar = hep ? F.siniflar.filter(s => !L.includes(s)) : [...new Set([...F.siniflar, ...L])]; yeniden(); });
    kok.querySelectorAll('[data-sin]').forEach(b => b.onclick = () => { const v = b.dataset.sin; F.siniflar = F.siniflar.includes(v) ? F.siniflar.filter(s => s !== v) : [...F.siniflar, v]; yeniden(); });
    kok.querySelectorAll('[data-konu]').forEach(b => b.onclick = () => { F.brans = b.dataset.konu; yeniden(); });
    kok.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { F.n = +b.dataset.n; yeniden(); });
    kok.querySelectorAll('[data-sure]').forEach(b => b.onclick = () => { F.sure = +b.dataset.sure; yeniden(); });
    kok.querySelector('[data-vazgec]').onclick = () => liste();
    kok.querySelector('[data-planla]').onclick = async ev => {
      oku(); const b = ev.currentTarget;
      if (!F.siniflar.length) return uyar('En az bir sınıf seçin.');
      b.disabled = true; b.textContent = 'Planlanıyor…';
      const r = await rpc('umal_arena_planla', { p: { mod: F.mod, siniflar: F.siniflar, brans: F.brans, n: F.n, sure: F.sure, plan: isoTR(F.gun, F.saat), bitis: F.mod === 'sureli' ? isoTR(F.bgun, F.bsaat) : '', ad: F.ad || (F.brans === 'Karışık' ? 'Bilgi Arenası' : F.brans + ' Arenası') } });
      if (!r.ok) { b.disabled = false; b.textContent = 'Yarışmayı planla'; return uyar(r.hata); }
      F = null; liste();
    };
  }
  function oku() { if (!F) return; kok.querySelectorAll('[data-f]').forEach(e => { F[e.dataset.f] = e.value; }); }

  // ---------------------------------------------------------------- canlı izleme ve rapor
  async function izle(id) {
    clearInterval(izZ); izZ = 0;
    kok.innerHTML = `<div class="ao"><div class="ao-ust"><button class="ikincil" data-geri data-ustgeri><ok-s class=t></ok-s> Geri</button></div><div id="aoIz" class="ao-bos">Yükleniyor…</div></div>`;
    kok.querySelector('[data-geri]').onclick = () => liste();
    const ciz = async () => {
      const r = await rpc('umal_arena_izle', { p_id: id }); const y = kok.querySelector('#aoIz'); if (!y) { clearInterval(izZ); return; }
      if (!r.ok) { y.textContent = r.hata; clearInterval(izZ); return; }
      const a = r.arena, n = a.n, ev = r.evre, P = r.oyuncular || [], Q = r.sorular || [];
      const durum = a.mod === 'sureli' ? (new Date(r.simdi) > new Date(a.bitis) ? 'Kapandı' : 'Açık') : ev === 'bekle' ? 'Bekleme salonu' : ev === 'hazir' ? 'Başlıyor' : ev === 'bitti' ? 'Bitti' : `${r.i + 1}. soru${ev === 'sonuc' ? ' · sonuç' : ''}`;
      const cevapNow = ev === 'soru' || ev === 'sonuc' ? (Q[r.i] || {}).cevap || 0 : null;
      y.className = '';
      y.innerHTML = `<div class="ao-pan"><span class="ao-rz ${a.mod === 'canli' ? 'c' : 's'}">${a.mod === 'canli' ? 'CANLI' : 'SÜRELİ'}</span><b style="font-size:18px">${esc(a.ad)}</b>
        <div class="soluk kucuk" style="margin-top:4px">${esc(a.siniflar.join(', '))} · ${n} soru · ${a.sure} sn</div>
        <div class="ao-iz"><div><b>${P.length}</b><small>katılımcı</small></div><div><b style="font-size:18px;line-height:1.75">${esc(durum)}</b><small>durum</small></div><div><b>${cevapNow == null ? P.reduce((s, o) => s + o.dogru, 0) : cevapNow}</b><small>${cevapNow == null ? 'toplam doğru' : 'bu soruya cevap'}</small></div></div>
        ${a.mod === 'canli' && ev === 'soru' && Q[r.i] ? `<div class="ao-not"><b>${r.i + 1}. ${esc(Q[r.i].metin)}</b><br>Doğru cevap: ${esc(Q[r.i].dogru_sik)}</div>` : ''}</div>
        <div class="ao-h2">Sıralama</div><table class="ao-tablo"><tr><th>#</th><th>ÖĞRENCİ</th><th>SINIF</th><th class="s">DOĞRU</th><th class="s">PUAN</th></tr>
        ${P.length ? P.slice(0, 50).map((o, k) => `<tr><td>${k + 1}</td><td>${esc(o.ad)}</td><td>${esc(o.sinif)}</td><td class="s">${o.dogru}</td><td class="s">${o.puan}</td></tr>`).join('') : '<tr><td colspan="5" class="soluk">Henüz katılan yok.</td></tr>'}</table>
        ${P.length > 50 ? `<div class="soluk kucuk" style="margin-top:6px">İlk 50 gösteriliyor · toplam ${P.length} kişi</div>` : ''}
        <div class="ao-h2">Sorular</div><table class="ao-tablo"><tr><th>#</th><th>SORU</th><th class="s">CEVAPLAYAN</th><th style="width:110px">DOĞRU ORANI</th></tr>
        ${Q.map(q => { const o = q.cevap ? Math.round(100 * q.dogru / q.cevap) : 0; return `<tr><td>${q.i + 1}</td><td>${esc(q.metin)}<div class="soluk kucuk">${esc(q.dogru_sik)}</div></td><td class="s">${q.cevap}</td><td><div class="ao-cub"><i style="width:${o}%"></i></div><div class="soluk kucuk">%${o}</div></td></tr>`; }).join('')}</table>`;
      const canliSurer = a.mod === 'canli' ? ev !== 'bitti' : new Date(r.simdi) < new Date(a.bitis);
      if (!canliSurer) { clearInterval(izZ); izZ = 0; }
    };
    await ciz(); if (kok.querySelector('#aoIz')) izZ = setInterval(() => { if (!document.hidden) ciz(); }, 4000);
  }

  function ac(c) { C = c; kok = c.kok; stil(); F = null; liste(); }
  function kapat() { clearInterval(izZ); izZ = 0; if (window.UmalDunya) window.UmalDunya.kapat(); if (window.UmalBilgiOyun) window.UmalBilgiOyun.kapat(); }
  window.UmalArenaOgretmen = { ac, kapat };
})();
