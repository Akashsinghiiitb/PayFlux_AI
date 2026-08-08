// backend/src/test_connections.js
const mongoose = require('mongoose');
const http = require('http');
const { getRazorpayClient } = require('./config/razorpay');
const { createOrder } = require('./services/paymentService');
const dotenv = require('dotenv');
const path = require('path');

// Load env from root
dotenv.config({ path: path.join(__dirname, '../.env') });

async function getPublicIP() {
  return new Promise((resolve) => {
    const options = {
      host: 'api.ipify.org',
      port: 80,
      path: '/',
      timeout: 3000
    };
    http.get(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => { resolve(data.trim()); });
    }).on('error', () => {
      resolve(null);
    }).on('timeout', () => {
      resolve(null);
    });
  });
}

async function verify() {
  console.log('--- PayFlux AI Diagnostics ---');

  // 1. Test MongoDB
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      autoSelectFamily: false,
    });
    console.log('✅ MongoDB: Connection Successful');
    await mongoose.connection.close();
  } catch (e) {
    const errorMsg = e.message || (e.error && e.error.description) || JSON.stringify(e);
    console.error('❌ MongoDB: Connection Failed ->', errorMsg);
    try {
      const publicIp = await getPublicIP();
      if (publicIp) {
        console.log(`💡 TIP: Your current public IP is ${publicIp}. Ensure this IP is whitelisted in your MongoDB Atlas Network Access console.`);
      }
    } catch (ipErr) {
      // Ignore
    }
  }

  // 2. Test Razorpay
  try {
    const razorpay = getRazorpayClient();
    console.log('⏳ Razorpay: Attempting to create test order...');
    
    const order = await razorpay.orders.create({
      amount: 100, // 1 INR
      currency: "INR",
      receipt: "diag_rcpt_1"
    });

    console.log('✅ Razorpay: API Connection Successful');
    console.log('📄 Order ID:', order.id);
  } catch (e) {
    const errorMsg = e.message || (e.error && e.error.description) || JSON.stringify(e);
    console.error('❌ Razorpay: API Connection/Authentication Failed ->', errorMsg);
    if (errorMsg.includes('rzp_test_xxxxxxxxxxxx') || errorMsg.includes('Authentication failed') || e.statusCode === 401) {
      console.log('💡 TIP: You are still using the placeholder key in .env or the credentials failed authentication. Replace it with your actual key from the Razorpay dashboard.');
    }
  }

  process.exit();
}

verify();
