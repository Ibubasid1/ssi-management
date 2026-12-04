import test from 'node:test';
import assert from 'node:assert/strict';
import { checkCheckin } from '../checkinRules.js';

const TODAY = new Date('2026-12-04T12:00:00Z');
const APPROVED_EVENT = { organizer_id: 7, status: 'APPROVED', date_time: '2026-12-04T18:00:00Z' };

test('unknown event returns 404', () => {
  const result = checkCheckin({ event: undefined, registration: undefined, userId: 7, now: TODAY });
  assert.equal(result.ok, false);
  assert.equal(result.status, 404);
});

test('event owned by a different organizer returns 403', () => {
  const result = checkCheckin({ event: APPROVED_EVENT, registration: { checked_in: false }, userId: 99, now: TODAY });
  assert.equal(result.ok, false);
  assert.equal(result.status, 403);
});

test('event not approved (PENDING) returns 409', () => {
  const event = { ...APPROVED_EVENT, status: 'PENDING' };
  const result = checkCheckin({ event, registration: { checked_in: false }, userId: 7, now: TODAY });
  assert.equal(result.ok, false);
  assert.equal(result.status, 409);
});

test('cancelled event returns 409', () => {
  const event = { ...APPROVED_EVENT, status: 'CANCELLED' };
  const result = checkCheckin({ event, registration: { checked_in: false }, userId: 7, now: TODAY });
  assert.equal(result.ok, false);
  assert.equal(result.status, 409);
});

test('not on the event day returns 409', () => {
  const event = { ...APPROVED_EVENT, date_time: '2026-12-10T18:00:00Z' };
  const result = checkCheckin({ event, registration: { checked_in: false }, userId: 7, now: TODAY });
  assert.equal(result.ok, false);
  assert.equal(result.status, 409);
});

test('no registration matches the code returns 404', () => {
  const result = checkCheckin({ event: APPROVED_EVENT, registration: undefined, userId: 7, now: TODAY });
  assert.equal(result.ok, false);
  assert.equal(result.status, 404);
});

test('already checked in returns 409', () => {
  const result = checkCheckin({ event: APPROVED_EVENT, registration: { checked_in: true }, userId: 7, now: TODAY });
  assert.equal(result.ok, false);
  assert.equal(result.status, 409);
});

test('valid check-in on event day is allowed', () => {
  const result = checkCheckin({ event: APPROVED_EVENT, registration: { checked_in: false }, userId: 7, now: TODAY });
  assert.equal(result.ok, true);
});

test('ownership is checked before event-state rules', () => {
  // Wrong organizer AND a cancelled event - should fail as 403, not 409,
  // same ordering the architecture doc describes.
  const event = { ...APPROVED_EVENT, status: 'CANCELLED' };
  const result = checkCheckin({ event, registration: undefined, userId: 99, now: TODAY });
  assert.equal(result.status, 403);
});
