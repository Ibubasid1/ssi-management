import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext.jsx';
import DashboardShell from './DashboardShell.jsx';
import './AdminRegistrations.css';

const STATUS_LABELS = {
  REGISTERED: 'Registered',
  ATTENDED: 'Attended',
  NO_SHOW: 'No-show',
};

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function AdminRegistrations() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [summary, setSummary] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [events, setEvents] = useState([]);
  const [eventId, setEventId] = useState('');
  const [search, setSearch] = useState('');
  const [filtered, setFiltered] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load(filters = {}) {
    setLoading(true);
    setError('');

    const params = new URLSearchParams();
    if (filters.eventId) params.set('event_id', filters.eventId);
    if (filters.search?.trim()) params.set('search', filters.search.trim());
    setFiltered(params.toString() !== '');

    try {
      const res = await fetch(`/api/admin/registrations?${params}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });

      if (res.status === 401) {
        logout();
        navigate('/login', { replace: true });
        return;
      }

      const body = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(body.message || 'Could not load registrations. Please try again.');
      } else {
        setSummary(body.data.summary);
        setRegistrations(body.data.registrations);
        setEvents(body.data.events);
      }
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function applyFilters(e) {
    e.preventDefault();
    load({ eventId, search });
  }

  function clearFilters() {
    setEventId('');
    setSearch('');
    load();
  }

  return (
    <DashboardShell title="Registrations">
      <Link to="/admin" className="adreg-back">← Back to dashboard</Link>

      {summary && (
        <div className="adreg-summary">
          <div className="adreg-stat">
            <span className="adreg-stat-value">{summary.total_registrations}</span>
            <span className="adreg-stat-label">Registrations</span>
          </div>
          <div className="adreg-stat">
            <span className="adreg-stat-value">{summary.attended}</span>
            <span className="adreg-stat-label">Attended</span>
          </div>
          <div className="adreg-stat">
            <span className="adreg-stat-value">{summary.no_show}</span>
            <span className="adreg-stat-label">No-shows</span>
          </div>
          <div className="adreg-stat">
            <span className="adreg-stat-value">{summary.registered}</span>
            <span className="adreg-stat-label">Upcoming</span>
          </div>
          <div className="adreg-stat">
            <span className="adreg-stat-value">
              {summary.attendance_rate === null ? '—' : `${summary.attendance_rate}%`}
            </span>
            <span className="adreg-stat-label">Attendance rate</span>
          </div>
        </div>
      )}

      <form className="adreg-filters" onSubmit={applyFilters}>
        <select value={eventId} onChange={(e) => setEventId(e.target.value)}>
          <option value="">All events</option>
          {events.map((event) => (
            <option key={event.event_id} value={event.event_id}>{event.name}</option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Student name or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button type="submit" className="adreg-apply">Apply</button>
        <button type="button" className="adreg-clear" onClick={clearFilters}>Clear</button>
      </form>

      {loading && <p className="adreg-state">Loading registrations...</p>}
      {!loading && error && <p className="adreg-error">{error}</p>}

      {!loading && !error && registrations.length === 0 && (
        <p className="adreg-state">
          {filtered ? 'No registrations match these filters.' : 'No registrations yet.'}
        </p>
      )}

      {!loading && !error && registrations.length > 0 && (
        <div className="adreg-table-wrap">
          <table className="adreg-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Email</th>
                <th>Event</th>
                <th>Confirmation code</th>
                <th>Attendance</th>
                <th>Registered at</th>
              </tr>
            </thead>
            <tbody>
              {registrations.map((r) => (
                <tr key={r.registration_id}>
                  <td>{r.student_name}</td>
                  <td>{r.email}</td>
                  <td>{r.event_name}</td>
                  <td><code className="adreg-code">{r.confirmation_code}</code></td>
                  <td>
                    <span className={`adreg-badge adreg-badge-${r.attendance_status.toLowerCase()}`}>
                      {STATUS_LABELS[r.attendance_status]}
                    </span>
                  </td>
                  <td>{formatDate(r.registered_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  );
}
