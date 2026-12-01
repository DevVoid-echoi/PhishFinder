"""The suffix list file shared with the extension, and the check that guards its updates."""
from app.parser import PSL_FILE
from scripts.update_psl import looks_valid


def test_the_committed_list_is_valid():
    assert looks_valid(PSL_FILE.read_text(encoding="utf-8"))


def test_a_cut_or_wrong_download_is_refused():
    assert not looks_valid("com\ncom.vn\n")  # private section missing: cut short
    assert not looks_valid("<html>Not found</html>")
