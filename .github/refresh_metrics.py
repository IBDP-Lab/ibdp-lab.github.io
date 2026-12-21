# Refresh public research counts without access to the editor or private records.
from datetime import datetime, timezone
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import sys
import time
from urllib.parse import quote
from urllib.request import Request, build_opener, HTTPRedirectHandler

class Targets(HTMLParser):
    def __init__(self):
        super().__init__()
        self.keys = set()
    def handle_starttag(self, tag, attrs):
        key = dict(attrs).get('data-metric')
        if key:
            self.keys.add(key)

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None

def metric(key):
    kind, name = key.split(':', 1)
    headers = {'User-Agent':'IBDP-Lab/1.0 (+https://ibdp-lab.github.io/index.html)', 'Accept':'application/json'}
    if kind == 'doi' and re.fullmatch(r'10\.\d{4,9}/\S{1,240}', name):
        url = 'https://api.crossref.org/works/' + quote(name, safe='')
        field = 'is-referenced-by-count'
    elif re.fullmatch(r'[\w.-]+/[\w.-]+', name, re.ASCII) and not {'.','..'}.intersection(name.split('/')):
        if kind == 'github':
            url = 'https://api.github.com/repos/' + name
            field = 'stargazers_count'
            if os.environ.get('GH_READ_TOKEN'):
                headers['Authorization'] = 'Bearer ' + os.environ['GH_READ_TOKEN']
        elif kind in ('model','dataset'):
            url = 'https://huggingface.co/api/' + kind + 's/' + name
            field = 'downloads'
        else:
            raise ValueError('Invalid platform')
    else:
        raise ValueError('Invalid identifier')
    with build_opener(NoRedirect()).open(Request(url, headers=headers), timeout=8) as response:
        data = json.loads(response.read(4000000))
    if kind == 'doi':
        data = data['message']
        if data['DOI'].lower() != name.lower():
            raise ValueError('DOI mismatch')
    count = data[field]
    if type(count) is not int or count < 0:
        raise ValueError('Invalid count')
    return count

def refresh(keys, old, reader=metric):
    new = {}
    successes = 0
    for key in sorted(keys):
        try:
            count = reader(key)
            new[key] = {'count':count,'date':datetime.now(timezone.utc).date().isoformat()}
            successes += 1
        except Exception as error:
            print('::warning::',key.split(':')[0],type(error).__name__)
            if key in old:
                new[key] = old[key]
        if reader is metric:
            time.sleep(.35)
    print('Updated',successes,'of',len(keys),'· retained',len(new)-successes)
    if keys and not successes:
        raise RuntimeError('No service responded; retaining previous snapshot')
    return new

if __name__ == '__main__':
    root = Path(sys.argv[1] if len(sys.argv)>1 else '.')
    parser = Targets()
    for name in ('publications.html','works.html','people.html'):
        parser.feed((root/name).read_text('utf-8'))
    cache = root/'metrics.json'
    old = json.loads(cache.read_text('utf-8')) if cache.exists() else {}
    data = refresh(parser.keys,old)
    cache.write_text(json.dumps(data,sort_keys=True,indent=2)+'\n',encoding='utf-8')
