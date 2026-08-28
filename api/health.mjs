export const config = { runtime: "edge" };

import { MAP, RELEASE_BASE } from "./_book-map.mjs";

/*  Tekshiruv nuqtasi: /api/health
    Sayt ishlamay qolsa, birinchi shu manzilni oching.
    Javob JSON: funksiya ishlayaptimi, xarita to'lami, GitHub javob berayaptimi.  */

export default async function handler() {
    const keys = Object.keys(MAP);
    const sampleKey = "pdf/1/1-sinf-alifbe.pdf" in MAP ? "pdf/1/1-sinf-alifbe.pdf" : keys[0];

    const out = {
        ok: true,
        runtime: "edge",
        books: keys.length,
        releaseBase: RELEASE_BASE,
        sample: { key: sampleKey, asset: MAP[sampleKey] },
    };

    try {
        const r = await fetch(RELEASE_BASE + encodeURIComponent(MAP[sampleKey]), {
            headers: { range: "bytes=0-15" },
            redirect: "follow",
        });
        const head = new Uint8Array(await r.arrayBuffer());
        out.sample.status = r.status;
        out.sample.contentRange = r.headers.get("content-range");
        out.sample.magic = new TextDecoder().decode(head.slice(0, 5));
        out.sample.pdf = out.sample.magic === "%PDF-";
    } catch (e) {
        out.ok = false;
        out.sample.error = String((e && e.message) || e);
    }

    return new Response(JSON.stringify(out, null, 2), {
        status: out.ok ? 200 : 502,
        headers: {
            "content-type": "application/json; charset=utf-8",
            "cache-control": "no-store",
            "x-book-proxy": "1",
        },
    });
}
