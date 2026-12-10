import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { issueToken } from '../token.js';
import myRegistrationsRouter from '../routes/scrum17MyRegistrations.js';

const app = express();
app.use('/api', myRegistrationsRouter);

test('SCRUM-17 authentication and permissions', async () => {
  const server = app.listen(0);

  try {
    const base = `http://127.0.0.1:${server.address().port}`;

    const { token: organizer } = issueToken({
      id: 2,
      role: 'ORGANIZER'
    });

    const { token: admin } = issueToken({
      id: 3,
      role: 'ADMIN'
    });

    async function check(token, expected) {
      const headers = token
        ? { Authorization: `Bearer ${token}` }
        : {};

      const response = await fetch(
        `${base}/api/registrations/mine`,
        { headers }
      );

      assert.equal(response.status, expected);
    }

    await check(null, 401);
    await check('invalid-token', 401);
    await check(organizer, 403);
    await check(admin, 403);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
