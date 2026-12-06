from scripts.export_lists import build_lists


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def test_only_lists_allowed_to_redistribute_are_exported(tmp_path):
    raw = tmp_path / "raw"
    write(tmp_path / "tranco_top.csv", "1,google.com\n2,github.io\n3,zalo.me\n")
    write(raw / "vn_badsite.txt", "||vcb-xacthuc.com^\n")
    write(tmp_path / "blacklist_manual.txt", "evil.com\n")
    write(raw / "chongluadao_manual.txt", "chongluadao-only.com\n")
    write(raw / "openphish.txt", "http://phish.example/login\n")
    lists = build_lists(tmp_path, raw)
    assert lists["blacklist"] == ["evil.com", "vcb-xacthuc.com"]
    assert lists["blacklist_urls"] == []
    # google.com and github.io are shared hosting: anyone can publish there
    assert lists["allowlist"] == ["zalo.me"]


def test_missing_files_give_empty_lists(tmp_path):
    lists = build_lists(tmp_path, tmp_path / "raw")
    assert lists["allowlist"] == lists["blacklist"] == lists["verified"] == []
