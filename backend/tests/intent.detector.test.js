// ============================================
// PayFlux AI - Intent Detector Tests
// backend/tests/intent.detector.test.js
// ============================================

const { detectIntent } = require('../src/intelligence/intent.detector');

describe('Intent Detector', () => {
  test('should classify micro payment when amount is under 50 Rupees', () => {
    const context = {
      amount: 4500, // ₹45
      userMetadata: { totalTransactions: 0 }
    };
    expect(detectIntent(context)).toBe('micro_payment');
  });

  test('should classify subscription when variance is less than 10% of avg transaction amount', () => {
    const context = {
      amount: 100000, // ₹1000
      userMetadata: {
        totalTransactions: 4,
        avgTransactionAmount: 95000 // ₹950
      }
    };
    // variance = |1000 - 950| / 950 = 50 / 950 ≈ 0.052 (< 0.1)
    expect(detectIntent(context)).toBe('subscription');
  });

  test('should classify bill payment when amount is a multiple of 100 Rupees in range 100-10000', () => {
    const context = {
      amount: 50000, // ₹500
      userMetadata: { totalTransactions: 0 }
    };
    expect(detectIntent(context)).toBe('bill_payment');
  });

  test('should classify high value purchase when amount is over 25000 Rupees', () => {
    const context = {
      amount: 3000000, // ₹30,000
      userMetadata: { totalTransactions: 0 }
    };
    expect(detectIntent(context)).toBe('high_value_purchase');
  });

  test('should classify recurring transfer when user transacted within last 7 days and has total transactions >= 5', () => {
    const lastTxAt = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(); // 3 days ago
    const context = {
      amount: 12000, // ₹120 (not a bill payment multiple of 100 or subscription)
      userMetadata: {
        totalTransactions: 6,
        lastTransactionAt: lastTxAt,
        avgTransactionAmount: 50000 // ₹500 (variance: |120-500|/500 = 380/500 = 0.76 > 0.1)
      }
    };
    expect(detectIntent(context)).toBe('recurring_transfer');
  });

  test('should default to one time purchase when no other rules match', () => {
    const context = {
      amount: 12345, // ₹123.45 (not round, not micro, not subscription, etc.)
      userMetadata: { totalTransactions: 0 }
    };
    expect(detectIntent(context)).toBe('one_time_purchase');
  });
});
