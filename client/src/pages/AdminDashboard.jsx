import { Link } from 'react-router';
import DashboardShell from './DashboardShell.jsx';

export default function AdminDashboard() {
  return (
    <DashboardShell title="Admin Dashboard">
      <p>
        <Link to="/admin/pending-events">View Pending Events</Link>
      </p>
      <p>
        <Link to="/admin/registrations">Registrations and attendance across all events</Link>
      </p>
    </DashboardShell>
  );
}