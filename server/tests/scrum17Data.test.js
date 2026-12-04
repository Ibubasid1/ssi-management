
import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import pool from '../db.js';
import { issueToken } from '../token.js';
import myRegistrationsRouter from '../routes/scrum17MyRegistrations.js';

test('Student sees only their own registrations', async () => {
  assert.equal(
    process.env.PGDATABASE,
    'ssi_scrum17_test',
    'Use the SCRUM-17 test database'
  );

  const app = express();
  app.use('/api', myRegistrationsRouter);

  const server = app.listen(0);

  try {
    const { token } = issueToken({
      id: 101,
      role: 'STUDENT'
    });

    const response = await fetch(
      `http://127.0.0.1:${server.address().port}/api/registrations/mine`,
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    );

    assert.equal(response.status, 200);

    const body = await response.json();
    const registrations = body.data.registrations;

    assert.equal(registrations.length, 2);

    const tech = registrations.find(r => r.event_id === '201');
    const sports = registrations.find(r => r.event_id === '202');

    assert.equal(tech.confirmation_code, 'TECH101');
    assert.equal(tech.attendance_status, 'REGISTERED');

    assert.equal(sports.confirmation_code, 'SPORT101');
    assert.equal(sports.attendance_status, 'ATTENDED');

    assert.equal(
      registrations.some(r => r.confirmation_code === 'TECH102'),
      false
    );

    console.log('Student 101 received only their own 2 registrations.');
  } finally {
    await new Promise(resolve => server.close(resolve));
    await pool.end();
  }
});
