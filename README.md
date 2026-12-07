# Kur’an Okuma Alanı

Ayrı, statik bir okuma uygulaması. Bu depo yayımdaki v42 kaynak dosyalarının kopyasıdır; depoya gönderilen değişiklikler yayındaki Site'ı otomatik güncellemez.

## Bilgisayarda çalıştırma

```sh
python3 -m http.server 8000 --directory dist
```

Tarayıcıda http://localhost:8000 adresini aç. Ana sayfadan sure ve ayet arayabilir, okuma görünümünde Arapça ve Türkçe arasında geçebilir, Tefsir bölümünde Elmalılı'nın dijital nüshasını açabilirsin.

- `dist/`: çalışan web uygulaması; bağımlılık yüklemesi gerekmez.
- `scripts/`, `guide-notes.txt`, `guide-ranges.txt`: sayfa rehberinin kaynakları. Rehberi üretmek için depo kökünde `node scripts/build-guide.cjs`.
- Arapça metin: [Tanzil Project](https://tanzil.net/). Dağıtım koşulları ve telif bildirimi Arapça dosyada yer alır.
- Türkçe çeviri: Arapça metinden hazırlanmış yapay zekâ destekli taslak; Diyanet meali değildir ve uzman onayından geçmiş sayılmaz.
- Tefsir: Elmalılı Muhammed Hamdi Yazır’ın *Hak Dini Kur’an Dili* eserinin [Mushafoku'daki dijital nüshası](https://www.mushafoku.com/tefsir/). Nüsha ve kaynak bilgisi uygulamada gösterilir.

## Arama

- Mushaf sayfası: `42`, `sayfa 42` veya `42. sayfa`. Sayfa aralığı 1–604.
- Ayet: `Bakara 255` veya `2:255`.
- Sure: `Yâsîn` veya `sure 36`.
