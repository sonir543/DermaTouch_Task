// Test script to verify demo login functionality
const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';

async function testDemoLogin() {
  try {
    console.log('Testing demo login functionality...\n');

    // Test 1: Check if server is running
    console.log('1. Testing server health...');
    try {
      const healthResponse = await axios.get(`${BASE_URL}/health`);
      console.log('✅ Server is running:', healthResponse.data);
    } catch (error) {
      console.log('❌ Server is not running. Please start the server first.');
      console.log('Run: npm run dev');
      return;
    }

    // Test 2: Test demo login
    console.log('\n2. Testing demo login...');
    const loginData = {
      email: 'demo@example.com',
      password: 'password123'
    };

    try {
      const loginResponse = await axios.post(`${BASE_URL}/auth/login`, loginData);
      console.log('✅ Demo login successful!');
      console.log('Response:', JSON.stringify(loginResponse.data, null, 2));
      
      const token = loginResponse.data.data.token;
      const user = loginResponse.data.data.user;
      
      console.log(`\n✅ User logged in: ${user.full_name} (${user.email})`);
      console.log(`✅ Token received: ${token.substring(0, 20)}...`);

      // Test 3: Test protected endpoint
      console.log('\n3. Testing protected endpoint...');
      try {
        const profileResponse = await axios.get(`${BASE_URL}/auth/profile`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        console.log('✅ Protected endpoint access successful!');
        console.log('Profile data:', JSON.stringify(profileResponse.data, null, 2));
      } catch (error) {
        console.log('❌ Protected endpoint access failed:', error.response?.data || error.message);
      }

    } catch (error) {
      console.log('❌ Demo login failed:', error.response?.data || error.message);
      
      if (error.response?.status === 401) {
        console.log('\n🔧 Troubleshooting:');
        console.log('1. Make sure the demo user exists in the database');
        console.log('2. Run: node add-demo-user.js');
        console.log('3. Or restart the server to recreate the database');
      }
    }

  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

// Run the test
testDemoLogin();
