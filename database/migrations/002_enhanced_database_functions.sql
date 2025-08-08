-- Add updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add triggers for updated_at columns
CREATE TRIGGER update_schools_updated_at BEFORE UPDATE ON schools
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_students_updated_at BEFORE UPDATE ON students
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_classes_updated_at BEFORE UPDATE ON classes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_assignments_updated_at BEFORE UPDATE ON assignments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_attendance_updated_at BEFORE UPDATE ON attendance
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_fees_updated_at BEFORE UPDATE ON fees
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to get school statistics
CREATE OR REPLACE FUNCTION get_school_statistics(school_uuid UUID)
RETURNS TABLE (
    total_students BIGINT,
    total_classes BIGINT,
    total_teachers BIGINT,
    attendance_rate NUMERIC,
    pending_fees NUMERIC,
    overdue_fees NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        (SELECT COUNT(*) FROM students WHERE school_id = school_uuid) as total_students,
        (SELECT COUNT(*) FROM classes WHERE school_id = school_uuid) as total_classes,
        (SELECT COUNT(*) FROM profiles WHERE school_id = school_uuid AND role = 'teacher') as total_teachers,
        (SELECT 
            CASE 
                WHEN COUNT(*) = 0 THEN 0
                ELSE ROUND((COUNT(CASE WHEN status = 'present' THEN 1 END) * 100.0 / COUNT(*)), 2)
            END
            FROM attendance a 
            JOIN students s ON a.student_id = s.id 
            WHERE s.school_id = school_uuid 
            AND a.date >= CURRENT_DATE - INTERVAL '30 days'
        ) as attendance_rate,
        (SELECT COALESCE(SUM(amount), 0) FROM fees WHERE school_id = school_uuid AND status = 'pending') as pending_fees,
        (SELECT COALESCE(SUM(amount), 0) FROM fees WHERE school_id = school_uuid AND status = 'overdue') as overdue_fees;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get recent activities for a school
CREATE OR REPLACE FUNCTION get_recent_activities(school_uuid UUID, limit_count INTEGER DEFAULT 10)
RETURNS TABLE (
    activity_type TEXT,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    metadata JSONB
) AS $$
BEGIN
    RETURN QUERY
    -- Student enrollments
    SELECT 
        'student_enrollment' as activity_type,
        'New student ' || s.first_name || ' ' || s.last_name || ' enrolled in ' || st.grade_level as description,
        s.created_at,
        jsonb_build_object('student_id', st.id, 'grade_level', st.grade_level) as metadata
    FROM profiles s
    JOIN students st ON s.id = st.profile_id
    WHERE s.school_id = school_uuid AND s.role = 'student'
    
    UNION ALL
    
    -- Assignment submissions (mock data for now)
    SELECT 
        'assignment_submitted' as activity_type,
        'Assignment "' || a.title || '" received submissions' as description,
        a.updated_at,
        jsonb_build_object('assignment_id', a.id, 'title', a.title) as metadata
    FROM assignments a
    WHERE a.school_id = school_uuid
    
    UNION ALL
    
    -- Fee payments
    SELECT 
        'fee_payment' as activity_type,
        'Fee payment of $' || f.amount || ' received for ' || f.fee_type as description,
        f.updated_at,
        jsonb_build_object('fee_id', f.id, 'amount', f.amount, 'fee_type', f.fee_type) as metadata
    FROM fees f
    WHERE f.school_id = school_uuid AND f.status = 'paid'
    
    ORDER BY created_at DESC
    LIMIT limit_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to calculate attendance rate for a specific student
CREATE OR REPLACE FUNCTION get_student_attendance_rate(student_uuid UUID, days_back INTEGER DEFAULT 30)
RETURNS NUMERIC AS $$
DECLARE
    attendance_rate NUMERIC;
BEGIN
    SELECT 
        CASE 
            WHEN COUNT(*) = 0 THEN 0
            ELSE ROUND((COUNT(CASE WHEN status = 'present' THEN 1 END) * 100.0 / COUNT(*)), 2)
        END
    INTO attendance_rate
    FROM attendance 
    WHERE student_id = student_uuid 
    AND date >= CURRENT_DATE - INTERVAL '1 day' * days_back;
    
    RETURN COALESCE(attendance_rate, 0);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get class enrollment count
CREATE OR REPLACE FUNCTION get_class_enrollment_count(class_uuid UUID)
RETURNS INTEGER AS $$
DECLARE
    enrollment_count INTEGER;
BEGIN
    -- This would typically involve a student_classes junction table
    -- For now, we'll return a placeholder
    SELECT 0 INTO enrollment_count;
    RETURN enrollment_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Enhanced RLS policies with more granular permissions
DROP POLICY IF EXISTS "Users can view their own school data" ON schools;
CREATE POLICY "Users can access their own school" ON schools
    FOR ALL USING (id IN (
        SELECT school_id FROM profiles WHERE id = auth.uid()
    ));

-- Allow users to create profiles for their school (for admin registration)
CREATE POLICY "Admins can manage profiles in their school" ON profiles
    FOR ALL USING (
        school_id IN (
            SELECT school_id FROM profiles 
            WHERE id = auth.uid() AND role IN ('admin')
        )
        OR id = auth.uid()
    );

-- More granular policies for students
CREATE POLICY "School members can view students" ON students
    FOR SELECT USING (school_id IN (
        SELECT school_id FROM profiles WHERE id = auth.uid()
    ));

CREATE POLICY "Admins and teachers can manage students" ON students
    FOR INSERT USING (school_id IN (
        SELECT school_id FROM profiles 
        WHERE id = auth.uid() AND role IN ('admin', 'teacher')
    ));

CREATE POLICY "Admins and teachers can update students" ON students
    FOR UPDATE USING (school_id IN (
        SELECT school_id FROM profiles 
        WHERE id = auth.uid() AND role IN ('admin', 'teacher')
    ));

-- Policies for classes
CREATE POLICY "School members can view classes" ON classes
    FOR SELECT USING (school_id IN (
        SELECT school_id FROM profiles WHERE id = auth.uid()
    ));

CREATE POLICY "Teachers can manage their classes" ON classes
    FOR ALL USING (
        school_id IN (
            SELECT school_id FROM profiles WHERE id = auth.uid()
        )
        AND (
            teacher_id = auth.uid() 
            OR EXISTS (
                SELECT 1 FROM profiles 
                WHERE id = auth.uid() AND role = 'admin' AND school_id = classes.school_id
            )
        )
    );

-- Add notification system table
CREATE TABLE notifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    school_id UUID REFERENCES schools(id) ON DELETE CASCADE,
    recipient_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) DEFAULT 'info' CHECK (type IN ('info', 'warning', 'error', 'success')),
    read_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_notifications_recipient_id ON notifications(recipient_id);
CREATE INDEX idx_notifications_school_id ON notifications(school_id);
CREATE INDEX idx_notifications_read_at ON notifications(read_at);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own notifications" ON notifications
    FOR SELECT USING (recipient_id = auth.uid());

CREATE POLICY "Admins can create notifications for their school" ON notifications
    FOR INSERT WITH CHECK (school_id IN (
        SELECT school_id FROM profiles 
        WHERE id = auth.uid() AND role = 'admin'
    ));

CREATE TRIGGER update_notifications_updated_at BEFORE UPDATE ON notifications
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Add system settings table
CREATE TABLE system_settings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    school_id UUID REFERENCES schools(id) ON DELETE CASCADE,
    setting_key VARCHAR(100) NOT NULL,
    setting_value JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(school_id, setting_key)
);

CREATE INDEX idx_system_settings_school_id ON system_settings(school_id);
CREATE INDEX idx_system_settings_key ON system_settings(setting_key);

ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School admins can manage settings" ON system_settings
    FOR ALL USING (school_id IN (
        SELECT school_id FROM profiles 
        WHERE id = auth.uid() AND role = 'admin'
    ));

CREATE TRIGGER update_system_settings_updated_at BEFORE UPDATE ON system_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();