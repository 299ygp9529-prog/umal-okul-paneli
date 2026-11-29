// K-1044: Bilgi Yarışması (öğrenci sayfası). Günün soruları geldiyse sayfa açılınca kendiliğinden başlar; başla tuşu yok.
// Her soruya 10 sn; süre sunucuda tutulur (umal_bilgi_ac / umal_bilgi_cevap). Doğru +100, yanlış −50, boş 0.
(() => {
  'use strict';
  let O = null, calisiyor = false, son = 0;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const bin = n => Number(n || 0).toLocaleString('tr-TR');
  const CSS = `
.bly,.bly *{box-sizing:border-box}
.bly{position:fixed;inset:0;z-index:9000;background:#0b1626;color:#fff;display:flex;flex-direction:column;overflow-y:auto;font:16px/1.45 -apple-system,"Segoe UI",system-ui,sans-serif}
.bly-ic{width:100%;max-width:560px;margin:0 auto;padding:22px 18px 30px;display:flex;flex-direction:column;flex:1}
.bly-ust{display:flex;align-items:center;justify-content:space-between;gap:12px}
.bly-tg{background:#22e8ff;color:#06121f;font-weight:800;font-size:13px;border-radius:999px;padding:4px 12px;white-space:nowrap}
.bly-sv{color:#9fb3cc;font-size:13px;white-space:nowrap;margin-right:auto}
.bly-ring{width:64px;height:64px;flex:none}
.bly-q{font-size:22px;font-weight:800;line-height:1.3;margin:22px 0 18px}
.bly-op{display:flex;align-items:center;gap:12px;width:100%;min-height:62px;margin-bottom:12px;border-radius:16px;border:1.5px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#fff;font-family:inherit;font-weight:700;font-size:17px;line-height:1.3;text-align:left;padding:10px 14px;cursor:pointer}
.bly-op b{width:36px;height:36px;border-radius:50%;background:#1d4f8f;display:grid;place-items:center;flex:none}
.bly-op.sec{border-color:#22e8ff;background:rgba(34,232,255,.12)}
.bly-op.ok{border-color:#3ef08a;background:rgba(62,240,138,.14)}.bly-op.ok b{background:#1f8a4c}
.bly-op.no{border-color:#ff6b7a;background:rgba(255,107,122,.12)}.bly-op.no b{background:#bb1826}
.bly-op[disabled]{cursor:default}
.bly-cap{font-size:13px;color:#9fb3cc;margin-top:6px}
.bly-pu{text-align:center;margin-top:18px}.bly-pu .s{font-size:56px;font-weight:800;line-height:1.1}
.bly-bt{width:100%;margin-top:22px;background:#22e8ff;color:#06121f;border:0;border-radius:14px;padding:15px;font-weight:800;font-size:17px;cursor:pointer}
.bly-bt.ik{background:transparent;color:#22e8ff;border:1.5px solid rgba(34,232,255,.7)}
.bly-ozet{text-align:center;margin:auto 0}.bly-ozet h2{font-size:24px;margin:0 0 8px}.bly-ozet p{color:#9fb3cc;margin:0}
.bly-hata{color:#ff8a95;margin-top:16px}`;
  function kur() {
    if (O) return O;
    if (!document.getElementById('bly-css')) { const st = document.createElement('style'); st.id = 'bly-css'; st.textContent = CSS; document.head.appendChild(st); }
    O = document.createElement('div'); O.className = 'bly'; O.setAttribute('role', 'dialog'); O.setAttribute('aria-label', 'Bilgi Yarışması');
    O.innerHTML = '<div class="bly-ic"></div>'; document.body.appendChild(O);
    try { document.documentElement.style.overflow = 'hidden'; } catch (e) {}
    return O;
  }
  function kapat() { if (O) { O.remove(); O = null; } try { document.documentElement.style.overflow = ''; } catch (e) {} calisiyor = false; }
  const ic = () => kur().querySelector('.bly-ic');
  function halka(kalan) {
    const c = 314, f = Math.max(0, Math.min(1, kalan / 10000)), renk = kalan <= 3000 ? '#ff6b7a' : kalan <= 5000 ? '#ffc526' : '#22e8ff';
    return `<svg class="bly-ring" viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" stroke="#26405f" stroke-width="12" fill="none"/><circle cx="60" cy="60" r="50" stroke="${renk}" stroke-width="12" fill="none" stroke-dasharray="${c}" stroke-dashoffset="${(c * (1 - f)).toFixed(1)}" transform="rotate(-90 60 60)" stroke-linecap="round"/><text x="60" y="78" text-anchor="middle" font-size="50" font-weight="800" fill="#fff">${Math.ceil(kalan / 1000)}</text></svg>`;
  }
  const HARF = ['A', 'B', 'C', 'D'];
  async function soruAc(o) {
    let r = null;
    try { ({ data: r } = await o.sb.rpc('umal_bilgi_ac', { p_no: o.no, p_kod: o.kod })); } catch (e) {}
    if (!r || !r.ok) { hata(o, (r && r.hata) || 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.'); return; }
    if (r.bitti) { ozet(o); return; }
    const bitis = performance.now() + (r.kalan_ms == null ? 10000 : r.kalan_ms);
    let secildi = false, zam = null;
    ic().innerHTML = `<div class="bly-ust"><span class="bly-tg">SORU ${r.sira} / 2</span><span class="bly-sv">${esc(r.kategori || '')} · Seviye ${r.seviye}</span><span class="bly-h"></span></div>
      <div class="bly-q">${esc(r.metin)}</div>
      ${r.siklar.map((s, i) => `<button class="bly-op" data-i="${i + 1}"><b>${HARF[i]}</b><span>${esc(s)}</span></button>`).join('')}
      <div class="bly-cap">Doğru +100 · Yanlış −50 · Boş 0</div><div class="bly-son"></div>`;
    const h = ic().querySelector('.bly-h'), dugmeler = [...ic().querySelectorAll('.bly-op')];
    const ciz = () => { const k = bitis - performance.now(); h.innerHTML = halka(Math.max(0, k)); return k; };
    const gonder = async secim => {
      if (secildi) return; secildi = true; clearInterval(zam);
      dugmeler.forEach(b => { b.disabled = true; if (secim && +b.dataset.i === secim) b.classList.add('sec'); });
      let c = null;
      for (let deneme = 0; deneme < 3 && !c; deneme++) { try { const { data } = await o.sb.rpc('umal_bilgi_cevap', { p_no: o.no, p_kod: o.kod, p_sira: r.sira, p_secim: secim }); if (data && data.ok) c = data; } catch (e) {} if (!c) await new Promise(z => setTimeout(z, 700)); }
      if (!c) { hata(o, 'Cevabın gönderilemedi. İnternet bağlantını kontrol edip sayfayı yeniden aç.'); return; }
      dugmeler.forEach(b => { const i = +b.dataset.i; if (i === c.dogru_sik) b.classList.add('ok'); else if (secim && i === secim) b.classList.add('no'); });
      const pu = c.puan || 0, renk = pu > 0 ? '#3ef08a' : pu < 0 ? '#ff6b7a' : '#9fb3cc';
      ic().querySelector('.bly-son').innerHTML = `<div class="bly-pu"><div class="s" style="color:${renk}">${pu > 0 ? '+' + pu : pu < 0 ? '−' + Math.abs(pu) : (c.bos ? 'Boş' : '0')}</div>
        <div class="bly-cap">${c.bos ? 'Süre doldu. ' : ''}Toplam: ${bin(c.toplam)}${c.sira ? ' · Okul sırası: ' + c.sira : ''}</div></div>
        <button class="bly-bt">${c.kalan > 0 ? 'Sıradaki soru' : 'Bitir'}</button>`;
      ic().querySelector('.bly-bt').onclick = () => { if (c.kalan > 0) soruAc(o); else ozet(o, c); };
    };
    dugmeler.forEach(b => b.onclick = () => gonder(+b.dataset.i));
    ciz(); zam = setInterval(() => { if (ciz() <= 0) gonder(null); }, 250);
  }
  async function ozet(o, c) {
    if (!c) { try { const { data } = await o.sb.rpc('umal_bilgi_durum', { p_no: o.no, p_kod: o.kod }); c = data || {}; } catch (e) { c = {}; } }
    ic().innerHTML = `<div class="bly-ozet"><h2>Bugünlük bu kadar</h2><p>Toplam puanın: <b style="color:#fff">${bin(c.toplam)}</b>${c.sira ? ' · Okul sırası: <b style="color:#fff">' + c.sira + '</b>' : ''}</p>
      <p style="margin-top:10px">Yarın akşam yeni sorular gelecek. Sıralama okul sitesinde: Okulun En Kültürlü Öğrencisi.</p><button class="bly-bt">Kapat</button></div>`;
    ic().querySelector('.bly-bt').onclick = kapat;
  }
  function hata(o, m) { ic().innerHTML = `<div class="bly-ozet"><h2>Bilgi Yarışması</h2><p class="bly-hata">${esc(m)}</p><button class="bly-bt ik">Kapat</button></div>`; ic().querySelector('.bly-bt').onclick = kapat; }
  // Sayfa açılınca / öne gelince: günün soruları geldiyse doğrudan ilk soru açılır
  async function denetle(g) {
    const k = g && g.kim ? g.kim() : null;   // o anki oturum (çıkış yapıldıysa boş)
    if (!k || !g.sb || !k.no || !k.kod || calisiyor || O) return;
    const o = { sb: g.sb, no: k.no, kod: k.kod };
    if (Date.now() - son < 20000) return; son = Date.now();
    if (document.getElementById('sifreEkran')) return;   // şifre belirleme ekranındayken bekle
    let d = null;
    try { ({ data: d } = await o.sb.rpc('umal_bilgi_durum', { p_no: o.no, p_kod: o.kod })); } catch (e) { return; }
    if (!d || !d.ok || !d.acik) return;
    calisiyor = true; kur(); soruAc(o);
  }
  let sonO = null;
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && sonO) denetle(sonO); });
  window.UmalBilgi = { denetle: o => { sonO = o; return denetle(o); }, kapat };
})();
