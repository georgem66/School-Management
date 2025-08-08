-- Activity logs table for audit trail
CREATE TABLE activity_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    school_id UUID REFERENCES schools(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    resource VARCHAR(100) NOT NULL,
    resource_id UUID,
    metadata JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_activity_logs_school_id ON activity_logs(school_id);
CREATE INDEX idx_activity_logs_user_id ON activity_logs(user_id);
CREATE INDEX idx_activity_logs_action ON activity_logs(action);
CREATE INDEX idx_activity_logs_resource ON activity_logs(resource);
CREATE INDEX idx_activity_logs_created_at ON activity_logs(created_at);

ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view activity logs for their school" ON activity_logs
    FOR SELECT USING (school_id IN (
        SELECT school_id FROM profiles WHERE id = auth.uid()
    ));

CREATE POLICY "System can insert activity logs" ON activity_logs
    FOR INSERT WITH CHECK (true);

-- Email templates table
CREATE TABLE email_templates (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    school_id UUID REFERENCES schools(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    body_html TEXT NOT NULL,
    body_text TEXT,
    template_variables JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(school_id, name)
);

CREATE INDEX idx_email_templates_school_id ON email_templates(school_id);
CREATE INDEX idx_email_templates_name ON email_templates(name);

ALTER TABLE email_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School admins can manage email templates" ON email_templates
    FOR ALL USING (school_id IN (
        SELECT school_id FROM profiles 
        WHERE id = auth.uid() AND role = 'admin'
    ));

CREATE TRIGGER update_email_templates_updated_at BEFORE UPDATE ON email_templates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default email templates
INSERT INTO email_templates (school_id, name, subject, body_html, body_text, template_variables) 
SELECT 
    s.id as school_id,
    'welcome_student' as name,
    'Welcome to {{school_name}}' as subject,
    '<h2>Welcome {{student_name}}!</h2><p>Your student account has been created at {{school_name}}.</p><p>Student ID: {{student_id}}</p>' as body_html,
    'Welcome {{student_name}}! Your student account has been created at {{school_name}}. Student ID: {{student_id}}' as body_text,
    '{"student_name": "text", "school_name": "text", "student_id": "text"}' as template_variables
FROM schools s;

-- Communication messages table  
CREATE TABLE messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    school_id UUID REFERENCES schools(id) ON DELETE CASCADE,
    sender_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    recipient_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    subject VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMP WITH TIME ZONE,
    parent_message_id UUID REFERENCES messages(id),
    attachments JSONB DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_messages_school_id ON messages(school_id);
CREATE INDEX idx_messages_sender_id ON messages(sender_id);
CREATE INDEX idx_messages_recipient_id ON messages(recipient_id);
CREATE INDEX idx_messages_is_read ON messages(is_read);
CREATE INDEX idx_messages_created_at ON messages(created_at);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their messages" ON messages
    FOR SELECT USING (
        (sender_id = auth.uid() OR recipient_id = auth.uid())
        AND school_id IN (
            SELECT school_id FROM profiles WHERE id = auth.uid()
        )
    );

CREATE POLICY "Users can send messages within their school" ON messages
    FOR INSERT WITH CHECK (
        sender_id = auth.uid()
        AND school_id IN (
            SELECT school_id FROM profiles WHERE id = auth.uid()
        )
        AND recipient_id IN (
            SELECT id FROM profiles 
            WHERE school_id = messages.school_id
        )
    );

CREATE POLICY "Users can update their own messages" ON messages
    FOR UPDATE USING (sender_id = auth.uid() OR recipient_id = auth.uid());

CREATE TRIGGER update_messages_updated_at BEFORE UPDATE ON messages
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- School announcements table
CREATE TABLE announcements (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    school_id UUID REFERENCES schools(id) ON DELETE CASCADE,
    author_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    priority VARCHAR(20) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
    target_audience JSONB DEFAULT '{"roles": ["admin", "teacher", "student", "parent"]}',
    publish_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE,
    is_published BOOLEAN DEFAULT false,
    attachments JSONB DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_announcements_school_id ON announcements(school_id);
CREATE INDEX idx_announcements_author_id ON announcements(author_id);
CREATE INDEX idx_announcements_is_published ON announcements(is_published);
CREATE INDEX idx_announcements_publish_at ON announcements(publish_at);
CREATE INDEX idx_announcements_priority ON announcements(priority);

ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School members can view published announcements" ON announcements
    FOR SELECT USING (
        is_published = true 
        AND publish_at <= NOW() 
        AND (expires_at IS NULL OR expires_at > NOW())
        AND school_id IN (
            SELECT school_id FROM profiles WHERE id = auth.uid()
        )
    );

CREATE POLICY "Admins can manage announcements" ON announcements
    FOR ALL USING (school_id IN (
        SELECT school_id FROM profiles 
        WHERE id = auth.uid() AND role = 'admin'
    ));

CREATE TRIGGER update_announcements_updated_at BEFORE UPDATE ON announcements
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Report templates table for custom reports
CREATE TABLE report_templates (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    school_id UUID REFERENCES schools(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    query_config JSONB NOT NULL,
    chart_config JSONB,
    filters_config JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT true,
    created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_report_templates_school_id ON report_templates(school_id);
CREATE INDEX idx_report_templates_name ON report_templates(name);

ALTER TABLE report_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School admins can manage report templates" ON report_templates
    FOR ALL USING (school_id IN (
        SELECT school_id FROM profiles 
        WHERE id = auth.uid() AND role IN ('admin', 'teacher')
    ));

CREATE TRIGGER update_report_templates_updated_at BEFORE UPDATE ON report_templates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();