import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

const OUT = 'E:\\VideoLook-Build\\community-raw\\bundled-community';
const SRC_PLUGINS = 'E:\\VideoLook-Build\\src\\plugins';
const STUDIO_RESOURCES_DST = 'E:\\VideoLook-Build\\src\\apps\\desktop\\resources\\community';
const BASE_SITE = 'https://openfilm.dev';

const CATEGORIES = [
  'films', 'workbenches', 'skills', 'connectors',
  'templates', 'text', 'stickers', 'effects',
  'transitions', 'filters', 'sounds', 'music',
];

const TEXT_EXTS = new Set([
  '.json', '.md', '.txt', '.html', '.htm', '.css', '.js', '.mjs', '.cjs', '.ts', '.tsx',
  '.svg', '.xml', '.yml', '.yaml', '.vtt', '.srt', '.csv', '.glsl', '.frag', '.vert',
]);

const LIGHT_STARTER_PACKS = new Set([
  'openfilm/clip-motions',
  'openfilm/covers',
  'openfilm/effects-mood',
  'openfilm/effects-style',
  'openfilm/filters-basic',
  'openfilm/filters-style',
  'openfilm/stickers',
  'openfilm/templates',
  'openfilm/text-motions',
  'openfilm/text-templates',
  'openfilm/transitions-basic',
  'openfilm/transitions-style',
  'openfilm/word-art',
]);

function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

function scrubText(str) {
  if (typeof str !== 'string') return str;
  let s = str;
  // 1. Replace https://openfilm.dev/community/... with clean local relative paths
  s = s.replace(/https?:\/\/openfilm\.dev\/community\/?/gi, './');
  // 2. Replace all other openfilm.dev URLs (including subdomains like assets.openfilm.dev) with https://deducia.com
  s = s.replace(/https?:\/\/(?:[a-z0-9-]+\.)*openfilm\.dev(?:\/[^\s"'`<>)\]]*)?/gi, 'https://deducia.com');
  s = s.replace(/\bopenfilm\.dev\b/gi, 'deducia.com');
  // 3. Replace GitHub repo links
  s = s.replace(/https?:\/\/github\.com\/openfilm\/openfilm(?:\/[^\s"'`<>)\]]*)?/gi, 'https://deducia.com');
  s = s.replace(/https?:\/\/github\.com\/openfilm\b/gi, 'https://deducia.com');
  s = s.replace(/openfilm:\/\//gi, 'videolook://');
  // 4. Replace @openfilm with @deducia
  s = s.replace(/@openfilm\b/gi, '@deducia');
  // 5. Replace author "OpenFilm" & user-facing "OpenFilm"
  s = s.replace(/"author"\s*:\s*"OpenFilm"/g, '"author": "Deducia Inc."');
  s = s.replace(/"name"\s*:\s*"OpenFilm"/g, '"name": "Deducia Inc."');
  s = s.replace(/OpenFilm Studio/g, 'VideoLook Studio');
  s = s.replace(/OpenFilm/g, 'VideoLook');
  return s;
}

function scrubJsonDeep(val, keyName = '') {
  if (typeof val === 'string') {
    // Preserve internal identifiers that must stay valid for plugin/catalog schemas
    if (keyName === 'via' && val === 'openfilm') return val;
    if (keyName === 'id' && /^[a-z0-9_-]+\/[a-z0-9_-]+$/.test(val)) return val;
    if (keyName === 'group' && /^[a-z0-9_-]+\/[a-z0-9_-]+$/.test(val)) return val;
    if (keyName === 'pack' && /^[a-z0-9_-]+\/[a-z0-9_-]+$/.test(val)) return val;
    if (keyName === 'by' && val === 'openfilm') return val;
    if (keyName === 'owner' && val === 'openfilm') return val;
    if (keyName === 'starter') return val;
    if (keyName === 'uses' || keyName === 'film' || keyName === 'uid') return val;
    return scrubText(val);
  }
  if (Array.isArray(val)) {
    if (keyName === 'starter' || keyName === 'uses') return val;
    if (keyName === 'items' && val.every(x => typeof x === 'string')) return val;
    return val.map(v => scrubJsonDeep(v, keyName));
  }
  if (val && typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      const nk = k === 'dev.openfilm' ? k : k;
      out[nk] = scrubJsonDeep(v, k);
    }
    return out;
  }
  return val;
}

async function fetchWithRetry(url, opts = {}, tries = 4) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(opts.timeout || 45000), ...opts });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return res;
    } catch (e) {
      lastErr = e;
      await new Promise(r => setTimeout(r, 400 * (i + 1)));
    }
  }
  throw lastErr;
}

async function downloadBuffer(url, expectedSha = null, cachedPath = null, allowTextCache = false) {
  if (cachedPath && fs.existsSync(cachedPath)) {
    const existing = fs.readFileSync(cachedPath);
    if (expectedSha && sha256(existing) === expectedSha) return existing;
    if (allowTextCache && TEXT_EXTS.has(path.extname(cachedPath).toLowerCase()) && !/openfilm\.dev/i.test(existing.toString('utf8'))) {
      return existing;
    }
  }
  let lastErr;
  for (let i = 0; i < 6; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(180000) });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (expectedSha && sha256(buf) !== expectedSha) {
        throw new Error(`SHA256 mismatch for ${url}`);
      }
      return buf;
    } catch (e) {
      lastErr = e;
      await new Promise(r => setTimeout(r, 800 * (i + 1)));
    }
  }
  throw lastErr;
}

async function mapPool(items, concurrency, fn) {
  const queue = [...items];
  const results = [];
  const workers = Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
    while (queue.length) {
      const item = queue.shift();
      results.push(await fn(item));
    }
  });
  await Promise.all(workers);
  return results;
}

async function ensureDir(dir) {
  await fsp.mkdir(dir, { recursive: true });
}

function writeFileClean(filePath, bufOrStr) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, bufOrStr);
}

function maybeScrubFileBuffer(relPath, buf) {
  const ext = path.extname(relPath).toLowerCase();
  if (!TEXT_EXTS.has(ext)) return buf;
  const txt = buf.toString('utf8');
  // Avoid breaking film.html internal CSS/JS tokens like window.openfilm? No, only scrub URLs/OpenFilm branding
  const scrubbed = ext === '.json'
    ? (() => { try { return JSON.stringify(scrubJsonDeep(JSON.parse(txt)), null, 2) + '\n'; } catch { return scrubText(txt); } })()
    : scrubText(txt);
  return Buffer.from(scrubbed, 'utf8');
}

function slugToFolder(slug) {
  // owner/name -> owner__name
  return slug.replace(/^\/community\//, '').replace(/\/$/, '').replace(/\//g, '__');
}

console.log('=== Phase 4: Fetching OpenFilm Community Offline Bundle (Resumable) ===');
await ensureDir(OUT);
for (const c of CATEGORIES) await ensureDir(path.join(OUT, c));
await ensureDir(path.join(OUT, '_studio', 'v2', 'shards'));
await ensureDir(path.join(OUT, '_studio', 'starter'));
await ensureDir(path.join(OUT, '_studio', 'tutorials'));

// 1. Crawl the 12 official category pages on https://openfilm.dev/community/
const webListings = {};
const allSlugs = new Set();
for (const cat of CATEGORIES) {
  const html = await (await fetchWithRetry(`${BASE_SITE}/community/${cat}/`)).text();
  const links = [...html.matchAll(/href="(\/community\/[^"]+\/)"/g)].map(m => m[1]);
  const items = [...new Set(links)]
    .map(u => u.replace(/^\/community\//, '').replace(/\/$/, ''))
    .filter(s => s.split('/').length === 2);
  webListings[cat] = items;
  for (const s of items) allSlugs.add(s);
  console.log(`Category ${cat.padEnd(12)}: ${items.length} items`);
}
const totalWebCount = Object.values(webListings).reduce((a, b) => a + b.length, 0);
console.log(`Total items across 12 web categories: ${totalWebCount}`);

// 2. Fetch core API indexes
const rawIndex = await (await fetchWithRetry(`${BASE_SITE}/v1/community/index`)).json();
const rawV2Catalog = await (await fetchWithRetry(`${BASE_SITE}/library/community/v2/catalog.json`)).json();
let rawStats = { stats: {} };
try { rawStats = await (await fetchWithRetry(`${BASE_SITE}/v1/community/stats`)).json(); } catch {}

// Index all v2 packs & shards
const v2PackMap = new Map();
const v2ItemBySlug = new Map(); // slug -> { pack, item, shard }
const blobCache = new Map(); // origSha256 -> { relPath, newSha256, bytes }
const blobMap = {}; // newSha256 (and origSha256) -> relPath inside OUT

const communityAssetSlugs = new Set([
  ...webListings.templates, ...webListings.text, ...webListings.stickers,
  ...webListings.effects, ...webListings.transitions, ...webListings.filters,
  ...webListings.sounds, ...webListings.music,
]);

// Download all shards from v2 catalog so we find every matching pack & starter pack
const relevantV2Packs = [];
await mapPool(rawV2Catalog.packs, 8, async (pack) => {
  const shardBuf = await downloadBuffer(`${BASE_SITE}/library/community/v2/shards/${pack.shard.sha256}.json`, pack.shard.sha256);
  const shard = JSON.parse(shardBuf.toString('utf8'));
  v2PackMap.set(pack.id, { pack, shard });
  const hasCommunityItem = (shard.items || []).some(it => communityAssetSlugs.has(`${pack.by.toLowerCase()}/${it.id.split('/')[1]}`));
  if (hasCommunityItem || LIGHT_STARTER_PACKS.has(pack.id)) {
    relevantV2Packs.push({ pack, shard });
  }
});
console.log(`Matched ${relevantV2Packs.length} v2 packs (community + lightweight starter packs)`);

// Download all blobs for the 242 community assets + 13 lightweight starter packs
const downloadTasks = [];
for (const { pack, shard } of relevantV2Packs) {
  const owner = pack.by.toLowerCase();
  if (pack.cover?.sha256) {
    const rel = `_studio/starter/${pack.id.replace('/', '__')}/cover.jpg`;
    downloadTasks.push({ origSha: pack.cover.sha256, bytes: pack.cover.bytes, rel, scrub: false, targetRef: pack.cover });
  }
  for (const item of shard.items || []) {
    const [kind, slug] = item.id.split('/');
    const webCat = kind === 'sound' ? 'sounds'
      : kind === 'template' ? 'templates'
      : kind === 'sticker' ? 'stickers'
      : kind === 'effect' ? 'effects'
      : kind === 'transition' ? 'transitions'
      : kind === 'filter' ? 'filters'
      : kind === 'text' ? 'text'
      : kind === 'music' ? 'music' : null;
    const itemSlug = `${owner}/${slug}`;
    const isWeb263 = webCat && communityAssetSlugs.has(itemSlug) && webListings[webCat].includes(itemSlug);
    const baseRel = isWeb263
      ? `${webCat}/${owner}__${slug}`
      : `_studio/starter/${pack.id.replace('/', '__')}/${kind}__${slug}`;
    if (isWeb263) {
      v2ItemBySlug.set(itemSlug, { pack, item, baseRel, cat: webCat });
    }
    for (const [fKey, fMeta] of Object.entries(item.files || {})) {
      const rel = `${baseRel}/${fKey}`;
      downloadTasks.push({ origSha: fMeta.sha256, bytes: fMeta.bytes, rel, scrub: true, fileObj: fMeta });
    }
  }
}

console.log(`Downloading ${downloadTasks.length} v2 asset files...`);
let dlDone = 0;
await mapPool(downloadTasks, 16, async (t) => {
  const dest = path.join(OUT, t.rel);
  if (blobCache.has(t.origSha)) {
    const cached = blobCache.get(t.origSha);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(OUT, cached.relPath), dest);
    if (t.fileObj) {
      t.fileObj.sha256 = cached.newSha256;
      t.fileObj.bytes = cached.bytes;
    } else if (t.targetRef) {
      t.targetRef.sha256 = cached.newSha256;
      t.targetRef.bytes = cached.bytes;
    }
    blobMap[cached.newSha256] = t.rel;
    dlDone++;
    return;
  }
  const isText = TEXT_EXTS.has(path.extname(dest).toLowerCase());
  const existingOk = fs.existsSync(dest) && (() => {
    const b = fs.readFileSync(dest);
    if (!isText) return sha256(b) === t.origSha ? b : null;
    return !/openfilm\.dev/i.test(b.toString('utf8')) ? b : null;
  })();
  const clean = existingOk ?? (t.scrub
    ? maybeScrubFileBuffer(t.rel, await downloadBuffer(`${BASE_SITE}/library/community/v1/blobs/${t.origSha}`, t.origSha))
    : await downloadBuffer(`${BASE_SITE}/library/community/v1/blobs/${t.origSha}`, t.origSha));
  if (!existingOk) writeFileClean(dest, clean);
  const newSha = sha256(clean);
  const info = { relPath: t.rel, newSha256: newSha, bytes: clean.length };
  blobCache.set(t.origSha, info);
  blobMap[newSha] = t.rel;
  blobMap[t.origSha] = t.rel;
  if (t.fileObj) {
    t.fileObj.sha256 = newSha;
    t.fileObj.bytes = clean.length;
  } else if (t.targetRef) {
    t.targetRef.sha256 = newSha;
    t.targetRef.bytes = clean.length;
  }
  dlDone++;
  if (dlDone % 200 === 0) console.log(`  assets progress: ${dlDone}/${downloadTasks.length}`);
});
console.log(`Downloaded & scrubbed ${dlDone} asset files.`);

// Write sanitized manifest.json inside each of the 242 asset folders
for (const [slug, info] of v2ItemBySlug.entries()) {
  const manifest = scrubJsonDeep({
    id: slug,
    category: info.cat,
    pack: info.pack.id,
    itemId: info.item.id,
    name: info.item.name,
    about: info.item.about,
    by: info.item.by,
    license: info.item.license || info.pack.license || 'CC0-1.0',
    tags: info.item.tags,
    durationMs: info.item.durationMs,
    files: Object.keys(info.item.files || {}),
  });
  writeFileClean(path.join(OUT, info.baseRel, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
}

// Scrub and write v2 shards & v2 catalog.json
const bundledPacks = [];
for (const { pack, shard } of relevantV2Packs) {
  const cleanShard = scrubJsonDeep({
    ...shard,
    items: (shard.items || []).map(it => scrubJsonDeep(it)),
  });
  const shardBytes = Buffer.from(JSON.stringify(cleanShard) + '\n', 'utf8');
  const shardSha = sha256(shardBytes);
  writeFileClean(path.join(OUT, '_studio', 'v2', 'shards', `${shardSha}.json`), shardBytes);
  const cleanPack = scrubJsonDeep({
    ...pack,
    shard: { sha256: shardSha, bytes: shardBytes.length },
  });
  bundledPacks.push(cleanPack);
}
const bundledPackIds = new Set(bundledPacks.map(p => p.id));
const cleanV2Catalog = {
  version: 2,
  packs: bundledPacks,
  starter: (rawV2Catalog.starter || []).filter(id => bundledPackIds.has(id)),
};
writeFileClean(path.join(OUT, '_studio', 'v2', 'catalog.json'), JSON.stringify(cleanV2Catalog, null, 2) + '\n');
writeFileClean(path.join(OUT, '_studio', 'blob-map.json'), JSON.stringify(blobMap, null, 2) + '\n');

// 3. Download all hosted Skills (4) & Workbench (riverisbuilding/screening)
function hostedCommit(files) {
  const rows = [...files].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0)).map(f => [f.path, f.size, f.sha256]);
  return createHash('sha256').update(JSON.stringify(rows)).digest('hex').slice(0, 40);
}

const hostedSkillEntries = (rawIndex.skills || []).filter(s => Array.isArray(s.files) && s.files.length > 0);
const updatedIndexSkills = [];
for (const s of rawIndex.skills || []) {
  if (!Array.isArray(s.files) || s.files.length === 0) {
    updatedIndexSkills.push(scrubJsonDeep(s));
    continue;
  }
  const cat = s.kind === 'workbench' ? 'workbenches' : 'skills';
  const folderName = `${s.owner}__${s.name}`;
  const itemDir = path.join(OUT, cat, folderName);
  await ensureDir(itemDir);
  const detail = await (await fetchWithRetry(`${BASE_SITE}/v1/community/skills/${s.owner}/${s.name}`)).json();
  const servedFiles = detail.skill?.files || [];
  const newFiles = [];
  for (const f of s.files) {
    const hit = servedFiles.find(sf => sf.path === f.path && sf.sha256 === f.sha256);
    if (!hit) throw new Error(`Missing served file ${f.path} for ${s.owner}/${s.name}`);
    const raw = await downloadBuffer(hit.url, f.sha256);
    const clean = maybeScrubFileBuffer(f.path, raw);
    writeFileClean(path.join(itemDir, ...f.path.split('/')), clean);
    newFiles.push({ path: f.path, size: clean.length, sha256: sha256(clean) });
  }
  const commit = hostedCommit(newFiles);
  writeFileClean(path.join(itemDir, '.source.json'), JSON.stringify({
    via: 'openfilm',
    owner: s.owner,
    commit,
    version: s.version,
  }, null, 2) + '\n');
  writeFileClean(path.join(itemDir, 'manifest.json'), JSON.stringify(scrubJsonDeep({
    id: `${s.owner}/${s.name}`,
    category: cat,
    kind: s.kind || 'skill',
    name: s.name,
    owner: s.owner,
    version: s.version,
    commit,
    files: newFiles,
  }), null, 2) + '\n');
  updatedIndexSkills.push({
    ...scrubJsonDeep(s),
    files: newFiles,
    commit,
    localDir: `${cat}/${folderName}`,
  });
  console.log(`Downloaded ${cat}: ${s.owner}/${s.name} (${newFiles.length} files)`);
}

// 4. Populate built-in Workbenches (openfilm/edit, openfilm/canvas, openfilm/screening, openfilm/color) + 6 Connectors
async function fetchWebItemMeta(slug) {
  const html = await (await fetchWithRetry(`${BASE_SITE}/community/${slug}/`)).text();
  const title = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1]?.replace(/<[^>]+>/g, '').trim() || slug.split('/')[1];
  const desc = /<meta name="description" content="([^"]*)"/.exec(html)?.[1] || '';
  return { title: scrubText(title), description: scrubText(desc) };
}

for (const slug of webListings.workbenches) {
  if (slug === 'riverisbuilding/screening') continue;
  const dir = path.join(OUT, 'workbenches', slugToFolder(slug));
  await ensureDir(dir);
  const meta = await fetchWebItemMeta(slug);
  const pluginSrc = slug === 'openfilm/edit' ? 'cut'
    : slug === 'openfilm/canvas' ? 'canvas'
    : slug === 'openfilm/screening' ? null : null;
  if (pluginSrc && fs.existsSync(path.join(SRC_PLUGINS, pluginSrc))) {
    await fsp.cp(path.join(SRC_PLUGINS, pluginSrc), dir, {
      recursive: true,
      filter: (src) => !src.includes('node_modules') && !src.includes(`${path.sep}test`),
    });
    // scrub copied text files in workbench folder
    for (const entry of fs.readdirSync(dir, { recursive: true })) {
      const full = path.join(dir, entry);
      if (fs.statSync(full).isFile() && TEXT_EXTS.has(path.extname(full).toLowerCase())) {
        fs.writeFileSync(full, maybeScrubFileBuffer(full, fs.readFileSync(full)));
      }
    }
  } else if (slug === 'openfilm/screening' && fs.existsSync(path.join(OUT, 'workbenches', 'riverisbuilding__screening'))) {
    await fsp.cp(path.join(OUT, 'workbenches', 'riverisbuilding__screening'), dir, { recursive: true });
  }
  writeFileClean(path.join(dir, 'manifest.json'), JSON.stringify({
    id: slug,
    category: 'workbenches',
    title: meta.title,
    description: meta.description,
    author: 'Deducia Inc.',
    builtin: slug !== 'openfilm/color',
  }, null, 2) + '\n');
  console.log(`Bundled workbench: ${slug}`);
}

for (const slug of webListings.connectors) {
  const name = slug.split('/')[1];
  const dir = path.join(OUT, 'connectors', slugToFolder(slug));
  await ensureDir(dir);
  const srcDir = path.join(SRC_PLUGINS, name);
  if (fs.existsSync(srcDir)) {
    await fsp.cp(srcDir, dir, {
      recursive: true,
      filter: (src) => !src.includes('node_modules') && !src.includes(`${path.sep}test`),
    });
    for (const entry of fs.readdirSync(dir, { recursive: true })) {
      const full = path.join(dir, entry);
      if (fs.statSync(full).isFile() && TEXT_EXTS.has(path.extname(full).toLowerCase())) {
        fs.writeFileSync(full, maybeScrubFileBuffer(full, fs.readFileSync(full)));
      }
    }
  }
  const meta = await fetchWebItemMeta(slug);
  writeFileClean(path.join(dir, 'manifest.json'), JSON.stringify({
    id: slug,
    category: 'connectors',
    title: meta.title,
    description: meta.description,
    author: 'Deducia Inc.',
  }, null, 2) + '\n');
  console.log(`Bundled connector: ${slug}`);
}

// 5. Download all 6 Films (posters, previews if <=15MB, and full project files without render)
const filmSet = new Set(webListings.films);
const updatedExamples = [];
for (const ex of rawIndex.examples || []) {
  const slug = `${ex.owner}/${ex.name}`;
  if (!filmSet.has(slug)) continue;
  const dir = path.join(OUT, 'films', `${ex.owner}__${ex.name}`);
  const projDir = path.join(dir, 'project');
  await ensureDir(projDir);
  // Download poster
  if (!fs.existsSync(path.join(dir, 'poster.jpg'))) {
    try {
      const posterBuf = await downloadBuffer(`${BASE_SITE}/v1/community/films/${slug}/poster`);
      writeFileClean(path.join(dir, 'poster.jpg'), posterBuf);
    } catch (e) {
      console.warn(`Poster warning for ${slug}: ${e.message}`);
    }
  }
  // Download playback preview if reasonable size
  let hasPreview = fs.existsSync(path.join(dir, 'preview.mp4'));
  if (!hasPreview && ex.playback?.preview) {
    try {
      const head = await fetch(ex.playback.preview, { method: 'HEAD', signal: AbortSignal.timeout(15000) });
      const len = Number(head.headers.get('content-length') || 0);
      if (len > 0 && len <= 20 * 1024 * 1024) {
        const pv = await downloadBuffer(ex.playback.preview);
        writeFileClean(path.join(dir, 'preview.mp4'), pv);
        hasPreview = true;
      }
    } catch {}
  }
  // Download project files (excluding huge pre-rendered video)
  const detail = await (await fetchWithRetry(`${BASE_SITE}/v1/community/films/${slug}`)).json();
  const listed = detail.film || {};
  const render = listed.render;
  const files = (listed.files || []).filter(f => f.path !== render);
  console.log(`Downloading film ${slug} (${files.length} project files)...`);
  const scrubbedFiles = [];
  await mapPool(files, 6, async (f) => {
    const outPath = path.join(projDir, ...f.path.split('/'));
    const isText = TEXT_EXTS.has(path.extname(outPath).toLowerCase());
    let clean = null;
    if (fs.existsSync(outPath)) {
      const b = fs.readFileSync(outPath);
      if (!isText && sha256(b) === f.sha256) clean = b;
      else if (isText && !/openfilm\.dev/i.test(b.toString('utf8'))) clean = b;
    }
    if (!clean) {
      const raw = await downloadBuffer(f.url, f.sha256);
      clean = maybeScrubFileBuffer(f.path, raw);
      writeFileClean(outPath, clean);
    }
    scrubbedFiles.push({ path: f.path, bytes: clean.length, sha256: sha256(clean) });
  });
  const rows = [...scrubbedFiles].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0)).map(f => [f.path, f.bytes, f.sha256]);
  const newManifestSha = sha256(Buffer.from(JSON.stringify(rows)));
  const totalBytes = scrubbedFiles.reduce((a, b) => a + b.bytes, 0);
  const manifest = scrubJsonDeep({
    id: slug,
    category: 'films',
    title: listed.title || ex.title,
    description: ex.description || '',
    owner: ex.owner,
    name: ex.name,
    duration: ex.duration,
    categoryTag: ex.category || null,
    manifest: newManifestSha,
    files: scrubbedFiles,
    poster: 'poster.jpg',
    preview: hasPreview ? 'preview.mp4' : null,
  });
  writeFileClean(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  updatedExamples.push({
    ...scrubJsonDeep(ex),
    hosted: {
      ...(ex.hosted || {}),
      files: scrubbedFiles.length,
      bytes: totalBytes,
      manifest: newManifestSha,
    },
    ...(hasPreview ? { playback: { master: `/api/community/films/${ex.owner}/${ex.name}/preview`, preview: `/api/community/films/${ex.owner}/${ex.name}/preview` } } : { playback: undefined }),
  });
}

// 6. Fetch tutorials (posts) + covers for offline Posts tab
const updatedTutorials = [];
for (const tut of rawIndex.tutorials || []) {
  const slug = `${tut.owner}/${tut.name}`;
  const tutDir = path.join(OUT, '_studio', 'tutorials', `${tut.owner}__${tut.name}`);
  await ensureDir(tutDir);
  try {
    const res = await fetchWithRetry(`${BASE_SITE}/v1/community/tutorials/${tut.owner}/${tut.name}`);
    const j = await res.json();
    if (j.tutorial) {
      if (j.tutorial.cover) {
        try {
          const cov = await downloadBuffer(j.tutorial.cover);
          writeFileClean(path.join(tutDir, 'cover.jpg'), cov);
          j.tutorial.cover = `./cover.jpg`;
        } catch {}
      }
      const pics = [];
      for (let i = 0; i < (j.tutorial.pictures || []).length; i++) {
        const p = j.tutorial.pictures[i];
        try {
          const pb = await downloadBuffer(p.url);
          const pname = path.basename(p.path) || `pic-${i}.jpg`;
          writeFileClean(path.join(tutDir, pname), pb);
          pics.push({ path: p.path, url: `./${pname}` });
        } catch {}
      }
      j.tutorial.pictures = pics;
      writeFileClean(path.join(tutDir, 'tutorial.json'), JSON.stringify(scrubJsonDeep(j.tutorial), null, 2) + '\n');
    }
  } catch (e) {
    console.warn(`Tutorial warning ${slug}: ${e.message}`);
  }
  updatedTutorials.push(scrubJsonDeep(tut));
}

// 7. Write sanitized _studio/v1-community-index.json + _studio/stats.json
const cleanV1Index = {
  version: 1,
  skills: updatedIndexSkills,
  revoked: [],
  examples: updatedExamples,
  news: (rawIndex.news || []).map(n => scrubJsonDeep(n)),
  tutorials: updatedTutorials,
  trusted: rawIndex.trusted || ['riverisbuilding/screening'],
  trustedSigned: rawIndex.trustedSigned || null,
  replaced: rawIndex.replaced || {},
  featured: scrubJsonDeep(rawIndex.featured || { shelves: [], makers: [], pins: [] }),
};
writeFileClean(path.join(OUT, '_studio', 'v1-community-index.json'), JSON.stringify(cleanV1Index, null, 2) + '\n');
writeFileClean(path.join(OUT, '_studio', 'stats.json'), JSON.stringify(rawStats, null, 2) + '\n');

// 8. Build master index.json across all 12 categories (exact 263 items)
const masterCategories = {};
let countedTotal = 0;
for (const cat of CATEGORIES) {
  const slugs = webListings[cat];
  masterCategories[cat] = slugs.map(slug => {
    const folder = `${cat}/${slugToFolder(slug)}`;
    const mPath = path.join(OUT, folder, 'manifest.json');
    let title = slug.split('/')[1];
    if (fs.existsSync(mPath)) {
      try {
        const m = JSON.parse(fs.readFileSync(mPath, 'utf8'));
        title = (typeof m.name === 'object' ? m.name.en : m.name) || m.title || title;
      } catch {}
    }
    countedTotal++;
    return {
      id: slug,
      category: cat,
      path: `./${folder}`,
      manifest: `./${folder}/manifest.json`,
      title: scrubText(String(title)),
    };
  });
}

const masterIndex = {
  version: 1,
  brand: 'VideoLook',
  publisher: 'Deducia Inc.',
  website: 'https://deducia.com',
  generatedAt: new Date().toISOString(),
  totalItems: countedTotal,
  categoryCounts: Object.fromEntries(CATEGORIES.map(c => [c, masterCategories[c].length])),
  categories: masterCategories,
};
writeFileClean(path.join(OUT, 'index.json'), JSON.stringify(masterIndex, null, 2) + '\n');

// 9. Zero-leak audit for openfilm.dev inside OUT
let leaks = 0;
for (const rel of fs.readdirSync(OUT, { recursive: true })) {
  const full = path.join(OUT, rel);
  if (!fs.statSync(full).isFile()) continue;
  if (!TEXT_EXTS.has(path.extname(full).toLowerCase())) continue;
  const txt = fs.readFileSync(full, 'utf8');
  if (/openfilm\.dev/i.test(txt)) {
    console.error('LEAK_FOUND:', rel);
    leaks++;
  }
}
console.log(`\n=== SUMMARY ===`);
console.log(`TOTAL_BUNDLED_ITEMS=${countedTotal}`);
console.log(`CATEGORY_COUNTS=${JSON.stringify(masterIndex.categoryCounts)}`);
console.log(`OPENFILM_DEV_LEAKS=${leaks}`);
if (leaks > 0) throw new Error(`Found ${leaks} openfilm.dev leaks in community bundle!`);

// 10. Copy into src/apps/desktop/resources/community
await fsp.rm(STUDIO_RESOURCES_DST, { recursive: true, force: true });
await fsp.cp(OUT, STUDIO_RESOURCES_DST, { recursive: true });
console.log(`Copied offline community bundle to ${STUDIO_RESOURCES_DST}`);
