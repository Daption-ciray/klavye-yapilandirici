# Klavye yapılandırıcı

Tarayıcıda çalışan 3D klavye yapılandırıcı. Keychron Q65 Max'in fabrika
modelinde tuş takımını, switch'i, plate'i ve kasayı değiştirir; katmanları
ayırıp içini gösterir.

## Çalıştırma

3D model bu depoda yok (nedeni aşağıda, "Lisans kısıtı" bölümünde). İlk
kurulumda Keychron'un dosyasını indirip bir kez dönüştürmek gerekir:

1. Keychron'un [Keychron-Keyboards-Hardware-Design](https://github.com/Keychron/Keychron-Keyboards-Hardware-Design)
   deposunda `Q-Max-Series/Q65 Max` sayfasındaki "Full Model" STEP dosyasını indir.
2. Arşivi aç, içindeki `.stp` dosyasını şu adla koy:
   `cad-source/q65-max/full-model/full-model.stp`
3. Kur, dönüştür, çalıştır:

```bash
npm install
npm run convert-model
npm run dev
```

Dönüştürme bir iki dakika sürer ve `public/models/q65-max.glb` dosyasını üretir.

## Yapı

| Klasör | İçerik |
|---|---|
| `src/catalog` | Ürünler ve görünümleri. Yeni ürün eklemek buraya bir kayıt eklemektir. |
| `src/state` | Tek durum nesnesi: seçimler, açık katman, katmanlar ayrık mı. |
| `src/scene` | 3D sahne: model yükleme, malzemeler, tuş harfleri, yüzey dokusu, stüdyo ışığı, katman ayırma, kamera. |
| `src/ui` | Parça listesi arayüzü. |
| `tools` | Keychron'un STEP dosyasını web modeline çeviren betikler; tuş dizilimi de burada. |
| `cad-source` | Keychron'dan indirilen özgün CAD dosyaları (depoya girmez). |

## Lisans kısıtı

`cad-source/` ve `public/models/q65-max.glb`, Keychron'un yayınladığı
tasarım dosyalarından gelir ve **Keychron Source-Available License**
kapsamındadır (`public/models/KEYCHRON-LICENSE.txt`). Özetle:

- Kişisel, ticari olmayan kullanım serbesttir.
- Dönüştürülmüş model (`.glb`) değiştirilmiş bir sürümdür; Keychron'un yazılı
  izni olmadan başkalarıyla paylaşılamaz. Bu yüzden `cad-source/` ve `.glb`
  dosyası `.gitignore` ile depo dışında tutulur ve proje, model dosyasıyla
  birlikte herkese açık bir adrese konmamalıdır.
- Ticari kullanım yasaktır.

Switch ve tuş takımı adları Rationalkeys mağazasındaki gerçek ürünlerdir;
renkleri gözle seçilmiş yaklaşık değerlerdir.
