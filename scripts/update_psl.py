"""Refresh data/public_suffix_list.dat, which Python and the extension both read.

Run by hand about once a month, then: python -m pytest, python -m scripts.export_vectors,
cd extension && npm test, and python -m scripts.evaluate to see what moved.
"""
from app.parser import PSL_FILE
from scripts.download_feeds import download_with_retry

PSL_URL = "https://publicsuffix.org/list/public_suffix_list.dat"


def looks_valid(text: str) -> bool:
    """A cut or wrong download must not replace a good list: check both sections and three known rules."""
    lines = set(text.splitlines())
    return "// ===BEGIN PRIVATE DOMAINS===" in lines and {"com", "com.vn", "github.io"} <= lines


def main() -> None:
    new = PSL_FILE.with_suffix(".new")
    download_with_retry(PSL_URL, new)
    text = new.read_text(encoding="utf-8")
    if not looks_valid(text):
        new.unlink()
        raise SystemExit("The downloaded list does not look like the Public Suffix List; nothing was changed")
    new.replace(PSL_FILE)
    version = next((line for line in text.splitlines() if line.startswith("// VERSION:")), "no version line")
    print(f"{PSL_FILE.name} updated: {version}")


if __name__ == "__main__":
    main()
