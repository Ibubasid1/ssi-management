import { Link } from 'react-router';
import DashboardShell from './DashboardShell.jsx';

export default function StudentDashboard() {
  return (
    <DashboardShell title="Student Dashboard">
      <p>Browse and register for university events. (To be built.)</p>
      <Link to="/student/registrations">My Registrations</Link>
    </DashboardShell>
  );
}
