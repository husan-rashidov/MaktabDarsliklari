# ============================================================
#  infoedu.uz dan maktab darsliklarini yuklab oluvchi skript
#  Ishlatish:
#     powershell -ExecutionPolicy Bypass -File download-books.ps1            (1-11 hammasi)
#     powershell -ExecutionPolicy Bypass -File download-books.ps1 -Classes 3,4
#  Natija: pdf/<sinf>/<slug>.pdf  va  pdf/<sinf>/_list.json
#  Keyin: merge-books.ps1  ->  books.json
# ============================================================
param([int[]]$Classes = (1..11))

$ErrorActionPreference = "Continue"
$root    = $PSScriptRoot
$pdfRoot = Join-Path $root "pdf"
$site    = "https://infoedu.uz"
$ua      = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0 Safari/537.36"

function Pretty($slug, $cls) {
    $s = $slug -replace "^$cls-sinf-", ""
    $s = $s -replace "-", " "
    if ($s.Length -gt 0) { $s = $s.Substring(0,1).ToUpper() + $s.Substring(1) }
    return $s
}

foreach ($cls in $Classes) {
    Write-Host "==== $cls-sinf ===="
    try {
        $html = (Invoke-WebRequest "$site/darsliklar/$cls" -UseBasicParsing -TimeoutSec 60 -UserAgent $ua).Content
    } catch {
        Write-Host "  INDEX XATO: $cls"; continue
    }

    $links = [regex]::Matches($html, "/darsliklar/$cls/[a-z0-9\-]+") |
             ForEach-Object { $_.Value } | Sort-Object -Unique

    $clsDir = Join-Path $pdfRoot $cls
    New-Item -ItemType Directory -Force -Path $clsDir | Out-Null
    $books = @()

    foreach ($lnk in $links) {
        $slug = ($lnk -split "/")[-1]
        $out  = Join-Path $clsDir "$slug.pdf"

        if ((Test-Path $out) -and ((Get-Item $out).Length -gt 10kb)) {
            $books += [ordered]@{ title = (Pretty $slug $cls); file = "pdf/$cls/$slug.pdf" }
            Write-Host "  SKIP $slug (bor)"
            continue
        }

        try {
            $bhtml = (Invoke-WebRequest "$site$lnk" -UseBasicParsing -TimeoutSec 60 -UserAgent $ua).Content
        } catch { Write-Host "  PAGE XATO: $slug"; continue }

        $m = [regex]::Match($bhtml, "https://api\.infoedu\.uz/wp-content/uploads/[0-9/]+/[^""'<> ]+\.pdf")
        if (-not $m.Success) { Write-Host "  PDF YO'Q: $slug"; continue }

        # "...-pdf.pdf" havolasi cheksiz yo'naltirishga tushadi — "-pdf" ni olib tashlaymiz
        $pdfUrl = $m.Value -replace "-pdf\.pdf$", ".pdf"

        try {
            Invoke-WebRequest $pdfUrl -OutFile $out -UseBasicParsing -TimeoutSec 300 -UserAgent $ua -MaximumRedirection 5
            $mb = [math]::Round((Get-Item $out).Length/1MB, 1)
            $books += [ordered]@{ title = (Pretty $slug $cls); file = "pdf/$cls/$slug.pdf" }
            Write-Host "  OK $slug ($mb MB)"
        } catch { Write-Host "  DL XATO: $slug" }
    }

    # shu sinf ro'yxatini saqlash (parallel ishlovchilar to'qnashmasligi uchun alohida fayl)
    $books | ConvertTo-Json -Depth 6 | Out-File (Join-Path $clsDir "_list.json") -Encoding utf8
    Write-Host "  $cls-sinf TAYYOR: $($books.Count) ta"
}
