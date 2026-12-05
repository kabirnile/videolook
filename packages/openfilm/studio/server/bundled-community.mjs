// @ts-check
/**
 * Local offline loader for the bundled VideoLook Community registry (`resources/community/`).
 * Eliminates all runtime network dependencies on deducia.com while keeping Studio features intact.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
let cachedDir = /** @type {string | null | undefined} */ (undefined);
let cachedBlobMap = /** @type {Record<string, string> | null} */ (null);

/** Locate the bundled offline `community` directory if present. @returns {string | null} */
export function bundledCommunityDir() {
  if (cachedDir !== undefined) {
    if (cachedDir && existsSync(cachedDir)) return cachedDir;
  }
  const candidates = [
    process.env.VIDEOLOOK_COMMUNITY_DIR,
    process.env.OPENFILM_COMMUNITY_DIR,
    process.resourcesPath ? join(process.resourcesPath, 'community') : null,
    join(HERE, '../../../../apps/desktop/resources/community'),
    join(HERE, '../../community'),
  ].filter(Boolean);
  for (const dir of candidates) {
    const abs = resolve(/** @type {string} */ (dir));
    if (existsSync(join(abs, '_studio', 'v1-community-index.json')) || existsSync(join(abs, 'index.json'))) {
      cachedDir = abs;
      return abs;
    }
  }
  cachedDir = null;
  return null;
}

/** @param {string} rel */
function insideBundled(rel) {
  const root = bundledCommunityDir();
  if (!root || !rel || rel.includes('\0')) return null;
  const clean = normalize(String(rel).replace(/^\.\//, '').split('/').join(sep));
  const at = resolve(root, clean);
  if (at !== root && !at.startsWith(root + sep)) return null;
  return at;
}

/** Read bundled `_studio/v1-community-index.json`. @returns {any | null} */
export function readBundledV1Index() {
  const file = insideBundled('_studio/v1-community-index.json');
  if (!file || !existsSync(file)) return null;
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return null; }
}

/** Read raw bytes of bundled `_studio/v2/catalog.json`. @returns {Buffer | null} */
export function readBundledV2CatalogBytes() {
  const file = insideBundled('_studio/v2/catalog.json');
  if (!file || !existsSync(file)) return null;
  try { return readFileSync(file); } catch { return null; }
}

/** Read and verify bundled v2 shard JSON. @param {string} sha @param {number} [bytes] */
export function readBundledV2Shard(sha, bytes) {
  if (!/^[a-f0-9]{64}$/.test(sha)) return null;
  const file = insideBundled(`_studio/v2/shards/${sha}.json`);
  if (!file || !existsSync(file)) return null;
  try {
    const data = readFileSync(file);
    if (bytes !== undefined && data.length !== bytes) return null;
    if (createHash('sha256').update(data).digest('hex') !== sha) return null;
    return JSON.parse(data.toString('utf8'));
  } catch { return null; }
}

/** Locate a bundled asset file on disk by its sha256 or relative library path. @param {string} [sha] @param {string} [rel] */
export function bundledBlobFile(sha, rel) {
  const root = bundledCommunityDir();
  if (!root) return null;
  if (!cachedBlobMap) {
    const mapFile = insideBundled('_studio/blob-map.json');
    if (mapFile && existsSync(mapFile)) {
      try { cachedBlobMap = JSON.parse(readFileSync(mapFile, 'utf8')); } catch { cachedBlobMap = {}; }
    } else cachedBlobMap = {};
  }
  if (sha && cachedBlobMap && typeof cachedBlobMap[sha] === 'string') {
    const hit = insideBundled(cachedBlobMap[sha]);
    if (hit && existsSync(hit)) return hit;
  }
  if (rel) {
    const direct = insideBundled(rel);
    if (direct && existsSync(direct)) return direct;
  }
  return null;
}

/** Read bundled `_studio/stats.json`. @returns {Record<string, { installs: number }> | null} */
export function readBundledStats() {
  const file = insideBundled('_studio/stats.json');
  if (!file || !existsSync(file)) return null;
  try {
    const raw = JSON.parse(readFileSync(file, 'utf8'));
    return raw?.stats && typeof raw.stats === 'object' ? raw.stats : null;
  } catch { return null; }
}

/** Resolve bundled skill/workbench folder path by uid (`owner/name`). @param {string} uid */
export function bundledSkillDir(uid) {
  if (typeof uid !== 'string' || !uid.includes('/')) return null;
  const idx = readBundledV1Index();
  const [owner, name] = uid.split('/');
  const entry = Array.isArray(idx?.skills) ? idx.skills.find((s) => `${s.owner}/${s.name}` === uid) : null;
  if (entry?.localDir) {
    const byEntry = insideBundled(entry.localDir);
    if (byEntry && existsSync(byEntry)) return byEntry;
  }
  for (const cat of ['skills', 'workbenches']) {
    const cand = insideBundled(`${cat}/${owner}__${name}`);
    if (cand && existsSync(cand)) return cand;
  }
  return null;
}

/** Return all bundled skill/workbench entries from `_studio/v1-community-index.json` that have local folders on disk. */
export function listBundledSkills() {
  const idx = readBundledV1Index();
  if (!Array.isArray(idx?.skills)) return [];
  const out = [];
  for (const s of idx.skills) {
    if (!s?.owner || !s?.name) continue;
    const uid = `${s.owner}/${s.name}`;
    const dir = bundledSkillDir(uid);
    if (dir) out.push({ uid, entry: s, dir });
  }
  return out;
}

/** Locate bundled film directory (`films/<owner>__${name}`). @param {string} owner @param {string} name */
export function bundledFilmDir(owner, name) {
  const dir = insideBundled(`films/${owner}__${name}`);
  return dir && existsSync(dir) ? dir : null;
}

/** Read bundled film manifest.json. @param {string} owner @param {string} name */
export function readBundledFilmManifest(owner, name) {
  const dir = bundledFilmDir(owner, name);
  if (!dir) return null;
  const mf = join(dir, 'manifest.json');
  if (!existsSync(mf)) return null;
  try { return JSON.parse(readFileSync(mf, 'utf8')); } catch { return null; }
}

/** Read bundled film poster JPEG bytes. @param {string} owner @param {string} name */
export function readBundledFilmPoster(owner, name) {
  const dir = bundledFilmDir(owner, name);
  if (!dir) return null;
  const poster = join(dir, 'poster.jpg');
  if (!existsSync(poster)) return null;
  try { return readFileSync(poster); } catch { return null; }
}

/** Locate bundled film preview.mp4 path if present. @param {string} owner @param {string} name */
export function bundledFilmPreview(owner, name) {
  const dir = bundledFilmDir(owner, name);
  if (!dir) return null;
  const pv = join(dir, 'preview.mp4');
  return existsSync(pv) ? pv : null;
}

/** Locate bundled tutorial directory (`_studio/tutorials/<owner>__<name>`). @param {string} owner @param {string} name */
export function bundledTutorialDir(owner, name) {
  const dir = insideBundled(`_studio/tutorials/${owner}__${name}`);
  return dir && existsSync(dir) ? dir : null;
}

/** Read bundled tutorial JSON with URLs rewritten to local Studio routes. @param {string} owner @param {string} name */
export function readBundledTutorial(owner, name) {
  const dir = bundledTutorialDir(owner, name);
  if (!dir) return null;
  const file = join(dir, 'tutorial.json');
  if (!existsSync(file)) return null;
  try {
    const t = JSON.parse(readFileSync(file, 'utf8'));
    if (typeof t.cover === 'string' && t.cover.startsWith('./')) {
      t.cover = `/api/community/tutorials/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/cover`;
    }
    if (Array.isArray(t.pictures)) {
      t.pictures = t.pictures.map((p) => ({
        ...p,
        url: typeof p?.url === 'string' && p.url.startsWith('./')
          ? `/api/community/tutorials/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/asset/${encodeURIComponent(p.url.slice(2))}`
          : p?.url,
      }));
    }
    return t;
  } catch { return null; }
}

/** Read bundled tutorial cover or inline asset file path. @param {string} owner @param {string} name @param {string} asset */
export function bundledTutorialAsset(owner, name, asset) {
  const dir = bundledTutorialDir(owner, name);
  if (!dir || !asset || asset.includes('/') || asset.includes('\\') || asset.includes('..')) return null;
  const at = join(dir, asset);
  return existsSync(at) ? at : null;
}
