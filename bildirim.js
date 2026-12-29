// K-722: Anlık bildirim (web push) — öğrenci ve veli sayfaları ortak kullanır.
// UmalBildirim.durum() -> 'yok' (tarayıcı desteklemiyor) | 'ios-ekle' (iPhone: önce ana ekrana eklenmeli) | 'red' | 'kapali' | 'acik'
(() => {
  'use strict';
  const FN = 'https://ceqdghykweubeaokwadt.supabase.co/functions/v1/atlas-bildirim';
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const ekranda = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  const destek = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  let kayit = null;
  async function sw() { if (kayit) return kayit; kayit = await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }); try { kayit.update(); } catch (e) {} await navigator.serviceWorker.ready; return kayit; }
  const b64 = s => { const p = '='.repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map(c => c.charCodeAt(0))); };
  async function durum() {
    if (ios && !ekranda()) return 'ios-ekle';   // iPhone: Safari sekmesinde bildirim olmaz, yalnız ana ekrana eklenen uygulamada
    if (!destek()) return 'yok';
    if (Notification.permission === 'denied') return 'red';
    try { const r = await sw(), s = await r.pushManager.getSubscription(); return s && Notification.permission === 'granted' ? 'acik' : 'kapali'; } catch (e) { return 'kapali'; }
  }
  // ac({ sb, kim: 'ogrenci'|'veli'|'personel', no, kod })  (personel: panel oturumu; no = e-posta) -> { ok, hata }
  async function ac(o) {
    if (!destek() || (ios && !ekranda())) return { ok: false, hata: ios ? 'iPhone\'da bildirim için önce sayfayı ana ekrana ekleyin (Paylaş › Ana Ekrana Ekle), sonra oradan açın.' : 'Bu tarayıcı bildirimleri desteklemiyor. Chrome ile açmayı deneyin.' };
    const izin = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (izin !== 'granted') return { ok: false, hata: 'Bildirim izni verilmedi. Telefonun ayarlarından bu site için bildirimlere izin verebilirsiniz.' };
    let asama = '';   // K-1236: hata telefonun bildirim servisinden mi (abonelik) ayırt edilsin
    try {
      const r = await sw(); let s = await r.pushManager.getSubscription();
      if (!s) { const k = await fetch(FN, { cache: 'no-store' }).then(x => x.json()); if (!k || !k.acik) throw new Error('anahtar');
        asama = 'abone'; s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(k.acik) }); asama = ''; }
      const cihaz = (navigator.userAgentData && navigator.userAgentData.platform) || (ios ? 'iOS' : /Android/.test(navigator.userAgent) ? 'Android' : 'Tarayıcı');
      const { data, error } = o.kim === 'personel' ? await o.sb.rpc('umal_push_kaydet_personel', { p_abone: s.toJSON(), p_cihaz: cihaz })
        : await o.sb.rpc('umal_push_kaydet', { p_kim: o.kim, p_no: o.no, p_kod: o.kod, p_abone: s.toJSON(), p_cihaz: cihaz });
      if (error || !data) throw new Error('kayit'); if (!data.ok) return { ok: false, hata: data.hata || 'Kaydedilemedi.' };
      if (o.kim === 'personel') duyur();
      return { ok: true };
    } catch (e) { return { ok: false, hata: 'Bildirim açılamadı. İnternet bağlantınızı kontrol edip yeniden deneyin.', abone: asama === 'abone' }; }
  }
  // Oturum açıkken aboneliği sessizce tazele (izin verilmişse)
  async function tazele(o) { try { if (destek() && Notification.permission === 'granted') await ac(o); } catch (e) {} }
  async function kapat(o) { try { const r = await sw(), s = await r.pushManager.getSubscription(); if (s) await o.sb.rpc('umal_push_sil', { p_endpoint: s.endpoint, p_kim: o.kim, p_no: o.no }); } catch (e) {} }

  // 29 Aralık 2026: personel bu cihazda kendi eliyle kapattıysa hatırlanır: sunucudaki kayıt silinir, tarayıcıdaki abonelik durur (yeniden açınca aynı adres, kurucu onayı düşmez), girişte yeniden sorulmaz
  const pAn = no => 'umalBldKapali:' + no;
  const duyur = () => document.dispatchEvent(new Event('umalBildirim'));
  const pKapali = no => { try { return localStorage.getItem(pAn(no)) === '1'; } catch (e) { return false; } };
  async function personelDurum(no) { const d = await durum(); return d === 'acik' && pKapali(no) ? 'kapali' : d; }
  async function personelAc(sb, no) { const r = await ac({ sb, kim: 'personel' }); if (r.ok) { try { localStorage.removeItem(pAn(no)); } catch (e) {} duyur(); } return r; }
  async function personelKapat(sb, no) {
    try { const r = await sw(), s = await r.pushManager.getSubscription(); if (s) { const { error } = await sb.rpc('umal_push_sil', { p_endpoint: s.endpoint, p_kim: 'personel', p_no: no }); if (error) throw error; }
      try { localStorage.setItem(pAn(no), '1'); } catch (e) {} duyur(); return { ok: true };
    } catch (e) { return { ok: false, hata: 'Kapatılamadı. İnternet bağlantınızı kontrol edip yeniden deneyin.' }; }
  }

  // K-730: girişte bir kez sorulur — tek dokunuşla izin (tarayıcı izni yalnız bir dokunuşla isteyebilir); iPhone Safari'de ana ekrana ekleme anlatılır
  const METIN = {
    personel: 'Boş ders görevi, müdür çağrısı ve idare duyuruları telefonunuza anında gelsin.',
    veli: 'Çocuğunuz derse girmediğinde ve okul size mesaj gönderdiğinde telefonunuza anında haber gelsin.',
    ogrenci: 'Okulun acil duyuruları ve idarenin mesajları telefonuna anında gelsin.'
  };
  const ZIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z" fill="currentColor" fill-opacity=".16"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/><path d="M19.5 4.5c1.2 1 2 2.6 2.2 4.3M4.5 4.5c-1.2 1-2 2.6-2.2 4.3"/></svg>';
  const PAYLAS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5v11M8 7.5l4-4 4 4"/><path d="M7 10.5H5.5v9h13v-9H17"/></svg>';
  const EKLE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>';
  function stil() { if (document.getElementById('ubStil')) return; const s = document.createElement('style'); s.id = 'ubStil'; s.textContent = `
    .ub-ort{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;padding:18px;background:rgba(4,10,20,.72);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);animation:ubG .25s ease both}
    .ub-k{width:min(420px,100%);border-radius:24px;padding:26px 22px 20px;text-align:center;color:#fff;font:15px/1.5 -apple-system,"Segoe UI",system-ui,sans-serif;background:radial-gradient(120% 90% at 50% 0%,rgba(34,232,255,.18),transparent 60%),linear-gradient(160deg,#10284a,#0b1a31);border:1px solid rgba(34,232,255,.5);box-shadow:0 24px 60px rgba(0,0,0,.55),0 0 40px rgba(34,232,255,.18);animation:ubY .35s cubic-bezier(.2,.8,.2,1) both}
    .ub-ik{width:84px;height:84px;margin:0 auto 14px;border-radius:50%;display:grid;place-items:center;color:#22e8ff;background:radial-gradient(circle at 50% 35%,rgba(34,232,255,.25),rgba(34,232,255,.05) 70%);border:1.5px solid rgba(34,232,255,.7);box-shadow:0 0 26px rgba(34,232,255,.35)}
    .ub-ik svg{width:42px;height:42px;animation:ubS 2.4s ease-in-out infinite;transform-origin:50% 15%}
    .ub-k h2{margin:0 0 6px;font:700 26px/1.15 'UMAL Cormorant',Georgia,'Times New Roman',serif;letter-spacing:.01em}
    .ub-k small{display:block;font:400 11px 'UMAL Marcellus',Georgia,serif;letter-spacing:.26em;color:#7ff6ff;margin-bottom:10px}
    .ub-k p{margin:0 0 18px;color:#c9d7ea}
    .ub-b{width:100%;padding:15px;border:0;border-radius:15px;background:#22e8ff;color:#04202a;font:800 17px -apple-system,"Segoe UI",system-ui,sans-serif;cursor:pointer;box-shadow:0 0 24px rgba(34,232,255,.45)}
    .ub-b:disabled{opacity:.6}
    .ub-s{margin-top:10px;background:none;border:0;color:#9fb3cc;font:600 14px -apple-system,"Segoe UI",system-ui,sans-serif;cursor:pointer;padding:8px}
    .ub-h{min-height:20px;margin:-6px 0 10px;color:#ff9a9a;font-size:14px}
    .ub-adim{display:grid;gap:10px;margin:0 0 18px;text-align:left}
    .ub-adim div{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08)}
    .ub-adim i{flex:none;width:34px;height:34px;border-radius:10px;display:grid;place-items:center;color:#22e8ff;background:rgba(34,232,255,.12);font-style:normal;font-weight:800}
    .ub-adim i svg{width:20px;height:20px}
    .ub-ort.ub-sade{background:rgba(4,10,20,.55)}
    .ub-ok{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 70px);transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:8px;color:#fff;font:800 17px -apple-system,system-ui,sans-serif;text-shadow:0 2px 10px #000;animation:ubZ 1.1s ease-in-out infinite}
    .ub-ok i{width:54px;height:54px;border-radius:16px;display:grid;place-items:center;background:#22e8ff;color:#04202a;box-shadow:0 0 30px rgba(34,232,255,.7)} .ub-ok i svg{width:30px;height:30px}
    .ub-ok b{width:0;height:0;border-left:14px solid transparent;border-right:14px solid transparent;border-top:18px solid #22e8ff}
    @keyframes ubZ{0%,100%{transform:translate(-50%,0)}50%{transform:translate(-50%,12px)}}
    @keyframes ubG{from{opacity:0}}@keyframes ubY{from{opacity:0;transform:translateY(14px) scale(.98)}}
    @keyframes ubS{0%,60%,100%{transform:rotate(0)}10%{transform:rotate(14deg)}20%{transform:rotate(-12deg)}30%{transform:rotate(8deg)}40%{transform:rotate(-5deg)}}
    @media (prefers-reduced-motion:reduce){.ub-ort,.ub-k,.ub-ik svg{animation:none}}`; document.head.appendChild(s); }
  // K-1236: iPhone'da Safari dışı tarayıcı (Chrome, Instagram, Facebook vb.): ana ekrana ekleme Safari'den yapılır
  const digerIos = () => ios && /CriOS|FxiOS|EdgiOS|OPiOS|YaBrowser|GSA\/|Instagram|FBAN|FBAV|FB_IAB|Line\/|Twitter|Snapchat|TikTok|musical_ly|Telegram/i.test(navigator.userAgent);
  // K-1236: telefon bildirim servisine kaydolamıyorsa (Google servissiz Huawei, Brave vb.) zorunlu kilit 7 gün açılmaz
  const muafAn = o => 'umalBldMuaf:' + o.kim + ':' + (o.no || '');
  const muaf = o => { try { return (+localStorage.getItem(muafAn(o)) || 0) > Date.now(); } catch (e) { return false; } };
  const uygAdi = o => o.kim === 'veli' ? 'UMAL Veli' : o.kim === 'ogrenci' ? 'UMAL Öğrenci' : 'Atlas Panel';
  function calismiyor(el, o, kapat) {
    el.innerHTML = `<div class="ub-k"><div class="ub-ik">${ZIL}</div><small>BİLDİRİMLER</small><h2>Bu telefonda bildirim çalışmıyor</h2><p>Telefonunuz ya da tarayıcınız Atlas bildirimlerini alamıyor. Atlas'ı bildirimsiz kullanabilirsiniz; duyuruları uygulamanın içinde görürsünüz.</p>
      <button class="ub-b" data-ub="devam">Bildirimsiz devam et</button><button class="ub-s" data-ub="yeniden">Yeniden dene</button></div>`;
    el.querySelector('[data-ub="devam"]').onclick = () => { try { localStorage.setItem(muafAn(o), String(Date.now() + 7 * 864e5)); } catch (e) {} kapat(); };
    el.querySelector('[data-ub="yeniden"]').onclick = () => { kapat(); karsila(o); };
  }
  function kopyala(m) { const y = () => { try { const t = document.createElement('textarea'); t.value = m; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; } catch (e) { return false; } };
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(m).then(() => true, y); return Promise.resolve(y()); }
  let acikPencere = false;
  async function karsila(o) {
    try {
      if (acikPencere || !o || !o.sb) return;
      if (o.kim === 'personel' && pKapali(o.no)) return;   // kendi eliyle kapattı
      if (o.kim === 'personel' && destek() && Notification.permission === 'granted' && (await ac(o)).ok) return;   // 29 Aralık 2026: izin zaten varsa karşılama beklenmeden sessizce kaydolur
      // karşılama, şifre belirleme, acil duyuru gibi ekranlar kapanana kadar bekle
      const sifreAcik = () => { const x = document.getElementById('sifre'); return !!x && !x.closest('.gizli'); };   // 29 Aralık 2026: panelde #sifre, girişten sonra gizlenen giriş ekranının içindeki kutudur; gizli ekrandaki engel sayılmaz
      const engel = () => !!(document.getElementById('panelSelam') || document.querySelector('#selam:not(.gizli)') || document.getElementById('sifreEkran') || document.getElementById('acilEkran') || sifreAcik() || (o.kim === 'personel' && (location.hash === '#kbcikti' || document.querySelector('.kkl-ust'))));   // Kelebek sınav çıktıları açıkken (kod yazarken, basarken) araya girmez
      await new Promise(r => setTimeout(r, 2500)); let d = '', i = 0;
      do { for (; i < 120 && engel(); i++) await new Promise(r => setTimeout(r, 800)); if (engel() || acikPencere) return; d = await durum(); } while (engel() && i < 120);   // durum sorulurken araya bir ekran girdiyse yeniden beklenir
      if (engel() || acikPencere) return;
      if (d === 'acik') { tazele(o); return; }
      if (o.zorunlu && d === 'kapali' && muaf(o)) { tazele(o); return; }   // K-1236
      if (d !== 'kapali' && d !== 'ios-ekle' && d !== 'red') return;
      // K-731: ısrarcı — uygulama her açıldığında yeniden sorulur; "şimdi değil" yalnız bu oturum için geçerli (engellenmişse günde bir)
      const an = 'umalBldSor:' + o.kim + ':' + (o.no || ''); let ert = 0, otur = false; try { ert = +localStorage.getItem(an) || 0; otur = sessionStorage.getItem(an) === '1'; } catch (e) {}
      if (!o.zorunlu && (otur || ((d === 'red' || d === 'ios-ekle') && ert > Date.now()))) return;
      const ertele = (gun) => { try { sessionStorage.setItem(an, '1'); if (d === 'red') localStorage.setItem(an, String(Date.now() + 864e5)); if (d === 'ios-ekle') localStorage.setItem(an, String(Date.now() + (gun || 7) * 864e5)); } catch (e) {} };
      stil(); acikPencere = true;
      const el = document.createElement('div'); el.className = 'ub-ort'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
      const kapat = () => { el.remove(); acikPencere = false; };
      let hs = 0;   // K-1236: abonelik hatası sayacı
      if (d === 'ios-ekle' && digerIos()) {   // K-1236
        const adres = location.origin + location.pathname;
        el.innerHTML = `<div class="ub-k"><div class="ub-ik">${ZIL}</div><small>BİLDİRİMLER</small><h2>Atlas'ı Safari'de açın</h2><p>Bildirimler yalnız Safari'den ana ekrana eklenen uygulamada çalışır.</p>
          <div class="ub-adim"><div><i>1</i><span>Aşağıdaki düğmeyle <b>bağlantıyı kopyalayın</b>.</span></div><div><i>2</i><span><b>Safari</b>'yi açıp adres çubuğuna yapıştırın.</span></div><div><i>3</i><span><b>Paylaş</b> › <b>Ana Ekrana Ekle</b> deyin, oradan açıp giriş yapın.</span></div></div>
          <div class="ub-h"></div><button class="ub-b" data-ub="kopya">Bağlantıyı kopyala</button>${o.zorunlu ? '' : '<button class="ub-s" data-ub="sonra">Bu sefer değil</button>'}</div>`;
        document.body.appendChild(el);
        el.querySelector('[data-ub="kopya"]').onclick = async () => { const ok = await kopyala(adres), bt = el.querySelector('[data-ub="kopya"]'), ht = el.querySelector('.ub-h');
          if (ok) { bt.textContent = 'Kopyalandı'; ht.textContent = ''; } else ht.textContent = adres; };
        { const bs = el.querySelector('[data-ub="sonra"]'); if (bs) bs.onclick = () => { ertele(); kapat(); }; }
        return;
      }
      if (d === 'ios-ekle') {
        el.innerHTML = `<div class="ub-k"><div class="ub-ik">${ZIL}</div><small>BİLDİRİMLER</small><h2>Önce ana ekrana ekleyin</h2><p>iPhone ve iPad'de bildirimler yalnız ana ekrana eklenen uygulamada çalışır. Bir kez yapmanız yeterli.</p>
          <div class="ub-adim"><div><i>${PAYLAS}</i><span>Safari'nin altındaki <b>Paylaş</b> düğmesine dokunun.</span></div><div><i>${EKLE}</i><span>Aşağı kaydırıp <b>Ana Ekrana Ekle</b> › <b>Ekle</b> deyin.</span></div><div><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/><circle cx="12" cy="10" r="2.5" fill="currentColor" fill-opacity=".25"/></svg></i><span>Ana ekrandaki simgeden açıp <b>bir kez daha giriş yapın</b>; bildirim izni orada sorulacak.</span></div></div>
          <button class="ub-b" data-ub="tamam">Şimdi ekleyeyim</button>${o.zorunlu ? '' : '<button class="ub-s" data-ub="ekli">Zaten ana ekranımda, bir daha sorma</button><button class="ub-s" data-ub="sonra">Bu sefer değil</button>'}</div>`;
        document.body.appendChild(el);
        const ok = document.createElement('div'); ok.className = 'ub-ok'; ok.innerHTML = `<span>Paylaş'a dokunun</span><i>${PAYLAS}</i><b></b>`;
        el.querySelector('[data-ub="tamam"]').onclick = ev => { ev.stopPropagation(); el.querySelector('.ub-k').style.display = 'none'; el.classList.add('ub-sade'); el.appendChild(ok); el.onclick = () => { if (o.zorunlu) { ok.remove(); el.classList.remove('ub-sade'); el.querySelector('.ub-k').style.display = ''; el.onclick = null; return; } ertele(); kapat(); }; };
        { const bs = el.querySelector('[data-ub="sonra"]'), be = el.querySelector('[data-ub="ekli"]'); if (bs) bs.onclick = () => { ertele(); kapat(); }; if (be) be.onclick = () => { ertele(3650); kapat(); }; }   // ana ekrandaki uygulama ayrı; Safari sekmesinde bir daha sorulmaz
        return;
      }
      if (d === 'red') {
        el.innerHTML = `<div class="ub-k"><div class="ub-ik">${ZIL}</div><small>BİLDİRİMLER KAPALI</small><h2>Bildirimleri açmanız gerekiyor</h2><p>${METIN[o.kim] || METIN.ogrenci} Şu an bu cihazda bildirimler kapalı; telefon ayarlarından açın:</p>
          <div class="ub-adim">${ios ? `<div><i>1</i><span><b>Ayarlar</b> › <b>Bildirimler</b>'i açın.</span></div><div><i>2</i><span>Listeden <b>${o.kim === 'veli' ? 'UMAL Veli' : o.kim === 'ogrenci' ? 'UMAL Öğrenci' : 'Atlas'}</b>'ı seçin.</span></div><div><i>3</i><span><b>Bildirimlere İzin Ver</b>'i açın, sesi ve kilit ekranını da açık bırakın.</span></div>`
            : ekranda() ? `<div><i>1</i><span>Ana ekrandaki <b>${uygAdi(o)}</b> simgesine <b>basılı tutun</b>.</span></div><div><i>2</i><span><b>Uygulama bilgisi</b> › <b>Bildirimler</b>'e girin.</span></div><div><i>3</i><span>Bildirimleri açın, Atlas'a dönüp aşağıya dokunun.</span></div>`   // K-1236
            : `<div><i>1</i><span>Adres çubuğundaki <b>kilit simgesine</b> (ya da ⋮ › Ayarlar › Site ayarları) dokunun.</span></div><div><i>2</i><span><b>İzinler › Bildirimler</b>'i <b>İzin ver</b> yapın.</span></div><div><i>3</i><span>Sayfayı yenileyin.</span></div>`}</div>
          ${o.zorunlu ? '<div class="ub-h"></div>' : ''}<button class="ub-b" data-ub="tamam">${o.zorunlu ? 'Açtım, kontrol et' : 'Tamam, açacağım'}</button></div>`;
        document.body.appendChild(el);
        el.querySelector('[data-ub="tamam"]').onclick = async () => {
          if (!o.zorunlu) { ertele(); kapat(); return; }
          const bt = el.querySelector('[data-ub="tamam"]'), ht = el.querySelector('.ub-h'); bt.disabled = true;
          let x = ''; try { x = await durum(); } catch (e) {}
          if (x === 'acik') { kapat(); tazele(o); return; }
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {   // K-1236: ayardan açılmış, abonelik henüz yok
            bt.textContent = 'Açılıyor…'; const r = await ac(o);
            if (r.ok) { if (typeof o.tamam === 'function') o.tamam(); kapat(); return; }
            if (r.abone && navigator.onLine !== false && ++hs >= 2) { calismiyor(el, o, kapat); return; }
            ht.textContent = r.hata; bt.disabled = false; bt.textContent = 'Açtım, kontrol et'; return; }
          ht.textContent = 'Bildirimler hâlâ kapalı görünüyor. Ayarı açtıktan sonra uygulamayı tamamen kapatıp yeniden açın.'; bt.disabled = false; };
        return;
      }
      el.innerHTML = `<div class="ub-k"><div class="ub-ik">${ZIL}</div><small>BİLDİRİMLER</small><h2>Hiçbir şeyi kaçırmayın</h2><p>${METIN[o.kim] || METIN.ogrenci} Telefon izin isteyince <b>İzin ver</b> deyin.</p>
        <div class="ub-h"></div><button class="ub-b" data-ub="ac">Bildirimlere izin ver</button>${o.zorunlu ? '' : '<button class="ub-s" data-ub="sonra">Bu sefer değil</button>'}</div>`;
      document.body.appendChild(el);
      const b = el.querySelector('[data-ub="ac"]'), h = el.querySelector('.ub-h');
      b.onclick = async () => { b.disabled = true; b.textContent = 'Açılıyor…'; const r = await ac(o);
        if (r.ok) { if (o.deneme) { sw().then(g => g.showNotification('Atlas', { body: 'Bildirimler açık. Bu bir deneme bildirimidir.', icon: '/simge-192.png', tag: 'atlas-deneme' })).catch(() => {}); } el.querySelector('h2').textContent = 'Bildirimler açık'; el.querySelector('p').textContent = 'Artık önemli bir şey olduğunda telefonunuza anında haber gelecek.'; h.textContent = ''; b.remove(); { const us = el.querySelector('.ub-s'); if (us) us.remove(); } if (typeof o.tamam === 'function') o.tamam(); setTimeout(kapat, 1800); }
        else if (o.zorunlu && r.abone && navigator.onLine !== false && ++hs >= 2) calismiyor(el, o, kapat);   // K-1236
        else { h.textContent = r.hata; b.disabled = false; b.textContent = 'Yeniden dene'; if (typeof Notification !== 'undefined' && Notification.permission === 'denied') { if (o.zorunlu) { kapat(); karsila(o); return; } b.remove(); el.querySelector('.ub-s').textContent = 'Kapat'; } } };
      { const bs = el.querySelector('[data-ub="sonra"]'); if (bs) bs.onclick = () => { ertele(); kapat(); }; }
    } catch (e) { acikPencere = false; }
  }
  window.UmalBildirim = { durum, ac, tazele, kapat, karsila, ios, ekranda, personelDurum, personelAc, personelKapat };
})();
