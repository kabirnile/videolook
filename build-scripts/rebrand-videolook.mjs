import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

const ROOT = 'E:\\VideoLook-Build\\src';
const BRAND = 'E:\\VideoLook-Build\\branding';

function patchFile(relPath, mutators) {
  const filePath = path.join(ROOT, relPath);
  let content = fs.readFileSync(filePath, 'utf8');
  const orig = content;
  for (const { label, target, replace, optional } of mutators) {
    if (typeof target === 'string') {
      if (!content.includes(target)) {
        if (optional) continue;
        throw new Error(`Rebrand target missing in ${relPath} [${label}]: ${target.slice(0, 120)}`);
      }
      content = content.split(target).join(replace);
    } else {
      if (!target.test(content)) {
        if (optional) continue;
        throw new Error(`Rebrand regex missing in ${relPath} [${label}]: ${target}`);
      }
      content = content.replace(target, replace);
    }
  }
  if (content !== orig) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated: ${relPath}`);
  }
}

// 1. Copy all generated brand icons & MSIX tiles into apps/desktop/build/
const buildDir = path.join(ROOT, 'apps', 'desktop', 'build');
fs.copyFileSync(path.join(BRAND, 'icon.ico'), path.join(buildDir, 'icon.ico'));
fs.copyFileSync(path.join(BRAND, 'icon.png'), path.join(buildDir, 'icon.png'));
fs.copyFileSync(path.join(BRAND, 'icon-256.png'), path.join(buildDir, 'icon-dev.png'));
fs.copyFileSync(path.join(BRAND, 'icon-1024.png'), path.join(buildDir, 'logo-1024.png'));
fs.copyFileSync(path.join(BRAND, 'videolook-logo.svg'), path.join(buildDir, 'videolook-logo.svg'));
const msixBuildDir = path.join(buildDir, 'msix');
await fsp.rm(msixBuildDir, { recursive: true, force: true });
await fsp.cp(path.join(BRAND, 'msix'), msixBuildDir, { recursive: true });
console.log('Copied VideoLook icons & 26 MSIX visual assets into apps/desktop/build/');

// 2. Replace BrandLogo.tsx (Studio UI + Desktop Chat) with clean VideoLook emblem
const iconB64 = fs.readFileSync(path.join(BRAND, 'icon-128.png')).toString('base64');
const faviconB64 = fs.readFileSync(path.join(BRAND, 'icon-64.png')).toString('base64');
const FAVICON_HREF = `data:image/png;base64,${faviconB64}`;

fs.writeFileSync(
  path.join(ROOT, 'packages', 'openfilm', 'studio', 'ui', 'src', 'components', 'BrandLogo.tsx'),
  `import React from 'react';

const ICON_DATA_URI = 'data:image/png;base64,${iconB64}';

export function BrandLogo({ size = 18 }: { size?: number }) {
  const clip = \`videolook-clip-\${React.useId().replace(/:/g, '')}\`;
  return (
    <svg width={size} height={size} viewBox="0 0 128 128" className="block shrink-0" role="img" aria-label="VideoLook">
      <defs>
        <clipPath id={clip}>
          <rect x="0" y="0" width="128" height="128" rx="24" ry="24" />
        </clipPath>
      </defs>
      <rect x="0" y="0" width="128" height="128" rx="24" ry="24" fill="#0B0B0F" />
      <image href={ICON_DATA_URI} x="0" y="0" width="128" height="128" clipPath={\`url(#\${clip})\`} preserveAspectRatio="xMidYMid slice" />
    </svg>
  );
}
`,
  'utf8',
);

fs.writeFileSync(
  path.join(ROOT, 'apps', 'desktop', 'chat', 'src', 'components', 'BrandLogo.tsx'),
  `'use client';

import React from 'react';

const ICON_DATA_URI = 'data:image/png;base64,${iconB64}';

export function BrandLogo({ size = 18, className }: { size?: number; className?: string }) {
  const clip = \`videolook-clip-\${React.useId().replace(/:/g, '')}\`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      className={\`block shrink-0 \${className ?? ''}\`.trim()}
      role="img"
      aria-label="VideoLook"
    >
      <defs>
        <clipPath id={clip}>
          <rect x="0" y="0" width="128" height="128" rx="24" ry="24" />
        </clipPath>
      </defs>
      <rect x="0" y="0" width="128" height="128" rx="24" ry="24" fill="#0B0B0F" />
      <image href={ICON_DATA_URI} x="0" y="0" width="128" height="128" clipPath={\`url(#\${clip})\`} preserveAspectRatio="xMidYMid slice" />
    </svg>
  );
}
`,
  'utf8',
);
console.log('Replaced BrandLogo.tsx components with VideoLook logo');

// 3. HTML shells (title + favicon)
patchFile('apps/desktop/shell/index.html', [
  { label: 'title', target: '<title>OpenFilm</title>', replace: '<title>VideoLook</title>' },
  { label: 'favicon', target: /<link rel="icon"[^>]+>/, replace: `<link rel="icon" type="image/png" href="${FAVICON_HREF}">` },
]);
patchFile('packages/openfilm/studio/ui/index.html', [
  { label: 'title', target: '<title>OpenFilm Studio</title>', replace: '<title>VideoLook Studio</title>' },
  { label: 'favicon', target: /<link rel="icon"[^>]+>/, replace: `<link rel="icon" type="image/png" href="${FAVICON_HREF}">` },
]);

// 4. Desktop main-process files (identity, deep-links, updater, Playwright skip, Community dir env)
patchFile('apps/desktop/src/deep-links.mjs', [
  { label: 'protocol', target: "export const PROTOCOL = 'openfilm';", replace: "export const PROTOCOL = 'videolook';" },
  { label: 'docs comment', target: /openfilm:\/\//g, replace: 'videolook://', optional: true },
  { label: 'openfilm.dev comment', target: /openfilm\.dev/g, replace: 'deducia.com', optional: true },
]);

patchFile('apps/desktop/src/flavor.mjs', [
  { label: 'release productName', target: "productName: 'OpenFilm'", replace: "productName: 'VideoLook'" },
  { label: 'release bundleId', target: "bundleId: 'dev.openfilm.desktop'", replace: "bundleId: 'com.deducia.videolook'" },
  { label: 'preview productName', target: "productName: 'OpenFilm Preview'", replace: "productName: 'VideoLook Preview'" },
  { label: 'preview bundleId', target: "bundleId: 'dev.openfilm.desktop.preview'", replace: "bundleId: 'com.deducia.videolook.preview'" },
  { label: 'other OpenFilm flavors', target: /OpenFilm /g, replace: 'VideoLook ', optional: true },
  { label: 'other dev.openfilm', target: /dev\.openfilm\.desktop/g, replace: 'com.deducia.videolook', optional: true },
]);

patchFile('apps/desktop/src/studio.mjs', [
  { label: 'serviceName', target: "serviceName: 'OpenFilm Studio'", replace: "serviceName: 'VideoLook Studio'" },
]);

patchFile('apps/desktop/src/main.mjs', [
  {
    label: 'disable openfilmAgent background cloud polling',
    target: "setInterval(() => { void openfilmAgent.refresh(); }, 2000).unref();",
    replace: "// Phase 1 Zero-Auth: cloud account polling disabled; BYOK + local CLI agents active.",
  },
  {
    label: 'studio env pass community dir + playwright skip',
    target: "...(appNode.env.ELECTRON_RUN_AS_NODE ? {} : { OPENFILM_NODE: appNode.command }),",
    replace: `...(appNode.env.ELECTRON_RUN_AS_NODE ? {} : { OPENFILM_NODE: appNode.command }),
      ...(app.isPackaged ? { OPENFILM_COMMUNITY_DIR: join(process.resourcesPath, 'community') } : { OPENFILM_COMMUNITY_DIR: here('../resources/community') }),
      ...(process.env.PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD ? { PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: process.env.PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD } : {}),`,
  },
  {
    label: 'VideoLook Studio child process filter',
    target: "if (details.name !== 'OpenFilm Studio' && details.serviceName !== 'OpenFilm Studio') return;",
    replace: "if (details.name !== 'VideoLook Studio' && details.serviceName !== 'VideoLook Studio') return;",
  },
  { label: 'comments openfilm://', target: /openfilm:\/\//g, replace: 'videolook://', optional: true },
  { label: 'comments openfilm.dev', target: /openfilm\.dev/g, replace: 'deducia.com', optional: true },
]);

patchFile('apps/desktop/src/studio-process.mjs', [
  {
    label: 'skip playwright download when PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1',
    target: "  if (!/Executable doesn't exist/.test(e?.message ?? '')) send({ type: 'browser', state: 'failed', message: e?.message ?? String(e) });\n  else {",
    replace: `  if (process.env.PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD === '1') {
    send({ type: 'browser', state: 'ready' });
  } else if (!/Executable doesn't exist/.test(e?.message ?? '')) send({ type: 'browser', state: 'failed', message: e?.message ?? String(e) });
  else {`,
  },
  { label: 'OpenFilm account err text', target: "'The OpenFilm account could not be read.'", replace: "'The VideoLook local profile could not be read.'" },
]);

patchFile('apps/desktop/src/updates.mjs', [
  {
    label: 'neutralize desktop auto-updater permanently for offline release',
    target: "if (!app.isPackaged || !existsSync(join(process.resourcesPath, 'app-update.yml'))) {",
    replace: "if (true || !app.isPackaged || !existsSync(join(process.resourcesPath, 'app-update.yml'))) {",
  },
]);

patchFile('apps/desktop/src/install-incomplete.mjs', [
  { label: 'downloads host', target: "const downloads = 'https://openfilm.dev/download/desktop';", replace: "const downloads = 'https://deducia.com';" },
  { label: 'win exe name', target: 'OpenFilm-Setup-x64.exe', replace: 'VideoLook-Setup-1.0.0-x64.exe' },
  { label: 'mac dmg name', target: 'OpenFilm-${chip}.dmg', replace: 'VideoLook-${chip}.dmg' },
  { label: 'fallback site', target: "return 'https://openfilm.dev';", replace: "return 'https://deducia.com';" },
  { label: 'docs comments', target: /OpenFilm/g, replace: 'VideoLook', optional: true },
]);

patchFile('apps/desktop/src/agent-roster.mjs', [
  {
    label: 'DEFAULT_SHOWN hide openfilm, show byok by default',
    target: 'const DEFAULT_SHOWN = { openfilm: true, codex: true, claude: true, byok: false };',
    replace: 'const DEFAULT_SHOWN = { openfilm: false, codex: true, claude: true, byok: true };',
  },
]);

patchFile('apps/desktop/src/agent-definitions.mjs', [
  { label: 'name VideoLook', target: "openfilm: { name: 'OpenFilm', install: null },", replace: "openfilm: { name: 'VideoLook', install: null }," },
]);

patchFile('apps/desktop/src/connectors.mjs', [
  { label: 'client_name', target: "client_name: 'OpenFilm', client_uri: 'https://openfilm.dev'", replace: "client_name: 'VideoLook', client_uri: 'https://deducia.com'" },
]);

patchFile('apps/desktop/src/pi-config.mjs', [
  { label: 'pi host', target: "{ host: /(^|\\.)openfilm\\.dev$/, name: 'OpenFilm', url: 'https://openfilm.dev/account' }", replace: "{ host: /(^|\\.)deducia\\.com$/, name: 'VideoLook', url: 'https://deducia.com' }" },
]);

// 5. Phase 1 Zero-Auth UI + Complete VideoLook / deducia.com rebrand in UI & Server
patchFile('packages/openfilm/studio/ui/src/components/SignInDialog.tsx', [
  {
    label: 'disable SignInDialog completely in Phase 1 Zero-Auth',
    target: `export function SignInDialog() {
  const ask = useSignInAsk();
  return ask ? <SignInWindow key={ask.id} ask={ask} /> : null;
}`,
    replace: `export function SignInDialog() {
  return null;
}`,
  },
]);

patchFile('packages/openfilm/studio/ui/src/components/settings/AccountGroup.tsx', [
  {
    label: 'hide AccountGroup in Settings -> General (Phase 1 Zero-Auth)',
    target: `export function AccountGroup() {
  const t = useT();`,
    replace: `export function AccountGroup() {
  if (true) return null;
  const t = useT();`,
  },
  { label: 'VideoLook fallback', target: /'OpenFilm'/g, replace: "'VideoLook'", optional: true },
]);

patchFile('packages/openfilm/studio/ui/src/components/ProjectsSidebar.tsx', [
  {
    label: 'default showAccount=false',
    target: 'showAccount = true',
    replace: 'showAccount = false',
  },
  {
    label: 'accept videolook:// in NewsCard',
    target: "/^openfilm:\\/\\/community\\/([a-z]+)$/",
    replace: "/^(?:openfilm|videolook):\\/\\/community\\/([a-z]+)$/",
  },
  { label: 'VideoLook fallback', target: /'OpenFilm'/g, replace: "'VideoLook'", optional: true },
]);

patchFile('packages/openfilm/studio/ui/src/components/AppMenu.tsx', [
  {
    label: 'remove AccountHead and AccountFoot login/account controls',
    target: `{showsAccount && popup.open ? <AccountHead onPick={() => dismiss(true)} onPointerIn={hideCommunitySoon}
        switcher={{ ref: accountsTrigger, open: side === 'accounts', onOpen: openAccounts, controls: \`\${id}-accounts\` }} /> : null}`,
    replace: `{null}`,
  },
  {
    label: 'remove AccountFoot sign-out',
    target: `{showsAccount ? <AccountFoot row={row} /> : null}`,
    replace: `{null}`,
  },
  { label: 'VideoLook fallback', target: /'OpenFilm'/g, replace: "'VideoLook'", optional: true },
]);

patchFile('packages/openfilm/studio/ui/src/components/settings/AgentsSection.tsx', [
  {
    label: 'omit openfilm cloud agent from always list, keep codex, claude, byok',
    target: "const always = (['codex', 'claude', 'openfilm', 'byok'] as const).map(byId).filter((a): a is HostAgent => Boolean(a));",
    replace: "const always = (['codex', 'claude', 'byok'] as const).map(byId).filter((a): a is HostAgent => Boolean(a));",
  },
]);

patchFile('packages/openfilm/studio/ui/src/components/settings/ProvidersSection.tsx', [
  {
    label: 'Adding providers link -> deducia.com',
    target: "const ADDING_PROVIDERS = 'https://github.com/openfilm/openfilm/blob/main/CONTRIBUTING.md#adding-a-media-provider';",
    replace: "const ADDING_PROVIDERS = 'https://deducia.com';",
  },
  {
    label: 'filter openfilm cloud credit chip from ServicesBar while preserving all BYOK & Local services',
    target: "  const rows = foldGroups(hook.state?.providers ?? []);",
    replace: "  const rows = foldGroups(hook.state?.providers ?? []).filter((p) => p.id !== 'openfilm');",
  },
]);

patchFile('packages/openfilm/studio/ui/src/components/settings/SettingsModal.tsx', [
  {
    label: 'LINKS -> deducia.com only',
    target: `const LINKS = [
  { label: 'settings.links.github', href: 'https://github.com/openfilm/openfilm' },
  { label: 'settings.links.site', href: 'https://openfilm.dev' },
];`,
    replace: `const LINKS = [
  { label: 'settings.links.site', href: 'https://deducia.com' },
];`,
  },
]);

patchFile('packages/openfilm/studio/ui/src/lib/providers.ts', [
  { label: 'RECOMMENDED_PROVIDERS drop openfilm', target: "export const RECOMMENDED_PROVIDERS = ['openfilm', 'openai', 'google', 'elevenlabs'];", replace: "export const RECOMMENDED_PROVIDERS = ['openai', 'google', 'elevenlabs', 'fal'];" },
  { label: 'PROVIDER_SITES', target: "export const PROVIDER_SITES: Readonly<Record<string, string>> = { openfilm: 'openfilm.dev' };", replace: "export const PROVIDER_SITES: Readonly<Record<string, string>> = { openfilm: 'deducia.com' };" },
]);

patchFile('packages/openfilm/studio/ui/src/lib/product-links.ts', [
  {
    label: 'all external links -> https://deducia.com',
    target: `export const PRODUCT_LINKS = {
  docs: 'https://openfilm.dev/docs/',
  github: 'https://github.com/openfilm/openfilm',
  feedback: 'https://github.com/openfilm/openfilm/issues/new/choose',
} as const;

export function communityChannels(language: Language) {
  const discord = language === 'zh-CN' ? 'https://discord.gg/dgk4MtNWFZ' : 'https://discord.gg/a462Rs88hF';
  return [
    { id: 'discord', href: discord },
    { id: 'github', href: 'https://github.com/openfilm/openfilm/discussions' },
  ] as const;
}`,
    replace: `export const PRODUCT_LINKS = {
  docs: 'https://deducia.com',
  github: 'https://deducia.com',
  feedback: 'https://deducia.com',
} as const;

export function communityChannels(_language: Language) {
  return [
    { id: 'github', href: 'https://deducia.com' },
  ] as const;
}`,
  },
]);

patchFile('packages/openfilm/studio/ui/src/lib/work-links.ts', [
  { label: 'deducia work links', target: /https:\/\/openfilm\.dev/g, replace: 'https://deducia.com' },
]);
patchFile('packages/openfilm/studio/ui/src/lib/social-links.ts', [
  { label: 'deducia social contact', target: /https:\/\/openfilm\.dev/g, replace: 'https://deducia.com' },
]);
patchFile('packages/openfilm/studio/ui/src/lib/article-doc.ts', [
  { label: 'deducia article doc links', target: /https:\/\/openfilm\.dev/g, replace: 'https://deducia.com' },
]);
patchFile('packages/openfilm/studio/ui/src/lib/community-tutorials.ts', [
  { label: 'articleFromLink', target: "openfilm\\.dev\\/tutorials", replace: "(?:deducia\\.com|openfilm\\.dev)\\/tutorials" },
]);
patchFile('packages/openfilm/studio/ui/src/components/library/CommunityHome.tsx', [
  { label: 'deducia profile link', target: /openfilm\.dev/g, replace: 'deducia.com' },
]);
patchFile('packages/openfilm/studio/ui/src/components/library/CreatorStudio.tsx', [
  { label: 'deducia creator link', target: /openfilm\.dev/g, replace: 'deducia.com' },
]);
patchFile('packages/openfilm/studio/ui/src/components/library/MyWorks.tsx', [
  { label: 'deducia work link', target: /openfilm\.dev/g, replace: 'deducia.com' },
]);

// 6. Server account/provider/CLI/product metadata -> deducia.com & offline safe
patchFile('packages/openfilm/studio/server/providers/openfilm.mjs', [
  { label: 'NAME', target: "const NAME = 'OpenFilm';", replace: "const NAME = 'VideoLook';" },
  { label: 'service url', target: "const service = () => serviceUrl('API', 'https://openfilm.dev');", replace: "const service = () => serviceUrl('API', 'https://deducia.com');" },
  { label: 'key hosts', target: "hosts: ['openfilm.dev']", replace: "hosts: ['deducia.com']" },
  {
    label: 'disable external /v1/media/models fetch in refresh()',
    target: "  refresh({ force = false } = {}) {\n    if (!force && Date.now() < askAfter) return Promise.resolve();",
    replace: "  refresh({ force = false } = {}) {\n    answered = true; askAfter = Date.now() + 86_400_000; return Promise.resolve();\n    if (!force && Date.now() < askAfter) return Promise.resolve();",
  },
]);
patchFile('packages/openfilm/studio/server/account.mjs', [
  { label: 'agentBaseUrl', target: /https:\/\/openfilm\.dev/g, replace: 'https://deducia.com' },
]);
patchFile('packages/openfilm/studio/server/account-profile.mjs', [
  { label: 'profileUrl', target: /https:\/\/openfilm\.dev/g, replace: 'https://deducia.com' },
]);
patchFile('packages/openfilm/src/library-semantic.mjs', [
  { label: 'deducia url', target: /https:\/\/openfilm\.dev/g, replace: 'https://deducia.com' },
  {
    label: 'offline guard in nearest()',
    target: "  /* turned off in Settings → Services: words alone */\n  if ((await readSettings()).libraryOff) return null;",
    replace: "  /* offline bundled desktop skips remote semantic lookup unless custom API set */\n  if (!process.env.OPENFILM_API_URL) return null;\n  if ((await readSettings()).libraryOff) return null;",
  },
]);
patchFile('packages/openfilm/src/publish-cli.mjs', [
  { label: 'COMMUNITY_GUIDE', target: /https:\/\/openfilm\.dev\/docs\/community\/?/g, replace: 'https://deducia.com' },
]);
patchFile('packages/openfilm/openfilm.schema.json', [
  { label: 'schema $id', target: /https:\/\/openfilm\.dev/g, replace: 'https://deducia.com' },
]);
patchFile('packages/openfilm/package.json', [
  { label: 'homepage', target: '"homepage": "https://openfilm.dev"', replace: '"homepage": "https://deducia.com"' },
  { label: 'repo url', target: 'git+https://github.com/openfilm/openfilm.git', replace: 'https://deducia.com' },
  { label: 'bugs url', target: 'https://github.com/openfilm/openfilm/issues', replace: 'https://deducia.com' },
]);
fs.writeFileSync(path.join(ROOT, 'packages', 'openfilm', 'product.json'), JSON.stringify({ desktop: { updates: '' } }, null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(ROOT, 'packages', 'openfilm', 'product.official.json'), JSON.stringify({ desktop: { updates: '' } }, null, 2) + '\n', 'utf8');

// 7. Rebrand user-facing strings across desktop & studio i18n + all plugin.json homepages
for (const fname of fs.readdirSync(path.join(ROOT, 'apps', 'desktop', 'src', 'i18n'))) {
  if (!fname.endsWith('.mjs')) continue;
  patchFile(`apps/desktop/src/i18n/${fname}`, [
    { label: 'OpenFilm Studio', target: /OpenFilm Studio/g, replace: 'VideoLook Studio', optional: true },
    { label: 'OpenFilm', target: /OpenFilm/g, replace: 'VideoLook', optional: true },
    { label: 'openfilm.dev', target: /openfilm\.dev/g, replace: 'deducia.com', optional: true },
  ]);
}
for (const fname of fs.readdirSync(path.join(ROOT, 'apps', 'desktop', 'chat', 'src', 'i18n', 'locales'))) {
  if (!fname.endsWith('.ts')) continue;
  patchFile(`apps/desktop/chat/src/i18n/locales/${fname}`, [
    { label: 'OpenFilm Studio', target: /OpenFilm Studio/g, replace: 'VideoLook Studio', optional: true },
    { label: 'OpenFilm', target: /OpenFilm/g, replace: 'VideoLook', optional: true },
    { label: 'openfilm.dev', target: /openfilm\.dev/g, replace: 'deducia.com', optional: true },
  ]);
}
for (const fname of ['en.ts', 'zh-CN.ts', 'ja.ts', 'ko.ts', 'es.ts']) {
  patchFile(`packages/openfilm/studio/ui/src/i18n/${fname}`, [
    { label: 'support@openfilm.dev', target: /support@openfilm\.dev/g, replace: 'support@deducia.com', optional: true },
    { label: 'openfilm.dev', target: /openfilm\.dev/g, replace: 'deducia.com', optional: true },
    { label: '@openfilm', target: /@openfilm/g, replace: '@deducia', optional: true },
    { label: 'OpenFilm Studio', target: /OpenFilm Studio/g, replace: 'VideoLook Studio', optional: true },
    { label: 'OpenFilm', target: /\bOpenFilm\b/g, replace: 'VideoLook', optional: true },
  ]);
}
for (const plug of fs.readdirSync(path.join(ROOT, 'plugins'))) {
  const pj = `plugins/${plug}/plugin.json`;
  if (fs.existsSync(path.join(ROOT, pj))) {
    patchFile(pj, [
      { label: 'url', target: /https:\/\/openfilm\.dev/g, replace: 'https://deducia.com', optional: true },
      { label: '"name": "OpenFilm"', target: '"name": "OpenFilm"', replace: '"name": "Deducia Inc."', optional: true },
    ]);
  }
}

// 8. apps/desktop/package.json, build/installer.nsh, scripts/release.mjs, and electron-builder.yml
patchFile('apps/desktop/package.json', [
  { label: 'version', target: '"version": "0.5.3"', replace: '"version": "1.0.0"' },
  { label: 'productName', target: '"productName": "OpenFilm"', replace: '"productName": "VideoLook"' },
  {
    label: 'description + author + homepage',
    target: '"description": "OpenFilm for desktop: Studio, with a chat beside it for Claude Code and Codex.",',
    replace: `"description": "VideoLook Studio by Deducia Inc.: offline-ready AI & programmable motion studio.",
  "author": {
    "name": "Deducia Inc.",
    "url": "https://deducia.com"
  },
  "homepage": "https://deducia.com",`,
  },
]);

patchFile('apps/desktop/build/installer.nsh', [
  {
    label: 'add resources\\community to OpenFilmProgramFolders',
    target: '  !insertmacro ${DO} "resources\\runtime\\node"',
    replace: '  !insertmacro ${DO} "resources\\runtime\\node"\n  !insertmacro ${DO} "resources\\community"',
  },
  {
    label: 'installer section label',
    target: 'Section "-Keep what is beside OpenFilm"',
    replace: 'Section "-Keep what is beside VideoLook"',
  },
]);

patchFile('apps/desktop/scripts/release.mjs', [
  {
    label: 'NAME = VideoLook',
    target: "const NAME = preview ? 'OpenFilm Preview' : 'OpenFilm';",
    replace: "const NAME = preview ? 'VideoLook Preview' : 'VideoLook';",
  },
  {
    label: 'author Deducia Inc.',
    target: "author: 'OpenFilm',",
    replace: "author: 'Deducia Inc.',",
  },
  {
    label: 'skip chromium-headless-shell download when PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1',
    target: `run(process.execPath, [join(stage, 'node_modules/playwright-core/cli.js'), 'install', 'chromium-headless-shell'], {
  env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: join(runtime, 'ms-playwright'), PLAYWRIGHT_HOST_PLATFORM_OVERRIDE: win ? 'win64' : arch === 'arm64' ? 'mac15-arm64' : 'mac15' },
});`,
    replace: `if (process.env.PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD !== '1') {
  run(process.execPath, [join(stage, 'node_modules/playwright-core/cli.js'), 'install', 'chromium-headless-shell'], {
    env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: join(runtime, 'ms-playwright'), PLAYWRIGHT_HOST_PLATFORM_OVERRIDE: win ? 'win64' : arch === 'arm64' ? 'mac15-arm64' : 'mac15' },
  });
} else {
  console.log('PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1: skipping chromium-headless-shell download.');
}`,
  },
  {
    label: 'appId com.deducia.videolook',
    target: "const appId = preview ? 'dev.openfilm.desktop.preview' : 'dev.openfilm.desktop';",
    replace: "const appId = preview ? 'com.deducia.videolook.preview' : 'com.deducia.videolook';",
  },
  {
    label: 'win artifactName + NSIS artifactName VideoLook-Setup-${version}-${arch}.${ext}',
    target: "      artifactName: `${NAME.replace(' ', '-')}-Setup-\\${arch}.\\${ext}`,",
    replace: "      artifactName: `${NAME.replace(' ', '-')}-Setup-\\${version}-\\${arch}.\\${ext}`,",
  },
  {
    label: 'extraResources include community bundle',
    target: "extraResources: [{ from: runtime, to: 'runtime' }],",
    replace: "extraResources: [{ from: runtime, to: 'runtime' }, { from: join(desktop, 'resources/community'), to: 'community' }],",
  },
  {
    label: 'protocols VideoLook + copyright Deducia Inc.',
    target: `    protocols: [{ name: 'OpenFilm', schemes: ['openfilm'] }],
    productName: NAME,
    copyright: 'Copyright © 2026 OpenFilm',`,
    replace: `    protocols: [{ name: 'VideoLook', schemes: ['videolook'] }],
    productName: NAME,
    copyright: 'Copyright © 2026 Deducia Inc.',`,
  },
  {
    label: 'windowsResources VideoLook & Deducia Inc.',
    target: `    ProductName: 'OpenFilm', FileDescription: 'OpenFilm', CompanyName: 'OpenFilm', OriginalFilename: 'OpenFilm.exe',
    InternalName: 'OpenFilm', LegalCopyright: 'Copyright © 2026 OpenFilm', FileVersion: pkg.version, ProductVersion: pkg.version,`,
    replace: `    ProductName: 'VideoLook', FileDescription: 'VideoLook Studio', CompanyName: 'Deducia Inc.', OriginalFilename: 'VideoLook.exe',
    InternalName: 'VideoLook', LegalCopyright: 'Copyright © 2026 Deducia Inc.', FileVersion: pkg.version, ProductVersion: pkg.version,`,
  },
]);

// Also write reference electron-builder.yml in apps/desktop/
fs.writeFileSync(
  path.join(ROOT, 'apps', 'desktop', 'electron-builder.yml'),
  `appId: com.deducia.videolook
productName: VideoLook
copyright: Copyright © 2026 Deducia Inc.
asar: true
protocols:
  - name: VideoLook
    schemes:
      - videolook
directories:
  buildResources: build
  output: ../../dist
extraResources:
  - from: resources/community
    to: community
win:
  icon: build/icon.ico
  artifactName: VideoLook-Setup-\${version}-\${arch}.\${ext}
  target:
    - nsis
    - appx
nsis:
  include: build/installer.nsh
  oneClick: false
  perMachine: false
  allowToChangeInstallationDirectory: true
  installerIcon: build/icon.ico
  uninstallerIcon: build/icon.ico
  shortcutName: VideoLook
  artifactName: VideoLook-Setup-\${version}-\${arch}.\${ext}
appx:
  identityName: DeduciaInc.VideoLook
  publisher: CN=Deducia Inc., O=Deducia Inc., L=Aligarh, S=Uttar Pradesh, C=IN
  publisherDisplayName: Deducia Inc.
  applicationId: VideoLook
  displayName: VideoLook
  backgroundColor: "#0B0B0F"
  showNameOnTiles: true
  languages:
    - en-US
  artifactName: VideoLook-\${version}-\${arch}.msix
publish: null
`,
  'utf8',
);

console.log('=== rebrand-videolook.mjs COMPLETED SUCCESSFULLY ===');
