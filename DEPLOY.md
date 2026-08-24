# Deploy qo'llanmasi — MaktabDarsliklari

Sayt sof statik: HTML + CSS + JS, hech qanday build yo'q.
Kitoblar (PDF) repo ichida **emas** — ular Cloudflare R2 da turadi va
brauzer ularni to'g'ridan-to'g'ri o'sha yerdan o'qiydi.

---

## Nega shunday

| | Oldin | Hozir |
|---|---|---|
| Loyiha hajmi | 7.5 GB | 3.9 GB (PDF lar lokalda qoldi) |
| `.git` | 3.6 GB | 105 MB |
| Repo (GitHub) | push bo'lmasdi | 108 MB, 195 fayl |

Push ikki sababdan yiqilardi:

1. `newbook/999644817-Million-dollarlik-xatolar-1.pdf` — **107 MB**.
   GitHub 100 MB dan katta faylni umuman qabul qilmaydi.
2. 3.6 GB lik tarix HTTPS push limitidan (2 GB) oshib ketardi.

Eski git tarixi o'chirilmadi — `C:/Users/User/Downloads/creat-ESKI-GIT-BACKUP`
papkasida turibdi. Hammasi ishlaganiga ishonch hosil qilgach o'chirsangiz bo'ladi
(3.6 GB joy bo'shaydi).

---

## Fayllar

| Fayl | Vazifasi |
|---|---|
| `config.js` | `window.PDF_BASE` — PDF lar qayerdan o'qilishi. **Deploy da shu o'zgaradi.** |
| `books.json` | Maktab darsliklari ro'yxati (1–11 sinf), `1sinf.html` o'qiydi |
| `qoshimcha.html` | Qo'shimcha kitoblar ro'yxati kod ichida |
| `vercel.json` | Cache va xavfsizlik header lari |
| `upload-to-r2.ps1` | PDF larni R2 ga yuklaydi |
| `verify-r2.ps1` | Yuklashdan keyin har bir PDF ochilishini tekshiradi |
| `r2-cors.json` | R2 bucket uchun CORS qoidasi |
| `pdf-manifest.txt` | Saytga kerak bo'lgan 269 ta PDF ro'yxati (git ga kirmaydi) |
| `.env` | Cloudflare kalitlari — **git ga hech qachon kirmaydi** |

---

## 1-qadam. R2 ni yoqish

Cloudflare dashboard -> **R2 Object Storage** -> **Enable / Purchase R2**.

Bepul limit 10 GB, bizga 3.66 GB kerak. Lekin Cloudflare karta biriktirishni
so'raydi (bepul limitda pul yechilmaydi).

Keyin: **Create bucket** -> nomi `maktab-darsliklari`, joylashuv **APAC** yoki
**Automatic**.

## 2-qadam. Public access va CORS

Bucket -> **Settings**:

- **Public access** -> `Allow Access` yoqing. Sizga `https://pub-XXXXXXXX.r2.dev`
  ko'rinishidagi manzil beriladi — uni saqlab qo'ying.
- **CORS Policy** -> `r2-cors.json` ichidagi JSON ni joylashtiring.

CORS shart: kitob o'qish oynasi (pdf.js) PDF ni `fetch` bilan oladi, bu esa
cross-origin so'rov. CORS bo'lmasa kitoblar ochilmaydi.

Sayt o'z domeniga chiqqach `AllowedOrigins` ga o'sha domenni ham qo'shing.

## 3-qadam. PDF larni yuklash

Loyiha papkasida:

    ./upload-to-r2.ps1

Kalitlarni `.env` dan o'zi oladi. 3.66 GB — 20-60 daqiqa.
Uzilib qolsa qayta ishga tushiring, faqat yetishmagani yuboriladi.

> Agar kalitlar ishlamasa: R2 -> **Manage API Tokens** -> **Create API Token**
> -> *Object Read & Write*. U yerda **Access Key ID** va **Secret Access Key**
> ko'rsatiladi — `.env` dagi `R2_ACCESS_KEY` va `R2_SECRET_KEY` ni shularga
> almashtiring.

## 4-qadam. config.js ni yangilash

    window.PDF_BASE = "https://pub-XXXXXXXX.r2.dev/";

Oxiridagi `/` shart. Keyin:

    git add config.js
    git commit -m "PDF_BASE R2 ga qaratildi"
    git push

## 5-qadam. Tekshirish

    $env:PDF_BASE = "https://pub-XXXXXXXX.r2.dev/"
    ./verify-r2.ps1

269 ta PDF ning har biri ochilishini tekshiradi va ochilmaganini ro'yxat qilib beradi.

## 6-qadam. Vercel

1. vercel.com -> **Add New** -> **Project** -> `husan-rashidov/MaktabDarsliklari`
2. Framework Preset: **Other**
3. Build Command: bo'sh, Output Directory: bo'sh (sof statik sayt)
4. **Deploy**

Deploy dan keyin saytda bir nechta kitobni ochib ko'ring. Ochilmasa — brauzer
konsolida CORS xatosi bor-yo'qligini tekshiring (2-qadam).

---

## Lokalda ishlatish

`config.js` da `PDF_BASE` ni `"./"` qilsangiz, PDF lar loyiha papkasidan o'qiladi.
Oddiy ochish yetmaydi (`fetch` `file://` da ishlamaydi), shuning uchun:

    python -m http.server 8000

so'ng `http://localhost:8000` ga kiring.

---

## Keyingi yaxshilashlar (majburiy emas)

- Kitob muqovalari 2–3 MB lik PNG — WebP ga o'tkazilsa repo 108 MB dan ~15 MB ga tushadi.
- `qoshimcha.html` dagi kitoblar ro'yxatini ham `books.json` kabi alohida JSON ga chiqarish.
- R2 ga o'z domeningizni ulash (`kitob.example.uz`) — `pub-*.r2.dev` o'rniga.
