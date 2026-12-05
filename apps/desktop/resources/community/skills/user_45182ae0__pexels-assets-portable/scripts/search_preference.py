"""Local-only search-order preferences; never store credentials here."""
import json
import os
from pathlib import Path

ORDERS=('local-first','website-first')


def config_path():
    return Path.cwd()/'.pexels-assets.json'


def read_preferences():
    path=config_path()
    if not path.exists():return {}
    data=json.loads(path.read_text(encoding='utf-8-sig'))
    if not isinstance(data,dict):raise ValueError('Preference file must be a JSON object')
    return data


def resolve_order(explicit=None):
    # An explicit flag/environment must work even if a stale project config is invalid.
    value=explicit or os.environ.get('PEXELS_SEARCH_ORDER')
    if not value:value=read_preferences().get('search_order','local-first')
    if value not in ORDERS:raise ValueError('search_order must be local-first or website-first')
    return value
