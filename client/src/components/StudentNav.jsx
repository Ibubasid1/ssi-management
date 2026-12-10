import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import './StudentNav.css';

/**
 * Top bar for student screens, per the wireframes.
 * "My registrations" has no route yet, so it is shown but not clickable.
 */
export default function StudentNav() {
    const { user, logout } = useAuth();
    const { pathname } = useLocation();
    const navigate = useNavigate();

    function handleLogout() {
        logout();
        navigate('/login', { replace: true });
    }

    return (
        <header className="stu-nav">
            <div className="stu-nav-inner">
                <span className="stu-nav-brand">SSI MANAGEMENT</span>

                <nav className="stu-nav-links">
                    <Link
                        to="/student"
                        className={pathname === '/student' ? 'stu-nav-link is-active' : 'stu-nav-link'}
                    >
                        Browse events
                    </Link>
                    <span className="stu-nav-link is-disabled" title="Not built yet">My registrations</span>
                </nav>

                <div className="stu-nav-right">
                    <span className="stu-nav-role">{user?.role === 'STUDENT' ? 'Student' : user?.role}</span>
                    <button type="button" className="stu-nav-logout" onClick={handleLogout}>Log out</button>
                </div>
            </div>
        </header>
    );
}
