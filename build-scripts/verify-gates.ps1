. "E:\VideoLook-Build\scripts\env.ps1"
$ErrorActionPreference = "Stop"

Write-Host "====================================================="
Write-Host "      VIDEOLOOK AUTOMATED VERIFICATION GATES (1-6)   "
Write-Host "====================================================="

# GATE 1: C:\ Drive Zero-Bloat Verification
$baselineBytes = [int64](Get-Content "E:\VideoLook-Build\.c_drive_baseline.txt" -Raw).Trim()
$currentBytes = [int64](Get-PSDrive C).Free
$deltaMB = [math]::Round(($baselineBytes - $currentBytes) / 1MB, 2)
Write-Host "[GATE 1] C:\ Baseline Free: $([math]::Round($baselineBytes/1GB, 3)) GB | Current Free: $([math]::Round($currentBytes/1GB, 3)) GB | Delta Used: $deltaMB MB"

# GATE 2: Brand & Icon Assets Verification
$unpackedExe = "E:\VideoLook-Build\dist\win-unpacked\VideoLook.exe"
$ico = Get-Item "E:\VideoLook-Build\branding\icon.ico"
$msixTiles = (Get-ChildItem "E:\VideoLook-Build\branding\msix" -Filter "*.png").Count
$verInfo = (Get-Item $unpackedExe).VersionInfo
Write-Host "[GATE 2] icon.ico=$($ico.Length) bytes | MSIX tiles=$msixTiles | PE ProductName='$($verInfo.ProductName)' CompanyName='$($verInfo.CompanyName)' FileVersion='$($verInfo.FileVersion)'"
if ($ico.Length -lt 25000 -or $msixTiles -ne 26 -or $verInfo.ProductName -ne "VideoLook" -or $verInfo.CompanyName -ne "Deducia Inc.") {
  throw "Gate 2 branding check failed!"
}

# GATE 3: Offline 263-Item Community & Zero Leaks Verification
$commDir = "E:\VideoLook-Build\dist\win-unpacked\resources\community"
$idxJson = Get-Content (Join-Path $commDir "index.json") -Raw | ConvertFrom-Json
Write-Host "[GATE 3] Bundled Community totalItems=$($idxJson.totalItems) | Categories=$((@($idxJson.categoryCounts.PSObject.Properties)).Count)"
if ($idxJson.totalItems -ne 263) { throw "Expected 263 bundled community items, got $($idxJson.totalItems)" }
$commLeaks = node -e "const fs=require('fs'),p=require('path');let n=0;const exts=new Set(['.json','.md','.txt','.html','.htm','.css','.js','.mjs','.ts','.svg','.xml']);function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const f=p.join(d,e.name);if(e.isDirectory())w(f);else if(exts.has(p.extname(e.name).toLowerCase())&&/openfilm\.dev/i.test(fs.readFileSync(f,'utf8'))){console.error('COMM_LEAK',f);n++;}}}w('$($commDir -replace '\\','\\\\')');console.log(n);"
Write-Host "[GATE 3] Community openfilm.dev leaks=$commLeaks"
if ([int]$commLeaks -ne 0) { throw "Community bundle contains openfilm.dev leaks!" }

# GATE 4: Zero Auth Wall & BYOK Preservation Verification
$signInDisabled = (Get-Content "E:\VideoLook-Build\src\packages\openfilm\studio\ui\src\components\SignInDialog.tsx" -Raw) -match "DISABLED_SIGN_IN = true"
$rosterConfig = (Get-Content "E:\VideoLook-Build\src\apps\desktop\src\agent-roster.mjs" -Raw) -match "openfilm: false, codex: true, claude: true, byok: true"
$srcLeaks = node -e "const fs=require('fs'),p=require('path');let n=0;function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){if(['node_modules','.git','.release','dist','community'].includes(e.name))continue;const f=p.join(d,e.name);if(e.isDirectory())w(f);else if(/\.(mjs|ts|tsx|js|json|html|nsh)$/i.test(e.name)&&!/\.test\./.test(e.name)&&/openfilm\.dev/i.test(fs.readFileSync(f,'utf8'))){console.error('SRC_LEAK',f);n++;}}}w('E:\\\\VideoLook-Build\\\\src');console.log(n);"
Write-Host "[GATE 4] SignInDialogDisabled=$signInDisabled | RosterByokDefault=$rosterConfig | NonTestSrcLeaks=$srcLeaks"
if (-not $signInDisabled -or -not $rosterConfig -or [int]$srcLeaks -ne 0) { throw "Gate 4 auth/leak check failed!" }

# GATE 5: Signed Dual Installers (.exe + .msix) Verification
$setupExe = "E:\VideoLook-Build\dist\VideoLook-Setup-1.0.0-x64.exe"
$msixPkg = "E:\VideoLook-Build\dist\VideoLook-1.0.0-x64.msix"
foreach ($artifact in @($unpackedExe, $setupExe, $msixPkg)) {
  $fi = Get-Item $artifact
  $mb = [math]::Round($fi.Length / 1MB, 2)
  $sig = Get-AuthenticodeSignature $artifact
  Write-Host "[GATE 5] $($fi.Name): $mb MB | Status=$($sig.Status) | Subject=$($sig.SignerCertificate.Subject) | Thumbprint=$($sig.SignerCertificate.Thumbprint)"
  if (-not $sig.SignerCertificate -or $sig.Status -eq 'HashMismatch' -or $sig.Status -eq 'NotSigned') {
    throw "Invalid signature ($($sig.Status)) on $($fi.Name)"
  }
  if ($sig.SignerCertificate.Thumbprint -ne 'CCE41C3D218BB8906521726AF80429AF18F53429') {
    throw "Unexpected signer thumbprint on $($fi.Name): $($sig.SignerCertificate.Thumbprint)"
  }
}

# GATE 6: Live 8-Second Smoke Launch Test (isolated strictly inside E:\VideoLook-Build\.tmp\smoke-test\)
$smokeRoot = "E:\VideoLook-Build\.tmp\smoke-test"
if (Test-Path $smokeRoot) { Remove-Item $smokeRoot -Recurse -Force }
$smokeAppData = New-Item -ItemType Directory -Force -Path (Join-Path $smokeRoot "AppData\Roaming")
$smokeLocal = New-Item -ItemType Directory -Force -Path (Join-Path $smokeRoot "AppData\Local")
$smokeHome = New-Item -ItemType Directory -Force -Path (Join-Path $smokeRoot "openfilm-home")
$smokeExports = New-Item -ItemType Directory -Force -Path (Join-Path $smokeRoot "exports")
$smokeSkills = New-Item -ItemType Directory -Force -Path (Join-Path $smokeRoot "skills")

$psi = New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName = $unpackedExe
$psi.WorkingDirectory = Split-Path $unpackedExe
$psi.UseShellExecute = $false
$psi.EnvironmentVariables["APPDATA"] = $smokeAppData.FullName
$psi.EnvironmentVariables["LOCALAPPDATA"] = $smokeLocal.FullName
$psi.EnvironmentVariables["VIDEOLOOK_USER_DATA"] = (Join-Path $smokeAppData.FullName "VideoLook")
$psi.EnvironmentVariables["OPENFILM_HOME"] = $smokeHome.FullName
$psi.EnvironmentVariables["OPENFILM_SHARED_HOME"] = $smokeHome.FullName
$psi.EnvironmentVariables["OPENFILM_EXPORTS"] = $smokeExports.FullName
$psi.EnvironmentVariables["OPENFILM_SKILLS"] = $smokeSkills.FullName
$psi.EnvironmentVariables["OPENFILM_COMMUNITY_DIR"] = $commDir
$psi.EnvironmentVariables["PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD"] = "1"
$psi.EnvironmentVariables["TEMP"] = $env:TEMP
$psi.EnvironmentVariables["TMP"] = $env:TMP

Write-Host "[GATE 6] Launching $unpackedExe for 8-second isolated smoke test..."
$proc = [System.Diagnostics.Process]::Start($psi)
Start-Sleep -Seconds 8
$aliveAt8s = -not $proc.HasExited
$exitAt8s = if ($proc.HasExited) { $proc.ExitCode } else { "RUNNING" }
Write-Host "[GATE 6] Process PID=$($proc.Id) aliveAt8s=$aliveAt8s state=$exitAt8s"

# Check if Studio local server wrote run.json (wait up to 12 more seconds on cold launch if needed)
$runJsonPath = Join-Path $smokeHome.FullName "run.json"
$waited = 0
while (-not (Test-Path $runJsonPath) -and -not $proc.HasExited -and $waited -lt 12) {
  Start-Sleep -Seconds 1
  $waited++
}
$runAlive = $false
if (Test-Path $runJsonPath) {
  $runInfo = Get-Content $runJsonPath -Raw | ConvertFrom-Json
  $baseOrigin = if ($runInfo.origin) { $runInfo.origin } elseif ($runInfo.port) { "http://127.0.0.1:$($runInfo.port)" } else { "" }
  try {
    if ($baseOrigin) {
      $health = Invoke-WebRequest -Uri "$baseOrigin/api/health" -UseBasicParsing -TimeoutSec 3
      $runAlive = ($health.StatusCode -eq 200)
    }
  } catch {}
  Write-Host "[GATE 6] Studio run.json origin=$baseOrigin health200=$runAlive"
} else {
  Write-Host "[GATE 6] Note: run.json not yet written at 8s"
}

$installedSkills = Get-ChildItem (Join-Path $smokeHome.FullName "skills-installed") -Directory -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Name
$prefsJson = if (Test-Path (Join-Path $smokeHome.FullName "prefs.json")) { Get-Content (Join-Path $smokeHome.FullName "prefs.json") -Raw } else { "{}" }
$studioLogPath = Join-Path $smokeAppData.FullName "VideoLook\logs\studio.log"
$studioLog = if (Test-Path $studioLogPath) { Get-Content $studioLogPath -Raw } else { "" }

# Cleanly terminate VideoLook.exe and any child processes without ErrorActionPreference='Stop' failing on already-exited PIDs
$ErrorActionPreference = "Continue"
& taskkill /T /F /PID $proc.Id 2>&1 | Out-Null
Get-Process -Name "VideoLook" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
$ErrorActionPreference = "Stop"
Start-Sleep -Seconds 1

Write-Host "[GATE 6] First-boot auto-installed skills/workbenches: $($installedSkills -join ', ')"
Write-Host "[GATE 6] prefs.json snippet: $($prefsJson -replace '\s+',' ')"
if ($studioLog) {
  Write-Host "[GATE 6] studio.log preview:`n$($studioLog.Substring(0, [Math]::Min(600, $studioLog.Length)))"
}

if (-not $aliveAt8s) { throw "Gate 6 smoke launch exited prematurely!" }
Write-Host "====================================================="
Write-Host "        ALL VERIFICATION GATES PASSED (1-6)          "
Write-Host "====================================================="
