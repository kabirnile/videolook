#!/usr/bin/env python3
"""Pexels search, conservative technical filtering, review and delivery. Stdlib only."""
import argparse
import ctypes
import getpass
import hashlib
import html
import json
import math
import os
from pathlib import Path
import shutil
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

sys.path.insert(0, str(Path(__file__).resolve().parent))
from asset_library import Library
from portable_paths import library_root, store_manifest, load_run
from safe_http import api_open, media_open, validate_url, MEDIA_HOSTS, attribution_link, redact
from search_consent import request_spec, batch_for, consume_confirmation
from search_preference import resolve_order, config_path, read_preferences, ORDERS

API = "https://api.pexels.com/v1/"
TTL = 86400


def read_json(p):
    return json.loads(Path(p).read_text(encoding="utf-8-sig"))


def write_json(p, data):
    p = Path(p)
    if isinstance(data,dict) and 'assets' in data and 'plan' in data and data.get('library_root'):
        data=store_manifest(data,p)
    p.parent.mkdir(parents=True, exist_ok=True)
    tmp = p.with_suffix(p.suffix + ".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(p)


def emit(data):
    print(json.dumps(data, ensure_ascii=False, separators=(",", ":")))


def credential_path():
    return Path(os.environ.get("LOCALAPPDATA", Path.home() / ".config")) / "PexelsAssets" / "api-key.dpapi"


def dpapi(data, decrypt=False):
    if os.name != "nt":
        raise ValueError("DPAPI requires Windows; use PEXELS_API_KEY on this OS")

    class Blob(ctypes.Structure):
        _fields_ = [("size", ctypes.c_ulong), ("data", ctypes.POINTER(ctypes.c_ubyte))]

    buffer = ctypes.create_string_buffer(data)
    source = Blob(len(data), ctypes.cast(buffer, ctypes.POINTER(ctypes.c_ubyte)))
    target = Blob()
    crypt = ctypes.WinDLL("crypt32", use_last_error=True)
    kernel = ctypes.WinDLL("kernel32", use_last_error=True)
    kernel.LocalFree.argtypes = [ctypes.c_void_p]
    kernel.LocalFree.restype = ctypes.c_void_p
    fn = crypt.CryptUnprotectData if decrypt else crypt.CryptProtectData
    fn.argtypes = [ctypes.POINTER(Blob), ctypes.c_void_p, ctypes.c_void_p,
                   ctypes.c_void_p, ctypes.c_void_p, ctypes.c_ulong, ctypes.POINTER(Blob)]
    fn.restype = ctypes.c_int
    if not fn(ctypes.byref(source), None, None, None, None, 1, ctypes.byref(target)):
        raise ValueError("Windows credential encryption/decryption failed")
    try:
        return ctypes.string_at(target.data, target.size)
    finally:
        kernel.LocalFree(target.data)


def get_key():
    key = os.environ.get("PEXELS_API_KEY", "").strip()
    if key:
        return key
    if os.name == "nt" and credential_path().exists():
        return dpapi(credential_path().read_bytes(), decrypt=True).decode().strip()
    raise ValueError("API Key not configured: set PEXELS_API_KEY or run set-key on Windows")


class APIError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


class Client:
    def __init__(self, cache, budget):
        self.cache = Path(cache)
        self.cache.mkdir(parents=True, exist_ok=True)
        self.budget = budget
        self.calls = 0
        self.hits = 0
        self.quota = {}

    def search(self, kind, query, per_page):
        url = request_spec(kind,query,per_page)['url']
        cache_path = self.cache / (hashlib.sha256(url.encode()).hexdigest() + ".json")
        try:
            saved = read_json(cache_path)
            if 0 <= time.time() - saved["time"] < TTL and saved["url"] == url:
                self.hits += 1
                return saved["data"]
        except (OSError, ValueError, KeyError, TypeError):
            pass
        # Budget counts actual HTTP attempts, including retries, not just logical queries.
        for attempt in range(2):
            if self.calls >= self.budget:
                raise APIError(0, "request_budget_exhausted")
            key = get_key()
            request = urllib.request.Request(url, headers={"Authorization": key, "User-Agent": "PexelsAssets/1.1"})
            self.calls += 1
            try:
                with api_open(request, timeout=25) as response:
                    data = redact(json.load(response),key)
                    self.quota = {k: redact(response.headers.get("X-Ratelimit-" + k),key)
                                  for k in ("Limit", "Remaining", "Reset")}
                write_json(cache_path, {"time": time.time(), "url": redact(url,key), "data": data})
                return data
            except urllib.error.HTTPError as error:
                status=error.code
                error.close()
                if status >= 500 and attempt == 0:
                    time.sleep(0.5)
                    continue
                raise APIError(status, "API HTTP " + str(status)) from None
            except (urllib.error.URLError, TimeoutError, OSError):
                if attempt == 0:
                    time.sleep(0.5)
                    continue
                raise APIError(0, "network_error_after_retry") from None
        raise APIError(0, "request_failed")


def number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value) and value > 0


def validate_plan(plan):
    if not isinstance(plan, dict) or not isinstance(plan.get("shots"), list) or not plan["shots"]:
        raise ValueError("plan.shots must be a nonempty array")
    for name, default, maximum in (("per_page", 20, 80), ("max_requests", 6, 24)):
        value = plan.get(name, default)
        if type(value) is not int or not 1 <= value <= maximum:
            raise ValueError(f"{name} must be 1..{maximum}")
    ids = set()
    for shot in plan["shots"]:
        if not isinstance(shot, dict) or not isinstance(shot.get("id"), str) or not shot["id"] or shot["id"] in ids:
            raise ValueError("shot IDs must be unique nonempty strings")
        ids.add(shot["id"])
        if shot.get("type") not in ("photo", "video"):
            raise ValueError("shot.type must be photo or video")
        if not isinstance(shot.get("queries"), list) or not shot["queries"]:
            raise ValueError("each shot needs queries")
        for query in shot["queries"]:
            if not isinstance(query, dict) or not isinstance(query.get("text"), str) or not query["text"].strip():
                raise ValueError("queries need nonempty text")
            if type(query.get("page", 1)) is not int or query.get("page", 1) < 1:
                raise ValueError("query.page must be a positive integer")
            if shot["type"] == "video" and query.get("color"):
                raise ValueError("color is photo-only")
        c = shot.get("constraints", {})
        allowed = {"target", "allow_crop", "allow_upscale", "native_orientation", "min_duration", "min_fps", "formats"}
        if not isinstance(c, dict) or set(c) - allowed:
            raise ValueError("unsupported constraints: " + str(set(c) - allowed if isinstance(c, dict) else c))
        if "target" in c and (not isinstance(c["target"], list) or len(c["target"]) != 2 or not all(number(n) for n in c["target"])):
            raise ValueError("target needs positive [width,height]")
        for flag in ("allow_crop", "allow_upscale"):
            if flag in c and type(c[flag]) is not bool:
                raise ValueError(flag + " must be boolean")
        if c.get("native_orientation") not in (None, "portrait", "landscape", "square"):
            raise ValueError("invalid native_orientation")
        for key in ("min_duration", "min_fps"):
            if key in c and not number(c[key]):
                raise ValueError(key + " must be positive")
        if "formats" in c and (not isinstance(c["formats"], list) or not c["formats"] or not all(isinstance(x, str) for x in c["formats"])):
            raise ValueError("formats must be nonempty MIME strings")
        if shot["type"] == "photo" and any(k in c for k in ("min_duration", "min_fps", "formats")):
            raise ValueError("duration, fps and formats constraints are video-only")
    if not isinstance(plan.get("exclude_ids", []), list) or not all(isinstance(x, str) for x in plan.get("exclude_ids", [])):
        raise ValueError("exclude_ids must be an array of short IDs")


def normalize(raw, kind):
    sid = ("P" if kind == "photo" else "V") + str(int(raw["id"]))
    author = raw if kind == "photo" else raw.get("user", {})
    return {"id": sid, "type": kind, "width": raw.get("width"), "height": raw.get("height"),
            "duration": raw.get("duration"), "source": raw.get("url", ""),
            "author": author.get("photographer" if kind == "photo" else "name", "Unknown"),
            "author_url": author.get("photographer_url" if kind == "photo" else "url", ""),
            "author_id": author.get("photographer_id" if kind == "photo" else "id"),
            "hint": raw.get("alt", "") if kind == "photo" else "",
            "preview_url": raw.get("src", {}).get("medium", "") if kind == "photo" else raw.get("image", ""),
            "original_url": raw.get("src", {}).get("original", "") if kind == "photo" else "",
            "files": raw.get("video_files", []) if kind == "video" else [], "matches": []}


def fit(width, height, c):
    """Return definite rejection, missing info, crop retained area. No content claims."""
    failures, unknown = [], []
    retain = 1.0
    if not (c.get("target") or c.get("native_orientation")):
        return failures, unknown, retain
    if not number(width) or not number(height):
        return [], ["dimensions_unknown"], retain
    ratio = width / height
    orientation = "square" if abs(ratio - 1) <= .01 else ("landscape" if ratio > 1 else "portrait")
    if c.get("native_orientation") and c["native_orientation"] != orientation:
        failures.append("native_orientation_mismatch")
    if c.get("target"):
        tw, th = c["target"]
        tr = tw / th
        retain = min(ratio / tr, tr / ratio)
        if not c.get("allow_crop", True) and abs(ratio / tr - 1) > .01:
            failures.append("aspect_ratio_requires_crop")
        if not c.get("allow_upscale", False) and min(width / tw, height / th) < 1 - 1e-9:
            failures.append("insufficient_resolution_after_crop")
    return failures, unknown, retain


def file_check(file, c):
    failures, unknown, retain = fit(file.get("width"), file.get("height"), c)
    if c.get("min_fps"):
        if not number(file.get("fps")):
            unknown.append("fps_unknown")
        elif file["fps"] < c["min_fps"]:
            failures.append("fps_too_low")
    if c.get("formats"):
        if not file.get("file_type"):
            unknown.append("format_unknown")
        elif file["file_type"] not in c["formats"]:
            failures.append("format_mismatch")
    return failures, unknown, retain


def assess(asset, c):
    failures, unknown = [], []
    retain = 1.0
    file_id = None
    if asset["type"] == "photo":
        failures, unknown, retain = fit(asset.get("width"), asset.get("height"), c)
    else:
        if c.get("min_duration"):
            if not number(asset.get("duration")):
                unknown.append("duration_unknown")
            elif asset["duration"] < c["min_duration"]:
                failures.append("total_duration_too_short")
        valid = []
        for file in asset.get("files", []):
            f, u, r = file_check(file, c)
            if not f and file.get("link"):
                area = (file.get("width") or 10**9) * (file.get("height") or 10**9)
                valid.append((len(u), -r, area, file, u))
        if not asset.get("files"):
            unknown.append("video_files_unknown")
        elif not valid:
            failures.append("no_file_meets_constraints")
        else:
            _, negative_r, _, chosen, u = min(valid, key=lambda v: v[:3])
            unknown += u
            retain = -negative_r
            file_id = chosen.get("id")
    return {"status": "rejected" if failures else ("unknown" if unknown else "passed"),
            "reasons": failures, "unknown": unknown, "crop_retained": round(retain, 4), "file_id": file_id}


def search(args):
    source=getattr(args,'source','auto') or 'auto'
    order=resolve_order(getattr(args,'search_order',None)) if source=='auto' else None
    if source=='auto':
        source='local' if order=='local-first' else 'api'
        if source=='api' and not getattr(args,'confirmation',None):
            plan=read_json(args.plan)
            validate_plan(plan)
            emit({'search_order':order,'selected_source':'api','requires_confirmation':True,'network_requests':0,
                'next':'Run prepare-search, display this batch to the user, then search with --confirmation after explicit approval. No local search was performed.'})
            return 0
    if source == 'local':
        return local_search(args)
    plan = read_json(args.plan)
    validate_plan(plan)
    consume_confirmation(getattr(args,'confirmation',None),plan,read_json,write_json)
    out = Path(args.out).resolve()
    manifest_path = out / "manifest.json"
    if manifest_path.exists():
        raise ValueError("Run directory already has a manifest; use a new directory to preserve reviews")
    client = Client(args.cache_dir or out / "cache", plan.get("max_requests", 6))
    assets, requests = {}, []
    per_page = plan.get("per_page", 20)
    stopped = False
    # One query per shot per round: broad first shot cannot spend the entire budget.
    for qi in range(max(len(s["queries"]) for s in plan["shots"])):
        for shot in plan["shots"]:
            if qi >= len(shot["queries"]):
                continue
            q = shot["queries"][qi]
            entry = {"shot": shot["id"], "query": q["text"], "page": q.get("page", 1)}
            if stopped:
                requests.append({**entry, "error": "not_executed_after_stop"})
                continue
            try:
                api_query = dict(q)
                if shot.get("constraints", {}).get("native_orientation"):
                    api_query["orientation"] = shot["constraints"]["native_orientation"]
                data = client.search(shot["type"], api_query, per_page)
                rows = data.get("photos" if shot["type"] == "photo" else "videos", [])
                requests.append({**entry, "returned": len(rows), "total_results": data.get("total_results")})
                for index, raw in enumerate(rows):
                    asset = normalize(raw, shot["type"])
                    sid = asset["id"]
                    if sid in plan.get("exclude_ids", []):
                        continue
                    asset = assets.setdefault(sid, asset)
                    check = assess(asset, shot.get("constraints", {}))
                    asset["matches"].append({"shot": shot["id"], "query_index": qi,
                        "query": q["text"], "rank": (q.get("page", 1) - 1) * per_page + index + 1, **check})
            except APIError as error:
                requests.append({**entry, "error": str(error), "status": error.status})
                if error.status in (401, 403, 429) or str(error) == "request_budget_exhausted":
                    stopped = True
    manifest = {"version": 1, "created_at": time.time(), "plan": plan, "assets": assets,
                "requests": requests, "network_requests": client.calls, "cache_hits": client.hits,
                "quota": client.quota, "offered": [], "last_batch": [], "reviews": [],"search_source":"api","search_order":order}
    write_json(manifest_path, manifest)
    counts = {}
    for shot in plan["shots"]:
        # Each asset once per shot; query overlap is not additional material.
        unique = {}
        for a in assets.values():
            matches = [m for m in a["matches"] if m["shot"] == shot["id"]]
            if matches:
                unique[a["id"]] = matches[0]["status"]
        counts[shot["id"]] = {status: sum(s == status for s in unique.values()) for status in ("passed", "unknown", "rejected")}
    emit({"manifest": str(manifest_path), "network_requests": client.calls, "cache_hits": client.hits,
          "unique_assets": len(assets), "by_shot": counts, "quota": client.quota,
          "errors": [r for r in requests if "error" in r]})
    return 2 if any("error" in r for r in requests) else 0


def run_library(args, manifest=None):
    return Library(library_root(getattr(args,'library',None),manifest,getattr(args,'manifest',None)))


def local_search(args):
    plan=read_json(args.plan)
    validate_plan(plan)
    target=Path(args.out).resolve()/'manifest.json'
    if target.exists():
        raise ValueError('Use a new run directory to preserve project decisions')
    library=run_library(args)
    assets={}
    for shot in plan['shots']:
        for qi,query in enumerate(shot['queries']):
            records=library.find(query['text'],shot['type'],include_hints=getattr(args,'include_hints',False))
            for rank,record in enumerate(records,1):
                source=record['asset']
                asset=assets.setdefault(source['id'],json.loads(json.dumps(source)))
                asset.update(tags=record.get('tags',[]),description=record.get('description',''),
                    inspection=record.get('inspection',{'method':'unreviewed'}),hint=record.get('description',''),
                    local_origin=True)
                variants=[v for v in record['variants'] if library.valid_variant(v)]
                originals=[v for v in variants if v['role'] in ('original','video_original')]
                chosen=(originals or variants or record['variants'] or [{'role':'missing','path':None}])[0]
                thumbnail=next((v for v in variants if v['role']=='thumbnail'),None)
                if thumbnail:asset['preview_file']=str(library.root/thumbnail['path'])
                temporary=dict(asset)
                if asset['type']=='video':temporary['files']=[v['video_file'] for v in variants if v.get('video_file')]
                elif not originals:temporary['width']=temporary['height']=None
                check=assess(temporary,shot.get('constraints',{}))
                if asset['type']=='video' and check.get('file_id') is not None:
                    chosen=next((v for v in variants if (v.get('video_file') or {}).get('id')==check['file_id']),chosen)
                asset['local_role']=chosen['role']
                asset['local_file']=str(library.root/chosen['path']) if chosen['path'] else None
                spec=chosen.get('video_file') or (asset if chosen['role']=='original' else {})
                asset['local_width']=spec.get('width');asset['local_height']=spec.get('height')
                if not variants:
                    check['status']='unavailable';check['reasons'].append('local_files_missing')
                elif chosen['role'] not in ('original','video_original') and check['status']!='rejected':
                    check['status']='unknown';check['unknown'].append('preview_only_original_not_downloaded')
                if source['id'] in plan.get('exclude_ids',[]):
                    check['status']='excluded';check['reasons'].append('explicit_project_exclusion')
                asset['matches'].append({'shot':shot['id'],'query_index':qi,'query':query['text'],
                    'rank':rank,'lexical_score':record['lexical_score'],'hint_score':record.get('hint_score',0),**check})
    manifest={'version':1,'created_at':time.time(),'plan':plan,'assets':assets,'requests':[],
        'network_requests':0,'cache_hits':0,'quota':{},'offered':[],'last_batch':[],'reviews':[],
        'library_root':str(library.root),'search_source':'local'}
    write_json(target,manifest)
    direct=sum(any(c['lexical_score']>0 for c in a['matches']) for a in assets.values())
    emit({'manifest':str(target),'source':'local','network_requests':0,'library_total':sum(library.stats()['counts'].values()),
        'type_scope_total':len(assets),'direct_text_matches':direct,'zero_match_retained':len(assets)-direct,
        'next':'Run candidates; zero keyword matches are retained. Inspect before supplementing with API.'})


def local_candidates(args, manifest):
    m=manifest
    rows=[]
    for asset in m['assets'].values():
        matches=asset['matches']
        best=min(matches,key=lambda c:(c['status']!='passed',-c.get('lexical_score',0),c['rank']))
        score=max(c.get('lexical_score',0) for c in matches)
        group='limited' if best['status']!='passed' else ('direct_match' if score>0 else 'other_available')
        path=asset.get('local_file')
        root=run_library(args,m).root
        preview=asset.get('preview_file')
        rows.append({'id':asset['id'],'type':asset['type'],'group':group,'technical':best['status'],
            'description':asset.get('description','')[:180],'tags':asset.get('tags',[]),
            'width':asset.get('local_width'),'height':asset.get('local_height'),'duration':asset.get('duration'),
            'path':Path(path).relative_to(root).as_posix() if path else None,
            'preview':Path(preview).relative_to(root).as_posix() if preview else None,
            'reasons':best['reasons'],'unknown':best['unknown'],'_score':score,
            '_hint_score':max(c.get('hint_score',0) for c in matches),'shot':best['shot']})
    group_order={'direct_match':0,'other_available':1,'limited':2}
    rows.sort(key=lambda r:(group_order[r['group']],-r['_score'],-r['_hint_score'],r['id']))
    all_rows=getattr(args,'all',False)
    offered=set() if args.reset_offered or all_rows else set(m.get('offered',[]))
    remaining=[r for r in rows if r['id'] not in offered]
    budget=len(rows) if all_rows else (args.budget or (len(rows) if len(rows)<=30 else 20))
    chosen=remaining[:budget]
    for row in chosen:
        row.pop('_score',None)
        row.pop('_hint_score',None)
    ids={row['id'] for row in chosen}
    m['last_batch']=[row['id'] for row in chosen]
    m['offered']=sorted(offered|ids)
    write_json(args.manifest,m)
    left=len(remaining)-len(chosen)
    emit({'library_root':m['library_root'],'total_count':len(rows),'shown_count':len(chosen),
        'remaining_count':left,'previously_shown_count':len(offered),
        'group_counts':{g:sum(r['group']==g for r in rows) for g in group_order},
        'candidates':chosen,'next':'Run candidates again for the next batch, or candidates --all for all summaries' if left else None,
        'note':'Text ranking is not semantic suitability. Limited and zero-match assets are not removed.'})


def load_manifest(args):
    data=read_json(args.manifest)
    if data.get('library_reference') or data.get('library_root'):
        root=library_root(getattr(args,'library',None),data,args.manifest)
        return load_run(data,root)
    return data


def candidates(args):
    m = load_manifest(args)
    if m.get('search_source')=='local':
        return local_candidates(args,m)
    args.budget=args.budget or 12
    blocked = set() if args.reset_offered else set(m.get("offered", []))
    blocked.update(r["id"] for r in m["reviews"] if r["decision"] in ("selected", "rejected"))
    queues = {}
    for shot in m["plan"]["shots"]:
        query_groups = {}
        for asset in m["assets"].values():
            if asset["id"] in blocked:
                continue
            for match in asset["matches"]:
                if match["shot"] == shot["id"] and match["status"] != "rejected":
                    query_groups.setdefault(match["query_index"], []).append((asset, match))
        for group in query_groups.values():
            group.sort(key=lambda v: (v[1]["status"] == "unknown", -v[1]["crop_retained"], v[1]["rank"]))
        queues[shot["id"]] = query_groups
    chosen, used, author_counts, cursors = [], set(), {}, {}
    while len(chosen) < args.budget:
        progressed = False
        for shot, groups in queues.items():
            if len(chosen) >= args.budget:
                break
            keys = sorted(groups)
            if not keys:
                continue
            start = cursors.get(shot, 0) % len(keys)
            for offset in range(len(keys)):
                gi = (start + offset) % len(keys)
                group = groups[keys[gi]]
                group[:] = [(a, c) for a, c in group if a["id"] not in used]
                if not group:
                    continue
                # Only look within the next four technically-ranked candidates for author diversity.
                window = group[:4]
                pick = min(range(len(window)), key=lambda i: (
                    window[i][1]["status"] == "unknown",
                    author_counts.get(window[i][0].get("author_id") or window[i][0]["author"], 0), i))
                asset, check = group.pop(pick)
                chosen.append({"id": asset["id"], "shot": shot, "query": check["query"], "rank": check["rank"],
                    "technical": check["status"], "unknown": check["unknown"], "crop_retained": check["crop_retained"],
                    "width": asset.get('local_width',asset["width"]), "height": asset.get('local_height',asset["height"]), "duration": asset["duration"],
                    "hint": asset["hint"][:160], "author": asset["author"],
                    "description": asset.get('description','')[:250], "inspection": asset.get('inspection',{'method':'unreviewed'}),
                    "tags": asset.get('tags', []), "local_file": asset.get('local_file'),
                    "local_role": asset.get('local_role'),
                    "preview_file": asset.get('preview_file') or str(Path(args.manifest).resolve().parent / "previews" / (asset["id"] + ".jpg"))})
                used.add(asset["id"])
                author = asset.get("author_id") or asset["author"]
                author_counts[author] = author_counts.get(author, 0) + 1
                cursors[shot] = gi + 1
                progressed = True
                break
        if not progressed:
            break
    m["last_batch"] = [c["id"] for c in chosen]
    m["offered"] = sorted((set() if args.reset_offered else set(m["offered"])) | used)
    write_json(args.manifest, m)
    emit({"candidates": chosen, "offered_count": len(chosen), "visual_reviewed": False})


def ids_for(args, m, gallery=False):
    if args.ids:
        ids = list(dict.fromkeys(args.ids))
    elif args.command in ("preview",):
        ids = m["last_batch"]
    else:
        decisions = ("selected", "backup") if gallery else ("selected",)
        ids = list(dict.fromkeys(r["id"] for r in m["reviews"] if r["decision"] in decisions))
        if gallery and not ids and not m["reviews"]:
            ids = m["last_batch"]
    if not ids:
        raise ValueError("No assets selected; specify --ids or record selections first")
    if any(sid not in m["assets"] for sid in ids):
        raise ValueError("Unknown asset ID")
    return ids


def fetch_file(url, destination):
    destination = Path(destination)
    if destination.exists() and destination.stat().st_size:
        return "existing"
    validate_url(url,MEDIA_HOSTS)
    destination.parent.mkdir(parents=True, exist_ok=True)
    temporary = destination.with_suffix(destination.suffix + ".part")
    try:
        # Never attach the API credential to CDN/download requests.
        with media_open(url, timeout=60) as response, temporary.open("wb") as file:
            shutil.copyfileobj(response, file, length=1024 * 1024)
        if not temporary.stat().st_size:
            raise ValueError("Empty media response")
        temporary.replace(destination)
        return "downloaded"
    finally:
        temporary.unlink(missing_ok=True)


def preview_video(asset):
    files = [f for f in asset["files"] if f.get("link") and f.get("file_type") == "video/mp4"]
    if not files:
        raise ValueError("No MP4 preview available")
    return min(files, key=lambda f: (f.get("width") or 10**9) * (f.get("height") or 10**9))


def preview(args):
    m = load_manifest(args)
    library = run_library(args,m)
    m['library_root'] = str(library.root)
    rows = []
    for sid in ids_for(args, m):
        asset = m["assets"][sid]
        entry = {"id": sid}
        try:
            image = library.destination(asset, 'preview.jpg')
            fetch_file(asset["preview_url"], image)
            asset["preview_file"] = str(image)
            entry["image"] = str(image)
            library.record(asset, image, 'thumbnail', reviews=[r for r in m['reviews'] if r['id'] == sid])
            if args.video and asset["type"] == "video":
                video = library.destination(asset, 'preview.mp4')
                vf = preview_video(asset)
                if vf.get('local_path') and Path(vf['local_path']).is_file():
                    video = Path(vf['local_path'])
                    existing=library.get(sid)
                    already_cataloged=any((library.root/v['path']).resolve()==video.resolve() for v in existing['variants']) if existing else False
                else:
                    fetch_file(vf["link"], video)
                    already_cataloged=False
                asset["preview_video"] = str(video)
                entry["video"] = str(video)
                if not already_cataloged:
                    library.record(asset, video, 'video_preview', vf)
        except (OSError, ValueError, urllib.error.URLError):
            entry["error"] = "preview_download_failed"
        rows.append(entry)
    write_json(args.manifest, m)
    emit({"previews": rows, "note": "Downloaded, not visually reviewed"})
    return 2 if any("error" in r for r in rows) else 0


def review(args):
    m = load_manifest(args)
    decisions = read_json(args.decisions)
    if not isinstance(decisions, list):
        raise ValueError("decisions must be an array")
    indexed = {(r["id"], r["shot"]): r for r in m["reviews"]}
    valid_shots = {s["id"] for s in m["plan"]["shots"]}
    for record in decisions:
        sid = record.get("id")
        if sid not in m["assets"] or record.get("shot") not in valid_shots:
            raise ValueError("Unknown asset or shot in decisions")
        if record.get("decision") not in ("selected", "rejected", "backup"):
            raise ValueError("Invalid decision")
        if record.get("verification") not in ("metadata_only", "image_reviewed", "video_reviewed"):
            raise ValueError("Invalid verification")
        asset = m["assets"][sid]
        check = next((c for c in asset["matches"] if c["shot"] == record["shot"]), None)
        if not check:
            raise ValueError("Asset was not retrieved for this shot")
        if check["status"] == "rejected" and record["decision"] == "selected":
            raise ValueError("Cannot select technically rejected asset; revise constraints in a new run")
        if asset["type"] == "photo" and record["verification"] == "video_reviewed":
            raise ValueError("Photo cannot be video_reviewed")
        if not isinstance(record.get("reason"), str) or not record["reason"].strip():
            raise ValueError("Review needs a reason")
        if 'tags' in record and (not isinstance(record['tags'], list) or not all(isinstance(t,str) and t.strip() for t in record['tags'])):
            raise ValueError('tags must be nonempty strings')
        if "usable_interval" in record:
            span = record["usable_interval"]
            if asset["type"] != "video" or record["verification"] != "video_reviewed":
                raise ValueError("usable_interval needs video_reviewed")
            if (not isinstance(span, list) or len(span) != 2 or
                not all(isinstance(n, (int, float)) and not isinstance(n, bool) and math.isfinite(n) for n in span) or
                not 0 <= span[0] < span[1] or (number(asset.get("duration")) and span[1] > asset["duration"])):
                raise ValueError("Invalid usable_interval")
            shot = next(s for s in m["plan"]["shots"] if s["id"] == record["shot"])
            required = shot.get("constraints", {}).get("min_duration", 0)
            if record["decision"] == "selected" and span[1] - span[0] < required:
                raise ValueError("Verified usable interval is shorter than the shot requires")
        indexed[(sid, record["shot"])] = {k: record[k] for k in ("id", "shot", "decision", "verification", "reason", "usable_interval", "tags") if k in record}
    m["reviews"] = list(indexed.values())
    write_json(args.manifest, m)
    library = run_library(args,m)
    for sid in {r['id'] for r in decisions}:
        if library.get(sid):
            library.record(m['assets'][sid], reviews=[r for r in m['reviews'] if r['id'] == sid])
    emit({"recorded": len(decisions), "reviews_total": len(m["reviews"])})


def public_item(asset, m, include_project=False):
    item={k: asset.get(k) for k in ("id", "type", "width", "height", "duration", "source", "author", "author_url")}
    item.update(description=asset.get('description',''),tags=asset.get('tags',[]),inspection=asset.get('inspection',{'method':'unreviewed'}))
    if 'local_width' in asset:
        item.update(width=asset['local_width'],height=asset['local_height'])
    if include_project:
        item['reviews']=[r for r in m['reviews'] if r['id']==asset['id']]
    return item


def gallery(args):
    m = load_manifest(args)
    out = Path(args.out).resolve()
    out.mkdir(parents=True, exist_ok=True)
    cards, items = [], []
    library=run_library(args,m)
    esc = lambda s: html.escape(str(s or ""), quote=True)
    for sid in ids_for(args, m, gallery=True):
        asset = m["assets"][sid]
        item = public_item(asset, m, include_project=getattr(args,'project_notes',False))
        catalog=library.get(sid)
        if catalog:
            item.update(description=catalog.get('description',''),tags=catalog.get('tags',[]),inspection=catalog.get('inspection',{'method':'unreviewed'}))
        preview_path = Path(asset.get("preview_file", "__missing__")).resolve()
        src = ''
        if catalog:
            local_thumbnail=next((v for v in catalog['variants'] if v['role']=='thumbnail' and library.valid_variant(v)),None)
            if local_thumbnail:preview_path=(library.root/local_thumbnail['path']).resolve()
        # HTML never causes a browser to follow an unchecked remote image redirect.
        remote_preview_allowed=False
        try:
            validate_url(asset.get('preview_url',''),MEDIA_HOSTS)
            remote_preview_allowed=True
        except ValueError:pass
        if preview_path.is_relative_to(library.root) and preview_path.is_file():
            target = out / "previews" / (sid + ".jpg")
            target.parent.mkdir(exist_ok=True)
            if preview_path.resolve() != target.resolve():
                shutil.copy2(preview_path, target)
            src = "previews/" + target.name
        item["preview"] = src
        item['preview_status']='local' if src else ('run_preview_to_download' if remote_preview_allowed else 'unavailable')
        item['source']=attribution_link(item.get('source',''))
        item['author_url']=attribution_link(item.get('author_url',''))
        notes=item['description'] or '待内容标注'
        if getattr(args,'project_notes',False):
            notes += '；本项目：'+'；'.join(r['reason'] for r in item.get('reviews',[]))
        tag_line=' · '.join(item['tags'])
        items.append(item)
        picture='<img loading="lazy" src="'+esc(src)+'" alt="'+esc(sid)+'">' if src else '<p>暂无本地预览，请先运行preview</p>'
        source_link='<a href="'+esc(item['source'])+'">Pexels 素材页</a>' if item['source'] else '来源链接不可用'
        author_link='<a href="'+esc(item['author_url'])+'">'+esc(item['author'])+'</a>' if item['author_url'] else esc(item['author'])
        cards.append('<article>'+picture+'<div><h2>'+esc(sid)+'</h2><p>'+esc(notes)+'</p><p>'+esc(tag_line)+'</p><p>'+esc(str(item['width'])+' × '+str(item['height']))+(' · '+esc(round(asset['duration'],2) if asset.get('duration') else '未知')+'秒' if asset['type']=='video' else '')+'</p>'+source_link+'<p>By '+author_link+' on Pexels</p></div></article>')
    document = '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pexels 素材清单</title><style>body{font:16px/1.6 system-ui;background:#f5f4ef;color:#24342b;margin:0}main{max-width:1200px;margin:auto;padding:28px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:20px}article{background:white;border-radius:12px;overflow:hidden}article div{padding:16px}img{width:100%;height:300px;object-fit:contain;background:#eaece7}h2{font-size:18px}a{color:#126843}</style><main><h1>' + esc(m["plan"].get("theme", "素材清单")) + '</h1><p><a href="https://www.pexels.com/">Photos and videos provided by Pexels</a> · <a href="materials.json">素材与审核记录</a></p><p>技术条件通过不代表主题符合；核验状态与选择理由见各素材。</p><section class="grid">' + ''.join(cards) + '</section></main></html>'
    document=document.replace('素材与审核记录','素材信息').replace('技术条件通过不代表主题符合；核验状态与选择理由见各素材。','按画面内容检索；规格以本地实际文件为准。')
    (out / "index.html").write_text(document, encoding="utf-8")
    write_json(out / "materials.json", items)
    emit({"gallery": str(out / "index.html"), "materials": str(out / "materials.json"), "count": len(items)})


def delivery_file(asset, m):
    shot_ids = {r["shot"] for r in m["reviews"] if r["id"] == asset["id"] and r["decision"] == "selected"}
    if not shot_ids:
        # Explicit --ids without a review uses its first non-rejected retrieval shot.
        shot_ids = {next((c["shot"] for c in asset["matches"] if c["status"] != "rejected"), "")}
    constraints = [s.get("constraints", {}) for s in m["plan"]["shots"] if s["id"] in shot_ids]
    files = []
    for file in asset["files"]:
        checks = [file_check(file, c) for c in constraints]
        if file.get("link") and all(not check[0] for check in checks):
            # Unknown technical data cannot establish that a file meets an explicit constraint.
            if any(check[1] for check in checks):
                continue
            if not constraints and file.get("file_type") != "video/mp4":
                continue
            files.append(file)
    if not files:
        raise ValueError("No verified downloadable file meets all selected-shot constraints")
    # A delivery preference, not a search rejection threshold: avoid tiny SD originals.
    if not any(c.get("target") for c in constraints):
        known = [f for f in files if number(f.get("width")) and number(f.get("height"))]
        hd = [f for f in known if min(f["width"], f["height"]) >= 1080]
        if hd:
            files = hd
        elif known:
            return max(known, key=lambda f: f["width"] * f["height"])
    return min(files, key=lambda f: (f.get("file_type") != "video/mp4", (f.get("width") or 10**9) * (f.get("height") or 10**9)))


def download(args):
    m = load_manifest(args)
    library = run_library(args,m)
    m['library_root'] = str(library.root)
    out = Path(args.out).resolve() if args.out else library.root
    out.mkdir(parents=True, exist_ok=True)
    records_path = out / "attribution.json"
    exporting=out!=library.root
    prior = read_json(records_path) if exporting and records_path.exists() else []
    records = {r["id"]: r for r in prior}
    rows = []
    for sid in ids_for(args, m):
        asset = m["assets"][sid]
        try:
            file = None
            if asset["type"] == "photo":
                url = asset["preview_url"] if args.preview else asset["original_url"]
                suffix = Path(urllib.parse.urlparse(url).path).suffix.lower()
                suffix = suffix if suffix in (".jpg", ".jpeg", ".png", ".webp") else ".jpg"
                name = sid + ("-preview" if args.preview else "-original") + suffix
                file_id = None
            else:
                file = preview_video(asset) if args.preview else delivery_file(asset, m)
                url, file_id = file["link"], file.get("id")
                mime = file.get("file_type", "video/mp4")
                suffix = {"video/mp4": ".mp4", "video/webm": ".webm", "video/quicktime": ".mov"}.get(mime)
                if not suffix:
                    raise ValueError("Unsupported download MIME type")
                name = sid + ("-preview" if args.preview else "-" + str(file_id or "file")) + suffix
            destination = library.destination(asset, name)
            state = fetch_file(url, destination)
            library.record(asset, destination, ('video_preview' if args.preview else 'video_original') if asset['type']=='video' else ('thumbnail' if args.preview else 'original'), file,
                           [r for r in m['reviews'] if r['id']==sid])
            export = None
            if out != library.root:
                export = out / name
                if export.resolve() != destination.resolve():
                    shutil.copy2(destination, export)
            records[sid] = public_item(asset, m, include_project=out!=library.root) | {"file": export.name if export else destination.relative_to(library.root).as_posix(), "file_id": file_id, "preview_only": args.preview}
            # Persist attribution after every success, including a partially failed run.
            if exporting:
                write_json(records_path, list(records.values()))
            rows.append({"id": sid, "file": str(destination), "export": str(export) if export else None, "status": state})
        except (OSError, ValueError, urllib.error.URLError) as error:
            rows.append({"id": sid, "error": "download_failed", "detail": str(error) if isinstance(error, ValueError) else "network_or_filesystem_error"})
    write_json(args.manifest, m)
    emit({"downloads": rows, "attribution": str(records_path if exporting else library.catalog_path)})
    return 2 if any("error" in r for r in rows) else 0


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("doctor")
    settings=sub.add_parser('config')
    settings.add_argument('--search-order',choices=ORDERS)
    setup = sub.add_parser("set-key")
    setup.add_argument("--stdin", action="store_true")
    prepare=sub.add_parser('prepare-search')
    prepare.add_argument('--plan',required=True)
    prepare.add_argument('--out',required=True)
    p = sub.add_parser("search")
    p.add_argument("--plan", required=True)
    p.add_argument("--out", required=True)
    p.add_argument("--cache-dir")
    p.add_argument('--confirmation',help='One-use exact batch approval JSON, created only after user confirmation')
    p.add_argument('--source', choices=('auto','local','api'), default='auto')
    p.add_argument('--search-order',choices=ORDERS,help='Override this request only; config persists the project default')
    p.add_argument('--library')
    p.add_argument('--include-hints',action='store_true',help='Also consider source hints for unannotated assets only')
    for command in ('library-stats','library-tag','library-import','library-annotate','library-show','library-rebuild','library-portabilize'):
        lp = sub.add_parser(command)
        lp.add_argument('--library')
        if command=='library-show':lp.add_argument('--ids',nargs='+',required=True)
        if command=='library-annotate':
            lp.add_argument('--annotations',required=True)
        if command == 'library-tag':
            lp.add_argument('--id', required=True)
            lp.add_argument('--tags', nargs='+', required=True)
            lp.add_argument('--description')
        if command == 'library-import':
            lp.add_argument('--manifest')
            lp.add_argument('--attribution')
    for command in ("candidates", "preview", "review", "gallery", "download"):
        p = sub.add_parser(command)
        p.add_argument("--manifest", required=True)
        p.add_argument('--library')
        if command == "candidates":
            p.add_argument("--budget", type=int, choices=range(1,10001), metavar="1..10000")
            p.add_argument("--all",action="store_true")
            p.add_argument("--reset-offered", action="store_true")
        if command in ("preview", "gallery", "download"):
            p.add_argument("--ids", nargs="+")
        if command == "preview":
            p.add_argument("--video", action="store_true")
        if command=='gallery':
            p.add_argument('--project-notes',action='store_true')
        if command == "review":
            p.add_argument("--decisions", required=True)
        if command in ("gallery", "download"):
            p.add_argument("--out", required=command == 'gallery')
        if command == "download":
            p.add_argument("--preview", action="store_true")
    args = parser.parse_args(argv)
    if args.command=='config':
        if args.search_order:
            settings=read_preferences()
            settings['search_order']=args.search_order
            write_json(config_path(),settings)
        emit({'config_file':str(config_path()),'project_search_order':read_preferences().get('search_order','local-first'),
              'effective_search_order':resolve_order(),'network_requests':0})
        return 0
    if args.command=='prepare-search':
        plan=read_json(args.plan)
        validate_plan(plan)
        batch=batch_for(plan)
        write_json(args.out,batch)
        emit(batch)
        return 0
    if args.command.startswith('library-'):
        library = Library(args.library)
        if args.command=='library-show':
            emit({'items':[library.get(sid) for sid in args.ids]})
            return 0
        if args.command=='library-portabilize':
            for record in library.catalog()['items']:library.save(record)
        if args.command=='library-rebuild':library.rebuild()
        if args.command=='library-annotate':
            annotations=read_json(args.annotations)
            if not isinstance(annotations,list):
                raise ValueError('annotations must be an array')
            for entry in annotations:
                library.annotate(entry['id'],entry['tags'],entry['description'],entry['inspection'])
            emit({'annotated':len(annotations),'root':str(library.root)})
            return 0
        if args.command == 'library-tag':
            library.tag(args.id, args.tags, args.description)
        if args.command == 'library-import':
            if not args.manifest and not args.attribution:
                raise ValueError('Provide --manifest and/or --attribution')
            manifest = read_json(args.manifest) if args.manifest else None
            if manifest and manifest.get('library_reference'):
                ref=manifest['library_reference']
                source_root=(Path(args.manifest).resolve().parent/ref['relative_to_manifest']).resolve() if ref.get('relative_to_manifest') else library_root()
                manifest=load_run(manifest,source_root)
            count = library.import_manifest(manifest) if manifest else 0
            if args.attribution:
                count += library.import_attribution(read_json(args.attribution), manifest, Path(args.attribution).resolve().parent)
            emit({'imported_assets':count, **library.stats()})
            return 0
        emit(library.stats())
        return 0
    if args.command == "doctor":
        try:
            configured = bool(get_key())
        except ValueError:
            configured = False
        emit({"python": sys.version.split()[0], "key_configured": configured,
              "credential_file": str(credential_path()) if os.name=="nt" else None, "stdlib_only": True,
              "library_root":str(library_root()), "platform":sys.platform})
        return 0
    if args.command == "set-key":
        key = sys.stdin.read().strip() if args.stdin else getpass.getpass("Pexels API Key (hidden): ").strip()
        if not key or any(c.isspace() for c in key):
            raise ValueError("Key must be nonempty without whitespace")
        target = credential_path()
        encrypted = dpapi(key.encode())
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(encrypted)
        emit({"key_saved": True, "encryption": "Windows DPAPI/current user", "path": str(target)})
        return 0
    return globals()[args.command](args) or 0


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    try:
        sys.exit(main())
    except (ValueError, OSError, KeyError, TypeError) as error:
        # Do not emit HTTP bodies, headers, request objects, or credentials.
        emit({"error": str(error) if isinstance(error, ValueError) else "invalid_input_or_filesystem_error", "type": type(error).__name__})
        sys.exit(2)
