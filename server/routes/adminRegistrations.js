import { Router } from 'express';
import pool from '../db.js';
import { requireRole } from '../middleware/scrum24RoleAccess.js';
import { summarizeAttendance } from '../adminAnalyticsRules.js';

const router = Router();

// NO_SHOW = not checked in once the event day (Karachi time) is over, unless the event was cancelled.
const ATTENDANCE_STATUS = `
  CASE
    WHEN r.checked_in THEN 'ATTENDED'
    WHEN e.status <> 'CANCELLED'
     AND (e.date_time AT TIME ZONE 'Asia/Karachi')::date < (NOW() AT TIME ZONE 'Asia/Karachi')::date
      THEN 'NO_SHOW'
    ELSE 'REGISTERED'
  END`;

// 4.4 GET /api/admin/registrations?event_id=&search=
router.get('/registrations', requireRole('ADMIN'), async (req, res) => {
  const { event_id: eventIdParam, search } = req.query;
  const conditions = [];
  const values = [];

  if (eventIdParam !== undefined && eventIdParam !== '') {
    const eventId = Number(eventIdParam);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      return res.status(400).json({ code: 400, message: 'event_id must be a positive whole number.' });
    }
    values.push(eventId);
    conditions.push(`r.event_id = $${values.length}`);
  }

  if (typeof search === 'string' && search.trim()) {
    values.push(`%${search.trim()}%`);
    conditions.push(`(u.name ILIKE $${values.length} OR u.email ILIKE $${values.length})`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  try {
    const registrations = await pool.query(
      `SELECT r.id, u.name, u.email, e.id AS event_id, e.name AS event_name,
              r.confirmation_code, r.created_at,
              ${ATTENDANCE_STATUS} AS attendance_status
         FROM registrations r
         JOIN users u ON u.id = r.user_id
         JOIN events e ON e.id = r.event_id
         ${where}
        ORDER BY r.created_at DESC`,
      values,
    );
    const events = await pool.query('SELECT id, name FROM events ORDER BY date_time DESC');

    const rows = registrations.rows.map((row) => ({
      registration_id: String(row.id),
      student_name: row.name,
      email: row.email,
      event_id: String(row.event_id),
      event_name: row.event_name,
      confirmation_code: row.confirmation_code,
      attendance_status: row.attendance_status,
      registered_at: row.created_at.toISOString(),
    }));

    return res.status(200).json({
      data: {
        summary: summarizeAttendance(rows),
        registrations: rows,
        events: events.rows.map((row) => ({ event_id: String(row.id), name: row.name })),
      },
    });
  } catch (err) {
    console.error('Admin registrations error:', err);
    return res.status(500).json({ code: 500, message: 'Something went wrong. Please try again.' });
  }
});

export default router;
