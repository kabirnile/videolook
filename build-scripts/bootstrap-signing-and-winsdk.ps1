. "E:\VideoLook-Build\scripts\env.ps1"
$ErrorActionPreference = "Stop"

$certDir = "E:\VideoLook-Build\cert"
$pfxPath = Join-Path $certDir "deducia-videolook.pfx"
$cerPath = Join-Path $certDir "deducia-videolook.cer"
$pfxPass = "VideoLookDeducia2026!"
$subject = "CN=Deducia Inc., O=Deducia Inc., L=Aligarh, S=Uttar Pradesh, C=IN"

if (-not (Test-Path $pfxPath) -or -not (Test-Path $cerPath)) {
  Write-Host "Generating 5-year Code Signing Certificate for $subject..."
  $cert = New-SelfSignedCertificate `
    -Type CodeSigningCert `
    -Subject $subject `
    -FriendlyName "Deducia Inc. VideoLook Code Signing" `
    -KeyUsage DigitalSignature `
    -KeyExportPolicy Exportable `
    -HashAlgorithm SHA256 `
    -NotAfter (Get-Date).AddYears(5) `
    -CertStoreLocation "Cert:\CurrentUser\My"
  $secPwd = ConvertTo-SecureString -String $pfxPass -Force -AsPlainText
  Export-PfxCertificate -Cert $cert -FilePath $pfxPath -Password $secPwd | Out-Null
  Export-Certificate -Cert $cert -FilePath $cerPath | Out-Null
  Import-Certificate -FilePath $cerPath -CertStoreLocation "Cert:\CurrentUser\TrustedPeople" | Out-Null
  Import-Certificate -FilePath $cerPath -CertStoreLocation "Cert:\CurrentUser\TrustedPublisher" | Out-Null
  Write-Host "Certificate exported & trusted: thumbprint=$($cert.Thumbprint)"
} else {
  Write-Host "Reusing existing certificate at $pfxPath"
  Import-Certificate -FilePath $cerPath -CertStoreLocation "Cert:\CurrentUser\TrustedPeople" -ErrorAction SilentlyContinue | Out-Null
  Import-Certificate -FilePath $cerPath -CertStoreLocation "Cert:\CurrentUser\TrustedPublisher" -ErrorAction SilentlyContinue | Out-Null
}

Copy-Item $cerPath "E:\VideoLook-Build\dist\deducia-videolook.cer" -Force
@'
# Run as Administrator (or CurrentUser) to trust the Deducia Inc. VideoLook certificate before installing .msix
$cer = Join-Path $PSScriptRoot "deducia-videolook.cer"
if (-not (Test-Path $cer)) { throw "Certificate not found: $cer" }
Import-Certificate -FilePath $cer -CertStoreLocation "Cert:\CurrentUser\Root" | Out-Null
Import-Certificate -FilePath $cer -CertStoreLocation "Cert:\CurrentUser\TrustedPeople" | Out-Null
Write-Host "Installed Deducia Inc. VideoLook certificate into CurrentUser\Root and CurrentUser\TrustedPeople."
'@ | Set-Content -Path "E:\VideoLook-Build\dist\Install-Deducia-Certificate.ps1" -Encoding UTF8

# Locate or fetch Windows SDK BuildTools (makeappx.exe + signtool.exe) into E:\VideoLook-Build\.tools\winsdk
$winSdkRoot = "E:\VideoLook-Build\.tools\winsdk"
$makeappx = Get-ChildItem -Path $winSdkRoot -Recurse -Filter "makeappx.exe" -ErrorAction SilentlyContinue | Where-Object { $_.FullName -match "\\x64\\" } | Select-Object -First 1
$signtool = Get-ChildItem -Path $winSdkRoot -Recurse -Filter "signtool.exe" -ErrorAction SilentlyContinue | Where-Object { $_.FullName -match "\\x64\\" } | Select-Object -First 1

if (-not $makeappx -or -not $signtool) {
  Write-Host "Downloading Microsoft.Windows.SDK.BuildTools into $winSdkRoot (E:\ only)..."
  New-Item -ItemType Directory -Force -Path $winSdkRoot | Out-Null
  $nupkg = Join-Path $winSdkRoot "winsdk-buildtools.zip"
  $ProgressPreference = 'SilentlyContinue'
  Invoke-WebRequest -Uri "https://www.nuget.org/api/v2/package/Microsoft.Windows.SDK.BuildTools" -OutFile $nupkg -UseBasicParsing
  Expand-Archive -Path $nupkg -DestinationPath $winSdkRoot -Force
  Remove-Item $nupkg -Force
  $makeappx = Get-ChildItem -Path $winSdkRoot -Recurse -Filter "makeappx.exe" | Where-Object { $_.FullName -match "\\x64\\" } | Select-Object -First 1
  $signtool = Get-ChildItem -Path $winSdkRoot -Recurse -Filter "signtool.exe" | Where-Object { $_.FullName -match "\\x64\\" } | Select-Object -First 1
}

if (-not $makeappx -or -not $signtool) {
  throw "Failed to locate makeappx.exe or signtool.exe under $winSdkRoot"
}

$sdkBin = $makeappx.DirectoryName
Write-Host "Found makeappx: $($makeappx.FullName)"
Write-Host "Found signtool: $($signtool.FullName)"

# Persist sdkBin into env.ps1 if not already present
$envFile = "E:\VideoLook-Build\scripts\env.ps1"
$envTxt = Get-Content $envFile -Raw
if ($envTxt -notmatch [regex]::Escape($sdkBin)) {
  Add-Content -Path $envFile -Value "`$env:PATH = `"$sdkBin;`" + `$env:PATH"
  Write-Host "Added $sdkBin to env.ps1 PATH"
}
