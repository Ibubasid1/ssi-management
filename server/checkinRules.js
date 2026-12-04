/**
 * SCRUM-18 — API 3.3 POST /registrations/check-in
 * Organizer checks a registered student in using event_id + confirmation_code.
 *
 * Pure function, no DB (same pattern as eventEditRules.js for SCRUM-12), so it
 * can be unit tested on its own.
 *
 * Order of checks follows the Milestone 3 architecture doc's sequence
 * (5.18 Check In Attendee): event found -> owned by this organizer -> event
 * approved and not cancelled -> on the event's calendar day -> registration
 * exists for this code -> not already checked in.
 *
 * `event` is { organizer_id, status, date_time } or undefined if no such event.
 * `registration` is { checked_in } or undefined if no registration matches
 *   this confirmation_code for this event.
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
