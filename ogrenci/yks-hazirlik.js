/* YKS Hazırlık (2 Ocak 2027, Ahmet): Sayısal, Eşit Ağırlık, Yabancı Dil; ders → konu → kısa konu anlatımı → o anlatıma dayanan sorular.
   Sorular işlem gerektirmez, bilgi yarışması gibi tek dokunuşla çözülür; cevaptan hemen sonra açıklama gelir.
   Zorluk: Kolay, Orta, Zor ya da "Bana göre" (art arda 3 doğru bir üst düzeye, 2 yanlış bir alt düzeye geçirir).
   İçerik: ogrenci/yks/hazirlik/dizin.json + ders dosyaları (Atlas Tahta da aynı dosyaları okuyacak). İlerleme yalnız bu cihazda tutulur (localStorage). */
(function () {
  'use strict';
  const KOK = 'yks/hazirlik/', SURUM = '?v=202701022000', HARF = 'ABCDE', ZAD = { 1: 'Kolay', 2: 'Orta', 3: 'Zor' };
  const H = { dizin: null, ders: {}, alan: 'say', yol: [], oturum: null, hata: '' };   // yol: [] alan ekranı, ['d', ders], ['k', ders, konu], ['a', ders, konu, kart]
  let C = null;   // { S, esc, el, baslik }
  const esc = s => C.esc(s), b = s => esc(s).replace(/&lt;(\/?)b&gt;/g, '<$1b>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
  const anahtar = () => 'umalYksH1:' + ((C && C.S && C.S.no) || '');
  let D = null;   // ilerleme: { z: 'bana'|1|2|3, duz: 1..3, sd: art arda doğru, sy: art arda yanlış, c: { id: [secim, dogru, tarih] }, o: { dersKonu: 1 } }
  function dYukle() { if (D && D.no === C.S.no) return D; try { D = JSON.parse(localStorage.getItem(anahtar()) || 'null'); } catch (e) { D = null; }
    if (!D || typeof D !== 'object') D = {}; D.no = C.S.no; if (!D.z) D.z = 'bana'; if (!D.duz) D.duz = 1; D.sd = D.sd || 0; D.sy = D.sy || 0; D.c = D.c || {}; D.o = D.o || {}; return D; }
  function dYaz() { try { localStorage.setItem(anahtar(), JSON.stringify(D)); } catch (e) {} }

  async function dizinAl() { if (H.dizin) return H.dizin; const r = await fetch(KOK + 'dizin.json' + SURUM); if (!r.ok) throw new Error('YKS Hazırlık açılamadı. İnternet bağlantını kontrol et.'); H.dizin = await r.json(); return H.dizin; }
  async function dersAl(k) { if (H.ders[k]) return H.ders[k]; const dd = H.dizin.dersler[k]; if (!dd || !dd.dosya) return null;
    const r = await fetch(KOK + dd.dosya + SURUM); if (!r.ok) throw new Error('Ders yüklenemedi. İnternet bağlantını kontrol et.'); H.ders[k] = await r.json(); return H.ders[k]; }
  const sorular = ders => (ders.konular || []).reduce((a, k) => a.concat(k.sorular || []), []);
  const cozulen = L => L.filter(q => D.c[q.id]).length;
  const yuzde = (a, n) => n ? Math.round(100 * a / n) : 0;

  function ust(baslik, alt) { if (C.baslik) C.baslik.textContent = baslik; return alt ? `<div class="soluk yh-alt">${alt}</div>` : ''; }
  function zorlukH() { return `<div class="yh-bas">ZORLUK</div><div class="yh-zr">${[[1, 'Kolay'], [2, 'Orta'], [3, 'Zor'], ['bana', 'Bana göre']].map(([k, a]) => `<button type="button" class="${String(D.z) === String(k) ? 's' : ''}" data-yh-z="${k}">${a}</button>`).join('')}</div>
    ${D.z === 'bana' ? `<div class="soluk yh-not">Şu an <b>${ZAD[D.duz]}</b> sorular geliyor. Art arda 3 doğru bir üst düzeye, 2 yanlış bir alt düzeye geçirir.</div>` : ''}`; }

  function alanCiz() {
    const Z = H.dizin, A = Z.alanlar.find(a => a.k === H.alan) || Z.alanlar[0];
    const sat = k => { const d = Z.dersler[k], L = H.ders[k] ? sorular(H.ders[k]) : null, n = L ? L.length : d.soru || 0, c = L ? cozulen(L) : (d.soru ? Object.keys(D.c).filter(id => id.indexOf(k + '-') === 0).length : 0);
      const alt = !d.dosya ? 'Hazırlanıyor' : `${d.konu} konu · ${c ? c + ' / ' + n + ' soru' : n + ' soru'}`;
      return `<button type="button" class="yh-sat" data-yh-ders="${k}" ${d.dosya ? '' : 'disabled'}><i class="yh-ik" style="--c:${d.renk}">${esc(d.harf)}</i><span class="yh-ic"><b>${esc(d.ad)}</b><small>${alt}</small>${d.dosya ? `<span class="yh-bar"><i style="width:${yuzde(c, n)}%"></i></span>` : ''}</span><span class="yh-ok">›</span></button>`; };
    C.el.innerHTML = ust('YKS Hazırlık') + `<div class="yh-sek" style="--n:${Z.alanlar.length}">${Z.alanlar.map(a => `<button type="button" class="${a.k === A.k ? 's' : ''}" data-yh-alan="${a.k}">${esc(a.ad)}</button>`).join('')}</div>`
      + zorlukH() + `<div class="yh-bas">DERSLER</div><div class="yh-kart">${A.dersler.map(sat).join('')}</div>`
      + `<div class="not">Sorular işlem gerektirmez; Atlas'ın kendi sorularıdır, ÖSYM sorusu değildir. İlerlemen bu cihazda tutulur.</div>`;
  }
  function dersCiz(k) {
    const d = H.dizin.dersler[k], ders = H.ders[k];
    const sat = (ko, j) => { const L = ko.sorular || [], c = cozulen(L), ok = D.o[k + '/' + ko.id];
      return `<button type="button" class="yh-sat" data-yh-konu="${j}"><span class="yh-ic"><b>${esc(ko.ad)}</b><small>${ok ? '<span class="yh-et">Anlatım okundu</span>' : 'Anlatım · '}${c ? c + ' / ' + L.length + ' soru' : L.length + ' soru'}</small><span class="yh-bar"><i style="width:${yuzde(c, L.length)}%"></i></span></span><span class="yh-ok">›</span></button>`; };
    C.el.innerHTML = ust(d.ad, esc(d.alt || '')) + `<div class="yh-kart">${ders.konular.map(sat).join('')}</div>`
      + `<button type="button" class="ikincil yh-genis" data-yh-karisik>Bu dersten karışık 10 soru</button>`;
  }
  function anlatimCiz(k, j, i) {
    const ko = H.ders[k].konular[j], K = ko.kartlar || [], x = K[i] || {};
    if (i === K.length - 1) { D.o[k + '/' + ko.id] = 1; dYaz(); }
    const ic = (x.m ? `<ul>${x.m.map(m => `<li>${b(m)}</li>`).join('')}</ul>` : '') + (x.p ? `<p>${b(x.p)}</p>` : '');
    C.el.innerHTML = ust(ko.ad, `Konu anlatımı · ${i + 1} / ${K.length}`) + `<div class="yh-ak"><h3>${esc(x.b || '')}</h3>${ic}</div>`
      + `<div class="yh-nok">${K.map((_, n) => `<i class="${n === i ? 's' : ''}"></i>`).join('')}</div>`
      + (i < K.length - 1 ? `<button type="button" class="birincil yh-genis" data-yh-kart="${i + 1}">Sonraki kart</button>` : '')
      + `<button type="button" class="${i < K.length - 1 ? 'ikincil' : 'birincil'} yh-genis" data-yh-soru>Sorulara geç · ${(ko.sorular || []).length} soru</button>`
      + (i > 0 ? `<button type="button" class="yh-bag" data-yh-kart="${i - 1}">‹ Önceki kart</button>` : '');
  }

  // Oturum: bir konunun ya da dersin soruları; seçilen zorluğa göre sıradaki soru. Çözülmemişler önce, sonra yanlış yapılanlar.
  function oturumAc(k, j, karisik) {
    const ders = H.ders[k], havuz = karisik ? sorular(ders) : (ders.konular[j].sorular || []);
    const say = D.z === 'bana' ? havuz.length : havuz.filter(q => q.z === +D.z).length;   // seçilen zorlukta kaç soru var
    H.oturum = { k, j, karisik, havuz, n: karisik ? Math.min(10, say) : say, i: 0, q: null, sec: null, gecmis: [] }; sonraki();
  }
  function sonraki() {
    const O = H.oturum, gordu = new Set(O.gecmis.map(x => x.q.id));
    const uygun = z => O.havuz.filter(q => !gordu.has(q.id) && (z == null || q.z === z));
    const sirala = L => L.slice().sort((a, b) => (D.c[a.id] ? (D.c[a.id][1] ? 2 : 1) : 0) - (D.c[b.id] ? (D.c[b.id][1] ? 2 : 1) : 0) || (O.karisik ? ((a.id > b.id) - (a.id < b.id)) : 0));
    let L;
    if (D.z === 'bana') { const sira = [D.duz, D.duz - 1, D.duz + 1, D.duz - 2, D.duz + 2].filter(z => z >= 1 && z <= 3); for (const z of sira) { L = uygun(z); if (L.length) break; } }
    else { L = uygun(+D.z); }
    O.q = L && L.length && O.gecmis.length < O.n ? sirala(L)[0] : null; O.sec = null;
  }
  function soruCiz() {
    const O = H.oturum, ko = O.karisik ? null : H.ders[O.k].konular[O.j], q = O.q;
    const bas = O.karisik ? H.dizin.dersler[O.k].ad : ko.ad;
    if (!q) return sonucCiz();
    const cev = O.sec != null, no = O.gecmis.length + (cev ? 0 : 1);
    const sik = (c, n) => { let s = ''; if (cev) s = n === q.d ? 'd' : n === O.sec ? 'y' : 'p'; return `<button type="button" class="yks-sik yh-sik ${s}" data-yh-sik="${n}" ${cev ? 'disabled' : ''}><em>${HARF[n]}</em><span>${b(c)}</span></button>`; };
    const kartAd = !O.karisik && q.k != null && ko.kartlar && ko.kartlar[q.k] ? ko.kartlar[q.k].b : (O.karisik && q._kart ? q._kart : '');
    C.el.innerHTML = ust(bas) + `<div class="yks-roz"><span class="yh-z${q.z}">${ZAD[q.z]}</span><span class="yks-r2">Soru ${Math.min(no, O.n)} / ${O.n}</span>${O.karisik && q._konu ? `<span class="yks-r3">${esc(q._konu)}</span>` : ''}</div>
      <div class="yks-soru">${b(q.s)}</div><div class="yks-siklar">${q.c.map(sik).join('')}</div>
      ${cev ? `<div class="yh-ac"><b class="${O.sec === q.d ? 'd' : 'y'}">${O.sec === q.d ? 'Doğru.' : 'Doğru cevap ' + HARF[q.d] + '.'}</b> ${b(q.a || '')}${kartAd ? ` <span class="soluk">Anlatım: "${esc(kartAd)}" kartı</span>` : ''}</div>
        <button type="button" class="birincil yh-genis" data-yh-sonraki>${O.gecmis.length >= O.n ? 'Sonucu gör' : 'Sonraki soru'}</button>` : ''}`;
  }
  function cevapla(n) {
    const O = H.oturum, q = O.q; if (!q || O.sec != null) return;
    const dogru = n === q.d; O.sec = n; O.gecmis.push({ q, d: dogru, konu: q._konu || '' });
    D.c[q.id] = [n, dogru ? 1 : 0, new Date().toISOString().slice(0, 10)];
    if (D.z === 'bana') { if (dogru) { D.sd++; D.sy = 0; if (D.sd >= 3 && D.duz < 3) { D.duz++; D.sd = 0; } } else { D.sy++; D.sd = 0; if (D.sy >= 2 && D.duz > 1) { D.duz--; D.sy = 0; } } }
    dYaz(); soruCiz();
  }
  function sonucCiz() {
    const O = H.oturum, d = O.gecmis.filter(x => x.d).length, bas = O.karisik ? H.dizin.dersler[O.k].ad : H.ders[O.k].konular[O.j].ad;
    C.el.innerHTML = ust(bas) + (O.gecmis.length ? `<p class="yks-et">SONUÇ</p><div class="yks-buyuk">${d} <small>/ ${O.gecmis.length} doğru</small></div>
      <div class="yks-serit">${O.gecmis.map(x => `<i class="${x.d ? 'd' : 'y'}"></i>`).join('')}</div>` : `<div class="yh-kart yh-bos soluk">Bu zorlukta soru kalmadı. Zorluğu değiştir ya da başka bir konuya geç.</div>`)
      + (D.z === 'bana' ? `<div class="soluk yh-not">Bir sonraki sorular <b>${ZAD[D.duz]}</b> düzeyinden gelecek.</div>` : '')
      + `<button type="button" class="birincil yh-genis" data-yh-yeniden>Yeniden çöz</button><button type="button" class="ikincil yh-genis" data-yh-geri>${O.karisik ? 'Derse dön' : 'Konulara dön'}</button>`;
  }

  async function ciz() {
    const E = C.el; if (!E) return; dYukle();
    try {
      if (H.hata) throw new Error(H.hata);
      await dizinAl(); const y = H.yol;
      if (!y.length) { alanCiz(); await Promise.all((H.dizin.alanlar.find(a => a.k === H.alan) || { dersler: [] }).dersler.filter(k => H.dizin.dersler[k].dosya && !H.ders[k]).map(k => dersAl(k).catch(() => null))); if (!H.yol.length) alanCiz(); return; }
      await dersAl(y[1]);
      if (y[0] === 'd') return dersCiz(y[1]);
      if (y[0] === 'a') return anlatimCiz(y[1], y[2], y[3]);
      if (y[0] === 's') return soruCiz();
    } catch (e) { E.innerHTML = ust('YKS Hazırlık') + `<div class="yh-kart yh-bos soluk">${esc(e.message || 'Açılamadı.')}</div><button type="button" class="birincil yh-genis" data-yh-yenile>Yeniden dene</button>`; }
  }
  function git(y) { H.yol = y; window.scrollTo(0, 0); ciz(); }
  function bagla() {
    C.el.onclick = e => {
      const t = e.target.closest('button'); if (!t || !C.el.contains(t) || t.disabled) return; const x = t.dataset;
      if (x.yhAlan) { H.alan = x.yhAlan; return ciz(); }
      if (x.yhZ) { D.z = x.yhZ === 'bana' ? 'bana' : +x.yhZ; D.sd = D.sy = 0; dYaz(); return ciz(); }
      if (x.yhDers) return git(['d', x.yhDers]);
      if (x.yhKonu != null) { const k = H.yol[1], j = +x.yhKonu, ko = H.ders[k].konular[j]; return git(['a', k, j, D.o[k + '/' + ko.id] ? Math.max(0, (ko.kartlar || []).length - 1) : 0]); }
      if (x.yhKart != null) return git(['a', H.yol[1], H.yol[2], +x.yhKart]);
      if (t.hasAttribute('data-yh-soru')) { oturumAc(H.yol[1], H.yol[2], false); return git(['s', H.yol[1], H.yol[2]]); }
      if (t.hasAttribute('data-yh-karisik')) { const k = H.yol[1]; H.ders[k].konular.forEach(ko => (ko.sorular || []).forEach(q => { q._konu = ko.ad; q._kart = q.k != null && ko.kartlar && ko.kartlar[q.k] ? ko.kartlar[q.k].b : ''; })); oturumAc(k, -1, true); return git(['s', k, -1]); }
      if (x.yhSik != null) return cevapla(+x.yhSik);
      if (t.hasAttribute('data-yh-sonraki')) { sonraki(); window.scrollTo(0, 0); return soruCiz(); }
      if (t.hasAttribute('data-yh-yeniden')) { const O = H.oturum; oturumAc(O.k, O.j, O.karisik); window.scrollTo(0, 0); return soruCiz(); }
      if (t.hasAttribute('data-yh-geri')) return geri();
      if (t.hasAttribute('data-yh-yenile')) { H.hata = ''; H.dizin = null; return ciz(); }
    };
  }
  // Bölümün Geri düğmesi: önce bu alanın içinde bir adım geri; en üstteyse false (ana sayfaya dönülür)
  function geri() {
    const y = H.yol; if (!y.length) return false;
    if (y[0] === 'd') git([]);
    else if (y[0] === 'a' || (y[0] === 's' && !(H.oturum && H.oturum.karisik))) git(['d', y[1]]);
    else if (y[0] === 's') git(['d', y[1]]);
    return true;
  }
  function ac(ctx) { C = ctx; dYukle(); bagla(); H.yol = []; if (!H.dizin) C.el.innerHTML = '<div class="kart soluk">Yükleniyor…</div>'; ciz(); }
  window.UmalYksH = { ac, geri, aktif: S => /^(9|1[0-2])-/.test((S && S.sinif) || '') };   // 2 Ocak 2027 (Ahmet): 9–12. sınıfların hepsi görür
})();
