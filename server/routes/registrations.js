import crypto from 'crypto';
import { Router } from 'express';
import pool from '../db.js';
import { authenticate } from '../token.js';

const router = Router();

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;

function generateConfirmationCode() {
  const bytes = crypto.randomBytes(CODE_LENGTH);
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CODE_CHARS[bytes[i] % CODE_CHARS.length];
  }
  return code;
}

function mapAttendanceStatus(dbStatus) {
  if (dbStatus === 'CHECKED_IN') return 'ATTENDED';
  if (dbStatus === 'NO_SHOW') return 'NO_SHOW';
  return 'REGISTERED';
}

// 3.1 POST /api/registrations (Requires Authorization, role = STUDENT)
router.post('/registrations', authenticate, async (req, res) => {
  if (req.user?.role !== 'STUDENT') {
    return res.status(403).json({
      code: 403,
      message: 'Only students can register for events.',
    });
  }

  const rawEventId = req.body?.event_id;
  if (rawEventId === undefined || rawEventId === null || String(rawEventId).trim() === '') {
    return res.status(400).json({
      code: 400,
      message: 'event_id is required.',
    });
  }

  const eventId = Number(rawEventId);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    return res.status(400).json({
      code: 400,
      message: 'Invalid event_id.',
    });
  }

  const userId = req.user.id;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Return existing active registration immediately (idempotent 200)
    const existing = await client.query(
      `SELECT id, confirmation_code, status
       FROM registrations
       WHERE event_id = $1 AND user_id = $2 AND status <> 'CANCELLED'`,
      [eventId, userId]
    );

    if (existing.rows.length > 0) {
      await client.query('COMMIT');
      const row = existing.rows[0];
      return res.status(200).json({
        data: {
          registration_id: String(row.id),
          confirmation_code: row.confirmation_code,
          attendance_status: mapAttendanceStatus(row.status),
        },
      });
    }

    // Lock event row to prevent overbooking under simultaneous registrations (NFR-05)
    const eventRes = await client.query(
      'SELECT id, name, status, capacity, date_time FROM events WHERE id = $1 FOR UPDATE',
      [eventId]
    );

    if (eventRes.rows.length === 0 || eventRes.rows[0].status !== 'APPROVED') {
      await client.query('ROLLBACK');
      return res.status(404).json({
        code: 404,
        message: 'Event not found or not available for registration.',
      });
    }

    const event = eventRes.rows[0];

    if (event.date_time && new Date(event.date_time) <= new Date()) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        code: 409,
        message: 'This event has already started.',
      });
    }

    const countRes = await client.query(
      `SELECT COUNT(*)::int AS registered_count
       FROM registrations
       WHERE event_id = $1 AND status <> 'CANCELLED'`,
      [eventId]
    );

    if (countRes.rows[0].registered_count >= event.capacity) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        code: 409,
        message: 'This event is already full.',
      });
    }

    // Generate unique alphanumeric confirmation code (retry on rare collision)
    let createdRow = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = generateConfirmationCode();
      try {
        const insertRes = await client.query(
          `INSERT INTO registrations (event_id, user_id, confirmation_code, status)
           VALUES ($1, $2, $3, 'REGISTERED')
           ON CONFLICT (event_id, user_id) DO UPDATE
             SET confirmation_code = EXCLUDED.confirmation_code,
                 status = 'REGISTERED',
                 checked_in_at = NULL,
                 created_at = NOW()
             WHERE registrations.status = 'CANCELLED'
           RETURNING id, confirmation_code, status`,
          [eventId, userId, code]
        );
        if (insertRes.rows.length > 0) {
          createdRow = insertRes.rows[0];
          break;
        }
      } catch (err) {
        if (err.code !== '23505') throw err;
      }
    }

    if (!createdRow) {
      throw new Error('Could not generate a unique confirmation code.');
    }

    await client.query('COMMIT');

    return res.status(201).json({
      data: {
        registration_id: String(createdRow.id),
        confirmation_code: createdRow.confirmation_code,
        attendance_status: 'REGISTERED',
      },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    // 42P01 = events table not created yet in local DB before SCRUM-10 merges
    if (err.code === '42P01') {
      return res.status(404).json({
        code: 404,
        message: 'Events table not initialized yet.',
      });
    }
    console.error('Registration error:', err);
    return res.status(500).json({
      code: 500,
      message: 'Something went wrong on our server',
    });
  } finally {
    client.release();
  }
});

export default router;