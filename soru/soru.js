// K-498: Soru Hazırla — kitap / deneme PDF'inden soru seç, okul mizanpajında yeni PDF.
// Sorular resme çevrilmez: kaynak PDF'in o bölgesi vektör olarak yeni sayfaya yerleşir (pdf-lib embedPage), çözünürlük bozulmaz.
// Dosyalar sunucuya gitmez; her şey tarayıcıda olur. Yazılar (Türkçe harfler) Poppins ile yüksek çözünürlükte çizilip eklenir.
(function () {
  'use strict';
  const PT = 72 / 25.4, A4W = 595.28, A4H = 841.89;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tr = 'tr-TR';
  const ayarAnahtar = 'umal-soru-ayar-1';

  // ------------------------------------------------------------------ Temalar
  const TEMALAR = {
    klasik:   { ad: 'Klasik', aciklama: 'Lacivert + camgöbeği, yanında kareli çözüm alanı', renk: '#0fa3b8', koyu: '#0d2a4a', duzen: 'yan', bosluk: 'kareli', olcek: 100, boy: 48, ust: 'klasik', rozet: 'kare', sikler: true },
    sb:       { ad: 'Siyah-beyaz', aciklama: 'Fotokopiye uygun, dolgu yok', renk: '#000000', koyu: '#000000', duzen: 'yan', bosluk: 'kareli', olcek: 100, boy: 48, ust: 'klasik', rozet: 'cerceve', sikler: true, sb: true },
    tasarruf: { ad: 'Tasarruflu test', aciklama: 'İki sütun, az kâğıt', renk: '#000000', koyu: '#000000', duzen: 'alt2', bosluk: 'yok', olcek: 90, boy: 10, ust: 'sade', rozet: 'yazi', sikler: false, sb: true },
    dbs:      { ad: 'Ders Başarı Sınavı', aciklama: 'Sınav başlığı, puan kutusu, iki sütun', renk: '#0d2a4a', koyu: '#0d2a4a', duzen: 'alt2', bosluk: 'duz', olcek: 100, boy: 40, ust: 'sinav', rozet: 'daire', sikler: false },
    proje:    { ad: 'Proje ödevi', aciklama: 'Proje formatı: bölüm kutusu, teslim bandı, sayfayı dolduran çözüm alanı', renk: '#0fa3b8', koyu: '#0d2a4a', duzen: 'yan', bosluk: 'kareli', olcek: 100, boy: 56, ust: 'proje', rozet: 'kare', sikler: true, dagit: true },
    renkli:   { ad: 'Renkli test', aciklama: 'Renkli başlık bandı ve numaralar', renk: '#ff7a2f', koyu: '#1d2b53', duzen: 'yan', bosluk: 'kareli', olcek: 100, boy: 52, ust: 'renkli', rozet: 'renkli', sikler: true }
  };
  const RENKLER = ['#0fa3b8', '#0d2a4a', '#000000', '#2f6fd6', '#2fbf71', '#b06bff', '#ff7a2f', '#e0245e'];
  const PALET = ['#ff7a2f', '#2f9bff', '#2fbf71', '#b06bff', '#e0245e', '#f2b705'];
  const VARSAYILAN = { bolum: '1', tema: 'klasik', okul: 'ÜMRANİYE MERKEZ ANADOLU LİSESİ', yil: '2026–2027 Eğitim Öğretim Yılı', baslik: 'Matematik', alt: 'Test', sinif: '', not: '', bilgi: true, numara: true, anahtar: false, kitapcik: false, sayfaSoru: '0' };

  let A = {}; try { A = JSON.parse(localStorage.getItem(ayarAnahtar) || '{}'); } catch (e) { A = {}; }
  const ayar = Object.assign({}, VARSAYILAN, TEMALAR[A.tema || 'klasik'], A);
  const kaydet = () => { try { localStorage.setItem(ayarAnahtar, JSON.stringify(ayar)); } catch (e) {} };

  // ------------------------------------------------------------------ Kütüphaneler
  // K-1102: düğme simgeleri — emoji yerine Yazılı Hazırla'daki çizgi simge dili (aynı yollar)
  const IK = {
    dosya: '<path d="M3.5 7a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z" fill="currentColor" fill-opacity=".18"/><path d="M12 10.5v5M9.5 13 12 10.5 14.5 13"/>',
    arti: '<path d="M12 5v14M5 12h14"/>',
    goz: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" fill="currentColor" fill-opacity=".18"/><circle cx="12" cy="12" r="3"/>',
    pdf: '<path d="M13.5 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9z" fill="currentColor" fill-opacity=".18"/><path d="M13.5 3.5V9H19M12 11.5v6M9.5 15l2.5 2.5 2.5-2.5"/>',
    yeni: '<path d="M13.5 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9z" fill="currentColor" fill-opacity=".18"/><path d="M13.5 3.5V9H19M12 11.5v6M9 14.5h6"/>',
    kalem: '<path d="M4 20l1-4.5L15.5 5a2 2 0 0 1 3 3L8 18.5z" fill="currentColor" fill-opacity=".18"/><path d="M13.5 7l3 3"/>',
    okul: '<path d="M3 20.5h18M5 20.5V10l7-4.5 7 4.5v10.5" fill="currentColor" fill-opacity=".18"/><path d="M10 20.5v-4.5a2 2 0 0 1 4 0v4.5"/>',
    tahta: '<rect x="2.8" y="4" width="18.4" height="12.5" rx="2.2" fill="currentColor" fill-opacity=".18"/><rect x="2.8" y="4" width="18.4" height="12.5" rx="2.2"/><path d="M8.5 20.2h7M12 16.5v3.7"/>',
    paylas: '<circle cx="18" cy="5.5" r="2.5" fill="currentColor" fill-opacity=".18"/><circle cx="6" cy="12" r="2.5" fill="currentColor" fill-opacity=".18"/><circle cx="18" cy="18.5" r="2.5" fill="currentColor" fill-opacity=".18"/><path d="M8.2 10.8 15.8 6.7M8.2 13.2l7.6 4.1"/>',
    kaydet: '<path d="M5 4h11l3 3v13H5z" fill="currentColor" fill-opacity=".18"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
    yazdir: '<path d="M7 9V4h10v5"/><rect x="3.5" y="9" width="17" height="8" rx="2" fill="currentColor" fill-opacity=".2"/><path d="M7 14.5h10V20H7z"/>'
  };
  const ik = k => `<svg class="sh-ik" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IK[k]}</svg>`;
  let pdfjs = null, taban = '', logoUrl = '', sbc = null, eposta = '', yaziliyaCevir = null, okuldaYazdir = null;   // K-989: Sınav Hazırla köprüsü   // K-1101: okulda yazdır
  async function yukle() {
    if (!pdfjs) { pdfjs = await import(taban + 'pdf.min.mjs'); pdfjs.GlobalWorkerOptions.workerSrc = taban + 'pdf.worker.min.mjs'; }
    if (!window.PDFLib) await new Promise((ok, red) => { const s = document.createElement('script'); s.src = taban + 'pdf-lib.min.js'; s.onload = ok; s.onerror = () => red(new Error('pdf-lib yüklenemedi')); document.head.appendChild(s); });
    if (!yukle.font) {
      yukle.font = Promise.all([['400', 'Poppins-Regular.ttf'], ['500', 'Poppins-Medium.ttf'], ['700', 'Poppins-Bold.ttf']].map(async ([w, f]) => { const ff = new FontFace('UmalPoppins', `url(${taban + f})`, { weight: w }); await ff.load(); document.fonts.add(ff); })).catch(() => {});
    }
    await yukle.font;
  }

  // ------------------------------------------------------------------ Durum
  const S = { dosyalar: [], aktif: -1, sayfa: 1, secim: [], taslak: [], olcek: 1, kutu: null };   // taslak: sayfada işaretlenen, "Soru ekle" bekleyen kutular   // secim: {d, s, x0, y0, x1, y1, maske:[[...]], cevap}
  let kok = null;

  async function ac(el, o) {
    ac.son = o;   // K-1101: Yeni test aynı ayarlarla yeniden açar
    kok = el; taban = o.taban; logoUrl = o.logo; sbc = o.sb || null; eposta = o.eposta || ''; yaziliyaCevir = o.yaziliyaCevir || null; okuldaYazdir = o.okuldaYazdir || null;
    el.innerHTML = '<div class="soluk">Yükleniyor…</div>';
    await yukle();
    el.innerHTML = `<div class="sh-ana">
      <div class="kart sh-pdf"><div class="sh-arac"><label class="ikincil sh-dosya">${ik('dosya')}PDF aç<input type="file" id="shDosya" accept="application/pdf" multiple hidden></label><select id="shDosyaSec"></select>
          <span class="sh-sayfa"><button class="bag" id="shOnce" title="Önceki sayfa"><ok-s></ok-s></button>Sayfa <input id="shGit" type="number" min="1" value="1" title="Sayfa numarası yazıp Enter"><span id="shSayfaYazi">/ —</span><button class="bag" id="shSonra" title="Sonraki sayfa"><ok-r></ok-r></button><button class="ikincil" id="shGitBtn">Sayfaya git</button></span>
          <button class="ikincil" id="shHepsi" title="Bu sayfada bulunan bütün soruları işaretle">Sayfadakileri işaretle</button><button class="birincil" id="shEkle" disabled>${ik('arti')}Soru ekle</button></div>
        <div class="sh-gorunum" id="shGorunum"><div class="sh-bos" id="shBos"><b>Kitap ya da deneme PDF'ini buraya sürükleyin</b><span>ya da "PDF aç". Dosya bilgisayarınızdan çıkmaz.</span><span class="kucuk">Soruya tıklayın (Atlas soruyu kendisi bulur) ya da fareyle kutu çizin; sonra "Soru ekle". Sayfa boşalır, sonraki sayfaya geçebilirsiniz.</span></div><div class="sh-sahne gizli" id="shSahne"><canvas id="shTuval"></canvas><div class="sh-kat" id="shKat"></div></div></div></div>
      <div class="sh-yan">
        <div class="sh-eylem"><div class="sh-dugmeler"><button class="ikincil sh-yeni" id="shYeni" title="Listeyi boşaltır, açık PDF'leri kapatır; ayarlarınız kalır">${ik('yeni')}Yeni test</button><button class="ikincil" id="shOnizle">${ik('goz')}Önizle</button><button class="ikincil" id="shIndir">${ik('pdf')}Seçilenleri PDF yap</button></div>
          <div class="kucuk soluk" id="shBilgi" style="text-align:center">Soru seçin, sonra "Seçilenleri PDF yap". PDF bilgisayarınızda hazırlanır.</div></div>
        <div class="kart"><div class="sh-et sh-et-yeni"><span>SEÇİLEN SORULAR · <span id="shSay">0</span></span></div><div id="shListe" class="sh-liste"></div><div class="kucuk soluk" style="margin-top:6px">Sürükleyerek ya da ▲▼ ile sırayı değiştirin. Cevabı seçerseniz cevap anahtarı çıkar.</div></div>
        <div class="kart"><div class="sh-et">TEMA</div><div class="sh-temalar" id="shTemalar"></div>
          <div class="sh-et" style="margin-top:12px">RENK</div><div class="sh-renkler" id="shRenkler"></div>
          <div class="sh-et" style="margin-top:12px">DÜZEN</div><div class="sh-cip" data-g="duzen"><span data-v="yan">Yanında çözüm</span><span data-v="alt1">Tek sütun</span><span data-v="alt2">İki sütun</span></div>
          <div class="sh-et" style="margin-top:12px">ÇÖZÜM ALANI</div><div class="sh-cip" data-g="bosluk"><span data-v="kareli">Kareli</span><span data-v="cizgili">Çizgili</span><span data-v="duz">Düz</span><span data-v="yok">Boşluk yok</span></div>
          <div class="sh-et" style="margin-top:12px">SAYFA BAŞINA SORU</div><div class="sh-cip" data-g="sayfaSoru"><span data-v="0">Otomatik</span><span data-v="2">2</span><span data-v="3">3</span><span data-v="4">4</span><span data-v="5">5</span><span data-v="6">6</span><span data-v="8">8</span></div>
          <div class="sh-not" style="font-size:11.5px;opacity:.7;margin-top:4px">Sayı seçilirse her sayfaya en çok o kadar soru konur; sorular ve çözüm alanları sayfayı dolduracak şekilde büyütülür.</div>
          <label class="sh-kaydir">Soru büyüklüğü <b id="shOlcekD"></b><input type="range" id="shOlcek" min="60" max="140" step="5"></label>
          <label class="sh-kaydir">Boşluk büyüklüğü <b id="shBoyD"></b><input type="range" id="shBoy" min="0" max="120" step="2"></label></div>
        <div class="kart"><div class="sh-et">BAŞLIK</div><div class="sh-ayar">
          <label class="tam">Okul<input data-a="okul"></label><label class="tam">Yıl satırı<input data-a="yil"></label>
          <label>Başlık<input data-a="baslik" placeholder="9. Sınıf Matematik"></label><label>Alt başlık<input data-a="alt" placeholder="Test / Ders Başarı Sınavı"></label>
          <label>Sınıf<input data-a="sinif" placeholder="9-A"></label><label class="sh-proje">Bölüm (proje)<input data-a="bolum" placeholder="1"></label><label>Not / tarih<input data-a="not" placeholder="Teslim: 9 Nisan 2027"></label><label class="tam">Hazırlayan (Testler'de görünür)<input data-a="hazirlayan" placeholder="Adınız Soyadınız"></label></div>
          <div class="sh-cip coklu" style="margin-top:10px"><span data-t="bilgi">Ad-Sınıf-No kutusu</span><span data-t="sikler">A–E şıkları</span><span data-t="numara">Soru numarası</span><span data-t="anahtar">Cevap anahtarı</span><span data-t="kitapcik">A/B kitapçık</span></div></div>
      </div></div>`;
    stilEkle();
    baglan();
    ayarCiz(); listeCiz(); dosyaCiz();
    if (S.dosyalar.length) sayfaCiz();
  }

  function stilEkle() {
    if (document.getElementById('shStil')) return;
    const st = document.createElement('style'); st.id = 'shStil';
    st.textContent = `.sh-ana { display: grid; grid-template-columns: minmax(0, 1fr) 370px; gap: 16px; align-items: start; }
.sh-pdf { padding: 0; overflow: hidden; display: flex; flex-direction: column; min-height: calc(100vh - 60px); }
.sh-arac { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; padding: 10px 12px; border-bottom: 1px solid var(--cizgi); }
.sh-arac select { max-width: 240px; } #shGit { width: 64px; padding: 5px 6px; text-align: center; } .sh-sayfa { display: inline-flex; gap: 8px; align-items: center; color: var(--soluk); } .sh-sayfa .bag { font-size: 20px; padding: 0 4px; }
.sh-dosya { cursor: pointer; }
.sh-gorunum { flex: 1; overflow: auto; background: #0a1220; padding: 16px; position: relative; }
.sh-gorunum.surukle { outline: 2px dashed var(--neon); outline-offset: -10px; }
.sh-bos { height: 100%; min-height: 420px; display: flex; flex-direction: column; gap: 8px; align-items: center; justify-content: center; text-align: center; color: var(--soluk); border: 2px dashed var(--cizgi); border-radius: 16px; padding: 20px; } .sh-bos b { color: #fff; font-size: 17px; }
.sh-sahne { position: relative; margin: 0 auto; width: max-content; box-shadow: 0 6px 30px rgba(0,0,0,.6); cursor: crosshair; user-select: none; }
.sh-sahne canvas { display: block; } .sh-kat { position: absolute; inset: 0; }
.sh-k { position: absolute; border-radius: 5px; }
.sh-k.oneri { border: 2px dashed rgba(34,232,255,.7); cursor: pointer; } .sh-k.oneri:hover { background: rgba(34,232,255,.10); }
.sh-k.secili { border: 2.5px solid var(--neon); background: rgba(34,232,255,.10); }
.sh-k i { position: absolute; top: -12px; left: -2px; font-style: normal; font-weight: 800; font-size: 11px; padding: 0 7px; border-radius: 6px; white-space: nowrap; }
.sh-k.oneri i { background: #13233a; color: var(--neonacik); border: 1px solid rgba(127,246,255,.6); } .sh-k.secili i { background: var(--neon); color: #06202a; }
.sh-k .x { position: absolute; top: -12px; right: -2px; background: #ff3b4e; color: #fff; border: 0; border-radius: 6px; font-size: 11px; font-weight: 800; padding: 0 6px; cursor: pointer; }
.sh-k .tut { position: absolute; width: 12px; height: 12px; background: var(--neon); border: 2px solid #06202a; border-radius: 3px; }
.sh-k .tut.sa { right: -7px; bottom: -7px; cursor: nwse-resize; } .sh-k .tut.so { left: -7px; top: -7px; cursor: nwse-resize; } .sh-k .tut.ss { right: -7px; top: -7px; cursor: nesw-resize; } .sh-k .tut.sl { left: -7px; bottom: -7px; cursor: nesw-resize; }
.sh-cizim { position: absolute; border: 2px solid var(--neon); background: rgba(34,232,255,.12); border-radius: 4px; pointer-events: none; }
.sh-yan { display: flex; flex-direction: column; gap: 12px; position: sticky; top: 12px; max-height: calc(100vh - 24px); overflow: auto; padding-right: 8px; scrollbar-gutter: stable; }
.sh-yan .kart { padding: 14px; }
.sh-et { font-size: 11px; font-weight: 800; letter-spacing: 1.5px; color: var(--soluk); margin-bottom: 8px; }
.sh-ik { flex: none; vertical-align: -4px; margin-right: 7px; } .sh-dugmeler button, .sh-arac button, .sh-arac .sh-dosya, .sh-pd button { display: inline-flex; align-items: center; justify-content: center; }   /* K-1104: yalnız simgeli düğmeler (tema kutuları hariç) */
.sh-et-yeni { display: flex; align-items: center; justify-content: space-between; gap: 8px; } .sh-yeni { font-size: 12px; letter-spacing: 0; padding: 5px 12px; } .sh-yeni.emin { background: transparent; color: #ff6b78; border-color: #ff4d5e; }
.sh-liste { display: flex; flex-direction: column; gap: 6px; }
.sh-s { display: flex; align-items: center; gap: 8px; background: var(--koyu); border: 1px solid var(--cizgi); border-radius: 10px; padding: 6px 8px; cursor: grab; }
.sh-s.ustte { border-color: var(--neon); } .sh-s b { background: var(--neon); color: #06202a; border-radius: 6px; padding: 0 7px; font-size: 12px; min-width: 26px; text-align: center; }
.sh-s .ad { flex: 1; min-width: 0; font-size: 13px; color: var(--soluk); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer; }
.sh-s select { padding: 2px 4px; border-radius: 7px; font-size: 12px; width: auto; } .sh-s .bag { font-size: 14px; padding: 4px 7px; border-radius: 7px; } .sh-s .bag:hover { background: rgba(34,232,255,.12); } .sh-s .bag[data-is="sil"] { margin-left: 4px; }
.sh-temalar { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.sh-tema { text-align: left; background: var(--koyu); border: 1.5px solid var(--cizgi); border-radius: 10px; padding: 7px 9px; color: #fff; cursor: pointer; }
.sh-tema b { display: block; font-size: 13px; } .sh-tema small { color: var(--soluk); font-size: 11px; line-height: 1.25; display: block; } .sh-tema.secili { border-color: var(--neon); background: rgba(34,232,255,.10); }
.sh-renkler { display: flex; gap: 7px; flex-wrap: wrap; align-items: center; } .sh-renkler button { width: 26px; height: 26px; border-radius: 50%; border: 2px solid #fff3; cursor: pointer; padding: 0; }
.sh-renkler button.secili { outline: 2.5px solid var(--neon); outline-offset: 2px; } .sh-renkler input { width: 34px; height: 28px; padding: 0; border: 0; background: none; }
.sh-cip { display: flex; flex-wrap: wrap; gap: 6px; } .sh-cip span { border: 1px solid var(--cizgi); border-radius: 9px; padding: 5px 10px; color: var(--soluk); font-weight: 700; font-size: 12px; cursor: pointer; user-select: none; }
.sh-cip span.secili { border-color: var(--neon); color: var(--neonacik); background: rgba(34,232,255,.10); }
.sh-kaydir { display: block; margin-top: 12px; font-size: 13px; color: var(--soluk); } .sh-kaydir b { color: var(--neonacik); float: right; } .sh-kaydir input { width: 100%; padding: 0; accent-color: var(--neon); }
.sh-ayar { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1fr); gap: 8px; } .sh-ayar label { min-width: 0; display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--soluk); } .sh-ayar label.tam { grid-column: 1 / -1; } .sh-ayar input { width: 100%; }
.sh-yan button, .sh-arac button, .sh-arac label { text-transform: none; }
.sh-eylem { position: sticky; top: 0; z-index: 3; background: var(--zemin); padding-bottom: 6px; display: flex; flex-direction: column; gap: 6px; }
.sh-dugmeler { display: grid; grid-template-columns: 1fr 2fr; gap: 8px; } .sh-dugmeler button { padding: 13px; font-size: 15px; }
.sh-dugmeler { grid-template-columns: 1fr; gap: 7px; } .sh-dugmeler button { width: 100%; min-height: 44px; padding: 9px 14px; font-size: 14.5px; white-space: nowrap; }   /* K-1103: eşit boy, tek sütun, hepsi çerçeveli */
.sh-dugmeler { gap: 6px; } .sh-dugmeler button { min-height: 38px; padding: 6px 14px; font-size: 14px; } .sh-eylem { box-shadow: 0 10px 12px -10px rgba(0,0,0,.7); border-bottom: 1px solid var(--cizgi); padding-bottom: 8px; }   /* K-1104: sabit alan daha kısa, altı ayrık */
#shHepsi.isaretli { color: #3ef08a; border-color: #3ef08a; box-shadow: inset 0 0 0 1px #3ef08a; } #shHepsi.bos { color: #ffb547; border-color: #ffb547; }
.sh-pust { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding-right: 44px; } .sh-pdler { margin-left: auto; display: flex; flex-direction: column; gap: 6px; align-items: flex-end; }
.sh-pd { display: flex; gap: 8px; align-items: center; } .sh-pd button { text-transform: none; padding: 9px 14px; }
.sh-onizle { display: flex; flex-direction: column; gap: 14px; align-items: center; max-height: 78vh; overflow: auto; background: #0a1220; padding: 14px; border-radius: 12px; } .sh-onizle canvas { max-width: 100%; box-shadow: 0 4px 20px rgba(0,0,0,.5); background: #fff; }
body.rol-ogretmen .saat-kutu { display: none; }
@media (max-width: 1100px) { .sh-ana { grid-template-columns: 1fr; } .sh-yan { position: static; max-height: none; } .sh-pdf { min-height: 60vh; } }`;
    document.head.appendChild(st);
  }

  // ------------------------------------------------------------------ Dosyalar
  async function dosyaEkle(files) {
    for (const f of files) {
      if (!/pdf$/i.test(f.type) && !/\.pdf$/i.test(f.name)) continue;
      const bayt = new Uint8Array(await f.arrayBuffer());
      try {
        const doc = await pdfjs.getDocument({ data: bayt.slice() }).promise;
        S.dosyalar.push({ ad: f.name.replace(/\.pdf$/i, ''), bayt, doc, metin: {} });
        S.aktif = S.dosyalar.length - 1; S.sayfa = 1;
      } catch (e) { bilgi('“' + f.name + '” açılamadı: ' + (e.message || e)); }
    }
    dosyaCiz(); if (S.aktif >= 0) sayfaCiz();
  }
  function dosyaCiz() {
    const sel = kok.querySelector('#shDosyaSec');
    sel.innerHTML = S.dosyalar.map((d, i) => `<option value="${i}" ${i === S.aktif ? 'selected' : ''}>${esc(d.ad)}</option>`).join('');
    sel.classList.toggle('gizli', S.dosyalar.length < 2);
  }

  // ------------------------------------------------------------------ Sayfa ve öneriler
  let cizGorev = null, vp = null;
  const vpRect = r => { const a = vp.convertToViewportPoint(r[0], r[1]), b = vp.convertToViewportPoint(r[2], r[3]); return [a[0], a[1], b[0], b[1]]; };
  let hazir = false;   // sayfa çizilip yazıları okunana kadar seçim yapılmaz (eski sayfanın kutuları yeni sayfaya karışmasın)
  async function sayfaCiz() {
    const D_ = S.dosyalar[S.aktif]; if (!D_) return;
    if (S.taslak.length && S.taslak.some(k => k.d !== S.aktif || k.s !== S.sayfa)) { const n = taslakEkle(true); if (n) bilgi(n + ' işaretli soru listeye eklendi.'); }
    hazir = false; const kat0 = kok.querySelector('#shKat'); if (kat0) kat0.innerHTML = '';
    const hb0 = kok.querySelector('#shHepsi'); if (hb0) hb0.classList.remove('isaretli', 'bos');   // K-1104: yeni sayfada düğme eski rengine döner
    const istek = sayfaCiz.n = (sayfaCiz.n || 0) + 1;
    kok.querySelector('#shBos').classList.add('gizli'); kok.querySelector('#shSahne').classList.remove('gizli');
    S.sayfa = Math.max(1, Math.min(D_.doc.numPages, S.sayfa));
    kok.querySelector('#shSayfaYazi').textContent = `/ ${D_.doc.numPages}`; const gi = kok.querySelector('#shGit'); if (gi && document.activeElement !== gi) gi.value = S.sayfa;
    bilgi('Sayfa yükleniyor…');
    if (cizGorev) { try { cizGorev.cancel(); } catch (e) {} cizGorev = null; }
    try {
      const pg = await D_.doc.getPage(S.sayfa);
      if (istek !== sayfaCiz.n) return;
      const gen = kok.querySelector('#shGorunum').clientWidth - 40, v1 = pg.getViewport({ scale: 1 });
      const v = pg.getViewport({ scale: Math.max(0.6, Math.min(2.2, gen / v1.width)) }), dpr = Math.min(2, window.devicePixelRatio || 1);
      // her çizim yeni tuvale (aynı tuvale iki çizim pdf.js'de hata veriyordu); bitince eskisiyle yer değiştirir
      const cv = document.createElement('canvas'); cv.id = 'shTuval';
      cv.width = Math.floor(v.width * dpr); cv.height = Math.floor(v.height * dpr); cv.style.width = v.width + 'px'; cv.style.height = v.height + 'px';
      const gorev = cizGorev = pg.render({ canvasContext: cv.getContext('2d', { willReadFrequently: true }), viewport: v, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : null });
      try { await gorev.promise; } catch (e) { if (istek === sayfaCiz.n && !(e && /cancel/i.test(e.name + ' ' + e.message))) { console.error(e); bilgi('Sayfa çizilemedi: ' + (e.message || e)); } return; }
      if (istek !== sayfaCiz.n) return;
      cizGorev = null; const eski = kok.querySelector('#shTuval'); if (eski) eski.replaceWith(cv); vp = v;
      if (!D_.metin[S.sayfa]) { try { D_.metin[S.sayfa] = await sayfaMetni(pg); } catch (e) { console.error('metin', e); D_.metin[S.sayfa] = { L: [], oner: [] }; } }
      if (istek !== sayfaCiz.n) return;   // bu arada başka sayfaya geçildi
    } catch (e) { console.error(e); if (istek === sayfaCiz.n) bilgi('Sayfa açılamadı: ' + (e.message || e)); return; }
    hazir = true;
    try { katCiz(); } catch (e) { console.error('kat', e); }
    const M_ = D_.metin[S.sayfa]; bilgi(M_.oner.length ? `Bu sayfada ${M_.oner.length} soru bulundu: tıklayın ya da "Sayfadakileri işaretle".` : 'Soruya tıklayın ya da fareyle kutu çizin.');
  }
  async function sayfaMetni(pg) {
    const tc = await pg.getTextContent(), L = [];
    for (const it of tc.items) {
      if (!it.str || !it.transform) continue;
      const t = it.transform, fs = Math.hypot(t[2], t[3]) || Math.abs(t[3]) || 10;
      L.push({ s: it.str, x: t[4], y: t[5], w: it.width || 0, fs });
    }
    // soru numaraları: "12." / "12)" / "12" + "." ; sütunlarına göre öneri kutuları
    const NO = /^\s*(\d{1,3})\s*[.)]\s*$/, nolar = [];
    L.forEach((m, i) => {
      let r = NO.exec(m.s), w = m.w;
      if (!r && /^\s*\d{1,3}\s*$/.test(m.s) && L[i + 1] && /^\s*[.)]/.test(L[i + 1].s) && Math.abs(L[i + 1].y - m.y) < 2) { r = [0, m.s.trim()]; w = L[i + 1].x + (L[i + 1].w || 3) - m.x; }
      if (!r) {   // "10. Bir ABC üçgeninde" gibi numara ile metin aynı parçadaysa: numaranın genişliği harf oranından
        const b = /^\s*(\d{1,3})\s*[.)]\s+\S/.exec(m.s);
        if (b && m.s.length > 0) { r = b; w = m.w * (b[0].length - 1) / m.s.length; }
      }
      if (r && +r[1] > 0) nolar.push({ n: +r[1], x: m.x, y: m.y, w, fs: m.fs });
    });
    const v = pg.getViewport({ scale: 1 }), [vx0, vy0, vx1, vy1] = v.viewBox;
    // sütun: numaraların x'i 25 pt içinde aynı sütun; sütunun sağı bir sonraki sütunun solu ya da sayfa yazı sınırı
    const xler = [...new Set(nolar.map(n => Math.round(n.x / 25)))].sort((a, b) => a - b).map(k => Math.min(...nolar.filter(n => Math.round(n.x / 25) === k).map(n => n.x)));
    const govde = L.filter(m => m.y > vy0 + (vy1 - vy0) * .1 && !/^\s*\d{1,3}\s*[.)]?\s*$/.test(m.s));   // soru numaraları ve sayfa altı (sayfa numarası, alt bilgi) hariç
    const sag = Math.max(...L.map(m => m.x + m.w), vx1 - 30), alt = govde.length ? Math.min(...govde.map(m => m.y - m.fs * .35)) : vy0 + 30;
    // sütunun en alttaki yazısı (sayfa altı hariç); soru resimse yazı yoktur, o zaman sayfanın alt payına kadar (boşluk sonra kırpılır)
    const altSut = (x0, x1, ust) => { const g = govde.filter(m => m.x >= x0 - 2 && m.x <= x1 && m.y < ust - 2); return g.length ? Math.min(...g.map(m => m.y - m.fs * .35)) - 40 : vy0; };
    const oner = [];
    xler.forEach((x, ci) => {
      const ns = nolar.filter(n => Math.abs(n.x - x) < 25).sort((a, b) => b.y - a.y);
      const xs = ci + 1 < xler.length ? xler[ci + 1] - 5 : vx1 - 6;   // sütun ayracı / çerçeve kırpmada atılır
      ns.forEach((n, j) => {
        const ust = n.y + n.fs * 1.05 + 3, ss = j + 1 < ns.length ? ns[j + 1].y + ns[j + 1].fs * 1.05 + 1 : Math.min(n.y - 20, Math.max(vy0 + (vy1 - vy0) * .08, altSut(x, xs, n.y) - 4));
        if (ust - ss < 14) return;
        oner.push({ n: n.n, x0: n.x - 4, x1: xs, y0: ss, y1: ust, maske: [[n.x - 1.5, n.y - n.fs * .3, n.x + n.w + 1.5, n.y + n.fs * .95]] });
      });
    });
    return { L, oner };
  }
  // kutuyu boş kenarlardan kırp (ekrandaki tuvalden; maske hariç)
  function kirp(k) {
    const cv = kok.querySelector('#shTuval'), dpr = cv.width / vp.width, ctx = cv.getContext('2d', { willReadFrequently: true });
    const [ax, ay, bx, by] = vpRect([k.x0, k.y0, k.x1, k.y1]);
    const X0 = Math.max(0, Math.floor(Math.min(ax, bx) * dpr)), X1 = Math.min(cv.width, Math.ceil(Math.max(ax, bx) * dpr)), Y0 = Math.max(0, Math.floor(Math.min(ay, by) * dpr)), Y1 = Math.min(cv.height, Math.ceil(Math.max(ay, by) * dpr));
    if (X1 - X0 < 4 || Y1 - Y0 < 4) return k;
    const im = ctx.getImageData(X0, Y0, X1 - X0, Y1 - Y0).data, W = X1 - X0;
    const mk = (k.maske || []).map(m => { const [p, q, r, s] = vpRect(m); return [Math.min(p, r) * dpr - X0, Math.min(q, s) * dpr - Y0, Math.max(p, r) * dpr - X0, Math.max(q, s) * dpr - Y0]; });
    const H = Y1 - Y0, dolu = new Uint8Array(W * H), sut = new Uint32Array(W), sat = new Uint32Array(H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4; if (im[i] > 238 && im[i + 1] > 238 && im[i + 2] > 238) continue;
      if (mk.some(m => x >= m[0] && x <= m[2] && y >= m[1] && y <= m[3])) continue;
      dolu[y * W + x] = 1; sut[x]++; sat[y]++;
    }
    // kenardaki uzun ince çizgiler (sütun ayracı, sayfa altı çizgisi) sorudan sayılmaz
    const cs = new Uint8Array(W), rs = new Uint8Array(H);
    for (let x = 0; x < W; x++) if ((x < W * .15 || x > W * .85) && sut[x] > H * .7) cs[x] = 1;
    for (let y = 0; y < H; y++) if ((y < H * .15 || y > H * .85) && sat[y] > W * .7) rs[y] = 1;
    // çizginin ötesi (sayfa altı, öbür sütun) de alınmaz
    let lx = 0, rx = W - 1, ty = 0, alY = H - 1;
    for (let x = 0; x < W * .15; x++) if (cs[x]) lx = x + 1;
    for (let x = W - 1; x > W * .85; x--) if (cs[x]) rx = x - 1;
    for (let y = 0; y < H * .15; y++) if (rs[y]) ty = y + 1;
    for (let y = H - 1; y > H * .85; y--) if (rs[y]) alY = y - 1;
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = ty; y <= alY; y++) { for (let x = lx; x <= rx; x++) { if (!dolu[y * W + x]) continue; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    if (x1 < 0) return k;
    const pad = 3 * dpr, p1 = vp.convertToPdfPoint((X0 + x0 - pad) / dpr, (Y0 + y0 - pad) / dpr), p2 = vp.convertToPdfPoint((X0 + x1 + pad) / dpr, (Y0 + y1 + pad) / dpr);
    return Object.assign({}, k, { x0: Math.max(k.x0, Math.min(p1[0], p2[0])), x1: Math.min(k.x1, Math.max(p1[0], p2[0])), y0: Math.max(k.y0, Math.min(p1[1], p2[1])), y1: Math.min(k.y1, Math.max(p1[1], p2[1])) });
  }
  function maskeBul(k) {   // elle çizilen kutuda sol üstteki soru numarası
    const m = (S.dosyalar[S.aktif].metin[S.sayfa] || { L: [] }).L;
    const r = m.filter(t => /^\s*\d{1,3}\s*([.)]\s*$|[.)]?\s*$|[.)]\s+\S)/.test(t.s) && t.x >= k.x0 - 2 && t.x <= k.x0 + 45 && t.y <= k.y1 + 2 && t.y >= k.y1 - 40).sort((a, b) => b.y - a.y)[0];
    if (!r) return [];
    const b = /^\s*\d{1,3}\s*[.)]/.exec(r.s), w = b && b[0].length < r.s.trim().length ? r.w * b[0].length / r.s.length : r.w;
    return [[r.x - 1.5, r.y - r.fs * .3, r.x + w + 2, r.y + r.fs * .95]];
  }
  const ayni = (a, b) => a.d === b.d && a.s === b.s && Math.abs(a.x0 - b.x0) < 3 && Math.abs(a.y1 - b.y1) < 3;
  function secimEkle(k, n) {   // sayfada işaretle (taslak); "Soru ekle" ile listeye geçer
    const yeni = kirp(Object.assign({ d: S.aktif, s: S.sayfa, kno: n || null, cevap: '' }, k));
    if (S.secim.some(x => ayni(x, yeni)) || S.taslak.some(x => ayni(x, yeni))) return false;
    S.taslak.push(yeni); return true;
  }
  function plHazirla(d) {   // K-1102: pdf-lib ile kaynak PDF'i bir kez çözümle (87 MB'lık kitapta ~3,3 sn sürüyordu, her Önizle ve PDF yap'ta tekrarlanıyordu)
    const D_ = S.dosyalar[d]; if (!D_) return Promise.reject(new Error('Dosya yok'));
    if (!D_.pl) D_.pl = window.PDFLib.PDFDocument.load(D_.bayt, { ignoreEncryption: true }).catch(e => { D_.pl = null; throw e; });
    return D_.pl;
  }
  function taslakEkle(sessiz) {   // işaretlenenler listeye; sayfa boşalır
    const n = S.taslak.length; if (!n) return 0;
    [...new Set(S.taslak.map(k => k.d))].forEach(d => { if (window.PDFLib && S.dosyalar[d] && !S.dosyalar[d].pl) setTimeout(() => plHazirla(d).catch(() => {}), 300); });   // K-1102: Önizle'ye basılmadan hazır olsun
    S.secim.push(...S.taslak); S.taslak = [];
    listeCiz(); katCiz(); if (!sessiz) bilgi(n + ' soru eklendi. Başka sayfaya geçip devam edebilirsiniz.');
    return n;
  }
  // tıklanan yerdeki soruyu kendisi bul: yazı bloğunu boş bantlara (≥ 16 pt) ve sütun ayraçlarına göre ayır
  function otoBul(px, py) {
    const cv = kok.querySelector('#shTuval'), dpr = cv.width / vp.width, W = cv.width, H = cv.height;
    const im = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
    const dolu = (x, y) => { const i = (y * W + x) * 4; return !(im[i] > 238 && im[i + 1] > 238 && im[i + 2] > 238); };
    const X = Math.round(px * dpr), Y = Math.round(py * dpr), olc = vp.scale * dpr, G = Math.round(16 * olc), GX = Math.round(14 * olc);
    // sütun ayraçları: sayfa boyunun yarısından uzun dikey çizgiler
    let L = Math.round(W * .03), R = Math.round(W * .97);
    for (let x = 0; x < W; x += 1) {
      let n = 0; for (let y = 0; y < H; y += 3) if (dolu(x, y)) n++;
      if (n * 3 > H * .5) { if (x < X - 2) L = Math.max(L, x + 3); else if (x > X + 2) { R = Math.min(R, x - 3); break; } }
    }
    const satirDolu = y => { let n = 0; for (let x = L; x <= R; x += 2) if (dolu(x, y)) n++; return n; };
    const uzunCizgi = y => satirDolu(y) * 2 > (R - L) * .8;
    let y0 = Y, y1 = Y;
    let k = 0; while (k < 50 * olc && !satirDolu(Y - k) && !satirDolu(Y + k)) k++;   // boş yere tıklandıysa en yakın yazı
    if (k >= 50 * olc) return null;
    const bas = satirDolu(Y - k) ? Y - k : Y + k;
    for (let y = bas, bos = 0; y > 0; y--) { if (uzunCizgi(y)) break; if (satirDolu(y)) { y0 = y; bos = 0; } else if (++bos >= G) break; }
    for (let y = bas, bos = 0; y < H - 1; y++) { if (uzunCizgi(y)) break; if (satirDolu(y)) { y1 = y; bos = 0; } else if (++bos >= G) break; }
    if (y0 > bas) y0 = bas; if (y1 < bas) y1 = bas;
    // yatay: bu satırlarda sağa-sola, ≥ 14 pt boş sütun bandına kadar
    const sutunDolu = x => { for (let y = y0; y <= y1; y += 2) if (dolu(x, y)) return true; return false; };
    let x0 = Math.max(L, Math.min(X, R)), x1 = x0;
    for (let x = x0, bos = 0; x >= L; x--) { if (sutunDolu(x)) { x0 = x; bos = 0; } else if (++bos >= GX * 3) break; }
    for (let x = x1, bos = 0; x <= R; x++) { if (sutunDolu(x)) { x1 = x; bos = 0; } else if (++bos >= GX * 3) break; }
    if (y1 - y0 < 8 * olc || x1 - x0 < 20 * olc) return null;
    const pad = 4 * olc, a = vp.convertToPdfPoint((x0 - pad) / dpr, (y0 - pad) / dpr), b = vp.convertToPdfPoint((x1 + pad) / dpr, (y1 + pad) / dpr);
    const kk = { x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), y0: Math.min(a[1], b[1]), y1: Math.max(a[1], b[1]) }; kk.maske = maskeBul(kk);
    return kk;
  }
  function katCiz() {
    const kat = kok.querySelector('#shKat'); if (!vp || !hazir) return;
    const M = S.dosyalar[S.aktif].metin[S.sayfa] || { oner: [] };
    const bu = S.taslak.map((k, i) => [k, i]).filter(([k]) => k.d === S.aktif && k.s === S.sayfa);
    const eklenen = S.secim.filter(k => k.d === S.aktif && k.s === S.sayfa);   // listeye eklenmişler sayfada gösterilmez (sayfa boşalır)
    const eb = kok.querySelector('#shEkle'); if (eb) { eb.disabled = !S.taslak.length; eb.innerHTML = ik('arti') + (S.taslak.length ? `Soru ekle (${S.taslak.length})` : 'Soru ekle'); }
    const rect = k => { const [a, b, c, d] = vpRect([k.x0, k.y0, k.x1, k.y1]); return `left:${Math.min(a, c)}px;top:${Math.min(b, d)}px;width:${Math.abs(c - a)}px;height:${Math.abs(d - b)}px`; };
    const ortusur = (k, o) => k.kno === o.n || ayni(k, Object.assign({ d: S.aktif, s: S.sayfa }, o)) || (Math.min(k.x1, o.x1) - Math.max(k.x0, o.x0) > 20 && Math.min(k.y1, o.y1) - Math.max(k.y0, o.y0) > 15);
    kat.innerHTML = M.oner.filter(o => !bu.some(([k]) => ortusur(k, o)) && !eklenen.some(k => ortusur(k, o))).map((o, j) => `<div class="sh-k oneri" data-o="${M.oner.indexOf(o)}" style="${rect(o)}"><i>${o.n}. soru · ekle</i></div>`).join('')
      + bu.map(([k, i]) => `<div class="sh-k secili" data-i="${i}" style="${rect(k)}"><i>✓ ${S.secim.length + i + 1}</i><button class="x" data-sil="${i}">✕</button><span class="tut so" data-tut="so"></span><span class="tut ss" data-tut="ss"></span><span class="tut sl" data-tut="sl"></span><span class="tut sa" data-tut="sa"></span></div>`).join('');
  }
  const kirpSiz = o => o;

  // ------------------------------------------------------------------ Etkileşim
  function baglan() {
    const q = s => kok.querySelector(s);
    q('#shDosya').onchange = ev => { dosyaEkle([...ev.target.files]); ev.target.value = ''; };
    const gor = q('#shGorunum');
    gor.addEventListener('dragover', ev => { ev.preventDefault(); gor.classList.add('surukle'); });
    gor.addEventListener('dragleave', () => gor.classList.remove('surukle'));
    gor.addEventListener('drop', ev => { ev.preventDefault(); gor.classList.remove('surukle'); dosyaEkle([...(ev.dataTransfer.files || [])]); });
    q('#shDosyaSec').onchange = ev => { S.aktif = +ev.target.value; S.sayfa = 1; sayfaCiz(); };
    q('#shOnce').onclick = () => { S.sayfa--; sayfaCiz(); };
    q('#shSonra').onclick = () => { S.sayfa++; sayfaCiz(); };
    const git = () => { const n = parseInt(q('#shGit').value, 10); if (n >= 1) { S.sayfa = n; q('#shGit').blur(); sayfaCiz(); } };
    q('#shGitBtn').onclick = git;
    q('#shGit').addEventListener('keydown', ev => { if (ev.key === 'Enter') git(); });
    if (ac.tus) document.removeEventListener('keydown', ac.tus);
    document.addEventListener('keydown', ac.tus = function tus(ev) {
      if (!kok.isConnected) { document.removeEventListener('keydown', tus); return; }
      if (/INPUT|TEXTAREA|SELECT/.test((ev.target || {}).tagName || '')) return;
      if (ev.key === 'ArrowRight' || ev.key === 'PageDown') { S.sayfa++; sayfaCiz(); } else if (ev.key === 'ArrowLeft' || ev.key === 'PageUp') { S.sayfa--; sayfaCiz(); }
    });
    q('#shHepsi').onclick = () => { if (!hazir) { bilgi('Sayfa yükleniyor, bir saniye…'); return; } const M = (S.dosyalar[S.aktif] || { metin: {} }).metin[S.sayfa]; if (!M) return; let n = 0; M.oner.forEach(o => { if (secimEkle(o, o.n)) n++; }); katCiz(); const hb = q('#shHepsi'); hb.classList.remove('isaretli', 'bos'); hb.classList.add(n || S.taslak.length ? 'isaretli' : 'bos');   /* K-1104: basınca renk */ bilgi(n ? n + ' soru işaretlendi; "Soru ekle" ile listeye alın.' : 'Bu sayfada önerilen soru yok; soruya tıklayın ya da kutu çizin.'); };
    q('#shEkle').onclick = () => taslakEkle();
    // K-1101: Yeni test — seçilen sorular ve açık PDF'ler temizlenir (ikinci dokunuşla onay); tema, renk, başlık ayarları kalır
    q('#shYeni').onclick = ev => {
      const b = ev.currentTarget, n = S.secim.length + S.taslak.length;
      if ((n || S.dosyalar.length) && !b.classList.contains('emin')) {
        b.classList.add('emin'); b.textContent = n ? `${n} soru silinsin mi? Evet` : 'PDF kapatılsın mı? Evet';
        clearTimeout(b._z); b._z = setTimeout(() => { b.classList.remove('emin'); b.innerHTML = ik('yeni') + 'Yeni test'; }, 4000); return;
      }
      S.dosyalar.forEach(d => { try { d.doc && d.doc.destroy && d.doc.destroy(); } catch (e) {} });
      Object.assign(S, { dosyalar: [], aktif: -1, sayfa: 1, secim: [], taslak: [], kutu: null }); sayfaCiz.n = (sayfaCiz.n || 0) + 1;
      ac(kok, ac.son).then(() => bilgi('Yeni test: PDF açıp soru seçin.'));
    };
    let window_ = window;
    window_.addEventListener('resize', () => { clearTimeout(baglan.z); baglan.z = setTimeout(() => { if (kok.isConnected && S.aktif >= 0) sayfaCiz(); }, 200); });
    // çizim / taşıma / boyutlandırma
    const sahne = q('#shSahne'); let surus = null;
    const nokta = ev => { const r = sahne.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    sahne.addEventListener('pointerdown', ev => {
      if (ev.button !== 0) return;
      if (!hazir) { bilgi('Sayfa yükleniyor, bir saniye…'); return; }
      const sil = ev.target.closest('[data-sil]'); if (sil) { S.taslak.splice(+sil.dataset.sil, 1); katCiz(); return; }
      const on = ev.target.closest('[data-o]'); if (on) { const o = S.dosyalar[S.aktif].metin[S.sayfa].oner[+on.dataset.o]; secimEkle(o, o.n); katCiz(); return; }
      const tut = ev.target.closest('[data-tut]');
      if (tut) { const i = +tut.closest('[data-i]').dataset.i; surus = { tur: 'boy', i, kose: tut.dataset.tut }; }
      else if (ev.target.closest('[data-i]')) return;
      else { const p = nokta(ev); surus = { tur: 'ciz', p0: p, el: document.createElement('div') }; surus.el.className = 'sh-cizim'; q('#shKat').appendChild(surus.el); }
      sahne.setPointerCapture(ev.pointerId); ev.preventDefault();
    });
    sahne.addEventListener('pointermove', ev => {
      if (!surus) return; const p = nokta(ev);
      if (surus.tur === 'ciz') { const [a, b] = surus.p0; Object.assign(surus.el.style, { left: Math.min(a, p[0]) + 'px', top: Math.min(b, p[1]) + 'px', width: Math.abs(p[0] - a) + 'px', height: Math.abs(p[1] - b) + 'px' }); return; }
      const [x, y] = vp.convertToPdfPoint(p[0], p[1]), k = S.taslak[surus.i], c = surus.kose;
      if (c === 'so' || c === 'sl') k.x0 = Math.min(x, k.x1 - 10); else k.x1 = Math.max(x, k.x0 + 10);
      if (c === 'so' || c === 'ss') k.y1 = Math.max(y, k.y0 + 10); else k.y0 = Math.min(y, k.y1 - 10);
      katCiz();
    });
    const bitir = ev => {
      if (!surus) return; const s = surus; surus = null;
      if (s.tur === 'ciz') {
        s.el.remove(); const p = nokta(ev);
        if (Math.abs(p[0] - s.p0[0]) > 12 && Math.abs(p[1] - s.p0[1]) > 12) {
          const a = vp.convertToPdfPoint(s.p0[0], s.p0[1]), b = vp.convertToPdfPoint(p[0], p[1]);
          const k = { x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), y0: Math.min(a[1], b[1]), y1: Math.max(a[1], b[1]) }; k.maske = maskeBul(k);
          secimEkle(k);
        } else if (Math.abs(p[0] - s.p0[0]) < 6 && Math.abs(p[1] - s.p0[1]) < 6) {   // tıklama: Atlas soruyu kendisi bulur
          const M_ = S.dosyalar[S.aktif].metin[S.sayfa] || { oner: [] }, [qx, qy] = vp.convertToPdfPoint(p[0], p[1]);
          const o = M_.oner.find(o => qx >= o.x0 && qx <= o.x1 && qy >= o.y0 && qy <= o.y1);
          let k = null; try { k = o ? null : otoBul(p[0], p[1]); } catch (e) { console.error('otoBul', e); }
          if (o) { bilgi(secimEkle(o, o.n) ? o.n + '. soru işaretlendi.' : o.n + '. soru zaten işaretli ya da eklenmiş.'); katCiz(); return; }
          if (k) { secimEkle(k); bilgi('Soru işaretlendi. Kutuyu köşelerinden düzeltebilirsiniz; bitince "Soru ekle".'); } else bilgi('Burada soru bulunamadı; fareyle kutu çizin.');
        }
      }
      katCiz();
    };
    sahne.addEventListener('pointerup', bitir); sahne.addEventListener('pointercancel', bitir);
    // liste: sırala, cevap, sil, git
    const liste = q('#shListe'); let tasinan = null;
    liste.addEventListener('click', ev => {
      const b = ev.target.closest('[data-is]'); if (!b) { const g = ev.target.closest('[data-git]'); if (g) { const k = S.secim[+g.dataset.git]; S.aktif = k.d; S.sayfa = k.s; dosyaCiz(); sayfaCiz(); } return; }
      const i = +b.dataset.i, is = b.dataset.is;
      if (is === 'sil') S.secim.splice(i, 1);
      if (is === 'yuk' && i > 0) S.secim.splice(i - 1, 0, S.secim.splice(i, 1)[0]);
      if (is === 'asa' && i < S.secim.length - 1) S.secim.splice(i + 1, 0, S.secim.splice(i, 1)[0]);
      listeCiz(); katCiz();
    });
    liste.addEventListener('change', ev => { const s = ev.target.closest('[data-cevap]'); if (s) S.secim[+s.dataset.cevap].cevap = s.value; });
    liste.addEventListener('dragstart', ev => { const r = ev.target.closest('[data-sira]'); if (r) { tasinan = +r.dataset.sira; ev.dataTransfer.effectAllowed = 'move'; } });
    liste.addEventListener('dragover', ev => { const r = ev.target.closest('[data-sira]'); if (r && tasinan != null) { ev.preventDefault(); liste.querySelectorAll('.ustte').forEach(e => e.classList.remove('ustte')); r.classList.add('ustte'); } });
    liste.addEventListener('drop', ev => { const r = ev.target.closest('[data-sira]'); if (r && tasinan != null) { ev.preventDefault(); const j = +r.dataset.sira; S.secim.splice(j, 0, S.secim.splice(tasinan, 1)[0]); tasinan = null; listeCiz(); katCiz(); } });
    liste.addEventListener('dragend', () => { tasinan = null; liste.querySelectorAll('.ustte').forEach(e => e.classList.remove('ustte')); });
    // ayarlar
    q('#shTemalar').onclick = ev => { const b = ev.target.closest('[data-tema]'); if (!b) return; const t = TEMALAR[b.dataset.tema]; Object.assign(ayar, t, { tema: b.dataset.tema }); kaydet(); ayarCiz(); };
    q('#shRenkler').addEventListener('click', ev => { const b = ev.target.closest('[data-renk]'); if (b) { ayar.renk = b.dataset.renk; kaydet(); ayarCiz(); } });
    q('#shRenkler').addEventListener('input', ev => { if (ev.target.type === 'color') { ayar.renk = ev.target.value; kaydet(); ayarCiz(); } });
    kok.querySelectorAll('.sh-cip[data-g]').forEach(c => c.onclick = ev => { const s = ev.target.closest('[data-v]'); if (s) { ayar[c.dataset.g] = s.dataset.v; kaydet(); ayarCiz(); } });
    kok.querySelector('.sh-cip.coklu').onclick = ev => { const s = ev.target.closest('[data-t]'); if (s) { ayar[s.dataset.t] = !ayar[s.dataset.t]; kaydet(); ayarCiz(); } };
    q('#shOlcek').oninput = ev => { ayar.olcek = +ev.target.value; kaydet(); ayarCiz(); };
    q('#shBoy').oninput = ev => { ayar.boy = +ev.target.value; kaydet(); ayarCiz(); };
    kok.querySelectorAll('[data-a]').forEach(i => { i.value = ayar[i.dataset.a] || ''; i.oninput = () => { ayar[i.dataset.a] = i.value; kaydet(); }; });
    q('#shIndir').onclick = () => uret(false);
    q('#shOnizle').onclick = () => uret(true);
    if (yaziliyaCevir && !q('#shYazili')) {   // K-989: seçilen sorular Yazılı Hazırla'da düzenlenebilir kâğıda dönüşür
      const d = document.createElement('button'); d.className = 'ikincil'; d.id = 'shYazili'; d.innerHTML = ik('kalem') + 'Yazılıya çevir'; d.title = 'Seçilen soruları Yazılı Hazırla\'da düzenlenebilir kâğıt olarak aç';
      const yer = q('#shIndir').parentNode; yer.appendChild(d);
      d.onclick = async () => { if (!S.secim.length) { bilgi('Önce soru seçin.'); return; } d.disabled = true; bilgi('Sorular yazılıya aktarılıyor…');
        try { const L = await secimResimleri(); await yaziliyaCevir(L, { ders: ayar.baslik || '', sinif: ayar.sinif || '' }); } catch (e) { bilgi('Aktarılamadı: ' + (e.message || e)); }
        d.disabled = false; };
    }
    if (okuldaYazdir && !q('#shOkul')) {   // K-1101: seçilen sorular okul düzeninde PDF → Atlas'ın okulda yazdır penceresi (A/B varsa A kitapçığı)
      const d = document.createElement('button'); d.className = 'ikincil'; d.id = 'shOkul'; d.innerHTML = ik('okul') + 'Okulda yazdır'; d.title = 'Seçilen sorulardan PDF hazırlanır ve okulun yazıcısına gönderilir';
      q('#shIndir').parentNode.appendChild(d);
      d.onclick = () => { taslakEkle(true); if (!S.secim.length) { bilgi('Önce soru seçin.'); return; }
        const kt = ayar.kitapcik ? 'A' : '', ad = (`${ayar.baslik || 'Sorular'} ${ayar.alt || ''}`).trim();
        okuldaYazdir({ ad: ad + (kt ? ' (A kitapçığı)' : ''), uret: async () => new Blob([await belge(S.secim.map((k, i) => i), kt)], { type: 'application/pdf' }) }); };
    }
  }
  async function secimResimleri() {   // K-989: her seçimin resmi (soru numarası maskelenmiş) ve cevabı
    const out = [];
    for (const k of S.secim) {
      const D_ = S.dosyalar[k.d]; if (!D_) continue; const pg = await D_.doc.getPage(k.s), v = pg.getViewport({ scale: 3 });
      const a = v.convertToViewportPoint(k.x0, k.y0), b = v.convertToViewportPoint(k.x1, k.y1), X0 = Math.max(0, Math.min(a[0], b[0])), Y0 = Math.max(0, Math.min(a[1], b[1])), X1 = Math.min(v.width, Math.max(a[0], b[0])), Y1 = Math.min(v.height, Math.max(a[1], b[1]));
      const cv = document.createElement('canvas'); cv.width = v.width; cv.height = v.height; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
      await pg.render({ canvasContext: c, viewport: v }).promise;
      (k.maske || []).forEach(m => { const p1 = v.convertToViewportPoint(m[0], m[1]), p2 = v.convertToViewportPoint(m[2], m[3]); c.fillStyle = '#fff'; c.fillRect(Math.min(p1[0], p2[0]), Math.min(p1[1], p2[1]), Math.abs(p2[0] - p1[0]), Math.abs(p2[1] - p1[1])); });
      const w = Math.max(2, Math.round(X1 - X0)), h = Math.max(2, Math.round(Y1 - Y0)), cv2 = document.createElement('canvas'); cv2.width = w; cv2.height = h; const c2 = cv2.getContext('2d'); c2.fillStyle = '#fff'; c2.fillRect(0, 0, w, h); c2.drawImage(cv, X0, Y0, w, h, 0, 0, w, h);
      out.push({ src: cv2.toDataURL('image/png'), cevap: k.cevap || '', w, h });
    }
    return out;
  }
  function ayarCiz() {
    const q = s => kok.querySelector(s);
    q('#shTemalar').innerHTML = Object.entries(TEMALAR).map(([k, t]) => `<button class="sh-tema ${ayar.tema === k ? 'secili' : ''}" data-tema="${k}"><b>${esc(t.ad)}</b><small>${esc(t.aciklama)}</small></button>`).join('');
    q('#shRenkler').innerHTML = RENKLER.map(r => `<button data-renk="${r}" style="background:${r}" class="${ayar.renk === r ? 'secili' : ''}" title="${r}"></button>`).join('') + `<input type="color" value="${esc(ayar.renk)}" title="Başka renk">`;
    kok.querySelectorAll('.sh-cip[data-g]').forEach(c => c.querySelectorAll('[data-v]').forEach(s => s.classList.toggle('secili', ayar[c.dataset.g] === s.dataset.v)));
    kok.querySelectorAll('.sh-cip.coklu [data-t]').forEach(s => s.classList.toggle('secili', !!ayar[s.dataset.t]));
    q('#shOlcek').value = ayar.olcek; q('#shOlcekD').textContent = '%' + ayar.olcek;
    q('#shBoy').value = ayar.boy; q('#shBoyD').textContent = ayar.bosluk === 'yok' && ayar.duzen !== 'yan' ? ayar.boy + ' mm (aralık)' : ayar.boy + ' mm';
  }
  function listeCiz() {
    const q = s => kok.querySelector(s);
    q('#shSay').textContent = S.secim.length;
    q('#shListe').innerHTML = S.secim.length ? S.secim.map((k, i) => `<div class="sh-s" draggable="true" data-sira="${i}"><b>${i + 1}</b><span class="ad" data-git="${i}" title="Sayfasına git">${esc(S.dosyalar[k.d].ad)} · s.${k.s}${k.kno ? ' · ' + k.kno + '. soru' : ''}</span>
      <select data-cevap="${i}" title="Doğru cevap"><option value="">—</option>${'ABCDE'.split('').map(h => `<option ${k.cevap === h ? 'selected' : ''}>${h}</option>`).join('')}</select>
      <button class="bag" data-is="yuk" data-i="${i}" title="Yukarı">▲</button><button class="bag" data-is="asa" data-i="${i}" title="Aşağı">▼</button><button class="bag" data-is="sil" data-i="${i}" title="Çıkar" style="color:#ff6b78">✕</button></div>`).join('')
      : '<div class="soluk kucuk">Henüz soru seçilmedi.</div>';
  }
  function bilgi(t) { const b = kok && kok.querySelector('#shBilgi'); if (b) b.textContent = t; }

  // ------------------------------------------------------------------ PDF üretimi
  const hex = h => { const n = parseInt(String(h).replace('#', ''), 16); return window.PDFLib.rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
  const acik = (h, t) => { const n = parseInt(String(h).replace('#', ''), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; return '#' + [r, g, b].map(c => Math.round(c + (255 - c) * t).toString(16).padStart(2, '0')).join(''); };
  async function uret(onizle) {
    taslakEkle(true);
    if (!S.secim.length) { bilgi('Önce soru seçin.'); return; }
    const b1 = kok.querySelector('#shIndir'), b2 = kok.querySelector('#shOnizle'); b1.disabled = b2.disabled = true; bilgi('PDF hazırlanıyor…');
    try {
      const kitaplar = ayar.kitapcik ? ['A', 'B'] : [''];
      const sonuc = [];
      for (const kt of kitaplar) {
        let sira = S.secim.map((k, i) => i);
        if (kt === 'B') { let t = 20261112; const r = () => ((t = (t * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); for (let i = sira.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [sira[i], sira[j]] = [sira[j], sira[i]]; } }
        sonuc.push({ kt, bayt: await belge(sira, kt) });
      }
      const ad = (`${ayar.baslik || 'Sorular'} ${ayar.alt || ''}`).trim().replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '-');
      sonuc.forEach(r => { r.ad = `UMAL-${ad}${r.kt ? '-' + r.kt + '-kitapcigi' : ''}.pdf`; r.dosya = new File([r.bayt], r.ad, { type: 'application/pdf' }); });
      await onizleGoster(sonuc);   // her zaman önce önizleme; köşede Paylaş / Kaydet / Yazdır
      bilgi('PDF hazır: önizlemenin köşesinden paylaşın ya da kaydedin.');
    } catch (e) { console.error(e); bilgi('PDF oluşturulamadı: ' + (e.message || e)); }
    b1.disabled = b2.disabled = false;
  }
  async function onizleGoster(sonuc) {
    const p = document.getElementById('pencere'), ic = document.getElementById('pencereIcerik');
    if (p.parentElement !== document.body) document.body.appendChild(p);
    p.querySelector('.pencere-ic').classList.add('genis');
    const paylasVar = !!(navigator.canShare && navigator.canShare({ files: [sonuc[0].dosya] }));
    const dugmeler = r => `<span class="sh-pd">${r.kt ? `<b class="neon">${r.kt} kitapçığı</b>` : ''}${sbc ? `<button class="ikincil" data-pd="havuz" data-k="${r.kt}">${ik('tahta')}Havuza gönder</button>` : ''}${paylasVar ? `<button class="ikincil" data-pd="paylas" data-k="${r.kt}">${ik('paylas')}Paylaş</button>` : ''}<button class="ikincil" data-pd="kaydet" data-k="${r.kt}">${ik('kaydet')}Kaydet</button><button class="ikincil" data-pd="yazdir" data-k="${r.kt}">${ik('yazdir')}Yazdır</button></span>`;
    ic.innerHTML = `<div class="sh-pust"><h1 style="margin:0">Önizleme</h1><div class="sh-pdler">${sonuc.map(dugmeler).join('')}</div></div><div class="kucuk soluk" id="shPdBilgi" style="margin:4px 0 8px">${esc(sonuc.map(r => r.ad).join(' · '))}</div><div class="sh-onizle" id="shOnizleIc"></div>`;
    p.classList.remove('gizli');
    ic.querySelector('.sh-pdler').onclick = async ev => {
      const b = ev.target.closest('[data-pd]'); if (!b) return;
      const r = sonuc.find(x => x.kt === b.dataset.k) || sonuc[0], is = b.dataset.pd, pb = document.getElementById('shPdBilgi');
      if (is === 'havuz') { await havuzaGonder(r, b, pb); return; }
      if (is === 'paylas') { try { await navigator.share({ files: [r.dosya], title: r.ad }); } catch (e) { if (e && e.name !== 'AbortError') pb.textContent = 'Paylaşılamadı: ' + (e.message || e); } return; }
      const u = URL.createObjectURL(r.dosya); setTimeout(() => URL.revokeObjectURL(u), 10 * 60000);
      if (is === 'kaydet') { const a = document.createElement('a'); a.href = u; a.download = r.ad; document.body.appendChild(a); a.click(); a.remove(); pb.textContent = r.ad + ' kaydedildi (İndirilenler klasörü).'; return; }
      const w = window.open(u, '_blank');   // yazdır: PDF yeni sekmede açılır, oradan yazdırılır
      if (!w) pb.textContent = 'Tarayıcı yeni sekmeyi engelledi; "Kaydet" ile indirip açın.';
    };
    const kap = document.getElementById('shOnizleIc');
    // K-1102: sayfalar ekrana yaklaşınca sırayla çizilir (önce yalnız görünenler); önceden hepsi baştan çiziliyordu
    const kuyruk = []; let calisan = false;
    const sira = async () => { if (calisan) return; calisan = true; while (kuyruk.length) { const is = kuyruk.shift(); try { await is(); } catch (e) {} } calisan = false; };
    const gozcu = 'IntersectionObserver' in window ? new IntersectionObserver(G => G.forEach(g => { if (g.isIntersecting && g.target._ciz) { const f = g.target._ciz; g.target._ciz = null; gozcu.unobserve(g.target); kuyruk.push(f); sira(); } }), { root: kap, rootMargin: '1200px 0px' }) : null;
    for (const r of sonuc) {
      const d = await pdfjs.getDocument({ data: r.bayt.slice() }).promise; r.sayfa = d.numPages;
      if (r.kt) kap.insertAdjacentHTML('beforeend', `<b class="neon">${r.kt} kitapçığı</b>`);
      for (let i = 1; i <= d.numPages; i++) {
        const pg = await d.getPage(i), v = pg.getViewport({ scale: 1.4 }), cv = document.createElement('canvas');
        cv.width = v.width; cv.height = v.height; cv.style.width = Math.min(760, v.width) + 'px'; cv.style.background = '#fff'; kap.appendChild(cv);
        const ciz = () => pg.render({ canvasContext: cv.getContext('2d'), viewport: v }).promise;
        if (gozcu) { cv._ciz = ciz; gozcu.observe(cv); } else await ciz();
      }
    }
  }

  // K-510: testi okulun sunucusuna yükle; Öğretmenler odası tahtası PDF Havuzu'na koyar
  const BRANSLAR = [['Matematik', /matematik|geometri/], ['Fizik', /fizik/], ['Kimya', /kimya/], ['Biyoloji', /biyoloji/], ['Edebiyat', /edebiyat|türk dili|türkçe/], ['Tarih', /tarih|inkılap/], ['Coğrafya', /coğrafya/], ['Felsefe', /felsefe|mantık|psikoloji|sosyoloji/], ['Din Kültürü', /din kültürü/], ['İngilizce', /ingilizce|yabancı dil/], ['Almanca', /almanca/]];
  async function havuzaGonder(r, b, pb) {
    if (r.havuzda) { pb.textContent = 'Bu test zaten havuza gönderildi.'; return; }
    if (!ayar.hazirlayan) { const a = (prompt('Testler listesinde hazırlayan olarak görünecek adınız:', '') || '').trim(); if (!a) return; ayar.hazirlayan = a; kaydet(); const i = kok.querySelector('[data-a="hazirlayan"]'); if (i) i.value = a; }
    b.disabled = true; const eski = b.textContent; b.textContent = 'Gönderiliyor…';
    try {
      const id = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)), yol = id + '.pdf';
      const { error: e1 } = await sbc.storage.from('umal-testler').upload(yol, r.dosya, { contentType: 'application/pdf', upsert: false });
      if (e1) throw e1;
      const ad = [ayar.baslik, ayar.alt].filter(Boolean).join(' · ') + (r.kt ? ` · ${r.kt} kitapçığı` : '');
      const kucuk = ad.toLocaleLowerCase(tr), brans = (BRANSLAR.find(([, re]) => re.test(kucuk)) || [''])[0];
      const sv = (/(^|\D)(9|10|11|12)\s*\./.exec(ad) || /^(9|10|11|12)\s*-/.exec(ayar.sinif || '') || [])[2] || (/^(9|10|11|12)/.exec(ayar.sinif || '') || [])[1] || null;
      const { error: e2 } = await sbc.from('umal_testler').insert({ ad: ad || 'Test', sinif: ayar.sinif || (sv ? sv + '. sınıf' : null), brans: brans || null, hazirlayan: ayar.hazirlayan, eposta, soru_sayisi: S.secim.length, sayfa: r.sayfa || null, boyut: r.dosya.size, yol });
      if (e2) { await sbc.storage.from('umal-testler').remove([yol]); throw e2; }
      r.havuzda = true; b.textContent = '✓ Havuzda'; pb.textContent = 'Test gönderildi. Panelde "Testler"de görünür; birkaç dakika içinde bütün tahtalarda PDF Havuzu\'nda olur.';
    } catch (e) { b.disabled = false; b.textContent = eski; pb.textContent = 'Gönderilemedi: ' + ((e && (e.message || e.error)) || e) + (/bucket|not found|relation/i.test(String(e && e.message)) ? ' (sunucu kurulumu yapıldı mı?)' : ''); }
  }
  async function kucukResim(url, gen) {   // Testler listesi için ilk sayfanın küçük resmi
    await yukle(); const d = await pdfjs.getDocument({ url }).promise, pg = await d.getPage(1), v1 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: (gen || 90) * 2 / v1.width });
    const cv = document.createElement('canvas'); cv.width = v.width; cv.height = v.height; await pg.render({ canvasContext: cv.getContext('2d'), viewport: v }).promise; const u = cv.toDataURL('image/jpeg', .8); try { (d.loadingTask || d).destroy && (d.loadingTask || d).destroy(); } catch (e) {} return u;
  }

  // yazı → yüksek çözünürlüklü görüntü (Türkçe harfler için; pdf-lib standart yazı tipleri ş/ğ/İ basamaz)
  function yaziMotoru(pdf) {
    const onbellek = new Map(), K = 300 / 72;
    return async function yazi(t, pt, kalin, renk, ls) {
      t = String(t ?? ''); const key = [t, pt, kalin, renk, ls || 0].join('|');
      if (onbellek.has(key)) return onbellek.get(key);
      const cv = document.createElement('canvas'), c = cv.getContext('2d'), f = `${kalin || 400} ${pt * K}px UmalPoppins, "Segoe UI", Arial, sans-serif`;
      c.font = f; if (ls && 'letterSpacing' in c) c.letterSpacing = (ls * K) + 'px';
      const w = Math.ceil(c.measureText(t).width + (ls || 0) * K * t.length) + 4, h = Math.ceil(pt * K * 1.32);
      cv.width = Math.max(2, w); cv.height = Math.max(2, h);
      c.font = f; if (ls && 'letterSpacing' in c) c.letterSpacing = (ls * K) + 'px';
      c.fillStyle = renk; c.textBaseline = 'alphabetic'; c.fillText(t, 1, pt * K * 1.02);
      const img = await pdf.embedPng(await new Promise(ok => cv.toBlob(b => b.arrayBuffer().then(x => ok(new Uint8Array(x))), 'image/png')));
      const r = { img, w: cv.width / K, h: cv.height / K, taban: pt * 1.02 }; onbellek.set(key, r); return r;
    };
  }

  async function belge(sira, kitapcik) {
    const { PDFDocument, rgb } = window.PDFLib, T = Object.assign({}, ayar), TM = TEMALAR[T.tema] || TEMALAR.klasik, sb = !!TM.sb && String(T.renk).toLowerCase() === '#000000';
    const tekRenk = T.tema === 'dbs' || T.tema === 'tasarruf' || T.tema === 'sb';   // tek renkli temalarda seçilen renk ana renktir
    const pdf = await PDFDocument.create(); pdf.setTitle(`${T.baslik || ''} ${T.alt || ''}`.trim() || 'Sorular'); pdf.setAuthor('Ümraniye Merkez Anadolu Lisesi'); pdf.setCreator('UMAL Okul Paneli · Test Hazırla');
    const yazi = yaziMotoru(pdf);
    const logo = await pdf.embedPng(new Uint8Array(await (await fetch(logoUrl)).arrayBuffer()));
    const VURGU = T.renk, KOYU = sb ? '#000000' : (tekRenk ? T.renk : TM.koyu), GRI = sb ? '#555555' : '#5d6f88', IZGARA = sb ? '#bdbdbd' : acik(VURGU === '#000000' ? '#5d6f88' : VURGU, .78), ACIK = sb ? '#ffffff' : acik(VURGU, .9);
    // kaynak sayfaları göm
    const kaynak = {};
    const kaynakDoc = d => kaynak[d] || (kaynak[d] = plHazirla(d));   // K-1102: çözümlenmiş kaynak dosyada saklanır
    // her kaynak sayfa bir kez gömülür (aynı sayfadan çok soru alınca resimler tekrar etmesin); soru kırpma çerçevesiyle çizilir
    const gomulu = {}, ogeler = [];
    for (const i of sira) {
      const k = S.secim[i], anah = k.d + ':' + k.s;
      if (!gomulu[anah]) { const sd = await kaynakDoc(k.d); gomulu[anah] = await pdf.embedPage(sd.getPage(k.s - 1)); }
      ogeler.push({ k, emb: gomulu[anah], w: k.x1 - k.x0, h: k.y1 - k.y0, cevap: k.cevap });
    }
    const { pushGraphicsState, popGraphicsState, rectangle, clip, endPath } = window.PDFLib;
    const soruCiz = (p, o, x, y_, s) => {   // o.k bölgesi (x, y_) noktasına s ölçeğiyle; dışı kırpılır
      p.pushOperators(pushGraphicsState(), rectangle(x, y_, o.w * s, o.h * s), clip(), endPath());
      p.drawPage(o.emb, { x: x - o.k.x0 * s, y: y_ - o.k.y0 * s, xScale: s, yScale: s });
      p.pushOperators(popGraphicsState());
    };
    const M = 12 * PT, CW = A4W - 2 * M, ALT = M + 9 * PT, ROZ = 8.5 * PT;
    const sayfalar = []; let sy = null, y = 0;
    const yeniSayfa = () => { sy = pdf.addPage([A4W, A4H]); sayfalar.push(sy); return sy; };
    const ciz = { cizgi: (p, x1, y1, x2, y2, r, w, kes) => p.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: w || .6, color: hex(r), dashArray: kes || undefined }),
      kutu: (p, x, y_, w, h, o) => p.drawRectangle(Object.assign({ x, y: y_, width: w, height: h }, o.dolgu ? { color: hex(o.dolgu) } : {}, o.cizgi ? { borderColor: hex(o.cizgi), borderWidth: o.k || .8 } : {}, o.dolgu || o.cizgi ? {} : { opacity: 0 })),
      yaz: async (p, t, x, y_, pt, kalin, renk, hiza, ls) => { const r = await yazi(t, pt, kalin, renk, ls); const x_ = hiza === 'orta' ? x - r.w / 2 : hiza === 'sag' ? x - r.w : x; p.drawImage(r.img, { x: x_, y: y_ - (r.h - r.taban), width: r.w, height: r.h }); return r.w; } };
    // ------------------------------------------------ başlık (ilk sayfa)
    async function ilkBaslik(p) {
      let y0 = A4H - M; const bas = [T.baslik, T.alt].filter(Boolean).join(' · ');
      if (T.baslik === undefined) T.baslik = '';
      if (TM.ust === 'sade') {
        p.drawImage(logo, { x: M, y: y0 - 10 * PT, width: 10 * PT, height: 10 * PT });
        await ciz.yaz(p, T.okul, M + 12.5 * PT, y0 - 4.3 * PT, 9.5, 700, KOYU);
        await ciz.yaz(p, bas, M + 12.5 * PT, y0 - 8.8 * PT, 9, 500, GRI);
        if (T.sinif || T.not) await ciz.yaz(p, [T.sinif, T.not].filter(Boolean).join(' · '), A4W - M, y0 - 6.5 * PT, 9, 500, KOYU, 'sag');
        if (kitapcik) await kitapcikRozet(p, A4W - M - 6 * PT, y0 - 16 * PT, 5.5 * PT);
        ciz.cizgi(p, M, y0 - 12 * PT, A4W - M, y0 - 12 * PT, KOYU, 1);
        y0 -= 14 * PT;
        if (T.bilgi) { const bh = 8 * PT; ciz.kutu(p, M, y0 - bh, CW, bh, { cizgi: KOYU, k: .6 }); for (const [x, et] of [[M + 3 * PT, 'Adı Soyadı:'], [M + 100 * PT, 'Sınıfı:'], [M + 140 * PT, 'No:']]) await ciz.yaz(p, et, x, y0 - 5.3 * PT, 8.5, 500, GRI); y0 -= bh + 3 * PT; }
        return y0;
      }
      if (TM.ust === 'sinav') {
        p.drawImage(logo, { x: M, y: y0 - 22 * PT, width: 22 * PT, height: 22 * PT });
        await ciz.yaz(p, T.okul, A4W / 2, y0 - 6 * PT, 13, 700, KOYU, 'orta');
        await ciz.yaz(p, T.yil.toLocaleUpperCase(tr), A4W / 2, y0 - 11.5 * PT, 9.5, 500, GRI, 'orta');
        await ciz.yaz(p, (bas || 'Ders Başarı Sınavı').toLocaleUpperCase(tr), A4W / 2, y0 - 18.5 * PT, 12.5, 700, KOYU, 'orta');
        if (kitapcik) await kitapcikRozet(p, A4W - M - 11 * PT, y0 - 11 * PT, 9 * PT);
        y0 -= 26 * PT;
        const bh = 11 * PT, hucre = [['Adı Soyadı', 82], ['Numarası', 30], ['Sınıfı', 26], [T.not ? 'Tarih' : 'Tarih', 30], ['Puan', CW / PT - 168]];
        let x = M;
        for (const [et, gm] of hucre) { const g = gm * PT; ciz.kutu(p, x, y0 - bh, g, bh, { cizgi: KOYU, k: .8 }); await ciz.yaz(p, et, x + 2 * PT, y0 - 3.6 * PT, 7, 500, GRI); if (et === 'Sınıfı' && T.sinif) await ciz.yaz(p, T.sinif, x + 2 * PT, y0 - 8.8 * PT, 9.5, 700, KOYU); if (et === 'Tarih' && T.not) await ciz.yaz(p, T.not, x + 2 * PT, y0 - 8.8 * PT, 8, 500, KOYU); x += g; }
        y0 -= bh + 2.5 * PT;
        await ciz.yaz(p, 'Her soru eşit puandır. Süre bir ders saatidir. Başarılar dileriz.', M, y0 - 3 * PT, 7.6, 400, GRI);
        ciz.cizgi(p, M, y0 - 5.5 * PT, A4W - M, y0 - 5.5 * PT, KOYU, 1.2);
        return y0 - 8 * PT;
      }
      if (TM.ust === 'renkli') {
        const bh = 30 * PT; p.drawRectangle({ x: M, y: y0 - bh, width: CW, height: bh, color: hex(VURGU) });
        p.drawRectangle({ x: M, y: y0 - bh, width: 32 * PT, height: bh, color: hex(KOYU) });
        p.drawEllipse({ x: M + 16 * PT, y: y0 - bh / 2, xScale: 12 * PT, yScale: 12 * PT, color: rgb(1, 1, 1) });
        p.drawImage(logo, { x: M + 6 * PT, y: y0 - bh / 2 - 10 * PT, width: 20 * PT, height: 20 * PT });
        await ciz.yaz(p, T.okul, M + 37 * PT, y0 - 9.5 * PT, 13, 700, '#ffffff');
        await ciz.yaz(p, T.yil, M + 37 * PT, y0 - 15 * PT, 9, 500, '#ffffff');
        await ciz.yaz(p, bas, M + 37 * PT, y0 - 23 * PT, 13, 700, '#ffffff');
        if (kitapcik) await kitapcikRozet(p, A4W - M - 14 * PT, y0 - bh / 2, 9 * PT, true);
        else if (T.sinif) await ciz.yaz(p, T.sinif, A4W - M - 5 * PT, y0 - 18 * PT, 16, 700, '#ffffff', 'sag');
        y0 -= bh + 3 * PT;
      } else {   // klasik / siyah-beyaz
        p.drawImage(logo, { x: M, y: y0 - 25 * PT, width: 25 * PT, height: 25 * PT });
        await ciz.yaz(p, T.okul, M + 30 * PT, y0 - 8.5 * PT, 16, 700, KOYU);
        await ciz.yaz(p, T.yil, M + 30 * PT, y0 - 14.5 * PT, 10.5, 500, GRI);
        await ciz.yaz(p, bas, M + 30 * PT, y0 - 22 * PT, 13, 700, KOYU);
        if (TM.ust === 'proje') {
          const bw = 34 * PT, sag = A4W - M;
          p.drawRectangle({ x: sag - bw, y: y0 - 23 * PT, width: bw, height: 21 * PT, color: hex(KOYU) });
          await ciz.yaz(p, kitapcik ? 'KİTAPÇIK' : 'BÖLÜM', sag - bw / 2, y0 - 7.6 * PT, 8.6, 500, '#ffffff', 'orta');
          await ciz.yaz(p, kitapcik || T.bolum || '1', sag - bw / 2, y0 - 18.5 * PT, 24, 700, '#ffffff', 'orta');
        } else if (kitapcik || T.sinif) {
          const bw = 30 * PT, sag = A4W - M;
          if (sb) ciz.kutu(p, sag - bw, y0 - 23 * PT, bw, 21 * PT, { cizgi: KOYU, k: 1.2 }); else p.drawRectangle({ x: sag - bw, y: y0 - 23 * PT, width: bw, height: 21 * PT, color: hex(KOYU) });
          const yr = sb ? KOYU : '#ffffff';
          await ciz.yaz(p, kitapcik ? 'KİTAPÇIK' : 'SINIF', sag - bw / 2, y0 - 7.5 * PT, 8, 500, yr, 'orta');
          await ciz.yaz(p, kitapcik || T.sinif, sag - bw / 2, y0 - 18 * PT, kitapcik ? 22 : (T.sinif.length > 5 ? 13 : 18), 700, yr, 'orta');
        }
        ciz.cizgi(p, M, y0 - 28 * PT, A4W - M, y0 - 28 * PT, sb ? KOYU : VURGU, 1.6);
        y0 -= 31 * PT;
      }
      if (T.bilgi) {
        const bh = 12 * PT; ciz.kutu(p, M, y0 - bh, CW, bh, { cizgi: KOYU, k: .8, dolgu: sb ? null : (T.tema === 'renkli' ? acik(VURGU, .9) : '#f4f8fb') });
        for (const [x, et, g] of [[M + 4 * PT, 'Adı Soyadı', 78], [M + 92 * PT, 'Sınıfı', 26], [M + 128 * PT, 'Numarası', 40]]) {
          await ciz.yaz(p, et, x, y0 - 4.3 * PT, 8.5, 500, GRI);
          ciz.cizgi(p, x, y0 - 9.6 * PT, x + g * PT, y0 - 9.6 * PT, GRI, .5, [1, 2]);
        }
        y0 -= bh + 3 * PT;
      }
      if (T.not) {
        const th = 9 * PT; ciz.kutu(p, M, y0 - th, CW, th, sb ? { cizgi: KOYU, k: .7 } : { cizgi: VURGU, k: .9, dolgu: ACIK });
        const tes = /^\s*teslim\s*:\s*/i.exec(T.not);
        if (tes || TM.ust === 'proje') { const w = await ciz.yaz(p, 'Teslim:', M + 4 * PT, y0 - 6 * PT, 10.5, 700, KOYU); await ciz.yaz(p, tes ? T.not.slice(tes[0].length) : T.not, M + 6 * PT + w, y0 - 6 * PT, 10.5, 500, KOYU); }
        else await ciz.yaz(p, T.not, M + 4 * PT, y0 - 6 * PT, 10, 500, KOYU);
        await ciz.yaz(p, `Sorular 1–${ogeler.length}`, A4W - M - 4 * PT, y0 - 6 * PT, 9.5, 700, KOYU, 'sag');
        y0 -= th + 4 * PT;
      }
      if (TM.ust === 'proje') { await ciz.yaz(p, 'Her sorunun çözümünü yanındaki kareli alana yazınız; cevabınızı kutunun altındaki şıklardan işaretleyiniz.', M + 1 * PT, y0 - 1.5 * PT, 8.6, 400, GRI); y0 -= 6 * PT; }
      return y0 - 2 * PT;
    }
    async function kitapcikRozet(p, cx, cy, r, beyaz) {
      p.drawEllipse({ x: cx, y: cy, xScale: r, yScale: r, color: beyaz ? rgb(1, 1, 1) : (sb ? rgb(1, 1, 1) : hex(KOYU)), borderColor: hex(beyaz ? '#ffffff' : KOYU), borderWidth: 1.2 });
      await ciz.yaz(p, kitapcik, cx, cy - r * .38, r * 1.15, 700, beyaz ? KOYU : (sb ? KOYU : '#ffffff'), 'orta');
    }
    async function akanBaslik(p) {
      const y0 = A4H - M; p.drawImage(logo, { x: M, y: y0 - 9 * PT, width: 9 * PT, height: 9 * PT });
      await ciz.yaz(p, T.okul, M + 11.5 * PT, y0 - 4 * PT, 9, 700, KOYU);
      await ciz.yaz(p, [T.baslik, T.alt, T.yil].filter(Boolean).join(' · '), M + 11.5 * PT, y0 - 8 * PT, 7.8, 500, GRI);
      await ciz.yaz(p, [T.sinif, kitapcik ? kitapcik + ' kitapçığı' : ''].filter(Boolean).join(' · '), A4W - M, y0 - 6 * PT, 9.5, 700, KOYU, 'sag');
      ciz.cizgi(p, M, y0 - 10.5 * PT, A4W - M, y0 - 10.5 * PT, sb ? KOYU : VURGU, 1.2);
      return y0 - 13 * PT;
    }
    async function rozet(p, n, x, ust) {
      if (!T.numara) return 0;
      const st = TM.rozet, t = String(n), fs = n < 100 ? 10.5 : 9;
      if (st === 'yazi') { await ciz.yaz(p, t + '.', x, ust - 3.6 * PT, 10.5, 700, KOYU); return 7 * PT; }
      if (st === 'daire' || st === 'renkli') {
        const r = 3.9 * PT, c = st === 'renkli' ? PALET[(n - 1) % PALET.length] : KOYU;
        p.drawEllipse({ x: x + r, y: ust - r, xScale: r, yScale: r, color: hex(c) });
        await ciz.yaz(p, t, x + r, ust - r - fs * .36, fs * .9, 700, '#ffffff', 'orta'); return 2 * r + 2 * PT;
      }
      if (st === 'cerceve') { ciz.kutu(p, x, ust - 7.6 * PT, ROZ, 7.6 * PT, { cizgi: KOYU, k: 1.1 }); await ciz.yaz(p, t, x + ROZ / 2, ust - 5.4 * PT, fs, 700, KOYU, 'orta'); return ROZ + 2 * PT; }
      p.drawRectangle({ x, y: ust - 7.6 * PT, width: ROZ, height: 7.6 * PT, color: hex(KOYU) });
      await ciz.yaz(p, t, x + ROZ / 2, ust - 5.4 * PT, fs, 700, '#ffffff', 'orta'); return ROZ + 2 * PT;
    }
    function bosluk(p, x, y_, w, h, cerceve) {   // çözüm alanı: kareli / çizgili / düz
      if (h <= 1) return;
      const tur = T.bosluk;
      if (tur === 'yok') return;
      if (tur === 'kareli') { const g = 5 * PT; for (let gx = x + g; gx < x + w - .5; gx += g) ciz.cizgi(p, gx, y_, gx, y_ + h, IZGARA, .35); for (let gy = y_ + h - g; gy > y_ + .5; gy -= g) ciz.cizgi(p, x, gy, x + w, gy, IZGARA, .35); }
      if (tur === 'cizgili') { const g = 7 * PT; for (let gy = y_ + h - g; gy > y_ + 2; gy -= g) ciz.cizgi(p, x + 3 * PT, gy, x + w - 3 * PT, gy, IZGARA, .5); }
      if (cerceve !== false) ciz.kutu(p, x, y_, w, h, { cizgi: sb ? '#000000' : KOYU, k: .8 });
    }
    async function sikler(p, x, y_, sat) {   // A–E daireleri
      await ciz.yaz(p, 'Cevap', x, y_ - 1.3 * PT, 8, 700, KOYU);
      for (let j = 0; j < 5; j++) { const cx = x + 20 * PT + j * (sat || 10.5) * PT; p.drawEllipse({ x: cx, y: y_, xScale: 2.7 * PT, yScale: 2.7 * PT, color: rgb(1, 1, 1), borderColor: hex(KOYU), borderWidth: .8 }); await ciz.yaz(p, 'ABCDE'[j], cx, y_ - 1.1 * PT, 7.6, 500, KOYU, 'orta'); }
    }
    const maskele = (p, o, px, py, s) => (o.k.maske || []).forEach(m => { const x0 = Math.max(m[0], o.k.x0), y0 = Math.max(m[1], o.k.y0), x1 = Math.min(m[2], o.k.x1), y1 = Math.min(m[3], o.k.y1); if (x1 > x0 && y1 > y0) p.drawRectangle({ x: px + (x0 - o.k.x0) * s, y: py + (y0 - o.k.y0) * s, width: (x1 - x0) * s, height: (y1 - y0) * s, color: rgb(1, 1, 1) }); });

    // ------------------------------------------------ yerleşim
    yeniSayfa(); y = await ilkBaslik(sy);
    const olc = T.olcek / 100, boyPt = T.boy * PT, ARA = 4 * PT;
    if (T.duzen === 'yan') {
      const SORU_W = CW * .56 - ROZ, COZ_X = M + CW * .56 + ARA, COZ_W = CW - CW * .56 - ARA, SIK = T.sikler ? 8.5 * PT : 0;
      const UST2 = A4H - M - 13 * PT, ARA_ = 5 * PT;
      const NS = +T.sayfaSoru || 0;   // K-527: sayfa başına soru sayısı (0 = otomatik)
      const ARAe = 5 * PT + (T.bosluk === 'yok' && SIK ? 10 * PT : 0);
      let slotH = 0;   // o sayfadaki her soruya düşen yükseklik (sayfa başında gerçek y'den hesaplanır)
      const satir = ogeler.map(o => {
        const s = Math.min(olc, SORU_W / o.w), qh = o.h * s; return { s, qh, yuk: Math.max(qh + 4 * PT, T.bosluk === 'yok' ? 0 : boyPt, SIK ? 20 * PT : 0) }; });
      const ek = new Array(ogeler.length).fill(0);
      if (TM.dagit && T.bosluk !== 'yok' && !NS) {   // proje: her sayfanın boş kalan yeri o sayfanın çözüm alanlarına paylaştırılır (son sayfa çok boşsa olduğu gibi)
        let bas = 0, yy = y; const sayfa = [];
        satir.forEach((r, n) => { if (yy - r.yuk < ALT && n > bas) { sayfa.push([bas, n, yy]); bas = n; yy = UST2; } yy -= r.yuk + ARA_; });
        sayfa.push([bas, satir.length, yy]);
        sayfa.forEach(([a, b, yy], i) => { const artan = yy + ARA_ - ALT, son = i === sayfa.length - 1; if (artan > 0 && (!son || artan < 60 * PT)) for (let n = a; n < b; n++) ek[n] = Math.min(artan / (b - a), 22 * PT); });
      }
      for (let n = 0; n < ogeler.length; n++) {
        const o = ogeler[n]; let s = satir[n].s, qh = satir[n].qh, yuk = satir[n].yuk + ek[n];
        if (NS) {
          if (n > 0 && n % NS === 0) { yeniSayfa(); y = await akanBaslik(sy); }
          if (n % NS === 0) slotH = (y - ALT - (NS - 1) * ARAe - 1) / NS;
          s = Math.max(.2, Math.min(SORU_W / o.w, (slotH - 4 * PT) / o.h, olc * 2.2)); qh = o.h * s; yuk = Math.max(slotH, qh + 4 * PT, SIK ? 20 * PT : 0);
        } else if (y - yuk < ALT - 1) { yeniSayfa(); y = await akanBaslik(sy); }
        const rw = await rozet(sy, n + 1, M, y);
        soruCiz(sy, o, M + (T.numara ? ROZ + 2 * PT : 0), y - 1 * PT - qh, s); maskele(sy, o, M + (T.numara ? ROZ + 2 * PT : 0), y - 1 * PT - qh, s);
        if (T.bosluk !== 'yok') {
          const by = y - yuk;
          if (SIK) { if (!sb) sy.drawRectangle({ x: COZ_X, y: by, width: COZ_W, height: SIK, color: hex(ACIK) }); }
          bosluk(sy, COZ_X, by + SIK, COZ_W, yuk - SIK, false);
          if (SIK) { ciz.cizgi(sy, COZ_X, by + SIK, COZ_X + COZ_W, by + SIK, KOYU, .5); await sikler(sy, COZ_X + 4 * PT, by + SIK / 2, Math.min(11.5, (COZ_W / PT - 30) / 5)); }
          ciz.kutu(sy, COZ_X, by, COZ_W, yuk, { cizgi: KOYU, k: .8 });
          const et = await yazi('ÇÖZÜM', 7.5, 700, '#ffffff');
          sy.drawRectangle({ x: COZ_X + 3 * PT, y: y - 2.4 * PT, width: et.w + 4 * PT, height: 4.8 * PT, color: hex(sb ? '#000000' : VURGU) });
          await ciz.yaz(sy, 'ÇÖZÜM', COZ_X + 5 * PT, y - 2.4 * PT + (4.8 * PT - 5.4) / 2, 7.5, 700, '#ffffff');
        } else if (SIK) await sikler(sy, M + ROZ + 2 * PT, y - qh - 6 * PT);
        y -= yuk + (T.bosluk === 'yok' && SIK ? 10 * PT : 0) + 5 * PT;
        if (n < ogeler.length - 1 && y - 20 * PT > ALT && !(NS && (n + 1) % NS === 0)) ciz.cizgi(sy, M, y + 2.5 * PT, M + CW * .56, y + 2.5 * PT, IZGARA, .5, [1, 2.5]);
      }
    } else {
      const ns = T.duzen === 'alt2' ? 2 : 1, GAP = 7 * PT, CWs = (CW - GAP * (ns - 1)) / ns, SIK = T.sikler ? 8 * PT : 0;
      let col = 0, ust = y, sayfaUst = y, kolonda = 0;
      const ayrac = () => { if (ns === 2) ciz.cizgi(sy, M + CWs + GAP / 2, sayfaUst, M + CWs + GAP / 2, ALT, sb ? '#000000' : IZGARA, .6); };
      const NS = +T.sayfaSoru || 0, KS = NS ? Math.ceil(NS / ns) : 0;   // K-527: sayfa başına soru → sütun başına soru
      for (let n = 0; n < ogeler.length; n++) {
        const o = ogeler[n], rw = T.numara ? (TM.rozet === 'yazi' ? 7 * PT : ROZ + 2 * PT) : 0;
        if (KS && kolonda >= KS) { if (col < ns - 1) { col++; ust = sayfaUst; } else { ayrac(); yeniSayfa(); sayfaUst = ust = await akanBaslik(sy); col = 0; } kolonda = 0; }
        let s = Math.min(olc, (CWs - rw) / o.w), alan = T.bosluk === 'yok' ? 0 : boyPt;
        const arak = T.bosluk === 'yok' ? boyPt : 3 * PT;
        if (KS) {   // sütundaki her soruya eşit yer: soru büyür, çözüm alanı kalan yeri doldurur
          const h = (sayfaUst - ALT - 1) / KS, sabit = 2 * PT + SIK + arak;
          if (alan) { const enaz = Math.min(alan, h * .35); s = Math.min((CWs - rw) / o.w, (h - sabit - enaz) / o.h, olc * 2.2); alan = Math.max(enaz, h - sabit - o.h * s); }
          else s = Math.min((CWs - rw) / o.w, (h - sabit) / o.h, olc * 2.2);
          s = Math.max(s, .2);
        }
        const qh = o.h * s, yuk = qh + 2 * PT + SIK + alan + arak;
        if (ust - yuk < ALT && ust < sayfaUst - 1) {
          if (col < ns - 1) { col++; ust = sayfaUst; } else { ayrac(); yeniSayfa(); sayfaUst = ust = await akanBaslik(sy); col = 0; }
          kolonda = 0;
        }
        kolonda++;
        const x = M + col * (CWs + GAP);
        await rozet(sy, n + 1, x, ust);
        soruCiz(sy, o, x + rw, ust - 1 * PT - qh, s); maskele(sy, o, x + rw, ust - 1 * PT - qh, s);
        let yy = ust - qh - 2 * PT;
        if (SIK) { await sikler(sy, x + rw, yy - 4 * PT); yy -= SIK; }
        if (alan) { bosluk(sy, x + rw, yy - alan, CWs - rw, alan, T.bosluk !== 'duz'); yy -= alan; }
        ust = yy - (T.bosluk === 'yok' ? boyPt : 3 * PT);
      }
      ayrac();
    }
    // ------------------------------------------------ cevap anahtarı
    if (T.anahtar) {
      const p = yeniSayfa(); let yy = await akanBaslik(p);
      await ciz.yaz(p, 'CEVAP ANAHTARI' + (kitapcik ? ' · ' + kitapcik + ' KİTAPÇIĞI' : ''), M, yy - 8 * PT, 14, 700, KOYU); yy -= 16 * PT;
      const sut = 5, gw = CW / sut, sh = 8 * PT;
      for (let n = 0; n < ogeler.length; n++) {
        const c = n % sut, r = Math.floor(n / sut), x = M + c * gw, yr = yy - r * sh;
        if (yr < ALT) break;
        if (r % 2 === 0 && !sb) p.drawRectangle({ x: M, y: yr - sh + 2 * PT, width: CW, height: sh, color: hex('#f4f8fb') });
        await ciz.yaz(p, (n + 1) + '.', x + 4 * PT, yr - 3.6 * PT, 10, 700, KOYU);
        await ciz.yaz(p, ogeler[n].cevap || '—', x + 16 * PT, yr - 3.6 * PT, 10.5, 700, ogeler[n].cevap ? (sb ? '#000000' : VURGU) : GRI);
      }
      if (ogeler.some(o => !o.cevap)) await ciz.yaz(p, 'Cevabı işaretlenmeyen sorular "—" ile gösterildi.', M, ALT + 4 * PT, 8, 400, GRI);
    }
    // ------------------------------------------------ alt bilgi
    const N = sayfalar.length;
    for (let i = 0; i < N; i++) {
      const p = sayfalar[i]; ciz.cizgi(p, M, M + 5.5 * PT, A4W - M, M + 5.5 * PT, IZGARA, .6);
      await ciz.yaz(p, TM.ust === 'proje' && T.not ? 'Teslim: ' + T.not.replace(/^\s*teslim\s*:\s*/i, '') : [T.okul && 'Ümraniye Merkez Anadolu Lisesi', T.not].filter(Boolean).join(' · '), M, M + 1.4 * PT, 7.4, 400, GRI);
      await ciz.yaz(p, `Sayfa ${i + 1} / ${N}`, A4W - M, M + 1.4 * PT, 8.2, 500, KOYU, 'sag');
    }
    return await pdf.save();
  }

  window.UmalSoru = { ac, kucukResim, ayarla: o => { taban = o.taban || taban; }, _test: { S, ayar, belge, TEMALAR, dosyaEkle, secimEkle, sayfaCiz } };
})();
