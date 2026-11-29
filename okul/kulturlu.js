/* K-1044: Okulun En Kültürlüleri (Atlas Bilgi Yarışması sıralaması). Herkese açık; öğrenci adı yalnız ad + soyadın baş harfi. */
(function () {
  var URL = 'https://ceqdghykweubeaokwadt.supabase.co/rest/v1/rpc/umal_bilgi_siralama', KEY = 'sb_publishable_YCctPAToPYgrvfeieRumPw_4SNsfaEZ';
  var kutu = document.getElementById('kulturlu'); if (!kutu) return;
  var donem = { sinif: 'hafta', ogrenci: 'hafta' }, onb = {};
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function bin(n) { return Number(n || 0).toLocaleString('tr-TR'); }
  function buyukKucuk(s) {   // "ELİF Y." -> "Elif Y."
    return String(s || '').split(' ').map(function (w) { return w ? w.charAt(0).toLocaleUpperCase('tr-TR') + w.slice(1).toLocaleLowerCase('tr-TR') : w; }).join(' ');
  }
  function al(tur, d) {
    var k = tur + '|' + d; if (onb[k]) return Promise.resolve(onb[k]);
    return fetch(URL, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_tur: tur, p_donem: d }) })
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { var l = (j && j.liste) || []; onb[k] = l; return l; }).catch(function () { return null; });
  }
  function ciz(tur) {
    var yer = kutu.querySelector('[data-ky="' + tur + '"]'); if (!yer) return;
    kutu.querySelectorAll('[data-kyd^="' + tur + '|"]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-kyd') === tur + '|' + donem[tur]); });
    al(tur, donem[tur]).then(function (l) {
      if (l === null) { kutu.style.display = 'none'; return; }   // sunucu hazır değilse bölüm hiç görünmez
      if (!l.length) { yer.innerHTML = '<div class="ky-bos">' + (donem[tur] === 'hafta' ? 'Bu hafta henüz puan alan yok.' : 'İlk puanlar çok yakında.') + '</div>'; return; }
      var ad = function (x) { return tur === 'sinif' ? esc(x.ad) : esc(buyukKucuk(x.ad)); };
      var alt = function (x) { return tur === 'sinif' ? bin(x.dogru) + ' doğru' : esc(x.sinif || ''); };
      var ilk = l.slice(0, 3), h = '<div class="kursu">';
      [1, 0, 2].forEach(function (i) { var x = ilk[i]; if (!x) { h += '<div></div>'; return; } h += '<div class="ks ks' + (i + 1) + '"><div class="m">' + (i + 1) + '</div><b>' + ad(x) + '</b><small>' + alt(x) + '</small><i>' + bin(x.puan) + '</i></div>'; });
      h += '</div>';
      l.slice(3).forEach(function (x, i) { h += '<div class="ksr"><em>' + (i + 4) + '.</em><b>' + ad(x) + '</b><span>' + alt(x) + '</span><strong>' + bin(x.puan) + '</strong></div>'; });
      yer.innerHTML = h;
    });
  }
  kutu.addEventListener('click', function (e) {
    var b = e.target.closest('[data-kyd]'); if (!b) return;
    var p = b.getAttribute('data-kyd').split('|'); donem[p[0]] = p[1]; ciz(p[0]);
  });
  ciz('sinif'); ciz('ogrenci');
})();
