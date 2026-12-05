"""Persistent, offline Pexels asset catalog. Only files actually saved are indexed."""
import copy
import hashlib
from contextlib import contextmanager
import json
import math
import os
from pathlib import Path
import re
import shutil
import html
import uuid
import subprocess
import time
from fractions import Fraction

from portable_paths import library_root, media_path, portable_record, runtime_record

DEFAULT_ROOT = Path("assets") / "pexels"
ALIASES = [
    ('猫', '猫咪', '小猫', 'cat', 'cats', 'kitten', 'kittens'),
    ('狗', '狗狗', '小狗', '犬', 'dog', 'dogs', 'puppy', 'puppies'),
    ('萌宠', '宠物', 'pet', 'pets'),
    ('可爱', '萌', 'cute', 'adorable'),
    ('睡觉', '睡眠', 'sleep', 'sleeping'),
    ('草地', 'grass', 'grassy'),
    ('雨', '雨天', 'rain', 'rainy'),
    ('城市', 'city', 'urban'),
]

CONTENT_EXCLUSIONS = {'视频','图片','横屏','竖屏','方屏','本地导入'}


def validate_annotation(tags, description, inspection):
    if not isinstance(tags,list) or not all(isinstance(t,str) and t.strip() and len(t)<=24 for t in tags):
        raise ValueError('tags must be short nonempty content strings')
    if set(tags) & CONTENT_EXCLUSIONS:
        raise ValueError('Media type, orientation and import status are technical/management fields, not content tags')
    if not isinstance(description,str) or len(description)>500:
        raise ValueError('description must be a string up to 500 characters')
    if any(term in description for term in ('适合','本项目','已查看','已核验','依据原项目','未声明','无标志保证')):
        raise ValueError('description must describe visible content; put project use in the project and inspection scope in inspection')
    allowed={'method','range_seconds','sample_interval_seconds','version_path','note'}
    if not isinstance(inspection,dict) or set(inspection)-allowed:
        raise ValueError('Invalid inspection fields')
    method=inspection.get('method')
    if method not in ('unreviewed','image','sampled_frames','partial_video','full_video'):
        raise ValueError('Invalid inspection method')
    if method in ('sampled_frames','partial_video') and 'range_seconds' not in inspection:
        raise ValueError('Temporal inspection needs range_seconds')
    if 'range_seconds' in inspection:
        span=inspection['range_seconds']
        if (not isinstance(span,list) or len(span)!=2 or
            not all(isinstance(v,(float,int)) and not isinstance(v,bool) and math.isfinite(v) for v in span) or
            not 0<=span[0]<span[1]):
            raise ValueError('Invalid inspection range')
    if 'sample_interval_seconds' in inspection:
        n=inspection['sample_interval_seconds']
        if not isinstance(n,(int,float)) or isinstance(n,bool) or not 0<n<float('inf'):
            raise ValueError('Invalid sample interval')
    if inspection.get('version_path') is not None and not isinstance(inspection['version_path'],str):
        raise ValueError('version_path must be a relative path or null')


def clean_asset(asset):
    # Whitelist source/technical fields: old attribution rows also carry project decisions.
    allowed={'id','type','width','height','duration','source','author','author_url','author_id',
             'hint','preview_url','original_url','files','matches'}
    canonical={k:copy.deepcopy(v) for k,v in asset.items() if k in allowed}
    canonical['matches']=[]
    return canonical


def tokens(text):
    words = set(re.findall(r'[a-z0-9]+|[\u4e00-\u9fff]+', text.casefold()))
    for word in list(words):
        if re.fullmatch(r'[\u4e00-\u9fff]+', word):
            words.update(word[i:i+2] for i in range(len(word)-1))
    for group in ALIASES:
        if any(w in words for w in group):
            words.update(group)
    # Animal-specific terms are also pets; expansion is one-way.
    if words.intersection(ALIASES[0] + ALIASES[1]):
        words.update(ALIASES[2])
    return words


class Library:
    def __init__(self, root=None):
        self.root = library_root(root)
        self.root.mkdir(parents=True, exist_ok=True)
        self.catalog_path = self.root / 'catalog.json'
        self.index_path = self.root / 'index.jsonl'
        self.db = self.catalog_path  # Compatibility attribute; no SQLite dependency.
        if not self.catalog_path.exists() and (self.root/'catalog.sqlite3').exists():
            raise ValueError('Legacy SQLite library needs the flat-storage migration first')

    def catalog(self):
        if not self.catalog_path.exists():
            return {'schema_version':4,'revision':'empty','items':[]}
        return json.loads(self.catalog_path.read_text(encoding='utf-8-sig'))

    @contextmanager
    def locked(self):
        lock=self.root/'catalog.lock'
        started=time.monotonic()
        while True:
            try:
                descriptor=os.open(lock,os.O_CREAT|os.O_EXCL|os.O_WRONLY)
                break
            except FileExistsError:
                if time.monotonic()-started>10:
                    raise ValueError('Library is busy; retry after the current writer completes')
                time.sleep(.05)
        try:
            yield
        finally:
            os.close(descriptor)
            lock.unlink(missing_ok=True)

    @staticmethod
    def atomic(path,text):
        temporary=path.with_suffix(path.suffix+'.tmp')
        temporary.write_text(text,encoding='utf-8')
        temporary.replace(path)

    def folder(self, asset):
        if not re.fullmatch(r'[PV][0-9]+',asset['id']):
            raise ValueError('Invalid library asset ID')
        return self.root/('images' if asset['type']=='photo' else 'videos')

    def destination(self, asset, name):
        if Path(name).name != name or '/' in name or chr(92) in name:
            raise ValueError('Invalid media filename')
        self.folder(asset)  # Validate ID before using it in a filename.
        if name in ('preview.jpg','preview.mp4'):
            suffix='.jpg' if name.endswith('jpg') else '-preview.mp4'
            return self.root/'previews'/(asset['id']+suffix)
        return self.folder(asset)/name

    def get(self, sid):
        item=next((item for item in self.catalog()['items'] if item['asset']['id']==sid),None)
        return runtime_record(item,self.root) if item else None

    def save(self, data):
        data=copy.deepcopy(data)
        data['schema_version']=4
        data.pop('reviews',None)
        data['asset']=clean_asset(data['asset'])
        data.setdefault('inspection',{'method':'unreviewed'})
        data=portable_record(data,self.root)
        with self.locked():
            catalog=self.catalog()
            items={i['asset']['id']:i for i in catalog['items']}
            items[data['asset']['id']]=data
            catalog.update(schema_version=4,revision=uuid.uuid4().hex,updated_at=time.time(),
                           items=[items[k] for k in sorted(items)])
            self.atomic(self.catalog_path,json.dumps(catalog,ensure_ascii=False,indent=2))
            self.rebuild(catalog)

    def index_row(self, data):
        asset=data['asset']
        valid=[v for v in data['variants'] if self.valid_variant(v)]
        originals=[v for v in valid if v['role'] in ('original','video_original')]
        choices=originals or [v for v in valid if v['role']=='video_preview'] or valid
        def area(v):
            spec=v.get('video_file') or (asset if v['role']=='original' else {})
            return (spec.get('width') or 0)*(spec.get('height') or 0)
        hd=[v for v in choices if min((v.get('video_file') or asset).get('width') or 0,
                                      (v.get('video_file') or asset).get('height') or 0)>=1080]
        chosen=min(hd,key=area) if hd else (max(choices,key=area) if choices else None)
        spec=(chosen.get('video_file') or (asset if chosen['role']=='original' else {})) if chosen else {}
        thumbnail=next((v for v in valid if v['role']=='thumbnail'),None)
        return {'id':asset['id'],'type':asset['type'],'local_path':chosen['path'] if chosen else None,
            'preview_path':thumbnail['path'] if thumbnail else None,'description':data.get('description',''),
            'tags':data.get('tags',[]),'width':spec.get('width'),'height':spec.get('height'),
            'duration':asset.get('duration'),'availability':'original' if originals else ('preview_only' if valid else 'missing')}

    def rebuild(self, catalog=None):
        catalog=catalog or self.catalog()
        rows=[self.index_row(d) for d in catalog['items']]
        for row in rows:row['_revision']=catalog.get('revision','empty')
        self.atomic(self.index_path,''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n' for r in rows))
        esc=lambda value:html.escape(str(value or ''),quote=True)
        cards=[]
        for row in rows:
            image='<img loading="lazy" src="'+esc(row['preview_path'] or (row['local_path'] if row['type']=='photo' else ''))+'">'
            link='<a href="'+esc(row['local_path'])+'">打开本地素材</a>' if row['local_path'] else '文件缺失'
            cards.append('<article>'+image+'<h2>'+esc(row['id'])+'</h2><p>'+esc(row['description'] or '待内容标注')+'</p><p>'+esc(' · '.join(row['tags']))+'</p><p>'+esc(str(row['width'])+' × '+str(row['height']))+' · '+esc(row['duration'])+'秒 · '+esc(row['availability'])+'</p>'+link+'</article>')
        page='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>本地素材库</title><style>body{font:16px/1.6 system-ui;background:#f4f3ee;padding:24px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:20px}article{padding:16px;background:white;border-radius:12px}img{width:100%;height:220px;object-fit:contain}h2{font-size:18px}a{color:#126843}</style><h1>本地素材库 · '+str(len(rows))+' 条</h1><p><a href="https://www.pexels.com/">Photos and videos provided by Pexels</a> · 来源与作者详见 catalog.json</p><main>'+''.join(cards)+'</main></html>'
        self.atomic(self.root/'gallery.html',page)
        return rows

    def read_index(self):
        try:
            if not self.index_path.exists() or (self.catalog_path.exists() and self.index_path.stat().st_mtime_ns<self.catalog_path.stat().st_mtime_ns):
                return self.rebuild()
            rows=[json.loads(line) for line in self.index_path.read_text(encoding='utf-8').splitlines() if line.strip()]
            catalog=self.catalog()
            if (not rows and catalog['items']) or any(not isinstance(row,dict) or row.get('_revision')!=catalog.get('revision') or 'id' not in row for row in rows):
                return self.rebuild(catalog)
            return rows
        except (ValueError,OSError):
            return self.rebuild()

    def record(self, asset, file=None, role=None, video_file=None, reviews=()):
        data = self.get(asset['id']) or {'tags': [], 'description': '', 'variants': [], 'query_hints': [], 'inspection':{'method':'unreviewed'}}
        # Keep source metadata, not project-specific local search matches.
        canonical = clean_asset(asset)
        data['asset'] = canonical
        hints = [m.get('query', '') for m in asset.get('matches', []) if m.get('query') != 'local-library']
        data['query_hints'] = sorted(set(data['query_hints'] + hints))
        if file:
            file = Path(file).resolve()
            if not file.is_relative_to(self.root) or not file.is_file():
                raise ValueError('Only existing files inside the library can be indexed')
            if role == 'video_original':
                actual = probe_video(file)
                if actual:
                    video_file = dict(video_file or {}, **actual, local_path=str(file))
                    data['asset']['files'] = [v for v in canonical.get('files', []) if v.get('id')!=video_file.get('id')] + [video_file]
                    if actual.get('duration'):
                        data['asset']['duration'] = actual['duration']
            variant = {'path': file.relative_to(self.root).as_posix(), 'role': role,
                       'video_file': video_file, 'bytes': file.stat().st_size, 'sha256':checksum(file)}
            data['variants'] = [v for v in data['variants'] if v['path'] != variant['path']] + [variant]
        # Compatibility argument `reviews` is intentionally ignored. Projects own decisions;
        # only an explicit library annotation changes universal labels or inspection scope.
        data['updated_at'] = time.time()
        self.save(data)

    def tag(self, sid, tags, description=None):
        data = self.get(sid)
        if not data:
            raise ValueError('Asset is not in the local library: ' + sid)
        data['tags'] = sorted(set(data['tags'] + tags))
        if description is not None:
            data['description'] = description
        validate_annotation(data['tags'],data['description'],data.get('inspection',{'method':'unreviewed'}))
        self.save(data)

    def annotate(self, sid, tags, description, inspection):
        data=self.get(sid)
        if not data:
            raise ValueError('Asset is not in the library: '+sid)
        validate_annotation(tags,description,inspection)
        if inspection.get('version_path'):
            if inspection['version_path'] not in [v['path'] for v in data['variants']]:
                raise ValueError('inspection.version_path must identify a cataloged variant')
        if inspection.get('range_seconds'):
            duration=data['asset'].get('duration')
            if duration and inspection['range_seconds'][1]>duration+0.1:
                raise ValueError('Inspection range exceeds known duration')
        data.update(tags=sorted(set(t.strip() for t in tags)),description=description.strip(),inspection=inspection,
                    updated_at=time.time())
        self.save(data)

    def find(self, query, kind, limit=None, include_hints=False, offset=0):
        # Zero keyword matches are retained. A score expresses word overlap only.
        query_tokens=tokens(query)
        catalog={d['asset']['id']:d for d in self.catalog()['items']}
        results=[]
        for row in self.read_index():
            if row['type']!=kind:
                continue
            weights={t:4 for t in tokens(row.get('description',''))}
            weights.update({t:6 for t in tokens(' '.join(row.get('tags',[])))})
            score=sum(weights.get(t,0) for t in query_tokens)
            data=runtime_record(catalog[row['id']],self.root)
            hint_score=0
            if include_hints and not weights:
                hint_score=len(query_tokens & tokens(data['asset'].get('hint','')))
            data['lexical_score']=score
            data['hint_score']=hint_score
            data['index_row']=row
            data['file_available']=any(self.valid_variant(v) for v in data['variants'])
            results.append(data)
        results.sort(key=lambda d:(-d['lexical_score'],-d['hint_score'],d['asset']['id']))
        return results[offset:] if limit is None else results[offset:offset+limit]

    def valid_variant(self, variant):
        try:
            file = media_path(variant['path'],self.root)
            return file.is_relative_to(self.root) and file.is_file() and file.stat().st_size > 0
        except (OSError,ValueError):
            return False

    def import_manifest(self, manifest):
        count = 0
        for asset in manifest['assets'].values():
            imported = False
            for key, role in (('preview_file', 'thumbnail'), ('preview_video', 'video_preview')):
                source = Path(asset.get(key, '__missing__'))
                if source.is_file():
                    name = 'preview.jpg' if role == 'thumbnail' else 'preview.mp4'
                    destination = self.destination(asset, name)
                    destination.parent.mkdir(parents=True, exist_ok=True)
                    if source.resolve() != destination.resolve() and not destination.exists():
                        shutil.copy2(source, destination)
                    vf = None
                    if role == 'video_preview':
                        files = [f for f in asset['files'] if f.get('file_type') == 'video/mp4']
                        vf = min(files, key=lambda f:(f.get('width') or 10**9)*(f.get('height') or 10**9)) if files else None
                    self.record(asset, destination, role, vf, [r for r in manifest.get('reviews', []) if r['id'] == asset['id']])
                    imported = True
            count += imported
        return count

    def import_attribution(self, records, manifest=None, base_dir=None):
        count = 0
        for record in records:
            source = Path(record.get('file', '__missing__'))
            if not source.is_absolute() and base_dir:
                source=Path(base_dir)/source
            if not source.is_file():
                continue
            asset = (manifest or {}).get('assets', {}).get(record['id']) or dict(record, matches=[], files=[], hint='')
            for key in ('preview_url','original_url'):
                asset.setdefault(key, '')
            destination = self.destination(asset, source.name)
            destination.parent.mkdir(parents=True, exist_ok=True)
            if source.resolve() != destination.resolve() and not destination.exists():
                shutil.copy2(source, destination)
            elif source.resolve() != destination.resolve() and checksum(source)!=checksum(destination):
                raise ValueError('Existing library version has different content: '+record['id'])
            preview = record.get('preview_only', False)
            role = ('video_preview' if preview else 'video_original') if asset['type']=='video' else ('thumbnail' if preview else 'original')
            vf = next((f for f in asset.get('files', []) if f.get('id')==record.get('file_id')), None)
            if asset['type']=='video':
                probed = probe_video(destination)
                vf = {'id':record.get('file_id'), 'file_type':'video/mp4', 'link':destination.as_uri(),
                      'local_path':str(destination), **probed}
                if probed.get('duration'):
                    asset['duration'] = probed['duration']
                asset['files'] = [f for f in asset.get('files',[]) if f.get('id')!=vf['id']] + [vf]
            asset['hint'] = asset.get('hint') or record.get('source','').strip('/').split('/')[-1].replace('-',' ')
            self.record(asset, destination, role, vf, record.get('reviews', []))
            data = self.get(asset['id'])
            data['query_hints'] = sorted(set(data['query_hints'] + [source.parent.name, source.parent.parent.name]))
            data['import_sources'] = sorted(set(data.get('import_sources',[]) + [str(source.resolve())]))
            data['variants'][-1]['sha256'] = checksum(destination)
            self.save(data)
            if asset['type']=='video':
                thumbnail = self.destination(asset, 'preview.jpg')
                if make_thumbnail(destination, thumbnail):
                    self.record(asset, thumbnail, 'thumbnail')
            count += 1
        return count

    def stats(self):
        counts={}
        for row in self.read_index():
            counts[row['type']]=counts.get(row['type'],0)+1
        return {'root':str(self.root),'catalog':str(self.catalog_path),'index':str(self.index_path),'counts':counts}


def checksum(path):
    digest = hashlib.sha256()
    with Path(path).open('rb') as file:
        for chunk in iter(lambda:file.read(1024*1024), b''):
            digest.update(chunk)
    return digest.hexdigest()


def probe_video(path):
    tool = shutil.which('ffprobe')
    if not tool:
        return {}
    try:
        result = subprocess.run([tool,'-v','error','-select_streams','v:0','-show_entries',
            'stream=width,height,avg_frame_rate:format=duration','-of','json',str(path)],
            capture_output=True, timeout=30, creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        data = json.loads(result.stdout)
        stream = data['streams'][0]
        fps = float(Fraction(stream.get('avg_frame_rate','0/1')))
        return {'width':stream['width'],'height':stream['height'],'fps':fps or None,
                'duration':float(data.get('format',{}).get('duration',0)) or None}
    except (OSError,ValueError,KeyError,IndexError,ZeroDivisionError,subprocess.TimeoutExpired):
        return {}


def make_thumbnail(source, destination):
    if destination.exists():
        return True
    tool = shutil.which('ffmpeg')
    if not tool:
        return False
    destination.parent.mkdir(parents=True,exist_ok=True)
    try:
        result = subprocess.run([tool,'-v','error','-ss','0','-i',str(source),'-frames:v','1',
            '-vf','scale=640:-2','-y',str(destination)],capture_output=True,timeout=45,
            creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        return result.returncode==0 and destination.exists()
    except (OSError,subprocess.TimeoutExpired):
        return False
