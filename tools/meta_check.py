#!/usr/bin/env python3
"""Read-only health check of the Meta token, app and Page (no posting). Prints what Meta reports."""
import json, os, urllib.parse, urllib.request, urllib.error
G = "https://graph.facebook.com/v23.0"
TOK, PAGE, IG = os.environ["META_TOKEN"], os.environ["FB_PAGE_ID"], os.environ["IG_USER_ID"]
def get(path, **p):
    url = f"{G}/{path}?" + urllib.parse.urlencode(p)
    try:
        with urllib.request.urlopen(url, timeout=60) as r: return json.loads(r.read())
    except urllib.error.HTTPError as e: return {"HTTP": e.code, "body": e.read().decode(errors="replace")[:500]}
dbg = get("debug_token", input_token=TOK, access_token=TOK).get("data", {})
print("token:", json.dumps({k: dbg.get(k) for k in ("app_id", "application", "type", "is_valid", "expires_at", "scopes", "error")}, ensure_ascii=False))
app = dbg.get("app_id")
if app:
    print("app:", json.dumps(get(app, fields="name,link,category,restrictions", access_token=TOK), ensure_ascii=False))
pt = get(PAGE, fields="access_token", access_token=TOK).get("access_token", TOK)
print("page:", json.dumps(get(PAGE, fields="name,is_published,verification_status,fan_count,has_transitioned_to_new_page_experience", access_token=pt), ensure_ascii=False))
print("page videos (read):", json.dumps(get(f"{PAGE}/videos", limit=2, fields="id,created_time,published", access_token=pt), ensure_ascii=False)[:400])
print("page reels (read):", json.dumps(get(f"{PAGE}/video_reels", limit=2, access_token=pt), ensure_ascii=False)[:400])
print("page feed (read):", json.dumps(get(f"{PAGE}/feed", limit=2, fields="id,created_time", access_token=pt), ensure_ascii=False)[:400])
print("ig:", json.dumps(get(IG, fields="username,media_count", access_token=TOK), ensure_ascii=False))
print("ig publish limit:", json.dumps(get(f"{IG}/content_publishing_limit", fields="config,quota_usage", access_token=TOK), ensure_ascii=False))
