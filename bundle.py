"""Build from a clean npm ci with esbuild 0.27.4 and @anthropic-ai/mcpb 2.1.2 on PATH."""
from pathlib import Path
import json,subprocess,sys
dest=Path(sys.argv[1]).resolve()
out=dest/'mcpb'
out.mkdir(exist_ok=True)
meta=dest/'bundle-meta.json'
subprocess.run(['esbuild','desktop.js','--platform=node','--target=node20','--format=cjs','--bundle','--outfile='+str(out/'server.cjs'),'--metafile='+str(meta),'--legal-comments=inline'],check=True)
pkgs=set()
for s in json.loads(meta.read_bytes())['inputs']:
    p=Path(s)
    if 'node_modules' in p.parts:
        pkgs.add(next(q for q in p.parents if q.parent.name=='node_modules' or (q.parent.parent.name=='node_modules' and q.parent.name.startswith('@'))))
notices=[]
for p in sorted(pkgs):
    info=json.loads((p/'package.json').read_bytes())
    licenses=[q for q in sorted(p.iterdir()) if q.is_file() and q.name.lower().startswith(('license','licence','copying','notice'))]
    if not licenses:raise ValueError('Missing license for '+str(p))
    notices.append(info['name']+' '+info['version']+'\n'+'\n'.join(q.read_text() for q in licenses))
(out/'THIRD-PARTY-NOTICES.txt').write_text('\n\n'.join(notices))
(out/'manifest.json').write_bytes(Path('manifest.json').read_bytes())
(out/'LICENSE').write_bytes(Path('LICENSE').read_bytes())
assert {p.name for p in out.iterdir()}=={'LICENSE','THIRD-PARTY-NOTICES.txt','server.cjs','manifest.json'}
subprocess.run(['mcpb','pack',str(out),str(dest/'timevolt-decisions.mcpb')],check=True)
