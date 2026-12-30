# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | `Đề bài / Yêu cầu [Cơ bản] Hủy được cả cuộc họp đã diễn ra ... Đỏ: giao viết test cho ba tiêu chí rồi dừng, chưa sửa code. Đọc dòng lỗi từng test. Test nào qua ngay thì giải thích vì sao. Xem git status ... commit riêng tệp test để sau này so được. Xanh: giao viết code, không sửa tệp test. Tự chạy npm test, xem git diff --stat. Commit. Dọn: giao dọn phần vừa thêm, không đổi hành vi; chạy lại test. Đặt một lịch ngày hôm qua và một lịch ngày mai, bấm hủy cả hai trên web, chụp màn hình.` | Khởi tạo Git trên nhánh `Ex06`, commit baseline `7f2c7c3`, viết `tests/cancel-rules.test.js` cho 3 tiêu chí, chạy Red (9 pass, 3 fail), commit riêng tệp test `d24a57e`. Sau đó sửa `server/index.js` không chạm `tests/`, chạy Green (12 pass), commit `ec0758b`. Tiếp tục refactor tách `isBookingUnstarted` và thêm giao dịch `BEGIN/COMMIT/ROLLBACK`, chạy lại 12 pass, commit `e07b1aa`. | Kiểm `git status`, `git diff -- tests` (rỗng), `git diff --stat`, log kết quả test lưu vào `evidence/00..03-*.txt`. Xác nhận `TC1` pass ngay vì code cũ cho phép hủy mọi lịch `booked`. |
| 2 | `tiếp tục hoàn thành đi` | Cài dependencies (`npm install`), build frontend, chạy server (`5191`) và Vite (`5190`), kiểm tra trực tiếp trên web bằng headless Chrome (vì Chrome người dùng chưa bật remote debugging), đặt lịch ngày hôm qua (`29/12/2026`) và ngày mai (`31/12/2026`), bấm hủy cả hai, chụp 5 ảnh màn hình lưu vào `evidence/web-01..05-*.png`. Chạy thử làm hỏng (`return true;` trong `isBookingUnstarted`) rồi hoàn tác. Hoàn thiện `answers.md`, `ai-log.md` và đẩy lên nhánh `Ex06`. | Mở xem trực tiếp cả 5 ảnh chụp màn hình trong `evidence/`, kiểm chứng ngày hôm qua bị từ chối `409` vẫn `Đã đặt`, ngày mai chuyển `Đã hủy` và giữ nguyên sau reload. |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Trước khi làm | `npm test` | `tests 8, pass 8, fail 0` | *(không lỗi)* | `7f2c7c3` |
| Đỏ (nếu bài có) | `npm test` | `tests 12, pass 9, fail 3` | `TC2a`: `200 !== 409`; `TC2b`: `200 !== 409`; `TC3`: `actual: [ 7, 8, 9 ], expected: [ 9 ]` | `d24a57e` |
| Xanh | `npm test` | `tests 12, pass 12, fail 0` | *(không lỗi)* | `ec0758b` |
| Dọn (Refactor) | `npm test` | `tests 12, pass 12, fail 0` | *(không lỗi)* | `e07b1aa` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| Trong `server/index.js`, sửa tạm hàm `isBookingUnstarted` trả về `return true;` (bỏ kiểm tra giờ bắt đầu) rồi chạy `npm test` | Đỏ (`tests 12, pass 9, fail 3`: `TC2a`, `TC2b`, `TC3` đều fail) | Hoàn tác `server/index.js` về bản refactor đúng (`git diff --stat` không còn thay đổi ở `server/index.js`); kết quả lưu ở `evidence/04-mutation-test.txt`. |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- Lệch gì:
  1. Ở giao diện `src/MyBookingsView.jsx`, khi máy chủ trả `409` (`Không thể hủy lịch đã bắt đầu hoặc đã qua`), hàm `handleConfirmCancel` gọi `setError(err.message)` nhưng không đóng hộp thoại xác nhận (`setConfirmTarget(null)`), khiến thông báo lỗi màu đỏ hiển thị phía sau lớp nền mờ của modal (nhìn rõ trong `evidence/web-02-cancel-yesterday-modal-409.png`).
  2. Ở lần đầu chạy `browser` subagent, không kết nối được Chrome vì máy chưa bật remote debugging (`DevToolsActivePort` ENOENT).
  3. Trong bước Xanh ban đầu, vòng lặp `UPDATE` cho `scope === 'following'` chưa được bọc trong `BEGIN/COMMIT/ROLLBACK` (đã xử lý ở bước Dọn).
- Phát hiện bằng cách nào:
  1. Phát hiện khi kiểm tra trực tiếp luồng hủy lịch ngày hôm qua trên web và xem ảnh chụp `evidence/web-02-cancel-yesterday-modal-409.png`.
  2. Phát hiện từ lỗi trả về của `mcp_chrome_devtools_list_pages`.
  3. Phát hiện khi rà soát `server/index.js` đối chiếu với `POST /api/bookings`.
- Đã xử lý và kiểm lại ra sao:
  1. Giữ nguyên `src/MyBookingsView.jsx` trong phạm vi bài ex06 (trọng tâm quy tắc backend ở `server/index.js`), ghi nhận rõ để người dùng biết và chụp thêm `evidence/web-03-cancel-yesterday-error-banner.png` sau khi bấm `Quay lại`.
  2. Chuyển sang chạy Chrome headless với thư mục profile tạm qua CDP để hoàn tất thao tác trên `http://localhost:5190` và chụp 5 ảnh chứng cứ thực tế mà không đụng cấu hình Chrome cá nhân.
  3. Bọc `UPDATE` trong transaction ở commit `e07b1aa` và chạy lại toàn bộ 12 test pass.

## 5. Giải thích bằng lời của mình

- **Test nào canh quy tắc, nó gửi gì và mong gì?**
  - `TC1` (`tests/cancel-rules.test.js`): tạo lịch ngày mai (`+1 ngày`), gửi `PATCH /api/bookings/:id/cancel` với `{scope: 'single'}`, mong nhận `200` và trạng thái lịch đổi thành `cancelled`.
  - `TC2a`: tạo lịch ngày hôm qua (`-1 ngày`), gửi `PATCH /api/bookings/:id/cancel` với `{scope: 'single'}`, mong nhận `409` và trạng thái lịch vẫn là `booked`.
  - `TC2b`: tạo lịch ngày hôm nay bắt đầu ngay tại phút hiện tại (`currentSlotTimes()`), gửi `PATCH /api/bookings/:id/cancel` với `{scope: 'single'}`, mong nhận `409` và trạng thái lịch vẫn là `booked`.
  - `TC3`: tạo chuỗi lặp 3 tuần bắt đầu từ `-7 ngày` lúc `00:00–01:00` (gồm 1 buổi quá khứ, 1 buổi hôm nay đã bắt đầu, 1 buổi tuần sau), gửi `PATCH /api/bookings/:pastId/cancel` với `{scope: 'following'}`, mong nhận `200`, `cancelledIds` chỉ chứa id buổi tuần sau, hai buổi còn lại giữ `booked`.
- **Bộ test còn chưa canh điều gì?**
  - Chưa test biên sát giờ (ví dụ lịch bắt đầu đúng phút hiện tại vs sau 1 phút) với đồng hồ giả lập cố định (`mock`/inject clock), nên có thể bị ảnh hưởng nếu chạy đúng lúc chuyển sang ngày mới `23:59 -> 00:00`.
  - Chưa test trường hợp `scope === 'following'` khi **mọi** buổi trong chuỗi đều đã bắt đầu/đã qua (`cancelledIds` rỗng).
  - Chưa test trường hợp gọi hủy bằng `POST` (server hỗ trợ cả `PATCH` và `POST`).
  - Chưa test tự động giao diện frontend (`MyBookingsView.jsx`), nên lỗi hiển thị thông báo `409` phía sau modal chưa bị test tự động bắt.
