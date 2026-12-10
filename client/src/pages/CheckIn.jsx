import { useEffect, useState } from 'react';
import './CheckIn.css';

// SCRUM-18 - Check-in Screen (wireframe 3.d).
// Uses:
//   GET  /api/events/mine              -> event dropdown (organizer's own events)
//   GET  /api/events/:id/stats         -> capacity / checked_in_count / attendees, for the
//                                          "Recent check-ins" side panel
//   POST /api/registrations/check-in   -> { event_id, confirmation_code } -> checks a student in
//
// NOTE: the API doc's attendees[] (2.7 GET /events/{id}/stats) has no timestamp field,
// only { name, email, confirmation_code, checked_in }. The wireframe's "Time" column
// isn't something the current API can return - so this panel shows Name + Code only.
// If you want the real "Time" column, that's a one-line addition (checked_in_at) to
// whoever owns the 2.7 /stats endpoint, not something this page can add on its own.

function initials(name) {
  if (!name) return '';
  return name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function authHeaders() {
  const token = localStorage.getItem('token');
  return { Authorization: `Bearer ${token}` };
}

function CheckIn() {
  const [events, setEvents] = useState([]);
  const [eventId, setEventId] = useState('');
  const [code, setCode] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState(null);

  // Load the organizer's events once, keep only ones check-in can actually work for.
  useEffect(() => {
    async function loadEvents() {
      try {
        const res = await fetch('/api/events/mine', { headers: authHeaders() });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) return;
        const approved = (body.data?.events ?? []).filter((e) => e.status === 'APPROVED');
        setEvents(approved);
        if (approved.length > 0) setEventId(approved[0].event_id);
      } catch {
        // Silently leave the dropdown empty; the page still works if the
        // organizer already knows the flow is unavailable.
      }
    }
    loadEvents();
  }, []);

  // Reload stats (for the "Recent check-ins" panel) whenever the selected event changes.
  useEffect(() => {
    if (!eventId) {
      setStats(null);
      return;
    }
    loadStats(eventId);
  }, [eventId]);

  async function loadStats(id) {
    try {
      const res = await fetch(`/api/events/${id}/stats`, { headers: authHeaders() });
      const body = await res.json().catch(() => ({}));
      if (res.ok) setStats(body.data);
    } catch {
      // Panel just stays empty - not critical to the check-in action itself.
    }
  }

  async function handleCheckIn(e) {
    e.preventDefault();
    setError('');
    setResult(null);

    if (!eventId || !code.trim()) {
      setError('Select an event and enter a confirmation code.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/registrations/check-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ event_id: eventId, confirmation_code: code.trim() }),
      });
      const body = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(body.message || 'Could not check this student in.');
        return;
      }

      setResult(body.data);
      setCode('');
      loadStats(eventId); // refresh the recent check-ins list + count
    } catch {
      setError('Could not connect to the server.');
    } finally {
      setLoading(false);
    }
  }

  const recentCheckins = (stats?.attendees ?? []).filter((a) => a.checked_in);

  return (
    <div className="checkin-page">
      <div className="checkin-layout">
        <div className="checkin-card">
          <h1>Check-in</h1>

          <form onSubmit={handleCheckIn}>
            <label htmlFor="checkin-event">Event</label>
            <select
              id="checkin-event"
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              disabled={loading || events.length === 0}
            >
              {events.length === 0 && <option value="">No approved events</option>}
              {events.map((ev) => (
                <option key={ev.event_id} value={ev.event_id}>
                  {ev.name} — {new Date(ev.date_time).toLocaleDateString()}
                </option>
              ))}
            </select>

            <label htmlFor="checkin-code">Confirmation code</label>
            <input
              id="checkin-code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="--------"
              autoComplete="off"
              autoCapitalize="characters"
              disabled={loading}
            />

            <button type="submit" className="checkin-button" disabled={loading}>
              {loading ? 'Checking in...' : 'Check in'}
            </button>
          </form>

          {result && (
            <div className="checkin-result">
              <div className="checkin-avatar">{initials(result.student_name)}</div>
              <div>
                <div className="checkin-result-name">{result.student_name}</div>
                <div className="checkin-result-status">✓ Checked in</div>
              </div>
            </div>
          )}

          {error && <p className="checkin-error">{error}</p>}

          <p className="checkin-footnote">
            Invalid code → "No registration matches this code" message shown. Already checked
            in → message shown, unchanged. Only works for an approved, non-cancelled event
            owned by this organizer, on the event day.
          </p>
        </div>

        <div className="checkin-recent">
          <h2>
            Recent check-ins
            {stats && (
              <span className="checkin-recent-count">
                {' '}
                · {stats.checked_in_count} of {stats.registered_count}
              </span>
            )}
          </h2>

          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Code</th>
              </tr>
            </thead>
            <tbody>
              {recentCheckins.map((a) => (
                <tr key={a.confirmation_code}>
                  <td>{a.name}</td>
                  <td>{a.confirmation_code}</td>
                </tr>
              ))}
              {recentCheckins.length === 0 && (
                <tr>
                  <td colSpan={2} className="checkin-recent-empty">
                    No check-ins yet for this event.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default CheckIn;
