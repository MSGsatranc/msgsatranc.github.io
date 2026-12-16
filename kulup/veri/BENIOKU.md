# Kulüp verileri

`turnuvalar.json` — her turnuva bir satır:
```json
{"ad": "MSG Satranç Kış Turnuvası", "yer": "Siirt", "baslangic": "2027-01-10", "bitis": "2027-01-11", "tempo": "Klasik", "chessResults": "1234567"}
```
`chessResults`: Chess-Results adresindeki turnuva numarası (tnr1234567.aspx → 1234567). Boş bırakılabilir.

`oyuncular.json` — her oyuncu bir satır:
```json
{"ad": "Ad Soyad", "fide": "34567890", "elo": {"klasik": 1650, "hizli": 1600, "yildirim": 1580}, "ukd": 1450, "guncelleme": "2026-12"}
```
`fide`: FIDE kimlik numarası (ratings.fide.com/profile/… adresindeki sayı). Puan bilinmiyorsa `null`.
