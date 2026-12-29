// 29 Aralık 2026: üst çubuktaki zil → bu cihazda bildirimleri aç / kapat (Ahmet: "Bildirimleri açma kapama ekranı koy idarecilere de öyle bir butonları olsun"). Dokununca yüklenir.
(() => {
  'use strict';
  const ZIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9.5a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4s2-1.5 2-6.5z"/><path d="M10 19.5a2.2 2.2 0 0 0 4 0"/></svg>';
  const B = window.UmalBildirim, telefon = B.ios || /Android/.test(navigator.userAgent), burada = telefon ? 'telefonda' : 'bilgisayarda';
  const adimlar = L => `<ol class="bld-adim">${L.map(x => `<li>${x}</li>`).join('')}</ol>`;
  // X: { sb, D, pencereAc, onayla }
  async function ac(X) {
    const no = String(X.D.eposta || '').toLowerCase(), rol = X.D.rol, kodcu = ['bas', 'yonetici', 'baski'].includes(rol);
    const NE = { baski: 'Kelebek sınav çıktıları için kodunuz bildirimle gelir.', yonetici: 'Görev, çağrı ve duyurular ile Kelebek sınav kodunuz bildirimle gelir.', bas: 'Görev, çağrı ve duyurular ile Kelebek sınav kodunuz bildirimle gelir.' }[rol] || 'Boş ders görevi, müdür çağrısı ve idare duyuruları anında gelir.';
    const ciz = async (hata) => {
      const d = await B.personelDurum(no), acik = d === 'acik', acilir = acik || d === 'kapali';
      const yol = d === 'ios-ekle' ? '<p>iPhone ve iPad\'de bildirim yalnız ana ekrandaki Atlas\'ta çalışır:</p>' + adimlar(['Sayfayı <b>Safari</b>\'de açıp <b>Paylaş</b> düğmesine dokunun.', '<b>Ana Ekrana Ekle</b>, sonra <b>Ekle</b> deyin.', 'Ana ekrandaki Atlas\'ı açıp giriş yapın, bu zile yeniden dokunun.'])
        : d === 'red' ? '<p>Bildirimler bu cihazın ayarlarında engellenmiş. Açmak için:</p>' + adimlar(B.ios ? ['iPhone\'da <b>Ayarlar</b> › <b>Bildirimler</b>\'i açın.', 'Listeden <b>Atlas</b>\'ı seçip <b>Bildirimlere İzin Ver</b>\'i açın.', 'Atlas\'ı kapatıp yeniden açın.']
          : B.ekranda() && telefon ? ['Ana ekrandaki Atlas simgesine <b>basılı tutun</b>.', '<b>Uygulama bilgisi</b> › <b>Bildirimler</b>\'e girip izni açın.', 'Atlas\'ı kapatıp yeniden açın.'] : ['Adres çubuğunun solundaki <b>simgeye</b> dokunun.', '<b>Bildirimler</b>\'i <b>İzin ver</b> yapın.', 'Sayfayı yenileyin.'])
        : d === 'yok' ? '<p>Bu tarayıcı bildirimleri desteklemiyor. Atlas\'ı Chrome ile açın.</p>' : '';
      const h = `<div class="bld-ay"><h2>Bildirimler</h2><div class="bld-sat ${acik ? 'acik' : ''}"><i>${ZIL}</i><span><b>Bu ${burada} bildirimler</b><small>${acik ? 'Açık' : d === 'red' ? 'Engellenmiş' : d === 'ios-ekle' ? 'Önce ana ekrana ekleyin' : d === 'yok' ? 'Desteklenmiyor' : 'Kapalı'}</small></span>
        <button type="button" class="ob-anahtar" role="switch" aria-checked="${acik}" aria-label="Bu ${burada} bildirimler" ${acilir ? '' : 'disabled'}><b></b></button></div>
        <p>${NE}${kodcu && !telefon ? ' Kod bilgisayara gelmez, telefonunuzda açın.' : ''}</p>${yol}<p class="hata" role="alert">${hata || ''}</p></div>`;
      const I = document.getElementById('pencereIcerik'); if (I && I.querySelector('.bld-ay') && !document.getElementById('pencere').classList.contains('gizli')) I.innerHTML = h; else if (hata === undefined) X.pencereAc(h); else return;
      const a = document.querySelector('.bld-ay .ob-anahtar'); if (!a || a.disabled) return;
      a.onclick = async () => {
        a.disabled = true;
        if (acik && kodcu && telefon) { let hazir = true; try { const r = await X.sb.rpc('umal_ks_durum'); if (r.data && r.data.ok) hazir = r.data.telefon === 'hazir'; } catch (e) {}
          if (hazir && !await X.onayla('Kelebek sınav kodunuz bu telefona geliyorsa artık gelmez. Kapatılsın mı?')) { a.disabled = false; return; } }
        a.setAttribute('aria-checked', String(!acik));
        const r = acik ? await B.personelKapat(X.sb, no) : await B.personelAc(X.sb, no); ciz(r.ok ? '' : r.hata);
      };
    };
    await ciz();
  }
  window.UmalBildirimAyar = { ac };
})();
