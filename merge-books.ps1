# Har sinfning pdf/<n>/_list.json fayllarini bitta books.json ga birlashtiradi
$root = $PSScriptRoot
$manifest = [ordered]@{}
for ($cls = 1; $cls -le 11; $cls++) {
    $lf = Join-Path $root "pdf\$cls\_list.json"
    if (Test-Path $lf) {
        $raw = Get-Content $lf -Raw -Encoding utf8
        $arr = $raw | ConvertFrom-Json
        if ($null -eq $arr) { $arr = @() }
        $manifest["$cls"] = @($arr)
        Write-Host "$cls-sinf: $(@($arr).Count) ta"
    }
}
$manifest | ConvertTo-Json -Depth 6 | Out-File (Join-Path $root "books.json") -Encoding utf8
Write-Host "TAYYOR -> books.json"
