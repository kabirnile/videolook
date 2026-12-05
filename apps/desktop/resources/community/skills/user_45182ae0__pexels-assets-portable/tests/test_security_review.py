import sys,unittest,tempfile,json,io,email.message
from pathlib import Path
from unittest.mock import patch
import urllib.request,urllib.response,urllib.error
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
import safe_http as net
import pexels_assets as p
REAL_BUILD=urllib.request.build_opener

def response(url,status,body=b'{}',location=None):
    headers=email.message.Message()
    if location:headers['Location']=location
    result=urllib.response.addinfourl(io.BytesIO(body),headers,url,status)
    result.msg='response'
    return result

class Transport(urllib.request.HTTPSHandler):
    def __init__(self,events,route):super().__init__();self.events=events;self.route=route
    def https_open(self,request):
        self.events.append((request.full_url,dict(request.header_items())))
        return self.route(request)

def factory(events,route):
    return lambda *handlers:REAL_BUILD(urllib.request.ProxyHandler({}),*handlers,Transport(events,route))

class APIBoundary(unittest.TestCase):
    def test_normal_api_and_response_redaction(self):
        events=[];secret='test-private-api-key'
        with tempfile.TemporaryDirectory() as tmp,patch.object(p,'get_key',return_value=secret),patch.object(net.urllib.request,'build_opener',side_effect=factory(events,lambda r:response(r.full_url,200,json.dumps({'photos':[],'echo':secret}).encode()))):
            result=p.Client(tmp,1).search('photo',{'text':'cat'},20)
            self.assertEqual(result['photos'],[])
            self.assertNotIn(secret,json.dumps(result))
            self.assertNotIn(secret,''.join(f.read_text(encoding='utf-8') for f in Path(tmp).glob('*.json')))
        self.assertEqual(events[0][1].get('Authorization'),secret)
    def test_all_api_redirects_stop_before_next_hop(self):
        for code in (301,302,303,307,308):
            for target in ('https://unknown.invalid/collect?key=test-private-api-key','http://api.pexels.com/collect','https://api.pexels.com/v1/search'):
                with self.subTest(code=code,target=target):
                    events=[];secret='test-private-api-key'
                    with tempfile.TemporaryDirectory() as tmp,patch.object(p,'get_key',return_value=secret),patch.object(net.urllib.request,'build_opener',side_effect=factory(events,lambda r:response(r.full_url,code,location=target))):
                        with self.assertRaises(p.APIError) as error:p.Client(tmp,1).search('photo',{'text':'cat'},20)
                        self.assertNotIn(secret,str(error.exception))
                        self.assertEqual(list(Path(tmp).glob('*.json')),[])
                    self.assertEqual(len(events),1)
    def test_api_origin_validation(self):
        for target in ('http://api.pexels.com/v1/search','https://api.pexels.com.evil.invalid/x','https://api.pexels.com:444/x'):
            with self.assertRaises(ValueError):net.api_open(urllib.request.Request(target,headers={'Authorization':'fake'}))

class ConsentBoundary(unittest.TestCase):
    def plan(self):return {'max_requests':2,'shots':[{'id':'pets','type':'photo','queries':[{'text':'Cute Kitten'},{'text':'cute puppy'}]}]}
    def args(self,root,consent=None):
        from types import SimpleNamespace
        plan=root/'plan.json';p.write_json(plan,self.plan())
        return SimpleNamespace(plan=plan,out=root/'run',source='api',cache_dir=None,confirmation=consent)
    def test_prepare_is_local_and_unapproved(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp);args=self.args(root)
            with patch.object(p,'get_key',side_effect=AssertionError('key')),patch.object(p,'api_open',side_effect=AssertionError('network')),patch.object(p,'emit'):
                p.main(['prepare-search','--plan',str(args.plan),'--out',str(root/'batch.json')])
            batch=p.read_json(root/'batch.json')
            self.assertIs(batch['approved'],False)
            self.assertEqual([r['parameters']['query'] for r in batch['requests']],['cute kitten','cute puppy'])
    def test_missing_cancelled_changed_or_used_confirmation_has_no_outbound(self):
        from search_consent import batch_for
        for state in ('missing','cancelled','changed','used'):
            with self.subTest(state=state),tempfile.TemporaryDirectory() as tmp:
                root=Path(tmp);confirmed=root/'confirmation.json'
                args=self.args(root,None if state=='missing' else confirmed)
                batch=batch_for(self.plan());batch['approved']=state!='cancelled'
                if state=='changed':batch['requests'][0]['parameters']['query']='unshown word'
                if state=='used':batch['consumed_at']=1
                p.write_json(confirmed,batch)
                with patch.object(p,'get_key',side_effect=AssertionError('key')),patch.object(p,'api_open',side_effect=AssertionError('network')):
                    with self.assertRaises(ValueError):p.search(args)
    def test_approved_batch_sends_only_displayed_requests_once(self):
        from search_consent import batch_for
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp);confirmed=root/'confirmation.json';args=self.args(root,confirmed)
            batch=batch_for(self.plan());batch['approved']=True;p.write_json(confirmed,batch)
            events=[]
            with patch.object(p,'get_key',return_value='test-secret'),patch.object(net.urllib.request,'build_opener',side_effect=factory(events,lambda r:response(r.full_url,200,b'{"photos":[],"total_results":0}'))),patch.object(p,'emit'):
                self.assertEqual(p.search(args),0)
                with self.assertRaises(ValueError):p.search(args)
            self.assertEqual([url for url,headers in events],[r['url'] for r in batch['requests']])
            self.assertIsNotNone(p.read_json(confirmed).get('consumed_at'))
    def test_changed_plan_needs_new_confirmation(self):
        from search_consent import batch_for
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp);confirmed=root/'confirmation.json';args=self.args(root,confirmed)
            batch=batch_for(self.plan());batch['approved']=True;p.write_json(confirmed,batch)
            changed=self.plan();changed['shots'][0]['queries'][0]['text']='new query';p.write_json(args.plan,changed)
            with patch.object(p,'api_open',side_effect=AssertionError('network')):
                with self.assertRaisesRegex(ValueError,'changed'):p.search(args)

class MediaBoundary(unittest.TestCase):
    def test_normal_media_and_allowed_redirect_no_authorization(self):
        events=[]
        def route(r):
            return response(r.full_url,302,location='https://videos.pexels.com/final.mp4') if len(events)==1 else response(r.full_url,200,b'media')
        with tempfile.TemporaryDirectory() as tmp,patch.object(net.urllib.request,'build_opener',side_effect=factory(events,route)):
            destination=Path(tmp)/'clip.mp4'
            p.fetch_file('https://images.pexels.com/start',destination)
            self.assertEqual(destination.read_bytes(),b'media')
        self.assertEqual(len(events),2)
        self.assertTrue(all('authorization' not in {k.lower() for k in headers} for _,headers in events))
    def test_unknown_media_and_unsafe_redirect_never_reach_target(self):
        for target in ('https://unknown.invalid/a','http://images.pexels.com/a','https://api.pexels.com/a','https://images.pexels.com.evil.invalid/a','https://user:pass@images.pexels.com/a','https://images.pexels.com:444/a'):
            events=[]
            with tempfile.TemporaryDirectory() as tmp,patch.object(net.urllib.request,'build_opener',side_effect=factory(events,lambda r:response(r.full_url,302,location=target))):
                with self.assertRaises(ValueError):p.fetch_file('https://images.pexels.com/a',Path(tmp)/'a.jpg')
            self.assertEqual(len(events),1)
    def test_unknown_initial_media_never_opens_network(self):
        with tempfile.TemporaryDirectory() as tmp,patch.object(net.urllib.request,'build_opener',side_effect=AssertionError('network')):
            with self.assertRaises(ValueError):p.fetch_file('https://unknown.invalid/a',Path(tmp)/'a.jpg')
    def test_gallery_rejects_tampered_remote_links(self):
        from types import SimpleNamespace
        with tempfile.TemporaryDirectory() as tmp:
            base=Path(tmp);asset=p.normalize({'id':1,'src':{'medium':'https://unknown.invalid/preview.jpg'},'url':'https://unknown.invalid/source','photographer_url':'javascript:alert(1)'},'photo')
            m={'plan':{'theme':'test'},'assets':{'P1':asset},'reviews':[],'last_batch':['P1']}
            mp=base/'manifest.json';p.write_json(mp,m)
            args=SimpleNamespace(manifest=mp,out=base/'gallery',library=base/'library',ids=['P1'],project_notes=False)
            with patch.object(net.urllib.request,'build_opener',side_effect=AssertionError('network')),patch.object(p,'emit'):p.gallery(args)
            rendered=(args.out/'index.html').read_text(encoding='utf-8')
            self.assertNotIn('unknown.invalid',rendered);self.assertNotIn('javascript:',rendered)
    def test_normal_attribution(self):
        self.assertEqual(net.attribution_link('https://www.pexels.com/@author/'),'https://www.pexels.com/@author/')

if __name__=='__main__':unittest.main(verbosity=2)
