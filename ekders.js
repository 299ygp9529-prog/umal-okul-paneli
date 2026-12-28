/* 28 Aralık 2026: Ek Ders bölümü. Saatler ders programı ve nöbet çizelgesinden hesaplanır; idare yalnız istisnayı (raporlu, izinli, görevli,
   fazladan ders) işaretler. Sonuç tahmindir, resmî olan MEB puantajıdır. Dağıtım düzeni e-okul puantajındaki gibidir:
   maaş karşılığını (15) aşan dersler ders günlerine sırayla birer birer, rehberlik 2 saati rehberlik gününe, planlama haftanın son ders gününe. */
(function (g) {
  'use strict';
  var BIRIM = 220.57, DAMGA = 0.00759;   // Temmuz–Aralık 2026 gündüz brüt saat ücreti
  var YIL_BAS = '2026-09-07', YIL_BIT = '2027-06-25';
  var AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var nk = function (x) { return String(x || '').toLocaleLowerCase('tr').replace(/[^a-zçğıöşü]/g, ''); };
  var reh = function (d) { return /^\s*rehberlik/i.test(d || ''); };

  function gunler(siniflar, ad) {   // [Pzt..Cum]: {ders, reh}
    var G = [0, 1, 2, 3, 4].map(function () { return { ders: 0, reh: false }; });
    Object.keys(siniflar || {}).forEach(function (s) { var S = siniflar[s] || {}; Object.keys(S).forEach(function (k) {
      var h = S[k], i = +k.split('-')[0]; if (!h || i > 4) return;
      if (!(h.ogretmen || []).some(function (o) { return nk(String(o).replace(/\s+\d+$/, '')) === nk(ad); })) return;
      if (reh(h.ders)) G[i].reh = true; else G[i].ders++; }); });
    return G;
  }
  // o: {ay:'2026-12', program: gunler(), nobetci(iso)->bool, tatil(iso)->{ad}|null, istisna:[{tarih,tur,saat}]}
  function hesapla(o) {
    var y = +o.ay.slice(0, 4), m = +o.ay.slice(5, 7) - 1, ilk = new Date(y, m, 1, 12), son = new Date(y, m + 1, 0, 12);
    var T = { ders: 0, nobet: 0, plan: 0, sosyal: 0, mesleki: 0 }, haftalar = [];
    var toplamDers = o.program.reduce(function (a, x) { return a + x.ders; }, 0), fazla = Math.max(0, toplamDers - 15), pay = [0, 0, 0, 0, 0];
    for (var tur = 0; fazla > 0 && tur < 40; tur++) for (var i = 0; i < 5 && fazla > 0; i++) if (pay[i] < o.program[i].ders) { pay[i]++; fazla--; }
    var rehGun = o.program.findIndex(function (x) { return x.reh; });
    var kulup = rehGun < 0 && toplamDers > 0; if (kulup) rehGun = 4;   // sınıfı olmayanın kulübü vardır: kulüp danışmanlığı haftada 2 saat (cuma)
    var p = new Date(ilk); p.setDate(p.getDate() - ((p.getDay() + 6) % 7));
    for (; p <= son; p.setDate(p.getDate() + 7)) {
      var H = [0, 1, 2, 3, 4].map(function (i) {
        var d = new Date(p); d.setDate(p.getDate() + i); var t = iso(d), tt = o.tatil(t), ad = (tt && tt.ad) || '';
        var tur_ = t < YIL_BAS || t > YIL_BIT ? 'yok' : /ara tatil/i.test(ad) ? 'ara' : /yarıyıl/i.test(ad) ? 'yok' : tt ? 'resmi' : 'okul';
        return { t: t, i: i, tur: tur_, ay: d.getMonth() === m && d.getFullYear() === y, ex: (o.istisna || []).filter(function (x) { return x.tarih === t; }) };
      });
      var yokGun = function (x) { return x.ex.some(function (e) { return (e.tur === 'rapor' || e.tur === 'izin') && !e.saat; }); };
      var okutulan = H.reduce(function (a, x) { return a + (x.tur === 'yok' || x.tur === 'ara' || yokGun(x) ? 0 : o.program[x.i].ders); }, 0);
      // saatlik rapor/izin haftalık toplamdan düşer: maaş karşılığı ve planlama kalan derse göre yeniden hesaplanır (Aralık 2026 puantajı)
      var saatlik = function (e) { return (e.tur === 'rapor' || e.tur === 'izin') && +e.saat > 0; };
      var eksik = H.reduce(function (a, x) { return a + (x.tur === 'yok' || x.tur === 'ara' ? 0 : x.ex.filter(saatlik).reduce(function (b, e) { return b + +e.saat; }, 0)); }, 0);
      var payH = pay;
      if (eksik) { payH = [0, 0, 0, 0, 0]; for (var kal = Math.max(0, toplamDers - eksik - 15), t2 = 0; kal > 0 && t2 < 40; t2++) for (var j = 0; j < 5 && kal > 0; j++) if (payH[j] < o.program[j].ders) { payH[j]++; kal--; } }
      var planSaat = Math.min(3, Math.floor(Math.max(0, okutulan - eksik) / 10));
      var planGun = H.filter(function (x) { return x.tur === 'okul' && o.program[x.i].ders && !yokGun(x); }).pop();
      var hafta = 0, nobetHafta = 0, ilkAy = null, sonAy = null;
      H.forEach(function (x) {
        var v = { ders: 0, nobet: 0, plan: 0, sosyal: 0, mesleki: 0 };
        if (x.tur === 'ara') v.mesleki = 3;
        else if (x.tur !== 'yok') {
          v.ders = payH[x.i]; if (x.i === rehGun) v.sosyal = 2;
          if (x.tur === 'okul' && o.nobetci(x.t) && nobetHafta < 3) { v.nobet = 3 - nobetHafta; nobetHafta = 3; }
          if (planGun === x) v.plan = planSaat;
        }
        x.ex.forEach(function (e) {
          var s = +e.saat || 0;
          if (e.tur === 'fazla') { v.ders += s; return; }
          if (saatlik(e)) return;   // haftalık hesapta düşüldü
          if (!s && e.tur !== 'gorevli') { v.ders = v.nobet = v.plan = v.sosyal = v.mesleki = 0; return; }
          ['ders', 'sosyal', 'nobet', 'plan', 'mesleki'].forEach(function (k) { var a = Math.min(s, v[k]); v[k] -= a; s -= a; });
        });
        if (!x.ay) return;
        ilkAy = ilkAy || x.t; sonAy = x.t;
        Object.keys(T).forEach(function (k) { T[k] += v[k]; hafta += v[k]; });
      });
      if (ilkAy) haftalar.push({ bas: ilkAy, bit: sonAy, saat: hafta });
    }
    var toplam = T.ders + T.nobet + T.plan + T.sosyal + T.mesleki;
    return { kalem: T, haftalar: haftalar, toplam: toplam, kulup: kulup };
  }
  function ucret(h, dilim, ogrenim) {
    var brut = h.toplam * BIRIM + h.kalem.ders * BIRIM * (ogrenim === 'yl' ? 0.07 : ogrenim === 'dr' ? 0.20 : 0);
    return { brut: brut, net: brut * (1 - dilim / 100 - DAMGA) };
  }

  var STIL = '.ekd{background:rgba(28,52,86,.6);border:1px solid rgba(34,232,255,.25);border-radius:16px;padding:12px 14px;margin-top:10px}' +
    '.ekd-r{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.08)}.ekd-r:last-child{border:0}' +
    '.ekd-b{font-size:28px;font-weight:600;color:#ffc94d}.ekd-k{font-size:12.5px;color:#cfdcec}.ekd-ay{font-size:17px;text-align:center;flex:1}.ekd-ust{display:flex;align-items:center;gap:10px;justify-content:space-between}' +
    '.ekd select,.ekd input{width:100%;box-sizing:border-box;margin-top:8px}.ekd-c{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}' +
    '.ekd-c button{padding:10px;border-radius:12px;border:1px solid #3a5072;background:transparent;color:inherit;font:inherit;cursor:pointer}.ekd-c button.on{border-color:#22e8ff;background:rgba(34,232,255,.14)}';
  var TUR = { rapor: 'Raporlu', izin: 'İzinli', gorevli: 'Görevli', fazla: 'Fazladan ders' };
  var DURUM = { ay: null, ad: '', tur: 'rapor' };

  // k: {el, sb, idare, esc, hocalar:[ad], ben, program(ad)->gunler, nobetci(ad, iso), tatil, bugun}
  async function ciz(k) {
    var el = k.el, esc = k.esc;
    DURUM.ay = DURUM.ay || k.bugun.slice(0, 7);
    var ad = k.idare ? (k.hocalar.indexOf(DURUM.ad) >= 0 ? DURUM.ad : k.ben || k.hocalar[0] || '') : k.ben;
    var baslik = '<h1>' + (k.idare ? 'Ek ders' : 'Ek dersim') + '</h1><div class="ekd-ust"><button type="button" class="op-ok" data-ay="-1" aria-label="Önceki ay"><ok-s></ok-s></button><b class="ekd-ay">' +
      AYLAR[+DURUM.ay.slice(5) - 1] + ' ' + DURUM.ay.slice(0, 4) + '</b><button type="button" class="op-ok" data-ay="1" aria-label="Sonraki ay"><ok-r></ok-r></button></div>';
    if (!ad) { el.innerHTML = '<style>' + STIL + '</style>' + baslik + '<div class="ekd">Adınız ders programında bulunamadı.</div>'; bagla(); return; }
    var ex = [], kurulu = true;
    try {
      var son = new Date(+DURUM.ay.slice(0, 4), +DURUM.ay.slice(5), 6, 12), bas = new Date(+DURUM.ay.slice(0, 4), +DURUM.ay.slice(5) - 1, -5, 12);
      var r = await k.sb.from('umal_ekders_istisna').select('id,ogretmen,tarih,tur,saat').gte('tarih', iso(bas)).lte('tarih', iso(son)).order('tarih');
      if (r.error) kurulu = false; else ex = (r.data || []).filter(function (x) { return nk(x.ogretmen) === nk(ad); });
    } catch (e) { kurulu = false; }
    if (!el.isConnected) return;
    var h = hesapla({ ay: DURUM.ay, program: k.program(ad), nobetci: function (t) { return k.nobetci(ad, t); }, tatil: k.tatil, istisna: ex });
    var dilim = 15, ogr = 'ls'; try { dilim = +localStorage.getItem('atlasEkdDilim') || 15; ogr = localStorage.getItem('atlasEkdOgrenim') || 'ls'; } catch (e) {}
    var u = ucret(h, dilim, ogr), tl = function (n) { return Math.round(n).toLocaleString('tr-TR') + ' TL'; };
    var sat = function (a, b) { return '<div class="ekd-r"><span>' + a + '</span><span>' + b + '</span></div>'; };
    var gun = function (t) { return +t.slice(8) + ' ' + AYLAR[+t.slice(5, 7) - 1]; };
    var K = h.kalem, html = '<style>' + STIL + '</style>' + baslik;
    if (k.idare) html += '<div class="ekd"><span class="ekd-k">Öğretmen</span><select id="ekdHoca">' + k.hocalar.map(function (a) { return '<option' + (a === ad ? ' selected' : '') + '>' + esc(a) + '</option>'; }).join('') + '</select></div>';
    html += '<div class="ekd"><div class="ekd-b">' + h.toplam + ' saat</div><div class="ekd-k">Brüt ' + tl(u.brut) + ' · tahmini net ' + tl(u.net) + '</div></div>';
    html += '<div class="ekd">' + sat('Ders', K.ders + ' saat') + sat('Nöbet', K.nobet + ' saat') + sat('Hazırlık ve planlama', K.plan + ' saat') + sat('Sosyal ve kişilik (' + (h.kulup ? 'kulüp' : 'rehberlik') + ')', K.sosyal + ' saat') + (K.mesleki ? sat('Mesleki çalışma', K.mesleki + ' saat') : '') + '</div>';
    html += '<div class="ekd">' + (h.haftalar.map(function (w) { return sat(+w.bas.slice(8) + '–' + gun(w.bit), w.saat); }).join('') || '<span class="ekd-k">Bu ay ders yok.</span>') + '</div>';
    if (ex.length) html += '<div class="ekd">' + ex.filter(function (x) { return x.tarih.slice(0, 7) === DURUM.ay; }).map(function (x) {
      return sat(gun(x.tarih) + ' · ' + (TUR[x.tur] || '') + (x.saat ? ' · ' + x.saat + ' saat' : ''), k.idare ? '<button type="button" class="ikincil" data-sil="' + +x.id + '">Sil</button>' : ''); }).join('') + '</div>';
    if (k.idare) html += kurulu ? '<div class="ekd"><b>İstisna işaretle</b><div class="ekd-c">' + Object.keys(TUR).map(function (t) { return '<button type="button" data-tur="' + t + '" class="' + (t === DURUM.tur ? 'on' : '') + '">' + TUR[t] + '</button>'; }).join('') +
      '</div><input type="date" id="ekdTarih" value="' + k.bugun + '"><input type="number" id="ekdSaat" min="1" max="12" inputmode="numeric" placeholder="Saat (boşsa bütün gün; görevlide düşülmez)"><button type="button" class="birincil" id="ekdKaydet" style="margin-top:10px;width:100%">Kaydet</button><div class="ekd-k" id="ekdMsj"></div></div>'
      : '<div class="ekd ekd-k">İstisna kaydı için veritabanı kurulumu henüz yapılmamış.</div>';
    html += '<div class="ekd"><span class="ekd-k">Vergi dilimi (yalnız bu cihazda saklanır)</span><select id="ekdDilim">' + [15, 20, 27, 35].map(function (v) { return '<option value="' + v + '"' + (v === dilim ? ' selected' : '') + '>%' + v + '</option>'; }).join('') +
      '</select><select id="ekdOgr"><option value="ls"' + (ogr === 'ls' ? ' selected' : '') + '>Lisans</option><option value="yl"' + (ogr === 'yl' ? ' selected' : '') + '>Yüksek lisans (%7)</option><option value="dr"' + (ogr === 'dr' ? ' selected' : '') + '>Doktora (%20)</option></select></div>';
    html += '<p class="ekd-k">Tahmindir; resmî olan MEB puantajıdır. Güncel ders programı ve nöbet çizelgesine göre, saati ' + String(BIRIM).replace('.', ',') + ' TL brüt ile hesaplanır' + (DURUM.ay > '2026-12' ? '; 2027 katsayısı girilmedi' : '') + '.</p>';
    el.innerHTML = html; bagla();
    function bagla() {
      el.querySelectorAll('[data-ay]').forEach(function (b) { b.onclick = function () { var d = new Date(+DURUM.ay.slice(0, 4), +DURUM.ay.slice(5) - 1 + +b.dataset.ay, 1, 12); DURUM.ay = iso(d).slice(0, 7); ciz(k); }; });
      var q = function (s) { return el.querySelector(s); };
      if (q('#ekdHoca')) q('#ekdHoca').onchange = function () { DURUM.ad = this.value; ciz(k); };
      if (q('#ekdDilim')) q('#ekdDilim').onchange = function () { try { localStorage.setItem('atlasEkdDilim', this.value); } catch (e) {} ciz(k); };
      if (q('#ekdOgr')) q('#ekdOgr').onchange = function () { try { localStorage.setItem('atlasEkdOgrenim', this.value); } catch (e) {} ciz(k); };
      el.querySelectorAll('[data-tur]').forEach(function (b) { b.onclick = function () { DURUM.tur = b.dataset.tur; el.querySelectorAll('[data-tur]').forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
      el.querySelectorAll('[data-sil]').forEach(function (b) { b.onclick = async function () { if (!confirm('Kayıt silinsin mi?')) return; var r = await k.sb.from('umal_ekders_istisna').delete().eq('id', +b.dataset.sil); if (r.error) alert('Silinemedi: ' + r.error.message); ciz(k); }; });
      if (q('#ekdKaydet')) q('#ekdKaydet').onclick = async function () {
        var t = q('#ekdTarih').value, s = +q('#ekdSaat').value || null, m = q('#ekdMsj');
        if (!t) { m.textContent = 'Tarih seçin.'; return; }
        if (DURUM.tur === 'fazla' && !s) { m.textContent = 'Fazladan ders için saat yazın.'; return; }
        this.disabled = true;
        var r = await k.sb.from('umal_ekders_istisna').insert({ ogretmen: ad, tarih: t, tur: DURUM.tur, saat: s });
        if (r.error) { this.disabled = false; m.textContent = 'Kaydedilemedi: ' + r.error.message; return; }
        DURUM.ay = t.slice(0, 7); ciz(k);
      };
    }
  }
  var api = { hesapla: hesapla, ucret: ucret, gunler: gunler, ciz: ciz };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.UmalEkDers = api;
})(this);
