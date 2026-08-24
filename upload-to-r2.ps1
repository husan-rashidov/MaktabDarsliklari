<#
    PDF larni Cloudflare R2 ga yuklaydi.

    Kalitlar .env fayldan avtomatik o'qiladi (.env git ga kirmaydi).

    ISHGA TUSHIRISH (loyiha papkasida, PowerShell):
        ./upload-to-r2.ps1

    3.66 GB - internet tezligiga qarab 20-60 daqiqa.
    Uzilib qolsa qaytadan ishga tushiring: sync faqat yetishmaganini yuboradi.
#>

$ErrorActionPreference = "Stop"

# ---- .env ni o'qish ----
if (Test-Path "./.env") {
    Get-Content "./.env" | ForEach-Object {
        if ($_ -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$') {
            Set-Item -Path ("env:" + $matches[1]) -Value $matches[2].Trim()
        }
    }
}

foreach ($v in @("R2_ACCOUNT_ID","R2_ACCESS_KEY","R2_SECRET_KEY","R2_BUCKET")) {
    if (-not (Get-Item ("env:" + $v) -ErrorAction SilentlyContinue)) {
        Write-Host ("XATO: " + $v + " topilmadi (.env ni tekshiring).") -ForegroundColor Red
        exit 1
    }
}

$endpoint = "https://" + $env:R2_ACCOUNT_ID + ".r2.cloudflarestorage.com"
$bucket   = "s3://" + $env:R2_BUCKET

$env:AWS_ACCESS_KEY_ID     = $env:R2_ACCESS_KEY
$env:AWS_SECRET_ACCESS_KEY = $env:R2_SECRET_KEY
$env:AWS_DEFAULT_REGION    = "auto"
# aws-cli v2 checksum sarlavhalari R2 bilan to'qnashmasligi uchun
$env:AWS_REQUEST_CHECKSUM_CALCULATION = "when_required"
$env:AWS_RESPONSE_CHECKSUM_VALIDATION = "when_required"

$common = @(
    "--endpoint-url", $endpoint,
    "--content-type", "application/pdf",
    "--cache-control", "public, max-age=31536000, immutable",
    "--only-show-errors"
)

Write-Host ""
Write-Host ("Endpoint : " + $endpoint)
Write-Host ("Bucket   : " + $bucket)
Write-Host ""

Write-Host "[1/3] Maktab darsliklari (pdf/)..." -ForegroundColor Cyan
aws s3 sync "./pdf" ($bucket + "/pdf") @common --exclude "*" --include "*.pdf"
if ($LASTEXITCODE -ne 0) { Write-Host "pdf/ yuklashda xato" -ForegroundColor Red; exit 1 }

Write-Host "[2/3] Qo'shimcha kitoblar (newbook/)..." -ForegroundColor Cyan
aws s3 sync "./newbook" ($bucket + "/newbook") @common --exclude "*" --include "*.pdf"
if ($LASTEXITCODE -ne 0) { Write-Host "newbook/ yuklashda xato" -ForegroundColor Red; exit 1 }

Write-Host "[3/3] Ildizdagi kitoblar..." -ForegroundColor Cyan
# "*/*" chiqarib tashlanadi - faqat ildizdagi fayllar ketadi
aws s3 sync "." $bucket @common --exclude "*" --include "*.pdf" --exclude "*/*"
if ($LASTEXITCODE -ne 0) { Write-Host "ildiz fayllarni yuklashda xato" -ForegroundColor Red; exit 1 }

Write-Host ""
Write-Host "TAYYOR." -ForegroundColor Green
Write-Host "Endi config.js dagi PDF_BASE ni bucket ning public URL iga o'zgartiring:"
Write-Host '  window.PDF_BASE = "https://pub-XXXXXXXX.r2.dev/";' -ForegroundColor Yellow
