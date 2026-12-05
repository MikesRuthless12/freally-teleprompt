# Freally Teleprompt — Tiếng Việt (Vietnamese).
#
# Translated from en.ftl: same keys, same order. `npm run i18n:lint` fails the
# build on any drift. Placeables and the literal " -- " token are app syntax and
# must survive translation untouched.

## App shell
app-name = Freally Teleprompt
toolbar-library = Kịch bản
toolbar-import = Nhập
toolbar-find = Tìm
toolbar-shortcuts = Phím tắt
toolbar-projector = Mở máy chiếu
toolbar-settings = Cài đặt
toolbar-about = Giới thiệu
toolbar-bug-report = Báo cáo sự cố
toolbar-updates = Kiểm tra bản cập nhật

## Window controls (the app draws its own title bar)
window-minimize = Thu nhỏ
window-maximize = Phóng to
window-restore = Khôi phục
window-close = Đóng

## System tray
tray-show = Hiện Freally Teleprompt
tray-quit = Thoát

## About
about-version = Phiên bản { $version }
about-tagline = Máy nhắc chữ chạy cục bộ cho người sáng tạo, diễn giả và người biểu diễn. Một bộ máy dựa trên ký tự giữ cho bản xem trước, màn hình chiếu và bản phản chiếu qua mạng cùng ở một từ.
about-privacy = Không AI, không tài khoản, không thu thập dữ liệu. Kịch bản của bạn ở lại trên máy bạn.
about-copyright = © 2026 Mike Weaver. Phần mềm tự do theo giấy phép AGPL-3.0.
about-website = Trang web
about-source = Mã nguồn
about-close = Đóng

## Transport
transport-play = Phát
transport-pause = Tạm dừng
transport-stop = Dừng
transport-restart = Về đầu
transport-rewind = Lùi lại
transport-forward = Tiến tới
transport-slower = Chậm hơn
transport-faster = Nhanh hơn
transport-seek = Di chuyển trong kịch bản

## Editor
editor-label = Kịch bản
editor-dictate = Đọc chính tả
editor-dictate-stop = Dừng đọc chính tả
editor-dictate-hint = Nhấn ghi âm để bắt đầu đọc chính tả
editor-dictate-hint-stop = Nhấn dừng để kết thúc đọc chính tả
editor-placeholder = Nhập hoặc dán kịch bản của bạn. Dùng " -- " để tạo một khoảng dừng, hoặc " --2 " để dừng 2 giây.
editor-caesura-hint = Nhập -- để tạm dừng
editor-est-time = Thời gian đọc { $time }
editor-speed = Tốc độ (ký tự mỗi giây)
editor-speed-bpm = Tốc độ (BPM)
editor-bpm-mode = Chế độ BPM (hát)
editor-read-aloud = Đọc to bằng bộ tổng hợp giọng nói của hệ điều hành
editor-save-failed = Không thể lưu: { $error }

## Script library
library-title = Kịch bản
library-new = Tạo mới
library-new-placeholder = Đặt tên cho kịch bản mới
library-empty = Chưa có kịch bản nào. Đặt tên ở trên để bắt đầu.
library-open = Mở
library-current = đang mở
library-rename = Đổi tên
library-save-name = Lưu
library-delete = Xoá
library-delete-confirm = Xoá chứ?
library-delete-yes = Có
library-delete-no = Không
library-close = Đóng

## Projector
projector-title = Mở màn hình chiếu
projector-display = Màn hình
projector-windowed = Cửa sổ nổi (màn hình này)
projector-display-option = Màn hình { $n } — { $w }×{ $h }
projector-primary = (chính)
projector-fill = Lấp đầy toàn màn hình
projector-mirror = Lật ngang (cho kính bán mạ)
projector-mirror-hint = Chỉ bật khi người đọc nhìn qua kính nhắc chữ, vì kính làm lật ngược hình.
projector-open = Mở
projector-cancel = Hủy
projector-exit-hint = Nhấn Esc để thoát
projector-window-title = Freally Teleprompt — màn hình chiếu

## Prompter surface
teleprompter-empty = Chưa nạp kịch bản nào. Mở một kịch bản trong Kịch bản, hoặc bắt đầu gõ ở bên trái.

## Settings
settings-title = Cài đặt
settings-search-placeholder = Tìm cài đặt…
settings-search-none = Không có cài đặt phù hợp.
settings-changed = Đã thay đổi kể từ khi mở
settings-ok = OK
settings-cat-general = Chung
settings-cat-editor = Trình soạn thảo
settings-cat-reading = Đọc
settings-cat-appearance = Giao diện
settings-cat-projector = Màn hình chiếu
settings-cat-network = Mạng
settings-language = Ngôn ngữ
settings-language-auto = Giống hệ thống của tôi
settings-theme = Chủ đề
settings-theme-system = Giống hệ thống của tôi
settings-theme-dark = Tối
settings-theme-light = Sáng
settings-window-section = Cửa sổ
settings-minimize-to-tray = Thu nhỏ xuống khay hệ thống
settings-minimize-to-tray-note = Nút thu nhỏ sẽ ẩn cửa sổ thay vì đưa xuống thanh tác vụ. Bấm biểu tượng ở khay hệ thống để mở lại. Biểu tượng chỉ tồn tại khi cửa sổ đang ẩn — khôi phục cửa sổ thì biểu tượng cũng mất.
settings-autocomplete-section = Tự động hoàn thành
settings-autocomplete = Gợi ý từ khi tôi gõ
settings-autocomplete-note = Văn bản gợi ý hiện mờ phía trước con trỏ. Nhấn Tab để chấp nhận hoặc Esc để bỏ qua. Gợi ý đến từ danh sách từ có sẵn trong ứng dụng — không có gì bạn viết được gửi đi đâu cả.
settings-autocomplete-language = Ngôn ngữ gợi ý
settings-autocomplete-language-auto = Giống ngôn ngữ ứng dụng
settings-lan-off-hint = Bản phản chiếu đang tắt. Bật lên rồi bấm Áp dụng để nhận liên kết và mã QR.
settings-section-reading = Đọc
settings-speed = Tốc độ đọc — { $value } ký tự mỗi giây
settings-font-size = Cỡ chữ — { $value } px
settings-caesura = Khoảng dừng mặc định cho " -- " — { $value } giây
settings-countdown = Đếm ngược trước khi bắt đầu — { $value } giây
settings-section-appearance = Giao diện
settings-font-family = Kiểu chữ
settings-font-system = Của hệ thống
settings-font-sans = Không chân
settings-font-serif = Có chân
settings-font-mono = Đều nét
settings-font-rounded = Bo tròn
settings-font-slab = Chân khối
settings-font-weight = Độ đậm
settings-text-color = Màu chữ
settings-line-height = Giãn dòng — { $value }
settings-margins = Lề hai bên — { $value } %
settings-guide = Vạch đọc — { $value } % từ trên xuống
settings-section-projector = Màn hình chiếu
settings-mirror = Lật gương hình chiếu (dùng cho kính tách tia)
settings-section-mirror = Phản chiếu vào mạng của tôi
settings-lan-enabled = Phản chiếu kịch bản tới các thiết bị trong mạng của tôi
settings-lan-all-interfaces = Cho phép thiết bị khác, không chỉ máy tính này
settings-lan-warning = Liên kết mang một khoá dùng một lần và không được mã hoá, nên chỉ dùng trên mạng bạn tin tưởng. Bản phản chiếu chỉ để xem, và kịch bản của bạn không bao giờ được tải lên đâu cả.
settings-lan-port = Cổng
settings-lan-open = Mở trong trình duyệt
settings-lan-open-hint = Quét mã, hoặc mở liên kết này trên bất kỳ thiết bị nào cùng mạng.
settings-lan-failed = Không khởi động được bản phản chiếu: { $error }
mirror-qr-aria = Mã QR của liên kết phản chiếu
settings-cancel = Hủy
settings-apply = Áp dụng

## Onboarding tour (FT-50)
tour-step = { $n } trên { $total }
tour-skip = Bỏ qua
tour-back = Quay lại
tour-next = Tiếp
tour-done = Bắt đầu viết
tour-welcome-title = Chào mừng đến với Freally Teleprompt
tour-welcome-body = Một máy nhắc chữ chạy hoàn toàn trên máy của bạn. Không tài khoản, không đám mây, không AI, không phải trả phí hằng tháng. Việc này mất khoảng một phút — bấm Bỏ qua bất cứ lúc nào, và bạn có thể xem lại từ phần cài đặt.
tour-write-title = Viết kịch bản của bạn
tour-write-body = Gõ hoặc dán ở bên trái. Mở Kịch bản để giữ nhiều hơn một bản; mọi thứ được lưu ngay khi bạn viết. Hai dấu gạch ngang đánh dấu một quãng nghỉ bạn muốn giữ, còn các gợi ý mờ phía trước con trỏ sẽ hoàn tất những từ dài giúp bạn.
tour-read-title = Đặt nhịp của bạn
tour-read-body = Tốc độ là một nhịp đọc thật — số ký tự mỗi giây — hoặc chuyển sang BPM nếu bạn rap hay hát theo nhịp. Phát, tạm dừng và tua lại nằm ngay dưới trình soạn thảo, hoặc bấm vào bất kỳ từ nào trong khung xem trước để bắt đầu từ đó. Từ đang sáng luôn nằm trên vạch đọc.
tour-show-title = Cho người đọc xem
tour-show-body = Máy chiếu đưa kịch bản sang màn hình thứ hai, lật ngược cho kính bán mạ nếu bạn đọc xuyên qua nó, hoặc chiếu sang một chiếc điện thoại trong mạng của bạn. Mọi thứ còn lại — phông chữ, màu, lề, ngôn ngữ, chủ đề — nằm sau biểu tượng bánh răng trên thanh tiêu đề.
settings-tour-section = Bắt đầu
settings-tour-replay = Xem lại phần giới thiệu
settings-tour-replay-note = Chạy lại phần giới thiệu bốn bước về trình soạn thảo, các nút chỉnh nhịp và máy chiếu. Cài đặt sẽ đóng trước để bạn thấy được những gì nó nói tới.

## First-run agreement
eula-title = Thỏa thuận Cấp phép Người dùng cuối
eula-version = Phiên bản { $version }
eula-intro = Vui lòng đọc thỏa thuận này. Bạn phải chấp nhận trước khi dùng Freally Teleprompt.
eula-scroll-hint = Cuộn tới cuối để tiếp tục.
eula-thanks = Cảm ơn bạn đã đọc.
eula-agree = Tôi Đồng ý
eula-decline = Từ chối & Thoát

## Problem report
bug-title = Báo cáo sự cố
bug-intro = Không có gì được gửi tự động. Bạn chọn cách gửi, và có thể đọc trước toàn bộ nội dung ngay bên dưới.
bug-picture-ready = Ảnh của cửa sổ này đang ở trong bộ nhớ tạm của bạn. Khi issue hoặc email đã mở, nhấn Ctrl+V (Cmd+V trên Mac) trong nội dung để thêm vào.
bug-crash-attached = Lần trước Freally Teleprompt đã dừng đột ngột. Chi tiết được đính kèm bên dưới.
bug-what-happened = Chuyện gì đã xảy ra?
bug-what-happened-placeholder = Bạn đang làm gì khi sự cố xảy ra?
bug-preview-label = Chính xác những gì sẽ được gửi
bug-open-github = Mở issue GitHub
bug-compose-gmail = Soạn trong Gmail
bug-send-email = Gửi qua email
bug-copy = Sao chép báo cáo
bug-copied = Đã sao chép
bug-dismiss-crash = Bỏ qua sự cố
bug-close = Đóng

## Updates
updates-title = Đã có bản cập nhật
updates-available = Đã có Freally Teleprompt { $version }. Bạn đang dùng { $current }.
updates-notes-label = Có gì mới
updates-yes = Có, cập nhật ngay
updates-no = Không, để sau
updates-installing = Đang tải xuống và cài đặt…
updates-none = Bạn đang dùng phiên bản mới nhất.
updates-error = Không thể kiểm tra bản cập nhật.
updates-checking = Đang kiểm tra bản cập nhật…

## Startup
startup-failed = Không thể khởi động Freally Teleprompt.

## Voice control (FT-31)
settings-cat-voice = Giọng nói
settings-dictation-enabled = Viết kịch bản bằng giọng nói
settings-dictation-note = Nhấn nút ghi phía trên kịch bản và những gì bạn nói sẽ được viết vào đó. Việc nhận dạng diễn ra trên thiết bị này — không tài khoản, không mạng, và không có điều gì bạn nói được lưu vào tệp. Micrô chỉ mở trong lúc ghi. Nếu kịch bản đang được phản chiếu tới các thiết bị trong mạng của bạn, những từ đọc chính tả sẽ đến đó ngay khi được viết ra — giống như mọi thứ bạn gõ.
settings-dictation-unavailable-model = Chưa cài mô hình giọng nói nên không thể đọc chính tả.
settings-dictation-unavailable-build = Bản dựng này không hỗ trợ đọc chính tả.

## Musical time (FT-N03 / FT-N04)
tempo-bar-beat = Ô nhịp { $bar } · { $beat }
tempo-count-in = Đếm vào { $count }

## Rehearsal and pace (FT-N01 / FT-N05)
editor-rehearse = Tập dượt và đo thời gian đọc của tôi
pace-behind = Chậm { $time }
pace-ahead = Sớm { $time }
rehearsal-title = Báo cáo tập dượt
rehearsal-empty = Chưa đo được gì. Hãy bật mục này, chạy hết kịch bản, rồi tắt đi.
rehearsal-col-section = Đoạn
rehearsal-col-planned = Dự kiến
rehearsal-col-actual = Thực tế
rehearsal-col-delta = Chênh lệch
rehearsal-unfinished = chưa xong
rehearsal-suggest = Bạn đã đọc với khoảng { $to } ký tự mỗi giây, không phải { $from }.
rehearsal-suggest-apply = Dùng tốc độ đó
rehearsal-close = Đóng

## Timing, calibration and skipped words (FT-N02 / FT-M02)
settings-cat-timing = Định thời
settings-tempo-section = Nhịp độ
settings-metronome = Phát tiếng gõ theo nhịp độ hiện tại
settings-metronome-note = Một tiếng tách nhẹ trên mỗi phách khi kịch bản cuộn, nhấn vào phách đầu ô nhịp. Đếm ngược khi bắt đầu trở thành phần đếm vào. Ứng dụng tự tạo âm thanh — không tải về thứ gì.
settings-beats-per-bar = Số phách mỗi ô nhịp
settings-calibration-section = Nhịp độ của riêng bạn
settings-chars-per-beat = { $value } ký tự mỗi phách
settings-chars-per-beat-note = Một nhịp độ trở thành tốc độ đọc nhờ một con số duy nhất: bạn đi qua bao nhiêu ký tự trong một phách. Hãy gõ theo nhịp độ bạn trình diễn, con số sẽ được đo từ tốc độ đọc của bạn thay vì phỏng đoán.
settings-tap-tempo = Gõ
settings-tap-hint = Gõ từ ba lần trở lên
settings-tap-bpm = Đã gõ: { $bpm } BPM
settings-tap-apply = Dùng nhịp độ này
settings-tap-reset = Trở về mặc định
settings-skip-section = Những từ bạn không trình diễn
settings-skip-words = Từ cần bỏ qua
settings-skip-words-note = Mỗi dòng một từ. Một dòng chỉ gồm đúng một trong số đó — Điệp khúc, Lời 1, Đoạn nối — hoàn toàn không tốn thời gian, nên lời hát vẫn rơi đúng ô nhịp bạn đã viết. Chính từ đó nằm giữa một dòng thật thì chỉ bỏ qua bản thân nó. Chúng vẫn hiện mờ trên màn hình, và phần đọc to không bao giờ đọc chúng.
settings-skip-words-placeholder = Mỗi dòng một từ

## Document import (FT-M01)
import-title = Nhập một tài liệu
import-choose = Chọn một tài liệu...
import-hint = Word, RTF, PDF, văn bản thuần hoặc Markdown.
import-filter = Tài liệu
import-reading = Đang đọc tài liệu...
import-format-txt = văn bản thuần
import-format-markdown = Markdown
import-format-docx = tài liệu Word
import-format-rtf = RTF
import-format-pdf = PDF
import-summary = Đã đọc { $format }: { $chars } ký tự trong { $paragraphs } đoạn.
import-flattened = Chữ đậm, nghiêng, phông chữ và màu sắc đã được rút gọn thành văn bản thuần.
import-truncated = Tài liệu dài hơn mức một kịch bản cho phép và đã bị cắt bớt.
import-nothing-dropped = Không có gì khác bị bỏ lại.
import-not-itemised = Không thể liệt kê nội dung của một tệp PDF - hãy đối chiếu văn bản với bản gốc.
import-drop-encoding = Tệp không được lưu ở dạng Unicode; nó được đọc như văn bản Tây Âu.
import-drop-images = Hình ảnh bị bỏ qua: { $count }
import-drop-footnotes = Chú thích cuối trang bị bỏ qua: { $count }
import-drop-comments = Nhận xét bị bỏ qua: { $count }
import-drop-headersFooters = Đầu trang và chân trang bị bỏ qua: { $count }
import-drop-linkTargets = Địa chỉ liên kết bị bỏ qua (phần chữ vẫn còn): { $count }
import-drop-objects = Đối tượng nhúng bị bỏ qua: { $count }
import-preview = Văn bản nhắc lời
import-name = Lưu thành
import-confirm = Nhập
import-cancel = Hủy

## Find and replace (FT-M07)
find-title = Tìm và thay thế
find-what = Tìm
find-with = Thay bằng
find-case = Phân biệt hoa thường
find-whole-word = Chỉ nguyên từ
find-count = { $at } trên { $total }
find-none = Không có kết quả
find-replaced = Đã thay { $count }
find-previous = Trước
find-next = Tiếp
find-replace = Thay thế
find-replace-all = Thay tất cả
find-close = Đóng

## Phím tắt, bàn đạp chân và phím tắt toàn hệ thống (FT-M04 / FT-M13 / FT-M16)
shortcuts-title = Phím tắt và bàn đạp
shortcuts-intro = Bấm vào một gán phím để thay đổi, rồi nhấn phím, nút điều khiển từ xa hoặc bàn đạp bạn muốn. Phím tắt «Trong ứng dụng» hoạt động khi Freally Teleprompt đang ở phía trước; loại «Mọi nơi» hoạt động dù bạn đang ở đâu.
shortcuts-search = Tìm lệnh và phím
shortcuts-command = Lệnh
shortcuts-in-app = Trong ứng dụng
shortcuts-global = Mọi nơi
shortcuts-window-only = Chỉ trong ứng dụng
shortcuts-no-matches = Không có lệnh nào khớp.
shortcuts-listening = Nhấn một phím cho { $command }, hoặc Esc để hủy
shortcuts-listening-short = Nhấn một phím…
shortcuts-rebind = Đổi gán phím cho { $command }
shortcuts-clear = Xóa gán phím cho { $command }
shortcuts-conflict = Cũng được gán cho { $others }
shortcuts-not-registered = Một chương trình khác đang dùng phím này ({ $reason })
shortcuts-wayland = Wayland không cho phép ứng dụng giữ phím ở mức toàn hệ thống, nên các gán phím «Mọi nơi» có thể không hoạt động trong phiên này.
shortcuts-reset = Khôi phục mặc định
shortcuts-cancel = Hủy
shortcuts-apply = Áp dụng
cmd-play-pause = Phát / tạm dừng
cmd-stop = Dừng
cmd-top = Về đầu
cmd-faster = Nhanh hơn
cmd-slower = Chậm hơn
cmd-step-back = Lùi một bước
cmd-step-forward = Tiến một bước
cmd-next-marker = Phần tiếp theo
cmd-prev-marker = Phần trước
cmd-find = Tìm và thay thế

## Section markers (FT-M05)
marker-list = Nhảy đến một phần
marker-previous = Phần trước
marker-next = Phần tiếp theo
marker-none-yet = Trước dấu mốc đầu tiên

## Script statistics (FT-M03)
stats-counts = { $words } từ, { $chars } ký tự
stats-long-line = Dòng { $line } rất dài ({ $chars } ký tự)

# Settings ▸ Accessibility (2026-12-05)
settings-cat-accessibility = Trợ năng
settings-color-vision = Thị giác màu
settings-color-vision-none = Tiêu chuẩn
settings-color-vision-red-green = Đỏ-lục
settings-color-vision-blue-yellow = Lam-vàng
settings-color-vision-mono = Đơn sắc
settings-contrast = Độ tương phản
settings-contrast-system = Theo hệ thống
settings-contrast-normal = Bình thường
settings-contrast-high = Cao
settings-motion = Chuyển động
settings-motion-system = Theo hệ thống
settings-motion-on = Giảm
settings-motion-off = Đầy đủ
settings-text-size = Cỡ chữ — { $value } %
settings-accessibility-hint = Các màu mang ý nghĩa được tô lại theo chế độ bạn chọn; mỗi ý nghĩa còn có một từ hoặc một dấu hiệu.
