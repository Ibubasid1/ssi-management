import { Router } from 'express';
import pool from '../db.js';
import { authenticate } from '../token.js';

const router = Router();

// 3.2 GET /api/registrations/mine
router.get('/registrations/mine', authenticate, async (req, res) => {
  if (req.user.role !== 'STUDENT') {
    return res.status(403).json({
      code: 403,
      message: 'Only students can view their registrations.',
    });
  }

  try {
    const result = await pool.query(
      `SELECT
         r.id AS registration_id,
         e.id AS event_id,
         e.name AS event_name,
         e.date_time,
         r.confirmation_code,
         CASE WHEN r.checked_in THEN 'ATTENDED' ELSE 'REGISTERED' END AS attendance_status,
         e.status AS event_status
       FROM registrations r
       JOIN events e ON e.id = r.event_id
       WHERE r.user_id = $1
       ORDER BY e.date_time DESC`,
      [req.user.id]
    );

    const registrations = result.rows.map((row) => ({
      registration_id: String(row.registration_id),
      event_id: String(row.event_id),
      event_name: row.event_name,
      date_time: row.date_time,
      confirmation_code: row.confirmation_code,
      attendance_status:
  row.attendance_status === 'CHECKED_IN'
    ? 'ATTENDED'
    : row.attendance_status,
      event_status: row.event_status,
    }));

    return res.status(200).json({
      data: { registrations },
    });
  } catch (err) {
    console.error('My registrations error:', err);
    return res.status(500).json({
      code: 500,
      message: 'Failed to load registrations.',
    });
  }
});

export default router;
