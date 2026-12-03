"""Generate MediaWiki monthly rating rows from authorized snapshots.
Dry run only; does not edit MediaWiki or persist source snapshots.
Usage: python monthly.py YYYY-MM steam.json ios.json
"""
import json, sys, re
from datetime import datetime, timedelta, timezone
from pathlib import Path

def load(path, month):
    if path == "-": return {}
    obj=json.loads(Path(path).read_text(encoding="utf-8"))
    dt=datetime.fromisoformat(obj["updated_at"].replace("Z","+00:00"))
    if dt.tzinfo is None: raise ValueError("Missing timezone")
    if dt.astimezone(timezone(timedelta(hours=9))).strftime("%Y-%m") != month:
        raise ValueError("Snapshot month mismatch")
    return obj["games"]

def fmt(items, steam):
    result=[]
    for x in items:
        count=x.get("count")
        v=x.get("positive_percent" if steam else "rating")
        if count == 0: value="評価なし"
        elif v is None: value="取得なし"
        else: value=f"{v:.2f}%" if steam else f"{v:.2f}/5"
        result.append(f"{value}（{count if count is not None else '不明'}件、ID:{int(x['appid'])}）")
    return " / ".join(result) or "—"

if __name__ == "__main__":
    month, steam_path, ios_path=sys.argv[1:]
    if not re.fullmatch(r"\d{4}-(0[1-9]|1[0-2])",month): raise ValueError("Invalid month")
    steam,ios=load(steam_path,month),load(ios_path,month)
    out={}
    for wiki in sorted(steam.keys() | ios.keys()):
        out[wiki]="|-\n| "+month+" || "+fmt(steam.get(wiki,[]),True)+" || "+fmt(ios.get(wiki,[]),False)
    print(json.dumps(out,ensure_ascii=False,indent=2))
