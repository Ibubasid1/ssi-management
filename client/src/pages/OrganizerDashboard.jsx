import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import OrganizerNav from '../components/OrganizerNav.jsx';
import './CreateEvent.css';
import './OrganizerDashboard.css';

function formatDate(iso) {
  return new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Edit and Cancel are only allowed before the event starts, and not once it is cancelled or rejected.
function canChange(event) {
  return (event.status === 'PENDING' || event.status === 'APPROVED') && new Date(event.date_time) > new Date();
}

export default function OrganizerDashboard() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/events/mine', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        });

        if (res.status === 401) {
          logout();
          navigate('/login', { replace: true });
          return;
        }

        const body = await res.json().catch(() => ({}));

        if (!res.ok) {
          setError(body.message || 'Could not load your events.');
        } else {
          setEvents(body.data.events);
        }
      } catch {
        setError('Could not reach the server. Please try again.');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [logout, navigate]);

  async function handleCancel(event) {
    if (!window.confirm(`Cancel "${event.name}"? Registered students will see it as cancelled.`)) return;

    setCancellingId(event.event_id);
    setError('');

    try {
      const res = await fetch(`/api/events/${event.event_id}/cancel`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      const body = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(body.message || 'Could not cancel the event.');
      } else {
        setEvents((prev) =>
          prev.map((e) => (e.event_id === event.event_id ? { ...e, status: body.data.status } : e)),
        );
      }
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <>
      <OrganizerNav />
      <main className="event-page">
        <div className="event-actions" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 className="event-title" style={{ margin: 0 }}>My events</h1>
          <button type="button" className="event-primary" onClick={() => navigate('/organizer/events/new')}>
            + Create event
          </button>
        </div>

        {loading && <p className="event-hint" style={{ marginTop: 20 }}>Loading your events...</p>}
        {error && <p className="org-dash-error">{error}</p>}

        {!loading && !error && events.length === 0 && (
          <p className="event-hint" style={{ marginTop: 20 }}>
            You have no events yet. Create one to submit it for approval.
          </p>
        )}

        {!loading && events.length > 0 && (
          <div className="org-dash-table-wrap">
            <table className="org-dash-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Date &amp; time</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => (
                  <tr key={event.event_id}>
                    <td>{event.name}</td>
                    <td>{formatDate(event.date_time)}</td>
                    <td>
                      <span className={`org-dash-status org-dash-status-${event.status.toLowerCase()}`}>
                        {event.status}
                      </span>
                    </td>
                    <td className="org-dash-actions">
                      <Link to={`/organizer/events/${event.event_id}/stats`}>Stats</Link>
                      {canChange(event) && (
                        <>
                          <Link to={`/organizer/events/${event.event_id}/edit`}>Edit</Link>
                          <button
                            type="button"
                            className="org-dash-cancel"
                            disabled={cancellingId === event.event_id}
                            onClick={() => handleCancel(event)}
                          >
                            {cancellingId === event.event_id ? 'Cancelling...' : 'Cancel'}
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </>
  );
}
