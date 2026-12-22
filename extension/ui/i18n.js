// Every text the UI shows, by key. Vietnamese is the default; English uses the same keys.
// t("key", { brand: "Vietcombank" }) fills {brand}. A missing English text falls back to Vietnamese.
//
// Tone: friendly and a little playful, "bạn" for the user. On a dangerous page the first sentence is
// always plain and serious, and says what not to do; a joke may only come after it.

const vi = {
    "app.name": "PhishFinder",
    "app.tagline": "Vịt vàng canh lừa đảo cho bạn",

    // Mascot labels for screen readers
    "duck.safe": "Vịt vàng vui vẻ thả câu xuống vũng nước trong",
    "duck.suspicious": "Vịt vàng nheo mắt soi con cá lạ bằng kính lúp",
    "duck.danger": "Vịt vàng hoảng hốt, giơ biển STOP",
    "duck.scanning": "Vịt vàng đang thả câu, phao nhấp nhô",
    "duck.offline": "Vịt vàng ngủ gật bên cần câu",

    // Verdicts
    "level.likely_safe": "An toàn",
    "level.suspicious": "Đáng ngờ",
    "level.dangerous": "Nguy hiểm",
    "level.trusted": "Bạn tin cậy",

    "status.safe.title": "Nước trong veo, không có cá lạ! 🐟",
    "status.safe.body": "Vịt chưa thấy dấu hiệu lừa đảo nào trên trang này.",
    // No check catches everything: a "safe" page must never make the user drop their guard
    "status.safe.reminder": "Vẫn nhớ: đừng nhập OTP hay mật khẩu khi được nhắn link qua tin nhắn.",
    "status.suspicious.title": "Hmm, con cá này trông hơi lạ…",
    "status.suspicious.body": "Trang có vài dấu hiệu đáng ngờ. Cẩn thận trước khi nhập mật khẩu, OTP hay số thẻ nhé.",
    "status.danger.title": "Trang này có dấu hiệu lừa đảo.",
    "status.danger.body": "Đừng nhập mật khẩu, OTP hay thông tin thẻ. Hãy đóng trang này.",
    "status.danger.joke": "Con cá này có mùi tanh lắm, vịt không dám đớp đâu!",
    "status.trusted.title": "Trang bạn đã đánh dấu tin cậy",
    "status.trusted.body": "Vịt không cảnh báo trang này nữa. Bạn có thể bỏ đánh dấu trong Cài đặt.",
    "status.scanning.title": "Vịt đang thả câu…",
    "status.scanning.body": "Đang kiểm tra trang này, chỉ mất một chút thôi.",
    "status.offline.title": "Vịt ngủ gật mất rồi…",
    "status.offline.body": "Không kết nối được máy chủ, nên vịt chỉ kiểm tra được ngay trên máy bạn.",
    "status.unsupported.title": "Ở đây không có cá để câu",
    "status.unsupported.body": "Vịt chỉ kiểm tra trang web (http, https). Hãy mở một trang web rồi bấm lại vào vịt.",
    "status.error.title": "Ối, cần câu bị rối rồi",
    "status.error.body": "Vịt chưa đọc được kết quả cho trang này. Thử tải lại trang nhé.",
    "status.local_only": "Chỉ kiểm tra tại máy: không kết nối được máy chủ.",

    // A hostname written with letters that only look Latin
    "host.idn": "Tên miền này có chữ không thuộc bảng chữ Latin, nên vịt hiện dạng thật của nó.",

    // Risk meter
    "risk.label": "Mức rủi ro",
    "risk.value": "{score}/100",

    // Reasons, by rule name. {brand}, {days} and {suffix} are filled when the result carries them
    "reasons.title": "Vì sao vịt nghĩ vậy",
    "reasons.none": "Không có dấu hiệu đáng ngờ nào.",
    "reasons.more": "và {count} dấu hiệu khác",
    "reasons.technical": "Chi tiết kỹ thuật",
    "reason.check_lookalike": "Tên miền giả mạo tên một thương hiệu",
    "reason.check_lookalike.brand": "Giả mạo tên {brand}",
    "reason.check_blacklist": "Trang nằm trong danh sách lừa đảo đã bị báo cáo",
    "reason.domain_age": "Tên miền mới được tạo gần đây",
    "reason.domain_age.days": "Tên miền mới tạo {days} ngày trước",
    "reason.tls": "Chứng chỉ bảo mật của trang có vấn đề",
    "reason.check_ip_host": "Trang dùng dãy số IP thay cho tên miền",
    "reason.check_at_symbol": "Link chứa dấu @ để che tên miền thật",
    "reason.check_no_https": "Kết nối không được mã hoá (không có HTTPS)",
    "reason.check_long_url": "Đường link dài bất thường",
    "reason.check_many_subdomains": "Tên miền có quá nhiều tầng",
    "reason.check_suspicious_tld": "Đuôi tên miền hay bị kẻ gian dùng",
    "reason.check_suspicious_tld.suffix": "Đuôi .{suffix} hay bị kẻ gian dùng",
    "reason.check_keywords": "Link có từ dụ dỗ như “xác thực”, “nhận quà”",
    "reason.check_shortener": "Link rút gọn che mất trang đích thật",
    "reason.check_punycode": "Tên miền dùng chữ lạ giả làm chữ Latin",
    "reason.check_fake_vn_suffix": "Tên miền giả đuôi .com.vn",
    "reason.page_brand_login": "Trang mạo danh thương hiệu và đòi đăng nhập",
    "reason.page_brand_login.brand": "Trang mạo danh {brand} và đòi đăng nhập",
    "reason.page_asks_otp_card": "Trang đòi mã OTP hoặc số thẻ",
    "reason.page_new_domain_sensitive": "Trang mới tạo nhưng đòi thông tin nhạy cảm",
    "reason.page_form_external": "Thông tin bạn nhập bị gửi sang một trang khác",
    "reason.ai_impersonation_credentials": "Trang giả danh tổ chức để lấy thông tin đăng nhập",
    "reason.ai_money_transfer": "Trang dụ bạn chuyển tiền hoặc nạp tiền",
    "reason.ai_urgency": "Trang hối thúc, doạ khoá tài khoản để bạn vội làm theo",
    "reason.unknown": "Có dấu hiệu bất thường",

    // Popup
    "popup.details": "Xem chi tiết",
    "popup.details.hide": "Thu gọn",
    "popup.report": "Báo cáo trang này",
    "popup.settings": "Cài đặt",
    "popup.privacy": "Kiểm tra ngay trên máy bạn. Chỉ gửi tên miền, không gửi đường link đầy đủ.",
    "report.title": "Bạn thấy trang này thế nào?",
    "report.phishing": "Đây là trang lừa đảo",
    "report.false_positive": "Vịt báo nhầm, trang này an toàn",
    "report.cancel": "Thôi",
    "report.thanks": "Cảm ơn bạn! Vịt đã ghi nhận.",
    "report.failed": "Chưa gửi được, bạn thử lại sau nhé.",

    // Warning page
    "warning.title": "Dừng lại! Trang này có dấu hiệu lừa đảo",
    "warning.lead": "Đừng nhập mật khẩu, mã OTP hay thông tin thẻ trên trang này.",
    "warning.site": "Trang bạn định mở",
    "warning.back": "Quay lại an toàn",
    "warning.proceed": "Tôi hiểu rủi ro, vẫn tiếp tục",
    "warning.proceed.confirm": "Bạn chắc chứ? Vịt sẽ không chặn trang này nữa trong lần mở này.",
    "warning.proceed.yes": "Vẫn mở trang",
    "warning.joke": "Vịt giơ biển STOP vì thương bạn đó.",
    "warning.help": "Lỡ nhập thông tin rồi? Đổi mật khẩu ngay và gọi tổng đài ngân hàng để khoá tài khoản.",

    // In-page banner (on a suspicious link or page)
    "banner.suspicious.title": "Link này trông hơi lạ",
    "banner.suspicious.body": "Cẩn thận trước khi nhập thông tin cá nhân nhé.",
    "banner.danger.title": "Link này có dấu hiệu lừa đảo",
    "banner.danger.body": "Đừng nhập mật khẩu, OTP hay số thẻ.",
    "banner.close": "Đóng",
    "banner.why": "Vì sao?",
    "badge.suspicious": "⚠ Đáng ngờ",
    "badge.dangerous": "⚠ Lừa đảo",

    // Options
    "options.title": "Cài đặt PhishFinder",
    "options.features": "Tính năng",
    "options.feature.warning_page.title": "Chặn trang nguy hiểm",
    "options.feature.warning_page.body": "Hiện trang cảnh báo trước khi mở một trang có dấu hiệu lừa đảo.",
    "options.feature.facebook_badges.title": "Gắn nhãn link trên Facebook và Messenger",
    "options.feature.facebook_badges.body": "Thêm nhãn “⚠ Đáng ngờ” hoặc “⚠ Lừa đảo” cạnh link trong bài viết và tin nhắn.",
    "options.feature.page_analysis.title": "Phân tích nội dung trang",
    "options.feature.page_analysis.body": "Khi một trang đáng ngờ, gửi tiêu đề, chữ và các ô nhập (không gửi những gì bạn gõ) lên máy chủ để kiểm tra kỹ hơn. Chrome sẽ hỏi quyền đọc trang.",
    "options.trusted": "Trang tin cậy",
    "options.trusted.body": "Vịt không cảnh báo các tên miền này.",
    "options.trusted.placeholder": "vd: congtycuaban.vn",
    "options.trusted.add": "Thêm",
    "options.trusted.remove": "Xoá {host}",
    "options.trusted.empty": "Chưa có trang nào. Thêm tên miền bạn hoàn toàn tin tưởng.",
    "options.trusted.invalid": "Hãy nhập một tên miền, ví dụ congtycuaban.vn",
    "options.about": "Giới thiệu",
    "options.about.body": "PhishFinder là phần mềm mã nguồn mở (giấy phép MIT) giúp người dùng Việt Nam tránh trang lừa đảo. Mọi kiểm tra chạy trên máy bạn; máy chủ chỉ nhận tên miền.",
    "options.about.github": "Mã nguồn trên GitHub",
    "options.saved": "Đã lưu",
    "options.load_failed": "Không đọc được cài đặt. Thử mở lại trang này nhé.",

    // Onboarding
    "onboarding.step": "Bước {n}/{total}",
    "onboarding.1.title": "Chào bạn, mình là Vịt vàng!",
    "onboarding.1.body": "Kẻ gian hay “thả câu” bằng link giả để lừa lấy mật khẩu và tiền. Mình đi câu ngược lại: tìm những con cá lừa đảo trước khi chúng cắn câu bạn.",
    "onboarding.2.title": "Mình kiểm tra mọi trang bạn mở",
    "onboarding.2.body": "Trang an toàn thì mình im lặng. Trang đáng ngờ thì mình nhắc nhẹ. Trang lừa đảo thì mình giơ biển STOP và chặn lại.",
    "onboarding.3.title": "Bạn luôn có thể hỏi mình",
    "onboarding.3.body": "Bấm vào mình trên thanh công cụ để xem trang hiện tại có an toàn không, và vì sao. Thấy mình báo nhầm? Bấm “Báo cáo trang này” nhé.",
    "onboarding.next": "Tiếp",
    "onboarding.back": "Quay lại",
    "onboarding.done": "Bắt đầu thôi!",
    "onboarding.skip": "Bỏ qua",
};

const en = {
    "app.tagline": "A yellow duck watching out for scams",
    "duck.safe": "Happy yellow duck fishing in a clear puddle",
    "duck.suspicious": "Yellow duck squinting at an odd fish through a magnifier",
    "duck.danger": "Alarmed yellow duck holding up a STOP sign",
    "duck.scanning": "Yellow duck fishing, the float bobbing",
    "duck.offline": "Yellow duck dozing next to its rod",
    "host.idn": "This domain has letters outside the Latin alphabet, so the duck shows its real form.",
    "level.likely_safe": "Safe",
    "level.suspicious": "Suspicious",
    "level.dangerous": "Dangerous",
    "level.trusted": "Trusted by you",
    "status.safe.title": "Clear water, no strange fish! 🐟",
    "status.safe.body": "The duck found no sign of a scam on this page.",
    "status.safe.reminder": "Still: never type an OTP or password on a link someone sent you in a message.",
    "status.suspicious.title": "Hmm, this fish looks a bit odd…",
    "status.suspicious.body": "This page has some suspicious signs. Be careful before typing a password, OTP or card number.",
    "status.danger.title": "This page shows signs of a scam.",
    "status.danger.body": "Do not enter a password, OTP or card details. Close this page.",
    "status.danger.joke": "This fish smells fishy, the duck won't bite!",
    "status.trusted.title": "A page you marked as trusted",
    "status.trusted.body": "The duck no longer warns about this page. You can unmark it in Settings.",
    "status.scanning.title": "The duck is casting its line…",
    "status.scanning.body": "Checking this page, it only takes a moment.",
    "status.offline.title": "The duck dozed off…",
    "status.offline.body": "The server could not be reached, so the duck only checked on your computer.",
    "status.unsupported.title": "No fish to catch here",
    "status.unsupported.body": "The duck only checks web pages (http, https). Open a web page and click the duck again.",
    "status.error.title": "Oops, the line got tangled",
    "status.error.body": "The duck could not read a result for this page. Try reloading it.",
    "status.local_only": "Checked on this computer only: the server could not be reached.",
    "risk.label": "Risk level",
    "risk.value": "{score}/100",
    "reasons.title": "Why the duck thinks so",
    "reasons.none": "No suspicious sign.",
    "reasons.more": "and {count} more signs",
    "reasons.technical": "Technical details",
    "reason.check_lookalike": "The domain imitates a brand name",
    "reason.check_lookalike.brand": "Imitates {brand}",
    "reason.check_blacklist": "The page is on a list of reported scams",
    "reason.domain_age": "The domain was created recently",
    "reason.domain_age.days": "The domain was created {days} days ago",
    "reason.tls": "The page's security certificate has a problem",
    "reason.check_ip_host": "The page uses an IP address instead of a domain name",
    "reason.check_at_symbol": "The link hides the real domain behind an @",
    "reason.check_no_https": "The connection is not encrypted (no HTTPS)",
    "reason.check_long_url": "The link is unusually long",
    "reason.check_many_subdomains": "The domain has too many levels",
    "reason.check_suspicious_tld": "The domain ending is often used by scammers",
    "reason.check_suspicious_tld.suffix": "The .{suffix} ending is often used by scammers",
    "reason.check_keywords": "The link uses bait words such as “verify” or “gift”",
    "reason.check_shortener": "A short link hides the real destination",
    "reason.check_punycode": "The domain uses look-alike letters",
    "reason.check_fake_vn_suffix": "The domain fakes a .com.vn ending",
    "reason.page_brand_login": "The page imitates a brand and asks you to log in",
    "reason.page_brand_login.brand": "The page imitates {brand} and asks you to log in",
    "reason.page_asks_otp_card": "The page asks for an OTP or a card number",
    "reason.page_new_domain_sensitive": "A new site asking for sensitive information",
    "reason.page_form_external": "What you type is sent to another site",
    "reason.ai_impersonation_credentials": "The page poses as an organisation to get your login",
    "reason.ai_money_transfer": "The page pushes you to transfer or deposit money",
    "reason.ai_urgency": "The page rushes you with threats such as a locked account",
    "reason.unknown": "Something unusual",
    "popup.details": "See details",
    "popup.details.hide": "Show less",
    "popup.report": "Report this page",
    "popup.settings": "Settings",
    "popup.privacy": "Checked on your computer. Only the domain name is sent, never the full link.",
    "report.title": "What do you think of this page?",
    "report.phishing": "It is a scam",
    "report.false_positive": "False alarm, the page is safe",
    "report.cancel": "Cancel",
    "report.thanks": "Thank you! The duck took note.",
    "report.failed": "Could not send it, please try again later.",
    "warning.title": "Stop! This page shows signs of a scam",
    "warning.lead": "Do not enter a password, OTP or card details on this page.",
    "warning.site": "The page you tried to open",
    "warning.back": "Go back to safety",
    "warning.proceed": "I understand the risk, continue anyway",
    "warning.proceed.confirm": "Are you sure? The duck will let this page open this time.",
    "warning.proceed.yes": "Open the page",
    "warning.joke": "The duck holds up the STOP sign because it cares.",
    "warning.help": "Already typed something? Change your password now and call your bank to lock the account.",
    "banner.suspicious.title": "This link looks a bit odd",
    "banner.suspicious.body": "Be careful before typing personal information.",
    "banner.danger.title": "This link shows signs of a scam",
    "banner.danger.body": "Do not enter a password, OTP or card number.",
    "banner.close": "Close",
    "banner.why": "Why?",
    "badge.suspicious": "⚠ Suspicious",
    "badge.dangerous": "⚠ Scam",
    "options.title": "PhishFinder settings",
    "options.features": "Features",
    "options.feature.warning_page.title": "Block dangerous pages",
    "options.feature.warning_page.body": "Show a warning page before opening a page that shows signs of a scam.",
    "options.feature.facebook_badges.title": "Label links on Facebook and Messenger",
    "options.feature.facebook_badges.body": "Add “⚠ Suspicious” or “⚠ Scam” next to links in posts and messages.",
    "options.feature.page_analysis.title": "Analyse page content",
    "options.feature.page_analysis.body": "On a suspicious page, send its title, text and input fields (never what you type) to the server for a closer look. Chrome will ask for permission to read pages.",
    "options.trusted": "Trusted sites",
    "options.trusted.body": "The duck never warns about these domains.",
    "options.trusted.placeholder": "e.g. yourcompany.com",
    "options.trusted.add": "Add",
    "options.trusted.remove": "Remove {host}",
    "options.trusted.empty": "No site yet. Add a domain you fully trust.",
    "options.trusted.invalid": "Enter a domain name, for example yourcompany.com",
    "options.about": "About",
    "options.about.body": "PhishFinder is open-source software (MIT licence) that helps people in Vietnam avoid scam pages. Every check runs on your computer; the server only receives domain names.",
    "options.about.github": "Source code on GitHub",
    "options.saved": "Saved",
    "options.load_failed": "Could not read the settings. Try opening this page again.",
    "onboarding.step": "Step {n} of {total}",
    "onboarding.1.title": "Hello, I'm the yellow duck!",
    "onboarding.1.body": "Scammers go “phishing” with fake links to steal passwords and money. I fish the other way round: I catch the scam fish before they hook you.",
    "onboarding.2.title": "I check every page you open",
    "onboarding.2.body": "Safe pages: I stay quiet. Suspicious pages: a gentle nudge. Scam pages: I hold up a STOP sign and block them.",
    "onboarding.3.title": "You can always ask me",
    "onboarding.3.body": "Click me in the toolbar to see whether the current page is safe, and why. Think I got it wrong? Click “Report this page”.",
    "onboarding.next": "Next",
    "onboarding.back": "Back",
    "onboarding.done": "Let's go!",
    "onboarding.skip": "Skip",
};

const STRINGS = { vi, en };

let locale = "vi";

// "vi" unless the browser asks for English; a settings page may call setLocale() explicitly
export function detectLocale(languages = globalThis.navigator?.languages ?? []) {
    const first = languages[0] ?? "vi";
    return first.toLowerCase().startsWith("en") ? "en" : "vi";
}

export function setLocale(next) {
    locale = STRINGS[next] ? next : "vi";
    if (globalThis.document) document.documentElement.lang = locale;
}

export function t(key, params = {}) {
    const text = STRINGS[locale][key] ?? vi[key] ?? key;
    return text.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
}

export function has(key) {
    return key in vi;
}

// Exported for the test that checks both languages have the same keys
export const _strings = STRINGS;
