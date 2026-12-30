import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

const pad = (value) => String(value).padStart(2, '0');

const toLocalDate = (date) => (
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
);

const offsetLocalDate = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toLocalDate(d);
};

const currentSlotTimes = () => {
  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const startMinutes = minutes <= 23 * 60 + 29 ? minutes : 23 * 60;
  const endMinutes = Math.min(startMinutes + 30, 23 * 60 + 59);
  return {
    startTime: `${pad(Math.floor(startMinutes / 60))}:${pad(startMinutes % 60)}`,
    endTime: `${pad(Math.floor(endMinutes / 60))}:${pad(endMinutes % 60)}`,
  };
};

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

test('TC1: hủy lịch trong tương lai thì được', async () => {
  const date = offsetLocalDate(1);
  assert.equal((await app.book({roomId: 1, date, title: 'Họp ngày mai'})).status, 201);
  const target = (await app.listBookings()).find((item) => item.title === 'Họp ngày mai');

  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 200);

  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'cancelled');
});

test('TC2a: hủy lịch đã qua (ngày hôm qua) thì bị từ chối 409, lịch vẫn đã đặt', async () => {
  const date = offsetLocalDate(-1);
  assert.equal((await app.book({roomId: 1, date, title: 'Họp hôm qua'})).status, 201);
  const target = (await app.listBookings()).find((item) => item.title === 'Họp hôm qua');

  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 409);

  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'booked');
});

test('TC2b: hủy lịch hôm nay đã bắt đầu thì bị từ chối 409, lịch vẫn đã đặt', async () => {
  const date = offsetLocalDate(0);
  const {startTime, endTime} = currentSlotTimes();
  assert.equal((await app.book({roomId: 2, date, startTime, endTime, title: 'Họp đang diễn ra'})).status, 201);
  const target = (await app.listBookings()).find((item) => item.title === 'Họp đang diễn ra');

  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 409);

  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'booked');
});

test('TC3: hủy các buổi còn lại chỉ hủy những buổi chưa bắt đầu', async () => {
  const startDate = offsetLocalDate(-7);
  const today = offsetLocalDate(0);
  const nextWeek = offsetLocalDate(7);
  const created = await app.book({
    roomId: 3,
    date: startDate,
    startTime: '00:00',
    endTime: '01:00',
    title: 'Chuỗi định kỳ',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(created.status, 201);

  const series = (await app.listBookings()).filter((item) => item.title === 'Chuỗi định kỳ');
  assert.equal(series.length, 3);
  const [pastItem, todayItem, futureItem] = series;
  assert.equal(pastItem.date, startDate);
  assert.equal(todayItem.date, today);
  assert.equal(futureItem.date, nextWeek);

  const response = await app.api(`/api/bookings/${pastItem.id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(response.status, 200);
  assert.deepEqual(response.body.cancelledIds, [futureItem.id]);

  const afterList = (await app.listBookings()).filter((item) => item.title === 'Chuỗi định kỳ');
  assert.equal(afterList.find((item) => item.id === pastItem.id).status, 'booked');
  assert.equal(afterList.find((item) => item.id === todayItem.id).status, 'booked');
  assert.equal(afterList.find((item) => item.id === futureItem.id).status, 'cancelled');
});
