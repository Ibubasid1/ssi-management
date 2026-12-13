
import { Link } from 'react-router';
import DashboardShell from './DashboardShell.jsx';

export default function AdminDashboard() {
  return (
    <DashboardShell title="Admin Dashboard">
      <p>Approve organizers, verify accounts, oversee all events. (To be built.)</p>
      <Link to="/admin/pending-events">View Pending Events</Link>
    </DashboardShell>
  );
}
