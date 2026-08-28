/* ============================================================
   Kitoblar (PDF) qayerdan o'qiladi.

   Kitoblar GitHub Releases da turadi. GitHub CORS sarlavhasini
   yubormaydi, shuning uchun brauzer ularni to'g'ridan-to'g'ri
   o'qiy olmaydi. /api/book funksiyasi ularni sayt bilan bir xil
   domendan uzatadi.

   Ikkita ko'rinish bor — biri ishlamasa ikkinchisiga o'tadi:
     1) /api/book?f=<yo'l>     (asosiy — oddiy fayl, hamma joyda ishlaydi)
     2) /api/book/<yo'l>       (zaxira — catch-all marshrut)

   Sayt ishlamay qolsa: /api/health manzilini oching.

   Lokalda sinash (PDF lar papkada bo'lsa):
        python -m http.server 8000
   ============================================================ */

/* Yo'lning har bir bo'lagini alohida kodlaymiz, "/" saqlanadi. */
function encPath(p) {
    return String(p).split("/").map(encodeURIComponent).join("/");
}

window.BOOK_MODES = [
    function (file) { return "/api/book?f=" + encodeURIComponent(file); },
    function (file) { return "/api/book/" + encPath(file); }
];

/* Qaysi ko'rinish ishlagani eslab qolinadi. */
window.BOOK_MODE = 0;

window.bookUrl = function (file) {
    return window.BOOK_MODES[window.BOOK_MODE](file);
};

/* Shu kitobning boshqa ko'rinishdagi manzili (zaxira urinish uchun). */
window.bookUrlNext = function (file) {
    const next = window.BOOK_MODE + 1;
    return next < window.BOOK_MODES.length ? window.BOOK_MODES[next](file) : null;
};

/* Yuklab olish havolasi. Proxy orqali ketmaydi — to'g'ridan-to'g'ri
   GitHub ga yo'naltiriladi, shunda to'liq fayl Vercel dan o'tmaydi. */
window.pdfDownloadUrl = function (url) {
    if (url.indexOf("/api/book") !== 0) return url;
    return url + (url.indexOf("?") >= 0 ? "&" : "?") + "dl=1";
};

/* pdf.js sozlamalari: kitobni butunlay emas, sahifa kerak bo'lganda
   bo'lak-bo'lak so'rasin. Bu proxy javoblarini kichik ushlab turadi. */
window.PDF_OPTS = {
    disableStream: true,
    disableAutoFetch: true,
    rangeChunkSize: 262144
};

/* Xatoni odam tushunadigan qilib aytamiz. */
window.bookError = function (e) {
    const s = e && (e.status || (e.details && e.details.status));
    if (s === 404) return "Kitob ro'yxatda topilmadi (404).";
    if (s === 502) return "Kitob omboriga ulanib bo'lmadi (502).";
    if (s) return "Server xatosi: " + s + ".";
    return (e && e.message) ? e.message : "Noma'lum xato.";
};
