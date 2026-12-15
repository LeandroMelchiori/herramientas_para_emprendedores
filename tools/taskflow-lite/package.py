"""Assemble the static module from an isolated Vite build."""
import hashlib
import json
from pathlib import Path
import shutil
import sys

source = Path(sys.argv[1])
tools = Path(__file__).resolve().parent
destination = tools.parents[1] / "modules/taskflow-lite"
staging = source.parent / "taskflow-lite-output"
staging.mkdir()
for name in ("index.html", "manifest.json", "react192.png", "react512.png", "favicon.ico", "og-taskflow.png"):
    shutil.copy2(source / name, staging / name)
for name in ("assets", "fonts"):
    shutil.copytree(source / name, staging / name)
files = sorted(p.relative_to(staging).as_posix() for p in staging.rglob("*") if p.is_file())
digest = hashlib.sha256()
for name in files:
    digest.update(name.encode() + b"\0" + hashlib.sha256((staging / name).read_bytes()).digest())
template = (tools / "worker.js").read_text()
worker = template.replace("__REVISION__", digest.hexdigest()[:16]).replace("__PRECACHE__", json.dumps(files, indent=2))
(staging / "sw.js").write_text(worker)
if destination.exists():
    shutil.rmtree(destination)
shutil.copytree(staging, destination)
