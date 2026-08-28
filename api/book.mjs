export const config = { runtime: "edge" };

import { MAP, RELEASE_BASE } from "./_book-map.mjs";

/*  Kitobni GitHub Releases dan olib beradi.

    Manzil:  /api/book?f=<kitob yo'li>
    Masalan: /api/book?f=pdf%2F1%2F1-sinf-alifbe.pdf

    Nega so'rov satri (?f=), papka ko'rinishidagi yo'l emas?
      Bitta oddiy fayl — dinamik marshrut (catch-all) qoidalariga
      bog'liq emas, shuning uchun har qanday sozlamada ishlaydi.
      Eski /api/book/<yo'l> ko'rinishi ham saqlanib qolgan.

    ?dl=1  -> to'liq faylni yuklab olish: GitHub ga yo'naltiramiz,
              shunda 100 MB lik fayl Vercel dan o'tmaydi.
    range  -> pdf.js sahifalarni bo'lak-bo'lak so'raydi, shuni uzatamiz.  */

export async function serveBook(key, opts) {
    const asset = MAP[key];
    if (!asset) {
        return new Response("Kitob topilmadi: " + key, {
            status: 404,
            headers: { "content-type": "text/plain; charset=utf-8", "x-book-proxy": "1" },
        });
    }

    const target = RELEASE_BASE + encodeURIComponent(asset);

    if (opts.dl) {
        return new Response(null, {
            status: 302,
            headers: { location: target, "x-book-proxy": "1" },
        });
    }

    let upstream;
    try {
        upstream = await fetch(target, {
            headers: opts.range ? { range: opts.range } : {},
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

export default async function handler(req) {
    const url = new URL(req.url);

    let key = url.searchParams.get("f");
    if (!key) {
        return new Response("Kitob yo'li ko'rsatilmagan (?f=...)", {
            status: 400,
            headers: { "content-type": "text/plain; charset=utf-8", "x-book-proxy": "1" },
        });
    }

    return serveBook(key, {
        dl: url.searchParams.get("dl") === "1",
        range: req.headers.get("range"),
    });
}
