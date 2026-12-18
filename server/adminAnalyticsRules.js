// Totals for 4.4 GET /admin/registrations, built from the rows the route returns.
// attendance_rate = attended / (attended + no_show), as a whole percentage;
// null until at least one event day has finished.
export function summarizeAttendance(registrations) {
  const summary = {
    total_registrations: registrations.length,
    registered: 0,
    attended: 0,
    no_show: 0,
    attendance_rate: null,
  };

  for (const registration of registrations) {
    if (registration.attendance_status === 'ATTENDED') summary.attended += 1;
    else if (registration.attendance_status === 'NO_SHOW') summary.no_show += 1;
    else summary.registered += 1;
  }

  const finished = summary.attended + summary.no_show;
  if (finished > 0) {
    summary.attendance_rate = Math.round((summary.attended / finished) * 100);
  }

  return summary;
}
