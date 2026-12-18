import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import './ReviewEvent.css';

export default function ReviewEvent() {
    const { id } = useParams();
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const [comment, setComment] = useState('');
    const [message, setMessage] = useState('');
    const [outcome, setOutcome] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    function handleLogout() {
        logout();
        navigate('/login', { replace: true });
    }

    async function review(decision) {
        setMessage('');
        setSubmitting(true);

        try {
            const res = await fetch(`/api/admin/events/${id}/review`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${localStorage.getItem('token')}`,
                },
                body: JSON.stringify({ decision, comment }),
            });

            const body = await res.json().catch(() => ({}));

            if (res.status === 401) {
                logout();
                navigate('/login', { replace: true });
                return;
            }

            if (!res.ok) {
                setMessage(body.message || 'Could not record the decision. Please try again.');
                setSubmitting(false);
                return;
            }

            setOutcome(body.data.status);
        } catch {
            setMessage('Could not reach the server. Please try again.');
            setSubmitting(false);
        }
    }

    return (
        <>
            <header className="adm-nav">
                <div className="adm-nav-inner">
                    <span className="adm-nav-brand">SSI MANAGEMENT</span>
                    <Link to="/admin" className="adm-nav-back">&larr; Back to queue</Link>
                    <div className="adm-nav-right">
                        <span className="adm-nav-role">{user?.role === 'ADMIN' ? 'Admin' : user?.role}</span>
                        <button type="button" className="adm-nav-logout" onClick={handleLogout}>Log out</button>
                    </div>
                </div>
            </header>

            <main className="review-page">
                <div className="review-title">
                    <h1>Review event</h1>
                    <span className={outcome ? `review-pill is-${outcome.toLowerCase()}` : 'review-pill'}>
                        {outcome ? outcome.charAt(0) + outcome.slice(1).toLowerCase() : 'Pending'}
                    </span>
                </div>

                <div className="review-layout">
                    <section className="review-card">
                        <p className="review-label">Details</p>
                        {/* The detail panel in the wireframe is filled from GET /events/{id}
                            (API doc 2.2), which is a separate story and not built yet. */}
                        <p className="review-placeholder">
                            Event #{id}
                        </p>
                        <p className="review-note">
                            Name, organizer, date, venue, capacity and description come from
                            <code> GET /events/{'{id}'}</code> (2.2), which is not implemented yet.
                        </p>
                    </section>

                    <aside className="review-card review-decision">
                        <p className="review-label">Decision</p>

                        {message && <p className="review-error" role="alert">{message}</p>}

                        {outcome ? (
                            <>
                                <p className="review-done" role="status">
                                    Event {outcome === 'APPROVED' ? 'approved' : 'rejected'}. The organizer has been
                                    notified by email.
                                </p>
                                <button type="button" className="review-secondary" onClick={() => navigate('/admin')}>
                                    Back to queue
                                </button>
                            </>
                        ) : (
                            <>
                                <label htmlFor="comment">Comment <span className="review-optional">(optional)</span></label>
                                <textarea
                                    id="comment"
                                    rows="5"
                                    placeholder="Reason / note - emailed to the organizer"
                                    value={comment}
                                    onChange={(e) => setComment(e.target.value)}
                                    disabled={submitting}
                                />

                                <button
                                    type="button"
                                    className="review-approve"
                                    onClick={() => review('APPROVED')}
                                    disabled={submitting}
                                >
                                    {submitting ? 'Saving...' : '✓ Approve'}
                                </button>

                                <button
                                    type="button"
                                    className="review-reject"
                                    onClick={() => review('REJECTED')}
                                    disabled={submitting}
                                >
                                    {submitting ? 'Saving...' : '✕ Reject'}
                                </button>
                            </>
                        )}
                    </aside>
                </div>

                <p className="review-footnote">
                    The optional comment is emailed to the organizer either way. On approve, the event becomes
                    visible to students; on reject it stays hidden. Only works while the status is Pending and
                    the event date has not passed.
                </p>
            </main>
        </>
    );
}
