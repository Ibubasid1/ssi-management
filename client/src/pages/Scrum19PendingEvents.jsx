
import { useEffect, useState } from 'react';
import DashboardShell from './DashboardShell.jsx';

export default function Scrum19PendingEvents() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadEvents() {
      try {
        const token = localStorage.getItem('token');

        const response = await fetch('/api/admin/events/pending', {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal
        });

        const body = await response.json();

        if (!response.ok) {
          throw new Error(body.message || 'Could not load pending events.');
        }

        setEvents(body.data.events || []);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadEvents();
    return () => controller.abort();
  }, []);

  return (
    <DashboardShell title="Pending Events">
      {loading && <p>Loading pending events...</p>}
      {error && <p role="alert">{error}</p>}

      {!loading && !error && events.length === 0 && (
        <p>No pending events to review.</p>
      )}

      {!loading && !error && events.map((event) => (
        <div key={event.event_id}>
          <h3>{event.name}</h3>
          <p>Organizer: {event.organizer_name}</p>
          <p>Event Date: {new Date(event.date_time).toLocaleString()}</p>
          <p>Submitted: {new Date(event.submitted_at).toLocaleString()}</p>
          <hr />
        </div>
      ))}
    </DashboardShell>
  );
}
