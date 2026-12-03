import json, time, urllib.request, urllib.parse, urllib.error
from datetime import datetime, timezone
from pathlib import Path

def get(url):
    for attempt in range(2):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent":"H1G-Ratings/1.0"}), timeout=10) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code in (403, 404, 429) or attempt == 1: raise
            time.sleep(3)
        except Exception:
            if attempt == 1: raise
            time.sleep(3)

def save(rows, errors):
    Path("output").mkdir(exist_ok=True)
    Path("output/latest.json").write_text(json.dumps({"updated_at":datetime.now(timezone.utc).isoformat(),"games":rows,"errors":errors},ensure_ascii=False,indent=2),encoding="utf-8")
    print(f"Collected {len(rows)} wiki entries; {len(errors)} errors")
    if not rows: raise SystemExit(1)

source=get("https://raw.githubusercontent.com/h1g-company/h1g-steam-players/main/games.json")
rows, errors = {}, {}
source = sorted(source, key=lambda g: g['wiki'] != 'bpsr')
for i, game in enumerate(source, 1):
    appid, wiki = int(game["appid"]), game["wiki"]
    try:
        params={"appid":appid,"filter":0,"languages":["all"],"day_range":0,"review_type":0,"purchase_type":0,"num_per_page":1,"display_language":"japanese"}
        q=get("https://api.steampowered.com/IUserReviewsService/GetAppReviews/v1/?"+urllib.parse.urlencode({"input_json":json.dumps(params)}))
        s=q.get("response",q)["query_summary"]
        total=int(s["total_reviews"])
        positive=int(s["total_positive"])
        negative=int(s["total_negative"])
        if min(total, positive, negative) < 0 or positive + negative != total:
            raise ValueError("Inconsistent review counts")
        rows.setdefault(wiki,[]).append({"appid":appid,"positive":positive,"negative":negative,"count":total,"positive_percent":round(100*positive/total,2) if total else None,"label":s.get("review_score_desc"),"purchase_type":"steam"})
    except Exception as e:
        errors[str(appid)]=str(e)
        print(f"ERROR {wiki} {appid}: {e}", flush=True)
    print(f"Progress {i}/{len(source)}: {wiki} {appid}", flush=True)
    if errors.get(str(appid), '').startswith('HTTP Error 429'):
        print('Rate limited; stopping test', flush=True)
        save(rows,errors)
        raise SystemExit(1)
    time.sleep(2)
save(rows,errors)
