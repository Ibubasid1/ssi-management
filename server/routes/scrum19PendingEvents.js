import { Router } from 'express';
import pool from '../db.js';
import { authenticate } from '../token.js';

const router = Router();

// 4.1 GET /api/admin/events/pending
router.get('/events/pending', authenticate, async (req, res) => {
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({
      code: 403,
      message: 'Only admins can view pending events.'
    });
  }

  try {
    const result = await pool.query(
      `SELECT
         e.id AS event_id,
         e.name,
         e.organizer_id,
         u.name AS organizer_name,
         e.date_time,
         e.created_at AS submitted_at
       FROM events e
       JOIN users u ON u.id = e.organizer_id
       WHERE e.status = 'PENDING'
         AND e.date_time > NOW()
       ORDER BY e.created_at ASC, e.id ASC`
    );

    const events = result.rows.map((row) => ({
      event_id: String(row.event_id),
      name: row.name,
      organizer_id: String(row.organizer_id),
      organizer_name: row.organizer_name,
      date_time: row.date_time,
      submitted_at: row.submitted_at
    }));

    return res.status(200).json({
      data: { events }
    });
  } catch (err) {
    console.error('Pending events error:', err);
    return res.status(500).json({
      code: 500,
      message: 'Failed to load pending events.'
    });
  }
});

export default router;
