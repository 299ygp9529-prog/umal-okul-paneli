/* K-1315 (22 Aralık 2026): Ahmet "Bu gri ekran ne Atlasa uygun olacak" — önizleme onayı "Kur ve yayınla".
   Bilgisayarda (fare ve 761 px üstü) bütün açılır listeler (<select>) Mac/Windows'un gri menüsü yerine Atlas'ın koyu listesini açar.
   Seçim yine asıl <select> üzerinde yapılır (selectedIndex + input/change olayı), bu yüzden her ekranın kendi kaydetme işi aynen çalışır.
   Telefon, dokunmatik tahta, çoklu seçim ve kapalı listeler dokunulmaz; klavye ile seçim (Tab + oklar) tarayıcının kendisinde kalır. */
(function () {
  if (window.__atlasSecim) return; window.__atlasSecim = true;
  var mq = window.matchMedia ? matchMedia('(pointer: fine) and (min-width: 761px)') : null;
  var acik = null; // { sel, kutu, sat: [], i }
  function uygun(s) { return s && s.tagName === 'SELECT' && !s.multiple && !(s.size > 1) && !s.disabled && mq && mq.matches && !s.closest('[data-yerel-secim]'); }
  function kapat(odak) { if (!acik) return; var a = acik; acik = null; a.kutu.remove(); a.sel.classList.remove('asl-acik'); if (odak) try { a.sel.focus({ preventScroll: true }); } catch (e) {} }
  function sec(a, i) {
    var o = a.sat[i] && a.sat[i].o; if (!o || o.disabled) return;
    if (a.sel.selectedIndex !== o.index) {
      a.sel.selectedIndex = o.index;
      a.sel.dispatchEvent(new Event('input', { bubbles: true }));
      a.sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    kapat(true);
  }
  function isaretle(a, i) { a.sat.forEach(function (r, k) { r.el.classList.toggle('asl-uzer', k === i); }); a.i = i; var el = a.sat[i] && a.sat[i].el; if (el) el.scrollIntoView({ block: 'nearest' }); }
  function ac(s) {
    kapat(false);
    var kutu = document.createElement('div'); kutu.className = 'asl-liste'; kutu.setAttribute('role', 'listbox');
    var sat = [], secili = -1;
    Array.prototype.forEach.call(s.children, function (c) {
      var ekle = function (o, ic) {
        if (o.hidden) return;
        var d = document.createElement('div'); d.className = 'asl-sat' + (ic ? ' asl-ic' : '') + (o.disabled ? ' asl-kapali' : ''); d.setAttribute('role', 'option');
        var y = document.createElement('span'); y.textContent = o.label || o.text; d.appendChild(y);
        if (o.selected) { d.classList.add('asl-secili'); d.setAttribute('aria-selected', 'true'); secili = sat.length; }
        var k = sat.length; d.addEventListener('mousedown', function (e) { e.preventDefault(); }); d.addEventListener('click', function () { sec(acik, k); });
        d.addEventListener('mousemove', function () { if (acik && acik.i !== k && !o.disabled) isaretle(acik, k); });
        sat.push({ o: o, el: d }); kutu.appendChild(d);
      };
      if (c.tagName === 'OPTGROUP') { var b = document.createElement('div'); b.className = 'asl-grup'; b.textContent = c.label; kutu.appendChild(b); Array.prototype.forEach.call(c.children, function (o) { ekle(o, true); }); }
      else if (c.tagName === 'OPTION') ekle(c, false);
    });
    if (!sat.length) return false;
    var cs = getComputedStyle(s); kutu.style.fontFamily = cs.fontFamily; kutu.style.fontSize = Math.min(parseFloat(cs.fontSize) || 13, 14) + 'px';   // K-1316: liste, açıldığı kutunun yazısıyla aynı boyda
    document.body.appendChild(kutu);
    var r = s.getBoundingClientRect(), vh = innerHeight, vw = innerWidth, w = Math.max(r.width, 180);
    kutu.style.minWidth = w + 'px'; kutu.style.maxWidth = Math.max(w, Math.min(480, vw - 16)) + 'px';
    var alt = vh - r.bottom - 8, ust = r.top - 8, h = Math.min(kutu.scrollHeight, 340);
    var asagi = alt >= h || alt >= ust; var mh = Math.max(120, Math.min(340, asagi ? alt - 6 : ust - 6));
    kutu.style.maxHeight = mh + 'px';
    var kh = Math.min(kutu.scrollHeight, mh);
    kutu.style.top = (asagi ? r.bottom + 6 : r.top - 6 - kh) + 'px';
    var sol = Math.min(r.left, vw - kutu.offsetWidth - 8); kutu.style.left = Math.max(8, sol) + 'px';
    s.classList.add('asl-acik');
    acik = { sel: s, kutu: kutu, sat: sat, i: -1 };
    isaretle(acik, secili >= 0 ? secili : 0);
    return true;
  }
  document.addEventListener('mousedown', function (e) {
    if (acik && acik.kutu.contains(e.target)) return;
    var s = e.target.closest ? e.target.closest('select') : null;
    if (acik && s === acik.sel) { e.preventDefault(); kapat(true); return; }
    kapat(false);
    if (e.button !== 0 || !uygun(s)) return;
    e.preventDefault();
    try { s.focus({ preventScroll: true }); } catch (x) {}
    ac(s);
  }, true);
  document.addEventListener('keydown', function (e) {
    if (!acik) return;
    var a = acik, n = a.sat.length, i = a.i;
    var ilerle = function (adim) { var j = i; for (var t = 0; t < n; t++) { j = (j + adim + n) % n; if (!a.sat[j].o.disabled) break; } isaretle(a, j); };
    if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); kapat(true); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); ilerle(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); ilerle(-1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sec(a, i); }
  }, true);
  window.addEventListener('scroll', function (e) { if (acik && !acik.kutu.contains(e.target)) kapat(false); }, true);
  window.addEventListener('resize', function () { kapat(false); });
  window.addEventListener('blur', function () { kapat(false); });
})();
