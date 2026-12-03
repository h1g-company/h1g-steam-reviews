"""Merge current ratings with an optional previously authorized snapshot.
No publication, network access or historical archive is performed.
Usage: python merge_latest.py current.json previous.json output.json
Set ALLOW_STALE_RETENTION=1 only when retention is authorized.
"""
import json, os, sys
from pathlib import Path

def merge(current, previous, allow_stale=False):
    result = {"updated_at": current["updated_at"], "games": {}, "errors": current.get("errors", {})}
    for wiki, items in current["games"].items():
        result["games"][wiki] = [dict(x, observed_at=current["updated_at"], status="current") for x in items]
    if allow_stale:
        for wiki, items in previous.get("games", {}).items():
            for item in items:
                if str(item["appid"]) not in result["errors"]:
                    continue
                dest = result["games"].setdefault(wiki, [])
                if any(x["appid"] == item["appid"] for x in dest):
                    continue
                dest.append(dict(item, observed_at=item.get("observed_at", previous["updated_at"]), status="last_known"))
    return result

if __name__ == "__main__":
    current, previous, output = map(Path, sys.argv[1:])
    data = merge(json.loads(current.read_text(encoding="utf-8")), json.loads(previous.read_text(encoding="utf-8")) if previous.exists() else {}, os.getenv("ALLOW_STALE_RETENTION") == "1")
    tmp = output.with_suffix(output.suffix + ".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    tmp.replace(output)
