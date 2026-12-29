/* Liderlik Laboratuvarı (telefon/panel, 19 Aralık 2026): Karar Anı ve Mentor. Tahtadaki oyunların aynı durumları ve hikâyeleri (oyun/liderlik.json).
   Tahtada sınıf oylar; telefonda öğrenci kendi kararını verir. Hiçbir şey sunucuya gitmez; Mentor'daki en iyi yüzdeler yalnız bu telefonda tutulur.
   Kullanım: UmalLiderlik.ac({ kok, oyun: 'karar' | 'mentor', baslik }) ; UmalLiderlik.kapat() */
(function () {
  const BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^/]*$/, '') : 'oyun/';
  const RENK = ['#22e8ff', '#fbbf24', '#f472b6'], MR = { 2: '#3ef08a', 1: '#fbbf24', 0: '#ff6b6b' }, ME = { 2: 'En iyi yol', 1: 'Orta yol', 0: 'Zayıf yol' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const karistir = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let V = null, yuk = null; const K = { kok: null, oyun: '', baslik: null, sira: [], ix: 0, secim: null, dizi: [0, 1, 2], hi: 0, adim: 0, puan: 0, sec: [], ek: 'menu' };
  const yukle = () => V ? Promise.resolve(V) : (yuk || (yuk = fetch(BASE + 'liderlik.json?v=20261219').then(r => r.json()).then(d => (V = d))));
  const rekor = { oku() { try { return JSON.parse(localStorage.getItem('umalMentor') || '{}'); } catch (e) { return {}; } }, yaz(o) { try { localStorage.setItem('umalMentor', JSON.stringify(o)); } catch (e) {} } };
  // 29 Aralık 2026: tek Geri — öğrenci uygulamasında (dis) hikâyenin içindeyken üstteki Geri bu gizli düğmeye basar, hikâye listesine döner
  const GZ = () => K.dis && K.oyun === 'mentor' && K.ek !== 'menu' ? '<button data-ld="mmenu" data-geri data-dis style="display:none" aria-hidden="true" tabindex="-1"></button>' : '';
  const ust = alt => GZ() + `<div class="ld-ust"><span class="ld-etk">LİDERLİK LABORATUVARI</span>${alt ? `<span class="ld-ilerle">${alt}</span>` : ''}</div>`;
  // ---- Karar Anı: [kategori, durum, [[seçenek, sonuç] ×3], tartışma sorusu]
  function kararCiz() {
    const d = V.karar[K.sira[K.ix]], [kat, durum, sec, soru] = d;
    let h = `<div class="ld">${ust(`${K.ix + 1} / ${K.sira.length}`)}<div class="ld-kat">${esc(kat)}</div><div class="ld-durum">${esc(durum)}</div>`;
    if (K.secim == null) h += '<div class="ld-bas">Sen olsan ne yapardın?</div>' + K.dizi.map((k, i) => `<button class="ld-s" data-ld="sec" data-k="${k}" style="--r:${RENK[i]}"><i>${'ABC'[i]}</i>${esc(sec[k][0])}</button>`).join('');
    else { h += `<div class="ld-kart"><small>Senin kararın</small><b>${esc(sec[K.secim][0])}</b><p>${esc(sec[K.secim][1])}</p></div><div class="ld-bas">Öteki yollar ne getirirdi?</div>`
      + K.dizi.filter(k => k !== K.secim).map(k => `<div class="ld-kart soluk"><b>${esc(sec[k][0])}</b><p>${esc(sec[k][1])}</p></div>`).join('')
      + `<div class="ld-kart soru"><small>Düşün</small><b>${esc(soru)}</b></div><button class="ld-b ana" data-ld="baska">Başka durum</button>`; }
    K.kok.innerHTML = h + '</div>';
  }
  // ---- Mentor: [ad, amaç, giriş, ideal, adımlar [[olay, kötü ek, iyi ek, [[seçenek, puan, sonuç] ×3], neden] ×8], finaller ×4]
  function mentorMenu() {
    const R = rekor.oku(); K.ek = 'menu';
    K.kok.innerHTML = `<div class="ld">${ust('')}<div class="ld-bas" style="margin-top:4px">Bir hikâye seç</div>` + V.mentor.map((m, i) => `<button class="ld-hk" data-ld="hk" data-i="${i}"><b>${esc(m[0])}</b><span>Hedef: ${esc(m[1])}</span>${R[i] != null ? `<em>En iyi sonucun %${R[i]}</em>` : ''}</button>`).join('') + '<div class="ld-not">Her hikâyede 8 karar verirsin. En iyi yollar hedefe ulaştırır. Sonuçlar yalnız bu telefonda tutulur.</div></div>';
  }
  function mentorGiris() { const m = V.mentor[K.hi]; K.ek = 'giris'; K.kok.innerHTML = `<div class="ld">${ust('')}<h2 class="ld-h">${esc(m[0])}</h2><div class="ld-durum">${esc(m[2])}</div><div class="ld-kart"><small>Hedef</small><b>${esc(m[1])}</b></div><button class="ld-b ana" data-ld="mbasla">Başla</button><button class="ld-b" data-ld="mmenu">Başka hikâye</button></div>`; }
  const nokta = n => { const t = V.mentor[K.hi][4].length; return '●'.repeat(Math.min(n, t)) + '○'.repeat(Math.max(0, t - n)); };
  function mentorKarar() {
    const m = V.mentor[K.hi], a = m[4][K.adim]; K.ek = 'karar'; K.dizi = karistir([0, 1, 2]);
    const ek = K.adim > 0 ? (K.puan * 10 >= K.adim * 2 * 6 ? a[2] : a[1]) : '';
    K.kok.innerHTML = `<div class="ld">${ust(nokta(K.adim))}<div class="ld-kat">${esc(m[0])} · ${K.adim + 1}. adım</div><div class="ld-durum">${esc(a[0] + ek)}</div><div class="ld-bas">Ne yaparsın?</div>`
      + K.dizi.map((k, i) => `<button class="ld-s" data-ld="msec" data-k="${k}" style="--r:${RENK[i]}"><i>${'ABC'[i]}</i>${esc(a[3][k][0])}</button>`).join('') + `<div class="ld-not">Hedef: ${esc(m[1])}</div></div>`;
  }
  function mentorSonuc(k) {
    const m = V.mentor[K.hi], s = m[4][K.adim][3][k]; K.puan += s[1]; K.sec.push(k); K.adim++; const son = K.adim >= m[4].length; K.ek = 'sonuc';
    K.kok.innerHTML = `<div class="ld">${ust(nokta(K.adim))}<div class="ld-kart"><small>Kararın</small><b>${esc(s[0])}</b><p>${esc(s[2])}</p></div><button class="ld-b ana" data-ld="${son ? 'mfinal' : 'mdevam'}">${son ? 'Sonucu öğren' : 'Devam'}</button></div>`;
  }
  function mentorFinal() {
    const m = V.mentor[K.hi], n = m[4].length, y = Math.round(100 * K.puan / (2 * n)), son = m[5][y < 30 ? 0 : y < 60 ? 1 : y < 85 ? 2 : 3], R = rekor.oku(); K.ek = 'final';
    if (R[K.hi] == null || y > R[K.hi]) { R[K.hi] = y; rekor.yaz(R); }
    const yol = m[4].map((a, i) => { const k = K.sec[i], p = a[3][k][1], en = a[3].find(x => x[1] === 2);
      return `<div class="ld-yol"><span style="color:${MR[p]}">${i + 1}. adım · ${ME[p]}</span><p>Seçimin: ${esc(a[3][k][0])}</p>${p !== 2 ? `<p class="iyi">En iyi yol: ${esc(en[0])}</p><p class="neden">${esc(a[4])}</p>` : ''}</div>`; }).join('');
    const r = 34, c = 2 * Math.PI * r;
    K.kok.innerHTML = `<div class="ld">${ust('')}<div class="ld-fin"><svg viewBox="0 0 84 84"><circle cx="42" cy="42" r="${r}" fill="none" stroke="#3a2d12" stroke-width="9"/><circle cx="42" cy="42" r="${r}" fill="none" stroke="#fbbf24" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(c * y / 100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 42 42)"/><text x="42" y="48" text-anchor="middle" font-size="18" font-weight="800" fill="#fff">%${y}</text></svg><div><b>Hedefe %${y} ulaştın</b><p>${esc(son)}</p></div></div>`
      + `<div class="ld-kart"><small>Olması gereken sonuç</small><b>${esc(m[3])}</b></div><div class="ld-bas">Yolun</div>${yol}<button class="ld-b ana" data-ld="mbasla">Yeniden oyna</button><button class="ld-b" data-ld="mmenu">Başka hikâye</button></div>`;
  }
  function tik(e) {
    const b = e.target.closest('[data-ld]'); if (!b || !K.kok.contains(b)) return; const a = b.dataset.ld; window.scrollTo(0, 0);
    if (a === 'sec') { K.secim = +b.dataset.k; kararCiz(); } else if (a === 'baska') { K.ix = (K.ix + 1) % K.sira.length; if (!K.ix) karistir(K.sira); K.secim = null; K.dizi = karistir([0, 1, 2]); kararCiz(); }
    else if (a === 'hk') { K.hi = +b.dataset.i; mentorGiris(); } else if (a === 'mmenu') mentorMenu();
    else if (a === 'mbasla') { K.adim = 0; K.puan = 0; K.sec = []; mentorKarar(); } else if (a === 'msec') mentorSonuc(+b.dataset.k); else if (a === 'mdevam') mentorKarar(); else if (a === 'mfinal') mentorFinal();
  }
  const CSS = `.ld{max-width:640px;margin:0 auto;color:#f2f7ff}.ld-ust{display:flex;align-items:center;gap:10px;margin-bottom:12px}.ld-etk{background:#fbbf24;color:#1a1200;font-weight:800;font-size:11px;letter-spacing:.06em;padding:5px 12px;border-radius:999px}
.ld-ilerle{margin-left:auto;color:#fbbf24;letter-spacing:3px;font-size:13px}.ld-kat{color:#fbbf24;font-weight:800;font-size:13px;margin-bottom:6px}.ld-h{margin:0 0 8px;font-size:22px}
.ld-durum{font-size:17px;font-weight:700;line-height:1.45;margin-bottom:14px}.ld-bas{font-weight:800;font-size:14px;color:#c9b98a;margin:14px 2px 8px}
.ld-s{display:flex;gap:10px;align-items:flex-start;width:100%;text-align:left;font:inherit;font-size:14.5px;line-height:1.4;color:#f2f7ff;background:#1c160b;border:1.4px solid var(--r);border-radius:16px;padding:12px 14px;margin-bottom:10px;cursor:pointer}
.ld-s i{font-style:normal;font-weight:800;color:var(--r);flex:none}.ld-kart{background:#1c160b;border:1px solid #5a4620;border-radius:16px;padding:12px 14px;margin-bottom:10px}.ld-kart small{display:block;color:#c9b98a;font-weight:700;font-size:12px}
.ld-kart b{display:block;font-size:14.5px;margin-top:2px}.ld-kart p{margin:6px 0 0;font-size:14px;line-height:1.5;color:#e9dfc4}.ld-kart.soluk{opacity:.78}.ld-kart.soru{border-color:#fbbf24}
.ld-b{display:block;width:100%;background:#2a2112;border:1px solid #5a4620;border-radius:14px;padding:13px;margin-top:10px;color:#fff;font:inherit;font-size:15.5px;font-weight:700;cursor:pointer}.ld-b.ana{background:#fbbf24;border-color:#fbbf24;color:#1a1200}
.ld-hk{display:block;width:100%;text-align:left;font:inherit;color:#f2f7ff;background:#1c160b;border:1px solid #5a4620;border-radius:16px;padding:12px 14px;margin-bottom:10px;cursor:pointer}.ld-hk b{display:block;font-size:15.5px}.ld-hk span{display:block;color:#c9b98a;font-size:13px;margin-top:3px;line-height:1.4}.ld-hk em{display:block;font-style:normal;color:#3ef08a;font-size:12.5px;font-weight:700;margin-top:4px}
.ld-not{color:#9f9478;font-size:12.5px;text-align:center;margin:10px 4px}.ld-fin{display:flex;gap:14px;align-items:center;margin-bottom:12px}.ld-fin svg{width:88px;height:88px;flex:none}.ld-fin b{font-size:17px}.ld-fin p{margin:6px 0 0;font-size:14px;line-height:1.5;color:#e9dfc4}
.ld-yol{border-top:1px solid #3a2d12;padding:9px 2px}.ld-yol span{font-weight:800;font-size:13px}.ld-yol p{margin:4px 0 0;font-size:13.5px;line-height:1.45}.ld-yol .iyi{color:#3ef08a}.ld-yol .neden{color:#c9b98a}
@media (min-width:1101px){.ld{max-width:760px}}`;
  window.UmalLiderlik = {
    async ac(o) {
      K.kok = o.kok; K.oyun = o.oyun; K.dis = !!o.dis; K.ek = ''; if (!document.getElementById('ldStil')) { const s = document.createElement('style'); s.id = 'ldStil'; s.textContent = CSS; document.head.appendChild(s); }
      K.kok.innerHTML = '<div class="ld"><div class="ld-not">Yükleniyor…</div></div>';
      try { await yukle(); } catch (e) { K.kok.innerHTML = '<div class="ld"><div class="ld-not">Yüklenemedi; bağlantını kontrol et.</div></div>'; return; }
      K.kok.onclick = tik;
      if (K.oyun === 'karar') { K.sira = karistir(V.karar.map((_, i) => i)); K.ix = 0; K.secim = null; K.dizi = karistir([0, 1, 2]); kararCiz(); } else mentorMenu();
    },
    kapat() { if (K.kok) { K.kok.onclick = null; K.kok.innerHTML = ''; } }
  };
})();
