/* Atlas Arena müzik ve efektleri (K-1098). Dosya indirmez; sesler telefonda Web Audio ile üretilir.
   Hafif tutuldu: ses düğümleri yalnız çalacağı an için kurulur, zamanlayıcı 25 ms'de bir 0,2 sn ileriyi planlar.
   Kullanım: ArenaSes.ac() (bir dokunuşla), .bekleme(), .soru(sureSn), .dogru(), .yanlis(), .siralama(), .kursu(), .dur(), .sessiz(true|false) */
(function () {
  'use strict';
  let C = null, ana = null, gurultu = null, zam = null, dongu = null, sessizMi = false;
  try { sessizMi = localStorage.getItem('arena_sessiz') === '1'; } catch (e) {}
  const nf = m => 440 * Math.pow(2, (m - 69) / 12);

  function ac() {
    if (!C) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      C = new AC();
      const kmp = C.createDynamicsCompressor(); kmp.threshold.value = -14; kmp.ratio.value = 4;
      ana = C.createGain(); ana.gain.value = sessizMi ? 0 : 0.55; ana.connect(kmp); kmp.connect(C.destination);
      const n = C.sampleRate; gurultu = C.createBuffer(1, n, C.sampleRate); const d = gurultu.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    if (C.state === 'suspended') C.resume();
    return true;
  }
  // ---- sesler (her biri t anına planlanır)
  function zarf(g, t, a, v, sure, bit) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + sure + (bit || 0.05)); }
  function osc(tip, f, t, sure, v, kesim, hedef) {
    const o = C.createOscillator(), g = C.createGain(); o.type = tip; o.frequency.setValueAtTime(f, t);
    let son = o;
    if (kesim) { const l = C.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = kesim; o.connect(l); son = l; }
    son.connect(g); g.connect(hedef || ana); zarf(g, t, 0.004, v, sure); o.start(t); o.stop(t + sure + 0.1); return o;
  }
  function noise(t, sure, v, tip, f1, f2) {
    const s = C.createBufferSource(), g = C.createGain(), b = C.createBiquadFilter();
    s.buffer = gurultu; b.type = tip; b.frequency.value = f1; if (f2) b.Q.value = f1 / (f2 - f1);
    s.connect(b); b.connect(g); g.connect(ana); zarf(g, t, 0.002, v, sure, 0.01); s.start(t, Math.random() * 0.5); s.stop(t + sure + 0.05);
  }
  const kick = (t, v = 1) => { const o = C.createOscillator(), g = C.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    o.connect(g); g.connect(ana); zarf(g, t, 0.002, 0.9 * v, 0.3); o.start(t); o.stop(t + 0.4); };
  const snare = (t, v = 1) => { noise(t, 0.18, 0.5 * v, 'bandpass', 2500, 6000); osc('triangle', 190, t, 0.08, 0.25 * v); };
  const hat = (t, v = 0.3, d = 0.05) => noise(t, d, v, 'highpass', 7000);
  const clap = (t, v = 0.6) => noise(t, 0.15, 0.6 * v, 'bandpass', 1500, 3500);
  const tick = (t, v = 0.5) => { noise(t, 0.03, 0.5 * v, 'bandpass', 3000, 4500); osc('sine', 1800, t, 0.03, 0.3 * v); };
  const crash = (t, v = 0.5, d = 1.6) => noise(t, d, v * 0.5, 'highpass', 4000);
  const pluck = (m, t, d = 0.2, v = 0.22, k = 2600) => { osc('sawtooth', nf(m), t, d, v, k); };
  const bass = (m, t, d, v = 0.45, k = 500) => { osc('square', nf(m), t, d, v * 0.6, k); };
  const pad = (ms, t, d, v = 0.08) => ms.forEach(m => { const o = C.createOscillator(), g = C.createGain(), l = C.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = nf(m); l.type = 'lowpass'; l.frequency.value = 1800; o.connect(l); l.connect(g); g.connect(ana);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v / ms.length * 2, t + 0.4); g.gain.setValueAtTime(v / ms.length * 2, t + d - 0.5);
    g.gain.linearRampToValueAtTime(0.0001, t + d); o.start(t); o.stop(t + d + 0.05); });
  const brass = (ms, t, d, v = 0.22) => ms.forEach(m => { const o = C.createOscillator(), g = C.createGain(), l = C.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = nf(m); l.type = 'lowpass'; l.frequency.setValueAtTime(900, t); l.frequency.exponentialRampToValueAtTime(3100, t + 0.3);
    o.connect(l); l.connect(g); g.connect(ana); zarf(g, t, 0.03, v / ms.length * 1.6, d, 0.25); o.start(t); o.stop(t + d + 0.3); });

  // ---- döngü zamanlayıcısı: her ölçüyü (bar) çalmadan hemen önce kurar
  function dur() { if (zam) clearInterval(zam); zam = null; dongu = null; }
  function dongu_baslat(barSure, barCal, bitis) {
    dur(); if (!ac()) return;
    const d = { sonraki: C.currentTime + 0.08, bar: 0 }; dongu = d;
    const isle = () => {
      if (dongu !== d) return;
      while (d.sonraki < C.currentTime + 0.2) {
        if (bitis && d.sonraki >= bitis) { dur(); return; }
        barCal(d.sonraki, d.bar); d.sonraki += barSure(d.bar); d.bar++;
      }
    };
    isle(); zam = setInterval(isle, 25);
  }

  // 1) Bekleme salonu — 112 BPM, Am F C G
  function bekleme() {
    const b = 60 / 112, prog = [[57, [57, 60, 64]], [53, [53, 57, 60]], [48, [52, 55, 60]], [55, [55, 59, 62]]];
    dongu_baslat(() => 4 * b, (t, n) => {
      const [kok, ak] = prog[n % 4], dolu = (n % 8) >= 4;
      pad(ak, t, 4 * b);
      for (let k = 0; k < 16; k++) pluck(ak[[0, 1, 2, 1][k % 4]] + 12, t + k * b / 4, 0.18, dolu ? 0.17 : 0.13, dolu ? 3000 : 2200);
      for (let k = 0; k < 8; k++) bass(kok - 12, t + k * b / 2, b / 2 * 0.9, 0.32);
      for (let k = 0; k < 4; k++) { if (dolu || k % 2 === 0) kick(t + k * b, 0.55); hat(t + k * b + b / 2, 0.16); }
      if (dolu) { clap(t + b, 0.35); clap(t + 3 * b, 0.35); }
    });
  }
  function katildi() { if (ac() && !sessizMi) tick(C.currentTime + 0.01, 0.25); }

  // 2) Soru süresi — 128 BPM gerilim; son 5 sn hızlanan tik tak ve yükselen arpej. kalanMs: sorunun bitmesine kalan
  function soru(kalanMs) {
    if (!ac()) return;
    const b = 60 / 128, dm = [[50, [62, 65, 69]], [46, [58, 62, 65]], [48, [60, 64, 67]], [45, [57, 61, 64]]];
    const son = C.currentTime + Math.max(0, kalanMs) / 1000, gerilim = son - 5;
    dongu_baslat(() => 4 * b, (t, n) => {
      if (t >= gerilim) return;
      const [kok, ak] = dm[n % 4];
      for (let k = 0; k < 16; k++) { const s = t + k * b / 4; if (s < gerilim) bass(kok - 12 + (k % 4 === 2 ? 12 : 0), s, b / 4 * 0.8, 0.4, 700); }
      for (let k = 0; k < 4; k++) { const s = t + k * b; if (s >= gerilim) break; kick(s, 0.8); hat(s + b / 2, 0.2); hat(s + b / 4, 0.1, 0.03); hat(s + 3 * b / 4, 0.1, 0.03); }
      if (t + b < gerilim) snare(t + b, 0.45); if (t + 3 * b < gerilim) snare(t + 3 * b, 0.45);
      [0, 3, 6, 10, 12].forEach((k, j) => { const s = t + k * b / 4; if (s < gerilim) pluck(ak[j % 3] + 12, s, 0.12, 0.16, 3200); });
    }, son);
    // son 5 saniye: önceden bir kerede planlanır
    let s = Math.max(C.currentTime + 0.05, gerilim), ar = 0.5;
    if (s < son) {
      noise(s, son - s, 0.18, 'highpass', 2000);
      while (s < son - 0.02) { tick(s, 0.55); kick(s, 0.7); s += ar; ar = Math.max(0.18, ar * 0.9); }
      const bas = Math.max(C.currentTime + 0.05, gerilim), adim = (son - bas) / 24;
      for (let k = 0; k < 24; k++) pluck(62 + k, bas + k * adim, 0.1, 0.12, 4000);
    }
  }
  // Süre bittiğinde (cevap verilmediyse de) kısa bir kapanış
  function bitti() { dur(); if (!ac()) return; const t = C.currentTime + 0.02; crash(t, 0.4, 0.9); kick(t, 1); }

  // 3) Doğru ve yanlış
  function dogru() { dur(); if (!ac()) return; const t = C.currentTime + 0.02;
    [72, 76, 79, 84].forEach((m, k) => { pluck(m, t + k * 0.07, 0.45, 0.3, 6000); osc('sine', nf(m), t + k * 0.07, 0.45, 0.12); });
    pad([72, 76, 79, 84], t + 0.28, 1.0, 0.1); hat(t, 0.25, 0.3); }
  function yanlis() { dur(); if (!ac()) return; const t = C.currentTime + 0.02;
    [60, 56].forEach((m, k) => osc('square', nf(m), t + k * 0.18, 0.3, 0.18, 900)); }

  // 4) Sıralama — hızlanan trampet, çarpış, 5 sıra belirme sesi (2,3 sn sonra her 0,4 sn bir sıra)
  function siralama() { dur(); if (!ac()) return; let t0 = C.currentTime + 0.02, s = 0, a = 0.16;
    while (s < 1.8) { snare(t0 + s, 0.25 + 0.35 * s / 1.8); s += a; a = Math.max(0.035, a * 0.86); }
    crash(t0 + 1.85, 0.6, 2.0); kick(t0 + 1.85, 1); bass(45, t0 + 1.85, 0.6, 0.5, 400);
    [0, 3, 7, 10, 12].forEach((d, k) => { pluck(69 + d, t0 + 2.3 + k * 0.4, 0.25, 0.22, 5000); hat(t0 + 2.3 + k * 0.4, 0.15); }); }

  // 5) Kürsü — 3., 2., 1. vuruşları (0 / 1,2 / 2,4 sn) ve 4,6 sn'de büyük final
  function kursu() { dur(); if (!ac()) return; const t0 = C.currentTime + 0.02;
    [[[55, 59, 62], 0], [[57, 60, 64], 1.2], [[60, 64, 67], 2.4]].forEach(([ak, at], k) => { brass(ak, t0 + at, 0.9, 0.24 + 0.04 * k); kick(t0 + at, 0.9); crash(t0 + at, 0.25 + 0.1 * k, 1.0); });
    for (let s = 3.4; s < 4.6; s += 0.06) snare(t0 + s, 0.3);
    brass([60, 64, 67, 72], t0 + 4.6, 4.5, 0.32); pad([48, 60, 67, 76], t0 + 4.6, 4.8, 0.14);
    kick(t0 + 4.6, 1); crash(t0 + 4.6, 0.6, 3); bass(36, t0 + 4.6, 1.2, 0.55, 300);
    [72, 76, 79, 84, 88].forEach((m, k) => pluck(m, t0 + 4.8 + k * 0.09, 0.35, 0.18, 7000)); }

  function sessiz(v) {
    sessizMi = !!v; try { localStorage.setItem('arena_sessiz', sessizMi ? '1' : '0'); } catch (e) {}
    if (ana) ana.gain.setTargetAtTime(sessizMi ? 0 : 0.55, C.currentTime, 0.05);
    return sessizMi;
  }
  // Sekme arka plana geçince müzik durur (pil ve işlemci için)
  document.addEventListener('visibilitychange', () => { if (!C) return; if (document.hidden) C.suspend(); else C.resume(); });

  window.ArenaSes = { ac, bekleme, katildi, soru, bitti, dogru, yanlis, siralama, kursu, dur, sessiz, sessizMi: () => sessizMi };
})();
