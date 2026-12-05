. "E:\VideoLook-Build\scripts\env.ps1"
$ErrorActionPreference = "Stop"

$src = "E:\VideoLook-Build\src"
$repoName = "videolook"

Write-Host "=== Preparing clean VideoLook repository in $src ==="
$brandingDst = Join-Path $src "branding"
if (Test-Path $brandingDst) { Remove-Item $brandingDst -Recurse -Force }
Copy-Item "E:\VideoLook-Build\branding" $brandingDst -Recurse -Force
$buildScriptsDst = Join-Path $src "build-scripts"
if (Test-Path $buildScriptsDst) { Remove-Item $buildScriptsDst -Recurse -Force }
New-Item -ItemType Directory -Force -Path $buildScriptsDst | Out-Null
Get-ChildItem "E:\VideoLook-Build\scripts" -File | Where-Object { $_.Name -notmatch '^(probe-|inspect-)' } | ForEach-Object {
  Copy-Item $_.FullName (Join-Path $buildScriptsDst $_.Name) -Force
}

$extraIgnore = @"

# VideoLook build & packaging outputs
.tmp/
.cache/
.tools/
*.exe
*.msix
*.appx
*.pfx
*.key
*.p12
*.pem
*.7z
*.zip
*.tar.gz
apps/desktop/chat/dist/
apps/desktop/shell/dist/
packages/openfilm/studio/ui/dist/
"@
$giPath = Join-Path $src ".gitignore"
$existingGi = if (Test-Path $giPath) { Get-Content $giPath -Raw } else { "" }
if ($existingGi -notmatch "VideoLook build & packaging outputs") {
  Add-Content -Path $giPath -Value $extraIgnore -Encoding UTF8
}

Set-Location $src
if (Test-Path ".git") {
  Write-Host "Removing upstream .git history..."
  Remove-Item ".git" -Recurse -Force
}

& git init -b main
& git config user.name "Deducia Inc."
& git config user.email "dev@deducia.com"
& git config http.postBuffer 524288000
& git config http.version HTTP/1.1

# Stage cleanly respecting .gitignore
& git add .

# Verify no forbidden files (>95 MB or .pfx / private keys / node_modules) are staged using NUL-delimited UTF-8 paths
$stagedCount = node -e "
  const { execFileSync } = require('node:child_process');
  const fs = require('node:fs');
  const path = require('node:path');
  const raw = execFileSync('git', ['-c', 'core.quotepath=false', 'diff', '--cached', '--name-only', '-z'], { encoding: 'utf8', maxBuffer: 64*1024*1024 });
  const files = raw.split('\0').filter(Boolean);
  const bad = [];
  for (const rel of files) {
    if (/\.(pfx|key|p12|exe|msix|appx)$/i.test(rel) || /(^|\/)node_modules(\/|$)/i.test(rel)) {
      bad.push('FORBIDDEN:' + rel);
    } else {
      const full = path.resolve(rel);
      if (fs.existsSync(full)) {
        const sz = fs.statSync(full).size;
        if (sz > 95 * 1024 * 1024) bad.push('OVERSIZE:' + rel + ' (' + (sz / 1048576).toFixed(1) + ' MB)');
      }
    }
  }
  if (bad.length > 0) {
    console.error('Forbidden/oversize staged files:\n' + bad.join('\n'));
    process.exit(1);
  }
  console.log(files.length);
"
if ($LASTEXITCODE -ne 0) { throw "Forbidden/oversize staged file check failed!" }
Write-Host "Staged clean files: $stagedCount"

& git commit -m "VideoLook Studio v1.0.0 - Initial Deducia Inc. release with offline 263-item Community bundle & Phase 1 Zero-Auth BYOK"
if ($LASTEXITCODE -ne 0) { throw "git commit failed!" }

$ghUser = (& gh api user -q .login).Trim()
Write-Host "Authenticated GitHub account: $ghUser"

$ErrorActionPreference = "Continue"
$repoExists = $false
& gh repo view "$ghUser/$repoName" 2>&1 | Out-Null
if ($LASTEXITCODE -eq 0) { $repoExists = $true }

if (-not $repoExists) {
  Write-Host "Creating GitHub repository $ghUser/$repoName..."
  & gh repo create "$ghUser/$repoName" --public --description "VideoLook Studio by Deducia Inc. - Programmable AI & Motion Video Studio"
  if ($LASTEXITCODE -ne 0) { throw "gh repo create failed!" }
} else {
  Write-Host "Repository $ghUser/$repoName already exists."
}

& git remote remove origin 2>&1 | Out-Null
& git remote add origin "https://github.com/$ghUser/$repoName.git"
& gh auth setup-git
Write-Host "Pushing main to https://github.com/$ghUser/$repoName.git..."
& git push -u origin main --force
$pushExit = $LASTEXITCODE
$ErrorActionPreference = "Stop"
if ($pushExit -ne 0) { throw "git push failed with exit $pushExit!" }

$localHead = (& git rev-parse HEAD).Trim()
$remoteHead = ((& git ls-remote origin refs/heads/main) -split "\s+")[0]
Write-Host "GitHub URL   : https://github.com/$ghUser/$repoName"
Write-Host "Local HEAD   : $localHead"
Write-Host "Remote HEAD  : $remoteHead"
if ($localHead -ne $remoteHead) { throw "HEAD mismatch between local and remote!" }
Write-Host "=== GITHUB DEPLOYMENT VERIFIED SUCCESSFULLY ==="
