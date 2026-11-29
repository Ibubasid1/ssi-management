/**
 * SCRUM-18 - Check-in Staff / Organizer looks up a confirmation code on-site.
 *
 * These are plain functions (no DB) so they can be unit tested on their own,
 * same pattern as eventEditRules.js (SCRUM-12).
 *
 * `registration` is the joined row the route builds from the DB:
 *   { id, confirmation_code, status, checked_in_at,
 *     event_name, date_time, venue, student_name }
 * or undefined when no registration matched the code.
 *
 * NOTE: registrations table / confirmation_code column names are assumed
 * (agreed with Samee for SCRUM-16). Adjust the route's SQL if he ends up
 * naming things differently - these rule functions don't change either way.
 */

export function checkLookup(registration) {
  if (!registration) {
    return { ok: false, status: 404, message: 'No registration found for this code.' };
  }
  if (registration.status === 'CANCELLED') {
    return { ok: false, status: 409, message: 'This registration has been cancelled.' };
  }
  return {
    ok: true,
    data: {
      event_name: registration.event_name,
      date_time: registration.date_time,
      venue: registration.venue,
      student_name: registration.student_name,
      status: registration.status,
      already_checked_in: registration.status === 'CHECKED_IN',
    },
  };
}

export function checkCheckin(registration) {
  if (!registration) {
    return { ok: false, status: 404, message: 'No registration found for this code.' };
  }
  if (registration.status === 'CANCELLED') {
    return { ok: false, status: 409, message: 'This registration has been cancelled.' };
  }
  if (registration.status === 'CHECKED_IN') {
    return { ok: false, status: 409, message: 'This code has already been checked in.' };
  }
  return { ok: true };
}
