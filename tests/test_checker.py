"""Core detection tests: parser, legitimate sites, phishing patterns, invalid input."""
import pytest

from app.lookalike import is_official
from app.parser import parse_url
from app.scorer import analyze


def rules_of(link):
    return {r["rule"] for r in analyze(link, use_blacklist=False)["reasons"]}


def params_of(link, rule):
    return next(r.get("params") for r in analyze(link, use_blacklist=False)["reasons"] if r["rule"] == rule)


def test_reasons_carry_the_details_the_extension_shows():
    assert params_of("http://vietcombank-xacthuc.com", "check_lookalike") == {"brand": "vietcombank"}
    assert params_of("http://vcb.secure-login.top", "check_lookalike") == {"brand": "vietcombank"}
    assert params_of("http://vcb.secure-login.top", "check_suspicious_tld") == {"suffix": "top"}
    # Rules without details add no params key
    assert params_of("http://vcb.secure-login.top", "check_no_https") is None


def test_provincial_public_service_portals_are_not_lookalikes():
    # Every province runs dichvucong.<province>.gov.vn; only the government can register .gov.vn
    assert "check_lookalike" not in rules_of("https://dichvucong.hanoi.gov.vn")
    assert params_of("https://dichvucong-xacthuc.com", "check_lookalike") == {"brand": "dichvucong"}
    assert params_of("https://dvc-dinhdanh.com", "check_lookalike") == {"brand": "dichvucong"}


def test_gov_vn_is_not_official_for_page_analysis():
    # A hacked .gov.vn site can host a fake login page: page rules and the AI must still run there
    assert not is_official("hanoi.gov.vn")
    assert is_official("dichvucong.gov.vn")


def test_vn_domain():
    u = parse_url("https://ebank.vietcombank.com.vn/login")
    assert u.registered_domain == "vietcombank.com.vn"
    assert u.domain_name == "vietcombank"
    assert u.subdomain == "ebank"


def test_missing_scheme():
    assert parse_url("shopee.vn").hostname == "shopee.vn"


@pytest.mark.parametrize("link", [
    "https://vietcombank.com.vn",
    "https://shopee.vn/sale",
    "https://www.facebook.com/groups/abc",
    "https://hust.edu.vn",
])
def test_official_sites_are_low_risk(link):
    assert analyze(link)["score"] < 30


def test_brand_in_fake_domain():
    r = analyze("http://vietcombank-xacthuc.com/dang-nhap")
    assert r["score"] >= 60
    assert r["level"] == "dangerous"


@pytest.mark.parametrize("link", ["https://vietcornbank.com", "https://sh0pee.vn"])
def test_typosquatting(link):
    assert analyze(link)["score"] >= 40


def test_brand_in_subdomain():
    assert analyze("https://momo.vn.nhanqua.xyz")["score"] >= 60


@pytest.mark.parametrize("link", ["http://192.168.1.10/login", "https://vietcombank.com.vn@evil.com"])
def test_ip_and_at_symbol(link):
    assert analyze(link)["score"] >= 30


def test_reasons_are_given():
    assert analyze("http://sh0pee-nhanqua.top")["reasons"]


@pytest.mark.parametrize("link", ["", " ", "http://"])
def test_no_hostname(link):
    assert "error" in analyze(link)


@pytest.mark.parametrize("link", ["https://zalora.com", "https://tikitaka.com", "https://bidvietnam.com"])
def test_short_brand_inside_word(link):
    assert analyze(link)["score"] < 30


@pytest.mark.parametrize("link", [
    "https://zalo-nhanqua.com",
    "https://tiki-hoantien.net",
    "https://bidv.secure-login.top",
])
def test_short_brand_as_token_still_caught(link):
    assert analyze(link)["score"] >= 40


@pytest.mark.parametrize("link", ["http://acb-xacthuc.com", "http://vib.online-verify.top", "http://scb.com-vn.vip"])
def test_three_letter_brand_as_token(link):
    assert "check_lookalike" in rules_of(link)

@pytest.mark.parametrize("link", ["https://shub.edu.vn", "https://npt.com.vn", "https://acbs.com.vn"])
def test_short_brand_needs_an_exact_token(link):
    assert "check_lookalike" not in rules_of(link)


# Real banks and wallets whose names contain another brand (vietbank, shopee)
@pytest.mark.parametrize("link", ["https://baovietbank.vn", "https://vietabank.com.vn", "https://shopeepay.vn"])
def test_official_name_containing_another_brand(link):
    assert "check_lookalike" not in rules_of(link)


@pytest.mark.parametrize("link", ["http://lpbank-xacthuc.com", "http://kienlongbank.secure-login.top",
                                  "http://pvcombank-ebanking.vip"])
def test_added_bank_brands_are_protected(link):
    assert "check_lookalike" in rules_of(link)

@pytest.mark.parametrize("link", [
    "http://scb.com.vn-ax.xyz", "http://scb.com-vn.vip", "http://techcombank.vn-iy.life",
    "http://mail.com.vn.evil.top",
])
def test_fake_vn_suffix(link):
    assert "check_fake_vn_suffix" in rules_of(link)

@pytest.mark.parametrize("link", ["https://vietcombank.com.vn", "https://dichvucong.gov.vn", "https://vn-express.net"])
def test_real_vn_suffix_is_not_caught(link):
    assert "check_fake_vn_suffix" not in rules_of(link)

def test_vietnamese_banking_keywords():
    assert "check_keywords" in rules_of("http://vaytinchap-nganhang24h.net")


@pytest.mark.parametrize("link", ["https://garena.co.id", "https://lienquan.garena.vn", "https://shein.com.vn",
                                  "https://shinhanfinance.com.vn", "https://csgt.vn"])
def test_official_sites_of_new_brands_are_clean(link):
    assert "check_lookalike" not in rules_of(link)


@pytest.mark.parametrize("link", ["http://garena-lienquan.com", "http://freefire-nhanqua.top",
                                  "http://saigoncentreshop.com", "http://evn-credit.life",
                                  "http://csgt-phatnguoi.com", "http://shinhan-vay.top"])
def test_new_brands_are_protected(link):
    assert "check_lookalike" in rules_of(link)


@pytest.mark.parametrize("link", ["https://dienmayxanh.com", "https://htx.com", "https://vietnampost.vn"])
def test_official_sites_of_shop_finance_and_crypto_brands_are_clean(link):
    assert "check_lookalike" not in rules_of(link)


@pytest.mark.parametrize("link", ["http://baohanhdienmayxanh.com", "http://binance-register.top",
                                  "http://mcredit-giaingan.com", "http://vietnampost-tracking.top"])
def test_shop_finance_and_crypto_brands_are_protected(link):
    assert "check_lookalike" in rules_of(link)


@pytest.mark.parametrize("link", ["https://locket.camera", "https://locketcamera.com"])
def test_locket_official_sites_are_clean(link):
    assert "check_lookalike" not in rules_of(link)


@pytest.mark.parametrize("link", ["https://locketgold.space/pricing", "https://locket.vn/android/49ka"])
def test_fake_locket_sites_are_caught(link):
    assert "check_lookalike" in rules_of(link)
