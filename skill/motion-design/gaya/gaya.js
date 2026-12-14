/* gaya.js: gaya daripada pustaka animasi popular, ditulis semula sebagai fungsi tulen masa t.
   Tiada pustaka, tiada pemasa, tiada Date/Math.random: sesuai dengan enjin seek(t) skill ini.

   Asal gaya (idea sahaja; tiada kod disalin, semua pustaka asal berlesen MIT):
   - affectUI (flohoeller/affectui-components): nombor bergolek, teks muncul, kilauan, grid hanyut
   - Motion (motiondivision/motion): pegas fizikal (kekakuan, redaman, jisim)
   - anime.js (juliangarnier/anime): kelewatan berperingkat dalam grid (dari tengah / hujung)
   - Motion Canvas (motion-canvas/motion-canvas): garis masa all / sequence / waitFor / delay

   Guna: <script src="gaya.js"></script>  ->  window.GAYA
*/
(function () {
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, p) => a + (b - a) * p;
  const E = {
    lin: p => p,
    out: p => 1 - Math.pow(1 - p, 3),
    io: p => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
    expo: p => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p)),
    back: p => { const c = 1.70158; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); },
    in: p => p * p * p,
  };

  // ---------------------------------------------------------------- Motion: pegas
  // Tindak balas langkah pengayun teredam (0 -> 1), bentuk tertutup.
  // kekakuan/redaman/jisim mengikut makna fizik yang sama seperti pilihan spring Motion.
  function pegas(t, mula, { kekakuan = 170, redaman = 14, jisim = 1 } = {}) {
    const s = t - mula;
    if (s <= 0) return 0;
    const w0 = Math.sqrt(kekakuan / jisim);
    const zeta = redaman / (2 * Math.sqrt(kekakuan * jisim));
    if (zeta < 1) {
      const wd = w0 * Math.sqrt(1 - zeta * zeta);
      return 1 - Math.exp(-zeta * w0 * s) * (Math.cos(wd * s) + (zeta * w0 / wd) * Math.sin(wd * s));
    }
    return 1 - Math.exp(-w0 * s) * (1 + w0 * s); // redaman kritikal (tiada lantunan)
  }

  // ---------------------------------------------------------------- anime.js: kelewatan grid
  // Kelewatan (saat) bagi item ke-i dalam grid kolum x baris, berdasarkan jarak dari titik asal.
  function lewatGrid(i, kolum, baris, { setiap = 0.04, dari = 'tengah' } = {}) {
    const x = i % kolum, y = Math.floor(i / kolum);
    const asal = { tengah: [(kolum - 1) / 2, (baris - 1) / 2], awal: [0, 0], akhir: [kolum - 1, baris - 1] }[dari]
      || [dari % kolum, Math.floor(dari / kolum)];
    return Math.hypot(x - asal[0], y - asal[1]) * setiap;
  }

  // ---------------------------------------------------------------- affectUI: nombor bergolek
  // Setiap digit ialah jalur 0-9 yang bergolek menegak (gaya odometer). Pulangkan HTML.
  // nilai boleh pecahan; digit kanan bergolek lebih banyak, seperti odometer sebenar.
  function nomborBergolek(nilai, { digit = 0, tinggi = 120, pemisah = ',' } = {}) {
    const bulat = Math.max(0, nilai);
    const teks = Math.floor(bulat).toString();
    const pecahan = bulat - Math.floor(bulat);
    let html = '';
    for (let k = 0; k < Math.max(teks.length, digit); k++) {
      const kedudukan = Math.max(teks.length, digit) - 1 - k;       // 0 = digit paling kanan
      const d = Math.floor(bulat / Math.pow(10, kedudukan)) % 10;
      // pecahan bawa: hanya digit paling kanan menerima baki pecahan supaya bergolek lancar
      const anjak = kedudukan === 0 ? d + pecahan : d;
      // digit sifar di hadapan tersembunyi, kemudian melebar dan pudar masuk bila nilai sampai ke kedudukannya
      const nampak = kedudukan === 0 ? 1 : clamp(bulat / Math.pow(10, kedudukan) * 2 - 1);
      html += `<span style="display:inline-block;height:${tinggi}px;overflow:hidden;vertical-align:top;opacity:${nampak};max-width:${nampak}em">` +
        `<span style="display:block;transform:translateY(${-anjak * tinggi}px)">` +
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => `<span style="display:block;height:${tinggi}px;line-height:${tinggi}px">${n}</span>`).join('') +
        `</span></span>`;
      if (pemisah && kedudukan > 0 && kedudukan % 3 === 0) html += `<span style="display:inline-block;overflow:hidden;vertical-align:top;opacity:${nampak};max-width:${nampak * .4}em">${pemisah}</span>`;
    }
    return html;
  }

  // ---------------------------------------------------------------- affectUI: teks muncul
  // Perkataan (atau huruf) naik dari dalam topeng, dengan kabur yang hilang. Pulangkan HTML.
  function teksMuncul(teks, t, { mula = 0, selang = .07, tempoh = .6, unit = 'perkataan' } = {}) {
    const bahagian = unit === 'huruf' ? [...teks] : teks.split(' ');
    return bahagian.map((b, i) => {
      const p = E.out(clamp((t - mula - i * selang) / tempoh));
      const isi = b === ' ' ? '&nbsp;' : b;
      return `<span style="display:inline-block;overflow:hidden;vertical-align:bottom;padding-bottom:.08em">` +
        `<span style="display:inline-block;transform:translateY(${(1 - p) * 110}%) rotate(${(1 - p) * 6}deg);` +
        `filter:blur(${(1 - p) * 8}px);opacity:${p}">${isi}</span></span>` + (unit === 'huruf' ? '' : ' ');
    }).join('');
  }

  // ---------------------------------------------------------------- affectUI: kilauan
  // Latar belakang CSS untuk blok rangka dengan jalur cahaya yang menyapu dari kiri ke kanan.
  function kilauan(t, { kitaran = 1.4, asas = '#1B2650', cahaya = '#2E3F7A' } = {}) {
    const p = ((t / kitaran) % 1) * 300 - 100;   // -100% .. 200%
    return `linear-gradient(100deg, ${asas} ${p - 30}%, ${cahaya} ${p}%, ${asas} ${p + 30}%)`;
  }

  // ---------------------------------------------------------------- affectUI: grid hanyut
  // Latar grid titik yang hanyut perlahan. Pulangkan objek gaya CSS.
  function gridHanyut(t, { saiz = 60, laju = [18, 10], warna = 'rgba(143,180,255,.18)' } = {}) {
    return {
      backgroundImage: `radial-gradient(${warna} 2.5px, transparent 3px)`,
      backgroundSize: `${saiz}px ${saiz}px`,
      backgroundPosition: `${(t * laju[0]) % saiz}px ${(t * laju[1]) % saiz}px`,
    };
  }

  // ---------------------------------------------------------------- Motion Canvas: garis masa
  // Bina garis masa secara deklaratif, kemudian nilai(nod, t) menjalankan setiap tween pada t.
  //   tween(tempoh, fn(p), ease)  : fn dipanggil dengan kemajuan 0..1 yang sudah di-ease
  //   tunggu(saat)                : jeda (waitFor)
  //   semua(...nod)               : serentak (all); tempoh = yang paling panjang
  //   urutan(selang, ...nod)      : bermula setiap `selang` saat (sequence)
  //   rantai(...nod)              : satu selepas satu (chain)
  //   lewat(saat, nod)            : mula selepas kelewatan (delay)
  // Hanya nod yang sudah bermula dinilai, mengikut susunan, jadi tween kemudian pada sifat
  // yang sama menang (sama seperti `yield*` berturut-turut dalam Motion Canvas).
  const tween = (tempoh, fn, ease = E.io) => ({ jenis: 'tween', tempoh, fn, ease });
  const tunggu = tempoh => ({ jenis: 'tween', tempoh, fn: () => {}, ease: E.lin });
  const semua = (...anak) => ({ jenis: 'semua', anak, tempoh: Math.max(0, ...anak.map(a => a.tempoh)) });
  const rantai = (...anak) => ({ jenis: 'rantai', anak, tempoh: anak.reduce((s, a) => s + a.tempoh, 0) });
  const lewat = (saat, nod) => rantai(tunggu(saat), nod);
  const urutan = (selang, ...anak) => semua(...anak.map((a, i) => lewat(i * selang, a)));
  function nilai(nod, t) {
    if (t < 0) return;
    if (nod.jenis === 'tween') { nod.fn(nod.ease(clamp(nod.tempoh ? t / nod.tempoh : 1))); return; }
    if (nod.jenis === 'semua') { nod.anak.forEach(a => nilai(a, t)); return; }
    let mula = 0;
    for (const a of nod.anak) { if (t < mula) break; nilai(a, t - mula); mula += a.tempoh; }
  }

  window.GAYA = {
    clamp, lerp, E, pegas, lewatGrid, nomborBergolek, teksMuncul, kilauan, gridHanyut,
    garisMasa: { tween, tunggu, semua, rantai, lewat, urutan, nilai },
  };
})();
