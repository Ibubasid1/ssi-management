import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import StudentNav from '../components/StudentNav.jsx';
import './BrowseEvents.css';

const CATEGORIES = ['SOCIETY_FEST', 'SEMINAR', 'WORKSHOP', 'SPORTS', 'DEPARTMENTAL'];

function prettyCategory(value) {
    return value.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

// "12 Nov 2026, 3:00 PM"
function prettyDate(iso) {
    return new Date(iso).toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    }).replace(',', '');
}

export default function BrowseEvents() {
    const { logout } = useAuth();
    const navigate = useNavigate();

    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [category, setCategory] = useState('');
    const [tag, setTag] = useState('');
    const [date, setDate] = useState('');
    const [filtered, setFiltered] = useState(false);

    async function load(filters = {}) {
        setLoading(true);
        setError('');

        const params = new URLSearchParams();
        if (filters.category) params.set('category', filters.category);
        if (filters.tag?.trim()) params.set('tag', filters.tag.trim());
        if (filters.date) params.set('date', filters.date);
        setFiltered(params.toString() !== '');

        try {
            const res = await fetch(`/api/events?${params}`, {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
            });

            if (res.status === 401) {
                logout();
                navigate('/login', { replace: true });
                return;
            }

            const body = await res.json().catch(() => ({}));

            if (!res.ok) {
                setError(body.message || 'Could not load events. Please try again.');
            } else {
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
        load({ category, tag, date });
    }

    function clearFilters() {
        setCategory('');
        setTag('');
        setDate('');
        load();
    }

    return (
        <>
            <StudentNav />
            <main className="browse-page">
                <div className="browse-head">
                    <h1>Upcoming events</h1>
                    <p className="browse-note">Approved, upcoming events only</p>
                </div>

                <form className="browse-filters" onSubmit={applyFilters}>
                    <select value={category} onChange={(e) => setCategory(e.target.value)}>
                        <option value="">All categories</option>
                        {CATEGORIES.map((c) => (
                            <option key={c} value={c}>{prettyCategory(c)}</option>
                        ))}
                    </select>
                    <input
                        type="text"
                        placeholder="Tag (e.g. tech)"
                        value={tag}
                        onChange={(e) => setTag(e.target.value)}
                    />
                    <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                    <button type="submit" className="filter-apply">Apply filters</button>
                    <button type="button" className="filter-clear" onClick={clearFilters}>Clear</button>
                </form>

                {loading && <p className="browse-state">Loading events...</p>}

                {!loading && error && <p className="browse-error" role="alert">{error}</p>}

                {!loading && !error && events.length === 0 && (
                    <div className="browse-empty">
                        {filtered ? (
                            <>
                                <p className="browse-empty-title">No events match these filters</p>
                                <button type="button" className="filter-clear" onClick={clearFilters}>
                                    Clear filters
                                </button>
                            </>
                        ) : (
                            <>
                                <p className="browse-empty-title">No upcoming events yet</p>
                                <p className="browse-state">
                                    Once organizers create events and an admin approves them, they will show up here.
                                </p>
                            </>
                        )}
                    </div>
                )}

                {!loading && !error && events.length > 0 && (
                    <ul className="browse-grid">
                        {events.map((event) => {
                            const full = event.registered_count >= event.capacity;
                            const remaining = event.capacity - event.registered_count;

                            return (
                                <li key={event.event_id} className="event-tile">
                                    <div className="event-thumb" aria-hidden="true">[ event image ]</div>

                                    <div className="event-body">
                                        <p className="event-badge">{prettyCategory(event.category)}</p>
                                        <h2 className="event-name">{event.name}</h2>

                                        <p className="event-meta">{prettyDate(event.date_time)}</p>
                                        <p className="event-meta">{event.venue}</p>

                                        {event.tags.length > 0 && (
                                            <p className="event-tags">
                                                {event.tags.map((tag) => <span key={tag}>#{tag}</span>)}
                                            </p>
                                        )}

                                        <div className="event-foot">
                                            <span className={full ? 'event-spots is-full' : 'event-spots'}>
                                                {full
                                                    ? `FULL - ${event.registered_count} / ${event.capacity}`
                                                    : `${remaining} / ${event.capacity} spots`}
                                            </span>
                                            <button
                                                type="button"
                                                className="event-view"
                                                disabled
                                                title="Event details is a separate story"
                                            >
                                                View
                                            </button>
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </main>
        </>
    );
}
