
import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { issueToken } from '../token.js';
import pendingEventsRouter from '../routes/scrum19PendingEvents.js';
import pool from '../db.js';

const app = express();
app.use('/api/admin', pendingEventsRouter);

test('SCRUM-19 admin access', async () => {
  const server = app.listen(0);

  try {
    const base = `http://127.0.0.1:${server.address().port}`;

    const { token: student } = issueToken({
      id: 1,
      role: 'STUDENT'
    });

    const { token: organizer } = issueToken({
      id: 2,
      role: 'ORGANIZER'
    });

    async function check(token, expected) {
      const headers = token
        ? { Authorization: `Bearer ${token}` }
        : {};

      const response = await fetch(
        `${base}/api/admin/events/pending`,
        { headers }
      );

      assert.equal(response.status, expected);
    }

    await check(null, 401);
    await check('invalid-token', 401);
    await check(student, 403);
    await check(organizer, 403);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});

test('Admin can view pending events', async () => {
  const originalQuery = pool.query;

  pool.query = async () => ({
    rows: [{
      event_id: 5,
      name: 'Tech Workshop',
      organizer_id: 2,
      organizer_name: 'Test Organizer',
      date_time: '2027-01-15T10:00:00.000Z',
      submitted_at: '2026-12-10T10:00:00.000Z'
    }]
  });

  const server = app.listen(0);

  try {
    const { token } = issueToken({ id: 3, role: 'ADMIN' });

    const response = await fetch(
      `http://127.0.0.1:${server.address().port}/api/admin/events/pending`,
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    );

    assert.equal(response.status, 200);

    const body = await response.json();
    assert.equal(body.data.events.length, 1);
    assert.equal(body.data.events[0].event_id, '5');
    assert.equal(body.data.events[0].name, 'Tech Workshop');
    assert.equal(body.data.events[0].organizer_name, 'Test Organizer');
  } finally {
    await new Promise(resolve => server.close(resolve));
    pool.query = originalQuery;
  }
});

