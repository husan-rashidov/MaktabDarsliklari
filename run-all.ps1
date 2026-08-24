# Barcha sinflarni 4 parallel ish (job) bilan yuklab, so'ng books.json ga birlashtiradi.
$root = $PSScriptRoot
$dl   = Join-Path $root "download-books.ps1"

$groups = @()
$groups += ,@(1,2,3)
$groups += ,@(4,5,6)
$groups += ,@(7,8)
$groups += ,@(9,10,11)

Write-Host "Ishlar boshlandi: $($groups.Count) ta guruh"
$jobs = foreach ($g in $groups) {
    Start-Job -ScriptBlock { param($dl, $cls) & $dl -Classes $cls } -ArgumentList $dl, $g
}

$jobs | Wait-Job | Out-Null
$jobs | Receive-Job
$jobs | Remove-Job -Force -ErrorAction SilentlyContinue

Write-Host "==== Yuklash tugadi, birlashtirilmoqda ===="
& (Join-Path $root "merge-books.ps1")
Write-Host "HAMMASI TAYYOR"
