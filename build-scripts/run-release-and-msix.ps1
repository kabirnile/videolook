. "E:\VideoLook-Build\scripts\env.ps1"
$ErrorActionPreference = "Stop"

$env:PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD = "1"
$env:PUPPETEER_SKIP_DOWNLOAD = "1"
$env:VIDEOLOOK_PFX_PATH = "E:\VideoLook-Build\cert\deducia-videolook.pfx"
$env:VIDEOLOOK_PFX_PASS = "VideoLookDeducia2026!"

Set-Location "E:\VideoLook-Build\src\apps\desktop"
Write-Host "=== Running VideoLook desktop release build (NSIS + win-unpacked) ==="
node scripts/release.mjs --platform=win --arch=x64
if ($LASTEXITCODE -ne 0) { throw "Desktop release build failed with $LASTEXITCODE" }

$relOut = "E:\VideoLook-Build\src\apps\desktop\.release\win-x64\out"
$unpackedSrc = Join-Path $relOut "win-unpacked"
$exeSrc = Get-ChildItem $relOut -Filter "VideoLook-Setup-*.exe" | Select-Object -First 1
if (-not $exeSrc) { throw "Missing NSIS installer in $relOut" }

$distDir = "E:\VideoLook-Build\dist"
$unpackedDst = Join-Path $distDir "win-unpacked"
$exeDst = Join-Path $distDir "VideoLook-Setup-1.0.0-x64.exe"

Write-Host "Copying win-unpacked and NSIS installer to $distDir..."
if (Test-Path $unpackedDst) { Remove-Item $unpackedDst -Recurse -Force }
Copy-Item $unpackedSrc $unpackedDst -Recurse -Force
Copy-Item $exeSrc.FullName $exeDst -Force

Write-Host "Signing VideoLook-Setup-1.0.0-x64.exe via signtool..."
& signtool sign /f $env:VIDEOLOOK_PFX_PATH /p $env:VIDEOLOOK_PFX_PASS /fd SHA256 /tr "http://timestamp.digicert.com" /td SHA256 $exeDst
if ($LASTEXITCODE -ne 0) { throw "signtool failed on $exeDst" }

Write-Host "=== Building and signing VideoLook-1.0.0-x64.msix ==="
node E:\VideoLook-Build\scripts\build-msix.mjs
if ($LASTEXITCODE -ne 0) { throw "MSIX build failed with $LASTEXITCODE" }

Write-Host "=== PHASE 6 COMPLETE ==="
Get-ChildItem $distDir -File | Select-Object Name,Length
