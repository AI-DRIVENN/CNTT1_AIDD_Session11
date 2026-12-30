import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

test('GET /api/bookings?owner=... chỉ trả lịch của đúng người đặt', async () => {
  await app.book({date: '2099-07-01', owner: 'An', title: 'Lịch của An'});
  await app.book({date: '2099-07-01', roomId: 2, owner: 'Bình', title: 'Lịch của Bình'});

  const response = await app.api('/api/bookings?owner=An');
  assert.equal(response.status, 200);
  assert.equal(response.body.length, 1);
  assert.equal(response.body[0].owner, 'An');
  assert.equal(response.body[0].title, 'Lịch của An');
  assert.equal(response.body[0].roomName, 'Phòng Sen');
});

test('POST /api/bookings lặp tuần có skipConflicts=true chỉ tạo các tuần trống', async () => {
  assert.equal((await app.book({date: '2099-08-10', roomId: 2, title: 'Chặn tuần 2'})).status, 201);

  const response = await app.book({
    date: '2099-08-03',
    roomId: 2,
    title: 'Chuỗi bỏ tuần trùng',
    repeatWeekly: true,
    weeks: 3,
    skipConflicts: true,
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.createdCount, 2);
  assert.equal(typeof response.body.seriesId, 'string');
  assert.deepEqual(response.body.dates, ['2099-08-03', '2099-08-17']);

  const saved = (await app.listBookings()).filter((item) => item.title === 'Chuỗi bỏ tuần trùng');
  assert.equal(saved.length, 2);
});

test('POST /api/bookings lặp tuần với số tuần ngoài khoảng 2–12 bị từ chối 400', async () => {
  const tooFew = await app.book({date: '2099-09-01', repeatWeekly: true, weeks: 1});
  assert.equal(tooFew.status, 400);
  assert.equal(tooFew.body.error, 'Số tuần lặp phải là số nguyên từ 2 đến 12');

  const tooMany = await app.book({date: '2099-09-01', repeatWeekly: true, weeks: 13});
  assert.equal(tooMany.status, 400);
  assert.equal(tooMany.body.error, 'Số tuần lặp phải là số nguyên từ 2 đến 12');
});

test('PATCH /api/bookings/:id/cancel với scope=following giữ nguyên buổi trước và hủy buổi từ đó về sau', async () => {
  const created = await app.book({
    date: '2099-10-05',
    roomId: 3,
    title: 'Chuỗi hủy sau',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(created.status, 201);

  const series = (await app.listBookings()).filter((item) => item.title === 'Chuỗi hủy sau');
  assert.equal(series.length, 3);
  const [first, second, third] = series;

  const response = await app.api(`/api/bookings/${second.id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(response.status, 200);
  assert.equal(response.body.status, 'cancelled');
  assert.deepEqual(response.body.cancelledIds, [second.id, third.id]);

  const afterList = (await app.listBookings()).filter((item) => item.title === 'Chuỗi hủy sau');
  assert.equal(afterList.find((item) => item.id === first.id).status, 'booked');
  assert.equal(afterList.find((item) => item.id === second.id).status, 'cancelled');
  assert.equal(afterList.find((item) => item.id === third.id).status, 'cancelled');
});

test('GET /api/rooms?date=... loại bỏ khung giờ đã hủy và cho đặt lại', async () => {
  const date = '2099-11-02';
  assert.equal((await app.book({roomId: 1, date, title: 'Đặt rồi hủy'})).status, 201);
  const target = (await app.listBookings()).find((item) => item.title === 'Đặt rồi hủy');

  const beforeCancel = await app.api(`/api/rooms?date=${date}`);
  assert.equal(beforeCancel.status, 200);
  const senBefore = beforeCancel.body.find((r) => r.id === 1);
  assert.deepEqual(senBefore.bookedSlots, [{startTime: '09:00', endTime: '10:00'}]);

  assert.equal((await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'})).status, 200);

  const afterCancel = await app.api(`/api/rooms?date=${date}`);
  const senAfter = afterCancel.body.find((r) => r.id === 1);
  assert.deepEqual(senAfter.bookedSlots, []);

  assert.equal((await app.book({roomId: 1, date, title: 'Đặt lại khung giờ'})).status, 201);
});
