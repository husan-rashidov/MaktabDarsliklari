"""
Release dagi kitoblarni tekshiradi: xaritadagi har bir asset
haqiqatan bor va ochiladimi.

    python tools/verify-release.py
"""
import json, os, subprocess, sys, urllib.request

REPO = "husan-rashidov/MaktabDarsliklari"
TAG  = "books-v1"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def sh(args):
    r = subprocess.run(args, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        raise RuntimeError((r.stderr or r.stdout).strip())
    return r.stdout

def main():
    os.chdir(ROOT)
    mapping = json.load(open("pdf-map.json", encoding="utf-8"))
    rid = sh(["gh", "api", "repos/%s/releases/tags/%s" % (REPO, TAG), "--jq", ".id"]).strip()

    sizes = {}
    page = 1
    while True:
        out = sh(["gh", "api",
                  "repos/%s/releases/%s/assets?per_page=100&page=%d" % (REPO, rid, page),
                  "--jq", ".[] | .name + \"|\" + (.size|tostring)"]).strip()
        rows = [r for r in out.splitlines() if r]
        if not rows:
            break
        for r in rows:
            n, s = r.rsplit("|", 1)
            sizes[n] = int(s)
        page += 1

    print("release da:", len(sizes), "asset")

    missing, wrong = [], []
    for path, asset in mapping.items():
        if asset not in sizes:
            missing.append((path, asset))
        elif os.path.isfile(path) and os.path.getsize(path) != sizes[asset]:
            wrong.append((asset, os.path.getsize(path), sizes[asset]))

    if missing:
        print()
        print(len(missing), "ta asset YO'Q:")
        for p, a in missing[:20]:
            print("   ", a, " <- ", p)
    if wrong:
        print()
        print(len(wrong), "ta asset hajmi mos emas:")
        for a, l, r in wrong[:20]:
            print("   ", a, "lokal", l, "release", r)

    # Bitta faylni haqiqatan o'qib ko'ramiz
    first = next(iter(mapping.values()))
    url = "https://github.com/%s/releases/download/%s/%s" % (REPO, TAG, first)
    req = urllib.request.Request(url, headers={"Range": "bytes=0-7"})
    with urllib.request.urlopen(req, timeout=30) as r:
        head = r.read(8)
    print()
    print("namuna o'qish:", first, "->", head[:5])
    if head[:5] != b"%PDF-":
        print("OGOHLANTIRISH: PDF sarlavhasi kutilganidek emas")
        sys.exit(1)

    if missing or wrong:
        sys.exit(1)
    print()
    print("HAMMASI JOYIDA -", len(mapping), "ta kitob release da.")

if __name__ == "__main__":
    main()
