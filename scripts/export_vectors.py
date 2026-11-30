"""Write extension/test/vectors.json: URLs with what the Python core says about them.

The Python core is the reference: every measured number comes from it, while users run the
JavaScript port. The extension's tests must reproduce every field of every vector.
Run after changing the rules, brands.json or the suffix list: python -m scripts.export_vectors
"""
import json
from dataclasses import asdict
from pathlib import Path

from app import lists
from app.parser import parse_url
from app.scorer import analyze

OUT = Path(__file__).resolve().parent.parent / "extension" / "test" / "vectors.json"

# Parsing edge cases first, then every rule, then legitimate look-alikes that must stay quiet
URLS = [
    "http://vietcombank-xacthuc.com/dang-nhap", "https://vietcombank.com.vn", "vietcombank.com.vn/login",
    "HTTP://Example.COM./", "https://user:pw@VietComBank.com.vn:8443/a;b?c=1#d", "ttps://x.com",
    "javascript:alert(1)", "http://a..b.com/", "http://[::1]/x", "http://1.2.3.4/login", "http://localhost",
    "http://a.b.local", "http://com.vn", "http://github.io", "http://abc.github.io", "http://3453463.eu.cc/",
    "http://www.ck", "http://foo.bar.ck", "http://xn--55qx5d.cn", "https://mоmо.vn", "http://xn--80ak6aa92e.com",
    "https://login.vietcombank.com.vn.evil.xyz", "http://vietcomb4nk.com", "http://vietcornbank.com",
    "http://sh0pee.vn", "http://zalo-nhanqua.com", "http://zalora.com", "http://acb-xacthuc.com", "http://acbs.com.vn",
    "http://bidvietnam.com", "http://scb.com.vn-ax.xyz", "http://techcombank.vn-iy.life", "http://vcb.secure-login.top",
    "http://vietcombank.com.vn@evil.com", "http://a.b.c.d.evil.com", "http://bit.ly/abc",
    "http://vaytinchap-nganhang24h.net",
    "http://nhanqua-tiktok.click/xacthuc-otp", "https://garena.co.id", "http://garena-lienquan.com",
    "http://freefire-nhanqua.top", "http://evn-credit.life", "http://csgt-phatnguoi.com", "https://locket.camera",
    "http://locket.vn/android", "https://dienmayxanh.com", "http://baohanhdienmayxanh.com", "http://vietsbank.com",
    "https://www.google.com/search?q=vietcombank", "http://example.com/" + "a" * 120,
]


def vector(url: str) -> dict:
    r = analyze(url, use_blacklist=False, weights={})
    return {"url": url, "parsed": asdict(parse_url(url)), "score": r.get("score"), "level": r.get("level"),
            "reasons": [(x["rule"], x["points"]) for x in r.get("reasons", [])]}


def main() -> None:
    # Rules only, as in the tests: the downloaded lists differ from machine to machine
    lists.ALLOWLIST, lists.BLACKLIST, lists.BLACKLIST_URLS, lists.VERIFIED = set(), set(), set(), set()
    OUT.write_text(json.dumps([vector(u) for u in URLS], ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(URLS)} vectors written to {OUT}")


if __name__ == "__main__":
    main()
