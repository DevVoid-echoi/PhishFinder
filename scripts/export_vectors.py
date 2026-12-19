"""Write extension/test/vectors.json: URLs with what the Python core says about them.

The Python core is the reference: every measured number comes from it, while users run the
JavaScript port. The extension's tests must reproduce every field of every vector, with the
same small lists and the same made-up learned model, both written into the file.
Run after changing the rules, brands.json or the suffix list: python -m scripts.export_vectors
"""
import json
from dataclasses import asdict
from pathlib import Path

from app import lists
from app.lookalike import check_lookalike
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
    # Lists: blocklisted domain and URL (with and without an added query), allowlisted and verified domains
    "http://evil.com/login", "http://bit.ly/abc?utm=1", "http://vietcombank.zalora.com", "http://vcb.zalora.com",
    "http://[::ffff:1.2.3.4]/", "http://[fe80::1%25eth0]/", "http://01.2.3.4/", "http://1.2.3.256/",
    # IDNA 2003 as in Python, an invalid punycode label that hides a brand, ";params" kept for unknown schemes
    "http://straße.de", "http://xn--80ak6aa92evietcombank.com", "foo://x.com/a;xacthuc", "http://[fe80::1%25ETH0]/",
    # A brand whose owner registers a whole suffix: provincial portals are fine, look-alikes are not,
    # whatever they put in front of their own registered domain
    "https://dichvucong.hanoi.gov.vn", "https://dichvucong-xacthuc.com", "http://robux-free.top",
    "https://dichvucong.gov.vn.evil.com/login", "https://dichvucong-gov-vn.com", "https://dichvucong.gov.vn.com",
    "https://dichvucông.vn",
]

# Small fixed lists, so the file is the same on every machine (the downloaded lists differ)
LISTS = {
    "allowlist": ["zalora.com", "vietsbank.com", "acbs.com.vn"],
    "blacklist": ["evil.com", "freefire-nhanqua.top"],
    "blacklist_urls": ["bit.ly/abc"],
    "verified": ["bidvietnam.com"],
}

# A made-up learned model: the extension must compute the same weighted score and level
MODEL = {
    "bias": -2.0,
    "weights": {"check_no_https": 0.7, "check_lookalike": 2.5, "check_keywords": 1.2, "check_suspicious_tld": 0.9},
    "thresholds": {"red": 70, "yellow": 40},
}



def vector(url: str) -> dict:
    u = parse_url(url)
    look = check_lookalike(u)
    r = analyze(url, weights={})
    w = analyze(url, weights=MODEL)
    return {"url": url, "parsed": asdict(u), "lookalike": list(look) if look else None,
            "score": r.get("score"), "level": r.get("level"),
            "reasons": [(x["rule"], x["points"], x["reason"], *([x["params"]] if "params" in x else []))
                        for x in r.get("reasons", [])],
            "weighted": [w.get("score"), w.get("level")]}


def main() -> None:
    lists.ALLOWLIST, lists.BLACKLIST = set(LISTS["allowlist"]), set(LISTS["blacklist"])
    lists.BLACKLIST_URLS, lists.VERIFIED = set(LISTS["blacklist_urls"]), set(LISTS["verified"])
    data = {"lists": LISTS, "model": MODEL, "vectors": [vector(u) for u in URLS]}
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(URLS)} vectors written to {OUT}")


if __name__ == "__main__":
    main()
