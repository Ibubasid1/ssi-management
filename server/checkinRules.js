/**
 * SCRUM-18 — API 3.3 POST /registrations/check-in
 * Organizer checks a registered student in using event_id + confirmation_code.
 *
 * Matches Samee's actual registrations table (SCRUM-16, branch/event-registration):
 *   id, event_id, user_id, confirmation_code, checked_in BOOLEAN, created_at
 * - matches the Architecture doc's domain model (4.2: "stores confirmationCode,
 *   checkedIn, timestamp").
 *
 * Pure function, no DB (same pattern as eventEditRules.js), so it's unit testable.
 *
 * `event` is { organizer_id, status, date_time } or undefined if no such event.
 * `registration` is { checked_in } or undefined if no registration matches this
 *   confirmation_code for this event.
 */
export function checkCheckin({ event, registration, userId, now = new Date() }) {
  if (!event) {
    return { ok: false, status: 404, message: 'Event not found.' };
  }
  if (event.organizer_id !== userId) {
    return { ok: false, status: 403, message: "You can only check in attendees for your own events." };
  }
  if (event.status !== 'APPROVED') {
    return { ok: false, status: 409, message: 'This event is not open for check-in.' };
  }
  if (!isSameCalendarDay(event.date_time, now)) {
    return { ok: false, status: 409, message: 'Check-in is only available on the day of the event.' };
  }
  if (!registration) {
    return { ok: false, status: 404, message: 'No registration matches this code.' };
  }
  if (registration.checked_in) {
    return { ok: false, status: 409, message: 'This student has already been checked in.' };
  }
  return { ok: true };
}

function isSameCalendarDay(dateTime, now) {
  const d = new Date(dateTime);
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}
