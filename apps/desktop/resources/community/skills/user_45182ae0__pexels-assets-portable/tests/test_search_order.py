import sys,os,json,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
from types import SimpleNamespace
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
import pexels_assets as p
from search_preference import resolve_order,config_path
from search_consent import batch_for

class SearchOrder(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.base=Path(self.tmp.name)
        self.before=Path.cwd();os.chdir(self.base)
        self.env=patch.dict(os.environ,{},clear=True);self.env.start()
        self.plan={'shots':[{'id':'pets','type':'photo','queries':[{'text':'cute puppy'}]}]}
        self.planfile=self.base/'plan.json';p.write_json(self.planfile,self.plan)
    def tearDown(self):self.env.stop();os.chdir(self.before);self.tmp.cleanup()
    def args(self,source='auto',order=None,confirmation=None):
        return SimpleNamespace(plan=self.planfile,out=self.base/'run',source=source,search_order=order,confirmation=confirmation,cache_dir=None)
    def test_default_is_local_and_explicit_order_beats_env_and_project(self):
        self.assertEqual(resolve_order(),'local-first')
        p.write_json(config_path(),{'search_order':'website-first'})
        self.assertEqual(resolve_order(),'website-first')
        os.environ['PEXELS_SEARCH_ORDER']='local-first'
        self.assertEqual(resolve_order(),'local-first')
        self.assertEqual(resolve_order('website-first'),'website-first')
    def test_project_switch_is_persisted_without_credentials(self):
        with patch.object(p,'emit'):p.main(['config','--search-order','website-first'])
        self.assertEqual(p.read_json(config_path()),{'search_order':'website-first'})
        with patch.object(p,'emit'):p.main(['config','--search-order','local-first'])
        self.assertEqual(resolve_order(),'local-first')
    def test_website_first_does_not_read_local_or_send_without_confirmation(self):
        with patch.object(p,'local_search',side_effect=AssertionError('local lookup')),patch.object(p,'api_open',side_effect=AssertionError('network')),patch.object(p,'get_key',side_effect=AssertionError('key')),patch.object(p,'emit') as output:
            p.search(self.args(order='website-first'))
        self.assertTrue(output.call_args.args[0]['requires_confirmation'])
        self.assertFalse((self.base/'run').exists())
    def test_explicit_local_source_overrides_website_preference(self):
        p.write_json(config_path(),{'search_order':'website-first'})
        with patch.object(p,'local_search',return_value='local') as local:
            self.assertEqual(p.search(self.args(source='local')),'local')
        local.assert_called_once()
    def test_confirmed_website_first_uses_api_without_local_search(self):
        batch=batch_for(self.plan);batch['approved']=True
        confirmation=self.base/'confirmed.json';p.write_json(confirmation,batch)
        with patch.object(p,'local_search',side_effect=AssertionError('local lookup')),patch.object(p.Client,'search',return_value={'photos':[]}),patch.object(p,'emit'):
            self.assertEqual(p.search(self.args(order='website-first',confirmation=confirmation)),0)
        self.assertEqual(p.read_json(self.base/'run/manifest.json')['search_source'],'api')
    def test_cancelled_website_first_is_not_sent_or_silently_changed(self):
        batch=batch_for(self.plan);batch['approved']=False
        confirmation=self.base/'cancelled.json';p.write_json(confirmation,batch)
        with patch.object(p,'local_search',side_effect=AssertionError('local')),patch.object(p,'api_open',side_effect=AssertionError('network')),patch.object(p,'get_key',side_effect=AssertionError('key')):
            with self.assertRaises(ValueError):p.search(self.args(order='website-first',confirmation=confirmation))
    def test_invalid_preference_does_not_guess(self):
        p.write_json(config_path(),{'search_order':'unknown'})
        with self.assertRaises(ValueError):resolve_order()

if __name__=='__main__':unittest.main(verbosity=2)
