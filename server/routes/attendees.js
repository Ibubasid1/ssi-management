import { Router } from 'express';
import pool from '../db.js';
import { authenticate } from '../token.js';
import { checkAttendeeExport } from '../attendeeExportRules.js';

const router = Router();

function csvEscape(value) {
  const str = String(value ?? '');
  if (/["\n,]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

// 2.8 GET /events/{id}/attendees — Organizer (own event) or Admin can
// download the attendee list. Returns a CSV file: name, email,
// confirmation_code, attended.
router.get('/:id/attendees', authenticate, async (req, res) => {
  const eventId = Number(req.params.id);

  if (!Number.isInteger(eventId) || eventId <= 0) {
    return res.status(404).json({ code: 404, message: 'Event not found.' });
  }

  try {
    const eventResult = await pool.query(
      'SELECT id, organizer_id, name FROM events WHERE id = $1',
      [eventId],
    );
    const event = eventResult.rows[0];

    const result = checkAttendeeExport({
      event,
      userId: req.user.id,
      role: req.user.role,
    });
    if (!result.ok) {
      return res.status(result.status).json({ code: result.status, message: result.message });
    }

    const attendeesResult = await pool.query(
      `SELECT u.name AS name, u.email AS email,
              r.confirmation_code AS confirmation_code, r.checked_in AS checked_in
       FROM registrations r
       JOIN users u ON u.id = r.user_id
       WHERE r.event_id = $1
       ORDER BY u.name ASC`,
      [eventId],
    );

    const header = 'name,email,confirmation_code,attended';
    const lines = attendeesResult.rows.map((row) =>
      [
        csvEscape(row.name),
        csvEscape(row.email),
        csvEscape(row.confirmation_code),
        row.checked_in ? 'Yes' : 'No',
      ].join(','),
    );
    const csv = [header, ...lines].join('\n') + '\n';

    const safeName = (event.name || `event-${eventId}`)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}-attendees.csv"`);
    return res.status(200).send(csv);
  } catch (err) {
    console.error('Attendee export error:', err);
    return res.status(500).json({ code: 500, message: 'Something went wrong. Please try again.' });
  }
});

export default router;
