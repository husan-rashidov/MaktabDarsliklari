"""
PDF larni GitHub Release ga yuklaydi.

    python tools/upload-releases.py

- Asset nomlari pdf-map.json dan olinadi (fayl nusxalanmaydi).
- Allaqachon yuklanganlari o'tkazib yuboriladi, ya'ni uzilsa
  qaytadan ishga tushirsangiz bo'ladi.
"""
import json, os, subprocess, sys, time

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
    token = sh(["gh", "auth", "token"]).strip()
    rid = sh(["gh", "api", f"repos/{REPO}/releases/tags/{TAG}", "--jq", ".id"]).strip()
    mapping = json.load(open("pdf-map.json", encoding="utf-8"))

    have = set()
    page = 1
    while True:
        out = sh(["gh", "api", f"repos/{REPO}/releases/{rid}/assets?per_page=100&page={page}",
                  "--jq", ".[].name"]).strip()
        names = [n for n in out.splitlines() if n]
        if not names:
            break
        have.update(names)
        page += 1

    todo = [(p, a) for p, a in mapping.items() if a not in have and os.path.isfile(p)]
    done_bytes = 0
    total_bytes = sum(os.path.getsize(p) for p, _ in todo)

    print(f"release id : {rid}")
    print(f"allaqachon : {len(have)}")
    print(f"yuklanadi  : {len(todo)} ta, {total_bytes/1024**3:.2f} GB")
    sys.stdout.flush()

    if not todo:
        print("Hammasi joyida — yuklanadigan fayl yo'q.")
        return

    started = time.time()
    failed = []
    for i, (path, asset) in enumerate(todo, 1):
        size = os.path.getsize(path)
        url = (f"https://uploads.github.com/repos/{REPO}/releases/{rid}/assets"
               f"?name={asset}")
        cmd = ["curl", "-sS", "-X", "POST",
               "-H", f"Authorization: Bearer {token}",
               "-H", "Content-Type: application/pdf",
               "-H", "X-GitHub-Api-Version: 2022-11-28",
               "--data-binary", "@" + path,
               "-w", "%{http_code}", "-o", os.devnull,
               url]
        try:
            code = subprocess.run(cmd, capture_output=True, text=True).stdout.strip()
        except Exception as e:
            code = "ERR " + str(e)
        done_bytes += size
        pct = 100 * done_bytes / total_bytes if total_bytes else 100
        el = time.time() - started
        speed = done_bytes / el / 1024**2 if el > 0 else 0
        ok = code in ("201", "200")
        if not ok:
            failed.append((asset, code))
        print(f"[{i}/{len(todo)}] {pct:5.1f}%  {speed:5.2f} MB/s  "
              f"{'OK ' if ok else 'XATO(' + str(code) + ')'}  {asset}")
        sys.stdout.flush()

    print()
    if failed:
        print(f"{len(failed)} ta fayl yuklanmadi:")
        for a, c in failed:
            print("   ", c, a)
        sys.exit(1)
    print(f"TAYYOR — {len(todo)} ta fayl, {time.time()-started:.0f} soniya.")

if __name__ == "__main__":
    main()
