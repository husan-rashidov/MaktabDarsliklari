"""
pdf-map.json dan api/_book-map.mjs ni qayta yaratadi.

    python tools/gen-book-map.py

Yangi kitob qo'shilganda: avval pdf-map.json ni yangilang,
keyin shu skriptni ishga tushiring, so'ng upload-releases.py.
"""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RELEASE_BASE = "https://github.com/husan-rashidov/MaktabDarsliklari/releases/download/books-v1/"
NL = chr(10)

def main():
    os.chdir(ROOT)
    m = json.load(open("pdf-map.json", encoding="utf-8"))
    lines = [
        "// AVTOMATIK YARATILGAN - qo'lda tahrirlamang.",
        "// Yangilash: python tools/gen-book-map.py",
        "",
        "export const RELEASE_BASE = %s;" % json.dumps(RELEASE_BASE),
        "",
        "export const MAP = {",
    ]
    for k, v in m.items():
        lines.append("  %s: %s," % (json.dumps(k, ensure_ascii=False),
                                    json.dumps(v, ensure_ascii=False)))
    lines.append("};")
    out = os.path.join("api", "_book-map.mjs")
    open(out, "w", encoding="utf-8", newline=NL).write(NL.join(lines) + NL)
    print(out, "-", len(m), "yozuv")

if __name__ == "__main__":
    main()
