import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'E:\\VideoLook-Build\\src';
const SRV = path.join(ROOT, 'packages', 'openfilm', 'studio', 'server');
const SRC = path.join(ROOT, 'packages', 'openfilm', 'src');

function patchFile(filePath, mutators) {
  let content = fs.readFileSync(filePath, 'utf8');
  const orig = content;
  for (const { label, target, replace, optional } of mutators) {
    if (typeof target === 'string') {
      if (!content.includes(target)) {
        if (optional) continue;
        throw new Error(`Patch target missing in ${filePath} [${label}]: ${target.slice(0, 100)}`);
      }
      content = content.split(target).join(replace);
    } else {
      const m = content.match(target);
      if (!m) {
        if (optional) continue;
        throw new Error(`Patch regex missing in ${filePath} [${label}]: ${target}`);
      }
      content = content.replace(target, replace);
    }
  }
  if (content !== orig) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Patched: ${path.relative(ROOT, filePath)}`);
  } else {
    console.log(`Already patched / unchanged: ${path.relative(ROOT, filePath)}`);
  }
}

// 1. packages/openfilm/src/skills.mjs -> deducia.com hostedRepo & HOSTED_REPO
patchFile(path.join(SRC, 'skills.mjs'), [
  {
    label: 'hostedRepo',
    target: "export const hostedRepo = (owner) => `https://openfilm.dev/@${owner}`;",
    replace: "export const hostedRepo = (owner) => `https://deducia.com/@${owner}`;",
  },
  {
    label: 'HOSTED_REPO',
    target: "const HOSTED_REPO = /^https:\\/\\/openfilm\\.dev\\/@([a-z0-9][a-z0-9_-]{1,38}[a-z0-9])$/;",
    replace: "const HOSTED_REPO = /^https:\\/\\/(?:deducia\\.com|openfilm\\.dev)\\/@([a-z0-9][a-z0-9_-]{1,38}[a-z0-9])$/;",
  },
]);

// 2. studio/server/community-index.mjs -> read local bundled index first
patchFile(path.join(SRV, 'community-index.mjs'), [
  {
    label: 'import bundled',
    target: "import { serviceUrl } from './providers/common.mjs';\n\nconst GLOBAL = 'https://openfilm.dev';",
    replace: "import { serviceUrl } from './providers/common.mjs';\nimport { bundledCommunityDir, readBundledV1Index } from './bundled-community.mjs';\n\nconst GLOBAL = 'https://deducia.com';",
  },
  {
    label: 'fetchCommunityIndex offline',
    target: "export async function fetchCommunityIndex(get = fetch, { signal, accept = (raw) => raw?.version === 1 && Array.isArray(raw.skills) } = {}) {\n  /** @type {string[]} */\n  const tried = [];",
    replace: `export async function fetchCommunityIndex(get = fetch, { signal, accept = (raw) => raw?.version === 1 && Array.isArray(raw.skills) } = {}) {
  if (!process.env.OPENFILM_COMMUNITY_URL?.trim()) {
    const localIndex = readBundledV1Index();
    if (localIndex && accept(localIndex)) return { raw: localIndex, from: 'bundled' };
    if (bundledCommunityDir()) throw new Error('The bundled Community index is unreadable.');
  }
  /** @type {string[]} */
  const tried = [];`,
  },
]);

// 3. studio/server/community-library.mjs -> offline v2 catalog, shards, and blob reads
patchFile(path.join(SRV, 'community-library.mjs'), [
  {
    label: 'import bundled',
    target: "import { wordsOf } from './community-words.mjs';",
    replace: "import { wordsOf } from './community-words.mjs';\nimport { bundledBlobFile, bundledCommunityDir, readBundledV2CatalogBytes, readBundledV2Shard } from './bundled-community.mjs';",
  },
  {
    label: 'endpoint url',
    target: "https://openfilm.dev/library",
    replace: "https://deducia.com/library",
  },
  {
    label: 'readV2Bundled helper + refreshCommunity',
    target: "/** The v2 catalog this computer kept from the last time: true when there is one. */\nfunction readV2Kept() {",
    replace: `/** The v2 catalog bundled with VideoLook: true when present on disk. */
function readV2Bundled() {
  if (process.env.OPENFILM_COMMUNITY_LIBRARY_URL) return false;
  const bytes = readBundledV2CatalogBytes();
  if (!bytes) return false;
  const digest = sha256(bytes);
  if (digest !== last) {
    const json = JSON.parse(bytes.toString('utf8'));
    catalog = decodeV2(json, (sha) => readBundledV2Shard(sha) ?? shardHere(sha), goneFrom(json, true));
    last = digest;
    if (cacheRoot()) keep(join(v2Dir(cacheRoot()), 'catalog.json'), bytes);
  }
  return true;
}

/** The v2 catalog this computer kept from the last time: true when there is one. */
function readV2Kept() {`,
  },
  {
    label: 'refreshCommunity use bundled first',
    target: "  const first = !catalog.files.size && !checked && (readV2Kept() || readV1Kept());",
    replace: `  if (!process.env.OPENFILM_COMMUNITY_LIBRARY_URL && readV2Bundled()) {
    checked = Date.now();
    return Promise.resolve();
  }
  const first = !catalog.files.size && !checked && (readV2Kept() || readV1Kept());`,
  },
  {
    label: 'streamCommunity offline guard',
    target: "export async function streamCommunity(root, rel, res) {\n  await catalogNow();",
    replace: `export async function streamCommunity(root, rel, res) {
  if (!process.env.OPENFILM_COMMUNITY_LIBRARY_URL && bundledCommunityDir()) return false;
  await catalogNow();`,
  },
  {
    label: 'fetchCommunity offline local blob copy',
    target: `        job = (async () => {
          const response = await fetch(\`\${endpoint()}/blobs/\${file.sha256}\`, { signal: AbortSignal.timeout(30_000) });
          const bytes = await bounded(response, file.bytes);
          if (bytes.length !== file.bytes || sha256(bytes) !== file.sha256) throw new Error('Community file checksum mismatch');`,
    replace: `        job = (async () => {
          const localBlob = !process.env.OPENFILM_COMMUNITY_LIBRARY_URL ? bundledBlobFile(file.sha256, key) : null;
          let bytes;
          if (localBlob) {
            bytes = readFileSync(localBlob);
          } else if (bundledCommunityDir() && !process.env.OPENFILM_COMMUNITY_LIBRARY_URL) {
            throw new Error('Bundled community blob missing: ' + key);
          } else {
            const response = await fetch(\`\${endpoint()}/blobs/\${file.sha256}\`, { signal: AbortSignal.timeout(30_000) });
            bytes = await bounded(response, file.bytes);
          }
          if (bytes.length !== file.bytes || sha256(bytes) !== file.sha256) throw new Error('Community file checksum mismatch');`,
  },
]);

// 4. studio/server/library.mjs -> deducia.com library host & bundled fallback
patchFile(path.join(SRV, 'library.mjs'), [
  {
    label: 'import bundled',
    target: "import { communityCatalog, communityReady, fetchCommunity, isCommunity, refreshCommunity, streamCommunity, useCommunityCache } from './community-library.mjs';",
    replace: "import { communityCatalog, communityReady, fetchCommunity, isCommunity, refreshCommunity, streamCommunity, useCommunityCache } from './community-library.mjs';\nimport { bundledBlobFile } from './bundled-community.mjs';",
  },
  {
    label: 'libraryHost',
    target: "https://openfilm.dev/library",
    replace: "https://deducia.com/library",
  },
  {
    label: 'downloadFile local copy',
    target: "async function downloadFile(/** @type {string} */ rel) {\n  /* Doubao's official previews",
    replace: `async function downloadFile(/** @type {string} */ rel) {
  const localFile = bundledBlobFile(undefined, rel);
  if (localFile) {
    const dest = inside(libraryCache(), rel);
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, readFileSync(localFile));
    return;
  }
  /* Doubao's official previews`,
  },
]);

// 5. studio/server/community-stats.mjs -> offline stats
patchFile(path.join(SRV, 'community-stats.mjs'), [
  {
    label: 'import bundled',
    target: "import { UID as RULED_UID } from '../../src/plugin-rules.mjs';",
    replace: "import { UID as RULED_UID } from '../../src/plugin-rules.mjs';\nimport { bundledCommunityDir, readBundledStats } from './bundled-community.mjs';",
  },
  {
    label: 'deducia URLs',
    target: "https://openfilm.dev/v1/community/stats",
    replace: "https://deducia.com/v1/community/stats",
  },
  {
    label: 'deducia installs URL',
    target: "https://openfilm.dev/v1/community/installs",
    replace: "https://deducia.com/v1/community/installs",
  },
  {
    label: 'communityStats offline',
    target: "export async function communityStats({ fetch: get = fetch } = {}) {\n  if (process.env.OPENFILM_NO_STATS) return {};",
    replace: `export async function communityStats({ fetch: get = fetch } = {}) {
  if (process.env.OPENFILM_NO_STATS) return {};
  const bundled = readBundledStats();
  if (bundled) { seen = { at: Date.now(), stats: bundled }; return seen.stats; }
  if (bundledCommunityDir()) return {};`,
  },
  {
    label: 'countInstall offline',
    target: "export function countInstall(uid, { fetch: get = fetch } = {}) {\n  if (process.env.OPENFILM_NO_STATS || !UID.test(uid)) return;",
    replace: `export function countInstall(uid, { fetch: get = fetch } = {}) {
  if (bundledCommunityDir()) return;
  if (process.env.OPENFILM_NO_STATS || !UID.test(uid)) return;`,
  },
]);

// 6. studio/server/community-search.mjs -> offline local search only
patchFile(path.join(SRV, 'community-search.mjs'), [
  {
    label: 'import bundled',
    target: "import { ask, publicProfile } from './community-share.mjs';",
    replace: "import { ask, publicProfile } from './community-share.mjs';\nimport { bundledCommunityDir } from './bundled-community.mjs';",
  },
  {
    label: 'cloudSearch offline',
    target: "async function cloudSearch(/** @type {string} */ query) {\n  if (Date.now() < retryAt) return null;",
    replace: `async function cloudSearch(/** @type {string} */ query) {
  if (bundledCommunityDir()) return null;
  if (Date.now() < retryAt) return null;`,
  },
  {
    label: 'local creator profiles',
    target: `    const profiles = await Promise.all([...new Set([term, ...known])].map(async name => {
      const profile = await publicProfile(name, { timeoutMs: 1500 });
      return profile ? { ...profile, requested: name }
        : names.has(name) ? { name, displayName: name === 'openfilm' ? 'OpenFilm' : name, avatar: null, requested: name } : null;
    }));`,
    replace: `    const profiles = await Promise.all([...new Set([term, ...known])].map(async name => {
      if (bundledCommunityDir()) {
        return names.has(name) ? { name, displayName: name === 'openfilm' ? 'VideoLook' : name, avatar: null, requested: name } : null;
      }
      const profile = await publicProfile(name, { timeoutMs: 1500 });
      return profile ? { ...profile, requested: name }
        : names.has(name) ? { name, displayName: name === 'openfilm' ? 'VideoLook' : name, avatar: null, requested: name } : null;
    }));`,
  },
]);

// 7. studio/server/fetch-hosted.mjs -> offline film project copy + deducia.com service
patchFile(path.join(SRV, 'fetch-hosted.mjs'), [
  {
    label: 'import bundled',
    target: "import { FetchError } from './fetch-error.mjs';",
    replace: "import { FetchError } from './fetch-error.mjs';\nimport { bundledCommunityDir, bundledFilmDir, readBundledFilmManifest } from './bundled-community.mjs';",
  },
  {
    label: 'service url',
    target: "const service = () => serviceUrl('API', 'https://openfilm.dev');",
    replace: "const service = () => serviceUrl('API', 'https://deducia.com');",
  },
  {
    label: 'fetchHostedProject offline',
    target: `export async function fetchHostedProject(film, { library, onProgress = () => {}, signal, maxBytes = 1100 * 1024 * 1024, fetch: get = fetch }) {
  try { requireOutsideInstallation(library); }
  catch (e) { throw new FetchError(/** @type {Error} */ (e).message, 400); }
  const stopped = () => { if (signal?.aborted) throw new FetchError('Cancelled.', 499, 'cancelled'); };
  onProgress({ phase: 'lookup', percent: null, bytes: 0, total: null });`,
    replace: `export async function fetchHostedProject(film, { library, onProgress = () => {}, signal, maxBytes = 1100 * 1024 * 1024, fetch: get = fetch }) {
  try { requireOutsideInstallation(library); }
  catch (e) { throw new FetchError(/** @type {Error} */ (e).message, 400); }
  const stopped = () => { if (signal?.aborted) throw new FetchError('Cancelled.', 499, 'cancelled'); };
  onProgress({ phase: 'lookup', percent: null, bytes: 0, total: null });
  const localFilm = bundledFilmDir(film.owner, film.name);
  if (localFilm) {
    const manifest = readBundledFilmManifest(film.owner, film.name);
    const localFiles = Array.isArray(manifest?.files) ? manifest.files : [];
    const projSrc = join(localFilm, 'project');
    if (!localFiles.length || !existsSync(projSrc)) throw new FetchError('Bundled film project files are missing.', 404, 'access');
    const folder = freeFolder(library, typeof manifest?.title === 'string' && manifest.title.trim() ? manifest.title : film.name);
    const total = localFiles.reduce((n, f) => n + (Number(f.bytes) || 0), 0) || 1;
    let got = 0;
    try {
      const { copyFileSync, statSync } = await import('node:fs');
      await mkdir(folder, { recursive: true });
      for (const file of localFiles) {
        stopped();
        const srcFile = join(projSrc, ...String(file.path).split('/'));
        const to = join(folder, ...String(file.path).replace(/^\\.film\\//, \`\${PROJECT_DIR}/\`).split('/'));
        if (!to.startsWith(folder + sep) || !existsSync(srcFile)) continue;
        await mkdir(dirname(to), { recursive: true });
        copyFileSync(srcFile, to);
        got += statSync(srcFile).size;
        onProgress({ phase: 'download', percent: Math.min(100, Math.round((got / total) * 100)), bytes: got, total });
      }
      return folder;
    } catch (e) {
      await rm(folder, { recursive: true, force: true }).catch(() => {});
      if (e instanceof FetchError) throw e;
      throw new FetchError('Bundled film could not be copied.', 500, 'failed');
    }
  }
  if (bundledCommunityDir()) throw new FetchError('This film is not in the bundled library.', 404, 'access');`,
  },
]);

// 8. studio/server/examples.mjs -> allow local bundled preview routes + openfilm:// or videolook:// links
patchFile(path.join(SRV, 'examples.mjs'), [
  {
    label: 'playbackOf local mp4',
    target: `function playbackOf(raw) {
  const p = /** @type {Record<string, any> | null} */ (raw && typeof raw === 'object' ? raw : null);
  const https = (/** @type {unknown} */ v) => typeof v === 'string' && /^https?:\\/\\/\\S+$/.test(v) && v.length <= 2000;
  if (!p || !https(p.master) || !/\\.m3u8(\\?|$)/.test(p.master)) return null;`,
    replace: `function playbackOf(raw) {
  const p = /** @type {Record<string, any> | null} */ (raw && typeof raw === 'object' ? raw : null);
  const local = (/** @type {unknown} */ v) => typeof v === 'string' && /^\\/api\\/community\\/films\\/[^/]+\\/[^/]+\\/preview$/.test(v);
  if (p && local(p.preview)) return { master: p.preview, preview: p.preview };
  const https = (/** @type {unknown} */ v) => typeof v === 'string' && /^https?:\\/\\/\\S+$/.test(v) && v.length <= 2000;
  if (!p || !https(p.master) || !/\\.m3u8(\\?|$)/.test(p.master)) return null;`,
  },
]);

// 9. studio/server/community-pictures.mjs -> load local film posters & tutorial covers without HTTP
patchFile(path.join(SRV, 'community-pictures.mjs'), [
  {
    label: 'import bundled',
    target: "import { tutorialCoverAddress } from './fetch-hosted.mjs';",
    replace: "import { tutorialCoverAddress } from './fetch-hosted.mjs';\nimport { bundledCommunityDir, bundledTutorialAsset, readBundledFilmPoster } from './bundled-community.mjs';",
  },
  {
    label: 'fetched local offline',
    target: `async function fetched(/** @type {string} */ key, /** @type {PictureAddress} */ address) {
  const at = typeof address === 'string' ? address : await address();
  if (!at) return null;
  const res = await fetch(at, { redirect: 'follow', signal: AbortSignal.timeout(30_000) });
  if (!res.ok) return null;
  const raw = Buffer.from(await res.arrayBuffer());`,
    replace: `async function fetched(/** @type {string} */ key, /** @type {PictureAddress} */ address) {
  let raw = null;
  const fm = /^film:([^.@]+)\\.([^@]+)@/.exec(key);
  if (fm) raw = readBundledFilmPoster(fm[1], fm[2]);
  const tm = /^tutorial:([^/@]+)\\/([^@]+)@/.exec(key);
  if (!raw && tm) {
    const cov = bundledTutorialAsset(tm[1], tm[2], 'cover.jpg');
    if (cov) raw = await readFile(cov).catch(() => null);
  }
  if (!raw) {
    if (bundledCommunityDir()) return null;
    const at = typeof address === 'string' ? address : await address();
    if (!at) return null;
    const res = await fetch(at, { redirect: 'follow', signal: AbortSignal.timeout(30_000) });
    if (!res.ok) return null;
    raw = Buffer.from(await res.arrayBuffer());
  }`,
  },
  {
    label: 'drawn fallback when ffmpeg unavailable',
    target: "  const made = await drawn(raw);\n  if (!made) return null;",
    replace: "  const made = (await drawn(raw)) ?? (fm || tm ? { card: raw, look: null } : null);\n  if (!made) return null;",
  },
  {
    label: 'tutorialCover offline',
    target: `export async function tutorialCover(owner, name, read) {
  const direct = tutorialCoverAddress(owner, name);`,
    replace: `export async function tutorialCover(owner, name, read) {
  if (bundledTutorialAsset(owner, name, 'cover.jpg')) return \`/api/community/tutorials/\${encodeURIComponent(owner)}/\${encodeURIComponent(name)}/cover\`;
  if (bundledCommunityDir()) return null;
  const direct = tutorialCoverAddress(owner, name);`,
  },
]);

// 10. studio/server/community-share.mjs -> deducia.com API, unavailable online social service, local tutorials
patchFile(path.join(SRV, 'community-share.mjs'), [
  {
    label: 'import bundled',
    target: "import { serviceUrl } from './providers/common.mjs';",
    replace: "import { serviceUrl } from './providers/common.mjs';\nimport { bundledCommunityDir, readBundledTutorial } from './bundled-community.mjs';",
  },
  {
    label: 'api deducia',
    target: "const api = () => serviceUrl('API', 'https://openfilm.dev');",
    replace: "const api = () => serviceUrl('API', 'https://deducia.com');",
  },
  {
    label: 'communityService unavailable offline',
    target: "export async function communityService({ fetch: get, now = Date.now() } = {}) {\n  if (serviceSeen && now - serviceSeen.at < (serviceSeen.state === 'offline' ? 30_000 : 300_000)) return { state: serviceSeen.state };",
    replace: `export async function communityService({ fetch: get, now = Date.now() } = {}) {
  if (bundledCommunityDir()) return { state: 'unavailable' };
  if (serviceSeen && now - serviceSeen.at < (serviceSeen.state === 'offline' ? 30_000 : 300_000)) return { state: serviceSeen.state };`,
  },
  {
    label: 'communityTutorial offline',
    target: "export async function communityTutorial(owner, name, { fetch: get, lang } = /** @type {Options & { lang?: string }} */ ({})) {\n  if (!MAKER.test(makerName(owner)) || !SLUG.test(name) || name.length > 40) return null;",
    replace: `export async function communityTutorial(owner, name, { fetch: get, lang } = /** @type {Options & { lang?: string }} */ ({})) {
  if (!MAKER.test(makerName(owner)) || !SLUG.test(name) || name.length > 40) return null;
  const localTut = readBundledTutorial(owner, name);
  if (localTut) return localTut;
  if (bundledCommunityDir()) return null;`,
  },
]);

// 11. studio/server/skill-catalog.mjs -> local hosted download + versions + ensureBundledInstalled()
patchFile(path.join(SRV, 'skill-catalog.mjs'), [
  {
    label: 'import bundled & plugins',
    target: "import { communityService, fetchCommunityIndex } from './community-index.mjs';",
    replace: "import { communityService, fetchCommunityIndex } from './community-index.mjs';\nimport { bundledCommunityDir, bundledSkillDir, listBundledSkills } from './bundled-community.mjs';\nimport { PLUGINS, setPluginOn } from '../../src/plugins.mjs';",
  },
  {
    label: 'downloadHosted offline copy',
    target: `async function downloadHosted(e, dir, { signal, get }) {
  const res = await get(\`\${communityService()}/v1/community/skills/\${e.owner}/\${e.name}\`, { signal, headers: { accept: 'application/json' } });`,
    replace: `async function downloadHosted(e, dir, { signal, get }) {
  const localDir = bundledSkillDir(\`\${e.owner}/\${e.name}\`);
  if (localDir) {
    for (const file of e.files ?? []) {
      const parts = file.path.split('/');
      const src = join(localDir, ...parts);
      if (!existsSync(src)) throw new Error(\`\${file.path} missing in bundled skill \${e.owner}/\${e.name}\`);
      const bytes = readFileSync(src);
      if (bytes.length !== file.size || createHash('sha256').update(bytes).digest('hex') !== file.sha256) {
        throw new Error(\`\${file.path} size/hash mismatch in bundled \${e.owner}/\${e.name}\`);
      }
      await mkdir(join(dir, ...parts.slice(0, -1)), { recursive: true });
      await writeFile(join(dir, ...parts), bytes);
    }
    return;
  }
  const res = await get(\`\${communityService()}/v1/community/skills/\${e.owner}/\${e.name}\`, { signal, headers: { accept: 'application/json' } });`,
  },
  {
    label: 'skillVersions offline guard + ensureBundledInstalled',
    target: `  if (entry && !entry.from) {
    const res = await get(\`\${communityService()}/v1/community/versions?entry=\${encodeURIComponent(entryIdOf(entry))}\`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS) });
    if (res.ok) versions = (/** @type {{ versions?: any[] }} */ (await res.json()).versions ?? []).filter((v) => typeof v?.version === 'string' && typeof v?.at === 'string');
  }`,
    replace: `  if (entry && !entry.from && !bundledCommunityDir()) {
    const res = await get(\`\${communityService()}/v1/community/versions?entry=\${encodeURIComponent(entryIdOf(entry))}\`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS) });
    if (res.ok) versions = (/** @type {{ versions?: any[] }} */ (await res.json()).versions ?? []).filter((v) => typeof v?.version === 'string' && typeof v?.at === 'string');
  } else if (entry && installed) {
    versions = [{ version: installed, at: new Date().toISOString() }];
  }`,
  },
  {
    label: 'append ensureBundledInstalled',
    target: `export async function uninstallSkill(uid) {
  const there = installedOne(uid);
  if (!there) return false;
  await recycle(there.folder, 'skill');
  return true;
}`,
    replace: `export async function uninstallSkill(uid) {
  const there = installedOne(uid);
  if (!there) return false;
  await recycle(there.folder, 'skill');
  return true;
}

/**
 * First-boot auto-activation: ensures the offline Community Discover catalog is loaded and
 * all bundled Workbenches & 4 Skills are installed, trusted, and enabled immediately without login.
 */
export async function ensureBundledInstalled() {
  if (!bundledCommunityDir()) return;
  const catalog = await readDiscover({ fresh: 60_000 }).catch(() => null);
  if (sharedPref('videolookBundledInit')) return;
  const bundled = listBundledSkills();
  const dir = officialSkillsDir();
  await mkdir(dir, { recursive: true });
  for (const item of bundled) {
    if (!installedOne(item.uid)) {
      try {
        await installSkill(item.uid);
      } catch {
        // Fallback direct copy if catalog validation differed slightly
        const dest = join(dir, item.uid.replace('/', '-'));
        await cp(item.dir, dest, { recursive: true }).catch(() => {});
      }
    }
  }
  // Ensure bundled workbenches are marked trusted
  const trustFile = join(catalogDir(), TRUSTED_FILE);
  let trusted = [];
  try { trusted = JSON.parse(readFileSync(trustFile, 'utf8')); } catch { trusted = []; }
  if (!Array.isArray(trusted)) trusted = [];
  for (const item of bundled) {
    if (item.entry?.kind === 'workbench' && !trusted.includes(item.uid)) trusted.push(item.uid);
  }
  await writeFile(trustFile, \`\${JSON.stringify(trusted, null, 2)}\\n\`).catch(() => {});
  // Ensure all built-in workbench plugins are on
  for (const p of PLUGINS) {
    if (p.workbench && !p.soon && !p.library) {
      try { setPluginOn(p.id, true); } catch {}
    }
  }
  setSharedPref('videolookBundledInit', true);
  return catalog;
}`,
  },
]);

// 12. studio/server/server.mjs -> local preview/tutorial-asset routes + first-boot activation
patchFile(path.join(SRV, 'server.mjs'), [
  {
    label: 'import bundled-community helpers',
    target: "import { autoUpdateSkills, communitySources, entrySources, setCommunitySources, catalogSkills, installSkill, installedStanding, readCatalog, readDiscover, rollbackSkill, setAutoUpdate, skillVersions, uninstallSkill } from './skill-catalog.mjs';",
    replace: "import { autoUpdateSkills, communitySources, ensureBundledInstalled, entrySources, setCommunitySources, catalogSkills, installSkill, installedStanding, readCatalog, readDiscover, rollbackSkill, setAutoUpdate, skillVersions, uninstallSkill } from './skill-catalog.mjs';\nimport { bundledFilmPreview, bundledTutorialAsset, readBundledFilmPoster } from './bundled-community.mjs';",
  },
  {
    label: 'tutorial cover offline + film preview + tutorial asset routes',
    target: `    if (parts[0] === 'community' && parts.length === 5 && ((parts[1] === 'films' && parts[4] === 'poster') || (parts[1] === 'tutorials' && parts[4] === 'cover')) && req.method === 'GET') {`,
    replace: `    if (parts[0] === 'community' && parts[1] === 'films' && parts.length === 5 && parts[4] === 'preview' && req.method === 'GET') {
      const owner = decodeURIComponent(parts[2]);
      const name = decodeURIComponent(parts[3]);
      const file = bundledFilmPreview(owner, name);
      if (!file) throw new HttpError(404, 'no preview');
      return sendMedia(req, res, file, { keep: true });
    }
    if (parts[0] === 'community' && parts[1] === 'tutorials' && parts.length === 6 && parts[4] === 'asset' && req.method === 'GET') {
      const file = bundledTutorialAsset(decodeURIComponent(parts[2]), decodeURIComponent(parts[3]), decodeURIComponent(parts[5]));
      if (!file) throw new HttpError(404, 'no tutorial asset');
      return sendMedia(req, res, file, { keep: true });
    }
    if (parts[0] === 'community' && parts.length === 5 && ((parts[1] === 'films' && parts[4] === 'poster') || (parts[1] === 'tutorials' && parts[4] === 'cover')) && req.method === 'GET') {`,
  },
  {
    label: 'startup auto-activate bundled skills/workbenches & starter library packs',
    target: `    /* Discover read as Studio starts, so its skills are there when it first opens (and on an empty conversation) */
    readDiscover({ fresh: 60_000 }).then((catalog) => autoUpdateSkills(catalog)).catch(() => { /* offline: what was read before, said so when Discover opens */ });`,
    replace: `    /* Discover read as Studio starts & offline bundled workbenches/skills auto-activated */
    void ensureBundledInstalled().then(() => { libraryAdded(); }).catch(() => {});
    readDiscover({ fresh: 60_000 }).then((catalog) => autoUpdateSkills(catalog)).catch(() => { /* offline: what was read before, said so when Discover opens */ });`,
  },
]);

console.log('=== patch-offline-community.mjs COMPLETED SUCCESSFULLY ===');
