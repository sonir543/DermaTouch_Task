// Comprehensive setup script for demo login functionality
const fs = require('fs');
const path = require('path');
const { database } = require('./config/database');

async function setupDemo() {
  console.log('🚀 Setting up demo login functionality...\n');

  try {
    // Step 1: Check if .env file exists
    console.log('1. Checking environment configuration...');
    const envPath = path.join(__dirname, '.env');
    
    if (!fs.existsSync(envPath)) {
      console.log('❌ .env file not found. Creating from .env.example...');
      
      const envContent = `# Server Configuration
PORT=3000
NODE_ENV=development

# JWT Configuration
JWT_SECRET=demo-super-secret-jwt-key-for-development-only
JWT_EXPIRES_IN=24h

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:3000

# Database Configuration (SQLite - no additional config needed)
# The database.sqlite file will be created automatically`;

      fs.writeFileSync(envPath, envContent);
      console.log('✅ .env file created');
    } else {
      console.log('✅ .env file exists');
    }

    // Step 2: Initialize database
    console.log('\n2. Initializing database...');
    await database.connect();
    await database.createTables();
    console.log('✅ Database tables created');

    // Step 3: Create demo user
    console.log('\n3. Creating demo user...');
    await database.createDemoUser();
    console.log('✅ Demo user setup complete');

    // Step 4: Verify demo user exists
    console.log('\n4. Verifying demo user...');
    const demoUser = await database.get(
      'SELECT id, email, full_name FROM users WHERE email = ?',
      ['demo@example.com']
    );

    if (demoUser) {
      console.log('✅ Demo user verified:');
      console.log(`   - ID: ${demoUser.id}`);
      console.log(`   - Email: ${demoUser.email}`);
      console.log(`   - Name: ${demoUser.full_name}`);
    } else {
      console.log('❌ Demo user not found');
    }

    // Step 5: Test login functionality
    console.log('\n5. Testing login functionality...');
    const bcrypt = require('bcryptjs');
    
    // Test password verification
    const userWithPassword = await database.get(
      'SELECT password FROM users WHERE email = ?',
      ['demo@example.com']
    );

    if (userWithPassword) {
      const isPasswordValid = await bcrypt.compare('password123', userWithPassword.password);
      if (isPasswordValid) {
        console.log('✅ Password verification successful');
      } else {
        console.log('❌ Password verification failed');
      }
    }

    console.log('\n🎉 Demo setup complete!');
    console.log('\n📋 Demo Login Credentials:');
    console.log('   Email: demo@example.com');
    console.log('   Password: password123');
    console.log('\n🚀 You can now start the server with: npm run dev');
    console.log('🧪 Test the login with: node test-demo-login.js');

  } catch (error) {
    console.error('❌ Setup failed:', error);
    process.exit(1);
  }
}

// Run setup
setupDemo();
