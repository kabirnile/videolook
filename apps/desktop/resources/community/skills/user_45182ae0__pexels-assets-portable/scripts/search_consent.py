"""Batch display and explicit approval binding; entirely local, never reads a key."""
import hashlib
import json
import time
from urllib.parse import urlencode

API='https://api.pexels.com/v1/'


def request_spec(kind,query,per_page):
    params={'query':' '.join(query['text'].split()).casefold(),'locale':query.get('locale','en-US'),
            'per_page':per_page,'page':query.get('page',1)}
    if kind=='photo' and query.get('color'):params['color']=query['color']
    if query.get('orientation'):params['orientation']=query['orientation']
    endpoint='search' if kind=='photo' else 'videos/search'
    return {'type':kind,'endpoint':API+endpoint,'parameters':params,
            'url':API+endpoint+'?'+urlencode(sorted(params.items()))}


def batch_for(plan):
    requests=[]
    for qi in range(max(len(s['queries']) for s in plan['shots'])):
        for shot in plan['shots']:
            if qi>=len(shot['queries']):continue
            query=dict(shot['queries'][qi])
            if shot.get('constraints',{}).get('native_orientation'):
                query['orientation']=shot['constraints']['native_orientation']
            requests.append(request_spec(shot['type'],query,plan.get('per_page',20)))
    batch={'destination':'https://api.pexels.com','max_network_attempts':plan.get('max_requests',6),'requests':requests}
    canonical=json.dumps(batch,ensure_ascii=False,sort_keys=True,separators=(',',':'))
    return dict(batch,batch_id=hashlib.sha256(canonical.encode()).hexdigest(),approved=False)


def consume_confirmation(path,plan,read,write):
    if not path:
        raise ValueError('API search needs explicit batch confirmation; run prepare-search first')
    consent=read(path)
    batch=batch_for(plan)
    if consent.get('approved') is not True or consent.get('consumed_at') is not None:
        raise ValueError('Batch is not approved or confirmation was already consumed')
    expected={k:v for k,v in batch.items() if k!='approved'}
    actual={k:consent.get(k) for k in expected}
    if actual!=expected:
        raise ValueError('Batch changed; display the new batch and obtain fresh confirmation')
    consent['consumed_at']=time.time()
    write(path,consent)
