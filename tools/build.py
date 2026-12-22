#!/usr/bin/env python3
"""Deterministic complete manual-install package. Python 3.10+, Node 22+ for regression suite.
Run from any directory: python tools/build.py /path/to/output-directory
The explicit package-files.txt is the approved source inclusion list. It includes
all historical source/docs, runtime files, and local regression/build tooling.
"""
import hashlib, json, sys, zipfile
from pathlib import Path
root=Path(__file__).resolve().parent.parent
out=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root.parent/'dist'
out.mkdir(parents=True,exist_ok=True)
m=json.loads((root/'module.json').read_text())
id,version=m['id'],m['version']
paths=(root/'tools/package-files.txt').read_text().splitlines()
assert len(paths)==len(set(paths)) and all(p and not p.startswith('/') and '..' not in Path(p).parts for p in paths)
assert set(paths)=={str(p.relative_to(root)).replace('\\','/') for p in root.rglob('*') if p.is_file() and '.git' not in p.relative_to(root).parts},'Source inventory differs from explicit package list'
for path in m['esmodules']+m['styles']:assert path in paths
archive=out/f'{id}-v{version}.zip'
with zipfile.ZipFile(archive,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for p in sorted(paths):
  f=root/p; assert f.is_file() and not f.is_symlink(),p
  info=zipfile.ZipInfo(f'{id}/{p}',date_time=(2026,12,9,0,0,0));info.create_system=3;info.external_attr=0o100644<<16;info.compress_type=zipfile.ZIP_DEFLATED
  z.writestr(info,f.read_bytes(),compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None
 assert set(z.namelist())=={f'{id}/{p}' for p in paths}
 assert json.loads(z.read(f'{id}/module.json'))['version']==version
 assert all(z.read(f'{id}/{p}')==(root/p).read_bytes() for p in paths)
print(json.dumps({'file':str(archive),'sha256':hashlib.sha256(archive.read_bytes()).hexdigest(),'files':len(paths),'version':version},indent=2))
