<#
    Yuklashdan keyin tekshiradi: saytga kerak bo'lgan har bir PDF
    R2 da bormi va ochiladimi.

      $env:PDF_BASE = "https://pub-XXXXXXXX.r2.dev/"
      ./verify-r2.ps1
#>

$ErrorActionPreference = "Stop"

if (-not $env:PDF_BASE) {
    Write-Host "XATO: PDF_BASE o'rnatilmagan. Masalan:" -ForegroundColor Red
    Write-Host '  $env:PDF_BASE = "https://pub-XXXXXXXX.r2.dev/"'
    exit 1
}
if (-not (Test-Path "./pdf-manifest.txt")) {
    Write-Host "XATO: pdf-manifest.txt topilmadi." -ForegroundColor Red
    exit 1
}

$base  = $env:PDF_BASE.TrimEnd("/") + "/"
$files = Get-Content "./pdf-manifest.txt" -Encoding UTF8 | Where-Object { $_.Trim() }
$bad   = New-Object System.Collections.Generic.List[string]
$i     = 0

Write-Host "Tekshirilmoqda: $($files.Count) ta fayl" -ForegroundColor Cyan

foreach ($f in $files) {
    $i++
    $url = $base + (($f -split "/" | ForEach-Object { [uri]::EscapeDataString($_) }) -join "/")
    try {
        $r = Invoke-WebRequest -Uri $url -Method Head -TimeoutSec 30 -ErrorAction Stop
        if ($r.StatusCode -ne 200) { $bad.Add("$($r.StatusCode)  $f") }
    } catch {
        $bad.Add("XATO   $f")
    }
    if ($i % 25 -eq 0) { Write-Host "  $i / $($files.Count)" }
}

Write-Host ""
if ($bad.Count -eq 0) {
    Write-Host "HAMMASI JOYIDA — $($files.Count) ta PDF ochilmoqda." -ForegroundColor Green
} else {
    Write-Host "$($bad.Count) ta fayl ochilmadi:" -ForegroundColor Red
    $bad | ForEach-Object { Write-Host "   $_" }
    exit 1
}
