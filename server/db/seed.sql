INSERT INTO users (name, email, password_hash, role, verified, code, code_expiry_time) VALUES
('System Admin', 'admin@ssi.edu.pk', '$2b$10$rwW7ycgk27kDGdsvoVl5hewLFHOXnCZGJRxWxWLtw4aTlSOlANrU6', 'ADMIN', true, NULL, NULL),
('Event Organizer', 'organizer@ssi.edu.pk', '$2b$10$qhGM9XH.oCe.prmOspJOTufPPAmi1LItD1AIeGPU0jAAwZGEJHxSO', 'ORGANIZER', true, NULL, NULL),
('Test Student', 'student@ssi.edu.pk', '$2b$10$gGZilzLJE6FRKEJn.uktQ.vND3V3E3L4a1mp6TnZNUCI8bbePCKSa', 'STUDENT', true, NULL, NULL),
('Pending Student', 'pending@ssi.edu.pk', '$2b$10$gGZilzLJE6FRKEJn.uktQ.vND3V3E3L4a1mp6TnZNUCI8bbePCKSa', 'STUDENT', false, 123456, NOW() + interval '10 years');

INSERT INTO events (organizer_id, name, description, category, tags, date_time, venue, capacity, status)
SELECT id, 'Tech Society Fest', 'Annual tech fest', 'SOCIETY_FEST', '{tech,annual}', NOW() + INTERVAL '3 hours', 'Main Auditorium', 50, 'APPROVED'
FROM users WHERE email = 'organizer@ssi.edu.pk';
INSERT INTO events (organizer_id, name, description, category, tags, date_time, venue, capacity, status)
SELECT id, 'AI Ethics Seminar', 'Talk on AI ethics', 'SEMINAR', '{ai}', NOW() + INTERVAL '5 days', 'Seminar Hall B', 30, 'APPROVED'
FROM users WHERE email = 'organizer@ssi.edu.pk';