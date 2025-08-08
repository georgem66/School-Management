# EduManage School Management System - Complete Setup Guide

This guide will walk you through setting up the EduManage School Management System from start to finish, making it fully operational.

## 📋 Prerequisites

Before you begin, ensure you have:

- **Node.js 18+** installed ([Download here](https://nodejs.org/))
- **npm** or **yarn** package manager
- **Git** installed
- A **Supabase account** ([Sign up free](https://supabase.com/))
- A **Resend account** for email notifications ([Sign up free](https://resend.com/))

## 🚀 Step 1: Project Setup

### 1.1 Clone and Install Dependencies

```bash
# Clone the repository
git clone https://github.com/georgem66/School-Management.git
cd School-Management

# Install dependencies
npm install
```

### 1.2 Verify Installation

Check that all dependencies installed correctly:
```bash
npm run build
```

If you see any errors, run `npm install` again or try:
```bash
rm -rf node_modules package-lock.json
npm install
```

## 🗄️ Step 2: Database Setup (Supabase)

### 2.1 Create a Supabase Project

1. Go to [Supabase Dashboard](https://app.supabase.com/)
2. Click "New Project"
3. Choose your organization
4. Enter project details:
   - **Name**: `edumanage-school-system` (or your preferred name)
   - **Database Password**: Create a strong password (save this!)
   - **Region**: Choose closest to your location
5. Click "Create new project" (takes 2-3 minutes)

### 2.2 Get Your Supabase Credentials

Once your project is ready:
1. Go to **Settings** → **API**
2. Copy these values:
   - **Project URL** (something like `https://your-project.supabase.co`)
   - **anon public key** (starts with `eyJ...`)

### 2.3 Run Database Migrations

1. In Supabase dashboard, go to **SQL Editor**
2. Run the migration files in order:

**First, run `001_initial_schema.sql`:**
```sql
-- Copy and paste the entire content of database/migrations/001_initial_schema.sql
```

**Then run `002_enhanced_database_functions.sql`:**
```sql
-- Copy and paste the entire content of database/migrations/002_enhanced_database_functions.sql
```

**Finally run `003_communication_and_reporting.sql`:**
```sql
-- Copy and paste the entire content of database/migrations/003_communication_and_reporting.sql
```

**Optional - Add demo data:**
```sql
-- Copy and paste the entire content of database/seed-data/demo_data.sql
```

### 2.4 Enable Row Level Security (RLS)

In the SQL Editor, run this to set up security policies:
```sql
-- Enable RLS on all tables
ALTER TABLE schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE fees ENABLE ROW LEVEL SECURITY;
ALTER TABLE communications ENABLE ROW LEVEL SECURITY;

-- Create basic policies (users can only access their school's data)
CREATE POLICY "Users can view own school data" ON schools FOR SELECT USING (true);
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "School members can view school students" ON students FOR SELECT USING (
  school_id IN (SELECT school_id FROM profiles WHERE id = auth.uid())
);
```

## 🔐 Step 3: Environment Configuration

### 3.1 Create Environment File

Create a `.env.local` file in the root directory:

```bash
touch .env.local
```

### 3.2 Configure Environment Variables

Add the following to `.env.local`:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here

# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-super-secret-key-here-min-32-chars

# Email Configuration (Resend)
RESEND_API_KEY=your_resend_api_key_here

# App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_APP_NAME=EduManage
```

### 3.3 Generate NEXTAUTH_SECRET

Generate a secure secret:
```bash
openssl rand -base64 32
```
Use the output as your `NEXTAUTH_SECRET`.

### 3.4 Set up Resend for Emails

1. Go to [Resend Dashboard](https://resend.com/dashboard)
2. Click "API Keys" → "Create API Key"
3. Give it a name like "EduManage School System"
4. Copy the API key and add it to your `.env.local`

## 🏃‍♂️ Step 4: Running the Application

### 4.1 Start Development Server

```bash
npm run dev
```

The application should start at `http://localhost:3000`

### 4.2 Verify Everything Works

1. **Landing Page**: Visit `http://localhost:3000` - should show the EduManage homepage
2. **Login Page**: Visit `http://localhost:3000/login` - should show login form
3. **Signup Page**: Visit `http://localhost:3000/signup` - should show school registration
4. **Dashboard**: After signup/login, should redirect to dashboard

### 4.3 Test Demo Accounts

The login page should have demo buttons. If you ran the seed data, these accounts exist:
- **Admin Demo**: admin@demo.edumanage.com / password
- **Teacher Demo**: teacher@demo.edumanage.com / password
- **Student Demo**: student@demo.edumanage.com / password
- **Parent Demo**: parent@demo.edumanage.com / password

## 🏫 Step 5: First School Setup

### 5.1 Register Your First School

1. Go to `/signup`
2. Fill in school details:
   - School name
   - Subdomain (e.g., "myhighschool" → myhighschool.edumanage.com)
   - Contact information
3. Create admin account
4. Complete registration

### 5.2 Access Your School Dashboard

After registration, you'll be redirected to the admin dashboard where you can:
- View school statistics
- Manage students and teachers
- Create classes and assignments
- Track attendance and fees

## 📱 Step 6: Core Features Configuration

### 6.1 Student Management

1. **Add Students**:
   - Go to Dashboard → Students → Add Student
   - Fill in student details (ID, grade, contact info)
   - Assign to classes

2. **Bulk Import** (Optional):
   - Prepare CSV with columns: student_id, first_name, last_name, grade_level, email
   - Use the import feature in the students section

### 6.2 Teacher Management

1. **Add Teachers**:
   - Go to Dashboard → Teachers → Add Teacher
   - Create teacher profile with subjects
   - Assign to classes

### 6.3 Class Management

1. **Create Classes**:
   - Go to Dashboard → Classes → Add Class
   - Set class name, grade level, subject
   - Assign teacher
   - Set schedule

### 6.4 Assignment System

1. **Create Assignments**:
   - Go to Dashboard → Assignments → Create Assignment
   - Set title, description, due date
   - Assign to specific classes
   - Set grading criteria

## 🔧 Step 7: Advanced Configuration

### 7.1 Email Notifications

Configure email templates in Supabase:
1. Go to **Authentication** → **Email Templates**
2. Customize templates for:
   - Welcome emails
   - Password reset
   - Assignment notifications

### 7.2 File Storage Setup

1. In Supabase, go to **Storage**
2. Create buckets for:
   - `avatars` (profile pictures)
   - `assignments` (assignment files)
   - `reports` (generated reports)

3. Set up storage policies:
```sql
-- Allow users to upload their own avatars
CREATE POLICY "Users can upload avatars" ON storage.objects FOR INSERT 
WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
```

## 🚀 Step 8: Production Deployment

### 8.1 Deploy to Vercel

1. **Connect to Vercel**:
   ```bash
   npm install -g vercel
   vercel
   ```

2. **Set Environment Variables**:
   - In Vercel dashboard, go to your project settings
   - Add all environment variables from `.env.local`
   - Update `NEXTAUTH_URL` to your production URL

3. **Deploy**:
   ```bash
   vercel --prod
   ```

### 8.2 Set up Custom Domain (Optional)

1. In Vercel dashboard → Settings → Domains
2. Add your custom domain
3. Update DNS settings as instructed
4. Update environment variables with new domain

## 🛡️ Step 9: Security Checklist

- [ ] **Row Level Security** enabled on all tables
- [ ] **Strong passwords** for database and admin accounts
- [ ] **HTTPS** enabled (automatic with Vercel)
- [ ] **Environment variables** secured (not in code)
- [ ] **API keys** restricted to necessary permissions
- [ ] **User input validation** in place
- [ ] **Rate limiting** configured (built-in with Supabase)

## 📊 Step 10: Testing Everything

### 10.1 Feature Testing Checklist

- [ ] **User Registration**: Can create new school accounts
- [ ] **Authentication**: Login/logout works for all user types
- [ ] **Dashboard**: Statistics and navigation working
- [ ] **Student Management**: Add, edit, view student records
- [ ] **Class Management**: Create and manage classes
- [ ] **Assignment System**: Create and grade assignments
- [ ] **Attendance Tracking**: Mark and view attendance
- [ ] **Fee Management**: Track payments and invoices
- [ ] **Reports**: Generate and download reports
- [ ] **Responsive Design**: Works on mobile and desktop
- [ ] **Email Notifications**: Receiving system emails

### 10.2 Performance Testing

1. **Load Time**: Pages should load in <2 seconds
2. **Database Queries**: Check for efficient queries in Supabase logs
3. **Mobile Performance**: Test on various devices

## 🆘 Troubleshooting

### Common Issues

1. **"next: not found" Error**:
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   ```

2. **Supabase Connection Issues**:
   - Verify environment variables are correct
   - Check Supabase project is running
   - Confirm API keys have correct permissions

3. **Database Permission Errors**:
   - Ensure RLS policies are set up correctly
   - Check user has correct role assignments

4. **Email Not Sending**:
   - Verify Resend API key is valid
   - Check email templates are configured
   - Confirm sender domain is verified

5. **Build Failures**:
   - Check TypeScript errors: `npm run build`
   - Verify all imports are correct
   - Ensure environment variables are set

### Getting Help

- **GitHub Issues**: Report bugs or request features
- **Supabase Docs**: [supabase.com/docs](https://supabase.com/docs)
- **Next.js Docs**: [nextjs.org/docs](https://nextjs.org/docs)
- **Community Discord**: Join the EduManage community for support

## 🎉 Step 11: You're Ready!

Congratulations! Your School Management System is now fully operational. You can now:

✅ **Manage multiple schools** with multi-tenant architecture  
✅ **Handle user roles** (Admin, Teacher, Student, Parent)  
✅ **Track student information** and academic progress  
✅ **Manage classes and schedules** efficiently  
✅ **Create and grade assignments** digitally  
✅ **Monitor attendance** and generate reports  
✅ **Handle fee management** and payments  
✅ **Send notifications** and communications  
✅ **Generate comprehensive reports** and analytics  

## 📝 Next Steps

1. **Customize the system** for your specific school needs
2. **Train your staff** on using the platform
3. **Import existing data** from your current system
4. **Set up regular backups** and monitoring
5. **Plan for user training** and support

## 💡 Pro Tips

- **Regular Backups**: Supabase provides automated backups, but consider additional backups for critical data
- **User Training**: Create training materials for teachers and administrators
- **Gradual Rollout**: Start with one grade or department before full implementation
- **Feedback Loop**: Regularly collect user feedback for improvements
- **Updates**: Keep the system updated and monitor for security patches

---

**Need additional help?** Contact support or check the documentation for more detailed information about specific features.