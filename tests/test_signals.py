"""Tests for server-signal collection: conversion to calibration features and sampling (offline)."""
import csv

from app.evaluation import load_signals, signal_rows, split_by_day
from scripts.collect_signals import FIELDS, pick

ROWS = [
    {"url": "http://new.top/", "created": "2026-11-01", "tls": "none", "cert_issued": ""},
    {"url": "http://old.com/", "created": "2015-01-01", "tls": "valid", "cert_issued": "2026-09-01"},
    {"url": "http://badcert.com/", "created": "", "tls": "invalid", "cert_issued": ""},
    {"url": "http://freshcert.com/", "created": "2015-01-01", "tls": "valid", "cert_issued": "2026-11-02"},
    {"url": "http://halfyear.com/", "created": "2026-06-01", "tls": "valid", "cert_issued": "2026-06-01"},
]


def write(tmp_path):
    path = tmp_path / "signals.csv"
    with open(path, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        for row in ROWS:
            w.writerow({"label": "phishing", "looked_up": "2026-11-04", "registered_domain": "", **row})
    return path


def test_signals_become_server_findings(tmp_path):
    assert load_signals(write(tmp_path)) == {
        "http://new.top/": {"domain_age"},
        "https://old.com/": set(),
        "http://badcert.com/": {"tls"},
        "https://freshcert.com/": {"tls"},
        "https://halfyear.com/": {"domain_age"},
    }

def test_bare_domain_takes_the_scheme_its_server_offered(tmp_path):
    urls = [r["url"] for r in signal_rows(write(tmp_path))]
    # A valid certificate means https; no answer on 443 or an invalid one keeps http
    assert urls == ["http://new.top/", "https://old.com/", "http://badcert.com/",
                    "https://freshcert.com/", "https://halfyear.com/"]

def test_findings_have_the_server_points(tmp_path):
    rows = {r["url"]: r["findings"] for r in signal_rows(write(tmp_path))}
    assert [(f["rule"], f["points"], f.get("params")) for f in rows["http://new.top/"]] == [("domain_age", 35, {"days": 3})]
    assert [(f["rule"], f["points"]) for f in rows["http://badcert.com/"]] == [("tls", 30)]
    assert [(f["rule"], f["points"]) for f in rows["https://freshcert.com/"]] == [("tls", 20)]
    assert [(f["rule"], f["points"]) for f in rows["https://halfyear.com/"]] == [("domain_age", 15)]

def test_split_by_day_keeps_whole_days_in_order():
    rows = [{"day": f"2026-11-{d:02d}", "label": "benign"} for d in range(1, 11)]
    parts = split_by_day(rows)
    assert [r["day"] for r in parts["test"]] == ["2026-11-09", "2026-11-10"]
    assert [r["day"] for r in parts["val"]] == ["2026-11-07", "2026-11-08"]
    assert len(parts["train"]) == 6

def test_missing_file_gives_no_signals(tmp_path):
    assert load_signals(tmp_path / "none.csv") == {}

def test_pick_skips_done_and_is_repeatable():
    urls = [f"http://{i}.com/" for i in range(10)]
    first = pick(urls, {"http://0.com/"}, 3, "2026-11-04")
    assert first == pick(urls, {"http://0.com/"}, 3, "2026-11-04")
    assert len(first) == 3 and "http://0.com/" not in first

def test_pick_takes_what_is_left():
    assert pick(["http://a.com/"], set(), 100, "2026-11-04") == ["http://a.com/"]
