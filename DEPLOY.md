# Deploy qo'llanmasi - MaktabDarsliklari

Sayt sof statik: HTML + CSS + JS, build yo'q.
Kitoblar (PDF) repo ichida **emas** - ular GitHub Releases da turadi.

---

## Qanday ishlaydi

```
brauzer  ->  /api/book/<kitob yo'li>   ->  GitHub Releases
             (Vercel Edge funksiyasi)      (books-v1 tegi)
```

Nega proxy kerak: GitHub release fayllarini `Access-Control-Allow-Origin`
sarlavhasisiz beradi, ustiga `Content-Disposition: attachment` qo'yadi.
Ya'ni brauzer ularni sayt ichida o'qiy olmaydi - CORS to'sadi, fayl esa
majburiy yuklab olinadi. `api/book/` funksiyasi ularni **sayt bilan bir xil
domendan** uzatadi, shuning uchun CORS umuman kerak bo'lmaydi.

Ikki xil yo'l bor:

| Amal | Yo'l | Sabab |
|---|---|---|
| Kitobni o'qish | `/api/book/<yo'l>` | pdf.js sahifalarni bo'lak-bo'lak so'raydi (range), javoblar kichik |
| Yuklab olish | `/api/book/<yo'l>?dl=1` | 302 bilan to'g'ridan-to'g'ri GitHub ga - to'liq fayl Vercel dan o'tmaydi |

`config.js` dagi `PDF_OPTS` pdf.js ni faqat range so'rovlariga majbur qiladi
(`disableStream`, `disableAutoFetch`). Bu muhim: Vercel funksiyasi javobining
hajmi cheklangan, range bo'laklari esa 256 KB.

---

## Nega bunday qilindi

| | Oldin | Hozir |
|---|---|---|
| Loyiha | 7.5 GB | 3.9 GB (PDF lar lokalda qoldi) |
| `.git` | 3.6 GB | ~110 MB |
| Repo (GitHub) | push bo'lmasdi | ~108 MB |

Push ikki sababdan yiqilardi:

1. `newbook/999644817-Million-dollarlik-xatolar-1.pdf` - **107 MB**.
   GitHub 100 MB dan katta faylni umuman qabul qilmaydi.
2. 3.6 GB lik tarix HTTPS push limitidan (2 GB) oshib ketardi.

Eski git tarixi o'chirilmadi: `C:/Users/User/Downloads/creat-ESKI-GIT-BACKUP`.
Hammasi ishlaganiga ishonch hosil qilgach o'chirsangiz, 3.6 GB bo'shaydi.

---

## Fayllar

| Fayl | Vazifasi |
|---|---|
| `config.js` | `PDF_BASE`, yuklab olish havolasi, pdf.js sozlamalari |
| `api/book/[...file].mjs` | Proxy (Vercel Edge funksiyasi) |
| `api/_book-map.mjs` | "kitob yo'li -> release asset nomi" xaritasi (avtomatik yaratiladi) |
| `pdf-map.json` | O'sha xaritaning manbasi |
| `books.json` | 1-11 sinf darsliklari ro'yxati |
| `tools/gen-book-map.py` | `pdf-map.json` dan `api/_book-map.mjs` ni yaratadi |
| `tools/upload-releases.py` | PDF larni release ga yuklaydi (uzilsa qaytadan ishga tushsa bo'ladi) |
| `tools/verify-release.py` | Har bir kitob release da bor-yo'qligini tekshiradi |
| `tools/r2/` | Cloudflare R2 ga ko'chirish uchun skriptlar (zaxira variant) |
| `vercel.json` | Cache va xavfsizlik sarlavhalari |

---

## Vercel ga chiqarish

1. vercel.com -> **Add New** -> **Project** -> `husan-rashidov/MaktabDarsliklari`
2. Framework Preset: **Other**
3. Build Command va Output Directory: **bo'sh qoldiring**
4. **Deploy**

`api/` papkasi avtomatik funksiyaga aylanadi, alohida sozlash kerak emas.

### Deploy dan keyin tekshirish

- Bosh sahifa ochiladi
- `qoshimcha.html` da bitta kitobni oching - sahifalar chiqishi kerak
- "Yuklab olish" tugmasi GitHub ga olib borishi kerak
- Brauzer konsolida xato bo'lmasligi kerak

Kitob ochilmasa, birinchi navbatda shu manzilni to'g'ridan-to'g'ri oching:

    https://<sayt>/api/book/pdf/1/1-sinf-alifbe.pdf

- **404 "Kitob topilmadi"** -> `api/_book-map.mjs` eskirgan, `gen-book-map.py` ni ishga tushiring
- **502** -> release da o'sha asset yo'q, `verify-release.py` ni ishga tushiring
- **PDF ochiladi** -> muammo frontendda, konsolga qarang

---

## Yangi kitob qo'shish

1. PDF ni joyiga qo'ying (`pdf/<sinf>/` yoki `newbook/` yoki ildizga)
2. Ro'yxatga yozing: `books.json` (darslik) yoki `qoshimcha.html` (boshqa kitob)
3. `pdf-map.json` ga yangi yozuv qo'shing: `"yo'l/fayl.pdf": "yol_fayl.pdf"`
   (asset nomida faqat `A-Z a-z 0-9 . _ -` bo'lsin)
4. `python tools/gen-book-map.py`
5. `python tools/upload-releases.py`
6. `git add . && git commit && git push` - Vercel o'zi qayta deploy qiladi

---

## Lokalda ishlatish

`config.js` da `PDF_BASE` ni `"./"` qiling - PDF lar loyiha papkasidan o'qiladi.
Oddiy ochish yetmaydi (`fetch` `file://` da ishlamaydi):

    python -m http.server 8000

Proxy bilan birga sinash uchun `vercel dev` kerak.

---

## Cheklovlar va zaxira reja

GitHub Releases dasturiy artefaktlar uchun mo'ljallangan. Trafik ko'paysa
GitHub cheklashi mumkin, Vercel ning bepul tarifida ham oylik trafik limiti bor.

Shunday bo'lsa **Cloudflare R2** ga ko'chish oson - `tools/r2/` da skriptlar tayyor:

1. R2 ni yoqing, bucket yarating, public access va CORS ni sozlang (`tools/r2/r2-cors.json`)
2. `tools/r2/upload-to-r2.ps1`
3. `config.js` da: `window.PDF_BASE = "https://pub-XXXX.r2.dev/";`
4. `api/` papkasi endi kerak emas (o'chirsangiz ham bo'ladi)

R2 da 10 GB bepul va chiqish trafigi bepul, lekin yoqish uchun karta biriktirish so'raladi.

---

## Keyingi yaxshilashlar

- Kitob muqovalari 2-3 MB lik PNG - WebP ga o'tkazilsa repo ~108 MB dan ~15 MB ga tushadi
- `qoshimcha.html` dagi kitoblar ro'yxatini `books.json` kabi alohida JSON ga chiqarish
