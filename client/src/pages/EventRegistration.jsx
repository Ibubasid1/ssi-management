import { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router';
import StudentNav from '../components/StudentNav.jsx';
import './EventRegistration.css';

export default function EventRegistration() {
  const { id: routeEventId } = useParams();
  const location = useLocation();
  const [eventIdInput, setEventIdInput] = useState(routeEventId || '');
  const [event, setEvent] = useState(null);
  const [registration, setRegistration] = useState(null);
  const [error, setError] = useState('');
  const [loadingEvent, setLoadingEvent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchEventDetails = async (targetId) => {
    if (!targetId) return;
    setLoadingEvent(true);
    setError('');
    setEvent(null);
    setRegistration(null);

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/events/${encodeURIComponent(targetId)}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const body = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(body.message || 'Event not found or not available yet.');
      } else {
        setEvent(body.data);
      }
    } catch {
      setError('Could not load event details.');
    } finally {
      setLoadingEvent(false);
    }
  };

  useEffect(() => {
    if (routeEventId) {
      setEventIdInput(routeEventId);
      if (location.state?.event) {
        setEvent(location.state.event);
      } else {
        fetchEventDetails(routeEventId);
      }
    }
  }, [routeEventId]);

  const handleRegister = async (targetId) => {
    const cleanId = String(targetId || '').trim();
    if (!cleanId) {
      setError('Please enter a valid Event ID.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/registrations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ event_id: cleanId }),
      });

      const body = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(body.message || 'Registration failed.');
      } else {
        setRegistration({
          ...body.data,
          alreadyRegistered: res.status === 200,
        });
        if (event && res.status === 201) {
          setEvent((prev) =>
            prev ? { ...prev, registered_count: (prev.registered_count ?? 0) + 1 } : prev
          );
        }
      }
    } catch {
      setError('Could not connect to the server.');
    } finally {
      setSubmitting(false);
    }
  };

  const isFull =
    event &&
    typeof event.capacity === 'number' &&
    typeof event.registered_count === 'number' &&
    event.registered_count >= event.capacity;

  const isUnavailable =
    event && (event.status === 'CANCELLED' || new Date(event.date_time) <= new Date());

  return (
    <>
      <StudentNav />
      <div className="event-reg-page">
        {!routeEventId && (
          <div className="event-reg-id-bar">
            <input
              type="text"
              value={eventIdInput}
              onChange={(e) => setEventIdInput(e.target.value)}
              placeholder="Enter Event ID (e.g. 1)"
            />
            <button
              type="button"
              disabled={loadingEvent || !eventIdInput.trim()}
              onClick={() => fetchEventDetails(eventIdInput.trim())}
            >
              {loadingEvent ? 'Loading...' : 'Load Event'}
            </button>
          </div>
        )}

        {error && <div className="event-reg-error">{error}</div>}

        {event ? (
          <>
            <div className="event-reg-header">
              <div>
                <span className="event-reg-badge">{event.category}</span>
                <h2 className="event-reg-title">{event.name}</h2>
              </div>
            </div>

            <div className="event-reg-meta">
              <span>Date &amp; time: {new Date(event.date_time).toLocaleString()}</span>
              <span>Venue: {event.venue}</span>
              {event.organizer_name && <span>Organizer: {event.organizer_name}</span>}
            </div>

            <p className="event-reg-description">{event.description}</p>

            <div className="event-reg-spots">
              <span>Available spots</span>
              <span className={isFull ? 'event-reg-spots-full' : ''}>
                {isFull
                  ? `FULL — ${event.registered_count} / ${event.capacity}`
                  : `${event.registered_count ?? 0} / ${event.capacity} spots`}
              </span>
            </div>
          </>
        ) : (
          !loadingEvent && (
            <div className="event-reg-meta">
              <h2 className="event-reg-title">Event Registration</h2>
              <span>
                Register for an approved event to receive your unique alphanumeric confirmation code.
              </span>
            </div>
          )
        )}

        {!registration ? (
          <button
            type="button"
            className="event-reg-btn"
            disabled={submitting || isFull || isUnavailable || (!event && !eventIdInput.trim())}
            onClick={() => handleRegister(event?.event_id || eventIdInput)}
          >
            {submitting
              ? 'Registering...'
              : isFull
                ? 'Event Full'
                : isUnavailable
                  ? 'Registration Closed'
                  : 'Register for Event'}
          </button>
        ) : (
          <div className="event-reg-confirmation">
            <strong>
              {registration.alreadyRegistered
                ? 'You are already registered for this event!'
                : 'Registration confirmed!'}
            </strong>
            <div>Present this confirmation code at event check-in:</div>
            <div className="event-reg-code-box">{registration.confirmation_code}</div>
            <div style={{ marginTop: '0.5rem', fontSize: '0.85rem' }}>
              Status: <strong>{registration.attendance_status}</strong>
            </div>
          </div>
        )}
      </div>
    </>
  );
}