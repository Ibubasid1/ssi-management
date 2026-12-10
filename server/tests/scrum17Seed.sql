INSERT INTO users (id, name, email, password_hash, role)
VALUES
(101, 'Test Student One', 'student101@example.com', 'test', 'STUDENT'),
(102, 'Test Student Two', 'student102@example.com', 'test', 'STUDENT'),
(103, 'Test Organizer', 'organizer103@example.com', 'test', 'ORGANIZER');

INSERT INTO events
(id, organizer_id, name, description, category, date_time, venue, capacity, status)
VALUES
(201, 103, 'Tech Workshop', 'Technology workshop', 'WORKSHOP',
 '2027-01-15 10:00:00+05', 'Main Campus', 50, 'APPROVED'),
(202, 103, 'Sports Festival', 'University sports festival', 'SPORTS',
 '2027-02-20 14:00:00+05', 'Sports Ground', 100, 'APPROVED');

INSERT INTO registrations
(event_id, user_id, confirmation_code, status)
VALUES
(201, 101, 'TECH101', 'REGISTERED'),
(202, 101, 'SPORT101', 'CHECKED_IN'),
(201, 102, 'TECH102', 'REGISTERED');
