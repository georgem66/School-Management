#!/bin/bash

# EduManage School Management System - Quick Start Script
# This script helps you set up the project quickly

set -e

echo "🚀 EduManage School Management System - Quick Setup"
echo "=================================================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ from https://nodejs.org/"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js version 18 or higher is required. You have version $NODE_VERSION"
    exit 1
fi

echo "✅ Node.js $(node --version) detected"

# Install dependencies
echo "📦 Installing dependencies..."
if command -v npm &> /dev/null; then
    npm install
else
    echo "❌ npm is not available. Please install Node.js from https://nodejs.org/"
    exit 1
fi

echo "✅ Dependencies installed successfully"

# Create environment file if it doesn't exist
if [ ! -f ".env.local" ]; then
    echo "🔧 Creating environment configuration..."
    cp .env.local.example .env.local
    echo "✅ Created .env.local from example"
    echo "⚠️  Please edit .env.local with your actual Supabase and Resend credentials"
else
    echo "✅ Environment file already exists"
fi

# Check if we can build
echo "🔨 Testing build..."
if npm run build > /dev/null 2>&1; then
    echo "✅ Build successful"
else
    echo "⚠️  Build failed. Please check your configuration and run 'npm run build' for details"
fi

echo ""
echo "🎉 Setup complete!"
echo ""
echo "Next steps:"
echo "1. Edit .env.local with your Supabase and Resend credentials"
echo "2. Set up your Supabase database (see SETUP_GUIDE.md)"
echo "3. Run 'npm run dev' to start the development server"
echo ""
echo "📚 For detailed instructions, see SETUP_GUIDE.md"
echo "🆘 For help, create an issue at https://github.com/georgem66/School-Management/issues"