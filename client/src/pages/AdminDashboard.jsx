
import { Link } from 'react-router';
import DashboardShell from './DashboardShell.jsx';

export default function AdminDashboard() {
  return (
    <DashboardShell title="Admin Dashboard">
      <Link to="/admin/pending-events">View Pending Events</Link>
    </DashboardShell>
  );
}
