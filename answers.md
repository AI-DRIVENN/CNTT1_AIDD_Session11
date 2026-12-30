# Báo cáo bài tập ex06 — Hủy được cả cuộc họp đã diễn ra

## 1. Quy tắc nghiệp vụ (`docs/criteria.md`)

Chỉ hủy được lịch chưa bắt đầu (so theo giờ địa phương của máy chạy máy chủ):

1. Hủy lịch trong tương lai thì được.
2. Hủy lịch đã bắt đầu hoặc đã qua thì bị từ chối (`409`), lịch vẫn `"Đã đặt"` (`booked`).
3. `"Hủy các buổi còn lại"` (`scope: 'following'`) chỉ hủy những buổi chưa bắt đầu.

## 2. Bước Đỏ (Red)

- Tệp test mới: `tests/cancel-rules.test.js`
- Commit bản gốc (trước khi giao việc): `7f2c7c3` (`chore: baseline ex06 app before TDD`)
- Commit riêng tệp test ở bước Đỏ: `d24a57e` (`test(red): add tests for cancelling only unstarted bookings`)
- Bằng chứng:
  - `evidence/00-baseline-test.txt` (8 tests, 8 pass, 0 fail)
  - `evidence/01-red-test.txt` (12 tests, 9 pass, 3 fail)
  - `evidence/01-red-git-status.txt` (`tests/cancel-rules.test.js` nằm ở mục `Untracked files`)

### Đọc dòng lỗi từng test ở bước Đỏ

| Test | Kết quả | Dòng lỗi chính | Giải thích |
|---|---|---|---|
| `TC1: hủy lịch trong tương lai thì được` | Pass ngay | *(không lỗi)* | Mã nguồn ban đầu cho phép hủy mọi lịch đang ở trạng thái `booked`, kể cả tương lai lẫn quá khứ, nên hành vi hủy lịch ngày mai vốn đã trả `200` và đổi sang `cancelled`. |
| `TC2a: hủy lịch đã qua (ngày hôm qua) thì bị từ chối 409, lịch vẫn đã đặt` | Fail | `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: 200 !== 409` | Máy chủ chưa kiểm tra thời gian bắt đầu nên vẫn hủy lịch ngày hôm qua và trả `200` thay vì `409`. |
| `TC2b: hủy lịch hôm nay đã bắt đầu thì bị từ chối 409, lịch vẫn đã đặt` | Fail | `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: 200 !== 409` | Máy chủ chưa so sánh ngày + giờ bắt đầu với giờ hiện tại của máy chủ nên vẫn hủy lịch hôm nay đã bắt đầu và trả `200`. |
| `TC3: hủy các buổi còn lại chỉ hủy những buổi chưa bắt đầu` | Fail | `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:` `actual: [ 7, 8, 9 ]`, `expected: [ 9 ]` | Nhánh `scope === 'following'` hủy toàn bộ buổi có `date >= existing.date` mà không lọc theo thời gian bắt đầu, nên hủy cả buổi quá khứ (id `7`) và buổi hôm nay đã bắt đầu (id `8`). |

## 3. Bước Xanh (Green)

- Không sửa bất kỳ tệp nào trong `tests/` (`git diff -- tests` rỗng).
- Chỉ sửa `server/index.js`: kiểm tra giờ bắt đầu so với `Date.now()` theo giờ địa phương máy chủ; trả `409` khi hủy đơn lẻ lịch đã bắt đầu/đã qua; lọc chỉ giữ buổi chưa bắt đầu khi `scope === 'following'`.
- `git diff --stat`: `server/index.js | 28 ++++++++++++++++++++--------` (`1 file changed, 20 insertions(+), 8 deletions(-)`)
- Kết quả `npm test`: `12 tests, 12 pass, 0 fail` (lưu tại `evidence/02-green-test.txt` và `evidence/02-green-diff-stat.txt`).
- Commit bước Xanh: `ec0758b` (`feat(green): reject cancelling started or past bookings`).

## 4. Bước Dọn (Refactor)

- Tách hàm `isBookingUnstarted(date, startTime, now = Date.now())` lên đầu `server/index.js` để tái sử dụng rõ ràng ở cả nhánh hủy đơn lẻ và nhánh `following`.
- Bọc vòng lặp `UPDATE` khi hủy hàng loạt (`scope === 'following'`) trong `BEGIN`/`COMMIT`/`ROLLBACK`, thống nhất với cách làm giao dịch của `POST /api/bookings`.
- Không thay đổi hành vi, không sửa tệp test (`git diff -- tests` rỗng).
- `git diff --stat`: `server/index.js | 27 +++++++++++++++++----------` (`1 file changed, 17 insertions(+), 10 deletions(-)`)
- Kết quả `npm test`: `12 tests, 12 pass, 0 fail` (lưu tại `evidence/03-refactor-test.txt`).
- Commit bước Dọn: `e07b1aa` (`refactor: extract isBookingUnstarted helper and wrap bulk cancel in transaction`).

## 5. Tổng hợp các mốc commit

| Mốc | Commit | Tests | Pass | Fail | Tệp thay đổi |
|---|---|---:|---:|---:|---|
| Bản gốc (baseline) | `7f2c7c3` | 8 | 8 | 0 | Khởi tạo dự án `ex06/app` |
| Đỏ (Red) | `d24a57e` | 12 | 9 | 3 | `tests/cancel-rules.test.js` |
| Xanh (Green) | `ec0758b` | 12 | 12 | 0 | `server/index.js` (+20 / -8) |
| Dọn (Refactor) | `e07b1aa` | 12 | 12 | 0 | `server/index.js` (+17 / -10) |

## 6. Kiểm tra trên web và ảnh chụp màn hình

Thời điểm kiểm tra theo đồng hồ máy chủ: `30/12/2026` (`14:54 GMT+7`).

| Kịch bản trên web (`http://localhost:5190`) | Thao tác | Kết quả mong đợi | Kết quả thực tế | Ảnh chụp |
|---|---|---|---|---|
| Trước khi hủy | Đặt `Họp hôm qua (kiểm tra hủy)` (`29/12/2026`, `09:00–10:00`) và `Họp ngày mai (kiểm tra hủy)` (`31/12/2026`, `09:00–10:00`), mở `Lịch của tôi` | Cả hai hiện trạng thái `Đã đặt` | Cả hai hiện trạng thái `Đã đặt` | `evidence/web-01-before-cancel.png` |
| Hủy lịch ngày hôm qua (`29/12/2026`) | Bấm `Hủy lịch` → `Xác nhận hủy` | Bị từ chối (`409`), hiện thông báo lỗi, lịch vẫn `Đã đặt` | Máy chủ trả `409` với thông báo `Không thể hủy lịch đã bắt đầu hoặc đã qua`. **Lưu ý UX:** hộp thoại xác nhận trong `src/MyBookingsView.jsx` không tự đóng khi lỗi nên dòng lỗi đỏ hiện phía sau nền mờ; đóng bằng `Quay lại` thì thấy rõ thông báo lỗi và lịch vẫn `Đã đặt`. | `evidence/web-02-cancel-yesterday-modal-409.png`, `evidence/web-03-cancel-yesterday-error-banner.png` |
| Hủy lịch ngày mai (`31/12/2026`) | Bấm `Hủy lịch` → `Xác nhận hủy` | Thành công, đổi trạng thái thành `Đã hủy` | Hộp thoại đóng, thẻ chuyển sang `Đã hủy` và ẩn nút `Hủy lịch`; lịch hôm qua vẫn `Đã đặt` | `evidence/web-04-after-cancel-tomorrow.png` |
| Tải lại trang | Reload `http://localhost:5190` và mở lại `Lịch của tôi` | Dữ liệu giữ nguyên từ CSDL | `Họp hôm qua` vẫn `Đã đặt`, `Họp ngày mai` vẫn `Đã hủy` | `evidence/web-05-after-reload.png` |
