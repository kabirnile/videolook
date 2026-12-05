"""Gallery behavior and documentation must never reintroduce remote-image fallback."""
import sys,json,tempfile,unittest
from pathlib import Path
from types import SimpleNamespace
from contextlib import ExitStack
from html.parser import HTMLParser
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
import pexels_assets as p
from asset_library import Library

class Images(HTMLParser):
    def __init__(self):super().__init__();self.sources=[]
    def handle_starttag(self,tag,attrs):
        if tag=='img':self.sources.append(dict(attrs).get('src',''))

class GalleryLocalOnly(unittest.TestCase):
    def render(self,root,remote,local=False,deleted=False):
        library=Library(root/'library')
        asset=p.normalize({'id':1,'width':100,'height':100,'url':'https://www.pexels.com/photo/1/',
            'photographer':'Photographer','photographer_url':'https://www.pexels.com/@photographer/',
            'src':{'medium':remote}},'photo')
        if local or deleted:
            file=library.destination(asset,'preview.jpg');file.parent.mkdir(parents=True)
            file.write_bytes(b'local-preview')
            library.record(asset,file,'thumbnail')
            asset['preview_file']=str(file)
            if deleted:file.unlink()
        manifest={'plan':{'theme':'Gallery test'},'assets':{'P1':asset},'reviews':[],'last_batch':['P1']}
        mp=root/'manifest.json';p.write_json(mp,manifest)
        args=SimpleNamespace(manifest=mp,out=root/'gallery',library=library.root,ids=['P1'],project_notes=False)
        with ExitStack() as stack:
            for name in ('api_open','media_open'):stack.enter_context(patch.object(p,name,side_effect=AssertionError('gallery must stay offline')))
            stack.enter_context(patch.object(p.urllib.request,'urlopen',side_effect=AssertionError('gallery must stay offline')))
            stack.enter_context(patch.object(p.urllib.request,'build_opener',side_effect=AssertionError('gallery must stay offline')))
            stack.enter_context(patch.object(p,'emit'))
            p.gallery(args)
        rendered=(args.out/'index.html').read_text(encoding='utf-8');images=Images();images.feed(rendered)
        return rendered,images.sources,json.loads((args.out/'materials.json').read_text(encoding='utf-8'))[0]
    def test_existing_local_preview_is_shown(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp);rendered,images,item=self.render(root,'https://images.pexels.com/a.jpg',local=True)
            self.assertEqual(images,['previews/P1.jpg'])
            self.assertEqual((root/'gallery'/images[0]).read_bytes(),b'local-preview')
            self.assertEqual(item['preview_status'],'local')
    def test_missing_local_allowed_remote_uses_placeholder(self):
        with tempfile.TemporaryDirectory() as tmp:
            rendered,images,item=self.render(Path(tmp),'https://images.pexels.com/a.jpg')
            self.assertEqual(images,[]);self.assertIn('暂无本地预览，请先运行preview',rendered)
            self.assertEqual(item['preview_status'],'run_preview_to_download')
    def test_unknown_remote_uses_placeholder_without_embedding(self):
        with tempfile.TemporaryDirectory() as tmp:
            rendered,images,item=self.render(Path(tmp),'https://unknown.invalid/a.jpg')
            self.assertEqual(images,[]);self.assertNotIn('unknown.invalid',rendered)
            self.assertEqual(item['preview_status'],'unavailable')
    def test_deleted_local_preview_does_not_fall_back_to_remote(self):
        with tempfile.TemporaryDirectory() as tmp:
            rendered,images,item=self.render(Path(tmp),'https://images.pexels.com/a.jpg',deleted=True)
            self.assertEqual(images,[]);self.assertIn('暂无本地预览，请先运行preview',rendered)
    def test_documents_do_not_restore_legacy_remote_fallback(self):
        root=Path(__file__).resolve().parents[1]
        forbidden=('缺少本地预览时使用API预览链接','缺少本地预览时使用远程链接','缺图时自动使用远程预览')
        for file in root.rglob('*.md'):
            text=file.read_text(encoding='utf-8')
            for phrase in forbidden:self.assertNotIn(phrase,text,str(file.relative_to(root)))
        usage=(root/'references/usage.md').read_text(encoding='utf-8')
        self.assertIn('../SKILL.md#本地预览规则',usage)
        self.assertIn('gallery不联网',usage)

if __name__=='__main__':unittest.main(verbosity=2)
