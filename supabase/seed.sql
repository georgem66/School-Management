-- EduManage — demo seed data (applied by `supabase db reset`)
-- Every account uses the password: demo1234
-- admin@demo.com · teacher@demo.com · student@demo.com · parent@demo.com

begin;

create temp table _seed_users (
  id uuid primary key,
  email text not null,
  first_name text not null,
  last_name text not null,
  role public.user_role not null
);

insert into _seed_users (id, email, first_name, last_name, role) values
  ('10000000-0000-4000-8000-000000000001', 'admin@demo.com',    'Amara',   'Okafor',    'admin'),
  ('10000000-0000-4000-8000-000000000002', 'teacher@demo.com',  'Daniel',  'Mensah',    'teacher'),
  ('10000000-0000-4000-8000-000000000003', 'teacher2@demo.com', 'Sofia',   'Alvarez',   'teacher'),
  ('10000000-0000-4000-8000-000000000004', 'parent@demo.com',   'Naledi',  'Dlamini',   'parent'),
  ('10000000-0000-4000-8000-000000000005', 'parent2@demo.com',  'James',   'Whitfield', 'parent'),
  ('10000000-0000-4000-8000-000000000006', 'parent3@demo.com',  'Rosa',    'Rossi',     'parent'),
  ('10000000-0000-4000-8000-000000000007', 'parent4@demo.com',  'Yusuf',   'Bello',     'parent'),
  ('10000000-0000-4000-8000-000000000008', 'parent5@demo.com',  'Anika',   'Nair',      'parent'),
  ('10000000-0000-4000-8000-000000000009', 'parent6@demo.com',  'Omar',    'Al-Sayed',  'parent'),
  ('20000000-0000-4000-8000-000000000001', 'student@demo.com',  'Thandiwe','Dlamini',   'student'),
  ('20000000-0000-4000-8000-000000000002', 'student2@demo.com', 'Liam',    'Whitfield', 'student'),
  ('20000000-0000-4000-8000-000000000003', 'student3@demo.com', 'Aisha',   'Bello',     'student'),
  ('20000000-0000-4000-8000-000000000004', 'student4@demo.com', 'Noah',    'Kim',       'student'),
  ('20000000-0000-4000-8000-000000000005', 'student5@demo.com', 'Mateo',   'Rossi',     'student'),
  ('20000000-0000-4000-8000-000000000006', 'student6@demo.com', 'Zanele',  'Ndlovu',    'student'),
  ('20000000-0000-4000-8000-000000000007', 'student7@demo.com', 'Priya',   'Nair',      'student'),
  ('20000000-0000-4000-8000-000000000008', 'student8@demo.com', 'Fatima',  'Al-Sayed',  'student');

-- Auth users (bcrypt password via pgcrypto) ──────────────────
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, is_sso_user, is_anonymous,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000',
  u.id,
  'authenticated',
  'authenticated',
  u.email,
  extensions.crypt('demo1234', extensions.gen_salt('bf', 10)),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('first_name', u.first_name, 'last_name', u.last_name, 'role', u.role::text, 'email_verified', true),
  now() - interval '60 days',
  now() - interval '60 days',
  false,
  false,
  '',
  '',
  '',
  ''
from _seed_users u;

insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select
  u.id::text,
  u.id,
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true, 'phone_verified', false),
  'email',
  now() - interval '1 day',
  now() - interval '60 days',
  now() - interval '60 days'
from _seed_users u;

-- School ─────────────────────────────────────────────────────
insert into public.schools (id, name, subdomain, email, phone, address, currency, timezone, created_at)
values (
  '11111111-1111-4111-8111-111111111111',
  'Maplewood Academy',
  'maplewood',
  'office@maplewood.example',
  '+1 (555) 014-2200',
  '18 Cedar Street, Maplewood',
  'USD',
  'UTC',
  now() - interval '60 days'
);

-- Profiles ───────────────────────────────────────────────────
insert into public.profiles (id, school_id, email, first_name, last_name, role, created_at)
select u.id, '11111111-1111-4111-8111-111111111111', u.email, u.first_name, u.last_name, u.role, now() - interval '60 days'
from _seed_users u;

-- Students ───────────────────────────────────────────────────
insert into public.students (id, school_id, profile_id, student_number, grade_level, date_of_birth, address, created_at) values
  ('30000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', '20000000-0000-4000-8000-000000000001', 'MW-2026-001', 'Grade 10', '2010-03-14', '18 Cedar Street, Maplewood', now() - interval '55 days'),
  ('30000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', '20000000-0000-4000-8000-000000000002', 'MW-2026-002', 'Grade 10', '2010-07-22', '18 Cedar Street, Maplewood', now() - interval '55 days'),
  ('30000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', '20000000-0000-4000-8000-000000000003', 'MW-2026-003', 'Grade 9',  '2011-01-09', null, now() - interval '55 days'),
  ('30000000-0000-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111', '20000000-0000-4000-8000-000000000004', 'MW-2026-004', 'Grade 9',  '2011-05-30', null, now() - interval '55 days'),
  ('30000000-0000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111111', '20000000-0000-4000-8000-000000000005', 'MW-2026-005', 'Grade 10', '2010-11-02', null, now() - interval '55 days'),
  ('30000000-0000-4000-8000-000000000006', '11111111-1111-4111-8111-111111111111', '20000000-0000-4000-8000-000000000006', 'MW-2026-006', 'Grade 10', '2010-09-18', null, now() - interval '55 days'),
  ('30000000-0000-4000-8000-000000000007', '11111111-1111-4111-8111-111111111111', '20000000-0000-4000-8000-000000000007', 'MW-2026-007', 'Grade 11', '2009-12-05', null, now() - interval '55 days'),
  ('30000000-0000-4000-8000-000000000008', '11111111-1111-4111-8111-111111111111', '20000000-0000-4000-8000-000000000008', 'MW-2026-008', 'Grade 11', '2009-06-27', null, now() - interval '55 days');

insert into public.student_parents (student_id, parent_id, relationship) values
  ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000004', 'Mother'),
  ('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000005', 'Father'),
  ('30000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000006', 'Mother'),
  ('30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000007', 'Father'),
  ('30000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000008', 'Mother'),
  ('30000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000009', 'Father');

-- Classes ────────────────────────────────────────────────────
insert into public.classes (id, school_id, name, subject, grade_level, teacher_id, room, schedule, created_at) values
  ('40000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'Algebra II', 'Mathematics', 'Grade 10', '10000000-0000-4000-8000-000000000002', 'Room 204', '[{"day":"Mon","start":"09:00","end":"10:00"},{"day":"Wed","start":"09:00","end":"10:00"},{"day":"Fri","start":"09:00","end":"10:00"}]'::jsonb, now() - interval '50 days'),
  ('40000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'Physics Foundations', 'Science', 'Grade 10', '10000000-0000-4000-8000-000000000002', 'Lab 2', '[{"day":"Tue","start":"10:15","end":"11:30"},{"day":"Thu","start":"10:15","end":"11:30"}]'::jsonb, now() - interval '50 days'),
  ('40000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', 'Literature & Composition', 'English', 'Grade 10', '10000000-0000-4000-8000-000000000003', 'Room 112', '[{"day":"Mon","start":"11:00","end":"12:15"},{"day":"Wed","start":"11:00","end":"12:15"}]'::jsonb, now() - interval '50 days'),
  ('40000000-0000-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111', 'World History', 'Humanities', 'Grade 10', '10000000-0000-4000-8000-000000000003', 'Room 108', '[{"day":"Tue","start":"13:00","end":"14:15"},{"day":"Thu","start":"13:00","end":"14:15"}]'::jsonb, now() - interval '50 days'),
  ('40000000-0000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111111', 'Pre-Algebra', 'Mathematics', 'Grade 9', '10000000-0000-4000-8000-000000000002', 'Room 204', '[{"day":"Mon","start":"08:00","end":"09:00"},{"day":"Wed","start":"08:00","end":"09:00"},{"day":"Fri","start":"08:00","end":"09:00"}]'::jsonb, now() - interval '50 days'),
  ('40000000-0000-4000-8000-000000000006', '11111111-1111-4111-8111-111111111111', 'Creative Writing', 'English', 'Grade 11', '10000000-0000-4000-8000-000000000003', 'Room 112', '[{"day":"Fri","start":"10:15","end":"12:00"}]'::jsonb, now() - interval '45 days');

insert into public.class_students (class_id, student_id, enrolled_at)
select c.id, s.id, now() - interval '45 days'
from public.classes c
join public.students s on s.school_id = c.school_id
where (c.name in ('Algebra II', 'Physics Foundations', 'Literature & Composition', 'World History') and s.grade_level = 'Grade 10')
   or (c.name = 'Pre-Algebra' and s.grade_level = 'Grade 9')
   or (c.name = 'Creative Writing' and s.grade_level = 'Grade 11');

-- Assignments ────────────────────────────────────────────────
insert into public.assignments (id, school_id, class_id, title, description, due_date, total_points, created_by, created_at) values
  ('50000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', '40000000-0000-4000-8000-000000000001', 'Quadratic Functions Problem Set', 'Complete exercises 4.2–4.5 in the workbook. Show your working for each graph.', now() + interval '3 days', 50, '10000000-0000-4000-8000-000000000002', now() - interval '14 days'),
  ('50000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', '40000000-0000-4000-8000-000000000001', 'Unit 2 Quiz Corrections', 'Rework every question you missed on the Unit 2 quiz and write a short reflection.', now() - interval '3 days', 20, '10000000-0000-4000-8000-000000000002', now() - interval '13 days'),
  ('50000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', '40000000-0000-4000-8000-000000000002', 'Newton''s Laws Lab Report', 'Write up the trolley experiment: aim, method, results table and a conclusion linking to Newton''s second law.', now() + interval '5 days', 100, '10000000-0000-4000-8000-000000000002', now() - interval '12 days'),
  ('50000000-0000-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111', '40000000-0000-4000-8000-000000000003', 'Comparative Essay — First Draft', 'Draft a 900-word comparison of two texts studied this term. Bring a printed copy to workshop.', now() + interval '7 days', 80, '10000000-0000-4000-8000-000000000003', now() - interval '11 days'),
  ('50000000-0000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111111', '40000000-0000-4000-8000-000000000004', 'Primary Source Analysis', 'Analyse the 1919 treaty excerpt in 500 words: origin, purpose, value and limitation.', now() - interval '2 days', 40, '10000000-0000-4000-8000-000000000003', now() - interval '10 days'),
  ('50000000-0000-4000-8000-000000000006', '11111111-1111-4111-8111-111111111111', '40000000-0000-4000-8000-000000000005', 'Fraction Operations Worksheet', 'Complete sections A and B on adding and subtracting fractions with unlike denominators.', now() + interval '2 days', 25, '10000000-0000-4000-8000-000000000002', now() - interval '9 days'),
  ('50000000-0000-4000-8000-000000000007', '11111111-1111-4111-8111-111111111111', '40000000-0000-4000-8000-000000000005', 'Patterns & Sequences Mini-Project', 'Find a real-world pattern, represent it as a sequence and explain the rule in a one-page poster.', now() + interval '9 days', 60, '10000000-0000-4000-8000-000000000002', now() - interval '8 days'),
  ('50000000-0000-4000-8000-000000000008', '11111111-1111-4111-8111-111111111111', '40000000-0000-4000-8000-000000000006', 'Short Story Workshop Draft', 'Bring a 1,200-word short story with a strong opening and a clear turning point for peer review.', now() + interval '6 days', 100, '10000000-0000-4000-8000-000000000003', now() - interval '7 days'),
  ('50000000-0000-4000-8000-000000000009', '11111111-1111-4111-8111-111111111111', '40000000-0000-4000-8000-000000000002', 'Motion Graphing Lab', 'Plot the distance–time data from the hallway experiment and annotate two gradients.', now() - interval '6 days', 50, '10000000-0000-4000-8000-000000000002', now() - interval '6 days'),
  ('50000000-0000-4000-8000-000000000010', '11111111-1111-4111-8111-111111111111', '40000000-0000-4000-8000-000000000003', 'Poetry Close Reading', 'Choose one poem from the anthology and write a close reading focusing on imagery and tone.', now() + interval '12 days', 30, '10000000-0000-4000-8000-000000000003', now() - interval '5 days');

-- Attendance: 12 most recent school days for every enrolment ─
insert into public.attendance (school_id, class_id, student_id, date, status, recorded_by, created_at)
select
  '11111111-1111-4111-8111-111111111111'::uuid,
  cs.class_id,
  cs.student_id,
  d.day,
  case
    when h.bucket < 8 then 'absent'::public.attendance_status
    when h.bucket < 19 then 'tardy'::public.attendance_status
    else 'present'::public.attendance_status
  end,
  c.teacher_id,
  d.day::timestamptz + interval '12 hours'
from public.class_students cs
join public.classes c on c.id = cs.class_id
cross join lateral (
  select gs::date as day
  from generate_series(current_date - 17, current_date - 1, interval '1 day') gs
  where extract(isodow from gs) < 6
) d
cross join lateral (
  select (('x' || substr(md5(cs.class_id::text || d.day::text || cs.student_id::text), 1, 7))::bit(28)::int) % 100 as bucket
) h;

-- Fees: 3 per student (one paid, some overdue, rest pending) ─
with numbered as (
  select s.id as student_id, row_number() over (order by s.student_number) as rn
  from public.students s
  where s.school_id = '11111111-1111-4111-8111-111111111111'
)
insert into public.fees (school_id, student_id, title, amount, due_date, status, paid_at, created_at)
select '11111111-1111-4111-8111-111111111111'::uuid, n.student_id, 'Term 1 Tuition', 1200.00, current_date - 35, 'paid'::public.fee_status, now() - interval '38 days', now() - interval '50 days' from numbered n
union all
select '11111111-1111-4111-8111-111111111111'::uuid, n.student_id, 'Term 2 Tuition', 1200.00,
  case when n.rn <= 3 then current_date - 4 else current_date + 12 end, 'pending'::public.fee_status, null, now() - interval '20 days' from numbered n
union all
select '11111111-1111-4111-8111-111111111111'::uuid, n.student_id, 'Lab & Activities Fee', 150.00, current_date + 20, 'pending'::public.fee_status, null, now() - interval '20 days' from numbered n;

-- Messages ───────────────────────────────────────────────────
insert into public.messages (id, school_id, sender_id, recipient_id, subject, body, read_at, created_at) values
  ('60000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000002', 'Question about Thandiwe''s math progress', E'Hi Mr. Mensah,\n\nI noticed Thandiwe found the last quadratics quiz challenging. Is there anything she should focus on at home before the problem set is due?\n\nThank you,\nNaledi', now() - interval '36 hours', now() - interval '2 days'),
  ('60000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000004', 'Re: Question about Thandiwe''s math progress', E'Hi Naledi,\n\nThanks for reaching out. Thandiwe''s understanding of factoring is solid — the quiz slipped mostly on graphing signs. The problem set due this week targets exactly that. Fifteen minutes of practice a night will help.\n\nBest,\nDaniel Mensah', null, now() - interval '1 day'),
  ('60000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 'Term 2 department check-in', E'Hello Daniel,\n\nCould you send a short update on the Grade 10 maths scheme of work before Friday? I''d like to include it in the board summary.\n\nAmara', now() - interval '2 days 19 hours', now() - interval '3 days'),
  ('60000000-0000-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Lab supplies request for Physics', E'Hi Amara,\n\nWe are running low on dynamics trolleys and timers before the Newton''s laws practical. Could we order two replacement sets?\n\nDaniel', null, now() - interval '12 hours'),
  ('60000000-0000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', 'Update to Liam''s contact details', E'Good afternoon,\n\nWe have moved house. Our new address is 42 Willow Lane, Maplewood. Please update Liam''s record when you have a moment.\n\nJames Whitfield', null, now() - interval '5 hours'),
  ('60000000-0000-4000-8000-000000000006', '11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000001', 'Great work on your essay draft', E'Thandiwe — your opening paragraph in the comparative essay draft is excellent. Keep that clarity in the next section.\n\nMs. Alvarez', null, now() - interval '9 hours'),
  ('60000000-0000-4000-8000-000000000007', '11111111-1111-4111-8111-111111111111', '20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 'Extra help with quadratics', E'Hi Mr. Mensah,\n\nCould I come to the Wednesday lunchtime clinic to go over graphing quadratics before the problem set is due?\n\nThandiwe', now() - interval '15 hours', now() - interval '17 hours'),
  ('60000000-0000-4000-8000-000000000008', '11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000004', 'Term 2 fee schedule', E'Dear parents,\n\nTerm 2 tuition statements are now available on your parent portal. The payment window closes in two weeks.\n\nMaplewood Academy Office', now() - interval '3 days 19 hours', now() - interval '4 days');

-- Announcements ──────────────────────────────────────────────
insert into public.announcements (id, school_id, author_id, title, body, priority, audience, pinned, created_at) values
  ('70000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000001', 'Welcome back — Term 2 key dates', 'Term 2 begins on Monday. Parent–teacher conferences are in week four, and the mid-term break starts at the end of week six. Please check the calendar on your portal for class-specific deadlines.', 'normal', array['admin','teacher','student','parent']::public.user_role[], true, now() - interval '7 days'),
  ('70000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000001', 'Science Fair registration is open', 'Students in Grades 9–11 can now register a project for this year''s Maplewood Science Fair. Projects can be individual or in pairs. Talk to your science teacher before the end of next week.', 'high', array['student','parent']::public.user_role[], false, now() - interval '3 days'),
  ('70000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000003', 'Staff meeting — Friday 15:00', 'Short staff meeting in the library on Friday afternoon to review Term 2 assessments and moderation plans.', 'normal', array['admin','teacher']::public.user_role[], false, now() - interval '2 days'),
  ('70000000-0000-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000001', 'Term 2 fee reminders', 'A reminder that Term 2 tuition balances are due this month. Statements can be viewed under Fees in the parent portal. Please contact the school office if you need a payment plan.', 'normal', array['parent']::public.user_role[], false, now() - interval '1 day');

-- Activity feed ──────────────────────────────────────────────
insert into public.activity_logs (id, school_id, actor_id, action, entity, entity_id, summary, created_at) values
  ('80000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000001', 'announcement.created', 'announcement', '70000000-0000-4000-8000-000000000001', 'Posted announcement “Welcome back — Term 2 key dates”', now() - interval '7 days'),
  ('80000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000001', 'student.created', 'student', '30000000-0000-4000-8000-000000000008', 'Added Fatima Al-Sayed (Grade 11)', now() - interval '6 days'),
  ('80000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000003', 'assignment.created', 'assignment', '50000000-0000-4000-8000-000000000008', 'Created “Short Story Workshop Draft” for Creative Writing', now() - interval '5 days'),
  ('80000000-0000-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000002', 'attendance.saved', 'attendance', '40000000-0000-4000-8000-000000000001', 'Recorded attendance for Algebra II', now() - interval '1 day'),
  ('80000000-0000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000001', 'fee.created', 'fee', '30000000-0000-4000-8000-000000000001', 'Assigned Lab & Activities Fee to the Grade 10 cohort', now() - interval '20 days'),
  ('80000000-0000-4000-8000-000000000006', '11111111-1111-4111-8111-111111111111', '10000000-0000-4000-8000-000000000001', 'message.sent', 'message', '60000000-0000-4000-8000-000000000008', 'Sent Term 2 fee schedule to parents', now() - interval '4 days');

drop table _seed_users;

commit;
