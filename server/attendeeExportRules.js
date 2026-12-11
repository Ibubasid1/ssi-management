/**
 * 2.8 GET /events/{id}/attendees — pure authorization rule, kept separate
 * from the Express route so it can be unit tested without a database.
 *
 * Per API Doc 1.2, section 2.8: "Organizer or Admin can download the
 * attendee list." Only this event's own organizer, or any admin, may do it.
 */
export function checkAttendeeExport({ event, userId, role }) {
  if (!event) {
    return { ok: false, status: 404, message: 'Event not found.' };
  }

  if (role !== 'ADMIN' && event.organizer_id !== userId) {
    return {
      ok: false,
      status: 403,
      message: "You can only export attendees for your own events.",
    };
  }

  return { ok: true };
}
