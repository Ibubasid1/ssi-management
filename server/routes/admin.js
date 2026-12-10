import { Router } from 'express';
import pool from '../db.js';
import { authenticate } from '../token.js';
import { sendReviewNotification } from '../reviewNotification.js';

const router = Router();

const DECISIONS = ['APPROVED', 'REJECTED'];

/**
 * 4.2 PATCH /admin/events/{id}/review  (Requires Authorization, role ADMIN)
 * Body: { decision: 'APPROVED' | 'REJECTED', comment?: string }
 * 200 -> { data: { event_id, status } }
 * 400 -> invalid decision
 * 401 -> not authenticated   (handled by authenticate)
 * 403 -> not an admin
 * 404 -> event not found
 * 409 -> event is not PENDING, or its date has passed
 */
router.patch('/events/:id/review', authenticate, async (req, res) => {
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ code: 403, message: 'Only admins can review events.' });
  }

  const { decision, comment } = req.body || {};

  if (!DECISIONS.includes(decision)) {
    return res.status(400).json({ code: 400, message: 'Decision must be APPROVED or REJECTED.' });
  }

  if (comment !== undefined && comment !== null && typeof comment !== 'string') {
    return res.status(400).json({ code: 400, message: 'Comment must be text.' });
  }

  const eventId = Number(req.params.id);
  if (!Number.isInteger(eventId) || eventId < 1) {
    return res.status(404).json({ code: 404, message: 'Event not found.' });
  }

  const trimmedComment = typeof comment === 'string' && comment.trim() ? comment.trim() : null;

  try {
    // Read first so the organizer's address is available for the email, and so
    // a missing event can be told apart from one that is simply not reviewable.
    const { rows } = await pool.query(
      `SELECT e.id, e.name, e.status, e.date_time, u.name AS organizer_name, u.email AS organizer_email
         FROM events e
         JOIN users u ON u.id = e.organizer_id
        WHERE e.id = $1`,
      [eventId],
    );

    const event = rows[0];

    if (!event) {
      return res.status(404).json({ code: 404, message: 'Event not found.' });
    }

    if (event.status !== 'PENDING') {
      return res.status(409).json({
        code: 409,
        message: `This event has already been reviewed (${event.status.toLowerCase()}).`,
      });
    }

    if (event.date_time <= new Date()) {
      return res.status(409).json({ code: 409, message: 'This event\'s date has already passed.' });
    }

    // The status and date are re-checked in the UPDATE itself, so two admins
    // deciding at the same moment cannot both succeed: the second affects no
    // rows and is told the event was already reviewed.
    const updated = await pool.query(
      `UPDATE events
          SET status = $1, review_comment = $2
        WHERE id = $3 AND status = 'PENDING' AND date_time > NOW()
        RETURNING id, status`,
      [decision, trimmedComment, eventId],
    );

    if (updated.rowCount === 0) {
      return res.status(409).json({ code: 409, message: 'This event has already been reviewed.' });
    }

    // The decision is saved at this point. A mail failure must not turn a
    // successful review into a 500, so it is logged and the request succeeds.
    try {
      await sendReviewNotification({
        to: event.organizer_email,
        organizerName: event.organizer_name,
        eventName: event.name,
        decision,
        comment: trimmedComment,
      });
    } catch (mailErr) {
      console.error(`Review saved but notification email failed for event ${eventId}:`, mailErr.message);
    }

    return res.status(200).json({
      data: {
        event_id: String(updated.rows[0].id),
        status: updated.rows[0].status,
      },
    });
  } catch (err) {
    console.error('Review event error:', err);
    return res.status(500).json({ code: 500, message: 'Something went wrong. Please try again.' });
  }
});

export default router;
