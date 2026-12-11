import { useEffect, useState } from 'react';
import OrganizerNav from '../components/OrganizerNav.jsx';
import './CreateEvent.css';

// SCRUM-22 - Export attendee list as CSV.
// Uses:
//   GET /api/events/mine               -> event dropdown (organizer's own events)
//   GET /api/events/:id/attendees      -> CSV file (name, email, confirmation_code, attended)
export default function ExportAttendees() {
  const [events, setEvents] = useState([]);
  const [eventId, setEventId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadEvents() {
      try {
        const res = await fetch('/api/events/mine', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) return;
        const myEvents = body.data?.events ?? [];
        setEvents(myEvents);
        if (myEvents.length > 0) setEventId(myEvents[0].event_id);
      } catch {
        // Dropdown just stays empty; the error message below covers download failures.
      }
    }
    loadEvents();
  }, []);

  async function handleDownload() {
    if (!eventId) {
      setError('Please choose an event first.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const res = await fetch(`/api/events/${eventId}/attendees`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || 'Could not download the attendee list.');
      }

      const blob = await res.blob();
      const disposition = res.headers.get('Content-Disposition') || '';
      const match = disposition.match(/filename="(.+)"/);
      const filename = match ? match[1] : `event-${eventId}-attendees.csv`;

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <OrganizerNav />
      <main className="event-page">
        <h1 className="event-title">Export attendees</h1>

        <div className="event-card" style={{ maxWidth: 420 }}>
          <div className="event-field">
            <label htmlFor="export-event">Event</label>
            <select
              id="export-event"
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              disabled={loading || events.length === 0}
            >
              {events.length === 0 && <option value="">No events yet</option>}
              {events.map((ev) => (
                <option key={ev.event_id} value={ev.event_id}>
                  {ev.name} — {new Date(ev.date_time).toLocaleDateString()}
                </option>
              ))}
            </select>
          </div>

          <div className="event-actions">
            <button
              type="button"
              className="event-primary"
              onClick={handleDownload}
              disabled={loading || !eventId}
            >
              {loading ? 'Preparing file…' : 'Download CSV'}
            </button>
          </div>

          {error && <p className="event-error">{error}</p>}

          <p className="event-hint">
            Downloads name, email, confirmation code and whether each registered student
            attended.
          </p>
        </div>
      </main>
    </>
  );
}
