"""Read-only post-deployment check. Never print remote content."""
import concurrent.futures
import hashlib
import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request

BASE="https://insuns21.github.io/ai-semi-endogenous-growth/"

def url(path):
    if not path or path.startswith("/") or ".." in path.split("/") or "\\" in path:
        raise ValueError("invalid path")
    return BASE+urllib.parse.quote(path,safe="/")

def compare(item):
    path,digest=item
    targets=[url(path)]
    if path=="index.html":
        targets.append(BASE)
    elif path.endswith("/index.html"):
        targets.append(url(path[:-len("index.html")]))
    for target in targets:
        for attempt in range(5):
            try:
                req=urllib.request.Request(target,headers={"Cache-Control":"no-cache"})
                with urllib.request.urlopen(req,timeout=15) as response:
                    if not response.geturl().startswith(BASE):
                        raise ValueError("redirect outside project")
                    if path.endswith('.mjs') and response.headers.get_content_type() not in ('text/javascript','application/javascript','application/ecmascript','text/ecmascript'):
                        raise ValueError('unexpected module MIME type')
                    data=response.read(16*1024*1024+1)
                if len(data)>16*1024*1024 or hashlib.sha256(data).hexdigest()!=digest:
                    raise ValueError("published content mismatch")
                break
            except Exception:
                if attempt==4:
                    raise ValueError("public asset verification failed") from None
                time.sleep(5*(attempt+1))

def main():
    if os.environ["DEPLOYED_URL"].rstrip("/")+"/"!=BASE:
        raise ValueError("unexpected deployment URL")
    expected=json.loads(os.environ["EXPECTED_MANIFEST"])
    if "index.html" not in expected:
        raise ValueError("missing expected homepage")
    # .nojekyll is an artifact control file and need not be HTTP-served.
    files=[(p,h) for p,h in expected.items() if p!=".nojekyll"]
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        list(pool.map(compare,files))
    for path in ["AGENTS.md","plan/tasks.json","package.json","lectures_all12.pdf",".build_assets/","edge_profile/"]:
        req=urllib.request.Request(url(path),method="HEAD")
        try:
            with urllib.request.urlopen(req,timeout=15):
                raise ValueError("forbidden path unexpectedly served")
        except urllib.error.HTTPError as exc:
            if exc.code not in (404,410):
                raise ValueError("unexpected forbidden-path status") from None
    print(f"Verified {len(files)} public files, directory URLs, and 6 forbidden-path responses.")

if __name__=="__main__":
    try:
        main()
    except Exception:
        print("Live Pages verification failed; inspect deployment locally without logging response bodies.")
        raise SystemExit(1)
