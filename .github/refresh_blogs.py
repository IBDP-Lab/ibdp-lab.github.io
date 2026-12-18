"""Build a public, per-feed snapshot using only Python's standard library."""
import datetime as dt
import json
import re
import sys
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

KST = dt.timezone(dt.timedelta(hours=9))
LIMIT = 6_000_000


class Feeds(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = set()

    def handle_starttag(self, tag, attrs):
        url = dict(attrs).get("data-feed")
        if tag == "div" and url:
            self.urls.add(url)


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def allowed(feed):
    u = urlsplit(feed)
    return (u.scheme == "https" and
            re.fullmatch(r"(?:[a-z0-9-]+\.(?:tistory\.com|github\.io)|rss\.blog\.naver\.com|v2\.velog\.io|medium\.com)", u.netloc))


def read_feed(feed):
    if not allowed(feed):
        raise ValueError("Unsupported feed")
    request = Request(feed, headers={"User-Agent": "IBDP-Blog-Reader/1.0",
                                     "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml"})
    with build_opener(NoRedirect()).open(request, timeout=15) as response:
        data = response.read(LIMIT + 1)
    return latest(data, feed)


def published(raw):
    try:
        value = parsedate_to_datetime(raw)
    except (TypeError, ValueError, OverflowError):
        value = dt.datetime.fromisoformat(raw.replace("Z", "+00:00"))
    if value.tzinfo is None:
        value = value.replace(tzinfo=dt.timezone.utc)
    return value.astimezone(KST)


def latest(data, feed):
    if len(data) > LIMIT or b"\x00" in data or re.search(br"<!DOCTYPE|<!ENTITY", data, re.I):
        raise ValueError("Invalid XML")
    root = ET.fromstring(data)
    for node in root.iter():
        node.tag = node.tag.rsplit("}", 1)[-1]
    posts = []
    hosts = {urlsplit(feed).hostname}
    if "rss.blog.naver.com" in hosts:
        hosts.update(["blog.naver.com", "m.blog.naver.com"])
    if "v2.velog.io" in hosts:
        hosts.add("velog.io")
    for entry in root.iter():
        if entry.tag not in ("item", "entry"):
            continue
        title = " ".join((entry.findtext("title") or "").split())
        link = next(((el.get("href") or el.text or "").strip() for el in entry.findall("link")
                     if el.get("rel", "alternate") == "alternate"), "")
        url = urlsplit(link)
        if not title or url.scheme != "https" or url.netloc not in hosts:
            continue
        try:
            stamp = published(next((entry.findtext(k) for k in ("pubDate", "published", "date", "updated")
                                    if entry.findtext(k)), ""))
        except (TypeError, ValueError, OverflowError):
            continue
        posts.append({"title": title[:350], "url": link, "date": stamp.date().isoformat(),
                      "published": stamp.isoformat()})
    if not posts:
        raise ValueError("No eligible posts")
    return max(posts, key=lambda p: p["published"])


def refresh(html, previous, reader=read_feed):
    feeds = Feeds()
    feeds.feed(html)
    result = {}
    for feed in sorted(feeds.urls):
        if not allowed(feed):
            continue
        old = previous.get(feed)
        try:
            post = reader(feed)
            result[feed] = old if old and old.get("published", "") > post["published"] else post
        except Exception as exc:
            print("::warning::Feed unavailable for", urlsplit(feed).hostname, type(exc).__name__)
            if old:
                result[feed] = old
    return result


if __name__ == "__main__":
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else Path.cwd()
    cache = folder / "latest.json"
    previous = json.loads(cache.read_text("utf-8")) if cache.exists() else {}
    posts = refresh((folder / "index.html").read_text("utf-8"), previous)
    cache.write_text(json.dumps(posts, ensure_ascii=False, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    print("Latest posts:", len(posts))
