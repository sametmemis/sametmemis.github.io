# MyGitHub Website R1 – değişiklik notları

## Klasör yapısı

| Dosya / klasör | Açıklama |
|---|---|
| `index.html` | Ana sayfa. Yayın listesi artık `publications.bib` dosyasından otomatik üretiliyor. |
| `publications.bib` | **Tek kaynak.** Yeni makale eklemek için yalnızca bu dosyayı düzenleyin. |
| `js/publications.js` | BibTeX'i okuyup kartları, sayıları ve "BibTeX" kopyalama düğmelerini üreten betik. |
| `decision-hub.html`, `decision-hub.css` | Yeniden tasarlanan Decision Hub. |
| `js/dh-sdm-engine.js` | 0 MATLAB klasöründeki 106 SDM fonksiyonunun satır satır JavaScript karşılığı. |
| `js/dh-mcdm-engine.js` | AHP, TOPSIS, VIKOR, Fuzzy AHP (Chang), Fuzzy TOPSIS (Chen) ve DELPHI-AHP-PEM. |
| `js/dh-registry.js` | Yöntem kataloğu: formüller (KaTeX), parametreler, atıflar. |
| `js/dh-data.js`, `js/dh-app.js` | Örnek veri setleri ve arayüz. |
| `tools/verify_decision_hub.m` | Web sonuçlarını orijinal MATLAB kodlarıyla karşılaştıran doğrulama betiği. |
| `preview-local.bat` | Siteyi bilgisayarınızda yerel sunucuyla açar. |
| `style.css`, `network.js`, `SM_Photo.jpeg` | Önceki dosyalar (style.css sonuna yayın araç çubuğu stilleri eklendi). |

## Yeni yayın ekleme

1. Makalenin BibTeX kaydını `publications.bib` içine yapıştırın (Google Scholar veya dergi sitesinden alınan kayıt olur).
2. Kayda şu alanları ekleyin: `category`, `badges` (gerekirse `scope`, `format`, `note = {Accepted}`). Açıklamalar dosyanın en üstünde.
3. Yalnızca `publications.bib` dosyasını GitHub'a yükleyin. `index.html` değişmez; numaralar, bölüm sayıları ve "Total Publications" kutusu otomatik güncellenir.

Örnek:

```bibtex
@article{memis2027ornek,
  title    = {Makale Başlığı},
  author   = {Memiş, Samet and Yazar, A.},
  journal  = {Dergi Adı},
  volume   = {12},
  number   = {3},
  pages    = {100--120},
  year     = {2027},
  doi      = {10.xxxx/xxxxx},
  category = {sci},
  badges   = {SCI-E Q1}
}
```

## Yerelde kontrol

Tarayıcılar `file://` ile açılan sayfanın yanındaki `.bib` dosyasını okumaya izin vermez. Bu yüzden:

- `preview-local.bat` dosyasına çift tıklayın (Python gerekir) **veya** VS Code'da "Live Server" ile açın.
- Doğrudan `index.html` açarsanız sayfa sizi uyarır ve `publications.bib` dosyasını bir kez seçmenize izin verir.
- GitHub Pages üzerinde herhangi bir ek işlem gerekmez.

Decision Hub (`decision-hub.html`) doğrudan çift tıklayarak da çalışır.

## Doğrulama

MATLAB'da `tools/verify_decision_hub.m` çalıştırın. Betik `../../0 MATLAB` klasörünü yola ekler, 106 SDM yöntemini, DELPHI-AHP-PEM'i ve AHP'yi sabit girdilerle çalıştırıp web motorunun ürettiği değerlerle karşılaştırır (tolerans 1e-9).
