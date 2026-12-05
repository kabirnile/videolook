"""Runtime configuration and relative paths; no host-specific defaults."""
import copy
import os
from pathlib import Path, PureWindowsPath


def media_path(value, root):
    text=str(value).replace('\\','/')
    if '://' in text:
        raise ValueError('Expected a library-relative filesystem path')
    path=Path(text)
    if path.is_absolute():
        resolved=path.resolve()
    elif PureWindowsPath(text).is_absolute():
        raise ValueError('Foreign absolute media path; import or normalize a copied catalog first')
    else:
        resolved=(Path(root)/path).resolve()
    if not resolved.is_relative_to(Path(root).resolve()):
        raise ValueError('Media path escapes the configured library')
    return resolved


def relative_path(value, root):
    return media_path(value,root).relative_to(Path(root).resolve()).as_posix()


def library_root(explicit=None, manifest=None, manifest_path=None):
    configured=explicit or os.environ.get('PEXELS_ASSET_LIBRARY')
    if configured:
        if os.name!='nt' and PureWindowsPath(str(configured)).is_absolute():
            raise ValueError('Set a path valid for this runtime in --library or PEXELS_ASSET_LIBRARY')
        return Path(configured).expanduser().resolve()
    manifest=manifest or {}
    ref=manifest.get('library_reference')
    if ref:
        if ref.get('requires_configuration'):
            raise ValueError('This run uses an external library; pass --library or set PEXELS_ASSET_LIBRARY')
        return (Path(manifest_path).resolve().parent/ref['relative_to_manifest']).resolve()
    if manifest.get('library_root'):
        legacy=manifest['library_root']
        if os.name!='nt' and PureWindowsPath(legacy).is_absolute():
            raise ValueError('Legacy run references another host; configure the library explicitly')
        return Path(legacy).resolve()
    return Path.cwd()/'assets'/'pexels'


def store_manifest(data, filename):
    stored=copy.deepcopy(data)
    root=Path(stored.pop('library_root')).resolve()
    try:
        reference=os.path.relpath(root,Path(filename).resolve().parent).replace('\\','/')
        stored['library_reference']={'relative_to_manifest':reference}
    except ValueError:
        stored['library_reference']={'requires_configuration':True}
    def encode(value):
        if isinstance(value,list):return [encode(v) for v in value]
        if not isinstance(value,dict):return value
        result={}
        for key,item in value.items():
            if key in ('local_file','preview_file','preview_video','local_path') and item:
                result[key]=relative_path(item,root)
            elif key=='link' and isinstance(item,str) and item.startswith('file:'):
                continue
            else:result[key]=encode(item)
        return result
    stored['assets']=encode(stored['assets'])
    return stored


def load_run(data, root):
    loaded=copy.deepcopy(data)
    loaded['library_root']=str(root)
    def expand(value):
        if isinstance(value,list):return [expand(v) for v in value]
        if not isinstance(value,dict):return value
        result={}
        for key,item in value.items():
            if key in ('local_file','preview_file','preview_video','local_path') and item:
                result[key]=str(media_path(item,root))
            else:result[key]=expand(item)
        if result.get('local_path') and not result.get('link'):
            result['link']=Path(result['local_path']).as_uri()
        return result
    loaded['assets']=expand(loaded['assets'])
    return loaded


def portable_record(record, root):
    data=copy.deepcopy(record)
    data['schema_version']=4
    by_id={}
    def normalize_spec(spec, owned_path=None):
        if not spec:return spec
        spec=copy.deepcopy(spec)
        if owned_path:
            spec['local_path']=relative_path(owned_path,root)
        elif spec.get('local_path'):
            spec['local_path']=relative_path(spec['local_path'],root)
        if str(spec.get('link','')).startswith('file:'):
            spec.pop('link',None)
        return spec
    for variant in data.get('variants',[]):
        variant['path']=relative_path(variant['path'],root)
        variant['video_file']=normalize_spec(variant.get('video_file'),variant['path']) if variant.get('video_file') else None
        if variant.get('video_file') and variant['video_file'].get('id') is not None:
            by_id[variant['video_file']['id']]=variant['path']
    files=data['asset'].get('files',[])
    data['asset']['files']=[normalize_spec(spec,by_id.get(spec.get('id'))) for spec in files]
    inspection=data.get('inspection',{})
    if inspection.get('version_path'):
        inspection['version_path']=relative_path(inspection['version_path'],root)
    return data


def runtime_record(record, root):
    data=portable_record(record,root)
    for spec in data['asset'].get('files',[])+[v['video_file'] for v in data.get('variants',[]) if v.get('video_file')]:
        if spec.get('local_path'):
            spec['local_path']=str(media_path(spec['local_path'],root))
            if not spec.get('link'):spec['link']=Path(spec['local_path']).as_uri()
    return data
