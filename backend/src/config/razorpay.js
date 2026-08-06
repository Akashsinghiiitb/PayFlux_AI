// ============================================
// PayFlux AI - Razorpay Client Configuration
// backend/src/config/razorpay.js
// ============================================
// Initializes the Razorpay SDK client with test credentials.

const Razorpay = require('razorpay');
const { config } = require('./env');
const logger = require('../utils/logger');

let razorpayInstance = null;

/**
 * Returns a singleton Razorpay instance.
 * Lazy-initialized so the app doesn't crash if keys are missing at boot.
 */
function getRazorpayClient() {
  if (razorpayInstance) return razorpayInstance;

  const isMock = !config.razorpay.keyId || 
                 config.razorpay.keyId === 'rzp_test_xxxxxxxxxxxx' || 
                 !config.razorpay.keySecret || 
                 config.razorpay.keySecret === 'your_razorpay_test_secret';

  if (isMock) {
    logger.info('⚠️ Razorpay client using dummy credentials (mock mode active)');
    return {
      orders: {
        create: async () => { throw new Error('Using mock client'); },
        fetch: async () => { throw new Error('Using mock client'); },
      },
      payments: {
        fetch: async () => { throw new Error('Using mock client'); },
        refund: async () => { throw new Error('Using mock client'); },
      }
    };
  }

  razorpayInstance = new Razorpay({
    key_id: config.razorpay.keyId,
    key_secret: config.razorpay.keySecret,
  });

  logger.info('✅ Razorpay client initialized (test mode)');
  return razorpayInstance;
}

module.exports = { getRazorpayClient };
