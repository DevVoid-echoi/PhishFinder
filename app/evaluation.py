import csv
import random
import re
from datetime import date, datetime, timezone
from pathlib import Path

from app.heuristics import to_finding
from app.online import evaluate_age
from app.parser import parse_url

RED = {"dangerous"}
WARN = {"dangerous", "suspicious"}
# False-alarm targets on legitimate pages: a red warning blocks the page, a yellow one only warns
TARGETS = {"fpr_red": 0.0005, "fpr_any": 0.005}
# A bare domain from a list, written as http://<host>/: its real scheme was never seen
BARE = re.compile(r"http://([^/?#]+)/")


def as_url(entry: str) -> str:
    """Bare domains become http://<domain>/, the same form collect_fresh gives phishing domains."""
    return entry if "://" in entry else f"http://{entry}/"

def load_benign(*paths: Path) -> list:
    """Each line: a URL or a domain of a LEGITIMATE site. Missing files are skipped."""
    entries = set()
    for path in paths:
        if not path.exists():
            continue
        with open(path, encoding="utf-8") as f:
            for line in f:
                line = line.split(" #", 1)[0].strip()
                if line and not line.startswith("#"):
                    entries.add(as_url(line))
    return sorted(entries)

def load_phishing(path: Path) -> list:
    """CSV with columns url, first_seen (YYYY-MM-DD). Returns a list of (url, first_seen)."""
    with open(path, encoding="utf-8", newline="") as f:
        return [(row["url"], row["first_seen"]) for row in csv.DictReader(f)]

def drop_conflicts(benign: list, phishing_urls: list) -> list:
    """Remove benign entries whose hostname is also labelled phishing."""
    phish_hosts = {parse_url(u).hostname for u in phishing_urls}
    return [u for u in benign if parse_url(u).hostname not in phish_hosts]

def is_vietnamese(url: str) -> bool:
    """Vietnamese domain by suffix only, so the subset does not depend on the rules being measured."""
    suffix = parse_url(url).suffix
    return suffix == "vn" or suffix.endswith(".vn")

def time_split(phishing: list, test_ratio: float=0.3):
    """Split by TIME: older entries for tuning, the newest for the final measurement."""
    ordered = sorted(phishing, key=lambda x: (x[1], x[0]))
    cut = int(len(ordered) * (1-test_ratio))
    return [u for u, _ in ordered[:cut]], [u for u,_ in ordered[cut:]]

def fresh_split(phishing: list): 
    """Entries from the first collection day are "old" (a snapshot of everything already
    known); entries first seen on later days are genuinely fresh and form the test set."""
    first_day = min(d for _, d in phishing)
    old = sorted(u for u, d in phishing if d == first_day)
    fresh = sorted(u for u, d in phishing if d != first_day)
    return old, fresh

def random_split(items: list, test_ratio: float = 0.3, seed: int = 42):
    shuffled = items[:]
    random.Random(seed).shuffle(shuffled)
    cut = int(len(shuffled) * (1-test_ratio))
    return shuffled[:cut], shuffled[cut:]

def evaluate(benign: list, phishing: list, analyze_fn) -> dict:
    """analyze_fn(url) -> dict with 'level'. Rates of false alarms and detections at both levels."""
    benign_levels = [(u, analyze_fn(u).get("level")) for u in benign]
    phish_levels = [(u, analyze_fn(u).get("level")) for u in phishing]

    def rate(pairs, accepted):
        return sum(1 for _, level in pairs if level in accepted) / max(len(pairs), 1)

    vn_phish = [p for p in phish_levels if is_vietnamese(p[0])]
    return {
        "n_benign": len(benign),
        "n_phishing": len(phishing),
        "n_phishing_vn": len(vn_phish),
        "fpr_red": rate(benign_levels, RED),
        "fpr_any": rate(benign_levels, WARN),
        "recall_red": rate(phish_levels, RED),
        "recall_any": rate(phish_levels, WARN),
        "recall_any_vn": rate(vn_phish, WARN),
        "false_positives": [(u, level) for u, level in benign_levels if level in WARN],
    }

def meets_targets(r: dict) -> bool:
    return r["fpr_red"] <= TARGETS["fpr_red"] and r["fpr_any"] <= TARGETS["fpr_any"]

def print_report(r: dict, max_false_alarms: int = 50) -> None:
    print(f"Benign: {r['n_benign']:,}   Phishing: {r['n_phishing']:,} (Vietnamese: {r['n_phishing_vn']:,})")
    print(f"False alarms  red: {r['fpr_red']:.3%}   yellow or red: {r['fpr_any']:.3%}")
    print(f"Detected      red: {r['recall_red']:.1%}   yellow or red: {r['recall_any']:.1%}"
          f"   Vietnamese, yellow or red: {r['recall_any_vn']:.1%}")
    for url, level in r["false_positives"][:max_false_alarms]:
        print(f"  FALSE ALARM [{level}] {url}")

def load_phishvn(path: Path, tiers: tuple = ("gold", "silver")) -> list:
    """PhishVN (Vu, 2026, CC BY 4.0, doi:10.17632/b97hxbxtpd). Bronze rows are skipped: they come
    from the ChongLuaDao mirror (our blocklist) and OpenPhish (our test set)."""
    rows = []
    with open(path, encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            if row["tier"] not in tiers:
                continue
            day, month, year = (row["collected_at"].split("/") + ["", "", ""])[:3]
            rows.append({
                "url": as_url(row["url"].strip()),
                "label": row["label"],
                "split": row["split"],
                "source": row["source"],
                "scenario": row["scenario"],
                "date": f"{year}-{month}-{day}" if year else "",
            })
    return rows

def phishvn_splits(rows: list, val_ratio: float = 0.2) -> dict:
    """PhishVN's own validation split holds 24 phishing rows, too few to choose a model. Hold out the
    newest val_ratio of its training phishing instead, keeping each registered domain on one side.
    Benign rows and the test split keep the authors' assignment."""
    phish = sorted((r for r in rows if r["label"] == "phishing" and r["split"] == "train"),
                   key=lambda r: (r["date"], r["url"]))
    cut = phish[int(len(phish) * (1 - val_ratio))]["date"] if phish else ""
    late = {parse_url(r["url"]).registered_domain for r in phish if r["date"] >= cut}

    def urls(label: str, split: str) -> list:
        return [r["url"] for r in rows if r["label"] == label and r["split"] == split]

    return {
        "phish_train": [r["url"] for r in phish if parse_url(r["url"]).registered_domain not in late],
        "phish_val": [r["url"] for r in phish if parse_url(r["url"]).registered_domain in late],
        "phish_test": urls("phishing", "test"),
        "benign_train": urls("benign", "train"),
        "benign_val": urls("benign", "val"),
        "benign_test": urls("benign", "test"),
    }


def signal_rows(path: Path) -> list:
    """signals.csv (collect_signals), one dict per looked-up host: url, label, day, and findings, the
    reasons /v1/reputation would have returned that day, with the same points.
    A bare domain takes the scheme its server offered: https when a valid certificate answered.
    Otherwise every bare domain stays http://, and check_no_https fires on all of them."""
    rows = []
    if not path.exists():
        return rows
    with open(path, encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            day = date.fromisoformat(row["looked_up"])
            url = row["url"]
            bare = BARE.fullmatch(url)
            if bare and row["tls"] == "valid":
                url = f"https://{bare.group(1)}/"
            findings = []
            if row["created"]:
                created = datetime.fromisoformat(row["created"]).replace(tzinfo=timezone.utc)
                age = evaluate_age(created, now=datetime(day.year, day.month, day.day, tzinfo=timezone.utc))
                if age:
                    findings.append(to_finding("domain_age", age))
            # Same limits as the server: an invalid certificate, or one issued under 7 days before
            if row["tls"] == "invalid":
                findings.append({"rule": "tls", "points": 30, "reason": "Invalid TLS certificate"})
            elif row["cert_issued"] and 0 <= (day - date.fromisoformat(row["cert_issued"])).days < 7:
                findings.append({"rule": "tls", "points": 20, "reason": "TLS certificate issued under 7 days ago"})
            rows.append({"url": url, "label": row["label"], "day": row["looked_up"], "findings": findings})
    return rows

def load_signals(path: Path) -> dict:
    """{url: {"domain_age", "tls"}}: the server findings by URL, as calibrate(extra=...) expects."""
    return {r["url"]: {f["rule"] for f in r["findings"]} for r in signal_rows(path)}

def split_by_day(rows: list, val_ratio: float = 0.2, test_ratio: float = 0.2) -> dict:
    """Learn on the first lookup days, choose thresholds on the next, measure on the last ones:
    a model must work on hosts it has never seen, as in production."""
    days = sorted({r["day"] for r in rows})
    n_test = max(1, round(len(days) * test_ratio))
    n_val = max(1, round(len(days) * val_ratio))
    groups = {"train": days[:-n_test - n_val], "val": days[-n_test - n_val:-n_test], "test": days[-n_test:]}
    return {name: [r for r in rows if r["day"] in set(ds)] for name, ds in groups.items()}
