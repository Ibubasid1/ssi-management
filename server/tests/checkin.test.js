import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLookup, checkCheckin } from '../checkinRules.js';

test('lookup: unknown code returns 404', () => {
  const result = checkLookup(undefined);
  assert.equal(result.ok, false);
  assert.equal(result.status, 404);
});

test('lookup: cancelled registration returns 409', () => {
  const result = checkLookup({ status: 'CANCELLED' });
  assert.equal(result.ok, false);
  assert.equal(result.status, 409);
});

test('lookup: registered code returns event + student details', () => {
  const result = checkLookup({
    status: 'REGISTERED',
    event_name: 'Tech Fest',
    date_time: '2026-12-05T10:00:00Z',
    venue: 'Auditorium',
    student_name: 'Ali Khan',
  });
  assert.equal(result.ok, true);
  assert.equal(result.data.event_name, 'Tech Fest');
  assert.equal(result.data.student_name, 'Ali Khan');
  assert.equal(result.data.already_checked_in, false);
});

test('lookup: already checked-in code still returns data, flagged', () => {
  const result = checkLookup({ status: 'CHECKED_IN', event_name: 'Tech Fest' });
  assert.equal(result.ok, true);
  assert.equal(result.data.already_checked_in, true);
});

test('checkin: unknown code returns 404', () => {
  const result = checkCheckin(undefined);
  assert.equal(result.ok, false);
  assert.equal(result.status, 404);
});

test('checkin: cancelled registration returns 409', () => {
  const result = checkCheckin({ status: 'CANCELLED' });
  assert.equal(result.ok, false);
  assert.equal(result.status, 409);
});

test('checkin: already checked-in registration returns 409', () => {
  const result = checkCheckin({ status: 'CHECKED_IN' });
  assert.equal(result.ok, false);
  assert.equal(result.status, 409);
});

test('checkin: valid registered code is allowed', () => {
  const result = checkCheckin({ status: 'REGISTERED' });
  assert.equal(result.ok, true);
});
