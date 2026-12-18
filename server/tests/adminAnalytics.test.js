import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeAttendance } from '../adminAnalyticsRules.js';

test('no registrations gives zeros and no rate', () => {
  assert.deepEqual(summarizeAttendance([]), {
    total_registrations: 0,
    registered: 0,
    attended: 0,
    no_show: 0,
    attendance_rate: null,
  });
});

test('counts each attendance status', () => {
  const summary = summarizeAttendance([
    { attendance_status: 'ATTENDED' },
    { attendance_status: 'ATTENDED' },
    { attendance_status: 'NO_SHOW' },
    { attendance_status: 'REGISTERED' },
  ]);
  assert.equal(summary.total_registrations, 4);
  assert.equal(summary.attended, 2);
  assert.equal(summary.no_show, 1);
  assert.equal(summary.registered, 1);
});

test('rate only counts finished events (attended vs no-show)', () => {
  const summary = summarizeAttendance([
    { attendance_status: 'ATTENDED' },
    { attendance_status: 'NO_SHOW' },
    { attendance_status: 'NO_SHOW' },
    { attendance_status: 'REGISTERED' },
  ]);
  assert.equal(summary.attendance_rate, 33);
});

test('only upcoming registrations leaves the rate empty', () => {
  const summary = summarizeAttendance([{ attendance_status: 'REGISTERED' }]);
  assert.equal(summary.attendance_rate, null);
});
