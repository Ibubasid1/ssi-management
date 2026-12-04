import { Router } from 'express';
import pool from '../db.js';
import { authenticate } from '../token.js';
import { checkCheckin } from '../checkinRules.js';

const router = Router();

/**
 * 3.3 POST /registrations/check-in (Requires Authorization)
 * API doc body: { event_id*, confirmation_code* }
 * 200 -> { data: { registration_id, student_name, attendance_status: "ATTENDED" } }
 * 400 missing event_id or confirmation_code
 * 401 not authenticated (handled by authenticate)
 * 403 not this event's organizer
 * 404 event not found, or no registration matches this code for this event
 * 409 event not approved/cancelled, already checked in, or not on event day
 */
router.post('/check-in', authenticate, async (req, res) => {
  const { event_id: eventId, confirmation_code: confirmationCode } = req.body ?? {};

  if (!eventId || !confirmationCode) {
    return res.status(400).json({ code: 400, message: 'Event and confirmation code are required.' });
  }

  try {
    const eventResult = await pool.query(
      'SELECT id, organizer_id, status, date_time FROM events WHERE id = $1',
      [eventId]
    );
    const event = eventResult.rows[0];

    const regResult = event
      ? await pool.query(
          `SELECT r.id, r.checked_in, u.name AS student_name
           FROM registrations r
           JOIN users u ON u.id = r.user_id
           WHERE r.event_id = $1 AND r.confirmation_code = $2`,
          [eventId, confirmationCode.trim()]
        )
      : { rows: [] };
    const registration = regResult.rows[0];

    const result = checkCheckin({ event, registration, userId: req.user.id });
    if (!result.ok) {
      return res.status(result.status).json({ code: result.status, message: result.message });
    }

    await pool.query('UPDATE registrations SET checked_in = true WHERE id = $1', [registration.id]);

    return res.json({
      data: {
        registration_id: registration.id,
        student_name: registration.student_name,
        attendance_status: 'ATTENDED',
      },
    });
  } catch (err) {
    console.error('Check-in error:', err);
    return res.status(500).json({ code: 500, message: 'Something went wrong. Please try again.' });
  }
});

export default router;
