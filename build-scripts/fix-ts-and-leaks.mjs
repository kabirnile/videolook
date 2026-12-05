import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'E:\\VideoLook-Build\\src';

function edit(rel, mutators) {
  const file = path.join(ROOT, rel);
  let s = fs.readFileSync(file, 'utf8');
  for (const { target, replace } of mutators) {
    if (!s.includes(target)) throw new Error(`Missing in ${rel}: ${target.slice(0, 80)}`);
    s = s.split(target).join(replace);
  }
  fs.writeFileSync(file, s, 'utf8');
  console.log('Fixed TS:', rel);
}

// 1. AppMenu.tsx: restore structural reference guarded by SHOW_ACCOUNT_UI = false so no TS6133 unused errors
edit('packages/openfilm/studio/ui/src/components/AppMenu.tsx', [
  {
    target: 'const showsAccount = sidebar || account;',
    replace: 'const SHOW_ACCOUNT_UI = false;\n  const showsAccount = sidebar || account;',
  },
  {
    target: '{null}',
    replace: `{SHOW_ACCOUNT_UI && showsAccount && popup.open ? <AccountHead onPick={() => dismiss(true)} onPointerIn={hideCommunitySoon}
        switcher={{ ref: accountsTrigger, open: side === 'accounts', onOpen: openAccounts, controls: \`\${id}-accounts\` }} /> : null}`,
  },
]);
// Second {null} was AccountFoot -> fix precisely
{
  const f = path.join(ROOT, 'packages/openfilm/studio/ui/src/components/AppMenu.tsx');
  let s = fs.readFileSync(f, 'utf8');
  // Because split('{null}').join(...) replaced both! Fix the second occurrence (before </div> of menu)
  const needle = `{SHOW_ACCOUNT_UI && showsAccount && popup.open ? <AccountHead onPick={() => dismiss(true)} onPointerIn={hideCommunitySoon}\n        switcher={{ ref: accountsTrigger, open: side === 'accounts', onOpen: openAccounts, controls: \`\${id}-accounts\` }} /> : null}`;
  const first = s.indexOf(needle);
  const second = s.indexOf(needle, first + needle.length);
  if (second === -1) throw new Error('Expected second replacement in AppMenu.tsx');
  s = s.slice(0, second) + '{SHOW_ACCOUNT_UI && showsAccount ? <AccountFoot row={row} /> : null}' + s.slice(second + needle.length);
  fs.writeFileSync(f, s, 'utf8');
}

// 2. AccountGroup.tsx: keep hook types valid when hidden
edit('packages/openfilm/studio/ui/src/components/settings/AccountGroup.tsx', [
  {
    target: 'export function AccountGroup() {\n  if (true) return null;\n  const t = useT();',
    replace: 'const HIDE_ACCOUNT_GROUP = true;\n\nexport function AccountGroup() {\n  const t = useT();',
  },
  {
    target: "  if (!own) return (",
    replace: "  if (HIDE_ACCOUNT_GROUP) return null;\n  if (!own) return (",
  },
]);

// 3. SignInDialog.tsx: avoid unused SignInWindow / useSignInAsk under noUnusedLocals
edit('packages/openfilm/studio/ui/src/components/SignInDialog.tsx', [
  {
    target: `export function SignInDialog() {
  return null;
}`,
    replace: `const DISABLED_SIGN_IN = true;

export function SignInDialog() {
  const ask = useSignInAsk();
  if (DISABLED_SIGN_IN) return null;
  return ask ? <SignInWindow key={ask.id} ask={ask} /> : null;
}`,
  },
]);

// 4. lib/product-links.ts: preserve union type ('discord' | 'github') so ArticlesPage doesn't fail TS2367
edit('packages/openfilm/studio/ui/src/lib/product-links.ts', [
  {
    target: `export function communityChannels(_language: Language) {
  return [
    { id: 'github', href: 'https://deducia.com' },
  ] as const;
}`,
    replace: `export function communityChannels(_language: Language): ReadonlyArray<{ id: 'discord' | 'github'; href: string }> {
  return [
    { id: 'github', href: 'https://deducia.com' },
  ];
}`,
  },
]);

// 5. Scrub ALL remaining openfilm.dev occurrences in non-test source files inside src (keeping only @openfilm workspace names / dev.openfilm schema keys if any)
let scrubbed = 0;
function walkAndScrub(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', '.release', 'dist', 'community'].includes(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) { walkAndScrub(full); continue; }
    if (!/\.(mjs|ts|tsx|js|json|html|nsh)$/i.test(e.name) || /\.test\./.test(e.name)) continue;
    let txt = fs.readFileSync(full, 'utf8');
    if (!/openfilm\.dev/i.test(txt)) continue;
    const orig = txt;
    txt = txt.replace(/https?:\/\/(?:[a-z0-9-]+\.)*openfilm\.dev(?:\/[^\s"'`<>)\]]*)?/gi, 'https://deducia.com');
    txt = txt.replace(/\bopenfilm\.dev\b/gi, 'deducia.com');
    if (txt !== orig) {
      fs.writeFileSync(full, txt, 'utf8');
      scrubbed++;
      console.log('Scrubbed openfilm.dev:', path.relative(ROOT, full));
    }
  }
}
walkAndScrub(ROOT);
console.log(`Scrubbed ${scrubbed} additional files. Updating rebrand-videolook.mjs consistency...`);
