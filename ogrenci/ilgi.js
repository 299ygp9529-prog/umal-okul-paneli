// 17 Aralık 2026: İlgi alanı grupları (öğrenci sayfası). Öğrenci en çok 3 gruba katılır; grupta yalnız duyuru ve üye listesi (ad + sınıf) vardır.
// Öğrenci mesajı yoktur. Yeni ilgi alanı önerisi yönetim onayına gider. Tam ekran katman; ek polling yok, her işlem tek RPC.
(() => {
  'use strict';
  let O = null, A = null, G = null, mesgul = false;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CSS = `
.ilg,.ilg *{box-sizing:border-box}
.ilg{position:fixed;inset:0;z-index:9000;background:#0b1626;color:#fff;overflow-y:auto;font:16px/1.45 -apple-system,"Segoe UI",system-ui,sans-serif}
.ilg-ic{width:100%;max-width:560px;margin:0 auto;padding:18px 16px 36px}
.ilg-ust{display:flex;align-items:center;gap:12px;margin-bottom:14px}
.ilg-geri{width:42px;height:42px;flex:none;border-radius:12px;border:1.5px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);display:grid;place-items:center;cursor:pointer;padding:0}
.ilg-geri svg{width:20px;height:20px;fill:none;stroke:#cfe0f5;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.ilg h1{font-size:22px;margin:0;font-weight:800}
.ilg h2{font-size:15px;margin:22px 0 10px;color:#9fb3cc;font-weight:700}
.ilg-not{color:#9fb3cc;font-size:13px;margin:0 0 14px}
.ilg-cip{display:flex;flex-wrap:wrap;gap:8px}
.ilg-c{border:1.5px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#fff;border-radius:999px;padding:9px 15px;font-size:15px;cursor:pointer}
.ilg-c.sec{border-color:#22e8ff;background:rgba(34,232,255,.14);color:#22e8ff;font-weight:700}
.ilg-c.bek{border-style:dashed;color:#9fb3cc;cursor:default}
.ilg-c[disabled]{opacity:.45;cursor:default}
.ilg-k{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;text-align:left;border:1.5px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#fff;border-radius:16px;padding:14px 16px;margin-bottom:10px;cursor:pointer}
.ilg-k b{display:block;font-size:17px}.ilg-k small{color:#9fb3cc;font-size:13px}
.ilg-k i{font-style:normal;color:#22e8ff;font-weight:800;font-size:14px;white-space:nowrap}
.ilg-ekle{display:flex;gap:8px;margin-top:12px}
.ilg-ekle input{flex:1;min-width:0;border-radius:12px;border:1.5px solid rgba(255,255,255,.22);background:rgba(255,255,255,.06);color:#fff;padding:11px 13px;font-size:16px}
.ilg-b{background:#22e8ff;color:#06121f;border:0;border-radius:12px;padding:11px 16px;font-weight:800;font-size:15px;cursor:pointer}
.ilg-b.ik{background:transparent;color:#ff8a95;border:1.5px solid rgba(255,138,149,.6);width:100%;margin-top:22px;padding:13px}
.ilg-d{border-left:3px solid #22e8ff;background:rgba(255,255,255,.06);border-radius:0 12px 12px 0;padding:10px 13px;margin-bottom:10px}
.ilg-d p{margin:0;white-space:pre-wrap}.ilg-d small{color:#9fb3cc;font-size:12px}
.ilg-u{display:flex;justify-content:space-between;gap:10px;padding:9px 2px;border-bottom:1px solid rgba(255,255,255,.1)}
.ilg-u span{color:#9fb3cc}
.ilg-h{color:#ff8a95;margin-top:12px}`;
  const HATA = { en_cok_3: 'En çok 3 gruba katılabilirsin. Önce birinden ayrıl.', var: 'Bu ilgi alanı zaten var.', cok_oneri: 'Aynı anda en çok 2 öneri bekleyebilir.', kisa: 'Ad çok kısa.', uye_degil: 'Bu gruba üye değilsin.' };
  function kur() {
    if (O) return O;
    if (!document.getElementById('ilg-css')) { const st = document.createElement('style'); st.id = 'ilg-css'; st.textContent = CSS; document.head.appendChild(st); }
    O = document.createElement('div'); O.className = 'ilg'; O.setAttribute('role', 'dialog'); O.setAttribute('aria-label', 'İlgi alanlarım');
    O.innerHTML = '<div class="ilg-ic"></div>'; document.body.appendChild(O);
    try { document.documentElement.style.overflow = 'hidden'; } catch (e) {}
    return O;
  }
  function kapat() { if (O) { O.remove(); O = null; } try { document.documentElement.style.overflow = ''; } catch (e) {} G = null; }
  const ic = () => kur().querySelector('.ilg-ic');
  const GERI = '<button class="ilg-geri" data-g aria-label="Geri"><svg viewBox="0 0 24 24"><path d="m14.5 6-6 6 6 6"/></svg></button>';
  const zaman = t => { try { return new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }); } catch (e) { return ''; } };
  async function rpc(ad, p) {
    const { data, error } = await A.sb.rpc(ad, Object.assign({ p_no: A.no(), p_kod: A.kod() }, p || {}));
    if (error) throw error; return data || {};
  }
  async function liste(hata) {
    ic().innerHTML = GERI + '<div class="ilg-not">Yükleniyor…</div>';
    let d; try { d = await rpc('umal_ilgi_liste'); } catch (e) { ic().innerHTML = '<div class="ilg-ust">' + GERI + '<h1>İlgi alanlarım</h1></div><div class="ilg-h">Yüklenemedi; bağlantını kontrol et.</div>'; return; }
    if (d.hata) { ic().innerHTML = '<div class="ilg-ust">' + GERI + '<h1>İlgi alanlarım</h1></div><div class="ilg-h">Oturumun doğrulanamadı.</div>'; return; }
    const L = d.ilgiler || [], on = L.filter(x => x.durum === 'onayli'), ben = on.filter(x => x.benim), bek = L.filter(x => x.durum === 'oneri'), dolu = ben.length >= 3;
    ic().innerHTML = '<div class="ilg-ust">' + GERI + '<h1>İlgi alanlarım</h1></div>'
      + '<p class="ilg-not">En çok 3 ilgi alanı seç. Aynı ilgi alanındaki arkadaşlarını ad ve sınıfıyla görürsün; grupta mesajlaşma yoktur.</p>'
      + '<div class="ilg-cip">' + on.map(x => `<button class="ilg-c ${x.benim ? 'sec' : ''}" data-i="${x.id}" ${!x.benim && dolu ? 'disabled' : ''}>${esc(x.ad)}</button>`).join('')
      + bek.map(x => `<span class="ilg-c bek">${esc(x.ad)} · onay bekliyor</span>`).join('') + '</div>'
      + '<div class="ilg-ekle"><input id="ilgAd" maxlength="40" placeholder="Yeni ilgi alanı öner"><button class="ilg-b" data-oner>Öner</button></div>'
      + (hata ? '<div class="ilg-h">' + esc(hata) + '</div>' : '')
      + (ben.length ? '<h2>Gruplarım</h2>' + ben.map(x => `<button class="ilg-k" data-grup="${x.id}"><span><b>${esc(x.ad)}</b><small>${x.uye} üye${x.sorumlu ? ' · ' + esc(x.sorumlu) : ''}</small></span><i>Aç</i></button>`).join('') : '');
  }
  async function grup(id, ad) {
    let d; try { d = await rpc('umal_ilgi_grup', { p_id: id }); } catch (e) { return liste('Grup yüklenemedi.'); }
    if (d.hata) return liste(HATA[d.hata] || 'Grup açılamadı.');
    G = id;
    ic().innerHTML = '<div class="ilg-ust">' + GERI + '<h1>' + esc(ad) + '</h1></div>'
      + '<h2>Duyurular</h2>' + ((d.duyurular || []).length ? d.duyurular.map(x => `<div class="ilg-d"><p>${esc(x.metin)}</p><small>${zaman(x.zaman)}</small></div>`).join('') : '<p class="ilg-not">Henüz duyuru yok.</p>')
      + '<h2>Üyeler · ' + (d.uyeler || []).length + '</h2>' + (d.uyeler || []).map(u => `<div class="ilg-u"><b>${esc(u.ad)}</b><span>${esc(u.sinif || '')}</span></div>`).join('')
      + '<button class="ilg-b ik" data-ayril="' + id + '">Gruptan ayrıl</button>';
  }
  function ac(a) {
    A = a; kur();
    O.onclick = async ev => {
      const t = ev.target.closest('button'); if (!t || mesgul) return;
      if (t.hasAttribute('data-g')) { if (G) { G = null; return liste(); } return kapat(); }
      mesgul = true;
      try {
        if (t.dataset.i) {
          const sec = t.classList.contains('sec'), r = await rpc(sec ? 'umal_ilgi_ayril' : 'umal_ilgi_katil', { p_id: Number(t.dataset.i) });
          await liste(r.hata ? (HATA[r.hata] || 'Olmadı.') : '');
        } else if (t.hasAttribute('data-oner')) {
          const v = (O.querySelector('#ilgAd').value || '').trim(); if (v.length < 2) { mesgul = false; return; }
          const r = await rpc('umal_ilgi_oner', { p_ad: v }); await liste(r.hata ? (HATA[r.hata] || 'Olmadı.') : '');
        } else if (t.dataset.grup) { await grup(Number(t.dataset.grup), t.querySelector('b').textContent); }
        else if (t.dataset.ayril) { if (await A.onayla('Bu gruptan ayrılmak istiyor musun?')) { await rpc('umal_ilgi_ayril', { p_id: Number(t.dataset.ayril) }); G = null; await liste(); } }
      } catch (e) { A.uyar('İşlem yapılamadı; bağlantını kontrol et.'); }
      mesgul = false;
    };
    return liste();
  }
  window.UmalIlgi = { ac, kapat, derinlik: () => (O ? (G ? 2 : 1) : 0) };   // 29 Aralık 2026: derinlik, telefonun geri tuşu için (ogrenci.js ghDerin)
})();
