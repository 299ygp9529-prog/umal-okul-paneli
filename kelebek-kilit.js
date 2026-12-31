// 29 Aralık 2026: Kelebek sınav çıktıları ekranı, telefondaki Atlas'a bildirimle gelen 6 haneli kodla açılır.
// Kod bilgisayara yalnız kişi kodla açtığı ekranda "Bu bilgisayarı hazırla" dediyse gelir. Sunucu kodun doğru olduğuna bakar ve bu sekmeye bir oturum anahtarı verir. Anahtar yalnız
// bellekte durur. Zümre başkanlarının kâğıtları bu anahtar olmadan sunucudan alınamaz.
// 2 saat dokunulmayınca, "Kilitle"ye basılınca ya da başka bölüme geçilince ekran kilitlenir; yüklenmiş PDF'ler silinmez.
// Kurucu kilidi başlatmadıysa ekran eskisi gibi doğrudan açılır.
window.UmalKelebekKilit = (() => {
  const BOSTA = 2 * 3600 * 1000, NABIZ = 60000;   // 31 Aralık 2026 (Özgür Can): bilgisayar başındayken kod sık sorulmasın; 2 dakika → 2 saat
  const STIL = `.kkl-ust{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:10px;margin:0 0 10px}.kkl-ust button{display:inline-flex;align-items:center;gap:8px;min-height:38px;padding:6px 14px;font-variant-numeric:tabular-nums}
.kkl{max-width:460px;margin:6vh auto 0;padding:26px 24px;text-align:center}.kkl.dar{margin:0 auto;padding:6px 0;max-width:420px}.kkl h2{margin:14px 0 8px}.kkl p{margin:0 0 16px;color:var(--soluk)}.kkl p b{color:var(--yazi,#fff)}
.kkl-im{width:62px;height:62px;margin:0 auto;border-radius:50%;display:grid;place-items:center;color:var(--neon);border:1px solid var(--neon);background:rgba(34,232,255,.1)}
.kkl-kod{display:block;width:100%;max-width:300px;margin:0 auto;padding:12px 6px;text-align:center;font-size:32px;font-weight:700;letter-spacing:.22em;text-indent:.22em;font-variant-numeric:tabular-nums}
.kkl-bil{min-height:22px;margin:12px 0;font-weight:700;color:var(--soluk)}.kkl-bil.hata{color:var(--kirmizi)}
.kkl-dug{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}.kkl-dug button{flex:1 1 150px;padding:11px 14px}.kkl-alt{margin-top:18px;padding-top:14px;border-top:1px solid var(--cizgi);color:var(--soluk);font-size:13px;line-height:1.5}
.kkl-hazir{margin:14px 0 16px;padding:16px;border:1px solid var(--neon);border-radius:12px;background:rgba(34,232,255,.06);text-align:center}.kkl-hazir button{width:100%;min-height:46px}.kkl-hazir .kkl-bil{margin:12px 0 0}.kkl-hazir .kkl-bil:empty{display:none}.kkl-bil.ok{color:var(--yesil)}
.kkl-bag{background:none;border:0;padding:4px;color:var(--neon);font:inherit;font-weight:700;text-decoration:underline;cursor:pointer}
.kkl ol{margin:0 0 16px;padding-left:22px;text-align:left;color:var(--soluk);line-height:1.6}
.kkl-kisi{padding:12px 0;border-top:1px solid var(--cizgi)}.kkl-sat{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px}.kkl-sat+.kkl-sat{margin-top:10px}.kkl-sat>div:first-child{flex:1 1 190px;min-width:0}.kkl-sat small{display:block;color:var(--soluk)}.kkl-sat small.ok{color:var(--yesil)}.kkl-sat small.bek{color:var(--turuncu)}
.kkl-sag{display:flex;gap:8px;flex-wrap:wrap}.kkl-sag button{min-width:104px;padding:8px 12px}.kkl-yedek{margin:14px 0;padding:16px 10px;border:1px solid var(--neon);border-radius:12px;background:rgba(34,232,255,.08);text-align:center;font-size:30px;font-weight:700;letter-spacing:.12em;font-variant-numeric:tabular-nums;user-select:all}`;
  const KILIT = b => `<svg viewBox="0 0 24 24" width="${b}" height="${b}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.500"/><path d="M8 10.5V7.500a4 4 0 0 1 8 0v3"/><path d="M12 14.500v2.500"/></svg>`;
  const TEL = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2.500" width="10" height="19" rx="2.500"/><path d="M10.500 18.500h3"/></svg>';
  const PC = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.500" width="18" height="12" rx="2"/><path d="M9 20h6M12 16.500V20"/></svg>';
  let acik = null;   // aynı anda tek ekran

  // "Bu bilgisayarı hazırla": bu tarayıcıda, bu hesap için rastgele bir anahtar durur; sunucuda yalnız özeti vardır. Tarayıcı bildirimi gerekmez.
  const pcMi = () => !telefonMu() && !/iPhone|iPad|Android/.test(navigator.userAgent), pcAd = e => 'umalKsBil:' + String(e || '').toLowerCase();
  const pcAl = e => { try { return pcMi() && localStorage.getItem(pcAd(e)) || ''; } catch (x) { return ''; } }, pcSil = e => { try { localStorage.removeItem(pcAd(e)); } catch (x) {} };
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), pcIz = async a => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(a)));

  // "Bu telefonu hazırla": izin, kayıt ve adresin özeti (sunucudaki "iz" ile aynı). Yalnız iPhone ve Android'de.
  const telefonMu = () => !!window.UmalBildirim && (window.UmalBildirim.ios || /Android/.test(navigator.userAgent));
  const izAl = async () => { const r = await navigator.serviceWorker.ready, s = await r.pushManager.getSubscription(); if (!s) return ''; return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s.endpoint)))].map(x => x.toString(16).padStart(2, '0')).join(''); };
  async function kaydet(sb, no) { try { const r = await window.UmalBildirim.personelAc(sb, String(no || '').toLowerCase()); if (!r.ok) return r; const iz = await izAl(); return iz ? { ok: true, iz } : { ok: false, hata: 'Telefon kaydedilemedi. Yeniden deneyin.' }; } catch (e) { return { ok: false, hata: 'Telefon kaydedilemedi. İnterneti kontrol edip yeniden deneyin.' }; } }
  // Deneme bildirimi bu telefona gerçekten ulaştı mı: bildirimi gösteren sw.js açık sayfaya da haber verir
  const gelsin = sn => { let dur; const s = new Promise(ok => { const f = e => { if (e.data && e.data.tur === 'anlik' && e.data.tag === 'ks-dene') dur(true); }, z = setTimeout(() => dur(false), sn * 1000); dur = v => { clearTimeout(z); navigator.serviceWorker.removeEventListener('message', f); ok(v); }; navigator.serviceWorker.addEventListener('message', f); }); return { s, dur }; };

  // Zayıf internet: ms içinde cevap gelmezse istek bırakılır, ekran beklemede kalmaz. kez: yalnız yinelenmesi zararsız isteklerde 1'den büyük. Hiç hata fırlatmaz.
  async function cagri(sb, ad, a, ms = 15000, kez = 1) {
    let son = null; for (let i = 0; i < kez; i++) { const k = new AbortController(); let z;
      try { const q = sb.rpc(ad, a), c = await Promise.race([q.abortSignal ? q.abortSignal(k.signal) : q, new Promise((_, red) => { z = setTimeout(() => { red(new Error('süre doldu')); k.abort(); }, ms); })]); if (!c.error || c.error.code) return c; son = c.error; } catch (e) { son = e; } finally { clearTimeout(z); } }
    return { data: null, error: son };
  }

  // Kod kutusu: hem ekranın kapısında hem kurucunun penceresinde kullanılır. tamam(oturum) doğru kodda çağrılır.
  function kodEkrani(X, yer, { hemen, dar, baslik, tamam }) {
    const { sb, esc } = X; let zam = 0, tekrar = 0, mesgul = false;
    const dur = () => clearTimeout(zam);
    const cagir = async (ad, a, ms, kez) => { try { const { data, error } = await cagri(sb, ad, a, ms, kez); if (error) throw error; return data || { ok: false }; } catch (e) { console.warn('kilit:', ad, e && e.message); return { ok: false, neden: 'ag' }; } };
    const telAd = L => (L || []).map(t => t === 'iPhone' ? 'iPhone\'unuzdaki' : t + ' telefonunuzdaki').join(' ve ') || 'telefonunuzdaki';
    function ciz(ust, dugme, alt) {
      yer.innerHTML = `<div class="${dar ? 'kkl dar' : 'kart kkl'}"><div class="kkl-im">${KILIT(30)}</div><h2>${esc(baslik)}</h2>${ust}
        <input class="kkl-kod" inputmode="numeric" autocomplete="one-time-code" maxlength="9" aria-label="Kod" placeholder="000000"><div class="kkl-bil" role="status"></div>
        <div class="kkl-dug">${dugme}<button class="birincil" data-kkl="ac" disabled>Aç</button></div><div class="kkl-alt">${alt}</div></div>`;
      const g = yer.querySelector('.kkl-kod'), ac = yer.querySelector('[data-kkl="ac"]');
      g.oninput = () => { g.value = g.value.replace(/\D/g, '').slice(0, 8); ac.disabled = mesgul || ![6, 8].includes(g.value.length); };
      g.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (!ac.disabled) dene(); } }; ac.onclick = dene;
      const h = yer.querySelector('[data-kkl="hazirla"]'); if (h) h.onclick = async () => { h.disabled = true; bil('Telefon hazırlanıyor…'); const r = await kaydet(sb, X.eposta); if (!h.isConnected) return; if (!r.ok) { h.disabled = false; bil(r.hata, true); return; } iste(); };
      const y = yer.querySelector('[data-kkl="iste"]'); if (y) y.onclick = iste; setTimeout(() => g.isConnected && g.focus(), 30);
    }
    const bil = (m, hata) => { const b = yer.querySelector('.kkl-bil'); if (b) { b.textContent = m; b.classList.toggle('hata', !!hata); } };
    const YEDEK = 'Kod gelmezse kurucudan 8 haneli yedek kod isteyip buraya yazabilirsiniz.';
    // Kod tek kullanımlıktır, ekranda süre yazmaz (Ahmet: "orada bir süreye gerek yok"). Yeniden gönder, art arda basılmasın diye 30 saniye kapalı durur.
    function say() { dur(); const y = () => yer.querySelector('[data-kkl="iste"]'); if (y()) y().disabled = true; zam = setTimeout(() => { if (y()) y().disabled = false; }, Math.max(0, tekrar - Date.now())); }
    async function iste() {
      if (mesgul) return; mesgul = true; const y = yer.querySelector('[data-kkl="iste"]'); if (y) { y.disabled = true; y.textContent = 'Gönderiliyor…'; }
      const pc = pcAl(X.eposta), d = await cagir('umal_ks_iste', pc ? { p_bilgisayar: pc } : undefined, 8000, 2); mesgul = false; if (pc && d.bilgisayar === false) pcSil(X.eposta); if (!yer.isConnected) return; const DUG = '<button class="ikincil" data-kkl="iste">Yeniden gönder</button>';
      if (d.ok) { tekrar = Date.now() + Math.max(0, d.bekle) * 1000;
        if (d.kod && window.UmalAnlik) window.UmalAnlik.goster({ tur: 'Bildirim', baslik: `Kelebek sınav kodunuz: ${d.kod.slice(0, 3)} ${d.kod.slice(3)}`, metin: 'Bir kez kullanılır. Siz istemediyseniz kimseye söylemeyin.', acil: true, kod: true });
        ciz(d.kod ? `<p><b>6 haneli kod</b> bu bilgisayara${d.telefon ? ' ve telefonunuza' : ''} gönderildi. Gelen kodu yazın.</p>` : `<p>${esc(telAd(d.telefon))} Atlas'a <b>6 haneli kod</b> gönderildi. Gelen kodu yazın.</p>`, DUG, d.kod ? 'Bu bilgisayar kod almaya hazır. <button type="button" class="kkl-bag" data-kkl="cikar">Artık gelmesin</button>' : YEDEK);
        const ck = yer.querySelector('[data-kkl="cikar"]'); if (ck) ck.onclick = async () => { ck.disabled = true; const iz = await pcIz(pcAl(X.eposta)), r = await cagir('umal_ks_bilgisayar_sil', { p_eposta: X.eposta, p_iz: iz }); if (!r.ok) { ck.disabled = false; bil('Çıkarılamadı. İnterneti kontrol edip yeniden deneyin.', true); return; } pcSil(X.eposta); const al = yer.querySelector('.kkl-alt'); if (al) al.textContent = 'Kod bundan sonra bu bilgisayara gelmeyecek.'; };
        say(); return; }
      dur(); tekrar = 0;
      if (d.neden === 'telefon') { const bek = d.telefon === 'onaybekliyor' || d.telefon === 'kaldirildi';
        if (!bek && telefonMu()) { ciz('<p>Kod almak için önce bu telefonu hazırlayın.</p>', '<button class="birincil" data-kkl="hazirla">Bu telefonu hazırla</button>', 'Beklemeden girmek için kurucudan 8 haneli yedek kod isteyip yukarıya yazın.'); return; }
        ciz(d.telefon === 'kaldirildi' ? '<p>Kurucu telefonunuzu listeden çıkardı. Kod almak için kurucuya haber verin.</p>' : bek ? '<p>Telefonunuz onay bekliyor. Kodla giriş penceresinden onaylayın.</p>' : '<ol><li>Telefonunuzda Atlas\'ı açın. iPhone\'da önce ana ekrana ekleyip oradan açın.</li><li>Çıkan soruda bildirimlere izin verin.</li><li>Buraya dönüp Yeniden dene\'ye basın; kod telefonunuza gelir.</li></ol>',
          '<button class="ikincil" data-kkl="iste">Yeniden dene</button>', 'Beklemeden girmek için kurucudan 8 haneli yedek kod isteyip yukarıya yazın.'); }
      else if (d.neden === 'kilit') { ciz(`<p>Beş kez yanlış kod yazıldı. Yeni kod <b>${Math.max(1, Math.ceil(d.kalan / 60))} dakika</b> sonra istenebilir.</p>`, '<button class="ikincil" data-kkl="iste">Yeniden dene</button>', 'Acele ise kurucudan 8 haneli yedek kod isteyip yukarıya yazın.'); }
      else if (d.neden === 'cok') { ciz('<p>Son bir saatte çok sayıda kod istendi. Biraz sonra yeniden deneyin.</p>', '<button class="ikincil" data-kkl="iste">Yeniden dene</button>', 'Acele ise kurucudan 8 haneli yedek kod isteyip yukarıya yazın.'); }
      else { ciz('<p>Kod istenemedi. Bu bilgisayarın internetini kontrol edip yeniden deneyin.</p>', '<button class="ikincil" data-kkl="iste">Yeniden dene</button>', 'Ekran internet olmadan açılmaz; gerekirse bilgisayarı telefonunuzun internetine bağlayın.'); }
    }
    async function dene() {
      const g = yer.querySelector('.kkl-kod'), a = yer.querySelector('[data-kkl="ac"]'); if (mesgul || !g || ![6, 8].includes(g.value.length)) return; mesgul = true; a.disabled = true; bil('Bakılıyor…'); if (X.hazirTut) X.hazirTut();
      const d = await cagir('umal_ks_ac', { p_kod: g.value }); mesgul = false; if (!yer.isConnected) { if (d.ok) cagir('umal_ks_kilitle', { p_oturum: d.oturum }); return; }
      if (d.ok) { dur(); tamam(d.oturum); return; }
      if (d.neden === 'ag') { a.disabled = false; bil('Kod denetlenemedi. İnterneti kontrol edip yeniden deneyin.', true); return; }
      if (d.neden === 'kilit') { dur(); tekrar = 0; ciz(`<p>Beş kez yanlış kod yazıldı. Yeni kod <b>${Math.max(1, Math.ceil(d.kalan / 60))} dakika</b> sonra istenebilir.</p>`, '<button class="ikincil" data-kkl="iste">Yeniden dene</button>', 'Acele ise kurucudan 8 haneli yedek kod isteyip yukarıya yazın.'); return; }
      g.value = ''; g.focus(); bil(d.neden === 'yanlis' ? `Kod yanlış. ${d.hak} deneme hakkınız kaldı.` : d.neden === 'sure' ? 'Bu kod artık geçerli değil. Yeniden gönder\'e basın.' : d.hata || 'Kod açılamadı.', true);
    }
    if (hemen) { yer.innerHTML = `<div class="${dar ? 'kkl dar' : 'kart kkl'}"><div class="kkl-im">${KILIT(30)}</div><h2>${esc(baslik)}</h2><p>Telefonunuza kod gönderiliyor…</p></div>`; iste(); }
    else ciz('<p>Ekran kilitlendi. Yüklediğiniz kâğıtlar duruyor; telefonunuza gelen kodla kaldığınız yerden sürdürün.</p>', '<button class="ikincil" data-kkl="iste">Kod gönder</button>', YEDEK);
    return dur;
  }

  // Kurucu: telefon onayı, yedek kod, kilidi başlat / durdur
  async function telefonlar(X, degisti) {
    const { sb, esc, uyar, onayla } = X; let yetki = null, V = null, buIz = '', hz = null; const ic = () => document.getElementById('kklTel');
    const ac_ = () => { X.pencereAc('<h2>Kodla giriş</h2><div id="kklTel"><div class="soluk">Yükleniyor…</div></div>'); };
    const ad = k => k.ad ? X.baslik(k.ad) : k.eposta, ROL = { bas: 'Kurucu', yonetici: 'İdare', baski: 'Baskı görevlisi' };
    async function oku() { try { if (telefonMu() && Notification.permission === 'granted') buIz = await Promise.race([izAl(), new Promise(r => setTimeout(() => r(''), 2000))]); } catch (e) {} const { data, error } = await cagri(sb, 'umal_ks_telefonlar', undefined, 8000, 2); if (error || !data || !data.ok) throw error || new Error('liste'); V = data; }
    function ciz() {
      const y = ic(); if (!y) return; const hazir = k => k.telefonlar.some(t => t.onayli), eksik = V.kisiler.filter(k => !hazir(k));
      const bu = buIz && V.kisiler.some(k => k.eposta === String(X.eposta || '').toLowerCase() && k.telefonlar.some(t => t.iz === buIz && t.onayli));
      y.innerHTML = `${telefonMu() ? `<div class="kkl-hazir"><button class="${bu ? 'ikincil' : 'birincil'}" data-hazirla ${hz && hz.sur ? 'disabled' : ''}>${bu ? 'Bu telefonu yeniden dene' : 'Bu telefonu hazırla'}</button><div class="kkl-bil ${hz ? hz.c : bu ? 'ok' : ''}" role="status">${hz ? esc(hz.m) : bu ? 'Bu telefon hazır' : ''}</div></div>` : ''}<div class="soluk">${V.zorunlu ? 'Kodla giriş açık. Kelebek sınav çıktıları ekranı yalnız telefona gelen kodla açılıyor.' : 'Kodla giriş henüz başlamadı.'} İdare ve baskı görevlisi telefonunu kendisi hazırlar, onayınız gerekmez.</div>
        <div style="margin-top:14px">${V.kisiler.map(k => `<div class="kkl-kisi"><div class="kkl-sat"><div><b>${esc(ad(k))}</b><small>${ROL[k.rol] || ''}</small></div><div class="kkl-sag"><button class="ikincil" data-yedek="${esc(k.eposta)}">Yedek kod</button></div></div>
          ${k.telefonlar.length ? k.telefonlar.map(t => { const g = new Date(t.son); return `<div class="kkl-sat"><div>${esc(t.cihaz)}<small class="${t.onayli ? 'ok' : 'bek'}">${t.kaldirildi ? 'Kaldırıldı' : !t.onayli ? 'Onay bekliyor' : k.rol === 'bas' ? 'Onaylı' : 'Hazır'} · son görülme ${g.getDate()}.${String(g.getMonth() + 1).padStart(2, '0')}</small></div><div class="kkl-sag"><button class="ikincil" data-dene="${esc(k.eposta)}|${esc(t.iz)}">Dene</button>${t.onayli ? `<button class="ikincil" data-kaldir="${esc(k.eposta)}|${esc(t.iz)}">Kaldır</button>` : `<button class="birincil" data-onay="${esc(k.eposta)}|${esc(t.iz)}">${t.kaldirildi ? 'Geri ekle' : 'Onayla'}</button>`}</div></div>`; }).join('')
            : '<div class="kkl-sat"><div><small class="bek">Telefonunda Atlas bildirimi açık değil</small></div></div>'}${(k.bilgisayarlar || []).map(t => { const g = new Date(t.son); return `<div class="kkl-sat"><div>${t.ad === 'Bilgisayar' ? 'Bilgisayar' : esc(t.ad) + ' bilgisayar'}<small class="ok">Hazır · son görülme ${g.getDate()}.${String(g.getMonth() + 1).padStart(2, '0')}</small></div><div class="kkl-sag"><button class="ikincil" data-pcsil="${esc(k.eposta)}|${esc(t.iz)}">Kaldır</button></div></div>`; }).join('')}</div>`).join('')}</div>
        <div class="kkl-dug" style="margin-top:16px;justify-content:space-between"><button class="ikincil" data-yenile>Listeyi yenile</button><button class="${V.zorunlu ? 'ikincil' : 'birincil'}" data-zor="${V.zorunlu ? 0 : 1}">${V.zorunlu ? 'Kodla girişi durdur' : 'Kodla girişi başlat'}</button></div>`;
      y.onclick = async e => {
        const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset, bol = v => { const i = v.indexOf('|'); return { p_eposta: v.slice(0, i), p_iz: v.slice(i + 1) }; };
        if (d.hazirla !== undefined) return hazirla();
        if (d.yenile !== undefined) return yap(async () => ({ ok: true }));
        if (d.dene) { b.disabled = true; const r = (await cagri(sb, 'umal_ks_dene', bol(d.dene))).data; b.textContent = r && r.ok ? 'Gönderildi' : 'Dene'; if (!r || !r.ok) { b.disabled = false; uyar((r && r.hata) || 'Gönderilemedi.'); } return; }
        if (d.onay) { if (!await onayla(`Bu telefon ${ad(V.kisiler.find(k => k.eposta === bol(d.onay).p_eposta))} için eklensin mi? Sınav kodları bu telefona gelecek.`)) return; return yap(o => cagri(sb, 'umal_ks_telefon_yaz', Object.assign(bol(d.onay), { p_onay: true, p_oturum: o }))); }
        if (d.kaldir) { if (!await onayla('Bu telefon listeden çıkarılsın mı? Kod artık bu telefona gitmez.')) return; return yap(o => cagri(sb, 'umal_ks_telefon_yaz', Object.assign(bol(d.kaldir), { p_onay: false, p_oturum: o }))); }
        if (d.pcsil) { if (!await onayla('Bu bilgisayar listeden çıkarılsın mı? Kod artık bu bilgisayara gelmez.')) return; return yap(o => cagri(sb, 'umal_ks_bilgisayar_sil', Object.assign(bol(d.pcsil), { p_oturum: o }))); }
        if (d.yedek) return yap(o => cagri(sb, 'umal_ks_yedek', { p_eposta: d.yedek, p_oturum: o }), r => yedekGoster(V.kisiler.find(k => k.eposta === d.yedek), r.kod));
        if (d.zor) { const bas = d.zor === '1';
          if (!await onayla(bas ? (eksik.length ? `Telefonu hazır olmayanlar: ${eksik.map(ad).join(', ')}. Bu kişiler yalnız sizin vereceğiniz yedek kodla girebilir. Yine de başlatılsın mı?` : 'Kelebek sınav çıktıları ekranı bundan sonra telefona gelen kodla açılsın mı?') : 'Kodla giriş durdurulsun mu? Ekran yeniden kodsuz açılır.')) return;
          return yap(o => cagri(sb, 'umal_ks_zorunlu', { p_acik: bas, p_oturum: o }), () => { if (degisti) degisti(bas); }); }
      };
    }
    // Tek düğme: izin + kayıt + onay + deneme bildirimi. Bildirim gelmezse kayıt bir kez yenilenip yeniden denenir.
    async function hazirla() {
      if (hz && hz.sur) return; const de = (m, c = '', sur = true) => { hz = { m, c, sur }; const b = ic() && ic().querySelector('.kkl-hazir .kkl-bil'), g = ic() && ic().querySelector('[data-hazirla]'); if (b) { b.textContent = m; b.className = 'kkl-bil ' + c; } if (g) g.disabled = sur; };
      const bitti = async (m, c) => { de(m, c, false); try { await oku(); } catch (e) {} if (ic() && ic().querySelector('.kkl-hazir')) ciz(); }, ben = String(X.eposta || '').toLowerCase();
      try {
        for (let i = 0; i < 2; i++) {
          de(i ? 'Bildirim gelmedi, kayıt yenileniyor…' : 'Telefon hazırlanıyor…');
          if (i) { await window.UmalBildirim.kapat({ sb, kim: 'personel', no: ben }); const r = await navigator.serviceWorker.ready, s = await r.pushManager.getSubscription(); if (s) await s.unsubscribe(); await new Promise(r => setTimeout(r, 4000)); }
          const k = await kaydet(sb, X.eposta); if (!k.ok) return bitti(k.hata, 'hata');
          const o = await cagri(sb, 'umal_ks_telefon_yaz', { p_eposta: ben, p_iz: k.iz, p_onay: true, p_oturum: X.oturum() || yetki }); if (o.error) throw o.error;
          if (!o.data.ok) return bitti(o.data.neden === 'oturum' ? 'Telefon kaydedildi. Kodla giriş açık olduğu için aşağıda Onayla\'ya basıp gelen kodu yazın.' : o.data.hata || 'Telefon onaylanamadı.', 'hata');
          de('Deneme bildirimi bekleniyor…'); const g = gelsin(12), d = await cagri(sb, 'umal_ks_dene', { p_eposta: ben, p_iz: k.iz });
          if (d.error || !d.data.ok) { g.dur(false); if (d.error) throw d.error; return bitti(d.data.hata || 'Deneme bildirimi gönderilemedi.', 'hata'); }
          if (await g.s) return bitti('Bu telefon hazır. Deneme bildirimi geldi.', 'ok');
          if (V.zorunlu) break;
        }
        return bitti(window.UmalBildirim.ios ? 'Telefon onaylandı ama deneme bildirimi gelmedi. iPhone\'da Ayarlar › Bildirimler › Atlas\'ın açık olduğuna bakıp yeniden deneyin.' : 'Telefon onaylandı ama deneme bildirimi gelmedi. Telefonun ayarlarında Atlas bildirimlerinin açık olduğuna bakıp yeniden deneyin.', 'hata');
      } catch (e) { console.warn('hazırla:', e && e.message); return bitti('Hazırlanamadı. İnterneti kontrol edip yeniden deneyin.', 'hata'); }
    }
    function yedekGoster(k, kod) { const y = ic(); if (!y) return; y.onclick = null; y.innerHTML = `<div class="soluk">${esc(ad(k))} için yedek kod. Bir kez kullanılır, 24 saat geçerlidir, yalnız onun hesabında çalışır. Yalnız şimdi görünür.</div><div class="kkl-yedek">${esc(kod.slice(0, 4))} ${esc(kod.slice(4))}</div><div class="kkl-dug"><button class="birincil" data-tamam>Tamam</button></div>`; y.querySelector('[data-tamam]').onclick = ciz; }
    async function yap(is, sonra) {   // kurucunun telefonuna gelen kod isteyen işler: oturum yoksa önce kod sorulur, sonra iş sürer
      let r; try { const s = await is(X.oturum() || yetki); if (s && s.error) throw s.error; r = s && s.data !== undefined ? s.data : s; } catch (e) { uyar('Yapılamadı. İnterneti kontrol edip yeniden deneyin.'); return; }
      if (r && r.neden === 'oturum') { const y = ic(); if (!y) return; y.onclick = null; kodEkrani(X, y, { hemen: true, dar: true, baslik: 'Önce siz olduğunuzu doğrulayalım', tamam: o => { yetki = o; yap(is, sonra); } }); return; }
      if (!r || !r.ok) { uyar((r && r.hata) || 'Yapılamadı.'); }
      try { await oku(); } catch (e) {} ciz(); if (r && r.ok && sonra) sonra(r);
    }
    ac_(); try { await oku(); ciz(); } catch (e) { const y = ic(); if (y) y.innerHTML = '<div class="soluk">Liste alınamadı. İnterneti kontrol edip yeniden açın.</div>'; }
  }

  // X: panelin verdikleri + ciktiAc(X2): asıl ekranı verilen kutuda açar
  async function ac(X) {
    const { sb, kutu } = X; if (acik) acik.bitir();
    if (!document.getElementById('kklStil')) { const st = document.createElement('style'); st.id = 'kklStil'; st.textContent = STIL; document.head.appendChild(st); }
    const kap = document.createElement('div'), ust = document.createElement('div'), ic = document.createElement('div'), kapi = document.createElement('div'); ust.className = 'kkl-ust'; kap.append(ust);
    kutu.onclick = kutu.onchange = kutu.oninput = kutu.onkeydown = null; kutu.replaceChildren(kap);
    let oturum = null, zorunlu = false, basladi = false, kilitli = true, sonDok = Date.now(), sonNabiz = Date.now(), kodDur = null, zam = 0, pcVar = false;
    const X2 = Object.assign({}, X, { kutu: ic, oturum: () => oturum, kilitle: () => kilitle() }), mesgul = () => !!(X2.mesgulMu && X2.mesgulMu());
    const dok = () => { sonDok = Date.now(); }, OLAY = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'];
    const birak = o => { if (o) cagri(sb, 'umal_ks_kilitle', { p_oturum: o }).then(() => {}, () => {}); };
    const ben = { bitir() { clearInterval(zam); if (kodDur) kodDur(); OLAY.forEach(o => document.removeEventListener(o, dok, true)); birak(oturum); oturum = null; if (acik === ben) acik = null; } }; acik = ben;
    function ustCiz() {
      const bas = X.rol === 'bas'; ust.style.display = bas || (zorunlu && !kilitli) ? '' : 'none';
      ust.innerHTML = (bas ? `<button class="kbc-sol ikincil" data-tel>${TEL}<span>Kodla giriş</span></button>` : '') + (zorunlu && !kilitli && oturum && pcVar && pcMi() && !pcAl(X.eposta) ? `<button class="kbc-sol ikincil" data-pc>${PC}<span>Bu bilgisayarı hazırla</span></button>` : '') + (zorunlu && !kilitli ? `<button class="kbc-sol ikincil" data-kilitle>${KILIT(18)}<span>Kilitle</span></button>` : '');
    }
    async function pcHazirla(b) {
      b.disabled = true; const a = hex(crypto.getRandomValues(new Uint8Array(32)).buffer), u = navigator.userAgent;
      const r = await cagri(sb, 'umal_ks_bilgisayar_yaz', { p_anahtar: a, p_ad: /Windows/.test(u) ? 'Windows' : /Macintosh/.test(u) ? 'Mac' : /Linux/.test(u) ? 'Pardus' : '', p_oturum: oturum });
      if (r.error || !r.data || !r.data.ok) { b.disabled = false; if (r.data && r.data.neden === 'oturum') { kilitle(); return; } X.uyar((r.data && r.data.hata) || 'Bilgisayar hazırlanamadı. İnterneti kontrol edip yeniden deneyin.'); return; }
      try { localStorage.setItem(pcAd(X.eposta), a); } catch (e) { b.disabled = false; X.uyar('Bu tarayıcı kaydı saklamıyor. Gizli pencerede açıksa Atlas\'ı olağan pencerede açın.'); return; }
      ustCiz(); X.uyar('Bu bilgisayar hazır. Kod bundan sonra telefonunuzla birlikte bu bilgisayara da gelecek.');
    }
    ust.onclick = e => { const pb = e.target.closest('[data-pc]'); if (pb) pcHazirla(pb); else if (e.target.closest('[data-kilitle]')) kilitle(); else if (e.target.closest('[data-tel]')) telefonlar(X2, z => { zorunlu = z; if (z) kilitle(); else if (kilitli) ac_(null); else ustCiz(); }); };
    function kapat() { X.pencereAc(''); X.pencereKapat(); const v = document.querySelector('.sor-kutu:not(.kapan) [data-s="0"]'); if (v) v.click(); }   // açık önizleme ya da soru penceresi ekranda kalmasın
    function kilitle(ilk) {
      if (kilitli && !ilk) return; kilitli = true; const o = oturum; oturum = null; birak(o); if (!ilk) kapat(); ic.remove(); kap.append(kapi); ustCiz();
      if (kodDur) kodDur(); kodDur = kodEkrani(Object.assign({}, X2, { hazirTut: basladi ? null : X.hazirTut }), kapi, { hemen: !!ilk, baslik: 'Kelebek sınav çıktıları', tamam: ac_ });
    }
    function ac_(o) { oturum = o; kilitli = false; sonDok = sonNabiz = Date.now(); if (kodDur) kodDur(); kodDur = null; kapi.remove(); kapi.innerHTML = ''; kap.append(ic); ustCiz(); if (!basladi) { basladi = true; X.ciktiAc(X2); } }
    async function nabiz() { sonNabiz = Date.now(); const o = oturum; try { const { data, error } = await cagri(sb, 'umal_ks_yasat', { p_oturum: o }); if (!error && data && !data.ok && o === oturum && !mesgul()) kilitle(); } catch (e) {} }
    OLAY.forEach(o => document.addEventListener(o, dok, { capture: true, passive: true }));
    zam = setInterval(() => {
      if (!kap.isConnected || X.bolum() !== 'kbcikti') { ben.bitir(); return; }   // başka bölüme geçildi
      if (!zorunlu || kilitli) return; const n = Date.now();
      if (mesgul()) { const v = document.querySelector('.sor-kutu:not(.kapan) [data-s="0"]'); if (!v) sonDok = Math.max(sonDok, n - BOSTA + 60000); else if (n - sonDok >= BOSTA) { v.click(); return; } }   // basım hazırlanırken kilitlenmez, bitince en az bir dakika açık kalır; cevapsız soru kutusu ise vazgeçilip kilitlenir
      else if (n - sonDok >= BOSTA) { kilitle(); return; }
      if (oturum && n - sonNabiz >= NABIZ) nabiz();
      const k = Math.ceil((BOSTA - (n - sonDok)) / 1000), s = ust.querySelector('[data-kilitle] span'); if (s) { const y = k <= 30 && !mesgul() ? `Kilitle · ${k}` : 'Kilitle'; if (s.textContent !== y) s.textContent = y; }
    }, 1000);
    kap.append(kapi); kapi.innerHTML = '<div class="soluk">Yükleniyor…</div>'; ustCiz();
    let d = null, yok = false; try { const ilk = X.durum; X.durum = null;   // bölüm açılırken betiklerle birlikte istendi
      let r = ilk ? await Promise.race([ilk, new Promise(ok => setTimeout(() => ok(null), 8000))]) : null; if (!r || (r.error && !r.error.code)) r = await cagri(sb, 'umal_ks_durum', undefined, 8000, ilk ? 1 : 2); if (r.error) { yok = r.error.code === 'PGRST202'; if (!yok) throw r.error; } d = r.data; } catch (e) { console.warn('kilit durum:', e && e.message); }
    if (acik !== ben || !kap.isConnected) return;
    if (yok) { ac_(null); return; }   // sunucuda bu özellik yoksa ekran eskisi gibi
    if (!d || !d.ok) { kapi.innerHTML = '<h1>Kelebek sınav çıktıları</h1><div class="kart soluk">Ekran açılamadı. İnterneti kontrol edip yeniden deneyin.</div><div class="kkl-dug" style="justify-content:flex-start;margin-top:12px"><button class="birincil" style="flex:0 0 auto" data-yeniden>Yeniden dene</button></div>'; kapi.querySelector('[data-yeniden]').onclick = () => ac(X); return; }
    zorunlu = d.zorunlu; pcVar = d.bilgisayar === true; if (zorunlu) kilitle(true); else ac_(null);
  }
  return { ac };
})();
