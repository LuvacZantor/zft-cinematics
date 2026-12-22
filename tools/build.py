#!/usr/bin/env python3
"""Reproducibly package the complete module, without modifying source files."""
import argparse, hashlib, json, pathlib, zipfile
root = pathlib.Path(__file__).resolve().parents[1]
manifest = json.loads((root / "module.json").read_text())
parser = argparse.ArgumentParser()
parser.add_argument("--output", type=pathlib.Path, default=root.parent / f'{manifest["id"]}-v{manifest["version"]}.zip')
args = parser.parse_args()
output = args.output.resolve()
expected = f'{manifest["id"]}-v{manifest["version"]}.zip'
assert output.name == expected, f"Filename must be {expected}"
assert root not in output.parents, "Output must be outside module source"
exclude={".git","node_modules","__pycache__",".DS_Store","Thumbs.db","coverage"}
files=sorted(p for p in root.rglob("*") if p.is_file() and not any(x in exclude for x in p.relative_to(root).parts) and p.suffix not in {".zip",".log",".pyc"})
output.parent.mkdir(parents=True, exist_ok=True)
with zipfile.ZipFile(output,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=9) as archive:
    for path in files:
        member=f'{manifest["id"]}/{path.relative_to(root).as_posix()}'
        info=zipfile.ZipInfo(member,date_time=(2026,12,22,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;info.external_attr=0o100644<<16
        archive.writestr(info,path.read_bytes(),compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(output) as archive:
    assert archive.testzip() is None
    assert len(archive.namelist())==len(files)
    assert all(name.startswith(manifest["id"]+"/") for name in archive.namelist())
    for p in files:
        assert archive.read(f'{manifest["id"]}/{p.relative_to(root).as_posix()}') == p.read_bytes()
print(json.dumps({"file":str(output),"version":manifest["version"],"files":len(files),"bytes":output.stat().st_size,"sha256":hashlib.sha256(output.read_bytes()).hexdigest()},indent=2))
