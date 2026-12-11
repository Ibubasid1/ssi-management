import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAttendeeExport } from '../attendeeExportRules.js';

const baseEvent = { id: 1, organizer_id: 10, status: 'APPROVED' };

test('unknown event -> 404', () => {
  const result = checkAttendeeExport({ event: null, userId: 10, role: 'ORGANIZER' });
  assert.equal(result.ok, false);
  assert.equal(result.status, 404);
});

test('organizer who does not own the event -> 403', () => {
  const result = checkAttendeeExport({ event: baseEvent, userId: 99, role: 'ORGANIZER' });
  assert.equal(result.ok, false);
  assert.equal(result.status, 403);
});

test('organizer who owns the event -> ok', () => {
  const result = checkAttendeeExport({ event: baseEvent, userId: 10, role: 'ORGANIZER' });
  assert.equal(result.ok, true);
});

test('admin can export any event, even if not the organizer -> ok', () => {
  const result = checkAttendeeExport({ event: baseEvent, userId: 99, role: 'ADMIN' });
  assert.equal(result.ok, true);
});

test('event status does not matter for export (no 409 case in the API doc)', () => {
  const cancelled = { ...baseEvent, status: 'CANCELLED' };
  const result = checkAttendeeExport({ event: cancelled, userId: 10, role: 'ORGANIZER' });
  assert.equal(result.ok, true);
});
