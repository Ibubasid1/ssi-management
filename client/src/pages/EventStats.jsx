import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import OrganizerNav from '../components/OrganizerNav.jsx';
import './CreateEvent.css';
import './EventStats.css';

export default function EventStats() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [eventIdInput, setEventIdInput] = useState(id || '');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) {
      setStats(null);
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function loadStats() {
      setLoading(true);
      setError('');
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`/api/events/${encodeURIComponent(id)}/stats`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const body = await res.json().catch(() => ({}));

        if (!cancelled) {
          if (!res.ok) {
            setError(body.message || 'Could not load event statistics.');
            setStats(null);
          } else {
            setStats(body.data);
          }
        }
      } catch {
        if (!cancelled) {
          setError('Could not connect to the server.');
          setStats(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadStats();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleLookup = (e) => {
    e.preventDefault();
    const trimmed = eventIdInput.trim();
    if (trimmed) {
      navigate(`/organizer/events/${encodeURIComponent(trimmed)}/stats`);
    }
  };

  const fillPercent =
    stats && stats.capacity > 0
      ? Math.min(100, Math.round((stats.registered_count / stats.capacity) * 100))
      : 0;

  const turnoutPercent =
    stats && stats.registered_count > 0
      ? Math.round((stats.checked_in_count / stats.registered_count) * 100)
      : 0;

  return (
    <>
      <OrganizerNav />
      <main className="event-page">
        <Link to="/organizer" className="stats-back-link">
          &larr; Back to my events
        </Link>

        {!id && (
          <form className="stats-lookup-bar" onSubmit={handleLookup}>
            <input
              type="text"
              value={eventIdInput}
              onChange={(e) => setEventIdInput(e.target.value)}
              placeholder="Enter Event ID (e.g. 1)"
            />
            <button type="submit" className="event-primary" disabled={!eventIdInput.trim()}>
              View stats
            </button>
          </form>
        )}

        {error && <div className="stats-error">{error}</div>}

        {loading && <p className="event-hint">Loading event statistics...</p>}

        {!loading && stats && (
          <>
            <div className="stats-header">
              <div>
                <h1 className="event-title" style={{ margin: 0 }}>
                  {stats.name || `Event #${stats.event_id}`}
                </h1>
                <div className="stats-meta">
                  {stats.date_time && (
                    <span>{new Date(stats.date_time).toLocaleString()}</span>
                  )}
                  {stats.venue && <span>&bull; {stats.venue}</span>}
                  {stats.status && (
                    <span
                      className={`stats-badge ${
                        stats.status === 'APPROVED' ? 'stats-badge-approved' : ''
                      }`}
                    >
                      {stats.status}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="stats-cards">
              <div className="stats-card">
                <div className="stats-card-label">Capacity</div>
                <div className="stats-card-value">{stats.capacity}</div>
                <div className="stats-card-sub">Total seats</div>
              </div>

              <div className="stats-card">
                <div className="stats-card-label">Registered</div>
                <div className="stats-card-value">{stats.registered_count}</div>
                <div className="stats-card-sub">
                  {stats.registered_count} / {stats.capacity} ({fillPercent}% filled)
                </div>
              </div>

              <div className="stats-card">
                <div className="stats-card-label">Checked in</div>
                <div className="stats-card-value">{stats.checked_in_count}</div>
                <div className="stats-card-sub">
                  {turnoutPercent}% of registered
                </div>
              </div>
            </div>

            <h2 className="stats-section-title">
              Attendees ({stats.attendees.length})
            </h2>

            {stats.attendees.length === 0 ? (
              <p className="event-hint">No students have registered for this event yet.</p>
            ) : (
              <div className="stats-table-wrap">
                <table className="stats-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Confirmation code</th>
                      <th>Checked in</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.attendees.map((attendee) => (
                      <tr key={attendee.confirmation_code}>
                        <td>{attendee.name}</td>
                        <td>{attendee.email}</td>
                        <td className="stats-code">{attendee.confirmation_code}</td>
                        <td>
                          <span
                            className={
                              attendee.checked_in
                                ? 'stats-checkin-yes'
                                : 'stats-checkin-no'
                            }
                          >
                            {attendee.checked_in ? 'Yes' : 'No'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </main>
    </>
  );
}