# Altı Nokta sesli asistan · tarayıcı ve ekran okuyucu uyumluluğu

## Ne yapıldı
`ses-asistani.js` tek dosyalık bir modüldür; `ornek.html` çalışan bir örnektir.

1. **Tarayıcı ses tanıma varsa onu kullanır.** Chrome, Edge ve Safari'de (masaüstü ve iPhone) Web Speech API ile.
2. **Yoksa yedek yol:** Firefox'ta ve Kurmancî için ses kaydı alınıp sunucuya gönderilir (ör. Whisper ya da ElevenLabs ses-yazı). Bunun için sitede küçük bir `/api/stt` uç noktası gerekir.
3. **Seslendirme:** Türkçe için tarayıcının kendi sesi. Kurmancî için tarayıcılarda ses yok; ElevenLabs ya da önceden kaydedilmiş sesler (`/api/tts`).
4. **Ekran okuyucuyla çakışmaz:**
   - Her cevap `aria-live="polite"` alanına da yazılır; NVDA, JAWS, VoiceOver ve TalkBack bunu kendi okur.
   - "Ekran okuyucu kullanıyorum" seçilince sitenin kendi sesi kapanır (çift okuma olmaz). Seçim tarayıcıda saklanır.
   - Mikrofon açılmadan önce site sesi susturulur (kendi sesini duymasın).
   - Boşluk tuşu, bir yazı alanında ya da düğmedeyken asistanı tetiklemez; ekran okuyucu kısayolları bozulmaz.
5. **İzinler:** Mikrofon yalnızca düğmeye basınca istenir (Safari ve iPhone bunu şart koşar). İzin reddedilirse açık bir mesaj verilir ve yazarak sorma yolu her zaman açıktır.
6. **HTTPS şart.** Tarayıcılar mikrofonu yalnızca https:// sayfalarda açar. (SEO paketindeki yönlendirme bunu da çözer.)

## Tarayıcı durumu (genel bilgi, yayından önce test edin)
| Tarayıcı | Ses tanıma | Seslendirme | Yol |
|---|---|---|---|
| Chrome / Edge (masaüstü, Android) | Var | Var | Tarayıcı |
| Safari (Mac, iPhone, iPad) | Var | Var | Tarayıcı |
| Firefox | Yok | Var | Sunucu (yedek) |
| Kurmancî (her tarayıcı) | Yok | Yok | Sunucu |

## Test listesi (her satırı işaretleyin)
- [ ] Chrome masaüstü: konuş, cevap sesli ve yazılı geliyor
- [ ] Safari iPhone: ilk basışta mikrofon izni soruluyor, sonra çalışıyor
- [ ] Firefox: "yazarak sorabilirsiniz" ya da sunucu yolu çalışıyor
- [ ] Android Chrome + TalkBack: cevap bir kez okunuyor
- [ ] Windows + NVDA (Chrome ve Firefox): "Ekran okuyucu kullanıyorum" açıkken çift okuma yok
- [ ] Windows + JAWS: düğme adı "Konuş", durum değişince duyuruluyor
- [ ] Mac / iPhone + VoiceOver: düğmeye çift dokunma ile dinleme başlıyor
- [ ] İzin reddedildiğinde açık mesaj çıkıyor
- [ ] Klavye ile her şey kullanılabiliyor (Tab, Enter, Boşluk)
- [ ] http:// ile açılınca https:// adresine yönleniyor

## Konum ve hamle seslendirme (`konum-ses.js`)
Türkçe ve Kurmancî. Bağımlılık yok. `node test.js` ile örnek çıktıları görebilirsiniz.

**1. Konum okuma** (`ozet(fen, 'tr')`): Sıra → malzeme dengesi → Beyazlar → Siyahlar; her renkte Şah → Vezir → Kale → Fil → At → Piyon.
> Sıra Beyazda. Malzeme eşit. Beyazlar: Şah e1, Vezir d1, Kaleler a1 ve h1, … Siyahlar: …
> Spî dilîze. Materyal wekhev e. Spî: Key e1, Ferzîn d1, Gerdûne a1 û h1, …

**2. Hamle seslendirme** (`hamleSesli(san, fen, 'tr')`): Türkçe ek uyumu kendiliğinden (f3'e, h7'deki, d6'da, b2'ye, a6'ya). FEN verilirse alınan taşın adı da söylenir.
| Hamle | Türkçe | Kurmancî |
|---|---|---|
| Nf3 | At f3'e gider. | Hesp diçe f3yê. |
| Qxh7+ | Vezir h7'deki piyonu alır, şah! | Ferzîn serbazê li h7ê digire, keygef! |
| O-O / O-O-O | Kısa rok / Uzun rok | Keygerda kurt / dirêj |
| e8=Q# | Piyon e8'e ilerler, vezire terfi eder, mat! | Serbaz diçe e8ê, dibe ferzîn, keybend! |
| exd6 (e.p.) | e dikeyindeki piyon, d6'da geçerken alır. | Serbazê stûna e bi rêbirînê li d6ê digire. |
Notasyon: PGN İngilizce harfleri (varsayılan), Türkçe kitap harfleri (Ş V K F A) ya da Kürtçe kitap harfleri (K F G T H).

**3. Sesli komutlar** (`komutAnla(metin, 'tr')`): "pozisyonu oku", "beyaz taşlar nerede", "d4 karesinde ne var", "siyah vezir nerede", "son hamle neydi", "tekrar et", "ipucu ver / tehdit ne", "geri al", hamleler: "fil be beş" → Bb5, "at f3", "vezir h yedi alır" → Qxh7, "kısa rok". Kurmancî: "hesp fe sê" → Nf3, "li d çar çi heye", "ferzîna reş li ku ye", "keygerda kurt".

**4. Ders verisi** önerilen yapı:
```json
{ "fen": "…", "sesli_ozet": "…", "hamleler": [ { "pgn": "Bb5", "sesli": "Fil b5'e gider. İspanyol Açılışı.", "aciklama": "…" } ] }
```
"sesli" alanı boşsa `hamleSesli()` kendisi üretir; doluysa yazarın metni okunur.

**Motor eklendi (15 Aralık 2026):** bkz. aşağıdaki "Satranç motoru" bölümü. Kurmancî ek kuralları kitaptaki yazıma göre yapıldı (a1ê, e2yê, b3yê); editör kontrolü önerilir.

## Satranç motoru (`motor.js`) · 15 Aralık 2026
Asistanın altın kuralı: **hamle ve pozisyon konusunda son söz motorundur.** Stockfish 19 (hafif, tek iş parçacıklı sürüm, 1,8 MB) ziyaretçinin kendi tarayıcısında çalışır. Sunucu masrafı yoktur, özel ayar gerekmez.

**Siteye yüklenecek dosyalar (hepsi aynı klasörde):**
`ornek.html`, `ses-asistani.js`, `konum-ses.js`, `motor.js`, `chess.js`, `stockfish-19-lite-single.js`, `stockfish-19-lite-single.wasm`

**Ne yapar:**
| Komut (sesle ya da yazıyla) | Asistanın cevabı |
|---|---|
| "e dört", "at f üç", "fil c dört" | Hamleyi kurala göre denetler, motorla karşılaştırır: "Harika hamle! Motorun da ilk tercihi bu." ya da "Dikkat… Çünkü rakip şimdi mat edebilir… Daha iyisi şuydu…" |
| Kurala aykırı hamle | Nedenini söyler: "Vezir h5'e gidemiyor. Vezir şu karelere gidebilir: e7, f6, g5, h4." |
| "ipucu ver" | 1. kez: hangi taşa bakmalı. 2. kez: hamlenin kendisi ve nedeni. |
| "tehdit ne" | Korumasız taşlar ve rakibin planı: "Rakibin planı: Vezir f7'deki piyonu alır, mat!" |
| "durum ne" | "Pozisyon eşit", "Beyaz açık önde", "Beyaz 3 hamlede mat ediyor" (sayı okunmaz) |
| "bilgisayarla oyna" | Bilgisayar rakip olur (seviye 0-20, varsayılan 5) |
| "geri al", "son hamle neydi", "yeni oyun" | Aynen |

**Deneme:** `node motor-test.js` (Node'da `npm install chess.js stockfish` gerekir).

**Önemli:** Sayfa https:// üzerinden ve bir sunucudan açılmalı. Dosyaya çift tıklayıp açınca (file://) motor çalışmaz.

## Sesli asistan (`uc-nokta.html`) · 15 Aralık 2026
Ana sayfa artık `uc-nokta.html`. Bir kez düğmeye (ya da Boşluk tuşuna) basılır, sonra tamamen konuşarak kullanılır.
- **Beyin ve ses:** ElevenLabs'teki "Altı Nokta - Türkçe satranç hocası" asistanı (kimlik: `agent_9301m9x4tbryeks8af8nfy9b9aa1`). Serbest soruları anlar, konu anlatır, sohbet eder.
- **Ses:** şimdilik ElevenLabs'in "Murat - Friendly and Patient" Türkçe sesi. Mehmet Hoca'nın sesi kaydedilince değiştirilecek.
- **Motor:** asistanın 8 aracı var: hamle_yap, ipucu, durum, tehditler, tahtayi_oku, konum_kur, yeni_oyun, geri_al. Hepsi tarayıcıdaki Stockfish'i çalıştırır. Asistan hamle uydurmaz; açılış anlatırken bile hamleleri `konum_kur` ile motora denetletir.
- **Görme engelliye göre ayar:** asistan sabırlı bekler (20 saniye sessizlikte araya girmez), 5 dakika sessizlikte görüşmeyi kapatır.
- **Yedek:** `ornek.html` yazarak kullanım ve ekran okuyucuyla çalışma için kalıyor.
- **Maliyet:** her konuşma dakikası ElevenLabs kredisinden düşer. Yayından önce asistanın ayarlarında sadece msgsatranc.com'dan kullanılabilmesi sağlanmalı.

## Sıradaki adımlar
1. Dosyaları msgsatranc.com'da bir klasöre (ör. /uc-nokta/) yükleyip https ile açarak konuşarak denemek.
2. **Mehmet Hoca'nın sesi:** kayıt ve ses klonu (Pro pakette 1 profesyonel klon hakkı var).
3. **Bilgi bankası:** Türkçe ansiklopedinin metni asistana yüklenecek.
4. **Kurmancî:** aynı motor; terimler "derbasgirtin" ve "keygerda kin" olarak düzeltilecek.
