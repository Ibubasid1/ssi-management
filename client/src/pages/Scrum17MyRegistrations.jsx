import { useEffect, useState } from 'react';
import DashboardShell from './DashboardShell.jsx';

export default function Scrum17MyRegistrations() {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadRegistrations() {
      try {
        const token = localStorage.getItem('token');

        const response = await fetch('/api/registrations/mine', {
          headers: {
            Authorization: `Bearer ${token}`
          },
          signal: controller.signal
        });

        const body = await response.json();

        if (!response.ok) {
          throw new Error(body.message || 'Could not load registrations.');
        }

        setRegistrations(body.data.registrations || []);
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

    loadRegistrations();

    return () => controller.abort();
  }, []);

  return (
    <DashboardShell title="My Registrations">
      {loading && <p>Loading registrations...</p>}

      {error && <p role="alert">{error}</p>}

      {!loading && !error && registrations.length === 0 && (
        <p>You have not registered for any events yet.</p>
      )}

      {!loading && !error && registrations.map((registration) => (
        <div key={registration.registration_id}>
          <h3>{registration.event_name}</h3>
          <p>Date: {new Date(registration.date_time).toLocaleString()}</p>
          <p>
            Confirmation Code: <strong>{registration.confirmation_code}</strong>
          </p>
          <p>Attendance: {registration.attendance_status}</p>
          <p>Event Status: {registration.event_status}</p>
          <hr />
        </div>
      ))}
    </DashboardShell>
  );
}
