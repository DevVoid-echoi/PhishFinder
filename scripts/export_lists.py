"""Write extension/data/lists.json: the lists the extension checks on the user's machine.

Only lists we may redistribute go in: the Tranco top 10,000 (allowlist), vn-badsite-filter
(CC0/MIT) and our own blacklist_manual.txt. OpenPhish URLs and data/raw/chongluadao_manual.txt
stay out: we have no right to ship them. Run before every build: python -m scripts.export_lists
"""
import json
from datetime import date
from pathlib import Path

from app.lists import DATA, RAW, load_domain_list, load_tranco

OUT = Path(__file__).resolve().parent.parent / "extension" / "data" / "lists.json"


def build_lists(data: Path = DATA, raw: Path = RAW) -> dict:
    blacklist = load_domain_list(raw / "vn_badsite.txt") | load_domain_list(data / "blacklist_manual.txt")
    return {
        "version": date.today().isoformat(),
        "allowlist": sorted(load_tranco(data / "tranco_top.csv")),
        "blacklist": sorted(blacklist),
        "blacklist_urls": [],
        "verified": sorted(load_domain_list(data / "verified_manual.txt")),
    }


def main() -> None:
    lists = build_lists()
    if not lists["allowlist"]:
        raise SystemExit("data/tranco_top.csv is missing: run python -m scripts.update_tranco first")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(lists, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{len(lists['allowlist'])} allowed and {len(lists['blacklist'])} blocked domains written to {OUT}")


if __name__ == "__main__":
    main()
