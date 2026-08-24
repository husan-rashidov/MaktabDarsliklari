/* ============================================================
   Kitoblar (PDF) qayerdan o'qiladi.

   Productionda: "/api/book/"
     Kitoblar GitHub Releases da turadi. GitHub CORS sarlavhasini
     yubormaydi, shuning uchun brauzer ularni to'g'ridan-to'g'ri
     o'qiy olmaydi. api/book/ funksiyasi ularni sayt bilan bir xil
     domendan uzatadi.

   Lokalda (fayllar papkada bo'lsa): "./"
     Oddiy ochish yetmaydi, kichik server kerak:
        python -m http.server 8000
   ============================================================ */
window.PDF_BASE = "/api/book/";

/* Yuklab olish havolasi. Proxy orqali ketmaydi — to'g'ridan-to'g'ri
   GitHub ga yo'naltiriladi, shunda to'liq fayl Vercel dan o'tmaydi. */
window.pdfDownloadUrl = function (url) {
    return url.indexOf("/api/book/") === 0 ? url + "?dl=1" : url;
};

/* pdf.js sozlamalari: kitobni butunlay emas, sahifa kerak bo'lganda
   bo'lak-bo'lak so'rasin. Bu proxy javoblarini kichik ushlab turadi. */
window.PDF_OPTS = {
    disableStream: true,
    disableAutoFetch: true,
    rangeChunkSize: 262144
};
