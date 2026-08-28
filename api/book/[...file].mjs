export const config = { runtime: "edge" };

import { MAP, RELEASE_BASE } from "../_book-map.mjs";

const PREFIX = "/api/book/";

/*  Kitoblar GitHub Releases da turadi. GitHub CORS sarlavhasini yubormaydi,
    shuning uchun brauzer ularni to'g'ridan-to'g'ri o'qiy olmaydi.
    Bu funksiya ularni sayt bilan bir xil domendan uzatadi — CORS kerak emas.

    ?dl=1  -> to'liq faylni yuklab olish. Vercel dan o'tkazmaymiz,
              shunchaki GitHub ga yo'naltiramiz (trafik tejaladi).
    range  -> pdf.js sahifalarni bo'lak-bo'lak so'raydi, shuni uzatamiz.  */

export default async function handler(req) {
    const url = new URL(req.url);

    if (!url.pathname.startsWith(PREFIX)) {
        return new Response("Not found", { status: 404 });
    }

    let key;
    try {
        key = decodeURIComponent(url.pathname.slice(PREFIX.length));
    } catch {
        return new Response("Yaroqsiz manzil", { status: 400 });
    }

    const asset = MAP[key];
    if (!asset) {
        return new Response("Kitob topilmadi: " + key, {
            status: 404,
            headers: { "content-type": "text/plain; charset=utf-8", "x-book-proxy": "1" },
        });
    }

    const target = RELEASE_BASE + encodeURIComponent(asset);

    // Yuklab olish — to'g'ridan-to'g'ri GitHub ga
    if (url.searchParams.get("dl") === "1") {
        return new Response(null, {
            status: 302,
            headers: { location: target, "x-book-proxy": "1" },
        });
    }

    const range = req.headers.get("range");
    let upstream;
    try {
        upstream = await fetch(target, {
            headers: range ? { range } : {},
            redirect: "follow",
        });
    } catch (e) {
        return new Response("Manbaga ulanib bo'lmadi: " + (e && e.message), {
            status: 502,
            headers: { "content-type": "text/plain; charset=utf-8", "x-book-proxy": "1" },
        });
    }

    if (!upstream.ok && upstream.status !== 206) {
        return new Response("Manbadan olib bo'lmadi (" + upstream.status + ")", {
            status: 502,
            headers: { "content-type": "text/plain; charset=utf-8", "x-book-proxy": "1" },
        });
    }

    const headers = new Headers();
    headers.set("content-type", "application/pdf");
    headers.set("accept-ranges", "bytes");
    // Brauzerda ochilsin, majburiy yuklab olinmasin
    headers.set("content-disposition", "inline");
    /* Muhim: javob "range" ga bog'liq. Umumiy kesh (CDN) uni Range
       sarlavhasi bo'yicha ajratmaydi - bir marta 100 baytlik bo'lak
       keshlansa, keyin hamma so'rovga o'sha qaytadi va PDF buziladi.
       Shuning uchun "private": faqat brauzer keshlaydi, CDN emas. */
    headers.set("cache-control", "private, max-age=86400");
    headers.set("vary", "range");
    headers.set("x-book-proxy", "1");

    for (const h of ["content-length", "content-range", "etag", "last-modified"]) {
        const v = upstream.headers.get(h);
        if (v) headers.set(h, v);
    }

    return new Response(upstream.body, { status: upstream.status, headers });
}
