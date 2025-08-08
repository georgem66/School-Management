# EduManage Troubleshooting Guide

This guide helps you resolve common issues when setting up and running the EduManage School Management System.

## 🚀 Setup Issues

### Problem: "next: not found" when running npm commands

**Symptoms:**
- Error message: `sh: 1: next: not found`
- Build or dev commands fail

**Solution:**
```bash
# Clear node modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Verify Next.js is installed
npx next --version
```

**Alternative Solution:**
```bash
# Install Next.js globally
npm install -g next

# Or use npx instead
npx next dev
```

### Problem: Node.js version compatibility issues

**Symptoms:**
- Build failures with cryptic errors
- Module compatibility warnings

**Solution:**
```bash
# Check Node.js version
node --version

# Upgrade to Node.js 18+ if needed
# Use Node Version Manager (nvm)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 18
nvm use 18
```

### Problem: npm audit warnings or vulnerabilities

**Symptoms:**
- Security warnings during `npm install`
- High/critical vulnerabilities reported

**Solution:**
```bash
# Try to fix automatically
npm audit fix

# Force fix if needed (be careful in production)
npm audit fix --force

# Check remaining issues
npm audit
```

## 🗄️ Database Issues

### Problem: Cannot connect to Supabase

**Symptoms:**
- Database connection errors
- Authentication failures
- API calls returning 401/403

**Troubleshooting Steps:**

1. **Verify Supabase URL and Key:**
   ```bash
   # Check your .env.local file
   cat .env.local | grep SUPABASE
   ```

2. **Test connection manually:**
   ```javascript
   // In browser console or Node.js
   const { createClient } = require('@supabase/supabase-js')
   const supabase = createClient(
     'your-url-here',
     'your-anon-key-here'
   )
   
   // Test query
   supabase.from('schools').select('*').then(console.log)
   ```

3. **Check Supabase project status:**
   - Visit Supabase dashboard
   - Ensure project is not paused
   - Check for service outages

### Problem: Database migration errors

**Symptoms:**
- SQL errors when running migrations
- Tables not created properly
- Permission denied errors

**Solution:**

1. **Run migrations in correct order:**
   ```sql
   -- Always run in this order:
   -- 1. 001_initial_schema.sql
   -- 2. 002_enhanced_database_functions.sql  
   -- 3. 003_communication_and_reporting.sql
   ```

2. **Check for existing tables:**
   ```sql
   -- See what tables exist
   SELECT table_name FROM information_schema.tables 
   WHERE table_schema = 'public';
   ```

3. **Reset database if needed:**
   ```sql
   -- CAUTION: This deletes all data
   DROP SCHEMA public CASCADE;
   CREATE SCHEMA public;
   ```

### Problem: Row Level Security (RLS) blocking queries

**Symptoms:**
- Empty results from database queries
- Permission denied errors
- Data not showing in the app

**Solution:**

1. **Temporarily disable RLS for testing:**
   ```sql
   ALTER TABLE schools DISABLE ROW LEVEL SECURITY;
   ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
   -- (Disable for other tables as needed)
   ```

2. **Check existing policies:**
   ```sql
   SELECT schemaname, tablename, policyname, roles, cmd, qual 
   FROM pg_policies;
   ```

3. **Create basic policies:**
   ```sql
   -- Allow all operations for authenticated users (for testing)
   CREATE POLICY "Allow all for authenticated users" ON schools
   FOR ALL USING (auth.role() = 'authenticated');
   ```

## 🔐 Authentication Issues

### Problem: NextAuth configuration errors

**Symptoms:**
- Redirect loops on login
- "Configuration invalid" errors
- Session not persisting

**Troubleshooting Steps:**

1. **Verify NEXTAUTH_SECRET:**
   ```bash
   # Generate a new secret
   openssl rand -base64 32
   
   # Update .env.local
   NEXTAUTH_SECRET=your-new-secret-here
   ```

2. **Check NEXTAUTH_URL:**
   ```bash
   # For development
   NEXTAUTH_URL=http://localhost:3000
   
   # For production
   NEXTAUTH_URL=https://yourdomain.com
   ```

3. **Clear browser cookies:**
   - Clear all cookies for localhost:3000
   - Clear browser cache
   - Try incognito/private mode

### Problem: Supabase Auth integration issues

**Symptoms:**
- Users can't register
- Login redirects fail
- User data not syncing

**Solution:**

1. **Check Supabase Auth settings:**
   - Go to Authentication → Settings
   - Verify Site URL is correct
   - Check redirect URLs are whitelisted

2. **Verify auth flow:**
   ```javascript
   // Test Supabase auth directly
   const { data, error } = await supabase.auth.signUp({
     email: 'test@example.com',
     password: 'testpassword123'
   })
   console.log(data, error)
   ```

## 📧 Email Issues

### Problem: Emails not sending

**Symptoms:**
- No email notifications
- Registration emails not arriving
- Password reset emails missing

**Troubleshooting Steps:**

1. **Verify Resend API key:**
   ```bash
   # Check your API key format
   echo $RESEND_API_KEY
   # Should start with "re_"
   ```

2. **Test Resend connection:**
   ```bash
   curl -X POST 'https://api.resend.com/emails' \
     -H 'Authorization: Bearer YOUR_API_KEY' \
     -H 'Content-Type: application/json' \
     -d '{
       "from": "onboarding@yourdomain.com",
       "to": ["test@example.com"],
       "subject": "Test Email",
       "html": "<p>Test message</p>"
     }'
   ```

3. **Check sender domain:**
   - Verify domain in Resend dashboard
   - Ensure DNS records are configured
   - Check spam folder

## 🖥️ Frontend Issues

### Problem: Styles not loading properly

**Symptoms:**
- Unstyled content
- Layout broken
- Tailwind classes not working

**Solution:**

1. **Rebuild CSS:**
   ```bash
   rm -rf .next
   npm run build
   ```

2. **Check Tailwind configuration:**
   ```bash
   # Verify tailwind.config.js exists
   ls -la tailwind.config.js
   
   # Check PostCSS config
   ls -la postcss.config.mjs
   ```

### Problem: Component errors or missing UI elements

**Symptoms:**
- White screen of death
- Component not rendering
- JavaScript errors in console

**Troubleshooting:**

1. **Check browser console:**
   - Open Developer Tools (F12)
   - Look for JavaScript errors
   - Check Network tab for failed requests

2. **Verify component imports:**
   ```javascript
   // Check import statements
   import Component from '@/components/Component'
   ```

3. **Clear Next.js cache:**
   ```bash
   rm -rf .next
   npm run dev
   ```

## 🚀 Performance Issues

### Problem: Slow page loading

**Symptoms:**
- Pages take >3 seconds to load
- Database queries are slow
- High CPU usage

**Solutions:**

1. **Optimize database queries:**
   ```sql
   -- Add indexes for frequently queried columns
   CREATE INDEX idx_students_school_id ON students(school_id);
   CREATE INDEX idx_classes_teacher_id ON classes(teacher_id);
   ```

2. **Enable Next.js optimizations:**
   ```javascript
   // next.config.js
   module.exports = {
     compress: true,
     poweredByHeader: false,
     generateEtags: false,
   }
   ```

3. **Monitor Supabase performance:**
   - Check Supabase dashboard → Database → Performance
   - Look for slow queries
   - Optimize based on recommendations

## 🌐 Deployment Issues

### Problem: Vercel deployment fails

**Symptoms:**
- Build fails on Vercel
- Environment variables not working
- 500 errors in production

**Solution:**

1. **Check build logs:**
   - View detailed build logs in Vercel dashboard
   - Look for specific error messages

2. **Verify environment variables:**
   - Ensure all required variables are set in Vercel
   - No typos in variable names
   - Values are properly formatted

3. **Test build locally:**
   ```bash
   npm run build
   npm start
   ```

### Problem: Custom domain not working

**Symptoms:**
- Domain doesn't redirect to app
- SSL certificate errors
- Subdomain routing broken

**Solution:**

1. **Check DNS configuration:**
   - Verify A/CNAME records point to Vercel
   - Wait for DNS propagation (up to 24 hours)

2. **Configure domain in Vercel:**
   - Add domain in Vercel dashboard
   - Wait for SSL certificate provisioning

## 📱 Mobile Issues

### Problem: Mobile layout broken

**Symptoms:**
- Content overflows on mobile
- Navigation doesn't work
- Touch interactions broken

**Solution:**

1. **Test responsive design:**
   ```bash
   # Use browser dev tools
   # Test various screen sizes
   # Check touch targets are large enough
   ```

2. **Fix common mobile issues:**
   ```css
   /* Ensure proper viewport */
   <meta name="viewport" content="width=device-width, initial-scale=1" />
   
   /* Fix touch targets */
   .button {
     min-height: 44px;
     min-width: 44px;
   }
   ```

## 🆘 Getting More Help

### Debug Information to Include

When asking for help, include:

1. **System Information:**
   ```bash
   node --version
   npm --version
   cat package.json | grep version
   ```

2. **Error Messages:**
   - Full error text
   - Stack traces
   - Browser console errors

3. **Configuration:**
   - Environment setup (without secrets)
   - Relevant config files
   - Steps to reproduce

### Support Channels

- **GitHub Issues**: [Create an issue](https://github.com/georgem66/School-Management/issues)
- **Documentation**: Check README.md and SETUP_GUIDE.md
- **Community**: Join discussions in GitHub Discussions

### Emergency Contacts

For critical production issues:
- Check system status pages (Supabase, Vercel, Resend)
- Review monitoring alerts
- Have rollback plan ready

---

**Need more help?** Create a detailed issue with your system information, error messages, and steps to reproduce the problem.