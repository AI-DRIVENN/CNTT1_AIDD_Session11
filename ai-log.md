# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | `Đề bài / Yêu cầu [Nâng cao] Dọn máy chủ mà không đổi hành vi ... Giao agent liệt kê hành vi của các đường API mà bộ test chưa canh. Kiểm lại một chỗ bằng cách làm hỏng và thấy test vẫn xanh. Giao viết thêm test cho ít nhất ba hành vi đó, trước khi tách. Chúng xanh ngay, nên làm hỏng từng chỗ để thấy đỏ. Commit. Giao tách tệp, rồi dừng. Chạy npm test, xem git status và git diff --stat -- tests (phải trống). Mở web đi qua ba màn hình, chụp ảnh. Commit. ... vẫn là repo cũ nhưng tạo nhánh Ex09 r đẩy lên đó` | Khởi tạo Git nhánh `Ex09`, commit baseline `894e0e4`. Liệt kê 11 nhóm hành vi chưa canh, thử phá lọc `owner` (9/9 vẫn xanh). Viết 5 test giữ hành vi trong `tests/bookings-characterization.test.js` (14/14 xanh ngay), chạy 5 phép làm hỏng từng chỗ (mỗi phép đều 13 pass / 1 fail đúng test), commit riêng `147227c`. Tách logic lịch đặt ra `server/bookings.js`, rút gọn `server/index.js` (`+3 / -158`), giữ nguyên `tests/`, chạy 14/14 xanh, commit `9b643dc`. Mở web chụp cả 3 màn hình vào `evidence/`. | Kiểm `evidence/01..04-*.txt`, kiểm `git diff --stat -- tests` (trống), mở trực tiếp 3 ảnh `evidence/web-01..03-*.png`, hoàn thiện `answers.md`, `ai-log.md` và đẩy lên nhánh `Ex09`. |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Trước khi làm | `npm test` | `tests 9, pass 9, fail 0` | *(không lỗi)* | `894e0e4` |
| Làm hỏng chỗ chưa canh (`owner`) | `npm test` | `tests 9, pass 9, fail 0` | *(không báo lỗi dù đã hỏng lọc `owner`)* | *(tạm thời, đã hoàn tác)* |
| Sau khi thêm test giữ hành vi | `npm test` | `tests 14, pass 14, fail 0` | *(không lỗi)* | `147227c` |
| Sau khi tách `server/bookings.js` | `npm test` | `tests 14, pass 14, fail 0` | *(không lỗi; `git diff --stat -- tests` trống)* | `9b643dc` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| Trước khi viết test: `WHERE b.owner = ?` → `WHERE 1=1 OR b.owner = ?` | **Xanh** (`9/9 pass`) | Xác nhận lỗ hổng test, viết `tests/bookings-characterization.test.js` |
| M1: `WHERE b.owner = ?` → `WHERE 1=1 OR b.owner = ?` | **Đỏ** (`13 pass, 1 fail`) | Hoàn tác; test lọc `owner` đã canh đúng |
| M2: `if (conflictDates.length > 0 && !skipConflicts)` → bỏ `!skipConflicts` | **Đỏ** (`13 pass, 1 fail`) | Hoàn tác; test `skipConflicts=true` đã canh đúng |
| M3: `weeks < 2 \|\| weeks > 12` → `weeks < 1 \|\| weeks > 12` | **Đỏ** (`13 pass, 1 fail`) | Hoàn tác; test giới hạn tuần `2–12` đã canh đúng |
| M4: `scope=following` bỏ điều kiện `date >= ?` | **Đỏ** (`13 pass, 1 fail`) | Hoàn tác; test hủy từ buổi được chọn về sau đã canh đúng |
| M5: `GET /api/rooms?date=...` bỏ `AND status = 'booked'` | **Đỏ** (`13 pass, 1 fail`) | Hoàn tác; test giải phóng khung giờ sau hủy đã canh đúng |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- Lệch gì: Không phát hiện lỗi lệch hành vi trong quá trình tách `server/bookings.js` (14/14 test pass, 3 màn hình web hiển thị đúng dữ liệu gốc, `git diff --stat -- tests` trống). Tuy nhiên `npm install` trên Node 24/npm 11 đã tự thêm `"engines"` và `"peer": true` vào `package-lock.json`.
- Phát hiện bằng cách nào: Kiểm tra `git diff package-lock.json` và đối chiếu `git diff --stat` sau khi cài dependencies để chụp màn hình web.
- Đã xử lý và kiểm lại ra sao: Chạy `git checkout -- package-lock.json` để giữ sạch lịch sử thay đổi đúng phạm vi bài tập. Đã kiểm tra thêm 3 ảnh màn hình web và lưu toàn bộ log test vào `evidence/`.

## 5. Giải thích bằng lời của mình

- **Test nào canh quy tắc, nó gửi gì và mong gì?**
  - `GET /api/bookings?owner=An`: đặt lịch cho `An` và `Bình`, gọi `GET /api/bookings?owner=An`, mong chỉ nhận đúng 1 lịch của `An` kèm `roomName: 'Phòng Sen'`.
  - `skipConflicts=true`: đặt sẵn lịch chặn ở tuần 2, đặt chuỗi 3 tuần kèm `skipConflicts: true`, mong nhận `201`, `createdCount: 2`, `dates` chỉ gồm tuần 1 và tuần 3.
  - Giới hạn `weeks`: gửi `repeatWeekly: true` với `weeks: 1` và `weeks: 13`, mong nhận `400` kèm thông báo `'Số tuần lặp phải là số nguyên từ 2 đến 12'`.
  - `scope=following`: tạo chuỗi 3 tuần trong tương lai, hủy từ buổi thứ 2 với `scope: 'following'`, mong buổi 1 vẫn `booked`, buổi 2 và 3 chuyển `cancelled`, `cancelledIds` đúng thứ tự.
  - `GET /api/rooms?date=...`: đặt rồi hủy lịch ở `Phòng Sen`, kiểm `bookedSlots` trước hủy có khung `09:00–10:00`, sau hủy rỗng `[]`, và đặt lại cùng khung giờ nhận `201`.
- **Bộ test còn chưa canh điều gì?**
  - Chưa canh trường hợp `POST /api/bookings` thiếu trường bắt buộc/sai định dạng ngày (`400`), trường hợp tất cả các tuần đều trùng (`409`), gọi hủy bằng `POST` với body rỗng, và hủy chuỗi `following` mà mọi buổi ứng viên đều đã qua (`409`), cũng như route `/api/...` không tồn tại (`404`).
