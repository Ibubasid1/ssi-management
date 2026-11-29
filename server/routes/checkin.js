import { Router } from 'express';
import pool from '../db.js';
import { authenticate } from '../token.js';
import { checkLookup, checkCheckin } from '../checkinRules.js';

const router = Router();

// Table/column names here are the ones agreed with Samee for SCRUM-16
// (registrations: event_id, user_id, confirmation_code, status, checked_in_at).
// If his branch ends up naming these differently, only this query needs updating.
const REGISTRATION_QUERY = `
  SELECT r.id, r.confirmation_code, r.status, r.checked_in_at,
         e.name AS event_name, e.date_time, e.venue,
         u.name AS student_name
  FROM registrations r
  JOIN events e ON e.id = r.event_id
  JOIN users u ON u.id = r.user_id
  WHERE UPPER(r.confirmation_code) = UPPER($1)
`;

/**
 * GET /events/checkin/:code - check-in staff/organizer looks up a
 * confirmation code on-site to see which event + student it belongs to.
 * 200 -> { data: { event_name, date_time, venue, student_name, status, already_checked_in } }
 * 403 not an organizer/admin
 * 404 no registration matches this code
 * 409 registration was cancelled
 */
router.get('/checkin/:code', authenticate, async (req, res) => {
  if (req.user.role !== 'ORGANIZER' && req.user.role !== 'ADMIN') {
    return res.status(403).json({ code: 403, message: 'Only organizers can look up check-in codes.' });
  }

  try {
    const { rows } = await pool.query(REGISTRATION_QUERY, [req.params.code.trim()]);
    const result = checkLookup(rows[0]);
    if (!result.ok) {
      return res.status(result.status).json({ code: result.status, message: result.message });
    }
    return res.json({ data: result.data });
  } catch (err) {
    console.error('Check-in lookup error:', err);
    return res.status(500).json({ code: 500, message: 'Something went wrong. Please try again.' });
  }
});

/**
 * PATCH /events/checkin/:code - marks the registration as checked in once
 * the staff member confirms the student is actually present.
 * 200 -> { data: { message } }
 * 403 not an organizer/admin
 * 404 no registration matches this code
 * 409 registration was cancelled, or already checked in
 */
router.patch('/checkin/:code', authenticate, async (req, res) => {
  if (req.user.role !== 'ORGANIZER' && req.user.role !== 'ADMIN') {
    return res.status(403).json({ code: 403, message: 'Only organizers can check students in.' });
  }

  try {
    const { rows } = await pool.query(REGISTRATION_QUERY, [req.params.code.trim()]);
    const result = checkCheckin(rows[0]);
    if (!result.ok) {
      return res.status(result.status).json({ code: result.status, message: result.message });
    }

    await pool.query(
      `UPDATE registrations SET status = 'CHECKED_IN', checked_in_at = NOW() WHERE id = $1`,
      [rows[0].id]
    );

    return res.json({ data: { message: 'Student checked in successfully.' } });
  } catch (err) {
    console.error('Check-in error:', err);
    return res.status(500).json({ code: 500, message: 'Something went wrong. Please try again.' });
  }
});

export default router;
