"""Build a local decision index from selected files. No network or receipt issuance."""
from pathlib import Path
from datetime import datetime,timezone
import argparse,hashlib,json

def describe(path):
    if path.is_symlink() or not path.is_file():
        raise ValueError("Select a regular file directly.")
    h=hashlib.sha256()
    count=0
    with path.open('rb') as f:
        for chunk in iter(lambda:f.read(1024*1024),b''):
            h.update(chunk)
            count+=len(chunk)
    return dict(name=path.name,bytes=count,sha256=h.hexdigest())

def build(paths,decision,reason='',previous=None):
    paths=list(map(Path,paths))
    if not 1<=len(paths)<=99 or any(len(p.name.encode('utf-16-le'))>1024 for p in paths) or len({p.name for p in paths})!=len(paths):
        raise ValueError("Choose 1 to 99 files with distinct names.")
    if not decision.strip() or len(decision.encode('utf-16-le'))>440 or len(reason.encode('utf-16-le'))>3200:
        raise ValueError("Supply a decision of up to 220 characters and a reason of up to 1600.")
    if any(c in '\x00\u202a\u202b\u202c\u202d\u202e\u2066\u2067\u2068\u2069' for s in [decision,reason]+[p.name for p in paths] for c in s):
        raise ValueError("Remove control characters from names and text.")
    parent=None
    if previous is not None:
        path=Path(previous)
        if path.is_symlink() or not path.is_file() or path.stat().st_size>1024*1024:
            raise ValueError("Choose a previous decision JSON file.")
        raw=path.read_bytes()
        prev=json.loads(raw)
        if not valid(prev):
            raise ValueError("Previous input must be a decision file.")
        parent=hashlib.sha256(raw).hexdigest()
    files=[describe(p) for p in paths]
    when=datetime.now(timezone.utc).isoformat(timespec='milliseconds').replace('+00:00','Z')
    return dict(format='decision-files/1',decision=decision.strip(),reason=reason.strip(),
                recorded=when,previous=parent,files=files)


def valid(item):
    import re
    def ishash(s):
        return isinstance(s,str) and re.fullmatch('[a-f0-9]{64}',s) is not None
    def text(s,n):
        return isinstance(s,str) and len(s.encode('utf-16-le'))<=n*2 and not any(c in '\x00\u202a\u202b\u202c\u202d\u202e\u2066\u2067\u2068\u2069' for c in s)
    if not isinstance(item,dict) or set(item)!={'format','decision','reason','recorded','previous','files'} or item['format']!='decision-files/1':
        return False
    if not text(item['decision'],220) or not item['decision'].strip() or not text(item['reason'],1600):
        return False
    if item['previous'] is not None and not ishash(item['previous']):
        return False
    try:
        when=datetime.strptime(item['recorded'],'%Y-%m-%dT%H:%M:%S.%fZ')
        if when.isoformat(timespec='milliseconds')+'Z'!=item['recorded']:
            return False
    except (ValueError,TypeError):
        return False
    rows=item['files']
    if not isinstance(rows,list) or not 1<=len(rows)<=99:
        return False
    names=set()
    for f in rows:
        if not isinstance(f,dict) or set(f)!={'name','bytes','sha256'} or not ishash(f['sha256']):
            return False
        if not text(f['name'],512) or not f['name'] or f['name'] in names or type(f['bytes'])!=int or not 0<=f['bytes']<2**53:
            return False
        names.add(f['name'])
    return True

def encode(item):
    if not valid(item):
        raise ValueError('Invalid decision index.')
    return (json.dumps(item,ensure_ascii=False,indent=2)+'\n').encode()

def save(item, directory='.'):
    import os
    data=encode(item)
    target=Path(directory)/('D-'+hashlib.sha256(data).hexdigest()[:12].upper()+'.json')
    with open(target,'xb',opener=lambda path,flags:os.open(path,flags,0o600)) as f:
        f.write(data)
    return target

def compare(item,paths):
    if not valid(item):
        raise ValueError('Invalid decision index.')
    got={}
    for path in paths:
        f=describe(Path(path))
        if f['name'] in got:
            raise ValueError('Use distinct file names.')
        got[f['name']]=f
    result=[]
    for f in item['files']:
        g=got.pop(f['name'],None)
        result.append(dict(name=f['name'],status='missing' if g is None else 'match' if f==g else 'changed'))
    return result+[dict(name=k,status='extra') for k in got]

def main():
    p=argparse.ArgumentParser(description=__doc__)
    sub=p.add_subparsers(dest='cmd',required=True)
    make=sub.add_parser('prepare')
    make.add_argument('--decision',required=True)
    make.add_argument('--reason',default='')
    make.add_argument('--previous',type=Path)
    make.add_argument('files',nargs='+',type=Path)
    check=sub.add_parser('compare')
    check.add_argument('index',type=Path)
    check.add_argument('files',nargs='*',type=Path)
    a=p.parse_args()
    try:
        if a.cmd=='prepare':
            print(save(build(a.files,a.decision,a.reason,a.previous)))
        else:
            if a.index.is_symlink() or not a.index.is_file() or a.index.stat().st_size>1024*1024:
                raise ValueError('Choose a decision JSON file.')
            rows=compare(json.loads(a.index.read_bytes()),a.files)
            print(json.dumps(rows))
            return int(any(f['status']!='match' for f in rows))
    except (OSError,ValueError) as err:
        p.error(str(err))
