/* 6 Aralık 2026: Özel ders planı — "BU HAFTANIN ÖDEVLERİ" (neon kart).
   Aynı kitaptaki (görevin "kaynak" alanı) ödevler tek kutuda, gün sırasıyla; kutu başında kitabın toplamı. Kaynağı boş olanlar "Kaynak belirtilmemiş".
   Günlük plan aynen kalır; bu kart yalnız özettir. Öğretmen ekranı (uygulama.js › rehPlanDuzenle) ve öğrenci ekranı (ogrenci.js › plCiz) kullanır.
   L: [{ ders, konu, soru, kaynak, g (0 = Pazartesi), d ('tam' | 'yarim' | 'kisa' | 'yok' | '') }]
   6 Aralık 2026 (gerçek plan): kitap adı çoğu zaman "kaynak"ta değil "ders" alanında ("Eyüp b ayt") ya da konunun başında
   ("Orijinal Ayt · Trigonometri · s. 114–119"). Kitap: kaynak → ders (genel ders adı değilse) → konunun ilk parçası; yoksa dersin adı.
   Büyük/küçük harf farkı aynı kitap sayılır. Kutu başlığı kitap, altında sayfalar. */
(function () {
  'use strict';
  const GUN = ['PZT', 'SAL', 'ÇAR', 'PER', 'CUM', 'CMT', 'PAZ'];
  const RENK = ['#22e8ff', '#ffd166', '#f08ab4', '#7be3a4', '#a68bff', '#ff9f5a'];
  const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const GENEL = ['türkçe', 'paragraf', 'matematik', 'problemler', 'geometri', 'fizik', 'kimya', 'biyoloji', 'edebiyat', 'tarih', 'coğrafya', 'felsefe',
    'din kültürü', 'ingilizce', 'soru çözümü', 'konu tekrarı', 'deneme sınavı', 'kitap okuma', 'ödev', 'deneme'];
  const kucuk = t => String(t || '').toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();
  const sayfaParca = t => /^(s\.|sayfa|sf\.?)\s*\d|^\d+\s*[–-]\s*\d+$|^\d+$/i.test(String(t).trim());
  // görev → { kitap, ayrinti }
  function kitapBul(x) {
    const k = String(x.kaynak || '').trim(), d = String(x.ders || '').trim(), konu = sayfaDuzelt(String(x.konu || '').trim());
    if (k) return { kitap: k, ayrinti: konu || d };
    if (d && !GENEL.includes(kucuk(d))) return { kitap: d, ayrinti: konu };
    const P = konu.split(/\s+·\s+/);
    if (P.length > 1 && !sayfaParca(P[0]) && !GENEL.includes(kucuk(P[0]))) return { kitap: P[0], ayrinti: P.slice(1).join(' · ') };
    return { kitap: d || 'Diğer', ayrinti: konu };
  }
  // aynı kitabın yazılışları arasından en düzgününü seç ("Eyüp b ayt" / "Eyüp B AYT" → büyük harfi çok olan)
  const guzelAd = L => L.slice().sort((a, b) => (b.match(/[A-ZÇĞİÖŞÜ]/g) || []).length - (a.match(/[A-ZÇĞİÖŞÜ]/g) || []).length)[0];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // simgeler: ders türüne göre (kitap · geometri · paragraf · deneme · genel)
  const IK = {
    kitap: '<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10"/>',
    geo: '<path d="M4 19 12 5l8 14z"/><path d="M8.5 19 12 12.5 15.5 19"/>',
    par: '<path d="M5 6h14M5 11h14M5 16h9"/>',
    den: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12l2 2 3-4"/>'
  };
  const ikon = (k, d) => { const t = (k + ' ' + d).toLocaleLowerCase('tr');
    return /deneme/.test(t) ? IK.den : /geometri/.test(t) ? IK.geo : /paragraf|türkçe/.test(t) ? IK.par : IK.kitap; };
  // 6 Aralık 2026: PDF'ten aktarımda tire kaybolunca sayfa aralığı "s. 124 · 27", "S. 123 · 126" gibi kaydolmuştu (124–127, 123–126 olmalı).
  // Gösterirken onarılır: "s. A · B" (B sayı, arkasında tire yok) → "s. A–B"; B kısaysa A'nın baş haneleri eklenir (124 · 27 → 124–127).
  // "s. 122–125 · 25–32" gibi iki ayrı aralığa dokunmaz.
  function sayfaDuzelt(t) {
    return String(t == null ? '' : t).replace(/\b[sS]\.\s*(\d{1,4})\s*·\s*(\d{1,4})(?!\s*[–-]\s*\d)(?!\d)/g, (m, a, b) => {
      let A = +a, B = +b;
      if (b.length < a.length && B <= A) { B = +(a.slice(0, a.length - b.length) + b); if (B < A) B += Math.pow(10, b.length); }
      return B > A && B - A <= 80 ? `s. ${A}–${B}` : m;
    });
  }
  // "s. 122–125", "122-128", "s. 199" → sayfa sayısı (sayfa yazılmamışsa 0)
  function sayfa(konu) {
    let n = 0; const t = sayfaDuzelt(konu || '');
    if (!/(^|\b)(s\.|sayfa|sf\.?)\s*\d/i.test(t) && !/^\s*\d+\s*[–-]\s*\d+\s*$/.test(t)) return 0;
    t.replace(/(\d+)\s*[–-]\s*(\d+)|(\d+)/g, (m, a, b, c) => { if (a) { const x = +a, y = +b; if (y >= x && y - x < 200) n += y - x + 1; } else if (c) n += 1; return m; });
    return n;
  }
  function stil() {
    if (document.getElementById('hoStil')) return;
    const s = document.createElement('style'); s.id = 'hoStil';
    s.textContent = `
.ho{position:relative;border-radius:20px;padding:16px 16px 12px;margin:14px 0;color:#e8f0fb;background:radial-gradient(120% 80% at 0% 0%,rgba(34,232,255,.16),transparent 55%),linear-gradient(160deg,#0f2340,#0b1830);
 border:2px solid #22e8ff;box-shadow:0 0 0 1px rgba(34,232,255,.25),0 0 22px rgba(34,232,255,.45),inset 0 0 26px rgba(34,232,255,.10)}
.ho-bas{display:flex;align-items:center;gap:10px 12px;flex-wrap:wrap}
.ho-bas h3{margin:0;font-weight:900;font-size:21px;letter-spacing:.06em;color:#bff9ff;text-shadow:0 0 6px #22e8ff,0 0 16px rgba(34,232,255,.8)}
.ho-bas .ho-t{color:#9fb3cc;font-size:13px}
.ho-oz{display:flex;gap:7px;margin-left:auto;flex-wrap:wrap}
.ho-oz span{background:rgba(34,232,255,.10);border:1px solid rgba(34,232,255,.45);border-radius:12px;padding:5px 11px;font-size:12.5px;color:#cfeff6}.ho-oz b{font-size:15.5px;color:#fff;margin-right:4px}
.ho-ilr{display:flex;align-items:center;gap:10px;margin:12px 0 2px}.ho-ilr i{flex:1;height:10px;border-radius:9px;background:#132b48;overflow:hidden;box-shadow:inset 0 0 0 1px rgba(34,232,255,.25)}
.ho-ilr em{display:block;height:100%;background:linear-gradient(90deg,#22e8ff,#3ef08a);box-shadow:0 0 12px #22e8ff}.ho-ilr b{color:#3ef08a;font-size:13.5px;white-space:nowrap}
.ho-ks{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px;margin-top:12px}
.ho-k{background:rgba(9,20,38,.75);border:1px solid #2a4468;border-radius:16px;overflow:hidden}
.ho-kb{display:flex;align-items:center;gap:10px;padding:10px 12px;border-bottom:1px solid #2a4468}
.ho-ik{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;flex:none;background:linear-gradient(145deg,var(--r),rgba(255,255,255,.08));box-shadow:0 0 12px var(--r)}
.ho-ik svg{width:18px;height:18px;fill:none;stroke:#06202a;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.ho-kb b{font-size:15px;color:#fff;overflow-wrap:anywhere}.ho-kb small{display:block;color:#9fb3cc;font-size:12px}
.ho-top{margin-left:auto;text-align:right;font-size:12px;color:#9fb3cc;white-space:nowrap}.ho-top b{display:block;font-size:15px;color:var(--r)}
.ho-o{display:flex;align-items:center;gap:10px;padding:8px 12px;border-bottom:1px dashed #1f3657;font-size:13px}.ho-o:last-child{border-bottom:0}
.ho-g{flex:none;width:40px;text-align:center;font-weight:800;font-size:11px;padding:3px 0;border-radius:8px;background:#132b48;color:#7ff6ff;border:1px solid rgba(34,232,255,.35)}
.ho-o .ho-x{flex:1;min-width:0;overflow-wrap:anywhere}.ho-o .ho-x small{display:block;color:#9fb3cc;font-size:11.5px}
.ho-d{flex:none;width:22px;height:22px;border-radius:7px;border:2px solid #2f4d74;display:grid;place-items:center;font-weight:900;font-size:13px}
.ho-d.tam{background:#3ef08a;border-color:#3ef08a;color:#06202a;box-shadow:0 0 10px rgba(62,240,138,.6)}.ho-d.yarim,.ho-d.kisa{border-color:#ffd166;color:#ffd166}.ho-d.yok{border-color:#ff6b6b;color:#ff6b6b}
@media (max-width:520px){.ho-ks{grid-template-columns:1fr}.ho-bas h3{font-size:18px}.ho-oz{margin-left:0}}`;
    document.head.appendChild(s);
  }
  function html(L, opt) {
    // 6 Aralık 2026: kartta yalnız kitap ödevleri — sayfası ya da soru sayısı olan görevler. Deneme, "Haftalık hedef" gibi satırlar ve sayfasız/sorusuz görevler gösterilmez (günlük planda durur).
    opt = opt || {}; L = (L || []).filter(x => x && !x.sil && !/hedef|deneme/i.test((x.ders || '') + ' ' + (x.konu || '') + ' ' + (x.kaynak || '')) && (sayfa(kitapBul(x).ayrinti) > 0 || +x.soru > 0));
    if (!L.length) return '';
    stil();
    const G = new Map();
    L.slice().sort((a, b) => (+a.g || 0) - (+b.g || 0)).forEach(x => { const b = kitapBul(x), key = kucuk(b.kitap);
      if (!G.has(key)) G.set(key, { adlar: [], L: [] }); const g = G.get(key); g.adlar.push(b.kitap); g.L.push(Object.assign({}, x, { _a: b.ayrinti })); });
    // kitap adı düzgün yazılır: AYT, TYT, 3D gibi kısaltmalar büyük, öteki sözcüklerin ilk harfi büyük ("3d tyt" → "3D TYT", "Üçdörtbeş geometri" → "Üçdörtbeş Geometri")
    const duzgun = t => t.split(/\s+/).map(w => /\d/.test(w) || /^(ayt|tyt|yks|lgs|ydt|kpss|ab|b|a)$/i.test(w) ? w.toLocaleUpperCase('tr') : w.charAt(0).toLocaleUpperCase('tr') + w.slice(1)).join(' ');
    G.forEach(g => { g.ad = duzgun(guzelAd(g.adlar)); });
    const puan = d => ({ tam: 1, yarim: .5, kisa: .5 }[d] || 0);
    const topSoru = L.reduce((t, x) => t + (+x.soru || 0), 0), topSayfa = L.reduce((t, x) => t + sayfa(x.konu), 0);
    const yuzde = Math.round(L.reduce((t, x) => t + puan(x.d), 0) * 100 / L.length);
    let tarih = '';
    if (opt.hafta instanceof Date) { const a = opt.hafta, b = new Date(a); b.setDate(b.getDate() + 6); tarih = `${a.getDate()}${a.getMonth() !== b.getMonth() ? ' ' + AY[a.getMonth()] : ''}–${b.getDate()} ${AY[b.getMonth()]}`; }
    let i = 0;
    const kutu = k => {
      const r = RENK[i++ % RENK.length], dersler = [...new Set(k.L.map(x => x.ders).filter(d => d && GENEL.includes(kucuk(d)) && kucuk(d) !== kucuk(k.ad)))];
      const so = k.L.reduce((t, x) => t + (+x.soru || 0), 0), sa = k.L.reduce((t, x) => t + sayfa(x._a), 0), gun = new Set(k.L.map(x => +x.g)).size;
      return `<div class="ho-k" style="--r:${r}"><div class="ho-kb"><span class="ho-ik"><svg viewBox="0 0 24 24">${ikon(k.ad, dersler.join(' '))}</svg></span><div><b>${esc(k.ad)}</b><small>${esc(dersler.join(' · '))}</small></div>
        <div class="ho-top"><b>${sa ? sa + ' sayfa' : so ? so + ' soru' : k.L.length + ' ödev'}</b>${gun} gün${sa && so ? ' · ' + so + ' soru' : ''}</div></div>
        ${k.L.map(x => `<div class="ho-o"><span class="ho-g">${GUN[+x.g] || ''}</span><span class="ho-x">${esc(x._a || (+x.soru ? +x.soru + ' soru' : k.ad))}${x._a && +x.soru ? `<small>${+x.soru} soru</small>` : ''}</span><span class="ho-d ${x.d || ''}" title="${esc({ tam: 'Yaptı', yarim: 'Yarısını yaptı', kisa: 'Kısa hâlini yaptı', yok: 'Yapamadı' }[x.d] || 'İşaretlenmedi')}">${{ tam: '✓', yarim: '½', kisa: '½', yok: '✕' }[x.d] || ''}</span></div>`).join('')}</div>`;
    };
    return `<div class="ho"><div class="ho-bas"><h3>BU HAFTANIN ÖDEVLERİ</h3>${tarih ? `<span class="ho-t">${tarih}</span>` : ''}
      <div class="ho-oz"><span><b>${G.size}</b>kitap</span><span><b>${L.length}</b>ödev</span>${topSayfa ? `<span><b>${topSayfa}</b>sayfa</span>` : ''}${topSoru ? `<span><b>${topSoru}</b>soru</span>` : ''}</div></div>
      ${opt.ilerleme === false ? '' : `<div class="ho-ilr"><i><em style="width:${yuzde}%"></em></i><b>%${yuzde} tamamlandı</b></div>`}
      <div class="ho-ks">${[...G.values()].map(kutu).join('')}</div></div>`;
  }
  window.UmalHaftaOdev = { html, sayfa, sayfaDuzelt };
})();
