/* Öğrenci oyunları: satranç ve mangala (27 Kasım 2026).
   Öğrenci girişinden açılır (ogrenci.js › Oyunlar). Yalnız okulun öğrencileri oynar; her istek okul no + oturumla sunucuda doğrulanır
   (umal_oyun_* fonksiyonları). Hamleler karşı tarafa anlık iletilir (Supabase yayın kanalı); kanal düşerse birkaç saniyede bir yoklanır.
   Kurallar öğrencinin cihazında denetlenir: satranç için chess.js (BSD-2), mangala aşağıda. Serbest yazışma yoktur, yalnız hazır ifadeler. */
(function () {
  'use strict';
  const IFADE = ['İyi oyun', 'Güzel hamle', 'Tebrikler', 'Rövanş?', 'Teşekkürler', 'Hadi sıra sende'];
  const AD = { satranc: 'Satranç', mangala: 'Mangala', xox: 'XOX', dama: 'Dama', tavla: 'Tavla', ikili: 'İkili Macera', hikaye: 'Hikâye Zinciri' };
  const KLASIK = ['satranc', 'mangala', 'dama', 'tavla', 'xox'];   // sekmede görünen dört tahta oyunu; İkili Macera ve Hikâye Zinciri Eğlence'den ayrı açılır   // 19 Aralık 2026: XOX ve Dama düellosu
  const TAS = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  let C = null, kok = null, X = null, durum = null, tur = 'satranc', ekran = 'lobi', oyun = null, secili = null, chessMod = null;
  let grupZ = 0, GR = { L: [], g: null };   // 19 Aralık 2026: Hikâye Zinciri grup odası (3–4 kişi)
  let lobiZ = 0, oyunZ = 0, aramaZ = 0, kanalOyun = null, kanalBen = null, mesgul = false, sonIfade = '';
  let trn = null, trnZ = 0;   // 27 Kasım 2026: okul turnuvası (SQL 20261127100000_umal_turnuva.sql çalışmadıysa hiç görünmez)
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const bas = a => String(a || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toLocaleUpperCase('tr');
  const RENK = ['#5b7aa3', '#2f7a5b', '#8a5a2b', '#7a4a8a', '#a0465a', '#3f6f8f'];
  const avRenk = no => RENK[[...String(no || '')].reduce((a, c) => a + c.charCodeAt(0), 0) % RENK.length];
  async function rpc(ad, p) {
    try { const { data, error } = await C.sb.rpc(ad, Object.assign({ p_no: C.no(), p_kod: C.kod() }, p || {}));
      if (error) return { ok: false, hata: /does not exist|schema cache|Could not find/i.test(error.message || '') ? 'Oyunlar henüz hazırlanıyor.' : 'Bağlantı kurulamadı.' };
      return data || { ok: false, hata: 'Bağlantı kurulamadı.' }; } catch (e) { return { ok: false, hata: 'Bağlantı kurulamadı.' }; }
  }
  const uyar = m => (C.uyar || alert)(m);

  // ---------------------------------------------------------------- stil
  function stil() {
    if (document.getElementById('oyStil')) return;
    const s = document.createElement('style'); s.id = 'oyStil';
    s.textContent = `
.oy{max-width:560px;margin:0 auto;padding-bottom:20px}.oy .soluk{color:var(--soluk,#9fb3cc)}.oy .kucuk{font-size:12.5px}
.oy-alt{color:var(--soluk,#9fb3cc);font-size:13.5px;margin:-4px 0 14px}
.oy-sek{display:flex;gap:8px;margin-bottom:12px}.oy-sek button{flex:1;padding:11px;border-radius:12px;border:1px solid var(--cizgi,#2a4468);background:transparent;color:#fff;font-weight:700;font-size:15px;cursor:pointer}
.oy-sek button.s{background:var(--neon,#22e8ff);color:#06202a;border-color:var(--neon,#22e8ff)}
.oy-btn{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:13px 14px;border-radius:16px;border:1px solid var(--cizgi,#2a4468);background:var(--kart,#13233a);color:#fff;margin-bottom:10px;cursor:pointer;font:inherit}
.oy-btn i{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;font-style:normal;font-weight:900;font-size:19px;flex:none}
.oy-btn b{display:block;font-size:15.5px}.oy-btn small{color:var(--soluk,#9fb3cc);font-size:12.5px}
.oy-btn.ana{background:var(--neon,#22e8ff);color:#06202a;border-color:var(--neon,#22e8ff)}.oy-btn.ana i{background:#06202a;color:var(--neon,#22e8ff)}.oy-btn.ana small{color:#0b4b57}
.oy-kart{background:var(--kart,#13233a);border:1px solid var(--cizgi,#2a4468);border-radius:18px;padding:14px;margin-bottom:12px}.oy-kart>b{font-size:14.5px}
.oy-mac{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--cizgi,#2a4468);width:100%;background:none;border-left:0;border-right:0;border-bottom:0;color:#fff;text-align:left;font:inherit;cursor:pointer}
.oy-kart .oy-mac:first-of-type{border-top:0}.oy-mac b{font-size:14px;display:block}.oy-mac small{color:var(--soluk,#9fb3cc);font-size:12px;display:block}
.oy-et{margin-left:auto;font-weight:700;font-size:12px;padding:5px 10px;border-radius:99px;white-space:nowrap}.oy-sen{background:rgba(47,191,113,.18);color:#5be39b}.oy-bek{background:rgba(159,179,204,.15);color:var(--soluk,#9fb3cc)}
.oy-kaz{background:rgba(255,212,59,.18);color:#ffd43b}.oy-kay{background:rgba(255,59,78,.15);color:#ff8a8a}
.oy-av{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:13px;flex:none;color:#fff}
.oy-kucuk-btn{border:0;border-radius:10px;padding:7px 12px;font-weight:800;font-size:12.5px;cursor:pointer}.oy-evet{background:var(--neon,#22e8ff);color:#06202a}.oy-hayir{background:transparent;color:var(--soluk,#9fb3cc);border:1px solid var(--cizgi,#2a4468)!important}
.oy-tablo{width:100%;border-collapse:collapse;margin-top:6px}.oy-tablo td{padding:7px 4px;border-top:1px solid var(--cizgi,#2a4468);font-size:13.5px}.oy-tablo td:last-child{text-align:right;font-weight:800}
.oy-tablo tr.ben td{color:var(--neon,#22e8ff)}
.oy-trn{border-color:rgba(255,212,59,.55);background:linear-gradient(135deg,rgba(255,212,59,.12),rgba(34,232,255,.06))}.oy-trn h3{margin:0 0 2px;font-size:17px}.oy-trn .oy-say{display:flex;gap:8px;margin:10px 0}.oy-trn .oy-say div{flex:1;background:rgba(0,0,0,.18);border-radius:12px;padding:8px 10px;text-align:center}.oy-trn .oy-say b{display:block;font-size:20px;color:#ffd43b}.oy-trn .oy-say small{color:var(--soluk,#9fb3cc);font-size:11.5px}
.oy-kk{position:relative;overflow:hidden;display:block;width:100%;box-sizing:border-box;text-align:left;font:inherit;color:#fff;cursor:pointer;border-radius:22px;padding:18px 18px 16px;margin-bottom:14px;border:1px solid rgba(255,120,120,.42);background:radial-gradient(120% 100% at 90% 0%,#5a1220 0%,#2a0f1d 42%,#101830 100%);box-shadow:inset 0 0 0 1px rgba(255,140,140,.08),0 12px 40px rgba(220,60,80,.14)}
.oy-kk-il{position:absolute;right:-6px;top:4px;width:150px;pointer-events:none}.oy-kk-et{font-size:11px;letter-spacing:.22em;color:#ff9b8a;font-weight:800;position:relative}
.oy-kk h3{font-size:24px;line-height:1.12;font-weight:800;color:#fff;margin:6px 0 4px;max-width:58%;position:relative}.oy-kk-alt{font-size:13px;color:#e3b9b9;max-width:60%;position:relative}
.oy-kk-cip{display:flex;gap:6px;margin:14px 0 12px;flex-wrap:wrap;position:relative}.oy-kk-cip span{font-size:12px;color:#ffd2c8;border:1px solid rgba(255,140,120,.35);border-radius:99px;padding:4px 10px}
.oy-kk-btn{display:block;box-sizing:border-box;width:100%;border-radius:16px;padding:14px;font-size:16.5px;font-weight:800;color:#3a0610;background:linear-gradient(180deg,#ffb4a2,#f06a5a);box-shadow:0 6px 20px rgba(240,106,90,.35);text-align:center;position:relative}
.oy-tk{position:relative;overflow:hidden;border-radius:22px;padding:20px 18px 18px;margin-bottom:14px;background:radial-gradient(120% 90% at 85% 0%,#3b2a0a 0%,#16120a 45%,#0f1420 100%);border:1px solid rgba(255,206,92,.45);box-shadow:inset 0 0 0 1px rgba(255,206,92,.08),0 12px 40px rgba(255,190,60,.12)}
.oy-tk-kupa{position:absolute;right:-12px;top:-6px;width:138px;pointer-events:none}.oy-tk-et{font-size:11px;letter-spacing:.22em;color:#f5c542;font-weight:800;position:relative}
.oy-tk h3{font-size:26px;line-height:1.1;font-weight:800;color:#fff;margin:6px 0 4px;max-width:62%;position:relative}.oy-tk-alt{font-size:13px;color:#c9b98f;position:relative;max-width:64%}
.oy-tk-pod{display:flex;align-items:flex-end;gap:8px;margin:18px 0 14px}.oy-tk-pod>div{flex:1;text-align:center}.oy-tk-pod>div.bir{flex:1.15}.oy-tk-pod small{display:block;font-size:12px;color:#d9d9d9;margin-bottom:2px}.oy-tk-pod .bir small{color:#f5c542}
.oy-tk-pod b{display:flex;align-items:center;justify-content:center;border-radius:10px 10px 4px 4px;font-weight:800}.oy-tk-pod b.a{height:62px;font-size:17px;font-weight:900;color:#2a1a00;background:linear-gradient(#ffe28a,#d99a1e)}.oy-tk-pod b.g{height:44px;color:#1b2230;background:linear-gradient(#cfd6e0,#8b96a6)}.oy-tk-pod b.z{height:36px;color:#2a1408;background:linear-gradient(#e8b083,#a8643a)}
.oy-tk-odul{margin:14px 0 4px;font-size:14px;color:#ffe28a;position:relative}
.oy-tk-say{display:flex;gap:8px;margin:14px 0}.oy-tk-say div{flex:1;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);border-radius:14px;padding:10px 12px}.oy-tk-say b{display:block;font-size:22px;font-weight:800;color:#fff}.oy-tk-say small{font-size:12px;color:#9fb3cc}
.oy-tk-cip{display:flex;gap:6px;font-size:12px;color:#c9b98f;margin-bottom:14px;flex-wrap:wrap}.oy-tk-cip span{border:1px solid rgba(255,206,92,.3);border-radius:99px;padding:4px 10px}
.oy-tk-btn{display:block;width:100%;box-sizing:border-box;border:0;border-radius:16px;padding:15px;font-size:17px;font-weight:800;color:#2a1a00;background:linear-gradient(180deg,#ffe08a,#f0b22c);box-shadow:0 6px 20px rgba(240,178,44,.35);cursor:pointer;text-align:center;font-family:inherit}
.oy-tk-btn small{display:block;font-size:12.5px;font-weight:600;opacity:.8;margin-top:2px}.oy-tk-btn.ikinci{background:rgba(255,255,255,.08);color:#fff;box-shadow:none;border:1px solid rgba(255,206,92,.35)}.oy-tk-btn.tamam{background:rgba(62,240,138,.12);color:#5be39b;box-shadow:none;border:1px solid rgba(62,240,138,.45);cursor:default}
.oy-tk-link{background:none;border:0;color:#9fb3cc;font-size:12.5px;text-decoration:underline;cursor:pointer;padding:4px 0;font-family:inherit}
.oy-tk-sampiyon{margin:16px 0 10px;padding:14px;border-radius:14px;background:rgba(255,206,92,.1);border:1px solid rgba(255,206,92,.35)}.oy-tk-sampiyon small{display:block;font-size:11px;letter-spacing:.2em;color:#f5c542;font-weight:800}.oy-tk-sampiyon b{display:block;font-size:22px;color:#fff}.oy-tk-sampiyon span{color:#c9b98f;font-size:13px}
.oy-kural{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:10px;font-size:14.5px;line-height:1.5}.oy-kural b{color:#ffe28a}
.oy-sek{background:#0f1c2e;border:1px solid #22385a;border-radius:16px;padding:4px;gap:4px}.oy-sek button{border:0;display:flex;align-items:center;justify-content:center;gap:8px;color:#9fb3cc;background:transparent}.oy-sek button svg{stroke:currentColor}
.oy-sek button.s{background:linear-gradient(180deg,#1f3a5c,#17304d);color:#fff;box-shadow:inset 0 0 0 1px #2f5a86}.oy-sek button.s svg{stroke:var(--neon,#22e8ff)}
.oy-sek button{flex:1 1 0;padding:8px 2px;flex-direction:column;gap:4px;font-size:12.5px;line-height:1.2;min-width:0;white-space:nowrap}.oy-sek button svg{flex:none;width:22px;height:22px}   /* 19 Aralık 2026: 5 eşit sekme, ikon üstte yazı altta */
@media (max-width:360px){.oy-sek button{font-size:11.5px}.oy-sek button svg{width:20px;height:20px}}
.oy-xo{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;max-width:330px;margin:4px auto 0;aspect-ratio:1;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.oy-xo button{all:unset;display:grid;place-items:center;border-radius:16px;background:#101d33;border:1px solid #24395a;cursor:pointer}.oy-xo button.oyn:active{background:#16294a}.oy-xo button.cz{background:#16294a;border-color:#ffd43b}
.oy-xo svg{width:58%;height:58%}.oy-tur{text-align:center;font-weight:700;color:#c9d6ea;font-size:14px;margin:8px 0 6px}
.oy-dama{display:grid;grid-template-columns:repeat(8,1fr);border-radius:12px;overflow:hidden;border:3px solid #24395a;aspect-ratio:1;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.oy-dama button{all:unset;display:grid;place-items:center;position:relative;cursor:pointer}.oy-dama .a{background:#2a4468}.oy-dama .k{background:#1d3356}
.oy-dama i{width:76%;height:76%;border-radius:50%;box-sizing:border-box;border:2px solid #ffffff55;display:grid;place-items:center}.oy-dama i.ben{background:#22e8ff}.oy-dama i.rak{background:#ff5f6d}
.oy-dama i.d:after{content:"";width:42%;height:42%;border-radius:50%;border:2.5px solid #0b1424aa;box-sizing:border-box}
.oy-dama .son{box-shadow:inset 0 0 0 3px #f4dc7a88}.oy-dama .sec{box-shadow:inset 0 0 0 3px #ffd43b}.oy-dama .zor i{box-shadow:0 0 0 3px #ffd43b}
.oy-ik-bas{display:flex;justify-content:space-between;gap:10px;font-size:13px;color:#9fb3cc;margin:6px 2px 8px}.oy-ik-bas b{color:#ffd43b;font-variant-numeric:tabular-nums;white-space:nowrap}
.oy-ik-alan{position:relative;border-radius:14px;overflow:hidden;border:1px solid #24395a;touch-action:manipulation;user-select:none;-webkit-user-select:none}.oy-ik-alan canvas{display:block;width:100%}
.oy-ik-soru{position:absolute;inset:0;background:#0b1424f2;padding:12px;display:flex;flex-direction:column;gap:6px;overflow:auto}.oy-ik-soru small{color:#a35cff;font-weight:800;font-size:11.5px}.oy-ik-soru b{font-size:14px;line-height:1.35}
.oy-ik-soru button{all:unset;display:flex;gap:8px;align-items:center;padding:8px 10px;border-radius:10px;background:#13233a;border:1px solid #2a4468;font-size:13.5px;cursor:pointer}.oy-ik-soru button i{font-style:normal;font-weight:800;color:#7ff6ff}
.oy-ik-not{text-align:center;color:#9fb3cc;font-size:12.5px;margin:10px 4px}
.oy-ik-kar{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}.oy-ik-kar button{border:1px solid #24395a;background:#101d33;color:#c9d6ea;border-radius:14px;padding:11px;font:inherit;font-weight:700;font-size:14px;cursor:pointer}
.oy-ik-kar button.s{background:#22e8ff22;border-color:#22e8ff;color:#7ff6ff}.oy-ik-kar button[data-ikk="1"].s{background:#ffcc3322;border-color:#ffcc33;color:#ffe08a}
.oy-ik-tus{display:grid;grid-template-columns:repeat(3,62px) 1fr 62px;gap:12px;touch-action:manipulation;user-select:none;-webkit-user-select:none}
.oy-ik-tus button{width:62px;height:62px;border-radius:16px;background:#13233a;border:1px solid #2a4468;display:grid;place-items:center;cursor:pointer;padding:0}.oy-ik-tus button:active{background:#1d3356}
.oy-ik-tus svg{width:26px;height:26px;fill:none;stroke:#e9fdff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}.oy-ik-tus i{width:16px;height:16px;border-radius:3px;background:#e9fdff}
.oy-ik-sk{display:flex;justify-content:space-between;padding:8px 0;border-top:1px solid #24395a;font-size:14px}.oy-ik-sk b{font-variant-numeric:tabular-nums}
.oy-hk{display:flex;flex-direction:column;gap:8px}.oy-hk-c{background:#101d33;border:1px solid #24395a;border-left:3.5px solid #22e8ff;border-radius:14px;padding:9px 12px;font-size:14px;line-height:1.45}
.oy-hk-c small{display:block;font-size:11px;font-weight:800;color:#7ff6ff}.oy-hk-c.bas{border-left-color:#ffd43b}.oy-hk-c.bas small{color:#ffd43b}.oy-hk-c.rak{border-left-color:#a35cff}.oy-hk-c.rak small{color:#c9a6ff}
.oy-hk-bas{font-weight:800;margin:14px 2px 8px}.oy-hk-s{display:block;width:100%;text-align:left;font:inherit;font-size:14px;font-weight:600;line-height:1.4;color:#eef4ff;background:#ffffff0d;border:1px solid #ffffff24;border-radius:14px;padding:11px 13px;margin-bottom:8px;cursor:pointer}
.oy-hk-s.s{background:#22e8ff1f;border-color:#22e8ffb3}
.oy-gr-dug{display:grid;grid-template-columns:1fr 88px 1fr;gap:8px;align-items:center}.oy-gr-dug .oy-girdi{margin:0;text-align:center;letter-spacing:.2em;font-weight:800;padding:9px 6px}.oy-gr-dug .oy-kucuk-btn{margin:0;width:100%}
#oyGrListe .oy-mac:first-child{margin-top:12px}.oy-gr-uye{display:flex;align-items:center;gap:10px;background:#0f1a2c;border:1px solid #24395a;border-radius:12px;padding:11px 14px;margin-bottom:8px;font-weight:700;font-size:14px}.oy-gr-uye i{width:12px;height:12px;border-radius:50%;flex:none}.oy-gr-uye.bos{color:#7f93ad;font-weight:400}
.oy-gr-sira{background:#2a1f0c;border:1px solid #ffd43b;color:#ffd43b;border-radius:12px;padding:10px;text-align:center}
.oy-tv{display:block;width:100%;height:auto;user-select:none;-webkit-user-select:none;touch-action:manipulation}.oy-tv [data-tv]{cursor:pointer}.oy-tv .tb{fill:#22e8ff;stroke:#0b1424;stroke-width:1.5}.oy-tv .tr{fill:#ff5f6d;stroke:#0b1424;stroke-width:1.5}.oy-tv .sec{stroke:#ffd43b;stroke-width:3.5}.oy-tv .tn{fill:#fff;font:800 12px system-ui}
.oy-tv-zar{display:flex;gap:8px;justify-content:center;margin-top:10px}.oy-zar{width:38px;height:38px}.oy-zar.kul{opacity:.35}
.oy-dama .hed:after{content:"";width:26%;height:26%;border-radius:50%;background:#ffffff55;position:absolute}
.oy-btn.ana{background:linear-gradient(135deg,#0e5a73 0%,#0b3b57 55%,#0d2742 100%);color:#fff;border-color:rgba(34,232,255,.45);box-shadow:0 10px 30px rgba(34,232,255,.12);padding:16px;border-radius:20px}.oy-btn.ana i{background:rgba(34,232,255,.18);width:46px;height:46px;border-radius:14px}.oy-btn.ana b{font-size:18px}.oy-btn.ana small{color:#a9c4dd;font-size:13px}
.oy-ikili{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}.oy-ikili .oy-btn{flex-direction:column;align-items:flex-start;gap:10px;margin:0;padding:14px;border-radius:18px;border-color:#22385a}.oy-ikili .oy-btn i{width:44px;height:44px;border-radius:13px}
.oy-bos{display:flex;gap:12px;align-items:center;color:var(--soluk,#9fb3cc);font-size:13.5px;padding:8px 0 2px}.oy-bos svg{flex:none;opacity:.75}
.oy-kart>b.oy-bas{display:flex;justify-content:space-between;align-items:center}.oy-kart>b.oy-bas span{font-size:12px;color:var(--soluk,#9fb3cc);font-weight:600}
.oy-md{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;font-size:12px;font-weight:800;color:#1b1300}.oy-md.m1{background:linear-gradient(#ffe28a,#d99a1e)}.oy-md.m2{background:linear-gradient(#e6ebf2,#9aa6b6)}.oy-md.m3{background:linear-gradient(#f0bd92,#b06c40)}
.oy-seg{display:flex;background:#0f1c2e;border:1px solid #22385a;border-radius:12px;padding:3px;gap:3px;margin-top:8px}.oy-seg button{flex:1;border:0;background:transparent;color:#9fb3cc;padding:9px 4px;border-radius:9px;font:inherit;font-size:13px;font-weight:700;cursor:pointer}.oy-seg button.s{background:#1f3a5c;color:#fff}
.oy-agac{display:flex;gap:10px;overflow-x:auto;padding-bottom:6px}.oy-agac>div{min-width:150px;display:flex;flex-direction:column;justify-content:space-around;gap:8px}.oy-agac .m{background:rgba(0,0,0,.2);border:1px solid var(--cizgi,#2a4468);border-radius:10px;padding:6px 8px;font-size:12.5px}.oy-agac .m div{display:flex;justify-content:space-between;gap:6px}.oy-agac .m .k{color:#5be39b;font-weight:700}.oy-agac .m.ben{border-color:var(--neon,#22e8ff)}
.oy-cip{display:flex;gap:6px;flex-wrap:wrap}.oy-cip button{border:1px solid var(--cizgi,#2a4468);background:transparent;color:var(--soluk,#9fb3cc);border-radius:99px;padding:7px 12px;font-size:13px;cursor:pointer;font:inherit}
.oy-cip button.s{background:rgba(34,232,255,.15);color:var(--neon,#22e8ff);border-color:var(--neon,#22e8ff)}
.oy-girdi{width:100%;box-sizing:border-box;background:var(--koyu,#0f1c2e);border:1px solid var(--cizgi,#2a4468);border-radius:12px;padding:12px;color:#fff;font:inherit;font-size:16px;margin-bottom:10px}
.oy-geri{background:none;border:0;color:var(--neon,#22e8ff);font-weight:700;font-size:14.5px;padding:4px 0;margin-bottom:6px;cursor:pointer}
.oy-oyuncu{display:flex;align-items:center;gap:10px;padding:8px 2px;position:relative}.oy-oyuncu b{font-size:14.5px}.oy-oyuncu small{display:block;color:var(--soluk,#9fb3cc);font-size:12px}
.oy-renk{margin-left:auto;font-weight:800;font-size:12.5px;padding:5px 11px;border-radius:10px;background:var(--koyu,#0f1c2e)}.oy-renk.sira{background:var(--neon,#22e8ff);color:#06202a}
.oy-balon{position:absolute;left:52px;top:-6px;background:#fff;color:#14213d;font-weight:700;font-size:13px;padding:6px 11px;border-radius:12px;box-shadow:0 6px 20px rgba(0,0,0,.3);animation:oyBalon 4s forwards;pointer-events:none;z-index:3}
@keyframes oyBalon{0%{opacity:0;transform:translateY(6px)}8%,85%{opacity:1;transform:none}100%{opacity:0}}
.oy-tahta{display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,minmax(0,1fr));border-radius:10px;overflow:hidden;border:3px solid #2a4468;aspect-ratio:1;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.oy-tahta button{all:unset;display:grid;place-items:center;font-size:min(9vw,44px);line-height:1;position:relative;cursor:pointer}
.oy-tahta .a{background:#e9eef5}.oy-tahta .k{background:#5b7aa3}.oy-tahta .w{color:#fff;-webkit-text-stroke:1.3px #0d1726}.oy-tahta .bl{color:#0d1726}
.oy-tahta .son{background:#f4dc7a!important}.oy-tahta .k.son{background:#c9b75a!important}.oy-tahta .sec{box-shadow:inset 0 0 0 3px #ffd43b}
.oy-tahta .hed:after{content:"";width:28%;height:28%;border-radius:50%;background:rgba(13,23,38,.35)}.oy-tahta .hed.ye:after{width:84%;height:84%;background:none;border:4px solid rgba(13,23,38,.35);box-sizing:border-box}
.oy-tahta .sah{background:radial-gradient(circle,#ff6b6b 10%,transparent 75%)!important}
.oy-tahta i{position:absolute;font-style:normal;font-size:9px;font-weight:700;opacity:.6;bottom:1px;right:3px;color:#14213d}
.oy-durum{border-radius:12px;padding:10px 12px;font-weight:700;font-size:14px;text-align:center;margin:10px 0;background:rgba(159,179,204,.12);color:var(--soluk,#9fb3cc)}.oy-durum.sen{background:rgba(47,191,113,.15);color:#5be39b}
.oy-durum.son{background:rgba(255,212,59,.15);color:#ffd43b;font-size:16px}
.oy-mangala{background:linear-gradient(#8a5a2b,#6b4220);border-radius:22px;padding:10px;display:grid;grid-template-columns:48px repeat(6,1fr) 48px;grid-template-rows:76px 76px;gap:6px;box-shadow:inset 0 0 0 3px #4a2c12;user-select:none;-webkit-user-select:none}
.oy-kuyu{all:unset;background:#4a2c12;border-radius:40px;display:flex;flex-wrap:wrap;align-content:center;justify-content:center;gap:2px;padding:6px 3px;position:relative;box-shadow:inset 0 3px 6px rgba(0,0,0,.5);cursor:default}
.oy-kuyu.oyn{cursor:pointer;box-shadow:inset 0 3px 6px rgba(0,0,0,.5),0 0 0 2px rgba(255,212,59,.55)}.oy-kuyu.son{box-shadow:inset 0 0 0 3px #ffd43b}
.oy-kuyu s{width:8px;height:8px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff,#9fb3cc);text-decoration:none}
.oy-kuyu u{position:absolute;bottom:2px;right:6px;text-decoration:none;font-size:11px;font-weight:800;color:#ffe3b0}.oy-kuyu.haz{grid-row:1/3;border-radius:24px}
.oy-alt-dug{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:center}
.oy-kod{display:flex;gap:8px;justify-content:center;margin:10px 0}.oy-kod span{width:50px;height:60px;border-radius:12px;background:var(--koyu,#0f1c2e);border:1px solid var(--neon,#22e8ff);display:grid;place-items:center;font:800 28px system-ui;color:var(--neon,#22e8ff)}
.oy-bekle{text-align:center;padding:26px 10px}.oy-bekle .don{width:46px;height:46px;border-radius:50%;border:4px solid rgba(34,232,255,.2);border-top-color:var(--neon,#22e8ff);margin:0 auto 14px;animation:oyDon 1s linear infinite}
@keyframes oyDon{to{transform:rotate(360deg)}}
.oy-kural{font-size:13px;color:var(--soluk,#9fb3cc);line-height:1.55}`;
    document.head.appendChild(s);
  }

  // ---------------------------------------------------------------- giriş / çıkış
  // 20 Aralık 2026: tek Geri — öğrencide sayfanın üstündeki Geri bu gizli düğmeye basar (bir üst ekran); kendi Geri'si olmayan yerde görünür
  const GB = (x, sn) => C && C.dis ? `<button data-x="${x}" data-geri data-dis style="display:none" aria-hidden="true" tabindex="-1"></button>` : `<button class="${sn}" data-x="${x}"><ok-s class=t></ok-s> Geri</button>`;
  async function ac(ctx) {
    C = ctx; kok = ctx.kok; stil(); ekran = 'lobi'; oyun = null; if (ctx.tur && AD[ctx.tur]) tur = ctx.tur;
    kok.innerHTML = '<div class="oy"><div class="soluk" style="padding:20px 4px">Yükleniyor…</div></div>';
    kok.onclick = tik; kok.oninput = girdi; kok.onkeydown = ev => { if (ev.key === 'Enter' && ev.target.id === 'oyKodGir') tik({ target: kok.querySelector('[data-x="kodgir"]') }); };
    benKanal();
    await lobiYukle(); lobiZamanla();
  }
  function kapat() { if (window.UmalSatrancBot) window.UmalSatrancBot.kapat(); ikDur(); clearInterval(grupZ); grupZ = 0; clearInterval(trnZ); trnZ = 0; clearTimeout(lobiZ); clearTimeout(oyunZ); clearInterval(aramaZ); aramaZ = 0; oyunKanalKapat(); if (kanalBen) { try { C.sb.removeChannel(kanalBen); } catch (e) {} kanalBen = null; } ekran = 'kapali'; }
  function benKanal() { if (kanalBen) return; try { kanalBen = C.sb.channel('oyuncu-' + C.no()).on('broadcast', { event: 'yeni' }, () => { if (ekran === 'lobi') lobiYukle(); else if (ekran === 'oyun' && oyun) oyunYenile(); }).subscribe(); } catch (e) {} }
  function durt(no) { if (!no) return; try { const k = C.sb.channel('oyuncu-' + no); k.subscribe(d => { if (d === 'SUBSCRIBED') { k.send({ type: 'broadcast', event: 'yeni', payload: {} }); setTimeout(() => { try { C.sb.removeChannel(k); } catch (e) {} }, 1500); } }); } catch (e) {} }
  function lobiZamanla() { clearTimeout(lobiZ); lobiZ = setTimeout(async () => { if (ekran === 'lobi' && !document.hidden) await lobiYukle(); if (ekran !== 'kapali') lobiZamanla(); }, 15000); }

  // ---------------------------------------------------------------- lobi
  async function trnYukle() { try { const { data, error } = await C.sb.rpc('umal_turnuva_durum', { p_no: C.no(), p_kod: C.kod() }); trn = !error && data && data.ok ? data.turnuva : null; } catch (e) { trn = null; } }
  async function lobiYukle() { if (tur === 'hikaye') grListe(); trnYukle().then(() => { if (ekran === 'lobi' && durum) lobiCiz(); else if (ekran === 'turnuva') trnCiz(); });
    const r = await rpc('umal_oyun_durum'); if (ekran === 'kapali') return; if (!r.ok) { if (ekran === 'lobi') kok.innerHTML = `<div class="oy"><div class="oy-kart soluk">${esc(r.hata)}</div></div>`; return; } durum = r; if (ekran === 'lobi') lobiCiz(); }
  function macSatir(g) {
    const r = g.rakip || { ad: '?', no: '' }; let et = '', sag = '';
    if (g.durum === 'davet' && g.gelen) sag = `<span style="margin-left:auto;display:flex;gap:6px"><button class="oy-kucuk-btn oy-evet" data-kabul="${g.id}">Oyna</button><button class="oy-kucuk-btn oy-hayir" data-red="${g.id}">Hayır</button></span>`;
    else if (g.durum === 'davet') sag = `<span style="margin-left:auto;display:flex;gap:6px;align-items:center"><span class="oy-et oy-bek">Davet gitti</span><button class="oy-kucuk-btn oy-hayir" data-iptal="${g.id}">İptal</button></span>`;
    else if (g.durum === 'suruyor') et = g.sira === g.ben ? '<span class="oy-et oy-sen">Sıra sende</span>' : '<span class="oy-et oy-bek">Rakipte</span>';
    else if (g.durum === 'bitti') et = g.tur === 'hikaye' ? '<span class="oy-et oy-kaz">Bitti</span>' : g.kazanan === g.ben ? '<span class="oy-et oy-kaz">Kazandın</span>' : g.kazanan === 'berabere' ? '<span class="oy-et oy-bek">Berabere</span>' : '<span class="oy-et oy-kay">Kaybettin</span>';
    const alt = AD[g.tur] + (g.durum === 'suruyor' ? (g.tur === 'satranc' ? ` · ${Math.floor(g.hamle / 2) + 1}. hamle` : g.tur === 'hikaye' ? ` · ${g.hamle} / 10 cümle` : g.tur === 'ikili' ? '' : ` · ${g.hamle} hamle`) : g.durum === 'davet' && g.gelen ? ' · seni davet etti' : '');
    const ic = `<span class="oy-av" style="background:${avRenk(r.no)}">${esc(bas(r.ad))}</span><span><b>${esc(r.ad)}${r.sinif ? ' · ' + esc(r.sinif) : ''}</b><small>${esc(alt)}</small></span>${et}${sag}`;
    return g.durum === 'davet' ? `<div class="oy-mac" style="cursor:default">${ic}</div>` : `<button class="oy-mac" data-ac="${g.id}">${ic}</button>`;
  }
  // 6 Aralık 2026: kitap oyunları kartı (mockup A — kitap ve in/on/at kartları)
  const KITAPKART = `<button class="oy-kk" data-x="prep"><svg class="oy-kk-il" viewBox="0 0 160 130" fill="none"><defs><linearGradient id="kkp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8a7a"/><stop offset="1" stop-color="#c8323a"/></linearGradient><linearGradient id="kks" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6ef"/><stop offset="1" stop-color="#f1d9cf"/></linearGradient></defs><path d="M24 92 L80 104 L136 92 L136 112 L80 124 L24 112Z" fill="url(#kkp)"/><path d="M28 88 Q54 80 80 96 L80 116 Q54 100 28 108Z" fill="url(#kks)"/><path d="M132 88 Q106 80 80 96 L80 116 Q106 100 132 108Z" fill="url(#kks)"/><path d="M80 96 V116" stroke="#c8a99c" stroke-width="1.2"/><g font-family="Georgia,serif" font-weight="700" font-size="17" text-anchor="middle"><g transform="translate(46 50) rotate(-10)"><rect x="-19" y="-15" width="38" height="28" rx="7" fill="#fff"/><text y="5" fill="#c8323a">in</text></g><g transform="translate(86 30) rotate(6)"><rect x="-21" y="-15" width="42" height="28" rx="7" fill="#ffd9cf"/><text y="5" fill="#7a1222">on</text></g><g transform="translate(122 58) rotate(12)"><rect x="-19" y="-15" width="38" height="28" rx="7" fill="#fff"/><text y="5" fill="#c8323a">at</text></g></g><circle cx="70" cy="66" r="2.2" fill="#ffb4a2"/><circle cx="104" cy="80" r="1.6" fill="#ffb4a2"/><circle cx="30" cy="22" r="1.6" fill="#ffb4a2"/></svg><div class="oy-kk-et">ENGLISH · KİTAP OYUNLARI</div><h3>Preposition Challenge</h3><div class="oy-kk-alt">PREPOSITIONS kitabının ünite oyunları</div><div class="oy-kk-cip"><span>13 ünite</span><span>4 oyun</span><span>Tek ya da takım</span></div><div class="oy-kk-btn">Oyna</div></button>`;
  const SEKIK = {
    satranc: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 20h9M9 20c0-4 1-6 3-8-2 0-4-1-4-4 0-2 2-4 5-4 2 0 4 2 4 5 0 2-1 3-1 5 0 2 1 4 1 6"/></svg>',
    mangala: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke-width="1.8"><rect x="2.5" y="7" width="19" height="10" rx="5"/><circle cx="7.5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="16.5" cy="12" r="1.6"/></svg>',
    xox: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round"><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/></svg>',
    dama: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke-width="1.8"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/></svg>',
    tavla: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="9" cy="9" r="1.3"/><circle cx="15" cy="15" r="1.3"/></svg>' };
  function lobiCiz() {
    ekran = 'lobi'; const d = durum || {}, M = d.maclar || [], P = (d.puan || {})[tur], S = ((d.siralama || {})[tur]) || [];
    const ayar = d.ayar || { davet: 'herkes', engel: [] };
    kok.innerHTML = `<div class="oy"><div class="oy-alt">${tur === 'ikili' ? 'İki karakteri sırayla yönet; düelloda aynı bölümü kısa sürede bitiren kazanır' : tur === 'hikaye' ? 'Bir arkadaşınla sırayla hikâye kur; her sırada hazır 3 cümleden birini seç' : 'Okulumuzun öğrencileriyle satranç, mangala, dama, tavla ve XOX'}</div>
      ${d.kapali ? '<div class="oy-kart" style="border-color:rgba(255,212,59,.5)">Oyunlar okul idaresi tarafından şu an kapatıldı.</div>' : ''}
      ${trnKart()}
      ${KLASIK.includes(tur) ? `<div class="oy-sek">${KLASIK.map(k => `<button class="${tur === k ? 's' : ''}" data-tur="${k}">${SEKIK[k]}${AD[k]}</button>`).join('')}</div>` : ''}
      ${tur === 'ikili' ? '<button class="oy-btn" data-x="iktek"><i style="background:rgba(34,232,255,.14)"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#22e8ff" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="8" r="3.4"/><path d="M5.5 20c.6-3.6 3.2-5.6 6.5-5.6s5.9 2 6.5 5.6"/></svg></i><span><b>Tek başına oyna</b><small>5 bölüm · en iyi sürelerin bu telefonda</small></span></button>' : ''}
      ${tur === 'satranc' ? BOTDUG : ''}
      <button class="oy-btn ana" data-x="bul"><i><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#22e8ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg></i><span><b>Rakip bul</b><small>Şu an ${AD[tur].toLocaleLowerCase('tr')} oynamak isteyen biriyle eşleş</small></span></button>
      <div class="oy-ikili"><button class="oy-btn" data-x="davet"><i style="background:rgba(255,206,92,.14)"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#f5c542" stroke-width="1.9" stroke-linecap="round"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.5-3.2 2.8-5 5.5-5s5 1.8 5.5 5M18 8v6M15 11h6"/></svg></i><span><b>Arkadaşını davet et</b><small>Ad ya da sınıfla ara</small></span></button>
        <button class="oy-btn" data-x="kod"><i style="background:rgba(62,240,138,.12)"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#5be39b" stroke-width="1.9"><rect x="3" y="6" width="18" height="12" rx="3"/><path d="M7 12h.01M10.5 12h.01M14 12h.01M17.5 12h.01" stroke-width="2.6" stroke-linecap="round"/></svg></i><span><b>Kodla oyna</b><small>Yan yanaysanız 4 haneli kodla</small></span></button></div>
      ${tur === 'hikaye' ? grLobi() : ''}
      <div class="oy-kart"><b>Maçlarım</b>${M.length ? M.map(macSatir).join('') : '<div class="oy-bos"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#5c7699" stroke-width="1.5"><rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M3.5 9.2h17M3.5 14.8h17M9.2 3.5v17M14.8 3.5v17"/></svg>Henüz maçın yok. Rakip bul ya da bir arkadaşını davet et.</div>'}</div>
      ${tur === 'hikaye' ? '' : `<div class="oy-kart"><b class="oy-bas">Okul sıralaması <span>${AD[tur]}</span></b>${S.length ? `<table class="oy-tablo">${S.map((x, i) => `<tr class="${x.no === C.no() ? 'ben' : ''}"><td style="width:30px">${i < 3 ? `<span class="oy-md m${i + 1}">${i + 1}</span>` : i + 1}</td><td>${esc(x.ad)} · ${esc(x.sinif)}</td><td>${x.puan}</td></tr>`).join('')}${P && !S.some(x => x.no === C.no()) ? `<tr class="ben"><td>${P.sira}</td><td>Sen</td><td>${P.puan}</td></tr>` : ''}</table>` : '<div class="oy-bos">İlk maçlar oynandıkça sıralama burada görünecek.</div>'}
        ${P ? `<div class="soluk kucuk" style="margin-top:8px">Puanın ${P.puan} · ${P.g} galibiyet, ${P.m} yenilgi, ${P.b} berabere</div>` : ''}</div>`}
      <div class="oy-kart"><b>Kimler beni davet edebilir?</b>
        <div class="oy-seg">${[['herkes', 'Herkes'], ['sinif', 'Yalnız sınıfım'], ['kapali', 'Kimse']].map(([k, a]) => `<button class="${ayar.davet === k ? 's' : ''}" data-davetayar="${k}">${a}</button>`).join('')}</div>
        ${(ayar.engel || []).length ? `<div class="soluk kucuk" style="margin:12px 0 4px">Engellediklerin</div>${ayar.engel.map(e => `<div class="oy-mac" style="cursor:default"><span class="oy-av" style="background:${avRenk(e.no)}">${esc(bas(e.ad))}</span><span><b>${esc(e.ad)} · ${esc(e.sinif)}</b></span><button class="oy-kucuk-btn oy-hayir" style="margin-left:auto" data-engelkaldir="${esc(e.no)}">Kaldır</button></div>`).join('')}` : ''}</div></div>`;
  }

  // ---------------------------------------------------------------- okul turnuvası
  const trnZaman = t => { if (!t) return ''; const d = new Date(t); return d.toLocaleDateString('tr', { day: 'numeric', month: 'long' }) + ' ' + d.toLocaleTimeString('tr', { hour: '2-digit', minute: '2-digit' }); };
  const trnTurAd = t => t.durum === 'lig' ? `${t.aktif_tur}. tur (${t.lig_tur} turluk lig)` : t.durum === 'eleme' ? (({ 1: 'Final', 2: 'Yarı final', 4: 'Çeyrek final', 8: 'Son 16', 16: 'Son 32' })[trnEleme(t).filter(m => m.tur === t.aktif_tur).length] || 'Eleme') : '';
  const trnEleme = t => (t.maclar || []).filter(m => m.asama === 'eleme');
  const trnBenimMac = t => (t.maclar || []).filter(m => m.ben && m.tur === t.aktif_tur && m.b !== null)[0];
  const KUPA = `<svg class="oy-tk-kupa" viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="oyTkG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".45" stop-color="#f5c542"/><stop offset="1" stop-color="#a86b12"/></linearGradient></defs>
    <path d="M38 20h44v20c0 16-10 28-22 28S38 56 38 40z" fill="url(#oyTkG)"/><path d="M38 26H24c0 14 8 22 18 22M82 26h14c0 14-8 22-18 22" fill="none" stroke="url(#oyTkG)" stroke-width="5"/>
    <rect x="55" y="66" width="10" height="16" fill="url(#oyTkG)"/><path d="M44 82h32l4 12H40z" fill="url(#oyTkG)"/><path d="M60 30l3 6.5 7 .8-5.2 4.8 1.5 7-6.3-3.6-6.3 3.6 1.5-7-5.2-4.8 7-.8z" fill="#7a4b06" opacity=".55"/></svg>`;
  function trnPodyum(t) {
    const P = [...String(t.odul || '').matchAll(/(\d[\d.]*)\s*(TL|₺|lira)/gi)].map(m => m[1] + ' TL');
    if (P.length < 3) return t.odul ? `<div class="oy-tk-odul">Ödül: ${esc(t.odul)}</div>` : '';
    return `<div class="oy-tk-pod"><div><small>2.</small><b class="g">${esc(P[1])}</b></div><div class="bir"><small>1.</small><b class="a">${esc(P[0])}</b></div><div><small>3.</small><b class="z">${esc(P[2])}</b></div></div>`;
  }
  function trnKart() {
    const t = trn; if (!t || t.durum === 'iptal') return '';
    const ben = (t.tablo || []).find(x => x.ben), kay = t.ben && t.ben.kayitli, m = trnBenimMac(t);
    const ust = `${KUPA}<div class="oy-tk-et">OKUL TURNUVASI · ${esc(AD[t.tur].toLocaleUpperCase('tr'))}</div><h3>${esc(t.ad)}</h3>`;
    const kural = `<button class="oy-tk-link" data-x="kurallar">Nasıl oynanır? Kurallar</button>`;
    const etiket = `<div class="oy-tk-cip"><span>${t.lig_tur} tur lig</span><span>ilk ${t.eleme_kisi} eleme</span><span>canlı final</span></div>`;
    if (t.durum === 'kayit') {
      const kalan = t.kayit_bitis ? Math.max(0, Math.ceil((new Date(t.kayit_bitis) - Date.now()) / 864e5)) : null;
      const bitis = t.kayit_bitis ? new Date(t.kayit_bitis) : null;
      return `<div class="oy-tk">${ust}<div class="oy-tk-alt">${bitis ? `Kayıtlar ${bitis.toLocaleDateString('tr', { day: 'numeric', month: 'long' })} ${bitis.toLocaleTimeString('tr', { hour: '2-digit', minute: '2-digit' }).replace(':', '.')}'da kapanır` : 'Kayıtlar açık'}</div>
        ${trnPodyum(t)}<div class="oy-tk-say"><div><b>${t.kayitli}</b><small>öğrenci kayıt oldu</small></div>${kalan !== null ? `<div><b>${kalan ? kalan + ' gün' : 'Bugün'}</b><small>${kalan ? 'kayda kalan süre' : 'son gün'}</small></div>` : ''}</div>${etiket}
        ${kay ? `<div class="oy-tk-btn tamam">Kaydın alındı</div><div style="display:flex;justify-content:space-between;margin-top:8px">${kural}<button class="oy-tk-link" data-trnayril="${t.id}">Kaydımı geri al</button></div>`
              : `<button class="oy-tk-btn" data-trnkatil="${t.id}">Turnuvaya katıl</button><div style="text-align:center;margin-top:8px">${kural}</div>`}</div>`;
    }
    if (t.durum === 'lig' || t.durum === 'eleme') {
      const benA = m && m.a && m.a.no === C.no(), rak = m ? (benA ? m.b : m.a) : null, sirada = m && m.odurum === 'suruyor' && m.sira === (benA ? 'a' : 'b');
      const bay = (t.maclar || []).some(x => x.ben && x.tur === t.aktif_tur && x.b === null);
      const not = m ? '' : !kay ? 'Bu turnuvaya katılmadın; maçları ve tabloyu izleyebilirsin.' : bay ? 'Bu tur rakipsiz kaldın ve 1 puan kazandın.' : t.durum === 'eleme' ? 'Elemede maçın yok; maçları izleyebilirsin.' : 'Bu turda maçın yok.';
      return `<div class="oy-tk">${ust}<div class="oy-tk-alt">${esc(trnTurAd(t))} · ${esc(trnZaman(t.tur_bitis))}'e kadar</div>
        <div class="oy-tk-say">${ben ? `<div><b>${ben.sira}.</b><small>sıralaman</small></div><div><b>${ben.puan}</b><small>puan</small></div>` : `<div><b>${t.kayitli}</b><small>oyuncu</small></div>`}</div>
        ${m ? `<button class="oy-tk-btn${sirada ? '' : ' ikinci'}" data-trnac="${m.oyun}">${m.odurum === 'suruyor' ? (sirada ? 'Turnuva maçın · sıra sende' : 'Turnuva maçın · rakipte') : 'Bu turdaki maçın bitti'}<small>Rakibin ${esc(rak ? rak.ad + ' · ' + rak.sinif : '')}</small></button>` : `<div class="oy-tk-alt" style="margin:4px 0 0">${esc(not)}</div>`}
        <div style="display:flex;justify-content:space-between;margin-top:10px"><button class="oy-tk-link" data-x="turnuva">Tablo ve maçlar</button>${kural}</div></div>`;
    }
    if (t.durum === 'bitti') return `<div class="oy-tk">${ust}<div class="oy-tk-alt">Turnuva bitti</div><div class="oy-tk-sampiyon"><small>ŞAMPİYON</small><b>${esc(t.sampiyon ? t.sampiyon.ad : '—')}</b><span>${esc(t.sampiyon ? t.sampiyon.sinif : '')}</span></div><button class="oy-tk-link" data-x="turnuva">Tablo ve maçlar</button></div>`;
    return '';
  }
  function trnKurallar() {
    ekran = 'kurallar'; const t = trn || { lig_tur: 5, eleme_kisi: 16 };
    kok.innerHTML = `<div class="oy">${GB('lobi', 'oy-kucuk-btn')}<h2 style="margin:12px 0 10px">Turnuva nasıl oynanır?</h2>
      <div class="oy-kart"><ol class="oy-kural">
        <li><b>Kayıt.</b> Oyunlar sayfasındaki turnuva kartından "Turnuvaya katıl" dersin. Kayıt süresince kaydını geri alabilirsin.</li>
        <li><b>Lig (${t.lig_tur} tur).</b> Kimse elenmez. Her turda puanı sana yakın biriyle eşleşirsin. Galibiyet 1, beraberlik ½ puan. Tek sayıda oyuncu varsa biri o tur rakipsiz kalır ve 1 puan alır.</li>
        <li><b>Maç zamanı.</b> Her tur bir gün açıktır. Maçını o gün içinde, istediğin zaman oynarsın; hamleni yapınca sıra rakibe geçer. Tur bittiğinde maç bitmemişse sırası gelen oyuncu kaybetmiş sayılır.</li>
        <li><b>Eleme.</b> Ligin ilk ${t.eleme_kisi} oyuncusu elemeye kalır. Puan eşitliğinde rakiplerinin topladığı puan fazla olan önde olur. Elemede kaybeden elenir; berabere biten maç renkler değişerek yeniden oynanır.</li>
        <li><b>Final.</b> Final maçı okulda tahtalarda canlı izlenir.</li>
        <li><b>Ödüller.</b> ${t.odul ? esc(t.odul) + '. ' : ''}Her sınıf seviyesinin en iyisine de başarı belgesi verilir.</li>
        <li><b>Saygı.</b> Maçta yalnız hazır ifadeler kullanılır. Maçı yarıda bırakmak yerine teslim olmak, rakibine saygıdır.</li></ol></div></div>`;
  }
  function trnCiz() {
    ekran = 'turnuva'; const t = trn; if (!t) { ekran = 'lobi'; return lobiCiz(); }
    const E = trnEleme(t), turlar = [...new Set(E.map(m => m.tur))].sort((a, b) => a - b), benM = (t.maclar || []).filter(m => m.ben && m.asama === 'lig');
    const kisi = (k, s) => k ? `<span>${esc(k.ad)} <small class="soluk">${esc(k.sinif || '')}</small></span>${s}` : '<span class="soluk">—</span>';
    kok.innerHTML = `<div class="oy">${GB('lobi', 'oy-kucuk-btn')}<h2 style="margin:12px 0 2px">${esc(t.ad)}</h2><div class="oy-alt">${esc(AD[t.tur])} · ${t.kayitli} katılımcı${t.durum === 'lig' || t.durum === 'eleme' ? ' · ' + esc(trnTurAd(t)) : t.durum === 'bitti' ? ' · bitti' : ''}</div>
      ${t.durum === 'bitti' ? `<div class="oy-kart oy-trn"><b>Şampiyon: ${esc(t.sampiyon ? t.sampiyon.ad + ' · ' + t.sampiyon.sinif : '—')}</b>${(t.seviye || []).length ? `<div class="soluk kucuk" style="margin-top:6px">Sınıf seviyelerinin en iyileri: ${t.seviye.map(x => `${esc(x.seviye)}. sınıflar ${esc(x.ad)} (${esc(x.sinif)})`).join(' · ')}</div>` : ''}</div>` : ''}
      ${E.length ? `<div class="oy-kart"><b>Eleme tablosu</b><div class="oy-agac" style="margin-top:8px">${turlar.map(tu => `<div>${E.filter(m => m.tur === tu).map(m => `<div class="m ${m.ben ? 'ben' : ''}"><div class="${m.sonuc === 'a' ? 'k' : ''}">${kisi(m.a, m.sonuc === 'a' ? '✓' : '')}</div><div class="${m.sonuc === 'b' ? 'k' : ''}">${kisi(m.b, m.sonuc === 'b' ? '✓' : '')}</div></div>`).join('')}</div>`).join('')}</div></div>` : ''}
      ${benM.length ? `<div class="oy-kart"><b>Lig maçlarım</b><table class="oy-tablo">${benM.map(m => { const ben_a = m.a && m.a.no === C.no(), r = ben_a ? m.b : m.a; const s = m.b === null ? 'bay · 1 puan' : m.sonuc === 'berabere' ? 'berabere' : m.sonuc ? ((m.sonuc === 'a') === ben_a ? 'kazandın' : 'kaybettin') : m.odurum === 'suruyor' ? 'sürüyor' : '—';
          return `<tr><td style="width:44px">${m.tur}. tur</td><td>${r ? esc(r.ad) + ' · ' + esc(r.sinif) : 'rakipsiz'}</td><td style="text-align:right">${s}${m.odurum === 'suruyor' && m.tur === t.aktif_tur ? ` <button class="oy-kucuk-btn" data-trnac="${m.oyun}">Oyna</button>` : ''}</td></tr>`; }).join('')}</table></div>` : ''}
      <div class="oy-kart"><b>Lig sıralaması</b><div class="soluk kucuk">Galibiyet 1, beraberlik ½ puan. Eşitlikte rakiplerin puan toplamı önde.</div><table class="oy-tablo">${(t.tablo || []).map(x => `<tr class="${x.ben ? 'ben' : ''}"><td style="width:30px">${x.sira}</td><td>${esc(x.ad)} · ${esc(x.sinif || '')}</td><td style="text-align:right">${x.puan}</td></tr>`).join('')}</table></div></div>`;
  }
  async function trnOyunAc(id) {
    const g = await C.sb.rpc('umal_turnuva_gir', { p_no: C.no(), p_kod: C.kod(), p_oyun: id }).then(r => r.data || {}).catch(() => ({ ok: true }));
    if (!g.ok) return uyar(g.hata || 'Şu an girilemiyor.');
    const r = await rpc('umal_oyun_al', { p_id: id }); if (!r.ok) return uyar(r.hata);
    await oyunAc(r.oyun);
    clearInterval(trnZ); trnZ = setInterval(() => { if (ekran !== 'oyun' || !oyun || oyun.id !== id || oyun.durum !== 'suruyor') { clearInterval(trnZ); trnZ = 0; return; } C.sb.rpc('umal_turnuva_gir', { p_no: C.no(), p_kod: C.kod(), p_oyun: id }).then(() => {}, () => {}); }, 60000);
  }
  const trnOyunu = id => !!trn && (trn.maclar || []).some(m => m.ben && m.oyun === id);

  // ---------------------------------------------------------------- davet
  let davetQ = '', davetSinif = true, davetL = [], davetZ = 0;
  function davetCiz() {
    ekran = 'davet';
    kok.innerHTML = `<div class="oy">${GB('lobi', 'oy-geri')}<h2 style="margin:0 0 4px">Arkadaşını davet et</h2><div class="oy-alt">${AD[tur]} · yalnız okulumuzun öğrencileri</div>
      <input class="oy-girdi" id="oyAra" placeholder="Ad ya da sınıf yaz (ör. mert, 10-b)" value="${esc(davetQ)}" autocomplete="off">
      <div class="oy-cip" style="margin-bottom:10px"><button class="${davetSinif && !davetQ ? 's' : ''}" data-x="sinifim">Sınıfım</button></div>
      <div class="oy-kart" id="oyListe" style="padding:4px 14px">${davetListe()}</div></div>`;
  }
  function davetListe() {
    if (!davetL.length) return `<div class="soluk kucuk" style="padding:12px 0">${davetQ.length >= 2 || davetSinif ? 'Kimse bulunamadı.' : 'Aramak için en az 2 harf yaz.'}</div>`;
    return davetL.map(x => `<div class="oy-mac" style="cursor:default"><span class="oy-av" style="background:${avRenk(x.no)}">${esc(bas(x.ad))}</span><span><b>${esc(x.ad)}</b><small>${esc(x.sinif)}${x.kapali ? ' · davet kapalı' : ''}</small></span>${x.kapali ? '<span class="oy-et oy-bek">Kapalı</span>' : `<button class="oy-kucuk-btn oy-evet" style="margin-left:auto" data-davetet="${esc(x.no)}">Davet et</button>`}</div>`).join('');
  }
  async function davetAra() { const r = await rpc('umal_oyun_ara', { p_q: davetQ, p_sinifim: davetSinif && !davetQ }); davetL = r.ok ? r.L || [] : []; const l = kok.querySelector('#oyListe'); if (l) l.innerHTML = davetListe(); }
  function girdi(ev) { if (ev.target.id === 'oyAra') { davetQ = ev.target.value.trim(); davetSinif = !davetQ; clearTimeout(davetZ); davetZ = setTimeout(davetAra, 300); }
    if (ev.target.id === 'oyKodGir') ev.target.value = ev.target.value.replace(/\D/g, '').slice(0, 4); }

  // ---------------------------------------------------------------- rakip bul / kod
  async function rakipBul() {
    ekran = 'arama'; let bitis = Date.now() + 30000, id = null;
    kok.innerHTML = `<div class="oy">${C.dis ? GB('aramaiptal', 'oy-geri') : ''}<div class="oy-kart oy-bekle"><div class="don"></div><b style="font-size:17px">Rakip aranıyor…</b><div class="soluk kucuk" style="margin:6px 0 16px">${AD[tur]} · en çok 30 saniye</div><button class="oy-kucuk-btn oy-hayir" data-x="aramaiptal">Vazgeç</button></div></div>`;
    const dene = async () => { if (ekran !== 'arama') return; const r = await rpc('umal_oyun_rakip_bul', { p_tur: tur });
      if (ekran !== 'arama') { if (r.ok && r.bekliyor && r.id) rpc('umal_oyun_iptal', { p_id: r.id }); return; }
      if (!r.ok) { clearInterval(aramaZ); aramaZ = 0; uyar(r.hata); lobiYukle().then(lobiCiz); return; }
      if (r.oyun) { clearInterval(aramaZ); aramaZ = 0; durt(r.oyun.rakip && r.oyun.rakip.no); return oyunAc(r.oyun); }
      id = r.id; if (Date.now() > bitis) { clearInterval(aramaZ); aramaZ = 0; if (id) rpc('umal_oyun_iptal', { p_id: id });
        kok.innerHTML = `<div class="oy">${C.dis ? GB('lobi', 'oy-geri') : ''}<div class="oy-kart oy-bekle"><b style="font-size:17px">Şu an rakip yok</b><div class="soluk kucuk" style="margin:6px 0 16px">Biraz sonra yeniden dene ya da bir arkadaşını davet et.</div><button class="oy-kucuk-btn oy-evet" data-x="lobi">Oyunlara dön</button></div></div>`; ekran = 'bos'; } };
    clearInterval(aramaZ); aramaZ = setInterval(dene, 2000); dene();
    rakipBul.id = () => id;
  }
  function kodCiz() {
    ekran = 'kod';
    kok.innerHTML = `<div class="oy">${GB('lobi', 'oy-geri')}<h2 style="margin:0 0 4px">Kodla oyna</h2><div class="oy-alt">${AD[tur]} · yan yana oynayanlar için</div>
      <div class="oy-kart"><b>Kod oluştur</b><div class="soluk kucuk" style="margin:4px 0 10px">Ekranında 4 haneli bir kod çıkar, arkadaşın kendi telefonunda girer.</div><button class="oy-kucuk-btn oy-evet" data-x="kodac">Kod oluştur</button><div id="oyKodAlan"></div></div>
      <div class="oy-kart"><b>Arkadaşının kodunu gir</b><input class="oy-girdi" id="oyKodGir" inputmode="numeric" maxlength="4" placeholder="4 haneli kod" style="margin-top:10px;letter-spacing:.3em;font-weight:800;text-align:center"><button class="oy-kucuk-btn oy-evet" data-x="kodgir">Oyuna katıl</button></div></div>`;
  }
  async function kodAc() {
    const r = await rpc('umal_oyun_kod_ac', { p_tur: tur }); if (!r.ok) return uyar(r.hata);
    const a = kok.querySelector('#oyKodAlan'); if (!a) return; const bit = Date.now() + 120000;
    a.innerHTML = `<div class="oy-kod">${r.kod.split('').map(c => `<span>${c}</span>`).join('')}</div><div class="soluk kucuk" style="text-align:center" id="oyKodSure">Arkadaşın girene kadar bekleniyor · 2:00</div>`;
    clearInterval(aramaZ); aramaZ = setInterval(async () => { if (ekran !== 'kod') { clearInterval(aramaZ); aramaZ = 0; rpc('umal_oyun_iptal', { p_id: r.id }); return; }
      const k = Math.max(0, Math.round((bit - Date.now()) / 1000)), su = kok.querySelector('#oyKodSure'); if (su) su.textContent = k ? `Arkadaşın girene kadar bekleniyor · ${Math.floor(k / 60)}:${String(k % 60).padStart(2, '0')}` : 'Kodun süresi doldu. Yeni kod oluştur.';
      if (!k) { clearInterval(aramaZ); aramaZ = 0; return; }
      const o = await rpc('umal_oyun_al', { p_id: r.id }); if (o.ok && o.oyun.durum === 'suruyor' && ekran === 'kod') { clearInterval(aramaZ); aramaZ = 0; oyunAc(o.oyun); } }, 2000);
  }

  // ---------------------------------------------------------------- tıklamalar
  async function tik(ev) {
    const tg = ev.target && ev.target.closest ? ev.target.closest('[data-tv]') : null; if (tg && kok.contains(tg)) return tvTik(tg.dataset.tv);
    const b = ev.target && ev.target.closest ? ev.target.closest('button') : null; if (!b || b.disabled) return; const d = b.dataset;
    if (d.tur) { tur = d.tur; return lobiCiz(); }
    if (d.x === 'prep') { kapat(); return C.prep(); }
    if (d.x === 'lobi') { clearInterval(aramaZ); aramaZ = 0; clearInterval(grupZ); grupZ = 0; GR.g = null; oyunKanalKapat(); ekran = 'lobi'; lobiCiz(); lobiYukle(); return; }
    if (d.x === 'bul') return rakipBul();
    if (d.sbot || d.x === 'sanaliz') return satrancEk(d);
    if (d.x === 'aramaiptal') { ekran = 'lobi'; clearInterval(aramaZ); aramaZ = 0; const id = rakipBul.id && rakipBul.id(); if (id) rpc('umal_oyun_iptal', { p_id: id }); lobiCiz(); return; }
    if (d.x === 'davet') { davetQ = ''; davetSinif = true; davetL = []; davetCiz(); davetAra(); return; }
    if (d.x === 'sinifim') { davetQ = ''; davetSinif = true; davetCiz(); davetAra(); return; }
    if (d.x === 'grac') { if (mesgul) return; mesgul = true; const r = await rpc('umal_hikaye_grup_ac', {}); mesgul = false; if (!r.ok) return uyar(r.hata); return grAc(r.grup); }
    if (d.x === 'grgir') { const g = kok.querySelector('#oyGrKod'), k = g ? g.value.trim() : ''; if (!/^\d{4}$/.test(k)) return uyar('Kodu 4 hane olarak gir.'); if (mesgul) return; mesgul = true; const r = await rpc('umal_hikaye_grup_gir', { p_kodu: k }); mesgul = false; if (!r.ok) return uyar(r.hata); return grAc(r.grup); }
    if (d.grup) { const r = await rpc('umal_hikaye_grup_al', { p_id: d.grup }); if (!r.ok) return uyar(r.hata); return grAc(r.grup); }
    if (d.x === 'grbasla') { if (mesgul || !GR.g) return; mesgul = true; const r = await rpc('umal_hikaye_grup_basla', { p_id: GR.g.id }); mesgul = false; if (!r.ok) return uyar(r.hata); GR.g = r.grup; return grCiz(); }
    if (d.grhk != null) { hkSecili = +d.grhk; return grCiz(); }
    if (d.x === 'grekle') { const g = GR.g; if (!g || mesgul || hkSecili == null || !grSiraBen(g)) return; mesgul = true; const r = await rpc('umal_hikaye_grup_ekle', { p_id: g.id, p_hamle: g.hamle, p_secim: hkSecili }); mesgul = false;
      if (r.grup) GR.g = r.grup; hkSecili = null; if (!r.ok) uyar(r.hata); return grCiz(); }
    if (d.x === 'kod') return kodCiz();
    if (d.x === 'kodac') return kodAc();
    if (d.x === 'kodgir') { const g = kok.querySelector('#oyKodGir'); const k = g ? g.value : ''; if (k.length !== 4) return uyar('Kodu 4 hane olarak gir.'); const r = await rpc('umal_oyun_kod_gir', { p_kodu: k }); if (!r.ok) return uyar(r.hata); durt(r.oyun.rakip && r.oyun.rakip.no); return oyunAc(r.oyun); }
    if (d.davetet) { if (mesgul) return; mesgul = true; const r = await rpc('umal_oyun_davet', { p_tur: tur, p_rakip: d.davetet }); mesgul = false; if (!r.ok) return uyar(r.hata); durt(d.davetet); uyar('Davet gönderildi. Kabul edince Maçlarım\'da görünecek.'); await lobiYukle(); return lobiCiz(); }
    if (d.kabul || d.red) { const r = await rpc('umal_oyun_cevap', { p_id: d.kabul || d.red, p_kabul: !!d.kabul }); if (!r.ok) { uyar(r.hata); return lobiYukle(); } const g = (durum.maclar || []).find(x => x.id === (d.kabul || d.red)); if (g && g.rakip) durt(g.rakip.no); if (d.kabul) return oyunAc(r.oyun); return lobiYukle(); }
    if (d.iptal) { await rpc('umal_oyun_iptal', { p_id: d.iptal }); return lobiYukle(); }
    if (d.x === 'turnuva') { await trnYukle(); return trnCiz(); }
    if (d.x === 'kurallar') return trnKurallar();
    if (d.trnkatil || d.trnayril) { if (mesgul) return; mesgul = true; const { data } = await C.sb.rpc('umal_turnuva_katil', { p_no: C.no(), p_kod: C.kod(), p_id: d.trnkatil || d.trnayril, p_katil: !!d.trnkatil }).catch(() => ({ data: null })); mesgul = false;
      if (!data || !data.ok) return uyar((data && data.hata) || 'Bağlantı sorunu; tekrar dene.'); trn = data.turnuva; return lobiCiz(); }
    if (d.trnac) return trnOyunAc(d.trnac);
    if (d.ac && trnOyunu(d.ac)) return trnOyunAc(d.ac);
    if (d.ac) { const r = await rpc('umal_oyun_al', { p_id: d.ac }); if (!r.ok) return uyar(r.hata); return oyunAc(r.oyun); }
    if (d.davetayar) { await rpc('umal_oyun_ayar_kaydet', { p_davet: d.davetayar }); durum.ayar = Object.assign(durum.ayar || {}, { davet: d.davetayar }); return lobiCiz(); }
    if (d.engelkaldir) { await rpc('umal_oyun_ayar_kaydet', { p_engel_sil: d.engelkaldir }); return lobiYukle(); }
    if (d.ifade != null) { if (!oyun) return; const r = await rpc('umal_oyun_ifade', { p_id: oyun.id, p_i: +d.ifade }); if (r.ok) { durt(oyun.rakip && oyun.rakip.no); balon('ben', IFADE[+d.ifade]); } return; }
    if (d.x === 'teslim') { if (!oyun || !(await (C.onayla ? C.onayla('Teslim olmak istediğine emin misin? Maçı kaybetmiş sayılırsın.') : confirm('Teslim olunsun mu?')))) return; const r = await rpc('umal_oyun_teslim', { p_id: oyun.id }); if (!r.ok) return uyar(r.hata); durt(oyun.rakip && oyun.rakip.no); oyun = r.oyun; return oyunCiz(); }
    if (d.x === 'engelle') { if (!oyun || !oyun.rakip) return; if (!(await (C.onayla ? C.onayla(`${oyun.rakip.ad} engellensin mi? Sana bir daha davet gönderemez ve rastgele eşleşmede karşına çıkmaz.`) : confirm('Engellensin mi?')))) return; await rpc('umal_oyun_ayar_kaydet', { p_engel_ekle: oyun.rakip.no }); uyar('Engellendi. İstersen Oyunlar › Davet ayarım\'dan kaldırabilirsin.'); return; }
    if (d.x === 'rovans') { if (!oyun || !oyun.rakip) return; const r = await rpc('umal_oyun_davet', { p_tur: oyun.tur, p_rakip: oyun.rakip.no }); if (!r.ok) return uyar(r.hata); durt(oyun.rakip.no); uyar('Rövanş daveti gönderildi.'); return; }
    if (d.kare) return kareTik(d.kare);
    if (d.kuyu != null) return kuyuTik(+d.kuyu);
    if (d.xo != null) return xoTik(+d.xo);
    if (d.x === 'tvzar') return tvZarAt();
    if (d.x === 'tvgeri') return tvGeri();
    if (d.x === 'tvgonder') return tvGonder();
    if (d.x === 'iktek') { ikDur(); return ikTekCiz(); }
    if (d.ikbolum != null) return ikTekOyna(+d.ikbolum);
    if (d.x === 'ikduello') return ikDuelloOyna();
    if (d.x === 'ikbastan') { if (IK.yeniden) IK.yeniden(); return; }
    if (d.x === 'ikcik') { ikDur(); if (IK.mod === 'tek') return ikTekCiz(); ekran = 'oyun'; oyunCiz(); oyunZamanla(); oyunYenile(); return; }
    if (d.ikk != null) return ikSec(+d.ikk);
    if (d.iky != null) { IK.yon = +d.iky; return; }
    if (d.ikz != null) { IK.zip = true; return; }
    if (d.iks != null) return ikCevap(+d.iks);
    if (d.hk != null) { hkSecili = +d.hk; return oyunCiz(); }
    if (d.x === 'hkekle') return hkEkle();
    if (d.dm != null) return damaTik(+d.dm);
  }

  // ---------------------------------------------------------------- oyun ekranı (ortak)
  function oyunKanalKapat() { clearTimeout(oyunZ); if (kanalOyun) { try { C.sb.removeChannel(kanalOyun); } catch (e) {} kanalOyun = null; } }
  async function oyunAc(g) {
    ekran = 'oyun'; oyun = g; secili = null; sonIfade = g.ifade ? g.ifade.t : '';
    if (g.tur === 'satranc' && !chessMod) { try { chessMod = await import(new URL('/oyun/chess.js?v=1', location.href).href); } catch (e) { uyar('Satranç yüklenemedi; bağlantını kontrol et.'); return lobiCiz(); } }
    oyunKanalKapat();
    try { kanalOyun = C.sb.channel('oyun-' + g.id).on('broadcast', { event: 'h' }, () => oyunYenile()).subscribe(); } catch (e) {}
    oyunCiz(); oyunZamanla(); window.scrollTo(0, 0);
  }
  function oyunZamanla() { clearTimeout(oyunZ); oyunZ = setTimeout(async () => { if (ekran !== 'oyun') return; if (!document.hidden && oyun && oyun.durum === 'suruyor') await oyunYenile(); oyunZamanla(); }, oyun && oyun.sira === oyun.ben ? 15000 : 5000); }
  async function oyunYenile() { if (!oyun || ekran !== 'oyun' || mesgul) return; const r = await rpc('umal_oyun_al', { p_id: oyun.id }); if (!r.ok || ekran !== 'oyun' || !oyun || r.oyun.id !== oyun.id) return;
    const deg = r.oyun.hamle !== oyun.hamle || r.oyun.durum !== oyun.durum; const yeniIfade = r.oyun.ifade && r.oyun.ifade.t !== sonIfade && r.oyun.ifade.no !== oyun.ben;
    oyun = r.oyun; if (deg) { secili = null; oyunCiz(); } if (yeniIfade) { sonIfade = r.oyun.ifade.t; balon('rakip', IFADE[r.oyun.ifade.i]); } }
  function balon(kim, metin) { const e = kok.querySelector(kim === 'ben' ? '#oyBen' : '#oyRakip'); if (!e) return; const o = e.querySelector('.oy-balon'); if (o) o.remove(); const b = document.createElement('span'); b.className = 'oy-balon'; b.textContent = metin; e.appendChild(b); setTimeout(() => b.remove(), 4100); }
  function oyuncuSatir(kim) {
    const g = oyun, ben = kim === 'ben', r = g.rakip || { ad: '?', no: '' }, P = ((durum || {}).puan || {})[g.tur];
    const benBeyaz = g.beyaz === g.ben, renk = g.tur === 'satranc' ? ((ben ? benBeyaz : !benBeyaz) ? 'beyaz' : 'siyah') : g.tur === 'xox' ? ((ben ? benBeyaz : !benBeyaz) ? 'X' : 'O') : '', siraBu = g.durum === 'suruyor' && (ben ? g.sira === g.ben : g.sira !== g.ben);
    const haz = g.tur === 'mangala' ? (() => { const k = g.durumj.k || [], A = benBeyaz; return ((ben ? A : !A) ? k[6] : k[13]) + ' taş'; })() : '';
    const dts = g.tur === 'dama' ? damaSay(damaB(), (ben ? benBeyaz : !benBeyaz) ? 'w' : 'b') + ' taş' : '';
    return `<div class="oy-oyuncu" id="${ben ? 'oyBen' : 'oyRakip'}"><span class="oy-av" style="background:${ben ? 'var(--neon,#22e8ff);color:#06202a' : avRenk(r.no)}">${esc(bas(ben ? ((durum || {}).ben || {}).ad || 'Sen' : r.ad))}</span><span><b>${ben ? 'Sen' : esc(r.ad)}</b><small>${ben ? esc(((durum || {}).ben || {}).sinif || '') + (P ? ' · ' + P.puan : '') : esc(r.sinif || '') + (g.rakip_puan ? ' · ' + g.rakip_puan : '')}${haz ? ' · hazine ' + haz : ''}${dts ? ' · ' + dts : ''}</small></span>${renk || siraBu ? `<span class="oy-renk ${siraBu ? 'sira' : ''}">${renk || 'sırada'}</span>` : ''}</div>`;
  }
  function sonucYazi() { const g = oyun; if (g.tur === 'hikaye' && g.sonuc === 'hikaye') return 'Hikâye tamamlandı'; if (g.kazanan === 'berabere') return 'Berabere bitti' + (g.sonuc === 'pat' ? ' (pat)' : ''); const k = g.kazanan === g.ben;
    const n = { mat: k ? 'Şah mat! Kazandın' : 'Şah mat. Kaybettin', teslim: k ? 'Rakibin teslim oldu. Kazandın' : 'Teslim oldun', mangala: k ? 'Kazandın' : 'Kaybettin', tavla: k ? 'Kazandın' : 'Kaybettin', mars: k ? 'Mars ettin. Kazandın' : 'Mars oldun. Kaybettin', xox: k ? 'Maçı kazandın' : 'Maçı kaybettin', dama: k ? 'Kazandın' : 'Kaybettin', ikili: k ? 'Daha kısa sürede bitirdin. Kazandın' : 'Rakibin daha kısa sürede bitirdi', hikaye: 'Hikâye tamamlandı' }[g.sonuc] || (k ? 'Kazandın' : 'Kaybettin'); return n; }
  function oyunCiz() {
    const g = oyun; if (!g) return; const benim = g.durum === 'suruyor' && g.sira === g.ben;
    let tahta = '', durumYazi = '';
    const T = g.tur === 'satranc' ? satrancCiz() : g.tur === 'xox' ? xoCiz() : g.tur === 'dama' ? damaCiz() : g.tur === 'tavla' ? tavlaCiz() : g.tur === 'ikili' ? ikiliCiz() : g.tur === 'hikaye' ? hkCiz() : mangalaCiz(); tahta = T.h; durumYazi = T.d;
    const bitti = g.durum === 'bitti';
    kok.innerHTML = `<div class="oy">${GB('lobi', 'oy-geri')}${oyuncuSatir('rakip')}${tahta}${oyuncuSatir('ben')}
      ${bitti || durumYazi ? `<div class="oy-durum ${bitti ? 'son' : benim ? 'sen' : ''}">${bitti ? esc(sonucYazi()) : esc(durumYazi)}</div>` : ''}
      <div class="oy-cip">${IFADE.map((t, i) => `<button data-ifade="${i}">${t}</button>`).join('')}</div>
      <div class="oy-alt-dug">${bitti && g.tur === 'satranc' ? '<button class="oy-kucuk-btn oy-evet" data-x="sanaliz">Analiz et</button>' : ''}${bitti ? `<button class="oy-kucuk-btn oy-evet" data-x="rovans">${g.tur === 'hikaye' ? 'Yeni hikâye iste' : 'Rövanş iste'}</button>` : '<button class="oy-kucuk-btn oy-hayir" data-x="teslim" style="color:#ff8a8a!important;border-color:rgba(255,59,78,.4)!important">Teslim ol</button>'}<button class="oy-kucuk-btn oy-hayir" data-x="engelle" style="margin-left:auto">Engelle</button></div>
      ${g.tur === 'mangala' ? '<div class="oy-kart oy-kural" style="margin-top:14px"><b style="color:#fff">Kurallar</b><br>Kendi tarafındaki bir kuyuya dokun. İlk taş aynı kuyuya bırakılır, kalanlar saatin tersi yönde birer birer dağıtılır (kuyuda tek taş varsa yandaki kuyuya geçer). Son taş hazinene düşerse bir daha oynarsın. Son taş rakibin kuyusundaki taşları çift yaparsa hepsini alırsın. Son taş kendi boş kuyuna düşerse karşısındaki taşlarla birlikte alırsın. Kuyuları ilk boşalan, rakibin kuyularında kalan taşları da alır. Hazinesinde çok taş olan kazanır.</div>' : ''}
      ${g.tur === 'xox' ? '<div class="oy-kart oy-kural" style="margin-top:14px"><b style="color:#fff">Kurallar</b><br>Sırayla boş bir kareye işaretini koyarsın. Yan yana, alt alta ya da çapraz üç işaret yapan turu alır. İki turu ilk alan maçı kazanır. Her turu sırayla öteki oyuncu başlatır; en çok 5 tur oynanır.</div>' : ''}
      ${g.tur === 'tavla' ? '<div class="oy-kart oy-kural" style="margin-top:14px"><b style="color:#fff">Kurallar</b><br>Sıran gelince Zar at dersin; zar sunucuda atılır. Taşına, sonra gideceği yere dokunursun. Zarların hepsini kullanman gerekir; tek zar oynayabiliyorsan büyüğünü oynarsın. Tek taşlı hane kırılır, kırık taş önce oyuna girer. Bütün taşların evine girince toplamaya başlarsın. Önce 15 taşını toplayan kazanır; rakip hiç toplamadıysa mars olur.</div>' : ''}
      ${g.tur === 'ikili' ? '<div class="oy-kart oy-kural" style="margin-top:14px"><b style="color:#fff">Kurallar</b><br>Mavi ve sarı karakteri sırayla yönetirsin; ikisi de kendi renginin kapısına varınca bölüm biter. Sarı düğmede bir karakter beklerken kırmızı kapı açık kalır. Mor kapıya değince gelen soruyu doğru cevaplarsan kapı açılır. Dikene değen karakter başa döner. İkiniz de aynı bölümü oynarsınız; daha kısa sürede bitiren kazanır.</div>' : ''}
      ${g.tur === 'dama' ? '<div class="oy-kart oy-kural" style="margin-top:14px"><b style="color:#fff">Kurallar (Türk daması)</b><br>Taşlar ileri ya da yana bir kare gider, geri gitmez. Karşı taşın üstünden atlayıp arkasındaki boş kareye geçerek alırsın; alma zorunludur ve en çok taş alan yol seçilir. Son sıraya varan taş dama olur; dama dört yöne istediği kadar gider. Rakibini hamle yapamaz hâle getiren kazanır.</div>' : ''}</div>`;
  }
  async function hamleGonder(durumj, son, sira, kazanan, sonuc) {
    if (mesgul) return; mesgul = true; const eski = oyun;
    oyun = Object.assign({}, oyun, { durumj, son, sira: kazanan ? null : sira, hamle: oyun.hamle + 1, durum: kazanan ? 'bitti' : 'suruyor', kazanan: kazanan || null, sonuc: sonuc || null }); secili = null; oyunCiz();
    const r = await rpc('umal_oyun_hamle', { p_id: eski.id, p_hamle: eski.hamle + 1, p_durumj: durumj, p_son: son, p_sira: sira, p_kazanan: kazanan || null, p_sonuc: sonuc || null });
    mesgul = false;
    if (!r.ok) { uyar(r.hata); if (r.oyun) oyun = r.oyun; else oyun = eski; oyunCiz(); return; }
    oyun = r.oyun; oyunCiz(); try { kanalOyun && kanalOyun.send({ type: 'broadcast', event: 'h', payload: {} }); } catch (e) {} durt(oyun.rakip && oyun.rakip.no); oyunZamanla();
  }

  // ---------------------------------------------------------------- satranç
  // 23 Aralık 2026: bilgisayara karşı oyun ve maç analizi ayrı dosyada (satranc-bot.js), yalnız istenince yüklenir; puan tablosunu etkilemez.
  const BOTDUG = '<div class="oy-kart"><b>Bilgisayara karşı</b><div class="soluk kucuk" style="margin:2px 0 10px">Puan tablosunu etkilemez</div><div class="oy-seg">' + [['kolay', 'Kolay'], ['orta', 'Orta'], ['zor', 'Zor']].map(([k, a]) => `<button data-sbot="${k}">${a}</button>`).join('') + '</div></div>';
  async function satrancEk(d) {
    if (mesgul) return; mesgul = true;
    try {
      if (!chessMod) chessMod = await import(new URL('/oyun/chess.js?v=1', location.href).href);
      if (!window.UmalSatrancBot) await new Promise((ok, red) => { const s = document.createElement('script'); s.src = new URL('/oyun/satranc-bot.js?v=202612232340', location.href).href; s.onload = ok; s.onerror = () => { s.remove(); red(); }; document.head.appendChild(s); });
    } catch (e) { mesgul = false; return uyar('Yüklenemedi; bağlantını kontrol et.'); }
    mesgul = false;
    const pgn = d.sbot ? null : ((oyun || {}).durumj || {}).pgn, benim = d.sbot || !oyun ? 'w' : oyun.beyaz === oyun.ben ? 'w' : 'b';
    clearTimeout(lobiZ); clearTimeout(oyunZ); oyunKanalKapat(); ekran = 'bot';
    window.UmalSatrancBot.ac({ kok, Chess: chessMod.Chess, TAS, GB, uyar, onayla: C.onayla, seviye: d.sbot || null, pgn, renk: benim,
      cik: () => { kok.onclick = tik; ekran = 'lobi'; oyun = null; lobiCiz(); lobiYukle(); lobiZamanla(); } });
  }
  function satranc() { const c = new chessMod.Chess(); const p = (oyun.durumj || {}).pgn; if (p) { try { c.loadPgn(p); } catch (e) {} } return c; }
  function satrancCiz() {
    const g = oyun, c = satranc(), renk = g.beyaz === g.ben ? 'w' : 'b', benim = g.durum === 'suruyor' && g.sira === g.ben && c.turn() === renk;
    const dosya = 'abcdefgh', satir = renk === 'w' ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8], sut = renk === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
    const hedef = new Map(); if (secili && benim) c.moves({ square: secili, verbose: true }).forEach(m => hedef.set(m.to, !!m.captured));
    let sah = ''; if (c.inCheck()) { const B = c.board(); B.forEach((r, i) => r.forEach((p, j) => { if (p && p.type === 'k' && p.color === c.turn()) sah = dosya[j] + (8 - i); })); }
    const son = g.son || {};
    let h = '<div class="oy-tahta" role="grid" aria-label="Satranç tahtası">';
    satir.forEach((rk, ri) => sut.forEach((fi, ci) => { const kare = dosya[fi] + rk, p = c.get(kare), koyu = (fi + rk) % 2 === 0;
      const cls = [koyu ? 'k' : 'a', p ? (p.color === 'w' ? 'w' : 'bl') : '', kare === secili ? 'sec' : '', hedef.has(kare) ? 'hed' + (hedef.get(kare) ? ' ye' : '') : '', (kare === son.f || kare === son.t) ? 'son' : '', kare === sah ? 'sah' : ''].filter(Boolean).join(' ');
      h += `<button class="${cls}" data-kare="${kare}" aria-label="${kare}${p ? ' ' + p.type : ''}">${p ? TAS[p.type] + '︎' : ''}${ci === 7 && ri === 7 ? '' : ''}</button>`; }));
    h += '</div>';
    let d = ''; if (g.durum === 'suruyor') d = benim ? (c.inCheck() ? 'Şah! Sıra sende' : secili ? 'Gideceği kareye dokun' : 'Sıra sende · oynatacağın taşa dokun') : (c.inCheck() ? 'Rakibe şah çektin · rakip düşünüyor' : 'Rakip düşünüyor…');
    return { h, d };
  }
  function kareTik(kare) {
    const g = oyun; if (!g || g.durum !== 'suruyor' || g.sira !== g.ben || mesgul) return; const c = satranc(), renk = g.beyaz === g.ben ? 'w' : 'b'; if (c.turn() !== renk) return;
    const p = c.get(kare);
    if (secili && secili !== kare) { const m = c.moves({ square: secili, verbose: true }).find(x => x.to === kare);
      if (m) { c.move({ from: secili, to: kare, promotion: 'q' });
        let kaz = null, sonuc = null; if (c.isCheckmate()) { kaz = g.ben; sonuc = 'mat'; } else if (c.isStalemate()) { kaz = 'berabere'; sonuc = 'pat'; } else if (c.isDraw() || c.isThreefoldRepetition() || c.isInsufficientMaterial()) { kaz = 'berabere'; sonuc = 'berabere'; }
        return hamleGonder({ pgn: c.pgn() }, { f: m.from, t: m.to }, g.rakip.no, kaz, sonuc); } }
    secili = p && p.color === renk && secili !== kare ? kare : null; oyunCiz();
  }

  // ---------------------------------------------------------------- mangala
  // Kuyular: 0–5 ilk oynayanın (A) kuyuları, 6 A'nın hazinesi, 7–12 B'nin kuyuları, 13 B'nin hazinesi. Saatin tersi yönde 0→13.
  function mangalaHamle(k0, i, A) {
    const k = k0.slice(), benH = A ? 6 : 13, rakH = A ? 13 : 6, benimMi = j => A ? j >= 0 && j <= 5 : j >= 7 && j <= 12, sonraki = p => { p = (p + 1) % 14; return p === rakH ? (p + 1) % 14 : p; };
    let n = k[i], pos = i; k[i] = 0;
    if (n === 1) { pos = sonraki(i); k[pos]++; } else { k[i] = 1; n--; while (n > 0) { pos = sonraki(pos); k[pos]++; n--; } }
    let ekstra = false;
    if (pos === benH) ekstra = true;
    else if (!benimMi(pos) && pos !== benH && k[pos] % 2 === 0) { k[benH] += k[pos]; k[pos] = 0; }
    else if (benimMi(pos) && k[pos] === 1 && k[12 - pos] > 0) { k[benH] += 1 + k[12 - pos]; k[pos] = 0; k[12 - pos] = 0; }
    const aBos = [0, 1, 2, 3, 4, 5].every(j => !k[j]), bBos = [7, 8, 9, 10, 11, 12].every(j => !k[j]); let bitti = false;
    if (aBos || bBos) { bitti = true; if (aBos) { for (let j = 7; j <= 12; j++) { k[6] += k[j]; k[j] = 0; } } else { for (let j = 0; j <= 5; j++) { k[13] += k[j]; k[j] = 0; } } }
    return { k, ekstra: ekstra && !bitti, bitti, son: pos };
  }
  function mangalaCiz() {
    const g = oyun, k = (g.durumj || {}).k || [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0], A = g.beyaz === g.ben, benim = g.durum === 'suruyor' && g.sira === g.ben;
    const benK = A ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12], rakK = A ? [7, 8, 9, 10, 11, 12] : [0, 1, 2, 3, 4, 5], benH = A ? 6 : 13, rakH = A ? 13 : 6, son = (g.son || {}).k;
    const kuyu = (j, kol, sat, oyn, haz) => `<button class="oy-kuyu ${haz ? 'haz' : ''} ${oyn ? 'oyn' : ''} ${son === j ? 'son' : ''}" style="grid-column:${kol};${sat ? 'grid-row:' + sat : ''}" ${oyn ? `data-kuyu="${j}"` : 'tabindex="-1"'} aria-label="${k[j]} taş">${'<s></s>'.repeat(Math.min(k[j], haz ? 24 : 12))}<u>${k[j]}</u></button>`;
    let h = '<div class="oy-mangala">' + kuyu(rakH, 1, '', false, true);
    rakK.forEach((j, x) => { h += kuyu(j, 7 - x, '1', false, false); });
    h += kuyu(benH, 8, '', false, true);
    benK.forEach((j, x) => { h += kuyu(j, x + 2, '2', benim && k[j] > 0, false); });
    h += '</div>';
    return { h, d: g.durum === 'suruyor' ? (benim ? 'Sıra sende · kendi kuyularından birine dokun' : 'Rakip düşünüyor…') : '' };
  }
  function kuyuTik(j) {
    const g = oyun; if (!g || g.durum !== 'suruyor' || g.sira !== g.ben || mesgul) return; const A = g.beyaz === g.ben, k = (g.durumj || {}).k; if (!k || !k[j]) return;
    if (A ? !(j >= 0 && j <= 5) : !(j >= 7 && j <= 12)) return;
    const r = mangalaHamle(k, j, A); let kaz = null; if (r.bitti) { const benH = A ? r.k[6] : r.k[13], rakH = A ? r.k[13] : r.k[6]; kaz = benH > rakH ? g.ben : benH < rakH ? g.rakip.no : 'berabere'; }
    hamleGonder({ k: r.k }, { k: j }, r.ekstra ? g.ben : g.rakip.no, kaz, kaz ? 'mangala' : null);
  }

  // ---------------------------------------------------------------- XOX (19 Aralık 2026)
  // durumj: c 9 kare ('' | 'x' | 'o'), t tur no, sk [X puanı, O puanı], bas turu başlatan ('x' | 'o'). X: ilk başlayan (beyaz) oyuncu.
  const XO_CIZ = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  function xoD() { const d = oyun.durumj || {}; return { c: Array.isArray(d.c) && d.c.length === 9 ? d.c.slice() : ['', '', '', '', '', '', '', '', ''], t: d.t || 1, sk: Array.isArray(d.sk) ? d.sk.slice() : [0, 0], bas: d.bas || 'x' }; }
  function xoKazanan(c) { for (const l of XO_CIZ) if (c[l[0]] && c[l[0]] === c[l[1]] && c[l[1]] === c[l[2]]) return { k: c[l[0]], l }; return c.every(Boolean) ? { k: '=' } : null; }
  const XO_SVG = { x: '<svg viewBox="0 0 40 40"><path d="M9 9l22 22M31 9L9 31" stroke="#22e8ff" stroke-width="5" stroke-linecap="round" fill="none"/></svg>', o: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="12" stroke="#ff5f6d" stroke-width="5" fill="none"/></svg>' };
  function xoCiz() {
    const g = oyun, D = xoD(), benX = g.beyaz === g.ben, benim = g.durum === 'suruyor' && g.sira === g.ben, son = g.son || {};
    const bs = benX ? D.sk[0] : D.sk[1], rs = benX ? D.sk[1] : D.sk[0];
    // tur biter bitmez yeni tur başlar; biten turun tahtası (kazanan çizgi sarı) bir kez 2,2 sn gösterilir, sonra yeni tura geçilir
    const anahtar = g.id + ':' + g.hamle, eskiGoster = D.c.every(x => !x) && Array.isArray(son.c) && xoCiz.gor !== anahtar;
    if (eskiGoster) { clearTimeout(xoCiz.z); xoCiz.z = setTimeout(() => { xoCiz.gor = anahtar; if (ekran === 'oyun' && oyun && oyun.id === g.id && oyun.hamle === g.hamle) oyunCiz(); }, 2200); }
    const goster = eskiGoster ? son.c : (g.durum === 'bitti' && Array.isArray(son.c) ? son.c : D.c), cz = (eskiGoster || g.durum === 'bitti') && son.l ? son.l : [];
    let h = `<div class="oy-tur">${g.durum === 'bitti' ? 'Maç bitti' : D.t + '. tur'} · Skor ${bs} – ${rs}</div><div class="oy-xo" role="grid" aria-label="XOX">`;
    goster.forEach((x, i) => { const oyn = benim && goster === D.c && !x; h += `<button class="${oyn ? 'oyn' : ''} ${cz.includes(i) ? 'cz' : ''}" ${oyn ? `data-xo="${i}"` : 'tabindex="-1"'} aria-label="${x || 'boş'}">${x ? XO_SVG[x] : ''}</button>`; });
    h += '</div>';
    let d = '';
    if (g.durum === 'suruyor') { const once = son.r ? (son.r === '=' ? 'Önceki tur berabere bitti. ' : (son.r === (benX ? 'x' : 'o') ? 'Önceki turu sen aldın. ' : 'Önceki turu rakibin aldı. ')) : '';
      d = once + (benim ? 'Sıra sende · boş bir kareye dokun' : 'Rakip düşünüyor…'); }
    return { h, d };
  }
  function xoTik(i) {
    const g = oyun; if (!g || g.durum !== 'suruyor' || g.sira !== g.ben || mesgul) return; const D = xoD(); if (D.c[i]) return;
    const benX = g.beyaz === g.ben, m = benX ? 'x' : 'o'; D.c[i] = m;
    const w = xoKazanan(D.c); if (!w) return hamleGonder(D, { i }, g.rakip.no, null, null);
    if (w.k === 'x') D.sk[0]++; else if (w.k === 'o') D.sk[1]++;
    const son = { i, r: w.k, c: D.c, l: w.l || null };
    const benS = benX ? D.sk[0] : D.sk[1], rakS = benX ? D.sk[1] : D.sk[0];
    if (benS >= 2 || rakS >= 2 || D.t >= 5) { const kaz = benS > rakS ? g.ben : benS < rakS ? g.rakip.no : 'berabere'; return hamleGonder(Object.assign(D, { c: D.c }), son, g.rakip.no, kaz, 'xox'); }
    const bas = D.bas === 'x' ? 'o' : 'x', sira = (bas === 'x') === benX ? g.ben : g.rakip.no;
    hamleGonder({ c: ['', '', '', '', '', '', '', '', ''], t: D.t + 1, sk: D.sk, bas }, son, sira, null, null);
  }

  // ---------------------------------------------------------------- Dama (Türk daması, 19 Aralık 2026; kurallar tahtadaki dama_* ile aynı)
  // durumj.b: 64 karakter, satır satır (0. satır üst): '.' boş, 'w' beyaz taş, 'b' siyah taş, 'W'/'B' dama. Beyaz (ilk başlayan) altta, yukarı gider.
  const DAMA_ILK = '........' + 'bbbbbbbb' + 'bbbbbbbb' + '........' + '........' + 'wwwwwwww' + 'wwwwwwww' + '........';
  function damaB() { const b = oyun && oyun.durumj && oyun.durumj.b; return typeof b === 'string' && b.length === 64 ? b.split('') : DAMA_ILK.split(''); }
  const damaSay = (b, r) => b.filter(x => x.toLowerCase() === r).length;
  const icte = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
  function damaAl(b, sq, tas, gel) {
    const renk = tas.toLowerCase(), dama = tas !== renk, kar = renk === 'w' ? 'b' : 'w', r = sq >> 3, c = sq & 7, sonuc = [];
    const yon = dama ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [[0, -1], [0, 1], [renk === 'w' ? -1 : 1, 0]];
    for (const [dr, dc] of yon) {
      if (gel && dr === -gel[0] && dc === -gel[1]) continue;   // 180 derece dönüş yok
      const ini = [];
      if (!dama) { const er = r + dr, ec = c + dc, tr = r + 2 * dr, tc = c + 2 * dc; if (icte(tr, tc) && b[er * 8 + ec].toLowerCase() === kar && b[tr * 8 + tc] === '.') ini.push([er * 8 + ec, tr * 8 + tc]); }
      else { let rr = r + dr, cc = c + dc; while (icte(rr, cc) && b[rr * 8 + cc] === '.') { rr += dr; cc += dc; }
        if (icte(rr, cc) && b[rr * 8 + cc].toLowerCase() === kar) { const e = rr * 8 + cc; rr += dr; cc += dc; while (icte(rr, cc) && b[rr * 8 + cc] === '.') { ini.push([e, rr * 8 + cc]); rr += dr; cc += dc; } } }
      for (const [e, t] of ini) {
        const nb = b.slice(); nb[sq] = '.'; nb[e] = '.'; nb[t] = tas;
        const devam = damaAl(nb, t, tas, [dr, dc]);
        if (devam.length) devam.forEach(([yol, al]) => sonuc.push([[t].concat(yol), [e].concat(al)])); else sonuc.push([[t], [e]]);
      }
    }
    return sonuc;
  }
  function damaYasal(b, renk) {
    let al = [];
    b.forEach((p, sq) => { if (p !== '.' && p.toLowerCase() === renk) damaAl(b, sq, p).forEach(([yol, a]) => al.push([sq, yol, a])); });
    if (al.length) { const mx = Math.max(...al.map(x => x[2].length)); return al.filter(x => x[2].length === mx); }
    const out = [], ileri = renk === 'w' ? -1 : 1;
    b.forEach((p, sq) => { if (p === '.' || p.toLowerCase() !== renk) return; const r = sq >> 3, c = sq & 7;
      if (p !== renk) { for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let rr = r + dr, cc = c + dc; while (icte(rr, cc) && b[rr * 8 + cc] === '.') { out.push([sq, [rr * 8 + cc], []]); rr += dr; cc += dc; } } }
      else for (const [dr, dc] of [[ileri, 0], [0, -1], [0, 1]]) { const rr = r + dr, cc = c + dc; if (icte(rr, cc) && b[rr * 8 + cc] === '.') out.push([sq, [rr * 8 + cc], []]); } });
    return out;
  }
  function damaUygula(b0, m) {
    const b = b0.slice(), [sq, yol, al] = m; let p = b[sq]; b[sq] = '.'; al.forEach(e => { b[e] = '.'; });
    const t = yol[yol.length - 1]; if (p === 'w' && t >> 3 === 0) p = 'W'; if (p === 'b' && t >> 3 === 7) p = 'B'; b[t] = p; return b;
  }
  function damaCiz() {
    const g = oyun, b = damaB(), renk = g.beyaz === g.ben ? 'w' : 'b', benim = g.durum === 'suruyor' && g.sira === g.ben, son = g.son || {};
    const L = benim ? damaYasal(b, renk) : [], zor = L.length && L[0][2].length ? new Set(L.map(m => m[0])) : null;
    const hedef = new Set(secili != null ? L.filter(m => m[0] === secili).map(m => m[1][m[1].length - 1]) : []);
    let h = '<div class="oy-dama" role="grid" aria-label="Dama tahtası">';
    for (let i = 0; i < 64; i++) { const sq = renk === 'w' ? i : 63 - i, p = b[sq], r = sq >> 3, c = sq & 7;
      const cls = [(r + c) % 2 ? 'k' : 'a', sq === secili ? 'sec' : '', hedef.has(sq) ? 'hed' : '', (sq === son.f || sq === son.t) ? 'son' : '', zor && zor.has(sq) && secili == null ? 'zor' : ''].filter(Boolean).join(' ');
      const tas = p === '.' ? '' : `<i class="${p.toLowerCase() === renk ? 'ben' : 'rak'} ${p !== p.toLowerCase() ? 'd' : ''}"></i>`;
      h += `<button class="${cls}" data-dm="${sq}" aria-label="${p === '.' ? 'boş' : p.toLowerCase() === renk ? 'senin taşın' : 'rakibin taşı'}">${tas}</button>`; }
    h += '</div>';
    let d = ''; if (g.durum === 'suruyor') d = benim ? (zor ? `Alma zorunlu (${L[0][2].length} taş) · taşa dokun` : secili != null ? 'Gideceği kareye dokun' : 'Sıra sende · oynatacağın taşa dokun') : 'Rakip düşünüyor…';
    return { h, d };
  }
  function damaTik(sq) {
    const g = oyun; if (!g || g.durum !== 'suruyor' || g.sira !== g.ben || mesgul) return; const b = damaB(), renk = g.beyaz === g.ben ? 'w' : 'b', L = damaYasal(b, renk);
    if (secili != null && secili !== sq) { const m = L.find(x => x[0] === secili && x[1][x[1].length - 1] === sq);
      if (m) { const nb = damaUygula(b, m), kar = renk === 'w' ? 'b' : 'w';
        let kaz = null; if (!damaYasal(nb, kar).length) kaz = g.ben;
        else { const bt = nb.filter(x => x !== '.'); if (bt.length === 2 && bt.every(x => x !== x.toLowerCase()) && bt[0].toLowerCase() !== bt[1].toLowerCase()) kaz = 'berabere'; }
        return hamleGonder({ b: nb.join('') }, { f: m[0], t: sq }, g.rakip.no, kaz, kaz ? 'dama' : null); } }
    secili = L.some(x => x[0] === sq) && secili !== sq ? sq : null; oyunCiz();
  }

  // ---------------------------------------------------------------- İkili Macera (19 Aralık 2026; tahtadaki İkili Macera'nın bölümleri ve fiziği)
  // Telefonda bir öğrenci iki karakteri sırayla yönetir. Düelloda iki oyuncu aynı bölümü kendi telefonunda oynar, kısa sürede bitiren kazanır.
  // durumj: { bolum, s: { okul no: saniye }, y: { okul no: yıldız } }. Sunucuya yalnız bölüm bitince bir istek gider.
  const IK_G = 40, IK_ZIP = 14.4, IK_HIZ = 5.5, IK_DUS = 20, IK_PW = 0.62, IK_PH = 0.86;
  function ikSeviye(duvar, oge, w = 28, h = 12) {
    const g = Array.from({ length: h }, () => Array(w).fill('.'));
    for (let x = 0; x < w; x++) { g[0][x] = '#'; g[h - 1][x] = '#'; } for (let y = 0; y < h; y++) { g[y][0] = '#'; g[y][w - 1] = '#'; }
    duvar.forEach(([x, y, gw, gh]) => { for (let yy = y; yy < y + gh; yy++) for (let xx = x; xx < x + gw; xx++) g[yy][xx] = '#'; });
    Object.entries(oge).forEach(([c, L]) => L.forEach(([x, y]) => { g[y][x] = c; }));
    return g.map(r => r.join(''));
  }
  const ikKolon = (x, y0 = 1, y1 = 10) => Array.from({ length: y1 - y0 + 1 }, (_, i) => [x, y0 + i]);
  const IK_BOLUM = [
    ['Isınma', ikSeviye([[6, 9, 3, 1], [15, 9, 3, 1], [21, 8, 4, 1]], { A: [[2, 10]], B: [[25, 10]], a: [[23, 10]], b: [[3, 10]], '*': [[7, 8], [16, 8], [22, 7]] })],
    ['Dikenli yol', ikSeviye([[6, 9, 3, 1], [11, 7, 3, 1], [16, 9, 3, 1], [21, 7, 3, 1]], { A: [[2, 10]], B: [[25, 10]], a: [[22, 6]], b: [[7, 8]], '^': [[9, 10], [10, 10], [14, 10], [15, 10], [19, 10], [20, 10]], '*': [[12, 6], [17, 8], [23, 6]] })],
    ['Kapıyı aç', ikSeviye([[6, 9, 3, 1], [19, 9, 3, 1]], { A: [[2, 10]], B: [[25, 10]], a: [[24, 10]], b: [[4, 10]], P: [[11, 10], [16, 10]], G: ikKolon(13), '*': [[7, 8], [20, 8], [10, 10]] })],
    ['Soru kapıları', ikSeviye([[4, 9, 3, 1], [21, 9, 3, 1]], { A: [[2, 10]], B: [[25, 10]], a: [[24, 10]], b: [[3, 10]], Q: ikKolon(9).concat(ikKolon(18)), '*': [[5, 8], [22, 8], [13, 10]] })],
    ['Birlikte', ikSeviye([[4, 9, 3, 1], [9, 7, 3, 1], [16, 9, 3, 1], [22, 7, 3, 1]], { A: [[2, 10]], B: [[25, 10]], a: [[24, 6]], b: [[5, 8]], P: [[8, 10], [14, 10]], G: ikKolon(12), Q: ikKolon(20), '^': [[10, 10], [11, 10], [17, 10]], '*': [[4, 8], [10, 6], [17, 8]] })],
    // 24 Aralık 2026 (Ahmet): 10 yeni bölüm (tahtadakiyle aynı)
    ['Merdiven', ikSeviye([[4, 9, 3, 1], [8, 7, 3, 1], [12, 5, 4, 1], [17, 7, 3, 1], [21, 9, 3, 1]], { A: [[2, 10]], B: [[25, 10]], a: [[15, 4]], b: [[12, 4]], '^': [[9, 10], [10, 10], [13, 10], [14, 10], [17, 10], [18, 10]], '*': [[5, 8], [9, 6], [18, 6], [22, 8]] })],
    ['Çukurlar', ikSeviye([[1, 9, 6, 2], [9, 9, 4, 2], [15, 9, 4, 2], [21, 9, 6, 2]], { A: [[2, 8]], B: [[25, 8]], a: [[23, 8]], b: [[4, 8]], '^': [[7, 10], [8, 10], [13, 10], [14, 10], [19, 10], [20, 10]], '*': [[8, 6], [13, 6], [19, 6]] })],
    ['İki kat', ikSeviye([[5, 6, 22, 1], [3, 9, 2, 1], [1, 8, 2, 1]], { A: [[25, 5]], B: [[25, 10]], a: [[23, 10]], b: [[22, 5]], '^': [[10, 5], [11, 5], [16, 5], [17, 5], [9, 10], [10, 10], [15, 10], [16, 10]], '*': [[13, 4], [13, 9], [1, 7]] })],
    ['Nöbetleşe', ikSeviye([[3, 9, 3, 1], [6, 7, 2, 1], [20, 7, 2, 1], [22, 9, 3, 1]], { A: [[2, 10]], B: [[25, 10]], a: [[24, 8]], b: [[3, 8]], P: [[7, 6], [12, 10], [15, 10], [20, 6]], G: ikKolon(10).concat(ikKolon(17)), '^': [[13, 10], [14, 10]], '*': [[5, 8], [22, 8], [13, 8]] })],
    ['Soru köprüsü', ikSeviye([[4, 9, 2, 1], [10, 9, 2, 1], [13, 7, 2, 1], [16, 9, 2, 1], [22, 9, 2, 1]], { A: [[2, 10]], B: [[25, 10]], a: [[24, 10]], b: [[3, 10]], Q: ikKolon(8).concat(ikKolon(19)), '^': [[12, 10], [13, 10], [14, 10], [15, 10]], '*': [[4, 8], [13, 6], [23, 8]] })],
    ['Duvarın üstü', ikSeviye([[13, 6, 2, 5], [4, 9, 3, 1], [8, 7, 3, 1], [17, 7, 3, 1], [21, 9, 3, 1]], { A: [[1, 10]], B: [[26, 10]], a: [[24, 10]], b: [[3, 10]], P: [[11, 10], [16, 10]], G: ikKolon(13, 1, 5).concat(ikKolon(14, 1, 5)), '^': [[8, 10], [19, 10]], '*': [[5, 8], [9, 6], [18, 6], [22, 8]] })],
    ['Kule', ikSeviye([[13, 3, 2, 8], [4, 9, 3, 1], [8, 7, 3, 1], [4, 5, 3, 1], [8, 3, 3, 1], [21, 9, 3, 1], [17, 7, 3, 1], [21, 5, 3, 1], [17, 3, 3, 1]], { A: [[2, 10]], B: [[25, 10]], a: [[19, 2]], b: [[8, 2]], '^': [[8, 10], [9, 10], [18, 10], [19, 10]], '*': [[5, 4], [22, 4], [13, 2]] })],
    ['Tüneller', ikSeviye([[7, 7, 5, 3], [16, 7, 5, 3], [4, 9, 2, 1], [13, 9, 2, 1], [22, 9, 2, 1]], { A: [[1, 10]], B: [[26, 10]], a: [[25, 10]], b: [[2, 10]], P: [[4, 10], [13, 10], [23, 10]], G: [[9, 10], [18, 10]], Q: ikKolon(9, 1, 6).concat(ikKolon(18, 1, 6)), '*': [[7, 6], [20, 6], [14, 8]] })],
    ['Uzun atlayış', ikSeviye([[5, 9, 2, 1], [9, 7, 2, 1], [13, 6, 2, 1], [17, 7, 2, 1], [21, 9, 2, 1]], { A: [[2, 10]], B: [[25, 10]], a: [[24, 10]], b: [[3, 10]], '^': Array.from({ length: 14 }, (_, i) => [7 + i, 10]), '*': [[9, 6], [13, 5], [18, 6]] })],
    ['Büyük final', ikSeviye([[6, 6, 16, 1], [4, 9, 2, 1], [2, 7, 2, 1], [22, 9, 2, 1], [24, 7, 2, 1]], { A: [[2, 10]], B: [[25, 10]], a: [[20, 5]], b: [[7, 5]], P: [[8, 10], [12, 10], [12, 5]], G: ikKolon(10, 1, 5).concat(ikKolon(10, 7, 10)), Q: ikKolon(18, 1, 5).concat(ikKolon(18, 7, 10)), '^': [[14, 10], [15, 10], [14, 5], [15, 5]], '*': [[3, 6], [24, 6], [16, 10], [8, 4]] })]];
  const IK_DUELLO = 5;   // düello bölümü ilk 5'ten seçilir: süren düelloların bölümü değişmesin
  function ikDunya(no) {
    const z = IK_BOLUM[no][1].map(r => r.split('')), h = z.length, w = z[0].length, P = [];
    for (const c of 'AB') for (let y = 0; y < h; y++) { const x = z[y].indexOf(c); if (x >= 0) { z[y][x] = '.'; P.push({ bx: x + (1 - IK_PW) / 2, by: y + 1 - IK_PH, x: x + (1 - IK_PW) / 2, y: y + 1 - IK_PH, vy: 0, yerde: false, kapida: false }); break; } }
    return { no, z, w, h, P, acik: { G: false }, sAcik: new Set(), soruBekle: null, soruSogu: 0, yildiz: 0, yTop: IK_BOLUM[no][1].join('').split('*').length - 1, sure: 0, bitti: false };
  }
  const ikHucre = (d, x, y) => (x < 0 || y < 0 || x >= d.w || y >= d.h) ? '#' : d.z[y][x];
  function ikDolu(d, x, y) { const c = ikHucre(d, x, y); return c === '#' || (c === 'G' && !d.acik.G) || (c === 'Q' && !d.sAcik.has(x)); }
  function ikCarp(d, p) { const e = 1e-6, x0 = p.x, y0 = p.y, x1 = p.x + IK_PW, y1 = p.y + IK_PH;
    for (let cy = Math.floor(y0 + e); cy <= Math.floor(y1 - e); cy++) for (let cx = Math.floor(x0 + e); cx <= Math.floor(x1 - e); cx++) if (ikDolu(d, cx, cy)) return true; return false; }
  function ikHareket(d, p, yon, zipla, dt) {
    const vx = yon * IK_HIZ; if (zipla && p.yerde) p.vy = -IK_ZIP; p.vy = Math.min(IK_DUS, p.vy + IK_G * dt);
    const dx = vx * dt; let n = Math.max(1, Math.floor(Math.abs(dx) / 0.2) + 1);
    for (let i = 0; i < n; i++) { p.x += dx / n; if (ikCarp(d, p)) { p.x = dx > 0 ? Math.floor(p.x + IK_PW) - IK_PW - 1e-4 : Math.floor(p.x) + 1 + 1e-4; break; } }
    const dy = p.vy * dt; n = Math.max(1, Math.floor(Math.abs(dy) / 0.2) + 1); p.yerde = false;
    for (let i = 0; i < n; i++) { p.y += dy / n; if (ikCarp(d, p)) { if (dy > 0) { p.y = Math.floor(p.y + IK_PH) - IK_PH - 1e-4; p.yerde = true; } else p.y = Math.floor(p.y) + 1 + 1e-4; p.vy = 0; break; } }
  }
  const ikKes = (p, x, y, gw, gh, pay = 0) => p.x < x + gw - pay && p.x + IK_PW > x + pay && p.y < y + gh && p.y + IK_PH > y;
  function ikAdim(d, girdi, dt) {
    if (d.bitti || d.soruBekle != null) return; d.sure += dt; d.soruSogu = Math.max(0, d.soruSogu - dt);
    d.P.forEach((p, i) => { ikHareket(d, p, girdi[i][0], girdi[i][1], dt);
      for (let cy = Math.max(0, Math.floor(p.y)); cy < Math.min(d.h, Math.floor(p.y + IK_PH) + 1); cy++) for (let cx = Math.max(0, Math.floor(p.x)); cx < Math.min(d.w, Math.floor(p.x + IK_PW) + 1); cx++)
        if (d.z[cy][cx] === '^' && ikKes(p, cx, cy + 0.55, 1, 0.45, 0.12)) { p.x = p.bx; p.y = p.by; p.vy = 0; } });
    let bas = false; for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) if (d.z[y][x] === 'P' && d.P.some(p => ikKes(p, x, y + 0.7, 1, 0.3))) bas = true;
    if (bas) d.acik.G = true; else if (d.acik.G) { let ic = false; for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) if (d.z[y][x] === 'G' && d.P.some(p => ikKes(p, x, y, 1, 1))) ic = true; if (!ic) d.acik.G = false; }
    for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) if (d.z[y][x] === '*' && d.P.some(p => ikKes(p, x + 0.15, y + 0.15, 0.7, 0.7))) { d.z[y][x] = '.'; d.yildiz++; }
    d.P.forEach((p, i) => { const k = 'ab'[i]; p.kapida = false;
      for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) if (d.z[y][x] === k && ikKes(p, x + 0.1, y - 1, 0.8, 2)) p.kapida = true;
      for (let cy = Math.max(0, Math.floor(p.y)); cy < Math.min(d.h, Math.floor(p.y + IK_PH) + 1); cy++) for (let cx = Math.max(0, Math.floor(p.x - 0.12)); cx < Math.min(d.w, Math.floor(p.x + IK_PW + 0.12) + 1); cx++)
        if (d.z[cy][cx] === 'Q' && !d.sAcik.has(cx) && p.x - 0.12 < cx + 1 && p.x + IK_PW + 0.12 > cx && d.soruBekle == null && d.soruSogu <= 0) d.soruBekle = cx; });
    if (d.P.every(p => p.kapida)) d.bitti = true;
  }
  const ikSure = s => { s = Math.max(0, Math.round(s * 10) / 10); return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}.${Math.round((s % 1) * 10)}`; };
  const IK_OK = { sol: '<svg viewBox="0 0 24 24"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>', sag: '<svg viewBox="0 0 24 24"><path d="M9.5 5.5 16 12l-6.5 6.5"/></svg>', ust: '<svg viewBox="0 0 24 24"><path d="M5.5 14.5 12 8l6.5 6.5"/></svg>' };
  const IK = { d: null, af: 0, aktif: 0, yon: 0, zip: false, son: 0, birik: 0, bitince: null, soru: null, kilit: 0, ilk: '' };
  function ikOyna(no, bitince, ust) {
    ikDur(); IK.yeniden = () => ikOyna(no, bitince, ust); IK.d = ikDunya(no); IK.aktif = 0; IK.yon = 0; IK.zip = false; IK.bitince = bitince; IK.soru = null; IK.onceki = ekran; ekran = 'ikili';
    kok.innerHTML = `<div class="oy oy-ik">${ust || ''}<div class="oy-ik-bas"><span>Bölüm ${no + 1} · ${esc(IK_BOLUM[no][0])}</span><b id="ikSaat">0:00.0 · yıldız 0/${IK.d.yTop}</b></div>
      <div class="oy-ik-alan"><canvas id="ikCv"></canvas><div class="oy-ik-soru" id="ikSoru" hidden></div></div>
      <div class="oy-ik-not" id="ikNot">${no === 2 || no === 4 ? 'Bir karakter sarı düğmede beklerken kırmızı kapı açık kalır.' : no === 3 ? 'Mor kapıya değince bir soru gelir; doğru cevap kapıyı açar.' : 'İki karakter de kendi renginin kapısına varınca bölüm biter.'}</div>
      <div class="oy-ik-kar"><button data-ikk="0" class="s">Mavi karakter</button><button data-ikk="1">Sarı karakter</button></div>
      <div class="oy-ik-tus"><button data-iky="-1" aria-label="Sola yürü">${IK_OK.sol}</button><button data-iky="0" aria-label="Dur"><i></i></button><button data-iky="1" aria-label="Sağa yürü">${IK_OK.sag}</button><span></span><button data-ikz aria-label="Zıpla">${IK_OK.ust}</button></div>
      <div class="oy-alt-dug"><button class="oy-kucuk-btn oy-hayir" data-x="ikbastan">Baştan başla</button><button class="oy-kucuk-btn oy-hayir" data-x="ikcik" style="margin-left:auto">Vazgeç</button></div></div>`;
    document.addEventListener('keydown', ikTus); document.addEventListener('keyup', ikTus);
    IK.son = performance.now(); IK.birik = 0; IK.af = requestAnimationFrame(ikKare);
  }
  function ikDur() { cancelAnimationFrame(IK.af); IK.af = 0; document.removeEventListener('keydown', ikTus); document.removeEventListener('keyup', ikTus); }
  function ikTus(e) { if (ekran !== 'ikili' || !IK.d) return; const b = e.type === 'keydown';
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); IK.yon = b ? (e.key === 'ArrowLeft' ? -1 : 1) : 0; }
    else if ((e.key === 'ArrowUp' || e.key === ' ') && b) { e.preventDefault(); IK.zip = true; } else if (e.key === 'Tab' && b) { e.preventDefault(); ikSec(1 - IK.aktif); } }
  function ikSec(i) { IK.aktif = i; IK.yon = 0; kok.querySelectorAll('[data-ikk]').forEach(x => x.classList.toggle('s', +x.dataset.ikk === i)); }
  function ikKare(t) {
    if (ekran !== 'ikili' || !IK.d) return; const d = IK.d; IK.birik = Math.min(0.25, IK.birik + (t - IK.son) / 1000); IK.son = t;
    while (IK.birik >= 1 / 60) { const g = [[0, false], [0, false]]; g[IK.aktif] = [IK.yon, IK.zip]; IK.zip = false; ikAdim(d, g, 1 / 60); IK.birik -= 1 / 60; if (d.soruBekle != null || d.bitti) break; }
    ikCiz(); const s = kok.querySelector('#ikSaat'); if (s) s.textContent = `${ikSure(d.sure)} · yıldız ${d.yildiz}/${d.yTop}`;
    if (d.soruBekle != null && !IK.soru) ikSoruAl();
    if (d.bitti) { ikDur(); const f = IK.bitince; IK.bitince = null; if (f) f(Math.round(d.sure * 10) / 10, d.yildiz); return; }
    IK.af = requestAnimationFrame(ikKare);
  }
  function ikCiz() {
    const cv = kok.querySelector('#ikCv'), d = IK.d; if (!cv || !d) return; const W = cv.clientWidth || 340, k = W / d.w, H = Math.round(k * d.h), dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.height = H + 'px'; }
    const c = cv.getContext && cv.getContext('2d'); if (!c) return; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#0f1a2c'; c.fillRect(0, 0, W, H);
    for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) { const z = d.z[y][x], X = x * k, Y = y * k;
      if (z === '#') { c.fillStyle = y === d.h - 1 || y === 0 ? '#1d3356' : '#2a4468'; c.fillRect(X, Y, k + .5, k + .5); }
      else if (z === '^') { c.fillStyle = '#ff5f6d'; c.beginPath(); c.moveTo(X + 1, Y + k); c.lineTo(X + k / 2, Y + k * 0.45); c.lineTo(X + k - 1, Y + k); c.fill(); }
      else if (z === 'P') { c.fillStyle = '#ffd43b'; c.fillRect(X + 1, Y + k * 0.68, k - 2, k * 0.32); }
      else if (z === 'G') { c.fillStyle = d.acik.G ? '#ff5f6d22' : '#ff5f6d'; c.fillRect(X + k * 0.15, Y, k * 0.7, k + .5); }
      else if (z === 'Q') { if (!d.sAcik.has(x)) { c.fillStyle = '#a35cff'; c.fillRect(X + k * 0.15, Y, k * 0.7, k + .5); if (y === 6) { c.fillStyle = '#fff'; c.font = `800 ${Math.round(k * 0.8)}px system-ui`; c.textAlign = 'center'; c.fillText('?', X + k / 2, Y + k * 0.8); } } }
      else if (z === '*') { c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(X + k / 2, Y + k / 2, k * 0.3, 0, 7); c.fill(); }
      else if (z === 'a' || z === 'b') { c.strokeStyle = z === 'a' ? '#22e8ff' : '#ffcc33'; c.lineWidth = 2; c.strokeRect(X + k * 0.1, Y - k + 1, k * 0.8, k * 2 - 2); } }
    d.P.forEach((p, i) => { c.fillStyle = i ? '#ffcc33' : '#22e8ff'; const X = p.x * k, Y = p.y * k, w = IK_PW * k, h = IK_PH * k; c.beginPath(); (c.roundRect ? c.roundRect(X, Y, w, h, k * 0.18) : c.rect(X, Y, w, h)); c.fill();
      if (i === IK.aktif && !d.bitti) { c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(X + w / 2 - k * 0.22, Y - k * 0.42); c.lineTo(X + w / 2 + k * 0.22, Y - k * 0.42); c.lineTo(X + w / 2, Y - k * 0.14); c.fill(); } });
  }
  async function ikSoruAl() {
    IK.soru = { yukleniyor: true }; const a = kok.querySelector('#ikSoru'); if (a) { a.hidden = false; a.innerHTML = '<b>Soru geliyor…</b>'; }
    const r = await rpc('umal_ikili_soru', {}); if (ekran !== 'ikili' || !IK.d) return;
    if (!r.ok) { IK.d.sAcik.add(IK.d.soruBekle); IK.d.soruBekle = null; IK.soru = null; if (a) a.hidden = true; IK.son = performance.now(); IK.af = IK.af || requestAnimationFrame(ikKare); return; }
    IK.soru = r; IK.kilit = Date.now() + 400;
    if (a) a.innerHTML = `<small>${esc(r.brans || '')}</small><b>${esc(r.metin)}</b>${r.siklar.map((s, i) => `<button data-iks="${i}"><i>${'ABCD'[i]}</i>${esc(s)}</button>`).join('')}`;
  }
  function ikCevap(i) {
    const d = IK.d, q = IK.soru; if (!d || !q || q.yukleniyor || Date.now() < IK.kilit) return; const a = kok.querySelector('#ikSoru'), n = kok.querySelector('#ikNot');
    if (i === q.dogru) { d.sAcik.add(d.soruBekle); if (n) n.textContent = 'Doğru. Kapı açıldı.'; } else { d.soruSogu = 2.5; if (n) n.textContent = 'Yanlış. Biraz bekleyip kapıya yeniden değin, yeni soru gelir.'; }
    d.soruBekle = null; IK.soru = null; if (a) a.hidden = true; IK.son = performance.now(); if (!IK.af) IK.af = requestAnimationFrame(ikKare);
  }
  // tek başına: bölüm listesi, en iyi süreler bu telefonda
  const ikRekor = () => { try { return JSON.parse(localStorage.getItem('umalIkiliRekor') || '{}'); } catch (e) { return {}; } };
  function ikTekCiz() {
    ekran = 'iktek'; const R = ikRekor();
    kok.innerHTML = `<div class="oy">${GB('lobi', 'oy-geri')}<h2 style="margin:0 0 4px">Tek başına</h2><div class="oy-alt">İki karakteri sırayla yönet; ikisi de kendi kapısına varınca bölüm biter.</div>
      <div class="oy-kart">${IK_BOLUM.map(([ad], i) => `<button class="oy-mac" data-ikbolum="${i}"><span class="oy-av" style="background:#1d3356">${i + 1}</span><span><b>${esc(ad)}</b><small>${R[i] ? 'En iyi süren ' + ikSure(R[i]) : 'Henüz oynamadın'}</small></span><span class="oy-et oy-bek">Oyna</span></button>`).join('')}</div></div>`;
  }
  function ikTekOyna(i) {
    IK.mod = 'tek'; ikOyna(i, (sure, yildiz) => { const R = ikRekor(), yeni = !R[i] || sure < R[i]; if (yeni) { R[i] = sure; try { localStorage.setItem('umalIkiliRekor', JSON.stringify(R)); } catch (e) {} }
      kok.querySelector('#ikNot').textContent = `Bölüm bitti: ${ikSure(sure)} · yıldız ${yildiz}/${IK.d.yTop}${yeni ? ' · yeni rekorun' : ''}`;
      const ad = kok.querySelector('.oy-alt-dug'); if (ad) ad.innerHTML = `<button class="oy-kucuk-btn oy-evet" data-ikbolum="${i}">Yeniden oyna</button>${i < IK_BOLUM.length - 1 ? `<button class="oy-kucuk-btn oy-evet" data-ikbolum="${i + 1}">Sonraki bölüm</button>` : ''}<button class="oy-kucuk-btn oy-hayir" data-x="iktek" style="margin-left:auto">Bölümler</button>`; },
      GB('iktek', 'oy-geri'));
  }
  // düello ekranı
  const ikBolumNo = g => { const b = (g.durumj || {}).bolum; return Number.isInteger(b) && b >= 0 && b < IK_BOLUM.length ? b : [...String(g.id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7) % IK_DUELLO; };
  function ikiliCiz() {
    const g = oyun, D = g.durumj || {}, S_ = D.s || {}, Y = D.y || {}, b = ikBolumNo(g), ben = S_[g.ben], rak = g.rakip ? S_[g.rakip.no] : undefined, benim = g.durum === 'suruyor' && g.sira === g.ben;
    const sat = (ad, s, y) => `<div class="oy-ik-sk"><span>${esc(ad)}</span><b>${s != null ? ikSure(s) + ' · yıldız ' + (y || 0) : 'oynamadı'}</b></div>`;
    const h = `<div class="oy-kart"><b>Bölüm ${b + 1} · ${esc(IK_BOLUM[b][0])}</b><div class="soluk kucuk" style="margin:4px 0 10px">İkiniz de bu bölümü oynarsınız; daha kısa sürede bitiren kazanır.</div>${sat('Sen', ben, Y[g.ben])}${sat(g.rakip ? g.rakip.ad : 'Rakip', rak, g.rakip ? Y[g.rakip.no] : 0)}
      ${benim && ben == null ? '<button class="oy-btn ana" data-x="ikduello" style="margin:12px 0 0"><i>' + IK_OK.sag.replace('<svg', '<svg width="22" height="22" fill="none" stroke="#22e8ff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"') + '</i><span><b>Bölümü oyna</b><small>Süre ilk hareketle değil, açılınca başlar</small></span></button>' : ''}</div>`;
    return { h, d: g.durum === 'suruyor' ? (benim ? (ben == null ? 'Sıra sende · bölümü oyna' : '') : 'Rakibin oynaması bekleniyor') : '' };
  }
  function ikDuelloOyna() {
    const g = oyun; if (!g || g.durum !== 'suruyor' || g.sira !== g.ben || mesgul) return; const b = ikBolumNo(g), id = g.id; IK.mod = 'duello';
    ikOyna(b, (sure, yildiz) => {
      if (!oyun || oyun.id !== id) return; const D = Object.assign({ bolum: b, s: {}, y: {} }, oyun.durumj || {}); D.bolum = b; D.s = Object.assign({}, D.s, { [oyun.ben]: sure }); D.y = Object.assign({}, D.y, { [oyun.ben]: yildiz });
      const rs = oyun.rakip ? D.s[oyun.rakip.no] : undefined; ekran = 'oyun';
      let kaz = null; if (rs != null) kaz = sure < rs ? oyun.ben : sure > rs ? oyun.rakip.no : 'berabere';
      hamleGonder(D, { s: sure }, oyun.rakip.no, kaz, kaz ? 'ikili' : null);
    }, GB('ikcik', 'oy-geri'));
  }

  // ---------------------------------------------------------------- Hikâye Zinciri (19 Aralık 2026)
  // İki öğrenci sırayla hikâyeye cümle ekler; her sırada hazır 3 devam cümlesinden biri seçilir, serbest yazı yoktur.
  // durumj: { b: başlangıç no, c: [cümle no, …] }. Yalnız sıra numaraları saklanır; ekranda yalnız aşağıdaki listelerden cümle gösterilir.
  const HK_BAS = ['Sabah okula geldiğimizde sınıfın kapısının önünde garip bir kutu duruyordu.', 'Okulun bahçesindeki eski çınar ağacının gövdesinde daha önce hiç görmediğimiz bir kapı belirmişti.', 'Kütüphanede ödev ararken raftaki bir kitap kendi kendine açıldı.', 'Teneffüs zili çaldığında bütün saatler aynı anda durdu.', 'Matematik tahtasına birisi gizemli bir sayı yazmış ve altına imza atmamıştı.', 'Okul servisi bu sabah hiç tanımadığımız bir yoldan gitmeye başladı.', 'Atlas tahtada beklenmedik bir mesaj gösterdi: "Bugün hiçbir şey göründüğü gibi değil."', 'Laboratuvarın dolabında eski bir günlük bulduk ve ilk sayfasında adımız yazıyordu.', 'Spor salonunun ışıkları sönünce top kendi kendine zıplamaya başladı.', 'Sınıfın penceresinden bakınca okulun karşısında dün olmayan bir bina vardı.'];
  const HK_ORTA = ['Birbirimize baktık ve kimse ilk adımı atmaya cesaret edemedi.', 'Koridorun sonundan hafif bir müzik sesi geliyordu.', 'Arkadaşım cebinden küçük bir el feneri çıkardı.', 'Yerde, tozun içinde küçük ayak izleri vardı.', 'Birden pencereden içeri serin bir rüzgâr doldu.', 'Kutunun üstünde yalnızca tek bir kelime yazıyordu: "Bekle."', 'Saatlerin hepsi aynı anda geriye doğru işlemeye başladı.', 'Merdivenlerden aşağı inerken basamakların sayısının arttığını fark ettik.', 'Kapının arkasından tanıdık bir ses adımızı seslendi.', 'Haritanın köşesinde okulun eski bir çizimi duruyordu.', 'Işığa doğru yürüdük ve masada eski bir pusula bulduk.', 'Pusulanın iğnesi kuzeyi değil, kantini gösteriyordu.', 'Kantindeki görevli bize göz kırptı ve tek kelime etmedi.', 'Tahtadaki sayının bir şifre olduğunu anladık.', 'Şifreyi çözmek için sınıftaki herkes bir fikir söyledi.', 'Bir kuş pencereye kondu ve gagasında küçük bir anahtar vardı.', 'Anahtar, okul müzesindeki camlı dolabın kilidine uyuyordu.', 'Dolabın içinde yüz yıllık bir okul fotoğrafı vardı.', 'Fotoğraftaki öğrencilerden biri bize çok benziyordu.', 'O anda bütün ışıklar bir kez yanıp söndü.', 'Arkamızda biri öksürdü ama döndüğümüzde kimse yoktu.', 'Okulun çatısından garip bir ışık yükseliyordu.', 'Çatıya çıkan kapının kilidi kendiliğinden açıldı.', 'Yukarıda bizi gökyüzünü izleyen bir teleskop bekliyordu.', 'Teleskopla baktığımızda yıldızlar bir harf dizisi oluşturdu.', 'Harfleri yan yana koyunca bir okul şarkısının ilk dizesi çıktı.', 'Şarkıyı hep birlikte söyleyince yerdeki taş yerinden oynadı.', 'Taşın altında daracık bir tünel başlıyordu.', 'Tünelin duvarlarında eski öğrencilerin imzaları vardı.', 'İmzaların arasında öğretmenimizin adını da gördük.', 'Tünelin sonunda kocaman bir kütüphane açıldı önümüze.', 'Kitapların hepsi aynı anda fısıldamaya başladı.', 'Bir kitap rafından düştü ve tam bizim sınıfın sayfasında açıldı.', 'Sayfada yarın olacak bir olay anlatılıyordu.', 'Olayı değiştirmek için zamanımızın az olduğunu anladık.', 'Planımızı yapmak için bahçedeki banka oturduk.', 'Bahçedeki çınarın yaprakları rengârenk parlamaya başladı.', 'Bir yaprak elimize düştü ve üstünde bir ok çizilmişti.', 'Ok, spor salonunun arka kapısını gösteriyordu.', 'Salonda toplar havada asılı duruyordu.', 'Ortada eski bir sandık vardı ve üstünde sınıfımızın adı yazıyordu.', 'Sandığı açmak için iki kişinin aynı anda dokunması gerekiyordu.', 'Sandıktan küçük, parlak bir robot çıktı.', 'Robot "Size yardım etmek için geldim" dedi ve Atlas gibi gülümsedi.', 'Robotun ekranında okulun bütün koridorları görünüyordu.', 'Koridorlardan birinde kırmızı bir nokta yanıp sönüyordu.', 'Oraya koştuğumuzda nöbetçi öğretmen de bizimle geldi.', 'Öğretmen yıllar önce aynı şeyi yaşadığını söyledi.', 'Bize sırrı saklamamız için söz verdirdi.', 'Bir anda okulun bütün zilleri aynı anda çalmaya başladı.', 'Ziller susunca her şey sanki hiç olmamış gibi sessizleşti.', 'Ama cebimdeki anahtar hâlâ oradaydı.', 'Okul servisi tekrar geldi ve bu sefer şoför bizi tanıdı.', 'Yolda gördüğümüz tabelalarda okulun adı farklı yazıyordu.', 'Bir mağazanın vitrininde kendi yansımamız bize el salladı.', 'Hep birlikte gülmeye başladık ve korkumuz geçti.', 'Sınıf başkanımız bir plan defteri çıkardı ve her şeyi not etti.', 'Planın ilk adımı müdür odasına uğramaktı.', 'Müdür odasının kapısı yavaşça aralandı.', 'İçeriden parlak mavi bir ışık süzülüyordu.'];
  const HK_SON = ['O günden sonra her sabah okula biraz daha merakla geldik.', 'Sır bizim aramızda kaldı ama her teneffüste birbirimize göz kırptık.', 'Ertesi gün sınıfa girdiğimizde kutu ortadan kaybolmuştu.', 'Atlas tahtada yeni bir mesaj gösterdi: "Teşekkürler, yarın görüşürüz."', 'Ve o günden beri okulumuzun saatleri bir dakika ileri çalışıyor.', 'Hikâyemizi okulun gazetesine yazdık ama kimse inanmadı.', 'Zil son kez çaldı ve hepimiz gülümseyerek evlerimize dağıldık.', 'Anahtarı müzedeki dolaba geri koyduk; belki bir gün başkası bulur.', 'Robot sandığına döndü ve bize son kez el salladı.', 'O macera, sınıfımızın en güzel anısı olarak kaldı.', 'Akşam eve döndüğümde çantamda küçük bir not buldum: "Devamı yarın."', 'Ertesi sabah her şey normaldi; yalnız çınarın yaprakları hâlâ parlıyordu.'];
  const HK_N = 10;   // eklenen cümle sayısı (her oyuncu 5)
  const hkTohum = s => [...String(s)].reduce((a, c) => (a * 33 + c.charCodeAt(0)) >>> 0, 5381);
  function hkD() { const d = oyun.durumj || {}, c = Array.isArray(d.c) ? d.c.filter(x => Number.isInteger(x)) : [];
    return { b: Number.isInteger(d.b) && d.b >= 0 && d.b < HK_BAS.length ? d.b : hkTohum(oyun.id) % HK_BAS.length, c }; }
  const hkCumle = (c, i) => (i === HK_N - 1 ? HK_SON : HK_ORTA)[c] || '';
  function hkSecenek(D, tid) {
    const son = D.c.length === HK_N - 1, L = son ? HK_SON : HK_ORTA, kul = new Set(son ? [] : D.c); let t = hkTohum((tid || oyun.id) + ':' + D.c.length); const S_ = [];
    for (let n = 0; S_.length < 3 && n < 200; n++) { t = (t * 1103515245 + 12345) >>> 0; const i = t % L.length; if (!kul.has(i) && !S_.includes(i)) S_.push(i); }
    return S_;
  }
  let hkSecili = null;
  function hkCiz() {
    const g = oyun, D = hkD(), benim = g.durum === 'suruyor' && g.sira === g.ben, benA = g.beyaz === g.ben;
    const ad = i => ((i % 2 === 0) === benA) ? 'Sen' : (g.rakip ? g.rakip.ad : 'Arkadaşın');
    let h = `<div class="oy-tur">${D.c.length} / ${HK_N} cümle</div><div class="oy-hk"><div class="oy-hk-c bas"><small>Başlangıç</small>${esc(HK_BAS[D.b])}</div>`
      + D.c.map((c, i) => `<div class="oy-hk-c ${ad(i) === 'Sen' ? 'ben' : 'rak'}"><small>${esc(ad(i))}</small>${esc(hkCumle(c, i))}</div>`).join('') + '</div>';
    if (benim) { const S_ = hkSecenek(D), son = D.c.length === HK_N - 1; if (!S_.includes(hkSecili)) hkSecili = null;
      h += `<div class="oy-hk-bas">${son ? 'Son cümle sende · hikâyeyi bitir' : 'Sıra sende · bir devam seç'}</div>` + S_.map(i => `<button class="oy-hk-s ${hkSecili === i ? 's' : ''}" data-hk="${i}">${esc((son ? HK_SON : HK_ORTA)[i])}</button>`).join('')
        + `<button class="oy-btn ana" data-x="hkekle" ${hkSecili == null ? 'disabled style="opacity:.5"' : ''} style="justify-content:center;margin-top:4px"><span><b>Seçtiğimi ekle</b></span></button>`; }
    h += '<div class="soluk kucuk" style="text-align:center;margin-top:8px">Cümleler hazır listeden seçilir; serbest yazı yok.</div>';
    return { h, d: g.durum === 'suruyor' ? (benim ? '' : 'Arkadaşının cümlesi bekleniyor') : '' };
  }
  function hkEkle() {
    const g = oyun; if (!g || g.durum !== 'suruyor' || g.sira !== g.ben || mesgul || hkSecili == null) return; const D = hkD(); if (!hkSecenek(D).includes(hkSecili)) return;
    const c = D.c.concat([hkSecili]); hkSecili = null; const bitti = c.length >= HK_N;
    hamleGonder({ b: D.b, c }, { i: c.length - 1 }, g.rakip.no, bitti ? 'berabere' : null, bitti ? 'hikaye' : null);
  }

  // ---------------------------------------------------------------- Hikâye Zinciri grup odası (19 Aralık 2026; 3–4 kişi)
  // Sunucu: umal_hikaye_grup_ac / gir / al / basla / ekle. Yalnız cümle numarası gider (serbest yazı yok). Oda ekranı açıkken 3 sn'de bir okunur.
  const GR_RENK = ['#22e8ff', '#ffd43b', '#f472b6', '#3ef08a'];
  async function grListe() { const r = await rpc('umal_hikaye_grup_al', {}); if (r.ok) { GR.L = r.gruplar || []; if (ekran === 'lobi' && tur === 'hikaye') { const k = kok.querySelector('#oyGrListe'); if (k) k.innerHTML = grListeHtml(); } } }
  const grSiraBen = g => g.durum === 'oyun' && g.uyeler[g.sira] && g.uyeler[g.sira].no === g.ben;
  const grListeHtml = () => GR.L.filter(g => g.durum !== 'bekliyor' || g.acan).map(g => { const n = ((g.durumj || {}).c || []).length;
    const et = g.durum === 'bitti' ? '<span class="oy-et oy-kaz">Bitti</span>' : grSiraBen(g) ? '<span class="oy-et oy-sen">Sıra sende</span>' : g.durum === 'bekliyor' ? '<span class="oy-et">Oda açık</span>' : '';
    return `<button class="oy-mac" data-grup="${esc(g.id)}"><span class="oy-av" style="background:#1b2a44;color:#ffd43b">${g.uyeler.length}</span><span><b>${esc(g.uyeler.map(u => (u.kisi || {}).ad || 'Öğrenci').join(', '))}</b><small>Grup hikâyesi · ${g.durum === 'bekliyor' ? 'kod ' + esc(g.kod) : n + ' / ' + HK_N + ' cümle'}</small></span>${et}</button>`; }).join('');
  const grLobi = () => `<div class="oy-kart oy-gr"><b>Grup hikâyesi · 3–4 kişi</b><div class="soluk kucuk" style="margin:4px 0 10px">Oda aç, kodu arkadaşlarına söyle. Odayı açan başlatır.</div>
    <div class="oy-gr-dug"><button class="oy-kucuk-btn oy-evet" data-x="grac">Oda aç</button><input class="oy-girdi" id="oyGrKod" inputmode="numeric" maxlength="4" placeholder="Kod"><button class="oy-kucuk-btn" data-x="grgir">Koda gir</button></div>
    <div id="oyGrListe">${grListeHtml()}</div></div>`;
  function grAc(g) { GR.g = g; ekran = 'grup'; hkSecili = null; grCiz(); clearInterval(grupZ);
    grupZ = setInterval(async () => { if (ekran !== 'grup' || !GR.g) { clearInterval(grupZ); grupZ = 0; return; } if (document.hidden || mesgul) return;
      const r = await rpc('umal_hikaye_grup_al', { p_id: GR.g.id }); if (!r.ok || ekran !== 'grup' || !GR.g || r.grup.id !== GR.g.id) return;
      const eski = GR.g; GR.g = r.grup; if (eski.guncel !== r.grup.guncel || eski.durum !== r.grup.durum) grCiz(); if (r.grup.durum === 'bitti') { clearInterval(grupZ); grupZ = 0; } }, 3000); }
  function grCiz() {
    const g = GR.g, U = g.uyeler || [], ust = `<div class="oy">${GB('lobi', 'oy-geri')}<h2 style="margin:0 0 10px">Grup hikâyesi</h2>`;
    if (g.durum === 'bekliyor') {
      kok.innerHTML = ust + `<div class="oy-kart" style="text-align:center"><div class="soluk kucuk" style="font-weight:800;letter-spacing:.08em">ODA KODU</div><div class="oy-kod">${String(g.kod).split('').map(c => `<span>${esc(c)}</span>`).join('')}</div></div>
        ${[0, 1, 2, 3].map(i => { const u = U[i]; return `<div class="oy-gr-uye ${u ? '' : 'bos'}"><i style="background:${u ? GR_RENK[i] : '#2a4468'}"></i>${u ? esc(((u.kisi || {}).ad || 'Öğrenci') + ((u.kisi || {}).sinif ? ' · ' + u.kisi.sinif : '') + (u.no === g.ben ? ' (sen)' : '')) : 'Bekleniyor…'}</div>`; }).join('')}
        ${g.acan ? `<button class="oy-btn ana" data-x="grbasla" ${U.length < 3 ? 'disabled style="opacity:.5;justify-content:center"' : 'style="justify-content:center"'}><span><b>Başlat · ${U.length} kişi</b></span></button>` : '<div class="oy-kart soluk" style="text-align:center">Odayı açan başlatınca hikâye başlar.</div>'}
        <div class="soluk kucuk" style="text-align:center;margin-top:8px">En az 3, en çok 4 kişi. Kod 15 dakika geçerli.</div></div>`; return; }
    const D = { b: Number.isInteger((g.durumj || {}).b) ? g.durumj.b : 0, c: ((g.durumj || {}).c || []).filter(x => Number.isInteger(x)) }, ben = grSiraBen(g), son = D.c.length === HK_N - 1;
    const yazar = i => U[i % U.length] || {}, ad = u => u.no === g.ben ? 'Sen' : ((u.kisi || {}).ad || 'Öğrenci');
    let h = ust + `<div class="oy-tur">${D.c.length} / ${HK_N} cümle</div><div class="oy-hk"><div class="oy-hk-c bas"><small>Başlangıç</small>${esc(HK_BAS[D.b] || '')}</div>`
      + D.c.map((c, i) => { const u = yazar(i), r_ = GR_RENK[(i % U.length) % 4]; return `<div class="oy-hk-c" style="border-left-color:${r_}"><small style="color:${r_}">${esc(ad(u))}</small>${esc(hkCumle(c, i))}</div>`; }).join('') + '</div>';
    if (g.durum === 'bitti') h += '<div class="oy-kart" style="text-align:center;margin-top:12px"><b>Hikâye tamamlandı</b></div>';
    else if (ben) { const S_ = hkSecenek(D, g.id); if (!S_.includes(hkSecili)) hkSecili = null;
      h += `<div class="oy-hk-bas oy-gr-sira">${son ? 'Son cümle sende · hikâyeyi bitir' : 'Sıra sende · bir cümle seç'}</div>` + S_.map(i => `<button class="oy-hk-s ${hkSecili === i ? 's' : ''}" data-grhk="${i}">${esc((son ? HK_SON : HK_ORTA)[i])}</button>`).join('')
        + `<button class="oy-btn ana" data-x="grekle" ${hkSecili == null ? 'disabled style="opacity:.5;justify-content:center;margin-top:4px"' : 'style="justify-content:center;margin-top:4px"'}><span><b>Seçtiğimi ekle</b></span></button>`; }
    else { const u = U[g.sira] || {}; h += `<div class="oy-kart soluk" style="text-align:center;margin-top:12px">Sıra ${esc((u.kisi || {}).ad || 'arkadaşında')} · cümlesi bekleniyor</div>`; }
    kok.innerHTML = h + '<div class="soluk kucuk" style="text-align:center;margin-top:8px">Cümleler hazır listeden seçilir; serbest yazı yok.</div></div>';
  }

  // ---------------------------------------------------------------- Tavla (19 Aralık 2026; kurallar tahtadaki tavla_* ile aynı, zar sunucuda atılır)
  // durumj: pts[25] (1–24; artı beyaz, eksi siyah), bar {w,b}, off {w,b}; sırası gelen "Zar at" deyince sunucu zar ekler (umal_tavla_zar).
  // Beyaz (ilk başlayan) 24'ten 1'e gider, evi 1–6; siyah 1'den 24'e, evi 19–24.
  const TV_ILK = () => { const p = Array(25).fill(0); [[24, 2], [13, 5], [8, 3], [6, 5]].forEach(([i, n]) => { p[i] = n; }); [[1, 2], [12, 5], [17, 3], [19, 5]].forEach(([i, n]) => { p[i] = -n; }); return p; };
  const tvSg = c => c === 'w' ? 1 : -1;
  function tvEv(st, c) { const s = tvSg(c); if (st.bar[c]) return false; for (let i = c === 'w' ? 7 : 1; i <= (c === 'w' ? 24 : 18); i++) if (st.pts[i] * s > 0) return false; return true; }
  function tvTek(st, c, d) {
    const p = st.pts, s = tvSg(c), out = [], acik = i => p[i] * s >= 0 || Math.abs(p[i]) === 1;
    if (st.bar[c]) { const t = c === 'w' ? 25 - d : d; return acik(t) ? [['bar', t]] : []; }
    const ev = tvEv(st, c);
    for (let i = 1; i <= 24; i++) { if (p[i] * s <= 0) continue; const t = c === 'w' ? i - d : i + d;
      if (t >= 1 && t <= 24) { if (acik(t)) out.push([i, t]); }
      else if (ev) { const tam = c === 'w' ? t === 0 : t === 25; if (tam) out.push([i, 'off']); else { let geri = false; if (c === 'w') { for (let k = i + 1; k <= 6; k++) if (p[k] * s > 0) geri = true; } else { for (let k = 19; k < i; k++) if (p[k] * s > 0) geri = true; } if (!geri) out.push([i, 'off']); } } }
    return out;
  }
  function tvOyna(st, c, [f, t]) {
    const pts = st.pts.slice(), bar = Object.assign({}, st.bar), off = Object.assign({}, st.off), s = tvSg(c);
    if (f === 'bar') bar[c]--; else pts[f] -= s;
    if (t === 'off') off[c]++; else { if (pts[t] * s < 0) { pts[t] = 0; bar[c === 'w' ? 'b' : 'w']++; } pts[t] += s; }
    return { pts, bar, off };
  }
  function tvDiziler(st, c, zar) {
    let en = [];
    const rec = (s_, ds, acc) => { let var_ = false;
      ds.forEach((d, k) => { if (ds.indexOf(d) !== k) return; for (const mv of tvTek(s_, c, d)) { var_ = true; rec(tvOyna(s_, c, mv), ds.slice(0, k).concat(ds.slice(k + 1)), acc.concat([[mv, d]])); } });
      if (!var_) { if (!en.length || acc.length > en[0].length) en = [acc]; else if (acc.length === en[0].length) en.push(acc); } };
    rec(st, zar.slice(), []); en = en.filter(x => x.length);
    if (en.length && en[0].length === 1 && zar.length === 2 && zar[0] !== zar[1]) { const b = Math.max(...zar), bb = en.filter(x => x[0][1] === b); if (bb.length) en = bb; }
    return en;
  }
  function tvYasal(st, c, zar) { const m = new Map(); tvDiziler(st, c, zar).forEach(sq => { const [mv, d] = sq[0], k = mv[0] + '>' + mv[1]; if (!m.has(k)) m.set(k, { mv, d }); }); return m; }
  const TV = { id: '', h: -1, st: null, zar: [], son: [], sec: null };
  function tvDurum() {
    const g = oyun, D = g.durumj || {};
    const st = { pts: Array.isArray(D.pts) && D.pts.length === 25 ? D.pts.slice() : TV_ILK(), bar: Object.assign({ w: 0, b: 0 }, D.bar || {}), off: Object.assign({ w: 0, b: 0 }, D.off || {}) };
    const zar = Array.isArray(D.zar) ? D.zar.filter(x => Number.isInteger(x) && x >= 1 && x <= 6) : [];
    if (TV.id !== g.id || TV.h !== g.hamle || (zar.length && !TV.zarVar)) { TV.id = g.id; TV.h = g.hamle; TV.st = st; TV.zar = zar.slice(); TV.zarVar = !!zar.length; TV.ilk = { st, zar: zar.slice() }; TV.son = []; TV.sec = null; }
    return { D, zar };
  }
  function tvZarSvg(n, kul) { const P = { 1: [[12, 12]], 2: [[7, 7], [17, 17]], 3: [[7, 7], [12, 12], [17, 17]], 4: [[7, 7], [17, 7], [7, 17], [17, 17]], 5: [[7, 7], [17, 7], [12, 12], [7, 17], [17, 17]], 6: [[7, 6], [17, 6], [7, 12], [17, 12], [7, 18], [17, 18]] }[n] || [];
    return `<svg class="oy-zar ${kul ? 'kul' : ''}" viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="5" fill="#f4f6fb"/>${P.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#0d1726"/>`).join('')}</svg>`; }
  function tavlaCiz() {
    const g = oyun, { zar } = tvDurum(), c = g.beyaz === g.ben ? 'w' : 'b', o = c === 'w' ? 'b' : 'w', benim = g.durum === 'suruyor' && g.sira === g.ben, st = TV.st;
    const L = benim && TV.zar.length ? tvYasal(st, c, TV.zar) : new Map(), hedefler = new Map();
    if (TV.sec != null) L.forEach(v => { if (String(v.mv[0]) === String(TV.sec)) hedefler.set(String(v.mv[1]), v); });
    const kaynak = new Set([...L.values()].map(v => String(v.mv[0])));
    // çizim: kendi evin sağ altta; alt sıra sağdan sola 1–12, üst sıra soldan sağa 13–24 (siyahta tahta döner)
    const W = 360, H = 300, pw = 25, bx = 6 * pw + 6, top = 8, alt = H - 8, uz = 118;
    const goruntu = i => c === 'w' ? i : 25 - i;
    const xOf = j => j <= 12 ? (j <= 6 ? 6 + (12 - j) * pw + pw + 14 : 6 + (12 - j) * pw) : (j <= 18 ? 6 + (j - 13) * pw : 6 + (j - 13) * pw + pw + 14);
    let s = `<svg class="oy-tv" viewBox="0 0 ${W + 40} ${H}" role="grid" aria-label="Tavla"><rect x="0" y="0" width="${W + 40}" height="${H}" rx="14" fill="#5a3a1e"/><rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="10" fill="#2b5a3e"/><rect x="${bx}" y="4" width="14" height="${H - 8}" fill="#5a3a1e"/>`;
    for (let i = 1; i <= 24; i++) {
      const j = goruntu(i), x = xOf(j), ust = j >= 13, y0 = ust ? top : alt, y1 = ust ? top + uz : alt - uz, ren = j % 2 ? '#e8d3a8' : '#9c3b2e';
      s += `<g data-tv="${i}" class="${hedefler.has(String(i)) ? 'hed' : ''}"><rect x="${x}" y="${ust ? 4 : H / 2}" width="${pw}" height="${H / 2 - 4}" fill="transparent"/><path d="M${x + 1} ${y0} L${x + pw / 2} ${y1} L${x + pw - 1} ${y0}Z" fill="${ren}"/>`;
      const n = Math.abs(st.pts[i]), kim = st.pts[i] > 0 ? 'w' : 'b';
      for (let k = 0; k < Math.min(n, 5); k++) { const cy = ust ? top + 11 + k * 21 : alt - 11 - k * 21; s += `<circle cx="${x + pw / 2}" cy="${cy}" r="10" class="${kim === c ? 'tb' : 'tr'}${TV.sec === i && k === Math.min(n, 5) - 1 ? ' sec' : ''}"/>`; }
      if (n > 5) s += `<text x="${x + pw / 2}" y="${ust ? top + 11 + 4 * 21 + 4 : alt - 11 - 4 * 21 + 4}" text-anchor="middle" class="tn">${n}</text>`;
      if (hedefler.has(String(i))) s += `<circle cx="${x + pw / 2}" cy="${ust ? top + uz - 8 : alt - uz + 8}" r="5" fill="#ffd43b"/>`;
      s += '</g>';
    }
    // bar: senin taşların altta, rakibinkiler üstte
    s += `<g data-tv="bar">${Array.from({ length: Math.min(st.bar[c], 4) }, (_, k) => `<circle cx="${bx + 7}" cy="${H / 2 + 18 + k * 20}" r="9" class="tb${TV.sec === 'bar' ? ' sec' : ''}"/>`).join('')}${Array.from({ length: Math.min(st.bar[o], 4) }, (_, k) => `<circle cx="${bx + 7}" cy="${H / 2 - 18 - k * 20}" r="9" class="tr"/>`).join('')}</g>`;
    // toplanan taşlar
    s += `<g data-tv="off" class="${hedefler.has('off') ? 'hed' : ''}"><rect x="${W}" y="${H / 2}" width="36" height="${H / 2 - 4}" rx="8" fill="${hedefler.has('off') ? '#ffd43b44' : '#3a2412'}"/><text x="${W + 18}" y="${H - 16}" text-anchor="middle" class="tn">${st.off[c]}</text><rect x="${W}" y="4" width="36" height="${H / 2 - 8}" rx="8" fill="#3a2412"/><text x="${W + 18}" y="26" text-anchor="middle" class="tn">${st.off[o]}</text></g></svg>`;
    let alt_ = '';
    if (benim && !zar.length) alt_ = '<button class="oy-btn ana" data-x="tvzar" style="justify-content:center;margin-top:10px"><span><b>Zar at</b></span></button>';
    else if (benim) {
      const kul = TV.ilk.zar.slice(), kalan = TV.zar.slice(); const gos = kul.map(d => { const i = kalan.indexOf(d); if (i >= 0) { kalan.splice(i, 1); return tvZarSvg(d, false); } return tvZarSvg(d, true); }).join('');
      const bitti = !L.size;
      alt_ = `<div class="oy-tv-zar">${gos}</div><div class="oy-alt-dug" style="justify-content:center">${TV.son.length ? '<button class="oy-kucuk-btn oy-hayir" data-x="tvgeri">Geri al</button>' : ''}${bitti ? `<button class="oy-kucuk-btn oy-evet" data-x="tvgonder">${TV.son.length ? 'Hamleyi gönder' : 'Sırayı geçir'}</button>` : ''}</div>`;
    } else if (Array.isArray((g.durumj || {}).sonzar)) alt_ = `<div class="oy-tv-zar">${g.durumj.sonzar.map(d => tvZarSvg(d, true)).join('')}</div>`;
    let d = '';
    if (g.durum === 'suruyor') d = !benim ? 'Rakip düşünüyor…' : !zar.length ? 'Sıra sende · zar at' : !L.size ? (TV.son.length ? 'Hamlen bitti · gönder' : 'Oynayacak hamlen yok') : TV.sec != null ? 'Gideceği yere dokun' : (st.bar[c] ? 'Kırık taşını oyuna sok' : 'Oynatacağın taşa dokun');
    return { h: s + alt_, d };
  }
  async function tvZarAt() { if (!oyun || mesgul) return; mesgul = true; const r = await rpc('umal_tavla_zar', { p_id: oyun.id }); mesgul = false; if (!r.ok) { uyar(r.hata); if (r.oyun) { oyun = r.oyun; oyunCiz(); } return; } oyun = r.oyun; TV.h = -1; oyunCiz(); }
  function tvTik(k) {
    const g = oyun; if (!g || g.durum !== 'suruyor' || g.sira !== g.ben || mesgul || !TV.zar.length) return; const c = g.beyaz === g.ben ? 'w' : 'b', L = tvYasal(TV.st, c, TV.zar);
    if (TV.sec != null) { const v = [...L.values()].find(v => String(v.mv[0]) === String(TV.sec) && String(v.mv[1]) === String(k));
      if (v) { TV.st = tvOyna(TV.st, c, v.mv); TV.zar.splice(TV.zar.indexOf(v.d), 1); TV.son.push(v.mv); TV.sec = null;
        if (TV.st.off[c] >= 15) return tvGonder(); const L2 = tvYasal(TV.st, c, TV.zar); if (L2.size === 1 && false) {} return oyunCiz(); } }
    const kaynak = [...L.values()].some(v => String(v.mv[0]) === String(k)); TV.sec = kaynak && String(TV.sec) !== String(k) ? (k === 'bar' ? 'bar' : +k) : null; oyunCiz();
  }
  function tvGeri() { TV.st = TV.ilk.st; TV.zar = TV.ilk.zar.slice(); TV.son = []; TV.sec = null; oyunCiz(); }
  function tvGonder() {
    const g = oyun; if (!g || mesgul) return; const c = g.beyaz === g.ben ? 'w' : 'b', o = c === 'w' ? 'b' : 'w', st = TV.st;
    const kaz = st.off[c] >= 15 ? g.ben : null, sonuc = kaz ? (st.off[o] === 0 ? 'mars' : 'tavla') : null;
    hamleGonder({ pts: st.pts, bar: st.bar, off: st.off }, { m: TV.son.map(m => m.join('>')) }, g.rakip.no, kaz, sonuc);
  }

  window.UmalOyun = { ac, kapat, _test: { tvYasal, tvOyna, TV_ILK, tvDiziler, ikDunya, ikAdim, IK_BOLUM, hkSecenek: () => hkSecenek(hkD()), HK_ORTA, mangalaHamle, damaYasal, damaUygula, xoKazanan, DAMA_ILK } };
})();
