from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
import sys, xml.etree.ElementTree as ET

root = Path(sys.argv[1])
route = "/guide/jongno-bookstore/"
origin = "https://www.bifc2-map.co.kr"
url = origin + route

class Page(HTMLParser):
    def __init__(self, content):
        super().__init__()
        self.links, self.canonicals, self.descriptions = [], [], []
        self.feed(content)
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "a":
            self.links.append(attrs.get("href"))
        elif tag == "link" and attrs.get("rel") == "canonical":
            self.canonicals.append(attrs.get("href"))
        elif tag == "meta" and attrs.get("name") == "description":
            self.descriptions.append(attrs.get("content"))

guide = (root / route.lstrip("/") / "index.html").read_text()
page = Page(guide)
assert page.canonicals == [url] and page.descriptions[0]
assert all(x in guide for x in ["종로문고", "1층 안내데스크", "중앙 에스컬레이터", "3층", "비공식"])
assert "<script" not in guide
links = [urlsplit(href) for href in page.links if href]
map_links = [parse_qs(l.fragment.partition("?")[2]) for l in links if l.path == "/" and l.fragment.startswith("/?")]
assert map_links == [{"floor": ["3F"], "store": ["종로문고-bifc2-스퀘어가든점-1781952586661"]}]
assert route in Page((root/"index.html").read_text()).links
locs = [n.text for n in ET.parse(root/"sitemap.xml").findall(".//{*}loc")]
assert origin + "/" in locs and locs.count(url)==1 and all("#" not in loc for loc in locs)
assert f"Sitemap: {origin}/sitemap.xml" in (root/"robots.txt").read_text()
print("Search guide, HTML links, exact 3F map handoff, sitemap and robots: PASS")
