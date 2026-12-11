import { Router } from 'express';
import pool from '../db.js';
import { authenticate } from '../token.js';
import { validateEventFields, CATEGORIES } from '../eventValidation.js';
import { validateEventTags, buildTagFilterClause } from '../utils/eventTags.js';

const router = Router();

const REQUIRED_FIELDS = ['name', 'description', 'date_time', 'venue', 'category', 'capacity'];

// --- temporary bridge, remove once SCRUM-16 (registrations) is merged ---
// registered_count in 2.1 counts rows in the registrations table, which does
// not exist until that branch lands. Rather than hard-coding 0 and relying on
// someone remembering to change it later, the table is looked up once: before
// SCRUM-16 every event reports 0, afterwards the real count appears with no
// change here. When SCRUM-16 is merged, delete this and inline COUNT_SUBQUERY.
const COUNT_SUBQUERY =
  "(SELECT COUNT(*) FROM registrations r WHERE r.event_id = e.id)";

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
  const { category, tag, date } = req.query;
  const conditions = ["e.status = 'APPROVED'", 'e.date_time > NOW()'];
  const values = [];

  if (category) {
    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ code: 400, message: `Category must be one of: ${CATEGORIES.join(', ')}.` });
    }
    values.push(category);
    conditions.push(`e.category = $${values.length}`);
  }

  const tagFilter = buildTagFilterClause(tag, values.length + 1);
  if (tagFilter) {
    values.push(tagFilter.value);
    conditions.push(tagFilter.clause);
  }

  if (date) {
    const parsed = new Date(`${date}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
      return res.status(400).json({ code: 400, message: 'Date must be a valid date in YYYY-MM-DD format.' });
    }
    values.push(date);
    conditions.push(`(e.date_time AT TIME ZONE 'Asia/Karachi')::date = $${values.length}`);
  }

  try {
    const registeredCount = await registeredCountExpression();

    const { rows } = await pool.query(
      `SELECT e.id, e.name, e.category, e.tags, e.date_time, e.venue, e.capacity,
              ${registeredCount} AS registered_count
         FROM events e
        WHERE ${conditions.join(' AND ')}
        ORDER BY e.date_time ASC`,
      values,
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

/**
 * 2.6 GET /events/mine  (Requires Authorization)
 * Organizer can view their own events (any status), soonest first.
 * 200 -> { data: { events: [{ event_id, name, status, date_time }] } }
 * 401 -> { code, message }   not authenticated (handled by authenticate)
 * 403 -> { code, message }   not an organizer
 *
 * Needed by CheckIn.jsx (SCRUM-18) and the attendee export page (SCRUM-22),
 * both of which already expect this exact shape; built here since nobody had
 * picked it up yet and it was blocking both.
 */
router.get('/mine', authenticate, async (req, res) => {
  if (req.user.role !== 'ORGANIZER') {
    return res.status(403).json({ code: 403, message: 'Only organizers can view their own events.' });
  }

  try {
    const { rows } = await pool.query(
      `SELECT id, name, status, date_time
         FROM events
        WHERE organizer_id = $1
        ORDER BY date_time ASC`,
      [req.user.id],
    );

    return res.status(200).json({
      data: {
        events: rows.map((row) => ({
          event_id: String(row.id),
          name: row.name,
          status: row.status,
          date_time: row.date_time.toISOString(),
        })),
      },
    });
  } catch (err) {
    console.error('My events error:', err);
    return res.status(500).json({ code: 500, message: 'Something went wrong. Please try again.' });
  }
});

export default router;
