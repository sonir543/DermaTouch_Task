// Script to add demo user to database
const bcrypt = require('bcryptjs');
const { database } = require('./config/database');

const addDemoUser = async () => {
  try {
    // Check if demo user already exists
    const existingUser = await database.get(
      'SELECT id FROM users WHERE email = ?',
      ['demo@example.com']
    );

    if (existingUser) {
      console.log('Demo user already exists');
      return;
    }

    // Hash password
    const hashedPassword = await bcrypt.hash('password123', 12);

    // Create demo user
    const result = await database.run(
      'INSERT INTO users (email, password, full_name, phone) VALUES (?, ?, ?, ?)',
      ['demo@example.com', hashedPassword, 'Demo User', '555-0123']
    );

    console.log('Demo user created successfully with ID:', result.id);
    console.log('Email: demo@example.com');
    console.log('Password: password123');
    
  } catch (error) {
    console.error('Error creating demo user:', error);
  }
};

// Initialize database connection and add demo user
const initAndAddUser = async () => {
  try {
    await database.connect();
    await addDemoUser();
    process.exit(0);
  } catch (error) {
    console.error('Script failed:', error);
    process.exit(1);
  }
};

initAndAddUser();