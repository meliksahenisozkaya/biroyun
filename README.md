# Bir Oyun Uydurduk

Kamerayla oynanan, iki kişilik beş hareket oyunu (4-6 yaş). Adres: https://biroyun.uydurd.uk

- `kaynak/`: düzenlenecek sayfalar (`index.html` oyun, `telefon.html` telefonu kamera yapan sayfa)
- `public/`: yayınlanan dosyalar. `kaynak/` değişince `npm i esbuild && npm run yap` ile yenilenir.
- `src/worker.js`: tahta ile telefonu 6 haneli kodla eşleştirir. Görüntü geçmez, hiçbir şey saklanmaz.

main dalına gönderilen her değişiklik Cloudflare Workers üzerinde kendiliğinden yayınlanır.

`public/kitap/` içindeki hazır parçalar: three.js (MIT), qrcode-generator (MIT), MediaPipe Pose (Apache 2.0), Baloo 2 yazı tipi (OFL). Okul ağlarında dış adresler engellenebildiği için sitenin içinde tutulur.
