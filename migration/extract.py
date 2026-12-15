"""Extract only the pinned, reviewed source file list; never copy Git history."""
import hashlib
import json
import pathlib
import sys
import tarfile

def main():
    archive, manifest_file, target = map(pathlib.Path, sys.argv[1:])
    manifest=json.loads(manifest_file.read_text(encoding="utf-8"))
    allowed={e["path"]:e for e in manifest["files"]}
    if len(allowed)!=len(manifest["files"]):
        raise ValueError("duplicate manifest path")
    target=target.resolve()
    seen=set()
    archive_seen=set()
    roots=set()
    excluded=0
    with tarfile.open(archive,mode="r:gz") as tar:
        for member in tar:
            pp=pathlib.PurePosixPath(member.name)
            if pp.is_absolute() or ".." in pp.parts or "\\" in member.name or not pp.parts:
                raise ValueError("invalid archive path")
            roots.add(pp.parts[0])
            if member.isdir():
                continue
            if len(pp.parts)<2 or not member.isfile():
                raise ValueError("unexpected archive entry")
            rel="/".join(pp.parts[1:])
            if rel in archive_seen:
                raise ValueError("duplicate archive entry")
            archive_seen.add(rel)
            if any(p.lower() in {".git","edge_profile"} for p in pp.parts[1:]):
                raise ValueError("forbidden historical/profile path")
            if rel.startswith(".build_assets/"):
                excluded+=1
                continue
            if rel not in allowed:
                raise ValueError("unexpected source file")
            entry=allowed[rel]
            if member.size!=entry["size"] or member.size>16*1024*1024:
                raise ValueError("file size mismatch")
            data=tar.extractfile(member).read()
            digest=hashlib.sha1(("blob "+str(len(data))+"\0").encode("ascii")+data).hexdigest()
            if digest!=entry["sha"]:
                raise ValueError("source blob hash mismatch")
            path=target.joinpath(*pp.parts[1:])
            if path.exists() or path.is_symlink():
                raise ValueError("destination path already exists")
            path.parent.mkdir(parents=True,exist_ok=True)
            path.write_bytes(data)
            path.chmod(0o755 if entry["mode"]=="100755" else 0o644)
            seen.add(rel)
    if len(roots)!=1 or seen!=set(allowed) or excluded!=manifest["excludedCount"]:
        raise ValueError("snapshot coverage mismatch")
    record=target/"plan"/"evidence"/"migration-source.json"
    if record.exists():
        raise ValueError("unexpected migration record")
    record.parent.mkdir(parents=True,exist_ok=True)
    record.write_bytes(manifest_file.read_bytes())
    print(f"Verified source blobs: {len(seen)}; omitted generated files: {excluded}; historical refs copied: 0")

if __name__=="__main__":
    try:
        main()
    except Exception:
        print("Pinned snapshot verification failed; no migration push authorized.",file=sys.stderr)
        sys.exit(1)
