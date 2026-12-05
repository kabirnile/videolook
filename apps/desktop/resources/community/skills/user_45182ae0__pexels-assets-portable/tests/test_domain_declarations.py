"""Declare embedded attribution hosts without expanding HTTP client permissions."""
import sys,json,re,unittest
from pathlib import Path
from unittest.mock import patch
import urllib.request
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
import safe_http as net

class DomainDeclarations(unittest.TestCase):
    def test_runtime_source_url_hosts_are_declared(self):
        config=json.loads((ROOT/'openfilm.json').read_text(encoding='utf-8'))
        declared=set(config['permissions']['network']['domains'])
        literal_hosts=set()
        for source in (ROOT/'scripts').glob('*.py'):
            literal_hosts.update(re.findall(r'https?://([A-Za-z0-9.-]+)',source.read_text(encoding='utf-8')))
        self.assertTrue(literal_hosts<=declared,repr(literal_hosts-declared))
        self.assertIn('www.pexels.com',declared)
        for permission in config['permissions'].values():
            for text in permission.get('why',{}).values():self.assertLessEqual(len(text.encode('utf-16-le'))//2,200)
    def test_attribution_is_click_only_not_an_http_target(self):
        self.assertNotIn('www.pexels.com',net.API_HOSTS|net.MEDIA_HOSTS)
        self.assertEqual(net.attribution_link('https://www.pexels.com/'),'https://www.pexels.com/')
        with patch.object(net.urllib.request,'build_opener',side_effect=AssertionError('No network may be opened')):
            with self.assertRaises(ValueError):net.api_open(urllib.request.Request('https://www.pexels.com/'))
            with self.assertRaises(ValueError):net.media_open('https://www.pexels.com/')

if __name__=='__main__':unittest.main(verbosity=2)
