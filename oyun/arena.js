/* Atlas Arena — öğrenci ekranı (K-1098). Öğrenci girişinden açılır (ogrenci.js › Atlas Arena).
   Telefon canlı bağlantı açmaz: zaman çizelgesi sunucudadır (umal_arena_durum). Telefon yalnız evre değişirken sorar
   (soru açıldı, süre bitti, sonuç geldi; aralara 0–0,6 sn rastgele gecikme eklenir), böylece 150 kişi aynı anda sunucuya yüklenmez.
   Katılırken kimlik bir kez doğrulanır; sonra oyuna özel anahtarla (token) devam edilir. Müzik oyun/arena-ses.js'te. */
(function () {
  'use strict';
  let C = null, kok = null, ekran = 'liste', liste = [], A = null, D = null, z = 0, sayZ = 0, sesKey = '', mesgul = false, gonderildi = null, saatFark = 0;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tr = 'tr-TR', GUN = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  const bas = a => String(a || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toLocaleUpperCase(tr);
  const AV = [['#ff6b9a', '#a3124a'], ['#4f8cff', '#1f3aa8'], ['#ffc94a', '#b86b00'], ['#34d399', '#0b6b4a'], ['#a35cff', '#4b1fa8'], ['#22e8ff', '#0b5c7a'], ['#ff8a3d', '#a3430b'], ['#5aa8ff', '#1b3c8a']];
  const av = (ad, ek) => { const r = AV[[...String(ad || '')].reduce((a, c) => a + c.charCodeAt(0), 0) % AV.length]; return `<i class="ar-av ${ek || ''}" style="--a:${r[0]};--b:${r[1]}">${esc(bas(ad))}</i>`; };
  const simdi = () => Date.now() + saatFark;
  const saatYaz = iso => { const d = new Date(iso); return GUN[d.getDay()] + ' ' + d.toLocaleTimeString(tr, { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' }).replace(':', '.'); };
  const gunYaz = iso => { const d = new Date(iso), b = new Date(simdi()), y = new Date(b); y.setDate(b.getDate() + 1);
    const ayni = (p, q) => p.toDateString() === q.toDateString();
    return (ayni(d, b) ? 'Bugün' : ayni(d, y) ? 'Yarın' : d.toLocaleDateString(tr, { day: 'numeric', month: 'long' }) + ' ' + GUN[d.getDay()]) + ' ' + d.toLocaleTimeString(tr, { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' }).replace(':', '.'); };
  const SES = () => window.ArenaSes;
  const SEKIL = [
    '<svg viewBox="0 0 24 24"><path d="M12 3.5 21.5 20h-19z" fill="#fff"/></svg>',
    '<svg viewBox="0 0 24 24"><path d="M12 2.5 21.5 12 12 21.5 2.5 12z" fill="#fff"/></svg>',
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#fff"/></svg>',
    '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="3" fill="#fff"/></svg>'];
  const AMB = '<svg class="ar-amb" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="arG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22e8ff"/><stop offset=".5" stop-color="#5aa8ff"/><stop offset="1" stop-color="#a35cff"/></linearGradient></defs><path d="M16 2 28 9v14L16 30 4 23V9z" fill="url(#arG)"/><path d="M16 2 28 9v14L16 30 4 23V9z" fill="none" stroke="#ffffff66"/><path d="M10 22 16 9l6 13M12.4 17.5h7.2" fill="none" stroke="#071020" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const SES_IK = k => k ? '<svg viewBox="0 0 24 24" fill="none" stroke="#cfe0f5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="#cfe0f533"/><path d="m17 9 5 6M22 9l-5 6"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="#cfe0f5" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="#cfe0f533"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
  const TIK = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  const CARPI = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"><path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/></svg>';
  const SIMSEK = '<svg viewBox="0 0 24 24" width="14" height="14"><path d="M13.5 2 5 13.5h6L10 22l9-12h-6z" fill="#ffd77a"/></svg>';
  const TAC = '<svg viewBox="0 0 24 24" width="30" height="30"><path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5z" fill="#ffd34d" stroke="#b07800" stroke-width="1.2" stroke-linejoin="round"/></svg>';

  async function rpc(ad, p, kimlik) {
    try { const { data, error } = await C.sb.rpc(ad, Object.assign(kimlik ? { p_no: C.no(), p_kod: C.kod() } : {}, p || {}));
      if (error) return { ok: false, hata: /does not exist|schema cache|Could not find/i.test(error.message || '') ? 'Atlas Arena henüz hazırlanıyor.' : 'Bağlantı kurulamadı.', ag: true };
      return data || { ok: false, hata: 'Bağlantı kurulamadı.', ag: true }; } catch (e) { return { ok: false, hata: 'Bağlantı kurulamadı.', ag: true }; }
  }
  const uyar = m => (C.uyar || alert)(m);
  const zamanSil = () => { clearTimeout(z); z = 0; clearInterval(sayZ); sayZ = 0; };

  // ---------------------------------------------------------------- stil (ağır efekt yok: bulanıklık yok, sonsuz animasyon yalnız iki küçük öğede)
  function stil() {
    if (document.getElementById('arStil')) return;
    const s = document.createElement('style'); s.id = 'arStil';
    s.textContent = `
.ar{max-width:520px;margin:0 auto 18px;border-radius:30px;padding:16px 15px 20px;position:relative;overflow:hidden;color:#eef4ff;min-height:72vh;
 background:radial-gradient(120% 55% at 50% -10%,#1d3a7a 0%,#0b1430 45%,#060b1a 100%);border:1px solid #24345a}
.ar:before{content:'';position:absolute;inset:0;pointer-events:none;background:radial-gradient(40% 25% at 12% 0%,#22e8ff2e,transparent 70%),radial-gradient(40% 25% at 88% 0%,#a35cff2e,transparent 70%)}
.ar>*{position:relative}
.ar-ust{display:flex;justify-content:space-between;align-items:center;font-size:12.5px;color:#9fb3cc;font-weight:700;gap:10px}
.ar-logo{display:flex;align-items:center;gap:9px;font-weight:800;letter-spacing:.08em;font-size:14px;color:#fff}.ar-amb{width:30px;height:30px}
.ar-ses{width:36px;height:36px;border-radius:50%;background:#ffffff12;border:1px solid #ffffff24;display:grid;place-items:center;cursor:pointer;padding:0}.ar-ses svg{width:17px;height:17px}
.ar-cam{background:linear-gradient(160deg,#16244a,#0c1632);border:1px solid #ffffff1c;border-radius:24px;padding:18px;margin-top:14px;box-shadow:0 10px 30px #0006,inset 0 1px 0 #ffffff22}
.ar-rozet{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;background:linear-gradient(90deg,#ff3d6e,#ff8a3d);font-weight:800;font-size:11px;letter-spacing:.12em}
.ar-rozet i{width:7px;height:7px;border-radius:50%;background:#fff}.ar-rozet.sr{background:linear-gradient(90deg,#5aa8ff,#a35cff)}.ar-rozet.bt{background:#ffffff1f;color:#cfe0f5}
.ar-bas{font-size:23px;font-weight:800;margin-top:10px;line-height:1.18;letter-spacing:-.01em}.ar-bas span{background:linear-gradient(90deg,#22e8ff,#a35cff);-webkit-background-clip:text;background-clip:text;color:transparent}
.ar-bilgi{color:#9fb3cc;margin-top:6px;font-size:13.5px}
.ar-sayac{display:flex;gap:8px;justify-content:center;margin:16px 0 6px}.ar-sayac div{background:linear-gradient(180deg,#0a1430,#050b1c);border:1px solid #2a4a86;border-radius:14px;padding:9px 10px;text-align:center;min-width:66px}
.ar-sayac b{display:block;font-size:30px;font-weight:800;color:#fff;text-shadow:0 0 14px #22e8ff88;font-variant-numeric:tabular-nums}.ar-sayac small{color:#8ea3c0;font-size:10.5px;letter-spacing:.1em;text-transform:uppercase}
.ar-kont{display:flex;justify-content:space-between;color:#9fb3cc;font-size:12.5px;font-weight:700;margin-top:10px}.ar-kont b{color:#fff}
.ar-bar{height:8px;border-radius:5px;background:#ffffff12;overflow:hidden;margin-top:6px}.ar-bar i{display:block;height:100%;background:linear-gradient(90deg,#22e8ff,#a35cff)}
.ar-btn{display:block;width:100%;text-align:center;border-radius:18px;padding:16px;font:inherit;font-weight:800;font-size:17px;margin-top:16px;color:#071020;border:0;cursor:pointer;
 background:linear-gradient(90deg,#22e8ff,#5aa8ff 50%,#a35cff);box-shadow:0 10px 26px #22e8ff44,inset 0 2px 0 #ffffff88,inset 0 -4px 0 #0003}
.ar-btn:disabled{opacity:.55}.ar-btn.ikinci{background:#ffffff12;color:#fff;box-shadow:none;border:1px solid #ffffff26;font-size:15px;padding:13px}
.ar-not{color:#9fb3cc;font-size:13px;line-height:1.5;margin-top:6px}
.ar-bos{text-align:center;padding:40px 10px;color:#9fb3cc;font-size:14.5px;line-height:1.55}
.ar-av{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:13px;color:#fff;font-style:normal;flex:none;
 background:linear-gradient(140deg,var(--a),var(--b));box-shadow:0 0 0 2px #0b1430,0 0 0 3.5px #22e8ff88}
.ar-avlar{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;justify-items:center;margin-top:26px}
.ar-yeni{animation:arGir .5s ease-out both}@keyframes arGir{from{transform:scale(.4);opacity:0}}
.ar-sayi{font-size:52px;font-weight:800;text-align:center;margin-top:34px;text-shadow:0 0 24px #22e8ff66;font-variant-numeric:tabular-nums}.ar-sayi small{font-size:16px;color:#8ea3c0;font-weight:700;text-shadow:none}
.ar-ortala{text-align:center;color:#9fb3cc;font-size:13.5px;margin-top:2px}
.ar-nabiz{width:150px;height:150px;margin:26px auto 0;border-radius:50%;display:grid;place-items:center;border:1px solid #22e8ff55;box-shadow:0 0 0 18px #22e8ff0d,0 0 0 40px #22e8ff08}
.ar-nabiz b{font-size:64px;font-weight:800;text-shadow:0 0 24px #22e8ff}
.ar-ilerle{display:flex;gap:4px;margin-top:12px}.ar-ilerle i{flex:1;height:5px;border-radius:3px;background:#ffffff14}.ar-ilerle i.d{background:linear-gradient(90deg,#22e8ff,#a35cff)}
.ar-halka{width:88px;height:88px;margin:14px auto 0;position:relative}.ar-halka svg{position:absolute;inset:0;transform:rotate(-90deg)}
.ar-halka circle.on{stroke-dasharray:251.3;animation:arHalka linear forwards}@keyframes arHalka{to{stroke-dashoffset:251.3}}
.ar-halka b{position:absolute;inset:0;display:grid;place-items:center;font-size:32px;font-weight:800;text-shadow:0 0 18px #ffc43d99;font-variant-numeric:tabular-nums}
.ar-halka.az b{color:#ff8a8a}
.ar-soru{font-size:19.5px;font-weight:800;line-height:1.38;text-align:center;margin:14px 4px 16px}
.ar-siklar{display:grid;grid-template-columns:1fr 1fr;gap:11px}
.ar-sik{min-height:118px;border-radius:22px;padding:12px;display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start;gap:8px;font:inherit;font-weight:800;font-size:15px;line-height:1.25;color:#fff;text-align:left;
 position:relative;overflow:hidden;border:0;cursor:pointer;box-shadow:0 10px 22px #0007,inset 0 2px 0 #ffffff55,inset 0 -6px 0 #00000033;transition:transform .12s,opacity .2s,filter .2s}
.ar-sik:active{transform:scale(.97)}.ar-sik .ik{width:36px;height:36px;border-radius:12px;background:#ffffff26;display:grid;place-items:center;flex:none}.ar-sik .ik svg{width:20px;height:20px}
.ar-s1{background:linear-gradient(150deg,#ff5f6d,#d81b4a)}.ar-s2{background:linear-gradient(150deg,#4f8cff,#2348d8)}.ar-s3{background:linear-gradient(150deg,#ffc94a,#e07b00)}.ar-s4{background:linear-gradient(150deg,#34d399,#0f8a5f)}
.ar-siklar.kilit .ar-sik{cursor:default}.ar-siklar.kilit .ar-sik:not(.sec):not(.dg){opacity:.32;filter:saturate(.4)}
.ar-sik.sec{outline:3px solid #fff;outline-offset:2px}.ar-sik.dg{outline:3px solid #7dffc4;outline-offset:2px;box-shadow:0 0 26px #2be89c99}
.ar-sik .rz{position:absolute;right:10px;top:10px;width:26px;height:26px;border-radius:50%;display:grid;place-items:center}.ar-sik .rz svg{width:15px;height:15px}
.ar-bekle{text-align:center;color:#cfe0f5;font-weight:700;font-size:14px;margin-top:14px}
.ar-sonuc{border-radius:26px;padding:20px;text-align:center;margin-top:14px;position:relative;overflow:hidden}
.ar-sonuc.e{background:radial-gradient(80% 100% at 50% 0%,#2be89c55,transparent 70%),linear-gradient(160deg,#0f5a3f,#082a20);border:1px solid #2be89c88}
.ar-sonuc.h{background:radial-gradient(80% 100% at 50% 0%,#ff5f6d44,transparent 70%),linear-gradient(160deg,#5a1426,#2a0812);border:1px solid #ff5f6d77}
.ar-sonuc.b{background:linear-gradient(160deg,#1b2747,#0e162e);border:1px solid #ffffff22}
.ar-sonuc h2{margin:8px 0 4px;font-size:28px;letter-spacing:-.01em}.ar-sonuc .p{font-size:15px;color:#e6f3ff;font-weight:700}
.ar-tik{width:60px;height:60px;border-radius:50%;margin:0 auto;display:grid;place-items:center;animation:arGir .4s ease-out both}.ar-tik svg{width:30px;height:30px}
.ar-sonuc.e .ar-tik{background:radial-gradient(circle at 35% 30%,#7dffc4,#14b874)}.ar-sonuc.h .ar-tik{background:radial-gradient(circle at 35% 30%,#ff9aa5,#d81b4a)}.ar-sonuc.b .ar-tik{background:#ffffff1f}
.ar-seri{display:inline-flex;gap:6px;align-items:center;margin-top:10px;padding:5px 11px;border-radius:999px;background:#ffc43d22;border:1px solid #ffc43d77;color:#ffd77a;font-weight:800;font-size:12.5px}
.ar-dcvp{margin-top:10px;font-size:13.5px;color:#cfe0f5}.ar-dcvp b{color:#fff}
.ar-lis{margin-top:12px}.ar-lis>div{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:16px;background:#ffffff0a;margin-bottom:7px;border:1px solid #ffffff14}
.ar-lis .ben{border-color:#22e8ff;background:linear-gradient(90deg,#22e8ff26,#a35cff14)}
.ar-mad{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-weight:900;font-size:12.5px;color:#1b1200;flex:none;font-style:normal;background:#ffffff1a;color:#cfe0f5}
.ar-mad.m1{background:radial-gradient(circle at 35% 30%,#fff3b0,#e0a21a);color:#1b1200}.ar-mad.m2{background:radial-gradient(circle at 35% 30%,#fff,#9fb1c9);color:#1b1200}.ar-mad.m3{background:radial-gradient(circle at 35% 30%,#ffd5b0,#b86b33);color:#1b1200}
.ar-lis .ar-av{width:32px;height:32px;font-size:11px;box-shadow:0 0 0 2px #0b1430,0 0 0 3px #22e8ff66}
.ar-lis span.n{flex:1;font-weight:700;font-size:14px;min-width:0}.ar-lis span.n small{display:block;color:#9fb3cc;font-weight:600;font-size:11.5px}.ar-lis em{font-style:normal;font-weight:800;color:#7ff6ff;font-size:14px;font-variant-numeric:tabular-nums}
.ar-baslik2{font-weight:800;font-size:14px;margin-top:16px;color:#cfe0f5}
.ar-kursu{display:flex;align-items:flex-end;justify-content:center;gap:9px;margin-top:34px;position:relative}
.ar-k{display:flex;flex-direction:column;align-items:center;width:31%;max-width:104px;animation:arYuksel .6s ease-out both}.ar-k2{animation-delay:1.2s}.ar-k3{animation-delay:0s}.ar-k1{animation-delay:2.4s}
@keyframes arYuksel{from{transform:translateY(40px);opacity:0}}
.ar-k .ar-av{width:62px;height:62px;font-size:17px;margin-bottom:8px}.ar-k1 .ar-av{box-shadow:0 0 0 2px #0b1430,0 0 0 4px #ffc43d,0 0 30px #ffc43d}
.ar-k .bl{width:100%;border-radius:16px 16px 4px 4px;display:grid;place-items:center;font-size:32px;font-weight:800;color:#1b1200;box-shadow:inset 0 3px 0 #ffffff99,inset 0 -8px 16px #0003,0 14px 30px #0008}
.ar-k1 .bl{height:150px;background:linear-gradient(#ffe58f,#e0a21a)}.ar-k2 .bl{height:108px;background:linear-gradient(#f4f8ff,#9fb1c9)}.ar-k3 .bl{height:80px;background:linear-gradient(#ffd3ad,#b86b33)}
.ar-k .n{font-weight:800;font-size:13px;text-align:center;line-height:1.2}.ar-k .p{color:#9fb3cc;font-size:12px;margin-bottom:7px}
.ar-isik{position:absolute;top:-40px;left:50%;width:240px;height:260px;transform:translateX(-50%);background:conic-gradient(from 180deg at 50% 0%,transparent 160deg,#ffe58f26 175deg,#ffe58f44 180deg,#ffe58f26 185deg,transparent 200deg);pointer-events:none}
.ar-kon{position:absolute;width:7px;height:12px;border-radius:2px;top:-14px;animation:arDus 2.6s ease-in forwards}@keyframes arDus{to{transform:translateY(340px) rotate(540deg);opacity:0}}
.ar-ben{margin-top:18px;text-align:center;font-size:15px;color:#cfe0f5}.ar-ben b{font-size:22px;color:#fff}
.ar-kart{display:block;width:100%;text-align:left;font:inherit;color:inherit;cursor:pointer}
@media (prefers-reduced-motion:reduce){.ar *{animation:none!important;transition:none!important}}
`;
    document.head.appendChild(s);
  }

  // ---------------------------------------------------------------- liste
  function ust(sag) {
    const ss = SES() && SES().sessizMi();
    return `<div class="ar-ust"><span class="ar-logo">${AMB}ATLAS ARENA</span>${sag || ''}<button class="ar-ses" data-ses aria-label="${ss ? 'Sesi aç' : 'Sesi kapat'}">${SES_IK(ss)}</button></div>`;
  }
  async function listeYukle() {
    const r = await rpc('umal_arena_liste', {}, true);
    if (!r.ok) { if (ekran === 'liste') kok.innerHTML = `<div class="ar">${ust()}<div class="ar-bos">${esc(r.hata)}</div></div>`; return; }
    saatFark = new Date(r.simdi).getTime() - Date.now(); liste = r.liste || []; if (ekran === 'liste') listeCiz();
  }
  function bitisOf(a) { return a.mod === 'sureli' ? new Date(a.bitis).getTime() : new Date(a.basladi || a.plan).getTime() + (3 + a.n * (a.sure + a.ara)) * 1000; }
  function listeCiz() {
    zamanSil(); ekran = 'liste';
    const t = simdi(), L = liste.slice().sort((a, b) => new Date(a.plan) - new Date(b.plan));
    if (!L.length) { kok.innerHTML = `<div class="ar">${ust()}${bilgiKart()}${dunyaKart()}<div class="ar-bos">Şu an planlanmış bir yarışma yok.<br>Öğretmenin yarışma planlayınca burada görünür; yarışma günü bildirim de gelir.</div>${nasil()}</div>`; bagla(); return; }
    kok.innerHTML = `<div class="ar">${ust()}${bilgiKart()}${dunyaKart()}${L.map(a => kart(a, t)).join('')}${nasil()}</div>`;
    bagla(); sayZ = setInterval(sayacGuncelle, 1000); sayacGuncelle();
    z = setTimeout(listeYukle, 30000);
  }
  // 5 Aralık 2026: bilgi yarışması — telefonda tek başına ya da sınıf arkadaşına meydan okuma (oyun/bilgi.js, açılınca yüklenir)
  const bilgiKart = () => `<button class="ar-cam ar-kart" data-bilgi style="display:flex;align-items:center;gap:12px;padding:14px 16px;border-color:#a35cff88;background:linear-gradient(120deg,#22e8ff1f,#a35cff26)">
    <i style="width:46px;height:46px;border-radius:15px;flex:none;display:grid;place-items:center;background:linear-gradient(150deg,#ff5f6d,#a35cff);box-shadow:inset 0 2px 0 #ffffff55,0 6px 16px #0006"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M3 3h5l9 9-2 2-9-9z" fill="#fff"/><path d="M21 3h-5l-9 9 2 2 9-9z" fill="#ffffffaa"/><path d="m5 16 3 3-2.5 2.5-3-3zM19 16l-3 3 2.5 2.5 3-3z" fill="#fff"/></svg></i>
    <span style="flex:1;min-width:0"><b style="font-size:16px;font-weight:800;display:block">Bilgi yarışması</b><small style="color:#cfe0f5;font-size:12.5px;font-weight:600">Tek başına oyna ya da bir arkadaşına meydan oku</small></span>
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#cfe0f5" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg></button>`;
  // 8 Aralık 2026: Dünya Turu — harita oyunu Arena'nın içinden açılır (oyun/dunya.js, açılınca yüklenir; puanlar yalnız bu cihazda)
  const dunyaKart = () => `<button data-dunya style="display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:20px;cursor:pointer;color:#fff;font:inherit;text-align:left;width:100%;margin:0 0 14px;border:1px solid #ffcc3388;background:linear-gradient(120deg,#ffcc3322,#22e8ff1a)"><i style="width:46px;height:46px;border-radius:15px;flex:none;display:grid;place-items:center;background:linear-gradient(150deg,#ffcc33,#e8710a);box-shadow:inset 0 2px 0 #ffffff55,0 6px 16px #0006"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z" fill="#fff" fill-opacity=".35"/></svg></i><span style="flex:1;min-width:0"><b style="font-size:16px;font-weight:800;display:block">Dünya Turu</b><small style="color:#cfe0f5;font-size:13px;font-weight:600">Haritada ülkeleri bul, bayrağını ve simgesini öğren</small></span><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#cfe0f5" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg></button>`;
  async function dunyaAc() {
    if (mesgul) return; zamanSil(); ekran = 'dunya';
    if (!window.UmalDunya) { try { await new Promise((ok, red) => { const sc = document.createElement('script'); sc.src = '../oyun/dunya.js?v=202612081800'; sc.onload = ok; sc.onerror = red; document.head.appendChild(sc); }); } catch (e) { ekran = 'liste'; uyar('Dünya Turu yüklenemedi; bağlantını kontrol et.'); listeCiz(); return; } }
    if (ekran !== 'dunya') return;
    window.UmalDunya.ac({ kok, geri: () => { ekran = 'liste'; kok.innerHTML = `<div class="ar">${ust()}<div class="ar-bos">Yükleniyor…</div></div>`; bagla(); listeYukle(); } });
  }
  async function bilgiAc() {
    if (mesgul) return; zamanSil(); ekran = 'bilgi';
    if (!window.UmalBilgiOyun) { try { await new Promise((ok, red) => { const sc = document.createElement('script'); sc.src = '../oyun/bilgi.js?v=202612052155'; sc.onload = ok; sc.onerror = red; document.head.appendChild(sc); }); } catch (e) { ekran = 'liste'; uyar('Bilgi yarışması yüklenemedi; bağlantını kontrol et.'); listeCiz(); return; } }
    if (ekran !== 'bilgi') return;
    window.UmalBilgiOyun.ac({ sb: C.sb, kok, no: C.no, kod: C.kod, uyar: C.uyar, onayla: C.onayla, geri: () => { ekran = 'liste'; kok.innerHTML = `<div class="ar">${ust()}<div class="ar-bos">Yükleniyor…</div></div>`; bagla(); listeYukle(); } });
  }
  const nasil = () => `<div class="ar-cam" style="padding:14px 16px"><div style="font-weight:800;font-size:14px">Nasıl oynanır?</div><div class="ar-not">Sorular telefonuna gelir. Doğru ve hızlı cevap daha çok puan kazandırır; yanlış cevap puan götürmez. Üst üste doğrular ek puan getirir. İlk üç kürsüye çıkar.</div></div>`;
  function kart(a, t) {
    const bas_ = new Date(a.basladi || a.plan).getTime(), bit = bitisOf(a), canli = a.mod === 'canli', bitti = t > bit, basladi = t >= bas_;
    const rz = bitti ? '<span class="ar-rozet bt">BİTTİ</span>' : canli ? `<span class="ar-rozet"><i></i>${basladi ? 'ŞİMDİ CANLI' : 'CANLI YARIŞMA'}</span>` : '<span class="ar-rozet sr">SÜRELİ YARIŞMA</span>';
    const alt = canli ? `${gunYaz(a.basladi || a.plan)} · ${a.n} soru · ${esc(a.ogretmen)}` : `${gunYaz(a.plan)} – ${gunYaz(a.bitis)} arası · ${a.n} soru · ${esc(a.ogretmen)}`;
    const katildi = !!a.token, dolu = canli && !katildi && a.sayi >= a.kontenjan;
    let btn;
    if (bitti) btn = katildi ? `<button class="ar-btn ikinci" data-gir="${a.id}">Sonuçları gör</button>` : '';
    else if (katildi) btn = `<button class="ar-btn" data-gir="${a.id}">${canli ? (basladi ? 'Yarışmaya dön' : 'Bekleme salonuna gir') : (a.kendibas ? 'Devam et' : 'Başla')}</button>`;
    else if (dolu) btn = `<button class="ar-btn" disabled>Kontenjan doldu</button>`;
    else if (canli && bas_ - t > 30 * 60000) btn = `<button class="ar-btn" disabled>Katılım ${new Date(bas_ - 30 * 60000).toLocaleTimeString(tr, { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' }).replace(':', '.')}'de açılır</button>`;
    else if (!canli && t < bas_) btn = `<button class="ar-btn" disabled>${gunYaz(a.plan)}'de açılır</button>`;
    else btn = `<button class="ar-btn" data-katil="${a.id}">Arena'ya katıl</button>`;
    const sayac = !bitti && !basladi ? `<div class="ar-sayac" data-arhedef="${bas_}"><div><b>00</b><small>saat</small></div><div><b>00</b><small>dakika</small></div><div><b>00</b><small>saniye</small></div></div>` : '';
    const kont = canli && !bitti ? `<div class="ar-kont"><span>Katılan</span><span><b>${a.sayi}</b> kişi · kontenjan ${a.kontenjan}</span></div><div class="ar-bar"><i style="width:${Math.min(100, Math.round(100 * a.sayi / a.kontenjan))}%"></i></div>` : '';
    return `<div class="ar-cam">${rz}<div class="ar-bas">${esc(a.siniflar.join(', '))}<br><span>${esc(a.ad)}</span></div><div class="ar-bilgi">${alt}</div>${sayac}${kont}${btn}</div>`;
  }
  function sayacGuncelle() {
    kok.querySelectorAll('[data-arhedef]').forEach(e => { let f = Math.max(0, Math.round((+e.dataset.arhedef - simdi()) / 1000));
      if (f > 99 * 3600) f = 99 * 3600; const b = e.querySelectorAll('b'), v = [Math.floor(f / 3600), Math.floor(f % 3600 / 60), f % 60];
      v.forEach((x, i) => { const s = String(x).padStart(2, '0'); if (b[i] && b[i].textContent !== s) b[i].textContent = s; });
      if (f === 0 && ekran === 'liste' && !e.dataset.bitti) { e.dataset.bitti = '1'; setTimeout(listeYukle, 800 + Math.random() * 1500); } });
  }
  function bagla() {
    const s = kok.querySelector('[data-ses]'); if (s) s.onclick = () => { if (!SES()) return; SES().ac(); const v = SES().sessiz(!SES().sessizMi()); s.innerHTML = SES_IK(v); s.setAttribute('aria-label', v ? 'Sesi aç' : 'Sesi kapat'); if (!v && ekran === 'oyun') sesKey = ''; if (v) SES().dur(); else if (ekran === 'oyun' && D) muzik(D); };
    kok.querySelectorAll('[data-katil]').forEach(b => b.onclick = () => katil(b.dataset.katil, b));
    kok.querySelectorAll('[data-bilgi]').forEach(b => b.onclick = () => bilgiAc());
    kok.querySelectorAll('[data-dunya]').forEach(b => b.onclick = () => dunyaAc());
    kok.querySelectorAll('[data-gir]').forEach(b => b.onclick = () => { const a = liste.find(x => x.id === b.dataset.gir); if (a) gir(a); });
  }
  async function katil(id, b) {
    if (mesgul) return; mesgul = true; b.disabled = true; b.textContent = 'Katılıyorsun…';
    if (SES()) SES().ac();   // ses ancak dokunuşla açılabilir
    const r = await rpc('umal_arena_katil', { p_id: id }, true); mesgul = false;
    if (!r.ok) { uyar(r.hata || 'Katılamadın.'); listeYukle(); return; }
    const a = liste.find(x => x.id === id); if (!a) return; a.token = r.token; if (SES()) SES().katildi(); gir(a);
  }
  function gir(a) { A = a; D = null; sesKey = ''; gonderildi = null; ekran = 'oyun'; if (SES()) SES().ac(); kok.innerHTML = `<div class="ar">${ust()}<div class="ar-bos">Yükleniyor…</div></div>`; bagla(); durumAl(); }

  // ---------------------------------------------------------------- oyun
  async function durumAl() {
    if (ekran !== 'oyun' || !A) return; clearTimeout(z);
    const r = await rpc('umal_arena_durum', { p_id: A.id, p_no: C.no(), p_token: A.token });
    if (ekran !== 'oyun') return;
    if (!r.ok) { if (r.ag) { z = setTimeout(durumAl, 3000 + Math.random() * 2000); return; } uyar(r.hata); SES() && SES().dur(); listeYukle(); listeCiz(); return; }
    saatFark = new Date(r.simdi).getTime() - Date.now(); r.alindi = performance.now(); D = r;
    if (r.cevap && gonderildi && gonderildi.i === r.i) gonderildi = null;
    oyunCiz(); muzik(r); sonrakiSor(r);
  }
  function kalanMs(r) { return r.kalan == null ? null : r.kalan - (performance.now() - r.alindi); }
  function sonrakiSor(r) {
    const k = r.kalan, j = Math.random() * 600;
    let bekle;
    if (r.evre === 'bitti') return;   // bitti: bir daha sormaya gerek yok
    if (r.evre === 'bekle') bekle = k == null ? 12000 : k > 20000 ? Math.min(15000, k - 15000) : k + 150 + j;   // salon: arada bir (yeni gelenler, öğretmen erken başlatırsa)
    else bekle = k + 150 + j;   // hazır, soru, sonuç: evre bitince
    z = setTimeout(durumAl, Math.max(400, bekle));
  }
  function muzik(r) {
    const S = SES(); if (!S) return; const key = r.evre + ':' + r.i; if (key === sesKey) return; sesKey = key;
    if (r.evre === 'bekle') S.bekleme();
    else if (r.evre === 'hazir') S.dur();
    else if (r.evre === 'soru') { if (r.cevap) S.dur(); else S.soru(kalanMs(r)); }
    else if (r.evre === 'sonuc') { if (!r.sonuc) S.bitti(); else if (r.sonuc.dogru) S.dogru(); else S.yanlis(); }
    else if (r.evre === 'bitti') { if (r.acik && (r.ilk || []).length) S.kursu(); else S.dur(); }
  }
  function ilerle(r) { const n = r.arena.n, i = r.evre === 'bitti' ? n : Math.max(0, r.i + (r.evre === 'sonuc' ? 1 : 0)); return `<div class="ar-ilerle">${Array.from({ length: n }, (_, k) => `<i class="${k < i ? 'd' : ''}"></i>`).join('')}</div>`; }
  function oyunCiz() {
    const r = D, a = r.arena; clearInterval(sayZ); sayZ = 0;
    const geri = `<button class="ar-ses" data-cik aria-label="Yarışma listesine dön" style="margin-left:auto"><svg viewBox="0 0 24 24" fill="none" stroke="#cfe0f5" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg></button>`;
    let h = '';
    if (r.evre === 'bekle') {
      if (a.mod === 'sureli' && !r.ben.basladi) {
        h = `<div class="ar-cam"><span class="ar-rozet sr">SÜRELİ YARIŞMA</span><div class="ar-bas"><span>${esc(a.ad)}</span></div><div class="ar-bilgi">${a.n} soru · her soru ${a.sure} saniye · ${gunYaz(a.bitis)}'e kadar açık</div>
          <div class="ar-not" style="margin-top:12px">"Başla"ya basınca sorular art arda gelir, ara verilemez. Sıralama yarışma kapanınca açıklanır.</div><button class="ar-btn" data-basla>Başla</button></div>`;
      } else {
        const L = r.son || [];
        h = `<div class="ar-sayi">${a.sayi}<small> kişi hazır</small></div><div class="ar-ortala">${r.kalan != null && r.kalan < 3600000 ? 'İlk soru <b data-geri>—</b> sonra' : 'Yarışma başlayınca ilk soru gelecek'}</div>
          <div class="ar-avlar">${L.slice(0, 15).map((x, k) => av(x.ad, k < 3 ? 'ar-yeni' : '')).join('')}</div>
          <div class="ar-cam" style="padding:13px 16px;margin-top:26px"><div style="font-weight:800;font-size:14px">${esc(a.ad)}</div><div class="ar-not">${a.n} soru · her soru ${a.sure} saniye · ${esc(a.ogretmen)}</div></div>`;
        if (r.kalan != null) { const hedef = performance.now() + kalanMs(r), gy = () => { const e = kok.querySelector('[data-geri]'); if (!e) return; const f = Math.max(0, Math.ceil((hedef - performance.now()) / 1000)); e.textContent = f >= 60 ? Math.floor(f / 60) + ' dk ' + String(f % 60).padStart(2, '0') + ' sn' : f + ' sn'; }; sayZ = setInterval(gy, 500); setTimeout(gy, 0); }
      }
    } else if (r.evre === 'hazir') {
      h = `<div class="ar-ortala" style="margin-top:40px;font-size:15px;font-weight:700;color:#fff">${esc(a.ad)}</div><div class="ar-nabiz"><b data-hz>3</b></div><div class="ar-ortala" style="margin-top:22px">Hazır ol, ilk soru geliyor</div>`;
      const hedef = performance.now() + kalanMs(r); sayZ = setInterval(() => { const e = kok.querySelector('[data-hz]'); if (e) e.textContent = Math.max(1, Math.ceil((hedef - performance.now()) / 1000)); }, 200);
    } else if (r.evre === 'soru' || r.evre === 'sonuc') {
      const s = r.soru, secim = r.cevap ? r.cevap.secim : gonderildi && gonderildi.i === r.i ? gonderildi.s : 0, son = r.evre === 'sonuc';
      const km = kalanMs(r), kilit = son || !!secim;
      const halka = son ? '' : `<div class="ar-halka${km < 5000 ? ' az' : ''}"><svg viewBox="0 0 88 88"><defs><linearGradient id="arT" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe58f"/><stop offset="1" stop-color="#ff8a3d"/></linearGradient></defs><circle cx="44" cy="44" r="40" fill="#0a1430" stroke="#ffffff14" stroke-width="7"/><circle class="on" cx="44" cy="44" r="40" fill="none" stroke="url(#arT)" stroke-width="7" stroke-linecap="round" style="animation-duration:${a.sure}s;animation-delay:-${Math.max(0, a.sure - km / 1000).toFixed(2)}s"/></svg><b data-sn>${Math.ceil(km / 1000)}</b></div>`;
      const tiles = s.siklar.map((t, k) => { const no = k + 1, dg = son && r.dogru === no, sec = secim === no;
        const rz = son && dg ? `<span class="rz" style="background:#14b874">${TIK}</span>` : son && sec && !dg ? `<span class="rz" style="background:#00000055">${CARPI}</span>` : '';
        return `<button class="ar-sik ar-s${no}${dg ? ' dg' : ''}${sec ? ' sec' : ''}" data-sik="${no}" ${kilit ? 'tabindex="-1"' : ''}><span class="ik">${SEKIL[k]}</span><span>${esc(t)}</span>${rz}</button>`; }).join('');
      let alt = '';
      if (!son && secim) alt = `<div class="ar-bekle">Cevabın alındı · süre bitince sonucu göreceksin</div>`;
      if (son) {
        const sn = r.sonuc, dogruMetin = s.siklar[r.dogru - 1];
        alt = sn && sn.dogru ? `<div class="ar-sonuc e"><div class="ar-tik">${TIK}</div><h2>Doğru</h2><div class="p">+${sn.puan} puan · toplam ${r.ben.puan}</div>${r.ben.seri >= 2 ? `<span class="ar-seri">${SIMSEK} ${r.ben.seri} soru üst üste doğru</span>` : ''}</div>`
          : `<div class="ar-sonuc ${sn ? 'h' : 'b'}"><div class="ar-tik">${sn ? CARPI : '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>'}</div><h2>${sn ? 'Yanlış' : 'Süre doldu'}</h2><div class="ar-dcvp">Doğru cevap: <b>${esc(dogruMetin)}</b></div><div class="p" style="margin-top:6px">Toplam ${r.ben.puan} puan</div></div>`;
        if ((r.ilk || []).length) alt += `<div class="ar-baslik2">İlk 5${r.sira ? ` · sen ${r.sira}. sıradasın (${r.sayi} kişi)` : ''}</div>${siraListe(r.ilk, r.ben)}`;
        else if (a.mod === 'sureli') alt += `<div class="ar-not" style="text-align:center;margin-top:12px">Sıralama yarışma kapanınca açıklanacak.</div>`;
      }
      h = `${ilerle(r)}${halka}<div class="ar-soru">${r.i + 1}. ${esc(s.metin)}</div><div class="ar-siklar${kilit ? ' kilit' : ''}">${tiles}</div>${alt}`;
      if (!son) { const hedef = performance.now() + km; sayZ = setInterval(() => { const e = kok.querySelector('[data-sn]'); if (!e) return; const f = Math.max(0, Math.ceil((hedef - performance.now()) / 1000)); if (e.textContent !== String(f)) e.textContent = f; if (f <= 5) e.parentNode.classList.add('az'); }, 200); }
    } else if (r.evre === 'bitti') {
      const L = r.ilk || [];
      if (!r.acik) h = `<div class="ar-sonuc b" style="margin-top:30px"><div class="ar-tik">${TIK}</div><h2>Tamamladın</h2><div class="p">${r.ben.dogru} doğru · ${r.ben.puan} puan</div><div class="ar-dcvp">Sıralama ${gunYaz(a.bitis)}'de açıklanacak.</div></div>`;
      else {
        const k = n => L[n - 1] ? `<div class="ar-k ar-k${n}">${n === 1 ? TAC : ''}${av(L[n - 1].ad)}<div class="n">${esc(L[n - 1].ad)}</div><div class="p">${esc(L[n - 1].sinif)} · ${L[n - 1].puan}</div><div class="bl">${n}</div></div>` : '';
        const kon = Array.from({ length: 22 }, (_, i) => `<i class="ar-kon" style="left:${(i * 37) % 100}%;background:${['#ffd34d', '#22e8ff', '#ff5f6d', '#34d399', '#a35cff'][i % 5]};animation-delay:${(2.6 + (i % 7) * 0.12).toFixed(2)}s"></i>`).join('');
        h = `<div class="ar-ortala" style="margin-top:8px;font-size:15px;font-weight:800;color:#fff">${esc(a.ad)} · Kürsü</div><div class="ar-kursu"><div class="ar-isik"></div>${k(2)}${k(1)}${k(3)}${kon}</div>
          <div class="ar-ben">${r.sira ? `Sen <b>${r.sira}.</b> oldun · ${r.sayi} kişi` : ''}<br>${r.ben.dogru} doğru · ${r.ben.puan} puan</div>`;
      }
      h += `<button class="ar-btn ikinci" data-cik2 style="margin-top:22px">Yarışmalara dön</button>`;
    }
    kok.innerHTML = `<div class="ar">${ust(geri)}${h}</div>`; bagla();
    const cik = () => { zamanSil(); SES() && SES().dur(); A = null; D = null; listeYukle(); listeCiz(); };
    kok.querySelectorAll('[data-cik],[data-cik2]').forEach(b => b.onclick = cik);
    const bs = kok.querySelector('[data-basla]'); if (bs) bs.onclick = async () => { bs.disabled = true; SES() && SES().ac(); const q = await rpc('umal_arena_basla', { p_id: A.id, p_no: C.no(), p_token: A.token }); if (!q.ok) { uyar(q.hata); bs.disabled = false; return; } durumAl(); };
    if (r.evre === 'soru' && !kok.querySelector('.ar-siklar.kilit')) kok.querySelectorAll('[data-sik]').forEach(b => b.onclick = () => cevapla(+b.dataset.sik));
  }
  function siraListe(L, ben) {
    return `<div class="ar-lis">${L.map(x => { const b = x.ad === ben.ad && x.sinif === ben.sinif && x.puan === ben.puan;
      return `<div class="${b ? 'ben' : ''}"><i class="ar-mad ${x.s <= 3 ? 'm' + x.s : ''}">${x.s}</i>${av(x.ad)}<span class="n">${esc(x.ad)}${b ? ' (sen)' : ''}<small>${esc(x.sinif)} · ${x.dogru} doğru</small></span><em>${x.puan}</em></div>`; }).join('')}</div>`;
  }
  async function cevapla(no) {
    const r = D; if (!r || r.evre !== 'soru' || r.cevap || gonderildi) return;
    gonderildi = { i: r.i, s: no }; SES() && SES().dur(); oyunCiz();
    const q = await rpc('umal_arena_cevapla', { p_id: A.id, p_no: C.no(), p_token: A.token, p_i: r.i, p_secim: no });
    if (!q.ok && q.ag) {   // bağlantı koptuysa bir kez daha dene
      const q2 = await rpc('umal_arena_cevapla', { p_id: A.id, p_no: C.no(), p_token: A.token, p_i: r.i, p_secim: no });
      if (!q2.ok) { if (D && D.i === r.i && D.evre === 'soru') { gonderildi = null; oyunCiz(); uyar(q2.hata || 'Cevabın gönderilemedi.'); } return; }
    }
    if (D === r) r.cevap = { secim: no };
  }

  document.addEventListener('visibilitychange', () => { if (!document.hidden && C && kok && kok.isConnected && ekran === 'oyun' && A) durumAl(); });

  function ac(c) { C = c; kok = c.kok; stil(); ekran = 'liste'; A = null; D = null; kok.innerHTML = `<div class="ar">${ust()}<div class="ar-bos">Yükleniyor…</div></div>`; bagla(); listeYukle(); }
  function kapat() { zamanSil(); if (window.UmalDunya) window.UmalDunya.kapat(); SES() && SES().dur(); ekran = 'kapali'; A = null; D = null; if (window.UmalBilgiOyun) window.UmalBilgiOyun.kapat(); }
  window.UmalArena = { ac, kapat };
})();
