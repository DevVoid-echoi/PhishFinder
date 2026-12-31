# Báo cáo QA frontend PhishFinder

Báo cáo có ba vòng:

- **Vòng 1, ngày 2026-12-06:** kiểm tra nhánh `feat/extension-ui` (commit `bb8d6db`) và ghi nhận 29 lỗi. Ở vòng này, mã nguồn trong `extension/` chưa bị sửa dòng nào. Các mục 1 đến 7 ghi lại kết quả của vòng này, và cột "File:dòng" trỏ tới commit đó.
- **Vòng 2, ngày 2026-12-22:** sửa các lỗi trong PR #82 (nhánh `fix/ui-qa`, mỗi lỗi một commit), rồi gộp vào `main`.
- **Vòng 3, ngày 2026-12-31:** rà lại bộ test và báo cáo này trên `main`. Mục 0 là trạng thái hiện tại.

Trình duyệt: Chromium 159 (Playwright) và Google Chrome 158 bản ổn định. Mọi phép thử dùng dữ liệu giả trong `qa/fixtures/` và các trang local trong `qa/pages/`. Không có trang lừa đảo thật nào được mở, tải hay fetch.

## 0. Trạng thái hiện tại (2026-12-31)

Trên `main`, bộ test cho kết quả **173/173 đúng như dự kiến**, và `npm test` trong `extension/` đạt 302/302. axe-core không còn vi phạm nào trên 10 màn hình × 2 giao diện. Mọi cặp màu bắt buộc trong `tools/contrast.mjs` đều đạt. Chỉ còn một test mang dấu `test.fail()`, của QA-01.

| Mã lỗi | Trạng thái |
|---|---|
| QA-01 | Còn một phần. Manifest đã có popup, Options và icon. Build đã chép `ui/`. Background đã mở Onboarding, trả lời popup và chuyển trang nguy hiểm sang trang cảnh báo. Chỉ còn thiếu content script (banner và nhãn link), vì phần này chưa làm tới. |
| QA-02 đến QA-05 | Đã sửa (PR #82). QA-04 không xảy ra trong luồng thật, vì background luôn đưa tên miền ở dạng `xn--`. Bản sửa chỉ để phòng thủ. |
| QA-06 | Đã sửa (PR #82). `isTrusted` trong `check.js` bỏ qua các đuôi dùng chung như `com.vn` hay `github.io`. Trang Options hỏi background (`suffix:check`) và giải thích khi từ chối. Test chạy trong extension thật. |
| QA-07 đến QA-26, QA-28, QA-29 | Đã sửa (PR #82). Riêng QA-18: câu trên popup vốn đúng với code lúc đó. Câu sai là "Mọi kiểm tra chạy trên máy bạn" ở trang Giới thiệu. |
| QA-27 | Đã hết, nhờ phần nối background. Service worker không còn ghi log nào, và test kiểm tra là không có log. |

Ở vòng 2, một số test được sửa cho khớp với bản build đã nối xong: quyền `host_permissions` cho máy chủ local, popup mở trong tab thường thì hiện "unsupported", và tab Onboarding tự mở khi cài. Test "trang không giấu được banner bằng CSS" giờ mở shadow root (`?open=1`), vì Playwright không nhìn vào được shadow root đóng.

Ở vòng 3, những điểm sau được sửa cho đúng:

- `tools/contrast.mjs`: bỏ cặp "chữ đùa opacity .85" (đã bỏ opacity ở QA-16), và thêm các cặp còn thiếu ở giao diện tối (công tắc khi bật, viền nút phụ, viền ô nhập trên nền ô). Viền cam phía trên banner Đáng ngờ được ghi là trang trí, không bắt buộc.
- Tên và chú thích của một số test: bo góc 6px nay nằm trong thang bo góc, service worker "không ghi log nào", và bản build QA chỉ thêm content script.
- Test "background lỗi" và QA-05 kiểm thêm là trang vẫn hiện tên miền (lấy từ `?host=`) và nút "Quay lại an toàn".
- Banner ngắt `MutationObserver` ngay khi đóng. Trước đó, observer chỉ ngắt ở lần DOM thay đổi kế tiếp.

Giới hạn còn lại của banner: content script và trang web dùng chung DOM. Vì vậy, một trang cố tình xoá banner liên tục vẫn thắng sau 5 lần banner được gắn lại. Trang nguy hiểm không dựa vào banner, mà bị chuyển sang trang cảnh báo trước khi tải.

## 1. Tóm tắt (vòng 1, 2026-12-06)

Các mục 1 đến 7 mô tả bản build ngày 06/12, trước khi sửa. Trạng thái hiện tại nằm ở mục 0.

| Mức độ | Số lỗi | Mã lỗi |
|---|---|---|
| Critical | 3 | QA-01, QA-02, QA-03 |
| High | 3 | QA-04, QA-05, QA-06 |
| Medium | 12 | QA-07 đến QA-18 |
| Low | 11 | QA-19 đến QA-29 |
| **Tổng** | **29** | |

**Sẵn sàng cho beta: Chưa.**

Lý do chính là QA-01. Giao diện đã làm xong nhưng chưa được nối vào extension. `manifest.json` chưa khai báo popup, trang Options, icon hay content script. `build.mjs` cũng không chép thư mục `ui/` vào `dist/`. Vì vậy, nếu phát hành bản build hiện tại, người dùng beta sẽ không thấy popup, trang cảnh báo hay banner nào. Phần lớn việc nối này thuộc phần logic của extension (manifest, background, message passing), nên nằm ngoài phạm vi frontend.

Nếu sửa xong QA-01 đến QA-06 và chạy lại bộ test này trên bản build thật, mức đánh giá có thể nâng lên **Có điều kiện**. Các lỗi Medium và Low không chặn beta, nhưng nên sửa trước khi mở rộng số người dùng.

Phần giao diện tự nó khá chắc chắn. Mọi văn bản lấy từ trang web đều đi qua `textContent`, nên không có lỗ hổng XSS nào. Font Nunito được đóng gói và vẽ đúng mọi dấu tiếng Việt. axe-core chỉ tìm ra đúng một vi phạm. Màu trên các trang đều lấy từ design tokens. Bộ nhớ không rò rỉ sau 300 lần mở và đóng banner.

## 2. Định nghĩa mức độ

- **Critical**: lỗ hổng bảo mật, hoặc cảnh báo nguy hiểm không hiển thị hay hiển thị sai.
- **High**: chức năng chính hỏng, hoặc chữ quan trọng không đạt tương phản.
- **Medium**: lỗi giao diện hoặc trải nghiệm thấy rõ.
- **Low**: tinh chỉnh nhỏ.

## 3. Bảng lỗi

Cột "Test" ghi tên test Playwright tái hiện lỗi. Mỗi test này được đánh dấu `test.fail()`, tức là hiện tại nó thất bại đúng như dự kiến. Khi lỗi được sửa, test sẽ đạt và Playwright báo "expected to fail but passed". Lúc đó chỉ cần xoá dòng `test.fail(...)` để test trở thành test hồi quy bình thường.

### Critical

| ID | Hạng mục | Mô tả | Cách tái hiện | File:dòng | Ảnh chụp | Đề xuất sửa |
|---|---|---|---|---|---|---|
| QA-01 | Chức năng (ngoài phạm vi frontend) | Giao diện chưa được nối vào extension. Manifest chỉ có service worker. Bản build không chứa `ui/`. Background không mở trang cảnh báo, không mở Onboarding khi cài, và không trả lời popup. Bridge của popup luôn trả `{ status: "error" }`, bridge của trang cảnh báo không làm gì khi bấm "Vẫn mở trang", và bridge báo cáo luôn trả `false`. | `npx playwright test -g "QA-01"`. Test liệt kê 8 phần còn thiếu. | `extension/static/manifest.json:1-9`, `extension/build.mjs:22-31`, `extension/src/background.js:21-26`, `extension/ui/popup/bridge.js:8-17`, `extension/ui/warning/bridge.js:18-20` | `extension-popup-real-bridge.png` | Thêm `action.default_popup`, `options_ui`, `icons` và `content_scripts` vào manifest, và chép `ui/` vào `dist/` trong `build.mjs`. Trong background, thêm `onInstalled` để mở Onboarding, `onMessage` để trả PageModel cho popup, và bước chuyển tab sang `warning.html` khi trang nguy hiểm. `qa/ext/build.mjs` là bản mẫu cho phần manifest. |
| QA-02 | Hiển thị cảnh báo | Giao diện "mặc định là an toàn". Khi `level` bị thiếu, có giá trị lạ (ví dụ `"phishing"`), hoặc model là `{}`, popup hiện vịt xanh và câu "Nước trong veo, không có cá lạ!", dù điểm là 90/100. Huy hiệu còn in ra khoá thô `level.phishing`. Trường hợp này có thể xảy ra thật: `analyze()` trả về `{ url, error }` mà không có `level` khi không đọc được tên miền. | `-g "QA-02"`, dùng fixture `level_unknown`, `level_missing`, `empty_object`. | `extension/ui/model.js:18-26` và `:29-36` (dòng `return "safe"`), `extension/ui/components/ui.js:33-35` | `edge-popup-level_unknown.png`, `edge-popup-empty_object.png` | Chỉ trả về `safe` khi `level === "likely_safe"`. Mọi giá trị khác không nằm trong danh sách nên dẫn tới trạng thái `error` (vịt ngủ, câu "chưa đọc được kết quả"). `StatusBadge` không được in khoá i18n thô. |
| QA-03 | Bảo mật: banner | Trang web có thể làm mất banner theo bốn cách. (1) CSS của trang như `phishfinder-banner { display: none !important }` (hoặc `visibility: hidden`) thắng quy tắc `:host { all: initial }`. (2) Thuộc tính kế thừa của trang lọt vào banner: trên trang dùng CSS reset, banner hiện font Comic Sans và `line-height: 3`. (3) Một `<dialog>` modal hay popover nằm ở top layer, luôn vẽ trên mọi `z-index`, kể cả 2147483647. (4) Script của trang xoá phần tử `phishfinder-banner` mà không ai phát hiện. Hậu quả: đúng trang lừa đảo mà banner định cảnh báo lại có thể giấu banner đi. Kết quả giống nhau khi chạy từ content script thật trong isolated world. | `-g "QA-03"` (4 test, gồm một test trong extension thật), trang `qa/pages/hide.html`, `dialog.html`, `reset.html` | `extension/ui/banner/banner-styles.js:7-8`, `:36`; `extension/ui/banner/banner.js:76` | `security-banner-hidden-by-page-css.png`, `security-banner-covered-by-dialog.png`, `banner-reset.png` | Đặt `:host { all: initial !important; display: block !important; visibility: visible !important; ... }`. Với khai báo `!important`, Shadow DOM thắng CSS của trang. Đặt lại font và line-height trên `.banner`. Hiện banner bằng `popover="manual"` và `showPopover()` để nó vào top layer, và gọi lại khi trang mở dialog. Dùng `MutationObserver` trên `document.documentElement` để gắn lại banner khi nó bị xoá, có giới hạn số lần gắn lại. |

### High

| ID | Hạng mục | Mô tả | Cách tái hiện | File:dòng | Ảnh chụp | Đề xuất sửa |
|---|---|---|---|---|---|---|
| QA-04 | Trường hợp biên: homograph | Tên miền homograph được in đúng như kẻ gian muốn. Với `vietcombаnk.com` (chữ "а" thứ hai là Cyrillic), popup hiện "vietcombank.com", trông y hệt tên miền thật. Người dùng có thể nghĩ "đây là Vietcombank thật, vịt báo nhầm" rồi bấm "Vịt báo nhầm" hoặc "vẫn tiếp tục". | `-g "QA-04"`, fixture `homograph_unicode` | `extension/ui/popup/popup.js:45`, `extension/ui/warning/warning.js:30-32`, `extension/ui/banner/banner.js:58` | `edge-popup-homograph_unicode.png` | Khi tên miền có ký tự ngoài ASCII, hiện thêm dạng `xn--` ngay dưới, và hiện cảnh báo "Tên miền có chữ trông giống chữ Latin". Không bao giờ chỉ hiện dạng Unicode. Có thể chuyển sang `xn--` bằng `new URL("http://" + host).hostname`. |
| QA-05 | Trang cảnh báo, message passing | Nếu background không bao giờ trả lời, trang cảnh báo chỉ là một màn hình hồng trống, không có chữ, không có nút "Quay lại an toàn". Trang chỉ vẽ sau khi `getWarningModel()` xong. Người dùng không biết vì sao bị chặn và có thể nghĩ extension bị hỏng. Khi background báo lỗi thì không sao: trang vẫn hiện cảnh báo. | `-g "QA-05"` | `extension/ui/warning/warning-main.js:8-10` | `warning-background-hangs.png` | Vẽ ngay cảnh báo bằng `?host=` trong địa chỉ, sau đó mới điền lý do khi background trả lời, và dừng chờ sau khoảng 3 giây. |
| QA-06 | Bảo mật: trang tin cậy | Ô "Trang tin cậy" nhận cả hậu tố công cộng như `com.vn`, `gov.vn`, `co.uk`, `github.io`, `blogspot.com`. Nếu logic so khớp theo đuôi tên miền, thì tin `com.vn` sẽ tắt cảnh báo cho mọi trang `.com.vn`, kể cả trang giả. Kẻ gian có thể dụ nạn nhân "thêm com.vn vào danh sách tin cậy cho đỡ báo lỗi". | `-g "QA-06"`; `node -e` với `cleanHost("com.vn")` trả về `"com.vn"` | `extension/ui/options/options.js:10`, `:13-17` | (không cần) | Kiểm tra với Public Suffix List (đã có trong `src/psl.js`) và từ chối khi tên nhập vào chính là một hậu tố, kèm câu giải thích. Nên chỉ cho thêm tên miền đăng ký (registrable domain) hoặc tên miền con của nó. |

### Medium

| ID | Hạng mục | Mô tả | Cách tái hiện | File:dòng | Ảnh chụp | Đề xuất sửa |
|---|---|---|---|---|---|---|
| QA-07 | Message passing | Nếu `getPopupModel()` không bao giờ trả lời, popup quay vịt "đang thả câu" mãi mãi. Vòng hỏi lại 15 lần chỉ áp dụng khi background trả `scanning`, không áp dụng khi nó im lặng. | `-g "QA-07"` | `extension/ui/popup/popup-main.js:18-23` | (giống `popup-scanning-light.png`) | Bọc lời gọi bằng `Promise.race` với thời hạn khoảng 5 giây. Hết hạn thì chuyển sang trạng thái `error`. |
| QA-08 | Trường hợp biên: điểm | Điểm `NaN` hiện thành "NaN/100" và thanh rủi ro rỗng. Điểm `null` trên trang Nguy hiểm hiện "0/100" ngay cạnh huy hiệu "Nguy hiểm", hai thông tin mâu thuẫn nhau. | `-g "QA-08"` | `extension/ui/components/ui.js:38-41`, `extension/ui/popup/popup.js:55` | `edge-popup-score-nan.png` | Khi điểm không phải số hữu hạn, ẩn thanh rủi ro hoặc hiện "—". Không thay bằng 0. |
| QA-09 | Bàn phím, banner | Nhấn Esc không đóng được banner. | `-g "QA-09"` | `extension/ui/banner/banner.js:48-55` | | Thêm `keydown` cho Esc trên khung banner, rồi trả focus về chỗ cũ. |
| QA-10 | Banner | Gọi `showBanner()` hai lần cho cùng một trang thì hai banner chồng lên nhau, vì không có gì gỡ banner cũ. Một phần thuộc content script (logic), nhưng `showBanner` có thể tự chống lặp. | `-g "QA-10"` | `extension/ui/banner/banner.js:30-77` | | Trước khi thêm banner mới, gỡ `phishfinder-banner` đang có, hoặc trả về banner cũ. |
| QA-11 | Options | Khi lưu danh sách tin cậy thất bại, trang vẫn hiện "Đã lưu". Lỗi bị nuốt bởi `.catch(() => {})`, sau đó `flash()` vẫn chạy. Riêng công tắc thì xử lý đúng: công tắc bật lại và không hiện "Đã lưu". | `-g "QA-11"` | `extension/ui/options/options.js:81-86` | | Chỉ gọi `flash()` khi lưu thành công. Khi thất bại, trả danh sách về như cũ và hiện lỗi. |
| QA-12 | Options: lưu dữ liệu | Hai thay đổi liên tiếp có thể làm mất một thay đổi. `save()` đọc, gộp rồi ghi mà không chờ lần lưu trước xong. Khi storage chậm 200 ms, bấm hai công tắc liền nhau thì chỉ còn một thay đổi được lưu. | `-g "QA-12"` | `extension/ui/options/bridge.js:26-31` | | Xếp các lần lưu thành hàng đợi (một promise nối tiếp nhau), hoặc mỗi lần chỉ ghi khoá thay đổi. |
| QA-13 | Accessibility: focus | Mỗi lần vẽ lại, cả màn hình được thay mới bằng `replaceChildren`, nên focus bàn phím rơi về `<body>`. Lỗi xảy ra sau khi bấm "Xem chi tiết" ở popup và sau khi bật hay tắt công tắc ở Options. Người dùng bàn phím phải Tab lại từ đầu. | `-g "QA-13"` | `extension/ui/popup/popup.js:21`, `extension/ui/options/options.js:40-41` | | Trước khi vẽ lại, nhớ phần tử đang có focus (bằng `id` hoặc `data-key`), rồi gọi `focus()` lại sau khi vẽ. |
| QA-14 | Responsive, zoom 400 % | Ở độ rộng 320 px, trang Options rộng 336 px. Các thẻ bị cắt bên phải, kể cả công tắc. Nguyên nhân là phần header (vịt, tiêu đề, chữ "Đã lưu" đang ẩn) không co lại được. Trang này vi phạm WCAG 1.4.10 (Reflow). | `-g "QA-14"` | `extension/ui/options/options.css:2`, `:4`, `:8` | `options-320px.png` | Dùng `grid-template-columns: minmax(0, 1fr)` cho `.pf-options`, thêm `flex-wrap: wrap` cho header, và cho "Đã lưu" xuống dòng riêng khi màn hình hẹp. |
| QA-15 | Banner: layout khó | Trên trang có `transform` (hoặc `filter`, `perspective`) ở thẻ `<html>`, `position: fixed` bám theo trang chứ không bám theo màn hình. Banner bị đẩy xuống cuối trang dài 4000 px và không nhìn thấy. Trang thật cũng hay dùng kỹ thuật này. | `-g "QA-15"`, trang `qa/pages/transform.html` | `extension/ui/banner/banner-styles.js:36`, `extension/ui/banner/banner.js:76` | `banner-transform.png` | Cách sửa giống QA-03: đưa banner vào top layer bằng popover, vì top layer không bị `transform` của trang ảnh hưởng. |
| QA-16 | Tương phản | Dòng đùa trên popup Nguy hiểm (nền sáng) chỉ đạt 4,0:1 vì `opacity: .85`. Mức cần là 4,5:1. Đây là vi phạm duy nhất axe-core tìm được. | `-g "QA-16"`; `node tools/contrast.mjs` | `extension/ui/popup/popup.css:13` | `popup-danger-light.png` | Bỏ `opacity` và dùng thẳng `--pf-danger-ink` (5,1:1). Chữ nghiêng đã đủ để phân biệt đây là câu đùa. |
| QA-17 | Tương phản ngoài chữ (WCAG 1.4.11) | Viền ô nhập, viền nút phụ và viền công tắc khi tắt (`#ECE6D6` trên nền trắng) chỉ đạt 1,25:1. Rãnh công tắc khi bật (vàng trên trắng) đạt 1,37:1. Ở giao diện tối, viền `#3A3648` trên `#2A2737` cũng chỉ 1,25:1. Mức cần là 3:1. Người nhìn kém khó thấy ô nhập và khó biết công tắc đang bật hay tắt. Riêng núm công tắc khi tắt thì đạt. | `node tools/contrast.mjs` | `extension/ui/tokens.css:30`, `:121`; `extension/ui/components/components.css:15`; `extension/ui/options/options.css:24-25`, `:37-40` | `options-light.png` | Thêm một token viền đậm hơn cho các điều khiển (ví dụ `#8C8678` ở giao diện sáng). Cho công tắc khi bật một viền hoặc dấu ✓ đậm màu. |
| QA-18 | Microcopy: quyền riêng tư | Popup luôn ghi "Chỉ gửi tên miền, không gửi đường link đầy đủ", và trang Giới thiệu ghi "máy chủ chỉ nhận tên miền". Thực tế API có `/v1/expand?url=` (gửi cả đường link rút gọn) và `/v1/analyze-page` (gửi tiêu đề và chữ trên trang khi bật "Phân tích nội dung trang"). Lời hứa sai dễ làm mất lòng tin của người dùng beta. | So `extension/ui/i18n.js:84`, `:130` với `app/main.py:66-80`, `:113-120` | `extension/ui/i18n.js:84`, `:130` | `popup-danger-light.png` (dòng cuối) | Viết lại cho đúng, ví dụ: "Kiểm tra trên máy bạn. Máy chủ chỉ nhận tên miền, link rút gọn để mở ra, và nội dung trang nếu bạn bật phân tích." Có thể đổi câu theo cài đặt đang bật. |

### Low

| ID | Hạng mục | Mô tả | Cách tái hiện | File:dòng | Ảnh chụp | Đề xuất sửa |
|---|---|---|---|---|---|---|
| QA-19 | Message passing | Nếu báo cáo không bao giờ được trả lời, các nút báo cáo bị khoá mãi. | `-g "QA-19"` | `extension/ui/popup/popup.js:92-97` | | Đặt thời hạn khoảng 8 giây, hết hạn thì chuyển sang "Chưa gửi được". |
| QA-20 | Trường hợp biên | Trang Nguy hiểm không có lý do nào lại hiện câu "Không có dấu hiệu đáng ngờ nào.", mâu thuẫn với huy hiệu. `analyze()` luôn kèm lý do `check_blacklist`, nên trường hợp này chỉ xảy ra với dữ liệu từ nơi khác. | `-g "QA-20"` | `extension/ui/components/ui.js:54` | `edge-popup-danger-no-reasons.png` | Khi mức là Đáng ngờ hoặc Nguy hiểm, thay câu đó bằng "Trang nằm trong danh sách lừa đảo đã bị báo cáo" hoặc ẩn khối lý do. |
| QA-21 | Popup: báo cáo | Sau khi báo cáo thất bại, không còn nút nào để thử lại. Người dùng phải đóng rồi mở lại popup. | `-g "QA-21"` | `extension/ui/popup/popup.js:87-90` | | Thêm nút "Thử lại" vào thẻ báo lỗi. |
| QA-22 | Accessibility: focus | Sau khi bấm "Tôi hiểu rủi ro, vẫn tiếp tục" bằng bàn phím, focus rơi về `<body>` thay vì chuyển vào thẻ xác nhận. Điểm tốt là nhấn Enter thêm lần nữa cũng không mở trang. | `-g "QA-22"` | `extension/ui/warning/warning.js:13`, `:24` | `warning-confirm.png` | Chuyển focus tới đoạn câu hỏi trong thẻ xác nhận (dùng `tabindex="-1"`), không chuyển tới nút "Vẫn mở trang". |
| QA-23 | Options: IDN | Không thêm được tên miền tiếng Việt có dấu như `bánhmì.vn`, vì regex chỉ nhận ASCII. | `-g "QA-23"` | `extension/ui/options/options.js:10-16` | | Chuyển sang dạng `xn--` bằng `new URL()` trước khi kiểm tra, rồi hiện cả hai dạng trong danh sách. |
| QA-24 | Microcopy | Banner luôn nói "Link này…", kể cả khi banner nói về chính trang đang mở. | Đọc `banner.*` trong i18n | `extension/ui/i18n.js:104-107` | `banner-danger-light-why.png` | Tách hai bộ chữ: `banner.page.*` ("Trang này…") và `banner.link.*`. |
| QA-25 | i18n | Thẻ `<title>` của trang cảnh báo, Options và Onboarding được viết cứng bằng tiếng Việt và không đổi khi giao diện chuyển sang tiếng Anh. | Mở `warning.html` với ngôn ngữ trình duyệt là tiếng Anh | `extension/ui/warning/warning.html:6`, `options/options.html:6`, `onboarding/onboarding.html:6` | | Đặt `document.title = t("…")` trong mỗi file `*-main.js`. |
| QA-26 | Accessibility: vùng live | (1) Popup đặt `aria-live="polite"` trên cả `<main>`, nên mỗi lần vẽ lại, trình đọc màn hình đọc lại toàn bộ popup. (2) Phần tử "Đã lưu" luôn nằm trong DOM với cùng một chữ, chỉ đổi độ mờ, nên trình đọc màn hình không bao giờ thông báo. (3) Nút "×" có tên truy cập "Xoá …" khác với chữ hiển thị (axe báo `label-content-name-mismatch` ở mức best-practice). | axe: `.results/axe/options-*.json` | `extension/ui/popup/popup.html:11`, `extension/ui/options/options.js:33-39`, `:102` | | Chỉ đặt `aria-live` trên vùng kết quả. Với "Đã lưu", xoá chữ rồi gán lại mỗi lần lưu. |
| QA-27 | Quyền riêng tư (ngoài phạm vi frontend) | Service worker ghi log mức, điểm và tên quy tắc cho mọi trang được mở. Log không chứa URL (đã kiểm tra), nhưng bản beta vẫn nên tắt log này. | Test "the service worker survives…" ghi lại log | `extension/src/background.js:25` | | Chỉ ghi log khi có cờ debug. |
| QA-28 | Design tokens | `banner-styles.js` chép lại bảng màu, và khối màu tối bị lặp hai lần. `mascot.js` có bảng màu riêng. `components.css:18` viết cứng `#FFFFFF`. Token `--pf-radius-md` không được dùng ở đâu, còn focus ring dùng `6px` nằm ngoài thang bo góc. Việc chép màu cho banner là có chủ ý (Shadow DOM không đọc được `tokens.css`), nhưng sau này dễ lệch màu nếu chỉ sửa một nơi. | Test "border radii" ghi: 12px, 20px, 999px, 6px, 50% | `extension/ui/banner/banner-styles.js:15-29`, `extension/ui/components/components.css:18`, `extension/ui/base.css:26`, `extension/ui/tokens.css:62` | | Sinh `TOKENS` của banner từ `tokens.css` lúc build. Thêm token `--pf-on-stop`. Đưa 6px vào thang bo góc hoặc dùng `--pf-radius-sm`. |
| QA-29 | Microcopy: offline | Khi offline nhưng kết quả là An toàn, popup hiện cùng lúc huy hiệu "An toàn", tiêu đề "Vịt ngủ gật mất rồi…", và hai câu gần giống nhau về việc chỉ kiểm tra trên máy. Thông điệp vừa lặp vừa khó hiểu: vịt đang ngủ mà vẫn báo an toàn. | fixture `offline` | `extension/ui/i18n.js:35-36`, `:41` | `popup-offline-light.png` | Dùng tiêu đề kiểu "Chỉ kiểm tra được trên máy bạn" và bỏ dòng ghi chú lặp lại. |

## 4. Những gì đã test và đạt

**Bước 0: build.** `npm run build` chạy xong không có warning nào. `npm test` có 266/266 test đạt. Repo chưa có cấu hình lint hay type-check, nên không có gì để chạy ở bước này.

**Popup.** Đã kiểm tra 9 trạng thái (safe, suspicious, danger, scanning, offline, offline_danger, trusted, unsupported, error) ở cả nền sáng và nền tối. Mỗi trạng thái hiện đúng vịt, đúng màu thẻ và đúng tiêu đề. Tên miền, điểm và 3 lý do mạnh nhất khớp với dữ liệu giả, theo đúng thứ tự. Nút "Xem chi tiết" mở ra đủ lý do và phần chi tiết kỹ thuật, rồi thu gọn lại được. Nút "Báo cáo trang này" gửi đúng `confirmed_phishing`, rồi hiện lời cảm ơn hoặc báo lỗi. Trang an toàn không có nút "Vịt báo nhầm". Nút Cài đặt gọi `openSettings`. Phiên bản tiếng Anh cũng hiển thị đúng.

**Message passing.** Khi background trả lời chậm 3 giây, popup hiện vịt đang câu rồi chuyển sang kết quả. Khi background báo lỗi hoặc trả `undefined`, popup chuyển sang trạng thái lỗi. Khi background trả `scanning` vài lần rồi mới có kết quả, popup hỏi lại đúng 4 lần. Khi background trả `scanning` mãi, popup chuyển sang lỗi sau 15 lần hỏi.

**Trang cảnh báo.** Câu nghiêm túc đứng đầu, câu đùa đứng cuối. Nút "Quay lại an toàn" có focus ngay khi trang mở, nên nhấn Enter sẽ quay lại chứ không bao giờ đi tiếp. Khi có lịch sử, nút đưa về trang trước. Khi không có lịch sử (tab do extension mở), nút đưa về `chrome://new-tab-page/`. Nút "vẫn tiếp tục" hỏi lại thêm một lần. Nhấn Enter hai lần liền không mở trang. Bấm đúp cũng không mở trang, vì nút "Vẫn mở trang" xuất hiện ở vị trí khác và không chồng lên chỗ vừa bấm. Khi background báo lỗi, trang vẫn hiện cảnh báo.

**Banner và nhãn link.** Banner nằm trên cùng và không xê dịch phần tử nào của trang trên 5 kiểu layout: trang thường, trang có z-index tối đa, trang có header/footer `position: fixed`, trang dùng CSS reset mạnh, và trang nền tối. Nút "Vì sao?" mở và đóng danh sách lý do, có cập nhật `aria-expanded`. Nút × đóng banner và gọi `onClose` đúng một lần. Banner Nguy hiểm có `role="alert"`, banner Đáng ngờ có `role="status"`. Khi người dùng bật giảm chuyển động, banner không chạy animation. Sau 300 lần mở rồi đóng, số node vẫn là 132→132, số listener 18→18, và heap chỉ tăng 18 KB.

**Bảo mật.** Mình đã chèn payload `<img onerror>`, `<svg onload>` và `"><img …>` vào host, brand, days, suffix, tên quy tắc và lời giải thích. Không payload nào chạy trên popup, trang cảnh báo, banner hay tooltip của nhãn link. Chuỗi `{days}{brand}` trong tên brand không bị điền lần hai. Trong `ui/` không có `eval`, `new Function`, `document.write`, `outerHTML` hay `insertAdjacentHTML`. `innerHTML` chỉ được dùng cho SVG vịt do extension tự vẽ (`mascot.js:179`, `banner.js:43`), không bao giờ cho dữ liệu từ trang web. Các trang chạy dưới CSP mặc định của MV3 (`script-src 'self'`) mà không có vi phạm nào, và không tải gì từ Internet. Shadow root của banner là `closed`, nên trang không đọc được. Trang cũng không bắt được shadow root dù đã sửa `attachShadow` và `CSSStyleSheet` trước khi content script chạy. Banner vẫn chạy trên trang bật Trusted Types. Một trang web không nhúng được trang cảnh báo vào iframe (Chrome trả `chrome-error`), nên không thể clickjacking nút "Vẫn mở trang". Quyền hiện tại chỉ có `webNavigation` và `storage`, không có `host_permissions` hay `web_accessible_resources`, nên là mức tối thiểu.

**Options.** Giá trị mặc định hiển thị đúng. Công tắc được lưu và vẫn đúng sau khi tải lại trang. Trong extension thật, cài đặt vẫn còn sau khi đóng rồi mở lại trình duyệt với cùng hồ sơ người dùng (`chrome.storage.local`). Ô trang tin cậy nhận link dán vào (ví dụ `https://Shop.Example.com/login?a=1` thành `shop.example.com`), bỏ qua tên trùng, từ chối `javascript:alert(1)` kèm `aria-invalid`, và xoá được. Khi lưu công tắc thất bại, công tắc trở về như cũ. Khi không đọc được cài đặt, trang hiện thẻ báo lỗi.

**Onboarding.** Có 3 bước với Tiếp và Quay lại, và focus chuyển vào tiêu đề ở mỗi bước. "Bỏ qua" có ở bước 1 và 2. "Bắt đầu thôi!" ở bước 3 kết thúc Onboarding. Trong extension thật, tab do `chrome.tabs.create` mở tự đóng được. Phần "chỉ hiện ở lần cài đầu" chưa test được, vì background chưa có `onInstalled` (QA-01).

**Trường hợp biên.** Tên miền dài 130 ký tự, nhiều tầng subdomain, dạng `xn--…` và dạng IDN tiếng Việt đều xuống dòng gọn trong popup rộng 360 px, không tràn ngang. Trang cảnh báo ở độ rộng 390 px cũng không tràn. Danh sách 1 lý do và 16 lý do đều hiển thị đúng, và mọi quy tắc đều có câu tiếng Việt riêng. Điểm 0, 29, 30, 59, 60, 100, -5 (thành 0), 150 (thành 100) và "45" đều hiển thị đúng, và thanh rủi ro khớp với `aria-valuenow`. Một tên brand tiếng Việt dài, đủ dấu, vẫn nằm gọn trong popup. Service worker không báo lỗi trên trang http, `file://`, `data:`, `about:blank`, `chrome://version`, `chrome://newtab`, PDF và URL có query dài 3000 ký tự.

**Thiết kế.** Mọi màu chữ, màu nền, màu viền và focus ring trên popup, trang cảnh báo, Options và Onboarding đều lấy từ design tokens, ở cả nền sáng và nền tối. Font Nunito được đóng gói, và CDP xác nhận mọi ký tự (ă â đ ê ô ơ ư ệ ữ ỹ ặ ấ ở ợ ự ừ ỷ ỵ) đều được vẽ bằng Nunito, không phải font dự phòng, ở độ đậm 500, 800 và 900. Spec cho phép Nunito hoặc Quicksand, và repo chỉ dùng Nunito. 5 trạng thái vịt có biểu cảm khác nhau rõ ràng. Mỗi màn hình dùng đúng vịt: Onboarding dùng scanning, danger, safe; Options dùng safe; trang cảnh báo dùng danger. Logo nhìn rõ ở 48 và 128 px. Ở 16 và 32 px vẫn nhận ra đầu vịt có mắt và mỏ, kể cả trên thanh công cụ nền tối. Về microcopy, mọi trạng thái nguy hiểm (popup, trang cảnh báo, banner) đều mở đầu bằng câu nghiêm túc, và câu đùa luôn đứng sau. Không có chỗ nào giọng văn làm nhẹ cảnh báo nguy hiểm. Mình cũng không tìm thấy lỗi chính tả tiếng Việt nào. Cách viết dấu kiểu cũ (`xoá`, `khoá`, `mã hoá`) được dùng thống nhất.

**Accessibility.** axe-core chạy với các bộ quy tắc WCAG 2.0/2.1/2.2 A, AA và best-practice trên 10 màn hình × 2 giao diện. Kết quả chỉ có 1 vi phạm nghiêm trọng (QA-16). Thứ tự Tab trong popup là Cài đặt → Xem chi tiết → Báo cáo, và mọi điểm dừng đều có focus ring 3 px nhìn thấy được, kể cả trên nền hồng (xem `a11y-warning-focus-ring.png`). Trạng thái không chỉ truyền đạt bằng màu: mỗi mức có huy hiệu chữ và hình vịt riêng. Vịt trên các trang có `role="img"` và nhãn tiếng Việt. Vịt trong banner có `aria-hidden`. Logo trong popup có `alt=""`. Khi bật `prefers-reduced-motion`, không còn animation nào chạy. Ở giao diện tối, mọi cặp chữ/nền đều đạt AA.

## 5. Tương phản (WCAG AA)

**Hiện tại (31/12):** cả 68 cặp bắt buộc đều đạt. Chữ đùa đạt 5,1:1, viền điều khiển dùng token `--pf-control-border` (`#8C8678` ở giao diện sáng, `#85809A` ở giao diện tối) và đạt từ 3,3:1 trở lên, công tắc khi bật có viền và núm tối. Bảng dưới đây là kết quả của vòng 1.

Script `node tools/contrast.mjs` tính tỉ lệ tương phản cho mọi cặp màu, kể cả trong banner. axe không đo được banner vì nó nằm trong Shadow DOM đóng. axe cũng chỉ ghi "incomplete" (chưa tự kết luận được) cho các nền pastel, nên script này bổ sung phần đó. Mức cần đạt là 4,5:1 cho chữ thường, 3:1 cho chữ lớn và cho thành phần giao diện. Có 9 cặp không đạt, gồm 1 cặp chữ (QA-16) và 8 cặp thành phần giao diện (QA-17). Mọi chữ quan trọng đều đạt.

| Giao diện | Cặp màu | Chữ/viền | Nền | Tỉ lệ | Cần | Kết quả |
|---|---|---|---|---|---|---|
| light | Chữ đùa trên thẻ Nguy hiểm (opacity .85) | #7E1626 @0.85 | #FF9AA2 | 4.01 | 4.5 | **KHÔNG ĐẠT** |
| light | Rãnh công tắc khi bật trên thẻ trắng | #FFD966 | #FFFFFF | 1.37 | 3 | **KHÔNG ĐẠT** |
| light | Núm trắng trên rãnh vàng | #FFFFFF | #FFD966 | 1.37 | 3 | **KHÔNG ĐẠT** |
| light | Viền công tắc khi tắt | #ECE6D6 | #FFFFFF | 1.25 | 3 | **KHÔNG ĐẠT** |
| light | Viền ô nhập | #ECE6D6 | #FFFFFF | 1.25 | 3 | **KHÔNG ĐẠT** |
| light | Viền nút phụ | #ECE6D6 | #FFFFFF | 1.25 | 3 | **KHÔNG ĐẠT** |
| light | Viền trên của banner Đáng ngờ | #FFCBA4 | #FFFFFF | 1.47 | 3 | **KHÔNG ĐẠT** |
| dark | Viền công tắc khi tắt | #3A3648 | #2A2737 | 1.25 | 3 | **KHÔNG ĐẠT** |
| dark | Viền ô nhập | #3A3648 | #2A2737 | 1.25 | 3 | **KHÔNG ĐẠT** |

Bảng đầy đủ 63 cặp có trong `qa/.results/contrast.md` (tạo lại bằng `node tools/contrast.mjs`). Một vài số đo đáng chú ý ở bảng đó: chữ thường trên nền là 10,8:1; chữ mực trên thẻ Nguy hiểm là 5,1:1; chữ nhạt trên trang cảnh báo màu hồng là 5,1:1; focus ring trên nền hồng là 4,1:1; chữ trắng trên nút đỏ là 5,2:1.

Viền vàng của banner Đáng ngờ không đạt 3:1, nhưng chỉ là trang trí. Tiêu đề màu nâu (6,9:1) và hình vịt đã cho biết mức cảnh báo, nên lỗi này được tính chung vào QA-17.

## 6. Hiệu năng

- **Kích thước extension khi phát hành** (bản build QA, gồm `dist/` và `ui/`): 1,17 MB với 48 file. Năm file lớn nhất là `data/lists.json` (423 KB), `data/public_suffix_list.dat` (343 KB), `background.js` (59 KB), `nunito-latin-wght-normal.woff2` (39 KB) và `nunito-latin-ext-wght-normal.woff2` (36 KB). Phần giao diện chỉ chiếm 296 KB, trong đó font là 88 KB. Tiếng Việt chỉ cần hai bộ font `vietnamese` và `latin`, nên bộ `latin-ext` có thể bỏ để giảm 36 KB. Việc này không ảnh hưởng tốc độ, vì `unicode-range` chỉ tải bộ font khi trang thật sự cần.
- **Thời gian mở popup** trong extension thật (headless, máy local): `DOMContentLoaded` sau 17 ms, `load` sau 20 ms. Mã giao diện không làm chậm popup. Thời gian thực tế sẽ phụ thuộc vào tốc độ background trả lời.
- **Content script:** chưa tồn tại (QA-01). Bản thân `showBanner()` không dùng `MutationObserver` và không lắng nghe sự kiện nào trên trang. Khi viết content script gắn nhãn link trên Facebook, nên chạy ở `document_idle`, gom các thay đổi DOM lại bằng `requestIdleCallback`, và chỉ quét các node mới được thêm.
- **Cập nhật 31/12:** bản `extension/dist` (đã gồm `ui/`) nặng 1,23 MB với 48 file. Popup trong extension thật có `DOMContentLoaded` sau 31 ms, `load` sau 35 ms và lần vẽ đầu sau 56 ms. Mỗi banner giờ dùng một `MutationObserver` trên tài liệu để giữ mình trên cùng (QA-03). Observer chỉ theo dõi việc thêm, xoá node và hai thuộc tính `open`, `popover`, và ngắt ngay khi banner đóng. Test 300 lần mở và đóng banner vẫn không để lại node nào.
- **Rò rỉ bộ nhớ:** không có. Sau 300 lần mở và đóng banner, số node, số listener và heap gần như không đổi. Các listener của popup và Options gắn vào node bị thay mới mỗi lần vẽ, nên được thu gom cùng với node.

## 7. Tương thích

- **Chromium 159** (Playwright): đã chạy toàn bộ 171 test ở vòng 1, và 173 test ở vòng 3.
- **Google Chrome 158** (bản ổn định cài trên máy): đã chạy smoke test cho popup, trang cảnh báo, Options, Onboarding và banner. Tất cả đạt và không có lỗi console. Chrome có thương hiệu không còn cho nạp extension unpacked qua dòng lệnh, nên phần test extension thật chỉ chạy trên Chromium.
- **Edge và Brave:** chưa test, vì máy chưa cài. Cả hai dùng nhân Chromium nên nhiều khả năng chạy giống Chromium, nhưng nên thử tay một lần trước khi phát hành beta.
- **Zoom 80 %, 100 %, 150 %, 200 % và HiDPI (device pixel ratio 2):** trang cảnh báo, Options và Onboarding không tràn ngang. Popup ở zoom 200 % vẫn nằm trong giới hạn 800 px của Chrome. Ngoại lệ duy nhất là Options ở 320 px, tương đương zoom 400 % (QA-14).

## 8. Bộ test và cách chạy lại

```
cd qa
npm install                 # lần đầu
npm run install:browser     # lần đầu: tải Chromium cho Playwright
npm run test:e2e            # build extension, bật máy chủ local, chạy 173 test (khoảng 30 giây)
npx playwright test -g "QA-03"   # chỉ chạy test của một lỗi
node tools/contrast.mjs     # bảng tương phản
```

Lưu ý: `--reporter=line` hay `--reporter=list` thay cho cả reporter JSON trong `playwright.config.mjs`, nên `.results/results.json` sẽ không được ghi lại. Muốn cập nhật file này thì chạy không kèm `--reporter`.

| Thư mục / file | Nội dung |
|---|---|
| `e2e/` | 10 file test: popup, trường hợp biên, trang cảnh báo, banner, bảo mật, Options và Onboarding, accessibility, thiết kế và zoom, extension thật, Chrome ổn định. Thêm `helpers.mjs` và `global-setup.mjs` |
| `fixtures/models.mjs` | 34 PageModel giả: các trạng thái chính, tên miền khó, điểm ở biên, dữ liệu lạ, payload XSS |
| `mocks/` | Bridge giả của popup và trang cảnh báo. Bridge này có thể trả lời chậm, báo lỗi, im lặng hoặc trả lần lượt nhiều kết quả |
| `pages/` | 10 trang local: 8 trang có layout khó (`plain`, `zindex`, `fixed`, `reset`, `dark`, `transform`, `hide`, `dialog`), một trang bật Trusted Types (`tt-plain`), một trang cố bắt shadow root (`patch`). Thêm một file PDF mẫu và `banner-loader.js` |
| `ext/build.mjs` | Tạo `qa/.build/ext` bằng cách chép `extension/dist`, rồi chỉ thêm một content script banner vào manifest thật. Bản build này chỉ dùng cho test |
| `server.mjs` | Máy chủ tĩnh chỉ phục vụ `extension/` và `qa/` trên localhost, gắn CSP của MV3 cho các trang giao diện |
| `tools/contrast.mjs` | Bảng tương phản. Màu được chép từ `extension/ui/tokens.css`, nên phải sửa cả hai nơi cùng lúc |
| `screenshots/` | Không commit. Gồm 84 ảnh chụp, được tạo lại mỗi lần chạy test. Các tên ảnh trong mục 3 nằm ở đây |
| `.results/`, `.build/` | Không commit. Gồm kết quả JSON, kết quả axe cho từng màn hình, bảng màu, bảng tương phản, và bản build QA |

Ở vòng 1 có 29 test gắn `test.fail()`, ứng với các lỗi QA-01 đến QA-23. Hiện chỉ còn test của QA-01. Khi lỗi được sửa, Playwright báo "expected to fail but passed". Lúc đó cần xoá dòng `test.fail(...)` để test trở thành test hồi quy. Các lỗi QA-17, QA-18 và QA-24 đến QA-29 ban đầu được kiểm bằng script, ảnh chụp hoặc đọc mã. Từ vòng 2, QA-25 có test Playwright, còn QA-28 có unit test trong `extension/test/ui.test.js`.

## 9. Cách sửa đã làm

Các lỗi được sửa trong PR #82 theo thứ tự Critical → High → Medium → Low, mỗi lỗi một commit có ghi mã lỗi. QA-11 và QA-12 chung một commit, vì dùng chung hàng đợi lưu. QA-03 và QA-15 cũng chung một commit, vì cùng dùng popover. Phần logic của QA-06 (`check.js`, background, bridge của Options) do chủ dự án tự gõ.

Việc còn lại: viết content script cho banner và nhãn link (QA-01). Khi xong, cần xoá dòng `test.fail` của QA-01 trong `e2e/extension.spec.mjs`, rồi chạy lại toàn bộ bộ test.
