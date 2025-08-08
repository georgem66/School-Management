# EduManage - School Management SaaS

A modern, scalable School Management System built with Next.js, Tailwind CSS, and Supabase. Designed for primary, secondary, and tertiary educational institutions with multi-tenant architecture.

![EduManage Landing Page](https://github.com/user-attachments/assets/9d5c6d5e-fe52-409e-b6b7-5eca48219235)

## 🚀 Features

### Core MVP Features
- **Multi-Tenant Authentication** - School-specific portals with unique subdomains
- **Role-Based Access Control** - Admin, Teacher, Student, and Parent roles
- **Dashboard Analytics** - Real-time stats and notifications
- **Student Information Management** - Comprehensive student profiles and tracking
- **Class & Timetable Management** - Intelligent scheduling with conflict detection
- **Assignment & Grading System** - Digital assignment management
- **Communication Module** - Announcements and messaging
- **Fee Management** - Payment tracking and invoicing
- **Reports & Analytics** - Detailed performance and financial reports

### Screenshots

#### Landing Page
![Landing Page](https://github.com/user-attachments/assets/9d5c6d5e-fe52-409e-b6b7-5eca48219235)

#### Login Page
![Login Page](https://github.com/user-attachments/assets/701244e5-c2ee-44fe-bb7b-66b9631148e4)

#### School Registration
![Signup Page](https://github.com/user-attachments/assets/1c21045c-d01b-4e84-83d5-fe90ac124b25)

#### Admin Dashboard
![Dashboard](https://github.com/user-attachments/assets/3386a8e0-2fde-4132-ae82-c01b14662b19)

## 🛠️ Tech Stack

- **Frontend:** Next.js 15 with App Router
- **Styling:** Tailwind CSS
- **Backend:** Supabase (PostgreSQL, Auth, Storage)
- **Hosting:** Vercel (frontend) + Supabase Cloud (backend)
- **UI Components:** Custom components with Radix UI primitives
- **Icons:** Lucide React
- **PDF/Excel:** jsPDF, SheetJS
- **TypeScript:** Full type safety

## 📦 Quick Setup

### Option 1: Quick Setup Script (Recommended)
```bash
git clone https://github.com/georgem66/School-Management.git
cd School-Management
./quick-setup.sh
```

### Option 2: Manual Setup
```bash
git clone https://github.com/georgem66/School-Management.git
cd School-Management
npm install
cp .env.local.example .env.local
# Edit .env.local with your credentials
npm run dev
```

## 📖 Complete Setup Guide

For detailed setup instructions including Supabase configuration, database setup, and deployment:

**👉 [READ THE COMPLETE SETUP GUIDE](SETUP_GUIDE.md)**

This comprehensive guide includes:
- ✅ Step-by-step Supabase database setup
- ✅ Environment configuration 
- ✅ Email setup with Resend
- ✅ Production deployment instructions
- ✅ Security configuration
- ✅ Testing procedures

## 📚 Additional Documentation

- **[🚀 Setup Guide](SETUP_GUIDE.md)** - Complete installation and configuration
- **[🛠️ Troubleshooting Guide](TROUBLESHOOTING.md)** - Common issues and solutions  
- **[🚀 Deployment Checklist](DEPLOYMENT_CHECKLIST.md)** - Production deployment guide

## 🏗️ Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── dashboard/         # Dashboard page
│   ├── login/            # Authentication pages
│   └── signup/           
├── components/            # React components
│   ├── layout/           # Layout components (Header, Sidebar)
│   └── ui/               # Reusable UI components
├── lib/                  # Utilities and configurations
│   ├── supabase.ts      # Supabase client
│   └── utils.ts         # Helper functions
└── types/               # TypeScript type definitions
    └── database.types.ts # Database schema types
```

## 🎯 MVP Goals

The current MVP provides:
- ✅ School registration and multi-tenant setup
- ✅ Role-based authentication system
- ✅ Responsive dashboard with analytics
- ✅ Modern, accessible UI design
- ✅ Mobile-friendly interface
- ✅ Demo accounts for testing

## 🚧 Development Status

### Completed ✅
- [x] Project setup and configuration
- [x] Landing page with hero section and features
- [x] Authentication pages (Login/Signup)
- [x] Dashboard layout with sidebar navigation
- [x] Role-based navigation filtering
- [x] Responsive design implementation
- [x] TypeScript integration
- [x] Database schema design

### In Progress 🚧
- [ ] Supabase integration and authentication
- [ ] Student management module
- [ ] Class and timetable management
- [ ] Assignment system
- [ ] Fee management
- [ ] Reports and analytics

### Documentation ✅
- [x] Complete setup and installation guide
- [x] Database migration scripts
- [x] Environment configuration templates
- [x] Troubleshooting documentation
- [x] Production deployment checklist
- [x] Quick setup automation script

### Planned 📋
- [ ] Email notifications
- [ ] PDF report generation
- [ ] Mobile app (React Native)
- [ ] Advanced analytics
- [ ] Bulk data import/export
- [ ] Multi-language support

## 🧪 Demo Accounts

For testing purposes, the login page includes demo account buttons:

- **Admin Demo:** Full system access
- **Teacher Demo:** Class and student management
- **Student Demo:** View assignments and grades
- **Parent Demo:** Child's academic information

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support, email support@edumanage.com or create an issue in this repository.

## 🔗 Links

- [Live Demo](https://school-management-demo.vercel.app)
- [Documentation](https://docs.edumanage.com)
- [Supabase](https://supabase.com)
- [Next.js](https://nextjs.org)
- [Tailwind CSS](https://tailwindcss.com)
