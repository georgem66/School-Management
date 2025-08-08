-- Sample seed data for testing EduManage

-- Insert a demo school
INSERT INTO schools (id, name, subdomain, address, phone, email) VALUES
('550e8400-e29b-41d4-a716-446655440000', 'Demo High School', 'demo', '123 Education Street, Learning City, LC 12345', '+1-555-SCHOOL', 'admin@demohighschool.edu');

-- Insert demo profiles (Note: In real implementation, these would be created via Supabase Auth)
INSERT INTO profiles (id, school_id, email, first_name, last_name, role) VALUES
('550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440000', 'admin@demo.com', 'John', 'Smith', 'admin'),
('550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440000', 'teacher@demo.com', 'Sarah', 'Johnson', 'teacher'),
('550e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440000', 'teacher2@demo.com', 'Michael', 'Brown', 'teacher'),
('550e8400-e29b-41d4-a716-446655440004', '550e8400-e29b-41d4-a716-446655440000', 'student@demo.com', 'Emily', 'Davis', 'student'),
('550e8400-e29b-41d4-a716-446655440005', '550e8400-e29b-41d4-a716-446655440000', 'student2@demo.com', 'James', 'Wilson', 'student'),
('550e8400-e29b-41d4-a716-446655440006', '550e8400-e29b-41d4-a716-446655440000', 'parent@demo.com', 'Robert', 'Davis', 'parent'),
('550e8400-e29b-41d4-a716-446655440007', '550e8400-e29b-41d4-a716-446655440000', 'parent2@demo.com', 'Lisa', 'Wilson', 'parent');

-- Insert demo students
INSERT INTO students (id, school_id, profile_id, student_id, grade_level, date_of_birth, parent_id) VALUES
('550e8400-e29b-41d4-a716-446655440010', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440004', 'STU001', 'Grade 10', '2008-05-15', '550e8400-e29b-41d4-a716-446655440006'),
('550e8400-e29b-41d4-a716-446655440011', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440005', 'STU002', 'Grade 11', '2007-08-22', '550e8400-e29b-41d4-a716-446655440007');

-- Insert demo classes
INSERT INTO classes (id, school_id, name, grade_level, subject, teacher_id, schedule) VALUES
('550e8400-e29b-41d4-a716-446655440020', '550e8400-e29b-41d4-a716-446655440000', 'Mathematics 10A', 'Grade 10', 'Mathematics', '550e8400-e29b-41d4-a716-446655440002', '{"monday": "09:00-10:00", "wednesday": "09:00-10:00", "friday": "09:00-10:00"}'),
('550e8400-e29b-41d4-a716-446655440021', '550e8400-e29b-41d4-a716-446655440000', 'English 11B', 'Grade 11', 'English', '550e8400-e29b-41d4-a716-446655440003', '{"tuesday": "10:00-11:00", "thursday": "10:00-11:00"}'),
('550e8400-e29b-41d4-a716-446655440022', '550e8400-e29b-41d4-a716-446655440000', 'Science 10A', 'Grade 10', 'Science', '550e8400-e29b-41d4-a716-446655440002', '{"monday": "11:00-12:00", "wednesday": "11:00-12:00", "friday": "11:00-12:00"}');

-- Insert demo assignments
INSERT INTO assignments (id, school_id, class_id, title, description, due_date, total_points) VALUES
('550e8400-e29b-41d4-a716-446655440030', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440020', 'Algebra Quiz 1', 'Basic algebraic equations and problem solving', '2024-09-15 23:59:59', 50),
('550e8400-e29b-41d4-a716-446655440031', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440021', 'Shakespeare Essay', 'Analyze themes in Romeo and Juliet', '2024-09-20 23:59:59', 100),
('550e8400-e29b-41d4-a716-446655440032', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440022', 'Chemistry Lab Report', 'Document findings from acid-base experiment', '2024-09-18 23:59:59', 75);

-- Insert demo attendance records
INSERT INTO attendance (school_id, student_id, date, status) VALUES
('550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440010', '2024-08-01', 'present'),
('550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440010', '2024-08-02', 'present'),
('550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440010', '2024-08-03', 'absent'),
('550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440011', '2024-08-01', 'present'),
('550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440011', '2024-08-02', 'tardy'),
('550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440011', '2024-08-03', 'present');

-- Insert demo fees
INSERT INTO fees (school_id, student_id, fee_type, amount, due_date, status) VALUES
('550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440010', 'Tuition Fee', 1500.00, '2024-09-01', 'pending'),
('550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440010', 'Activity Fee', 200.00, '2024-09-15', 'paid'),
('550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440011', 'Tuition Fee', 1500.00, '2024-09-01', 'paid'),
('550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440011', 'Lab Fee', 150.00, '2024-09-10', 'overdue');