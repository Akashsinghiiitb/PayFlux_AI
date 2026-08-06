// ============================================
// PayFlux AI - MongoDB Connection Manager
// backend/src/config/db.js
// ============================================
// Handles connection, reconnection, and graceful shutdown.

const mongoose = require('mongoose');
const http = require('http');
const { config } = require('./env');
const logger = require('../utils/logger');

/**
 * Helper to fetch public IP address for diagnostics
 */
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

/**
 * Connect to MongoDB with retry logic.
 * Mongoose 8 uses the new connection string parser by default.
 */
async function connectDB() {
  try {
    const conn = await mongoose.connect(config.mongoUri, {
      // Performance & stability options
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      autoSelectFamily: false, // Force IPv4 to prevent TLS handshake alerts in environments with IPv6 lookup issues
    });

    logger.info(`✅ MongoDB connected: ${conn.connection.host}`);

    // Connection event listeners for resilience
    mongoose.connection.on('error', (err) => {
      logger.error('MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected. Attempting reconnect...');
    });

    mongoose.connection.on('reconnected', () => {
      logger.info('MongoDB reconnected successfully.');
    });

    return conn;
  } catch (error) {
    logger.error('❌ MongoDB connection failed:', error.message);
    
    // Fetch and print public IP to help debug whitelisting
    try {
      const publicIp = await getPublicIP();
      if (publicIp) {
        logger.info(`💡 TIP: Your current public IP is ${publicIp}. Ensure this IP is whitelisted in your MongoDB Atlas Network Access console.`);
      }
    } catch (ipErr) {
      // Ignore IP fetch errors
    }

    // Exit process on initial connection failure — let process manager restart
    process.exit(1);
  }
}

/**
 * Graceful shutdown — close connection before process exits.
 */
async function disconnectDB() {
  try {
    await mongoose.connection.close();
    logger.info('MongoDB connection closed gracefully.');
  } catch (error) {
    logger.error('Error closing MongoDB connection:', error.message);
  }
}

module.exports = { connectDB, disconnectDB };
