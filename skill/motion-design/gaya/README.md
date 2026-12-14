# gaya.js: gaya pustaka animasi tanpa pustaka

Gaya daripada empat pustaka animasi, ditulis semula sebagai fungsi tulen masa `t` supaya sesuai dengan
enjin `seek(t)` skill ini (tiada pemasa, tiada `Date`, tiada `Math.random`). Tiada kod pihak ketiga disalin;
hanya idea gerakannya. Semua pustaka asal berlesen MIT.

| Fungsi | Gaya asal | Kegunaan |
|---|---|---|
| `nomborBergolek(nilai, {digit, tinggi})` | affectUI · Number Ticker | Angka bergolek seperti odometer |
| `teksMuncul(teks, t, {mula, selang, unit})` | affectUI · Text Reveal | Perkataan/huruf naik dari topeng, kabur hilang |
| `kilauan(t)` | affectUI · Shimmer Loader | Jalur cahaya menyapu blok rangka (keadaan memuat) |
| `gridHanyut(t)` | affectUI · Grid Background | Latar grid titik yang hanyut perlahan |
| `pegas(t, mula, {kekakuan, redaman, jisim})` | Motion · spring | Pegas fizikal, bentuk tertutup (melantun atau tidak) |
| `lewatGrid(i, kolum, baris, {setiap, dari})` | anime.js · stagger grid | Kelewatan riak dari tengah, awal, akhir atau indeks |
| `garisMasa.{tween, tunggu, semua, urutan, rantai, lewat, nilai}` | Motion Canvas · all/sequence/chain/waitFor | Garis masa deklaratif yang boleh di-seek |

## Contoh

`contoh-gaya.html`: video menegak 7.4 s (1080x1920) yang menggunakan semua fungsi di atas.

```bash
pip install playwright && python -m playwright install chromium
cd skill/motion-design/gaya
python render_gaya.py contoh-gaya.html --pegun 1 2.5 4.6 6.4   # lembaran bingkai -> out/pegun.png
python render_gaya.py contoh-gaya.html --draf                  # 540x960 -> out/contoh-gaya-draf.mp4
python render_gaya.py contoh-gaya.html                         # 1080x1920, 30 fps -> out/contoh-gaya.mp4
```

Kalau Chromium Playwright tiada: `CHROMIUM_PATH=/laluan/ke/chrome python render_gaya.py ...`

## Guna dalam filem sendiri

```html
<script src="gaya.js"></script>
<script>
  const { pegas, teksMuncul, garisMasa } = GAYA;
  const { tween, rantai, tunggu, nilai } = garisMasa;
  let S;
  const GM = rantai(tunggu(.5), tween(1, p => S.x = p * 300));
  window.seek = async t => {
    S = { x: 0 };            // keadaan asal setiap bingkai
    nilai(GM, t);            // garis masa mengisi S
    tajuk.innerHTML = teksMuncul('Hello', t, { mula: .2 });
    kotak.style.transform = `translateX(${S.x}px) scale(${pegas(t, 1)})`;
  };
</script>
```

## Kenapa tiada Lume, Remotion Skills, dan lain-lain di sini

Pustaka yang perlu dipasang (anime.js, Motion, Lottie, Konva, Two.js, Shifty, TweenJS, Ola, gifenc) ada templat
sendiri dalam repo Video-Motion-3 (`video-tools/gaya`). Manim dalam repo Video-Motion (`video/gaya-manim`).
Lume tidak ditambah (masih alpha), dan Remotion Skills ialah arahan agen, bukan gaya video.
