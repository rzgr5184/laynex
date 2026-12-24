# laynex/

Laynex ailesi için indirme sitesi ve dağıtım deposu — **laynex.vercel.app**

Statik site (HTML/CSS/JS, framework yok) + GitHub raw üzerinden doğrudan jar indirme.
Site Vercel'e olduğu gibi deploy edilir; derleme adımı yoktur.

## Yapı

```
index.html            tek sayfa (Türkçe) — kurulum sihirbazı: tür → sürüm → indir
style.css             elle yazılmış stiller
app.js                sihirbaz mantığı + kopyala düğmeleri + nav vurgusu
data.js               sürüm/jar verisi (boyut + sha256 + indirme linkleri)
favicon.svg
vercel.json           Vercel ayarları (cleanUrls + cache)
downloads/            tüm jar'lar + laynex-setup.exe (kurulum yöneticisi) + SHA256SUMS.txt
```

## İndirme bağlantıları

Tüm bağlantılar doğrudan raw'a gider:

```
https://raw.githubusercontent.com/rzgr5184/laynex/main/downloads/<dosya>
```

| Mod | Dosya | Sürüm |
|---|---|---|
| Laynex | `Laynex-<mc>.jar` | 1.17.1, 1.18.2, 1.19.2, 1.20, 1.20.1, 1.20.4, 1.20.6, 1.21, 1.21.1, 1.21.9, 1.21.11 |
| LaynexAPI | `LaynexAPI-<mc>.jar` | yukarıdaki 11 sürüm |
| LaynexFPS | `LaynexFPS-1.21.11.jar` | 1.21.11 |

Fabric API jar'ları depoda tutulmaz; sürüm tablosundan resmi Maven / Modrinth bağlantısına gidilir.

## Yeni sürüm / mod eklemek

1. Jar'ı `downloads/` klasörüne koy (`Laynex-<mc>.jar` / `LaynexAPI-<mc>.jar` adlandırmasıyla).
2. `data.js` içindeki `versions` dizisine yeni sürümü ekle (dosya adı, boyut, sha256, fabric api bilgisi).
3. `SHA256SUMS.txt` dosyasını güncelle:
   ```powershell
   Get-ChildItem downloads -Filter *.jar | Sort-Object Name | ForEach-Object {
     "$((Get-FileHash $_.FullName -Algorithm SHA256).Hash.ToLower())  $($_.Name)"
   } | Set-Content downloads/SHA256SUMS.txt -Encoding utf8NoBOM
   ```
4. `index.html` içindeki sürüm tablosuna satır ekle (referans tablo; sihirbaz `data.js`'ten beslenir).
5. Commit + push → Vercel otomatik deploy eder.

## Notlar

- Laynex ve LaynexFPS, `laynexapi >= 1.0.0` bağımlılığını `fabric.mod.json` içinde bildirir; API olmadan yüklenmez.
- 26.1 – 26.4 henüz yok; Minecraft 26.x obfuscation'ı kaldırdığı ve render/GUI/doku API'sini değiştirdiği için ayrı bir port gerekiyor.

## Lisans

MIT — Laynex, LaynexAPI, LaynexFPS ve bu site. Nw tarafından yazıldı.

## Notlar (ek)

- 1.21.11 icin Laynex/LaynexFPS/LaynexAPI, "custom": {"<mod>": "laynexapi:bootstrap"} entrypoint'i ile Fabric'in yukleme sirasina girer; laynexapi bagimliligi ve bu entrypoint sayesinde API her zaman modlardan once baslatilir.
- 1.17.1 - 1.20.1 arasi API modulleri, 1.21.11'de eklenen bootstrap sozlesmesiyle uyumlu surumlerle degistirildi; tum 11 surum yeniden derlendi.
