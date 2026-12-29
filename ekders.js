/* 29 Aralık 2026: dönem MEB haftalarıyla sayılır, vergi dilimi aya göre gelir, öğretmen gelmediği günü takvimden işaretler.
   28 Aralık 2026: Ek Ders bölümü. Saatler ders programı ve nöbet çizelgesinden hesaplanır; idare istisnayı (raporlu, izinli, görevli,
   fazladan ders) işaretler. Sonuç tahmindir, resmî olan MEB puantajıdır. Dağıtım düzeni e-okul puantajındaki gibidir:
   maaş karşılığını (15) aşan dersler ders günlerine sırayla birer birer, rehberlik 2 saati rehberlik gününe, planlama haftanın son ders gününe. */
(function (g) {
  'use strict';
  var DAMGA = 0.00759;
  var YIL_BAS = '2026-09-07', YIL_BIT = '2027-06-25';
  var AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var nk = function (x) { return String(x || '').toLocaleLowerCase('tr').replace(/[^a-zçğıöşü]/g, ''); };
  var reh = function (d) { return /^\s*rehberlik/i.test(d || ''); };

  var EVDE = { evde: 1, evde_gece: 1 };   // %25 artırımlı: 18.00'e kadar 140, sonrası ve hafta sonu 150 gösterge (657 md. 176; KBS 103 ve 104). Hafta sonu diğer ek ders: 150
  function gunler(siniflar, ad) {   // [Pzt..Cum]: {ders, reh}
    var G = [0, 1, 2, 3, 4].map(function () { return { ders: 0, reh: false }; });
    Object.keys(siniflar || {}).forEach(function (s) { var S = siniflar[s] || {}; Object.keys(S).forEach(function (k) {
      var h = S[k], i = +k.split('-')[0]; if (!h || i > 4) return;
      if (!(h.ogretmen || []).some(function (o) { return nk(String(o).replace(/\s+\d+$/, '')) === nk(ad); })) return;
      if (reh(h.ders)) G[i].reh = true; else G[i].ders++; }); });
    return G;
  }
  function donem(ay) {   // {bas, bit}: MEB ek ders dönemi, pazartesi-pazar haftalar; yıl sınırında kesilir (Kasım 2026: 2-29, Aralık 2026: 30 Kasım-31 Aralık)
    var y = +ay.slice(0, 4), m = +ay.slice(5, 7) - 1, bas = new Date(y, m, 4, 12), bit = new Date(y, m + 1, 4, 12);
    bas.setDate(bas.getDate() - (bas.getDay() + 6) % 7); bit.setDate(bit.getDate() - (bit.getDay() + 6) % 7 - 1);
    var a = iso(bas), b = iso(bit); if (a < y + '-01-01' || m === 0) a = y + '-01-01'; if (m === 11) b = y + '-12-31';
    return { bas: a, bit: b };
  }
  // o: {ay:'2026-12', program: gunler(), nobetci(iso)->bool, tatil(iso)->{ad}|null, istisna:[{tarih,tur,saat}]}
  function hesapla(o) {
    if (GOREV[o.gorev]) return hesaplaYonetici(o);
    var D = donem(o.ay), ilk = new Date(D.bas + 'T12:00:00'), son = new Date(D.bit + 'T12:00:00'), gunluk = {};
    var T = { ders: 0, nobet: 0, plan: 0, sosyal: 0, mesleki: 0, evde: 0, evdeGece: 0, dersGece: 0 }, haftalar = [];
    var toplamDers = o.program.reduce(function (a, x) { return a + x.ders; }, 0), fazla = Math.max(0, toplamDers - 15), pay = [0, 0, 0, 0, 0];
    for (var tur = 0; fazla > 0 && tur < 40; tur++) for (var i = 0; i < 5 && fazla > 0; i++) if (pay[i] < o.program[i].ders) { pay[i]++; fazla--; }
    var rehGun = o.program.findIndex(function (x) { return x.reh; });
    var kulup = rehGun < 0 && toplamDers > 0; if (kulup) rehGun = 4;   // sınıfı olmayanın kulübü vardır: kulüp danışmanlığı haftada 2 saat (cuma)
    var p = new Date(ilk); p.setDate(p.getDate() - ((p.getDay() + 6) % 7));
    for (; p <= son; p.setDate(p.getDate() + 7)) {
      var H = [0, 1, 2, 3, 4].map(function (i) {
        var d = new Date(p); d.setDate(p.getDate() + i); var t = iso(d), tt = o.tatil(t), ad = (tt && tt.ad) || '';
        var tur_ = t < YIL_BAS || t > YIL_BIT ? 'yok' : /ara tatil/i.test(ad) ? 'ara' : /yarıyıl/i.test(ad) ? 'yok' : tt ? 'resmi' : 'okul';
        return { t: t, i: i, tur: tur_, ay: t >= D.bas && t <= D.bit, ex: (o.istisna || []).filter(function (x) { return x.tarih === t; }) };
      });
      var yokGun = function (x) { return x.ex.some(function (e) { return (e.tur === 'rapor' || e.tur === 'izin') && !e.saat; }); };
      var okutulan = H.reduce(function (a, x) { return a + (x.tur === 'yok' || x.tur === 'ara' || yokGun(x) ? 0 : o.program[x.i].ders); }, 0);
      // saatlik rapor/izin haftalık toplamdan düşer: maaş karşılığı ve planlama kalan derse göre yeniden hesaplanır (Aralık 2026 puantajı)
      var saatlik = function (e) { return (e.tur === 'rapor' || e.tur === 'izin') && +e.saat > 0; };
      var eksik = H.reduce(function (a, x) { return a + (x.tur === 'yok' || x.tur === 'ara' ? 0 : x.ex.filter(saatlik).reduce(function (b, e) { return b + +e.saat; }, 0)); }, 0);
      var payH = pay;
      if (eksik) { payH = [0, 0, 0, 0, 0]; for (var kal = Math.max(0, toplamDers - eksik - 15), t2 = 0; kal > 0 && t2 < 40; t2++) for (var j = 0; j < 5 && kal > 0; j++) if (payH[j] < o.program[j].ders) { payH[j]++; kal--; } }
      // Evde eğitim (haftanın yedi günü): 15 saat dolmadıysa önce maaş karşılığı, sonra derslerle birlikte haftada en çok 30 saat; planlama hesabına girer
      var evL = [], evTop = 0, evMaas = Math.max(0, 15 - toplamDers), evSinir = Math.max(0, 30 - Math.max(15, toplamDers));
      for (var g7 = 0; g7 < 7; g7++) { var dg = new Date(p); dg.setDate(p.getDate() + g7); var tg = iso(dg);
        if (tg < YIL_BAS || tg > YIL_BIT || o.tatil(tg) || (H[g7] && yokGun(H[g7]))) continue;
        (o.istisna || []).forEach(function (e) { if (e.tarih !== tg) return; var n = +e.saat || 0; if (e.tur === 'fazla' && g7 > 4 && n) evL.push({ t: tg, saat: n, k: 'dersGece' }); if (!EVDE[e.tur]) return; evTop += n;
          var m = Math.min(n, evMaas); evMaas -= m; n -= m; n = Math.min(n, evSinir); evSinir -= n; if (n) evL.push({ t: tg, saat: n, k: e.tur === 'evde_gece' || g7 > 4 ? 'evdeGece' : 'evde' }); }); }
      var planSaat = Math.min(3, Math.floor(Math.max(0, okutulan - eksik + evTop) / 10));
      var planGun = H.filter(function (x) { return x.tur === 'okul' && o.program[x.i].ders && !yokGun(x); }).pop();
      // Kulübün 2 saati haftalıktır (2006/11350 md. 6/5; gün yazmaz). Cuma sayılır (varsayım); cuma resmî tatilse o haftanın son ders gününe geçer:
      // 1 Ocak 2027 cuma olduğundan 28-31 Aralık haftasının kulübü Aralık'ta kalır, Ocak'a kaymaz
      var sosGun = H[rehGun]; if (kulup && sosGun.tur === 'resmi') sosGun = planGun || H.filter(function (x) { return x.tur === 'okul' && !yokGun(x); }).pop() || sosGun;
      var hafta = 0, nobetHafta = 0, ilkAy = null, sonAy = null;
      H.forEach(function (x) {
        var v = { ders: 0, nobet: 0, plan: 0, sosyal: 0, mesleki: 0, evde: 0, evdeGece: 0, dersGece: 0 };
        if (x.tur === 'ara') v.mesleki = 3;
        else if (x.tur !== 'yok') {
          v.ders = payH[x.i]; if (x === sosGun) v.sosyal = 2;
          if (x.tur === 'okul' && o.nobetci(x.t) && nobetHafta < 3) { v.nobet = 3 - nobetHafta; nobetHafta = 3; }
          if (planGun === x) v.plan = planSaat;
        }
        x.ex.forEach(function (e) {
          if (EVDE[e.tur]) return;   // aşağıda, haftalık sınırla
          var s = +e.saat || 0;
          if (e.tur === 'fazla') { v.ders += s; return; }
          if (saatlik(e)) return;   // haftalık hesapta düşüldü
          if (!s && e.tur !== 'gorevli') { v.ders = v.nobet = v.plan = v.sosyal = v.mesleki = 0; return; }
          ['ders', 'sosyal', 'nobet', 'plan', 'mesleki'].forEach(function (k) { var a = Math.min(s, v[k]); v[k] -= a; s -= a; });
        });
        if (!x.ay) return;
        ilkAy = ilkAy || x.t; sonAy = x.t; gunluk[x.t] = { tur: x.tur, saat: v.ders + v.nobet + v.plan + v.sosyal + v.mesleki, ders: o.program[x.i].ders };
        Object.keys(T).forEach(function (k) { T[k] += v[k]; hafta += v[k]; });
      });
      evL.forEach(function (e) { if (e.t < D.bas || e.t > D.bit) return; T[e.k] += e.saat; hafta += e.saat; if (gunluk[e.t]) gunluk[e.t].saat += e.saat; });
      if (ilkAy) haftalar.push({ bas: ilkAy, bit: sonAy, saat: hafta });
    }
    var toplam = T.ders + T.nobet + T.plan + T.sosyal + T.mesleki + T.evde + T.evdeGece + T.dersGece;
    return { kalem: T, haftalar: haftalar, toplam: toplam, kulup: kulup, gunluk: gunluk, donem: D };
  }
  /* 29 Aralık 2026: yönetici ek dersi (2006/11350 sayılı Karar ve 8. Dönem Toplu Sözleşme). Haftada: Anadolu lisesi müdürü 25, müdür yardımcısı 20 saat
     yönetim görevi (md. 10/1-c), çalışma günlerine eşit bölünür (2007/19 Genelge); nöbet yalnız müdür yardımcısına 3 saat (TS md. 19). Girdiği dersin
     6 saate kadarı maaş karşılığı, üstü en çok 6 saat ek ders (md. 5, 6). Planlama ve kulüp ödenmez. İzinli, raporlu tam gün düşer, yarım gün düşmez (md. 25). */
  var GOREV = { mudur: { ad: 'Müdür', saat: 25, nobet: 0 }, yrd: { ad: 'Müdür yardımcısı', saat: 20, nobet: 3 } };
  function hesaplaYonetici(o) {
    var G = GOREV[o.gorev], D = donem(o.ay), son = new Date(D.bit + 'T12:00:00'), gunluk = {}, haftalar = [];
    var T = { yonetim: 0, ders: 0, nobet: 0, plan: 0, sosyal: 0, mesleki: 0 }, toplamDers = o.program.reduce(function (a, x) { return a + x.ders; }, 0);
    var p = new Date(D.bas + 'T12:00:00'); p.setDate(p.getDate() - (p.getDay() + 6) % 7);
    for (; p <= son; p.setDate(p.getDate() + 7)) {
      var H = [0, 1, 2, 3, 4].map(function (i) {
        var d = new Date(p); d.setDate(p.getDate() + i); var t = iso(d), tt = o.tatil(t), ad = (tt && tt.ad) || '';
        var ex = (o.istisna || []).filter(function (x) { return x.tarih === t; }), izin = ex.filter(function (e) { return e.tur === 'rapor' || e.tur === 'izin'; });
        return { t: t, i: i, ex: ex, tur: t < YIL_BAS || t > YIL_BIT || /ara tatil|yarıyıl/i.test(ad) ? 'is' : tt ? 'resmi' : 'okul',   // is: ders yok, idare çalışıyor
          yok: izin.some(function (e) { return !e.saat; }), eksik: izin.reduce(function (a, e) { return a + (+e.saat || 0); }, 0) };
      });
      var eksik = H.reduce(function (a, x) { return a + (x.tur === 'is' ? 0 : x.eksik); }, 0), kal = Math.min(6, Math.max(0, toplamDers - eksik - 6)), pay = [0, 0, 0, 0, 0];
      for (var tur = 0; kal > 0 && tur < 40; tur++) for (var j = 0; j < 5 && kal > 0; j++) if (pay[j] < o.program[j].ders) { pay[j]++; kal--; }
      var hafta = 0, nobetHafta = 0, ilkAy = null, sonAy = null;
      H.forEach(function (x) {
        var v = { yonetim: 0, ders: 0, nobet: 0 };
        if (!x.yok) {
          v.yonetim = G.saat / 5; if (x.tur !== 'is') v.ders = pay[x.i];
          if (x.tur === 'okul' && nobetHafta < G.nobet && o.nobetci(x.t)) { v.nobet = G.nobet - nobetHafta; nobetHafta = G.nobet; }
        }
        x.ex.forEach(function (e) { if (e.tur === 'fazla') v.ders += +e.saat || 0; });
        if (x.t < D.bas || x.t > D.bit) return;
        ilkAy = ilkAy || x.t; sonAy = x.t; gunluk[x.t] = { tur: x.tur, saat: v.yonetim + v.ders + v.nobet, ders: o.program[x.i].ders };
        Object.keys(v).forEach(function (k) { T[k] += v[k]; hafta += v[k]; });
      });
      if (ilkAy) haftalar.push({ bas: ilkAy, bit: sonAy, saat: hafta });
    }
    return { kalem: T, haftalar: haftalar, toplam: T.yonetim + T.ders + T.nobet, kulup: false, gunluk: gunluk, donem: D, gorev: G };
  }
  // Aylık katsayı (saat = 140 x katsayı) ve ücret vergi tarifesi. Yeni katsayı/tarife yayımlanınca yalnız buraya satır eklenir.
  var KATSAYI = [['2026-07-01', 1.575512]];
  var TARIFE = { 2026: [[190000, 15], [400000, 20], [1500000, 27], [5300000, 35], [Infinity, 40]] };   // GV Genel Tebliği 332 (RG 31.12.2025)
  var ASGARI = { 2026: 33030 };   // brüt asgari ücret: aylık vergi istisnasının ölçüsü (GVK 23/18, GV Genel Tebliği 319)
  var kr = function (n) { return Math.round((n + 1e-9) * 100) / 100; };
  // Aya göre başlangıç dilimi: tahmindir (gerçek dilim yıl içindeki toplam matraha bağlıdır); ocakta başa döner. Öğretmen değiştirir.
  function varsayilanDilim(ay) { var m = +ay.slice(5); return m <= 5 ? 15 : m <= 11 ? 20 : 27; }
  // Ek ders ertesi ayın başında, o ayın maaşından önce yatar; Aralık'ınki bütçe yılı kapandığı için Aralık'ta, maaştan sonra
  function odeme(ay) { var y = +ay.slice(0, 4), m = +ay.slice(5); return m === 12 ? { yil: y, ay: 12, once: false } : { yil: y, ay: m + 1, once: true }; }
  // O ayın vergi istisnası, ayda ilk hesaplanan ödemeye uygulanır (KBS duyurusu 2022/3). Rakamı girilmemiş yılda son bilinen yıl kullanılır.
  function istisna(yil, ay) {
    var son = function (o) { return o[yil] || o[Object.keys(o).pop()]; }, A = son(ASGARI), T = son(TARIFE), m = A * .85;
    var v = function (x) { var a = 0, g = 0; T.forEach(function (d) { g += Math.max(0, Math.min(x, d[0]) - a) * d[1] / 100; a = d[0]; }); return g; };
    return { gv: kr(v(m * ay) - v(m * (ay - 1))), dv: kr(A * DAMGA) };
  }
  // sec: {dilim} ya da {matrah: bu ödemeden önceki toplam vergi matrahı}
  function ucret(h, ay, sec, ogrenim) {
    var kat = (KATSAYI.filter(function (x) { return x[0] <= h.donem.bit; }).pop() || KATSAYI[0])[1], birim = 140 * kat;
    // Bordro brütü ek ders kodlarına göre satır satır yuvarlanıp toplanır: 101 ders; 110 rehberlik/kulüp, planlama, seminer, yönetim görevi; 119 nöbet
    var K = h.kalem, art = ogrenim === 'yl' ? 1.07 : ogrenim === 'dr' ? 1.2 : 1;
    var brut = kr([K.ders * art, K.plan + K.sosyal + K.mesleki + (K.yonetim || 0) * art, K.nobet, (K.evde || 0) * 1.25 * art, (K.evdeGece || 0) * 1.25 * 150 / 140 * art, (K.dersGece || 0) * 150 / 140 * art].reduce(function (a, x) { return a + kr(x * birim); }, 0)), T = TARIFE[ay.slice(0, 4)], par = [];
    if (sec.matrah != null && T) { var m = sec.matrah, kal = brut; T.forEach(function (d) { var p = Math.min(kal, Math.max(0, d[0] - m)); if (p > 0) { par.push([kr(p), d[1]]); m += p; kal -= p; } }); }
    else par = [[brut, sec.dilim || varsayilanDilim(ay)]];
    var gv = kr(par.reduce(function (a, p) { return a + p[0] * p[1] / 100; }, 0)), dv = kr(brut * DAMGA);
    // Maaştan önce yatıyorsa vergi önce istisnadan karşılanır; o kadarı aynı ayın maaşında istisnasız kalır (maastan)
    var O = odeme(ay), I = O.once ? istisna(O.yil, O.ay) : { gv: 0, dv: 0 }, maastan = kr(Math.min(gv, I.gv) + Math.min(dv, I.dv));
    return { brut: brut, gv: gv, dv: dv, maastan: maastan, net: kr(brut - gv - dv + maastan), parca: par, birim: birim, odeme: O };
  }

  var STIL = '.ekd{background:rgba(28,52,86,.6);border:1px solid rgba(34,232,255,.25);border-radius:16px;padding:14px}' +
    '.ekd h2{font-size:17px;margin:0 0 6px}.ekd-r{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.08)}.ekd-r:last-child{border:0;padding-bottom:0}' +
    '.ekd-r>span:last-child{white-space:nowrap;text-align:right}.ekd-r small{display:block;font-size:12.5px;color:#cfdcec;white-space:nowrap}.ekd-son{font-weight:700;color:#ffc94d}' +
    '.ekd-oz{text-align:center}.ekd-b{font-size:32px;line-height:1.2;font-weight:700;color:#ffc94d;white-space:nowrap}.ekd-k{font-size:13px;color:#cfdcec;margin:0}.ekd-k i{font-style:normal;white-space:nowrap}label.ekd-k{display:block;margin-top:12px}' +
    '.ekd-ust{display:grid;grid-template-columns:40px minmax(0,1fr) 40px;align-items:center;gap:12px;text-align:center;margin:0 0 12px}.ekd-ust .op-ok{width:40px;height:40px}.ekd-ay{display:block;font-size:18px;text-align:center}.ekd-ust small{font-size:13px;color:#cfdcec}' +
    '.ekd-iz,.ekd-s{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;align-content:start}' +
    '.ekd select,.ekd input{width:100%;height:46px;box-sizing:border-box;margin:6px 0 0;font-size:16px}.ekd input+.ekd-k{margin-top:8px}' +
    '.ekd-tk{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin-top:10px}.ekd-tk>em{font-style:normal;text-align:center;font-size:13px;color:#b4c3d6}' +
    '.ekd-g{display:flex;flex-direction:column;align-items:center;justify-content:center;box-sizing:border-box;height:54px;padding:0;border-radius:12px;border:1px solid #3a5072;background:rgba(15,28,46,.45);color:#fff;font:inherit;cursor:pointer;touch-action:manipulation}' +
    '.ekd-g b{font-size:17px;line-height:1.2}.ekd-g small{font-size:12px;line-height:1.35;color:#cfdcec;white-space:nowrap}.ekd-g:disabled{cursor:default}.ekd-g.dis{opacity:.35;border-style:dashed}' +
    '.ekd-g.tat{border-color:rgba(255,180,70,.45);background:rgba(255,180,70,.12)}.ekd-g.tat b,.ekd-g.tat small{color:#ffcf8a}.ekd-g.yok{border-color:#ff5a6a;background:rgba(255,59,78,.24)}.ekd-g.yok small{color:#ffd0d5}' +
    '.ekd-g.gor{border-color:#2fbf71;background:rgba(47,191,113,.22)}.ekd-g.gor small{color:#c6f3d9}.ekd-g.sec{box-shadow:0 0 0 2px #22e8ff}' +
    '.ekd-alt{margin-top:14px;padding-top:12px;border-top:1px solid rgba(255,255,255,.1)}.ekd-alt>b{display:block;margin-bottom:8px}' +
    '.ekd-c{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px}.ekd-c.uc{grid-template-columns:repeat(3,minmax(0,1fr))}.ekd-c.dort{grid-template-columns:repeat(4,minmax(0,1fr))}.ekd-c.bes{grid-template-columns:repeat(5,minmax(0,1fr))}.ekd-c.alti{grid-template-columns:repeat(6,minmax(0,1fr))}.ekd-c.yedi{grid-template-columns:repeat(7,minmax(0,1fr))}.ekd-ek{padding-bottom:12px;border-bottom:1px solid rgba(255,255,255,.08);margin-bottom:12px}.ekd-ek .ekd-r{border:0;padding:0}.ekd .ekd-tam{width:100%;height:46px;margin-top:14px}.ekd-c+.ekd-k{margin-top:8px}' +
    '.ekd-c button{height:44px;padding:0 4px;border-radius:12px;border:1px solid #3a5072;background:transparent;color:inherit;font:inherit;font-size:14px;white-space:nowrap;cursor:pointer}' +
    '.ekd-c button.on{border-color:#22e8ff;background:rgba(34,232,255,.16)}.ekd-c button.on.kir{border-color:#ff5a6a;background:rgba(255,59,78,.24)}.ekd-c button.on.yes{border-color:#2fbf71;background:rgba(47,191,113,.22)}' +
    '.ekd-msj:empty{display:none}.ekd-msj{margin-top:8px;color:#ffcf8a}.ekd-dip{margin-top:14px;text-align:center}' +
    '@media(min-width:900px){.ekd{padding:18px}.ekd-iz{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr)}.ekd-iz,.ekd-s{gap:16px}.ekd-ust{max-width:520px;margin:0 auto 16px}.ekd-tk{gap:8px}.ekd-g{height:64px}}';
  var TUR = { rapor: 'Raporlu', izin: 'İzinli', gorevli: 'Görevli', fazla: 'Fazladan ders', evde: 'Evde eğitim', evde_gece: 'Evde eğitim' }, EKLE = { fazla: 1, evde: 1, evde_gece: 1 };
  var EK = { ac: false, tur: 'evde', gun: 2, saat: 2, vakit: '', tekrar: true, tarih: '', msj: '', mesgul: false }, GKISA = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'], GUNK = ['pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi', 'pazar'];
  var GUN = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'];
  var DURUM = { ay: null, ad: '', tur: 'rapor', gun: '' };
  var tl = function (n) { return n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL'; };
  var gunYaz = function (t) { return +t.slice(8) + ' ' + AYLAR[+t.slice(5, 7) - 1]; };
  // "391.500,00", "391500", "391500.25" okunur; boş ya da anlaşılmayan null
  function sayi(s) {
    s = String(s || '').replace(/[^\d.,]/g, ''); if (!s) return null;
    if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    return isFinite(+s) ? +s : null;
  }
  var oku = function (k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  var yazK = function (k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} };

  /* Takvim kaydı: dokunuşlar ekranda hemen görünür, sunucuya 0,7 sn sonra yalnız son hâli gider (üç dokunuş = tek istek).
     Ay ya da öğretmen değişince, sekme gizlenince bekleyen hemen gönderilir. KAYIT: sunucudaki son hâl (kayıt numarasıyla). */
  var BEKLE = {}, KAYIT = {}, SIRA = Promise.resolve();
  function planla(k, ad, t, e, bitti) {   // e: {tur, saat} ya da null (boş gün)
    var a = ad + '|' + t, b = BEKLE[a] || (BEKLE[a] = {}); clearTimeout(b.z);
    b.is = function () { clearTimeout(b.z); delete BEKLE[a]; SIRA = SIRA.then(function () { return kaydet(k, ad, t, e); }).then(function () { bitti(''); }, function (h) { bitti(hataYaz(h)); }); return SIRA; };
    b.z = setTimeout(b.is, 700);
  }
  function hataYaz(h) { return h && h.code === '23505' ? 'bu gün başka bir yerden işaretlenmiş' : h && h.code === '42501' ? 'bu hesabın yetkisi yok' : (h && h.message) || 'bağlantı yok'; }
  function bosalt() { Object.keys(BEKLE).forEach(function (x) { BEKLE[x].is(); }); return SIRA; }
  async function kaydet(k, ad, t, e) {
    var a = ad + '|' + t, v = KAYIT[a], T = k.sb.from('umal_ekders_istisna'), s, y = e && { tur: e.tur, saat: e.saat || null };
    if (!v && !e || v && e && v.tur === y.tur && (v.saat || null) === y.saat) return;
    if (!v) s = await T.insert({ ogretmen: ad, tarih: t, tur: y.tur, saat: y.saat }).select('id');
    else s = await (e ? T.update(y) : T.delete()).eq('id', v.id).select('id');
    if (s.error) throw s.error;
    if (!(s.data || []).length) throw new Error('bu günü idare işaretlemiş');
    if (e) KAYIT[a] = { id: s.data[0].id, tur: y.tur, saat: y.saat }; else delete KAYIT[a];
  }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', function () { if (document.hidden) bosalt(); });

  // k: {el, sb, idare, esc, hocalar:[ad], ben, program(ad)->gunler, nobetci(ad, iso), gorev(ad)->'mudur'|'yrd'|'', tatil, bugun}
  async function ciz(k, not_) {
    var el = k.el, esc = k.esc;
    DURUM.ay = DURUM.ay || k.bugun.slice(0, 7);
    var AY = DURUM.ay, D = donem(AY);
    var ad = k.idare ? (k.hocalar.indexOf(DURUM.ad) >= 0 ? DURUM.ad : k.ben || k.hocalar[0] || '') : k.ben;
    var baslik = '<style>' + STIL + '</style><h1 style="text-align:center;margin:0 0 12px">' + (k.idare ? 'Ek ders' : 'Ek dersim') + '</h1><div class="ekd-ust"><button type="button" class="op-ok" data-ay="-1" aria-label="Önceki ay"><ok-s></ok-s></button><div><b class="ekd-ay">' +
      AYLAR[+AY.slice(5) - 1] + ' ' + AY.slice(0, 4) + '</b><small>' + gunYaz(D.bas) + ' – ' + gunYaz(D.bit) + '</small></div><button type="button" class="op-ok" data-ay="1" aria-label="Sonraki ay"><ok-r></ok-r></button></div>';
    if (!ad) { el.innerHTML = baslik + '<div class="ekd">Adınız ders programında bulunamadı.</div>'; ayBagla(); return; }
    await bosalt();
    var ex = [], kurulu = true, uid = '';
    try { uid = (((await k.sb.auth.getSession()).data || {}).session || {}).user.id || ''; } catch (e) {}   // cihazdan okunur, istek gitmez
    try {
      var bas = new Date(D.bas + 'T12:00:00'), son = new Date(D.bit + 'T12:00:00'); bas.setDate(bas.getDate() - 6); son.setDate(son.getDate() + 7);
      var r = await k.sb.from('umal_ekders_istisna').select('id,ogretmen,tarih,tur,saat,ekleyen').gte('tarih', iso(bas)).lte('tarih', iso(son)).order('tarih');
      if (r.error) kurulu = false; else ex = (r.data || []).filter(function (x) { return nk(x.ogretmen) === nk(ad); });
    } catch (e) { kurulu = false; }
    if (kurulu) Object.keys(KAYIT).forEach(function (a) { var p = a.split('|'); if (p[0] === ad && p[1] >= D.bas && p[1] <= D.bit) delete KAYIT[a]; });
    if (!el.isConnected || DURUM.ay !== AY) return;
    ex.forEach(function (x) { if (!EKLE[x.tur]) KAYIT[ad + '|' + x.tarih] = x; });
    var program = k.program(ad), gorev = (k.gorev && k.gorev(ad)) || '', KD = 'atlasEkdDilim:' + nk(ad) + ':' + AY, KM = 'atlasEkdMatrah:' + nk(ad) + ':' + AY, KO = 'atlasEkdOgrenim:' + nk(ad);
    var dilim = +oku(KD) || 0, matrah = TARIFE[AY.slice(0, 4)] ? oku(KM) : '', ogr = oku(KO) || (ad === k.ben && oku('atlasEkdOgrenim')) || 'ls', mesaj = not_ || '';
    var h, u;
    var gunKaydi = function (t) { return ex.filter(function (x) { return x.tarih === t && !EKLE[x.tur]; })[0]; };
    var sat = function (a, b, c) { return '<div class="ekd-r' + (c ? ' ekd-son' : '') + '"><span>' + a + '</span><span>' + b + '</span></div>'; };
    var dug = function (ad_, v, yazi, on, renk) { return '<button type="button" data-' + ad_ + '="' + v + '" class="' + (on ? 'on ' + (renk || '') : '') + '" aria-pressed="' + !!on + '">' + yazi + '</button>'; };
    var hesapYap = function () { h = hesapla({ ay: AY, program: program, gorev: gorev, nobetci: function (t) { return k.nobetci(ad, t); }, tatil: k.tatil, istisna: ex }); u = ucret(h, AY, { dilim: dilim, matrah: sayi(matrah) }, ogr); };

    function ozet() {
      return '<div class="ekd-b">' + tl(u.net) + '</div><p class="ekd-k">' + (sayi(matrah) == null ? 'Tahmini net' : 'Yazdığınız matraha göre net') + ' · <i>' + h.toplam + ' saat</i> · <i>brüt ' + tl(u.brut) + '</i></p><p class="ekd-k">' + AYLAR[+AY.slice(5) - 1] + ' ek dersi, ' + (u.odeme.once ? AYLAR[u.odeme.ay - 1] + ' başında yatar' : 'yıl bittiği için Aralık’ın sonuna doğru yatar') + '.</p>';
    }
    function takvim() {
      var p = new Date(D.bas + 'T12:00:00'), son = new Date(D.bit + 'T12:00:00'), H = '<h2>' + (k.idare ? 'Gelmediği günler' : 'Gelmediğim günler') + '</h2><p class="ekd-k">Güne dokundukça değişir: Gelmedim, Görevli, boş.' + (gorev ? ' Yarım gün izinde yönetim saati düşmez.' : '') + '</p><div class="ekd-tk"><em>Pzt</em><em>Sal</em><em>Çar</em><em>Per</em><em>Cum</em>';
      for (p.setDate(p.getDate() - (p.getDay() + 6) % 7); p <= son; p.setDate(p.getDate() + 7)) for (var i = 0; i < 5; i++) {
        var d = new Date(p); d.setDate(p.getDate() + i);
        var t = iso(d), g = h.gunluk[t], e = gunKaydi(t), c = '', y;
        if (!g) { H += '<span class="ekd-g dis"><b>' + d.getDate() + '</b><small>&nbsp;</small></span>'; continue; }
        y = g.saat ? g.saat + ' saat' : 'Yok';
        if (g.tur === 'ara') { c = 'tat'; y = 'Seminer'; } else if (g.tur !== 'okul' && g.tur !== 'is') { c = 'tat'; y = 'Tatil'; }
        if (e) { c = e.tur === 'gorevli' ? 'gor' : 'yok'; y = e.tur === 'gorevli' ? 'Görevli' : e.saat ? '−' + e.saat + ' ders' : 'Gelmedim'; }
        H += '<button type="button" class="ekd-g ' + c + (t === DURUM.gun ? ' sec' : '') + '" data-gun="' + t + '" aria-label="' + gunYaz(t) + ', ' + y + '"' + (kurulu && (g.tur !== 'resmi' && g.tur !== 'yok') ? '' : ' disabled') + '><b>' + d.getDate() + '</b><small>' + y + '</small></button>';
      }
      H += '</div>';
      var G = h.gunluk[DURUM.gun], E = gunKaydi(DURUM.gun);
      if (G && kurulu) {
        H += '<div class="ekd-alt"><b>' + gunYaz(DURUM.gun) + ' ' + GUN[(new Date(DURUM.gun + 'T12:00:00').getDay() + 6) % 7] + '</b><div class="ekd-c uc">' + dug('is', '', 'Okuldaydım', !E) + dug('is', 'izin', 'Gelmedim', E && E.tur !== 'gorevli', 'kir') + dug('is', 'gorevli', 'Görevliydim', E && E.tur === 'gorevli', 'yes') + '</div>';
        if (E && E.tur !== 'gorevli' && G.tur === 'okul' && G.ders > 1) { H += '<div class="ekd-c dort">' + dug('saat', 0, 'Tüm gün', !E.saat, 'kir'); for (var s = 1; s < G.ders; s++) H += dug('saat', s, s + ' ders', E.saat === s, 'kir'); H += '</div>'; }
        H += '</div>';
      }
      return H + '<p class="ekd-k ekd-msj" role="status">' + esc(mesaj) + '</p>';
    }
    // Ders programında olmayan ek saat (evde eğitim, diğer ek ders). Haftalık olan her tarih için ayrı satırdır; yapılmayan gün tek tek kapatılır.
    var g7 = function (t) { return (new Date(t + 'T12:00:00').getDay() + 6) % 7; }, artiGun = function (t, n) { var d = new Date(t + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
    function ekGruplar() {
      if (gorev || !kurulu) return [];
      var G = {}, S = [];
      ex.forEach(function (x) { if (!EKLE[x.tur] || !x.saat || x.tarih < D.bas || x.tarih > D.bit) return; var benim = k.idare || (!!uid && x.ekleyen === uid);
        if (x.tur === 'fazla' && !benim) return;   // idarenin eklediği fazladan ders kendi kartında
        var a = [x.tur, g7(x.tarih), x.saat, benim ? 1 : 0].join('|'); if (!G[a]) S.push(G[a] = { a: a, tur: x.tur, gun: g7(x.tarih), saat: x.saat, benim: benim, L: [] }); G[a].L.push(x); });
      S.forEach(function (q) { var s = q.L[q.L.length - 1]; q.hafta = q.L.length > 1 || ex.some(function (x) { return x.tarih > D.bit && x.tur === q.tur && x.saat === q.saat && g7(x.tarih) === q.gun; }); q.son = s.tarih; });
      return S.filter(function (q) { return !(k.idare && q.tur === 'fazla' && !q.hafta); });
    }
    function ekSaat() {
      if (gorev || !kurulu) return '';
      var kisa = function (t) { return +t.slice(8) + ' ' + AYLAR[+t.slice(5, 7) - 1].slice(0, 3); }, GR = ekGruplar(), H = '<h2>' + (k.idare ? 'Ek saatler' : 'Ek saatlerim') + '</h2>';
      GR.forEach(function (q) {
        H += '<div class="ekd-ek"><div class="ekd-r"><span>' + (q.hafta ? 'Her ' + GUNK[q.gun] : gunYaz(q.L[0].tarih)) + ', ' + q.saat + ' saat<small>' + (q.tur === 'fazla' ? 'Diğer ek ders' : 'Evde eğitim' + (q.tur === 'evde_gece' ? ', 18.00 sonrası' : '')) + (q.benim ? '' : ' · idare ekledi') + '</small></span>' +
          (q.benim ? '<button type="button" class="ikincil" data-ekkaldir="' + q.a + '"' + (EK.mesgul ? ' disabled' : '') + '>Kaldır</button>' : '') + '</div>' +
          (q.hafta && q.benim ? '<div class="ekd-c bes">' + ekGun(q.gun).map(function (t) { return dug('ekgun', q.a + '|' + t, kisa(t), q.L.some(function (x) { return x.tarih === t; })); }).join('') + '</div><p class="ekd-k">Ders yapılmayan güne dokunup kapatın.</p>' : '') + '</div>'; });
      var MSJ = '<p class="ekd-k ekd-msj" role="status">' + esc(EK.msj || '') + '</p>';
      if (!EK.ac) return H + (GR.length ? '' : '<p class="ekd-k">Ders programında olmayan saatler, örneğin evde eğitim.</p>') + '<button type="button" class="ikincil ekd-tam" data-ek="ac">Ek saat ekle</button>' + MSJ;
      var L = ekGun(EK.gun), b = function (x) { return '<label class="ekd-k">' + x + '</label>'; };
      H += b('Tür') + '<div class="ekd-c">' + dug('ek', 'tur:evde', 'Evde eğitim', EK.tur === 'evde') + dug('ek', 'tur:fazla', 'Diğer ek ders', EK.tur === 'fazla') + '</div>' +
        b('Gün') + '<div class="ekd-c yedi">' + GKISA.map(function (g, i) { return dug('ek', 'gun:' + i, g, i === EK.gun); }).join('') + '</div>' +
        b('Saat sayısı') + '<div class="ekd-c alti">' + [1, 2, 3, 4, 5, 6].map(function (n) { return dug('ek', 'saat:' + n, n, n === EK.saat); }).join('') + '</div>' +
        (EK.tur === 'evde' && EK.gun < 5 ? b('Başlama') + '<div class="ekd-c">' + dug('ek', 'vakit:', '18.00 öncesi', !EK.vakit) + dug('ek', 'vakit:_gece', '18.00 sonrası', !!EK.vakit) + '</div>' : '') +
        b('Tekrar') + '<div class="ekd-c">' + dug('ek', 'tekrar:1', 'Her hafta', EK.tekrar) + dug('ek', 'tekrar:', 'Tek gün', !EK.tekrar) + '</div>' +
        (!L.length ? '<p class="ekd-k">Bu ay o gün ders yok.</p>' : EK.tekrar ? '<p class="ekd-k">Dönem sonuna kadar her ' + GUNK[EK.gun] + ' eklenir, tatil günleri atlanır.</p>' : '<div class="ekd-c bes">' + L.map(function (t) { return dug('ek', 'tarih:' + t, kisa(t), t === EK.tarih); }).join('') + '</div>');
      return H + '<div class="ekd-c"><button type="button" data-ek="vazgec">Vazgeç</button><button type="button" class="on" data-ek="ekle"' + (EK.mesgul ? ' disabled' : '') + '>' + (EK.mesgul ? 'Ekleniyor' : 'Ekle') + '</button></div>' + MSJ;
    }
    function ekTarihler() {   // eklenecek tarihler: tek gün ya da bu aydan dönem sonuna (yarıyıl ya da yaz tatili) kadar her hafta
      if (!EK.tekrar) return EK.tarih ? [EK.tarih] : [];
      var L = [], t = artiGun(D.bas, (EK.gun - g7(D.bas) + 7) % 7);
      for (; t <= YIL_BIT; t = artiGun(t, 7)) { var tt = k.tatil(t); if (tt && /yarıyıl/i.test(tt.ad || '')) { if (L.length) break; continue; } if (!tt && t >= YIL_BAS) L.push(t); }
      return L;
    }
    async function ekIste(is, hata) {   // tek seferde tek istek; bitince kayıtlar yeniden okunur
      if (EK.mesgul) return; EK.mesgul = true; EK.msj = ''; tazele();
      var h = ''; try { var r = await is(); if (r.error) h = r.error.code === '23505' ? 'Bu günlerin bazılarında evde eğitim zaten var. Önce onu kaldırın.' : hata + ': ' + hataYaz(r.error) + '.'; else if (!(r.data || []).length) h = hata + ': bu hesabın yetkisi yok.'; } catch (e) { h = hata + ': ' + hataYaz(e) + '.'; }
      EK.mesgul = false; EK.msj = h; if (!h) EK.ac = false;
      if (el.isConnected && el.querySelector('[data-k="ekSaat"]') && DURUM.ay === AY) await ciz(k, mesaj);
    }
    function ekTikla(ev) {
      var b = ev.target.closest('button'), T = k.sb.from('umal_ekders_istisna'), v, q, t; if (!b || b.disabled || EK.mesgul) return;
      if (b.dataset.ek === 'ac') { EK.ac = true; EK.msj = ''; EK.tarih = ekGun(EK.gun)[0] || ''; }
      else if (b.dataset.ek === 'vazgec') { EK.ac = false; EK.msj = ''; }
      else if (b.dataset.ek === 'ekle') {
        v = ekTarihler(); if (!v.length) { EK.msj = 'Bu gün için uygun tarih yok.'; tazele(); return; }
        var tur = EK.tur === 'evde' && EK.vakit && EK.gun < 5 ? 'evde_gece' : EK.tur, saat = EK.saat;
        ekIste(function () { return T.insert(v.map(function (x) { return { ogretmen: ad, tarih: x, tur: tur, saat: saat }; })).select('id'); }, 'Eklenemedi'); return;
      } else if (b.dataset.ek) {
        v = b.dataset.ek.split(':'); EK[v[0]] = v[0] === 'gun' || v[0] === 'saat' ? +v[1] : v[0] === 'tekrar' ? !!v[1] : v[1]; EK.msj = '';
        if (v[0] === 'gun') EK.tarih = ekGun(EK.gun)[0] || '';
      } else if (b.dataset.ekkaldir) {
        q = ekGruplar().filter(function (x) { return x.a === b.dataset.ekkaldir; })[0]; if (!q || !confirm(q.hafta ? 'Bu ay ve sonraki aylardaki kayıtlar silinsin mi?' : 'Kayıt silinsin mi?')) return;
        if (!q.hafta) ekIste(function () { return T.delete().eq('id', q.L[0].id).select('id'); }, 'Silinemedi');
        else { for (v = [], t = artiGun(D.bas, (q.gun - g7(D.bas) + 7) % 7); t <= YIL_BIT; t = artiGun(t, 7)) v.push(t); ekIste(function () { var s = T.delete().eq('ogretmen', q.L[0].ogretmen).eq('tur', q.tur).eq('saat', q.saat).in('tarih', v); if (!k.idare) s = s.eq('ekleyen', uid); return s.select('id'); }, 'Silinemedi'); }
        return;
      } else if (b.dataset.ekgun) {
        v = b.dataset.ekgun.split('|'); t = v[4]; q = ex.filter(function (x) { return x.tarih === t && x.tur === v[0] && x.saat === +v[2] && (k.idare || x.ekleyen === uid); })[0];
        ekIste(function () { return q ? T.delete().eq('id', q.id).select('id') : T.insert([{ ogretmen: ad, tarih: t, tur: v[0], saat: +v[2] }]).select('id'); }, 'Kaydedilemedi'); return;
      } else return;
      tazele();
    }
    function ekGun(g) { var L = [], d = new Date(D.bas + 'T12:00:00'); for (; iso(d) <= D.bit; d.setDate(d.getDate() + 1)) if ((d.getDay() + 6) % 7 === g && !k.tatil(iso(d))) L.push(iso(d)); return L; }
    function dilimler() {
      var m = sayi(matrah), v = dilim || varsayilanDilim(AY);
      return '<div class="ekd-c dort">' + [15, 20, 27, 35].map(function (x) { return dug('dilim', x, '%' + x, m == null ? x === v : u.parca.some(function (p) { return p[1] === x; })); }).join('') + '</div><p class="ekd-k">' +
        (m != null ? 'Yazdığınız matraha göre bulundu.' : dilim ? 'Sizin seçiminiz.' : AYLAR[+AY.slice(5) - 1] + ' için varsayılan %' + v + '. Bordronuza göre değiştirebilirsiniz.') + '</p>';
    }
    function hesapKart() {
      return '<h2>Hesap</h2>' + sat('Brüt', tl(u.brut)) + u.parca.map(function (p) { return sat('Gelir vergisi %' + p[1] + (u.parca.length > 1 ? '<small>' + tl(p[0]) + ' için</small>' : ''), '−' + tl(kr(p[0] * p[1] / 100))); }).join('') +
        sat('Damga vergisi', '−' + tl(u.dv)) + (u.maastan ? sat('Vergi istisnası', '+' + tl(u.maastan)) : '') + sat('Net', tl(u.net), 1) +
        (u.maastan ? '<p class="ekd-k">Maaştan önce yattığı için aylık vergi istisnası önce ek derse uygulanır. Bu <i>' + tl(u.maastan) + '</i> ' + AYLAR[u.odeme.ay - 1] + ' maaşından kesilir.</p>' : '');
    }
    function saatler() {
      var K = h.kalem;
      if (h.gorev) return '<h2>Saatler</h2>' + sat('Yönetim görevi<small>' + h.gorev.ad + ', haftada ' + h.gorev.saat + ' saat</small>', K.yonetim + ' saat') + sat('Ders<small>Haftada 6 saati maaş karşılığı</small>', K.ders + ' saat') +
        (h.gorev.nobet ? sat('Nöbet', K.nobet + ' saat') : '') + sat('Toplam', h.toplam + ' saat', 1);
      return '<h2>Saatler</h2>' + sat('Ders', K.ders + ' saat') + sat('Nöbet', K.nobet + ' saat') + sat('Hazırlık ve planlama', K.plan + ' saat') + sat('Sosyal ve kişilik (' + (h.kulup ? 'kulüp' : 'rehberlik') + ')', K.sosyal + ' saat') +
        (K.mesleki ? sat('Mesleki çalışma', K.mesleki + ' saat') : '') + (K.evde + K.evdeGece ? sat('Evde eğitim<small>%25 artırımlı</small>', K.evde + K.evdeGece + ' saat') : '') + (K.dersGece ? sat('Hafta sonu ek ders', K.dersGece + ' saat') : '') + sat('Toplam', h.toplam + ' saat', 1);
    }
    function haftalar() { return '<h2>Haftalar</h2>' + (h.haftalar.map(function (w) { return sat(gunYaz(w.bas) + ' – ' + gunYaz(w.bit), w.saat + ' saat'); }).join('') || '<p class="ekd-k">Bu ay ders yok.</p>'); }
    function kayitlar() {   // idare: bu dönemin bütün kayıtları; öğretmen: yalnız idarenin eklediği fazladan dersler (günler takvimde)
      var G = []; ekGruplar().forEach(function (q) { G = G.concat(q.L); });
      var L = ex.filter(function (x) { return x.tarih >= D.bas && x.tarih <= D.bit && (k.idare || x.tur === 'fazla') && G.indexOf(x) < 0; });
      return L.length ? '<h2>' + (k.idare ? 'İşaretli günler' : 'Fazladan dersler') + '</h2>' + L.map(function (x) {
        return sat(gunYaz(x.tarih) + ' · ' + (TUR[x.tur] || '') + (x.saat ? ' · ' + x.saat + ' saat' : ''), k.idare && x.id ? '<button type="button" class="ikincil" data-sil="' + +x.id + '">Sil</button>' : ''); }).join('') : '';
    }

    hesapYap();
    var html = baslik + '<div class="ekd-iz"><div class="ekd-s">';
    if (k.idare) html += '<div class="ekd"><label class="ekd-k" for="ekdHoca" style="margin-top:0">Öğretmen</label><select id="ekdHoca">' + k.hocalar.map(function (a) { return '<option' + (a === ad ? ' selected' : '') + '>' + esc(a) + '</option>'; }).join('') + '</select></div>';
    html += '<div class="ekd ekd-oz" data-k="ozet"></div><div class="ekd" data-k="takvim"></div><div class="ekd" data-k="ekSaat"></div><div class="ekd" data-k="kayitlar"></div>';
    if (k.idare) html += kurulu ? '<div class="ekd"><h2>İstisna işaretle</h2><div class="ekd-c">' + Object.keys(TUR).filter(function (t) { return !EVDE[t]; }).map(function (t) { return '<button type="button" data-tur="' + t + '" class="' + (t === DURUM.tur ? 'on' : '') + '">' + TUR[t] + '</button>'; }).join('') +
      '</div><input type="date" id="ekdTarih" value="' + k.bugun + '"><input type="number" id="ekdSaat" min="1" max="12" inputmode="numeric" placeholder="Saat (boşsa bütün gün; görevlide düşülmez)"><button type="button" class="birincil" id="ekdKaydet" style="margin-top:10px;width:100%">Kaydet</button><div class="ekd-k" id="ekdMsj"></div></div>'
      : '';
    var hf = '<div class="ekd" data-k="haftalar"></div>';
    html += (k.idare ? '' : hf) + '</div><div class="ekd-s"><div class="ekd"><h2>Vergi dilimi</h2><div data-k="dilimler"></div>' +
      (TARIFE[AY.slice(0, 4)] ? '<label class="ekd-k" for="ekdMatrah">Bu ödemeden önceki toplam vergi matrahı (isteğe bağlı)</label><input id="ekdMatrah" inputmode="decimal" autocomplete="off" placeholder="Örnek: 250.000,00" value="' + esc(matrah) + '"><p class="ekd-k">Bu ek dersten önce yatan son maaşın bordrosundaki iki satırı toplayıp yazın: “Geçen Aylar Vergi Matrahı Toplamı” ve “Aylık Vergi Matrahı”. Girerseniz dilim geçişi de hesaba katılır. Yalnız bu cihazda durur.</p>' : '') +
      '<label class="ekd-k" for="ekdOgr">Öğrenim</label><select id="ekdOgr"><option value="ls"' + (ogr === 'ls' ? ' selected' : '') + '>Lisans</option><option value="yl"' + (ogr === 'yl' ? ' selected' : '') + '>Yüksek lisans (%7)</option><option value="dr"' + (ogr === 'dr' ? ' selected' : '') + '>Doktora (%20)</option></select></div>' +
      '<div class="ekd" data-k="hesap"></div><div class="ekd" data-k="saatler"></div>' + (k.idare ? hf : '') + '</div></div>';
    html += '<p class="ekd-k ekd-dip">Tahmindir; resmî olan MEB puantajıdır. Güncel ders programı ve nöbet çizelgesine göre, <i>saati ' + tl(u.birim) + '</i> brüt ile hesaplanır' +
      (D.bit > '2026-12-31' ? '; 2027 katsayısı ve vergi dilimleri girilmedi, 2026 rakamı kullanıldı' : D.bas < KATSAYI[0][0] ? '; bu dönemin katsayısı girilmedi' : '') + '.</p>';
    el.innerHTML = html;
    if (!kurulu) mesaj = 'Kayıtlar şu an okunamıyor, günler işaretlenemez.';
    var KART = { ozet: ozet, takvim: takvim, ekSaat: ekSaat, kayitlar: kayitlar, dilimler: dilimler, hesap: hesapKart, saatler: saatler, haftalar: haftalar };
    var tazele = function () { hesapYap(); Object.keys(KART).forEach(function (a) { var q = el.querySelector('[data-k="' + a + '"]'); if (!q) return; var y = KART[a](); if (q._y !== y) { q._y = y; q.innerHTML = y; q.style.display = y ? '' : 'none'; } }); };
    tazele(); bagla();

    function isaretle(t, e) {
      var v = gunKaydi(t); ex = ex.filter(function (x) { return x !== v; }); if (e) ex.push({ tarih: t, tur: e.tur, saat: e.saat || null, ogretmen: ad });
      ex.sort(function (a, b) { return a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0; });
      DURUM.gun = t; mesaj = ''; tazele();
      planla(k, ad, t, e, function (hata) {
        var burada = el.isConnected && el.querySelector('[data-k="takvim"]');
        if (hata) { hata = gunYaz(t) + ' kaydedilemedi: ' + hata + '.'; if (burada) ciz(k, hata); else alert(hata); return; }
        var y = gunKaydi(t), s = KAYIT[ad + '|' + t]; if (y && s && burada && DURUM.ay === AY) { y.id = s.id; tazele(); }   // idarede Sil düğmesi için kayıt numarası
      });
    }
    function ayBagla() { el.querySelectorAll('[data-ay]').forEach(function (b) { b.onclick = function () { var d = new Date(+DURUM.ay.slice(0, 4), +DURUM.ay.slice(5) - 1 + +b.dataset.ay, 1, 12); DURUM.ay = iso(d).slice(0, 7); DURUM.gun = ''; EK.ac = false; EK.msj = ''; ciz(k); }; }); }
    function bagla() {
      ayBagla();
      var q = function (s) { return el.querySelector(s); };
      q('[data-k="takvim"]').onclick = function (ev) {
        var b = ev.target.closest('button'); if (!b || b.disabled) return; var v;
        if (b.dataset.gun) { v = gunKaydi(b.dataset.gun); isaretle(b.dataset.gun, !v ? { tur: 'izin' } : v.tur !== 'gorevli' ? { tur: 'gorevli' } : null); }
        else if (b.dataset.is != null) isaretle(DURUM.gun, b.dataset.is ? { tur: b.dataset.is } : null);
        else if (b.dataset.saat != null) { v = gunKaydi(DURUM.gun); isaretle(DURUM.gun, { tur: (v && v.tur) || 'izin', saat: +b.dataset.saat || null }); }
      };
      q('[data-k="ekSaat"]').onclick = ekTikla;
      q('[data-k="dilimler"]').onclick = function (ev) { var b = ev.target.closest('[data-dilim]'); if (!b) return; dilim = +b.dataset.dilim; matrah = ''; yazK(KD, String(dilim)); yazK(KM, ''); if (q('#ekdMatrah')) q('#ekdMatrah').value = ''; tazele(); };
      if (q('#ekdMatrah')) q('#ekdMatrah').oninput = function () { matrah = this.value; yazK(KM, sayi(matrah) == null ? '' : matrah.trim()); tazele(); };
      if (q('#ekdHoca')) q('#ekdHoca').onchange = function () { DURUM.ad = this.value; DURUM.gun = ''; EK.ac = false; EK.msj = ''; ciz(k); };
      q('#ekdOgr').onchange = function () { ogr = this.value; yazK(KO, ogr); tazele(); };
      el.querySelectorAll('[data-tur]').forEach(function (b) { b.onclick = function () { DURUM.tur = b.dataset.tur; el.querySelectorAll('[data-tur]').forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
      q('[data-k="kayitlar"]').onclick = async function (ev) { var b = ev.target.closest('[data-sil]'); if (!b) return; if (!confirm('Kayıt silinsin mi?')) return; var r = await k.sb.from('umal_ekders_istisna').delete().eq('id', +b.dataset.sil); if (r.error) alert('Silinemedi: ' + r.error.message); ciz(k); };
      if (q('#ekdKaydet')) q('#ekdKaydet').onclick = async function () {
        var t = q('#ekdTarih').value, s = +q('#ekdSaat').value || null, m = q('#ekdMsj');
        if (!t) { m.textContent = 'Tarih seçin.'; return; }
        if (DURUM.tur === 'fazla' && !s) { m.textContent = 'Fazladan ders için saat yazın.'; return; }
        this.disabled = true; await bosalt();
        var r = await k.sb.from('umal_ekders_istisna').insert({ ogretmen: ad, tarih: t, tur: DURUM.tur, saat: s });
        if (r.error) { this.disabled = false; m.textContent = r.error.code === '23505' ? 'Bu gün zaten işaretli. Takvimden değiştirin ya da listeden silin.' : 'Kaydedilemedi: ' + r.error.message; return; }
        DURUM.ay = ayBul(t); DURUM.gun = ''; ciz(k);
      };
    }
  }
  function ayBul(t) {   // tarihin düştüğü ek ders dönemi (30 Kasım → Aralık)
    var d = new Date(+t.slice(0, 4), +t.slice(5, 7) - 1, 1, 12);
    for (var i = -1; i < 2; i++) { var a = iso(new Date(d.getFullYear(), d.getMonth() + i, 1, 12)).slice(0, 7), x = donem(a); if (t >= x.bas && t <= x.bit) return a; }
    return t.slice(0, 7);
  }
  var api = { donem: donem, ayBul: ayBul, varsayilanDilim: varsayilanDilim, odeme: odeme, vergiIstisnasi: istisna, sayi: sayi, hesapla: hesapla, ucret: ucret, gunler: gunler, ciz: ciz };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.UmalEkDers = api;
})(this);
