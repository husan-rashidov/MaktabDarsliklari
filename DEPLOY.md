# Deploy qo'llanmasi - MaktabDarsliklari

Sayt sof statik: HTML + CSS + JS, build yo'q.
Kitoblar (PDF) repo ichida **emas** - ular GitHub Releases da turadi.

---

## Qanday ishlaydi

```
brauzer  ->  /api/book?f=<kitob yo'li>   ->  GitHub Releases
             (Vercel Edge funksiyasi)        (books-v1 tegi)
```

Nega proxy kerak: GitHub release fayllarini `Access-Control-Allow-Origin`
sarlavhasisiz beradi, ustiga `Content-Disposition: attachment` qo'yadi.
Ya'ni brauzer ularni sayt ichida o'qiy olmaydi - CORS to'sadi, fayl esa
majburiy yuklab olinadi. Proxy ularni **sayt bilan bir xil domendan**
uzatadi, shuning uchun CORS umuman kerak bo'lmaydi.

### Uchta manzil

| Manzil | Vazifasi |
|---|---|
| `/api/book?f=<yo'l>` | **Asosiy.** Kitobni o'qish. Oddiy fayl - dinamik marshrut sozlamalariga bog'liq emas |
| `/api/book/<yo'l>` | **Zaxira.** Xuddi shu ish, catch-all marshrut orqali. Birinchisi ishlamasa `config.js` o'zi shunga o'tadi |
| `/api/health` | **Tekshiruv.** JSON qaytaradi: funksiya ishlayaptimi, nechta kitob bor, GitHub javob beryaptimi |

Yuklab olishda manzilga `&dl=1` qo'shiladi - u holda 302 bilan to'g'ridan-to'g'ri
GitHub ga yo'naltiriladi, to'liq fayl Vercel dan o'tmaydi.

`config.js` dagi `PDF_OPTS` pdf.js ni range so'rovlariga majbur qiladi
(`disableStream`, `disableAutoFetch`, 256 KB bo'laklar). Bu muhim: Vercel
funksiyasi javobining hajmi cheklangan.

**Kesh haqida.** Proxy javoblari `Cache-Control: private` bilan qaytadi -
ya'ni ularni faqat brauzer keshlaydi, Vercel CDN emas. Sababi: javob
`Range` sarlavhasiga bog'liq, CDN esa uni kalitga qo'shmaydi. `public`
qilib qo'yilsa, bir marta keshlangan 100 baytlik bo'lak keyin hamma
so'rovga qaytariladi va pdf.js "Invalid PDF structure" deydi.

### Release dagi nomlar

Kitoblar bitta release da (`books-v1`), lekin nomlari guruhlangan:

| Guruh | Nom ko'rinishi | Soni |
|---|---|---|
| Darsliklar | `darslik-01-sinf-alifbe.pdf` ... `darslik-11-sinf-...` | 201 |
| Kutubxona | `kutubxona-Otgan-kunlar.pdf`, `kutubxona-GRADE-1-SB.pdf` | 68 |

Shuning uchun release sahifasida darsliklar sinfma-sinf, kutubxona kitoblari
esa alohida joylashadi. GitHub asset nomida bo'sh joy va apostrofga ruxsat
bermaydi (ularni nuqtaga aylantiradi), shuning uchun defis ishlatilgan.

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

Lokal nusxa (7.7 GB) o'chirilgan. Ishlash kerak bo'lsa avval `git clone` qiling -
PDF lar clone ga tushmaydi, sayt ularni Release dan oladi.

---

## Fayllar

| Fayl | Vazifasi |
|---|---|
| `config.js` | Kitob manzilini yasaydi, zaxira ko'rinishga o'tadi, pdf.js sozlamalari |
| `api/book.mjs` | Asosiy proxy - `/api/book?f=...` (Vercel Edge funksiyasi) |
| `api/book/[...file].mjs` | Zaxira proxy - `/api/book/...` |
| `api/health.mjs` | Tekshiruv nuqtasi - `/api/health` |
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

Birinchi navbatda shu manzilni oching:

    https://<sayt>/api/health

Kutilgan javob:

```json
{ "ok": true, "books": 269, "sample": { "status": 206, "pdf": true } }
```

| Nima ko'rinsa | Ma'nosi | Nima qilish |
|---|---|---|
| JSON, `"ok": true` | Hammasi joyida | Muammo frontendda - konsolga qarang |
| `404 NOT_FOUND` (Vercel sahifasi) | Funksiya umuman qurilmagan | Vercel da Framework Preset **Other**, Root Directory **bo'sh**, Build Command **bo'sh** ekanini tekshiring |
| `"ok": false` | Funksiya ishlayapti, GitHub javob bermayapti | `python tools/verify-release.py` |
| `500` | Funksiya ichida xato | Vercel -> Deployment -> Functions -> Logs |

Keyin bitta kitobni tekshiring:

    https://<sayt>/api/book?f=pdf%2F1%2F1-sinf-alifbe.pdf

- **404 "Kitob topilmadi"** -> `api/_book-map.mjs` eskirgan, `python tools/gen-book-map.py`
- **502** -> release da o'sha asset yo'q, `python tools/verify-release.py`
- **PDF ochiladi** -> proxy joyida

Nihoyat saytda: `1sinf.html` da bitta darslikni, `qoshimcha.html` da bitta
kitobni oching - sahifalar chizilishi va "Yuklab olish" GitHub ga olib borishi kerak.

---

## Yangi kitob qo'shish

1. PDF ni joyiga qo'ying (`pdf/<sinf>/` yoki `newbook/` yoki ildizga)
2. Ro'yxatga yozing: `books.json` (darslik) yoki `qoshimcha.html` (boshqa kitob)
3. `pdf-map.json` ga yangi yozuv qo'shing. Asset nomi guruhga mos bo'lsin:
   - darslik: `"pdf/5/5-sinf-tarix.pdf": "darslik-05-sinf-tarix.pdf"`
   - kutubxona: `"Yangi kitob.pdf": "kutubxona-Yangi-kitob.pdf"`

   Nomda faqat `A-Z a-z 0-9 . -` ishlatilsin - GitHub qolganini o'zgartirib yuboradi.
4. `python tools/gen-book-map.py`
5. `python tools/upload-releases.py`
6. `git add . && git commit && git push` - Vercel o'zi qayta deploy qiladi

---

## Lokalda ishlatish

`config.js` dagi `BOOK_MODES` ga `function (f) { return "./" + f; }` ni birinchi
qilib qo'ying - PDF lar loyiha papkasidan o'qiladi.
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
3. `config.js` dagi `BOOK_MODES` ni R2 manziliga qarating
4. `api/` papkasi endi kerak emas (o'chirsangiz ham bo'ladi)

R2 da 10 GB bepul va chiqish trafigi bepul, lekin yoqish uchun karta biriktirish so'raladi.

---

## Keyingi yaxshilashlar

- Kitob muqovalari 2-3 MB lik PNG - WebP ga o'tkazilsa repo ~108 MB dan ~15 MB ga tushadi
- `qoshimcha.html` dagi kitoblar ro'yxatini `books.json` kabi alohida JSON ga chiqarish
