import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

const WIN_UNPACKED = 'E:\\VideoLook-Build\\dist\\win-unpacked';
const MSIX_ASSETS = 'E:\\VideoLook-Build\\branding\\msix';
const STAGE = 'E:\\VideoLook-Build\\.tmp\\msix-stage';
const OUT_MSIX = 'E:\\VideoLook-Build\\dist\\VideoLook-1.0.0-x64.msix';
const PFX = 'E:\\VideoLook-Build\\cert\\deducia-videolook.pfx';
const PFX_PASS = 'VideoLookDeducia2026!';

if (!fs.existsSync(path.join(WIN_UNPACKED, 'VideoLook.exe'))) {
  throw new Error(`Missing win-unpacked binary at ${WIN_UNPACKED}`);
}

await fsp.rm(STAGE, { recursive: true, force: true });
await fsp.mkdir(path.join(STAGE, 'Assets'), { recursive: true });
await fsp.mkdir(path.join(STAGE, 'app'), { recursive: true });

// Copy all 26 generated MSIX tiles into Assets/
for (const fname of fs.readdirSync(MSIX_ASSETS)) {
  if (fname.toLowerCase().endsWith('.png')) {
    fs.copyFileSync(path.join(MSIX_ASSETS, fname), path.join(STAGE, 'Assets', fname));
  }
}

// Copy win-unpacked into app/
console.log('Staging unpacked VideoLook app for MSIX packaging...');
await fsp.cp(WIN_UNPACKED, path.join(STAGE, 'app'), { recursive: true });

const manifestXml = `<?xml version="1.0" encoding="utf-8"?>
<Package
  xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
  xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
  xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
  IgnorableNamespaces="uap rescap">
  <Identity
    Name="DeduciaInc.VideoLook"
    Publisher="CN=Deducia Inc., O=Deducia Inc., L=Aligarh, S=Uttar Pradesh, C=IN"
    Version="1.0.0.0"
    ProcessorArchitecture="x64" />
  <Properties>
    <DisplayName>VideoLook</DisplayName>
    <PublisherDisplayName>Deducia Inc.</PublisherDisplayName>
    <Logo>Assets\\StoreLogo.png</Logo>
  </Properties>
  <Dependencies>
    <TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.17763.0" MaxVersionTested="10.0.26100.0" />
  </Dependencies>
  <Resources>
    <Resource Language="en-US" />
  </Resources>
  <Applications>
    <Application Id="VideoLook" Executable="app\\VideoLook.exe" EntryPoint="Windows.FullTrustApplication">
      <uap:VisualElements
        DisplayName="VideoLook"
        Description="VideoLook Studio by Deducia Inc."
        BackgroundColor="#0B0B0F"
        Square150x150Logo="Assets\\Square150x150Logo.png"
        Square44x44Logo="Assets\\Square44x44Logo.png">
        <uap:DefaultTile
          Wide310x150Logo="Assets\\Wide310x150Logo.png"
          Square310x310Logo="Assets\\Square310x310Logo.png"
          Square71x71Logo="Assets\\Square71x71Logo.png" />
        <uap:SplashScreen Image="Assets\\SplashScreen.png" BackgroundColor="#0B0B0F" />
      </uap:VisualElements>
      <Extensions>
        <uap:Extension Category="windows.protocol">
          <uap:Protocol Name="videolook">
            <uap:DisplayName>VideoLook</uap:DisplayName>
          </uap:Protocol>
        </uap:Extension>
      </Extensions>
    </Application>
  </Applications>
  <Capabilities>
    <rescap:Capability Name="runFullTrust" />
  </Capabilities>
</Package>
`;

fs.writeFileSync(path.join(STAGE, 'AppxManifest.xml'), manifestXml, 'utf8');

console.log('Packing MSIX via makeappx.exe...');
execFileSync('makeappx', ['pack', '/o', '/v', '/d', STAGE, '/p', OUT_MSIX], { stdio: 'inherit' });

console.log('Signing MSIX via signtool.exe...');
const tsServers = [
  'http://timestamp.digicert.com',
  'http://timestamp.sectigo.com',
  'http://ts.ssl.com',
];
let signedMsix = false;
for (const ts of tsServers) {
  try {
    execFileSync('signtool', [
      'sign', '/f', PFX, '/p', PFX_PASS, '/fd', 'SHA256',
      '/tr', ts, '/td', 'SHA256',
      OUT_MSIX,
    ], { stdio: 'inherit' });
    signedMsix = true;
    break;
  } catch (err) {
    console.warn(`Timestamp server ${ts} failed for MSIX signing: ${err.message}`);
  }
}
if (!signedMsix) {
  console.warn('All RFC3161 timestamp servers failed; signing MSIX without timestamp...');
  execFileSync('signtool', [
    'sign', '/f', PFX, '/p', PFX_PASS, '/fd', 'SHA256',
    OUT_MSIX,
  ], { stdio: 'inherit' });
}

await fsp.rm(STAGE, { recursive: true, force: true });
console.log(`Built & signed MSIX: ${OUT_MSIX}`);
