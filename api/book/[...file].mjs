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
            headers: { "content-type": "text/plain; charset=utf-8" },
        });
    }

    const target = RELEASE_BASE + encodeURIComponent(asset);

    // Yuklab olish — to'g'ridan-to'g'ri GitHub ga
    if (url.searchParams.get("dl") === "1") {
        return Response.redirect(target, 302);
    }

    const range = req.headers.get("range");
    const upstream = await fetch(target, {
        headers: range ? { range } : {},
        redirect: "follow",
    });

    if (!upstream.ok && upstream.status !== 206) {
        return new Response("Manbadan olib bo'lmadi (" + upstream.status + ")", {
            status: 502,
            headers: { "content-type": "text/plain; charset=utf-8" },
        });
    }

    const headers = new Headers();
    headers.set("content-type", "application/pdf");
    headers.set("accept-ranges", "bytes");
    // Brauzerda ochilsin, majburiy yuklab olinmasin
    headers.set("content-disposition", "inline");
    headers.set("cache-control", "public, max-age=31536000, immutable");

    for (const h of ["content-length", "content-range", "etag", "last-modified"]) {
        const v = upstream.headers.get(h);
        if (v) headers.set(h, v);
    }

    return new Response(upstream.body, { status: upstream.status, headers });
}
