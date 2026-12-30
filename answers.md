# Báo cáo bài tập ex09 — Dọn máy chủ mà không đổi hành vi

## 1. Các hành vi API chưa được bộ test gốc canh

Trong bản gốc `ex09/app` (`tests/booking-basics.test.js`, 9 test):

| Đường API | Hành vi chưa được canh | Đã bổ sung test? |
|---|---|---|
| `GET /api/rooms` | Không có `?date` trả danh sách phòng không có `bookedSlots` | Chưa |
| `GET /api/rooms?date=...` | Chỉ trả khung giờ `status = 'booked'`, loại lịch `cancelled` và cho phép đặt lại khung giờ đó | **Có** (TC5) |
| `GET /api/bookings?owner=...` | Lọc đúng theo `owner` và JOIN trả đủ `roomName`, `status`, `seriesId` | **Có** (TC1) |
| `POST /api/bookings` | Thiếu trường bắt buộc / sai định dạng `date` (`YYYY-MM-DD`) → `400` | Chưa |
| `POST /api/bookings` | `repeatWeekly: true` với `weeks` ngoài khoảng `2–12` → `400` đúng thông báo lỗi | **Có** (TC3) |
| `POST /api/bookings` | `repeatWeekly: true` khi tất cả các tuần đều trùng → `409` | Chưa |
| `POST /api/bookings` | `repeatWeekly: true`, trùng một phần và `skipConflicts: true` → `201`, chỉ tạo tuần trống | **Có** (TC2) |
| `PATCH\|POST /api/bookings/:id/cancel` | `scope: 'following'` giữ nguyên buổi trước đó và chỉ hủy từ buổi được chọn về sau | **Có** (TC4) |
| `PATCH\|POST /api/bookings/:id/cancel` | `scope: 'following'` khi toàn bộ buổi ứng viên đã qua/đã bắt đầu → `409` | Chưa |
| `PATCH\|POST /api/bookings/:id/cancel` | Gọi bằng phương thức `POST`, body rỗng (mặc định `single`), hủy lại lịch tương lai đã `cancelled` (`cancelledIds: []`) | Chưa |
| `GET /api/unknown` | Đường API không tồn tại → `404` | Chưa |

### Kiểm chứng lỗ hổng trước khi viết test

- Chỗ làm hỏng thử: trong `server/index.js`, đổi `WHERE b.owner = ? ORDER BY` thành `WHERE 1=1 OR b.owner = ? ORDER BY` (phá lọc `owner`).
- Kết quả `npm test`: vẫn **xanh** (`9 tests, 9 pass, 0 fail`) — lưu tại `evidence/01-uncovered-mutation-still-green.txt`.
- Đã hoàn tác `server/index.js` ngay sau khi kiểm.

## 2. Viết test giữ hành vi (characterization tests) và kiểm từng chỗ bằng làm hỏng

Tệp test mới: `tests/bookings-characterization.test.js` (5 test, xanh ngay `14/14` ở `evidence/02-char-tests-green.txt`, commit riêng `147227c` trước khi tách tệp).

| Mã | Chỗ làm hỏng tạm trong `server/index.js` | Kết quả `npm test` | Test bị đỏ |
|---|---|---|---|
| M1 | Bỏ lọc `owner` (`WHERE 1=1 OR b.owner = ?`) | `14 tests, 13 pass, 1 fail` | `GET /api/bookings?owner=... chỉ trả lịch của đúng người đặt` |
| M2 | Phớt lờ `skipConflicts` (`if (conflictDates.length > 0)`) | `14 tests, 13 pass, 1 fail` | `POST /api/bookings lặp tuần có skipConflicts=true chỉ tạo các tuần trống` |
| M3 | Cho phép `weeks = 1` (`weeks < 1 \|\| weeks > 12`) | `14 tests, 13 pass, 1 fail` | `POST /api/bookings lặp tuần với số tuần ngoài khoảng 2–12 bị từ chối 400` |
| M4 | `scope=following` hủy cả buổi trước đó (`(? IS NOT NULL)`) | `14 tests, 13 pass, 1 fail` | `PATCH /api/bookings/:id/cancel với scope=following giữ nguyên buổi trước và hủy buổi từ đó về sau` |
| M5 | `GET /api/rooms?date=...` tính cả lịch `cancelled` | `14 tests, 13 pass, 1 fail` | `GET /api/rooms?date=... loại bỏ khung giờ đã hủy và cho đặt lại` |

Chi tiết đầu ra lưu tại `evidence/03-mutations-red.txt`.

## 3. Tách `server/bookings.js` mà không sửa test

- Tạo mới `server/bookings.js` chứa: `getCurrentLocalDateTime`, `isBookingNotStarted`, `listBookings`, `createBooking`, `cancelBooking`, `handleBookingsRoute`.
- Thu gọn `server/index.js` (`1 file changed, 3 insertions(+), 158 deletions(-)`) chỉ còn định tuyến health, rooms, ủy quyền `/api/bookings` sang `handleBookingsRoute`, và phục vụ frontend tĩnh.
- Không sửa bất kỳ tệp test nào: `git diff --stat -- tests` hoàn toàn **trống**.
- Chạy lại `npm test`: `14 tests, 14 pass, 0 fail` (`evidence/04-after-refactor-test.txt`).
- `git status`: lưu tại `evidence/04-after-refactor-git-status.txt`.
- Commit tách tệp: `9b643dc` (`refactor: extract booking API handlers into server/bookings.js`).

## 4. Tổng hợp các mốc commit

| Mốc | Commit | Tests | Pass | Fail | Ghi chú |
|---|---|---:|---:|---:|---|
| Bản gốc | `894e0e4` | 9 | 9 | 0 | `chore: baseline ex09 app before characterization tests and refactor` |
| Thêm test giữ hành vi | `147227c` | 14 | 14 | 0 | `tests/bookings-characterization.test.js` |
| Tách `server/bookings.js` | `9b643dc` | 14 | 14 | 0 | `server/bookings.js` (+188), `server/index.js` (+3 / -158), `tests/` không đổi |

## 5. Kiểm tra 3 màn hình trên web (`http://localhost:5190`)

| Màn hình | Nội dung kiểm tra | Ảnh chụp |
|---|---|---|
| `Đặt phòng` | Hiển thị biểu mẫu chọn phòng, nội dung, ngày (`16/12/2026`), giờ bắt đầu/kết thúc, tùy chọn lặp hằng tuần, nút `Đặt phòng` | `evidence/web-01-dat-phong.png` |
| `Phòng họp` | Ngày `14/12/2026`: `Phòng Sen` (`09:00–10:00 đã đặt`), `Phòng Trúc` (`13:30–14:30 đã đặt`), `Phòng Mai` (`Còn trống cả ngày`) | `evidence/web-02-phong-hop.png` |
| `Lịch của tôi` | Hiển thị đúng 2 lịch của `Nam`: `Họp nhóm tuần` (`14/12/2026 · 09:00–10:00`, `Đã đặt`), `Demo cho khách` (`15/12/2026 · 14:00–15:30`, `Đã đặt`) | `evidence/web-03-lich-cua-toi.png` |
