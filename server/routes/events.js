import { Router } from 'express';
import pool from '../db.js';
import { authenticate } from '../token.js';
import { validateEventFields } from '../eventValidation.js';
import { validateEventTags } from '../utils/eventTags.js';

const router = Router();

const REQUIRED_FIELDS = ['name', 'description', 'date_time', 'venue', 'category', 'capacity'];

// --- temporary bridge, remove once SCRUM-16 (registrations) is merged ---
// registered_count in 2.1 counts rows in the registrations table, which does
// not exist until that branch lands. Rather than hard-coding 0 and relying on
// someone remembering to change it later, the table is looked up once: before
// SCRUM-16 every event reports 0, afterwards the real count appears with no
// change here. When SCRUM-16 is merged, delete this and inline COUNT_SUBQUERY.
const COUNT_SUBQUERY =
  "(SELECT COUNT(*) FROM registrations r WHERE r.event_id = e.id AND r.status <> 'CANCELLED')";

let registrationsTable = null;

async function registeredCountExpression() {
  if (registrationsTable === null) {
    const { rows } = await pool.query("SELECT to_regclass('public.registrations') IS NOT NULL AS present");
    registrationsTable = rows[0].present;
    if (!registrationsTable) {
      console.warn('[events] registrations table not found - registered_count will report 0 until SCRUM-16 is merged.');
    }
  }
  // Neither branch contains user input, so this is not an injection point.
  return registrationsTable ? COUNT_SUBQUERY : '0';
}
// --- end temporary bridge ---

/**
 * 2.1 GET /events  (Requires Authorization)
 * Approved, upcoming events, soonest first.
 * 200 -> { data: { events: [...] } }
 * 401 -> { code, message }   handled by authenticate
 *
 * The category/tag/date query filters in 2.1 belong to the filter story and
 * are deliberately not implemented here - they layer onto this same route.
 */
router.get('/', authenticate, async (req, res) => {
  try {
    const registeredCount = await registeredCountExpression();

    const { rows } = await pool.query(
      `SELECT e.id, e.name, e.category, e.tags, e.date_time, e.venue, e.capacity,
              ${registeredCount} AS registered_count
         FROM events e
        WHERE e.status = 'APPROVED'
          AND e.date_time > NOW()
        ORDER BY e.date_time ASC`,
    );

    return res.status(200).json({
      data: {
        events: rows.map((row) => ({
          event_id: String(row.id),
          name: row.name,
          category: row.category,
          tags: row.tags,
          date_time: row.date_time.toISOString(),
          venue: row.venue,
          capacity: row.capacity,
          registered_count: Number(row.registered_count),
        })),
      },
    });
  } catch (err) {
    console.error('Browse events error:', err);
    return res.status(500).json({ code: 500, message: 'Something went wrong. Please try again.' });
  }
});

/**
 * 2.3 POST /events  (Requires Authorization)
 * 201 -> { data: { event_id, status: "PENDING" } }
 * 400 -> { code, message }   invalid field, past date, bad capacity, >3 tags
 * 401 -> { code, message }   not authenticated   (handled by authenticate)
 * 403 -> { code, message }   not an organizer
 */
router.post('/', authenticate, async (req, res) => {
  if (req.user.role !== 'ORGANIZER') {
    return res.status(403).json({ code: 403, message: 'Only organizers can create events.' });
  }

  const body = req.body || {};

  const missing = REQUIRED_FIELDS.filter((field) => body[field] === undefined || body[field] === null);
  if (missing.length > 0) {
    return res.status(400).json({ code: 400, message: `Missing required field(s): ${missing.join(', ')}.` });
  }

  // Shared with the edit story (2.4) so both endpoints reject the same things.
  const fieldError = validateEventFields({
    name: body.name,
    description: body.description,
    date_time: body.date_time,
    venue: body.venue,
    category: body.category,
    capacity: body.capacity,
  });
  if (fieldError) {
    return res.status(400).json({ code: 400, message: fieldError });
  }

  // Tags go through the tag story's helper, which lowercases them. The browse
  // filter (2.1) matches lowercase, so storing them any other way would make
  // tagged events unfindable.
  const tagResult = validateEventTags(body.tags, { defaultEmpty: true });
  if (!tagResult.valid) {
    return res.status(tagResult.code).json({ code: tagResult.code, message: tagResult.message });
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO events (organizer_id, name, description, category, tags, date_time, venue, capacity)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, status`,
      [
        req.user.id,
        body.name.trim(),
        body.description.trim(),
        body.category,
        tagResult.tags,
        body.date_time,
        body.venue.trim(),
        body.capacity,
      ],
    );

    return res.status(201).json({
      data: {
        event_id: String(rows[0].id),
        status: rows[0].status,
      },
    });
  } catch (err) {
    console.error('Create event error:', err);
    return res.status(500).json({ code: 500, message: 'Something went wrong. Please try again.' });
  }
});

export default router;
