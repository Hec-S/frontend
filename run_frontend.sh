#!/bin/bash
# Startup script for Accident AI Frontend

echo "🎨 Starting Accident AI Frontend"
echo "================================"

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

echo "🚀 Starting Next.js development server..."
echo "📱 Frontend will be available at http://localhost:3000"
echo "🔌 Make sure backend is running at http://localhost:8000"
echo ""

# Start the development server
npx next dev
