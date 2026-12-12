# Upload one approved video to YouTube (scheduled public at the given time) and add it to its playlist.
# needs repo secrets: YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN
import sys, json, os
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload
video, meta_file, publish_at = sys.argv[1], sys.argv[2], sys.argv[3]
m = json.load(open(meta_file))
creds = Credentials(None, refresh_token=os.environ["YT_REFRESH_TOKEN"], token_uri="https://oauth2.googleapis.com/token",
                    client_id=os.environ["YT_CLIENT_ID"], client_secret=os.environ["YT_CLIENT_SECRET"], scopes=["https://www.googleapis.com/auth/youtube"])
yt = build("youtube", "v3", credentials=creds, cache_discovery=False)
tags = [h.lstrip("#") for h in m.get("hashtags", [])][:15]
desc = (m.get("description", "") + "\n\n" + " ".join(m.get("hashtags", [])) + "\n\n" + m.get("credits", "")).strip()[:4900]
body = {"snippet": {"title": m["title"][:100], "description": desc, "tags": tags, "categoryId": "10", "defaultLanguage": "hi", "defaultAudioLanguage": "hi"},
        "status": {"privacyStatus": "private", "publishAt": publish_at, "selfDeclaredMadeForKids": False, "containsSyntheticMedia": True}}
req = yt.videos().insert(part="snippet,status", body=body, media_body=MediaFileUpload(video, mimetype="video/mp4", resumable=True, chunksize=8 * 1024 * 1024))
res = None
while res is None:
    st, res = req.next_chunk()
vid = res["id"]
# playlist: find or create
pl = m.get("playlist") or "Kya Scene Hai? · Songs"; pid = None; tok = None
while True:
    r = yt.playlists().list(part="snippet", mine=True, maxResults=50, pageToken=tok).execute()
    for p in r.get("items", []):
        if p["snippet"]["title"] == pl: pid = p["id"]
    tok = r.get("nextPageToken")
    if pid or not tok: break
if not pid:
    pid = yt.playlists().insert(part="snippet,status", body={"snippet": {"title": pl, "description": "Original AI songs by Kya Scene Hai?"}, "status": {"privacyStatus": "public"}}).execute()["id"]
yt.playlistItems().insert(part="snippet", body={"snippet": {"playlistId": pid, "resourceId": {"kind": "youtube#video", "videoId": vid}}}).execute()
print(json.dumps({"id": vid, "url": f"https://youtube.com/shorts/{vid}", "playlist": pl, "publishAt": publish_at}))
