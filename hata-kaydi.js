/* P4 (12 Aralık 2026): tarayıcıda çıkan JavaScript hatalarını Supabase'e yazar (umal_istemci_hata_yaz).
   Yalnız teknik bilgi gider: uygulama, ?v= damgası, sayfa yolu, hata metni, dosya:satır, tarayıcı. Ad, e-posta, içerik gitmez.
   Sayfa kendi istemcisini kurunca atlasHata.bagla(sb, 'panel' | 'ogrenci') çağırır; o ana kadarki hatalar bekletilir.
   Bir sayfa açılışında en çok 10 hata, aynı hata bir kez gönderilir. Kaydın kendisi hata verirse sessizce geçilir. */
(function () {
  if (window.atlasHata) return;
  var bekleyen = [], gorulen = {}, gonderilen = 0, sb = null, uyg = null;
  function surum() { try { var s = document.querySelector('script[src*="uygulama.js?v="],script[src*="ogrenci.js?v="]'); return s ? (s.getAttribute('src').split('?v=')[1] || '') : ''; } catch (e) { return ''; } }
  function gonder(h) {
    if (!sb) { if (bekleyen.length < 10) bekleyen.push(h); return; }
    if (gonderilen >= 10) return; gonderilen++;
    try {
      sb.rpc('umal_istemci_hata_yaz', { p_uygulama: uyg, p_surum: surum(), p_sayfa: location.pathname, p_mesaj: h.m, p_konum: h.k, p_tarayici: (navigator.userAgent || '').slice(0, 160) })
        .then(function () {}, function () {});
    } catch (e) {}
  }
  function al(m, k) {
    m = String(m || '').slice(0, 300); if (!m) return;
    var anahtar = m + '|' + (k || ''); if (gorulen[anahtar]) return; gorulen[anahtar] = 1;
    gonder({ m: m, k: k || null });
  }
  addEventListener('error', function (e) {
    if (!e || e.target !== window && e.target && e.target.tagName) return;   // resim/dosya yüklenemedi: sayılmaz
    var k = e.filename ? String(e.filename).replace(location.origin, '').split('?')[0] + ':' + (e.lineno || 0) + ':' + (e.colno || 0) : null;
    al((e.error && e.error.name ? e.error.name + ': ' : '') + (e.message || (e.error && e.error.message) || ''), k);
  }, true);
  addEventListener('unhandledrejection', function (e) {
    var r = e && e.reason, m = r && (r.message || r.error_description || r.msg) || String(r || '');
    var y = r && r.stack ? (String(r.stack).split('\n').filter(function (s) { return s.indexOf(location.origin) >= 0; })[0] || '') : '';
    var k = y ? y.replace(/^.*?\(?(https?:\/\/[^)]+)\)?\s*$/, '$1').replace(location.origin, '').replace(/\?[^:]*/, '') : null;
    al('Promise: ' + m, k);
  });
  window.atlasHata = { bagla: function (istemci, uygulama) { if (sb || !istemci || !istemci.rpc) return; sb = istemci; uyg = uygulama; var b = bekleyen; bekleyen = []; b.forEach(gonder); } };
})();
